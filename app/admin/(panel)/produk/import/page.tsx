import { listCategories } from "@/server/queries/categories";
import { FormPage } from "@/components/admin/form-page";
import { ProductImportPanel } from "@/components/admin/product-import";

export default async function ProductImportPage() {
  const categories = await listCategories(false);
  return (
    <FormPage title="Import Excel Produk" backHref="/admin/produk">
      <ProductImportPanel categorySlugs={categories.map((c) => c.slug)} />
    </FormPage>
  );
}
