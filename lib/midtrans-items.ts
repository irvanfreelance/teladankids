export interface MidtransItemDetail {
  id: string;
  price: number;
  quantity: number;
  name: string;
}

export interface MidtransOrderSnapshot {
  items: { sku: string; productName: string; variantLabel: string; unitPrice: number; quantity: number }[];
  subtotal: number;
  discountTotal: number;
  grandTotal: number;
}

function clip(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max);
}

/** Susun item_details Midtrans agar jumlahnya sama dengan gross_amount. */
export function buildMidtransItemDetails(order: MidtransOrderSnapshot, adminFee: number): MidtransItemDetail[] {
  const details: MidtransItemDetail[] = order.items.map((item, index) => ({
    id: clip(item.sku || `ITEM-${index + 1}`, 50),
    price: item.unitPrice,
    quantity: item.quantity,
    name: clip(`${item.productName} ${item.variantLabel}`.trim() || "Produk", 50),
  }));
  if (order.discountTotal > 0) {
    details.push({ id: "DISCOUNT", price: -order.discountTotal, quantity: 1, name: "Diskon" });
  }
  const netShipping = order.grandTotal - (order.subtotal - order.discountTotal);
  if (netShipping > 0) {
    details.push({ id: "SHIPPING", price: netShipping, quantity: 1, name: "Ongkos Kirim" });
  }
  if (adminFee > 0) {
    details.push({ id: "ADMIN", price: adminFee, quantity: 1, name: "Biaya Layanan" });
  }
  return details;
}

export function midtransItemsTotal(details: MidtransItemDetail[]): number {
  return details.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
