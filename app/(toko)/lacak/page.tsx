"use client";

import { useState } from "react";
import { Copy, ExternalLink, PackageSearch } from "lucide-react";
import { toast } from "sonner";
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

const COURIER_TRACK_URLS: Record<string, (waybill: string) => string> = {
  jne: (w) => `https://www.jne.co.id/tracking-package?awb=${encodeURIComponent(w)}`,
  jnt: (w) => `https://jet.co.id/track?bill=${encodeURIComponent(w)}`,
  sicepat: (w) => `https://www.sicepat.com/checkAwb?awb=${encodeURIComponent(w)}`,
  anteraja: (w) => `https://anteraja.id/tracking?awb=${encodeURIComponent(w)}`,
  pos: (w) => `https://www.posindonesia.co.id/id/tracking?barcode=${encodeURIComponent(w)}`,
  tiki: (w) => `https://www.tiki.id/id/track?awb=${encodeURIComponent(w)}`,
  ninja: (w) => `https://www.ninjaxpress.co/id-id/tracking?id=${encodeURIComponent(w)}`,
  wahana: (w) => `https://www.wahana.com/lacak-kiriman?no=${encodeURIComponent(w)}`,
};

function getCourierTrackUrl(courierCode: string | null | undefined, waybill: string): string | null {
  if (!courierCode) return null;
  const key = courierCode.toLowerCase().replace(/[^a-z]/g, "");
  for (const [k, fn] of Object.entries(COURIER_TRACK_URLS)) {
    if (key.includes(k)) return fn(waybill);
  }
  return null;
}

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
                <p className="text-xs text-gray-500">Resi{result.courierCode ? ` (${result.courierCode.toUpperCase()})` : ""}</p>
                <div className="mt-0.5 flex items-center justify-end gap-1.5">
                  <p className="font-mono text-xs font-bold text-gray-900">{result.waybill}</p>
                  <button
                    type="button"
                    aria-label="Salin nomor resi"
                    onClick={() => {
                      void navigator.clipboard.writeText(result.waybill || "");
                      toast.success("Nomor resi disalin.");
                    }}
                    className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                {getCourierTrackUrl(result.courierCode, result.waybill) && (
                  <a
                    href={getCourierTrackUrl(result.courierCode, result.waybill) ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                  >
                    Lacak di situs kurir <ExternalLink className="h-3 w-3" />
                  </a>
                )}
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
