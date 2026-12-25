import { dashboard } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";

export const instant = false;

export default async function AdminHome() {
  const data = await dashboard();
  const max = Math.max(...data.series.map((d) => d.omzet), 1);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-gray-900">Dasbor</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card label="Omzet 30 hari" value={rp(data.omzet)} />
        <Card label="Pesanan lunas" value={String(data.orders)} />
        <Card label="Perlu dikemas" value={String(data.needPack)} />
      </div>
      <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
        <h2 className="mb-4 font-bold text-gray-900">Penjualan 30 hari</h2>
        <div className="flex h-36 items-end gap-1">
          {data.series.map((d) => (
            <div key={d.day} title={`${d.day} ${rp(d.omzet)}`} className="flex-1 rounded-t bg-primary" style={{ height: `${Math.max(4, (d.omzet / max) * 100)}%` }} />
          ))}
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
          <h2 className="mb-3 font-bold text-gray-900">Stok menipis</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            {data.low.map((l) => (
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
