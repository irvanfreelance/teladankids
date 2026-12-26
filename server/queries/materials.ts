import "server-only";
import { db, type Db } from "@/server/db/client";
import { n } from "@/server/db/map";

export interface Material {
  id: number;
  title: string;
  materialType: string;
  fileUrl: string;
  captionHtml: string | null;
  productId: number | null;
  downloadCount: number;
}

export async function listAllMaterials(exec: Db = db): Promise<Material[]> {
  const rows = await exec.query(
    `SELECT id, title, material_type, file_url, caption_html, product_id, download_count
     FROM promo_materials ORDER BY sort_order, id DESC`,
  );
  return rows.map((r) => ({
    id: n(r.id),
    title: String(r.title),
    materialType: String(r.material_type),
    fileUrl: String(r.file_url),
    captionHtml: (r.caption_html as string) ?? null,
    productId: r.product_id == null ? null : n(r.product_id),
    downloadCount: n(r.download_count),
  }));
}

export async function listMaterials(exec: Db = db): Promise<Material[]> {
  const rows = await exec.query(
    `SELECT id, title, material_type, file_url, caption_html, product_id, download_count
     FROM promo_materials WHERE is_active ORDER BY sort_order, id`,
  );
  return rows.map((r) => ({
    id: n(r.id),
    title: String(r.title),
    materialType: String(r.material_type),
    fileUrl: String(r.file_url),
    captionHtml: (r.caption_html as string) ?? null,
    productId: r.product_id == null ? null : n(r.product_id),
    downloadCount: n(r.download_count),
  }));
}

export async function bumpDownload(id: number, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE promo_materials SET download_count = download_count + 1 WHERE id = $1`, [id]);
}

export async function createMaterial(
  p: { title: string; fileUrl: string; captionHtml: string | null; productId: number | null },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `INSERT INTO promo_materials (title, material_type, file_url, caption_html, product_id)
     VALUES ($1, 'image', $2, $3, $4)`,
    [p.title, p.fileUrl, p.captionHtml, p.productId],
  );
}
