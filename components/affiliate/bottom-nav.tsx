"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, Home, Images, Link2, Wallet } from "lucide-react";

const TABS = [
  { href: "/affiliate", label: "Beranda", Icon: Home },
  { href: "/affiliate/link", label: "Link", Icon: Link2 },
  { href: "/affiliate/komisi", label: "Komisi", Icon: Coins },
  { href: "/affiliate/materi", label: "Materi", Icon: Images },
  { href: "/affiliate/cairkan", label: "Cairkan", Icon: Wallet },
] as const;

export function AffiliateBottomNav() {
  const path = usePathname() || "";
  if (path.startsWith("/affiliate/login") || path.startsWith("/affiliate/daftar")) {
    return null;
  }

  return (
    <nav className="fbar flex border-t bg-white">
      {TABS.map(({ href, label, Icon }) => {
        const active = href === "/affiliate" ? path === "/affiliate" : path.startsWith(href);
        return (
          <Link
            key={label}
            href={href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-center text-[11px] ${
              active ? "font-bold text-secondary" : "font-semibold text-gray-500"
            }`}
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
