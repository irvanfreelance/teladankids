import { listNoticeLogs, listTemplates } from "@/server/queries/notifications";
import { AdminPageHeader } from "@/components/admin/page-header";
import { TemplatesTable } from "./templates-table";
import { NoticeLogsTable } from "./logs-table";

export const instant = false;

export default async function NoticeAdminPage() {
  const [templates, logs] = await Promise.all([listTemplates(), listNoticeLogs()]);
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Notifikasi pesanan"
        description="Placeholder: {nama} {nominal} {order} {metode} {va_number} {resi} {kurir}. Tanpa pengirim WhatsApp, log berstatus skipped."
      />
      <section className="space-y-3">
        <h2 className="font-bold text-gray-900">Template</h2>
        <TemplatesTable rows={templates} />
      </section>
      <section className="space-y-3">
        <h2 className="font-bold text-gray-900">Log terbaru</h2>
        <NoticeLogsTable rows={logs} />
      </section>
    </div>
  );
}
