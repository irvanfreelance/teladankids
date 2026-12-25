export interface PricePromo {
  id: number;
  name: string;
  badgeLabel: string | null;
  discountType: "percent" | "fixed";
  discountValue: number;
  maxDiscount: number | null;
  scopeType: "all" | "categories" | "products";
  startsAt: string;
  endsAt: string;
  priority: number;
  isActive: boolean;
  deletedAt?: string | null;
  categoryIds: number[];
  productIds: number[];
}

export interface ActivePromoInfo {
  id: number;
  name: string;
  badgeLabel: string | null;
  endsAt: string;
}

export interface ResolvedPrice {
  regularPrice: number;
  price: number;
  comparePrice: number | null;
  discountPercent: number;
  savings: number;
  activePromo: ActivePromoInfo | null;
}

export interface ResolvePriceInput {
  basePrice: number;
  priceOverride: number | null;
  productCompare: number | null;
  variantCompare: number | null;
  productId: number;
  categoryId: number;
  promos: PricePromo[];
  now?: Date;
}

export function isLivePromo(promo: PricePromo, now: Date = new Date()): boolean {
  if (!promo.isActive || promo.deletedAt) return false;
  const t = now.getTime();
  if (new Date(promo.startsAt).getTime() > t) return false;
  if (new Date(promo.endsAt).getTime() <= t) return false;
  return true;
}

export function promoApplies(promo: PricePromo, productId: number, categoryId: number): boolean {
  if (promo.scopeType === "all") return true;
  if (promo.scopeType === "categories") return promo.categoryIds.includes(categoryId);
  if (promo.scopeType === "products") return promo.productIds.includes(productId);
  return false;
}

export function promoDiscountAmount(promo: PricePromo, regularPrice: number): number {
  const price = Math.max(0, Math.round(regularPrice));
  if (promo.discountType === "percent") {
    const raw = Math.floor((price * Math.max(0, promo.discountValue)) / 100);
    const capped = promo.maxDiscount == null ? raw : Math.min(raw, Math.max(0, promo.maxDiscount));
    return Math.min(price, capped);
  }
  return Math.min(price, Math.max(0, Math.round(promo.discountValue)));
}

function betterPromo(
  a: { promo: PricePromo; price: number },
  b: { promo: PricePromo; price: number },
): { promo: PricePromo; price: number } {
  if (a.price !== b.price) return a.price < b.price ? a : b;
  if (a.promo.priority !== b.promo.priority) return a.promo.priority < b.promo.priority ? a : b;
  return a.promo.id <= b.promo.id ? a : b;
}

export function resolvePrice(input: ResolvePriceInput): ResolvedPrice {
  const regularPrice = Math.max(0, Math.round(input.priceOverride ?? input.basePrice));
  const manualCompare = input.variantCompare ?? input.productCompare;
  const now = input.now ?? new Date();

  let best: { promo: PricePromo; price: number } | null = null;
  for (const promo of input.promos) {
    if (!isLivePromo(promo, now) || !promoApplies(promo, input.productId, input.categoryId)) continue;
    const nextPrice = Math.max(0, regularPrice - promoDiscountAmount(promo, regularPrice));
    const candidate = { promo, price: nextPrice };
    best = best ? betterPromo(best, candidate) : candidate;
  }

  if (best && best.price < regularPrice) {
    const comparePrice = Math.max(regularPrice, manualCompare ?? 0);
    const savings = Math.max(0, comparePrice - best.price);
    return {
      regularPrice,
      price: best.price,
      comparePrice: comparePrice > best.price ? comparePrice : null,
      discountPercent: comparePrice > best.price ? Math.round((1 - best.price / comparePrice) * 100) : 0,
      savings,
      activePromo: {
        id: best.promo.id,
        name: best.promo.name,
        badgeLabel: best.promo.badgeLabel,
        endsAt: best.promo.endsAt,
      },
    };
  }

  const comparePrice = manualCompare && manualCompare > regularPrice ? manualCompare : null;
  return {
    regularPrice,
    price: regularPrice,
    comparePrice,
    discountPercent: comparePrice ? Math.round((1 - regularPrice / comparePrice) * 100) : 0,
    savings: comparePrice ? comparePrice - regularPrice : 0,
    activePromo: null,
  };
}

export function validateComparePrice(sellingPrice: number, comparePrice: number | null | undefined): string | null {
  if (comparePrice == null || comparePrice === 0) return null;
  if (!Number.isFinite(comparePrice) || comparePrice <= sellingPrice) {
    return "Harga coret harus lebih besar dari harga jual.";
  }
  return null;
}

export function discountPreview(sellingPrice: number, comparePrice: number | null | undefined): string | null {
  if (!comparePrice || comparePrice <= sellingPrice || sellingPrice <= 0) return null;
  const pct = Math.round((1 - sellingPrice / comparePrice) * 100);
  const hemat = comparePrice - sellingPrice;
  return `-${pct}% (Hemat Rp${hemat.toLocaleString("id-ID")})`;
}
