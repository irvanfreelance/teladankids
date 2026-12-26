import { listCategories } from "@/server/queries/categories";
import { ProductForm } from "@/components/admin/product-form";
import { FormPage } from "@/components/admin/form-page";

export default async function NewProduct() {
  const categories = await listCategories(false);
  return (
    <FormPage title="Produk baru" backHref="/admin/produk">
      <ProductForm categories={categories} />
    </FormPage>
  );
}
