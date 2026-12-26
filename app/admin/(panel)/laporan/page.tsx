import { salesReport } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";
import { ReportTable } from "./report-table";

export const instant = false;

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const from = sp.from || today;
  const to = sp.to || from;
  const report = await salesReport(from, to);

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Laporan penjualan" description="Ringkasan omzet, ongkir, dan subsidi pada rentang tanggal." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Omzet" value={rp(report.summary.omzet)} />
        <Metric label="Ongkir" value={rp(report.summary.shipping)} />
        <Metric label="Total Subsidi Ongkir" value={rp(report.summary.shippingSubsidy)} accent />
        <Metric label="Pesanan" value={String(report.summary.count)} />
      </div>

      <AdminFormCard title="Filter dan unduhan">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" method="get">
          <label className="block text-sm">
            Dari
            <input type="date" name="from" required defaultValue={from} className="mt-1 w-full rounded-theme-sm border px-2 py-1.5" />
          </label>
          <label className="block text-sm">
            Sampai
            <input type="date" name="to" required defaultValue={to} className="mt-1 w-full rounded-theme-sm border px-2 py-1.5" />
          </label>
          <div className="flex items-end">
            <button className="rounded-theme-sm bg-gray-900 px-3 py-2 text-sm font-bold text-white">Tampilkan</button>
          </div>
        </form>
        <form className="mt-3 flex flex-wrap gap-2" action="/api/admin/reports">
          <input type="hidden" name="from" value={from} />
          <input type="hidden" name="to" value={to} />
          <button name="format" value="xlsx" className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Unduh XLSX</button>
          <button name="format" value="pdf" className="rounded-theme-sm border px-3 py-2 text-sm font-bold">Unduh PDF</button>
        </form>
      </AdminFormCard>

      <ReportTable rows={report.items} />
    </div>
  );
}

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-lg font-extrabold ${accent ? "text-secondary" : "text-gray-900"}`}>{value}</p>
    </div>
  );
}
