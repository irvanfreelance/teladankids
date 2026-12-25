"use client";

import { useMemo, useState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveProduct, removeProduct, removeImage, closePo, adjustVariantStock } from "@/server/admin/actions";
import { discountPreview, validateComparePrice } from "@/lib/pricing";
import type { Category } from "@/server/queries/categories";
import type { ProductDetail } from "@/server/queries/products";

export function ProductForm({ categories, product }: { categories: Category[]; product?: ProductDetail | null }) {
  const [price, setPrice] = useState(String(product?.basePrice ?? ""));
  const [compare, setCompare] = useState(product?.comparePrice != null ? String(product.comparePrice) : "");
  const [error, setError] = useState("");
  const selling = Number(price || 0);
  const compareNum = compare ? Number(compare) : null;
  const preview = discountPreview(selling, compareNum);

  const initialVariants = useMemo(
    () => (product?.variants.length ? product.variants : [{ id: 0, sku: "", color: "", size: "", price: 0, available: 0, priceOverride: null, compareAtPriceOverride: null }]),
    [product],
  );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = new FormData(e.currentTarget);
    const base = Number(form.get("price") || 0);
    const productCompare = form.get("compare") ? Number(form.get("compare")) : null;
    const productErr = validateComparePrice(base, productCompare);
    if (productErr) {
      e.preventDefault();
      setError(productErr);
      return;
    }
    const overrides = form.getAll("priceOverride").map(String);
    const compares = form.getAll("compareAtPriceOverride").map(String);
    const colors = form.getAll("color").map(String);
    const sizes = form.getAll("size").map(String);
    for (let i = 0; i < colors.length; i++) {
      if (!colors[i] || !sizes[i]) continue;
      const variantPrice = overrides[i] ? Number(overrides[i]) : base;
      const variantCompare = compares[i] ? Number(compares[i]) : productCompare;
      const err = validateComparePrice(variantPrice, variantCompare);
      if (err) {
        e.preventDefault();
        setError(`${err} (${colors[i]} / ${sizes[i]})`);
        return;
      }
    }
    setError("");
  }

  return (
    <>
    <form action={saveProduct} onSubmit={onSubmit} className="max-w-2xl space-y-1">
      {product && <input type="hidden" name="id" value={product.id} />}
      <Field label="Nama"><Input name="name" defaultValue={product?.name} required /></Field>
      <Field label="Slug"><Input name="slug" defaultValue={product?.slug} required /></Field>
      <Field label="Kategori">
        <Select name="categoryId" defaultValue={String(categories.find((c) => c.slug === product?.categorySlug)?.id ?? categories[0]?.id)}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Harga">
        <Input name="price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} required />
      </Field>
      <Field label="Harga coret" hint="Harus lebih besar dari harga jual bila diisi.">
        <div className="flex items-center gap-2">
          <Input name="compare" type="number" value={compare} onChange={(e) => setCompare(e.target.value)} />
          {preview && <span className="shrink-0 rounded bg-secondary-soft px-2 py-1 text-xs font-bold text-secondary">{preview}</span>}
        </div>
      </Field>
      <Field label="Berat (gram)"><Input name="weight" type="number" defaultValue={product?.weightGram ?? 200} /></Field>
      <Field label="Status">
        <Select name="status" defaultValue={product?.status ?? "draft"}>
          <option value="draft">Draf</option>
          <option value="active">Tayang</option>
          <option value="archived">Arsip</option>
        </Select>
      </Field>
      <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={product?.isFeatured} /> Unggulan</label>
      <Field label="Jenis penjualan">
        <Select name="saleType" defaultValue={product?.saleType ?? "ready"}>
          <option value="ready">Ready stock</option>
          <option value="preorder">Pre-order</option>
        </Select>
      </Field>
      <Field label="Tutup PO (tanggal, disimpan 23.59 WIB)"><Input name="poClose" type="date" /></Field>
      <Field label="Estimasi kirim"><Input name="poShip" type="date" defaultValue={product?.poEstShipDate ?? ""} /></Field>
      <Field label="Lama produksi (hari)"><Input name="poDays" type="number" defaultValue={product?.poProductionDays ?? ""} /></Field>
      <Field label="Kuota PO (kosong = tanpa batas)"><Input name="poQuota" type="number" defaultValue={product?.poQuota ?? ""} /></Field>
      <Field label="Deskripsi singkat"><Input name="short" defaultValue={product?.shortDescription ?? ""} /></Field>
      <Field label="Deskripsi"><Textarea name="html" rows={6} defaultValue={product?.descriptionHtml ?? ""} /></Field>
      <Field label="URL gambar baru"><Input name="imageUrl" placeholder="https://..." /></Field>
      <h2 className="pt-2 font-bold">Varian</h2>
      {initialVariants.map((v, i) => (
        <VariantRow key={v.id || i} variant={v} basePrice={selling} productCompare={compareNum} />
      ))}
      <VariantRow variant={{ id: 0, sku: "", color: "", size: "", priceOverride: null, compareAtPriceOverride: null, available: 0 }} basePrice={selling} productCompare={compareNum} isNew />
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <Button type="submit">Simpan</Button>
      {product && (
        <div className="mt-4 space-y-2 text-sm">
          {product.images.map((img) => (
            <div key={img.id} className="flex items-center gap-2">
              <span className="truncate">{img.url}</span>
              <button formAction={removeImage} name="imageId" value={img.id} className="text-red-600">Hapus foto</button>
            </div>
          ))}
          {product.saleType === "preorder" && <button formAction={closePo} className="block text-secondary">Tutup PO sekarang</button>}
          <button formAction={removeProduct} className="block text-red-600">Arsipkan produk</button>
        </div>
      )}
    </form>
    {product && <StockForms variants={product.variants} />}
    </>
  );
}

function VariantRow({
  variant,
  basePrice,
  productCompare,
  isNew = false,
}: {
  variant: { id: number; sku: string; color: string; size: string; priceOverride: number | null; compareAtPriceOverride: number | null; available: number };
  basePrice: number;
  productCompare: number | null;
  isNew?: boolean;
}) {
  const [override, setOverride] = useState(variant.priceOverride != null ? String(variant.priceOverride) : "");
  const [compare, setCompare] = useState(variant.compareAtPriceOverride != null ? String(variant.compareAtPriceOverride) : "");
  const selling = override ? Number(override) : basePrice;
  const compareNum = compare ? Number(compare) : productCompare;
  const preview = discountPreview(selling, compareNum);
  return (
    <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <input type="hidden" name="variantId" value={variant.id || ""} />
      <Input name="sku" placeholder={isNew ? "SKU baru" : "SKU"} defaultValue={variant.sku} />
      <Input name="color" placeholder="Warna" defaultValue={variant.color} />
      <Input name="size" placeholder="Ukuran" defaultValue={variant.size} />
      <Input name="stock" type="number" placeholder="Stok" defaultValue={variant.available} />
      <Input name="priceOverride" type="number" placeholder="Harga khusus" value={override} onChange={(e) => setOverride(e.target.value)} />
      <div className="flex items-center gap-2">
        <Input name="compareAtPriceOverride" type="number" placeholder="Harga coret khusus" value={compare} onChange={(e) => setCompare(e.target.value)} />
        {preview && <span className="shrink-0 text-[11px] font-bold text-secondary">{preview}</span>}
      </div>
    </div>
  );
}

function StockForms({ variants }: { variants: ProductDetail["variants"] }) {
  return (
    <div className="mt-4 space-y-2">
      <h2 className="font-bold">Sesuaikan stok</h2>
      {variants.map((v) => (
        <form key={v.id} action={adjustVariantStock} className="flex flex-wrap items-center gap-2 text-sm">
          <input type="hidden" name="variantId" value={v.id} />
          <span>{v.color}/{v.size}</span>
          <Input name="stock" type="number" defaultValue={v.available} className="w-24" />
          <Input name="note" placeholder="Alasan" className="w-40" />
          <Button type="submit" variant="outline">Ubah stok</Button>
        </form>
      ))}
    </div>
  );
}
