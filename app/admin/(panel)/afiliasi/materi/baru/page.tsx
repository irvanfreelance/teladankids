"use client";

import { saveMaterial } from "@/server/admin/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { FormCard, FormPage } from "@/components/admin/form-page";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import Link from "next/link";

export default function NewMaterialPage() {
  return (
    <FormPage title="Materi promosi baru" backHref="/admin/afiliasi?tab=materi">
      <form action={saveMaterial}>
        <FormCard>
          <Field label="Judul"><Input name="title" required /></Field>
          <ImageUploader name="url" folder="materials" label="Gambar materi" />
          <p className="mb-1 text-xs font-semibold text-gray-600">Caption</p>
          <RichTextEditor name="caption" placeholder="Tulis caption materi..." />
          <div className="flex gap-3">
            <Button type="submit">Simpan</Button>
            <Link href="/admin/afiliasi?tab=materi" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </FormCard>
      </form>
    </FormPage>
  );
}
