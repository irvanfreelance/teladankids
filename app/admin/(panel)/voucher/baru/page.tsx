import { AdminPageHeader } from "@/components/admin/page-header";
import { VoucherForm } from "@/components/admin/voucher-form";

export default function NewVoucherPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Voucher baru" backHref="/admin/voucher" backLabel="Kembali ke daftar voucher" />
      <VoucherForm />
    </div>
  );
}
