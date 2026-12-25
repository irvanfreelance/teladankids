import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";

export interface Affiliate {
  id: number;
  customerId: number | null;
  refSlug: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
}

const map = (r: Row): Affiliate => ({
  id: n(r.id),
  customerId: nn(r.customer_id),
  refSlug: String(r.ref_slug),
  name: String(r.name),
  email: String(r.email),
  phone: (r.phone as string) ?? null,
  status: String(r.status),
  bankName: (r.bank_name as string) ?? null,
  bankAccountNumber: (r.bank_account_number as string) ?? null,
  bankAccountName: (r.bank_account_name as string) ?? null,
});

const COLS = `id, customer_id, ref_slug, name, email, phone, status, bank_name, bank_account_number, bank_account_name`;

export async function getAffiliateByCustomer(customerId: number, exec: Db = db): Promise<Affiliate | null> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM affiliates WHERE customer_id = $1 AND deleted_at IS NULL`,
    [customerId],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function getAffiliateBySlug(slug: string, exec: Db = db): Promise<Affiliate | null> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM affiliates WHERE lower(ref_slug) = lower($1) AND deleted_at IS NULL AND status = 'active'`,
    [slug],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function getAffiliateById(id: number, exec: Db = db): Promise<Affiliate | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM affiliates WHERE id = $1 AND deleted_at IS NULL`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

export async function slugTaken(slug: string, exceptId?: number, exec: Db = db): Promise<boolean> {
  const rows = await exec.query(
    `SELECT 1 FROM affiliates WHERE lower(ref_slug) = lower($1) AND ($2::bigint IS NULL OR id <> $2) LIMIT 1`,
    [slug, exceptId ?? null],
  );
  return rows.length > 0;
}

export async function createAffiliate(
  p: { customerId: number; refSlug: string; name: string; email: string; phone: string; bankName: string; bankAccountNumber: string; bankAccountName: string; status?: "pending" | "active" },
  exec: Db = db,
): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO affiliates (customer_id, ref_slug, name, email, phone, status, bank_name, bank_account_number, bank_account_name)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [p.customerId, p.refSlug, p.name, p.email, p.phone, p.status ?? "pending", p.bankName, p.bankAccountNumber, p.bankAccountName],
  );
  return n(rows[0].id);
}

export async function updateAffiliateSlug(id: number, slug: string, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE affiliates SET ref_slug = $2 WHERE id = $1`, [id, slug]);
}

export async function updateAffiliateBank(
  id: number,
  p: { bankName: string; bankAccountNumber: string; bankAccountName: string; phone: string },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE affiliates SET bank_name=$2, bank_account_number=$3, bank_account_name=$4, phone=$5 WHERE id=$1`,
    [id, p.bankName, p.bankAccountNumber, p.bankAccountName, p.phone],
  );
}

export async function listAffiliates(exec: Db = db): Promise<Affiliate[]> {
  const rows = await exec.query(`SELECT ${COLS} FROM affiliates WHERE deleted_at IS NULL ORDER BY created_at DESC`);
  return rows.map(map);
}

export async function setAffiliateStatus(id: number, status: "pending" | "active" | "suspended", exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE affiliates SET status = $2, approved_at = CASE WHEN $2 = 'active' THEN COALESCE(approved_at, now()) ELSE approved_at END WHERE id = $1`,
    [id, status],
  );
}

export async function recordClick(
  p: { affiliateId: number; productId: number | null; visitorId: string; landingPath: string; referrer: string | null; dedupeKey: string },
  exec: Db = db,
): Promise<number | null> {
  const rows = await exec.query(
    `INSERT INTO affiliate_clicks (affiliate_id, product_id, visitor_id, landing_path, referrer, dedupe_key)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id`,
    [p.affiliateId, p.productId, p.visitorId, p.landingPath, p.referrer, p.dedupeKey],
  );
  return rows[0] ? n(rows[0].id) : null;
}

export interface ClickStat {
  landingPath: string;
  clicks: number;
  orders: number;
  commission: number;
}

export async function linkStats(affiliateId: number, exec: Db = db): Promise<ClickStat[]> {
  const rows = await exec.query(
    `SELECT c.landing_path, count(*)::int AS clicks,
            count(DISTINCT o.id)::int AS orders,
            COALESCE(sum(cm.commission_amount), 0) AS commission
     FROM affiliate_clicks c
     LEFT JOIN orders o ON o.affiliate_click_id = c.id
     LEFT JOIN affiliate_commissions cm ON cm.order_id = o.id AND cm.status <> 'cancelled'
     WHERE c.affiliate_id = $1
     GROUP BY c.landing_path ORDER BY clicks DESC LIMIT 30`,
    [affiliateId],
  );
  return rows.map((r) => ({
    landingPath: String(r.landing_path),
    clicks: n(r.clicks),
    orders: n(r.orders),
    commission: n(r.commission),
  }));
}

export async function affiliateTotals(affiliateId: number, exec: Db = db) {
  const rows = await exec.query(
    `SELECT
       (SELECT count(*) FROM affiliate_clicks WHERE affiliate_id = $1) AS clicks,
       (SELECT count(*) FROM orders WHERE affiliate_id = $1 AND status NOT IN ('unpaid','cancelled')) AS orders,
       (SELECT COALESCE(sum(subtotal - discount_total),0) FROM orders WHERE affiliate_id = $1 AND status NOT IN ('unpaid','cancelled')) AS omzet,
       (SELECT COALESCE(sum(commission_amount),0) FROM affiliate_commissions WHERE affiliate_id = $1 AND status = 'pending') AS pending,
       (SELECT COALESCE(sum(commission_amount),0) FROM affiliate_commissions WHERE affiliate_id = $1 AND status = 'ready' AND payout_id IS NULL) AS ready,
       (SELECT COALESCE(sum(commission_amount),0) FROM affiliate_commissions WHERE affiliate_id = $1 AND status = 'paid') AS paid`,
    [affiliateId],
  );
  const r = rows[0];
  return {
    clicks: n(r.clicks),
    orders: n(r.orders),
    omzet: n(r.omzet),
    pending: n(r.pending),
    ready: n(r.ready),
    paid: n(r.paid),
  };
}

export interface CommissionRow {
  id: number;
  orderNumber: string;
  baseAmount: number;
  commissionAmount: number;
  status: string;
  createdAt: string;
}

export async function listCommissions(affiliateId: number, exec: Db = db): Promise<CommissionRow[]> {
  const rows = await exec.query(
    `SELECT c.id, o.order_number, c.base_amount, c.commission_amount, c.status, c.created_at
     FROM affiliate_commissions c JOIN orders o ON o.id = c.order_id
     WHERE c.affiliate_id = $1 ORDER BY c.created_at DESC LIMIT 100`,
    [affiliateId],
  );
  return rows.map((r) => ({
    id: n(r.id),
    orderNumber: String(r.order_number),
    baseAmount: n(r.base_amount),
    commissionAmount: n(r.commission_amount),
    status: String(r.status),
    createdAt: iso(r.created_at) as string,
  }));
}
