"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function PayActions({
  orderNumber, methods, snapToken,
}: {
  orderNumber: string;
  methods: { code: string; label: string }[];
  snapToken: string | null;
}) {
  const router = useRouter();
  const [code, setCode] = useState(methods[0]?.code ?? "qris");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [router]);

  useEffect(() => {
    if (!snapToken) return;
    const s = document.createElement("script");
    s.src = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    s.dataset.clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "";
    s.onload = () => {
      const snap = (window as unknown as { snap?: { pay: (token: string) => void } }).snap;
      snap?.pay(snapToken);
    };
    document.body.appendChild(s);
  }, [snapToken]);

  async function retry() {
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber, paymentCode: code }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error?.message ?? "Gagal");
    else router.refresh();
  }

  return (
    <div className="space-y-2">
      <select className="w-full rounded-theme-sm border px-3 py-2 text-sm" value={code} onChange={(e) => setCode(e.target.value)}>
        {methods.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
      </select>
      <Button type="button" onClick={retry}>Bayar / ganti metode</Button>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
    </div>
  );
}
