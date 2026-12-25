"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, ShoppingCart } from "lucide-react";
import { SafeImg } from "@/components/ui/safe-img";
import { rp } from "@/lib/money";
import { withNoOngkir } from "@/lib/no-ongkir";
import { PromoCountdown } from "@/components/shop/promo-countdown";
import type { ProductDetail } from "@/server/queries/products";

export function BuyBox({ product, wa, noOngkir = false }: { product: ProductDetail; wa?: string; noOngkir?: boolean }) {
  const router = useRouter();
  const colors = useMemo(() => [...new Set(product.variants.map((v) => v.color))], [product.variants]);
  const sizes = useMemo(() => [...new Set(product.variants.map((v) => v.size))], [product.variants]);
  const [color, setColor] = useState(colors[0] ?? "");
  const [size, setSize] = useState(sizes[0] ?? "");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [mode, setMode] = useState<"cart" | "buy" | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const variant = product.variants.find((v) => v.color === color && v.size === size);
  const price = (variant?.price ?? product.basePrice) || 0;
  const comparePrice = variant?.comparePrice ?? product.comparePrice;
  const promo = variant?.activePromo ?? product.activePromo;
  const closed = product.saleType === "preorder" && !product.poOpen;
  const disc =
    comparePrice && comparePrice > price
      ? Math.round((1 - price / comparePrice) * 100)
      : 0;

  async function add(to: "/keranjang" | "/checkout") {
    if (!variant) return;
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ variantId: variant.id, quantity: qty }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error ?? "Gagal menambahkan");
      return;
    }
    setMode(null);
    router.refresh();
    if (to === "/checkout") router.push(withNoOngkir("/checkout", noOngkir));
    else setMsg("✓ Masuk keranjang");
  }

  return (
    <>
      <div className="bg-white p-3">
        <div className="flex items-baseline gap-2">
          <b className="text-2xl text-secondary">{rp(price)}</b>
          {comparePrice && comparePrice > price && (
            <>
              <s className="text-sm text-gray-400">{rp(comparePrice)}</s>
              <span className="rounded bg-secondary-soft px-1.5 text-xs font-bold text-secondary">
                -{disc}%
              </span>
            </>
          )}
        </div>
        {promo && (
          <div className="mt-2">
            <PromoCountdown endsAt={promo.endsAt} label={promo.badgeLabel || promo.name} />
          </div>
        )}
        {msg && <p className="mt-2 text-xs font-semibold text-primary">{msg}</p>}
      </div>

      <button
        type="button"
        onClick={() => setMode("cart")}
        className="mt-px flex w-full gap-2 bg-white p-3 text-left text-sm"
      >
        <span className="w-20 shrink-0 text-gray-500">Variasi</span>
        <span className="flex-1 text-foreground">
          {colors.length} warna, {sizes.length} ukuran · {color}, {size}
        </span>
        <span className="text-gray-400">›</span>
      </button>

      <div className="fbar flex h-14 border-t bg-white">
        <a
          href={wa ? `https://wa.me/${wa}` : "#"}
          target="_blank"
          rel="noreferrer"
          className="flex w-16 flex-col items-center justify-center border-r text-[11px] font-semibold text-gray-600"
        >
          <MessageCircle size={20} />
          Chat
        </a>
        <button
          type="button"
          disabled={closed}
          onClick={() => setMode("cart")}
          className="flex w-28 flex-col items-center justify-center bg-primary-soft text-[11px] font-bold text-primary disabled:opacity-40"
        >
          <ShoppingCart size={20} />
          + Keranjang
        </button>
        <button
          type="button"
          disabled={closed}
          onClick={() => setMode("buy")}
          className="flex-1 bg-secondary text-sm font-bold text-white disabled:opacity-40"
        >
          {closed ? "PO ditutup" : product.saleType === "preorder" ? "Pre-Order Sekarang" : "Beli Sekarang"}
        </button>
      </div>

      {mode && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50"
          onClick={() => setMode(null)}
        >
          <div
            className="rise flex max-h-[88vh] w-full max-w-[430px] flex-col rounded-t-2xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <b>Pilih variasi</b>
              <button
                type="button"
                onClick={() => setMode(null)}
                className="px-2 text-lg text-gray-400"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4">
              <div className="mb-4 flex gap-3">
                <SafeImg
                  src={product.images[0]?.url}
                  alt={product.name}
                  className="h-20 w-20 rounded-theme-sm object-cover"
                />
                <div>
                  <b className="text-lg text-secondary">{rp(price)}</b>
                  {comparePrice && comparePrice > price && (
                    <div className="flex items-center gap-1.5">
                      <s className="text-xs text-gray-400">{rp(comparePrice)}</s>
                      <span className="text-xs font-bold text-secondary">-{disc}%</span>
                    </div>
                  )}
                  {promo && <PromoCountdown endsAt={promo.endsAt} label={promo.badgeLabel || promo.name} />}
                  <div className="text-sm text-gray-500">
                    {product.saleType === "preorder"
                      ? `Kuota PO tersisa: ${product.poQuota ? Math.max(0, product.poQuota - product.poOrderedCount) : "tanpa batas"}`
                      : `Stok: ${variant?.available ?? 0}`}
                  </div>
                  <div className="text-xs text-gray-400">
                    {color} · {size}
                  </div>
                </div>
              </div>

              <b className="text-sm">Warna</b>
              <div className="mb-4 mt-2 flex flex-wrap gap-2">
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      color === c
                        ? "border-primary bg-primary-soft font-bold text-primary"
                        : "border-gray-300 bg-white text-gray-700"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <b className="text-sm">Ukuran</b>
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="text-xs font-semibold text-primary"
                >
                  {showGuide ? "Tutup panduan" : "Panduan Ukuran"}
                </button>
              </div>
              {showGuide && (
                <div className="mt-2 overflow-hidden rounded-theme-sm border text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-2 py-1.5">Ukuran</th>
                        <th className="px-2 py-1.5">Lebar</th>
                        <th className="px-2 py-1.5">Panjang</th>
                        <th className="px-2 py-1.5">Usia</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr><td className="px-2 py-1 font-semibold">S</td><td className="px-2 py-1">30 cm</td><td className="px-2 py-1">42 cm</td><td className="px-2 py-1">2–3 th</td></tr>
                      <tr><td className="px-2 py-1 font-semibold">M</td><td className="px-2 py-1">33 cm</td><td className="px-2 py-1">46 cm</td><td className="px-2 py-1">4–5 th</td></tr>
                      <tr><td className="px-2 py-1 font-semibold">L</td><td className="px-2 py-1">36 cm</td><td className="px-2 py-1">50 cm</td><td className="px-2 py-1">6–7 th</td></tr>
                      <tr><td className="px-2 py-1 font-semibold">XL</td><td className="px-2 py-1">39 cm</td><td className="px-2 py-1">54 cm</td><td className="px-2 py-1">8–9 th</td></tr>
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mb-4 mt-2 flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const v = product.variants.find((x) => x.color === color && x.size === s);
                  const out = !v || (product.saleType !== "preorder" && v.available <= 0);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={out}
                      onClick={() => setSize(s)}
                      className={`rounded-full border px-3 py-1 text-xs ${
                        size === s
                          ? "border-primary bg-primary-soft font-bold text-primary"
                          : "border-gray-300 bg-white text-gray-700"
                      } ${out ? "line-through opacity-40" : ""}`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between">
                <b className="text-sm">Jumlah</b>
                <div className="inline-flex items-center overflow-hidden rounded-theme-sm border">
                  <button
                    type="button"
                    aria-label="Kurangi"
                    className="h-8 w-8 text-lg"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>
                  <span className="w-9 border-x text-center text-sm leading-8">{qty}</span>
                  <button
                    type="button"
                    aria-label="Tambah"
                    className="h-8 w-8 text-lg"
                    onClick={() => setQty((q) => q + 1)}
                  >
                    +
                  </button>
                </div>
              </div>

              {msg && <p className="mt-3 text-xs text-red-600">{msg}</p>}
            </div>

            <div className="border-t p-3">
              <button
                type="button"
                disabled={!variant || closed || busy}
                onClick={() => void add(mode === "buy" ? "/checkout" : "/keranjang")}
                className={`w-full rounded-theme-sm py-3 text-sm font-bold text-white disabled:opacity-40 ${
                  mode === "buy" ? "bg-secondary" : "bg-primary"
                }`}
              >
                {busy
                  ? "Memproses..."
                  : mode === "buy"
                    ? product.saleType === "preorder"
                      ? "Pre-Order Sekarang"
                      : "Beli Sekarang"
                    : "Masukkan Keranjang"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
