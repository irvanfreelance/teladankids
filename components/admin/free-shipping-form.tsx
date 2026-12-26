import Link from "next/link";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveFreeShippingRule } from "@/server/admin/actions";
import { COURIERS } from "@/lib/payments";
import { INDONESIA_PROVINCES } from "@/lib/provinces";
import { toWibDateTimeLocal } from "@/lib/schedule";
import type { Category } from "@/server/queries/categories";
import type { FreeShippingRuleRow } from "@/server/queries/free-shipping";
import { FormCard } from "@/components/admin/form-page";

export function FreeShippingForm({
  categories,
  rule,
}: {
  categories: Category[];
  rule?: FreeShippingRuleRow | null;
}) {
  const selectedProvinces = new Set(rule?.targetProvinces ?? []);
  const selectedCouriers = new Set((rule?.applicableCouriers ?? "").split(",").map((s) => s.trim()).filter(Boolean));
  const selectedCats = new Set(rule?.applicableCategoryIds ?? []);
  const allProvince = !rule?.targetProvinces?.length;
  const allCourier = !rule?.applicableCouriers;
  const allCategory = !rule?.applicableCategoryIds?.length;

  return (
    <form action={saveFreeShippingRule} className="space-y-4">
      {rule && <input type="hidden" name="id" value={rule.id} />}
      <FormCard title="Informasi aturan">
        <Field label="Nama promo"><Input name="name" required defaultValue={rule?.name ?? ""} /></Field>
        <Field label="Deskripsi"><Textarea name="description" rows={2} defaultValue={rule?.description ?? ""} /></Field>
        <Field label="Minimal belanja (Rp)"><Input name="min" type="number" required defaultValue={rule?.minPurchase ?? 0} /></Field>
        <Field label="Plafon subsidi maksimal (Rp)" hint="Kosongkan jika gratis ongkir penuh.">
          <Input name="maxSubsidy" type="number" defaultValue={rule?.maxSubsidy ?? ""} />
        </Field>
      </FormCard>
      <FormCard title="Cakupan">
        <p className="mb-1 text-sm font-semibold">Target provinsi</p>
        <p className="mb-2 text-xs text-gray-500">Biarkan semua tidak dicentang untuk seluruh Indonesia.</p>
        <div className="mb-3 grid max-h-48 grid-cols-2 gap-1 overflow-auto text-sm sm:grid-cols-3">
          {INDONESIA_PROVINCES.map((p) => (
            <label key={p} className="flex gap-1">
              <input type="checkbox" name="province" value={p} defaultChecked={!allProvince && selectedProvinces.has(p)} />
              {p}
            </label>
          ))}
        </div>
        <p className="mb-1 text-sm font-semibold">Kurir berlaku</p>
        <div className="mb-3 flex flex-wrap gap-3 text-sm">
          {COURIERS.map(([code, label]) => (
            <label key={code} className="flex gap-1">
              <input type="checkbox" name="courier" value={code} defaultChecked={!allCourier && selectedCouriers.has(code)} />
              {label}
            </label>
          ))}
        </div>
        <Field label="Jenis produk">
          <Select name="saleType" defaultValue={rule?.applicableSaleTypes || "all"}>
            <option value="all">Semua</option>
            <option value="ready">Ready Stock</option>
            <option value="preorder">Pre-Order</option>
          </Select>
        </Field>
        <p className="mb-1 text-sm font-semibold">Kategori berlaku</p>
        <div className="mb-3 flex flex-wrap gap-3 text-sm">
          {categories.map((c) => (
            <label key={c.id} className="flex gap-1">
              <input type="checkbox" name="categoryId" value={c.id} defaultChecked={!allCategory && selectedCats.has(c.id)} />
              {c.name}
            </label>
          ))}
        </div>
      </FormCard>
      <FormCard title="Jadwal">
        <Field label="Jadwal mulai (WIB)"><Input name="starts" type="datetime-local" defaultValue={toWibDateTimeLocal(rule?.startsAt)} /></Field>
        <Field label="Jadwal selesai (WIB)"><Input name="ends" type="datetime-local" defaultValue={toWibDateTimeLocal(rule?.endsAt)} /></Field>
        <Field label="Prioritas" hint="Angka lebih kecil menang jika subsidi sama.">
          <Input name="priority" type="number" defaultValue={rule?.priority ?? 100} />
        </Field>
        <label className="mb-2 flex gap-2 text-sm">
          <input type="checkbox" name="stackable" defaultChecked={rule?.stackableWithVoucher ?? true} /> Boleh digabung dengan voucher
        </label>
        <label className="mb-3 flex gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={rule?.isActive ?? true} /> Aktif
        </label>
        <div className="flex gap-3">
          <Button type="submit">{rule ? "Simpan perubahan" : "Buat aturan"}</Button>
          <Link href="/admin/gratis-ongkir" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
        </div>
      </FormCard>
    </form>
  );
}
