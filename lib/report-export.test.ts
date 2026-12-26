import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSalesPdf, buildSalesWorkbook, type SalesReportExport } from "./report-export";

const sample: SalesReportExport = {
  from: "2026-12-01",
  to: "2026-12-26",
  storeName: "Teladan Kids",
  items: [
    {
      orderNumber: "TK-001",
      status: "paid",
      subtotal: 150000,
      discount: 10000,
      shipping: 18000,
      shippingDiscount: 18000,
      grandTotal: 140000,
      createdAt: "2026-12-10T03:00:00.000Z",
    },
  ],
  topProducts: [{ name: "Kaos Pahlawan", qty: 2, omzet: 150000 }],
  summary: { omzet: 140000, shipping: 18000, discount: 10000, shippingSubsidy: 18000, count: 1 },
  average: 140000,
};

describe("report export", () => {
  it("menghasilkan workbook xlsx yang valid dan tidak kosong", () => {
    const buf = buildSalesWorkbook(sample);
    assert.ok(buf.length > 100);
    assert.equal(buf.subarray(0, 2).toString("utf8"), "PK");
  });

  it("menghasilkan PDF dengan header %PDF-", async () => {
    const bytes = await buildSalesPdf(sample);
    assert.ok(bytes.length > 100);
    assert.equal(Buffer.from(bytes.subarray(0, 5)).toString("utf8"), "%PDF-");
  });

  it("tetap menghasilkan berkas saat data kosong", async () => {
    const empty: SalesReportExport = {
      ...sample,
      items: [],
      topProducts: [],
      summary: { omzet: 0, shipping: 0, discount: 0, shippingSubsidy: 0, count: 0 },
      average: 0,
    };
    const xlsx = buildSalesWorkbook(empty);
    const pdf = await buildSalesPdf(empty);
    assert.equal(xlsx.subarray(0, 2).toString("utf8"), "PK");
    assert.equal(Buffer.from(pdf.subarray(0, 5)).toString("utf8"), "%PDF-");
  });
});
