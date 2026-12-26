import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { dateOnly, iso, n, nn } from "@/server/db/map";

export interface ActivePromoBadge {
  id: number;
  name: string;
  badgeLabel: string | null;
  endsAt: string;
}

export interface ProductCard {
  id: number;
  slug: string;
  name: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  basePrice: number;
  comparePrice: number | null;
  activePromo: ActivePromoBadge | null;
  soldCount: number;
  ratingAvg: number;
  reviewCount: number;
  imageUrl: string | null;
  inStock: boolean;
  isFeatured: boolean;
  saleType: "ready" | "preorder";
  poOpen: boolean;
  poCloseAt: string | null;
  poEstShipDate: string | null;
  poQuota: number | null;
  poOrderedCount: number;
  createdAt: string;
}

export interface Variant {
  id: number;
  sku: string;
  color: string;
  size: string;
  price: number;
  comparePrice: number | null;
  priceOverride: number | null;
  compareAtPriceOverride: number | null;
  weightGram: number;
  available: number;
  sortOrder: number;
  activePromo: ActivePromoBadge | null;
}

export interface ProductImage {
  id: number;
  url: string;
  altText: string | null;
  variantId: number | null;
  sortOrder: number;
}

export interface ProductDetail extends ProductCard {
  shortDescription: string | null;
  descriptionHtml: string | null;
  weightGram: number;
  poProductionDays: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: "draft" | "active" | "archived";
  variants: Variant[];
  images: ProductImage[];
}

/** PO terbuka = dihitung, tidak disimpan sebagai status. */
const PO_OPEN_SQL = `(p.sale_type = 'preorder' AND p.po_close_at > now()
  AND (p.po_quota IS NULL OR p.po_quota <= 0 OR p.po_ordered_count < p.po_quota))`;

const CARD_SELECT = `
  p.id, p.slug, p.name, p.category_id, c.name AS category_name, c.slug AS category_slug, p.base_price, p.compare_at_price,
  p.sold_count, p.rating_avg, p.review_count, p.is_featured, p.sale_type, p.po_close_at,
  to_char(p.po_est_ship_date,'YYYY-MM-DD') AS po_est_ship_date, p.po_quota, p.po_ordered_count, p.created_at,
  ${PO_OPEN_SQL} AS po_open,
  (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_url,
  CASE WHEN p.sale_type = 'preorder' THEN ${PO_OPEN_SQL}
       ELSE EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active AND v.deleted_at IS NULL
                    AND v.stock_on_hand - v.stock_reserved > 0) END AS in_stock`;

const FROM = `FROM products p JOIN categories c ON c.id = p.category_id`;
const VISIBLE = `p.status = 'active' AND p.deleted_at IS NULL`;

const mapCard = (r: Row): ProductCard => ({
  id: n(r.id),
  slug: String(r.slug),
  name: String(r.name),
  categoryId: n(r.category_id),
  categoryName: String(r.category_name),
  categorySlug: String(r.category_slug),
  basePrice: n(r.base_price),
  comparePrice: nn(r.compare_at_price),
  activePromo: null,
  soldCount: n(r.sold_count),
  ratingAvg: n(r.rating_avg),
  reviewCount: n(r.review_count),
  imageUrl: (r.image_url as string) ?? null,
  inStock: Boolean(r.in_stock),
  isFeatured: Boolean(r.is_featured),
  saleType: r.sale_type === "preorder" ? "preorder" : "ready",
  poOpen: Boolean(r.po_open),
  poCloseAt: iso(r.po_close_at),
  poEstShipDate: dateOnly(r.po_est_ship_date),
  poQuota: nn(r.po_quota),
  poOrderedCount: n(r.po_ordered_count),
  createdAt: iso(r.created_at) as string,
});

export type ProductSort = "newest" | "popular" | "price_asc" | "price_desc" | "relevance" | "featured";
const SORTS: Record<ProductSort, string> = {
  newest: "p.created_at DESC, p.id DESC",
  popular: "p.sold_count DESC, p.id DESC",
  price_asc: "p.base_price ASC, p.id",
  price_desc: "p.base_price DESC, p.id",
  relevance: "p.is_featured DESC, p.sold_count DESC, p.id DESC",
  featured: "p.featured_sort_order ASC, p.id DESC",
};

export async function listFeaturedProducts(limit = 8, exec: Db = db): Promise<ProductCard[]> {
  const rows = await exec.query(
    `SELECT ${CARD_SELECT} ${FROM}
     WHERE ${VISIBLE} AND p.is_featured
     ORDER BY p.featured_sort_order ASC, p.id DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map(mapCard);
}

export interface ProductFilter {
  q?: string;
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  preorderOnly?: boolean;
  featuredOnly?: boolean;
  sort?: ProductSort;
  limit?: number;
  offset?: number;
}

export async function listProducts(f: ProductFilter, exec: Db = db): Promise<{ items: ProductCard[]; total: number }> {
  const where: string[] = [VISIBLE];
  const params: unknown[] = [];
  const add = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (f.q) {
    const p = add(f.q);
    // toleran tanda baca: "saad" menemukan "Sa'ad"
    where.push(`(p.search_text LIKE '%' || lower(regexp_replace(${p}, '[^[:alnum:] ]', '', 'g')) || '%'
      OR lower(c.name) LIKE '%' || lower(${p}) || '%')`);
  }
  if (f.categorySlug) where.push(`c.slug = ${add(f.categorySlug)}`);
  if (f.minPrice !== undefined) where.push(`p.base_price >= ${add(f.minPrice)}`);
  if (f.maxPrice !== undefined) where.push(`p.base_price <= ${add(f.maxPrice)}`);
  if (f.preorderOnly) where.push(`p.sale_type = 'preorder'`);
  if (f.featuredOnly) where.push(`p.is_featured`);
  const w = where.join(" AND ");
  const inner = `SELECT ${CARD_SELECT} ${FROM} WHERE ${w}`;
  const stockFilter = f.inStockOnly ? "WHERE t.in_stock" : "";
  const order = SORTS[f.sort ?? "relevance"] ?? SORTS.relevance;
  const limit = Math.min(f.limit ?? 24, 60);
  const offset = f.offset ?? 0;
  const rows = await exec.query(
    `SELECT t.*, count(*) OVER() AS total_count FROM (${inner}) t ${stockFilter}
     ORDER BY ${order.replace(/p\./g, "t.")} LIMIT ${add(limit)} OFFSET ${add(offset)}`,
    params,
  );
  return { items: rows.map(mapCard), total: rows[0] ? n(rows[0].total_count) : 0 };
}

async function loadDetail(where: string, param: unknown, exec: Db): Promise<ProductDetail | null> {
  const rows = await exec.query(
    `SELECT ${CARD_SELECT}, p.short_description, p.description_html, p.weight_gram, p.po_production_days,
            p.seo_title, p.seo_description, p.status
     ${FROM} WHERE ${where}`,
    [param],
  );
  const r = rows[0];
  if (!r) return null;
  const card = mapCard(r);
  const [vars, imgs] = await Promise.all([
    exec.query(
      `SELECT id, sku, color, size, price_override, compare_at_price_override,
              COALESCE(price_override, $2::bigint) AS price, COALESCE(weight_gram, $3::int) AS weight_gram,
              GREATEST(stock_on_hand - stock_reserved, 0) AS available, sort_order
       FROM product_variants WHERE product_id = $1 AND is_active AND deleted_at IS NULL ORDER BY sort_order, id`,
      [card.id, card.basePrice, n(r.weight_gram)],
    ),
    exec.query(
      `SELECT id, url, alt_text, variant_id, sort_order FROM product_images WHERE product_id = $1 ORDER BY sort_order, id`,
      [card.id],
    ),
  ]);
  const poAvail = card.poOpen
    ? card.poQuota && card.poQuota > 0
      ? Math.max(0, card.poQuota - card.poOrderedCount)
      : 99
    : 0;
  return {
    ...card,
    shortDescription: (r.short_description as string) ?? null,
    descriptionHtml: (r.description_html as string) ?? null,
    weightGram: n(r.weight_gram),
    poProductionDays: nn(r.po_production_days),
    seoTitle: (r.seo_title as string) ?? null,
    seoDescription: (r.seo_description as string) ?? null,
    status: (String(r.status) as "draft" | "active" | "archived") || "draft",
    variants: vars.map((v) => ({
      id: n(v.id),
      sku: String(v.sku),
      color: String(v.color),
      size: String(v.size),
      price: n(v.price),
      comparePrice: card.comparePrice,
      priceOverride: nn(v.price_override),
      compareAtPriceOverride: nn(v.compare_at_price_override),
      weightGram: n(v.weight_gram),
      available: card.saleType === "preorder" ? Math.min(poAvail, 99) : n(v.available),
      sortOrder: n(v.sort_order),
      activePromo: null,
    })),
    images: imgs.map((i) => ({
      id: n(i.id),
      url: String(i.url),
      altText: (i.alt_text as string) ?? null,
      variantId: nn(i.variant_id),
      sortOrder: n(i.sort_order),
    })),
  };
}

export const getProductBySlug = (slug: string, exec: Db = db) =>
  loadDetail(`p.slug = $1 AND ${VISIBLE}`, slug, exec);

export const getProductByIdAdmin = (id: number, exec: Db = db) =>
  loadDetail(`p.id = $1 AND p.deleted_at IS NULL`, id, exec);

export async function listSlugs(exec: Db = db): Promise<string[]> {
  const rows = await exec.query(`SELECT slug FROM products p WHERE ${VISIBLE} ORDER BY id`);
  return rows.map((r) => String(r.slug));
}

/** Produk lain dalam kategori yang sama. */
export async function listRelated(productId: number, categorySlug: string, exec: Db = db): Promise<ProductCard[]> {
  const rows = await exec.query(
    `SELECT ${CARD_SELECT} ${FROM} WHERE ${VISIBLE} AND c.slug = $1 AND p.id <> $2
     ORDER BY p.sold_count DESC LIMIT 6`,
    [categorySlug, productId],
  );
  return rows.map(mapCard);
}

export interface VariantForCart {
  variantId: number;
  productId: number;
  categoryId: number;
  productSlug: string;
  productName: string;
  color: string;
  size: string;
  sku: string;
  price: number;
  comparePrice: number | null;
  regularPrice: number;
  priceOverride: number | null;
  compareAtPriceOverride: number | null;
  productComparePrice: number | null;
  productBasePrice: number;
  activePromo: ActivePromoBadge | null;
  weightGram: number;
  available: number;
  imageUrl: string | null;
  saleType: "ready" | "preorder";
  poOpen: boolean;
  poCloseAt: string | null;
  poEstShipDate: string | null;
  poRemaining: number | null;
  isActive: boolean;
}

/** Data terbaru varian untuk keranjang/checkout (harga & stok selalu dari DB). */
export async function getVariantsForCart(ids: number[], exec: Db = db): Promise<VariantForCart[]> {
  if (!ids.length) return [];
  const rows = await exec.query(
    `SELECT v.id AS variant_id, p.id AS product_id, p.category_id, p.slug, p.name, v.color, v.size, v.sku,
            p.base_price, p.compare_at_price, v.price_override, v.compare_at_price_override,
            COALESCE(v.price_override, p.base_price) AS price, COALESCE(v.weight_gram, p.weight_gram) AS weight_gram,
            GREATEST(v.stock_on_hand - v.stock_reserved, 0) AS available,
            COALESCE((SELECT url FROM product_images i WHERE i.variant_id = v.id ORDER BY i.sort_order LIMIT 1),
                     (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1)) AS image_url,
            p.sale_type, p.po_close_at, to_char(p.po_est_ship_date,'YYYY-MM-DD') AS po_est_ship_date,
            ${PO_OPEN_SQL} AS po_open,
            CASE WHEN p.po_quota IS NULL OR p.po_quota <= 0 THEN NULL ELSE GREATEST(p.po_quota - p.po_ordered_count, 0) END AS po_remaining,
            (v.is_active AND v.deleted_at IS NULL AND p.status = 'active' AND p.deleted_at IS NULL) AS is_active
     FROM product_variants v JOIN products p ON p.id = v.product_id
     WHERE v.id = ANY($1::bigint[])`,
    [ids],
  );
  return rows.map((r) => ({
    variantId: n(r.variant_id),
    productId: n(r.product_id),
    categoryId: n(r.category_id),
    productSlug: String(r.slug),
    productName: String(r.name),
    color: String(r.color),
    size: String(r.size),
    sku: String(r.sku),
    price: n(r.price),
    comparePrice: nn(r.compare_at_price_override) ?? nn(r.compare_at_price),
    regularPrice: n(r.price),
    priceOverride: nn(r.price_override),
    compareAtPriceOverride: nn(r.compare_at_price_override),
    productComparePrice: nn(r.compare_at_price),
    productBasePrice: n(r.base_price),
    activePromo: null,
    weightGram: n(r.weight_gram),
    available: n(r.available),
    imageUrl: (r.image_url as string) ?? null,
    saleType: r.sale_type === "preorder" ? "preorder" : "ready",
    poOpen: Boolean(r.po_open),
    poCloseAt: iso(r.po_close_at),
    poEstShipDate: dateOnly(r.po_est_ship_date),
    poRemaining: nn(r.po_remaining),
    isActive: Boolean(r.is_active),
  }));
}
