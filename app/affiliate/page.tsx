import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireCustomer } from "@/server/auth";
import { affiliateTotals, getAffiliateByCustomer } from "@/server/queries/affiliates";
import { promoteDueCommissions } from "@/server/queries/commissions";
import { changeSlug } from "@/server/affiliate/actions";
import { rp } from "@/lib/money";
import { Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { logout } from "@/server/auth/actions";

async function AffiliateHomeContent() {
  const session = await requireCustomer();
  if (!session?.customerId || session.portal !== "affiliate") redirect("/affiliate/login");
  await promoteDueCommissions();
  const aff = await getAffiliateByCustomer(session.customerId);
  if (!aff) redirect("/affiliate/daftar");
  if (aff.status !== "active") {
    return (
      <div className="rounded-theme bg-white p-6 shadow-2xs">
        <h1 className="text-xl font-extrabold">Menunggu persetujuan</h1>
        <p className="mt-2 text-sm text-gray-600">
          Pendaftaran atas nama {aff.name} berstatus {aff.status}. Admin akan meninjau akun ini.
        </p>
      </div>
    );
  }
  const totals = await affiliateTotals(aff.id);
  const origin = process.env.APP_URL || "http://localhost:3000";
  const storeLink = `${origin}/?ref=${aff.refSlug}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Halo, {aff.name}</h1>
        <form action={logout.bind(null, "/affiliate/login")}>
          <button className="text-sm font-medium text-gray-500 hover:text-gray-800">Keluar</button>
        </form>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        <Stat label="Klik" value={String(totals.clicks)} />
        <Stat label="Pesanan" value={String(totals.orders)} />
        <Stat label="Omzet" value={rp(totals.omzet)} />
        <Stat label="Pending" value={rp(totals.pending)} />
        <Stat label="Siap cair" value={rp(totals.ready)} />
        <Stat label="Dibayar" value={rp(totals.paid)} />
      </div>

      <section id="tautan" className="rounded-theme bg-white p-4 shadow-2xs">
        <h2 className="font-bold">Link toko saya</h2>
        <div className="mt-2 flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate rounded-theme-sm bg-gray-50 px-2.5 py-2 font-mono text-xs text-gray-700">
            {storeLink}
          </p>
          <a
            href={storeLink}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka di tab baru"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-theme-sm border border-gray-200 text-secondary transition hover:bg-secondary-soft"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Tambahkan ?ref={aff.refSlug} atau &ref={aff.refSlug} di ujung halaman mana pun.
        </p>
        <form action={changeSlug} className="mt-3 flex gap-2">
          <Input name="slug" defaultValue={aff.refSlug} />
          <Button type="submit" variant="outline" className="shrink-0 whitespace-nowrap">
            Ubah slug
          </Button>
        </form>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-theme bg-white p-3 shadow-2xs">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-extrabold">{value}</p>
    </div>
  );
}

export default function AffiliateHome() {
  return (
    <Suspense fallback={<div className="rounded-theme bg-white p-6 text-center text-sm text-gray-500">Memuat...</div>}>
      <AffiliateHomeContent />
    </Suspense>
  );
}
