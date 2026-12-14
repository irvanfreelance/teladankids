import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n } from "@/server/db/map";

export interface Area {
  id: number;
  providerAreaId: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  label: string;
}

const map = (r: Row): Area => ({
  id: n(r.id),
  providerAreaId: String(r.provider_area_id),
  province: String(r.province),
  city: String(r.city),
  district: String(r.district),
  postalCode: String(r.postal_code),
  label: String(r.label),
});

export async function searchAreas(q: string, exec: Db = db): Promise<Area[]> {
  const rows = await exec.query(
    `SELECT id, provider_area_id, province, city, district, postal_code, label
     FROM shipping_areas
     WHERE provider = 'rajaongkir' AND lower(label) LIKE '%' || lower($1) || '%'
     ORDER BY label LIMIT 12`,
    [q],
  );
  return rows.map(map);
}

export async function getArea(id: number, exec: Db = db): Promise<Area | null> {
  const rows = await exec.query(
    `SELECT id, provider_area_id, province, city, district, postal_code, label FROM shipping_areas WHERE id = $1`,
    [id],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function upsertArea(
  p: { providerAreaId: string; province: string; city: string; district: string; postalCode: string; label: string },
  exec: Db = db,
): Promise<Area> {
  const rows = await exec.query(
    `INSERT INTO shipping_areas (provider, provider_area_id, province, city, district, postal_code, label)
     VALUES ('rajaongkir', $1, $2, $3, $4, $5, $6)
     ON CONFLICT (provider, provider_area_id) DO UPDATE SET label = EXCLUDED.label, cached_at = now()
     RETURNING id, provider_area_id, province, city, district, postal_code, label`,
    [p.providerAreaId, p.province, p.city, p.district, p.postalCode, p.label],
  );
  return map(rows[0]);
}
