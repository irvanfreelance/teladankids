import { notFound } from "next/navigation";
import { listCategories } from "@/server/queries/categories";
import { getProductByIdAdmin } from "@/server/queries/products";
import { ProductForm } from "@/components/admin/product-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [product, categories] = await Promise.all([getProductByIdAdmin(id), listCategories(false)]);
  if (!product) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Ubah produk" backHref="/admin/produk" backLabel="Kembali ke daftar produk" />
      <ProductForm categories={categories} product={product} />
    </div>
  );
}
