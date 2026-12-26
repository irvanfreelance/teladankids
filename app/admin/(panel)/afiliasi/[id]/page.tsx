import { notFound } from "next/navigation";
import Link from "next/link";
import { getAffiliateById } from "@/server/queries/affiliates";
import { setAffiliate } from "@/server/admin/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";

export default async function EditAffiliatePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const affiliate = await getAffiliateById(id);
  if (!affiliate) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title={`Ubah ${affiliate.name}`}
        description={affiliate.email}
        backHref="/admin/afiliasi"
        backLabel="Kembali ke daftar affiliate"
      />
      <form action={setAffiliate}>
        <AdminFormCard>
          <input type="hidden" name="id" value={affiliate.id} />
          <Field label="Slug referral"><Input name="slug" defaultValue={affiliate.refSlug} required /></Field>
          <Field label="Status">
            <Select name="status" defaultValue={affiliate.status}>
              <option value="pending">Menunggu</option>
              <option value="active">Aktif</option>
              <option value="suspended">Ditangguhkan</option>
            </Select>
          </Field>
          <p className="mb-3 text-sm text-gray-600">
            Rekening: {affiliate.bankName ?? "-"} {affiliate.bankAccountNumber ?? ""} a.n. {affiliate.bankAccountName ?? "-"}
          </p>
          <div className="flex items-center gap-3">
            <Button type="submit">Simpan perubahan</Button>
            <Link href="/admin/afiliasi" className="text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </AdminFormCard>
      </form>
    </div>
  );
}
