import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildProductImportTemplate,
  parseProductImportSheet,
  previewProductImport,
  validateProductImportRow,
  normalizeProductImportRow,
} from "./product-import";

describe("product import parser", () => {
  it("template xlsx valid dan bisa diurai kembali", () => {
    const buf = buildProductImportTemplate();
    assert.equal(buf.subarray(0, 2).toString("utf8"), "PK");
    const rows = parseProductImportSheet(buf);
    assert.equal(rows.length, 2);
    const preview = previewProductImport(rows, ["kaos"]);
    assert.equal(preview[0].valid, true);
    assert.equal(preview[1].warna, "Navy");
  });

  it("menandai error bila nama/harga kosong, harga coret tidak valid, atau kategori tidak dikenal", () => {
    const missing = normalizeProductImportRow({ nama: "", harga: "", kategori_slug: "kaos", sku: "A", warna: "Hitam", ukuran: "M" }, 2);
    const missingErr = validateProductImportRow(missing, new Set(["kaos"]));
    assert.ok(missingErr.some((e) => e.includes("Nama")));
    assert.ok(missingErr.some((e) => e.includes("Harga")));

    const compare = normalizeProductImportRow(
      { nama: "Kaos", harga: 100000, harga_coret: 90000, kategori_slug: "kaos", sku: "A", warna: "Hitam", ukuran: "M" },
      3,
    );
    assert.ok(validateProductImportRow(compare, new Set(["kaos"])).some((e) => e.includes("Harga coret")));

    const unknown = normalizeProductImportRow(
      { nama: "Kaos", harga: 100000, kategori_slug: "tidak-ada", sku: "A", warna: "Hitam", ukuran: "M" },
      4,
    );
    assert.ok(validateProductImportRow(unknown, new Set(["kaos"])).some((e) => e.includes("tidak ditemukan")));
  });
});
