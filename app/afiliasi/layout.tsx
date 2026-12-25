import type { ReactNode } from "react";
import Link from "next/link";
import { AffiliateBottomNav } from "@/components/affiliate/bottom-nav";

export const instant = false;

export default function AffiliateLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-[430px] bg-amber-50 pb-20 shadow-sm">
      <header className="sticky top-0 z-20 border-b border-secondary/30 bg-white px-4 py-3">
        <div className="flex items-center justify-between">
          <Link href="/afiliasi" className="font-extrabold text-secondary">Ruang affiliate</Link>
          <Link href="/" className="text-sm">Ke toko</Link>
        </div>
      </header>
      <div className="px-4 py-6">{children}</div>
      <AffiliateBottomNav />
    </div>
  );
}
