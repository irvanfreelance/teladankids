"use client";

import { AdminDataTable } from "@/components/admin/data-table";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/status";

export function LaporanTable({
  rows,
}: {
  rows: { orderNumber: string; status: string; shipping: number; shippingDiscount: number; grandTotal: number; createdAt: string }[];
}) {
  return (
    <AdminDataTable
      title="Transaksi"
      searchPlaceholder="Cari nomor pesanan..."
      emptyMessage="Tidak ada transaksi pada periode ini."
      columns={[
        { key: "nomor", header: "Pesanan" },
        { key: "status", header: "Status" },
        { key: "ongkir", header: "Ongkir", align: "right" },
        { key: "subsidi", header: "Subsidi", align: "right" },
        { key: "total", header: "Total", align: "right" },
      ]}
      rows={rows.map((r) => ({
        id: r.orderNumber,
        searchText: `${r.orderNumber} ${r.status}`,
        cells: {
          nomor: <div><p className="font-semibold">{r.orderNumber}</p><p className="text-xs text-gray-500">{fmtDateTime(r.createdAt)}</p></div>,
          status: ORDER_STATUS_LABEL[r.status as OrderStatus] ?? r.status,
          ongkir: rp(r.shipping),
          subsidi: rp(r.shippingDiscount),
          total: rp(r.grandTotal),
        },
      }))}
    />
  );
}
