import { notFound } from "next/navigation";
import Link from "next/link";
import { getInstruction, getPaymentMethodById } from "@/server/queries/payment-methods";
import { saveInstruction } from "@/server/admin/actions";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";

export default async function EditInstructionPage({
  params,
}: {
  params: Promise<{ id: string; stepId: string }>;
}) {
  const { id, stepId } = await params;
  const methodId = Number(id);
  const [method, step] = await Promise.all([getPaymentMethodById(methodId), getInstruction(Number(stepId))]);
  if (!method || !step || step.methodId !== methodId) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Ubah langkah instruksi"
        backHref={`/admin/pembayaran/${methodId}`}
        backLabel="Kembali ke metode"
      />
      <form action={saveInstruction}>
        <AdminFormCard>
          <input type="hidden" name="id" value={step.id} />
          <input type="hidden" name="methodId" value={methodId} />
          <Field label="Judul langkah"><Input name="title" required defaultValue={step.title} /></Field>
          <Field label="Isi"><Textarea name="content" rows={5} defaultValue={step.content} /></Field>
          <Field label="Urutan"><Input name="sort" type="number" defaultValue={step.sortOrder} /></Field>
          <div className="flex items-center gap-3">
            <Button type="submit">Simpan langkah</Button>
            <Link href={`/admin/pembayaran/${methodId}`} className="text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </AdminFormCard>
      </form>
    </div>
  );
}
