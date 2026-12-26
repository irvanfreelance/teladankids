import Link from "next/link";
import type { ReactNode } from "react";

export function AdminPageHeader({
  title,
  description,
  actionHref,
  actionLabel,
  backHref,
  backLabel = "Kembali",
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {backHref && (
          <Link href={backHref} className="mb-1 inline-block text-xs font-semibold text-gray-500 hover:text-gray-800">
            &larr; {backLabel}
          </Link>
        )}
        <h1 className="text-2xl font-extrabold text-gray-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-gray-600">{description}</p>}
      </div>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary hover:opacity-90"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function AdminFormCard({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-theme border border-gray-100 bg-white p-5 shadow-xs">
      {title && <h2 className="mb-4 font-bold text-gray-900">{title}</h2>}
      {children}
    </section>
  );
}

export function StatusPill({
  children,
  tone = "gray",
}: {
  children: ReactNode;
  tone?: "gray" | "green" | "amber" | "red" | "blue";
}) {
  const tones = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-700",
    blue: "bg-sky-50 text-sky-700",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${tones[tone]}`}>{children}</span>;
}
