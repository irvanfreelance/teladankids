import Link from "next/link";
import { listAdminOrders } from "@/server/queries/orders";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { changeOrder, saveResi } from "@/server/admin/actions";
import { ADMIN_TRANSITIONS, type OrderStatus } from "@/lib/status";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; po?: string }> }) {
  const sp = await searchParams;
  const data = await listAdminOrders({
    status: sp.status,
    q: sp.q,
    preorder: sp.po === "1",
    limit: 40,
    offset: 0,
  });
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">Pesanan</h1>
      <form className="mb-4 flex flex-wrap gap-2 text-sm">
        <input name="q" defaultValue={sp.q} placeholder="Nomor / nama" className="rounded-theme-sm border px-2 py-1" />
        <select name="status" defaultValue={sp.status ?? ""} className="rounded-theme-sm border px-2 py-1">
          <option value="">Semua status</option>
          {["unpaid", "paid", "packing", "shipped", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-1"><input type="checkbox" name="po" value="1" defaultChecked={sp.po === "1"} /> Pre-Order</label>
        <button className="rounded-theme-sm bg-gray-900 px-3 py-1 text-white">Filter</button>
        <Link href={`/api/admin/labels?numbers=${data.items.filter((o) => o.waybill).map((o) => o.orderNumber).join(",")}`} className="rounded-theme-sm border px-3 py-1">Cetak label terpilih</Link>
      </form>
      <ul className="space-y-3">
        {data.items.map((o) => (
          <li key={o.id} className="rounded-theme bg-white p-3 text-sm">
            <div className="flex justify-between"><span className="font-bold">{o.orderNumber}</span><StatusBadge status={o.status} /></div>
            <p>{o.shipRecipientName} · {rp(o.grandTotal)}{o.hasPreorder ? " · PO" : ""}</p>
            <p className="text-gray-500">{o.courierLabel} {o.waybill ?? ""}</p>
            {o.waybill && <a className="text-primary" href={`/api/admin/labels?numbers=${o.orderNumber}`}>Cetak label</a>}
            <form action={saveResi} className="mt-2 flex gap-2">
              <input type="hidden" name="order" value={o.orderNumber} />
              <input name="waybill" placeholder="Nomor resi" className="rounded-theme-sm border px-2 py-1" defaultValue={o.waybill ?? ""} />
              <button className="font-bold">Simpan resi</button>
            </form>
            <form action={changeOrder} className="mt-2 flex gap-2">
              <input type="hidden" name="order" value={o.orderNumber} />
              <select name="to" className="rounded-theme-sm border px-2 py-1">
                {(ADMIN_TRANSITIONS[o.status as OrderStatus] ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <button className="font-bold">Ubah status</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
