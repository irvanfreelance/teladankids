import { listCategories } from "@/server/queries/categories";
import { KategoriAdmin } from "@/components/admin/kategori-admin";

export default async function KategoriPage() {
  const categories = await listCategories(false);
  return <KategoriAdmin rows={categories} />;
}
