"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { rp } from "@/lib/money";

interface Area { id: number; label: string }
interface Rate { courier: string; courierName: string; service: string; description: string; cost: number; etd: string }
interface Method {
  code: string;
  name: string;
  logoUrl: string | null;
  type: string;
  adminFeeFlat: number;
  adminFeePct: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const [weight, setWeight] = useState(200);
  const [subtotal, setSubtotal] = useState(0);
  const [areas, setAreas] = useState<Area[]>([]);
  const [areaId, setAreaId] = useState<number | null>(null);
  const [rates, setRates] = useState<Rate[]>([]);
  const [pick, setPick] = useState("");
  const [methods, setMethods] = useState<Method[]>([]);
  const [pay, setPay] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/cart").then((r) => r.json()).then((d) => { setWeight(d.weight || 200); setSubtotal(d.subtotal || 0); });
    void fetch("/api/payments/methods").then((r) => r.json()).then((d) => { if (Array.isArray(d)) { setMethods(d); setPay(d[0]?.code ?? ""); } });
  }, []);

  async function searchArea(q: string) {
    if (q.trim().length < 3) return;
    const res = await fetch("/api/shipping/areas?q=" + encodeURIComponent(q));
    const data = await res.json();
    if (Array.isArray(data)) setAreas(data);
    else setMsg(data.error?.message ?? "Wilayah gagal dimuat");
  }

  async function loadRates(id: number) {
    setAreaId(id);
    setMsg("");
    const res = await fetch("/api/shipping/rates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ areaId: id, weightGram: weight }) });
    const data = await res.json();
    if (!res.ok) { setRates([]); setMsg(data.error?.message ?? "Ongkir gagal"); return; }
    setRates(data);
    setPick(data[0] ? `${data[0].courier}|${data[0].service}` : "");
  }

  async function submit(form: FormData) {
    const [courier, service] = pick.split("|");
    if (!areaId || !courier) { setMsg("Pilih wilayah dan kurir"); return; }
    setBusy(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        recipientName: form.get("name"),
        phone: form.get("phone"),
        email: form.get("email") || "",
        addressLine: form.get("address"),
        areaId,
        courier,
        service,
        note: form.get("note") || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) { setBusy(false); setMsg(data.error?.message ?? "Checkout gagal"); return; }
    const payRes = await fetch("/api/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber: data.orderNumber, paymentCode: pay }),
    });
    setBusy(false);
    if (!payRes.ok) {
      const err = await payRes.json();
      setMsg(err.error?.message ?? "Pesanan dibuat, pembayaran gagal. Buka halaman bayar untuk mencoba lagi.");
    }
    router.push("/bayar/" + data.orderNumber);
  }

  const chosen = rates.find((r) => `${r.courier}|${r.service}` === pick);

  return (
    <form action={submit} className="space-y-2 pb-24">
      <h1 className="text-xl font-extrabold">Checkout</h1>
      <p className="text-sm text-gray-500">Subtotal {rp(subtotal)}. Bisa lanjut tanpa akun, atau <a className="font-bold text-primary" href="/masuk">masuk dengan Google</a>.</p>
      <Field label="Nama penerima"><Input name="name" required /></Field>
      <Field label="No. HP WhatsApp"><Input name="phone" required inputMode="tel" /></Field>
      <Field label="Email (opsional)"><Input name="email" type="email" /></Field>
      <Field label="Cari kecamatan">
        <Input placeholder="Minimal 3 huruf" onChange={(e) => void searchArea(e.target.value)} />
      </Field>
      {areas.length > 0 && (
        <select className="mb-3 w-full rounded-theme-sm border px-3 py-2 text-sm" value={areaId ?? ""} onChange={(e) => void loadRates(Number(e.target.value))}>
          <option value="">Pilih wilayah</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      )}
      <Field label="Alamat lengkap"><Input name="address" required /></Field>
      {rates.length > 0 && (
        <div className="mb-3 space-y-2">
          {rates.map((r) => {
            const id = `${r.courier}|${r.service}`;
            return (
              <label key={id} className="flex items-center justify-between rounded-theme border bg-white p-3 text-sm">
                <span><input type="radio" name="rate" checked={pick === id} onChange={() => setPick(id)} /> {r.courierName} {r.service} <span className="text-gray-400">{r.etd}</span></span>
                <span className="font-bold">{rp(r.cost)}</span>
              </label>
            );
          })}
        </div>
      )}
      <Field label="Catatan"><Input name="note" /></Field>
      {(["qr_code", "va", "ewallet"] as const).map((type) => {
        const group = methods.filter((m) => m.type === type);
        if (!group.length) return null;
        const title = type === "qr_code" ? "QRIS" : type === "va" ? "Virtual Account" : "E-Wallet";
        return (
          <div key={type} className="space-y-2">
            <p className="text-xs font-bold uppercase text-gray-400">{title}</p>
            {group.map((m) => {
              const fee = m.adminFeeFlat + Math.floor((subtotal * m.adminFeePct) / 100);
              return (
                <label key={m.code} className="flex items-center gap-2 rounded-theme border bg-white p-3 text-sm">
                  <input type="radio" name="pay" checked={pay === m.code} onChange={() => setPay(m.code)} />
                  {m.logoUrl && <img src={m.logoUrl} alt="" className="h-6 w-10 object-contain" />}
                  <span className="font-bold">{m.name}</span>
                  {fee > 0 && <span className="ml-auto text-xs text-gray-500">+{rp(fee)}</span>}
                </label>
              );
            })}
          </div>
        );
      })}
      <p className="font-extrabold">Perkiraan {rp(subtotal + (chosen?.cost ?? 0))}</p>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-white px-4 py-3">
        <p className="flex-1 text-sm">Total <b className="text-secondary">{rp(subtotal + (chosen?.cost ?? 0))}</b></p>
        <Button disabled={busy} type="submit">{busy ? "Memproses..." : "Buat pesanan"}</Button>
      </div>
    </form>
  );
}
