import "server-only";
import { db, type Db } from "@/server/db/client";
import { n } from "@/server/db/map";

export async function dashboard(exec: Db = db) {
  const [sum, series, low, top, statuses] = await Promise.all([
    exec.query(
      `SELECT
         COALESCE(sum(grand_total) FILTER (WHERE status IN ('paid','packing','shipped','completed')), 0) AS omzet,
         count(*) FILTER (WHERE status IN ('paid','packing','shipped','completed')) AS orders,
         count(*) FILTER (WHERE status = 'paid') AS need_pack,
         COALESCE(sum(shipping_discount) FILTER (WHERE status IN ('paid','packing','shipped','completed')), 0) AS shipping_subsidy
       FROM orders WHERE created_at > now() - interval '30 days'`,
    ),
    exec.query(
      `SELECT to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day,
              COALESCE(sum(grand_total) FILTER (WHERE status IN ('paid','packing','shipped','completed')),0) AS omzet,
              count(*) FILTER (WHERE status IN ('paid','packing','shipped','completed')) AS pesanan,
              COALESCE(sum(shipping_discount) FILTER (WHERE status IN ('paid','packing','shipped','completed')),0) AS subsidi
       FROM orders WHERE created_at > now() - interval '30 days'
       GROUP BY 1 ORDER BY 1`,
    ),
    exec.query(
      `SELECT v.sku, p.name, v.color, v.size, (v.stock_on_hand - v.stock_reserved) AS available
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE p.sale_type = 'ready' AND v.is_active AND v.deleted_at IS NULL AND p.deleted_at IS NULL
         AND v.stock_on_hand - v.stock_reserved < 5
       ORDER BY available, v.id LIMIT 8`,
    ),
    exec.query(
      `SELECT p.name, sum(oi.quantity)::int AS qty, sum(oi.line_total) AS omzet
       FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
       WHERE o.status IN ('paid','packing','shipped','completed') AND o.created_at > now() - interval '30 days'
       GROUP BY p.name ORDER BY omzet DESC LIMIT 5`,
    ),
    exec.query(
      `SELECT status, count(*)::int AS c FROM orders
       WHERE created_at > now() - interval '30 days' GROUP BY status`,
    ),
  ]);
  const s = sum[0];
  return {
    omzet: n(s.omzet),
    orders: n(s.orders),
    needPack: n(s.need_pack),
    shippingSubsidy: n(s.shipping_subsidy),
    series: series.map((r) => ({ day: String(r.day), omzet: n(r.omzet), pesanan: n(r.pesanan), subsidi: n(r.subsidi) })),
    statuses: statuses.map((r) => ({ status: String(r.status), count: n(r.c) })),
    low: low.map((r) => ({
      sku: String(r.sku),
      name: String(r.name),
      label: `${r.color} / ${r.size}`,
      available: n(r.available),
    })),
    top: top.map((r) => ({ name: String(r.name), qty: n(r.qty), omzet: n(r.omzet) })),
  };
}

export async function salesReport(from: string, to: string, exec: Db = db) {
  const rows = await exec.query(
    `SELECT order_number, status, subtotal, discount_total, shipping_cost, shipping_discount, grand_total, created_at
     FROM orders WHERE created_at >= $1::date AND created_at < ($2::date + interval '1 day')
       AND status IN ('paid','packing','shipped','completed')
     ORDER BY created_at`,
    [from, to],
  );
  const items = rows.map((r) => ({
    orderNumber: String(r.order_number),
    status: String(r.status),
    subtotal: n(r.subtotal),
    discount: n(r.discount_total),
    shipping: n(r.shipping_cost),
    shippingDiscount: n(r.shipping_discount),
    grandTotal: n(r.grand_total),
    createdAt: String(r.created_at),
  }));
  const summary = items.reduce(
    (a, i) => ({
      omzet: a.omzet + i.grandTotal,
      shipping: a.shipping + i.shipping,
      discount: a.discount + i.discount,
      shippingSubsidy: a.shippingSubsidy + i.shippingDiscount,
      count: a.count + 1,
    }),
    { omzet: 0, shipping: 0, discount: 0, shippingSubsidy: 0, count: 0 },
  );
  const topRows = await exec.query(
    `SELECT p.name, sum(oi.quantity)::int AS qty, sum(oi.line_total) AS omzet
     FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
     WHERE o.created_at >= $1::date AND o.created_at < ($2::date + interval '1 day')
       AND o.status IN ('paid','packing','shipped','completed')
     GROUP BY p.name ORDER BY omzet DESC LIMIT 8`,
    [from, to],
  );
  const dailyRows = await exec.query(
    `SELECT to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day,
            COALESCE(sum(grand_total),0) AS omzet,
            COALESCE(sum(shipping_discount),0) AS subsidi,
            count(*)::int AS pesanan
     FROM orders WHERE created_at >= $1::date AND created_at < ($2::date + interval '1 day')
       AND status IN ('paid','packing','shipped','completed')
     GROUP BY 1 ORDER BY 1`,
    [from, to],
  );
  return {
    items,
    summary,
    average: summary.count ? Math.round(summary.omzet / summary.count) : 0,
    topProducts: topRows.map((r) => ({ name: String(r.name), qty: n(r.qty), omzet: n(r.omzet) })),
    daily: dailyRows.map((r) => ({ day: String(r.day), omzet: n(r.omzet), subsidi: n(r.subsidi), pesanan: n(r.pesanan) })),
  };
}
