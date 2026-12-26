"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { removeProduct } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { SafeImg } from "@/components/ui/safe-img";

export type ProdukTableRow = {
  id: number;
  name: string;
  category: string;
  status: string;
  saleType: string;
  price: number;
  comparePrice: number | null;
  discountPercent: number;
  promoLabel: string | null;
  imageUrl: string | null;
};

export function ProdukTable({ rows }: { rows: ProdukTableRow[] }) {
  return (
    <AdminDataTable
      title="Produk"
      createHref="/admin/produk/baru"
      createLabel="+ Tambah Produk"
      searchPlaceholder="Cari nama, kategori, atau status..."
      headerActions={
        <Link href="/admin/produk/import" className="rounded-theme-sm border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Import Excel Produk
        </Link>
      }
      emptyMessage="Belum ada produk."
      columns={[
        { key: "produk", header: "Produk" },
        { key: "harga", header: "Harga" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows.map((p) => ({
        id: p.id,
        searchText: `${p.name} ${p.category} ${p.status} ${p.saleType}`,
        cells: {
          produk: (
            <div className="flex items-center gap-2">
              <SafeImg src={p.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
              <div>
                <p className="font-semibold text-gray-900">{p.name}</p>
                <p className="text-xs text-gray-500">{p.category}{p.saleType === "preorder" ? " · PO" : ""}</p>
              </div>
            </div>
          ),
          harga: (
            <div className="flex flex-wrap items-baseline gap-2">
              <b className="text-secondary">{rp(p.price)}</b>
              {p.comparePrice && p.comparePrice > p.price ? <s className="text-xs text-gray-400">{rp(p.comparePrice)}</s> : null}
              {p.discountPercent > 0 ? <span className="text-xs font-bold text-secondary">-{p.discountPercent}%</span> : null}
              {p.promoLabel ? <span className="rounded bg-primary-soft px-1.5 text-xs font-bold text-primary">{p.promoLabel}</span> : null}
            </div>
          ),
          status: <StatusPill tone={p.status === "active" ? "green" : p.status === "archived" ? "gray" : "amber"}>{p.status === "active" ? "Tayang" : p.status === "archived" ? "Arsip" : "Draf"}</StatusPill>,
          aksi: (
            <div className="flex justify-end gap-3">
              <Link href={`/admin/produk/${p.id}`} className="text-xs font-semibold text-primary">Edit</Link>
              <ConfirmFormButton
                action={removeProduct}
                fields={{ id: p.id }}
                label="Arsipkan"
                title="Arsipkan produk?"
                description={`Produk "${p.name}" akan diarsipkan.`}
                successMessage="Produk berhasil diarsipkan."
                danger
              />
            </div>
          ),
        },
      }))}
    />
  );
}
