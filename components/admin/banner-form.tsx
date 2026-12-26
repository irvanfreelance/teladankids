import Link from "next/link";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveBanner } from "@/server/admin/actions";
import { AdminFormCard } from "@/components/admin/page-header";
import type { Banner } from "@/server/queries/banners";

export function BannerForm({ banner }: { banner?: Banner | null }) {
  return (
    <form action={saveBanner}>
      <AdminFormCard>
        {banner && <input type="hidden" name="id" value={banner.id} />}
        <Field label="Judul"><Input name="title" required defaultValue={banner?.title ?? ""} /></Field>
        <Field label="Subjudul"><Input name="subtitle" defaultValue={banner?.subtitle ?? ""} /></Field>
        <Field label="URL gambar"><Input name="image" required defaultValue={banner?.imageUrl ?? ""} /></Field>
        <Field label="Tautan"><Input name="link" defaultValue={banner?.linkUrl ?? ""} /></Field>
        <Field label="Urutan"><Input name="sort" type="number" defaultValue={banner?.sortOrder ?? 0} /></Field>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={banner?.isActive ?? true} /> Aktif</label>
        <div className="flex items-center gap-3">
          <Button type="submit">{banner ? "Simpan perubahan" : "Buat banner"}</Button>
          <Link href="/admin/banner" className="text-sm font-semibold text-gray-600">Batal</Link>
        </div>
      </AdminFormCard>
    </form>
  );
}
