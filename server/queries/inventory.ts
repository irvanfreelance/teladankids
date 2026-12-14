import "server-only";
import { db, type Db } from "@/server/db/client";

export async function reserveStock(variantId: number, qty: number, orderId: number, exec: Db): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE product_variants SET stock_reserved = stock_reserved + $2
     WHERE id = $1 AND deleted_at IS NULL AND stock_on_hand - stock_reserved >= $2
     RETURNING stock_on_hand, stock_reserved`,
    [variantId, qty],
  );
  if (!rows[0]) return false;
  await exec.query(
    `INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, on_hand_after, reserved_after, order_id, note)
     VALUES ($1, 'reserve', $2, $3, $4, $5, 'reservasi checkout')`,
    [variantId, qty, rows[0].stock_on_hand, rows[0].stock_reserved, orderId],
  );
  return true;
}

export async function releaseReserved(variantId: number, qty: number, orderId: number, exec: Db): Promise<void> {
  const rows = await exec.query(
    `UPDATE product_variants SET stock_reserved = GREATEST(stock_reserved - $2, 0)
     WHERE id = $1 RETURNING stock_on_hand, stock_reserved`,
    [variantId, qty],
  );
  if (!rows[0]) return;
  await exec.query(
    `INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, on_hand_after, reserved_after, order_id, note, idempotency_key)
     VALUES ($1, 'release', $2, $3, $4, $5, 'lepas reservasi', $6)
     ON CONFLICT DO NOTHING`,
    [variantId, -qty, rows[0].stock_on_hand, rows[0].stock_reserved, orderId, `release:${orderId}:${variantId}`],
  );
}

export async function commitSale(variantId: number, qty: number, orderId: number, exec: Db): Promise<void> {
  const rows = await exec.query(
    `UPDATE product_variants SET
       stock_on_hand = stock_on_hand - $2,
       stock_reserved = GREATEST(stock_reserved - $2, 0)
     WHERE id = $1 RETURNING stock_on_hand, stock_reserved`,
    [variantId, qty],
  );
  if (!rows[0]) return;
  await exec.query(
    `INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, on_hand_after, reserved_after, order_id, note, idempotency_key)
     VALUES ($1, 'sale', $2, $3, $4, $5, 'penjualan lunas', $6) ON CONFLICT DO NOTHING`,
    [variantId, -qty, rows[0].stock_on_hand, rows[0].stock_reserved, orderId, `sale:${orderId}:${variantId}`],
  );
}

export async function returnStock(variantId: number, qty: number, orderId: number, exec: Db): Promise<void> {
  const rows = await exec.query(
    `UPDATE product_variants SET stock_on_hand = stock_on_hand + $2 WHERE id = $1 RETURNING stock_on_hand, stock_reserved`,
    [variantId, qty],
  );
  if (!rows[0]) return;
  await exec.query(
    `INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, on_hand_after, reserved_after, order_id, note, idempotency_key)
     VALUES ($1, 'return', $2, $3, $4, $5, 'pengembalian stok', $6) ON CONFLICT DO NOTHING`,
    [variantId, qty, rows[0].stock_on_hand, rows[0].stock_reserved, orderId, `return:${orderId}:${variantId}`],
  );
}

export async function adjustStock(variantId: number, nextOnHand: number, adminId: number, note: string, exec: Db = db): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE product_variants SET stock_on_hand = stock_reserved + $2
     WHERE id = $1 AND $2 >= 0
     RETURNING stock_on_hand, stock_reserved`,
    [variantId, nextOnHand],
  );
  if (!rows[0]) return false;
  await exec.query(
    `INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, on_hand_after, reserved_after, admin_id, note)
     VALUES ($1, 'adjustment', 0, $2, $3, $4, $5)`,
    [variantId, rows[0].stock_on_hand, rows[0].stock_reserved, adminId, note],
  );
  return true;
}

export async function reservePo(productId: number, qty: number, exec: Db): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE products SET po_ordered_count = po_ordered_count + $2
     WHERE id = $1 AND sale_type = 'preorder' AND po_close_at > now()
       AND (po_quota IS NULL OR po_quota <= 0 OR po_ordered_count + $2 <= po_quota)
     RETURNING id`,
    [productId, qty],
  );
  return rows.length > 0;
}

export async function releasePo(productId: number, qty: number, exec: Db): Promise<void> {
  await exec.query(
    `UPDATE products SET po_ordered_count = GREATEST(po_ordered_count - $2, 0) WHERE id = $1 AND sale_type = 'preorder'`,
    [productId, qty],
  );
}
