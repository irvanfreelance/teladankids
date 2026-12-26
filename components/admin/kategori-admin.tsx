"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { SortableAdminList } from "@/components/admin/sortable-list";
import { reorderCategoriesAction } from "@/server/admin/actions";
import { SafeImg } from "@/components/ui/safe-img";

export type CategoryTableRow = {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  isActive: boolean;
};

const KATEGORI_TABS = ["daftar", "urutan"] as const;

export function KategoriAdmin({ rows, tab }: { rows: CategoryTableRow[]; tab: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900">Kategori</h1>
      <AdminTabs
        ariaLabel="Bagian kategori"
        activeId={tab}
        defaultTabId={KATEGORI_TABS[0]}
        tabs={[
          {
            id: "daftar",
            label: "Daftar kategori",
            count: rows.length,
            content: (
              <AdminDataTable
                title="Kategori"
                createHref="/admin/kategori/baru"
                createLabel="+ Tambah Kategori"
                searchPlaceholder="Cari nama atau slug..."
                emptyMessage="Belum ada kategori."
                columns={[
                  { key: "nama", header: "Kategori" },
                  { key: "status", header: "Status" },
                  { key: "aksi", header: "Aksi", align: "right" },
                ]}
                rows={rows.map((c) => ({
                  id: c.id,
                  searchText: `${c.name} ${c.slug}`,
                  cells: {
                    nama: (
                      <div className="flex items-center gap-2">
                        {c.imageUrl ? <SafeImg src={c.imageUrl} alt="" className="h-8 w-8 rounded object-cover" /> : null}
                        <div><p className="font-semibold">{c.name}</p><p className="text-xs text-gray-500">{c.slug}</p></div>
                      </div>
                    ),
                    status: <StatusPill tone={c.isActive ? "green" : "gray"}>{c.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
                    aksi: <Link href={`/admin/kategori/${c.id}`} className="text-xs font-semibold text-primary">Edit</Link>,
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
                <h2 className="mb-2 font-bold">Urutan kategori di beranda</h2>
                <SortableAdminList items={rows.map((c) => ({ id: c.id, label: c.name }))} persist={reorderCategoriesAction} />
              </section>
            ),
          },
        ]}
      />
    </div>
  );
}
