import Link from "next/link";
import { SafeImg } from "@/components/ui/safe-img";
import { rp } from "@/lib/money";
import { fmtDateOnly } from "@/lib/format";
import type { ProductCard } from "@/server/queries/products";

export function ProductCardView({ p }: { p: ProductCard }) {
  const closed = p.saleType === "preorder" && !p.poOpen;
  return (
    <Link href={`/produk/${p.slug}`} className="overflow-hidden rounded-theme bg-white shadow-sm">
      <div className="relative aspect-square bg-gray-100">
        <SafeImg src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
        {p.saleType === "preorder" && (
          <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${closed ? "bg-gray-700 text-white" : "bg-secondary text-on-secondary"}`}>
            {closed ? "PO ditutup" : `Pre-Order, tutup ${fmtDateOnly(p.poCloseAt?.slice(0, 10))}`}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-semibold">{p.name}</p>
        <p className="mt-1 text-sm font-extrabold text-primary">{rp(p.basePrice)}</p>
        {p.comparePrice && p.comparePrice > p.basePrice && (
          <p className="text-xs text-gray-400 line-through">{rp(p.comparePrice)}</p>
        )}
        <p className="mt-1 text-[11px] text-gray-500">{p.inStock ? `${p.soldCount} terjual` : "Habis"}</p>
      </div>
    </Link>
  );
}
