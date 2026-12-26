import { listAllBanners } from "@/server/queries/banners";
import { BannerAdmin } from "@/components/admin/banner-table";

export default async function BannerPage() {
  const banners = await listAllBanners();
  return <BannerAdmin rows={banners} />;
}
