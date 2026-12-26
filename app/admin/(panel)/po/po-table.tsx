"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnPrimary } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { closePo, startProduction } from "@/server/admin/actions";
import { fmtDateOnly, fmtDateTime } from "@/lib/format";

export type PoTableRow = {
  id: number;
  name: string;
  closeAt: string;
  estShip: string | null;
  quota: number | null;
  ordered: number;
  open: boolean;
  matrix: { label: string; qty: number }[];
};

export function PoTable({ rows }: { rows: PoTableRow[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nama produk PO..."
      searchText={(r) => `${r.name} ${r.matrix.map((m) => m.label).join(" ")}`}
      emptyTitle="Belum ada produk pre-order"
      emptyHint="Produk dengan jenis penjualan pre-order akan muncul di sini."
      columns={[
        {
          header: "Produk",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.name}</p>
              <p className="text-xs text-gray-500">
                {r.matrix.length ? r.matrix.map((m) => `${m.label}: ${m.qty}`).join(" · ") : "Belum ada pesanan"}
              </p>
            </div>
          ),
        },
        { header: "Tutup", cell: (r) => <span className="whitespace-nowrap text-xs">{fmtDateTime(r.closeAt)}</span> },
        { header: "Kirim", cell: (r) => <span className="whitespace-nowrap">{fmtDateOnly(r.estShip)}</span> },
        { header: "Kuota", cell: (r) => `${r.ordered}/${r.quota ?? "∞"}` },
        {
          header: "Status",
          cell: (r) => <StatusPill tone={r.open ? "green" : "amber"}>{r.open ? "Dibuka" : "Ditutup"}</StatusPill>,
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/produk/${r.id}`} className={actionBtn}>Lihat produk</Link>
              {r.open ? (
                <ConfirmAction
                  action={closePo}
                  fields={{ id: String(r.id) }}
                  label="Tutup PO"
                  title="Tutup pre-order?"
                  description={`PO ${r.name} akan ditutup sekarang.`}
                  confirmLabel="Tutup PO"
                  successMessage="Pre-order berhasil ditutup"
                  className={actionBtn}
                />
              ) : (
                <ConfirmAction
                  action={startProduction}
                  fields={{ id: String(r.id) }}
                  label="Mulai produksi"
                  title="Mulai produksi?"
                  description={`Pesanan lunas untuk ${r.name} akan dipindah ke status dikemas.`}
                  confirmLabel="Mulai produksi"
                  successMessage="Produksi pre-order dimulai"
                  className={actionBtnPrimary}
                />
              )}
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
