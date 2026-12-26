import { connection } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth";
import { importProductRows } from "@/server/services/product-import.service";
import { invalidate, CACHE_KEYS } from "@/server/integrations/redis";
import { revalidatePath, revalidateTag } from "next/cache";

const rowSchema = z.object({
  rowNumber: z.number(),
  nama: z.string(),
  slug: z.string(),
  kategoriSlug: z.string(),
  harga: z.number().nullable(),
  hargaCoret: z.number().nullable(),
  beratGram: z.number(),
  status: z.string(),
  jenisPenjualan: z.enum(["ready", "preorder"]),
  sku: z.string(),
  warna: z.string(),
  ukuran: z.string(),
  stok: z.number(),
  hargaKhusus: z.number().nullable(),
  hargaCoretKhusus: z.number().nullable(),
  deskripsiSingkat: z.string(),
  urlGambar: z.string(),
});

const bodySchema = z.object({
  rows: z.array(rowSchema).min(1).max(10),
});

export async function POST(req: Request) {
  await connection();
  const session = await requireAdmin();
  if (!session?.adminId) return Response.json({ error: "Silakan masuk sebagai admin." }, { status: 401 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data impor tidak valid." }, { status: 400 });
  const results = await importProductRows(parsed.data.rows);
  await invalidate(CACHE_KEYS.products);
  revalidateTag("settings", "max");
  revalidatePath("/admin/produk");
  revalidatePath("/", "layout");
  return Response.json({ results });
}
