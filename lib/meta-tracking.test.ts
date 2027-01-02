import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMetaEventId,
  matchMetaPath,
  parseCustomDataJson,
  validateCustomDataJson,
} from "./meta-tracking";

test("matchMetaPath exact", () => {
  assert.equal(matchMetaPath("/checkout", "/checkout", "exact"), true);
  assert.equal(matchMetaPath("/checkout/", "/checkout", "exact"), true);
  assert.equal(matchMetaPath("/checkout/sukses", "/checkout", "exact"), false);
  assert.equal(matchMetaPath("/", "/", "exact"), true);
});

test("matchMetaPath prefix", () => {
  assert.equal(matchMetaPath("/produk/baju-anak", "/produk", "prefix"), true);
  assert.equal(matchMetaPath("/produk", "/produk", "prefix"), true);
  assert.equal(matchMetaPath("/produk-lain", "/produk", "prefix"), false);
  assert.equal(matchMetaPath("/apa-saja", "/", "prefix"), true);
});

test("matchMetaPath wildcard", () => {
  assert.equal(matchMetaPath("/produk/gamis-anak", "/produk/*", "wildcard"), true);
  assert.equal(matchMetaPath("/produk", "/produk/*", "wildcard"), false);
  assert.equal(matchMetaPath("/bayar/TK-12345", "/bayar/*", "wildcard"), true);
  assert.equal(matchMetaPath("/kategori/baju/anak", "/kategori/*", "wildcard"), true);
});

test("parseCustomDataJson and validateCustomDataJson", () => {
  assert.deepEqual(parseCustomDataJson(null), {});
  assert.deepEqual(parseCustomDataJson(""), {});
  assert.deepEqual(parseCustomDataJson('{"currency":"IDR","value":150000}'), {
    currency: "IDR",
    value: 150000,
  });
  assert.deepEqual(parseCustomDataJson("[1,2,3]"), {});
  assert.deepEqual(parseCustomDataJson("{broken"), {});

  assert.equal(validateCustomDataJson(""), null);
  assert.equal(validateCustomDataJson('{"currency":"IDR"}'), null);
  assert.ok(validateCustomDataJson("[1,2,3]") !== null);
  assert.ok(validateCustomDataJson("{broken") !== null);
});

test("buildMetaEventId creates unique deduplication ids", () => {
  const a = buildMetaEventId("ViewContent", 10);
  const b = buildMetaEventId("ViewContent", 10);
  assert.notEqual(a, b);
  assert.ok(a.startsWith("tk_r10_viewcontent_"));
});
