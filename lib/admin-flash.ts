export const ADMIN_TOASTS: Record<string, { type: "success" | "error"; message: string }> = {
  created: { type: "success", message: "Data berhasil ditambahkan." },
  updated: { type: "success", message: "Perubahan berhasil disimpan." },
  deleted: { type: "success", message: "Data berhasil dihapus." },
  archived: { type: "success", message: "Produk berhasil diarsipkan." },
  activated: { type: "success", message: "Status berhasil diaktifkan." },
  deactivated: { type: "success", message: "Status berhasil dinonaktifkan." },
  saved: { type: "success", message: "Pengaturan berhasil disimpan." },
  uploaded: { type: "success", message: "Gambar berhasil diunggah." },
  closed: { type: "success", message: "Pre-order berhasil ditutup." },
  approved: { type: "success", message: "Pengajuan berhasil disetujui." },
  rejected: { type: "success", message: "Pengajuan berhasil ditolak." },
  completed: { type: "success", message: "Proses berhasil diselesaikan." },
  paid: { type: "success", message: "Pencairan berhasil ditandai dibayar." },
  production: { type: "success", message: "Produksi pre-order dimulai." },
};

export function flashPath(path: string, key: string): string {
  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}toast=${encodeURIComponent(key)}`;
}
