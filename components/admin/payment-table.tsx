"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { SortableAdminList } from "@/components/admin/sortable-list";
import { reorderPaymentsAction, togglePaymentMethod } from "@/server/admin/actions";
import { SafeImg } from "@/components/ui/safe-img";

export type PaymentTableRow = {
  id: number;
  code: string;
  name: string;
  type: string;
  logoUrl: string | null;
  isActive: boolean;
  sortOrder: number;
};

export function PaymentAdmin({ rows }: { rows: PaymentTableRow[] }) {
  return (
    <div className="space-y-4">
      <AdminDataTable
        title="Pembayaran"
        searchPlaceholder="Cari nama atau kode metode..."
        emptyMessage="Belum ada metode pembayaran."
        columns={[
          { key: "metode", header: "Metode" },
          { key: "tipe", header: "Tipe" },
          { key: "status", header: "Status" },
          { key: "aksi", header: "Aksi", align: "right" },
        ]}
        rows={rows.map((m) => ({
          id: m.id,
          searchText: `${m.name} ${m.code} ${m.type}`,
          cells: {
            metode: (
              <div className="flex items-center gap-2">
                {m.logoUrl ? <SafeImg src={m.logoUrl} alt="" className="h-8 w-8 object-contain" /> : null}
                <div><p className="font-semibold">{m.name}</p><p className="text-xs text-gray-500">{m.code}</p></div>
              </div>
            ),
            tipe: m.type,
            status: <StatusPill tone={m.isActive ? "green" : "gray"}>{m.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
            aksi: (
              <div className="flex justify-end gap-3">
                <Link href={`/admin/pembayaran/${m.id}`} className="text-xs font-semibold text-primary">Edit</Link>
                <ConfirmFormButton
                  action={togglePaymentMethod}
                  fields={{ id: m.id, active: m.isActive ? "0" : "1" }}
                  label={m.isActive ? "Nonaktifkan" : "Aktifkan"}
                  title="Ubah status metode?"
                  description={`Metode ${m.name} akan ${m.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                  successMessage="Status metode pembayaran diperbarui."
                />
              </div>
            ),
          },
        }))}
      />
      <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <h2 className="mb-2 font-bold">Urutan metode di halaman bayar</h2>
        <SortableAdminList items={rows.map((m) => ({ id: m.id, label: m.name }))} persist={reorderPaymentsAction} />
      </section>
    </div>
  );
}
