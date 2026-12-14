import "server-only";
import { AppError } from "@/lib/errors";

const BASE = "https://rajaongkir.komerce.id/api/v1";

function key() {
  const k = process.env.RAJAONGKIR_API_KEY;
  if (!k) throw new AppError(503, "SHIPPING_UNAVAILABLE", "Ongkir belum bisa dihitung. Kunci RajaOngkir belum diisi.");
  return k;
}

export interface RemoteArea {
  id: string;
  label: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
}

export interface Rate {
  courier: string;
  courierName: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
}

export async function searchDestinations(q: string): Promise<RemoteArea[]> {
  const res = await fetch(`${BASE}/destination/domestic-destination?search=${encodeURIComponent(q)}&limit=12`, {
    headers: { key: key() },
    cache: "no-store",
  });
  if (!res.ok) throw new AppError(502, "SHIPPING_PROVIDER", "Pencarian wilayah sedang gagal. Coba lagi.");
  const body = (await res.json()) as { data?: Record<string, unknown>[] };
  return (body.data ?? []).map((d) => ({
    id: String(d.id ?? d.subdistrict_id ?? ""),
    label: String(d.label ?? d.subdistrict_name ?? ""),
    province: String(d.province_name ?? ""),
    city: String(d.city_name ?? ""),
    district: String(d.district_name ?? d.subdistrict_name ?? ""),
    postalCode: String(d.zip_code ?? ""),
  })).filter((a) => a.id);
}

/** Berat dibulatkan ke atas per 100 gram, minimum 100. */
export function roundWeight(gram: number) {
  return Math.max(100, Math.ceil(gram / 100) * 100);
}

export async function calculateCost(originId: string, destinationId: string, weightGram: number, couriers: string): Promise<Rate[]> {
  const weight = roundWeight(weightGram);
  const form = new URLSearchParams({
    origin: originId,
    destination: destinationId,
    weight: String(weight),
    courier: couriers,
    price: "lowest",
  });
  const res = await fetch(`${BASE}/calculate/domestic-cost`, {
    method: "POST",
    headers: { key: key(), "content-type": "application/x-www-form-urlencoded" },
    body: form,
    cache: "no-store",
  });
  if (!res.ok) throw new AppError(502, "SHIPPING_PROVIDER", "Perhitungan ongkir sedang gagal. Coba lagi.");
  const body = (await res.json()) as { data?: unknown };
  return normalizeRates(body.data);
}

function normalizeRates(data: unknown): Rate[] {
  const out: Rate[] = [];
  const list = Array.isArray(data) ? data : [];
  for (const row of list) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    if (typeof r.cost === "number" || typeof r.cost === "string") {
      out.push({
        courier: String(r.code ?? r.courier ?? ""),
        courierName: String(r.name ?? r.code ?? ""),
        service: String(r.service ?? ""),
        description: String(r.description ?? r.service ?? ""),
        cost: Math.round(Number(r.cost)),
        etd: String(r.etd ?? ""),
      });
      continue;
    }
    const costs = Array.isArray(r.costs) ? r.costs : [];
    for (const c of costs) {
      const cost = c as Record<string, unknown>;
      const value = Array.isArray(cost.cost) ? (cost.cost[0] as Record<string, unknown>) : cost;
      out.push({
        courier: String(r.code ?? ""),
        courierName: String(r.name ?? r.code ?? ""),
        service: String(cost.service ?? ""),
        description: String(cost.description ?? ""),
        cost: Math.round(Number(value?.value ?? value?.cost ?? 0)),
        etd: String(value?.etd ?? ""),
      });
    }
  }
  return out.filter((r) => r.courier && r.service && r.cost >= 0);
}

export interface TrackEvent {
  time: string;
  description: string;
}

export async function trackWaybill(waybill: string, courier: string): Promise<TrackEvent[]> {
  const delivery = process.env.RAJAONGKIR_DELIVERY_API_KEY || process.env.RAJAONGKIR_API_KEY;
  if (!delivery) throw new AppError(503, "TRACKING_UNAVAILABLE", "Pelacakan resi belum bisa dipakai. Kunci RajaOngkir belum diisi.");
  const form = new URLSearchParams({ awb: waybill, courier });
  const res = await fetch(`${BASE}/track/waybill`, {
    method: "POST",
    headers: { key: delivery, "content-type": "application/x-www-form-urlencoded" },
    body: form,
    cache: "no-store",
  });
  if (!res.ok) return [];
  const body = (await res.json()) as { data?: { manifest?: { manifest_date?: string; manifest_time?: string; manifest_description?: string }[] } };
  const manifest = body.data?.manifest ?? [];
  return manifest.map((m) => ({
    time: `${m.manifest_date ?? ""} ${m.manifest_time ?? ""}`.trim(),
    description: m.manifest_description ?? "",
  }));
}
