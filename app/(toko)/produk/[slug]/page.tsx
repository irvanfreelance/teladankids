import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SafeImg } from "@/components/ui/safe-img";
import { BuyBox } from "@/components/shop/buy-box";
import { ProductCardView } from "@/components/shop/product-card";
import { sanitizeRich } from "@/lib/html";
import { fmtDateOnly, fmtDateTime } from "@/lib/format";
import { getProduct, getRelated, getReviews } from "@/server/services/catalog.service";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return { title: product.seoTitle || product.name, description: product.seoDescription || product.shortDescription || undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const [related, reviews] = await Promise.all([
    getRelated(product.id, product.categorySlug),
    getReviews(product.id),
  ]);
  const html = sanitizeRich(product.descriptionHtml);
  const closed = product.saleType === "preorder" && !product.poOpen;
  return (
    <article className="grid gap-6 pb-20 md:grid-cols-2">
      <SafeImg src={product.images[0]?.url} alt={product.name} className="aspect-square w-full rounded-theme object-cover" priority />
      <div>
        <p className="text-xs font-semibold uppercase text-gray-400">{product.categoryName}</p>
        <h1 className="text-2xl font-extrabold">{product.name}</h1>
        {product.saleType === "preorder" && (
          <p className={`mt-2 text-sm font-bold ${closed ? "text-gray-500" : "text-secondary"}`}>
            {closed ? "PO ditutup" : `Pre-Order, tutup ${fmtDateTime(product.poCloseAt)}`}
            {product.poEstShipDate ? ` · estimasi kirim ${fmtDateOnly(product.poEstShipDate)}` : ""}
            {product.poQuota ? ` · sisa kuota ${Math.max(0, product.poQuota - product.poOrderedCount)}` : ""}
          </p>
        )}
        {product.shortDescription && <p className="mt-2 text-sm text-gray-600">{product.shortDescription}</p>}
        <div className="mt-4"><BuyBox product={product} /></div>
      </div>
      {html && <div className="prose md:col-span-2" dangerouslySetInnerHTML={{ __html: html }} />}
      <section className="md:col-span-2">
        <h2 className="mb-2 font-extrabold">Ulasan ({product.reviewCount})</h2>
        {reviews.length === 0 && <p className="text-sm text-gray-500">Belum ada ulasan.</p>}
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-theme bg-white p-3">
              <p className="text-sm font-bold">{r.reviewerName} · {r.rating}/5 {r.verified && <span className="font-normal text-primary">Pembelian terverifikasi</span>}</p>
              {r.comment && <p className="text-sm">{r.comment}</p>}
            </li>
          ))}
        </ul>
      </section>
      {related.length > 0 && (
        <section className="md:col-span-2">
          <h2 className="mb-3 font-extrabold">Lainnya</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{related.map((p) => <ProductCardView key={p.id} p={p} />)}</div>
        </section>
      )}
    </article>
  );
}
