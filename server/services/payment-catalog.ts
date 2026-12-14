import "server-only";
import { cached, TTL } from "@/server/integrations/redis";
import { listPaymentMethods, type PayMethod } from "@/server/queries/payment-methods";

export function paymentOptions(): Promise<PayMethod[]> {
  return cached("payment:methods", TTL.payment, () => listPaymentMethods(true));
}
