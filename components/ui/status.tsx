import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/status";

const COLORS: Record<OrderStatus, string> = {
  unpaid: "#d97706",
  paid: "#0d9488",
  packing: "#2563eb",
  shipped: "#7c3aed",
  completed: "#16a34a",
  cancelled: "#6b7280",
};

export function StatusBadge({ status }: { status: string }) {
  const s = status as OrderStatus;
  const color = COLORS[s] ?? "#6b7280";
  return (
    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ color, background: color + "1a" }}>
      {ORDER_STATUS_LABEL[s] ?? status}
    </span>
  );
}
