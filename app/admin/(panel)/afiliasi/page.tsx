import { listAffiliates } from "@/server/queries/affiliates";
import { getGlobalCommissionRule, listPayoutsAdmin } from "@/server/queries/commissions";
import { listAllMaterials } from "@/server/queries/materials";
import { getSettings } from "@/server/queries/settings";
import { saveCommissionRule } from "@/server/admin/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";
import { AutoApproveToggle } from "./auto-approve-toggle";
import { AffiliatesTable } from "./affiliates-table";
import { PayoutsTable } from "./payouts-table";
import { MaterialsTable } from "./materials-table";

export const instant = false;

export default async function AdminAffiliate() {
  const [people, payouts, settings, rule, materials] = await Promise.all([
    listAffiliates(),
    listPayoutsAdmin(),
    getSettings(),
    getGlobalCommissionRule(),
    listAllMaterials(),
  ]);
  const autoApprove = settings?.affiliateAutoApprove ?? false;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Affiliate"
        description="Kelola pendaftar, komisi global, pencairan, dan materi promosi."
        actionHref="/admin/afiliasi/materi/baru"
        actionLabel="+ Tambah materi"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminFormCard title="Verifikasi pendaftaran">
          <p className="mb-3 text-sm text-gray-600">
            {autoApprove
              ? "Persetujuan otomatis aktif: pendaftar baru langsung berstatus aktif."
              : "Verifikasi manual: pendaftar baru berstatus menunggu sampai disetujui."}
          </p>
          <AutoApproveToggle enabled={autoApprove} />
        </AdminFormCard>

        <form action={saveCommissionRule}>
          <AdminFormCard title="Komisi global">
            <Field label="Tipe">
              <Select name="type" defaultValue={rule?.type ?? "percent"}>
                <option value="percent">Persen</option>
                <option value="fixed">Nominal per penjualan</option>
              </Select>
            </Field>
            <Field label="Persen"><Input name="percent" type="number" defaultValue={rule?.percent ?? 10} /></Field>
            <Field label="Nominal"><Input name="fixed" type="number" defaultValue={rule?.fixed ?? ""} /></Field>
            <Button type="submit">Simpan aturan</Button>
          </AdminFormCard>
        </form>
      </div>

      <section className="space-y-3">
        <h2 className="font-bold text-gray-900">Daftar affiliate</h2>
        <AffiliatesTable rows={people} />
      </section>
      <section className="space-y-3">
        <h2 className="font-bold text-gray-900">Pencairan</h2>
        <PayoutsTable rows={payouts} />
      </section>
      <section className="space-y-3">
        <h2 className="font-bold text-gray-900">Materi promosi</h2>
        <MaterialsTable rows={materials} />
      </section>
    </div>
  );
}
