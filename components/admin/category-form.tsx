"use client";

import Link from "next/link";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveCategory } from "@/server/admin/actions";
import type { Category } from "@/server/queries/categories";
import { FormCard } from "@/components/admin/form-page";
import { ImageUploader } from "@/components/admin/image-uploader";

export function CategoryForm({ category }: { category?: Category | null }) {
  return (
    <form action={saveCategory} className="space-y-4">
      {category && <input type="hidden" name="id" value={category.id} />}
      <FormCard title="Informasi kategori">
        <Field label="Nama"><Input name="name" required defaultValue={category?.name ?? ""} /></Field>
        <Field label="Slug"><Input name="slug" defaultValue={category?.slug ?? ""} /></Field>
        <Field label="Deskripsi"><Textarea name="description" rows={3} defaultValue={category?.description ?? ""} /></Field>
        <ImageUploader name="image" folder="categories" label="Gambar kategori" defaultValue={category?.imageUrl ?? ""} />
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={category?.isActive ?? true} /> Aktif</label>
        <div className="flex gap-3">
          <Button type="submit">Simpan</Button>
          <Link href="/admin/kategori" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
        </div>
      </FormCard>
    </form>
  );
}
