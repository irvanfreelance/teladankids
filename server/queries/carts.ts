import "server-only";
import { db, type Db } from "@/server/db/client";
import { n, nn } from "@/server/db/map";

export interface CartRow {
  id: number;
  customerId: number | null;
  voucherId: number | null;
  affiliateId: number | null;
}

export async function getCartById(id: number, exec: Db = db): Promise<CartRow | null> {
  const rows = await exec.query(
    `SELECT id, customer_id, voucher_id, affiliate_id FROM carts WHERE id = $1 AND status = 'active'`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  return { id: n(r.id), customerId: nn(r.customer_id), voucherId: nn(r.voucher_id), affiliateId: nn(r.affiliate_id) };
}

export async function getActiveCart(p: { customerId?: number | null; token?: string | null }, exec: Db = db): Promise<CartRow | null> {
  const rows = p.customerId
    ? await exec.query(
        `SELECT id, customer_id, voucher_id, affiliate_id FROM carts WHERE customer_id = $1 AND status = 'active'`,
        [p.customerId],
      )
    : p.token
      ? await exec.query(
          `SELECT id, customer_id, voucher_id, affiliate_id FROM carts WHERE session_token = $1 AND status = 'active'`,
          [p.token],
        )
      : [];
  const r = rows[0];
  if (!r) return null;
  return { id: n(r.id), customerId: nn(r.customer_id), voucherId: nn(r.voucher_id), affiliateId: nn(r.affiliate_id) };
}

export async function createCart(p: { customerId?: number | null; token?: string | null; affiliateId?: number | null }, exec: Db = db): Promise<CartRow> {
  const rows = await exec.query(
    `INSERT INTO carts (customer_id, session_token, affiliate_id, expires_at)
     VALUES ($1, $2, $3, now() + interval '30 days') RETURNING id, customer_id, voucher_id, affiliate_id`,
    [p.customerId ?? null, p.customerId ? null : p.token ?? null, p.affiliateId ?? null],
  );
  const r = rows[0];
  return { id: n(r.id), customerId: nn(r.customer_id), voucherId: nn(r.voucher_id), affiliateId: nn(r.affiliate_id) };
}

export async function setCartVoucher(cartId: number, voucherId: number | null, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE carts SET voucher_id = $2 WHERE id = $1`, [cartId, voucherId]);
}

export async function setCartAffiliate(cartId: number, affiliateId: number | null, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE carts SET affiliate_id = COALESCE($2, affiliate_id) WHERE id = $1`, [cartId, affiliateId]);
}

export async function listCartItems(cartId: number, exec: Db = db): Promise<{ variantId: number; quantity: number }[]> {
  const rows = await exec.query(`SELECT variant_id, quantity FROM cart_items WHERE cart_id = $1 ORDER BY id`, [cartId]);
  return rows.map((r) => ({ variantId: n(r.variant_id), quantity: n(r.quantity) }));
}

export async function upsertCartItem(cartId: number, variantId: number, quantity: number, exec: Db = db): Promise<void> {
  if (quantity <= 0) {
    await exec.query(`DELETE FROM cart_items WHERE cart_id = $1 AND variant_id = $2`, [cartId, variantId]);
    return;
  }
  await exec.query(
    `INSERT INTO cart_items (cart_id, variant_id, quantity) VALUES ($1, $2, $3)
     ON CONFLICT (cart_id, variant_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
    [cartId, variantId, quantity],
  );
}

export async function markCartConverted(cartId: number, exec: Db): Promise<void> {
  await exec.query(`UPDATE carts SET status = 'converted' WHERE id = $1`, [cartId]);
}

/** Gabungkan keranjang tamu ke customer: jumlah dijumlahkan, keranjang tamu ditutup. */
export async function mergeGuestCart(customerId: number, token: string, exec: Db = db): Promise<void> {
  const guest = await getActiveCart({ token }, exec);
  if (!guest) return;
  const mine = await getActiveCart({ customerId }, exec);
  if (!mine) {
    await exec.query(`UPDATE carts SET customer_id = $2, session_token = NULL WHERE id = $1`, [guest.id, customerId]);
    return;
  }
  if (mine.id === guest.id) return;
  const items = await listCartItems(guest.id, exec);
  for (const item of items) {
    await exec.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity) VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, variant_id) DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [mine.id, item.variantId, item.quantity],
    );
  }
  await exec.query(`UPDATE carts SET status = 'abandoned' WHERE id = $1`, [guest.id]);
}
