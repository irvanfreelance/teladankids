import Link from "next/link";
import { ProductCardView } from "@/components/shop/product-card";
import { BannerCarousel, HomeProductTabs } from "@/components/shop/home-client";
import { CategoryIcon } from "@/components/shop/category-icon";
import { rp } from "@/lib/money";
import { getBanners, getCategories, getHome, getPublicVouchers, getTestimonials } from "@/server/services/catalog.service";
import { getStoreSettings } from "@/server/loaders/settings";

export const instant = false;

export default async function HomePage() {
  const [home, banners, vouchers, categories, testimonials, settings] = await Promise.all([
    getHome(),
    getBanners(),
    getPublicVouchers(),
    getCategories(),
    getTestimonials(10),
    getStoreSettings(),
  ]);
  const name = settings?.storeName ?? "Teladan Kids";
  const tag = settings?.tagline ?? "Kaos anak pahlawan muslim";

  return (
    <div>
      <BannerCarousel banners={banners} />

      {categories.length > 0 && (
        <div className="mb-2 bg-white px-2 py-3">
          <div className="no-scrollbar flex gap-4 overflow-x-auto px-1">
            {categories.map((c) => (
              <Link key={c.id} href={`/kategori/${c.slug}`} className="w-16 shrink-0 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
                  <CategoryIcon name={c.name} iconKey={(c as { iconKey?: string | null }).iconKey} />
                </div>
                <div className="mt-1 text-[11px] leading-tight text-foreground">{c.name}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {vouchers.length > 0 && (
        <div className="mb-2 bg-white p-3">
          <b className="text-sm">Voucher untukmu</b>
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {vouchers.map((v) => (
              <div key={v.id} className="w-44 shrink-0 rounded-theme-sm border border-dashed border-secondary bg-secondary-soft px-3 py-1.5 text-xs">
                <b className="text-secondary">{v.code}</b>
                <div className="text-gray-600">{v.name}</div>
                <div className="text-[11px] text-gray-500">Min. {rp(v.minPurchase)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {home.featured.length > 0 && (
        <div className="mb-2 bg-white p-3">
          <b className="text-sm">Produk unggulan</b>
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {home.featured.map((p) => (
              <div key={p.id} className="w-40 shrink-0">
                <ProductCardView p={p} />
              </div>
            ))}
          </div>
        </div>
      )}

      {home.preorder.length > 0 && (
        <div className="mb-2 bg-white p-3">
          <div className="flex items-center justify-between">
            <b className="text-sm text-indigo-700">Pre-Order dibuka</b>
            <Link href="/cari?po=1" className="text-xs font-bold text-primary">
              Lihat semua ›
            </Link>
          </div>
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {home.preorder.map((p) => (
              <div key={p.id} className="w-40 shrink-0">
                <ProductCardView p={p} />
              </div>
            ))}
          </div>
        </div>
      )}

      <HomeProductTabs popular={home.popular} newest={home.newest} />

      {testimonials.length > 0 && (
        <section className="mb-2 bg-white p-3">
          <b className="text-sm">Testimoni pelanggan</b>
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
            {testimonials.map((t) => (
              <Link
                key={t.id}
                href={`/produk/${t.productSlug}`}
                className="flex w-64 shrink-0 flex-col justify-between rounded-theme-sm border border-gray-100 bg-gray-50 p-3 transition hover:border-primary/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-amber-500">
                      {"★".repeat(Math.max(1, Math.min(5, t.rating)))}
                    </span>
                    {t.verified ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Terverifikasi
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-gray-700">
                    “{t.comment}”
                  </p>
                </div>
                <div className="mt-3 border-t border-gray-200/70 pt-2">
                  <p className="text-xs font-bold text-gray-900">{t.reviewerName}</p>
                  <p className="truncate text-[11px] text-primary">{t.productName}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="py-4 text-center text-xs text-gray-400">
        © 2026 {name} · {tag}
      </p>
    </div>
  );
}
