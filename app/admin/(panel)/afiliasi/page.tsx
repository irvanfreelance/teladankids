import { listAffiliates } from "@/server/queries/affiliates";
import { listPayoutsAdmin } from "@/server/queries/commissions";
import { getSettings } from "@/server/queries/settings";
import { listAllMaterials } from "@/server/queries/materials";
import { AffiliateAdmin } from "@/components/admin/affiliate-admin";
import { saveCommissionRule } from "@/server/admin/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SafeImg } from "@/components/ui/safe-img";

export default async function AdminAffiliate() {
  const [people, payouts, settings, materials] = await Promise.all([
    listAffiliates(),
    listPayoutsAdmin(),
    getSettings(),
    listAllMaterials(),
  ]);
  return (
    <div className="space-y-4">
      <AffiliateAdmin people={people} payouts={payouts} autoApprove={settings?.affiliateAutoApprove ?? false} />
      <form action={saveCommissionRule} className="max-w-md rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <h2 className="mb-2 font-bold">Komisi global</h2>
        <Field label="Tipe"><Select name="type" defaultValue="percent"><option value="percent">Persen</option><option value="fixed">Nominal per penjualan</option></Select></Field>
        <Field label="Persen"><Input name="percent" type="number" defaultValue={10} /></Field>
        <Field label="Nominal"><Input name="fixed" type="number" /></Field>
        <Button type="submit">Simpan aturan</Button>
      </form>
      <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Materi promosi</h2>
          <Link href="/admin/afiliasi/materi/baru" className="text-sm font-semibold text-primary">+ Tambah materi</Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {materials.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-theme-sm border">
              <SafeImg src={m.fileUrl} alt={m.title} className="h-28 w-full object-cover" />
              <p className="p-2 text-sm font-semibold">{m.title}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
