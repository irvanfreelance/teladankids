"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function PayActions({
  orderNumber,
  methods,
  snapToken,
  currentCode,
  clientKey = "",
  isProduction = false,
}: {
  orderNumber: string;
  methods: { code: string; label: string }[];
  snapToken: string | null;
  currentCode?: string | null;
  clientKey?: string;
  isProduction?: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState(currentCode ?? methods[0]?.code ?? "qris");
  const [msg, setMsg] = useState("");
  const [checkMsg, setCheckMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const openedRef = useRef<string | null>(null);
  const snapOpenRef = useRef(false);

  useEffect(() => {
    const t = setInterval(() => {
      if (!snapOpenRef.current) router.refresh();
    }, 5000);
    return () => clearInterval(t);
  }, [router]);

  function openSnap(token: string) {
    const snap = (window as unknown as {
      snap?: {
        pay: (
          t: string,
          opts?: {
            onSuccess?: () => void;
            onPending?: () => void;
            onError?: () => void;
            onClose?: () => void;
          },
        ) => void;
      };
    }).snap;
    if (!snap) return;
    snapOpenRef.current = true;
    snap.pay(token, {
      onSuccess: () => { snapOpenRef.current = false; router.refresh(); },
      onPending: () => { snapOpenRef.current = false; router.refresh(); },
      onError: () => { snapOpenRef.current = false; router.refresh(); },
      onClose: () => { snapOpenRef.current = false; router.refresh(); },
    });
  }

  useEffect(() => {
    if (!snapToken || openedRef.current === snapToken) return;
    openedRef.current = snapToken;
    if ((window as unknown as { snap?: unknown }).snap) {
      openSnap(snapToken);
      return;
    }
    const s = document.createElement("script");
    s.src = isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    s.dataset.clientKey = clientKey;
    s.onload = () => openSnap(snapToken);
    document.body.appendChild(s);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapToken]);

  async function retry() {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderNumber, paymentCode: code }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error?.message ?? "Gagal memproses pembayaran");
      else router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function checkPaid() {
    setChecking(true);
    setCheckMsg("");
    router.refresh();
    window.setTimeout(() => {
      setChecking(false);
      setCheckMsg("Status diperbarui. Jika pembayaran masih pending setelah transfer, tunggu 1–2 menit lalu cek kembali.");
    }, 1200);
  }

  return (
    <div className="space-y-3 rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
      <Button type="button" onClick={checkPaid} disabled={checking} className="w-full py-2.5">
        {checking ? "Mengecek status..." : "Saya sudah bayar (Cek status)"}
      </Button>
      {checkMsg && <p className="text-center text-xs text-gray-500">{checkMsg}</p>}
      {snapToken && (
        <Button type="button" variant="outline" onClick={() => openSnap(snapToken)} className="w-full py-2.5">
          Buka Popup Pembayaran
        </Button>
      )}
      <details open={!snapToken}>
        <summary className="cursor-pointer text-xs font-bold text-gray-500 hover:text-gray-800">
          {currentCode ? "Ganti metode pembayaran" : "Pilih metode pembayaran"}
        </summary>
        <div className="mt-3 space-y-2">
          <select
            className="w-full rounded-theme-sm border border-gray-300 bg-white px-3 py-2 text-sm"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          >
            {methods.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
          </select>
          <Button type="button" variant={snapToken ? "outline" : "primary"} disabled={busy} onClick={retry} className="w-full">
            {busy ? "Memproses..." : "Bayar / Ganti Metode"}
          </Button>
        </div>
      </details>
      {msg && <p className="text-xs font-medium text-red-600">{msg}</p>}
    </div>
  );
}
