const TZ = "Asia/Jakarta";

const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const dtFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ,
});

const toDate = (v: string | Date) => (v instanceof Date ? v : new Date(v));

export const fmtDate = (v: string | Date | null | undefined) => (v ? dateFmt.format(toDate(v)) : "-");
export const fmtDay = (v: string | Date | null | undefined) => (v ? dayFmt.format(toDate(v)) : "-");
export const fmtDateTime = (v: string | Date | null | undefined) =>
  v ? dtFmt.format(toDate(v)).replace(/\./g, ":").replace(",", "") + " WIB" : "-";

/** Tanggal "YYYY-MM-DD" untuk kolom date (tanpa pergeseran zona). */
export function fmtDateOnly(v: string | Date | null | undefined) {
  if (!v) return "-";
  if (v instanceof Date) {
    return Number.isNaN(v.getTime()) ? "-" : dayFmt.format(v);
  }
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    const parsed = new Date(v);
    return Number.isNaN(parsed.getTime()) ? "-" : dayFmt.format(parsed);
  }
  return dayFmt.format(new Date(Date.UTC(y, m - 1, d, 5)));
}

/** Masker nomor rekening: •••• •••• 3456. */
export function maskAccount(n: string) {
  return "•••• •••• " + n.slice(-4);
}

/** Masker nomor pesanan untuk affiliate. */
export function maskOrder(no: string) {
  return no.length > 6 ? no.slice(0, 6) + "•".repeat(Math.max(0, no.length - 9)) + no.slice(-3) : no;
}

export function normalizePhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.startsWith("62")) return "0" + d.slice(2);
  if (d.startsWith("8")) return "0" + d;
  return d;
}
