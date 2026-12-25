import Link from "next/link";
import { SafeImg } from "@/components/ui/safe-img";
import { rp } from "@/lib/money";
import { fmtDateOnly } from "@/lib/format";
import { PromoCountdown } from "@/components/shop/promo-countdown";
import type { ProductCard } from "@/server/queries/products";

export function ProductCardView({ p }: { p: ProductCard }) {
  const closed = p.saleType === "preorder" && !p.poOpen;
  const disc =
    p.comparePrice && p.comparePrice > p.basePrice
      ? Math.round((1 - p.basePrice / p.comparePrice) * 100)
      : 0;

  return (
    <Link href={`/produk/${p.slug}`} className="block overflow-hidden rounded-theme-sm bg-white shadow-sm">
      <div className="relative aspect-square bg-gray-100">
        <SafeImg src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
        {disc > 0 && (
          <span className="absolute right-0 top-0 bg-secondary-soft px-1.5 py-0.5 text-xs font-bold text-secondary">
            -{disc}%
          </span>
        )}
        {p.activePromo && (
          <span className="absolute left-1 top-1">
            <PromoCountdown endsAt={p.activePromo.endsAt} label={p.activePromo.badgeLabel || p.activePromo.name} />
          </span>
        )}
        {p.saleType !== "preorder" && !p.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 font-bold text-white">
            Habis
          </div>
        )}
        {closed && <div className="absolute inset-0 bg-black/35" />}
        {p.saleType === "preorder" && (
          <div className="absolute bottom-1 left-1 right-1">
            <span
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                closed ? "bg-gray-700" : "bg-indigo-600"
              }`}
            >
              {closed ? "PO ditutup" : `Pre-Order, tutup ${fmtDateOnly(p.poCloseAt?.slice(0, 10))}`}
            </span>
          </div>
        )}
      </div>
      <div className="p-2">
        <div className="line-clamp-2 h-8 text-[13px] leading-tight">{p.name}</div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <b className="text-secondary">{rp(p.basePrice)}</b>
          {p.comparePrice && p.comparePrice > p.basePrice && (
            <s className="text-[10px] text-gray-400">{rp(p.comparePrice)}</s>
          )}
        </div>
        <div className="mt-0.5 flex justify-between text-[11px] text-gray-500">
          <span>★ {Number(p.ratingAvg ?? 5).toFixed(1)}</span>
          <span>{p.soldCount} terjual</span>
        </div>
      </div>
    </Link>
  );
}
