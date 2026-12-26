"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { SafeImg } from "@/components/ui/safe-img";
import { removeBanner, toggleBanner } from "@/server/admin/actions";
import type { Banner } from "@/server/queries/banners";

export function BannersTable({ rows }: { rows: Banner[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari judul atau tautan banner..."
      searchText={(r) => `${r.title} ${r.subtitle ?? ""} ${r.linkUrl ?? ""}`}
      emptyTitle="Belum ada banner"
      emptyHint="Tambahkan banner untuk ditampilkan di beranda."
      columns={[
        {
          header: "Pratinjau",
          cell: (r) => <SafeImg src={r.imageUrl} alt={r.title} className="h-12 w-20 rounded object-cover" />,
        },
        {
          header: "Banner",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.title}</p>
              {r.subtitle && <p className="text-xs text-gray-500">{r.subtitle}</p>}
            </div>
          ),
        },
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
              <Link href={`/admin/banner/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={toggleBanner}
                fields={{ id: String(r.id), active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan banner?" : "Aktifkan banner?"}
                description={`Banner ${r.title} akan ${r.isActive ? "disembunyikan" : "ditampilkan"}.`}
                successMessage={r.isActive ? "Banner dinonaktifkan" : "Banner diaktifkan"}
                className={actionBtn}
              />
              <ConfirmAction
                action={removeBanner}
                fields={{ id: String(r.id) }}
                label="Hapus"
                title="Hapus banner?"
                description={`Banner ${r.title} akan dihapus permanen.`}
                confirmLabel="Hapus"
                successMessage="Banner berhasil dihapus"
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
