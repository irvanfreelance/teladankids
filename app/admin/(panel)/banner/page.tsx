import { listAllBanners } from "@/server/queries/banners";
import { BannerAdmin } from "@/components/admin/banner-table";
import { resolveAdminTab } from "@/lib/admin-tabs";

const BANNER_TABS = ["daftar", "urutan"] as const;

export default async function BannerPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [banners, sp] = await Promise.all([listAllBanners(), searchParams]);
  return <BannerAdmin rows={banners} tab={resolveAdminTab(sp.tab, BANNER_TABS)} />;
}
