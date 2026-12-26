"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { removeFreeShippingRule, toggleFreeShippingRule } from "@/server/admin/actions";
import { rp } from "@/lib/money";

export type FreeShippingTableRow = {
  id: number;
  name: string;
  minPurchase: number;
  maxSubsidy: number | null;
  isActive: boolean;
  statusLabel: string;
  statusTone: "green" | "amber" | "gray" | "blue";
};

export function FreeShippingTable({ rows }: { rows: FreeShippingTableRow[] }) {
  return (
    <AdminDataTable
      title="Gratis Ongkir"
      description="Aturan di halaman ini menjadi sumber utama subsidi ongkir."
      createHref="/admin/gratis-ongkir/baru"
      createLabel="+ Tambah Aturan"
      searchPlaceholder="Cari nama aturan..."
      emptyMessage="Belum ada aturan gratis ongkir."
      columns={[
        { key: "nama", header: "Nama" },
        { key: "syarat", header: "Syarat" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows.map((r) => ({
        id: r.id,
        searchText: `${r.name} ${r.statusLabel}`,
        cells: {
          nama: <p className="font-semibold">{r.name}</p>,
          syarat: <span className="text-xs text-gray-600">Min. {rp(r.minPurchase)} · Plafon {r.maxSubsidy == null ? "penuh" : rp(r.maxSubsidy)}</span>,
          status: <StatusPill tone={r.statusTone}>{r.statusLabel}</StatusPill>,
          aksi: (
            <div className="flex justify-end gap-3">
              <Link href={`/admin/gratis-ongkir/${r.id}`} className="text-xs font-semibold text-primary">Edit</Link>
              <ConfirmFormButton
                action={toggleFreeShippingRule}
                fields={{ id: r.id, active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan aturan?" : "Aktifkan aturan?"}
                description={`Aturan "${r.name}" akan diubah statusnya.`}
                successMessage="Status aturan diperbarui."
              />
              <ConfirmFormButton
                action={removeFreeShippingRule}
                fields={{ id: r.id }}
                label="Hapus"
                title="Hapus aturan?"
                description={`Aturan "${r.name}" akan dihapus.`}
                successMessage="Aturan berhasil dihapus."
                danger
              />
            </div>
          ),
        },
      }))}
    />
  );
}
