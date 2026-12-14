import Link from "next/link";
import { listAdminProducts } from "@/server/queries/catalog-admin";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";

export default async function AdminProducts() {
  const products = await listAdminProducts();
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Produk</h1>
        <Link href="/admin/produk/baru" className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Tambah</Link>
      </div>
      <ul className="space-y-2">
        {products.map((p) => (
          <li key={p.id} className="rounded-theme bg-white p-3 text-sm">
            <Link href={`/admin/produk/${p.id}`} className="font-bold">{p.name}</Link>
            <p className="text-gray-500">{p.category} · {p.status} · {p.saleType === "preorder" ? `PO tutup ${fmtDateTime(p.poCloseAt)} · ${p.poOrdered}/${p.poQuota ?? "∞"}` : rp(p.basePrice)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
