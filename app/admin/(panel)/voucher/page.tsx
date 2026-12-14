import { listAllVouchers } from "@/server/queries/vouchers";
import { disableVoucher, saveVoucher } from "@/server/admin/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";

export default async function VoucherPage() {
  const vouchers = await listAllVouchers();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Voucher</h1>
      <ul className="space-y-2 text-sm">
        {vouchers.map((v) => (
          <li key={v.id} className="flex items-center justify-between rounded-theme bg-white p-3">
            <span>{v.code} · {v.discountType} · {v.quotaUsed}/{v.quotaTotal ?? "∞"} · {v.isActive ? "aktif" : "nonaktif"}</span>
            <form action={disableVoucher}><input type="hidden" name="id" value={v.id} /><button className="text-red-600">Nonaktifkan</button></form>
          </li>
        ))}
      </ul>
      <form action={saveVoucher} className="max-w-md rounded-theme bg-white p-4">
        <h2 className="mb-2 font-bold">Voucher baru</h2>
        <Field label="Kode"><Input name="code" required /></Field>
        <Field label="Nama"><Input name="name" required /></Field>
        <Field label="Tipe">
          <Select name="type" defaultValue="percent"><option value="percent">Persen</option><option value="fixed">Nominal</option><option value="free_shipping">Gratis ongkir</option></Select>
        </Field>
        <Field label="Nilai"><Input name="value" type="number" required /></Field>
        <Field label="Plafon persen"><Input name="max" type="number" /></Field>
        <Field label="Minimal belanja"><Input name="min" type="number" defaultValue={0} /></Field>
        <Field label="Kuota"><Input name="quota" type="number" /></Field>
        <label className="mb-2 flex gap-2 text-sm"><input type="checkbox" name="public" defaultChecked /> Tampil publik</label>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> Aktif</label>
        <Button type="submit">Simpan</Button>
      </form>
    </div>
  );
}
