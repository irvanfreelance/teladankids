"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { removeFreeShippingRule, toggleFreeShippingRule } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { FREE_SHIPPING_STATUS_LABEL, scheduleStatus } from "@/lib/schedule";
import type { FreeShippingRuleRow } from "@/server/queries/free-shipping";

export function FreeShippingTable({ rows }: { rows: FreeShippingRuleRow[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nama aturan atau wilayah..."
      searchText={(r) => `${r.name} ${(r.targetProvinces ?? []).join(" ")} ${r.applicableCouriers ?? ""}`}
      emptyTitle="Belum ada aturan gratis ongkir"
      emptyHint="Buat aturan subsidi ongkir untuk pelanggan."
      columns={[
        {
          header: "Aturan",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.name}</p>
              <p className="text-xs text-gray-500">
                Min. {rp(r.minPurchase)} · Plafon {r.maxSubsidy == null ? "gratis penuh" : rp(r.maxSubsidy)}
              </p>
            </div>
          ),
        },
        {
          header: "Cakupan",
          cell: (r) => (
            <p className="max-w-xs text-xs text-gray-600">
              {r.targetProvinces?.length ? r.targetProvinces.join(", ") : "Seluruh Indonesia"}
              {" · "}
              {r.applicableCouriers || "semua kurir"}
            </p>
          ),
        },
        {
          header: "Jadwal",
          cell: (r) => (
            <p className="text-xs text-gray-600">
              {fmtDateTime(r.startsAt)} – {fmtDateTime(r.endsAt)}
            </p>
          ),
        },
        { header: "Prioritas", cell: (r) => r.priority },
        {
          header: "Status",
          cell: (r) => {
            const status = scheduleStatus(r.isActive, r.startsAt, r.endsAt);
            const tone = status === "aktif" ? "green" : status === "terjadwal" ? "blue" : status === "berakhir" ? "amber" : "gray";
            return <StatusPill tone={tone}>{FREE_SHIPPING_STATUS_LABEL[status]}</StatusPill>;
          },
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/gratis-ongkir/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={toggleFreeShippingRule}
                fields={{ id: String(r.id), active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan aturan?" : "Aktifkan aturan?"}
                description={`Aturan ${r.name} akan ${r.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                successMessage={r.isActive ? "Aturan dinonaktifkan" : "Aturan diaktifkan"}
                className={actionBtn}
              />
              <ConfirmAction
                action={removeFreeShippingRule}
                fields={{ id: String(r.id) }}
                label="Hapus"
                title="Hapus aturan gratis ongkir?"
                description={`Aturan ${r.name} akan dihapus.`}
                confirmLabel="Hapus"
                successMessage="Aturan berhasil dihapus"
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
