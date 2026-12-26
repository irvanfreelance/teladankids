import { notFound } from "next/navigation";
import { getTemplateById } from "@/server/queries/notifications";
import { saveNoticeTemplate } from "@/server/admin/actions";
import { Field, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { FormCard, FormPage } from "@/components/admin/form-page";
import Link from "next/link";

export default async function EditNoticePage({ params }: { params: Promise<{ id: string }> }) {
  const template = await getTemplateById(Number((await params).id));
  if (!template) notFound();
  return (
    <FormPage title={`Ubah template ${template.event}`} backHref="/admin/notifikasi?tab=template">
      <form action={saveNoticeTemplate}>
        <input type="hidden" name="id" value={template.id} />
        <FormCard>
          <p className="mb-3 text-sm text-gray-500">{template.event} · {template.channel}</p>
          <Field label="Pesan"><Textarea name="message" defaultValue={template.message} rows={6} /></Field>
          <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={template.isActive} /> Aktif</label>
          <div className="flex gap-3">
            <Button type="submit">Simpan template</Button>
            <Link href="/admin/notifikasi?tab=template" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </FormCard>
      </form>
    </FormPage>
  );
}
