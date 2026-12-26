import "server-only";
import { createHash } from "node:crypto";
import { cached, TTL } from "@/server/integrations/redis";
import { listActiveBanners } from "@/server/queries/banners";
import { listCategories } from "@/server/queries/categories";
import {
  getProductBySlug, listFeaturedProducts, listProducts, listRelated, type ProductFilter,
} from "@/server/queries/products";
import { listFeaturedTestimonials, listProductReviews } from "@/server/queries/reviews";
import { listPublicVouchers } from "@/server/queries/vouchers";
import { applyCardPricing, applyDetailPricing, livePromos } from "@/server/services/pricing.service";

const hash = (o: unknown) => createHash("sha1").update(JSON.stringify(o)).digest("hex").slice(0, 16);

// Semua kunci katalog diawali "products:" agar dapat dihapus sekaligus saat admin menyimpan.
export async function getProductList(f: ProductFilter) {
  const data = await cached(`products:list:${hash(f)}`, TTL.products, () => listProducts(f));
  const promos = await livePromos();
  return { ...data, items: data.items.map((item) => applyCardPricing(item, promos)) };
}

export async function getProduct(slug: string) {
  const product = await cached(`products:detail:${slug}`, TTL.products, () => getProductBySlug(slug));
  if (!product) return null;
  return applyDetailPricing(product, await livePromos());
}

export async function getRelated(productId: number, categorySlug: string) {
  const items = await cached(`products:related:${productId}`, TTL.products, () => listRelated(productId, categorySlug));
  const promos = await livePromos();
  return items.map((item) => applyCardPricing(item, promos));
}

export const getReviews = (productId: number) =>
  cached(`products:reviews:${productId}`, TTL.products, () => listProductReviews(productId));

export const getTestimonials = (limit = 10) =>
  cached("products:testimonials", TTL.products, () => listFeaturedTestimonials(limit));

export const getCategories = () => cached("products:categories", TTL.products, () => listCategories(true));

export const getBanners = () => cached("products:banners", TTL.products, () => listActiveBanners("home_hero"));

export const getPublicVouchers = () => cached("products:vouchers", TTL.products, () => listPublicVouchers());

export async function getHome() {
  const home = await cached("products:home", TTL.products, async () => {
    const [popular, newest, po, featured] = await Promise.all([
      listProducts({ sort: "popular", limit: 8 }),
      listProducts({ sort: "newest", limit: 8 }),
      listProducts({ preorderOnly: true, sort: "newest", limit: 8 }),
      listFeaturedProducts(8),
    ]);
    return {
      popular: popular.items,
      newest: newest.items,
      preorder: po.items.filter((p) => p.poOpen),
      featured,
    };
  });
  const promos = await livePromos();
  return {
    popular: home.popular.map((item) => applyCardPricing(item, promos)),
    newest: home.newest.map((item) => applyCardPricing(item, promos)),
    preorder: home.preorder.map((item) => applyCardPricing(item, promos)),
    featured: home.featured.map((item) => applyCardPricing(item, promos)),
  };
}
