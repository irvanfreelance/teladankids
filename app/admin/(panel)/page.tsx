import Link from "next/link";
import { dashboard } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";
import { RevenueTrendChart, StatusPieChart, TopProductsChart } from "@/components/admin/charts";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/status";

export const instant = false;

export default async function AdminHome() {
  const data = await dashboard();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-gray-900">Dasbor</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/admin/pesanan" className="rounded-theme-sm border bg-white px-3 py-1.5 font-semibold">Pesanan</Link>
          <Link href="/admin/produk/baru" className="rounded-theme-sm bg-primary px-3 py-1.5 font-bold text-on-primary">Tambah produk</Link>
          <Link href="/admin/laporan" className="rounded-theme-sm border bg-white px-3 py-1.5 font-semibold">Laporan</Link>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="Omzet 30 hari" value={rp(data.omzet)} />
        <Card label="Pesanan lunas" value={String(data.orders)} />
        <Card label="Perlu dikemas" value={String(data.needPack)} />
        <Card label="Subsidi ongkir" value={rp(data.shippingSubsidy)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="mb-4 font-bold text-gray-900">Tren omzet 30 hari</h2>
          <RevenueTrendChart data={data.series} />
        </section>
        <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="mb-4 font-bold text-gray-900">Sebaran status pesanan</h2>
          <StatusPieChart data={data.statuses.map((s) => ({ name: ORDER_STATUS_LABEL[s.status as OrderStatus] ?? s.status, value: s.count }))} />
        </section>
      </div>
      <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
        <h2 className="mb-4 font-bold text-gray-900">Produk teratas</h2>
        <TopProductsChart data={data.top.map((t) => ({ name: t.name, omzet: t.omzet }))} />
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="mb-3 font-bold text-gray-900">Stok menipis</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            {data.low.length === 0 ? <li className="text-gray-500">Tidak ada stok menipis.</li> : data.low.map((l) => (
              <li key={l.sku} className="flex items-center justify-between gap-2 border-b border-gray-50 pb-1.5 last:border-0">
                <span className="truncate">{l.name} {l.label}</span>
                <span className="shrink-0 font-semibold text-amber-600">sisa {l.available}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="mb-3 font-bold text-gray-900">Produk teratas</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            {data.top.map((t) => (
              <li key={t.name} className="flex items-center justify-between gap-2 border-b border-gray-50 pb-1.5 last:border-0">
                <span className="truncate">{t.name}</span>
                <span className="shrink-0 font-semibold text-gray-900">{t.qty} pcs · {rp(t.omzet)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 truncate text-2xl font-extrabold text-gray-900">{value}</p>
    </div>
  );
}
