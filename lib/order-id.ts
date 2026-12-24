/** Midtrans order_id must match orchestrator routing: case-sensitive `TK-` prefix, max 50 chars. */
export const MIDTRANS_ORDER_ID_RE = /^[A-Za-z0-9._~-]{1,50}$/;

/**
 * Build the Midtrans `order_id` for a payment attempt.
 * New store order numbers already start with `TK-`. Legacy `ORD…` numbers are prefixed
 * so unpaid orders created before the cutover still route to Teladan Kids.
 */
export function midtransOrderId(orderNumber: string, attempt: number): string {
  const base = orderNumber.startsWith("TK-") ? orderNumber : `TK-${orderNumber}`;
  const id = `${base}-${attempt}`;
  if (!MIDTRANS_ORDER_ID_RE.test(id)) {
    throw new Error("Midtrans order_id is invalid");
  }
  return id;
}
