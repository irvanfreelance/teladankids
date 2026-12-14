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

export const categoryIdOrNull = nn;
