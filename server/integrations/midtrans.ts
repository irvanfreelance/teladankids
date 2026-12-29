import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/errors";
import { insertPaymentLog } from "@/server/queries/payment-logs";

function serverKey() {
  const k = process.env.MIDTRANS_SERVER_KEY;
  if (!k) throw new AppError(503, "PAYMENT_UNAVAILABLE", "Pembayaran belum bisa diproses. Kunci Midtrans belum diisi.");
  return k;
}

function prod() {
  if (process.env.MIDTRANS_IS_PRODUCTION === "true") return true;
  if (process.env.MIDTRANS_IS_PRODUCTION === "false") return false;
  const k = process.env.MIDTRANS_SERVER_KEY ?? "";
  return k.length > 0 && !k.startsWith("SB-");
}

function apiBase() {
  return prod() ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
}

function snapBase() {
  return prod() ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
}

export interface ChargeInput {
  orderId: string;
  amount: number;
  paymentCode: string;
  customer: { name: string; email?: string | null; phone: string };
  itemDetails?: { id: string; price: number; quantity: number; name: string }[];
}

export interface ChargeResult {
  transactionId: string | null;
  status: string;
  vaNumber: string | null;
  billerCode: string | null;
  billKey: string | null;
  qrString: string | null;
  qrUrl: string | null;
  deeplink: string | null;
  raw: unknown;
}

function chargeBody(input: ChargeInput): Record<string, unknown> {
  const base = {
    transaction_details: { order_id: input.orderId, gross_amount: input.amount },
    customer_details: {
      first_name: input.customer.name,
      email: input.customer.email || undefined,
      phone: input.customer.phone,
    },
    ...(input.itemDetails?.length ? { item_details: input.itemDetails } : {}),
  };
  const code = input.paymentCode;
  if (code === "qris") return { ...base, payment_type: "qris", qris: { acquirer: "gopay" } };
  if (code === "gopay") return { ...base, payment_type: "gopay", gopay: { enable_callback: true } };
  if (code === "ovo") return { ...base, payment_type: "ovo" };
  if (code === "shopeepay") return { ...base, payment_type: "shopeepay", shopeepay: { callback_url: process.env.AUTH_URL } };
  if (code === "mandiri_va") return { ...base, payment_type: "echannel", echannel: { bill_info1: "Pembayaran", bill_info2: input.orderId } };
  const bank = code.replace("_va", "");
  return { ...base, payment_type: "bank_transfer", bank_transfer: { bank } };
}

async function remember(orderNumber: string, endpoint: string, request: unknown, response: unknown, httpStatus: number) {
  try {
    await insertPaymentLog({
      orderNumber,
      endpoint,
      type: "PAYMENT_REQUEST",
      request: JSON.stringify(request),
      response: JSON.stringify(response),
      httpStatus,
    });
  } catch {
    /* jejak gagal tidak membatalkan pembayaran */
  }
}

export async function chargeCore(input: ChargeInput): Promise<ChargeResult> {
  const endpoint = `${apiBase()}/v2/charge`;
  const request = chargeBody(input);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(serverKey() + ":").toString("base64"),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(request),
  });
  const raw = (await res.json()) as Record<string, unknown>;
  await remember(input.orderId, endpoint, request, raw, res.status);
  if (!res.ok || (raw.status_code && !["200", "201"].includes(String(raw.status_code)))) {
    throw new AppError(502, "MIDTRANS", String(raw.status_message ?? "Pembayaran gagal dibuat. Coba metode lain."));
  }
  const va = Array.isArray(raw.va_numbers) ? (raw.va_numbers[0] as { va_number?: string }) : undefined;
  const actions = Array.isArray(raw.actions) ? (raw.actions as { name?: string; url?: string }[]) : [];
  return {
    transactionId: (raw.transaction_id as string) ?? null,
    status: String(raw.transaction_status ?? "pending"),
    vaNumber: va?.va_number ?? (raw.permata_va_number as string) ?? null,
    billerCode: (raw.biller_code as string) ?? null,
    billKey: (raw.bill_key as string) ?? null,
    qrString: (raw.qr_string as string) ?? null,
    qrUrl: actions.find((a) => a.name === "generate-qr-code")?.url ?? null,
    deeplink: actions.find((a) => a.name === "deeplink-redirect")?.url ?? null,
    raw,
  };
}

function snapEnabledPayments(paymentCode?: string): string[] | undefined {
  if (!paymentCode) return undefined;
  if (paymentCode === "mandiri_va") return ["echannel"];
  if (paymentCode === "qris") return ["other_qris"];
  return [paymentCode];
}

export async function createSnap(input: {
  orderId: string;
  amount: number;
  paymentCode?: string;
  name: string;
  email?: string | null;
  phone: string;
  itemDetails?: { id: string; price: number; quantity: number; name: string }[];
}) {
  const endpoint = `${snapBase()}/snap/v1/transactions`;
  const enabled_payments = snapEnabledPayments(input.paymentCode);
  const request = {
    transaction_details: { order_id: input.orderId, gross_amount: input.amount },
    customer_details: { first_name: input.name, email: input.email || undefined, phone: input.phone },
    ...(input.itemDetails?.length ? { item_details: input.itemDetails } : {}),
    ...(enabled_payments ? { enabled_payments } : {}),
  };
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(serverKey() + ":").toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });
  const raw = (await res.json()) as { token?: string; redirect_url?: string };
  await remember(input.orderId, endpoint, request, raw, res.status);
  if (!res.ok || !raw.token) throw new AppError(502, "MIDTRANS", "Pembayaran cadangan gagal dibuat.");
  return { token: raw.token, redirectUrl: raw.redirect_url ?? null };
}

export function verifySignature(body: { order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string }) {
  const expected = createHash("sha512")
    .update(`${body.order_id ?? ""}${body.status_code ?? ""}${body.gross_amount ?? ""}${serverKey()}`)
    .digest("hex");
  const given = body.signature_key ?? "";
  if (expected.length !== given.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}

export function notificationIdempotency(body: Record<string, string | undefined>) {
  return createHash("sha256")
    .update([body.order_id, body.status_code, body.transaction_status, body.gross_amount, body.transaction_time].join("|"))
    .digest("hex");
}
