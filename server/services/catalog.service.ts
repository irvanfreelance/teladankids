import "server-only";
import { createHash } from "node:crypto";
import { cached, TTL } from "@/server/integrations/redis";
import { listActiveBanners } from "@/server/queries/banners";
import { listCategories } from "@/server/queries/categories";
import {
  getProductBySlug, listProducts, listRelated, type ProductFilter,
} from "@/server/queries/products";
import { listProductReviews } from "@/server/queries/reviews";
import { listPublicVouchers } from "@/server/queries/vouchers";

const hash = (o: unknown) => createHash("sha1").update(JSON.stringify(o)).digest("hex").slice(0, 16);

// Semua kunci katalog diawali "products:" agar dapat dihapus sekaligus saat admin menyimpan.
export const getProductList = (f: ProductFilter) =>
  cached(`products:list:${hash(f)}`, TTL.products, () => listProducts(f));

export const getProduct = (slug: string) =>
  cached(`products:detail:${slug}`, TTL.products, () => getProductBySlug(slug));

export const getRelated = (productId: number, categorySlug: string) =>
  cached(`products:related:${productId}`, TTL.products, () => listRelated(productId, categorySlug));

export const getReviews = (productId: number) =>
  cached(`products:reviews:${productId}`, TTL.products, () => listProductReviews(productId));

export const getCategories = () => cached("products:categories", TTL.products, () => listCategories(true));

export const getBanners = () => cached("products:banners", TTL.products, () => listActiveBanners("home_hero"));

export const getPublicVouchers = () => cached("products:vouchers", TTL.products, () => listPublicVouchers());

export async function getHome() {
  return cached("products:home", TTL.products, async () => {
    const [popular, newest, po] = await Promise.all([
      listProducts({ sort: "popular", limit: 8 }),
      listProducts({ sort: "newest", limit: 8 }),
      listProducts({ preorderOnly: true, sort: "newest", limit: 8 }),
    ]);
    return {
      popular: popular.items,
      newest: newest.items,
      preorder: po.items.filter((p) => p.poOpen),
    };
  });
}
