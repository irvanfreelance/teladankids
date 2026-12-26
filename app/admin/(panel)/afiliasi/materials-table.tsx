"use client";

import { AdminDataTable } from "@/components/admin/data-table";
import type { Material } from "@/server/queries/materials";

export function MaterialsTable({ rows }: { rows: Material[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari judul materi..."
      searchText={(r) => `${r.title} ${r.materialType} ${r.fileUrl}`}
      emptyTitle="Belum ada materi promosi"
      emptyHint="Tambahkan materi agar affiliate bisa mengunduh."
      columns={[
        { header: "Judul", cell: (r) => <span className="font-semibold text-gray-900">{r.title}</span> },
        { header: "Jenis", cell: (r) => r.materialType },
        { header: "Unduhan", cell: (r) => r.downloadCount },
        {
          header: "Berkas",
          cell: (r) => (
            <a href={r.fileUrl} className="text-xs font-semibold text-primary hover:underline" target="_blank" rel="noreferrer">
              Buka
            </a>
          ),
        },
      ]}
    />
  );
}
