"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";

export type AdminColumn = {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  className?: string;
};

export type AdminRow = {
  id: string | number;
  searchText: string;
  cells: Record<string, ReactNode>;
};

export function AdminDataTable({
  title,
  description,
  createHref,
  createLabel,
  searchPlaceholder = "Cari data...",
  columns,
  rows,
  emptyMessage = "Belum ada data.",
  toolbar,
  headerActions,
}: {
  title: string;
  description?: string;
  createHref?: string;
  createLabel?: string;
  searchPlaceholder?: string;
  columns: AdminColumn[];
  rows: AdminRow[];
  emptyMessage?: string;
  toolbar?: ReactNode;
  headerActions?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) => r.searchText.toLowerCase().includes(needle));
  }, [q, rows]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, totalPages);
  const offset = (current - 1) * pageSize;
  const pageRows = filtered.slice(offset, offset + pageSize);
  const startRow = total === 0 ? 0 : offset + 1;
  const endRow = Math.min(offset + pageRows.length, total);

  const alignClass = (align?: AdminColumn["align"]) =>
    align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";

  return (
    <section className="overflow-hidden rounded-theme border border-gray-100 bg-white shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-4 py-4">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">{title}</h1>
          {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          {createHref && createLabel ? (
            <Link href={createHref} className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">
              {createLabel}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 px-4 py-3">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder={searchPlaceholder}
          className="min-w-[200px] flex-1 rounded-theme-sm border border-gray-200 px-3 py-1.5 text-sm outline-none focus:border-primary"
        />
        {toolbar}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="w-12 px-3 py-3 text-center">No.</th>
              {columns.map((col) => (
                <th key={col.key} className={`px-3 py-3 ${alignClass(col.align)} ${col.className ?? ""}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center text-gray-500">
                  {q ? "Tidak ada data yang cocok dengan pencarian." : emptyMessage}
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <tr key={row.id} className="hover:bg-gray-50/70">
                  <td className="px-3 py-2.5 text-center font-mono text-xs text-gray-500">{offset + idx + 1}</td>
                  {columns.map((col) => (
                    <td key={col.key} className={`px-3 py-2.5 ${alignClass(col.align)} ${col.className ?? ""}`}>
                      {row.cells[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2 p-3 md:hidden">
        {pageRows.length === 0 ? (
          <li className="rounded-theme-sm border border-gray-100 p-4 text-center text-xs text-gray-500">
            {q ? "Tidak ada data yang cocok dengan pencarian." : emptyMessage}
          </li>
        ) : (
          pageRows.map((row, idx) => (
            <li key={row.id} className="rounded-theme-sm border border-gray-100 p-3 text-sm">
              <p className="mb-2 text-[11px] font-semibold text-gray-400">No. {offset + idx + 1}</p>
              {columns.map((col) => (
                <div key={col.key} className={`mb-1 ${col.key === "aksi" ? "mt-2 flex flex-wrap justify-end gap-2" : ""}`}>
                  {col.key !== "aksi" ? <p className="text-[11px] text-gray-400">{col.header}</p> : null}
                  <div>{row.cells[col.key]}</div>
                </div>
              ))}
            </li>
          ))
        )}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-xs text-gray-600">
        <p>
          Menampilkan <span className="font-semibold text-gray-900">{startRow}</span>–
          <span className="font-semibold text-gray-900">{endRow}</span> dari{" "}
          <span className="font-semibold text-gray-900">{total}</span> data
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1">
            Tampil
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-gray-200 px-2 py-1"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </label>
          <button
            type="button"
            disabled={current <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:text-gray-300"
          >
            Sebelumnya
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === totalPages || Math.abs(n - current) <= 1)
            .map((n, i, arr) => (
              <span key={n} className="flex items-center gap-1">
                {i > 0 && arr[i - 1] !== n - 1 ? <span className="px-1 text-gray-300">…</span> : null}
                <button
                  type="button"
                  onClick={() => setPage(n)}
                  className={`min-w-8 rounded border px-2 py-1.5 font-medium ${
                    n === current ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {n}
                </button>
              </span>
            ))}
          <button
            type="button"
            disabled={current >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:text-gray-300"
          >
            Berikutnya
          </button>
        </div>
      </div>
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
  const map = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-700",
    blue: "bg-blue-50 text-blue-700",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${map[tone]}`}>{children}</span>;
}
