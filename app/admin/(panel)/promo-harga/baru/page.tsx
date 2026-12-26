import { listPromoProductOptions } from "@/server/queries/price-promos";
import { listCategories } from "@/server/queries/categories";
import { PricePromoForm } from "@/components/admin/price-promo-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export default async function NewPricePromoPage() {
  const [categories, products] = await Promise.all([listCategories(false), listPromoProductOptions()]);
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Promo harga baru" backHref="/admin/promo-harga" backLabel="Kembali ke daftar promo" />
      <PricePromoForm categories={categories} products={products} />
    </div>
  );
}
