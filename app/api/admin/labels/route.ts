import { connection } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import React from "react";
import { requireAdmin } from "@/server/auth";
import { getOrderByNumber } from "@/server/queries/orders";
import { getSettings } from "@/server/queries/settings";
import { rp } from "@/lib/money";

const styles = StyleSheet.create({
  page: { padding: 16, fontSize: 10 },
  box: { borderWidth: 1, borderColor: "#111", padding: 8, marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontSize: 12, fontWeight: 700 },
});

export async function GET(req: Request) {
  await connection();
  const session = await requireAdmin();
  if (!session) return new Response("Tidak punya akses", { status: 401 });
  const numbers = (new URL(req.url).searchParams.get("numbers") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 30);
  const settings = await getSettings();
  const orders = (await Promise.all(numbers.map((n) => getOrderByNumber(n)))).filter((o) => o && o.waybill);
  const doc = React.createElement(Document, null, orders.map((o) => React.createElement(Page, { key: o!.orderNumber, size: "A6", style: styles.page },
    React.createElement(View, { style: styles.box },
      React.createElement(Text, { style: styles.bold }, settings?.storeName ?? "Toko"),
      React.createElement(Text, null, settings?.originAddressLine ?? ""),
      React.createElement(Text, null, settings?.originAreaLabel ?? ""),
      React.createElement(Text, null, settings?.originContactPhone ?? ""),
    ),
    React.createElement(View, { style: styles.box },
      React.createElement(Text, { style: styles.bold }, "Penerima"),
      React.createElement(Text, null, o!.shipRecipientName),
      React.createElement(Text, null, o!.shipPhone),
      React.createElement(Text, null, o!.shipAddressLine),
      React.createElement(Text, null, `${o!.shipCity} ${o!.shipPostalCode}`),
    ),
    React.createElement(View, { style: styles.row },
      React.createElement(Text, null, o!.courierLabel),
      React.createElement(Text, { style: styles.bold }, o!.waybill ?? ""),
    ),
    React.createElement(Text, null, o!.orderNumber),
    React.createElement(Text, null, `Berat ${o!.totalWeightGram} g`),
    ...o!.items.map((i) => React.createElement(Text, { key: i.id }, `${i.quantity}× ${i.productName} (${i.variantLabel})`)),
    React.createElement(Text, null, rp(o!.grandTotal)),
  )));
  const buffer = await renderToBuffer(doc);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": "inline; filename=label-pengiriman.pdf",
    },
  });
}
