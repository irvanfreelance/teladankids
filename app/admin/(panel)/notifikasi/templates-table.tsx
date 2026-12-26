"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { toggleNoticeTemplate } from "@/server/admin/actions";
import type { NoticeTemplate } from "@/server/queries/notifications";

export function TemplatesTable({ rows }: { rows: NoticeTemplate[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari event atau channel..."
      searchText={(r) => `${r.event} ${r.channel} ${r.message}`}
      emptyTitle="Belum ada template notifikasi"
      emptyHint="Template akan muncul setelah seed katalog pembayaran."
      columns={[
        { header: "Event", cell: (r) => <span className="font-bold text-gray-900">{r.event}</span> },
        { header: "Channel", cell: (r) => r.channel },
        {
          header: "Pesan",
          cell: (r) => <p className="max-w-md truncate text-xs text-gray-600">{r.message}</p>,
        },
        {
          header: "Status",
          cell: (r) => <StatusPill tone={r.isActive ? "green" : "gray"}>{r.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/notifikasi/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={toggleNoticeTemplate}
                fields={{ id: String(r.id), active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan template?" : "Aktifkan template?"}
                description={`Template ${r.event} akan ${r.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                successMessage={r.isActive ? "Template dinonaktifkan" : "Template diaktifkan"}
                className={actionBtn}
              />
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
