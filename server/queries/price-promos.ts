import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";
import type { PricePromo } from "@/lib/pricing";

export interface PricePromoRow extends PricePromo {
  createdAt: string;
  updatedAt: string;
}

const COLS = `p.id, p.name, p.badge_label, p.discount_type, p.discount_value, p.max_discount, p.scope_type,
  p.starts_at, p.ends_at, p.priority, p.is_active, p.created_at, p.updated_at, p.deleted_at`;

function mapPromo(r: Row, categoryIds: number[], productIds: number[]): PricePromoRow {
  return {
    id: n(r.id),
    name: String(r.name),
    badgeLabel: (r.badge_label as string) ?? null,
    discountType: r.discount_type === "fixed" ? "fixed" : "percent",
    discountValue: n(r.discount_value),
    maxDiscount: nn(r.max_discount),
    scopeType: r.scope_type === "categories" || r.scope_type === "products" ? r.scope_type : "all",
    startsAt: iso(r.starts_at) as string,
    endsAt: iso(r.ends_at) as string,
    priority: n(r.priority),
    isActive: Boolean(r.is_active),
    deletedAt: iso(r.deleted_at),
    categoryIds,
    productIds,
    createdAt: iso(r.created_at) as string,
    updatedAt: iso(r.updated_at) as string,
  };
}

async function withTargets(rows: Row[], exec: Db): Promise<PricePromoRow[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => n(r.id));
  const targets = await exec.query(
    `SELECT promo_id, category_id, product_id FROM price_promo_targets WHERE promo_id = ANY($1::bigint[])`,
    [ids],
  );
  const cats = new Map<number, number[]>();
  const prods = new Map<number, number[]>();
  for (const t of targets) {
    const promoId = n(t.promo_id);
    if (t.category_id != null) {
      const list = cats.get(promoId) ?? [];
      list.push(n(t.category_id));
      cats.set(promoId, list);
    }
    if (t.product_id != null) {
      const list = prods.get(promoId) ?? [];
      list.push(n(t.product_id));
      prods.set(promoId, list);
    }
  }
  return rows.map((r) => mapPromo(r, cats.get(n(r.id)) ?? [], prods.get(n(r.id)) ?? []));
}

export async function listPricePromos(exec: Db = db): Promise<PricePromoRow[]> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM price_promos p WHERE p.deleted_at IS NULL ORDER BY p.starts_at DESC, p.id DESC`,
  );
  return withTargets(rows, exec);
}

export async function listLivePricePromos(exec: Db = db): Promise<PricePromo[]> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM price_promos p
     WHERE p.is_active AND p.deleted_at IS NULL AND p.starts_at <= now() AND p.ends_at > now()
     ORDER BY p.priority, p.id`,
  );
  return withTargets(rows, exec);
}

export async function getPricePromo(id: number, exec: Db = db): Promise<PricePromoRow | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM price_promos p WHERE p.id = $1 AND p.deleted_at IS NULL`, [id]);
  const list = await withTargets(rows, exec);
  return list[0] ?? null;
}

export interface PricePromoInput {
  name: string;
  badgeLabel: string | null;
  discountType: "percent" | "fixed";
  discountValue: number;
  maxDiscount: number | null;
  scopeType: "all" | "categories" | "products";
  startsAt: string;
  endsAt: string;
  priority: number;
  isActive: boolean;
  categoryIds: number[];
  productIds: number[];
}

async function replaceTargets(promoId: number, input: PricePromoInput, exec: Db): Promise<void> {
  await exec.query(`DELETE FROM price_promo_targets WHERE promo_id = $1`, [promoId]);
  if (input.scopeType === "categories") {
    for (const categoryId of input.categoryIds) {
      await exec.query(
        `INSERT INTO price_promo_targets (promo_id, category_id, product_id) VALUES ($1, $2, NULL)`,
        [promoId, categoryId],
      );
    }
  }
  if (input.scopeType === "products") {
    for (const productId of input.productIds) {
      await exec.query(
        `INSERT INTO price_promo_targets (promo_id, category_id, product_id) VALUES ($1, NULL, $2)`,
        [promoId, productId],
      );
    }
  }
}

export async function createPricePromo(v: PricePromoInput, exec: Db = db): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO price_promos (
       name, badge_label, discount_type, discount_value, max_discount, scope_type, starts_at, ends_at, priority, is_active
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [v.name, v.badgeLabel, v.discountType, v.discountValue, v.maxDiscount, v.scopeType, v.startsAt, v.endsAt, v.priority, v.isActive],
  );
  const id = n(rows[0].id);
  await replaceTargets(id, v, exec);
  return id;
}

export async function updatePricePromo(id: number, v: PricePromoInput, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE price_promos SET name=$2, badge_label=$3, discount_type=$4, discount_value=$5, max_discount=$6,
       scope_type=$7, starts_at=$8, ends_at=$9, priority=$10, is_active=$11
     WHERE id=$1 AND deleted_at IS NULL`,
    [id, v.name, v.badgeLabel, v.discountType, v.discountValue, v.maxDiscount, v.scopeType, v.startsAt, v.endsAt, v.priority, v.isActive],
  );
  await replaceTargets(id, v, exec);
}

export async function setPricePromoActive(id: number, isActive: boolean, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE price_promos SET is_active = $2 WHERE id = $1 AND deleted_at IS NULL`, [id, isActive]);
}

export async function softDeletePricePromo(id: number, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE price_promos SET deleted_at = now(), is_active = false WHERE id = $1 AND deleted_at IS NULL`, [id]);
}

export async function listPromoProductOptions(exec: Db = db): Promise<{ id: number; name: string }[]> {
  const rows = await exec.query(
    `SELECT id, name FROM products WHERE deleted_at IS NULL ORDER BY name LIMIT 400`,
  );
  return rows.map((r) => ({ id: n(r.id), name: String(r.name) }));
}
