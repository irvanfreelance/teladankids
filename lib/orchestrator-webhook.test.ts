import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { midtransOrderId } from "./order-id";
import {
  asPaymentPayload,
  authenticateOrchestratorRequest,
  isFreshOrchestratorTimestamp,
  isPingPayload,
  signOrchestratorPayload,
  verifyOrchestratorSignature,
} from "./orchestrator-webhook";

const SECRET = "test_secret_contoh_jangan_dipakai_di_production";
const TIMESTAMP = "1798123456";
const RAW_BODY =
  '{"event_type":"payment.paid","platform":{"code":"TK","domain":"teladankids.com"},"vendor":{"code":"midtrans","environment":"production","transaction_id":"7f3c2a1e-5b6d-4c8e-9a10-11aa22bb3101","status":"settlement","status_code":"200","fraud_status":"accept"},"data":{"order_id":"TK-20261224-000101","status":"PAID","previous_status":null,"amount":"150000.00","currency":"IDR","payment_method":"qris","payment_channel":"gopay","paid_at":"2026-12-24T02:15:50.000Z"},"event_id":"eeeeeeee-eeee-4eee-8eee-000000000101","sent_at":"2026-12-24T02:15:51.120Z"}';
const SIGNATURE = "v1=acabc255731954a4f66e94a4034a1999bc6a6b947d46ff478e4b31a9b93b13e8";

describe("orchestrator HMAC-SHA256", () => {
  it("matches the documented test vector", () => {
    assert.equal(signOrchestratorPayload(SECRET, TIMESTAMP, RAW_BODY), SIGNATURE);
    assert.equal(verifyOrchestratorSignature(SECRET, TIMESTAMP, RAW_BODY, SIGNATURE), true);
  });

  it("accepts comma-separated rotation signatures", () => {
    const rotated = `v1=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa,${SIGNATURE}`;
    assert.equal(verifyOrchestratorSignature(SECRET, TIMESTAMP, RAW_BODY, rotated), true);
    const oldFirst = `${SIGNATURE},v1=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`;
    assert.equal(verifyOrchestratorSignature(SECRET, TIMESTAMP, RAW_BODY, oldFirst), true);
  });

  it("rejects a tampered body or missing secret", () => {
    assert.equal(verifyOrchestratorSignature(SECRET, TIMESTAMP, RAW_BODY + " ", SIGNATURE), false);
    assert.equal(verifyOrchestratorSignature("", TIMESTAMP, RAW_BODY, SIGNATURE), false);
    assert.equal(verifyOrchestratorSignature(SECRET, TIMESTAMP, RAW_BODY, "v1=deadbeef"), false);
  });
});

describe("orchestrator timestamp window", () => {
  it("accepts timestamps within ±300 seconds", () => {
    assert.equal(isFreshOrchestratorTimestamp("1000", 1000), true);
    assert.equal(isFreshOrchestratorTimestamp("1000", 1300), true);
    assert.equal(isFreshOrchestratorTimestamp("1300", 1000), true);
  });

  it("rejects missing, non-numeric, or stale timestamps", () => {
    assert.equal(isFreshOrchestratorTimestamp("", 1000), false);
    assert.equal(isFreshOrchestratorTimestamp("abc", 1000), false);
    assert.equal(isFreshOrchestratorTimestamp("1000", 1301), false);
    assert.equal(isFreshOrchestratorTimestamp("1301", 1000), false);
  });
});

describe("orchestrator request authentication", () => {
  it("returns 401 when the secret is not configured", () => {
    const result = authenticateOrchestratorRequest({
      secret: "",
      timestamp: TIMESTAMP,
      signature: SIGNATURE,
      rawBody: RAW_BODY,
      nowSeconds: Number(TIMESTAMP),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 401);
  });

  it("returns 401 for a bad signature even with a fresh timestamp", () => {
    const result = authenticateOrchestratorRequest({
      secret: SECRET,
      timestamp: TIMESTAMP,
      signature: "v1=00",
      rawBody: RAW_BODY,
      nowSeconds: Number(TIMESTAMP),
    });
    assert.equal(result.ok, false);
  });

  it("accepts a valid signed request inside the replay window", () => {
    const result = authenticateOrchestratorRequest({
      secret: SECRET,
      timestamp: TIMESTAMP,
      signature: SIGNATURE,
      rawBody: RAW_BODY,
      nowSeconds: Number(TIMESTAMP),
    });
    assert.equal(result.ok, true);
  });
});

describe("ping payload", () => {
  it("detects the admin Test Ping body", () => {
    assert.equal(isPingPayload({ event_type: "ping", platform: "TK", sent_at: "2026-12-24T15:00:00.000Z" }), true);
    assert.equal(isPingPayload({ event_type: "payment.paid" }), false);
  });

  it("accepts a signed ping inside the replay window", () => {
    const rawBody = '{"event_type":"ping","platform":"TK","sent_at":"2026-12-24T15:00:00.000Z"}';
    const timestamp = "1798123456";
    const signature = signOrchestratorPayload(SECRET, timestamp, rawBody);
    const result = authenticateOrchestratorRequest({
      secret: SECRET,
      timestamp,
      signature,
      rawBody,
      nowSeconds: Number(timestamp),
    });
    assert.equal(result.ok, true);
    assert.equal(isPingPayload(JSON.parse(rawBody)), true);
  });
});

describe("manual override payload", () => {
  it("infers payment.paid when event_type and vendor are omitted", () => {
    const parsed = asPaymentPayload({
      data: { order_id: "TK-20261224-000101", status: "PAID", amount: "150000.00", currency: "IDR" },
    });
    assert.equal(parsed?.event_type, "payment.paid");
    assert.equal(parsed?.data?.order_id, "TK-20261224-000101");
  });
});

describe("Midtrans order_id prefix", () => {
  it("keeps TK- order numbers and prefixes legacy ORD numbers", () => {
    assert.equal(midtransOrderId("TK-20261224-001001", 1), "TK-20261224-001001-1");
    assert.equal(midtransOrderId("ORD2612241001", 2), "TK-ORD2612241001-2");
  });
});
