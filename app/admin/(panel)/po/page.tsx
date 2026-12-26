import { listPoProducts } from "@/server/queries/catalog-admin";
import { poMatrix } from "@/server/queries/orders";
import { PoTable } from "@/components/admin/po-table";

export default async function PoPage() {
  const products = await listPoProducts();
  const matrices = await Promise.all(products.map(async (p) => ({ id: p.id, rows: await poMatrix(p.id) })));
  const byId = new Map(matrices.map((m) => [m.id, m.rows]));
  return (
    <PoTable
      rows={products.map((p) => ({
        ...p,
        matrix: (byId.get(p.id) ?? []).map((r) => `${r.label}: ${r.qty}`).join(" · "),
      }))}
    />
  );
}
