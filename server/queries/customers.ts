import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { dateOnly, iso, n } from "@/server/db/map";

export interface Customer {
  id: number;
  googleSub: string;
  email: string;
  name: string;
  phone: string | null;
  gender: string | null;
  birthDate: string | null;
  avatarUrl: string | null;
  isActive: boolean;
}

const map = (r: Row): Customer => ({
  id: n(r.id),
  googleSub: String(r.google_sub),
  email: String(r.email),
  name: String(r.name),
  phone: (r.phone as string) ?? null,
  gender: (r.gender as string) ?? null,
  birthDate: dateOnly(r.birth_date),
  avatarUrl: (r.avatar_url as string) ?? null,
  isActive: Boolean(r.is_active),
});

const COLS = `id, google_sub, email, name, phone, gender, birth_date, avatar_url, is_active`;

export async function getCustomer(id: number, exec: Db = db): Promise<Customer | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM customers WHERE id = $1 AND deleted_at IS NULL`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

/** Buat atau perbarui customer dari akun Google yang email-nya terverifikasi. */
export async function upsertCustomerFromGoogle(
  input: { sub: string; email: string; name: string; avatarUrl: string | null },
  exec: Db = db,
): Promise<Customer> {
  const rows = await exec.query(
    `INSERT INTO customers (google_sub, email, name, avatar_url, last_login_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (google_sub) DO UPDATE SET
       email = EXCLUDED.email,
       avatar_url = COALESCE(EXCLUDED.avatar_url, customers.avatar_url),
       last_login_at = now()
     RETURNING ${COLS}`,
    [input.sub, input.email, input.name, input.avatarUrl],
  );
  return map(rows[0]);
}

export async function updateCustomerProfile(
  id: number,
  p: { name: string; phone: string | null; gender: string | null; birthDate: string | null },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE customers SET name = $2, phone = $3, gender = $4, birth_date = $5 WHERE id = $1 AND deleted_at IS NULL`,
    [id, p.name, p.phone, p.gender, p.birthDate],
  );
}

export interface BankAccount {
  id: number;
  bankCode: string;
  accountNumber: string;
  accountHolderName: string;
  updatedAt: string | null;
}

export async function getBankAccount(customerId: number, exec: Db = db): Promise<BankAccount | null> {
  const rows = await exec.query(
    `SELECT id, bank_code, account_number, account_holder_name, updated_at
     FROM customer_bank_accounts WHERE customer_id = $1`,
    [customerId],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: n(r.id),
    bankCode: String(r.bank_code),
    accountNumber: String(r.account_number),
    accountHolderName: String(r.account_holder_name),
    updatedAt: iso(r.updated_at),
  };
}

export async function saveBankAccount(
  customerId: number,
  p: { bankCode: string; accountNumber: string; accountHolderName: string },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `INSERT INTO customer_bank_accounts (customer_id, bank_code, account_number, account_holder_name)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (customer_id) DO UPDATE SET
       bank_code = EXCLUDED.bank_code,
       account_number = EXCLUDED.account_number,
       account_holder_name = EXCLUDED.account_holder_name`,
    [customerId, p.bankCode, p.accountNumber, p.accountHolderName],
  );
}
