"use client";

import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtn, actionBtnDanger, actionBtnPrimary } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { approveRefundAction, rejectRefundAction, transferRefund } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { bankLabel, REFUND_LABEL } from "@/lib/status";
import type { Refund } from "@/server/queries/refunds";

export function RefundsTable({ rows }: { rows: Refund[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nomor refund, pesanan, atau rekening..."
      searchText={(r) => `${r.refundNumber} ${r.orderNumber} ${r.accountHolderName ?? ""} ${r.accountNumber ?? ""} ${r.reason ?? ""}`}
      emptyTitle="Belum ada pengajuan refund"
      emptyHint="Refund pelanggan akan muncul di sini."
      columns={[
        {
          header: "Refund",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.refundNumber}</p>
              <p className="text-xs text-gray-500">{r.orderNumber}</p>
            </div>
          ),
        },
        { header: "Nominal", cell: (r) => rp(r.amount) },
        {
          header: "Rekening",
          cell: (r) => (
            <p className="text-xs text-gray-600">
              {bankLabel(r.bankCode)} · {r.accountNumber ?? "-"} · {r.accountHolderName ?? "-"}
            </p>
          ),
        },
        { header: "Alasan", cell: (r) => <span className="text-xs text-gray-600">{r.reason ?? "-"}</span> },
        {
          header: "Status",
          cell: (r) => {
            const tone = r.status === "transferred" ? "green" : r.status === "rejected" ? "red" : r.status === "approved" ? "blue" : "amber";
            return <StatusPill tone={tone}>{REFUND_LABEL[r.status] ?? r.status}</StatusPill>;
          },
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) => (
            <ActionGroup>
              {r.status === "requested" && (
                <ConfirmAction
                  action={approveRefundAction}
                  fields={{ id: String(r.id) }}
                  label="Setujui"
                  title="Setujui refund?"
                  description={`Refund ${r.refundNumber} akan ditandai disetujui.`}
                  confirmLabel="Setujui"
                  successMessage="Refund berhasil disetujui"
                  className={actionBtn}
                />
              )}
              {(r.status === "requested" || r.status === "approved") && (
                <>
                  <ConfirmAction
                    action={transferRefund}
                    fields={{ id: String(r.id) }}
                    label="Tandai ditransfer"
                    title="Tandai refund sudah ditransfer?"
                    description={`Pastikan dana ${rp(r.amount)} sudah dikirim ke rekening pelanggan.`}
                    confirmLabel="Tandai ditransfer"
                    successMessage="Refund ditandai sudah ditransfer"
                    className={actionBtnPrimary}
                    extra={
                      <input
                        name="ref"
                        placeholder="Referensi transfer"
                        className="w-full rounded-theme-sm border border-gray-200 px-3 py-2 text-sm"
                      />
                    }
                  />
                  <ConfirmAction
                    action={rejectRefundAction}
                    fields={{ id: String(r.id) }}
                    label="Tolak"
                    title="Tolak refund?"
                    description={`Refund ${r.refundNumber} akan ditolak.`}
                    confirmLabel="Tolak"
                    successMessage="Refund berhasil ditolak"
                    danger
                    className={actionBtnDanger}
                  />
                </>
              )}
            </ActionGroup>
          ),
        },
      ]}
    />
  );
}
