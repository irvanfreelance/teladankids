import { notFound } from "next/navigation";
import { getPaymentMethodById } from "@/server/queries/payment-methods";
import { savePaymentMethod } from "@/server/admin/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";
import { InstructionsTable } from "./instructions-table";
import Link from "next/link";

export default async function EditPaymentMethodPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const method = await getPaymentMethodById(id);
  if (!method) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title={`Ubah ${method.name}`}
        description={`${method.code} · ${method.type}`}
        backHref="/admin/pembayaran"
        backLabel="Kembali ke daftar pembayaran"
      />
      <form action={savePaymentMethod}>
        <AdminFormCard title="Metode pembayaran">
          <input type="hidden" name="id" value={method.id} />
          <Field label="Nama"><Input name="name" defaultValue={method.name} required /></Field>
          <Field label="Logo URL"><Input name="logo" defaultValue={method.logoUrl ?? ""} /></Field>
          <Field label="Biaya tetap (Rp)"><Input name="feeFlat" type="number" defaultValue={method.adminFeeFlat} /></Field>
          <Field label="Biaya persen"><Input name="feePct" type="number" step="0.01" defaultValue={method.adminFeePct} /></Field>
          <Field label="Urutan"><Input name="sort" type="number" defaultValue={method.sortOrder} /></Field>
          <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={method.isActive} /> Aktif</label>
          <div className="flex items-center gap-3">
            <Button type="submit">Simpan metode</Button>
            <Link href="/admin/pembayaran" className="text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </AdminFormCard>
      </form>
      <InstructionsTable methodId={method.id} rows={method.instructions} />
    </div>
  );
}
