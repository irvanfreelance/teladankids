import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { discountPreview, resolvePrice, validateComparePrice, type PricePromo } from "./pricing";

const now = new Date("2026-06-15T10:00:00.000Z");

function promo(patch: Partial<PricePromo> = {}): PricePromo {
  return {
    id: 1,
    name: "Promo Lebaran",
    badgeLabel: "Flash Sale",
    discountType: "percent",
    discountValue: 20,
    maxDiscount: null,
    scopeType: "all",
    startsAt: "2026-06-01T00:00:00.000Z",
    endsAt: "2026-07-01T00:00:00.000Z",
    priority: 100,
    isActive: true,
    deletedAt: null,
    categoryIds: [],
    productIds: [],
    ...patch,
  };
}

const base = {
  basePrice: 100_000,
  priceOverride: null as number | null,
  productCompare: 150_000 as number | null,
  variantCompare: null as number | null,
  productId: 7,
  categoryId: 3,
  now,
};

describe("pricing and strikethrough resolution", () => {
  it("uses product compare price when it is higher than selling price", () => {
    const result = resolvePrice({ ...base, promos: [] });
    assert.equal(result.price, 100_000);
    assert.equal(result.comparePrice, 150_000);
    assert.equal(result.discountPercent, 33);
    assert.equal(result.activePromo, null);
  });

  it("prefers variant compare_at_price_override", () => {
    const result = resolvePrice({ ...base, priceOverride: 80_000, variantCompare: 120_000, promos: [] });
    assert.equal(result.price, 80_000);
    assert.equal(result.comparePrice, 120_000);
  });

  it("applies percent promo and turns regular price into strikethrough", () => {
    const result = resolvePrice({ ...base, productCompare: null, promos: [promo()] });
    assert.equal(result.price, 80_000);
    assert.equal(result.comparePrice, 100_000);
    assert.equal(result.activePromo?.badgeLabel, "Flash Sale");
  });

  it("caps percent promo with max_discount", () => {
    const result = resolvePrice({
      ...base,
      productCompare: null,
      promos: [promo({ discountValue: 50, maxDiscount: 10_000 })],
    });
    assert.equal(result.price, 90_000);
  });

  it("applies fixed rupiah promo", () => {
    const result = resolvePrice({
      ...base,
      productCompare: null,
      promos: [promo({ discountType: "fixed", discountValue: 15_000 })],
    });
    assert.equal(result.price, 85_000);
    assert.equal(result.comparePrice, 100_000);
  });

  it("reverts automatically after ends_at", () => {
    const result = resolvePrice({
      ...base,
      productCompare: 150_000,
      promos: [promo({ endsAt: "2026-06-10T00:00:00.000Z" })],
    });
    assert.equal(result.price, 100_000);
    assert.equal(result.comparePrice, 150_000);
    assert.equal(result.activePromo, null);
  });

  it("picks the best overlapping promo", () => {
    const result = resolvePrice({
      ...base,
      productCompare: null,
      promos: [
        promo({ id: 1, discountValue: 10 }),
        promo({ id: 2, discountType: "fixed", discountValue: 30_000, priority: 50 }),
      ],
    });
    assert.equal(result.price, 70_000);
    assert.equal(result.activePromo?.id, 2);
  });

  it("honors category and product scope", () => {
    const cat = resolvePrice({
      ...base,
      productCompare: null,
      promos: [promo({ scopeType: "categories", categoryIds: [3] })],
    });
    const miss = resolvePrice({
      ...base,
      productCompare: null,
      promos: [promo({ scopeType: "products", productIds: [99] })],
    });
    assert.equal(cat.price, 80_000);
    assert.equal(miss.price, 100_000);
  });

  it("rejects compare price that is not strictly greater than selling price", () => {
    assert.equal(validateComparePrice(100_000, 100_000), "Harga coret harus lebih besar dari harga jual.");
    assert.equal(validateComparePrice(100_000, 90_000), "Harga coret harus lebih besar dari harga jual.");
    assert.equal(validateComparePrice(100_000, 120_000), null);
    assert.equal(validateComparePrice(100_000, null), null);
  });

  it("builds a live discount preview", () => {
    assert.equal(discountPreview(80_000, 100_000), "-20% (Hemat Rp20.000)");
    assert.equal(discountPreview(80_000, 80_000), null);
  });
});
