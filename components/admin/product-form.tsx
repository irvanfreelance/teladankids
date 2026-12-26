"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveProduct, removeProduct, removeImage, closePo } from "@/server/admin/actions";
import { StockAdjustForm } from "@/components/admin/stock-adjust-form";
import { discountPreview, validateComparePrice } from "@/lib/pricing";
import { AdminFormCard } from "@/components/admin/page-header";
import { ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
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
    <div className="space-y-4">
      <form action={saveProduct} onSubmit={onSubmit} className="space-y-4">
        {product && <input type="hidden" name="id" value={product.id} />}
        <AdminFormCard title="Informasi produk">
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
          <Field label="Deskripsi singkat"><Input name="short" defaultValue={product?.shortDescription ?? ""} /></Field>
          <Field label="Deskripsi"><Textarea name="html" rows={6} defaultValue={product?.descriptionHtml ?? ""} /></Field>
          <Field label="URL gambar baru"><Input name="imageUrl" placeholder="https://..." /></Field>
        </AdminFormCard>

        <AdminFormCard title="Pre-order">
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
        </AdminFormCard>

        <AdminFormCard title="Varian">
          {initialVariants.map((v, i) => (
            <VariantRow key={v.id || i} variant={v} basePrice={selling} productCompare={compareNum} />
          ))}
          <VariantRow variant={{ id: 0, sku: "", color: "", size: "", priceOverride: null, compareAtPriceOverride: null, available: 0 }} basePrice={selling} productCompare={compareNum} isNew />
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        </AdminFormCard>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">Simpan produk</Button>
          <Link href="/admin/produk" className="text-sm font-semibold text-gray-600 hover:text-gray-900">Batal</Link>
        </div>
      </form>

      {product && (
        <>
          <AdminFormCard title="Foto produk">
            {product.images.length === 0 ? (
              <p className="text-sm text-gray-500">Belum ada foto.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {product.images.map((img) => (
                  <li key={img.id} className="flex items-center justify-between gap-2 rounded-theme-sm border border-gray-100 px-3 py-2">
                    <span className="truncate">{img.url}</span>
                    <ConfirmAction
                      action={removeImage}
                      fields={{ id: String(product.id), imageId: String(img.id) }}
                      label="Hapus foto"
                      title="Hapus foto produk?"
                      description="Foto ini akan dihapus dari katalog."
                      confirmLabel="Hapus foto"
                      successMessage="Foto berhasil dihapus"
                      danger
                      className={actionBtnDanger}
                    />
                  </li>
                ))}
              </ul>
            )}
          </AdminFormCard>

          <AdminFormCard title="Sesuaikan stok">
            <div className="space-y-3">
              {product.variants.map((v) => (
                <StockAdjustForm key={v.id} variantId={v.id} label={`${v.color}/${v.size}`} available={v.available} />
              ))}
            </div>
          </AdminFormCard>

          <AdminFormCard title="Tindakan berbahaya">
            <div className="flex flex-wrap gap-2">
              {product.saleType === "preorder" && (
                <ConfirmAction
                  action={closePo}
                  fields={{ id: String(product.id) }}
                  label="Tutup PO sekarang"
                  title="Tutup pre-order?"
                  description="PO akan ditutup sekarang dan tidak menerima pesanan baru."
                  confirmLabel="Tutup PO"
                  successMessage="Pre-order berhasil ditutup"
                  className={actionBtn}
                />
              )}
              <ConfirmAction
                action={removeProduct}
                fields={{ id: String(product.id) }}
                label="Arsipkan produk"
                title="Arsipkan produk?"
                description="Produk akan disembunyikan dari toko. Data pesanan lama tetap tersimpan."
                confirmLabel="Arsipkan"
                successMessage="Produk berhasil diarsipkan"
                danger
                className={actionBtnDanger}
              />
            </div>
          </AdminFormCard>
        </>
      )}
    </div>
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
    <div className="mb-2 grid grid-cols-2 gap-2 rounded-theme-sm border border-gray-100 p-3 sm:grid-cols-3">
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
