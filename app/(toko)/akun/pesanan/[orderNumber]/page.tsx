import { notFound, redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { getOrderForCustomer, listHistory } from "@/server/queries/orders";
import { refundForOrder } from "@/server/queries/refunds";
import { getCustomer } from "@/server/queries/customers";
import { listReviewableItems } from "@/server/queries/reviews";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { ORDER_STATUS_LABEL, type OrderStatus, REFUND_LABEL } from "@/lib/status";
import { cancelOrder, receiveOrder, refundOrder, submitReview } from "@/server/account/actions";
import { trackShipment } from "@/server/services/shipping.service";

export default async function OrderDetail({ params }: { params: Promise<{ orderNumber: string }> }) {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  const { orderNumber } = await params;
  const order = await getOrderForCustomer(orderNumber, session.customerId);
  if (!order) notFound();
  const [history, refund, me, reviewable] = await Promise.all([
    listHistory(order.id),
    refundForOrder(order.id),
    getCustomer(session.customerId),
    order.status === "completed" ? listReviewableItems(order.orderNumber, session.customerId) : Promise.resolve([]),
  ]);
  let tracking: { time: string; description: string }[] = [];
  if (order.waybill) {
    try { tracking = await trackShipment(order.waybill, order.courierCode); } catch { tracking = []; }
  }
  // Tanggal tutup PO dibandingkan dengan waktu request; halaman ini dinamis.
  // eslint-disable-next-line react-hooks/purity -- perlu waktu saat request untuk kunci refund PO
  const poLocked = order.hasPreorder && order.items.some((i) => i.poCloseAt && new Date(i.poCloseAt).getTime() <= Date.now());
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">{order.orderNumber}</h1>
      <StatusBadge status={order.status} />
      <p>{order.shipRecipientName} · {order.shipPhone}</p>
      <p className="text-sm">{order.shipAddressLine}, {order.shipCity} {order.shipPostalCode}</p>
      <p className="text-sm">{order.courierLabel}{order.waybill ? ` · resi ${order.waybill}` : ""}</p>
      {order.hasPreorder && <p className="text-sm">Pre-Order · estimasi kirim {order.poEstShipDate ?? "-"}</p>}
      <ul>{order.items.map((i) => <li key={i.id} className="text-sm">{i.productName} ({i.variantLabel}) × {i.quantity} · {rp(i.lineTotal)}</li>)}</ul>
      <div className="space-y-1 text-sm">
        <p>Subtotal {rp(order.subtotal)}</p>
        {order.discountTotal > 0 && <p>Diskon -{rp(order.discountTotal)}</p>}
        <p>Ongkir {rp(order.shippingCost)}</p>
        {order.shippingDiscount > 0 && (
          <p>
            Subsidi Ongkir (-{rp(order.shippingDiscount)})
            {order.freeShippingRuleName ? ` · ${order.freeShippingRuleName}` : order.voucherCode ? ` · ${order.voucherCode}` : ""}
          </p>
        )}
        <p className="font-extrabold">Total {rp(order.grandTotal)}</p>
      </div>
      <ol className="space-y-1 text-sm">
        {history.map((h, i) => <li key={i}>{fmtDateTime(h.at)} · {ORDER_STATUS_LABEL[h.to as OrderStatus] ?? h.to}</li>)}
        {tracking.map((t, i) => <li key={`t${i}`}>{t.time} · {t.description}</li>)}
      </ol>
      {refund && <p className="text-sm">Refund: {REFUND_LABEL[refund.status] ?? refund.status}</p>}
      {order.status === "unpaid" && (
        <form action={cancelOrder}><input type="hidden" name="order" value={order.orderNumber} /><button className="text-sm text-red-600">Batalkan pesanan</button></form>
      )}
      {order.status === "shipped" && (
        <form action={receiveOrder}><input type="hidden" name="order" value={order.orderNumber} /><button className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Pesanan diterima</button></form>
      )}
      {(order.status === "paid" || order.status === "packing") && (
        poLocked ? <p className="text-sm text-gray-500">PO ditutup, refund tidak tersedia</p> : (
          <form action={refundOrder} className="space-y-2">
            <input type="hidden" name="order" value={order.orderNumber} />
            <input name="reason" placeholder="Alasan refund" className="w-full rounded-theme-sm border px-3 py-2 text-sm" required />
            <button className="text-sm font-bold text-red-600">Ajukan refund</button>
          </form>
        )
      )}
      {reviewable.filter((i) => !i.reviewed).map((item) => (
        <form key={item.orderItemId} action={submitReview} className="rounded-theme bg-white p-3">
          <input type="hidden" name="itemId" value={item.orderItemId} />
          <input type="hidden" name="productId" value={item.productId} />
          <input type="hidden" name="name" value={me?.name ?? "Pembeli"} />
          <p className="text-sm font-bold">{item.productName}</p>
          <select name="rating" className="mt-2 rounded-theme-sm border px-2 py-1 text-sm" defaultValue="5">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} bintang</option>)}
          </select>
          <textarea name="comment" className="mt-2 w-full rounded-theme-sm border px-2 py-1 text-sm" placeholder="Ulasan" />
          <button className="mt-2 text-sm font-bold text-primary">Kirim ulasan</button>
        </form>
      ))}
    </div>
  );
}
