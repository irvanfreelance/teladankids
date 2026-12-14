import { ProductCardView } from "@/components/shop/product-card";
import { getProductList } from "@/server/services/catalog.service";
import type { ProductSort } from "@/server/queries/products";

const SORTS: ProductSort[] = ["relevance", "newest", "popular", "price_asc", "price_desc"];
const SORT_LABEL: Record<ProductSort, string> = {
  relevance: "Paling sesuai",
  newest: "Terbaru",
  popular: "Terlaris",
  price_asc: "Termurah",
  price_desc: "Termahal",
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const sort = SORTS.includes(sp.urut as ProductSort) ? (sp.urut as ProductSort) : "relevance";
  const data = await getProductList({
    q: sp.q,
    categorySlug: sp.kategori,
    minPrice: sp.min ? Number(sp.min) : undefined,
    maxPrice: sp.max ? Number(sp.max) : undefined,
    inStockOnly: sp.stok === "1",
    sort,
    limit: 24,
  });
  const q = new URLSearchParams();
  if (sp.q) q.set("q", sp.q);
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">{sp.q ? `Hasil “${sp.q}”` : "Semua produk"}</h1>
      <form className="mb-4 flex flex-wrap gap-2 text-sm" action="/cari">
        <input type="hidden" name="q" defaultValue={sp.q} />
        <input name="min" defaultValue={sp.min} placeholder="Harga min" className="w-28 rounded-theme-sm border px-2 py-1" />
        <input name="max" defaultValue={sp.max} placeholder="Harga max" className="w-28 rounded-theme-sm border px-2 py-1" />
        <label className="flex items-center gap-1"><input type="checkbox" name="stok" value="1" defaultChecked={sp.stok === "1"} /> Tersedia</label>
        <select name="urut" defaultValue={sort} className="rounded-theme-sm border px-2 py-1">
          {SORTS.map((s) => <option key={s} value={s}>{SORT_LABEL[s]}</option>)}
        </select>
        <button className="rounded-theme-sm bg-primary px-3 py-1 font-bold text-on-primary">Terapkan</button>
      </form>
      {data.items.length === 0 ? (
        <p className="text-gray-500">Tidak ada produk. Coba kata lain, misalnya nama pahlawan tanpa tanda baca.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {data.items.map((p) => <ProductCardView key={p.id} p={p} />)}
        </div>
      )}
      <p className="mt-3 text-xs text-gray-400">{data.total} produk</p>
    </div>
  );
}
