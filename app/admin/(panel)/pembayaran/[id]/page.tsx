import { notFound } from "next/navigation";
import { getPaymentMethodById } from "@/server/queries/payment-methods";
import { removeInstruction, saveInstruction, savePaymentMethod } from "@/server/admin/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { FormCard, FormPage } from "@/components/admin/form-page";
import { ImageUploader } from "@/components/admin/image-uploader";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ConfirmFormButton } from "@/components/admin/confirm-dialog";

export default async function EditPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const method = await getPaymentMethodById(Number((await params).id));
  if (!method) notFound();
  return (
    <FormPage title={`Ubah ${method.name}`} backHref="/admin/pembayaran">
      <form action={savePaymentMethod} className="space-y-4">
        <input type="hidden" name="id" value={method.id} />
        <FormCard title="Metode pembayaran">
          <p className="mb-3 text-xs font-bold uppercase text-gray-400">{method.code} · {method.type}</p>
          <Field label="Nama"><Input name="name" defaultValue={method.name} required /></Field>
          <ImageUploader name="logo" folder="payments" label="Logo" defaultValue={method.logoUrl ?? ""} />
          <Field label="Biaya tetap (Rp)"><Input name="feeFlat" type="number" defaultValue={method.adminFeeFlat} /></Field>
          <Field label="Biaya persen"><Input name="feePct" type="number" step="0.01" defaultValue={method.adminFeePct} /></Field>
          <Field label="Urutan"><Input name="sort" type="number" defaultValue={method.sortOrder} /></Field>
          <label className="mb-3 flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={method.isActive} /> Aktif</label>
          <Button type="submit">Simpan metode</Button>
        </FormCard>
      </form>
      <FormCard title="Langkah instruksi">
        <ul className="space-y-4">
          {method.instructions.map((step) => (
            <li key={step.id} className="rounded-theme-sm border border-gray-100 p-3">
              <form action={saveInstruction} className="space-y-2">
                <input type="hidden" name="id" value={step.id} />
                <input type="hidden" name="methodId" value={method.id} />
                <Field label="Judul langkah"><Input name="title" defaultValue={step.title} required /></Field>
                <p className="text-xs font-semibold text-gray-600">Isi</p>
                <RichTextEditor name="content" defaultValue={step.content} placeholder="Tulis instruksi pembayaran..." />
                <Field label="Urutan"><Input name="sort" type="number" defaultValue={step.sortOrder} /></Field>
                <Button type="submit" variant="outline">Simpan langkah</Button>
              </form>
              <div className="mt-2">
                <ConfirmFormButton action={removeInstruction} fields={{ id: step.id }} label="Hapus langkah" title="Hapus langkah?" description="Langkah instruksi ini akan dihapus." successMessage="Langkah berhasil dihapus." danger />
              </div>
            </li>
          ))}
        </ul>
        <form action={saveInstruction} className="mt-4 space-y-2">
          <input type="hidden" name="methodId" value={method.id} />
          <Field label="Langkah baru"><Input name="title" placeholder="Judul" required /></Field>
          <RichTextEditor name="content" placeholder="Tulis instruksi pembayaran..." />
          <input type="hidden" name="sort" value={method.instructions.length + 1} />
          <Button type="submit" variant="outline">Tambah langkah</Button>
        </form>
      </FormCard>
    </FormPage>
  );
}
