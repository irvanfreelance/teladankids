import Link from "next/link";
import { listAllVouchers } from "@/server/queries/vouchers";
import { disableVoucher, saveVoucher, toggleVoucher } from "@/server/admin/actions";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/format";
import { toWibDateTimeLocal } from "@/lib/schedule";

export default async function VoucherPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const sp = await searchParams;
  const vouchers = await listAllVouchers();
  const editing = sp.edit ? vouchers.find((v) => v.id === Number(sp.edit)) ?? null : null;
  const type = editing?.discountType ?? "percent";

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Voucher</h1>
      <ul className="space-y-2 text-sm">
        {vouchers.map((v) => (
          <li key={v.id} className="rounded-theme bg-white p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold">{v.code} · {v.name}</p>
                <p className="text-gray-600">
                  {v.discountType === "free_shipping" ? "Gratis ongkir" : v.discountType} · {v.discountType === "percent" ? `${v.discountValue}%` : `Rp${v.discountValue.toLocaleString("id-ID")}`}
                  {" · "}kuota {v.quotaUsed}/{v.quotaTotal ?? "∞"} · {v.isActive ? "aktif" : "nonaktif"}
                </p>
                <p className="text-xs text-gray-500">{fmtDateTime(v.startsAt)} – {fmtDateTime(v.endsAt)} · batas per pelanggan {v.perCustomerLimit}</p>
                {v.description && <p className="text-xs text-gray-500">{v.description}</p>}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={`/admin/voucher?edit=${v.id}`} className="font-semibold text-primary">Edit</Link>
              <form action={toggleVoucher}>
                <input type="hidden" name="id" value={v.id} />
                <input type="hidden" name="active" value={v.isActive ? "0" : "1"} />
                <button className="font-semibold text-gray-700">{v.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
              </form>
              <form action={disableVoucher}>
                <input type="hidden" name="id" value={v.id} />
                <button className="font-semibold text-red-600">Hapus</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
      <form action={saveVoucher} className="max-w-md rounded-theme bg-white p-4">
        <h2 className="mb-2 font-bold">{editing ? `Ubah ${editing.code}` : "Voucher baru"}</h2>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <Field label="Kode"><Input name="code" required defaultValue={editing?.code ?? ""} /></Field>
        <Field label="Nama"><Input name="name" required defaultValue={editing?.name ?? ""} /></Field>
        <Field label="Deskripsi"><Textarea name="description" rows={2} defaultValue={editing?.description ?? ""} /></Field>
        <Field label="Tipe">
          <Select name="type" defaultValue={type}>
            <option value="percent">Persen</option>
            <option value="fixed">Nominal</option>
            <option value="free_shipping">Gratis ongkir</option>
          </Select>
        </Field>
        <Field
          label={type === "free_shipping" ? "Plafon subsidi ongkir (Rp)" : "Nilai"}
          hint={type === "free_shipping" ? "Isi 0 untuk subsidi penuh sesuai ongkir. Untuk tipe lain, ini nilai diskon." : undefined}
        >
          <Input name="value" type="number" required defaultValue={editing?.discountValue ?? ""} />
        </Field>
        <Field label="Plafon persen"><Input name="max" type="number" defaultValue={editing?.maxDiscount ?? ""} /></Field>
        <Field label="Minimal belanja"><Input name="min" type="number" defaultValue={editing?.minPurchase ?? 0} /></Field>
        <Field label="Kuota"><Input name="quota" type="number" defaultValue={editing?.quotaTotal ?? ""} /></Field>
        <Field label="Batas per pelanggan"><Input name="limit" type="number" defaultValue={editing?.perCustomerLimit ?? 1} /></Field>
        <Field label="Mulai (WIB)"><Input name="starts" type="datetime-local" defaultValue={toWibDateTimeLocal(editing?.startsAt)} /></Field>
        <Field label="Selesai (WIB)"><Input name="ends" type="datetime-local" defaultValue={toWibDateTimeLocal(editing?.endsAt)} /></Field>
        <label className="mb-2 flex gap-2 text-sm"><input type="checkbox" name="public" defaultChecked={editing?.isPublic ?? true} /> Tampil publik</label>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={editing?.isActive ?? true} /> Aktif</label>
        <Button type="submit">Simpan</Button>
        {editing && <Link href="/admin/voucher" className="ml-3 text-sm font-semibold text-gray-600">Batal</Link>}
      </form>
    </div>
  );
}
