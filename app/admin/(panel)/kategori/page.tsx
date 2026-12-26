import { listCategories } from "@/server/queries/categories";
import { KategoriAdmin } from "@/components/admin/kategori-admin";
import { resolveAdminTab } from "@/lib/admin-tabs";

const KATEGORI_TABS = ["daftar", "urutan"] as const;

export default async function KategoriPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [categories, sp] = await Promise.all([listCategories(false), searchParams]);
  return <KategoriAdmin rows={categories} tab={resolveAdminTab(sp.tab, KATEGORI_TABS)} />;
}
