import "server-only";
import { db, type Db } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";

export interface Payment {
  id: number;
  orderId: number;
  attempt: number;
  midtransOrderId: string;
  paymentType: string;
  bank: string | null;
  status: string;
  grossAmount: number;
  adminFee: number;
  vaNumber: string | null;
  billerCode: string | null;
  billKey: string | null;
  qrString: string | null;
  qrUrl: string | null;
  deeplinkUrl: string | null;
  snapToken: string | null;
  snapRedirectUrl: string | null;
  channelMode: string;
  expiresAt: string | null;
}

const COLS = `id, order_id, attempt, midtrans_order_id, payment_type, bank, status, gross_amount, admin_fee, va_number, biller_code,
  bill_key, qr_string, qr_url, deeplink_url, snap_token, snap_redirect_url, channel_mode, expires_at`;

function map(r: Record<string, unknown>): Payment {
  return {
    id: n(r.id),
    orderId: n(r.order_id),
    attempt: n(r.attempt),
    midtransOrderId: String(r.midtrans_order_id),
    paymentType: String(r.payment_type),
    bank: (r.bank as string) ?? null,
    status: String(r.status),
    grossAmount: n(r.gross_amount),
    adminFee: n(r.admin_fee),
    vaNumber: (r.va_number as string) ?? null,
    billerCode: (r.biller_code as string) ?? null,
    billKey: (r.bill_key as string) ?? null,
    qrString: (r.qr_string as string) ?? null,
    qrUrl: (r.qr_url as string) ?? null,
    deeplinkUrl: (r.deeplink_url as string) ?? null,
    snapToken: (r.snap_token as string) ?? null,
    snapRedirectUrl: (r.snap_redirect_url as string) ?? null,
    channelMode: String(r.channel_mode),
    expiresAt: iso(r.expires_at),
  };
}

export async function latestPayment(orderId: number, exec: Db = db): Promise<Payment | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM payments WHERE order_id = $1 ORDER BY attempt DESC LIMIT 1`, [orderId]);
  return rows[0] ? map(rows[0]) : null;
}

export async function nextAttempt(orderId: number, exec: Db = db): Promise<number> {
  const rows = await exec.query(`SELECT COALESCE(max(attempt), 0) + 1 AS n FROM payments WHERE order_id = $1`, [orderId]);
  return n(rows[0].n);
}

export async function insertPayment(
  p: {
    orderId: number;
    attempt: number;
    midtransOrderId: string;
    paymentType: string;
    bank: string | null;
    grossAmount: number;
    adminFee?: number;
    idempotencyKey: string;
    channelMode: string;
    vaNumber?: string | null;
    billerCode?: string | null;
    billKey?: string | null;
    qrString?: string | null;
    qrUrl?: string | null;
    deeplinkUrl?: string | null;
    snapToken?: string | null;
    snapRedirectUrl?: string | null;
    transactionId?: string | null;
    status?: string;
    raw?: unknown;
    expiresAt?: string | null;
  },
  exec: Db = db,
): Promise<Payment> {
  const rows = await exec.query(
    `INSERT INTO payments (order_id, attempt, midtrans_order_id, payment_type, bank, status, gross_amount, admin_fee, va_number,
       biller_code, bill_key, qr_string, qr_url, deeplink_url, snap_token, snap_redirect_url, channel_mode,
       idempotency_key, transaction_id, raw_response, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21)
     RETURNING ${COLS}`,
    [
      p.orderId, p.attempt, p.midtransOrderId, p.paymentType, p.bank, p.status ?? "pending", p.grossAmount, p.adminFee ?? 0,
      p.vaNumber ?? null, p.billerCode ?? null, p.billKey ?? null, p.qrString ?? null, p.qrUrl ?? null,
      p.deeplinkUrl ?? null, p.snapToken ?? null, p.snapRedirectUrl ?? null, p.channelMode, p.idempotencyKey,
      p.transactionId ?? null, JSON.stringify(p.raw ?? {}), p.expiresAt ?? null,
    ],
  );
  return map(rows[0]);
}

export async function findPaymentByMidtransOrder(midtransOrderId: string, exec: Db = db): Promise<Payment | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM payments WHERE midtrans_order_id = $1`, [midtransOrderId]);
  return rows[0] ? map(rows[0]) : null;
}

export async function hasNotification(idem: string, exec: Db = db): Promise<boolean> {
  const rows = await exec.query(`SELECT 1 FROM payment_notifications WHERE idempotency_key = $1 LIMIT 1`, [idem]);
  return rows.length > 0;
}

export async function markPaymentStatus(id: number, status: string, paid: boolean, exec: Db): Promise<void> {
  await exec.query(
    `UPDATE payments SET status = $2, paid_at = CASE WHEN $3 THEN now() ELSE paid_at END WHERE id = $1`,
    [id, status, paid],
  );
}

export async function insertNotification(
  p: { paymentId: number | null; midtransOrderId: string; transactionId: string | null; status: string | null; statusCode: string | null; gross: string | null; signature: string | null; valid: boolean; idem: string; payload: unknown; result: string },
  exec: Db,
): Promise<boolean> {
  const rows = await exec.query(
    `INSERT INTO payment_notifications (payment_id, midtrans_order_id, transaction_id, transaction_status, status_code,
       gross_amount, signature_key, signature_valid, idempotency_key, payload, process_result, processed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11, now())
     ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`,
    [p.paymentId, p.midtransOrderId, p.transactionId, p.status, p.statusCode, p.gross, p.signature, p.valid, p.idem, JSON.stringify(p.payload), p.result],
  );
  return rows.length > 0;
}

export const paymentIdOrNull = nn;
