import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { conflict } from "@/lib/errors";
import { createCart, getActiveCart, listCartItems, mergeGuestCart, setCartAffiliate, setCartVoucher, upsertCartItem } from "@/server/queries/carts";
import { getVariantsForCart, type VariantForCart } from "@/server/queries/products";
import { getLiveVoucherByCode, countCustomerUsage, getVoucherById } from "@/server/queries/vouchers";
import { getAffiliateBySlug } from "@/server/queries/affiliates";
import { auth } from "@/server/auth";
import { priceCartVariants } from "@/server/services/pricing.service";
import { evaluateCartFreeShipping } from "@/server/services/free-shipping.service";
import { freeShippingProgressCopy } from "@/lib/free-shipping";
import { rp } from "@/lib/money";

const CART = "tk_cart";

export async function cartToken() {
  const jar = await cookies();
  let token = jar.get(CART)?.value;
  if (!token) {
    token = randomBytes(24).toString("hex");
    jar.set(CART, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return token;
}

async function safeAuth() {
  try {
    return await auth();
  } catch {
    return null;
  }
}

async function identity() {
  const session = await safeAuth();
  const customerId = session?.customerId && session.portal !== "admin" ? session.customerId : null;
  const token = customerId ? null : await cartToken();
  if (customerId) {
    const jar = await cookies();
    const guest = jar.get(CART)?.value;
    if (guest) {
      await mergeGuestCart(customerId, guest);
      jar.delete(CART);
    }
  }
  return { customerId, token };
}

async function ensureCart() {
  const idn = await identity();
  let cart = await getActiveCart(idn);
  if (!cart) {
    const jar = await cookies();
    const ref = jar.get("tk_ref")?.value;
    const aff = ref ? await getAffiliateBySlug(ref) : null;
    cart = await createCart({ ...idn, affiliateId: aff?.id ?? null });
  }
  return { cart, customerId: idn.customerId };
}

export interface CartLine extends VariantForCart {
  quantity: number;
  lineTotal: number;
}

export async function readCart() {
  const session = await safeAuth();
  const customerId = session?.customerId && session.portal !== "admin" ? session.customerId : null;
  const jar = await cookies();
  const token = jar.get(CART)?.value ?? null;
  const cart = await getActiveCart(customerId ? { customerId } : { token });
  if (!cart) {
    return {
      cartId: 0, customerId, voucherId: null, voucher: null, lines: [] as CartLine[], subtotal: 0, savings: 0, weight: 0, mixed: false,
      freeShipping: { eligible: false, progressPct: 0, remaining: 0, maxSubsidy: null, message: null },
    };
  }
  const raw = await listCartItems(cart.id);
  const variants = await priceCartVariants(await getVariantsForCart(raw.map((i) => i.variantId)));
  const byId = new Map(variants.map((v) => [v.variantId, v]));
  const lines: CartLine[] = [];
  for (const item of raw) {
    const v = byId.get(item.variantId);
    if (!v) continue;
    const cap = v.saleType === "preorder" ? (v.poRemaining ?? 99) : v.available;
    const quantity = Math.min(item.quantity, Math.max(cap, 0));
    lines.push({ ...v, quantity, lineTotal: v.price * quantity });
  }
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const weight = lines.reduce((s, l) => s + l.weightGram * l.quantity, 0);
  const types = new Set(lines.map((l) => l.saleType));
  const savings = lines.reduce((s, l) => s + Math.max(0, (l.comparePrice ?? l.price) - l.price) * l.quantity, 0);
  const voucher = cart.voucherId ? await getVoucherById(cart.voucherId) : null;
  const productVoucherApplied = Boolean(voucher?.isActive && voucher.discountType !== "free_shipping");
  const shippingEval = await evaluateCartFreeShipping({
    subtotal,
    items: lines.map((l) => ({ saleType: l.saleType, categoryId: l.categoryId })),
    province: null,
    courierCode: null,
    productVoucherApplied,
    shippingCost: 0,
  });
  return {
    cartId: cart.id,
    customerId,
    voucherId: cart.voucherId,
    voucher: voucher
      ? { code: voucher.code, discountType: voucher.discountType, discountValue: voucher.discountValue, maxDiscount: voucher.maxDiscount }
      : null,
    lines,
    subtotal,
    savings,
    weight,
    mixed: types.size > 1,
    freeShipping: {
      eligible: Boolean(shippingEval.match),
      progressPct: shippingEval.match ? 100 : (shippingEval.progress?.progressPct ?? 0),
      remaining: shippingEval.progress?.remaining ?? 0,
      maxSubsidy: shippingEval.match?.rule.maxSubsidy ?? shippingEval.progress?.maxSubsidy ?? null,
      message: freeShippingProgressCopy(shippingEval, rp),
    },
  };
}

export async function changeItem(variantId: number, quantity: number) {
  const { cart } = await ensureCart();
  const [variant] = await getVariantsForCart([variantId]);
  if (!variant?.isActive) throw conflict("UNAVAILABLE", "Produk tidak tersedia");
  if (variant.saleType === "preorder" && !variant.poOpen) throw conflict("PO_CLOSED", "Pre-Order sudah ditutup");
  const current = await readCart();
  const others = current.lines.filter((l) => l.variantId !== variantId);
  if (quantity > 0 && others.some((l) => l.saleType !== variant.saleType)) {
    throw conflict("MIXED_SALE_TYPE", "Keranjang Pre-Order tidak bisa dicampur dengan Ready Stock. Selesaikan atau kosongkan keranjang.");
  }
  const cap = variant.saleType === "preorder" ? (variant.poRemaining ?? 99) : variant.available;
  if (quantity > cap) throw conflict("STOCK", `Stok tersedia hanya ${cap}`);
  await upsertCartItem(cart.id, variantId, quantity);
  return readCart();
}

export function voucherDiscount(type: string, value: number, max: number | null, subtotal: number, shipping: number) {
  if (type === "percent") {
    const raw = Math.floor((subtotal * value) / 100);
    return { discount: Math.min(raw, max ?? raw), shippingDiscount: 0 };
  }
  if (type === "free_shipping") return { discount: 0, shippingDiscount: Math.min(shipping, value || shipping) };
  return { discount: Math.min(value, subtotal), shippingDiscount: 0 };
}

export async function applyVoucher(code: string) {
  const cart = await readCart();
  if (!code) {
    await setCartVoucher(cart.cartId, null);
    return { cart: await readCart(), message: "Voucher dilepas" };
  }
  const voucher = await getLiveVoucherByCode(code);
  if (!voucher) throw conflict("VOUCHER", "Voucher tidak berlaku");
  if (cart.subtotal < voucher.minPurchase) {
    throw conflict("VOUCHER", `Minimal belanja Rp${voucher.minPurchase.toLocaleString("id-ID")}`);
  }
  if (cart.customerId) {
    const used = await countCustomerUsage(voucher.id, cart.customerId);
    if (used >= voucher.perCustomerLimit) throw conflict("VOUCHER", "Batas pemakaian voucher sudah tercapai");
  }
  await setCartVoucher(cart.cartId, voucher.id);
  return { cart: await readCart(), voucher };
}

export async function attachRefAffiliate() {
  const jar = await cookies();
  const ref = jar.get("tk_ref")?.value;
  if (!ref) return;
  const aff = await getAffiliateBySlug(ref);
  if (!aff) return;
  const { cart } = await ensureCart();
  await setCartAffiliate(cart.id, aff.id);
}
