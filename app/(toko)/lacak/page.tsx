"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/status";

export default function TrackPage() {
  const [result, setResult] = useState<string>("");
  const [err, setErr] = useState("");

  async function submit(form: FormData) {
    setErr("");
    const res = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber: form.get("order"), phone: form.get("phone") }),
    });
    const data = await res.json();
    if (!res.ok) { setResult(""); setErr(data.error?.message ?? "Tidak ditemukan"); return; }
    const label = ORDER_STATUS_LABEL[data.status as OrderStatus] ?? data.status;
    const lines = (data.history as { to: string; at: string }[]).map((h) => `${ORDER_STATUS_LABEL[h.to as OrderStatus] ?? h.to} · ${h.at}`);
    const track = (data.tracking as { time: string; description: string }[]).map((t) => `${t.time} ${t.description}`);
    setResult([`Status: ${label}`, data.waybill ? `Resi: ${data.waybill}` : "", ...lines, ...track].filter(Boolean).join("\n"));
  }

  return (
    <form action={submit} className="mx-auto max-w-md">
      <h1 className="mb-3 text-xl font-extrabold">Cek status pesanan</h1>
      <Field label="Nomor pesanan"><Input name="order" required /></Field>
      <Field label="Nomor HP"><Input name="phone" required /></Field>
      <Button type="submit">Cek</Button>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      {result && <pre className="mt-4 whitespace-pre-wrap rounded-theme bg-white p-4 text-sm">{result}</pre>}
    </form>
  );
}
