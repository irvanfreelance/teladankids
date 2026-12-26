import Link from "next/link";
import type { ReactNode } from "react";

export function FormPage({
  title,
  backHref,
  children,
}: {
  title: string;
  backHref: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold text-gray-900">{title}</h1>
        <Link href={backHref} className="rounded-theme-sm border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Kembali
        </Link>
      </div>
      {children}
    </div>
  );
}

export function FormCard({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs md:p-5">
      {title ? <h2 className="mb-3 font-bold text-gray-900">{title}</h2> : null}
      {children}
    </section>
  );
}
