"use client";

import { AdminDataTable } from "@/components/admin/data-table";
import { ActionGroup, ConfirmAction, actionBtnDanger, actionBtnPrimary } from "@/components/admin/confirm-action";
import { StatusPill } from "@/components/admin/page-header";
import { decidePayout } from "@/server/admin/actions";
import { rp } from "@/lib/money";

export type PayoutTableRow = {
  id: number;
  number: string;
  amount: number;
  status: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  affiliateName: string;
};

export function PayoutsTable({ rows }: { rows: PayoutTableRow[] }) {
  return (
    <AdminDataTable
      rows={rows}
      rowKey={(r) => r.id}
      searchPlaceholder="Cari nomor pencairan atau nama affiliate..."
      searchText={(r) => `${r.number} ${r.affiliateName} ${r.bankName} ${r.accountNumber} ${r.status}`}
      emptyTitle="Belum ada pencairan"
      emptyHint="Pengajuan pencairan komisi akan muncul di sini."
      columns={[
        {
          header: "Pencairan",
          cell: (r) => (
            <div>
              <p className="font-bold text-gray-900">{r.number}</p>
              <p className="text-xs text-gray-500">{r.affiliateName}</p>
            </div>
          ),
        },
        { header: "Nominal", cell: (r) => rp(r.amount) },
        {
          header: "Rekening",
          cell: (r) => (
            <p className="text-xs text-gray-600">
              {r.bankName} {r.accountNumber} a.n. {r.accountName}
            </p>
          ),
        },
        {
          header: "Status",
          cell: (r) => (
            <StatusPill tone={r.status === "paid" ? "green" : r.status === "rejected" ? "red" : "amber"}>
              {r.status === "paid" ? "Dibayar" : r.status === "rejected" ? "Ditolak" : "Menunggu"}
            </StatusPill>
          ),
        },
        {
          header: "Aksi",
          align: "right",
          cell: (r) =>
            r.status === "requested" ? (
              <ActionGroup>
                <ConfirmAction
                  action={decidePayout}
                  fields={{ id: String(r.id), status: "paid" }}
                  label="Tandai dibayar"
                  title="Cairkan komisi?"
                  description={`Pastikan ${rp(r.amount)} sudah ditransfer ke ${r.affiliateName}.`}
                  confirmLabel="Tandai dibayar"
                  successMessage="Pencairan ditandai sudah dibayar"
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
                  action={decidePayout}
                  fields={{ id: String(r.id), status: "rejected" }}
                  label="Tolak"
                  title="Tolak pencairan?"
                  description={`Pencairan ${r.number} akan ditolak dan komisi dikembalikan ke saldo siap cair.`}
                  confirmLabel="Tolak"
                  successMessage="Pencairan ditolak"
                  danger
                  className={actionBtnDanger}
                />
              </ActionGroup>
            ) : (
              <span className="text-xs text-gray-400">—</span>
            ),
        },
      ]}
    />
  );
}
