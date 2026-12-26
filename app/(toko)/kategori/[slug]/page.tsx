import { notFound } from "next/navigation";
import { ProductCardView } from "@/components/shop/product-card";
import { getCategories, getProductList } from "@/server/services/catalog.service";

export const instant = false;

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const data = await getProductList({ categorySlug: slug, sort: "newest", limit: 40 });
  return (
    <div>
      <h1 className="px-3 pt-3 text-base font-extrabold">{category.name}</h1>
      <div className="grid grid-cols-2 gap-2 p-2">
        {data.items.map((p) => <ProductCardView key={p.id} p={p} />)}
      </div>
    </div>
  );
}
