"use client";

import Link from "next/link";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveBanner } from "@/server/admin/actions";
import type { Banner } from "@/server/queries/banners";
import { FormCard } from "@/components/admin/form-page";
import { ImageUploader } from "@/components/admin/image-uploader";

export function BannerForm({ banner }: { banner?: Banner | null }) {
  return (
    <form action={saveBanner} className="space-y-4">
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <FormCard title="Informasi banner">
        <Field label="Judul"><Input name="title" required defaultValue={banner?.title ?? ""} /></Field>
        <Field label="Subjudul"><Input name="subtitle" defaultValue={banner?.subtitle ?? ""} /></Field>
        <ImageUploader name="image" folder="banners" label="Gambar banner" defaultValue={banner?.imageUrl ?? ""} />
        <Field label="Tautan"><Input name="link" defaultValue={banner?.linkUrl ?? ""} /></Field>
        <Field label="Urutan"><Input name="sort" type="number" defaultValue={banner?.sortOrder ?? 0} /></Field>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={banner?.isActive ?? true} /> Aktif</label>
        <div className="flex gap-3">
          <Button type="submit">Simpan</Button>
          <Link href="/admin/banner" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
        </div>
      </FormCard>
    </form>
  );
}
