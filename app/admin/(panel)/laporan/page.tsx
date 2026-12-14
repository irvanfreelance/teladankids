export default function ReportPage() {
  return (
    <form className="max-w-md space-y-3" action="/api/admin/reports">
      <h1 className="text-xl font-extrabold">Laporan penjualan</h1>
      <label className="block text-sm">Dari<input type="date" name="from" required className="mt-1 w-full rounded-theme-sm border px-2 py-1" /></label>
      <label className="block text-sm">Sampai<input type="date" name="to" required className="mt-1 w-full rounded-theme-sm border px-2 py-1" /></label>
      <div className="flex gap-2">
        <button name="format" value="xlsx" className="rounded-theme-sm bg-primary px-3 py-2 text-sm font-bold text-on-primary">Unduh XLSX</button>
        <button name="format" value="pdf" className="rounded-theme-sm border px-3 py-2 text-sm font-bold">Unduh PDF</button>
      </div>
    </form>
  );
}
