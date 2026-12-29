import Link from "next/link";
import { listAdminOrders } from "@/server/queries/orders";
import { changeOrder, saveResi } from "@/server/admin/actions";
import { OrdersTable } from "./orders-table";
import { Select } from "@/components/ui/fields";

export const instant = false;

const PAGE_SIZE = 10;

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; po?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const data = await listAdminOrders({
    status: sp.status,
    q: sp.q,
    preorder: sp.po === "1",
    limit: PAGE_SIZE,
    offset,
  });

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const startRow = data.total === 0 ? 0 : offset + 1;
  const endRow = Math.min(offset + data.items.length, data.total);

  function pageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (sp.q) params.set("q", sp.q);
    if (sp.status) params.set("status", sp.status);
    if (sp.po === "1") params.set("po", "1");
    if (targetPage > 1) params.set("page", String(targetPage));
    const qs = params.toString();
    return qs ? `/admin/pesanan?${qs}` : "/admin/pesanan";
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-gray-900">Pesanan</h1>

      <form className="flex flex-wrap items-center gap-2 rounded-theme border border-gray-100 bg-white p-3 text-sm shadow-xs">
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Cari nomor pesanan / nama..."
          className="min-w-[200px] flex-1 rounded-theme-sm border border-gray-200 px-3 py-1.5 md:flex-none"
        />
        <div className="min-w-[180px]">
          <Select name="status" defaultValue={sp.status ?? ""} className="py-1.5">
            <option value="">Semua status</option>
            {["unpaid", "paid", "packing", "shipped", "completed", "cancelled"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex items-center gap-1.5 px-2 text-gray-700">
          <input type="checkbox" name="po" value="1" defaultChecked={sp.po === "1"} /> Pre-Order
        </label>
        <button className="rounded-theme-sm bg-gray-900 px-4 py-1.5 font-medium text-white hover:bg-gray-800">Filter</button>
      </form>

      {/* Desktop Table Grid & Mobile Compact Cards */}
      <OrdersTable items={data.items} offset={offset} saveResiAction={saveResi} changeOrderAction={changeOrder} />

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-theme border border-gray-100 bg-white px-4 py-3 text-xs text-gray-600 shadow-xs">
        <p>
          Menampilkan <span className="font-semibold text-gray-900">{startRow}</span>–
          <span className="font-semibold text-gray-900">{endRow}</span> dari{" "}
          <span className="font-semibold text-gray-900">{data.total}</span> pesanan (Halaman {page} / {totalPages})
        </p>
        <div className="flex items-center gap-1.5">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50">
              &laquo; Sebelumnya
            </Link>
          ) : (
            <span className="rounded border border-gray-100 px-3 py-1.5 text-gray-300">&laquo; Sebelumnya</span>
          )}
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className="rounded border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50">
              Berikutnya &raquo;
            </Link>
          ) : (
            <span className="rounded border border-gray-100 px-3 py-1.5 text-gray-300">Berikutnya &raquo;</span>
          )}
        </div>
      </div>
    </div>
  );
}
