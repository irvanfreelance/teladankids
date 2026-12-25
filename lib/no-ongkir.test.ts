import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isNoOngkirFlag, withNoOngkir } from "./no-ongkir";

describe("no_ongkir flag", () => {
  it("accepts 1 and true", () => {
    assert.equal(isNoOngkirFlag("1"), true);
    assert.equal(isNoOngkirFlag("true"), true);
    assert.equal(isNoOngkirFlag(["1"]), true);
  });

  it("rejects missing or other values", () => {
    assert.equal(isNoOngkirFlag(undefined), false);
    assert.equal(isNoOngkirFlag(null), false);
    assert.equal(isNoOngkirFlag("0"), false);
    assert.equal(isNoOngkirFlag(""), false);
    assert.equal(isNoOngkirFlag("yes"), false);
  });

  it("appends the query param once", () => {
    assert.equal(withNoOngkir("/checkout", true), "/checkout?no_ongkir=1");
    assert.equal(withNoOngkir("/checkout?no_ongkir=1", true), "/checkout?no_ongkir=1");
    assert.equal(withNoOngkir("/checkout", false), "/checkout");
    assert.equal(withNoOngkir("/produk/kaos?ref=abc", true), "/produk/kaos?ref=abc&no_ongkir=1");
  });
});
