import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { listAddresses } from "@/server/queries/addresses";
import { removeAddress, saveAddress } from "@/server/account/actions";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AreaPicker } from "@/components/shop/area-picker";

export default async function AddressPage() {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  const addresses = await listAddresses(session.customerId);
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold">Buku alamat</h1>
      {addresses.map((a) => (
        <div key={a.id} className="rounded-theme bg-white p-3 text-sm">
          <p className="font-bold">{a.label} {a.isDefault && "· utama"}</p>
          <p>{a.recipientName} · {a.phone}</p>
          <p>{a.addressLine}, {a.areaLabel}</p>
          <form action={removeAddress}><input type="hidden" name="id" value={a.id} /><button className="text-red-600">Hapus</button></form>
        </div>
      ))}
      <form action={saveAddress} className="max-w-md">
        <h2 className="mb-2 font-bold">Tambah alamat</h2>
        <Field label="Label"><Input name="label" defaultValue="Rumah" /></Field>
        <Field label="Nama penerima"><Input name="name" required /></Field>
        <Field label="HP"><Input name="phone" required /></Field>
        <AreaPicker />
        <Field label="Alamat"><Input name="address" required /></Field>
        <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" name="default" /> Jadikan utama</label>
        <Button type="submit">Simpan alamat</Button>
      </form>
    </div>
  );
}
