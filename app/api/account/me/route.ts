import { connection } from "next/server";
import { json } from "@/lib/api";
import { auth } from "@/server/auth";
import { getCustomer } from "@/server/queries/customers";
import { listAddresses } from "@/server/queries/addresses";

export async function GET() {
  await connection();
  const session = await auth();
  if (!session?.customerId || (session.portal !== "customer" && session.portal !== "affiliate")) {
    return json({ loggedIn: false, user: null, addresses: [] });
  }
  const [customer, addresses] = await Promise.all([
    getCustomer(session.customerId),
    listAddresses(session.customerId),
  ]);
  return json({
    loggedIn: true,
    user: customer
      ? { name: customer.name, email: customer.email, phone: customer.phone ?? "" }
      : { name: session.user?.name ?? "", email: session.user?.email ?? "", phone: "" },
    addresses,
  });
}
