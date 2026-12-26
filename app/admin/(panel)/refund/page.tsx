import { listRefunds } from "@/server/queries/refunds";
import { RefundTable } from "@/components/admin/refund-table";

export default async function RefundPage() {
  const rows = await listRefunds(null);
  return <RefundTable rows={rows} />;
}
