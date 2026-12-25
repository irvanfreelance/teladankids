import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";
import type { FreeShippingRule } from "@/lib/free-shipping";

export interface FreeShippingRuleRow extends FreeShippingRule {
  createdAt: string;
  updatedAt: string;
}

const COLS = `id, name, description, min_purchase, max_subsidy, target_provinces, applicable_couriers,
  applicable_sale_types, applicable_category_ids, stackable_with_voucher, priority, starts_at, ends_at,
  is_active, created_at, updated_at, deleted_at`;

function asStringArray(v: unknown): string[] | null {
  if (v == null) return null;
  if (Array.isArray(v)) return v.map(String);
  return null;
}

function asNumberArray(v: unknown): number[] | null {
  if (v == null) return null;
  if (Array.isArray(v)) return v.map((x) => Number(x)).filter((x) => Number.isFinite(x));
  return null;
}

const map = (r: Row): FreeShippingRuleRow => ({
  id: n(r.id),
  name: String(r.name),
  description: (r.description as string) ?? null,
  minPurchase: n(r.min_purchase),
  maxSubsidy: nn(r.max_subsidy),
  targetProvinces: asStringArray(r.target_provinces),
  applicableCouriers: (r.applicable_couriers as string) ?? null,
  applicableSaleTypes: (r.applicable_sale_types as string) ?? null,
  applicableCategoryIds: asNumberArray(r.applicable_category_ids),
  stackableWithVoucher: Boolean(r.stackable_with_voucher),
  priority: n(r.priority),
  startsAt: iso(r.starts_at),
  endsAt: iso(r.ends_at),
  isActive: Boolean(r.is_active),
  deletedAt: iso(r.deleted_at),
  createdAt: iso(r.created_at) as string,
  updatedAt: iso(r.updated_at) as string,
});

export async function listFreeShippingRules(exec: Db = db): Promise<FreeShippingRuleRow[]> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM free_shipping_rules WHERE deleted_at IS NULL ORDER BY priority, id`,
  );
  return rows.map(map);
}

export async function listLiveFreeShippingRules(exec: Db = db): Promise<FreeShippingRule[]> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM free_shipping_rules
     WHERE is_active AND deleted_at IS NULL
       AND (starts_at IS NULL OR starts_at <= now())
       AND (ends_at IS NULL OR ends_at > now())
     ORDER BY priority, id`,
  );
  return rows.map(map);
}

export async function getFreeShippingRule(id: number, exec: Db = db): Promise<FreeShippingRuleRow | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM free_shipping_rules WHERE id = $1 AND deleted_at IS NULL`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

export interface FreeShippingRuleInput {
  name: string;
  description: string | null;
  minPurchase: number;
  maxSubsidy: number | null;
  targetProvinces: string[] | null;
  applicableCouriers: string | null;
  applicableSaleTypes: string | null;
  applicableCategoryIds: number[] | null;
  stackableWithVoucher: boolean;
  priority: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

export async function createFreeShippingRule(v: FreeShippingRuleInput, exec: Db = db): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO free_shipping_rules (
       name, description, min_purchase, max_subsidy, target_provinces, applicable_couriers,
       applicable_sale_types, applicable_category_ids, stackable_with_voucher, priority, starts_at, ends_at, is_active
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [
      v.name, v.description, v.minPurchase, v.maxSubsidy, v.targetProvinces, v.applicableCouriers,
      v.applicableSaleTypes, v.applicableCategoryIds, v.stackableWithVoucher, v.priority, v.startsAt, v.endsAt, v.isActive,
    ],
  );
  return n(rows[0].id);
}

export async function updateFreeShippingRule(id: number, v: FreeShippingRuleInput, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE free_shipping_rules SET
       name=$2, description=$3, min_purchase=$4, max_subsidy=$5, target_provinces=$6, applicable_couriers=$7,
       applicable_sale_types=$8, applicable_category_ids=$9, stackable_with_voucher=$10, priority=$11,
       starts_at=$12, ends_at=$13, is_active=$14
     WHERE id=$1 AND deleted_at IS NULL`,
    [
      id, v.name, v.description, v.minPurchase, v.maxSubsidy, v.targetProvinces, v.applicableCouriers,
      v.applicableSaleTypes, v.applicableCategoryIds, v.stackableWithVoucher, v.priority, v.startsAt, v.endsAt, v.isActive,
    ],
  );
}

export async function setFreeShippingRuleActive(id: number, isActive: boolean, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE free_shipping_rules SET is_active = $2 WHERE id = $1 AND deleted_at IS NULL`, [id, isActive]);
}

export async function softDeleteFreeShippingRule(id: number, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE free_shipping_rules SET deleted_at = now(), is_active = false WHERE id = $1 AND deleted_at IS NULL`,
    [id],
  );
}
