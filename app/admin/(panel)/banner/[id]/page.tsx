import { notFound } from "next/navigation";
import { getBanner } from "@/server/queries/banners";
import { FormPage } from "@/components/admin/form-page";
import { BannerForm } from "@/components/admin/banner-form";

export default async function EditBannerPage({ params }: { params: Promise<{ id: string }> }) {
  const banner = await getBanner(Number((await params).id));
  if (!banner) notFound();
  return (
    <FormPage title={`Ubah ${banner.title}`} backHref="/admin/banner">
      <BannerForm banner={banner} />
    </FormPage>
  );
}
