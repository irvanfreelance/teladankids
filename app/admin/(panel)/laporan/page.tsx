import { salesReport } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";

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
      <h1 className="text-xl font-extrabold">Laporan penjualan</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-theme bg-white p-4">
          <p className="text-xs text-gray-500">Omzet</p>
          <p className="text-lg font-extrabold">{rp(report.summary.omzet)}</p>
        </div>
        <div className="rounded-theme bg-white p-4">
          <p className="text-xs text-gray-500">Ongkir</p>
          <p className="text-lg font-extrabold">{rp(report.summary.shipping)}</p>
        </div>
        <div className="rounded-theme bg-white p-4">
          <p className="text-xs text-gray-500">Total Subsidi Ongkir</p>
          <p className="text-lg font-extrabold text-secondary">{rp(report.summary.shippingSubsidy)}</p>
        </div>
        <div className="rounded-theme bg-white p-4">
          <p className="text-xs text-gray-500">Pesanan</p>
          <p className="text-lg font-extrabold">{report.summary.count}</p>
        </div>
      </div>
      <form className="max-w-md space-y-3" action="/api/admin/reports">
        <label className="block text-sm">Dari<input type="date" name="from" required defaultValue={from} className="mt-1 w-full rounded-theme-sm border px-2 py-1" /></label>
        <label className="block text-sm">Sampai<input type="date" name="to" required defaultValue={to} className="mt-1 w-full rounded-theme-sm border px-2 py-1" /></label>
        <div className="flex gap-2">
          <button name="format" value="xlsx" className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Unduh XLSX</button>
          <button name="format" value="pdf" className="rounded-theme-sm border px-3 py-2 text-sm font-bold">Unduh PDF</button>
        </div>
      </form>
    </div>
  );
}
