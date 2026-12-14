import { listPaymentMethods } from "@/server/queries/payment-methods";
import { removeInstruction, saveInstruction, savePaymentMethod } from "@/server/admin/actions";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";

export default async function PaymentAdminPage() {
  const methods = await listPaymentMethods(false);
  return (
    <div className="space-y-8">
      <h1 className="text-xl font-extrabold">Metode pembayaran</h1>
      {methods.map((m) => (
        <section key={m.id} className="rounded-theme border bg-white p-4">
          <form action={savePaymentMethod} className="grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="id" value={m.id} />
            <p className="sm:col-span-2 text-sm font-bold uppercase text-gray-400">{m.code} · {m.type}</p>
            <Field label="Nama"><Input name="name" defaultValue={m.name} required /></Field>
            <Field label="Logo URL"><Input name="logo" defaultValue={m.logoUrl ?? ""} /></Field>
            <Field label="Biaya tetap (Rp)"><Input name="feeFlat" type="number" defaultValue={m.adminFeeFlat} /></Field>
            <Field label="Biaya persen"><Input name="feePct" type="number" step="0.01" defaultValue={m.adminFeePct} /></Field>
            <Field label="Urutan"><Input name="sort" type="number" defaultValue={m.sortOrder} /></Field>
            <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" name="active" defaultChecked={m.isActive} /> Aktif</label>
            <div className="sm:col-span-2"><Button type="submit">Simpan metode</Button></div>
          </form>
          <ul className="mt-4 space-y-3">
            {m.instructions.map((step) => (
              <li key={step.id} className="rounded-theme-sm bg-gray-50 p-3">
                <form action={saveInstruction} className="space-y-2">
                  <input type="hidden" name="methodId" value={m.id} />
                  <Field label="Judul langkah"><Input name="title" defaultValue={step.title} required /></Field>
                  <Field label="Isi"><Textarea name="content" defaultValue={step.content} rows={4} /></Field>
                  <Field label="Urutan"><Input name="sort" type="number" defaultValue={step.sortOrder} /></Field>
                  <Button type="submit" variant="outline">Simpan langkah</Button>
                </form>
                <form action={removeInstruction} className="mt-2">
                  <input type="hidden" name="id" value={step.id} />
                  <button className="text-xs text-red-600">Hapus langkah</button>
                </form>
              </li>
            ))}
          </ul>
          <form action={saveInstruction} className="mt-3 space-y-2">
            <input type="hidden" name="methodId" value={m.id} />
            <Field label="Langkah baru"><Input name="title" placeholder="Judul" required /></Field>
            <Textarea name="content" placeholder="HTML singkat: ol, li, strong" rows={3} />
            <input type="hidden" name="sort" value={m.instructions.length + 1} />
            <Button type="submit" variant="outline">Tambah langkah</Button>
          </form>
        </section>
      ))}
    </div>
  );
}
