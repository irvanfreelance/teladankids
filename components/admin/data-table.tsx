"use client";

import { useMemo, useState, type ReactNode } from "react";

export type AdminColumn<T> = {
  header: string;
  className?: string;
  align?: "left" | "right" | "center";
  cell: (row: T) => ReactNode;
};

export function AdminDataTable<T>({
  rows,
  columns,
  searchText,
  searchPlaceholder = "Cari data...",
  emptyTitle = "Belum ada data",
  emptyHint = "Data akan muncul di sini setelah ditambahkan.",
  toolbar,
  filters,
  defaultPageSize = 10,
  rowKey,
}: {
  rows: T[];
  columns: AdminColumn<T>[];
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyHint?: string;
  toolbar?: ReactNode;
  filters?: ReactNode;
  defaultPageSize?: number;
  rowKey: (row: T) => string | number;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => searchText(row).toLowerCase().includes(q));
  }, [query, rows, searchText]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(offset, offset + pageSize);
  const startRow = total === 0 ? 0 : offset + 1;
  const endRow = Math.min(offset + pageRows.length, total);

  function onSearch(value: string) {
    setQuery(value);
    setPage(1);
  }

  return (
    <section className="overflow-hidden rounded-theme border border-gray-100 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <input
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="min-w-[200px] flex-1 rounded-theme-sm border border-gray-200 px-3 py-1.5 text-sm outline-none focus:border-primary"
          />
          {filters}
        </div>
        {toolbar}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="w-12 px-3 py-3 text-center">No.</th>
              {columns.map((col, colIdx) => (
                <th
                  key={col.header}
                  className={`px-3 py-3 ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : ""} ${colIdx === columns.length - 1 ? "sticky right-0 bg-gray-50" : ""} ${col.className ?? ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center">
                  <p className="font-semibold text-gray-700">{emptyTitle}</p>
                  <p className="mt-1 text-xs text-gray-500">{emptyHint}</p>
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <tr key={rowKey(row)} className="hover:bg-gray-50/70">
                  <td className="px-3 py-2.5 text-center font-mono text-xs text-gray-500">
                    {(currentPage - 1) * pageSize + idx + 1}
                  </td>
                  {columns.map((col, colIdx) => (
                    <td
                      key={col.header}
                      className={`px-3 py-2.5 ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : ""} ${colIdx === columns.length - 1 ? "sticky right-0 bg-white" : ""} ${col.className ?? ""}`}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-xs text-gray-600">
        <p>
          Menampilkan <span className="font-semibold text-gray-900">{startRow}</span>–
          <span className="font-semibold text-gray-900">{endRow}</span> dari{" "}
          <span className="font-semibold text-gray-900">{total}</span> data
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            Baris
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-gray-200 px-2 py-1"
            >
              {[10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <span>
            Halaman {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300"
          >
            &laquo; Sebelumnya
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:border-gray-100 disabled:text-gray-300"
          >
            Berikutnya &raquo;
          </button>
        </div>
      </div>
    </section>
  );
}
