import Link from "next/link";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { savePricePromo } from "@/server/admin/actions";
import { AdminFormCard } from "@/components/admin/page-header";
import { toWibDateTimeLocal } from "@/lib/schedule";
import type { Category } from "@/server/queries/categories";
import type { PricePromoRow } from "@/server/queries/price-promos";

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
    <form action={savePricePromo}>
      <AdminFormCard>
      {promo && <input type="hidden" name="id" value={promo.id} />}
      <Field label="Nama promo"><Input name="name" required defaultValue={promo?.name ?? ""} /></Field>
      <Field label="Label badge" hint="Contoh: Flash Sale, Promo Lebaran">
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
      <Field label="Mulai (WIB)"><Input name="starts" type="datetime-local" required defaultValue={toWibDateTimeLocal(promo?.startsAt)} /></Field>
      <Field label="Selesai (WIB)"><Input name="ends" type="datetime-local" required defaultValue={toWibDateTimeLocal(promo?.endsAt)} /></Field>
      <Field label="Prioritas"><Input name="priority" type="number" defaultValue={promo?.priority ?? 100} /></Field>
      <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={promo?.isActive ?? true} /> Aktif</label>
      <div className="flex items-center gap-3">
        <Button type="submit">{promo ? "Simpan perubahan" : "Buat promo"}</Button>
        <Link href="/admin/promo-harga" className="text-sm font-semibold text-gray-600">Batal</Link>
      </div>
      </AdminFormCard>
    </form>
  );
}
