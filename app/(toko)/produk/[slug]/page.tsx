import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/shop/product-gallery";
import { BuyBox } from "@/components/shop/buy-box";
import { ProductCardView } from "@/components/shop/product-card";
import { sanitizeRich } from "@/lib/html";
import { fmtDateOnly, fmtDateTime } from "@/lib/format";
import { getProduct, getRelated, getReviews } from "@/server/services/catalog.service";
import { getStoreSettings } from "@/server/loaders/settings";
import { readNoOngkirFlag } from "@/server/checkout/no-ongkir";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return { title: product.seoTitle || product.name, description: product.seoDescription || product.shortDescription || undefined };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ no_ongkir?: string | string[] }>;
}) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const [related, reviews, settings, noOngkir] = await Promise.all([
    getRelated(product.id, product.categorySlug),
    getReviews(product.id),
    getStoreSettings(),
    readNoOngkirFlag((await searchParams).no_ongkir),
  ]);
  const wa = settings?.whatsappNumber?.replace(/\D/g, "");
  const html = sanitizeRich(product.descriptionHtml);
  const closed = product.saleType === "preorder" && !product.poOpen;
  return (
    <article className="bg-gray-100 pb-20">
      <ProductGallery images={product.images} name={product.name} />

      <div className="bg-white p-3">
        <p className="text-[11px] font-semibold uppercase text-gray-400">{product.categoryName}</p>
        <h1 className="mt-0.5 font-semibold leading-snug text-foreground">{product.name}</h1>
        <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
          <span>★ {Number(product.ratingAvg ?? 5).toFixed(1)}</span>
          <span>·</span>
          <span>{product.reviewCount} penilaian</span>
          <span>·</span>
          <span>{product.soldCount} terjual</span>
        </div>
      </div>

      {product.saleType === "preorder" && (
        <div className={`mt-px border-l-4 p-3 text-sm ${closed ? "border-gray-500 bg-gray-50" : "border-indigo-600 bg-indigo-50"}`}>
          <div className="font-bold">{closed ? "PO ditutup" : "Pre-Order"}</div>
          <div className="mt-1 space-y-0.5 text-xs text-gray-600">
            <div>{closed ? "PO ditutup pada" : "Tanggal tutup PO"}: <b>{fmtDateTime(product.poCloseAt)}</b></div>
            {product.poEstShipDate && <div>Estimasi dikirim: <b>{fmtDateOnly(product.poEstShipDate)}</b></div>}
            {product.poQuota && <div>Kuota PO: <b>{Math.max(0, product.poQuota - product.poOrderedCount)}</b> dari {product.poQuota} pcs tersisa</div>}
          </div>
        </div>
      )}

      <div className="mt-2 bg-white p-3">
        <BuyBox product={product} wa={wa} noOngkir={noOngkir} />
      </div>

      {html && (
        <div className="mt-2 bg-white p-3">
          <b className="text-sm">Deskripsi Produk</b>
          <div className="prose mt-2 text-sm text-gray-700 [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      )}

      <section className="mt-2 bg-white p-3">
        <div className="flex justify-between">
          <b className="text-sm">Ulasan ({product.reviewCount})</b>
          <span className="text-xs text-gray-500">★ {Number(product.ratingAvg ?? 5).toFixed(1)}/5</span>
        </div>
        {reviews.length === 0 && <p className="mt-2 text-sm text-gray-400">Belum ada ulasan.</p>}
        <div className="divide-y">
          {reviews.map((r) => (
            <div key={r.id} className="pt-3 mt-3 first:mt-2 first:pt-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">
                  {r.reviewerName[0]}
                </span>
                <b>{r.reviewerName}</b>
                <span className="text-xs text-amber-500">★ {r.rating}</span>
                {r.verified && <span className="ml-auto text-[11px] text-primary">Terverifikasi</span>}
              </div>
              {r.comment && <p className="mt-1.5 text-sm text-gray-700">{r.comment}</p>}
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="p-2">
          <b className="px-1 text-sm">Produk serupa</b>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {related.map((p) => <ProductCardView key={p.id} p={p} />)}
          </div>
        </section>
      )}
    </article>
  );
}
