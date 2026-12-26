"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { closePo, startProduction } from "@/server/admin/actions";

export type PoTableRow = {
  id: number;
  name: string;
  open: boolean;
  closeAt: string;
  estShip: string | null;
  ordered: number;
  quota: number | null;
  matrix: string;
};

export function PoTable({ rows }: { rows: PoTableRow[] }) {
  return (
    <AdminDataTable
      title="Rekap Pre-Order"
      searchPlaceholder="Cari nama produk PO..."
      emptyMessage="Belum ada produk pre-order."
      columns={[
        { key: "produk", header: "Produk" },
        { key: "kuota", header: "Pesanan" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows.map((p) => ({
        id: p.id,
        searchText: `${p.name} ${p.matrix}`,
        cells: {
          produk: <div><p className="font-semibold">{p.name}</p><p className="text-xs text-gray-500">{p.matrix || "Belum ada pesanan"}</p></div>,
          kuota: `${p.ordered}/${p.quota ?? "∞"}`,
          status: <StatusPill tone={p.open ? "green" : "gray"}>{p.open ? "Dibuka" : "Ditutup"}</StatusPill>,
          aksi: (
            <div className="flex justify-end gap-3">
              <Link href={`/admin/produk/${p.id}`} className="text-xs font-semibold text-primary">Lihat produk</Link>
              {p.open ? (
                <ConfirmFormButton action={closePo} fields={{ id: p.id }} label="Tutup PO" title="Tutup PO?" description={`PO "${p.name}" akan ditutup sekarang.`} successMessage="Pre-order berhasil ditutup." danger />
              ) : (
                <ConfirmFormButton action={startProduction} fields={{ id: p.id }} label="Mulai produksi" title="Mulai produksi?" description={`Pesanan PO "${p.name}" akan ditandai mulai dikemas.`} successMessage="Produksi pre-order dimulai." />
              )}
            </div>
          ),
        },
      }))}
    />
  );
}
