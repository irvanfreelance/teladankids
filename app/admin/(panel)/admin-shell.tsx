"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Tags,
  CalendarClock,
  ShoppingBag,
  CreditCard,
  Bell,
  Ticket,
  Truck,
  BadgePercent,
  Image as ImageIcon,
  MessageSquareQuote,
  RotateCcw,
  Users,
  BarChart3,
  Settings,
  Activity,
  Music2,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";

const LINKS: ReadonlyArray<readonly [string, string, LucideIcon]> = [
  ["/admin", "Dasbor", LayoutDashboard],
  ["/admin/produk", "Produk", Package],
  ["/admin/kategori", "Kategori", Tags],
  ["/admin/po", "Rekap PO", CalendarClock],
  ["/admin/pesanan", "Pesanan", ShoppingBag],
  ["/admin/pembayaran", "Pembayaran", CreditCard],
  ["/admin/notifikasi", "Notifikasi", Bell],
  ["/admin/voucher", "Voucher", Ticket],
  ["/admin/gratis-ongkir", "Gratis Ongkir", Truck],
  ["/admin/promo-harga", "Promo Harga", BadgePercent],
  ["/admin/banner", "Banner", ImageIcon],
  ["/admin/testimoni", "Testimoni", MessageSquareQuote],
  ["/admin/refund", "Refund", RotateCcw],
  ["/admin/afiliasi", "Affiliate", Users],
  ["/admin/laporan", "Laporan", BarChart3],
  ["/admin/meta-tracking", "Meta Pixel & CAPI", Activity],
  ["/admin/tiktok-tracking", "TikTok Pixel & API", Music2],
  ["/admin/pengaturan", "Pengaturan", Settings],
];

const MOBILE_TABS: ReadonlyArray<readonly [string, string, LucideIcon]> = [
  ["/admin", "Dasbor", LayoutDashboard],
  ["/admin/produk", "Produk", Package],
  ["/admin/pesanan", "Pesanan", ShoppingBag],
  ["/admin/pembayaran", "Bayar", CreditCard],
  ["/admin/pengaturan", "Atur", Settings],
];

export function AdminShell({
  children,
  logoutAction,
}: {
  children: ReactNode;
  logoutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <div className="min-h-screen w-full bg-gray-50 md:grid md:grid-cols-[240px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-gray-800 bg-gray-900 p-5 text-white md:flex md:flex-col">
        <div className="mb-6 border-b border-gray-800 pb-4">
          <p className="text-base font-extrabold tracking-tight">Admin Toko</p>
          <p className="text-xs text-gray-400">Teladan Kids</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 text-sm">
          {LINKS.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition ${
                isActive(href)
                  ? "bg-gray-800 text-white"
                  : "text-gray-300 hover:bg-gray-800/70 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 text-gray-400" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-gray-900 p-5 text-white shadow-xl">
            <div className="mb-5 flex items-center justify-between border-b border-gray-800 pb-4">
              <div>
                <p className="text-base font-extrabold tracking-tight">Admin Toko</p>
                <p className="text-xs text-gray-400">Teladan Kids</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup menu"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto text-sm">
              {LINKS.map(([href, label, Icon]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition ${
                    isActive(href)
                      ? "bg-gray-800 text-white"
                      : "text-gray-300 hover:bg-gray-800/70 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-gray-400" />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 md:justify-end md:px-8">
          <div className="flex items-center gap-2.5 md:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Buka menu"
              className="rounded-lg border border-gray-200 p-1.5 text-gray-700 hover:bg-gray-50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="font-extrabold text-gray-900">Admin Toko</p>
          </div>
          <form action={logoutAction}>
            <button className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </form>
        </header>

        <main className="min-w-0 flex-1 p-4 pb-20 md:p-8 md:pb-12">{children}</main>

        {/* Mobile Proper Bottom Navbar (5 key tabs) */}
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-gray-200 bg-white py-1.5 md:hidden">
          {MOBILE_TABS.map(([href, label, Icon]) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
                  active ? "text-primary" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
