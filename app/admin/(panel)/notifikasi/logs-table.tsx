"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, actionBtn } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { fmtDateTime } from "@/lib/format";
import type { NoticeLog } from "@/server/queries/notifications";

export function NoticeLogsTable({ rows }: { rows: NoticeLog[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari pesanan, penerima, atau event..."
      searchText={(r) => `${r.event ?? ""} ${r.orderNumber ?? ""} ${r.recipient} ${r.status ?? ""}`}
      emptyTitle="Belum ada log notifikasi"
      emptyHint="Log pengiriman akan muncul setelah ada pesanan."
      columns={[
        { header: "Event", cell: (r) => r.event ?? "-" },
        { header: "Pesanan", cell: (r) => r.orderNumber ?? "-" },
        { header: "Penerima", cell: (r) => r.recipient },
        {
          header: "Status",
          cell: (r) => (
            <StatusPill tone={r.status === "sent" ? "green" : r.status === "skipped" ? "amber" : "gray"}>
              {r.status === "sent" ? "Terkirim" : r.status === "skipped" ? "Dilewati" : r.status ?? "-"}
            </StatusPill>
          ),
        },
        { header: "Waktu", cell: (r) => <span className="text-xs">{fmtDateTime(r.createdAt)}</span> },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/notifikasi/log/${r.id}`} className={actionBtn}>Lihat detail</Link>
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
