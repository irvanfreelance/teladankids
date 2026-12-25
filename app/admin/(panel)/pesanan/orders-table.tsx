"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { ADMIN_TRANSITIONS, type OrderStatus } from "@/lib/status";
import type { listAdminOrders } from "@/server/queries/orders";

type OrderRow = Awaited<ReturnType<typeof listAdminOrders>>["items"][number];

interface OrdersTableProps {
  items: OrderRow[];
  offset: number;
  saveResiAction: (formData: FormData) => Promise<void>;
  changeOrderAction: (formData: FormData) => Promise<void>;
}

export function OrdersTable({ items, offset, saveResiAction, changeOrderAction }: OrdersTableProps) {
  const [selected, setSelected] = useState<string[]>([]);

  const allNumbers = items.map((o) => o.orderNumber);
  const allChecked = allNumbers.length > 0 && selected.length === allNumbers.length;

  function toggleAll() {
    setSelected(allChecked ? [] : allNumbers);
  }

  function toggleOne(orderNumber: string) {
    setSelected((prev) =>
      prev.includes(orderNumber) ? prev.filter((n) => n !== orderNumber) : [...prev, orderNumber],
    );
  }

  const labelNumbers =
    selected.length > 0
      ? selected.join(",")
      : items
          .filter((o) => o.waybill)
          .map((o) => o.orderNumber)
          .join(",");

  return (
    <>
      <div className="mb-3 flex justify-end">
        <a
          href={`/api/admin/labels?numbers=${encodeURIComponent(labelNumbers)}`}
          className="rounded-theme-sm border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cetak label terpilih{selected.length > 0 ? ` (${selected.length})` : ""}
        </a>
      </div>

      <div className="hidden overflow-x-auto rounded-theme border border-gray-200 bg-white shadow-xs md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="w-10 px-3 py-3 text-center">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  aria-label="Pilih semua pesanan"
                  className="h-4 w-4 rounded border-gray-300"
                />
              </th>
              <th className="w-12 px-3 py-3 text-center">No</th>
              <th className="px-3 py-3">No. Pesanan</th>
              <th className="px-3 py-3">Penerima</th>
              <th className="px-3 py-3 text-right">Ongkir</th>
              <th className="px-3 py-3 text-right">Total</th>
              <th className="px-3 py-3">Payment</th>
              <th className="px-3 py-3">Kurir</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Resi (Inline Edit)</th>
              <th className="px-3 py-3">Ubah Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-gray-500">
                  Tidak ada pesanan yang cocok.
                </td>
              </tr>
            ) : (
              items.map((o, idx) => {
                const transitions = ADMIN_TRANSITIONS[o.status as OrderStatus] ?? [];
                const isChecked = selected.includes(o.orderNumber);
                return (
                  <tr key={o.id} className={isChecked ? "bg-primary-soft/30" : "hover:bg-gray-50/70"}>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleOne(o.orderNumber)}
                        aria-label={`Pilih ${o.orderNumber}`}
                        className="h-4 w-4 rounded border-gray-300"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-xs text-gray-500">{offset + idx + 1}</td>
                    <td className="px-3 py-2.5 font-bold text-gray-900">
                      <div className="flex items-center gap-1.5">
                        <span>{o.orderNumber}</span>
                        {o.hasPreorder && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">PO</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-gray-700">{o.shipRecipientName}</td>
                    <td className="px-3 py-2.5 text-right text-xs text-gray-600">
                      <div>{rp(o.shippingCost)}</div>
                      {o.shippingDiscount > 0 && (
                        <div className="font-semibold text-secondary">
                          Subsidi Ongkir (-{rp(o.shippingDiscount)})
                          {o.freeShippingRuleName ? ` · ${o.freeShippingRuleName}` : o.voucherCode ? ` · ${o.voucherCode}` : ""}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-gray-900">{rp(o.grandTotal)}</td>
                    <td className="px-3 py-2.5 text-xs font-medium text-gray-600">{o.paymentMethod ?? "-"}</td>
                    <td className="px-3 py-2.5 text-xs text-gray-600">{o.courierLabel}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <form action={saveResiAction} className="flex items-center gap-1.5">
                          <input type="hidden" name="order" value={o.orderNumber} />
                          <input
                            name="waybill"
                            placeholder="Nomor resi"
                            defaultValue={o.waybill ?? ""}
                            className="w-32 rounded border border-gray-200 px-2 py-1 text-xs focus:border-primary focus:outline-none"
                          />
                          <button className="rounded bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200">
                            Simpan
                          </button>
                        </form>
                        {o.waybill && (
                          <a
                            className="text-xs font-medium text-primary hover:underline"
                            href={`/api/admin/labels?numbers=${o.orderNumber}`}
                          >
                            Label
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {transitions.length > 0 ? (
                        <form action={changeOrderAction} className="flex items-center gap-1.5">
                          <input type="hidden" name="order" value={o.orderNumber} />
                          <select
                            name="to"
                            className="rounded border border-gray-200 px-2 py-1 text-xs focus:border-primary focus:outline-none"
                          >
                            {transitions.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <button className="rounded bg-gray-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-gray-800">
                            Ubah
                          </button>
                        </form>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile: Compact Card List with Bulk Select Checkbox */}
      <ul className="space-y-2 md:hidden">
        {items.length === 0 ? (
          <li className="rounded-theme border border-gray-100 bg-white p-4 text-center text-xs text-gray-500">
            Tidak ada pesanan yang cocok.
          </li>
        ) : (
          items.map((o, idx) => {
            const transitions = ADMIN_TRANSITIONS[o.status as OrderStatus] ?? [];
            const isChecked = selected.includes(o.orderNumber);
            return (
              <li
                key={o.id}
                className={`rounded-theme border p-2.5 text-xs shadow-xs ${
                  isChecked ? "border-primary bg-primary-soft/20" : "border-gray-100 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-bold text-gray-900">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleOne(o.orderNumber)}
                      aria-label={`Pilih ${o.orderNumber}`}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    <span>
                      #{offset + idx + 1} · {o.orderNumber}
                    </span>
                    {o.hasPreorder && (
                      <span className="rounded bg-amber-100 px-1 py-0.5 text-[10px] font-bold text-amber-800">PO</span>
                    )}
                  </label>
                  <StatusBadge status={o.status} />
                </div>

                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-gray-600">
                  <span className="truncate font-medium text-gray-800">{o.shipRecipientName}</span>
                  <span className="font-bold text-gray-900">{rp(o.grandTotal)}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  Ongkir {rp(o.shippingCost)}
                  {o.shippingDiscount > 0 ? ` · Subsidi Ongkir (-${rp(o.shippingDiscount)})` : ""}
                  {o.freeShippingRuleName ? ` · ${o.freeShippingRuleName}` : o.voucherCode ? ` · ${o.voucherCode}` : ""}
                </p>

                <div className="mt-0.5 flex items-center justify-between text-[11px] text-gray-500">
                  <span>
                    {o.paymentMethod ?? "-"} · {o.courierLabel}
                  </span>
                  {o.waybill && (
                    <a className="font-semibold text-primary hover:underline" href={`/api/admin/labels?numbers=${o.orderNumber}`}>
                      Cetak label
                    </a>
                  )}
                </div>

                <div className="mt-2 grid grid-cols-1 gap-1.5">
                  <form action={saveResiAction} className="flex gap-1.5">
                    <input type="hidden" name="order" value={o.orderNumber} />
                    <input
                      name="waybill"
                      placeholder="Nomor resi"
                      defaultValue={o.waybill ?? ""}
                      className="min-w-0 flex-1 rounded border border-gray-200 px-2 py-1 text-xs"
                    />
                    <button className="shrink-0 rounded bg-gray-100 px-2.5 py-1 font-semibold text-gray-700">Simpan</button>
                  </form>
                  {transitions.length > 0 && (
                    <form action={changeOrderAction} className="flex gap-1.5">
                      <input type="hidden" name="order" value={o.orderNumber} />
                      <select name="to" className="min-w-0 flex-1 rounded border border-gray-200 px-2 py-1 text-xs">
                        {transitions.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <button className="shrink-0 rounded bg-gray-900 px-2.5 py-1 font-semibold text-white">Ubah</button>
                    </form>
                  )}
                </div>
              </li>
            );
          })
        )}
      </ul>
    </>
  );
}
