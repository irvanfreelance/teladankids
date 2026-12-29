import "server-only";
import { tx } from "@/server/db/client";
import { conflict } from "@/lib/errors";
import { ADMIN_TRANSITIONS, type OrderStatus } from "@/lib/status";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";
import { getBankAccount } from "@/server/queries/customers";
import { releasePo, releaseReserved, returnStock } from "@/server/queries/inventory";
import {
  addHistory, getOrderById, getOrderByNumber, getOrderForCustomer, listOrderItemsRaw, setWaybill, transitionOrder,
} from "@/server/queries/orders";
import { createRefund, refundForOrder } from "@/server/queries/refunds";
import { deleteVoucherUsage, releaseVoucherQuota } from "@/server/queries/vouchers";
import { scheduleReady, setCommissionStatus } from "@/server/queries/commissions";
import { getSettings } from "@/server/queries/settings";
import { recordNotice } from "@/server/services/notify.service";
import { rp } from "@/lib/money";

async function restock(orderId: number, paid: boolean, exec: Parameters<typeof listOrderItemsRaw>[1]) {
  const items = await listOrderItemsRaw(orderId, exec);
  for (const item of items) {
    if (item.saleType === "preorder") await releasePo(item.productId, item.quantity, exec);
    else if (paid) await returnStock(item.variantId, item.quantity, orderId, exec);
    else await releaseReserved(item.variantId, item.quantity, orderId, exec);
  }
  const voucherId = await deleteVoucherUsage(orderId, exec);
  if (voucherId) await releaseVoucherQuota(voucherId, exec);
  await setCommissionStatus(orderId, "cancelled", exec);
}

export async function cancelUnpaid(orderNumber: string, customerId: number, reason: string) {
  const order = await getOrderForCustomer(orderNumber, customerId);
  if (!order || order.status !== "unpaid") throw conflict("STATUS", "Hanya pesanan belum bayar yang bisa dibatalkan");
  await tx(async (t) => {
    const ok = await transitionOrder(order.id, "unpaid", "cancelled", ", cancelled_at = now(), cancel_reason = $4", [reason], t);
    if (!ok) throw conflict("STATUS", "Status pesanan sudah berubah");
    await restock(order.id, false, t);
    await addHistory({ orderId: order.id, from: "unpaid", to: "cancelled", actor: "customer", customerId, note: reason }, t);
  });
  await invalidateStorefront();
}

/** Batalkan pesanan unpaid dari callback pembayaran. Idempoten; pesanan lunas tidak diubah. */
export async function cancelUnpaidFromPayment(orderId: number, reason: string): Promise<boolean> {
  const order = await getOrderById(orderId);
  if (!order || order.status !== "unpaid") return false;
  let cancelled = false;
  await tx(async (t) => {
    const ok = await transitionOrder(order.id, "unpaid", "cancelled", ", cancelled_at = now(), cancel_reason = $4", [reason], t);
    if (!ok) return;
    cancelled = true;
    await restock(order.id, false, t);
    await addHistory({ orderId: order.id, from: "unpaid", to: "cancelled", actor: "system", note: reason }, t);
  });
  if (cancelled) await invalidateStorefront();
  return cancelled;
}

export async function confirmReceived(orderNumber: string, customerId: number) {
  const order = await getOrderForCustomer(orderNumber, customerId);
  if (!order || order.status !== "shipped") throw conflict("STATUS", "Pesanan belum dalam perjalanan");
  const settings = await getSettings();
  const hold = settings?.affiliateHoldDays ?? 0;
  await tx(async (t) => {
    const ok = await transitionOrder(order.id, "shipped", "completed", ", completed_at = now()", [], t);
    if (!ok) throw conflict("STATUS", "Status pesanan sudah berubah");
    await addHistory({ orderId: order.id, from: "shipped", to: "completed", actor: "customer", customerId, note: "Diterima pembeli" }, t);
    await scheduleReady(order.id, hold, t);
  });
}

export async function requestRefund(orderNumber: string, customerId: number, reason: string) {
  const order = await getOrderForCustomer(orderNumber, customerId);
  if (!order || (order.status !== "paid" && order.status !== "packing")) {
    throw conflict("STATUS", "Refund hanya untuk pesanan yang sudah dibayar atau dikemas");
  }
  if (order.hasPreorder) {
    const close = order.items.find((i) => i.poCloseAt)?.poCloseAt;
    if (close && new Date(close).getTime() <= Date.now()) throw conflict("PO_REFUND_LOCKED", "PO ditutup, refund tidak tersedia");
    if (order.status !== "paid") throw conflict("PO_REFUND_LOCKED", "Pesanan Pre-Order hanya bisa direfund sebelum ditutup dan masih berstatus Dibayar");
  }
  const bank = await getBankAccount(customerId);
  if (!bank) throw conflict("BANK", "Tambah rekening refund dulu");
  await tx(async (t) => {
    const ok = await transitionOrder(order.id, order.status, "cancelled", ", cancelled_at = now(), cancel_reason = $4", [reason], t);
    if (!ok) throw conflict("STATUS", "Status pesanan sudah berubah");
    await createRefund({
      orderId: order.id, customerId, bankAccountId: bank.id, amount: order.grandTotal, reason,
      bankCode: bank.bankCode, accountNumber: bank.accountNumber, accountHolderName: bank.accountHolderName,
    }, t);
    await restock(order.id, true, t);
    await addHistory({ orderId: order.id, from: order.status, to: "cancelled", actor: "customer", customerId, note: reason }, t);
  });
  await invalidateStorefront();
}

export async function adminTransition(orderNumber: string, to: OrderStatus, adminId: number, note?: string) {
  const order = await getOrderByNumber(orderNumber);
  if (!order) throw conflict("NOT_FOUND", "Pesanan tidak ditemukan");
  const from = order.status as OrderStatus;
  if (!ADMIN_TRANSITIONS[from]?.includes(to)) throw conflict("STATUS", "Perubahan status tidak diizinkan");
  if (to === "packing" && order.hasPreorder) {
    const close = order.items.find((i) => i.poCloseAt)?.poCloseAt;
    if (close && new Date(close).getTime() > Date.now()) throw conflict("PO_NOT_CLOSED", "Tunggu PO ditutup");
  }
  if (to === "shipped" && !order.waybill) throw conflict("WAYBILL", "Isi nomor resi dulu");
  const extra =
    to === "paid" ? ", paid_at = now()" :
    to === "packing" ? ", packing_at = now()" :
    to === "shipped" ? ", shipped_at = now()" :
    to === "completed" ? ", completed_at = now()" :
    to === "cancelled" ? ", cancelled_at = now(), cancel_reason = $4" : "";
  const params = to === "cancelled" ? [note ?? "Dibatalkan admin"] : [];
  await tx(async (t) => {
    const ok = await transitionOrder(order.id, from, to, extra, params, t);
    if (!ok) throw conflict("STATUS", "Status pesanan sudah berubah");
    if (to === "cancelled") await restock(order.id, from !== "unpaid", t);
    if (to === "completed") await setCommissionStatus(order.id, "ready", t);
    await addHistory({ orderId: order.id, from, to, actor: "admin", adminId, note }, t);
  });
  if (to === "cancelled") await invalidateStorefront();
  if (to === "paid") {
    recordNotice("ORDER_PAID", order.orderNumber, { phone: order.shipPhone, email: order.guestEmail, customerId: order.customerId }, {
      nama: order.shipRecipientName,
      nominal: rp(order.grandTotal),
      order: order.orderNumber,
      metode: note?.trim() || "Pembayaran manual",
      va_number: "-",
      resi: order.waybill ?? "",
      kurir: order.courierCode,
    });
  }
  if (to === "shipped" && order.waybill) {
    recordNotice("ORDER_SHIPPED", order.orderNumber, { phone: order.shipPhone, email: order.guestEmail, customerId: order.customerId }, {
      nama: order.shipRecipientName,
      nominal: rp(order.grandTotal),
      order: order.orderNumber,
      metode: "",
      va_number: "",
      resi: order.waybill,
      kurir: order.courierCode,
    });
  }
}

export async function saveWaybill(orderNumber: string, waybill: string, adminId: number) {
  const order = await getOrderByNumber(orderNumber);
  if (!order) throw conflict("NOT_FOUND", "Pesanan tidak ditemukan");
  if (order.status !== "packing" && order.status !== "shipped") throw conflict("STATUS", "Resi diisi saat pesanan dikemas");
  await tx(async (t) => {
    await setWaybill(order.id, waybill, t);
    if (order.status === "packing") {
      const ok = await transitionOrder(order.id, "packing", "shipped", ", shipped_at = now()", [], t);
      if (ok) await addHistory({ orderId: order.id, from: "packing", to: "shipped", actor: "admin", adminId, note: waybill }, t);
    }
  });
  await recordNotice("ORDER_SHIPPED", order.orderNumber, { phone: order.shipPhone, email: order.guestEmail, customerId: order.customerId }, {
    nama: order.shipRecipientName,
    nominal: rp(order.grandTotal),
    order: order.orderNumber,
    metode: "",
    va_number: "",
    resi: waybill,
    kurir: order.courierCode,
  });
}
