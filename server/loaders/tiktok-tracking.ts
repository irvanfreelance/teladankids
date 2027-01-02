import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getPublicTikTokTrackingConfig } from "@/server/queries/tiktok-tracking";

/** Konfigurasi publik TikTok Pixel & aturan event per halaman (tanpa access token). */
export async function getCachedPublicTikTokTrackingConfig() {
  "use cache";
  cacheTag("tiktok-tracking");
  cacheLife("hours");
  return getPublicTikTokTrackingConfig();
}
