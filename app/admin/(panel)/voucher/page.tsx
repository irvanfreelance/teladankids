import { listAllVouchers } from "@/server/queries/vouchers";
import { AdminPageHeader } from "@/components/admin/page-header";
import { VouchersTable } from "./vouchers-table";

export const instant = false;

export default async function VoucherPage() {
  const vouchers = await listAllVouchers();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Voucher"
        description="Kelola kode diskon, kuota, dan masa berlaku."
        actionHref="/admin/voucher/baru"
        actionLabel="+ Tambah voucher"
      />
      <VouchersTable rows={vouchers} />
    </div>
  );
}
