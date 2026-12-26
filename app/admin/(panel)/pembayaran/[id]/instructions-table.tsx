"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
import { removeInstruction } from "@/server/admin/actions";
import type { PayInstruction } from "@/server/queries/payment-methods";

export function InstructionsTable({ methodId, rows }: { methodId: number; rows: PayInstruction[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari judul langkah..."
      searchText={(r) => `${r.title} ${r.content}`}
      emptyTitle="Belum ada langkah instruksi"
      emptyHint="Tambahkan langkah pembayaran untuk metode ini."
      toolbar={
        <Link
          href={`/admin/pembayaran/${methodId}/langkah/baru`}
          className="rounded-theme-sm bg-primary px-3 py-1.5 text-sm font-bold text-on-primary"
        >
          + Tambah langkah
        </Link>
      }
      columns={[
        { header: "Judul", cell: (r) => <span className="font-semibold text-gray-900">{r.title}</span> },
        { header: "Urutan", cell: (r) => r.sortOrder },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/pembayaran/${methodId}/langkah/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={removeInstruction}
                fields={{ id: String(r.id) }}
                label="Hapus"
                title="Hapus langkah instruksi?"
                description={`Langkah "${r.title}" akan dihapus.`}
                confirmLabel="Hapus"
                successMessage="Langkah berhasil dihapus"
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
