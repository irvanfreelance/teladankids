import { listCategories } from "@/server/queries/categories";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewProduct() {
  const categories = await listCategories(false);
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">Produk baru</h1>
      <ProductForm categories={categories} />
    </div>
  );
}
