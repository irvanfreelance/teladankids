import { notFound } from "next/navigation";
import { getAffiliateById } from "@/server/queries/affiliates";
import { setAffiliate } from "@/server/admin/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { FormCard, FormPage } from "@/components/admin/form-page";
import Link from "next/link";

export default async function EditAffiliatePage({ params }: { params: Promise<{ id: string }> }) {
  const affiliate = await getAffiliateById(Number((await params).id));
  if (!affiliate) notFound();
  return (
    <FormPage title={`Ubah ${affiliate.name}`} backHref="/admin/afiliasi">
      <form action={setAffiliate}>
        <input type="hidden" name="id" value={affiliate.id} />
        <FormCard title="Data affiliate">
          <p className="mb-3 text-sm text-gray-500">{affiliate.email}</p>
          <Field label="Slug referral"><Input name="slug" defaultValue={affiliate.refSlug} /></Field>
          <Field label="Status">
            <Select name="status" defaultValue={affiliate.status}>
              <option value="pending">Menunggu</option>
              <option value="active">Aktif</option>
              <option value="suspended">Ditangguhkan</option>
            </Select>
          </Field>
          <div className="flex gap-3">
            <Button type="submit">Simpan</Button>
            <Link href="/admin/afiliasi" className="self-center text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </FormCard>
      </form>
    </FormPage>
  );
}
