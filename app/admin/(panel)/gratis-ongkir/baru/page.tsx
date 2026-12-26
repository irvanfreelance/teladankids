import { listCategories } from "@/server/queries/categories";
import { FormPage } from "@/components/admin/form-page";
import { FreeShippingForm } from "@/components/admin/free-shipping-form";

export default async function NewFreeShippingPage() {
  const categories = await listCategories(false);
  return (
    <FormPage title="Aturan gratis ongkir baru" backHref="/admin/gratis-ongkir">
      <FreeShippingForm categories={categories} />
    </FormPage>
  );
}
