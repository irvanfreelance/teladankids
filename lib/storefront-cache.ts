export const STOREFRONT_PRODUCT_CACHE = "products:*";
export const STOREFRONT_PAYMENT_CACHE = "payment:*";

const MIDTRANS_FAIL = new Set(["expire", "cancel", "deny", "failure"]);
const ORCH_FAIL_EVENTS = new Set(["payment.expired", "payment.failed"]);
const ORCH_FAIL_STATUS = new Set(["EXPIRED", "FAILED", "CANCELLED"]);

/** Status Midtrans yang membatalkan pesanan belum bayar. */
export function isMidtransUnpaidFailure(status: string | undefined): boolean {
  return MIDTRANS_FAIL.has((status ?? "").toLowerCase());
}

/** Event orchestrator yang membatalkan pesanan belum bayar. */
export function isOrchestratorUnpaidFailure(eventType: string | undefined, dataStatus: string | undefined): boolean {
  return ORCH_FAIL_EVENTS.has(eventType ?? "") || ORCH_FAIL_STATUS.has(dataStatus ?? "");
}

/** Hanya pesanan unpaid yang boleh dilepas stoknya. Pesanan lunas tidak dibatalkan. */
export function shouldReleaseUnpaidOrder(orderStatus: string | null | undefined, paymentFailed: boolean): boolean {
  return paymentFailed && orderStatus === "unpaid";
}

export interface StorefrontInvalidationDeps {
  invalidate: (...patterns: string[]) => Promise<void>;
  revalidatePath: (path: string, type?: "page" | "layout") => void;
  revalidateTag: (tag: string, profile: string) => void;
}

export interface StorefrontInvalidationOptions {
  settings?: boolean;
  payment?: boolean;
  extra?: string[];
}

/**
 * Hapus cache katalog Redis lalu tandai ulang layout toko.
 * revalidate Next dibungkus agar aman di luar konteks request (tes unit).
 */
export async function invalidateStorefrontCache(
  deps: StorefrontInvalidationDeps,
  options: StorefrontInvalidationOptions = {},
): Promise<{ redis: string[]; paths: string[]; tags: string[] }> {
  const redis = [STOREFRONT_PRODUCT_CACHE, ...(options.payment ? [STOREFRONT_PAYMENT_CACHE] : []), ...(options.extra ?? [])];
  await deps.invalidate(...redis);
  const paths = ["/", "/cari", "/checkout"];
  const tags: string[] = [];
  try {
    deps.revalidatePath("/", "layout");
    deps.revalidatePath("/cari");
    deps.revalidatePath("/checkout");
    if (options.settings) {
      deps.revalidateTag("settings", "max");
      tags.push("settings");
    }
  } catch {
    /* di luar request Next.js, cukup Redis yang dihapus */
  }
  return { redis, paths, tags };
}

/** Efek samping callback gagal/kedaluwarsa: lepas stok hanya jika masih unpaid, lalu invalidasi. */
export async function applyUnpaidPaymentFailure(input: {
  orderStatus: string | null | undefined;
  paymentFailed: boolean;
  release: () => Promise<boolean>;
  invalidate: () => Promise<void>;
}): Promise<{ cancelled: boolean; invalidated: boolean }> {
  if (!shouldReleaseUnpaidOrder(input.orderStatus, input.paymentFailed)) {
    return { cancelled: false, invalidated: false };
  }
  const cancelled = await input.release();
  if (!cancelled) return { cancelled: false, invalidated: false };
  await input.invalidate();
  return { cancelled: true, invalidated: true };
}
