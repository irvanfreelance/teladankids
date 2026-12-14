import { listAllBanners } from "@/server/queries/banners";
import { removeBanner, saveBanner } from "@/server/admin/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";

export default async function BannerPage() {
  const banners = await listAllBanners();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Banner</h1>
      {banners.map((b) => (
        <form key={b.id} action={saveBanner} className="rounded-theme bg-white p-3 text-sm">
          <input type="hidden" name="id" value={b.id} />
          <Field label="Judul"><Input name="title" defaultValue={b.title} /></Field>
          <Field label="Subjudul"><Input name="subtitle" defaultValue={b.subtitle ?? ""} /></Field>
          <Field label="Gambar"><Input name="image" defaultValue={b.imageUrl} /></Field>
          <Field label="Tautan"><Input name="link" defaultValue={b.linkUrl ?? ""} /></Field>
          <Field label="Urutan"><Input name="sort" type="number" defaultValue={b.sortOrder} /></Field>
          <label className="mb-2 flex gap-2"><input type="checkbox" name="active" defaultChecked={b.isActive} /> Aktif</label>
          <Button type="submit">Simpan</Button>
          <button formAction={removeBanner} className="ml-3 text-red-600">Hapus</button>
        </form>
      ))}
      <form action={saveBanner} className="max-w-md rounded-theme bg-white p-4">
        <h2 className="mb-2 font-bold">Banner baru</h2>
        <Field label="Judul"><Input name="title" required /></Field>
        <Field label="Gambar URL"><Input name="image" required /></Field>
        <Field label="Urutan"><Input name="sort" type="number" defaultValue={0} /></Field>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> Aktif</label>
        <Button type="submit">Tambah</Button>
      </form>
    </div>
  );
}
