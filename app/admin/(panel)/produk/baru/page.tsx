import { listCategories } from "@/server/queries/categories";
import { ProductForm } from "@/components/admin/product-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export default async function NewProduct() {
  const categories = await listCategories(false);
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Produk baru" backHref="/admin/produk" backLabel="Kembali ke daftar produk" />
      <ProductForm categories={categories} />
    </div>
  );
}
