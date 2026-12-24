import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { getCustomer } from "@/server/queries/customers";
import { saveProfile } from "@/server/account/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function ProfilePage() {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  const me = await getCustomer(session.customerId);
  if (!me) redirect("/masuk");
  return (
    <form action={saveProfile} className="max-w-md">
      <h1 className="mb-3 text-xl font-extrabold">Edit profil</h1>
      <Field label="Email"><Input value={me.email} disabled /></Field>
      <Field label="Nama"><Input name="name" defaultValue={me.name} required /></Field>
      <Field label="No. HP"><Input name="phone" defaultValue={me.phone ?? ""} /></Field>
      <Field label="Jenis kelamin">
        <Select name="gender" defaultValue={me.gender ?? ""}>
          <option value="">Belum diisi</option>
          <option value="L">Laki-laki</option>
          <option value="P">Perempuan</option>
        </Select>
      </Field>
      <Field label="Tanggal lahir"><Input name="birth" type="date" defaultValue={me.birthDate ?? ""} /></Field>
      <SubmitButton successMessage="Profil berhasil disimpan">Simpan</SubmitButton>
    </form>
  );
}
