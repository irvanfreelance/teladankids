export const ADMIN_TOASTS = {
  created: "Data berhasil ditambahkan",
  updated: "Perubahan berhasil disimpan",
  deleted: "Data berhasil dihapus",
  archived: "Data berhasil diarsipkan",
  saved: "Pengaturan berhasil disimpan",
  activated: "Status berhasil diaktifkan",
  deactivated: "Status berhasil dinonaktifkan",
  closed: "Pre-order berhasil ditutup",
  started: "Produksi pre-order dimulai",
  approved: "Pengajuan berhasil disetujui",
  rejected: "Pengajuan berhasil ditolak",
  transferred: "Refund ditandai sudah ditransfer",
  paid: "Pencairan ditandai sudah dibayar",
  stock: "Stok berhasil disesuaikan",
} as const;

export type AdminToastKey = keyof typeof ADMIN_TOASTS;

export function adminFlashPath(path: string, toast: AdminToastKey, error?: string) {
  const params = new URLSearchParams();
  if (error) params.set("error", error);
  else params.set("toast", toast);
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}
