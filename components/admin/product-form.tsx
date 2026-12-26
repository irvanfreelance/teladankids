"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveProduct, removeProduct, removeImage, closePo, adjustVariantStock } from "@/server/admin/actions";
import { discountPreview, validateComparePrice } from "@/lib/pricing";
import type { Category } from "@/server/queries/categories";
import type { ProductDetail } from "@/server/queries/products";
import { MultiImageUploader } from "@/components/admin/image-uploader";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { COLOR_NAME_PRESETS } from "@/components/admin/color-picker";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { FormCard } from "@/components/admin/form-page";
import { SafeImg } from "@/components/ui/safe-img";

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
    <form action={saveProduct} onSubmit={onSubmit} className="space-y-4">
      {product && <input type="hidden" name="id" value={product.id} />}
      <FormCard title="Informasi produk">
        <Field label="Nama"><Input name="name" defaultValue={product?.name} required /></Field>
        <Field label="Slug"><Input name="slug" defaultValue={product?.slug} required /></Field>
        <Field label="Kategori">
          <Select name="categoryId" defaultValue={String(categories.find((c) => c.slug === product?.categorySlug)?.id ?? categories[0]?.id)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Deskripsi singkat"><Input name="short" defaultValue={product?.shortDescription ?? ""} /></Field>
        <p className="mb-1 text-xs font-semibold text-gray-600">Deskripsi</p>
        <RichTextEditor name="html" defaultValue={product?.descriptionHtml ?? ""} />
        <Field label="Status">
          <Select name="status" defaultValue={product?.status ?? "draft"}>
            <option value="draft">Draf</option>
            <option value="active">Tayang</option>
            <option value="archived">Arsip</option>
          </Select>
        </Field>
        <label className="mb-1 flex gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={product?.isFeatured} /> Produk unggulan</label>
      </FormCard>

      <FormCard title="Harga">
        <Field label="Harga jual">
          <Input name="price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} required />
        </Field>
        <Field label="Harga coret" hint="Harus lebih besar dari harga jual bila diisi.">
          <div className="flex items-center gap-2">
            <Input name="compare" type="number" value={compare} onChange={(e) => setCompare(e.target.value)} />
            {preview && <span className="shrink-0 rounded bg-secondary-soft px-2 py-1 text-xs font-bold text-secondary">{preview}</span>}
          </div>
        </Field>
        <Field label="Berat (gram)"><Input name="weight" type="number" defaultValue={product?.weightGram ?? 200} /></Field>
      </FormCard>

      <FormCard title="Pre-order">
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
      </FormCard>

      <FormCard title="Gambar produk">
        {product?.images.length ? (
          <ul className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {product.images.map((img) => (
              <li key={img.id} className="overflow-hidden rounded-theme-sm border bg-white">
                <SafeImg src={img.url} alt="" className="h-20 w-full object-cover" />
                <div className="p-1 text-center">
                  <ConfirmFormButton
                    action={removeImage}
                    fields={{ id: product.id, imageId: img.id }}
                    label="Hapus"
                    title="Hapus gambar?"
                    description="Gambar ini akan dihapus dari produk."
                    successMessage="Gambar berhasil dihapus."
                    danger
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <MultiImageUploader name="imageUrl" folder="products" />
      </FormCard>

      <FormCard title="Varian, stok, dan harga khusus">
        {initialVariants.map((v, i) => (
          <VariantRow key={v.id || i} variant={v} basePrice={selling} productCompare={compareNum} />
        ))}
        <VariantRow variant={{ id: 0, sku: "", color: "", size: "", priceOverride: null, compareAtPriceOverride: null, available: 0 }} basePrice={selling} productCompare={compareNum} isNew />
      </FormCard>

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Simpan</Button>
        <Link href="/admin/produk" className="text-sm font-semibold text-gray-600">Batal</Link>
      </div>

      {product && (
        <FormCard title="Tindakan lain">
          {product.saleType === "preorder" && (
            <ConfirmFormButton
              action={closePo}
              fields={{ id: product.id }}
              label="Tutup PO sekarang"
              title="Tutup pre-order?"
              description="PO akan ditutup sekarang dan tidak bisa dipesan lagi."
              successMessage="Pre-order berhasil ditutup."
            />
          )}
          <div className="mt-2">
            <ConfirmFormButton
              action={removeProduct}
              fields={{ id: product.id }}
              label="Arsipkan produk"
              title="Arsipkan produk?"
              description="Produk akan diarsipkan dan tidak tampil di toko."
              successMessage="Produk berhasil diarsipkan."
              danger
            />
          </div>
        </FormCard>
      )}

      {product && product.variants.length > 0 && (
        <FormCard title="Sesuaikan stok">
          {product.variants.map((v) => (
            <StockRow key={v.id} variant={v} />
          ))}
        </FormCard>
      )}
    </form>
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
  const [color, setColor] = useState(variant.color);
  const selling = override ? Number(override) : basePrice;
  const compareNum = compare ? Number(compare) : productCompare;
  const preview = discountPreview(selling, compareNum);
  return (
    <div className="mb-3 rounded-theme-sm border border-gray-100 p-3">
      <input type="hidden" name="variantId" value={variant.id || ""} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Input name="sku" placeholder={isNew ? "SKU baru" : "SKU"} defaultValue={variant.sku} />
        <Input name="color" placeholder="Warna" value={color} onChange={(e) => setColor(e.target.value)} />
        <Input name="size" placeholder="Ukuran" defaultValue={variant.size} />
        <Input name="stock" type="number" placeholder="Stok" defaultValue={variant.available} />
        <Input name="priceOverride" type="number" placeholder="Harga khusus" value={override} onChange={(e) => setOverride(e.target.value)} />
        <div className="flex items-center gap-2">
          <Input name="compareAtPriceOverride" type="number" placeholder="Harga coret khusus" value={compare} onChange={(e) => setCompare(e.target.value)} />
          {preview && <span className="shrink-0 text-[11px] font-bold text-secondary">{preview}</span>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {COLOR_NAME_PRESETS.map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => setColor(c.name)}
            className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-2 py-0.5 text-[11px]"
          >
            <span className="h-3 w-3 rounded-full border" style={{ background: c.hex }} />
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function StockRow({ variant }: { variant: ProductDetail["variants"][number] }) {
  return (
    <form action={adjustVariantStock} className="mb-2 flex flex-wrap items-center gap-2 text-sm">
      <input type="hidden" name="variantId" value={variant.id} />
      <span>{variant.color}/{variant.size}</span>
      <Input name="stock" type="number" defaultValue={variant.available} className="w-24" />
      <Input name="note" placeholder="Alasan" className="w-40" />
      <Button type="submit" variant="outline">Ubah stok</Button>
    </form>
  );
}
