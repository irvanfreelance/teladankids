import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n } from "@/server/db/map";

export interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  placement: string;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

const COLS = `id, title, subtitle, image_url, mobile_image_url, link_url, placement, sort_order, is_active, starts_at, ends_at`;
const map = (r: Row): Banner => ({
  id: n(r.id),
  title: String(r.title),
  subtitle: (r.subtitle as string) ?? null,
  imageUrl: String(r.image_url),
  mobileImageUrl: (r.mobile_image_url as string) ?? null,
  linkUrl: (r.link_url as string) ?? null,
  placement: String(r.placement),
  sortOrder: n(r.sort_order),
  isActive: Boolean(r.is_active),
  startsAt: iso(r.starts_at),
  endsAt: iso(r.ends_at),
});

export async function listActiveBanners(placement = "home_hero", exec: Db = db): Promise<Banner[]> {
  const rows = await exec.query(
    `SELECT ${COLS} FROM banners WHERE is_active AND placement = $1
       AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now())
     ORDER BY sort_order, id`,
    [placement],
  );
  return rows.map(map);
}

export async function listAllBanners(exec: Db = db): Promise<Banner[]> {
  return (await exec.query(`SELECT ${COLS} FROM banners ORDER BY placement, sort_order, id`)).map(map);
}

export async function getBanner(id: number, exec: Db = db): Promise<Banner | null> {
  const rows = await exec.query(`SELECT ${COLS} FROM banners WHERE id = $1`, [id]);
  return rows[0] ? map(rows[0]) : null;
}

export interface BannerInput {
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  placement: string;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export async function createBanner(b: BannerInput, exec: Db = db): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO banners (title, subtitle, image_url, mobile_image_url, link_url, placement, sort_order, is_active, starts_at, ends_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [b.title, b.subtitle, b.imageUrl, b.mobileImageUrl, b.linkUrl, b.placement, b.sortOrder, b.isActive, b.startsAt, b.endsAt],
  );
  return n(rows[0].id);
}

export async function updateBanner(id: number, b: BannerInput, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE banners SET title=$2, subtitle=$3, image_url=$4, mobile_image_url=$5, link_url=$6, placement=$7,
       sort_order=$8, is_active=$9, starts_at=$10, ends_at=$11 WHERE id=$1`,
    [id, b.title, b.subtitle, b.imageUrl, b.mobileImageUrl, b.linkUrl, b.placement, b.sortOrder, b.isActive, b.startsAt, b.endsAt],
  );
}

export async function deleteBanner(id: number, exec: Db = db): Promise<void> {
  await exec.query(`DELETE FROM banners WHERE id=$1`, [id]);
}

export async function reorderBanners(ids: number[], exec: Db = db): Promise<void> {
  for (const [index, id] of ids.entries()) {
    await exec.query(`UPDATE banners SET sort_order = $2 WHERE id = $1`, [id, index]);
  }
}
