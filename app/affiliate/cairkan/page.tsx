import { Suspense } from "react";
import { requireActiveAffiliate } from "@/server/affiliate/guard";
import { listPayouts } from "@/server/queries/commissions";
import { getSettings } from "@/server/queries/settings";
import { requestPayout, savePayoutAccount } from "@/server/affiliate/actions";
import { rp } from "@/lib/money";
import { Field, Input, Select } from "@/components/ui/fields";
import { BANKS } from "@/lib/status";
import { Button } from "@/components/ui/button";

async function AffiliatePayoutContent() {
  const aff = await requireActiveAffiliate();
  const [payouts, settings] = await Promise.all([listPayouts(aff.id), getSettings()]);

  return (
    <section className="rounded-theme bg-white p-4 shadow-2xs">
      <h1 className="mb-1 text-xl font-extrabold">Ajukan pencairan</h1>
      <p className="mb-3 text-xs text-gray-500">Minimum {rp(settings?.affiliateMinPayout ?? 0)}</p>
      <form action={savePayoutAccount} className="space-y-2">
        <Field label="Bank">
          <Select name="bank" defaultValue={aff.bankName ?? "BCA"} required>
            {BANKS.map(([code, label]) => (
              <option key={code} value={label}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Nomor rekening"><Input name="account" defaultValue={aff.bankAccountNumber ?? ""} required /></Field>
        <Field label="Nama pemilik"><Input name="holder" defaultValue={aff.bankAccountName ?? ""} required /></Field>
        <Field label="HP"><Input name="phone" defaultValue={aff.phone ?? ""} /></Field>
        <Button type="submit" variant="outline" className="w-full">Simpan rekening</Button>
      </form>
      <form action={requestPayout} className="mt-3">
        <Button type="submit" className="w-full">Ajukan pencairan</Button>
      </form>
      {payouts.length > 0 && (
        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {payouts.map((p) => (
            <li key={p.number} className="flex items-center justify-between py-2 text-xs">
              <span className="font-mono text-gray-700">{p.number}</span>
              <span className="font-semibold">
                {rp(p.amount)} · {p.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AffiliatePayoutPage() {
  return (
    <Suspense fallback={<div className="rounded-theme bg-white p-6 text-center text-sm text-gray-500">Memuat...</div>}>
      <AffiliatePayoutContent />
    </Suspense>
  );
}
