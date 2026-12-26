import * as XLSX from "xlsx";
import { validateComparePrice } from "@/lib/pricing";
import { slugify } from "@/lib/slug";

export const PRODUCT_IMPORT_HEADERS = [
  "nama",
  "slug",
  "kategori_slug",
  "harga",
  "harga_coret",
  "berat_gram",
  "status",
  "jenis_penjualan",
  "sku",
  "warna",
  "ukuran",
  "stok",
  "harga_khusus",
  "harga_coret_khusus",
  "deskripsi_singkat",
  "url_gambar",
] as const;

export interface ProductImportRow {
  rowNumber: number;
  nama: string;
  slug: string;
  kategoriSlug: string;
  harga: number | null;
  hargaCoret: number | null;
  beratGram: number;
  status: string;
  jenisPenjualan: "ready" | "preorder";
  sku: string;
  warna: string;
  ukuran: string;
  stok: number;
  hargaKhusus: number | null;
  hargaCoretKhusus: number | null;
  deskripsiSingkat: string;
  urlGambar: string;
}

export interface ProductImportPreviewRow extends ProductImportRow {
  valid: boolean;
  errors: string[];
}

const STATUSES = new Set(["draft", "active", "archived"]);
const SALE_TYPES = new Set(["ready", "preorder"]);

function cell(row: Record<string, unknown>, key: string): string {
  const found = Object.keys(row).find((k) => k.trim().toLowerCase().replace(/\s+/g, "_") === key);
  const v = found ? row[found] : "";
  if (v == null) return "";
  return String(v).trim();
}

function numOrNull(raw: string): number | null {
  if (!raw) return null;
  const n = Number(String(raw).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function parseProductImportSheet(buffer: ArrayBuffer | Buffer): Record<string, unknown>[] {
  const book = XLSX.read(buffer, { type: "buffer" });
  const sheetName = book.SheetNames[0];
  if (!sheetName) return [];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(book.Sheets[sheetName], { defval: "" });
}

export function normalizeProductImportRow(raw: Record<string, unknown>, rowNumber: number): ProductImportRow {
  const nama = cell(raw, "nama");
  const slugRaw = cell(raw, "slug");
  const jenis = cell(raw, "jenis_penjualan").toLowerCase() || "ready";
  return {
    rowNumber,
    nama,
    slug: slugRaw || slugify(nama),
    kategoriSlug: cell(raw, "kategori_slug").toLowerCase(),
    harga: numOrNull(cell(raw, "harga")),
    hargaCoret: numOrNull(cell(raw, "harga_coret")),
    beratGram: numOrNull(cell(raw, "berat_gram")) ?? 200,
    status: (cell(raw, "status") || "draft").toLowerCase(),
    jenisPenjualan: jenis === "preorder" ? "preorder" : "ready",
    sku: cell(raw, "sku"),
    warna: cell(raw, "warna"),
    ukuran: cell(raw, "ukuran"),
    stok: numOrNull(cell(raw, "stok")) ?? 0,
    hargaKhusus: numOrNull(cell(raw, "harga_khusus")),
    hargaCoretKhusus: numOrNull(cell(raw, "harga_coret_khusus")),
    deskripsiSingkat: cell(raw, "deskripsi_singkat"),
    urlGambar: cell(raw, "url_gambar"),
  };
}

export function validateProductImportRow(row: ProductImportRow, categorySlugs: Set<string>): string[] {
  const errors: string[] = [];
  if (!row.nama) errors.push("Nama produk wajib diisi.");
  if (!row.slug) errors.push("Slug produk wajib diisi.");
  if (!row.kategoriSlug) errors.push("kategori_slug wajib diisi.");
  else if (!categorySlugs.has(row.kategoriSlug)) errors.push(`Kategori "${row.kategoriSlug}" tidak ditemukan.`);
  if (row.harga == null || row.harga <= 0) errors.push("Harga jual wajib diisi dan harus lebih dari 0.");
  if (row.harga != null) {
    const compareErr = validateComparePrice(row.harga, row.hargaCoret);
    if (compareErr) errors.push(compareErr);
  }
  if (!STATUSES.has(row.status)) errors.push("Status harus draft, active, atau archived.");
  if (!SALE_TYPES.has(row.jenisPenjualan)) errors.push("jenis_penjualan harus ready atau preorder.");
  if (!row.sku) errors.push("SKU varian wajib diisi.");
  if (!row.warna) errors.push("Warna varian wajib diisi.");
  if (!row.ukuran) errors.push("Ukuran varian wajib diisi.");
  if (row.stok < 0) errors.push("Stok tidak boleh negatif.");
  if (row.beratGram <= 0) errors.push("Berat gram harus lebih dari 0.");
  const selling = row.hargaKhusus ?? row.harga;
  if (selling != null) {
    const variantCompare = row.hargaCoretKhusus ?? row.hargaCoret;
    const variantErr = validateComparePrice(selling, variantCompare);
    if (variantErr) errors.push(`${variantErr} (${row.warna} / ${row.ukuran})`);
  }
  if (row.urlGambar && !/^https?:\/\//i.test(row.urlGambar)) errors.push("url_gambar harus berupa URL http/https.");
  return errors;
}

export function previewProductImport(
  rawRows: Record<string, unknown>[],
  categorySlugs: string[],
): ProductImportPreviewRow[] {
  const cats = new Set(categorySlugs.map((s) => s.toLowerCase()));
  return rawRows.map((raw, i) => {
    const row = normalizeProductImportRow(raw, i + 2);
    const errors = validateProductImportRow(row, cats);
    return { ...row, valid: errors.length === 0, errors };
  });
}

export function buildProductImportTemplate(): Buffer {
  const example = [
    PRODUCT_IMPORT_HEADERS as unknown as string[],
    [
      "Kaos Pahlawan Anak",
      "kaos-pahlawan-anak",
      "kaos",
      89000,
      120000,
      200,
      "active",
      "ready",
      "KPA-HITAM-M",
      "Hitam",
      "M",
      12,
      "",
      "",
      "Kaos anak bahan lembut",
      "",
    ],
    [
      "Kaos Pahlawan Anak",
      "kaos-pahlawan-anak",
      "kaos",
      89000,
      120000,
      200,
      "active",
      "ready",
      "KPA-NAVY-L",
      "Navy",
      "L",
      8,
      95000,
      125000,
      "Kaos anak bahan lembut",
      "",
    ],
  ];
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet(example);
  sheet["!cols"] = PRODUCT_IMPORT_HEADERS.map(() => ({ wch: 20 }));
  XLSX.utils.book_append_sheet(book, sheet, "Produk");
  const out = XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}
