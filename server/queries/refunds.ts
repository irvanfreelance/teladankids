import "server-only";
import { db, type Db } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";

export interface Refund {
  id: number;
  refundNumber: string;
  orderId: number;
  orderNumber: string;
  amount: number;
  reason: string | null;
  status: string;
  bankCode: string | null;
  accountNumber: string | null;
  accountHolderName: string | null;
  transferReference: string | null;
  requestedAt: string | null;
}

export async function refundForOrder(orderId: number, exec: Db = db): Promise<Refund | null> {
  const rows = await exec.query(
    `SELECT r.id, r.refund_number, r.order_id, o.order_number, r.amount, r.reason, r.status, r.bank_code,
            r.account_number, r.account_holder_name, r.transfer_reference, r.requested_at
     FROM order_refunds r JOIN orders o ON o.id = r.order_id
     WHERE r.order_id = $1 AND r.status <> 'rejected' ORDER BY r.id DESC LIMIT 1`,
    [orderId],
  );
  return rows[0] ? map(rows[0]) : null;
}

function map(r: Record<string, unknown>): Refund {
  return {
    id: n(r.id),
    refundNumber: String(r.refund_number),
    orderId: n(r.order_id),
    orderNumber: String(r.order_number),
    amount: n(r.amount),
    reason: (r.reason as string) ?? null,
    status: String(r.status),
    bankCode: (r.bank_code as string) ?? null,
    accountNumber: (r.account_number as string) ?? null,
    accountHolderName: (r.account_holder_name as string) ?? null,
    transferReference: (r.transfer_reference as string) ?? null,
    requestedAt: iso(r.requested_at),
  };
}

export async function createRefund(
  p: { orderId: number; customerId: number | null; bankAccountId: number | null; amount: number; reason: string; bankCode: string; accountNumber: string; accountHolderName: string },
  exec: Db,
): Promise<string> {
  const rows = await exec.query(
    `INSERT INTO order_refunds (refund_number, order_id, customer_id, customer_bank_account_id, amount, reason_type, reason,
       bank_code, account_number, account_holder_name)
     VALUES ('RF-' || to_char(now() AT TIME ZONE 'Asia/Jakarta','YYMMDD') || '-' || lpad(nextval('refund_number_seq')::text, 4, '0'),
       $1,$2,$3,$4,'cancel_paid',$5,$6,$7,$8) RETURNING refund_number`,
    [p.orderId, p.customerId, p.bankAccountId, p.amount, p.reason, p.bankCode, p.accountNumber, p.accountHolderName],
  );
  return String(rows[0].refund_number);
}

export async function listRefunds(status: string | null, exec: Db = db): Promise<Refund[]> {
  const rows = status
    ? await exec.query(
        `SELECT r.id, r.refund_number, r.order_id, o.order_number, r.amount, r.reason, r.status, r.bank_code,
                r.account_number, r.account_holder_name, r.transfer_reference, r.requested_at
         FROM order_refunds r JOIN orders o ON o.id = r.order_id WHERE r.status = $1 ORDER BY r.requested_at DESC`,
        [status],
      )
    : await exec.query(
        `SELECT r.id, r.refund_number, r.order_id, o.order_number, r.amount, r.reason, r.status, r.bank_code,
                r.account_number, r.account_holder_name, r.transfer_reference, r.requested_at
         FROM order_refunds r JOIN orders o ON o.id = r.order_id ORDER BY r.requested_at DESC LIMIT 200`,
      );
  return rows.map(map);
}

export async function markTransferred(id: number, adminId: number, reference: string | null, exec: Db = db): Promise<number | null> {
  const rows = await exec.query(
    `UPDATE order_refunds SET status = 'transferred', transfer_reference = $2, processed_by = $3, transferred_at = now(), updated_at = now()
     WHERE id = $1 AND status IN ('requested', 'approved') RETURNING order_id`,
    [id, reference, adminId],
  );
  return rows[0] ? n(rows[0].order_id) : nn(null);
}

export async function approveRefund(id: number, adminId: number, exec: Db = db): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE order_refunds SET status = 'approved', processed_by = $2, updated_at = now()
     WHERE id = $1 AND status = 'requested' RETURNING id`,
    [id, adminId],
  );
  return rows.length > 0;
}

export async function rejectRefund(id: number, adminId: number, exec: Db = db): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE order_refunds SET status = 'rejected', processed_by = $2, updated_at = now()
     WHERE id = $1 AND status IN ('requested', 'approved') RETURNING id`,
    [id, adminId],
  );
  return rows.length > 0;
}
