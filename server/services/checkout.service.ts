import "server-only";
import { tx } from "@/server/db/client";
import { AppError, conflict } from "@/lib/errors";
import { getSettings } from "@/server/queries/settings";
import { getVariantsForCart } from "@/server/queries/products";
import { priceCartVariants } from "@/server/services/pricing.service";
import { evaluateCartFreeShipping, pickShippingDiscount } from "@/server/services/free-shipping.service";
import { claimVoucherQuota, countCustomerUsage, getVoucherById, recordVoucherUsage } from "@/server/queries/vouchers";
import { getArea } from "@/server/queries/shipping";
import { getCartById, markCartConverted } from "@/server/queries/carts";
import { addHistory, insertItems, insertOrder, insertShipment, type NewItem } from "@/server/queries/orders";
import { reservePo, reserveStock } from "@/server/queries/inventory";
import { getAffiliateById } from "@/server/queries/affiliates";
import { priceFor } from "@/server/services/shipping.service";
import { voucherDiscount } from "@/server/services/cart.service";
import { normalizePhone } from "@/lib/format";
import { rp } from "@/lib/money";
import { recordNotice } from "@/server/services/notify.service";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";
import { trackCheckoutCreated } from "@/server/services/ad-tracking.service";

export interface CheckoutItem {
  variantId: number;
  quantity: number;
}

export interface CheckoutInput {
  customerId: number | null;
  cartId: number | null;
  items: CheckoutItem[];
  recipientName: string;
  phone: string;
  email: string | null;
  addressLine: string;
  areaId: number;
  courier: string;
  service: string;
  note: string | null;
  noOngkir?: boolean;
}

export async function placeOrder(input: CheckoutInput) {
  if (!process.env.MIDTRANS_SERVER_KEY) {
    throw new AppError(503, "PAYMENT_UNAVAILABLE", "Pembayaran belum bisa diproses. Kunci Midtrans belum diisi.");
  }
  if (!input.noOngkir && !process.env.RAJAONGKIR_API_KEY) {
    throw new AppError(503, "SHIPPING_UNAVAILABLE", "Ongkir belum bisa dihitung. Kunci RajaOngkir belum diisi.");
  }
  const settings = await getSettings();
  if (!settings) throw new AppError(500, "SETTINGS", "Pengaturan toko belum ada");
  const area = await getArea(input.areaId);
  if (!area) throw new AppError(404, "NOT_FOUND", "Wilayah tidak ditemukan");

  const ids = input.items.map((i) => i.variantId);
  const variants = await priceCartVariants(await getVariantsForCart(ids));
  const byId = new Map(variants.map((v) => [v.variantId, v]));
  const lines = input.items.map((i) => {
    const v = byId.get(i.variantId);
    if (!v?.isActive) throw conflict("UNAVAILABLE", "Ada produk yang tidak tersedia");
    return { ...v, quantity: i.quantity };
  });
  const types = new Set(lines.map((l) => l.saleType));
  if (types.size > 1) throw conflict("MIXED_SALE_TYPE", "Pre-Order dan Ready Stock tidak bisa dalam satu pesanan.");
  for (const line of lines) {
    if (line.quantity < 1) throw conflict("QTY", "Jumlah tidak valid");
    if (line.saleType === "preorder") {
      if (!line.poOpen) throw conflict("PO_CLOSED", `${line.productName} Pre-Order sudah ditutup`);
      if (line.poRemaining !== null && line.quantity > line.poRemaining) {
        throw conflict("QUOTA", `Kuota ${line.productName} tersisa ${line.poRemaining}`);
      }
    } else if (line.quantity > line.available) {
      throw conflict("STOCK", `${line.productName} tersisa ${line.available}`);
    }
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const weight = lines.reduce((s, l) => s + l.weightGram * l.quantity, 0);
  let rate: { courier: string; courierName: string; service: string; cost: number };
  try {
    rate = await priceFor(input.areaId, weight, input.courier, input.service);
  } catch (e) {
    if (!input.noOngkir) throw e;
    rate = { courier: input.courier, courierName: input.courier.toUpperCase(), service: input.service, cost: 0 };
  }
  const originalShipping = input.noOngkir ? 0 : rate.cost;
  let voucherId: number | null = null;
  let voucherCode: string | null = null;
  let discount = 0;
  let voucherShippingDiscount = 0;
  let voucherType: string | null = null;
  const source = input.cartId ? await getCartById(input.cartId) : null;
  if (source && input.customerId && source.customerId && source.customerId !== input.customerId) {
    throw new AppError(403, "FORBIDDEN", "Keranjang bukan milik Anda");
  }
  if (source?.voucherId) {
      const voucher = await getVoucherById(source.voucherId);
      if (voucher?.isActive) {
        if (input.customerId) {
          const used = await countCustomerUsage(voucher.id, input.customerId);
          if (used >= voucher.perCustomerLimit) throw conflict("VOUCHER", "Batas pemakaian voucher sudah tercapai");
        }
        if (subtotal < voucher.minPurchase) throw conflict("VOUCHER", `Minimal belanja Rp${voucher.minPurchase.toLocaleString("id-ID")}`);
        const cut = voucherDiscount(voucher.discountType, voucher.discountValue, voucher.maxDiscount, subtotal, originalShipping);
        discount = cut.discount;
        voucherShippingDiscount = cut.shippingDiscount;
        voucherId = voucher.id;
        voucherCode = voucher.code;
        voucherType = voucher.discountType;
      }
  }

  const productVoucherApplied = Boolean(voucherType && voucherType !== "free_shipping");
  const shippingEval = input.noOngkir
    ? { match: null, subsidy: 0, progress: null }
    : await evaluateCartFreeShipping({
        subtotal,
        items: lines.map((l) => ({ saleType: l.saleType, categoryId: l.categoryId })),
        province: area.province,
        courierCode: rate.courier,
        courierService: rate.service,
        productVoucherApplied,
        shippingCost: originalShipping,
      });
  const shippingDiscount = input.noOngkir ? 0 : pickShippingDiscount(shippingEval.subsidy, voucherShippingDiscount, originalShipping);
  const appliedRule = shippingEval.match && shippingEval.subsidy >= voucherShippingDiscount ? shippingEval.match.rule : null;
  const grand = Math.max(0, subtotal - discount + originalShipping - shippingDiscount);
  const phone = normalizePhone(input.phone);
  const hasPreorder = lines[0]?.saleType === "preorder";
  const poDates = lines.map((l) => l.poEstShipDate).filter(Boolean) as string[];
  const poEst = poDates.sort().at(-1) ?? null;
  const aff = source?.affiliateId ? await getAffiliateById(source.affiliateId) : null;

  const order = await tx(async (t) => {
    const created = await insertOrder({
      customerId: input.customerId,
      guestName: input.customerId ? null : input.recipientName,
      guestEmail: input.email,
      guestPhone: input.customerId ? null : phone,
      shipRecipientName: input.recipientName,
      shipPhone: phone,
      shipAddressLine: input.addressLine,
      shipAreaId: area.id,
      shipCity: area.city,
      shipPostalCode: area.postalCode,
      courierCode: rate.courier,
      courierService: rate.service,
      courierLabel: `${rate.courierName} ${rate.service}`,
      shippingCost: originalShipping,
      voucherId,
      voucherCode,
      subtotal,
      discountTotal: discount,
      shippingDiscount,
      freeShippingRuleId: appliedRule && appliedRule.id > 0 ? appliedRule.id : null,
      freeShippingRuleName: appliedRule ? appliedRule.name : null,
      grandTotal: grand,
      totalWeightGram: weight,
      hasPreorder,
      poEstShipDate: poEst,
      affiliateId: aff?.status === "active" ? aff.id : null,
      affiliateRefSlug: aff?.status === "active" ? aff.refSlug : null,
      affiliateClickId: null,
      customerNote: input.note,
      expiresAtMinutes: settings.orderExpiryMinutes,
    }, t);

    const items: NewItem[] = lines.map((l) => ({
      productId: l.productId,
      variantId: l.variantId,
      productName: l.productName,
      variantLabel: `${l.color} / ${l.size}`,
      sku: l.sku,
      imageUrl: l.imageUrl,
      unitPrice: l.price,
      quantity: l.quantity,
      lineTotal: l.price * l.quantity,
      weightGram: l.weightGram,
      saleType: l.saleType,
      poCloseAt: l.poCloseAt,
      poEstShipDate: l.poEstShipDate,
    }));
    await insertItems(created.id, items, t);

    const poByProduct = new Map<number, number>();
    for (const line of lines) {
      if (line.saleType === "preorder") {
        poByProduct.set(line.productId, (poByProduct.get(line.productId) ?? 0) + line.quantity);
      } else {
        const ok = await reserveStock(line.variantId, line.quantity, created.id, t);
        if (!ok) throw conflict("STOCK", `${line.productName} baru saja habis`);
      }
    }
    for (const [productId, qty] of poByProduct) {
      const ok = await reservePo(productId, qty, t);
      if (!ok) throw conflict("PO_CLOSED", "Kuota atau jadwal Pre-Order sudah tertutup");
    }
    if (voucherId) {
      const claimed = await claimVoucherQuota(voucherId, t);
      if (!claimed) throw conflict("VOUCHER", "Kuota voucher habis");
      const voucherShipUsed = voucherShippingDiscount > 0 && voucherShippingDiscount >= (shippingEval.subsidy ?? 0)
        ? Math.min(voucherShippingDiscount, shippingDiscount)
        : 0;
      await recordVoucherUsage(voucherId, created.id, input.customerId, discount + voucherShipUsed, t);
    }
    await insertShipment(created.id, rate.courier, rate.service, originalShipping, t);
    await addHistory({ orderId: created.id, from: null, to: "unpaid", actor: input.customerId ? "customer" : "system", customerId: input.customerId, note: "Pesanan dibuat" }, t);
    if (input.cartId) await markCartConverted(input.cartId, t);
    return created;
  });

  await invalidateStorefront();
  await recordNotice("ORDER_PENDING", order.orderNumber, { phone: input.phone, email: input.email, customerId: input.customerId }, {
    nama: input.recipientName,
    nominal: rp(grand),
    order: order.orderNumber,
    metode: "halaman bayar",
    va_number: "-",
    resi: "",
    kurir: input.courier,
  });
  await trackCheckoutCreated({
    orderNumber: order.orderNumber,
    value: grand,
    email: input.email,
    phone: input.phone,
    numItems: lines.reduce((s, l) => s + l.quantity, 0),
    contentIds: lines.map((l) => String(l.productId)),
  });
  return { orderNumber: order.orderNumber, grandTotal: grand };
}
