import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getPublicMetaTrackingConfig } from "@/server/queries/meta-tracking";

/** Konfigurasi publik Meta Pixel & aturan event per halaman (tanpa CAPI access token). */
export async function getCachedPublicMetaTrackingConfig() {
  "use cache";
  cacheTag("meta-tracking");
  cacheLife("hours");
  return getPublicMetaTrackingConfig();
}
