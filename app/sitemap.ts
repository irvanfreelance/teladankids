import type { MetadataRoute } from "next";
import { listSlugs } from "@/server/queries/products";
import { listCategories } from "@/server/queries/categories";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.AUTH_URL || "http://localhost:3000";
  const [slugs, categories] = await Promise.all([listSlugs(), listCategories(true)]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/cari`, changeFrequency: "daily", priority: 0.8 },
    ...categories.map((c) => ({ url: `${base}/kategori/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...slugs.map((slug) => ({ url: `${base}/produk/${slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
