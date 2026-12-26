import { notFound } from "next/navigation";
import { getCategoryById } from "@/server/queries/categories";
import { FormPage } from "@/components/admin/form-page";
import { CategoryForm } from "@/components/admin/category-form";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const category = await getCategoryById(Number((await params).id));
  if (!category) notFound();
  return (
    <FormPage title={`Ubah ${category.name}`} backHref="/admin/kategori">
      <CategoryForm category={category} />
    </FormPage>
  );
}
