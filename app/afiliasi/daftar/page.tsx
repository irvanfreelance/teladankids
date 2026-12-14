import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { getAffiliateByCustomer } from "@/server/queries/affiliates";
import { registerAffiliate } from "@/server/affiliate/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";

export default async function DaftarAffiliate() {
  const session = await requireCustomer();
  if (!session?.customerId || session.portal !== "affiliate") redirect("/afiliasi/masuk");
  const existing = await getAffiliateByCustomer(session.customerId);
  if (existing) redirect("/afiliasi");
  return (
    <form action={registerAffiliate} className="max-w-md">
      <h1 className="mb-3 text-xl font-extrabold">Daftar affiliate</h1>
      <Field label="Nama"><Input name="name" required /></Field>
      <Field label="HP"><Input name="phone" required /></Field>
      <Field label="Slug link"><Input name="slug" placeholder="nama-kamu" required /></Field>
      <Field label="Bank"><Input name="bank" required /></Field>
      <Field label="Nomor rekening"><Input name="account" required /></Field>
      <Field label="Nama pemilik"><Input name="holder" required /></Field>
      <Button type="submit">Kirim pendaftaran</Button>
    </form>
  );
}
