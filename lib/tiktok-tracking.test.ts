import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTikTokEventId,
  normalizeEmailForHash,
  normalizePhoneForHash,
} from "./tiktok-tracking";

test("normalizeEmailForHash", () => {
  assert.equal(normalizeEmailForHash("  User@Example.COM "), "user@example.com");
  assert.equal(normalizeEmailForHash("invalid"), null);
  assert.equal(normalizeEmailForHash(null), null);
});

test("normalizePhoneForHash", () => {
  assert.equal(normalizePhoneForHash("0812-3456-7890"), "6281234567890");
  assert.equal(normalizePhoneForHash("+62 812 3456 7890"), "6281234567890");
  assert.equal(normalizePhoneForHash("81234567890"), "6281234567890");
  assert.equal(normalizePhoneForHash("123"), null);
});

test("buildTikTokEventId creates unique deduplication ids", () => {
  const a = buildTikTokEventId("CompletePayment", 5);
  const b = buildTikTokEventId("CompletePayment", 5);
  assert.notEqual(a, b);
  assert.ok(a.startsWith("tktt_r5_completepayment_"));
});
