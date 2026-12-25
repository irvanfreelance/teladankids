import Link from "next/link";
import { listPricePromos, listPromoProductOptions } from "@/server/queries/price-promos";
import { listCategories } from "@/server/queries/categories";
import { removePricePromo, togglePricePromo } from "@/server/admin/actions";
import { PricePromoForm } from "@/components/admin/price-promo-form";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { PRICE_PROMO_STATUS_LABEL, scheduleStatus } from "@/lib/schedule";

export default async function PricePromoAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const sp = await searchParams;
  const [promos, categories, products] = await Promise.all([
    listPricePromos(),
    listCategories(false),
    listPromoProductOptions(),
  ]);
  const editing = sp.edit ? promos.find((p) => p.id === Number(sp.edit)) ?? null : null;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Promo Harga</h1>
      <ul className="space-y-2">
        {promos.map((promo) => {
          const status = scheduleStatus(promo.isActive, promo.startsAt, promo.endsAt);
          const target =
            promo.scopeType === "all"
              ? "Semua produk"
              : promo.scopeType === "categories"
                ? `${promo.categoryIds.length} kategori`
                : `${promo.productIds.length} produk`;
          return (
            <li key={promo.id} className="rounded-theme bg-white p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{promo.name}{promo.badgeLabel ? ` · ${promo.badgeLabel}` : ""}</p>
                  <p className="text-gray-600">
                    {promo.discountType === "percent" ? `${promo.discountValue}%` : rp(promo.discountValue)}
                    {promo.maxDiscount ? ` · maks. ${rp(promo.maxDiscount)}` : ""}
                    {" · "}{target}
                  </p>
                  <p className="text-xs text-gray-500">{fmtDateTime(promo.startsAt)} – {fmtDateTime(promo.endsAt)} · Prioritas {promo.priority}</p>
                </div>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold">{PRICE_PROMO_STATUS_LABEL[status]}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link href={`/admin/promo-harga?edit=${promo.id}`} className="font-semibold text-primary">Edit</Link>
                <form action={togglePricePromo}>
                  <input type="hidden" name="id" value={promo.id} />
                  <input type="hidden" name="active" value={promo.isActive ? "0" : "1"} />
                  <button className="font-semibold text-gray-700">{promo.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
                </form>
                <form action={removePricePromo}>
                  <input type="hidden" name="id" value={promo.id} />
                  <button className="font-semibold text-red-600">Hapus</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      <h2 className="font-bold">{editing ? `Ubah ${editing.name}` : "Promo baru"}</h2>
      <PricePromoForm categories={categories} products={products} promo={editing} />
    </div>
  );
}
