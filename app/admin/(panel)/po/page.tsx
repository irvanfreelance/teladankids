import { listPoProducts } from "@/server/queries/catalog-admin";
import { poMatrix } from "@/server/queries/orders";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PoTable } from "./po-table";

export const instant = false;

export default async function PoPage() {
  const products = await listPoProducts();
  const rows = await Promise.all(
    products.map(async (p) => ({
      ...p,
      matrix: await poMatrix(p.id),
    })),
  );
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Rekap Pre-Order"
        description="Pantau kuota, tutup PO, lalu mulai produksi setelah masa PO berakhir."
      />
      <PoTable rows={rows} />
    </div>
  );
}
