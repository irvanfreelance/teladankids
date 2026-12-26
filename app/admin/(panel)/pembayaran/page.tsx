import { listPaymentMethods } from "@/server/queries/payment-methods";
import { PaymentAdmin } from "@/components/admin/payment-table";

export default async function PaymentAdminPage() {
  const methods = await listPaymentMethods(false);
  return <PaymentAdmin rows={methods} />;
}
