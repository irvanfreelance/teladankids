import { getSettings } from "@/server/queries/settings";
import { saveStore } from "@/server/admin/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { COURIERS } from "@/lib/payments";
import Link from "next/link";
import { AreaPicker } from "@/components/shop/area-picker";
import { LogoFaviconFields } from "@/components/admin/favicon-field";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";

export const instant = false;

export default async function SettingsPage() {
  const s = await getSettings();
  if (!s) return <p>Pengaturan toko belum ada. Jalankan seed.</p>;
  const couriers = new Set(s.enabledCouriers.split(","));
  return (
    <form action={saveStore} className="space-y-4">
      <AdminPageHeader title="Pengaturan toko" description="Identitas, kontak, pengiriman, dan pengaturan affiliate." />

      <AdminFormCard title="Identitas toko">
        <Field label="Nama"><Input name="name" defaultValue={s.storeName} required /></Field>
        <Field label="Tagline"><Input name="tagline" defaultValue={s.tagline ?? ""} /></Field>
        <LogoFaviconFields defaultLogo={s.logoUrl ?? ""} defaultFavicon={s.faviconUrl ?? ""} />
        <Field label="Warna utama"><Input name="primary" defaultValue={s.primaryColor} /></Field>
        <Field label="Warna kedua"><Input name="secondary" defaultValue={s.secondaryColor} /></Field>
        <Field label="Vibe">
          <select name="vibe" defaultValue={s.vibePreset} className="w-full rounded-theme-sm border px-3 py-2 text-sm">
            {["Ceria", "Minimalis", "Elegan", "Bold"].map((v) => <option key={v}>{v}</option>)}
          </select>
        </Field>
      </AdminFormCard>

      <AdminFormCard title="Kontak dan sosial media">
        <Field label="WhatsApp"><Input name="wa" defaultValue={s.whatsappNumber ?? ""} /></Field>
        <Field label="Email"><Input name="email" defaultValue={s.contactEmail ?? ""} /></Field>
        <Field label="Instagram"><Input name="ig" defaultValue={s.instagramUrl ?? ""} /></Field>
      </AdminFormCard>

      <AdminFormCard title="Pengiriman dan kurir">
        <p className="mb-2 text-sm">Asal kirim sekarang: {s.originAreaLabel ?? "belum dipilih"}</p>
        <AreaPicker name="origin" required={false} />
        <Field label="Alamat asal"><Input name="originAddress" defaultValue={s.originAddressLine ?? ""} /></Field>
        <Field label="Nama pengirim"><Input name="originName" defaultValue={s.originContactName ?? ""} /></Field>
        <Field label="HP pengirim"><Input name="originPhone" defaultValue={s.originContactPhone ?? ""} /></Field>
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
            Ambang di bawah hanya menjadi cadangan jika belum ada aturan aktif, supaya tidak ada dua pengaturan yang saling bertabrakan.
          </p>
        </div>
        <Field label="Cadangan gratis ongkir di atas (Rp)" hint="Dipakai hanya jika belum ada aturan di menu Gratis Ongkir.">
          <Input name="freeShip" type="number" defaultValue={s.freeShippingThreshold ?? ""} />
        </Field>
        <Field label="Batas bayar (menit)"><Input name="expiry" type="number" defaultValue={s.orderExpiryMinutes} /></Field>
      </AdminFormCard>

      <AdminFormCard title="Affiliate">
        <label className="mb-2 flex gap-2 text-sm"><input type="checkbox" name="aff" defaultChecked={s.affiliateEnabled} /> Affiliate aktif</label>
        <Field label="Masa cookie affiliate (hari)"><Input name="cookieDays" type="number" defaultValue={s.affiliateCookieDays} /></Field>
        <Field label="Tahan komisi (hari)"><Input name="holdDays" type="number" defaultValue={s.affiliateHoldDays} /></Field>
        <Field label="Minimal cair"><Input name="minPayout" type="number" defaultValue={s.affiliateMinPayout} /></Field>
      </AdminFormCard>

      <Button type="submit">Simpan pengaturan</Button>
    </form>
  );
}
