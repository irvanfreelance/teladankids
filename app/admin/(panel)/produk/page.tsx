import Link from "next/link";
import { listAdminProducts } from "@/server/queries/catalog-admin";
import { listLivePricePromos } from "@/server/queries/price-promos";
import { resolvePrice } from "@/lib/pricing";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";

export default async function AdminProducts() {
  const [products, promos] = await Promise.all([listAdminProducts(), listLivePricePromos()]);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Produk</h1>
        <Link href="/admin/produk/baru" className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Tambah</Link>
      </div>
      <ul className="space-y-2">
        {products.map((p) => {
          const priced = resolvePrice({
            basePrice: p.basePrice,
            priceOverride: null,
            productCompare: p.comparePrice,
            variantCompare: null,
            productId: p.id,
            categoryId: p.categoryId,
            promos,
          });
          return (
            <li key={p.id} className="rounded-theme bg-white p-3 text-sm">
              <Link href={`/admin/produk/${p.id}`} className="font-bold">{p.name}</Link>
              <p className="text-gray-500">
                {p.category} · {p.status}
                {p.saleType === "preorder" ? ` · PO tutup ${fmtDateTime(p.poCloseAt)} · ${p.poOrdered}/${p.poQuota ?? "∞"}` : ""}
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-2">
                <b className="text-secondary">{rp(priced.price)}</b>
                {priced.comparePrice && priced.comparePrice > priced.price && (
                  <>
                    <s className="text-xs text-gray-400">{rp(priced.comparePrice)}</s>
                    <span className="rounded bg-secondary-soft px-1.5 text-xs font-bold text-secondary">-{priced.discountPercent}%</span>
                  </>
                )}
                {priced.activePromo && (
                  <span className="rounded bg-primary-soft px-1.5 text-xs font-bold text-primary">
                    {priced.activePromo.badgeLabel || priced.activePromo.name}
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
