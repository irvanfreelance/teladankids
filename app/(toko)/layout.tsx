import type { ReactNode } from "react";

export const instant = false;
import { connection } from "next/server";
import { ShopShell } from "@/components/shop/shell";
import { getCategories } from "@/server/services/catalog.service";
import { readCart } from "@/server/services/cart.service";
import { noteAffiliateVisit } from "@/server/services/affiliate-visit";
import { getStoreSettings } from "@/server/loaders/settings";
import { getCachedPublicMetaTrackingConfig } from "@/server/loaders/meta-tracking";
import { getCachedPublicTikTokTrackingConfig } from "@/server/loaders/tiktok-tracking";
import { MetaPixelTracker } from "@/components/shop/meta-pixel-tracker";
import { TikTokPixelTracker } from "@/components/shop/tiktok-pixel-tracker";
import { Toaster } from "sonner";

export default async function TokoLayout({ children }: { children: ReactNode }) {
  await connection();
  await noteAffiliateVisit();
  const [settings, categories, cart, metaTracking, tiktokTracking] = await Promise.all([
    getStoreSettings(),
    getCategories(),
    readCart(),
    getCachedPublicMetaTrackingConfig(),
    getCachedPublicTikTokTrackingConfig(),
  ]);
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);
  return (
    <>
      <MetaPixelTracker config={metaTracking} />
      <TikTokPixelTracker config={tiktokTracking} />
      <ShopShell settings={settings} categories={categories} cartCount={count}>{children}</ShopShell>
      <Toaster position="top-center" richColors />
    </>
  );
}
