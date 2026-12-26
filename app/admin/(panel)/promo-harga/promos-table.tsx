"use client";

import Link from "next/link";
import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { removePricePromo, togglePricePromo } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { PRICE_PROMO_STATUS_LABEL, scheduleStatus } from "@/lib/schedule";
import type { PricePromoRow } from "@/server/queries/price-promos";

export function PricePromosTable({ rows }: { rows: PricePromoRow[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nama promo atau badge..."
      searchText={(r) => `${r.name} ${r.badgeLabel ?? ""} ${r.scopeType}`}
      emptyTitle="Belum ada promo harga"
      emptyHint="Buat promo terjadwal untuk menampilkan harga coret."
      columns={[
        {
          header: "Promo",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.name}</p>
              {r.badgeLabel && <p className="text-xs text-gray-500">{r.badgeLabel}</p>}
            </div>
          ),
        },
        {
          header: "Diskon",
          cell: (r) => (
            <span>
              {r.discountType === "percent" ? `${r.discountValue}%` : rp(r.discountValue)}
              {r.maxDiscount ? ` · maks. ${rp(r.maxDiscount)}` : ""}
            </span>
          ),
        },
        {
          header: "Cakupan",
          cell: (r) =>
            r.scopeType === "all" ? "Semua produk" : r.scopeType === "categories" ? `${r.categoryIds.length} kategori` : `${r.productIds.length} produk`,
        },
        {
          header: "Jadwal",
          cell: (r) => (
            <p className="text-xs text-gray-600">
              {fmtDateTime(r.startsAt)} – {fmtDateTime(r.endsAt)}
            </p>
          ),
        },
        {
          header: "Status",
          cell: (r) => {
            const status = scheduleStatus(r.isActive, r.startsAt, r.endsAt);
            const tone = status === "aktif" ? "green" : status === "terjadwal" ? "blue" : status === "berakhir" ? "amber" : "gray";
            return <StatusPill tone={tone}>{PRICE_PROMO_STATUS_LABEL[status]}</StatusPill>;
          },
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              <Link href={`/admin/promo-harga/${r.id}`} className={actionBtn}>Edit</Link>
              <ConfirmAction
                action={togglePricePromo}
                fields={{ id: String(r.id), active: r.isActive ? "0" : "1" }}
                label={r.isActive ? "Nonaktifkan" : "Aktifkan"}
                title={r.isActive ? "Nonaktifkan promo?" : "Aktifkan promo?"}
                description={`Promo ${r.name} akan ${r.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                successMessage={r.isActive ? "Promo dinonaktifkan" : "Promo diaktifkan"}
                className={actionBtn}
              />
              <ConfirmAction
                action={removePricePromo}
                fields={{ id: String(r.id) }}
                label="Hapus"
                title="Hapus promo harga?"
                description={`Promo ${r.name} akan dihapus.`}
                confirmLabel="Hapus"
                successMessage="Promo berhasil dihapus"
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
