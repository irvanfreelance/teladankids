import "server-only";

/** bigint/numeric dari driver berupa string -> number. */
export const n = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));
export const nn = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

/** timestamptz -> ISO string (driver bisa mengembalikan Date atau string). */
export const iso = (v: unknown): string | null =>
  v === null || v === undefined ? null : v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString();

/** kolom `date` -> "YYYY-MM-DD". */
export const dateOnly = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) {
    const z = new Date(v.getTime() + 7 * 3600_000);
    return z.toISOString().slice(0, 10);
  }
  return String(v).slice(0, 10);
};
