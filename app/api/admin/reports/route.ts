import { connection } from "next/server";
import { requireAdmin } from "@/server/auth";
import { salesReport } from "@/server/queries/dashboard";
import { getSettings } from "@/server/queries/settings";
import { buildSalesPdf, buildSalesWorkbook } from "@/lib/report-export";

export async function GET(req: Request) {
  await connection();
  const session = await requireAdmin();
  if (!session) return new Response("Tidak punya akses", { status: 401 });
  const url = new URL(req.url);
  const from = url.searchParams.get("from") || new Date().toISOString().slice(0, 10);
  const to = url.searchParams.get("to") || from;
  const format = url.searchParams.get("format") === "pdf" ? "pdf" : "xlsx";
  const [report, settings] = await Promise.all([salesReport(from, to), getSettings()]);
  const payload = {
    from,
    to,
    storeName: settings?.storeName ?? "Toko",
    items: report.items,
    topProducts: report.topProducts,
    summary: report.summary,
    average: report.average,
  };
  if (format === "xlsx") {
    const buf = buildSalesWorkbook(payload);
    return new Response(new Uint8Array(buf), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename=laporan-${from}-${to}.xlsx`,
      },
    });
  }
  const pdf = await buildSalesPdf(payload);
  return new Response(Buffer.from(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename=laporan-${from}-${to}.pdf` },
  });
}
