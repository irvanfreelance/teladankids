"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import type { AdTrackingEventRow } from "@/server/queries/ad-tracking-events";
import { retryAdEventAction } from "@/server/admin/meta-tracking-actions";

export function AdEventLogsPanel({
  title,
  events,
}: {
  title: string;
  events: AdTrackingEventRow[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function handleRetry(id: number) {
    setFeedback(null);
    startTransition(async () => {
      const res = await retryAdEventAction(id);
      setFeedback(res);
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
        <p className="text-xs text-gray-500">
          Mencatat setiap event konversi server-side (Checkout &amp; PAID). Event dengan{" "}
          <code>event_id</code> yang sama otomatis ditolak agar tidak pernah terduplikasi.
        </p>
      </div>

      {feedback && (
        <div
          className={`mx-4 mt-3 rounded-lg border px-3 py-2 text-xs ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {events.length === 0 ? (
        <p className="p-4 text-xs text-gray-500">
          Belum ada log konversi server-side. Log akan muncul otomatis saat ada checkout atau
          pembayaran PAID.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-gray-600">
                <th className="px-4 py-2 font-semibold">Event</th>
                <th className="px-4 py-2 font-semibold">Order</th>
                <th className="px-4 py-2 font-semibold">Status</th>
                <th className="px-4 py-2 font-semibold">Percobaan</th>
                <th className="px-4 py-2 font-semibold">Keterangan</th>
                <th className="px-4 py-2 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-2.5 font-semibold text-gray-900">{ev.eventName}</td>
                  <td className="px-4 py-2.5 font-mono text-gray-700">{ev.orderNumber ?? "-"}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        ev.status === "sent"
                          ? "bg-emerald-50 text-emerald-700"
                          : ev.status === "failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {ev.status === "sent"
                        ? "Terkirim"
                        : ev.status === "failed"
                          ? "Gagal"
                          : "Proses"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{ev.attempts}x</td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-gray-600">
                    {ev.lastError ? ev.lastError : ev.traceId ? `trace: ${ev.traceId}` : "OK"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {ev.status === "failed" ? (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleRetry(ev.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Kirim Ulang
                      </button>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
