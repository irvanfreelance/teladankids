import "server-only";
import { listLiveFreeShippingRules } from "@/server/queries/free-shipping";
import { getSettings } from "@/server/queries/settings";
import {
  combineShippingDiscount,
  evaluateFreeShipping,
  fallbackThresholdRule,
  type FreeShippingContext,
  type FreeShippingEvaluation,
  type FreeShippingRule,
} from "@/lib/free-shipping";

export async function loadEffectiveFreeShippingRules(): Promise<FreeShippingRule[]> {
  const live = await listLiveFreeShippingRules();
  if (live.length) return live;
  const settings = await getSettings();
  if (settings?.freeShippingThreshold && settings.freeShippingThreshold > 0) {
    return [fallbackThresholdRule(settings.freeShippingThreshold)];
  }
  return [];
}

export async function evaluateCartFreeShipping(
  ctx: Omit<FreeShippingContext, "now">,
): Promise<FreeShippingEvaluation> {
  const rules = await loadEffectiveFreeShippingRules();
  return evaluateFreeShipping(rules, ctx);
}

export function pickShippingDiscount(ruleSubsidy: number, voucherShippingDiscount: number, shippingCost: number) {
  return combineShippingDiscount(ruleSubsidy, voucherShippingDiscount, shippingCost);
}
