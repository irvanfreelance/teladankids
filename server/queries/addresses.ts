import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n } from "@/server/db/map";

export interface Address {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  isDefault: boolean;
  areaId: number;
  areaLabel: string;
  city: string;
  postalCode: string;
  providerAreaId: string;
}

const map = (r: Row): Address => ({
  id: n(r.id),
  label: String(r.label),
  recipientName: String(r.recipient_name),
  phone: String(r.phone),
  addressLine: String(r.address_line),
  isDefault: Boolean(r.is_default),
  areaId: n(r.shipping_area_id),
  areaLabel: String(r.area_label),
  city: String(r.city),
  postalCode: String(r.postal_code),
  providerAreaId: String(r.provider_area_id),
});

const SELECT = `a.id, a.label, a.recipient_name, a.phone, a.address_line, a.is_default, a.shipping_area_id,
  s.label AS area_label, s.city, s.postal_code, s.provider_area_id`;

export async function listAddresses(customerId: number, exec: Db = db): Promise<Address[]> {
  const rows = await exec.query(
    `SELECT ${SELECT} FROM customer_addresses a JOIN shipping_areas s ON s.id = a.shipping_area_id
     WHERE a.customer_id = $1 AND a.deleted_at IS NULL ORDER BY a.is_default DESC, a.id`,
    [customerId],
  );
  return rows.map(map);
}

export async function getAddress(id: number, customerId: number, exec: Db = db): Promise<Address | null> {
  const rows = await exec.query(
    `SELECT ${SELECT} FROM customer_addresses a JOIN shipping_areas s ON s.id = a.shipping_area_id
     WHERE a.id = $1 AND a.customer_id = $2 AND a.deleted_at IS NULL`,
    [id, customerId],
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function insertAddress(
  customerId: number,
  p: { label: string; recipientName: string; phone: string; addressLine: string; areaId: number; isDefault: boolean },
  exec: Db,
): Promise<number> {
  if (p.isDefault) {
    await exec.query(`UPDATE customer_addresses SET is_default = false WHERE customer_id = $1 AND deleted_at IS NULL`, [customerId]);
  }
  const rows = await exec.query(
    `INSERT INTO customer_addresses (customer_id, shipping_area_id, label, recipient_name, phone, address_line, is_default)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [customerId, p.areaId, p.label, p.recipientName, p.phone, p.addressLine, p.isDefault],
  );
  return n(rows[0].id);
}

export async function updateAddress(
  id: number,
  customerId: number,
  p: { label: string; recipientName: string; phone: string; addressLine: string; areaId: number; isDefault: boolean },
  exec: Db,
): Promise<void> {
  if (p.isDefault) {
    await exec.query(`UPDATE customer_addresses SET is_default = false WHERE customer_id = $1 AND deleted_at IS NULL`, [customerId]);
  }
  await exec.query(
    `UPDATE customer_addresses SET shipping_area_id=$3, label=$4, recipient_name=$5, phone=$6, address_line=$7, is_default=$8
     WHERE id=$1 AND customer_id=$2 AND deleted_at IS NULL`,
    [id, customerId, p.areaId, p.label, p.recipientName, p.phone, p.addressLine, p.isDefault],
  );
}

export async function softDeleteAddress(id: number, customerId: number, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE customer_addresses SET deleted_at = now(), is_default = false WHERE id = $1 AND customer_id = $2`,
    [id, customerId],
  );
}
