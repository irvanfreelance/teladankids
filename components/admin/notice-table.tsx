"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { fmtDateTime } from "@/lib/format";

const NOTICE_TABS = ["template", "log"] as const;

export function NoticeAdmin({
  templates,
  logs,
  tab,
}: {
  templates: { id: number; event: string; channel: string; isActive: boolean }[];
  logs: { id: number; event: string | null; orderNumber: string | null; status: string | null; recipient: string; createdAt: string | null }[];
  tab: string;
}) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900">Notifikasi</h1>
      <AdminTabs
        ariaLabel="Bagian notifikasi"
        activeId={tab}
        defaultTabId={NOTICE_TABS[0]}
        tabs={[
          {
            id: "template",
            label: "Template",
            count: templates.length,
            content: (
              <AdminDataTable
                title="Template notifikasi"
                description="Placeholder: {nama} {nominal} {order} {metode} {va_number} {resi} {kurir}."
                searchPlaceholder="Cari event atau channel..."
                emptyMessage="Belum ada template."
                columns={[
                  { key: "event", header: "Event" },
                  { key: "status", header: "Status" },
                  { key: "aksi", header: "Aksi", align: "right" },
                ]}
                rows={templates.map((t) => ({
                  id: t.id,
                  searchText: `${t.event} ${t.channel}`,
                  cells: {
                    event: <p className="font-semibold">{t.event} · {t.channel}</p>,
                    status: <StatusPill tone={t.isActive ? "green" : "gray"}>{t.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
                    aksi: <Link href={`/admin/notifikasi/${t.id}`} className="text-xs font-semibold text-primary">Edit</Link>,
                  },
                }))}
              />
            ),
          },
          {
            id: "log",
            label: "Log notifikasi",
            count: logs.length,
            content: (
              <AdminDataTable
                title="Log notifikasi"
                searchPlaceholder="Cari pesanan, penerima, atau status..."
                emptyMessage="Belum ada log."
                columns={[
                  { key: "event", header: "Event" },
                  { key: "penerima", header: "Penerima" },
                  { key: "status", header: "Status" },
                ]}
                rows={logs.map((l) => ({
                  id: l.id,
                  searchText: `${l.event ?? ""} ${l.orderNumber ?? ""} ${l.recipient} ${l.status ?? ""}`,
                  cells: {
                    event: <div><p className="font-semibold">{l.event ?? "-"} · {l.orderNumber ?? "-"}</p><p className="text-xs text-gray-500">{fmtDateTime(l.createdAt)}</p></div>,
                    penerima: l.recipient,
                    status: <StatusPill>{l.status ?? "-"}</StatusPill>,
                  },
                }))}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
