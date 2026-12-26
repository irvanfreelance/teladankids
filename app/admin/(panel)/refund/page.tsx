import Link from "next/link";
import { listRefunds } from "@/server/queries/refunds";
import { AdminPageHeader } from "@/components/admin/page-header";
import { RefundsTable } from "./refunds-table";
import { REFUND_LABEL } from "@/lib/status";

export const instant = false;

const STATUSES = ["requested", "approved", "transferred", "rejected"] as const;

export default async function RefundPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const status = (await searchParams).status ?? null;
  const rows = await listRefunds(status);
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Refund" description="Proses pengajuan refund: setujui, transfer, atau tolak." />
      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/refund"
          className={`rounded-full px-3 py-1 text-xs font-bold ${!status ? "bg-gray-900 text-white" : "bg-white text-gray-700 border border-gray-200"}`}
        >
          Semua
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/refund?status=${s}`}
            className={`rounded-full px-3 py-1 text-xs font-bold ${status === s ? "bg-gray-900 text-white" : "bg-white text-gray-700 border border-gray-200"}`}
          >
            {REFUND_LABEL[s]}
          </Link>
        ))}
      </div>
      <RefundsTable rows={rows} />
    </div>
  );
}
