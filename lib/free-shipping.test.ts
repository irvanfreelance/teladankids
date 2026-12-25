import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  combineShippingDiscount,
  evaluateFreeShipping,
  fallbackThresholdRule,
  type FreeShippingRule,
} from "./free-shipping";

const now = new Date("2026-06-15T10:00:00.000Z");

function rule(patch: Partial<FreeShippingRule> = {}): FreeShippingRule {
  return {
    id: 1,
    name: "Promo ongkir",
    description: null,
    minPurchase: 100_000,
    maxSubsidy: null,
    targetProvinces: null,
    applicableCouriers: null,
    applicableSaleTypes: "all",
    applicableCategoryIds: null,
    stackableWithVoucher: true,
    priority: 100,
    startsAt: null,
    endsAt: null,
    isActive: true,
    deletedAt: null,
    ...patch,
  };
}

const baseCtx = {
  subtotal: 150_000,
  items: [{ saleType: "ready", categoryId: 3 }],
  province: "Jawa Barat",
  courierCode: "jne",
  courierService: "REG",
  productVoucherApplied: false,
  shippingCost: 20_000,
  now,
};

describe("free shipping rule engine", () => {
  it("matches when subtotal meets the threshold", () => {
    const result = evaluateFreeShipping([rule()], baseCtx);
    assert.equal(result.match?.rule.id, 1);
    assert.equal(result.subsidy, 20_000);
    assert.equal(result.progress, null);
  });

  it("does not match below the threshold and reports remaining progress", () => {
    const result = evaluateFreeShipping([rule({ minPurchase: 200_000, maxSubsidy: 15_000 })], {
      ...baseCtx,
      subtotal: 165_000,
    });
    assert.equal(result.match, null);
    assert.equal(result.progress?.remaining, 35_000);
    assert.equal(result.progress?.maxSubsidy, 15_000);
  });

  it("caps subsidy at max_subsidy", () => {
    const result = evaluateFreeShipping([rule({ maxSubsidy: 12_000 })], { ...baseCtx, shippingCost: 32_000 });
    assert.equal(result.subsidy, 12_000);
  });

  it("filters by province case-insensitively", () => {
    const restricted = rule({ targetProvinces: [" Jawa Barat "] });
    assert.equal(evaluateFreeShipping([restricted], baseCtx).match?.rule.id, 1);
    assert.equal(evaluateFreeShipping([restricted], { ...baseCtx, province: "DKI Jakarta" }).match, null);
    assert.equal(evaluateFreeShipping([restricted], { ...baseCtx, province: null }).match?.rule.id, 1);
  });

  it("filters by courier code", () => {
    const restricted = rule({ applicableCouriers: "jnt,sicepat" });
    assert.equal(evaluateFreeShipping([restricted], baseCtx).match, null);
    assert.equal(evaluateFreeShipping([restricted], { ...baseCtx, courierCode: "JNT" }).match?.rule.id, 1);
  });

  it("filters by sale type", () => {
    const restricted = rule({ applicableSaleTypes: "preorder" });
    assert.equal(evaluateFreeShipping([restricted], baseCtx).match, null);
    assert.equal(
      evaluateFreeShipping([restricted], { ...baseCtx, items: [{ saleType: "preorder", categoryId: 3 }] }).match?.rule.id,
      1,
    );
  });

  it("filters by category", () => {
    const restricted = rule({ applicableCategoryIds: [9, 10] });
    assert.equal(evaluateFreeShipping([restricted], baseCtx).match, null);
    assert.equal(
      evaluateFreeShipping([restricted], { ...baseCtx, items: [{ saleType: "ready", categoryId: 9 }] }).match?.rule.id,
      1,
    );
  });

  it("respects the schedule window", () => {
    const scheduled = rule({ startsAt: "2026-07-01T00:00:00.000Z" });
    const ended = rule({ id: 2, endsAt: "2026-06-01T00:00:00.000Z" });
    const live = rule({ id: 3, startsAt: "2026-06-01T00:00:00.000Z", endsAt: "2026-07-01T00:00:00.000Z" });
    assert.equal(evaluateFreeShipping([scheduled], baseCtx).match, null);
    assert.equal(evaluateFreeShipping([ended], baseCtx).match, null);
    assert.equal(evaluateFreeShipping([live], baseCtx).match?.rule.id, 3);
  });

  it("blocks non-stackable rules when a product voucher is applied", () => {
    const blocked = rule({ stackableWithVoucher: false });
    assert.equal(evaluateFreeShipping([blocked], { ...baseCtx, productVoucherApplied: true }).match, null);
    assert.equal(evaluateFreeShipping([blocked], baseCtx).match?.rule.id, 1);
  });

  it("picks the highest subsidy, then priority, then id", () => {
    const low = rule({ id: 1, maxSubsidy: 5_000, priority: 1 });
    const high = rule({ id: 2, maxSubsidy: 18_000, priority: 50 });
    const sameA = rule({ id: 4, maxSubsidy: 18_000, priority: 10 });
    const sameB = rule({ id: 3, maxSubsidy: 18_000, priority: 10 });
    const picked = evaluateFreeShipping([low, high, sameA, sameB], baseCtx);
    assert.equal(picked.match?.rule.id, 3);
    assert.equal(picked.subsidy, 18_000);
  });

  it("ignores inactive or deleted rules", () => {
    assert.equal(evaluateFreeShipping([rule({ isActive: false })], baseCtx).match, null);
    assert.equal(evaluateFreeShipping([rule({ deletedAt: "2026-01-01T00:00:00.000Z" })], baseCtx).match, null);
  });

  it("combines shipping discounts without exceeding shipping cost", () => {
    assert.equal(combineShippingDiscount(12_000, 20_000, 20_000), 20_000);
    assert.equal(combineShippingDiscount(8_000, 5_000, 20_000), 8_000);
    assert.equal(combineShippingDiscount(0, 0, 20_000), 0);
  });

  it("builds a fallback rule from the store threshold", () => {
    const fallback = fallbackThresholdRule(250_000);
    const result = evaluateFreeShipping([fallback], { ...baseCtx, subtotal: 250_000 });
    assert.equal(result.match?.rule.minPurchase, 250_000);
    assert.equal(result.subsidy, 20_000);
  });
});
