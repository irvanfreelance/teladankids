import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getSettings } from "@/server/queries/settings";

/** Pengaturan toko (branding). Dihapus langsung saat admin menyimpan (revalidateTag 'settings'). */
export async function getStoreSettings() {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  return getSettings();
}
