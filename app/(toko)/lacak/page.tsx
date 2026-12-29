"use client";

import { useState } from "react";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { fmtDateTime } from "@/lib/format";

type TrackResult = {
  status: string;
  waybill?: string | null;
  courierCode?: string | null;
  history: { to: string; at: string }[];
  tracking: { time: string; description: string }[];
};

export default function TrackPage() {
  const [result, setResult] = useState<TrackResult | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(form: FormData) {
    setErr("");
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderNumber: form.get("order"), phone: form.get("phone") }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error?.message ?? "Pesanan tidak ditemukan.");
        return;
      }
      setResult({
        status: data.status,
        waybill: data.waybill ?? null,
        courierCode: data.courierCode ?? null,
        history: Array.isArray(data.history) ? data.history : [],
        tracking: Array.isArray(data.tracking) ? data.tracking : [],
      });
    } catch {
      setErr("Gagal memeriksa status pesanan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <div className="rounded-theme border border-gray-100 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PackageSearch className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-tight text-gray-900">Cek status pesanan</h1>
            <p className="text-xs text-gray-500">Masukkan nomor pesanan dan nomor HP pemesan.</p>
          </div>
        </div>

        <form action={submit} className="space-y-3">
          <Field label="Nomor pesanan">
            <Input name="order" placeholder="Contoh: TK-20261230-XXXX" required />
          </Field>
          <Field label="Nomor HP">
            <Input name="phone" placeholder="Contoh: 081234567890" required />
          </Field>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Memeriksa..." : "Cek Status Pesanan"}
          </Button>
        </form>

        {err && (
          <p className="mt-4 rounded-theme-sm border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            {err}
          </p>
        )}
      </div>

      {result && (
        <div className="mt-4 space-y-4 rounded-theme border border-gray-100 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div>
              <p className="text-xs text-gray-500">Status saat ini</p>
              <p className="text-base font-extrabold text-primary">
                {ORDER_STATUS_LABEL[result.status as OrderStatus] ?? result.status}
              </p>
            </div>
            {result.waybill && (
              <div className="text-right">
                <p className="text-xs text-gray-500">Resi</p>
                <p className="font-mono text-xs font-bold text-gray-900">{result.waybill}</p>
              </div>
            )}
          </div>

          {result.history.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Riwayat pesanan</h2>
              <ul className="space-y-2 border-l-2 border-gray-100 pl-3 text-xs">
                {result.history.map((h, i) => (
                  <li key={`${h.to}-${i}`} className="relative">
                    <span className="font-semibold text-gray-800">
                      {ORDER_STATUS_LABEL[h.to as OrderStatus] ?? h.to}
                    </span>
                    <span className="block text-gray-400">{fmtDateTime(h.at)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.tracking.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Pelacakan kurir</h2>
              <ul className="space-y-2 border-l-2 border-primary/30 pl-3 text-xs">
                {result.tracking.map((t, i) => (
                  <li key={`${t.time}-${i}`}>
                    <span className="font-medium text-gray-800">{t.description}</span>
                    <span className="block text-gray-400">{t.time}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
