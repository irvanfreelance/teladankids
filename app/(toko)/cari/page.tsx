import Link from "next/link";
import { ProductCardView } from "@/components/shop/product-card";
import { getCategories, getProductList } from "@/server/services/catalog.service";
import type { ProductSort } from "@/server/queries/products";

export const instant = false;

const SORTS: [ProductSort, string][] = [
  ["relevance", "Relevan"],
  ["newest", "Terbaru"],
  ["popular", "Terlaris"],
  ["price_asc", "Termurah"],
  ["price_desc", "Termahal"],
];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const sort = SORTS.some(([k]) => k === sp.urut) ? (sp.urut as ProductSort) : "relevance";
  const [data, categories] = await Promise.all([
    getProductList({
      q: sp.q,
      categorySlug: sp.kategori,
      minPrice: sp.min ? Number(sp.min) : undefined,
      maxPrice: sp.max ? Number(sp.max) : undefined,
      inStockOnly: sp.stok === "1",
      sort,
      limit: 24,
    }),
    getCategories(),
  ]);

  const makeHref = (overrides: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { ...sp, ...overrides };
    for (const [k, v] of Object.entries(merged)) {
      if (v) u.set(k, v);
    }
    const qs = u.toString();
    return qs ? `/cari?${qs}` : "/cari";
  };

  return (
    <div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto bg-white px-3 py-2">
        <Link
          href="/cari"
          className={`shrink-0 rounded-full border px-3 py-1 text-xs ${
            !sp.kategori && !sp.po
              ? "border-primary bg-primary-soft font-bold text-primary"
              : "border-gray-300 bg-white text-gray-700"
          }`}
        >
          Semua
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={makeHref({ kategori: c.slug, po: undefined })}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs ${
              sp.kategori === c.slug
                ? "border-primary bg-primary-soft font-bold text-primary"
                : "border-gray-300 bg-white text-gray-700"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="no-scrollbar sticky top-[52px] z-10 flex overflow-x-auto border-y bg-white text-sm">
        {SORTS.map(([k, label]) => (
          <Link
            key={k}
            href={makeHref({ urut: k })}
            className={`flex-1 whitespace-nowrap px-2 py-2.5 text-center ${
              sort === k ? "font-bold text-primary" : "text-gray-600"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {data.items.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-500">
          <p className="mb-3">Tidak ada produk{sp.q ? ` untuk "${sp.q}"` : ""}.</p>
          <Link href="/cari" className="inline-block rounded-theme-sm bg-primary px-4 py-2 font-bold text-on-primary">
            Reset pencarian
          </Link>
        </div>
      ) : (
        <>
          <p className="px-3 pt-2 text-xs text-gray-500">
            {data.total} produk{sp.q ? ` untuk "${sp.q}"` : ""}
          </p>
          <div className="grid grid-cols-2 gap-2 p-2">
            {data.items.map((p) => (
              <ProductCardView key={p.id} p={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
