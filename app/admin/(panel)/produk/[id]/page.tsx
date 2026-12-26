import { notFound } from "next/navigation";
import { listCategories } from "@/server/queries/categories";
import { getProductByIdAdmin } from "@/server/queries/products";
import { ProductForm } from "@/components/admin/product-form";
import { FormPage } from "@/components/admin/form-page";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [product, categories] = await Promise.all([getProductByIdAdmin(id), listCategories(false)]);
  if (!product) notFound();
  return (
    <FormPage title="Ubah produk" backHref="/admin/produk">
      <ProductForm categories={categories} product={product} />
    </FormPage>
  );
}
