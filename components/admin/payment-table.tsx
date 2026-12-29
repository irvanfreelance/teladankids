"use client";

import Link from "next/link";
import { AdminDataTable, StatusPill } from "@/components/admin/data-table";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";
import { SortableAdminList } from "@/components/admin/sortable-list";
import { reorderPaymentsAction, togglePaymentMethod } from "@/server/admin/actions";
import { SafeImg } from "@/components/ui/safe-img";

export type PaymentTableRow = {
  id: number;
  code: string;
  name: string;
  type: string;
  logoUrl: string | null;
  isActive: boolean;
  sortOrder: number;
};

const PAYMENT_TABS = ["daftar", "urutan"] as const;

const TYPE_LABEL: Record<string, string> = {
  qr_code: "QRIS",
  ewallet: "E-Wallet",
  va: "Virtual Account",
};

const TYPE_ID_OFFSET: Record<string, number> = {
  qr_code: 1,
  ewallet: 2,
  va: 3,
};

const ID_TO_TYPE: Record<number, string> = {
  1: "qr_code",
  2: "ewallet",
  3: "va",
};

export function PaymentAdmin({ rows, tab }: { rows: PaymentTableRow[]; tab: string }) {
  const sortedRows = [...rows].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

  // Urutan kategori ditentukan dari kemunculan pertama masing-masing tipe.
  const orderedTypes = Array.from(new Set(sortedRows.map((m) => m.type)));

  async function persistCategoryOrder(categoryIds: number[]) {
    const nextTypes = categoryIds.map((id) => ID_TO_TYPE[id]).filter(Boolean);
    const flattenedIds: number[] = [];
    for (const type of nextTypes) {
      for (const m of sortedRows) {
        if (m.type === type) flattenedIds.push(m.id);
      }
    }
    await reorderPaymentsAction(flattenedIds);
  }

  async function persistItemsInCategory(type: string, reorderedIds: number[]) {
    const flattenedIds: number[] = [];
    for (const t of orderedTypes) {
      if (t === type) {
        flattenedIds.push(...reorderedIds);
      } else {
        for (const m of sortedRows) {
          if (m.type === t) flattenedIds.push(m.id);
        }
      }
    }
    await reorderPaymentsAction(flattenedIds);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900">Pembayaran</h1>
      <AdminTabs
        ariaLabel="Bagian pembayaran"
        activeId={tab}
        defaultTabId={PAYMENT_TABS[0]}
        tabs={[
          {
            id: "daftar",
            label: "Metode pembayaran",
            count: rows.length,
            content: (
              <AdminDataTable
                title="Pembayaran"
                searchPlaceholder="Cari nama atau kode metode..."
                emptyMessage="Belum ada metode pembayaran."
                columns={[
                  { key: "metode", header: "Metode" },
                  { key: "tipe", header: "Tipe" },
                  { key: "status", header: "Status" },
                  { key: "aksi", header: "Aksi", align: "right" },
                ]}
                rows={rows.map((m) => ({
                  id: m.id,
                  searchText: `${m.name} ${m.code} ${m.type}`,
                  cells: {
                    metode: (
                      <div className="flex items-center gap-2">
                        {m.logoUrl ? <SafeImg src={m.logoUrl} alt="" variant="payment" className="h-8 w-8 object-contain" /> : null}
                        <div><p className="font-semibold">{m.name}</p><p className="text-xs text-gray-500">{m.code}</p></div>
                      </div>
                    ),
                    tipe: TYPE_LABEL[m.type] ?? m.type,
                    status: <StatusPill tone={m.isActive ? "green" : "gray"}>{m.isActive ? "Aktif" : "Nonaktif"}</StatusPill>,
                    aksi: (
                      <div className="flex justify-end gap-3">
                        <Link href={`/admin/pembayaran/${m.id}`} className="text-xs font-semibold text-primary">Edit</Link>
                        <ConfirmFormButton
                          action={togglePaymentMethod}
                          fields={{ id: m.id, active: m.isActive ? "0" : "1" }}
                          label={m.isActive ? "Nonaktifkan" : "Aktifkan"}
                          title="Ubah status metode?"
                          description={`Metode ${m.name} akan ${m.isActive ? "dinonaktifkan" : "diaktifkan"}.`}
                          successMessage="Status metode pembayaran diperbarui."
                        />
                      </div>
                    ),
                  },
                }))}
              />
            ),
          },
          {
            id: "urutan",
            label: "Urutan halaman bayar",
            count: rows.length,
            content: (
              <div className="space-y-4">
                <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                  <h2 className="mb-1 font-bold">Urutan kategori pembayaran</h2>
                  <p className="mb-3 text-xs text-gray-500">
                    Geser untuk mengatur urutan grup kategori di halaman checkout. Cache Redis otomatis diperbarui.
                  </p>
                  <SortableAdminList
                    items={orderedTypes.map((type) => ({
                      id: TYPE_ID_OFFSET[type] ?? 99,
                      label: TYPE_LABEL[type] ?? type,
                    }))}
                    persist={persistCategoryOrder}
                  />
                </section>

                {orderedTypes.map((type) => {
                  const group = sortedRows.filter((m) => m.type === type);
                  return (
                    <section key={type} className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
                      <h2 className="mb-2 font-bold">Urutan {TYPE_LABEL[type] ?? type}</h2>
                      <SortableAdminList
                        items={group.map((m) => ({ id: m.id, label: m.name }))}
                        persist={(ids) => persistItemsInCategory(type, ids)}
                      />
                    </section>
                  );
                })}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
