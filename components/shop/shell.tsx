import Link from "next/link";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import type { Category } from "@/server/queries/categories";
import type { StoreSettings } from "@/server/queries/settings";
import { BottomNav } from "@/components/shop/bottom-nav";
import { NO_ONGKIR_COOKIE, withNoOngkir } from "@/lib/no-ongkir";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="mx-auto h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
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

export async function ShopShell({
  settings, categories, cartCount, children,
}: {
  settings: StoreSettings | null;
  categories: Category[];
  cartCount: number;
  children: ReactNode;
}) {
  const path = (await headers()).get("x-pathname") ?? "/";
  const noOngkir = (await cookies()).get(NO_ONGKIR_COOKIE)?.value === "1";
  const cartHref = withNoOngkir("/keranjang", noOngkir);
  const docked = path.startsWith("/produk/") || path === "/keranjang" || path === "/checkout" || path.startsWith("/bayar/");
  const logged = path.startsWith("/akun");
  const name = settings?.storeName ?? "Toko";
  const wa = settings?.whatsappNumber?.replace(/\D/g, "");
  const tabs = [
    ["/", "Beranda", ICONS.home],
    ["/cari", "Katalog", ICONS.search],
    [cartHref, "Keranjang", ICONS.cart],
    [logged ? "/akun" : "/lacak", logged ? "Pesanan" : "Cek pesanan", ICONS.box],
    [logged ? "/akun/profil" : "/akun", "Akun", ICONS.user],
  ] as const;
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-gray-100 shadow-sm">
      <header className="sticky top-0 z-20 bg-header text-on-header">
        <div className="flex items-center gap-2 px-3 py-2.5">
          <Link href="/" className="shrink-0 text-base font-extrabold tracking-tight">{name}</Link>
          <form action="/cari" className="flex min-w-0 flex-1 overflow-hidden rounded-theme-sm bg-white">
            <input name="q" aria-label="Cari produk" placeholder={`Cari di ${name}`} className="min-w-0 flex-1 px-3 py-1.5 text-sm text-foreground outline-none" />
            <button className="bg-secondary px-3 text-on-secondary" aria-label="Cari"><Icon d={ICONS.search} /></button>
          </form>
          <Link href={cartHref} className="relative" aria-label="Keranjang">
            <Icon d={ICONS.cart} />
            {cartCount > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-secondary px-1.5 text-[10px] font-bold text-on-secondary">{cartCount}</span>}
          </Link>
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="text-sm font-bold">WA</a>}
        </div>
      </header>
      <main className={`w-full flex-1 ${docked ? "pb-16" : "pb-20"}`}>{children}</main>
      <BottomNav cartCount={cartCount} cartHref={cartHref} />
    </div>
  );
}
