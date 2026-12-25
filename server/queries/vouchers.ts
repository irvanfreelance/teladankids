import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";

export interface Voucher {
  id: number;
  code: string;
  name: string;
  description: string | null;
  discountType: "percent" | "fixed" | "free_shipping";
  discountValue: number;
  maxDiscount: number | null;
  minPurchase: number;
  quotaTotal: number | null;
  quotaUsed: number;
  perCustomerLimit: number;
  startsAt: string | null;
  endsAt: string | null;
  isPublic: boolean;
  isActive: boolean;
}

const COLS = `id, code, name, description, discount_type, discount_value, max_discount, min_purchase, quota_total,
  quota_used, per_customer_limit, starts_at, ends_at, is_public, is_active`;

const map = (r: Row): Voucher => ({
  id: n(r.id),
  code: String(r.code),
  name: String(r.name),
  description: (r.description as string) ?? null,
  discountType: r.discount_type as Voucher["discountType"],
  discountValue: n(r.discount_value),
  maxDiscount: nn(r.max_discount),
  minPurchase: n(r.min_purchase),
  quotaTotal: nn(r.quota_total),
  quotaUsed: n(r.quota_used),
  perCustomerLimit: n(r.per_customer_limit),
  startsAt: iso(r.starts_at),
  endsAt: iso(r.ends_at),
  isPublic: Boolean(r.is_public),
  isActive: Boolean(r.is_active),
});

const LIVE = `is_active AND deleted_at IS NULL AND (starts_at IS NULL OR starts_at <= now())
  AND (ends_at IS NULL OR ends_at > now()) AND (quota_total IS NULL OR quota_used < quota_total)`;

export async function listPublicVouchers(exec: Db = db): Promise<Voucher[]> {
  return (await exec.query(`SELECT ${COLS} FROM vouchers WHERE is_public AND ${LIVE} ORDER BY id`)).map(map);
}

export async function getLiveVoucherByCode(code: string, exec: Db = db): Promise<Voucher | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM vouchers WHERE upper(code) = upper($1) AND ${LIVE}`, [code]);
  return rows[0] ? map(rows[0]) : null;
}

export async function getVoucherById(id: number, exec: Db = db): Promise<Voucher | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM vouchers WHERE id = $1`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

export async function countCustomerUsage(voucherId: number, customerId: number, exec: Db = db): Promise<number> {
  const rows = await exec.query(
    `SELECT count(*) AS c FROM voucher_usages WHERE voucher_id = $1 AND customer_id = $2`,
    [voucherId, customerId],
  );
  return n(rows[0].c);
}

/** Klaim kuota atomik; false bila kuota habis. */
export async function claimVoucherQuota(id: number, exec: Db): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE vouchers SET quota_used = quota_used + 1
     WHERE id = $1 AND (quota_total IS NULL OR quota_used < quota_total) RETURNING id`,
    [id],
  );
  return rows.length > 0;
}

export async function releaseVoucherQuota(id: number, exec: Db): Promise<void> {
  await exec.query(`UPDATE vouchers SET quota_used = GREATEST(quota_used - 1, 0) WHERE id = $1`, [id]);
}

export async function recordVoucherUsage(
  voucherId: number, orderId: number, customerId: number | null, amount: number, exec: Db,
): Promise<void> {
  await exec.query(
    `INSERT INTO voucher_usages (voucher_id, order_id, customer_id, discount_amount) VALUES ($1,$2,$3,$4)
     ON CONFLICT DO NOTHING`,
    [voucherId, orderId, customerId, amount],
  );
}

export async function deleteVoucherUsage(orderId: number, exec: Db): Promise<number | null> {
  const rows = await exec.query(`DELETE FROM voucher_usages WHERE order_id = $1 RETURNING voucher_id`, [orderId]);
  return rows[0] ? n(rows[0].voucher_id) : null;
}

export async function listAllVouchers(exec: Db = db): Promise<Voucher[]> {
  return (await exec.query(`SELECT ${COLS} FROM vouchers WHERE deleted_at IS NULL ORDER BY id DESC`)).map(map);
}

export interface VoucherInput {
  code: string;
  name: string;
  description: string | null;
  discountType: Voucher["discountType"];
  discountValue: number;
  maxDiscount: number | null;
  minPurchase: number;
  quotaTotal: number | null;
  perCustomerLimit: number;
  startsAt: string | null;
  endsAt: string | null;
  isPublic: boolean;
  isActive: boolean;
}

export async function createVoucher(v: VoucherInput, exec: Db = db): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO vouchers (code, name, description, discount_type, discount_value, max_discount, min_purchase, quota_total,
       per_customer_limit, starts_at, ends_at, is_public, is_active)
     VALUES (upper($1),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [v.code, v.name, v.description, v.discountType, v.discountValue, v.maxDiscount, v.minPurchase, v.quotaTotal,
      v.perCustomerLimit, v.startsAt, v.endsAt, v.isPublic, v.isActive],
  );
  return n(rows[0].id);
}

export async function updateVoucher(id: number, v: VoucherInput, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE vouchers SET code=upper($2), name=$3, description=$4, discount_type=$5, discount_value=$6, max_discount=$7,
       min_purchase=$8, quota_total=$9, per_customer_limit=$10, starts_at=$11, ends_at=$12, is_public=$13, is_active=$14
     WHERE id=$1`,
    [id, v.code, v.name, v.description, v.discountType, v.discountValue, v.maxDiscount, v.minPurchase, v.quotaTotal,
      v.perCustomerLimit, v.startsAt, v.endsAt, v.isPublic, v.isActive],
  );
}

export async function setVoucherActive(id: number, isActive: boolean, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE vouchers SET is_active = $2 WHERE id = $1 AND deleted_at IS NULL`, [id, isActive]);
}

export async function softDeleteVoucher(id: number, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE vouchers SET deleted_at = now(), is_active = false WHERE id = $1`, [id]);
}
