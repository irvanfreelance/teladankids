import type { MetaMatchType } from "./meta-tracking";

export interface TikTokTrackingRulePublic {
  id: number;
  name: string;
  pathPattern: string;
  matchType: MetaMatchType;
  eventName: string;
  sendPixel: boolean;
  sendEventsApi: boolean;
  customDataJson: string | null;
  enabled: boolean;
  sortOrder: number;
}

export interface PublicTikTokTrackingConfig {
  enabled: boolean;
  pixelId: string | null;
  autoPageView: boolean;
  enableEventsApi: boolean;
  rules: TikTokTrackingRulePublic[];
}

export const TIKTOK_STANDARD_EVENTS: ReadonlyArray<{
  value: string;
  label: string;
  description: string;
}> = [
  { value: "ViewContent", label: "ViewContent", description: "Melihat halaman detail produk atau konten penting" },
  { value: "Search", label: "Search", description: "Pencarian produk di toko" },
  { value: "AddToCart", label: "AddToCart", description: "Menambahkan atau membuka keranjang belanja" },
  { value: "InitiateCheckout", label: "InitiateCheckout", description: "Memulai proses checkout" },
  { value: "AddPaymentInfo", label: "AddPaymentInfo", description: "Memilih atau memasukkan info pembayaran" },
  { value: "PlaceAnOrder", label: "PlaceAnOrder", description: "Pesanan berhasil dibuat (checkout submit)" },
  { value: "CompletePayment", label: "CompletePayment", description: "Pembayaran selesai / lunas (konversi utama)" },
  { value: "CompleteRegistration", label: "CompleteRegistration", description: "Selesai mendaftar akun / affiliate" },
  { value: "Contact", label: "Contact", description: "Menghubungi toko" },
  { value: "SubmitForm", label: "SubmitForm", description: "Mengirim formulir" },
];

export const TIKTOK_PAGE_PRESETS: ReadonlyArray<{
  label: string;
  pathPattern: string;
  matchType: MetaMatchType;
  suggestedEvent: string;
}> = [
  { label: "Detail Produk (/produk/*)", pathPattern: "/produk/*", matchType: "wildcard", suggestedEvent: "ViewContent" },
  { label: "Halaman Kategori (/kategori/*)", pathPattern: "/kategori/*", matchType: "wildcard", suggestedEvent: "ViewContent" },
  { label: "Pencarian (/cari)", pathPattern: "/cari", matchType: "exact", suggestedEvent: "Search" },
  { label: "Keranjang (/keranjang)", pathPattern: "/keranjang", matchType: "exact", suggestedEvent: "AddToCart" },
  { label: "Checkout (/checkout)", pathPattern: "/checkout", matchType: "exact", suggestedEvent: "InitiateCheckout" },
  { label: "Pembayaran (/bayar/*)", pathPattern: "/bayar/*", matchType: "wildcard", suggestedEvent: "CompletePayment" },
  { label: "Masuk Akun (/masuk)", pathPattern: "/masuk", matchType: "exact", suggestedEvent: "CompleteRegistration" },
];

/** Normalisasi email untuk hashing SHA-256 (Meta CAPI & TikTok Events API). */
export function normalizeEmailForHash(email: string | null | undefined): string | null {
  if (!email) return null;
  const cleaned = email.trim().toLowerCase();
  return cleaned.includes("@") ? cleaned : null;
}

/** Normalisasi nomor HP Indonesia ke format E.164 tanpa '+' (mis. 6281234567890) untuk SHA-256. */
export function normalizePhoneForHash(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

/** Membuat event_id unik untuk deduplikasi antara TikTok Pixel (browser) dan Events API (server). */
export function buildTikTokEventId(eventName: string, ruleId?: number): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const prefix = ruleId ? `r${ruleId}` : "auto";
  return `tktt_${prefix}_${eventName.toLowerCase().replace(/[^a-z0-9]/g, "")}_${rand}`;
}
