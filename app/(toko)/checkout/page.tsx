import { CheckoutForm } from "@/components/shop/checkout-form";
import { readNoOngkirFlag } from "@/server/checkout/no-ongkir";

export const instant = false;

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ no_ongkir?: string | string[] }>;
}) {
  const sp = await searchParams;
  const noOngkir = await readNoOngkirFlag(sp.no_ongkir);
  return <CheckoutForm noOngkir={noOngkir} />;
}
