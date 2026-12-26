import { listPricePromos } from "@/server/queries/price-promos";
import { PromoTable } from "@/components/admin/promo-table";
import { PRICE_PROMO_STATUS_LABEL, scheduleStatus } from "@/lib/schedule";
import { rp } from "@/lib/money";

export default async function PricePromoAdminPage() {
  const promos = await listPricePromos();
  const rows = promos.map((promo) => {
    const status = scheduleStatus(promo.isActive, promo.startsAt, promo.endsAt);
    const tone = status === "aktif" ? "green" : status === "terjadwal" ? "blue" : status === "berakhir" ? "amber" : "gray";
    const target = promo.scopeType === "all" ? "Semua produk" : promo.scopeType === "categories" ? `${promo.categoryIds.length} kategori` : `${promo.productIds.length} produk`;
    return {
      id: promo.id,
      name: promo.name,
      badgeLabel: promo.badgeLabel,
      discountLabel: promo.discountType === "percent" ? `${promo.discountValue}%` : rp(promo.discountValue),
      target,
      isActive: promo.isActive,
      statusLabel: PRICE_PROMO_STATUS_LABEL[status],
      statusTone: tone as "green" | "amber" | "gray" | "blue",
    };
  });
  return <PromoTable rows={rows} />;
}
