import { FormPage } from "@/components/admin/form-page";
import { CategoryForm } from "@/components/admin/category-form";

export default function NewCategoryPage() {
  return (
    <FormPage title="Kategori baru" backHref="/admin/kategori">
      <CategoryForm />
    </FormPage>
  );
}
