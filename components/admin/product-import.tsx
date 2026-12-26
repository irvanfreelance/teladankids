"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { parseProductImportSheet, previewProductImport, type ProductImportPreviewRow } from "@/lib/product-import";
import { StatusPill } from "@/components/admin/data-table";

const CHUNK = 8;

export function ProductImportPanel({ categorySlugs }: { categorySlugs: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<ProductImportPreviewRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [okCount, setOkCount] = useState(0);
  const [failCount, setFailCount] = useState(0);

  const summary = useMemo(() => ({
    total: rows.length,
    valid: rows.filter((r) => r.valid).length,
    error: rows.filter((r) => !r.valid).length,
  }), [rows]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const parsed = parseProductImportSheet(buf);
    setRows(previewProductImport(parsed, categorySlugs));
    setDone(0);
    setOkCount(0);
    setFailCount(0);
  }

  async function startImport() {
    const valid = rows.filter((r) => r.valid);
    if (!valid.length) {
      toast.error("Tidak ada baris valid untuk diimpor.");
      return;
    }
    setBusy(true);
    let success = 0;
    let failed = 0;
    for (let i = 0; i < valid.length; i += CHUNK) {
      const chunk = valid.slice(i, i + CHUNK).map((row) => ({
        rowNumber: row.rowNumber,
        nama: row.nama,
        slug: row.slug,
        kategoriSlug: row.kategoriSlug,
        harga: row.harga,
        hargaCoret: row.hargaCoret,
        beratGram: row.beratGram,
        status: row.status,
        jenisPenjualan: row.jenisPenjualan,
        sku: row.sku,
        warna: row.warna,
        ukuran: row.ukuran,
        stok: row.stok,
        hargaKhusus: row.hargaKhusus,
        hargaCoretKhusus: row.hargaCoretKhusus,
        deskripsiSingkat: row.deskripsiSingkat,
        urlGambar: row.urlGambar,
      }));
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rows: chunk }),
      });
      const data = (await res.json().catch(() => ({}))) as { results?: { ok: boolean }[]; error?: string };
      if (!res.ok) {
        failed += chunk.length;
        toast.error(data.error || "Gagal mengimpor sebagian data.");
      } else {
        for (const r of data.results ?? []) {
          if (r.ok) success += 1;
          else failed += 1;
        }
      }
      setDone(Math.min(i + chunk.length, valid.length));
      setOkCount(success);
      setFailCount(failed);
    }
    setBusy(false);
    if (failed) toast.error(`Impor selesai: ${success} berhasil, ${failed} gagal.`);
    else toast.success(`Impor selesai: ${success} baris berhasil.`);
    router.refresh();
  }

  const validTotal = summary.valid;
  const pct = validTotal ? Math.round((done / validTotal) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <a href="/api/admin/products/import/template" className="rounded-theme-sm border border-gray-200 bg-white px-3 py-2 text-sm font-semibold">
          Unduh template .xlsx
        </a>
        <label className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">
          Pilih berkas Excel
          <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
      </div>
      <div
        className="rounded-theme border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void onFile(e.dataTransfer.files?.[0]);
        }}
      >
        Tarik berkas .xlsx atau .xls ke sini
      </div>

      {rows.length > 0 ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-theme bg-white p-4 shadow-xs"><p className="text-xs text-gray-500">Total baris</p><p className="text-xl font-extrabold">{summary.total}</p></div>
            <div className="rounded-theme bg-white p-4 shadow-xs"><p className="text-xs text-gray-500">Valid</p><p className="text-xl font-extrabold text-emerald-700">{summary.valid}</p></div>
            <div className="rounded-theme bg-white p-4 shadow-xs"><p className="text-xs text-gray-500">Error</p><p className="text-xl font-extrabold text-red-600">{summary.error}</p></div>
          </div>
          <div className="overflow-x-auto rounded-theme border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">No.</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">SKU</th>
                  <th className="px-3 py-2">Harga</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.sku}-${i}`} className="border-t">
                    <td className="px-3 py-2">{i + 1}</td>
                    <td className="px-3 py-2">{r.nama || "-"}<div className="text-xs text-gray-500">{r.warna} / {r.ukuran}</div></td>
                    <td className="px-3 py-2">{r.sku || "-"}</td>
                    <td className="px-3 py-2">{r.harga ?? "-"}</td>
                    <td className="px-3 py-2">
                      {r.valid ? <StatusPill tone="green">Valid</StatusPill> : <StatusPill tone="red">Error: {r.errors[0]}</StatusPill>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {busy || done > 0 ? (
            <div>
              <div className="mb-1 flex justify-between text-xs text-gray-600">
                <span>Memproses {done} dari {validTotal} baris...</span>
                <span>{pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-gray-500">Berhasil {okCount} · Gagal {failCount}</p>
            </div>
          ) : null}
          <Button type="button" onClick={() => void startImport()} disabled={busy || summary.valid === 0}>
            {busy ? "Mengimpor..." : "Mulai Import"}
          </Button>
        </>
      ) : null}
    </div>
  );
}
