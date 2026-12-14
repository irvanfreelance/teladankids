import "server-only";
import { cookies, headers } from "next/headers";
import { getAffiliateBySlug, recordClick } from "@/server/queries/affiliates";
import { getActiveCart, setCartAffiliate } from "@/server/queries/carts";
import { auth } from "@/server/auth";

/** Catat klik link affiliate sekali per pengunjung, affiliate, halaman, dan hari. */
export async function noteAffiliateVisit() {
  const jar = await cookies();
  const ref = jar.get("tk_ref")?.value;
  if (!ref) return;
  const aff = await getAffiliateBySlug(ref);
  if (!aff) return;
  const path = (await headers()).get("x-pathname") || "/";
  const visitor = jar.get("tk_vid")?.value || "anon";
  const day = new Date().toISOString().slice(0, 10);
  await recordClick({
    affiliateId: aff.id,
    productId: null,
    visitorId: visitor,
    landingPath: path.slice(0, 300),
    referrer: null,
    dedupeKey: `${visitor}:${aff.id}:${day}:${path}`.slice(0, 100),
  });
  const session = await auth();
  const customerId = session?.customerId && session.portal !== "admin" ? session.customerId : null;
  const cart = await getActiveCart(customerId ? { customerId } : { token: jar.get("tk_cart")?.value });
  if (cart) await setCartAffiliate(cart.id, aff.id);
}
