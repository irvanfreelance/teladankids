import { notFound } from "next/navigation";
import { getFreeShippingRule } from "@/server/queries/free-shipping";
import { listCategories } from "@/server/queries/categories";
import { FormPage } from "@/components/admin/form-page";
import { FreeShippingForm } from "@/components/admin/free-shipping-form";

export default async function EditFreeShippingPage({ params }: { params: Promise<{ id: string }> }) {
  const [rule, categories] = await Promise.all([
    getFreeShippingRule(Number((await params).id)),
    listCategories(false),
  ]);
  if (!rule) notFound();
  return (
    <FormPage title={`Ubah ${rule.name}`} backHref="/admin/gratis-ongkir">
      <FreeShippingForm categories={categories} rule={rule} />
    </FormPage>
  );
}
