import { notFound } from "next/navigation";
import { getNoticeLog } from "@/server/queries/notifications";
import { AdminFormCard, AdminPageHeader, StatusPill } from "@/components/admin/page-header";
import { fmtDateTime } from "@/lib/format";

export default async function NoticeLogDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const log = await getNoticeLog(id);
  if (!log) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Detail log notifikasi"
        backHref="/admin/notifikasi"
        backLabel="Kembali ke notifikasi"
      />
      <AdminFormCard>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-gray-500">Event</dt><dd className="font-semibold">{log.event ?? "-"}</dd></div>
          <div><dt className="text-xs text-gray-500">Pesanan</dt><dd className="font-semibold">{log.orderNumber ?? "-"}</dd></div>
          <div><dt className="text-xs text-gray-500">Penerima</dt><dd>{log.recipient}</dd></div>
          <div><dt className="text-xs text-gray-500">Channel</dt><dd>{log.channel}</dd></div>
          <div>
            <dt className="text-xs text-gray-500">Status</dt>
            <dd><StatusPill>{log.status === "sent" ? "Terkirim" : log.status === "skipped" ? "Dilewati" : log.status ?? "-"}</StatusPill></dd>
          </div>
          <div><dt className="text-xs text-gray-500">Waktu</dt><dd>{fmtDateTime(log.createdAt)}</dd></div>
        </dl>
        <div className="mt-4">
          <p className="text-xs text-gray-500">Isi permintaan</p>
          <pre className="mt-1 whitespace-pre-wrap break-all rounded-theme-sm bg-gray-50 p-3 text-xs text-gray-700">{log.request ?? "-"}</pre>
        </div>
      </AdminFormCard>
    </div>
  );
}
