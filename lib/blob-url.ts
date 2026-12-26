/** True bila URL milik Vercel Blob publik. */
export function isVercelBlobUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export const ADMIN_UPLOAD_FOLDERS = ["products", "banners", "store", "payments", "materials", "richtext", "categories"] as const;
export type AdminUploadFolder = (typeof ADMIN_UPLOAD_FOLDERS)[number];

export const ADMIN_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
] as const;

export const ADMIN_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
