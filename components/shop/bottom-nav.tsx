"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ICONS = {
  home: "M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z",
  search: "M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3",
  cart: "M6 6h15l-1.5 9h-12zM6 6 5 3H2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  box: "M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8",
  user: "M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
};

export function BottomNav({ cartCount, cartHref = "/keranjang" }: { cartCount: number; cartHref?: string }) {
  const path = usePathname() || "/";
  const docked =
    path === "/masuk" ||
    path.startsWith("/produk/") ||
    path === "/keranjang" ||
    path === "/checkout" ||
    path.startsWith("/bayar/");
  if (docked) return null;

  const logged = path.startsWith("/akun");
  const tabs = [
    ["/", "Beranda", ICONS.home],
    ["/cari", "Katalog", ICONS.search],
    [cartHref, "Keranjang", ICONS.cart],
    [logged ? "/akun" : "/lacak", logged ? "Pesanan" : "Cek Pesanan", ICONS.box],
    [logged ? "/akun/profil" : "/akun", "Akun", ICONS.user],
  ] as const;

  return (
    <nav className="fbar flex border-t bg-white">
      {tabs.map(([href, label, icon]) => {
        const hrefPath = href.split("?")[0] ?? href;
        const on = hrefPath === "/" ? path === "/" : path.startsWith(hrefPath);
        return (
          <Link
            key={label}
            href={href}
            className={`relative flex-1 py-2 text-center text-[11px] ${
              on ? "font-bold text-primary" : "text-gray-500"
            }`}
          >
            <div className="mb-0.5 flex justify-center">
              <Icon d={icon} />
            </div>
            {label}
            {href.startsWith("/keranjang") && cartCount > 0 && (
              <span className="absolute left-1/2 top-0.5 ml-2 rounded-full bg-secondary px-1.5 text-[10px] text-on-secondary">
                {cartCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
