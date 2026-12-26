import Link from "next/link";
import { saveMaterial } from "@/server/admin/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";

export default function NewMaterialPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Materi promosi baru" backHref="/admin/afiliasi" backLabel="Kembali ke affiliate" />
      <form action={saveMaterial}>
        <AdminFormCard>
          <Field label="Judul"><Input name="title" required /></Field>
          <Field label="URL gambar"><Input name="url" required /></Field>
          <Field label="Caption"><Input name="caption" /></Field>
          <div className="flex items-center gap-3">
            <Button type="submit">Tambah materi</Button>
            <Link href="/admin/afiliasi" className="text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </AdminFormCard>
      </form>
    </div>
  );
}
