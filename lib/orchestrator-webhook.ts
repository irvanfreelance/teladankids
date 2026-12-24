import { createHmac, timingSafeEqual } from "node:crypto";

export const ORCHESTRATOR_TOLERANCE_SECONDS = 300;

export const ORCHESTRATOR_PAYMENT_EVENTS = [
  "payment.paid",
  "payment.pending",
  "payment.failed",
  "payment.expired",
  "payment.refunded",
  "payment.partially_refunded",
  "payment.chargeback",
] as const;

export type OrchestratorPaymentEvent = (typeof ORCHESTRATOR_PAYMENT_EVENTS)[number];

export interface OrchestratorHeaders {
  timestamp: string;
  signature: string;
  eventId: string;
}

export interface OrchestratorPaymentData {
  order_id: string;
  status?: string;
  previous_status?: string | null;
  amount?: string;
  currency?: string;
  payment_method?: string;
  payment_channel?: string;
  paid_at?: string | null;
}

export interface OrchestratorPaymentPayload {
  event_type: string;
  event_id?: string;
  sent_at?: string;
  platform?: string | { code?: string; domain?: string };
  vendor?: {
    code?: string;
    environment?: string;
    transaction_id?: string | null;
    status?: string;
    status_code?: string;
    fraud_status?: string | null;
  };
  data?: OrchestratorPaymentData;
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function signOrchestratorPayload(secret: string, timestamp: string, rawBody: string): string {
  return "v1=" + createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

/** Accept comma-separated rotation tokens (`v1=new,v1=old`). */
export function verifyOrchestratorSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signatureHeader: string,
): boolean {
  if (!secret || !timestamp || !signatureHeader) return false;
  const expected = signOrchestratorPayload(secret, timestamp, rawBody);
  return signatureHeader
    .split(",")
    .map((s) => s.trim())
    .some((candidate) => candidate.length > 0 && safeEqual(candidate, expected));
}

export function isFreshOrchestratorTimestamp(timestamp: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  if (!/^\d+$/.test(timestamp)) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts)) return false;
  return Math.abs(nowSeconds - ts) <= ORCHESTRATOR_TOLERANCE_SECONDS;
}

export function readOrchestratorHeaders(headers: Headers): OrchestratorHeaders {
  return {
    timestamp: headers.get("x-orchestrator-timestamp") ?? "",
    signature: headers.get("x-orchestrator-signature") ?? "",
    eventId: headers.get("x-orchestrator-event-id") ?? "",
  };
}

export function platformCode(platform: OrchestratorPaymentPayload["platform"]): string | null {
  if (typeof platform === "string") return platform;
  if (platform && typeof platform === "object" && typeof platform.code === "string") return platform.code;
  return null;
}

export function isPingPayload(value: unknown): value is { event_type: "ping" } {
  return Boolean(value && typeof value === "object" && (value as { event_type?: unknown }).event_type === "ping");
}

export function parseOrchestratorJson(rawBody: string): unknown {
  return JSON.parse(rawBody) as unknown;
}

function eventTypeFromStatus(status: string | undefined): string {
  if (status === "PAID") return "payment.paid";
  if (status === "EXPIRED") return "payment.expired";
  if (status === "FAILED" || status === "CANCELLED") return "payment.failed";
  if (status === "REFUNDED") return "payment.refunded";
  if (status === "PARTIALLY_REFUNDED") return "payment.partially_refunded";
  if (status === "CHARGEBACK") return "payment.chargeback";
  return "payment.pending";
}

export function asPaymentPayload(value: unknown): OrchestratorPaymentPayload | null {
  if (!value || typeof value !== "object") return null;
  const event = value as OrchestratorPaymentPayload;
  if (typeof event.event_type === "string" && event.event_type) return event;
  // Manual routing override may omit event_type and vendor; infer from data.status.
  if (event.data && typeof event.data.order_id === "string" && event.data.order_id) {
    return { ...event, event_type: eventTypeFromStatus(event.data.status) };
  }
  return null;
}

export function paymentOrderId(event: OrchestratorPaymentPayload): string | null {
  const orderId = event.data?.order_id;
  return typeof orderId === "string" && orderId.length > 0 ? orderId : null;
}

export function amountMatchesGross(amount: string | undefined, grossAmount: number): boolean {
  if (amount === undefined || amount === "") return true;
  const n = Number(amount);
  if (!Number.isFinite(n)) return false;
  return Math.round(n) === grossAmount;
}

export function orchestratorIdempotencyKey(eventId: string): string {
  return `orch:${eventId}`;
}

export type OrchestratorAuthFailure = { ok: false; status: 401; error: string };
export type OrchestratorAuthSuccess = { ok: true };

export function authenticateOrchestratorRequest(input: {
  secret: string;
  timestamp: string;
  signature: string;
  rawBody: string;
  nowSeconds?: number;
}): OrchestratorAuthSuccess | OrchestratorAuthFailure {
  if (!input.secret) return { ok: false, status: 401, error: "missing_secret" };
  if (!verifyOrchestratorSignature(input.secret, input.timestamp, input.rawBody, input.signature)) {
    return { ok: false, status: 401, error: "invalid_signature" };
  }
  if (!isFreshOrchestratorTimestamp(input.timestamp, input.nowSeconds)) {
    return { ok: false, status: 401, error: "stale_timestamp" };
  }
  return { ok: true };
}
