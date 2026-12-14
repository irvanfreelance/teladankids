import { z } from "zod";

/** Nilai sah kolom varchar status (didokumentasikan di docs/erd.md §4), divalidasi dengan zod. */
export const orderStatusSchema = z.enum(["unpaid", "paid", "packing", "shipped", "completed", "cancelled"]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  unpaid: "Belum Bayar",
  paid: "Dibayar",
  packing: "Dikemas",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const ORDER_TABS: OrderStatus[] = ["unpaid", "paid", "packing", "shipped", "completed", "cancelled"];

/** Transisi sah yang boleh dilakukan admin. */
export const ADMIN_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  unpaid: ["cancelled"],
  paid: ["packing", "cancelled"],
  packing: ["shipped", "cancelled"],
  shipped: ["completed"],
  completed: [],
  cancelled: [],
};

export const refundStatusSchema = z.enum(["requested", "approved", "transferred", "rejected"]);
export const REFUND_LABEL: Record<string, string> = {
  requested: "Menunggu diproses",
  approved: "Disetujui",
  transferred: "Refund selesai",
  rejected: "Ditolak",
};

export const BANKS = [
  ["BCA", "BCA"], ["BNI", "BNI"], ["MANDIRI", "Mandiri"], ["BRI", "BRI"], ["BSI", "BSI"], ["CIMB", "CIMB Niaga"],
  ["PERMATA", "Permata"], ["BTN", "BTN"], ["DANAMON", "Danamon"], ["OCBC", "OCBC"], ["MAYBANK", "Maybank"],
  ["JAGO", "Bank Jago"], ["SEABANK", "SeaBank"], ["LAINNYA", "Lainnya"],
] as const;
export const bankCodeSchema = z.enum(BANKS.map((b) => b[0]) as [string, ...string[]]);
export const bankLabel = (code: string | null) => BANKS.find((b) => b[0] === code)?.[1] ?? code ?? "-";
