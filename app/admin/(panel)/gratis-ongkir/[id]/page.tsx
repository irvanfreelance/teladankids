import { notFound } from "next/navigation";
import { getFreeShippingRule } from "@/server/queries/free-shipping";
import { listCategories } from "@/server/queries/categories";
import { FreeShippingForm } from "@/components/admin/free-shipping-form";
import { AdminPageHeader } from "@/components/admin/page-header";

export default async function EditFreeShippingPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [rule, categories] = await Promise.all([getFreeShippingRule(id), listCategories(false)]);
  if (!rule) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader title={`Ubah ${rule.name}`} backHref="/admin/gratis-ongkir" backLabel="Kembali ke daftar aturan" />
      <FreeShippingForm categories={categories} rule={rule} />
    </div>
  );
}
