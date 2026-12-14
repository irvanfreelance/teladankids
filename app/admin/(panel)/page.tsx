import { dashboard } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";

export default async function AdminHome() {
  const data = await dashboard();
  const max = Math.max(...data.series.map((d) => d.omzet), 1);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Dasbor</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card label="Omzet 30 hari" value={rp(data.omzet)} />
        <Card label="Pesanan lunas" value={String(data.orders)} />
        <Card label="Perlu dikemas" value={String(data.needPack)} />
      </div>
      <section className="rounded-theme bg-white p-4">
        <h2 className="mb-3 font-bold">Penjualan 30 hari</h2>
        <div className="flex h-32 items-end gap-1">
          {data.series.map((d) => (
            <div key={d.day} title={`${d.day} ${rp(d.omzet)}`} className="flex-1 rounded-t bg-primary" style={{ height: `${Math.max(4, (d.omzet / max) * 100)}%` }} />
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-2 font-bold">Stok menipis</h2>
        <ul className="space-y-1 text-sm">{data.low.map((l) => <li key={l.sku}>{l.name} {l.label} · sisa {l.available}</li>)}</ul>
      </section>
      <section>
        <h2 className="mb-2 font-bold">Produk teratas</h2>
        <ul className="space-y-1 text-sm">{data.top.map((t) => <li key={t.name}>{t.name} · {t.qty} pcs · {rp(t.omzet)}</li>)}</ul>
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return <div className="rounded-theme bg-white p-4"><p className="text-xs text-gray-500">{label}</p><p className="text-xl font-extrabold">{value}</p></div>;
}
