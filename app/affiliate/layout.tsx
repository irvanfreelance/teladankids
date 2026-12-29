import type { ReactNode } from "react";
import { SafeImg } from "@/components/ui/safe-img";
import Link from "next/link";
import { AffiliateBottomNav } from "@/components/affiliate/bottom-nav";
import { getStoreSettings } from "@/server/loaders/settings";
import { Toaster } from "sonner";

export const instant = false;

export default async function AffiliateLayout({ children }: { children: ReactNode }) {
  const s = await getStoreSettings();
  return (
    <div className="mx-auto min-h-screen w-full max-w-[430px] bg-amber-50 pb-20 shadow-sm">
      <header className="sticky top-0 z-20 border-b border-secondary/30 bg-white px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/affiliate" className="flex items-center gap-2 font-extrabold text-secondary">
            {s?.logoUrl && (
              <SafeImg src={s.logoUrl} alt={s.storeName} variant="logo" className="h-7 w-7 rounded-full object-contain" />
            )}
            <span>Ruang affiliate</span>
          </Link>
          <Link href="/" target="_blank" rel="noopener noreferrer" className="text-sm">Ke toko</Link>
        </div>
      </header>
      <div className="px-4 py-6">{children}</div>
      <AffiliateBottomNav />
      <Toaster position="top-center" richColors />
    </div>
  );
}
