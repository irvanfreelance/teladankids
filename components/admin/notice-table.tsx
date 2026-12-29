"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { fmtDateTime } from "@/lib/format";

const NOTICE_TABS = ["template", "log"] as const;

type NoticeLogItem = {
  id: number;
  event: string | null;
  orderNumber: string | null;
  channel: string;
  status: string | null;
  recipient: string;
  request: string | null;
  response: string | null;
  errorMessage: string | null;
  createdAt: string | null;
};

function prettyJson(raw: string | null): string {
  if (!raw) return "-";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function NoticeAdmin({
  templates,
  logs,
  tab,
}: {
  templates: { id: number; event: string; channel: string; subject: string | null; isActive: boolean }[];
  logs: NoticeLogItem[];
  tab: string;
}) {
  const [selectedLog, setSelectedLog] = useState<NoticeLogItem | null>(null);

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
                description="Variabel dinamis: {nama} {nominal} {order} {metode} {va_number} {resi} {kurir}."
                searchPlaceholder="Cari event, channel, atau subjek..."
                emptyMessage="Belum ada template."
                columns={[
                  { key: "event", header: "Event & Channel" },
                  { key: "subject", header: "Subjek / Keterangan" },
                  { key: "status", header: "Status" },
                  { key: "aksi", header: "Aksi", align: "right" },
                ]}
                rows={templates.map((t) => ({
                  id: t.id,
                  searchText: `${t.event} ${t.channel} ${t.subject ?? ""}`,
                  cells: {
                    event: (
                      <p className="font-semibold">
                        {t.event}{" "}
                        <StatusPill tone={t.channel === "EMAIL" ? "blue" : "green"}>{t.channel}</StatusPill>
                      </p>
                    ),
                    subject: (
                      <span className="text-xs text-gray-600">
                        {t.channel === "EMAIL" ? (t.subject || "-") : "Pesan WhatsApp (Fonnte)"}
                      </span>
                    ),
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
                description="Klik Detail untuk melihat request payload dan respon API (Fonnte / Resend)."
                searchPlaceholder="Cari pesanan, penerima, channel, atau status..."
                emptyMessage="Belum ada log."
                columns={[
                  { key: "event", header: "Event & Pesanan" },
                  { key: "channel", header: "Channel" },
                  { key: "penerima", header: "Penerima" },
                  { key: "status", header: "Status" },
                  { key: "aksi", header: "Detail", align: "right" },
                ]}
                rows={logs.map((l) => ({
                  id: l.id,
                  searchText: `${l.event ?? ""} ${l.orderNumber ?? ""} ${l.channel} ${l.recipient} ${l.status ?? ""} ${l.errorMessage ?? ""}`,
                  cells: {
                    event: (
                      <div>
                        <p className="font-semibold">{l.event ?? "-"} · {l.orderNumber ?? "-"}</p>
                        <p className="text-xs text-gray-500">{fmtDateTime(l.createdAt)}</p>
                      </div>
                    ),
                    channel: <StatusPill tone={l.channel === "EMAIL" ? "blue" : "green"}>{l.channel}</StatusPill>,
                    penerima: (
                      <div>
                        <p className="text-sm">{l.recipient}</p>
                        {l.errorMessage ? <p className="text-xs text-red-600">{l.errorMessage}</p> : null}
                      </div>
                    ),
                    status: (
                      <StatusPill tone={l.status === "sent" ? "green" : l.status === "failed" ? "red" : "gray"}>
                        {l.status ?? "-"}
                      </StatusPill>
                    ),
                    aksi: (
                      <button
                        type="button"
                        onClick={() => setSelectedLog(l)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Detail
                      </button>
                    ),
                  },
                }))}
              />
            ),
          },
        ]}
      />

      {selectedLog ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-theme-md bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-gray-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Detail Log #{selectedLog.id} · {selectedLog.event ?? "-"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {selectedLog.orderNumber ?? "-"} · {selectedLog.recipient} · {fmtDateTime(selectedLog.createdAt)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail log"
                onClick={() => setSelectedLog(null)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 flex items-center gap-2">
              <StatusPill tone={selectedLog.channel === "EMAIL" ? "blue" : "green"}>{selectedLog.channel}</StatusPill>
              <StatusPill tone={selectedLog.status === "sent" ? "green" : selectedLog.status === "failed" ? "red" : "gray"}>
                {selectedLog.status ?? "-"}
              </StatusPill>
            </div>

            {selectedLog.errorMessage ? (
              <div className="mb-4 rounded-theme-sm border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-semibold text-red-700">Pesan Error</p>
                <p className="mt-1 text-xs text-red-600">{selectedLog.errorMessage}</p>
              </div>
            ) : null}

            <div className="space-y-4">
              <div>
                <p className="mb-1 text-xs font-semibold text-gray-700">Request Payload</p>
                <pre className="max-h-56 overflow-auto rounded-theme-sm border border-gray-200 bg-gray-50 p-3 text-xs text-gray-800">
                  {prettyJson(selectedLog.request)}
                </pre>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold text-gray-700">Response API</p>
                <pre className="max-h-56 overflow-auto rounded-theme-sm border border-gray-200 bg-gray-50 p-3 text-xs text-gray-800">
                  {prettyJson(selectedLog.response)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
