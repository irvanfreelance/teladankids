export interface FreeShippingRule {
  id: number;
  name: string;
  description: string | null;
  minPurchase: number;
  maxSubsidy: number | null;
  targetProvinces: string[] | null;
  applicableCouriers: string | null;
  applicableSaleTypes: string | null;
  applicableCategoryIds: number[] | null;
  stackableWithVoucher: boolean;
  priority: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  deletedAt?: string | null;
}

export interface FreeShippingItem {
  saleType: string;
  categoryId: number;
}

export interface FreeShippingContext {
  subtotal: number;
  items: FreeShippingItem[];
  province: string | null;
  courierCode: string | null;
  courierService?: string | null;
  productVoucherApplied: boolean;
  shippingCost: number;
  now?: Date;
}

export interface FreeShippingMatch {
  rule: FreeShippingRule;
  subsidy: number;
}

export interface FreeShippingProgress {
  ruleId: number;
  ruleName: string;
  minPurchase: number;
  remaining: number;
  maxSubsidy: number | null;
  progressPct: number;
}

export interface FreeShippingEvaluation {
  match: FreeShippingMatch | null;
  subsidy: number;
  progress: FreeShippingProgress | null;
}

const norm = (v: string | null | undefined) => String(v ?? "").trim().toLowerCase();

export function isLiveRule(rule: FreeShippingRule, now: Date = new Date()): boolean {
  if (!rule.isActive || rule.deletedAt) return false;
  const t = now.getTime();
  if (rule.startsAt && new Date(rule.startsAt).getTime() > t) return false;
  if (rule.endsAt && new Date(rule.endsAt).getTime() <= t) return false;
  return true;
}

function provinceOk(rule: FreeShippingRule, province: string | null): boolean {
  const targets = (rule.targetProvinces ?? []).map(norm).filter(Boolean);
  if (!targets.length) return true;
  // Keranjang belum punya tujuan: tampilkan progres aturan yang masih mungkin berlaku.
  if (!province) return true;
  return targets.includes(norm(province));
}

function courierOk(rule: FreeShippingRule, courierCode: string | null, courierService?: string | null): boolean {
  const raw = String(rule.applicableCouriers ?? "").trim();
  if (!raw) return true;
  if (!courierCode) return true;
  const allowed = raw.split(",").map(norm).filter(Boolean);
  const code = norm(courierCode);
  const combo = courierService ? `${code}/${norm(courierService)}` : code;
  return allowed.includes(code) || allowed.includes(combo);
}

function saleTypeOk(rule: FreeShippingRule, items: FreeShippingItem[]): boolean {
  const kind = norm(rule.applicableSaleTypes) || "all";
  if (kind === "all") return true;
  if (!items.length) return false;
  return items.every((item) => norm(item.saleType) === kind);
}

function categoryOk(rule: FreeShippingRule, items: FreeShippingItem[]): boolean {
  const ids = (rule.applicableCategoryIds ?? []).filter((id) => Number.isFinite(id) && id > 0);
  if (!ids.length) return true;
  if (!items.length) return false;
  const allowed = new Set(ids);
  return items.every((item) => allowed.has(item.categoryId));
}

function stackableOk(rule: FreeShippingRule, productVoucherApplied: boolean): boolean {
  if (!productVoucherApplied) return true;
  return rule.stackableWithVoucher;
}

export function ruleConditionsMatch(
  rule: FreeShippingRule,
  ctx: Omit<FreeShippingContext, "subtotal" | "shippingCost">,
): boolean {
  return (
    provinceOk(rule, ctx.province) &&
    courierOk(rule, ctx.courierCode, ctx.courierService) &&
    saleTypeOk(rule, ctx.items) &&
    categoryOk(rule, ctx.items) &&
    stackableOk(rule, ctx.productVoucherApplied)
  );
}

export function subsidyFor(rule: FreeShippingRule, shippingCost: number): number {
  const cost = Math.max(0, Math.round(shippingCost));
  if (rule.maxSubsidy == null) return cost;
  return Math.min(cost, Math.max(0, Math.round(rule.maxSubsidy)));
}

function betterMatch(a: FreeShippingMatch, b: FreeShippingMatch): FreeShippingMatch {
  if (a.subsidy !== b.subsidy) return a.subsidy > b.subsidy ? a : b;
  if (a.rule.priority !== b.rule.priority) return a.rule.priority < b.rule.priority ? a : b;
  return a.rule.id <= b.rule.id ? a : b;
}

export function evaluateFreeShipping(rules: FreeShippingRule[], ctx: FreeShippingContext): FreeShippingEvaluation {
  const now = ctx.now ?? new Date();
  const live = rules.filter((rule) => isLiveRule(rule, now));
  const eligible = live.filter((rule) => ruleConditionsMatch(rule, ctx));

  let match: FreeShippingMatch | null = null;
  for (const rule of eligible) {
    if (ctx.subtotal < rule.minPurchase) continue;
    const candidate = { rule, subsidy: subsidyFor(rule, ctx.shippingCost) };
    match = match ? betterMatch(match, candidate) : candidate;
  }

  let progress: FreeShippingProgress | null = null;
  if (!match) {
    const upcoming = eligible
      .filter((rule) => rule.minPurchase > ctx.subtotal)
      .sort((a, b) => a.minPurchase - b.minPurchase || a.priority - b.priority || a.id - b.id)[0];
    if (upcoming) {
      const remaining = upcoming.minPurchase - ctx.subtotal;
      progress = {
        ruleId: upcoming.id,
        ruleName: upcoming.name,
        minPurchase: upcoming.minPurchase,
        remaining,
        maxSubsidy: upcoming.maxSubsidy,
        progressPct: upcoming.minPurchase > 0 ? Math.min(100, Math.round((ctx.subtotal / upcoming.minPurchase) * 100)) : 100,
      };
    }
  }

  return { match, subsidy: match?.subsidy ?? 0, progress };
}

/** Gabungkan subsidi aturan otomatis dengan voucher free_shipping tanpa melebihi ongkir. */
export function combineShippingDiscount(ruleSubsidy: number, voucherShippingDiscount: number, shippingCost: number): number {
  const cost = Math.max(0, Math.round(shippingCost));
  return Math.min(cost, Math.max(0, Math.round(ruleSubsidy), Math.round(voucherShippingDiscount)));
}

export function fallbackThresholdRule(threshold: number): FreeShippingRule {
  return {
    id: 0,
    name: "Gratis ongkir toko",
    description: "Ambang cadangan dari pengaturan toko",
    minPurchase: threshold,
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
  };
}

export function freeShippingProgressCopy(evalResult: FreeShippingEvaluation, formatRp: (n: number) => string): string | null {
  if (evalResult.match) {
    const cap = evalResult.match.rule.maxSubsidy;
    return cap == null
      ? "Selamat! Pesanan kamu dapat Gratis Ongkir"
      : `Selamat! Pesanan kamu dapat Gratis Ongkir (s/d ${formatRp(cap)})`;
  }
  if (!evalResult.progress) return null;
  const cap = evalResult.progress.maxSubsidy;
  return cap == null
    ? `Tambah belanja ${formatRp(evalResult.progress.remaining)} lagi untuk dapat Gratis Ongkir!`
    : `Tambah belanja ${formatRp(evalResult.progress.remaining)} lagi untuk dapat Gratis Ongkir (maks. ${formatRp(cap)})!`;
}
