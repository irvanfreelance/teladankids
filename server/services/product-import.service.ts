import "server-only";
import { tx } from "@/server/db/client";
import { getCategoryBySlug } from "@/server/queries/categories";
import { upsertImportedProduct, type ProductInput, type VariantInput } from "@/server/queries/catalog-admin";
import { validateProductImportRow, type ProductImportRow } from "@/lib/product-import";
import { sanitizeRich } from "@/lib/html";

export async function importProductRows(rows: ProductImportRow[]): Promise<{ rowNumber: number; ok: boolean; error?: string }[]> {
  const results: { rowNumber: number; ok: boolean; error?: string }[] = [];
  for (const row of rows) {
    try {
      const category = await getCategoryBySlug(row.kategoriSlug);
      const errors = validateProductImportRow(row, new Set(category ? [category.slug] : []));
      if (!category) errors.push(`Kategori "${row.kategoriSlug}" tidak ditemukan.`);
      if (errors.length) {
        results.push({ rowNumber: row.rowNumber, ok: false, error: errors[0] });
        continue;
      }
      const product: ProductInput = {
        categoryId: category!.id,
        name: row.nama,
        slug: row.slug,
        shortDescription: row.deskripsiSingkat || null,
        descriptionHtml: sanitizeRich(""),
        basePrice: row.harga ?? 0,
        comparePrice: row.hargaCoret,
        weightGram: row.beratGram,
        status: row.status,
        isFeatured: false,
        saleType: row.jenisPenjualan,
        poCloseAt: null,
        poEstShipDate: null,
        poProductionDays: null,
        poQuota: null,
      };
      const variant: VariantInput = {
        sku: row.sku,
        color: row.warna,
        size: row.ukuran,
        priceOverride: row.hargaKhusus,
        compareAtPriceOverride: row.hargaCoretKhusus,
        weightGram: null,
        stockOnHand: row.stok,
      };
      await tx(async (t) => {
        await upsertImportedProduct(product, variant, row.urlGambar || null, t);
      });
      results.push({ rowNumber: row.rowNumber, ok: true });
    } catch (err) {
      results.push({
        rowNumber: row.rowNumber,
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menyimpan baris.",
      });
    }
  }
  return results;
}
