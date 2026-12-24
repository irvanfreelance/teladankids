import "server-only";
import { tx } from "@/server/db/client";
import { AppError, conflict } from "@/lib/errors";
import { chargeCore, createSnap, notificationIdempotency, verifySignature } from "@/server/integrations/midtrans";
import { findPaymentByMidtransOrder, insertNotification, insertPayment, latestPayment, markPaymentStatus, nextAttempt } from "@/server/queries/payments";
import { addHistory, bumpSold, getOrderById, getOrderByNumber, listOrderItemsRaw, markPaid } from "@/server/queries/orders";
import { commitSale } from "@/server/queries/inventory";
import { activeRule, createCommission } from "@/server/queries/commissions";
import { db } from "@/server/db/client";
import { getPaymentMethodByCode } from "@/server/queries/payment-methods";
import { recordNotice } from "@/server/services/notify.service";
import { rp } from "@/lib/money";

export async function startPayment(orderNumber: string, paymentCode: string, owner: { customerId: number | null }) {
  const order = await getOrderByNumber(orderNumber);
  if (!order || order.status !== "unpaid") throw conflict("ORDER", "Pesanan tidak bisa dibayar");
  if (owner.customerId && order.customerId !== owner.customerId) throw new AppError(403, "FORBIDDEN", "Bukan pesanan Anda");
  if (order.expiresAt && new Date(order.expiresAt).getTime() < Date.now()) throw conflict("EXPIRED", "Batas waktu bayar sudah lewat");

  const method = await getPaymentMethodByCode(paymentCode);
  if (!method?.isActive) throw conflict("PAYMENT", "Metode bayar tidak tersedia");
  const adminFee = method.adminFeeFlat + Math.floor((order.grandTotal * method.adminFeePct) / 100);
  const amount = order.grandTotal + adminFee;
  const attempt = await nextAttempt(order.id);
  const midtransOrderId = `${order.orderNumber}-${attempt}`;
  const customer = {
    name: order.shipRecipientName,
    email: order.guestEmail,
    phone: order.shipPhone,
  };
  try {
    const charge = await chargeCore({ orderId: midtransOrderId, amount, paymentCode, customer });
    return insertPayment({
      orderId: order.id,
      attempt,
      midtransOrderId,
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
    const snap = await createSnap({ orderId: midtransOrderId, amount, paymentCode, name: customer.name, email: customer.email, phone: customer.phone });
    return insertPayment({
      orderId: order.id,
      attempt,
      midtransOrderId,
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
  const order = await getOrderByNumber(orderNumber);
  if (!order) return null;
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
  if (!paid) return;

  const gross = Math.round(Number(body.gross_amount ?? "0"));
  if (gross !== payment.grossAmount) return;

  let paidNow = false;
  await tx(async (t) => {
    const moved = await markPaid(payment.orderId, t);
    if (!moved) return;
    paidNow = true;
    await addHistory({ orderId: payment.orderId, from: "unpaid", to: "paid", actor: "midtrans", note: "Pembayaran diterima" }, t);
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
  if (!paidNow) return;
  const paidOrder = await getOrderById(payment.orderId);
  if (!paidOrder) return;
  await recordNotice("ORDER_PAID", paidOrder.orderNumber, paidOrder.shipPhone, {
    nama: paidOrder.shipRecipientName,
    nominal: rp(payment.grossAmount),
    order: paidOrder.orderNumber,
    metode: payment.paymentType,
    va_number: payment.vaNumber ?? "",
    resi: paidOrder.waybill ?? "",
    kurir: paidOrder.courierCode,
  });
}
