import { listAffiliates } from "@/server/queries/affiliates";
import { listPayoutsAdmin } from "@/server/queries/commissions";
import { getSettings } from "@/server/queries/settings";
import { decidePayout, setAffiliate, saveCommissionRule as saveRule, toggleAffiliateAutoApprove } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { saveMaterial } from "@/server/admin/actions";

export default async function AdminAffiliate() {
  const [people, payouts, settings] = await Promise.all([listAffiliates(), listPayoutsAdmin(), getSettings()]);
  const autoApprove = settings?.affiliateAutoApprove ?? false;
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold">Affiliate</h1>
      <form action={toggleAffiliateAutoApprove} className="flex max-w-md items-center justify-between gap-4 rounded-theme bg-white p-4">
        <div>
          <h2 className="font-bold">Verifikasi pendaftaran</h2>
          <p className="text-xs text-gray-500">
            {autoApprove
              ? "Auto-approve aktif: pendaftar baru langsung berstatus active."
              : "Verifikasi manual: pendaftar baru berstatus pending sampai disetujui."}
          </p>
        </div>
        <input type="hidden" name="enabled" value={autoApprove ? "false" : "true"} />
        <Button type="submit" variant={autoApprove ? "primary" : "outline"}>
          {autoApprove ? "Auto-approve: ON" : "Auto-approve: OFF"}
        </Button>
      </form>
      <form action={saveRule} className="max-w-md rounded-theme bg-white p-4">
        <h2 className="mb-2 font-bold">Komisi global</h2>
        <Field label="Tipe"><Select name="type" defaultValue="percent"><option value="percent">Persen</option><option value="fixed">Nominal per penjualan</option></Select></Field>
        <Field label="Persen"><Input name="percent" type="number" defaultValue={10} /></Field>
        <Field label="Nominal"><Input name="fixed" type="number" /></Field>
        <Button type="submit">Simpan aturan</Button>
      </form>
      <ul className="space-y-3">
        {people.map((a) => (
          <li key={a.id} className="rounded-theme bg-white p-3 text-sm">
            <form action={setAffiliate} className="space-y-2">
              <input type="hidden" name="id" value={a.id} />
              <p className="font-bold">{a.name} · {a.email} · {a.status}</p>
              <Input name="slug" defaultValue={a.refSlug} />
              <Select name="status" defaultValue={a.status}>
                <option value="pending">pending</option>
                <option value="active">active</option>
                <option value="suspended">suspended</option>
              </Select>
              <Button type="submit" variant="outline">Simpan</Button>
            </form>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="mb-2 font-bold">Pencairan</h2>
        {payouts.map((p) => (
          <form key={p.id} action={decidePayout} className="mb-2 rounded-theme bg-white p-3 text-sm">
            <input type="hidden" name="id" value={p.id} />
            <p>{p.number} · {p.affiliateName} · {rp(p.amount)} · {p.status}</p>
            <p>{p.bankName} {p.accountNumber} a.n. {p.accountName}</p>
            <Input name="ref" placeholder="Referensi transfer" />
            <button name="status" value="paid" className="mr-3 font-bold text-primary">Tandai dibayar</button>
            <button name="status" value="rejected" className="text-red-600">Tolak</button>
          </form>
        ))}
      </section>
      <form action={saveMaterial} className="max-w-md rounded-theme bg-white p-4">
        <h2 className="mb-2 font-bold">Materi promosi</h2>
        <Field label="Judul"><Input name="title" required /></Field>
        <Field label="URL gambar"><Input name="url" required /></Field>
        <Field label="Caption"><Input name="caption" /></Field>
        <Button type="submit">Tambah</Button>
      </form>
    </div>
  );
}
