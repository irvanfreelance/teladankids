import "server-only";
import { db, type Db } from "@/server/db/client";
import { n } from "@/server/db/map";
import { slugify } from "@/lib/slug";

export interface ProductInput {
  categoryId: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  descriptionHtml: string | null;
  basePrice: number;
  comparePrice: number | null;
  weightGram: number;
  status: string;
  isFeatured: boolean;
  saleType: "ready" | "preorder";
  poCloseAt: string | null;
  poEstShipDate: string | null;
  poProductionDays: number | null;
  poQuota: number | null;
}

export async function insertProduct(p: ProductInput, exec: Db = db): Promise<number> {
  const slug = p.slug || slugify(p.name);
  const rows = await exec.query(
    `INSERT INTO products (category_id, name, slug, short_description, description_html, base_price, compare_at_price,
       weight_gram, status, is_featured, sale_type, po_close_at, po_est_ship_date, po_production_days, po_quota)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
    [p.categoryId, p.name, slug, p.shortDescription, p.descriptionHtml, p.basePrice, p.comparePrice, p.weightGram,
      p.status, p.isFeatured, p.saleType, p.poCloseAt, p.poEstShipDate, p.poProductionDays, p.poQuota],
  );
  return n(rows[0].id);
}

export async function updateProduct(id: number, p: ProductInput, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE products SET category_id=$2, name=$3, slug=$4, short_description=$5, description_html=$6, base_price=$7,
       compare_at_price=$8, weight_gram=$9, status=$10, is_featured=$11, sale_type=$12, po_close_at=$13,
       po_est_ship_date=$14, po_production_days=$15, po_quota=$16
     WHERE id=$1 AND deleted_at IS NULL`,
    [id, p.categoryId, p.name, p.slug, p.shortDescription, p.descriptionHtml, p.basePrice, p.comparePrice, p.weightGram,
      p.status, p.isFeatured, p.saleType, p.poCloseAt, p.poEstShipDate, p.poProductionDays, p.poQuota],
  );
}

export async function softDeleteProduct(id: number, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE products SET deleted_at = now(), status = 'archived' WHERE id = $1`, [id]);
}

export async function closePoNow(id: number, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE products SET po_close_at = now() WHERE id = $1 AND sale_type = 'preorder'`, [id]);
}

export interface VariantInput {
  id?: number;
  sku: string;
  color: string;
  size: string;
  priceOverride: number | null;
  compareAtPriceOverride: number | null;
  weightGram: number | null;
  stockOnHand: number;
}

export async function saveVariants(productId: number, variants: VariantInput[], saleType: string, exec: Db = db): Promise<void> {
  const keep: number[] = [];
  for (const [index, v] of variants.entries()) {
    const stock = saleType === "preorder" ? 0 : v.stockOnHand;
    if (v.id) {
      await exec.query(
        `UPDATE product_variants SET sku=$2, color=$3, size=$4, price_override=$5, compare_at_price_override=$6, weight_gram=$7, stock_on_hand=$8, sort_order=$9, deleted_at=NULL
         WHERE id=$1 AND product_id=$10`,
        [v.id, v.sku, v.color, v.size, v.priceOverride, v.compareAtPriceOverride, v.weightGram, stock, index, productId],
      );
      keep.push(v.id);
    } else {
      const rows = await exec.query(
        `INSERT INTO product_variants (product_id, sku, color, size, price_override, compare_at_price_override, weight_gram, stock_on_hand, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [productId, v.sku, v.color, v.size, v.priceOverride, v.compareAtPriceOverride, v.weightGram, stock, index],
      );
      keep.push(n(rows[0].id));
    }
  }
  await exec.query(
    `UPDATE product_variants SET deleted_at = now(), is_active = false
     WHERE product_id = $1 AND NOT (id = ANY($2::bigint[]))`,
    [productId, keep.length ? keep : [0]],
  );
}

export async function addImage(productId: number, url: string, alt: string | null, exec: Db = db): Promise<void> {
  await exec.query(
    `INSERT INTO product_images (product_id, url, alt_text, sort_order)
     VALUES ($1, $2, $3, COALESCE((SELECT max(sort_order)+1 FROM product_images WHERE product_id=$1), 0))
     ON CONFLICT DO NOTHING`,
    [productId, url, alt],
  );
}

export async function deleteImage(id: number, productId: number, exec: Db = db): Promise<void> {
  await exec.query(`DELETE FROM product_images WHERE id = $1 AND product_id = $2`, [id, productId]);
}

export async function listAdminProducts(exec: Db = db) {
  const rows = await exec.query(
    `SELECT p.id, p.name, p.slug, p.status, p.sale_type, p.base_price, p.compare_at_price, p.category_id,
            p.po_close_at, p.po_quota, p.po_ordered_count, c.name AS category
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.deleted_at IS NULL ORDER BY p.updated_at DESC LIMIT 200`,
  );
  return rows.map((r) => ({
    id: n(r.id),
    name: String(r.name),
    slug: String(r.slug),
    status: String(r.status),
    saleType: String(r.sale_type),
    basePrice: n(r.base_price),
    comparePrice: r.compare_at_price == null ? null : n(r.compare_at_price),
    categoryId: n(r.category_id),
    poCloseAt: r.po_close_at ? String(r.po_close_at) : null,
    poQuota: r.po_quota == null ? null : n(r.po_quota),
    poOrdered: n(r.po_ordered_count),
    category: String(r.category),
  }));
}

export async function listPoProducts(exec: Db = db) {
  const rows = await exec.query(
    `SELECT id, name, po_close_at, po_est_ship_date, po_quota, po_ordered_count,
            (po_close_at > now() AND (po_quota IS NULL OR po_quota <= 0 OR po_ordered_count < po_quota)) AS open
     FROM products WHERE sale_type = 'preorder' AND deleted_at IS NULL ORDER BY po_close_at`,
  );
  return rows.map((r) => ({
    id: n(r.id),
    name: String(r.name),
    closeAt: String(r.po_close_at),
    estShip: r.po_est_ship_date ? String(r.po_est_ship_date).slice(0, 10) : null,
    quota: r.po_quota == null ? null : n(r.po_quota),
    ordered: n(r.po_ordered_count),
    open: Boolean(r.open),
  }));
}
