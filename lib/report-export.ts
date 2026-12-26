import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import * as XLSX from "xlsx";

export interface ReportLine {
  orderNumber: string;
  status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  shippingDiscount: number;
  grandTotal: number;
  createdAt: string;
}

export interface ReportTopProduct {
  name: string;
  qty: number;
  omzet: number;
}

export interface SalesReportExport {
  from: string;
  to: string;
  storeName: string;
  items: ReportLine[];
  topProducts: ReportTopProduct[];
  summary: {
    omzet: number;
    shipping: number;
    discount: number;
    shippingSubsidy: number;
    count: number;
  };
  average: number;
}

const STATUS_ID: Record<string, string> = {
  unpaid: "Belum Bayar",
  paid: "Dibayar",
  packing: "Dikemas",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

function rupiah(n: number): string {
  return "Rp" + new Intl.NumberFormat("id-ID").format(Math.round(n));
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

function sheetFromRows(rows: (string | number)[][], widths: number[]): XLSX.WorkSheet {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!cols"] = widths.map((wch) => ({ wch }));
  return sheet;
}

/** Workbook .xlsx sungguhan (arsip ZIP) untuk laporan penjualan. */
export function buildSalesWorkbook(report: SalesReportExport): Buffer {
  const book = XLSX.utils.book_new();

  const summaryRows: (string | number)[][] = [
    ["Laporan Penjualan", report.storeName],
    ["Periode", `${report.from} s.d. ${report.to}`],
    [],
    ["Metrik", "Nilai"],
    ["Omzet", report.summary.omzet],
    ["Ongkir", report.summary.shipping],
    ["Total Subsidi Ongkir", report.summary.shippingSubsidy],
    ["Diskon", report.summary.discount],
    ["Jumlah pesanan", report.summary.count],
    ["Rata-rata pesanan", report.average],
  ];
  XLSX.utils.book_append_sheet(book, sheetFromRows(summaryRows, [28, 36]), "Ringkasan KPI");

  const orderRows: (string | number)[][] = [
    ["No. Pesanan", "Status", "Subtotal", "Diskon", "Ongkir", "Subsidi Ongkir", "Total", "Waktu"],
    ...report.items.map((item) => [
      item.orderNumber,
      STATUS_ID[item.status] ?? item.status,
      item.subtotal,
      item.discount,
      item.shipping,
      item.shippingDiscount,
      item.grandTotal,
      formatWhen(item.createdAt),
    ]),
  ];
  XLSX.utils.book_append_sheet(book, sheetFromRows(orderRows, [20, 14, 14, 12, 12, 16, 14, 22]), "Transaksi");

  const productRows: (string | number)[][] = [
    ["Produk", "Jumlah terjual", "Omzet"],
    ...report.topProducts.map((p) => [p.name, p.qty, p.omzet]),
  ];
  if (report.topProducts.length === 0) productRows.push(["Belum ada produk terjual pada periode ini", 0, 0]);
  XLSX.utils.book_append_sheet(book, sheetFromRows(productRows, [36, 16, 16]), "Produk Terlaris");

  const subsidyRows: (string | number)[][] = [
    ["No. Pesanan", "Ongkir", "Subsidi Ongkir", "Total"],
    ...report.items
      .filter((item) => item.shippingDiscount > 0)
      .map((item) => [item.orderNumber, item.shipping, item.shippingDiscount, item.grandTotal]),
  ];
  if (subsidyRows.length === 1) subsidyRows.push(["Tidak ada subsidi ongkir pada periode ini", 0, 0, 0]);
  XLSX.utils.book_append_sheet(book, sheetFromRows(subsidyRows, [20, 14, 16, 14]), "Subsidi Ongkir");

  const out = XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}

function wrapText(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > max) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** PDF sungguhan berawalan %PDF- untuk laporan penjualan. */
export async function buildSalesPdf(report: SalesReportExport): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pageSize: [number, number] = [595.28, 841.89];
  const margin = 40;
  let page = doc.addPage(pageSize);
  let y = pageSize[1] - margin;

  const ensure = (need: number) => {
    if (y - need < margin) {
      page = doc.addPage(pageSize);
      y = pageSize[1] - margin;
    }
  };

  const draw = (text: string, size: number, useBold = false, color = rgb(0.12, 0.16, 0.22)) => {
    ensure(size + 6);
    page.drawText(text, { x: margin, y, size, font: useBold ? bold : font, color });
    y -= size + 6;
  };

  draw(report.storeName, 16, true);
  draw("Laporan Penjualan", 13, true);
  draw(`Periode ${report.from} s.d. ${report.to}`, 10);
  y -= 6;
  draw("Ringkasan KPI", 12, true);
  const kpis = [
    ["Omzet", rupiah(report.summary.omzet)],
    ["Ongkir", rupiah(report.summary.shipping)],
    ["Total Subsidi Ongkir", rupiah(report.summary.shippingSubsidy)],
    ["Diskon", rupiah(report.summary.discount)],
    ["Jumlah pesanan", String(report.summary.count)],
    ["Rata-rata", rupiah(report.average)],
  ];
  for (const [label, value] of kpis) {
    ensure(16);
    page.drawText(label, { x: margin, y, size: 10, font, color: rgb(0.3, 0.35, 0.4) });
    page.drawText(value, { x: 280, y, size: 10, font: bold, color: rgb(0.12, 0.16, 0.22) });
    y -= 16;
  }

  y -= 10;
  draw("Transaksi", 12, true);
  const headers = ["Pesanan", "Status", "Ongkir", "Subsidi", "Total"];
  const cols = [margin, 150, 250, 330, 420];
  const drawHeader = () => {
    ensure(18);
    headers.forEach((h, i) => page.drawText(h, { x: cols[i], y, size: 9, font: bold }));
    y -= 14;
  };
  drawHeader();
  if (report.items.length === 0) {
    draw("Tidak ada transaksi pada periode ini.", 10);
  } else {
    for (const item of report.items) {
      ensure(14);
      if (y < margin + 20) drawHeader();
      const cells = [
        item.orderNumber,
        STATUS_ID[item.status] ?? item.status,
        rupiah(item.shipping),
        rupiah(item.shippingDiscount),
        rupiah(item.grandTotal),
      ];
      cells.forEach((c, i) => page.drawText(c.slice(0, 22), { x: cols[i], y, size: 8, font }));
      y -= 13;
    }
  }

  y -= 10;
  draw("Produk Terlaris", 12, true);
  if (report.topProducts.length === 0) {
    draw("Belum ada produk terjual pada periode ini.", 10);
  } else {
    for (const p of report.topProducts) {
      for (const line of wrapText(`${p.name}  ·  ${p.qty} pcs  ·  ${rupiah(p.omzet)}`, 90)) {
        draw(line, 9);
      }
    }
  }

  return doc.save();
}
