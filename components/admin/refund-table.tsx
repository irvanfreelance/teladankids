"use client";

import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { approveRefundAction, rejectRefundAction, transferRefund } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { bankLabel, REFUND_LABEL } from "@/lib/status";

export type RefundTableRow = {
  id: number;
  refundNumber: string;
  orderNumber: string;
  amount: number;
  reason: string | null;
  status: string;
  bankCode: string | null;
  accountNumber: string | null;
  accountHolderName: string | null;
};

export function RefundTable({ rows }: { rows: RefundTableRow[] }) {
  return (
    <AdminDataTable
      title="Refund"
      searchPlaceholder="Cari nomor refund atau pesanan..."
      emptyMessage="Belum ada pengajuan refund."
      columns={[
        { key: "nomor", header: "Refund" },
        { key: "rekening", header: "Rekening" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows.map((r) => ({
        id: r.id,
        searchText: `${r.refundNumber} ${r.orderNumber} ${r.reason ?? ""} ${r.status}`,
        cells: {
          nomor: <div><p className="font-semibold">{r.refundNumber}</p><p className="text-xs text-gray-500">{r.orderNumber} · {rp(r.amount)}</p><p className="text-xs text-gray-500">{r.reason}</p></div>,
          rekening: <span className="text-xs">{bankLabel(r.bankCode)} · {r.accountNumber} · {r.accountHolderName}</span>,
          status: <StatusPill tone={r.status === "transferred" ? "green" : r.status === "rejected" ? "red" : r.status === "approved" ? "blue" : "amber"}>{REFUND_LABEL[r.status] ?? r.status}</StatusPill>,
          aksi: (
            <div className="flex flex-wrap justify-end gap-3">
              {r.status === "requested" ? (
                <ConfirmFormButton action={approveRefundAction} fields={{ id: r.id }} label="Setujui" title="Setujui refund?" description={`Refund ${r.refundNumber} akan disetujui.`} successMessage="Refund disetujui." />
              ) : null}
              {r.status === "requested" || r.status === "approved" ? (
                <>
                  <ConfirmFormButton
                    action={transferRefund}
                    fields={{ id: r.id }}
                    label="Selesaikan"
                    title="Tandai refund selesai?"
                    description="Pastikan transfer sudah dilakukan. Isi referensi transfer bila ada."
                    successMessage="Refund ditandai selesai."
                    extra={<input name="ref" placeholder="Referensi transfer" className="w-full rounded border px-2 py-1 text-sm" />}
                  />
                  <ConfirmFormButton action={rejectRefundAction} fields={{ id: r.id }} label="Tolak" title="Tolak refund?" description={`Refund ${r.refundNumber} akan ditolak.`} successMessage="Refund ditolak." danger />
                </>
              ) : null}
            </div>
          ),
        },
      }))}
    />
  );
}
