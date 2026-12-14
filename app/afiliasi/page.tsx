import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { affiliateTotals, getAffiliateByCustomer, linkStats, listCommissions } from "@/server/queries/affiliates";
import { listMaterials } from "@/server/queries/materials";
import { listPayouts, promoteDueCommissions } from "@/server/queries/commissions";
import { getSettings } from "@/server/queries/settings";
import { listProducts } from "@/server/queries/products";
import { changeSlug, countDownload, requestPayout, savePayoutAccount } from "@/server/affiliate/actions";
import { rp } from "@/lib/money";
import { maskOrder } from "@/lib/format";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { logout } from "@/server/auth/actions";
import { sanitizeRich } from "@/lib/html";

export default async function AffiliateHome() {
  const session = await requireCustomer();
  if (!session?.customerId || session.portal !== "affiliate") redirect("/afiliasi/masuk");
  await promoteDueCommissions();
  const aff = await getAffiliateByCustomer(session.customerId);
  if (!aff) redirect("/afiliasi/daftar");
  if (aff.status !== "active") {
    return (
      <div>
        <h1 className="text-xl font-extrabold">Menunggu persetujuan</h1>
        <p className="mt-2 text-sm">Pendaftaran atas nama {aff.name} berstatus {aff.status}. Admin akan meninjau akun ini.</p>
      </div>
    );
  }
  const settings = await getSettings();
  const [totals, links, commissions, payouts, materials, products] = await Promise.all([
    affiliateTotals(aff.id),
    linkStats(aff.id),
    listCommissions(aff.id),
    listPayouts(aff.id),
    listMaterials(),
    listProducts({ sort: "popular", limit: 8 }),
  ]);
  const origin = process.env.AUTH_URL || "http://localhost:3000";
  const storeLink = `${origin}/?ref=${aff.refSlug}`;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Halo, {aff.name}</h1>
        <form action={logout.bind(null, "/afiliasi/masuk")}><button className="text-sm">Keluar</button></form>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        <Stat label="Klik" value={String(totals.clicks)} />
        <Stat label="Pesanan" value={String(totals.orders)} />
        <Stat label="Omzet" value={rp(totals.omzet)} />
        <Stat label="Pending" value={rp(totals.pending)} />
        <Stat label="Siap cair" value={rp(totals.ready)} />
        <Stat label="Dibayar" value={rp(totals.paid)} />
      </div>
      <section id="tautan" className="rounded-theme bg-white p-4">
        <h2 className="font-bold">Link toko saya</h2>
        <p className="mt-1 break-all text-sm">{storeLink}</p>
        <p className="mt-2 text-xs text-gray-500">Tambahkan ?ref={aff.refSlug} atau &ref={aff.refSlug} di ujung halaman mana pun.</p>
        <form action={changeSlug} className="mt-3 flex gap-2">
          <Input name="slug" defaultValue={aff.refSlug} />
          <Button type="submit" variant="outline">Ubah slug</Button>
        </form>
      </section>
      <section>
        <h2 className="mb-2 font-bold">Link produk</h2>
        <ul className="space-y-1 text-sm">
          {products.items.map((p) => (
            <li key={p.id} className="break-all">{p.name}: {origin}/produk/{p.slug}?ref={aff.refSlug}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-2 font-bold">Statistik per link</h2>
        <ul className="text-sm">{links.map((l) => <li key={l.landingPath}>{l.landingPath} · {l.clicks} klik · {l.orders} pesanan · {rp(l.commission)}</li>)}</ul>
      </section>
      <section id="komisi">
        <h2 className="mb-2 font-bold">Komisi</h2>
        <ul className="text-sm">{commissions.map((c) => <li key={c.id}>{maskOrder(c.orderNumber)} · {rp(c.commissionAmount)} · {c.status}</li>)}</ul>
      </section>
      <section id="cairkan" className="rounded-theme bg-white p-4">
        <h2 className="mb-2 font-bold">Ajukan pencairan</h2>
        <p className="mb-2 text-xs text-gray-500">Minimum {rp(settings?.affiliateMinPayout ?? 0)}</p>
        <form action={savePayoutAccount} className="space-y-2">
          <Field label="Bank"><Input name="bank" defaultValue={aff.bankName ?? ""} required /></Field>
          <Field label="Nomor rekening"><Input name="account" defaultValue={aff.bankAccountNumber ?? ""} required /></Field>
          <Field label="Nama pemilik"><Input name="holder" defaultValue={aff.bankAccountName ?? ""} required /></Field>
          <Field label="HP"><Input name="phone" defaultValue={aff.phone ?? ""} /></Field>
          <Button type="submit" variant="outline">Simpan rekening</Button>
        </form>
        <form action={requestPayout} className="mt-3"><Button type="submit">Ajukan pencairan</Button></form>
        <ul className="mt-3 text-sm">{payouts.map((p) => <li key={p.number}>{p.number} · {rp(p.amount)} · {p.status}</li>)}</ul>
      </section>
      <section id="materi">
        <h2 className="mb-2 font-bold">Materi promosi</h2>
        {materials.map((m) => (
          <article key={m.id} className="mb-3 rounded-theme bg-white p-3 text-sm">
            <p className="font-bold">{m.title}</p>
            <a className="text-primary" href={m.fileUrl}>Unduh</a>
            {m.captionHtml && <div className="mt-1" dangerouslySetInnerHTML={{ __html: sanitizeRich(m.captionHtml).replaceAll("</p>", `</p>`) + `<p>${storeLink}</p>` }} />}
            <form action={countDownload}><input type="hidden" name="id" value={m.id} /><button className="text-xs">Hitung unduhan</button></form>
          </article>
        ))}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-theme bg-white p-3"><p className="text-xs text-gray-500">{label}</p><p className="font-extrabold">{value}</p></div>;
}
