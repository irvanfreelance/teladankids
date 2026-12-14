const fmt = new Intl.NumberFormat("id-ID");

/** Format rupiah bulat: 79000 -> "Rp79.000". */
export function rp(value: number | null | undefined): string {
  return "Rp" + fmt.format(Math.round(value ?? 0));
}

/** 1500 -> "1,5rb" untuk jumlah terjual. */
export function compact(n: number): string {
  return n >= 1000 ? (n / 1000).toFixed(1).replace(".0", "").replace(".", ",") + "rb" : String(n);
}
