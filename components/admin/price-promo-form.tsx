import Link from "next/link";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { savePricePromo } from "@/server/admin/actions";
import { toWibDateTimeLocal } from "@/lib/schedule";
import type { Category } from "@/server/queries/categories";
import type { PricePromoRow } from "@/server/queries/price-promos";
import { FormCard } from "@/components/admin/form-page";

export function PricePromoForm({
  categories,
  products,
  promo,
}: {
  categories: Category[];
  products: { id: number; name: string }[];
  promo?: PricePromoRow | null;
}) {
  const selectedCats = new Set(promo?.categoryIds ?? []);
  const selectedProducts = new Set(promo?.productIds ?? []);
  return (
    <form action={savePricePromo} className="space-y-4">
      {promo && <input type="hidden" name="id" value={promo.id} />}
      <FormCard title="Informasi promo">
        <Field label="Nama promo"><Input name="name" required defaultValue={promo?.name ?? ""} /></Field>
        <Field label="Label badge" hint="Contoh: Promo Lebaran">
          <Input name="badge" defaultValue={promo?.badgeLabel ?? ""} />
        </Field>
        <Field label="Jenis diskon">
          <Select name="type" defaultValue={promo?.discountType ?? "percent"}>
            <option value="percent">Persen (%)</option>
            <option value="fixed">Nominal (Rp)</option>
          </Select>
        </Field>
        <Field label="Nilai diskon"><Input name="value" type="number" required defaultValue={promo?.discountValue ?? ""} /></Field>
        <Field label="Plafon diskon (opsional, untuk persen)"><Input name="max" type="number" defaultValue={promo?.maxDiscount ?? ""} /></Field>
      </FormCard>
      <FormCard title="Cakupan">
        <Field label="Cakupan">
          <Select name="scope" defaultValue={promo?.scopeType ?? "all"}>
            <option value="all">Semua produk</option>
            <option value="categories">Kategori tertentu</option>
            <option value="products">Produk pilihan</option>
          </Select>
        </Field>
        <p className="mb-1 text-sm font-semibold">Kategori</p>
        <div className="mb-3 flex flex-wrap gap-3 text-sm">
          {categories.map((c) => (
            <label key={c.id} className="flex gap-1">
              <input type="checkbox" name="categoryId" value={c.id} defaultChecked={selectedCats.has(c.id)} />
              {c.name}
            </label>
          ))}
        </div>
        <p className="mb-1 text-sm font-semibold">Produk</p>
        <div className="mb-3 max-h-48 space-y-1 overflow-auto text-sm">
          {products.map((p) => (
            <label key={p.id} className="flex gap-1">
              <input type="checkbox" name="productId" value={p.id} defaultChecked={selectedProducts.has(p.id)} />
              {p.name}
            </label>
          ))}
        </div>
      </FormCard>
      <FormCard title="Jadwal">
        <Field label="Mulai (WIB)"><Input name="starts" type="datetime-local" required defaultValue={toWibDateTimeLocal(promo?.startsAt)} /></Field>
        <Field label="Selesai (WIB)"><Input name="ends" type="datetime-local" required defaultValue={toWibDateTimeLocal(promo?.endsAt)} /></Field>
        <Field label="Prioritas"><Input name="priority" type="number" defaultValue={promo?.priority ?? 100} /></Field>
        <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={promo?.isActive ?? true} /> Aktif</label>
        <div className="flex gap-3">
          <Button type="submit">{promo ? "Simpan perubahan" : "Buat promo"}</Button>
          <Link href="/admin/promo-harga" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
        </div>
      </FormCard>
    </form>
  );
}
