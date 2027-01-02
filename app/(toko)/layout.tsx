import type { ReactNode } from "react";

export const instant = false;
import { connection } from "next/server";
import { ShopShell } from "@/components/shop/shell";
import { getCategories } from "@/server/services/catalog.service";
import { readCart } from "@/server/services/cart.service";
import { noteAffiliateVisit } from "@/server/services/affiliate-visit";
import { getStoreSettings } from "@/server/loaders/settings";
import { getCachedPublicMetaTrackingConfig } from "@/server/loaders/meta-tracking";
import { MetaPixelTracker } from "@/components/shop/meta-pixel-tracker";
import { Toaster } from "sonner";

export default async function TokoLayout({ children }: { children: ReactNode }) {
  await connection();
  await noteAffiliateVisit();
  const [settings, categories, cart, metaTracking] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    readCart(),
    getCachedPublicMetaTrackingConfig(),
  ]);
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);
  return (
    <>
      <MetaPixelTracker config={metaTracking} />
      <ShopShell settings={settings} categories={categories} cartCount={count}>{children}</ShopShell>
      <Toaster position="top-center" richColors />
    </>
  );
}
