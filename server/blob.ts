import "server-only";
import { del } from "@vercel/blob";
import { isVercelBlobUrl } from "@/lib/blob-url";

export async function deleteBlobIfOwned(url: string | null | undefined): Promise<void> {
  if (!isVercelBlobUrl(url) || !process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    await del(url as string);
  } catch {
    /* penghapusan blob tidak boleh menggagalkan hapus data */
  }
}
