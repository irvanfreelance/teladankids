import { listPaymentMethods } from "@/server/queries/payment-methods";
import { PaymentAdmin } from "@/components/admin/payment-table";
import { resolveAdminTab } from "@/lib/admin-tabs";

const PAYMENT_TABS = ["daftar", "urutan"] as const;

export default async function PaymentAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [methods, sp] = await Promise.all([listPaymentMethods(false), searchParams]);
  return <PaymentAdmin rows={methods} tab={resolveAdminTab(sp.tab, PAYMENT_TABS)} />;
}
