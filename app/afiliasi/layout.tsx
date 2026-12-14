import type { ReactNode } from "react";

export const instant = false;
import Link from "next/link";

const TABS = [
  ["/afiliasi", "Beranda"],
  ["/afiliasi#tautan", "Link"],
  ["/afiliasi#komisi", "Komisi"],
  ["/afiliasi#materi", "Materi"],
  ["/afiliasi#cairkan", "Cairkan"],
] as const;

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
      <nav className="fbar flex border-t bg-white">
        {TABS.map(([href, label]) => (
          <Link key={label} href={href} className="flex-1 py-2 text-center text-[11px] font-semibold text-gray-600">{label}</Link>
        ))}
      </nav>
    </div>
  );
}
