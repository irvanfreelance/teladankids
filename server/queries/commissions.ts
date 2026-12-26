import "server-only";
import type { Db } from "@/server/db/client";
import { db } from "@/server/db/client";
import { n, nn } from "@/server/db/map";

export async function activeRule(affiliateId: number, exec: Db = db) {
  const rows = await exec.query(
    `SELECT id, commission_type, percent_value, fixed_amount FROM affiliate_commission_rules
     WHERE is_active AND (valid_from IS NULL OR valid_from <= now()) AND (valid_until IS NULL OR valid_until > now())
       AND (affiliate_id = $1 OR affiliate_id IS NULL)
     ORDER BY affiliate_id NULLS LAST LIMIT 1`,
    [affiliateId],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: n(r.id),
    type: String(r.commission_type),
    percent: nn(r.percent_value),
    fixed: nn(r.fixed_amount),
  };
}

export async function createCommission(
  p: { affiliateId: number; orderId: number; ruleId: number | null; type: string; percent: number | null; fixed: number | null; base: number; amount: number },
  exec: Db,
): Promise<void> {
  await exec.query(
    `INSERT INTO affiliate_commissions (affiliate_id, order_id, rule_id, commission_type, percent_value, fixed_amount, base_amount, commission_amount, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending') ON CONFLICT (order_id) DO NOTHING`,
    [p.affiliateId, p.orderId, p.ruleId, p.type, p.percent, p.fixed, p.base, p.amount],
  );
}

export async function scheduleReady(orderId: number, holdDays: number, exec: Db): Promise<void> {
  if (holdDays <= 0) {
    await setCommissionStatus(orderId, "ready", exec);
    return;
  }
  await exec.query(
    `UPDATE affiliate_commissions SET ready_at = now() + ($2 || ' days')::interval
     WHERE order_id = $1 AND status = 'pending'`,
    [orderId, String(holdDays)],
  );
}

export async function promoteDueCommissions(exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE affiliate_commissions SET status = 'ready'
     WHERE status = 'pending' AND ready_at IS NOT NULL AND ready_at <= now()`,
  );
}

export async function setCommissionStatus(orderId: number, status: string, exec: Db): Promise<void> {
  await exec.query(
    `UPDATE affiliate_commissions SET status = $2,
       ready_at = CASE WHEN $2 = 'ready' THEN now() ELSE ready_at END,
       paid_at = CASE WHEN $2 = 'paid' THEN now() ELSE paid_at END
     WHERE order_id = $1 AND status <> 'paid'`,
    [orderId, status],
  );
}

export async function readyBalance(affiliateId: number, exec: Db = db): Promise<number> {
  const rows = await exec.query(
    `SELECT COALESCE(sum(commission_amount),0) AS s FROM affiliate_commissions
     WHERE affiliate_id = $1 AND status = 'ready' AND payout_id IS NULL`,
    [affiliateId],
  );
  return n(rows[0].s);
}

export async function lockReadyToPayout(affiliateId: number, payoutId: number, exec: Db): Promise<number> {
  const rows = await exec.query(
    `UPDATE affiliate_commissions SET payout_id = $2
     WHERE affiliate_id = $1 AND status = 'ready' AND payout_id IS NULL
     RETURNING commission_amount`,
    [affiliateId, payoutId],
  );
  return rows.reduce((s, r) => s + n(r.commission_amount), 0);
}

export async function setPayoutAmount(id: number, amount: number, exec: Db): Promise<void> {
  await exec.query(`UPDATE affiliate_payouts SET amount = $2 WHERE id = $1`, [id, amount]);
}

export async function insertPayout(
  p: { affiliateId: number; amount: number; bankName: string; accountNumber: string; accountName: string },
  exec: Db,
): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO affiliate_payouts (payout_number, affiliate_id, amount, bank_name, bank_account_number, bank_account_name)
     VALUES ('PYT-' || to_char(now() AT TIME ZONE 'Asia/Jakarta','YYMM') || '-' || lpad(nextval('payout_number_seq')::text, 4, '0'),
       $1,$2,$3,$4,$5) RETURNING id`,
    [p.affiliateId, p.amount, p.bankName, p.accountNumber, p.accountName],
  );
  return n(rows[0].id);
}

export async function listPayouts(affiliateId: number, exec: Db = db) {
  const rows = await exec.query(
    `SELECT payout_number, amount, status, requested_at, processed_at, transfer_reference
     FROM affiliate_payouts WHERE affiliate_id = $1 ORDER BY requested_at DESC`,
    [affiliateId],
  );
  return rows.map((r) => ({
    number: String(r.payout_number),
    amount: n(r.amount),
    status: String(r.status),
    requestedAt: String(r.requested_at),
    processedAt: r.processed_at ? String(r.processed_at) : null,
    reference: (r.transfer_reference as string) ?? null,
  }));
}

export async function listPayoutsAdmin(exec: Db = db) {
  const rows = await exec.query(
    `SELECT p.id, p.payout_number, p.amount, p.status, p.bank_name, p.bank_account_number, p.bank_account_name, a.name
     FROM affiliate_payouts p JOIN affiliates a ON a.id = p.affiliate_id
     ORDER BY p.requested_at DESC LIMIT 100`,
  );
  return rows.map((r) => ({
    id: n(r.id),
    number: String(r.payout_number),
    amount: n(r.amount),
    status: String(r.status),
    bankName: String(r.bank_name),
    accountNumber: String(r.bank_account_number),
    accountName: String(r.bank_account_name),
    affiliateName: String(r.name),
  }));
}

export async function markPayout(id: number, status: "paid" | "rejected", adminId: number, reference: string | null, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE affiliate_payouts SET status=$2, processed_by=$3, transfer_reference=$4, processed_at=now() WHERE id=$1`,
    [id, status, adminId, reference],
  );
  if (status === "paid") {
    await exec.query(`UPDATE affiliate_commissions SET status='paid', paid_at=now() WHERE payout_id=$1`, [id]);
  } else {
    await exec.query(`UPDATE affiliate_commissions SET payout_id=NULL WHERE payout_id=$1 AND status='ready'`, [id]);
  }
}

export async function getGlobalCommissionRule(exec: Db = db) {
  const rows = await exec.query(
    `SELECT commission_type, percent_value, fixed_amount FROM affiliate_commission_rules
     WHERE affiliate_id IS NULL AND is_active
     ORDER BY id DESC LIMIT 1`,
  );
  const r = rows[0];
  if (!r) return null;
  return {
    type: String(r.commission_type) === "fixed" ? "fixed" as const : "percent" as const,
    percent: nn(r.percent_value),
    fixed: nn(r.fixed_amount),
  };
}

export async function upsertGlobalRule(
  p: { type: "percent" | "fixed"; percent: number | null; fixed: number | null; adminId: number },
  exec: Db = db,
): Promise<void> {
  await exec.query(`UPDATE affiliate_commission_rules SET is_active = false WHERE affiliate_id IS NULL AND is_active`);
  await exec.query(
    `INSERT INTO affiliate_commission_rules (affiliate_id, commission_type, percent_value, fixed_amount, created_by)
     VALUES (NULL, $1, $2, $3, $4)`,
    [p.type, p.percent, p.fixed, p.adminId],
  );
}
