import "server-only";
import { tx } from "@/server/db/client";
import { AppError, conflict } from "@/lib/errors";
import { chargeCore, createSnap, notificationIdempotency, verifySignature } from "@/server/integrations/midtrans";
import { findPaymentByMidtransOrder, hasNotification, insertNotification, insertPayment, latestPayment, markPaymentStatus, nextAttempt } from "@/server/queries/payments";
import { addHistory, bumpSold, getOrderById, getOrderByNumber, listOrderItemsRaw, markPaid } from "@/server/queries/orders";
import { commitSale } from "@/server/queries/inventory";
import { activeRule, createCommission } from "@/server/queries/commissions";
import { db } from "@/server/db/client";
import { getPaymentMethodByCode } from "@/server/queries/payment-methods";
import { recordNotice } from "@/server/services/notify.service";
import { rp } from "@/lib/money";
import { midtransOrderId } from "@/lib/order-id";
import {
  amountMatchesGross,
  asPaymentPayload,
  orchestratorIdempotencyKey,
  paymentOrderId,
  platformCode,
  type OrchestratorPaymentPayload,
} from "@/lib/orchestrator-webhook";
import { buildMidtransItemDetails, midtransItemsTotal } from "@/lib/midtrans-items";
import { isMidtransUnpaidFailure, isOrchestratorUnpaidFailure } from "@/lib/storefront-cache";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";
import { cancelUnpaidFromPayment } from "@/server/services/order.service";
import { trackOrderPaid } from "@/server/services/ad-tracking.service";

export async function startPayment(orderNumber: string, paymentCode: string, owner: { customerId: number | null }) {
  const order = await getOrderByNumber(orderNumber);
  if (!order || order.status !== "unpaid") throw conflict("ORDER", "Pesanan tidak bisa dibayar");
  if (owner.customerId && order.customerId !== owner.customerId) throw new AppError(403, "FORBIDDEN", "Bukan pesanan Anda");
  if (order.expiresAt && new Date(order.expiresAt).getTime() < Date.now()) {
    await cancelUnpaidFromPayment(order.id, "Batas waktu bayar lewat");
    throw conflict("EXPIRED", "Batas waktu bayar sudah lewat");
  }

  const method = await getPaymentMethodByCode(paymentCode);
  if (!method?.isActive) throw conflict("PAYMENT", "Metode bayar tidak tersedia");
  const adminFee = method.adminFeeFlat + Math.floor((order.grandTotal * method.adminFeePct) / 100);
  const amount = order.grandTotal + adminFee;
  const builtDetails = buildMidtransItemDetails(order, adminFee);
  const itemDetails = midtransItemsTotal(builtDetails) === amount ? builtDetails : undefined;
  const attempt = await nextAttempt(order.id);
  const chargeOrderId = midtransOrderId(order.orderNumber, attempt);
  const customer = {
    name: order.shipRecipientName,
    email: order.guestEmail,
    phone: order.shipPhone,
  };
  try {
    const charge = await chargeCore({ orderId: chargeOrderId, amount, paymentCode, customer, itemDetails });
    return insertPayment({
      orderId: order.id,
      attempt,
      midtransOrderId: chargeOrderId,
      paymentType: paymentCode,
      bank: paymentCode.endsWith("_va") ? paymentCode.replace("_va", "") : null,
      grossAmount: amount,
      adminFee,
      idempotencyKey: `${order.orderNumber}:${paymentCode}:${attempt}`,
      channelMode: "core",
      vaNumber: charge.vaNumber,
      billerCode: charge.billerCode,
      billKey: charge.billKey,
      qrString: charge.qrString,
      qrUrl: charge.qrUrl,
      deeplinkUrl: charge.deeplink,
      transactionId: charge.transactionId,
      status: charge.status,
      raw: charge.raw,
      expiresAt: order.expiresAt,
    });
  } catch (e) {
    if (!(e instanceof AppError) || e.code !== "MIDTRANS") throw e;
    const snap = await createSnap({ orderId: chargeOrderId, amount, paymentCode, name: customer.name, email: customer.email, phone: customer.phone, itemDetails });
    return insertPayment({
      orderId: order.id,
      attempt,
      midtransOrderId: chargeOrderId,
      paymentType: paymentCode,
      bank: null,
      grossAmount: amount,
      adminFee,
      idempotencyKey: `${order.orderNumber}:snap:${attempt}`,
      channelMode: "snap",
      snapToken: snap.token,
      snapRedirectUrl: snap.redirectUrl,
      expiresAt: order.expiresAt,
    });
  }
}

export async function paymentView(orderNumber: string) {
  let order = await getOrderByNumber(orderNumber);
  if (!order) return null;
  if (order.status === "unpaid" && order.expiresAt && new Date(order.expiresAt).getTime() < Date.now()) {
    await cancelUnpaidFromPayment(order.id, "Batas waktu bayar lewat");
    order = (await getOrderByNumber(orderNumber)) ?? order;
  }
  const payment = await latestPayment(order.id);
  return { order, payment };
}

export async function handleNotification(body: Record<string, string | undefined>) {
  const valid = verifySignature(body);
  const idem = notificationIdempotency(body);
  const payment = body.order_id ? await findPaymentByMidtransOrder(body.order_id) : null;
  const fresh = await insertNotification({
    paymentId: payment?.id ?? null,
    midtransOrderId: body.order_id ?? "",
    transactionId: body.transaction_id ?? null,
    status: body.transaction_status ?? null,
    statusCode: body.status_code ?? null,
    gross: body.gross_amount ?? null,
    signature: body.signature_key ?? null,
    valid,
    idem,
    payload: body,
    result: valid ? "processed" : "invalid_signature",
  }, db);
  if (!valid || !fresh || !payment) return;

  const status = body.transaction_status ?? "";
  const fraud = body.fraud_status;
  const paid = status === "settlement" || (status === "capture" && fraud === "accept");
  await markPaymentStatus(payment.id, status, paid, db);
  if (!paid) {
    if (isMidtransUnpaidFailure(status)) {
      await cancelUnpaidFromPayment(payment.orderId, `Pembayaran ${status}`);
    }
    return;
  }

  const gross = Math.round(Number(body.gross_amount ?? "0"));
  if (gross !== payment.grossAmount) return;

  await fulfillPaidPayment(payment, "midtrans");
}

async function fulfillPaidPayment(
  payment: { id: number; orderId: number; grossAmount: number; paymentType: string; vaNumber: string | null },
  actor: string,
): Promise<boolean> {
  let paidNow = false;
  await tx(async (t) => {
    const moved = await markPaid(payment.orderId, t);
    if (!moved) return;
    paidNow = true;
    await addHistory({ orderId: payment.orderId, from: "unpaid", to: "paid", actor, note: "Pembayaran diterima" }, t);
    const items = await listOrderItemsRaw(payment.orderId, t);
    for (const item of items) {
      if (item.saleType === "ready") await commitSale(item.variantId, item.quantity, payment.orderId, t);
      await bumpSold(item.productId, item.quantity, t);
    }
    const affiliateId = moved.affiliateId;
    if (affiliateId) {
      const rule = await activeRule(affiliateId, t);
      const base = moved.subtotal - moved.discountTotal;
      const amount = !rule ? 0 : rule.type === "percent" ? Math.floor((base * (rule.percent ?? 0)) / 100) : (rule.fixed ?? 0);
      if (rule && amount > 0) {
        await createCommission({
          affiliateId, orderId: payment.orderId, ruleId: rule.id, type: rule.type,
          percent: rule.percent, fixed: rule.fixed, base, amount,
        }, t);
      }
    }
  });
  if (!paidNow) return false;
  await invalidateStorefront();
  const paidOrder = await getOrderById(payment.orderId);
  if (!paidOrder) return true;
  await recordNotice("ORDER_PAID", paidOrder.orderNumber, { phone: paidOrder.shipPhone, email: paidOrder.guestEmail, customerId: paidOrder.customerId }, {
    nama: paidOrder.shipRecipientName,
    nominal: rp(payment.grossAmount),
    order: paidOrder.orderNumber,
    metode: payment.paymentType,
    va_number: payment.vaNumber ?? "",
    resi: paidOrder.waybill ?? "",
    kurir: paidOrder.courierCode,
  });
  await trackOrderPaid({
    orderNumber: paidOrder.orderNumber,
    value: payment.grossAmount,
    email: paidOrder.guestEmail,
    phone: paidOrder.shipPhone,
  });
  return true;
}

function mappedPaymentStatus(event: OrchestratorPaymentPayload): { status: string; paid: boolean } {
  const vendor = event.vendor?.status;
  const data = event.data?.status;
  if (event.event_type === "payment.paid" || data === "PAID") {
    return { status: (vendor ?? "settlement").slice(0, 20), paid: true };
  }
  if (event.event_type === "payment.pending" || data === "PENDING") {
    return { status: (vendor ?? "pending").slice(0, 20), paid: false };
  }
  if (event.event_type === "payment.expired" || data === "EXPIRED") {
    return { status: (vendor ?? "expire").slice(0, 20), paid: false };
  }
  if (event.event_type === "payment.failed" || data === "FAILED" || data === "CANCELLED") {
    return { status: (vendor ?? "failure").slice(0, 20), paid: false };
  }
  if (event.event_type === "payment.refunded" || data === "REFUNDED") {
    return { status: (vendor ?? "refund").slice(0, 20), paid: false };
  }
  if (event.event_type === "payment.partially_refunded" || data === "PARTIALLY_REFUNDED") {
    return { status: (vendor ?? "partial_refund").slice(0, 20), paid: false };
  }
  if (event.event_type === "payment.chargeback" || data === "CHARGEBACK") {
    return { status: (vendor ?? "chargeback").slice(0, 20), paid: false };
  }
  return { status: (vendor ?? data ?? event.event_type).slice(0, 20), paid: false };
}

export async function handleOrchestratorEvent(
  raw: unknown,
  eventIdHeader: string,
): Promise<{ status: number; body: Record<string, unknown>; paidNow?: boolean }> {
  const event = asPaymentPayload(raw);
  if (!event) return { status: 422, body: { error: "unprocessable" } };

  const code = platformCode(event.platform);
  if (code && code !== "TK") return { status: 422, body: { error: "wrong_platform" } };

  const orderId = paymentOrderId(event);
  if (!orderId) return { status: 422, body: { error: "missing_order_id" } };

  const eventId = (typeof event.event_id === "string" && event.event_id) || eventIdHeader;
  if (!eventId) return { status: 422, body: { error: "missing_event_id" } };

  const idem = orchestratorIdempotencyKey(eventId);
  if (await hasNotification(idem)) {
    return { status: 200, body: { ok: true, duplicate: true } };
  }

  const payment = await findPaymentByMidtransOrder(orderId);
  if (!payment) return { status: 404, body: { error: "order_not_found" } };

  if (event.data?.currency && event.data.currency !== "IDR") {
    return { status: 422, body: { error: "currency_mismatch" } };
  }
  if (!amountMatchesGross(event.data?.amount, payment.grossAmount)) {
    return { status: 422, body: { error: "amount_mismatch" } };
  }

  const mapped = mappedPaymentStatus(event);
  const order = await getOrderById(payment.orderId);
  const alreadySettled = Boolean(order && order.status !== "unpaid" && order.status !== "cancelled");
  const refundLike =
    event.event_type === "payment.refunded" ||
    event.event_type === "payment.partially_refunded" ||
    event.event_type === "payment.chargeback" ||
    event.data?.status === "REFUNDED" ||
    event.data?.status === "PARTIALLY_REFUNDED" ||
    event.data?.status === "CHARGEBACK";

  // Never downgrade a paid order because a late pending/expired/failed retry arrived.
  if (mapped.paid || refundLike || !alreadySettled) {
    await markPaymentStatus(payment.id, mapped.status, mapped.paid, db);
  }

  let paidNow = false;
  if (mapped.paid) {
    paidNow = await fulfillPaidPayment(payment, "orchestrator");
  } else if (isOrchestratorUnpaidFailure(event.event_type, event.data?.status)) {
    await cancelUnpaidFromPayment(payment.orderId, `Pembayaran ${mapped.status}`);
  }

  await insertNotification({
    paymentId: payment.id,
    midtransOrderId: orderId,
    transactionId: event.vendor?.transaction_id ?? null,
    status: mapped.status,
    statusCode: event.vendor?.status_code ?? null,
    gross: event.data?.amount ?? null,
    signature: null,
    valid: true,
    idem,
    payload: event,
    result: "processed",
  }, db);

  return { status: 200, body: { ok: true }, paidNow };
}
