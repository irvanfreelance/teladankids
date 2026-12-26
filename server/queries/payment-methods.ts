import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n } from "@/server/db/map";

export interface PayInstruction {
  id: number;
  title: string;
  content: string;
  sortOrder: number;
}

export interface PayMethod {
  id: number;
  code: string;
  name: string;
  logoUrl: string | null;
  type: string;
  adminFeeFlat: number;
  adminFeePct: number;
  isActive: boolean;
  isRedirect: boolean;
  sortOrder: number;
  instructions: PayInstruction[];
}

function mapMethod(r: Row, instructions: PayInstruction[]): PayMethod {
  return {
    id: n(r.id),
    code: String(r.code),
    name: String(r.name),
    logoUrl: (r.logo_url as string) ?? null,
    type: String(r.type),
    adminFeeFlat: n(r.admin_fee_flat),
    adminFeePct: n(r.admin_fee_pct),
    isActive: Boolean(r.is_active),
    isRedirect: Boolean(r.is_redirect),
    sortOrder: n(r.sort_order),
    instructions,
  };
}

async function attach(rows: Row[], exec: Db): Promise<PayMethod[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => n(r.id));
  const slots = ids.map((_, i) => `$${i + 1}`).join(", ");
  const steps = await exec.query(
    `SELECT id, payment_method_id, title, content, sort_order
     FROM payment_instructions WHERE payment_method_id IN (${slots})
     ORDER BY sort_order, id`,
    ids,
  );
  const byMethod = new Map<number, PayInstruction[]>();
  for (const s of steps) {
    const mid = n(s.payment_method_id);
    const list = byMethod.get(mid) ?? [];
    list.push({ id: n(s.id), title: String(s.title), content: String(s.content), sortOrder: n(s.sort_order) });
    byMethod.set(mid, list);
  }
  return rows.map((r) => mapMethod(r, byMethod.get(n(r.id)) ?? []));
}

const COLS = `id, code, name, logo_url, type, admin_fee_flat, admin_fee_pct, is_active, is_redirect, sort_order`;

export async function listPaymentMethods(activeOnly: boolean, exec: Db = db): Promise<PayMethod[]> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM payment_methods ${activeOnly ? "WHERE is_active" : ""} ORDER BY sort_order, id`,
  );
  return attach(rows, exec);
}

export async function getPaymentMethodByCode(code: string, exec: Db = db): Promise<PayMethod | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM payment_methods WHERE code = $1`, [code]);
  const list = await attach(rows, exec);
  return list[0] ?? null;
}

export async function getPaymentMethodById(id: number, exec: Db = db): Promise<PayMethod | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM payment_methods WHERE id = $1`, [id]);
  const list = await attach(rows, exec);
  return list[0] ?? null;
}

export async function setPaymentMethodActive(id: number, isActive: boolean, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE payment_methods SET is_active = $2 WHERE id = $1`, [id, isActive]);
}

export async function getInstruction(id: number, exec: Db = db): Promise<(PayInstruction & { methodId: number }) | null> {
  const rows = await exec.query(
    `SELECT id, payment_method_id, title, content, sort_order FROM payment_instructions WHERE id = $1`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: n(r.id),
    methodId: n(r.payment_method_id),
    title: String(r.title),
    content: String(r.content),
    sortOrder: n(r.sort_order),
  };
}

export async function updateInstruction(
  p: { id: number; title: string; content: string; sortOrder: number },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE payment_instructions SET title = $2, content = $3, sort_order = $4 WHERE id = $1`,
    [p.id, p.title, p.content, p.sortOrder],
  );
}

export async function updatePaymentMethod(
  p: { id: number; name: string; logoUrl: string | null; adminFeeFlat: number; adminFeePct: number; isActive: boolean; sortOrder: number },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE payment_methods SET name=$2, logo_url=$3, admin_fee_flat=$4, admin_fee_pct=$5, is_active=$6, sort_order=$7 WHERE id=$1`,
    [p.id, p.name, p.logoUrl, p.adminFeeFlat, p.adminFeePct, p.isActive, p.sortOrder],
  );
}

export async function insertInstruction(
  p: { methodId: number; title: string; content: string; sortOrder: number },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `INSERT INTO payment_instructions (payment_method_id, title, content, sort_order)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (payment_method_id, title) DO UPDATE SET content = EXCLUDED.content, sort_order = EXCLUDED.sort_order`,
    [p.methodId, p.title, p.content, p.sortOrder],
  );
}

export async function deleteInstruction(id: number, exec: Db = db): Promise<void> {
  await exec.query(`DELETE FROM payment_instructions WHERE id = $1`, [id]);
}
