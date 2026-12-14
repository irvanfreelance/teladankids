import Link from "next/link";

export const instant = false;
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireAdmin } from "@/server/auth";
import { logout } from "@/server/auth/actions";

const LINKS = [
  ["/admin", "Dasbor"],
  ["/admin/produk", "Produk"],
  ["/admin/po", "Rekap PO"],
  ["/admin/pesanan", "Pesanan"],
  ["/admin/pembayaran", "Pembayaran"],
  ["/admin/notifikasi", "Notifikasi"],
  ["/admin/voucher", "Voucher"],
  ["/admin/banner", "Banner"],
  ["/admin/refund", "Refund"],
  ["/admin/afiliasi", "Affiliate"],
  ["/admin/laporan", "Laporan"],
  ["/admin/pengaturan", "Pengaturan"],
] as const;

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await requireAdmin();
  if (!session) redirect("/admin/masuk");
  return (
    <div className="md:grid md:grid-cols-[220px_1fr]">
      <aside className="hidden bg-gray-900 p-4 text-white md:block">
        <p className="mb-4 font-extrabold">Admin toko</p>
        <nav className="flex flex-col gap-2 text-sm">{LINKS.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
      </aside>
      <div>
        <div className="flex justify-end border-b bg-white px-4 py-3">
          <form action={logout.bind(null, "/admin/masuk")}><button className="text-sm">Keluar</button></form>
        </div>
        <div className="p-4 pb-24">{children}</div>
        <nav className="fixed inset-x-0 bottom-0 flex gap-2 overflow-x-auto border-t bg-white px-2 py-2 text-xs md:hidden">
          {LINKS.map(([href, label]) => <Link key={href} href={href} className="shrink-0 rounded-full bg-gray-100 px-3 py-1">{label}</Link>)}
        </nav>
      </div>
    </div>
  );
}
