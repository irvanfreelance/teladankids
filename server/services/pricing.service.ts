import "server-only";
import { listLivePricePromos } from "@/server/queries/price-promos";
import { resolvePrice, type PricePromo } from "@/lib/pricing";
import type { ProductCard, ProductDetail, VariantForCart } from "@/server/queries/products";

export async function livePromos(): Promise<PricePromo[]> {
  return listLivePricePromos();
}

export function applyCardPricing(card: ProductCard, promos: PricePromo[]): ProductCard {
  const resolved = resolvePrice({
    basePrice: card.basePrice,
    priceOverride: null,
    productCompare: card.comparePrice,
    variantCompare: null,
    productId: card.id,
    categoryId: card.categoryId,
    promos,
  });
  return {
    ...card,
    basePrice: resolved.price,
    comparePrice: resolved.comparePrice,
    activePromo: resolved.activePromo,
  };
}

export function applyDetailPricing(product: ProductDetail, promos: PricePromo[]): ProductDetail {
  const card = applyCardPricing(product, promos);
  return {
    ...product,
    ...card,
    variants: product.variants.map((variant) => {
      const resolved = resolvePrice({
        basePrice: product.basePrice,
        priceOverride: variant.priceOverride,
        productCompare: product.comparePrice,
        variantCompare: variant.compareAtPriceOverride,
        productId: product.id,
        categoryId: product.categoryId,
        promos,
      });
      return {
        ...variant,
        price: resolved.price,
        comparePrice: resolved.comparePrice,
        activePromo: resolved.activePromo,
      };
    }),
  };
}

export function applyCartVariantPricing(variant: VariantForCart, promos: PricePromo[]): VariantForCart {
  const resolved = resolvePrice({
    basePrice: variant.productBasePrice,
    priceOverride: variant.priceOverride,
    productCompare: variant.productComparePrice,
    variantCompare: variant.compareAtPriceOverride,
    productId: variant.productId,
    categoryId: variant.categoryId,
    promos,
  });
  return {
    ...variant,
    price: resolved.price,
    regularPrice: resolved.regularPrice,
    comparePrice: resolved.comparePrice,
    activePromo: resolved.activePromo,
  };
}

export async function priceCards(cards: ProductCard[]): Promise<ProductCard[]> {
  const promos = await livePromos();
  return cards.map((card) => applyCardPricing(card, promos));
}

export async function priceDetail(product: ProductDetail | null): Promise<ProductDetail | null> {
  if (!product) return null;
  return applyDetailPricing(product, await livePromos());
}

export async function priceCartVariants(variants: VariantForCart[]): Promise<VariantForCart[]> {
  const promos = await livePromos();
  return variants.map((variant) => applyCartVariantPricing(variant, promos));
}
