import { listAllVouchers } from "@/server/queries/vouchers";
import { VoucherTable } from "@/components/admin/voucher-table";

export default async function VoucherPage() {
  const vouchers = await listAllVouchers();
  return <VoucherTable rows={vouchers} />;
}
