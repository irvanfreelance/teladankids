import { connection } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { Document, Page, Text, StyleSheet } from "@react-pdf/renderer";
import ExcelJS from "exceljs";
import React from "react";
import { requireAdmin } from "@/server/auth";
import { salesReport } from "@/server/queries/dashboard";
import { rp } from "@/lib/money";

export async function GET(req: Request) {
  await connection();
  const session = await requireAdmin();
  if (!session) return new Response("Tidak punya akses", { status: 401 });
  const url = new URL(req.url);
  const from = url.searchParams.get("from") || new Date().toISOString().slice(0, 10);
  const to = url.searchParams.get("to") || from;
  const format = url.searchParams.get("format") === "pdf" ? "pdf" : "xlsx";
  const report = await salesReport(from, to);
  if (format === "xlsx") {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Penjualan");
    sheet.addRow(["Nomor", "Status", "Subtotal", "Diskon", "Ongkir", "Total"]);
    for (const item of report.items) {
      sheet.addRow([item.orderNumber, item.status, item.subtotal, item.discount, item.shipping, item.grandTotal]);
    }
    sheet.addRow([]);
    sheet.addRow(["Omzet", report.summary.omzet]);
    sheet.addRow(["Ongkir", report.summary.shipping]);
    sheet.addRow(["Total Subsidi Ongkir", report.summary.shippingSubsidy]);
    sheet.addRow(["Diskon", report.summary.discount]);
    sheet.addRow(["Jumlah pesanan", report.summary.count]);
    sheet.addRow(["Rata-rata", report.average]);
    const buf = await book.xlsx.writeBuffer();
    return new Response(buf, {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename=laporan-${from}-${to}.xlsx`,
      },
    });
  }
  const lines = [
    `Laporan ${from} s.d. ${to}`,
    `Omzet ${rp(report.summary.omzet)}`,
    `Ongkir ${rp(report.summary.shipping)}`,
    `Total Subsidi Ongkir ${rp(report.summary.shippingSubsidy)}`,
    `Diskon ${rp(report.summary.discount)}`,
    `Pesanan ${report.summary.count}`,
    `Rata-rata ${rp(report.average)}`,
    ...report.items.map((i) => `${i.orderNumber} ${rp(i.grandTotal)}`),
  ];
  const doc = React.createElement(Document, null, React.createElement(Page, { size: "A4", style: StyleSheet.create({ page: { padding: 24, fontSize: 11 } }).page },
    lines.map((line, i) => React.createElement(Text, { key: i }, line)),
  ));
  const pdf = await renderToBuffer(doc);
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename=laporan-${from}-${to}.pdf` },
  });
}
