"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Compass } from "lucide-react";

export function NotFoundView() {
  const path = usePathname() || "/";

  const isAdmin = path.startsWith("/admin");
  const isAffiliate = path.startsWith("/affiliate");

  const roleLabel = isAdmin ? "Panel Admin" : isAffiliate ? "Ruang Affiliate" : "Toko";
  const backHref = isAdmin ? "/admin" : isAffiliate ? "/affiliate" : "/";
  const backLabel = isAdmin
    ? "Kembali ke Dasbor Admin"
    : isAffiliate
      ? "Kembali ke Beranda Affiliate"
      : "Kembali ke Beranda Toko";

  return (
    <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-theme border border-gray-100 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Compass className="h-7 w-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">404 · {roleLabel}</p>
        <h1 className="mt-1.5 text-2xl font-extrabold text-gray-900">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          Maaf, halaman yang kamu cari tidak tersedia atau alamatnya sudah berubah.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href={backHref}
            className="inline-flex w-full items-center justify-center gap-2 rounded-theme bg-primary px-4 py-3 text-sm font-bold text-on-primary shadow-xs transition active:opacity-80"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </Link>
          {(isAdmin || isAffiliate) && (
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-theme border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              Ke Halaman Utama Toko
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
