import { listNoticeLogs, listTemplates } from "@/server/queries/notifications";
import { saveNoticeTemplate } from "@/server/admin/actions";
import { Field, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/format";

export default async function NoticeAdminPage() {
  const [templates, logs] = await Promise.all([listTemplates(), listNoticeLogs()]);
  return (
    <div className="space-y-8">
      <h1 className="text-xl font-extrabold">Notifikasi pesanan</h1>
      <p className="text-sm text-gray-500">Placeholder: {"{nama} {nominal} {order} {metode} {va_number} {resi} {kurir}"}. Tanpa pengirim WhatsApp, log berstatus skipped.</p>
      {templates.map((t) => (
        <form key={t.id} action={saveNoticeTemplate} className="max-w-xl space-y-2 rounded-theme border bg-white p-4">
          <input type="hidden" name="id" value={t.id} />
          <p className="text-sm font-bold">{t.event} · {t.channel}</p>
          <Field label="Pesan"><Textarea name="message" defaultValue={t.message} rows={4} /></Field>
          <label className="flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={t.isActive} /> Aktif</label>
          <Button type="submit">Simpan template</Button>
        </form>
      ))}
      <section>
        <h2 className="mb-2 font-bold">Log terbaru</h2>
        <ul className="space-y-2 text-sm">
          {logs.map((l) => (
            <li key={l.id} className="rounded-theme bg-white p-3">
              <p className="font-semibold">{l.event} · {l.orderNumber} · {l.status}</p>
              <p className="text-xs text-gray-500">{l.recipient} · {fmtDateTime(l.createdAt)}</p>
              <p className="mt-1 break-all text-xs">{l.request}</p>
            </li>
          ))}
          {logs.length === 0 && <li className="text-gray-500">Belum ada log.</li>}
        </ul>
      </section>
    </div>
  );
}
