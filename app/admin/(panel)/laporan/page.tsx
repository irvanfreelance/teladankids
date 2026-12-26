import { salesReport } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";
import { LaporanTable } from "@/components/admin/laporan-table";
import { RevenueTrendChart, SubsidyCompareChart, TopProductsChart } from "@/components/admin/charts";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { resolveAdminTab } from "@/lib/admin-tabs";

const LAPORAN_TABS = ["grafik", "transaksi"] as const;

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; tab?: string | string[] }>;
}) {
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const from = sp.from || today;
  const to = sp.to || from;
  const tab = resolveAdminTab(sp.tab, LAPORAN_TABS);
  const report = await salesReport(from, to);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Laporan penjualan</h1>
      <form className="flex flex-wrap items-end gap-3 rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        {tab !== LAPORAN_TABS[0] ? <input type="hidden" name="tab" value={tab} /> : null}
        <label className="text-sm">Dari<input type="date" name="from" required defaultValue={from} className="mt-1 block rounded-theme-sm border px-2 py-1" /></label>
        <label className="text-sm">Sampai<input type="date" name="to" required defaultValue={to} className="mt-1 block rounded-theme-sm border px-2 py-1" /></label>
        <button className="rounded-theme-sm bg-gray-900 px-3 py-2 text-sm font-bold text-white">Tampilkan</button>
        <a href={`/api/admin/reports?from=${from}&to=${to}&format=xlsx`} className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Unduh XLSX</a>
        <a href={`/api/admin/reports?from=${from}&to=${to}&format=pdf`} className="rounded-theme-sm border px-3 py-2 text-sm font-bold">Unduh PDF</a>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Omzet" value={rp(report.summary.omzet)} />
        <Kpi label="Ongkir" value={rp(report.summary.shipping)} />
        <Kpi label="Total Subsidi Ongkir" value={rp(report.summary.shippingSubsidy)} accent />
        <Kpi label="Pesanan" value={String(report.summary.count)} />
      </div>
      <AdminTabs
        ariaLabel="Bagian laporan"
        activeId={tab}
        defaultTabId={LAPORAN_TABS[0]}
        preserve={{ from, to }}
        tabs={[
          {
            id: "grafik",
            label: "Grafik",
            content: (
              <div className="space-y-4">
                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                    <h2 className="mb-3 font-bold">Tren omzet periode</h2>
                    <RevenueTrendChart data={report.daily} />
                  </section>
                  <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                    <h2 className="mb-3 font-bold">Omzet vs subsidi ongkir</h2>
                    <SubsidyCompareChart data={report.daily.map((d) => ({ label: d.day, omzet: d.omzet, subsidi: d.subsidi }))} />
                  </section>
                </div>
                <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                  <h2 className="mb-3 font-bold">Produk terlaris</h2>
                  <TopProductsChart data={report.topProducts.map((p) => ({ name: p.name, omzet: p.omzet }))} />
                </section>
              </div>
            ),
          },
          {
            id: "transaksi",
            label: "Transaksi",
            count: report.items.length,
            content: <LaporanTable rows={report.items} />,
          },
        ]}
      />
    </div>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-lg font-extrabold ${accent ? "text-secondary" : ""}`}>{value}</p>
    </div>
  );
}
