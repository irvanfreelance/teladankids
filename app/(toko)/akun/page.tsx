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
      <h1 className="mb-3 text-xl font-extrabold text-gray-900">Pesanan saya</h1>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link
          href="/akun"
          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            !status ? "bg-primary text-on-primary shadow-xs" : "border border-gray-200 bg-white text-gray-600"
          }`}
        >
          Semua
        </Link>
        {ORDER_TABS.map((t) => (
          <Link
            key={t}
            href={`/akun?tab=${t}`}
            className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              status === t ? "bg-primary text-on-primary shadow-xs" : "border border-gray-200 bg-white text-gray-600"
            }`}
          >
            {ORDER_STATUS_LABEL[t]} ({counts[t] ?? 0})
          </Link>
        ))}
      </div>

      {orders.length > 0 ? (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <Link href={`/akun/pesanan/${o.orderNumber}`} className="text-sm font-extrabold text-gray-900 hover:text-primary">
                  {o.orderNumber}
                </Link>
                <StatusBadge status={o.status} />
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {fmtDate(o.createdAt)} · <span className="font-bold text-secondary">{rp(o.grandTotal)}</span>
              </p>
              <p className="mt-1.5 line-clamp-2 text-sm text-gray-700">
                {o.items.map((i) => i.productName).join(", ")}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-theme border border-gray-100 bg-white px-4 py-10 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-sm font-bold text-gray-700">Belum ada pesanan</p>
          <p className="mt-1 text-xs text-gray-500">Yuk, mulai belanja produk pilihan untuk si kecil.</p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center justify-center rounded-theme-sm bg-primary px-5 py-2 text-xs font-bold text-on-primary shadow-xs"
          >
            Belanja Sekarang
          </Link>
        </div>
      )}
    </div>
  );
}
