import "server-only";
import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { getAffiliateByCustomer } from "@/server/queries/affiliates";

export async function requireActiveAffiliate() {
  const session = await requireCustomer();
  if (!session?.customerId || session.portal !== "affiliate") redirect("/affiliate/login");
  const aff = await getAffiliateByCustomer(session.customerId);
  if (!aff) redirect("/affiliate/daftar");
  if (aff.status !== "active") redirect("/affiliate");
  return aff;
}
