import { notFound } from "next/navigation";
import { listCategories } from "@/server/queries/categories";
import { getProductByIdAdmin } from "@/server/queries/products";
import { ProductForm } from "@/components/admin/product-form";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [product, categories] = await Promise.all([getProductByIdAdmin(id), listCategories(false)]);
  if (!product) notFound();
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">Ubah produk</h1>
      <ProductForm categories={categories} product={product} />
    </div>
  );
}
