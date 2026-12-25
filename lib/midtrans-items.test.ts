import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMidtransItemDetails, midtransItemsTotal } from "./midtrans-items";

describe("Midtrans item_details", () => {
  it("matches gross_amount when shipping is charged", () => {
    const order = {
      items: [{ sku: "TK-01", productName: "Kaos", variantLabel: "Merah / M", unitPrice: 75000, quantity: 2 }],
      subtotal: 150000,
      discountTotal: 10000,
      grandTotal: 155000,
    };
    const details = buildMidtransItemDetails(order, 2000);
    assert.equal(midtransItemsTotal(details), 157000);
    assert.equal(details.some((d) => d.id === "SHIPPING" && d.price === 15000), true);
  });

  it("omits shipping when no_ongkir zeros the cost", () => {
    const order = {
      items: [{ sku: "TK-01", productName: "Kaos", variantLabel: "Merah / M", unitPrice: 75000, quantity: 1 }],
      subtotal: 75000,
      discountTotal: 0,
      grandTotal: 75000,
    };
    const details = buildMidtransItemDetails(order, 0);
    assert.equal(midtransItemsTotal(details), 75000);
    assert.equal(details.some((d) => d.id === "SHIPPING"), false);
  });
});
