import { listPoProducts } from "@/server/queries/catalog-admin";
import { poMatrix } from "@/server/queries/orders";
import { startProduction } from "@/server/admin/actions";
import { fmtDateTime, fmtDateOnly } from "@/lib/format";

export default async function PoPage() {
  const products = await listPoProducts();
  const matrices = await Promise.all(products.map(async (p) => ({ id: p.id, rows: await poMatrix(p.id) })));
  const byId = new Map(matrices.map((m) => [m.id, m.rows]));
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Rekap Pre-Order</h1>
      {products.map((p) => (
        <section key={p.id} className="rounded-theme bg-white p-4">
          <p className="font-bold">{p.name}</p>
          <p className="text-sm text-gray-500">{p.open ? "Dibuka" : "Ditutup"} · tutup {fmtDateTime(p.closeAt)} · kirim {fmtDateOnly(p.estShip)} · {p.ordered}/{p.quota ?? "tanpa batas"}</p>
          <ul className="mt-2 text-sm">{(byId.get(p.id) ?? []).map((r) => <li key={r.label}>{r.label}: {r.qty}</li>)}</ul>
          {!p.open && (
            <form action={startProduction} className="mt-2">
              <input type="hidden" name="id" value={p.id} />
              <button className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Mulai produksi</button>
            </form>
          )}
          {p.open && <p className="mt-2 text-xs text-gray-400">Tunggu PO ditutup</p>}
        </section>
      ))}
    </div>
  );
}
