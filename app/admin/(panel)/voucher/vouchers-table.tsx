"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { disableVoucher, toggleVoucher } from "@/server/admin/actions";
import { fmtDateTime } from "@/lib/format";
import { rp } from "@/lib/money";
import type { Voucher } from "@/server/queries/vouchers";

export function VouchersTable({ rows }: { rows: Voucher[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari kode atau nama voucher..."
      searchText={(r) => `${r.code} ${r.name} ${r.discountType}`}
      emptyTitle="Belum ada voucher"
      emptyHint="Buat voucher pertama untuk pelanggan."
      columns={[
        {
          header: "Voucher",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.code}</p>
              <p className="text-xs text-gray-500">{r.name}</p>
            </div>
          ),
        },
        {
          header: "Diskon",
          cell: (r) =>
            r.discountType === "free_shipping"
              ? `Gratis ongkir${r.discountValue ? ` · plafon ${rp(r.discountValue)}` : ""}`
              : r.discountType === "percent"
                ? `${r.discountValue}%`
                : rp(r.discountValue),
        },
        { header: "Kuota", cell: (r) => `${r.quotaUsed}/${r.quotaTotal ?? "∞"}` },
        {
          header: "Jadwal",
          cell: (r) => (
            <p className="whitespace-nowrap text-xs text-gray-600">
              {fmtDateTime(r.startsAt)} – {fmtDateTime(r.endsAt)}
            </p>
          ),
        },
        {
          header: "Status",
          cell: (r) => <StatusPill tone={r.isActive ? "green" : "gray"}>{r.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/voucher/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={toggleVoucher}
                fields={{ id: String(r.id), active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan voucher?" : "Aktifkan voucher?"}
                description={`Voucher ${r.code} akan ${r.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                confirmLabel={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                successMessage={r.isActive ? "Voucher dinonaktifkan" : "Voucher diaktifkan"}
                className={actionBtn}
              />
              <ConfirmAction
                action={disableVoucher}
                fields={{ id: String(r.id) }}
                label="Hapus"
                title="Hapus voucher?"
                description={`Voucher ${r.code} akan dihapus dari daftar.`}
                confirmLabel="Hapus"
                successMessage="Voucher berhasil dihapus"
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
