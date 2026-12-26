"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { decidePayout, saveCommissionRule, toggleAffiliateAutoApprove } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/fields";
import { SafeImg } from "@/components/ui/safe-img";

const AFFILIATE_TABS = ["affiliate", "pencairan", "komisi", "materi"] as const;

export function AffiliateAdmin({
  people,
  payouts,
  autoApprove,
  materials,
  tab,
}: {
  people: { id: number; name: string; email: string; status: string; refSlug: string }[];
  payouts: { id: number; number: string; affiliateName: string; amount: number; status: string; bankName: string; accountNumber: string; accountName: string }[];
  autoApprove: boolean;
  materials: { id: number; title: string; fileUrl: string }[];
  tab: string;
}) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900">Affiliate</h1>
      <form action={toggleAffiliateAutoApprove} className="flex max-w-xl items-center justify-between gap-4 rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <div>
          <h2 className="font-bold">Verifikasi pendaftaran</h2>
          <p className="text-xs text-gray-500">{autoApprove ? "Auto-approve aktif." : "Pendaftar baru menunggu persetujuan."}</p>
        </div>
        <input type="hidden" name="enabled" value={autoApprove ? "false" : "true"} />
        <Button type="submit" variant={autoApprove ? "primary" : "outline"}>{autoApprove ? "Auto-approve: ON" : "Auto-approve: OFF"}</Button>
      </form>

      <AdminTabs
        ariaLabel="Bagian affiliate"
        activeId={tab}
        defaultTabId={AFFILIATE_TABS[0]}
        tabs={[
          {
            id: "affiliate",
            label: "Affiliate",
            count: people.length,
            content: (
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
            ),
          },
          {
            id: "pencairan",
            label: "Pencairan komisi",
            count: payouts.length,
            content: (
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
            ),
          },
          {
            id: "komisi",
            label: "Komisi global",
            content: (
              <form action={saveCommissionRule} className="max-w-md rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                <h2 className="mb-2 font-bold">Komisi global</h2>
                <Field label="Tipe"><Select name="type" defaultValue="percent"><option value="percent">Persen</option><option value="fixed">Nominal per penjualan</option></Select></Field>
                <Field label="Persen"><Input name="percent" type="number" defaultValue={10} /></Field>
                <Field label="Nominal"><Input name="fixed" type="number" /></Field>
                <Button type="submit">Simpan aturan</Button>
              </form>
            ),
          },
          {
            id: "materi",
            label: "Materi promosi",
            count: materials.length,
            content: (
              <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-bold">Materi promosi</h2>
                  <Link href="/admin/afiliasi/materi/baru" className="text-sm font-semibold text-primary">+ Tambah materi</Link>
                </div>
                {materials.length === 0 ? (
                  <p className="text-sm text-gray-500">Belum ada materi promosi.</p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-3">
                    {materials.map((m) => (
                      <li key={m.id} className="overflow-hidden rounded-theme-sm border">
                        <SafeImg src={m.fileUrl} alt={m.title} className="h-28 w-full object-cover" />
                        <p className="p-2 text-sm font-semibold">{m.title}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ),
          },
        ]}
      />
    </div>
  );
}
