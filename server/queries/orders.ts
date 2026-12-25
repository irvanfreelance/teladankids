import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { dateOnly, iso, n, nn } from "@/server/db/map";

export interface OrderItem {
  id: number;
  productId: number;
  variantId: number;
  productName: string;
  variantLabel: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  weightGram: number;
  saleType: string;
  poCloseAt: string | null;
  poEstShipDate: string | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: number | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  status: string;
  shipRecipientName: string;
  shipPhone: string;
  shipAddressLine: string;
  shipAreaId: number;
  shipCity: string;
  shipPostalCode: string;
  courierCode: string;
  courierService: string;
  courierLabel: string;
  shippingCost: number;
  voucherCode: string | null;
  subtotal: number;
  discountTotal: number;
  shippingDiscount: number;
  freeShippingRuleId: number | null;
  freeShippingRuleName: string | null;
  grandTotal: number;
  totalWeightGram: number;
  hasPreorder: boolean;
  poEstShipDate: string | null;
  customerNote: string | null;
  cancelReason: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  packingAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  waybill: string | null;
  paymentMethod: string | null;
  items: OrderItem[];
}

const ORDER_COLS = `o.id, o.order_number, o.customer_id, o.guest_name, o.guest_email, o.guest_phone, o.status,
  o.ship_recipient_name, o.ship_phone, o.ship_address_line, o.ship_area_id, o.ship_city, o.ship_postal_code,
  o.courier_code, o.courier_service, o.courier_label, o.shipping_cost, o.voucher_code, o.subtotal, o.discount_total,
  o.shipping_discount, o.free_shipping_rule_id, o.free_shipping_rule_name, o.grand_total, o.total_weight_gram, o.has_preorder, to_char(o.po_est_ship_date,'YYYY-MM-DD') AS po_est_ship_date,
  o.customer_note, o.cancel_reason, o.expires_at, o.paid_at, o.packing_at, o.shipped_at, o.completed_at, o.created_at,
  (SELECT waybill_id FROM shipments s WHERE s.order_id = o.id ORDER BY s.id DESC LIMIT 1) AS waybill,
  (SELECT CASE WHEN p.bank IS NOT NULL AND p.bank <> '' THEN upper(p.bank) || ' (' || p.payment_type || ')' ELSE upper(p.payment_type) END FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS payment_method`;

function mapItem(r: Row): OrderItem {
  return {
    id: n(r.id),
    productId: n(r.product_id),
    variantId: n(r.variant_id),
    productName: String(r.product_name),
    variantLabel: String(r.variant_label),
    sku: String(r.sku),
    imageUrl: (r.image_url as string) ?? null,
    unitPrice: n(r.unit_price),
    quantity: n(r.quantity),
    lineTotal: n(r.line_total),
    weightGram: n(r.weight_gram),
    saleType: String(r.sale_type),
    poCloseAt: iso(r.po_close_at),
    poEstShipDate: dateOnly(r.po_est_ship_date),
  };
}

function mapOrder(r: Row, items: OrderItem[]): Order {
  return {
    id: n(r.id),
    orderNumber: String(r.order_number),
    customerId: nn(r.customer_id),
    guestName: (r.guest_name as string) ?? null,
    guestEmail: (r.guest_email as string) ?? null,
    guestPhone: (r.guest_phone as string) ?? null,
    status: String(r.status),
    shipRecipientName: String(r.ship_recipient_name),
    shipPhone: String(r.ship_phone),
    shipAddressLine: String(r.ship_address_line),
    shipAreaId: n(r.ship_area_id),
    shipCity: String(r.ship_city),
    shipPostalCode: String(r.ship_postal_code),
    courierCode: String(r.courier_code),
    courierService: String(r.courier_service),
    courierLabel: String(r.courier_label),
    shippingCost: n(r.shipping_cost),
    voucherCode: (r.voucher_code as string) ?? null,
    subtotal: n(r.subtotal),
    discountTotal: n(r.discount_total),
    shippingDiscount: n(r.shipping_discount),
    freeShippingRuleId: nn(r.free_shipping_rule_id),
    freeShippingRuleName: (r.free_shipping_rule_name as string) ?? null,
    grandTotal: n(r.grand_total),
    totalWeightGram: n(r.total_weight_gram),
    hasPreorder: Boolean(r.has_preorder),
    poEstShipDate: dateOnly(r.po_est_ship_date),
    customerNote: (r.customer_note as string) ?? null,
    cancelReason: (r.cancel_reason as string) ?? null,
    expiresAt: iso(r.expires_at),
    paidAt: iso(r.paid_at),
    packingAt: iso(r.packing_at),
    shippedAt: iso(r.shipped_at),
    completedAt: iso(r.completed_at),
    createdAt: iso(r.created_at) as string,
    waybill: (r.waybill as string) ?? null,
    paymentMethod: (r.payment_method as string) ?? null,
    items,
  };
}

async function withItems(rows: Row[], exec: Db): Promise<Order[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => n(r.id));
  const items = await exec.query(
    `SELECT id, order_id, product_id, variant_id, product_name, variant_label, sku, image_url, unit_price, quantity,
            line_total, weight_gram, sale_type, po_close_at, to_char(po_est_ship_date,'YYYY-MM-DD') AS po_est_ship_date
     FROM order_items WHERE order_id = ANY($1::bigint[]) ORDER BY id`,
    [ids],
  );
  const grouped = new Map<number, OrderItem[]>();
  for (const item of items) {
    const key = n(item.order_id);
    const list = grouped.get(key) ?? [];
    list.push(mapItem(item));
    grouped.set(key, list);
  }
  return rows.map((r) => mapOrder(r, grouped.get(n(r.id)) ?? []));
}

export async function getOrderById(id: number, exec: Db = db): Promise<Order | null> {
  const rows = await exec.query(`SELECT ${ORDER_COLS} FROM orders o WHERE o.id = $1`, [id]);
  const list = await withItems(rows, exec);
  return list[0] ?? null;
}

export async function getOrderByNumber(orderNumber: string, exec: Db = db): Promise<Order | null> {
  const rows = await exec.query(`SELECT ${ORDER_COLS} FROM orders o WHERE o.order_number = $1`, [orderNumber]);
  const list = await withItems(rows, exec);
  return list[0] ?? null;
}

export async function getOrderForCustomer(orderNumber: string, customerId: number, exec: Db = db): Promise<Order | null> {
  const rows = await exec.query(
    `SELECT ${ORDER_COLS} FROM orders o WHERE o.order_number = $1 AND o.customer_id = $2`,
    [orderNumber, customerId],
  );
  const list = await withItems(rows, exec);
  return list[0] ?? null;
}

export async function getOrderForGuest(orderNumber: string, phone: string, exec: Db = db): Promise<Order | null> {
  const rows = await exec.query(
    `SELECT ${ORDER_COLS} FROM orders o WHERE o.order_number = $1 AND regexp_replace(o.ship_phone, '\\D', '', 'g') = $2`,
    [orderNumber, phone],
  );
  const list = await withItems(rows, exec);
  return list[0] ?? null;
}

export async function listCustomerOrders(customerId: number, status: string | null, limit: number, offset: number, exec: Db = db) {
  const rows = status
    ? await exec.query(
        `SELECT ${ORDER_COLS} FROM orders o WHERE o.customer_id = $1 AND o.status = $2 ORDER BY o.created_at DESC LIMIT $3 OFFSET $4`,
        [customerId, status, limit, offset],
      )
    : await exec.query(
        `SELECT ${ORDER_COLS} FROM orders o WHERE o.customer_id = $1 ORDER BY o.created_at DESC LIMIT $2 OFFSET $3`,
        [customerId, limit, offset],
      );
  return withItems(rows, exec);
}

export async function countCustomerOrders(customerId: number, exec: Db = db): Promise<Record<string, number>> {
  const rows = await exec.query(
    `SELECT status, count(*) AS c FROM orders WHERE customer_id = $1 GROUP BY status`,
    [customerId],
  );
  const out: Record<string, number> = {};
  for (const r of rows) out[String(r.status)] = n(r.c);
  return out;
}

export interface OrderListFilter {
  status?: string;
  q?: string;
  preorder?: boolean;
  limit: number;
  offset: number;
}

export async function listAdminOrders(f: OrderListFilter, exec: Db = db) {
  const where: string[] = ["TRUE"];
  const params: unknown[] = [];
  const add = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (f.status) where.push(`o.status = ${add(f.status)}`);
  if (f.preorder) where.push(`o.has_preorder`);
  if (f.q) where.push(`(o.order_number ILIKE ${add("%" + f.q + "%")} OR o.ship_recipient_name ILIKE ${add("%" + f.q + "%")})`);
  params.push(f.limit, f.offset);
  const rows = await exec.query(
    `SELECT ${ORDER_COLS}, count(*) OVER() AS total_count FROM orders o WHERE ${where.join(" AND ")}
     ORDER BY o.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  const total = rows[0] ? n(rows[0].total_count) : 0;
  return { items: await withItems(rows, exec), total };
}

export interface NewOrder {
  customerId: number | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  shipRecipientName: string;
  shipPhone: string;
  shipAddressLine: string;
  shipAreaId: number;
  shipCity: string;
  shipPostalCode: string;
  courierCode: string;
  courierService: string;
  courierLabel: string;
  shippingCost: number;
  voucherId: number | null;
  voucherCode: string | null;
  subtotal: number;
  discountTotal: number;
  shippingDiscount: number;
  freeShippingRuleId: number | null;
  freeShippingRuleName: string | null;
  grandTotal: number;
  totalWeightGram: number;
  hasPreorder: boolean;
  poEstShipDate: string | null;
  affiliateId: number | null;
  affiliateRefSlug: string | null;
  affiliateClickId: number | null;
  customerNote: string | null;
  expiresAtMinutes: number;
}

export async function insertOrder(o: NewOrder, exec: Db): Promise<{ id: number; orderNumber: string }> {
  const rows = await exec.query(
    `INSERT INTO orders (
       order_number, customer_id, guest_name, guest_email, guest_phone, status,
       ship_recipient_name, ship_phone, ship_address_line, ship_area_id, ship_city, ship_postal_code,
       courier_code, courier_service, courier_label, shipping_cost, voucher_id, voucher_code,
       subtotal, discount_total, shipping_discount, free_shipping_rule_id, free_shipping_rule_name,
       grand_total, total_weight_gram, has_preorder, po_est_ship_date,
       affiliate_id, affiliate_ref_slug, affiliate_click_id, customer_note, expires_at
     ) VALUES (
       'TK-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD') || '-' || lpad(nextval('order_number_seq')::text, 6, '0'),
       $1,$2,$3,$4,'unpaid',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,
       now() + ($30 || ' minutes')::interval
     ) RETURNING id, order_number`,
    [
      o.customerId, o.guestName, o.guestEmail, o.guestPhone, o.shipRecipientName, o.shipPhone, o.shipAddressLine,
      o.shipAreaId, o.shipCity, o.shipPostalCode, o.courierCode, o.courierService, o.courierLabel, o.shippingCost,
      o.voucherId, o.voucherCode, o.subtotal, o.discountTotal, o.shippingDiscount, o.freeShippingRuleId, o.freeShippingRuleName,
      o.grandTotal, o.totalWeightGram,
      o.hasPreorder, o.poEstShipDate, o.affiliateId, o.affiliateRefSlug, o.affiliateClickId, o.customerNote,
      String(o.expiresAtMinutes),
    ],
  );
  return { id: n(rows[0].id), orderNumber: String(rows[0].order_number) };
}

export interface NewItem {
  productId: number;
  variantId: number;
  productName: string;
  variantLabel: string;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  weightGram: number;
  saleType: string;
  poCloseAt: string | null;
  poEstShipDate: string | null;
}

export async function insertItems(orderId: number, items: NewItem[], exec: Db): Promise<void> {
  for (const i of items) {
    await exec.query(
      `INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_label, sku, image_url,
         unit_price, quantity, line_total, weight_gram, sale_type, po_close_at, po_est_ship_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [orderId, i.productId, i.variantId, i.productName, i.variantLabel, i.sku, i.imageUrl, i.unitPrice, i.quantity,
        i.lineTotal, i.weightGram, i.saleType, i.poCloseAt, i.poEstShipDate],
    );
  }
}

export async function addHistory(
  p: { orderId: number; from: string | null; to: string; actor: string; adminId?: number | null; customerId?: number | null; note?: string | null },
  exec: Db,
): Promise<void> {
  await exec.query(
    `INSERT INTO order_status_histories (order_id, from_status, to_status, actor_type, admin_id, customer_id, note)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [p.orderId, p.from, p.to, p.actor, p.adminId ?? null, p.customerId ?? null, p.note ?? null],
  );
}

export async function listHistory(orderId: number, exec: Db = db) {
  const rows = await exec.query(
    `SELECT from_status, to_status, actor_type, note, created_at FROM order_status_histories
     WHERE order_id = $1 ORDER BY created_at, id`,
    [orderId],
  );
  return rows.map((r) => ({
    from: (r.from_status as string) ?? null,
    to: String(r.to_status),
    actor: String(r.actor_type),
    note: (r.note as string) ?? null,
    at: iso(r.created_at) as string,
  }));
}

export async function transitionOrder(
  orderId: number,
  from: string,
  to: string,
  extra: string,
  params: unknown[],
  exec: Db,
): Promise<boolean> {
  const rows = await exec.query(
    `UPDATE orders SET status = $3 ${extra} WHERE id = $1 AND status = $2 RETURNING id`,
    [orderId, from, to, ...params],
  );
  return rows.length > 0;
}

export async function markPaid(orderId: number, exec: Db) {
  const rows = await exec.query(
    `UPDATE orders SET status = 'paid', paid_at = now()
     WHERE id = $1 AND status = 'unpaid'
     RETURNING id, affiliate_id, subtotal, discount_total`,
    [orderId],
  );
  const r = rows[0];
  if (!r) return null;
  return { id: n(r.id), affiliateId: nn(r.affiliate_id), subtotal: n(r.subtotal), discountTotal: n(r.discount_total) };
}

export async function bumpSold(productId: number, qty: number, exec: Db): Promise<void> {
  await exec.query(`UPDATE products SET sold_count = sold_count + $2 WHERE id = $1`, [productId, qty]);
}

export async function insertShipment(orderId: number, courier: string, service: string, cost: number, exec: Db): Promise<void> {
  await exec.query(
    `INSERT INTO shipments (order_id, provider, courier_code, courier_service, shipping_cost, status)
     VALUES ($1, 'rajaongkir', $2, $3, $4, 'pending')`,
    [orderId, courier, service, cost],
  );
}

export async function setWaybill(orderId: number, waybill: string, exec: Db): Promise<void> {
  await exec.query(
    `UPDATE shipments SET waybill_id = $2, status = 'confirmed', updated_at = now() WHERE order_id = $1`,
    [orderId, waybill],
  );
}

export async function listOrderItemsRaw(orderId: number, exec: Db) {
  const rows = await exec.query(
    `SELECT product_id, variant_id, quantity, sale_type FROM order_items WHERE order_id = $1`,
    [orderId],
  );
  return rows.map((r) => ({
    productId: n(r.product_id),
    variantId: n(r.variant_id),
    quantity: n(r.quantity),
    saleType: String(r.sale_type),
  }));
}

export async function poMatrix(productId: number, exec: Db = db) {
  const rows = await exec.query(
    `SELECT oi.variant_label, sum(oi.quantity)::int AS qty
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE oi.product_id = $1 AND oi.sale_type = 'preorder' AND o.status IN ('paid','packing','shipped','completed')
     GROUP BY oi.variant_label ORDER BY oi.variant_label`,
    [productId],
  );
  return rows.map((r) => ({ label: String(r.variant_label), qty: n(r.qty) }));
}

export async function markPoPacking(productId: number, adminId: number, exec: Db): Promise<number> {
  const rows = await exec.query(
    `UPDATE orders o SET status = 'packing', packing_at = now()
     WHERE o.status = 'paid' AND o.has_preorder
       AND EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id AND i.product_id = $1)
     RETURNING o.id`,
    [productId],
  );
  for (const r of rows) {
    await addHistory({ orderId: n(r.id), from: "paid", to: "packing", actor: "admin", adminId, note: "Mulai produksi" }, exec);
  }
  return rows.length;
}
