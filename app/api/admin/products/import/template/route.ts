import { connection } from "next/server";
import { requireAdmin } from "@/server/auth";
import { buildProductImportTemplate } from "@/lib/product-import";

export async function GET() {
  await connection();
  const session = await requireAdmin();
  if (!session?.adminId) return new Response("Tidak punya akses", { status: 401 });
  const buf = buildProductImportTemplate();
  return new Response(new Uint8Array(buf), {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": 'attachment; filename="template-impor-produk.xlsx"',
    },
  });
}
