export type MetaMatchType = "exact" | "prefix" | "wildcard";

export interface MetaTrackingRulePublic {
  id: number;
  name: string;
  pathPattern: string;
  matchType: MetaMatchType;
  eventName: string;
  isCustomEvent: boolean;
  sendPixel: boolean;
  sendCapi: boolean;
  customDataJson: string | null;
  enabled: boolean;
  sortOrder: number;
}

export interface PublicMetaTrackingConfig {
  enabled: boolean;
  pixelId: string | null;
  autoPageView: boolean;
  enableCapi: boolean;
  rules: MetaTrackingRulePublic[];
}

export const META_STANDARD_EVENTS: ReadonlyArray<{
  value: string;
  label: string;
  description: string;
}> = [
  { value: "PageView", label: "PageView", description: "Kunjungan halaman standar" },
  { value: "ViewContent", label: "ViewContent", description: "Melihat halaman detail produk atau konten penting" },
  { value: "Search", label: "Search", description: "Pencarian produk di toko" },
  { value: "AddToCart", label: "AddToCart", description: "Menambahkan atau membuka keranjang belanja" },
  { value: "InitiateCheckout", label: "InitiateCheckout", description: "Memulai proses checkout" },
  { value: "AddPaymentInfo", label: "AddPaymentInfo", description: "Memilih atau memasukkan info pembayaran" },
  { value: "Purchase", label: "Purchase", description: "Pesanan selesai / halaman pembayaran" },
  { value: "Lead", label: "Lead", description: "Calon pelanggan tertarik (mis. halaman masuk/kontak)" },
  { value: "CompleteRegistration", label: "CompleteRegistration", description: "Selesai mendaftar akun / affiliate" },
  { value: "Contact", label: "Contact", description: "Menghubungi toko" },
];

export const META_PAGE_PRESETS: ReadonlyArray<{
  label: string;
  pathPattern: string;
  matchType: MetaMatchType;
  suggestedEvent: string;
}> = [
  { label: "Beranda (/)", pathPattern: "/", matchType: "exact", suggestedEvent: "PageView" },
  { label: "Detail Produk (/produk/*)", pathPattern: "/produk/*", matchType: "wildcard", suggestedEvent: "ViewContent" },
  { label: "Halaman Kategori (/kategori/*)", pathPattern: "/kategori/*", matchType: "wildcard", suggestedEvent: "ViewContent" },
  { label: "Pencarian (/cari)", pathPattern: "/cari", matchType: "exact", suggestedEvent: "Search" },
  { label: "Keranjang (/keranjang)", pathPattern: "/keranjang", matchType: "exact", suggestedEvent: "AddToCart" },
  { label: "Checkout (/checkout)", pathPattern: "/checkout", matchType: "exact", suggestedEvent: "InitiateCheckout" },
  { label: "Pembayaran (/bayar/*)", pathPattern: "/bayar/*", matchType: "wildcard", suggestedEvent: "Purchase" },
  { label: "Masuk Akun (/masuk)", pathPattern: "/masuk", matchType: "exact", suggestedEvent: "Lead" },
  { label: "Lacak Pesanan (/lacak)", pathPattern: "/lacak", matchType: "exact", suggestedEvent: "ViewContent" },
];

function normalizePath(p: string): string {
  const trimmed = p.trim();
  if (!trimmed) return "/";
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (withSlash.length > 1 && withSlash.endsWith("/")) {
    return withSlash.slice(0, -1);
  }
  return withSlash;
}

/**
 * Mencocokkan pathname halaman saat ini dengan pola aturan Meta Tracking.
 * - exact: harus sama persis (setelah normalisasi trailing slash)
 * - prefix: pathname sama dengan pola atau diawali pola + '/'
 * - wildcard: mendukung '*' untuk mencocokkan karakter apa pun (mis. /produk/*)
 */
export function matchMetaPath(
  pathname: string,
  pattern: string,
  matchType: MetaMatchType,
): boolean {
  const path = normalizePath(pathname);
  const pat = normalizePath(pattern);

  if (matchType === "exact") {
    return path === pat;
  }

  if (matchType === "prefix") {
    if (pat === "/") return true;
    return path === pat || path.startsWith(`${pat}/`);
  }

  // wildcard
  const escaped = pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  const re = new RegExp(`^${escaped}$`);
  return re.test(path);
}

/**
 * Parse optional JSON string for Meta custom_data.
 * Returns empty object when blank/invalid so tracking never crashes.
 */
export function parseCustomDataJson(raw: string | null | undefined): Record<string, unknown> {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Validasi JSON string custom_data di form Admin.
 * Mengembalikan pesan error atau null bila valid.
 */
export function validateCustomDataJson(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return "Parameter tambahan harus berupa objek JSON, contoh: {\"currency\":\"IDR\"}";
    }
    return null;
  } catch {
    return "Format JSON tidak valid. Contoh yang benar: {\"currency\":\"IDR\"}";
  }
}

/**
 * Membuat event_id unik untuk deduplikasi antara Meta Pixel (browser) dan CAPI (server).
 */
export function buildMetaEventId(eventName: string, ruleId?: number): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const prefix = ruleId ? `r${ruleId}` : "auto";
  return `tk_${prefix}_${eventName.toLowerCase().replace(/[^a-z0-9]/g, "")}_${rand}`;
}
