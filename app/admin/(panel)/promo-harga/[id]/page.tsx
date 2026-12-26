import { notFound } from "next/navigation";
import { getPricePromo, listPromoProductOptions } from "@/server/queries/price-promos";
import { listCategories } from "@/server/queries/categories";
import { FormPage } from "@/components/admin/form-page";
import { PricePromoForm } from "@/components/admin/price-promo-form";

export default async function EditPromoPage({ params }: { params: Promise<{ id: string }> }) {
  const [promo, categories, products] = await Promise.all([
    getPricePromo(Number((await params).id)),
    listCategories(false),
    listPromoProductOptions(),
  ]);
  if (!promo) notFound();
  return (
    <FormPage title={`Ubah ${promo.name}`} backHref="/admin/promo-harga">
      <PricePromoForm categories={categories} products={products} promo={promo} />
    </FormPage>
  );
}
