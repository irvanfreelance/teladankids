import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { listAddresses } from "@/server/queries/addresses";
import { removeAddress, saveAddress } from "@/server/account/actions";
import { AddressManager } from "@/components/shop/address-manager";

export const instant = false;

export default async function AddressPage() {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  const addresses = await listAddresses(session.customerId);
  return <AddressManager addresses={addresses} onSave={saveAddress} onRemove={removeAddress} />;
}
