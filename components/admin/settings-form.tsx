"use client";

import { useState } from "react";
import Link from "next/link";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveStore } from "@/server/admin/actions";
import { COURIERS } from "@/lib/payments";
import { AreaPicker } from "@/components/shop/area-picker";
import { ColorPicker } from "@/components/admin/color-picker";
import { ImageUploader } from "@/components/admin/image-uploader";
import { FormCard } from "@/components/admin/form-page";
import type { StoreSettings } from "@/server/queries/settings";

type SettingsTabId = "identitas" | "tampilan" | "kontak" | "pengiriman" | "affiliate";

const SETTINGS_TABS: Array<{ id: SettingsTabId; label: string }> = [
  { id: "identitas", label: "Identitas" },
  { id: "tampilan", label: "Tampilan" },
  { id: "kontak", label: "Kontak" },
  { id: "pengiriman", label: "Pengiriman" },
  { id: "affiliate", label: "Affiliate" },
];

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>("identitas");
  const couriers = new Set(settings.enabledCouriers.split(","));

  return (
    <form action={saveStore} className="space-y-4">
      <div
        role="tablist"
        aria-label="Bagian pengaturan"
        className="no-scrollbar flex gap-1 overflow-x-auto rounded-theme border border-gray-100 bg-white p-1 shadow-xs"
      >
        {SETTINGS_TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center rounded-theme-sm px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${
                selected ? "bg-primary text-on-primary shadow-xs" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className={activeTab === "identitas" ? "block" : "hidden"}>
        <FormCard title="Identitas toko">
          <Field label="Nama"><Input name="name" defaultValue={settings.storeName} required /></Field>
          <Field label="Tagline"><Input name="tagline" defaultValue={settings.tagline ?? ""} /></Field>
          <ImageUploader name="logo" folder="store" label="Logo toko" defaultValue={settings.logoUrl ?? ""} />
          <ImageUploader name="favicon" folder="store" label="Favicon" defaultValue={settings.faviconUrl ?? ""} hint="Disarankan gambar persegi." />
        </FormCard>
      </div>

      <div className={activeTab === "tampilan" ? "block" : "hidden"}>
        <FormCard title="Tampilan & warna">
          <ColorPicker name="primary" label="Warna utama" defaultValue={settings.primaryColor} />
          <ColorPicker name="secondary" label="Warna kedua" defaultValue={settings.secondaryColor} />
          <Field label="Vibe">
            <select name="vibe" defaultValue={settings.vibePreset} className="w-full rounded-theme-sm border px-3 py-2 text-sm">
              {["Ceria", "Minimalis", "Elegan", "Bold"].map((v) => <option key={v}>{v}</option>)}
            </select>
          </Field>
        </FormCard>
      </div>

      <div className={activeTab === "kontak" ? "block" : "hidden"}>
        <FormCard title="Kontak & sosial media">
          <Field label="WhatsApp"><Input name="wa" defaultValue={settings.whatsappNumber ?? ""} /></Field>
          <Field label="Email"><Input name="email" defaultValue={settings.contactEmail ?? ""} /></Field>
          <Field label="Instagram"><Input name="ig" defaultValue={settings.instagramUrl ?? ""} /></Field>
        </FormCard>
      </div>

      <div className={activeTab === "pengiriman" ? "block" : "hidden"}>
        <FormCard title="Pengiriman & kurir">
          <p className="mb-2 text-sm">Asal kirim sekarang: {settings.originAreaLabel ?? "belum dipilih"}</p>
          <AreaPicker name="origin" required={false} />
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Alamat asal"><Input name="originAddress" defaultValue={settings.originAddressLine ?? ""} /></Field>
            <Field label="Nama pengirim"><Input name="originName" defaultValue={settings.originContactName ?? ""} /></Field>
            <Field label="HP pengirim"><Input name="originPhone" defaultValue={settings.originContactPhone ?? ""} /></Field>
            <Field label="Batas bayar (menit)"><Input name="expiry" type="number" defaultValue={settings.orderExpiryMinutes} /></Field>
          </div>
          <p className="mb-1 text-sm font-semibold">Kurir aktif</p>
          <div className="mb-3 flex flex-wrap gap-3 text-sm">
            {COURIERS.map(([code, label]) => (
              <label key={code} className="flex gap-1"><input type="checkbox" name="courier" value={code} defaultChecked={couriers.has(code)} />{label}</label>
            ))}
          </div>
          <p className="mb-3 text-sm"><Link className="font-bold text-primary" href="/admin/pembayaran">Atur metode bayar</Link></p>
          <div className="mb-3 rounded-theme-sm border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-bold">Gratis ongkir</p>
            <p className="mt-1">
              Kelola aturan lengkap di{" "}
              <Link className="font-bold text-primary underline" href="/admin/gratis-ongkir">Gratis Ongkir</Link>.
              Ambang di bawah hanya menjadi cadangan jika belum ada aturan aktif.
            </p>
          </div>
          <Field label="Cadangan gratis ongkir di atas (Rp)" hint="Dipakai hanya jika belum ada aturan di menu Gratis Ongkir.">
            <Input name="freeShip" type="number" defaultValue={settings.freeShippingThreshold ?? ""} />
          </Field>
        </FormCard>
      </div>

      <div className={activeTab === "affiliate" ? "block" : "hidden"}>
        <FormCard title="Affiliate">
          <label className="mb-2 flex gap-2 text-sm"><input type="checkbox" name="aff" defaultChecked={settings.affiliateEnabled} /> Affiliate aktif</label>
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Masa cookie affiliate (hari)"><Input name="cookieDays" type="number" defaultValue={settings.affiliateCookieDays} /></Field>
            <Field label="Tahan komisi (hari)"><Input name="holdDays" type="number" defaultValue={settings.affiliateHoldDays} /></Field>
            <Field label="Minimal cair"><Input name="minPayout" type="number" defaultValue={settings.affiliateMinPayout} /></Field>
          </div>
        </FormCard>
      </div>

      <div className="rounded-theme border border-gray-100 bg-white px-4 py-3 shadow-xs">
        <Button type="submit">Simpan pengaturan</Button>
      </div>
    </form>
  );
}
