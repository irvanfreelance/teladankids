"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { togglePaymentMethod } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import type { PayMethod } from "@/server/queries/payment-methods";

export function PaymentMethodsTable({ rows }: { rows: PayMethod[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nama atau kode metode..."
      searchText={(r) => `${r.name} ${r.code} ${r.type}`}
      emptyTitle="Belum ada metode pembayaran"
      emptyHint="Metode pembayaran akan muncul setelah katalog di-seed."
      columns={[
        {
          header: "Metode",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.name}</p>
              <p className="text-xs uppercase text-gray-500">{r.code} · {r.type}</p>
            </div>
          ),
        },
        { header: "Biaya", cell: (r) => `${rp(r.adminFeeFlat)} + ${r.adminFeePct}%` },
        { header: "Langkah", cell: (r) => `${r.instructions.length} instruksi` },
        { header: "Urutan", cell: (r) => r.sortOrder },
        {
          header: "Status",
          cell: (r) => <StatusPill tone={r.isActive ? "green" : "gray"}>{r.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/pembayaran/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={togglePaymentMethod}
                fields={{ id: String(r.id), active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan metode?" : "Aktifkan metode?"}
                description={`Metode ${r.name} akan ${r.isActive ? "disembunyikan dari checkout" : "ditampilkan di checkout"}.`}
                successMessage={r.isActive ? "Metode dinonaktifkan" : "Metode diaktifkan"}
                className={actionBtn}
              />
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
