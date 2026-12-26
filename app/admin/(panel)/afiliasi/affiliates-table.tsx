"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, actionBtn } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import type { Affiliate } from "@/server/queries/affiliates";

const STATUS_LABEL: Record<string, string> = {
  pending: "Menunggu",
  active: "Aktif",
  suspended: "Ditangguhkan",
};

export function AffiliatesTable({ rows }: { rows: Affiliate[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nama, email, atau slug..."
      searchText={(r) => `${r.name} ${r.email} ${r.refSlug} ${r.phone ?? ""} ${r.status}`}
      emptyTitle="Belum ada affiliate"
      emptyHint="Pendaftar affiliate akan muncul di sini."
      columns={[
        {
          header: "Affiliate",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.name}</p>
              <p className="text-xs text-gray-500">{r.email}</p>
            </div>
          ),
        },
        { header: "Slug", cell: (r) => r.refSlug },
        { header: "Telepon", cell: (r) => r.phone ?? "-" },
        {
          header: "Status",
          cell: (r) => (
            <StatusPill tone={r.status === "active" ? "green" : r.status === "pending" ? "amber" : "red"}>
              {STATUS_LABEL[r.status] ?? r.status}
            </StatusPill>
          ),
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/afiliasi/${r.id}`} className={actionBtn}>Edit</Link>
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
