import Link from "next/link";
import { SafeImg } from "@/components/ui/safe-img";
import { ProductCardView } from "@/components/shop/product-card";
import { rp } from "@/lib/money";
import { getBanners, getHome, getPublicVouchers } from "@/server/services/catalog.service";

export default async function HomePage() {
  const [home, banners, vouchers] = await Promise.all([getHome(), getBanners(), getPublicVouchers()]);
  return (
    <div className="space-y-8">
      {banners[0] && (
        <Link href={banners[0].linkUrl || "/cari"} className="block overflow-hidden rounded-theme bg-primary-soft">
          <SafeImg src={banners[0].imageUrl} alt={banners[0].title} className="aspect-[2/1] w-full object-cover" priority />
          <div className="p-4">
            <p className="text-lg font-extrabold">{banners[0].title}</p>
            {banners[0].subtitle && <p className="text-sm text-gray-600">{banners[0].subtitle}</p>}
          </div>
        </Link>
      )}
      {vouchers.length > 0 && (
        <section>
          <h2 className="mb-2 font-extrabold">Voucher</h2>
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {vouchers.map((v) => (
              <div key={v.id} className="min-w-48 rounded-theme border border-dashed border-secondary bg-secondary-soft p-3">
                <p className="font-extrabold text-secondary">{v.code}</p>
                <p className="text-xs">{v.name}</p>
                <p className="text-[11px] text-gray-500">Min. {rp(v.minPurchase)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      <Section title="Terlaris" items={home.popular} />
      <Section title="Pre-Order" items={home.preorder} />
      <Section title="Terbaru" items={home.newest} />
    </div>
  );
}

function Section({ title, items }: { title: string; items: Awaited<ReturnType<typeof getHome>>["popular"] }) {
  if (!items.length) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-extrabold">{title}</h2>
        <Link href="/cari" className="text-sm font-semibold text-primary">Lihat semua</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((p) => <ProductCardView key={p.id} p={p} />)}
      </div>
    </section>
  );
}
