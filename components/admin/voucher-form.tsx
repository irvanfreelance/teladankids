import Link from "next/link";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveVoucher } from "@/server/admin/actions";
import { toWibDateTimeLocal } from "@/lib/schedule";
import { AdminFormCard } from "@/components/admin/page-header";
import type { Voucher } from "@/server/queries/vouchers";

export function VoucherForm({ voucher }: { voucher?: Voucher | null }) {
  const type = voucher?.discountType ?? "percent";
  return (
    <form action={saveVoucher}>
      <AdminFormCard>
        {voucher && <input type="hidden" name="id" value={voucher.id} />}
        <Field label="Kode"><Input name="code" required defaultValue={voucher?.code ?? ""} /></Field>
        <Field label="Nama"><Input name="name" required defaultValue={voucher?.name ?? ""} /></Field>
        <Field label="Deskripsi"><Textarea name="description" rows={2} defaultValue={voucher?.description ?? ""} /></Field>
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
          <Input name="value" type="number" required defaultValue={voucher?.discountValue ?? ""} />
        </Field>
        <Field label="Plafon persen"><Input name="max" type="number" defaultValue={voucher?.maxDiscount ?? ""} /></Field>
        <Field label="Minimal belanja"><Input name="min" type="number" defaultValue={voucher?.minPurchase ?? 0} /></Field>
        <Field label="Kuota"><Input name="quota" type="number" defaultValue={voucher?.quotaTotal ?? ""} /></Field>
        <Field label="Batas per pelanggan"><Input name="limit" type="number" defaultValue={voucher?.perCustomerLimit ?? 1} /></Field>
        <Field label="Mulai (WIB)"><Input name="starts" type="datetime-local" defaultValue={toWibDateTimeLocal(voucher?.startsAt)} /></Field>
        <Field label="Selesai (WIB)"><Input name="ends" type="datetime-local" defaultValue={toWibDateTimeLocal(voucher?.endsAt)} /></Field>
        <label className="mb-2 flex gap-2 text-sm"><input type="checkbox" name="public" defaultChecked={voucher?.isPublic ?? true} /> Tampil publik</label>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={voucher?.isActive ?? true} /> Aktif</label>
        <div className="flex items-center gap-3">
          <Button type="submit">{voucher ? "Simpan perubahan" : "Buat voucher"}</Button>
          <Link href="/admin/voucher" className="text-sm font-semibold text-gray-600">Batal</Link>
        </div>
      </AdminFormCard>
    </form>
  );
}
