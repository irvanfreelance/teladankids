import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireCustomer } from "@/server/auth";
import { logout } from "@/server/auth/actions";

export default async function AkunLayout({ children }: { children: ReactNode }) {
  const session = await requireCustomer();
  if (!session) redirect("/masuk");
  return (
    <div>
      <nav className="mb-4 flex flex-wrap gap-3 text-sm font-semibold">
        <Link href="/akun">Pesanan</Link>
        <Link href="/akun/profil">Profil</Link>
        <Link href="/akun/alamat">Alamat</Link>
        <Link href="/akun/rekening">Rekening refund</Link>
        <form action={logout.bind(null, "/") }><button className="text-gray-500">Keluar</button></form>
      </nav>
      {children}
    </div>
  );
}
