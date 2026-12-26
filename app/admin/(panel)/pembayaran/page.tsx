import { listPaymentMethods } from "@/server/queries/payment-methods";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PaymentMethodsTable } from "./methods-table";

export const instant = false;

export default async function PaymentAdminPage() {
  const methods = await listPaymentMethods(false);
  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Pembayaran"
        description="Kelola metode bayar, biaya admin, dan instruksi transfer."
      />
      <PaymentMethodsTable rows={methods} />
    </div>
  );
}
