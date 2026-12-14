"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SafeImg } from "@/components/ui/safe-img";
import { ProductCardView } from "@/components/shop/product-card";
import type { ProductCard } from "@/server/queries/products";

type Banner = {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
};

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const [bi, setBi] = useState(0);
  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setBi((x) => (x + 1) % banners.length), 4000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (!banners.length) return null;

  return (
    <div className="relative overflow-hidden bg-white">
      <div
        className="flex transition-transform duration-500"
        style={{ transform: `translateX(-${bi * 100}%)` }}
      >
        {banners.map((b) => (
          <Link
            key={b.id}
            href={b.linkUrl || "/cari"}
            className="relative block aspect-[16/8] w-full shrink-0"
          >
            <SafeImg src={b.imageUrl} alt={b.title} className="h-full w-full object-cover" priority />
            <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-black/60 to-transparent px-5 text-white">
              <b className="text-xl leading-tight drop-shadow">{b.title}</b>
              {b.subtitle && <span className="text-sm opacity-90">{b.subtitle}</span>}
              <span className="mt-2 self-start rounded-theme-sm bg-secondary px-3 py-1 text-xs font-bold text-on-secondary">
                Belanja
              </span>
            </div>
          </Link>
        ))}
      </div>
      {banners.length > 1 && (
        <div className="absolute bottom-2 flex w-full justify-center gap-1.5">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={`Banner ${i + 1}`}
              onClick={() => setBi(i)}
              className={`h-1.5 rounded-full transition-all ${i === bi ? "w-4 bg-white" : "w-1.5 bg-white/60"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function HomeProductTabs({
  popular,
  newest,
}: {
  popular: ProductCard[];
  newest: ProductCard[];
}) {
  const [tab, setTab] = useState<"terlaris" | "terbaru">("terlaris");
  const list = tab === "terlaris" ? popular : newest;

  return (
    <>
      <div className="sticky top-[52px] z-10 flex border-b bg-white">
        {(
          [
            ["terlaris", "Terlaris"],
            ["terbaru", "Terbaru"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`flex-1 py-2.5 text-sm ${
              tab === k ? "border-b-2 border-primary font-bold text-primary" : "text-gray-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 p-2">
        {list.map((p) => (
          <ProductCardView key={p.id} p={p} />
        ))}
      </div>
    </>
  );
}
