import { notFound } from "next/navigation";
import { getTemplateById } from "@/server/queries/notifications";
import { saveNoticeTemplate } from "@/server/admin/actions";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { FormCard, FormPage } from "@/components/admin/form-page";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import Link from "next/link";

const AVAILABLE_VARS = [
  { key: "{nama}", desc: "Nama penerima" },
  { key: "{order}", desc: "Nomor pesanan" },
  { key: "{nominal}", desc: "Total nominal" },
  { key: "{metode}", desc: "Metode bayar" },
  { key: "{va_number}", desc: "Nomor VA / bayar" },
  { key: "{kurir}", desc: "Nama kurir" },
  { key: "{resi}", desc: "Nomor resi" },
];

export default async function EditNoticePage({ params }: { params: Promise<{ id: string }> }) {
  const template = await getTemplateById(Number((await params).id));
  if (!template) notFound();
  const isEmail = template.channel.toUpperCase() === "EMAIL";

  return (
    <FormPage title={`Ubah template ${template.event} (${template.channel})`} backHref="/admin/notifikasi?tab=template">
      <form action={saveNoticeTemplate}>
        <input type="hidden" name="id" value={template.id} />
        <input type="hidden" name="channel" value={template.channel} />
        <FormCard>
          <p className="mb-3 text-sm text-gray-500">
            Event: <strong className="text-gray-800">{template.event}</strong> · Channel:{" "}
            <strong className="text-gray-800">{template.channel}</strong>
          </p>

          <div className="mb-4 rounded-theme-sm border border-gray-200 bg-gray-50 p-3">
            <p className="mb-2 text-xs font-semibold text-gray-700">Variabel dinamis yang tersedia:</p>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_VARS.map((v) => (
                <span
                  key={v.key}
                  className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-xs border border-gray-200 text-gray-700"
                  title={v.desc}
                >
                  <code className="font-mono font-semibold text-primary">{v.key}</code>
                  <span className="text-gray-400">·</span>
                  <span className="text-gray-500">{v.desc}</span>
                </span>
              ))}
            </div>
          </div>

          {isEmail ? (
            <>
              <Field label="Subjek Email">
                <Input
                  name="subject"
                  defaultValue={template.subject ?? ""}
                  placeholder="Contoh: Pembayaran Diterima - Pesanan {order}"
                  required
                />
              </Field>
              <div className="mb-3">
                <label className="mb-1 block text-xs font-semibold text-gray-700">Isi Email (Rich Text)</label>
                <RichTextEditor
                  name="message"
                  defaultValue={template.message}
                  placeholder="Tulis isi email dengan format rich text..."
                />
              </div>
            </>
          ) : (
            <Field label="Pesan WhatsApp">
              <Textarea
                name="message"
                defaultValue={template.message}
                rows={6}
                placeholder="Gunakan *tebal*, _miring_, dan variabel seperti {nama}, {order}, {nominal}..."
              />
            </Field>
          )}

          <label className="mb-3 flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={template.isActive} />
            Aktifkan template ini
          </label>
          <div className="flex gap-3">
            <Button type="submit">Simpan template</Button>
            <Link href="/admin/notifikasi?tab=template" className="self-center text-sm font-semibold text-gray-600">
              Batal
            </Link>
          </div>
        </FormCard>
      </form>
    </FormPage>
  );
}
