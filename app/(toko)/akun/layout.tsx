import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireCustomer } from "@/server/auth";
import { logout } from "@/server/auth/actions";

export const instant = false;

export default async function AkunLayout({ children }: { children: ReactNode }) {
  const session = await requireCustomer();
  if (!session) redirect("/masuk");
  return (
    <div className="px-4 pt-3 pb-24">
      <nav className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto rounded-theme border border-gray-100 bg-white p-1.5 text-xs font-bold shadow-xs">
        <Link href="/akun" className="shrink-0 rounded-theme-sm px-3 py-1.5 text-gray-700 hover:bg-primary-soft hover:text-primary">
          Pesanan
        </Link>
        <Link href="/akun/profil" className="shrink-0 rounded-theme-sm px-3 py-1.5 text-gray-700 hover:bg-primary-soft hover:text-primary">
          Profil
        </Link>
        <Link href="/akun/alamat" className="shrink-0 rounded-theme-sm px-3 py-1.5 text-gray-700 hover:bg-primary-soft hover:text-primary">
          Alamat
        </Link>
        <Link href="/akun/rekening" className="shrink-0 rounded-theme-sm px-3 py-1.5 text-gray-700 hover:bg-primary-soft hover:text-primary">
          Rekening
        </Link>
        <form action={logout.bind(null, "/")} className="ml-auto shrink-0">
          <button type="submit" className="rounded-theme-sm px-3 py-1.5 text-red-500 hover:bg-red-50">
            Keluar
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
