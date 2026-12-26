"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { removePricePromo, togglePricePromo } from "@/server/admin/actions";

export type PromoTableRow = {
  id: number;
  name: string;
  badgeLabel: string | null;
  discountLabel: string;
  target: string;
  isActive: boolean;
  statusLabel: string;
  statusTone: "green" | "amber" | "gray" | "blue";
};

export function PromoTable({ rows }: { rows: PromoTableRow[] }) {
  return (
    <AdminDataTable
      title="Promo Harga"
      createHref="/admin/promo-harga/baru"
      createLabel="+ Tambah Promo"
      searchPlaceholder="Cari nama promo..."
      emptyMessage="Belum ada promo harga."
      columns={[
        { key: "nama", header: "Promo" },
        { key: "diskon", header: "Diskon" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows.map((p) => ({
        id: p.id,
        searchText: `${p.name} ${p.badgeLabel ?? ""} ${p.target}`,
        cells: {
          nama: <div><p className="font-semibold">{p.name}</p><p className="text-xs text-gray-500">{p.target}{p.badgeLabel ? ` · ${p.badgeLabel}` : ""}</p></div>,
          diskon: p.discountLabel,
          status: <StatusPill tone={p.statusTone}>{p.statusLabel}</StatusPill>,
          aksi: (
            <div className="flex justify-end gap-3">
              <Link href={`/admin/promo-harga/${p.id}`} className="text-xs font-semibold text-primary">Edit</Link>
              <ConfirmFormButton action={togglePricePromo} fields={{ id: p.id, active: p.isActive ? "0" : "1" }} label={p.isActive ? "Nonaktifkan" : "Aktifkan"} title="Ubah status promo?" description={`Promo "${p.name}" akan diubah statusnya.`} successMessage="Status promo diperbarui." />
              <ConfirmFormButton action={removePricePromo} fields={{ id: p.id }} label="Hapus" title="Hapus promo?" description={`Promo "${p.name}" akan dihapus.`} successMessage="Promo berhasil dihapus." danger />
            </div>
          ),
        },
      }))}
    />
  );
}
