import { listFreeShippingRules } from "@/server/queries/free-shipping";
import { AdminPageHeader } from "@/components/admin/page-header";
import { FreeShippingTable } from "./rules-table";

export const instant = false;

export default async function FreeShippingAdminPage() {
  const rules = await listFreeShippingRules();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Gratis Ongkir"
        description="Aturan di halaman ini menjadi sumber utama subsidi ongkir. Ambang di Pengaturan hanya dipakai jika belum ada aturan aktif."
        actionHref="/admin/gratis-ongkir/baru"
        actionLabel="+ Tambah aturan"
      />
      <FreeShippingTable rows={rules} />
    </div>
  );
}
