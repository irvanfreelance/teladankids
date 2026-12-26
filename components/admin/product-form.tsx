"use client";

import { useMemo, useState, useTransition } from "react";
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
import { AdminDataTable, type AdminRow } from "@/components/admin/data-table";
import { SafeImg } from "@/components/ui/safe-img";

type TabId = "info" | "pricing" | "images" | "variants" | "actions";

export function ProductForm({ categories, product }: { categories: Category[]; product?: ProductDetail | null }) {
  const [activeTab, setActiveTab] = useState<TabId>("info");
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

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "info", label: "Informasi" },
    { id: "pricing", label: "Harga & PO" },
    { id: "images", label: "Gambar", count: product?.images.length || undefined },
    { id: "variants", label: "Varian & Stok", count: product?.variants.length || undefined },
    ...(product ? [{ id: "actions" as const, label: "Tindakan" }] : []),
  ];

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = new FormData(e.currentTarget);
    const base = Number(form.get("price") || 0);
    const productCompare = form.get("compare") ? Number(form.get("compare")) : null;
    const productErr = validateComparePrice(base, productCompare);
    if (productErr) {
      e.preventDefault();
      setActiveTab("pricing");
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
        setActiveTab("variants");
        setError(`${err} (${colors[i]} / ${sizes[i]})`);
        return;
      }
    }
    setError("");
  }

  return (
    <form action={saveProduct} onSubmit={onSubmit} className="space-y-4">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div
        role="tablist"
        aria-label="Bagian produk"
        className="no-scrollbar flex gap-1 overflow-x-auto rounded-theme border border-gray-100 bg-white p-1 shadow-xs"
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-theme-sm px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${
                selected ? "bg-primary text-on-primary shadow-xs" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    selected ? "bg-white/20 text-on-primary" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <datalist id="color-presets">
        {COLOR_NAME_PRESETS.map((c) => (
          <option key={c.name} value={c.name} />
        ))}
      </datalist>

      <div className={activeTab === "info" ? "block" : "hidden"}>
        <FormCard title="Informasi produk">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Nama"><Input name="name" defaultValue={product?.name} required /></Field>
            <Field label="Slug"><Input name="slug" defaultValue={product?.slug} required /></Field>
            <Field label="Kategori">
              <Select name="categoryId" defaultValue={String(categories.find((c) => c.slug === product?.categorySlug)?.id ?? categories[0]?.id)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Status">
              <Select name="status" defaultValue={product?.status ?? "draft"}>
                <option value="draft">Draf</option>
                <option value="active">Tayang</option>
                <option value="archived">Arsip</option>
              </Select>
            </Field>
          </div>
          <Field label="Deskripsi singkat"><Input name="short" defaultValue={product?.shortDescription ?? ""} /></Field>
          <p className="mb-1 text-xs font-semibold text-gray-600">Deskripsi</p>
          <RichTextEditor name="html" defaultValue={product?.descriptionHtml ?? ""} />
          <label className="mt-3 flex gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={product?.isFeatured} /> Produk unggulan</label>
        </FormCard>
      </div>

      <div className={activeTab === "pricing" ? "space-y-4" : "hidden"}>
        <FormCard title="Harga">
          <div className="grid gap-3 md:grid-cols-3">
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
          </div>
        </FormCard>

        <FormCard title="Pre-order">
          <div className="grid gap-3 md:grid-cols-2">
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
          </div>
        </FormCard>
      </div>

      <div className={activeTab === "images" ? "block" : "hidden"}>
        <FormCard title="Gambar produk">
          {product?.images.length ? (
            <ul className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {product.images.map((img) => (
                <li key={img.id} className="overflow-hidden rounded-theme-sm border bg-white">
                  <SafeImg src={img.url} alt="" className="h-24 w-full object-cover" />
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
      </div>

      <div className={activeTab === "variants" ? "space-y-4" : "hidden"}>
        <FormCard title="Varian dan harga khusus">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-2 py-2">SKU</th>
                  <th className="px-2 py-2">Warna</th>
                  <th className="px-2 py-2">Ukuran</th>
                  <th className="w-24 px-2 py-2">Stok</th>
                  <th className="w-36 px-2 py-2">Harga khusus</th>
                  <th className="w-44 px-2 py-2">Harga coret khusus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {initialVariants.map((v, i) => (
                  <VariantTableRow key={v.id || i} variant={v} basePrice={selling} productCompare={compareNum} />
                ))}
                <VariantTableRow
                  variant={{ id: 0, sku: "", color: "", size: "", priceOverride: null, compareAtPriceOverride: null, available: 0 }}
                  basePrice={selling}
                  productCompare={compareNum}
                  isNew
                />
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Ketik warna untuk memilih dari preset, lalu klik Simpan di bawah untuk menyimpan perubahan varian.
          </p>
        </FormCard>

        {product && product.variants.length > 0 && <StockInlineTable variants={product.variants} />}
      </div>

      {product && (
        <div className={activeTab === "actions" ? "block" : "hidden"}>
          <FormCard title="Tindakan lain">
            <div className="flex flex-wrap gap-2">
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
        </div>
      )}

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div className="flex flex-wrap items-center gap-3 rounded-theme border border-gray-100 bg-white px-4 py-3 shadow-xs">
        <Button type="submit">Simpan</Button>
        <Link href="/admin/produk" className="text-sm font-semibold text-gray-600">Batal</Link>
      </div>
    </form>
  );
}

function VariantTableRow({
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
    <tr className={isNew ? "bg-gray-50/60" : ""}>
      <td className="px-2 py-2">
        <input type="hidden" name="variantId" value={variant.id || ""} />
        <Input name="sku" placeholder={isNew ? "SKU baru" : "SKU"} defaultValue={variant.sku} className="py-1.5 text-xs" />
      </td>
      <td className="px-2 py-2">
        <Input name="color" list="color-presets" placeholder="Warna" value={color} onChange={(e) => setColor(e.target.value)} className="py-1.5 text-xs" />
      </td>
      <td className="px-2 py-2">
        <Input name="size" placeholder="Ukuran" defaultValue={variant.size} className="py-1.5 text-xs" />
      </td>
      <td className="px-2 py-2">
        <Input name="stock" type="number" placeholder="Stok" defaultValue={variant.available} className="py-1.5 text-xs" />
      </td>
      <td className="px-2 py-2">
        <Input name="priceOverride" type="number" placeholder="Harga khusus" value={override} onChange={(e) => setOverride(e.target.value)} className="py-1.5 text-xs" />
      </td>
      <td className="px-2 py-2">
        <div className="flex items-center gap-1.5">
          <Input name="compareAtPriceOverride" type="number" placeholder="Harga coret" value={compare} onChange={(e) => setCompare(e.target.value)} className="py-1.5 text-xs" />
          {preview && <span className="shrink-0 text-[11px] font-bold text-secondary">{preview}</span>}
        </div>
      </td>
    </tr>
  );
}

function StockInlineTable({ variants }: { variants: ProductDetail["variants"] }) {
  const rows: AdminRow[] = variants.map((v) => ({
    id: v.id,
    searchText: `${v.sku} ${v.color} ${v.size}`,
    cells: {
      varian: (
        <div>
          <p className="font-semibold text-gray-900">{v.color} / {v.size}</p>
          <p className="font-mono text-xs text-gray-500">{v.sku}</p>
        </div>
      ),
      aksi: <StockInlineEditor variant={v} />,
    },
  }));

  return (
    <AdminDataTable
      title="Sesuaikan stok cepat"
      description="Ubah stok per varian langsung dari tabel tanpa menyimpan ulang seluruh form produk."
      searchPlaceholder="Cari SKU, warna, atau ukuran..."
      columns={[
        { key: "varian", header: "Varian" },
        { key: "aksi", header: "Stok & alasan", align: "right" },
      ]}
      rows={rows}
    />
  );
}

function StockInlineEditor({ variant }: { variant: ProductDetail["variants"][number] }) {
  const [stock, setStock] = useState(String(variant.available));
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setStatus(null);
    const fd = new FormData();
    fd.set("variantId", String(variant.id));
    fd.set("stock", stock);
    fd.set("note", note || "Penyesuaian admin");
    startTransition(async () => {
      try {
        await adjustVariantStock(fd);
        setNote("");
        setStatus({ ok: true, text: "Tersimpan" });
      } catch (err) {
        setStatus({ ok: false, text: err instanceof Error ? err.message : "Gagal menyimpan" });
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Input
        type="number"
        value={stock}
        onChange={(e) => setStock(e.target.value)}
        className="w-20 py-1.5 text-xs"
        aria-label={`Stok ${variant.color} ${variant.size}`}
      />
      <Input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Alasan"
        className="w-36 py-1.5 text-xs"
        aria-label={`Alasan ${variant.color} ${variant.size}`}
      />
      <Button type="button" variant="outline" onClick={save} disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Menyimpan..." : "Simpan"}
      </Button>
      {status ? (
        <span className={`text-xs font-semibold ${status.ok ? "text-emerald-700" : "text-red-600"}`}>
          {status.text}
        </span>
      ) : null}
    </div>
  );
}
