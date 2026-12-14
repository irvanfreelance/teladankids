import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveProduct, removeProduct, removeImage, closePo, adjustVariantStock } from "@/server/admin/actions";
import type { Category } from "@/server/queries/categories";
import type { ProductDetail } from "@/server/queries/products";

export function ProductForm({ categories, product }: { categories: Category[]; product?: ProductDetail | null }) {
  return (
    <>
    <form action={saveProduct} className="max-w-2xl space-y-1">
      {product && <input type="hidden" name="id" value={product.id} />}
      <Field label="Nama"><Input name="name" defaultValue={product?.name} required /></Field>
      <Field label="Slug"><Input name="slug" defaultValue={product?.slug} required /></Field>
      <Field label="Kategori">
        <Select name="categoryId" defaultValue={String(categories.find((c) => c.slug === product?.categorySlug)?.id ?? categories[0]?.id)}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Harga"><Input name="price" type="number" defaultValue={product?.basePrice} required /></Field>
      <Field label="Harga coret"><Input name="compare" type="number" defaultValue={product?.comparePrice ?? ""} /></Field>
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
      {(product?.variants.length ? product.variants : [{ id: 0, sku: "", color: "", size: "", price: 0, available: 0 }]).map((v, i) => (
        <div key={v.id || i} className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <input type="hidden" name="variantId" value={v.id || ""} />
          <Input name="sku" placeholder="SKU" defaultValue={v.sku} />
          <Input name="color" placeholder="Warna" defaultValue={v.color} />
          <Input name="size" placeholder="Ukuran" defaultValue={v.size} />
          <Input name="stock" type="number" placeholder="Stok" defaultValue={"available" in v ? v.available : 0} />
          <Input name="priceOverride" type="number" placeholder="Harga khusus" />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <input type="hidden" name="variantId" value="" />
        <Input name="sku" placeholder="SKU baru" />
        <Input name="color" placeholder="Warna" />
        <Input name="size" placeholder="Ukuran" />
        <Input name="stock" type="number" placeholder="Stok" />
        <Input name="priceOverride" type="number" placeholder="Harga khusus" />
      </div>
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
