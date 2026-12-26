import { notFound } from "next/navigation";
import { getPricePromo, listPromoProductOptions } from "@/server/queries/price-promos";
import { listCategories } from "@/server/queries/categories";
import { PricePromoForm } from "@/components/admin/price-promo-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export default async function EditPricePromoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [promo, categories, products] = await Promise.all([
    getPricePromo(id),
    listCategories(false),
    listPromoProductOptions(),
  ]);
  if (!promo) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader title={`Ubah ${promo.name}`} backHref="/admin/promo-harga" backLabel="Kembali ke daftar promo" />
      <PricePromoForm categories={categories} products={products} promo={promo} />
    </div>
  );
}
