export type ScheduleStatus = "aktif" | "terjadwal" | "berakhir" | "nonaktif";

export function scheduleStatus(
  isActive: boolean,
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  now: Date = new Date(),
): ScheduleStatus {
  if (!isActive) return "nonaktif";
  const t = now.getTime();
  if (startsAt && new Date(startsAt).getTime() > t) return "terjadwal";
  if (endsAt && new Date(endsAt).getTime() <= t) return "berakhir";
  return "aktif";
}

export const FREE_SHIPPING_STATUS_LABEL: Record<ScheduleStatus, string> = {
  aktif: "Aktif",
  terjadwal: "Terjadwal",
  berakhir: "Berakhir",
  nonaktif: "Nonaktif",
};

export const PRICE_PROMO_STATUS_LABEL: Record<ScheduleStatus, string> = {
  aktif: "Sedang Berlangsung",
  terjadwal: "Terjadwal",
  berakhir: "Berakhir",
  nonaktif: "Nonaktif",
};

/** datetime-local dianggap WIB (UTC+7). */
export function parseWibDateTime(value: string | null | undefined): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const withZone = /Z$|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw.length === 16 ? `${raw}:00` : raw}+07:00`;
  const d = new Date(withZone);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO -> nilai input datetime-local dalam WIB. */
export function toWibDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const wib = new Date(d.getTime() + 7 * 3600_000);
  return wib.toISOString().slice(0, 16);
}
