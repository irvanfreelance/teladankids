import { listPricePromos } from "@/server/queries/price-promos";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PricePromosTable } from "./promos-table";

export const instant = false;

export default async function PricePromoAdminPage() {
  const promos = await listPricePromos();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Promo Harga"
        description="Jadwalkan harga coret untuk semua produk, kategori, atau produk pilihan."
        actionHref="/admin/promo-harga/baru"
        actionLabel="+ Tambah promo"
      />
      <PricePromosTable rows={promos} />
    </div>
  );
}
