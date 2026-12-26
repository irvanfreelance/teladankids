import { notFound } from "next/navigation";
import Link from "next/link";
import { getPaymentMethodById } from "@/server/queries/payment-methods";
import { saveInstruction } from "@/server/admin/actions";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AdminFormCard, AdminPageHeader } from "@/components/admin/page-header";

export default async function NewInstructionPage({ params }: { params: Promise<{ id: string }> }) {
  const methodId = Number((await params).id);
  const method = await getPaymentMethodById(methodId);
  if (!method) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Langkah instruksi baru"
        backHref={`/admin/pembayaran/${methodId}`}
        backLabel="Kembali ke metode"
      />
      <form action={saveInstruction}>
        <AdminFormCard>
          <input type="hidden" name="methodId" value={method.id} />
          <Field label="Judul langkah"><Input name="title" required /></Field>
          <Field label="Isi" hint="HTML singkat: ol, li, strong">
            <Textarea name="content" rows={5} />
          </Field>
          <Field label="Urutan"><Input name="sort" type="number" defaultValue={method.instructions.length + 1} /></Field>
          <div className="flex items-center gap-3">
            <Button type="submit">Tambah langkah</Button>
            <Link href={`/admin/pembayaran/${methodId}`} className="text-sm font-semibold text-gray-600">Batal</Link>
          </div>
        </AdminFormCard>
      </form>
    </div>
  );
}
