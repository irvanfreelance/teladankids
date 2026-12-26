"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { SortableAdminList } from "@/components/admin/sortable-list";
import { removeBanner, reorderBannersAction } from "@/server/admin/actions";
import { SafeImg } from "@/components/ui/safe-img";

export type BannerTableRow = {
  id: number;
  title: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
};

const BANNER_TABS = ["daftar", "urutan"] as const;

export function BannerAdmin({ rows, tab }: { rows: BannerTableRow[]; tab: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900">Banner</h1>
      <AdminTabs
        ariaLabel="Bagian banner"
        activeId={tab}
        defaultTabId={BANNER_TABS[0]}
        tabs={[
          {
            id: "daftar",
            label: "Daftar banner",
            count: rows.length,
            content: (
              <AdminDataTable
                title="Banner"
                createHref="/admin/banner/baru"
                createLabel="+ Tambah Banner"
                searchPlaceholder="Cari judul banner..."
                emptyMessage="Belum ada banner."
                columns={[
                  { key: "gambar", header: "Gambar" },
                  { key: "judul", header: "Judul" },
                  { key: "urutan", header: "Urutan" },
                  { key: "status", header: "Status" },
                  { key: "aksi", header: "Aksi", align: "right" },
                ]}
                rows={rows.map((b) => ({
                  id: b.id,
                  searchText: b.title,
                  cells: {
                    gambar: <SafeImg src={b.imageUrl} alt={b.title} className="h-10 w-16 rounded object-cover" />,
                    judul: <p className="font-semibold">{b.title}</p>,
                    urutan: b.sortOrder,
                    status: <StatusPill tone={b.isActive ? "green" : "gray"}>{b.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
                    aksi: (
                      <div className="flex justify-end gap-3">
                        <Link href={`/admin/banner/${b.id}`} className="text-xs font-semibold text-primary">Edit</Link>
                        <ConfirmFormButton action={removeBanner} fields={{ id: b.id }} label="Hapus" title="Hapus banner?" description={`Banner "${b.title}" akan dihapus.`} successMessage="Banner berhasil dihapus." danger />
                      </div>
                    ),
                  },
                }))}
              />
            ),
          },
          {
            id: "urutan",
            label: "Urutan beranda",
            count: rows.length,
            content: (
              <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                <h2 className="mb-2 font-bold">Urutan banner beranda</h2>
                <SortableAdminList items={rows.map((b) => ({ id: b.id, label: b.title }))} persist={reorderBannersAction} />
              </section>
            ),
          },
        ]}
      />
    </div>
  );
}
