import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n } from "@/server/db/map";

export interface Review {
  id: number;
  productId: number;
  reviewerName: string;
  rating: number;
  comment: string | null;
  photoUrls: string[];
  verified: boolean;
  adminReply: string | null;
  createdAt: string;
}

const map = (r: Row): Review => ({
  id: n(r.id),
  productId: n(r.product_id),
  reviewerName: String(r.reviewer_name),
  rating: n(r.rating),
  comment: (r.comment as string) ?? null,
  photoUrls: Array.isArray(r.photo_urls) ? (r.photo_urls as string[]) : [],
  verified: r.order_item_id !== null && r.order_item_id !== undefined,
  adminReply: (r.admin_reply as string) ?? null,
  createdAt: iso(r.created_at) as string,
});

export async function listProductReviews(productId: number, limit = 20, exec: Db = db): Promise<Review[]> {
  const rows = await exec.query(
    `SELECT id, product_id, order_item_id, reviewer_name, rating, comment, photo_urls, admin_reply, created_at
     FROM reviews WHERE product_id = $1 AND status = 'published' ORDER BY created_at DESC LIMIT $2`,
    [productId, limit],
  );
  return rows.map(map);
}

export interface ReviewableItem {
  orderItemId: number;
  orderNumber: string;
  productId: number;
  productName: string;
  variantLabel: string;
  imageUrl: string | null;
  reviewed: boolean;
}

/** Item pesanan selesai milik customer; kepemilikan diperiksa lewat customer_id. */
export async function listReviewableItems(orderNumber: string, customerId: number, exec: Db = db): Promise<ReviewableItem[]> {
  const rows = await exec.query(
    `SELECT oi.id, o.order_number, oi.product_id, oi.product_name, oi.variant_label, oi.image_url,
            EXISTS (SELECT 1 FROM reviews r WHERE r.order_item_id = oi.id) AS reviewed
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.order_number = $1 AND o.customer_id = $2 AND o.status = 'completed' ORDER BY oi.id`,
    [orderNumber, customerId],
  );
  return rows.map((r) => ({
    orderItemId: n(r.id),
    orderNumber: String(r.order_number),
    productId: n(r.product_id),
    productName: String(r.product_name),
    variantLabel: String(r.variant_label),
    imageUrl: (r.image_url as string) ?? null,
    reviewed: Boolean(r.reviewed),
  }));
}

export async function createReview(
  input: { productId: number; orderItemId: number; customerId: number; reviewerName: string; rating: number; comment: string | null; photoUrls: string[] },
  exec: Db,
): Promise<number | null> {
  const rows = await exec.query(
    `INSERT INTO reviews (product_id, order_item_id, customer_id, reviewer_name, rating, comment, photo_urls)
     VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT DO NOTHING RETURNING id`,
    [input.productId, input.orderItemId, input.customerId, input.reviewerName, input.rating, input.comment, JSON.stringify(input.photoUrls)],
  );
  return rows[0] ? n(rows[0].id) : null;
}

export async function refreshProductRating(productId: number, exec: Db): Promise<void> {
  await exec.query(
    `UPDATE products SET
       rating_avg = COALESCE((SELECT round(avg(rating)::numeric, 2) FROM reviews WHERE product_id = $1 AND status = 'published'), 0),
       review_count = (SELECT count(*) FROM reviews WHERE product_id = $1 AND status = 'published')
     WHERE id = $1`,
    [productId],
  );
}

export async function listAllReviewsAdmin(limit = 100, exec: Db = db) {
  const rows = await exec.query(
    `SELECT r.id, r.product_id, r.order_item_id, r.reviewer_name, r.rating, r.comment, r.photo_urls, r.admin_reply, r.created_at,
            r.status, p.name AS product_name
     FROM reviews r JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({ ...map(r), status: String(r.status), productName: String(r.product_name) }));
}

export async function setReviewStatus(id: number, status: "published" | "hidden", exec: Db): Promise<number | null> {
  const rows = await exec.query(`UPDATE reviews SET status = $2 WHERE id = $1 RETURNING product_id`, [id, status]);
  return rows[0] ? n(rows[0].product_id) : null;
}

export async function replyReview(id: number, reply: string, exec: Db): Promise<void> {
  await exec.query(`UPDATE reviews SET admin_reply = $2, replied_at = now() WHERE id = $1`, [id, reply]);
}

export interface Testimonial {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  reviewerName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export async function listFeaturedTestimonials(limit = 10, exec: Db = db): Promise<Testimonial[]> {
  const rows = await exec.query(
    `SELECT r.id, r.product_id, r.order_item_id, r.reviewer_name, r.rating, r.comment, r.created_at,
            p.name AS product_name, p.slug AS product_slug
     FROM reviews r
     JOIN products p ON p.id = r.product_id
     WHERE r.status = 'published' AND r.comment IS NOT NULL AND btrim(r.comment) <> ''
     ORDER BY r.rating DESC, r.created_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: n(r.id),
    productId: n(r.product_id),
    productName: String(r.product_name),
    productSlug: String(r.product_slug),
    reviewerName: String(r.reviewer_name),
    rating: n(r.rating),
    comment: String(r.comment),
    verified: r.order_item_id !== null && r.order_item_id !== undefined,
    createdAt: iso(r.created_at) as string,
  }));
}
