import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n, nn } from "@/server/db/map";

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

const map = (r: Row): Category => ({
  id: n(r.id),
  name: String(r.name),
  slug: String(r.slug),
  description: (r.description as string) ?? null,
  imageUrl: (r.image_url as string) ?? null,
  sortOrder: n(r.sort_order),
  isActive: Boolean(r.is_active),
});

export async function listCategories(onlyActive = true, exec: Db = db): Promise<Category[]> {
  const rows = await exec.query(
    `SELECT id, name, slug, description, image_url, sort_order, is_active FROM categories
     WHERE deleted_at IS NULL ${onlyActive ? "AND is_active" : ""} ORDER BY sort_order, id`,
  );
  return rows.map(map);
}

export async function getCategoryBySlug(slug: string, exec: Db = db): Promise<Category | null> {
  const rows = await exec.query(
    `SELECT id, name, slug, description, image_url, sort_order, is_active FROM categories
     WHERE slug = $1 AND deleted_at IS NULL`,
    [slug],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function getCategoryById(id: number, exec: Db = db): Promise<Category | null> {
  const rows = await exec.query(
    `SELECT id, name, slug, description, image_url, sort_order, is_active FROM categories
     WHERE id = $1 AND deleted_at IS NULL`,
    [id],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function insertCategory(
  p: { name: string; slug: string; description: string | null; imageUrl: string | null; isActive: boolean },
  exec: Db = db,
): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO categories (name, slug, description, image_url, sort_order, is_active)
     VALUES ($1,$2,$3,$4, COALESCE((SELECT max(sort_order)+1 FROM categories WHERE deleted_at IS NULL), 0), $5)
     RETURNING id`,
    [p.name, p.slug, p.description, p.imageUrl, p.isActive],
  );
  return n(rows[0].id);
}

export async function updateCategory(
  id: number,
  p: { name: string; slug: string; description: string | null; imageUrl: string | null; isActive: boolean },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE categories SET name=$2, slug=$3, description=$4, image_url=$5, is_active=$6 WHERE id=$1 AND deleted_at IS NULL`,
    [id, p.name, p.slug, p.description, p.imageUrl, p.isActive],
  );
}

export async function reorderCategories(ids: number[], exec: Db = db): Promise<void> {
  for (const [index, id] of ids.entries()) {
    await exec.query(`UPDATE categories SET sort_order = $2 WHERE id = $1 AND deleted_at IS NULL`, [id, index]);
  }
}

export const categoryIdOrNull = nn;
