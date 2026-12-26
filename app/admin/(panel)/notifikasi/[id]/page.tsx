import { notFound } from "next/navigation";
import Link from "next/link";
import { getTemplateById } from "@/server/queries/notifications";
import { saveNoticeTemplate } from "@/server/admin/actions";
import { Field, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";

export default async function EditNoticeTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const template = await getTemplateById(id);
  if (!template) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title={`Ubah template ${template.event}`}
        description={`${template.channel}`}
        backHref="/admin/notifikasi"
        backLabel="Kembali ke notifikasi"
      />
      <form action={saveNoticeTemplate}>
        <AdminFormCard>
          <input type="hidden" name="id" value={template.id} />
          <Field label="Pesan"><Textarea name="message" defaultValue={template.message} rows={6} /></Field>
          <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={template.isActive} /> Aktif</label>
          <div className="flex items-center gap-3">
            <Button type="submit">Simpan template</Button>
            <Link href="/admin/notifikasi" className="text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </AdminFormCard>
      </form>
    </div>
  );
}
