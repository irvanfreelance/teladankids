"use client";

import { SafeImg } from "@/components/ui/safe-img";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { rp } from "@/lib/money";
import { FreeShippingBar } from "@/components/shop/free-shipping-bar";

interface Area { id: number; label: string }
interface SavedAddress {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  areaId: number;
  areaLabel: string;
  isDefault: boolean;
}
interface AccountInfo {
  loggedIn: boolean;
  user: { name: string; email: string; phone: string } | null;
  addresses: SavedAddress[];
}
interface Rate { courier: string; courierName: string; service: string; description: string; cost: number; originalCost?: number; shippingDiscount?: number; etd: string }
interface CartLine { productName: string; quantity: number; price: number; comparePrice: number | null; lineTotal: number }
interface FreeShippingInfo { message: string | null; progressPct: number }
interface Method {
  code: string;
  name: string;
  logoUrl: string | null;
  type: string;
  adminFeeFlat: number;
  adminFeePct: number;
}

const STORAGE_KEY = "teladankids_checkout_form";
const TEST_RATES: Rate[] = [
  { courier: "jne", courierName: "JNE", service: "REG", description: "Layanan Reguler", cost: 0, etd: "2-3 hari" },
];

export function CheckoutForm({ noOngkir }: { noOngkir: boolean }) {
  const router = useRouter();
  const [weight, setWeight] = useState(200);
  const [subtotal, setSubtotal] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [savings, setSavings] = useState(0);
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [freeShipping, setFreeShipping] = useState<FreeShippingInfo | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [areaQuery, setAreaQuery] = useState("");
  const [areas, setAreas] = useState<Area[]>([]);
  const [searchingArea, setSearchingArea] = useState(false);
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);
  const [rates, setRates] = useState<Rate[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [pick, setPick] = useState("");
  const [methods, setMethods] = useState<Method[]>([]);
  const [pay, setPay] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [selectedSavedId, setSelectedSavedId] = useState<number | null>(null);
  const submittingRef = useRef(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function saveToStorage(patch?: Partial<{
    name: string;
    phone: string;
    email: string;
    address: string;
    note: string;
    selectedArea: Area | null;
    pick: string;
    pay: string;
  }>) {
    try {
      const payload = {
        name,
        phone,
        email,
        address,
        note,
        selectedArea,
        pick,
        pay,
        ...patch,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }

  function applyRates(data: Rate[], preferredPick?: string) {
    const nextRates = noOngkir ? data.map((r) => ({ ...r, originalCost: r.originalCost ?? r.cost, cost: 0, shippingDiscount: r.originalCost ?? r.cost })) : data;
    setRates(nextRates);
    const nextPick = preferredPick && nextRates.some((r) => `${r.courier}|${r.service}` === preferredPick)
      ? preferredPick
      : (nextRates[0] ? `${nextRates[0].courier}|${nextRates[0].service}` : "");
    setPick(nextPick);
    return nextPick;
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/cart").then((r) => r.json()).then((d) => {
      if (cancelled) return;
      setWeight(d.weight || 200);
      setSubtotal(d.subtotal || 0);
      setSavings(d.savings || 0);
      setCartLines(d.lines ?? []);
      setFreeShipping(d.freeShipping ?? null);
    });
    void fetch("/api/payments/methods").then((r) => r.json()).then((d) => {
      if (cancelled || !Array.isArray(d)) return;
      setMethods(d);
      setPay((prev) => prev || d[0]?.code || "");
    });
    const restoreTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.name) setName(saved.name);
          if (saved.phone) setPhone(saved.phone);
          if (saved.email) setEmail(saved.email);
          if (saved.address) setAddress(saved.address);
          if (saved.note) setNote(saved.note);
          if (saved.pay) setPay(saved.pay);
          if (saved.selectedArea?.id) {
            void selectArea(saved.selectedArea, saved.pick);
          }
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    void fetch("/api/account/me").then((r) => r.json()).then((acc: AccountInfo) => {
      if (cancelled || !acc?.loggedIn) return;
      setAccount(acc);
      const def = acc.addresses.find((a) => a.isDefault) ?? acc.addresses[0];
      if (def) {
        setSelectedSavedId(def.id);
        setName((prev) => prev || def.recipientName);
        setPhone((prev) => prev || def.phone);
        setEmail((prev) => prev || acc.user?.email || "");
        setAddress((prev) => prev || def.addressLine);
        setSelectedArea((prev) => {
          if (prev) return prev;
          const area = { id: def.areaId, label: def.areaLabel };
          void selectArea(area);
          return area;
        });
      } else if (acc.user) {
        setName((prev) => prev || acc.user?.name || "");
        setPhone((prev) => prev || acc.user?.phone || "");
        setEmail((prev) => prev || acc.user?.email || "");
      }
    });
    return () => {
      cancelled = true;
      window.clearTimeout(restoreTimer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleAreaInput(q: string) {
    setAreaQuery(q);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (q.trim().length < 3) {
      setAreas([]);
      setSearchingArea(false);
      return;
    }
    setSearchingArea(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/shipping/areas?q=" + encodeURIComponent(q.trim()));
        const data = await res.json();
        if (Array.isArray(data)) setAreas(data);
        else setMsg(data.error?.message ?? "Wilayah gagal dimuat");
      } finally {
        setSearchingArea(false);
      }
    }, 300);
  }

  async function selectArea(area: Area, preferredPick?: string) {
    setSelectedArea(area);
    setAreas([]);
    setAreaQuery("");
    setMsg("");
    setLoadingRates(true);
    saveToStorage({ selectedArea: area });
    try {
      const res = await fetch("/api/shipping/rates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ areaId: area.id, weightGram: weight }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data) || data.length === 0) {
        if (noOngkir) {
          let quoted = TEST_RATES;
          try {
            const quoteRes = await fetch("/api/checkout/quote", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ areaId: area.id, noOngkir: true }),
            });
            const quote = await quoteRes.json();
            if (quoteRes.ok && Array.isArray(quote.rates) && quote.rates.length) quoted = quote.rates;
          } catch {
            // tetap pakai tarif uji
          }
          const nextPick = applyRates(quoted, preferredPick);
          saveToStorage({ selectedArea: area, pick: nextPick });
          return;
        }
        setRates([]);
        setPick("");
        setMsg(data.error?.message ?? "Ongkir gagal dimuat");
        return;
      }
      let quoted = data as Rate[];
      try {
        const quoteRes = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ areaId: area.id, noOngkir }),
        });
        const quote = await quoteRes.json();
        if (quoteRes.ok && Array.isArray(quote.rates) && quote.rates.length) {
          quoted = quote.rates;
          setDiscount(quote.discount || 0);
          setFreeShipping(quote.freeShipping ?? null);
        }
      } catch {
        // tetap pakai tarif asli jika kuotasi subsidi gagal
      }
      const nextPick = applyRates(quoted, preferredPick);
      saveToStorage({ selectedArea: area, pick: nextPick });
    } catch {
      if (noOngkir) {
        const nextPick = applyRates(TEST_RATES, preferredPick);
        saveToStorage({ selectedArea: area, pick: nextPick });
        return;
      }
      setRates([]);
      setPick("");
      setMsg("Ongkir gagal dimuat");
    } finally {
      setLoadingRates(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || busy) return;
    saveToStorage();
    const [pickedCourier, pickedService] = pick.split("|");
    const courier = pickedCourier || (noOngkir ? "jne" : "");
    const service = pickedService || (noOngkir ? "REG" : "");
    if (!selectedArea || !courier) {
      setMsg("Pilih kecamatan dan kurir pengiriman terlebih dahulu.");
      return;
    }
    submittingRef.current = true;
    setMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          recipientName: name,
          phone,
          email,
          addressLine: address,
          areaId: selectedArea.id,
          courier,
          service,
          note: note || undefined,
          noOngkir,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        submittingRef.current = false;
        setBusy(false);
        setMsg(data.error?.message ?? "Checkout gagal");
        return;
      }
      const payRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderNumber: data.orderNumber, paymentCode: pay }),
      });
      if (!payRes.ok) {
        const err = await payRes.json();
        setMsg(err.error?.message ?? "Pesanan dibuat, pembayaran gagal. Buka halaman bayar untuk mencoba lagi.");
      }
      router.push("/bayar/" + data.orderNumber);
    } catch {
      submittingRef.current = false;
      setBusy(false);
      setMsg("Terjadi kesalahan jaringan. Silakan coba lagi.");
    }
  }

  const chosenRate = rates.find((r) => `${r.courier}|${r.service}` === pick);
  const chosenMethod = methods.find((m) => m.code === pay);
  const originalShipping = noOngkir ? (chosenRate?.originalCost ?? 0) : (chosenRate?.originalCost ?? chosenRate?.cost ?? 0);
  const shippingDiscount = noOngkir ? originalShipping : (chosenRate?.shippingDiscount ?? 0);
  const shippingCost = Math.max(0, originalShipping - shippingDiscount);
  const adminFee = chosenMethod ? chosenMethod.adminFeeFlat + Math.floor(((subtotal - discount + shippingCost) * chosenMethod.adminFeePct) / 100) : 0;
  const grandTotal = Math.max(0, subtotal - discount + originalShipping - shippingDiscount + adminFee);
  const showShippingAmount = noOngkir ? Boolean(selectedArea) : Boolean(chosenRate);

  return (
    <form onSubmit={submit} className="space-y-3 px-4 pt-4 pb-28">
      <div className="px-0.5">
        <h1 className="text-xl font-extrabold text-gray-900">Checkout</h1>
        {noOngkir && (
          <p className="mt-1 inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            Testing: Gratis Ongkir (no_ongkir=1)
          </p>
        )}
        {!noOngkir && (
          <div className="mt-2">
            <FreeShippingBar message={freeShipping?.message} progressPct={freeShipping?.progressPct ?? 0} />
          </div>
        )}
        <p className="mt-0.5 text-xs text-gray-500">
          Subtotal {rp(subtotal)}.{" "}
          {account?.loggedIn ? (
            <>
              Masuk sebagai <b className="text-gray-800">{account.user?.name || account.user?.email}</b> ·{" "}
              <a className="font-bold text-red-600 hover:underline" href={`/api/auth/signout?callbackUrl=${encodeURIComponent(noOngkir ? "/checkout?no_ongkir=1" : "/checkout")}`}>
                Keluar
              </a>
            </>
          ) : (
            <>
              Bisa lanjut tanpa akun, atau{" "}
              <a className="font-bold text-primary" href="/masuk">masuk dengan Google</a>.
            </>
          )}
        </p>
      </div>

      {/* Alamat Pengiriman */}
      <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <h2 className="mb-3 text-sm font-extrabold text-gray-900">Alamat Pengiriman</h2>
        {account?.loggedIn && account.addresses.length > 0 && (
          <div className="mb-3">
            <span className="mb-1.5 block text-xs font-bold text-gray-700">Pilih alamat tersimpan</span>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {account.addresses.map((a) => {
                const active = selectedSavedId === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setSelectedSavedId(a.id);
                      setName(a.recipientName);
                      setPhone(a.phone);
                      setAddress(a.addressLine);
                      const area = { id: a.areaId, label: a.areaLabel };
                      void selectArea(area);
                    }}
                    className={`shrink-0 rounded-theme-sm border px-3 py-2 text-left text-xs transition ${
                      active ? "border-primary bg-primary-soft font-bold text-primary" : "border-gray-200 bg-white text-gray-700"
                    }`}
                  >
                    <span className="block font-bold">
                      {a.label} {a.isDefault ? "(Utama)" : ""}
                    </span>
                    <span className="block max-w-[180px] truncate text-[11px] text-gray-500">
                      {a.recipientName}
                    </span>
                    <span className="block max-w-[180px] truncate text-[11px] text-gray-400">
                      {a.addressLine}, {a.areaLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <Field label="Nama penerima"><Input name="name" required value={name} onChange={(e) => { setName(e.target.value); saveToStorage({ name: e.target.value }); }} placeholder="Nama lengkap penerima" /></Field>
        <Field label="No. HP WhatsApp"><Input name="phone" required inputMode="tel" value={phone} onChange={(e) => { setPhone(e.target.value); saveToStorage({ phone: e.target.value }); }} placeholder="08xxxxxxxxxx" /></Field>
        <Field label="Email (opsional)"><Input name="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); saveToStorage({ email: e.target.value }); }} placeholder="email@contoh.com" /></Field>

        <div className="relative mb-3">
          <span className="mb-1 block text-xs font-bold text-gray-700">Kecamatan / Kota Tujuan</span>
          {selectedArea ? (
            <div className="flex items-center justify-between gap-2 rounded-theme-sm border border-primary/40 bg-primary-soft px-3 py-2 text-sm">
              <span className="font-semibold text-gray-800">{selectedArea.label}</span>
              <button
                type="button"
                onClick={() => { setSelectedArea(null); setRates([]); setPick(""); }}
                className="shrink-0 text-xs font-bold text-primary hover:underline"
              >
                Ubah
              </button>
            </div>
          ) : (
            <>
              <Input
                value={areaQuery}
                placeholder="Ketik nama kecamatan/kota (min. 3 huruf)"
                onChange={(e) => handleAreaInput(e.target.value)}
              />
              {searchingArea && <p className="mt-1 text-xs text-gray-400">Mencari wilayah...</p>}
              {areas.length > 0 && (
                <div className="mt-1 max-h-48 overflow-y-auto rounded-theme-sm border border-gray-200 bg-white shadow-md">
                  {areas.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => void selectArea(a)}
                      className="block w-full border-b border-gray-100 px-3 py-2.5 text-left text-sm text-gray-800 last:border-b-0 hover:bg-primary-soft"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <Field label="Alamat lengkap"><Input name="address" required value={address} onChange={(e) => { setAddress(e.target.value); saveToStorage({ address: e.target.value }); }} placeholder="Nama jalan, no. rumah, RT/RW, patokan" /></Field>
        <Field label="Catatan untuk penjual (opsional)"><Input name="note" value={note} onChange={(e) => { setNote(e.target.value); saveToStorage({ note: e.target.value }); }} placeholder="Contoh: warna cadangan, titip satpam" /></Field>
      </section>

      {/* Opsi Pengiriman */}
      <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <h2 className="mb-3 text-sm font-extrabold text-gray-900">Opsi Pengiriman</h2>
        {!selectedArea ? (
          <p className="rounded-theme-sm bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
            Pilih kecamatan tujuan di atas untuk melihat pilihan kurir dan ongkos kirim.
          </p>
        ) : loadingRates ? (
          <p className="rounded-theme-sm bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
            Menghitung ongkos kirim...
          </p>
        ) : rates.length === 0 ? (
          <p className="rounded-theme-sm bg-red-50 px-3 py-2.5 text-xs text-red-600">
            Kurir tidak tersedia untuk wilayah ini.
          </p>
        ) : (
          <div className="space-y-2">
            {rates.map((r) => {
              const id = `${r.courier}|${r.service}`;
              const active = pick === id;
              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-center justify-between rounded-theme-sm border p-3 text-sm transition ${
                    active ? "border-primary bg-primary-soft" : "border-gray-200 bg-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input type="radio" name="rate" checked={active} onChange={() => { setPick(id); saveToStorage({ pick: id }); }} className="accent-primary" />
                    <span>
                      <span className="block font-bold text-gray-900">{r.courierName} {r.service}</span>
                      {r.etd && <span className="block text-xs text-gray-500">Estimasi {r.etd}</span>}
                    </span>
                  </span>
                  <span className="text-right font-extrabold text-secondary">
                    {(r.shippingDiscount ?? 0) > 0 && (r.originalCost ?? r.cost) > 0 ? (
                      <>
                        <s className="mr-1 text-xs font-normal text-gray-400">{rp(r.originalCost ?? r.cost)}</s>
                        {r.cost === 0 ? "Gratis" : rp(r.cost)}
                      </>
                    ) : (
                      rp(noOngkir ? 0 : r.cost)
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </section>

      {/* Metode Pembayaran */}
      <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <h2 className="mb-3 text-sm font-extrabold text-gray-900">Metode Pembayaran</h2>
        <div className="space-y-3">
          {Array.from(new Set(methods.map((m) => m.type))).map((type) => {
            const group = methods.filter((m) => m.type === type);
            if (!group.length) return null;
            const title = type === "qr_code" ? "QRIS" : type === "va" ? "Virtual Account" : "E-Wallet";
            return (
              <div key={type} className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400">{title}</p>
                {group.map((m) => {
                  const fee = m.adminFeeFlat + Math.floor(((subtotal + shippingCost) * m.adminFeePct) / 100);
                  const active = pay === m.code;
                  return (
                    <label
                      key={m.code}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-theme-sm border p-3 text-sm transition ${
                        active ? "border-primary bg-primary-soft" : "border-gray-200 bg-white"
                      }`}
                    >
                      <input type="radio" name="pay" checked={active} onChange={() => { setPay(m.code); saveToStorage({ pay: m.code }); }} className="accent-primary" />
                      {m.logoUrl && <SafeImg src={m.logoUrl} alt={m.name} variant="payment" className="h-6 w-10 object-contain" />}
                      <span className="font-bold text-gray-900">{m.name}</span>
                      {fee > 0 && <span className="ml-auto text-xs text-gray-500">+{rp(fee)}</span>}
                    </label>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {/* Ringkasan Pembayaran */}
      <section className="rounded-theme border border-gray-100 bg-white p-4 text-sm shadow-xs">
        <h2 className="mb-2.5 text-sm font-extrabold text-gray-900">Rincian Pembayaran</h2>
        <div className="space-y-1.5 text-gray-600">
          {cartLines.map((line, i) => (
            <div key={`${line.productName}-${i}`} className="flex justify-between text-xs">
              <span className="truncate pr-2">{line.productName} × {line.quantity}</span>
              <span>
                {rp(line.lineTotal)}
                {line.comparePrice && line.comparePrice > line.price && (
                  <s className="ml-1 text-gray-400">{rp(line.comparePrice * line.quantity)}</s>
                )}
              </span>
            </div>
          ))}
          {savings > 0 && (
            <div className="flex justify-between text-secondary">
              <span>Kamu hemat</span>
              <span>{rp(savings)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Subtotal Produk</span>
            <span>{rp(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between">
              <span>Diskon voucher</span>
              <span>-{rp(discount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Ongkir</span>
            <span>{showShippingAmount ? rp(originalShipping) : "-"}</span>
          </div>
          {shippingDiscount > 0 && (
            <div className="flex justify-between text-secondary">
              <span>Subsidi Gratis Ongkir</span>
              <span>-{rp(shippingDiscount)}</span>
            </div>
          )}
          {adminFee > 0 && (
            <div className="flex justify-between">
              <span>Biaya Layanan</span>
              <span>{rp(adminFee)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-extrabold text-gray-900">
            <span>Total Bayar</span>
            <span className="text-secondary">{rp(grandTotal)}</span>
          </div>
        </div>
      </section>

      {msg && <p className="rounded-theme-sm bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{msg}</p>}

      <div className="fbar flex items-center gap-3 border-t border-gray-200 bg-white px-4 py-3 shadow-lg">
        <div className="flex-1">
          <p className="text-xs text-gray-500">Total Bayar</p>
          <p className="text-base font-extrabold text-secondary">{rp(grandTotal)}</p>
        </div>
        <Button disabled={busy} type="submit" className="px-6 py-2.5">
          {busy ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Memproses...</span>
            </>
          ) : (
            "Buat pesanan"
          )}
        </Button>
      </div>
      {busy && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[1px]">
          <div className="mx-4 w-full max-w-xs rounded-theme bg-white p-6 text-center shadow-xl">
            <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
            <p className="text-sm font-extrabold text-gray-900">Memproses Pesanan</p>
            <p className="mt-1 text-xs text-gray-500">Menyiapkan pembayaran, mohon tunggu...</p>
          </div>
        </div>
      )}
    </form>
  );
}
