"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { decidePayout, toggleAffiliateAutoApprove } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { Button } from "@/components/ui/button";

export function AffiliateAdmin({
  people,
  payouts,
  autoApprove,
}: {
  people: { id: number; name: string; email: string; status: string; refSlug: string }[];
  payouts: { id: number; number: string; affiliateName: string; amount: number; status: string; bankName: string; accountNumber: string; accountName: string }[];
  autoApprove: boolean;
}) {
  return (
    <div className="space-y-4">
      <form action={toggleAffiliateAutoApprove} className="flex max-w-xl items-center justify-between gap-4 rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <div>
          <h2 className="font-bold">Verifikasi pendaftaran</h2>
          <p className="text-xs text-gray-500">{autoApprove ? "Auto-approve aktif." : "Pendaftar baru menunggu persetujuan."}</p>
        </div>
        <input type="hidden" name="enabled" value={autoApprove ? "false" : "true"} />
        <Button type="submit" variant={autoApprove ? "primary" : "outline"}>{autoApprove ? "Auto-approve: ON" : "Auto-approve: OFF"}</Button>
      </form>

      <AdminDataTable
        title="Affiliate"
        searchPlaceholder="Cari nama, email, atau slug..."
        emptyMessage="Belum ada affiliate."
        columns={[
          { key: "nama", header: "Affiliate" },
          { key: "status", header: "Status" },
          { key: "aksi", header: "Aksi", align: "right" },
        ]}
        rows={people.map((a) => ({
          id: a.id,
          searchText: `${a.name} ${a.email} ${a.refSlug} ${a.status}`,
          cells: {
            nama: <div><p className="font-semibold">{a.name}</p><p className="text-xs text-gray-500">{a.email} · {a.refSlug}</p></div>,
            status: <StatusPill tone={a.status === "active" ? "green" : a.status === "pending" ? "amber" : "gray"}>{a.status}</StatusPill>,
            aksi: <Link href={`/admin/afiliasi/${a.id}`} className="text-xs font-semibold text-primary">Edit</Link>,
          },
        }))}
      />

      <AdminDataTable
        title="Pencairan komisi"
        searchPlaceholder="Cari nomor pencairan atau nama..."
        emptyMessage="Belum ada permintaan pencairan."
        columns={[
          { key: "nomor", header: "Pencairan" },
          { key: "status", header: "Status" },
          { key: "aksi", header: "Aksi", align: "right" },
        ]}
        rows={payouts.map((p) => ({
          id: p.id,
          searchText: `${p.number} ${p.affiliateName} ${p.status}`,
          cells: {
            nomor: <div><p className="font-semibold">{p.number}</p><p className="text-xs text-gray-500">{p.affiliateName} · {rp(p.amount)}</p><p className="text-xs text-gray-500">{p.bankName} {p.accountNumber} a.n. {p.accountName}</p></div>,
            status: <StatusPill tone={p.status === "paid" ? "green" : p.status === "rejected" ? "red" : "amber"}>{p.status}</StatusPill>,
            aksi: p.status === "requested" ? (
              <div className="flex justify-end gap-3">
                <ConfirmFormButton action={decidePayout} fields={{ id: p.id, status: "paid" }} label="Tandai dibayar" title="Cairkan komisi?" description={`Pencairan ${p.number} akan ditandai dibayar.`} successMessage="Pencairan ditandai dibayar." extra={<input name="ref" placeholder="Referensi transfer" className="w-full rounded border px-2 py-1 text-sm" />} />
                <ConfirmFormButton action={decidePayout} fields={{ id: p.id, status: "rejected" }} label="Tolak" title="Tolak pencairan?" description={`Pencairan ${p.number} akan ditolak.`} successMessage="Pencairan ditolak." danger />
              </div>
            ) : <span className="text-xs text-gray-400">—</span>,
          },
        }))}
      />
    </div>
  );
}
