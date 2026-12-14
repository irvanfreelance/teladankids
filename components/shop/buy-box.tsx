"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { rp } from "@/lib/money";
import type { ProductDetail } from "@/server/queries/products";

export function BuyBox({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const colors = [...new Set(product.variants.map((v) => v.color))];
  const [color, setColor] = useState(colors[0] ?? "");
  const sizes = product.variants.filter((v) => v.color === color);
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const variant = useMemo(() => product.variants.find((v) => v.color === color && v.size === size), [product.variants, color, size]);
  const closed = product.saleType === "preorder" && !product.poOpen;

  async function add(next: "/keranjang" | "/checkout") {
    if (!variant) return;
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ variantId: variant.id, quantity: qty }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error?.message ?? "Gagal menambah keranjang");
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <p className="text-2xl font-extrabold text-primary">{rp(variant?.price ?? product.basePrice)}</p>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button key={c} type="button" onClick={() => { setColor(c); setSize(""); }} className={`rounded-full border px-3 py-1 text-sm ${c === color ? "border-primary bg-primary-soft font-bold" : "border-gray-300"}`}>{c}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {sizes.map((v) => (
          <button key={v.id} type="button" disabled={v.available < 1} onClick={() => setSize(v.size)} className={`rounded-theme-sm border px-3 py-1 text-sm disabled:opacity-40 ${v.size === size ? "border-primary bg-primary-soft font-bold" : "border-gray-300"}`}>
            {v.size}{v.available < 1 ? " habis" : product.saleType === "ready" ? ` · sisa ${v.available}` : ""}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className="h-9 w-9 rounded-theme-sm border" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
        <span className="w-8 text-center font-bold">{qty}</span>
        <button type="button" className="h-9 w-9 rounded-theme-sm border" onClick={() => setQty((q) => q + 1)}>+</button>
      </div>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <div className="fixed inset-x-0 bottom-0 z-30 flex h-14 border-t bg-white">
        <button type="button" disabled={!variant || closed || busy} onClick={() => void add("/keranjang")} className="flex w-28 flex-col items-center justify-center text-[11px] font-bold text-primary disabled:opacity-40">
          + Keranjang
        </button>
        <button type="button" disabled={!variant || closed || busy} onClick={() => void add("/checkout")} className="flex-1 bg-secondary font-bold text-on-secondary disabled:opacity-40">
          {closed ? "PO ditutup" : "Beli sekarang"}
        </button>
      </div>
    </div>
  );
}
