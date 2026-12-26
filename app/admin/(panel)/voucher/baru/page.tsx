import { FormPage } from "@/components/admin/form-page";
import { VoucherForm } from "@/components/admin/voucher-form";

export default function NewVoucherPage() {
  return (
    <FormPage title="Voucher baru" backHref="/admin/voucher">
      <VoucherForm />
    </FormPage>
  );
}
