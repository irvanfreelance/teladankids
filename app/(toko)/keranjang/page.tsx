"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SafeImg } from "@/components/ui/safe-img";
import { Button } from "@/components/ui/button";
import { rp } from "@/lib/money";

interface Line {
  variantId: number;
  productName: string;
  color: string;
  size: string;
  quantity: number;
  lineTotal: number;
  imageUrl: string | null;
  saleType: string;
  poEstShipDate: string | null;
}

export default function CartPage() {
  const [lines, setLines] = useState<Line[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [mixed, setMixed] = useState(false);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/cart");
    const data = await res.json();
    setLines(data.lines ?? []);
    setSubtotal(data.subtotal ?? 0);
    setMixed(Boolean(data.mixed));
  }
  useEffect(() => { void load(); }, []);

  async function qty(variantId: number, quantity: number) {
    const res = await fetch("/api/cart", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ variantId, quantity }) });
    const data = await res.json();
    if (!res.ok) setMsg(data.error?.message ?? "Gagal");
    else { setMsg(""); setLines(data.lines); setSubtotal(data.subtotal); setMixed(data.mixed); }
  }

  async function voucher() {
    const res = await fetch("/api/vouchers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
    const data = await res.json();
    setMsg(res.ok ? "Voucher dipakai" : data.error?.message ?? "Voucher gagal");
  }

  return (
    <div className="space-y-4 pb-20">
      <h1 className="text-xl font-extrabold">Keranjang</h1>
      {mixed && <p className="rounded-theme bg-red-50 p-3 text-sm text-red-700">Keranjang berisi Pre-Order dan Ready Stock. Kosongkan salah satu sebelum checkout.</p>}
      {lines.length === 0 && <p className="text-gray-500">Keranjang masih kosong.</p>}
      {lines.map((l) => (
        <div key={l.variantId} className="flex gap-3 rounded-theme bg-white p-3">
          <SafeImg src={l.imageUrl} alt="" className="h-20 w-20 rounded-theme-sm object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{l.productName}</p>
            <p className="text-xs text-gray-500">{l.color} / {l.size}{l.saleType === "preorder" ? " · Pre-Order" : ""}</p>
            <p className="font-bold text-primary">{rp(l.lineTotal)}</p>
            <div className="mt-1 flex gap-2">
              <button type="button" onClick={() => qty(l.variantId, l.quantity - 1)}>−</button>
              <span>{l.quantity}</span>
              <button type="button" onClick={() => qty(l.variantId, l.quantity + 1)}>+</button>
              <button type="button" className="text-xs text-red-600" onClick={() => qty(l.variantId, 0)}>Hapus</button>
            </div>
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Kode voucher" className="flex-1 rounded-theme-sm border px-3 py-2 text-sm" />
        <Button type="button" variant="outline" onClick={voucher}>Pakai</Button>
      </div>
      {msg && <p className="text-sm">{msg}</p>}
      <div className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center border-t bg-white pl-4">
        <p className="flex-1 text-sm">Total <b className="text-secondary">{rp(subtotal)}</b></p>
        <Link href="/checkout" className={`flex h-full items-center bg-secondary px-6 font-bold text-on-secondary ${!lines.length || mixed ? "pointer-events-none opacity-40" : ""}`}>Checkout</Link>
      </div>
    </div>
  );
}
