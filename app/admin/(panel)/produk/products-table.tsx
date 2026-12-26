"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { removeProduct } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";

export type ProductTableRow = {
  id: number;
  name: string;
  slug: string;
  category: string;
  status: string;
  saleType: string;
  poCloseAt: string | null;
  poQuota: number | null;
  poOrdered: number;
  price: number;
  comparePrice: number | null;
  discountPercent: number;
  promoLabel: string | null;
};

export function ProductsTable({ rows }: { rows: ProductTableRow[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nama, slug, atau kategori..."
      searchText={(r) => `${r.name} ${r.slug} ${r.category} ${r.status}`}
      emptyTitle="Belum ada produk"
      emptyHint="Tambahkan produk pertama untuk mulai berjualan."
      columns={[
        {
          header: "Produk",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.name}</p>
              <p className="text-xs text-gray-500">{r.slug}</p>
            </div>
          ),
        },
        { header: "Kategori", cell: (r) => r.category },
        {
          header: "Harga",
          cell: (r) => (
            <div className="flex flex-wrap items-baseline gap-2">
              <b className="text-secondary">{rp(r.price)}</b>
              {r.comparePrice && r.comparePrice > r.price && (
                <>
                  <s className="text-xs text-gray-400">{rp(r.comparePrice)}</s>
                  <span className="rounded bg-secondary-soft px-1.5 text-xs font-bold text-secondary">-{r.discountPercent}%</span>
                </>
              )}
              {r.promoLabel && (
                <span className="rounded bg-primary-soft px-1.5 text-xs font-bold text-primary">{r.promoLabel}</span>
              )}
            </div>
          ),
        },
        {
          header: "Status",
          cell: (r) => (
            <div className="space-y-1">
              <StatusPill tone={r.status === "active" ? "green" : r.status === "archived" ? "gray" : "amber"}>
                {r.status === "active" ? "Tayang" : r.status === "archived" ? "Arsip" : "Draf"}
              </StatusPill>
              {r.saleType === "preorder" && (
                <p className="text-xs text-gray-500">PO tutup {fmtDateTime(r.poCloseAt)} · {r.poOrdered}/{r.poQuota ?? "∞"}</p>
              )}
            </div>
          ),
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/produk/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={removeProduct}
                fields={{ id: String(r.id) }}
                label="Arsipkan"
                title="Arsipkan produk?"
                description={`"${r.name}" akan disembunyikan dari toko.`}
                confirmLabel="Arsipkan"
                successMessage="Produk berhasil diarsipkan"
                danger
                className={actionBtnDanger}
              />
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
