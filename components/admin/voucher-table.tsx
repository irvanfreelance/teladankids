"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { disableVoucher, toggleVoucher } from "@/server/admin/actions";
import { fmtDateTime } from "@/lib/format";

export type VoucherTableRow = {
  id: number;
  code: string;
  name: string;
  discountType: string;
  discountValue: number;
  quotaUsed: number;
  quotaTotal: number | null;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

export function VoucherTable({ rows }: { rows: VoucherTableRow[] }) {
  return (
    <AdminDataTable
      title="Voucher"
      createHref="/admin/voucher/baru"
      createLabel="+ Tambah Voucher"
      searchPlaceholder="Cari kode atau nama voucher..."
      emptyMessage="Belum ada voucher."
      columns={[
        { key: "kode", header: "Kode" },
        { key: "nilai", header: "Nilai" },
        { key: "jadwal", header: "Jadwal" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows.map((v) => ({
        id: v.id,
        searchText: `${v.code} ${v.name} ${v.discountType}`,
        cells: {
          kode: <div><p className="font-semibold">{v.code}</p><p className="text-xs text-gray-500">{v.name}</p></div>,
          nilai: v.discountType === "percent" ? `${v.discountValue}%` : v.discountType === "free_shipping" ? "Gratis ongkir" : `Rp${v.discountValue.toLocaleString("id-ID")}`,
          jadwal: <span className="text-xs text-gray-500">{fmtDateTime(v.startsAt)} – {fmtDateTime(v.endsAt)}</span>,
          status: <StatusPill tone={v.isActive ? "green" : "gray"}>{v.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
          aksi: (
            <div className="flex justify-end gap-3">
              <Link href={`/admin/voucher/${v.id}`} className="text-xs font-semibold text-primary">Edit</Link>
              <ConfirmFormButton
                action={toggleVoucher}
                fields={{ id: v.id, active: v.isActive ? "0" : "1" }}
                label={v.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={v.isActive ? "Nonaktifkan voucher?" : "Aktifkan voucher?"}
                description={`Voucher ${v.code} akan ${v.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                successMessage={v.isActive ? "Voucher dinonaktifkan." : "Voucher diaktifkan."}
              />
              <ConfirmFormButton
                action={disableVoucher}
                fields={{ id: v.id }}
                label="Hapus"
                title="Hapus voucher?"
                description={`Voucher ${v.code} akan dihapus.`}
                successMessage="Voucher berhasil dihapus."
                danger
              />
            </div>
          ),
        },
      }))}
    />
  );
}
