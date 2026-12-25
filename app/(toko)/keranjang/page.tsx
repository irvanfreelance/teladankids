import { CartPage } from "@/components/shop/cart-page";
import { readNoOngkirFlag } from "@/server/checkout/no-ongkir";

export const instant = false;

export default async function KeranjangPage({
  searchParams,
}: {
  searchParams: Promise<{ no_ongkir?: string | string[] }>;
}) {
  const sp = await searchParams;
  const noOngkir = await readNoOngkirFlag(sp.no_ongkir);
  return <CartPage noOngkir={noOngkir} />;
}
