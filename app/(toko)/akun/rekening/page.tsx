import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { getBankAccount } from "@/server/queries/customers";
import { saveBank } from "@/server/account/actions";
import { BANKS } from "@/lib/status";
import { maskAccount } from "@/lib/format";
import { Field, Input, Select } from "@/components/ui/fields";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function BankPage() {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  const bank = await getBankAccount(session.customerId);
  return (
    <form action={saveBank} className="max-w-md">
      <h1 className="mb-1 text-xl font-extrabold">Rekening refund</h1>
      {bank && <p className="mb-3 text-sm text-gray-500">Tersimpan: {maskAccount(bank.accountNumber)}</p>}
      <Field label="Bank">
        <Select name="bank" defaultValue={bank?.bankCode ?? "BCA"}>
          {BANKS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </Select>
      </Field>
      <Field label="Nomor rekening"><Input name="number" defaultValue={bank?.accountNumber ?? ""} required inputMode="numeric" /></Field>
      <Field label="Nama pemilik"><Input name="holder" defaultValue={bank?.accountHolderName ?? ""} required /></Field>
      <SubmitButton successMessage="Rekening berhasil disimpan">Simpan</SubmitButton>
    </form>
  );
}
