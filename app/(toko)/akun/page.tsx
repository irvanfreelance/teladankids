import Link from "next/link";
import { requireCustomer } from "@/server/auth";
import { redirect } from "next/navigation";
import { countCustomerOrders, listCustomerOrders } from "@/server/queries/orders";
import { ORDER_TABS, ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { fmtDate } from "@/lib/format";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  const tab = (await searchParams).tab;
  const status = ORDER_TABS.includes(tab as OrderStatus) ? tab! : null;
  const [orders, counts] = await Promise.all([
    listCustomerOrders(session.customerId, status, 20, 0),
    countCustomerOrders(session.customerId),
  ]);
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">Pesanan saya</h1>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto text-sm">
        <Link href="/akun" className={!status ? "font-bold text-primary" : ""}>Semua</Link>
        {ORDER_TABS.map((t) => (
          <Link key={t} href={`/akun?tab=${t}`} className={status === t ? "font-bold text-primary" : ""}>
            {ORDER_STATUS_LABEL[t]} ({counts[t] ?? 0})
          </Link>
        ))}
      </div>
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id} className="rounded-theme bg-white p-3">
            <div className="flex items-center justify-between">
              <Link href={`/akun/pesanan/${o.orderNumber}`} className="font-bold">{o.orderNumber}</Link>
              <StatusBadge status={o.status} />
            </div>
            <p className="text-sm text-gray-500">{fmtDate(o.createdAt)} · {rp(o.grandTotal)}</p>
            <p className="text-sm">{o.items.map((i) => i.productName).join(", ")}</p>
          </li>
        ))}
      </ul>
      {orders.length === 0 && <p className="text-sm text-gray-500">Belum ada pesanan di tab ini.</p>}
    </div>
  );
}
