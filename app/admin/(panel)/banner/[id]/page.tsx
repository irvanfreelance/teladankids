import { notFound } from "next/navigation";
import { getBannerById } from "@/server/queries/banners";
import { AdminPageHeader } from "@/components/admin/page-header";
import { BannerForm } from "@/components/admin/banner-form";

export default async function EditBannerPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const banner = await getBannerById(id);
  if (!banner) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader title={`Ubah ${banner.title}`} backHref="/admin/banner" backLabel="Kembali ke daftar banner" />
      <BannerForm banner={banner} />
    </div>
  );
}
