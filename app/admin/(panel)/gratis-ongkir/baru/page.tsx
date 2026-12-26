import { listCategories } from "@/server/queries/categories";
import { FreeShippingForm } from "@/components/admin/free-shipping-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export default async function NewFreeShippingPage() {
  const categories = await listCategories(false);
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Aturan gratis ongkir baru" backHref="/admin/gratis-ongkir" backLabel="Kembali ke daftar aturan" />
      <FreeShippingForm categories={categories} />
    </div>
  );
}
