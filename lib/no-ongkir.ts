export const NO_ONGKIR_PARAM = "no_ongkir";
export const NO_ONGKIR_COOKIE = "tk_no_ongkir";

/** Query `no_ongkir=1` (atau cookie sesi tes) menihilkan ongkir untuk uji pembayaran. */
export function isNoOngkirFlag(value: string | string[] | undefined | null): boolean {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "1" || raw === "true";
}

export function withNoOngkir(path: string, enabled: boolean): string {
  if (!enabled) return path;
  const hashIndex = path.indexOf("#");
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";
  const base = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const join = base.includes("?") ? "&" : "?";
  if (new URLSearchParams(base.split("?")[1] ?? "").get(NO_ONGKIR_PARAM) === "1") {
    return path;
  }
  return `${base}${join}${NO_ONGKIR_PARAM}=1${hash}`;
}
