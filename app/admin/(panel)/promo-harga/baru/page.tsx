import { listCategories } from "@/server/queries/categories";
import { listPromoProductOptions } from "@/server/queries/price-promos";
import { FormPage } from "@/components/admin/form-page";
import { PricePromoForm } from "@/components/admin/price-promo-form";

export default async function NewPromoPage() {
  const [categories, products] = await Promise.all([listCategories(false), listPromoProductOptions()]);
  return (
    <FormPage title="Promo harga baru" backHref="/admin/promo-harga">
      <PricePromoForm categories={categories} products={products} />
    </FormPage>
  );
}
