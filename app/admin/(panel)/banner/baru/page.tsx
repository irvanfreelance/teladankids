import { FormPage } from "@/components/admin/form-page";
import { BannerForm } from "@/components/admin/banner-form";

export default function NewBannerPage() {
  return (
    <FormPage title="Banner baru" backHref="/admin/banner">
      <BannerForm />
    </FormPage>
  );
}
