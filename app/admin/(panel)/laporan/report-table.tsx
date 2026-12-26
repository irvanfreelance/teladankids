"use client";

import { AdminDataTable } from "@/components/admin/data-table";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";

export type ReportTableRow = {
  orderNumber: string;
  status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  shippingDiscount: number;
  grandTotal: number;
  createdAt: string;
};

export function ReportTable({ rows }: { rows: ReportTableRow[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.orderNumber}
      searchPlaceholder="Cari nomor pesanan..."
      searchText={(r) => `${r.orderNumber} ${r.status}`}
      emptyTitle="Tidak ada pesanan pada rentang ini"
      emptyHint="Ubah tanggal laporan untuk melihat data lain."
      columns={[
        { header: "Pesanan", cell: (r) => <span className="font-bold text-gray-900">{r.orderNumber}</span> },
        { header: "Waktu", cell: (r) => <span className="text-xs">{fmtDateTime(r.createdAt)}</span> },
        { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
        { header: "Subtotal", align: "right", cell: (r) => rp(r.subtotal) },
        { header: "Ongkir", align: "right", cell: (r) => rp(r.shipping) },
        {
          header: "Subsidi Ongkir",
          align: "right",
          cell: (r) => <span className="font-semibold text-secondary">{rp(r.shippingDiscount)}</span>,
        },
        { header: "Total", align: "right", cell: (r) => <span className="font-semibold">{rp(r.grandTotal)}</span> },
      ]}
    />
  );
}
