import { listAllBanners } from "@/server/queries/banners";
import { AdminPageHeader } from "@/components/admin/page-header";
import { BannersTable } from "./banners-table";

export const instant = false;

export default async function BannerPage() {
  const banners = await listAllBanners();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Banner"
        description="Kelola banner beranda, urutan tampil, dan status aktif."
        actionHref="/admin/banner/baru"
        actionLabel="+ Tambah banner"
      />
      <BannersTable rows={banners} />
    </div>
  );
}
