import { AdminPageHeader } from "@/components/admin/page-header";
import { BannerForm } from "@/components/admin/banner-form";

export default function NewBannerPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Banner baru" backHref="/admin/banner" backLabel="Kembali ke daftar banner" />
      <BannerForm />
    </div>
  );
}
