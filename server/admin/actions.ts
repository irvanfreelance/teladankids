"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth";
import { CACHE_KEYS } from "@/server/integrations/redis";
import { invalidatePaymentCatalog, invalidateStorefront } from "@/server/services/cache-invalidation.service";
import { sanitizeRich } from "@/lib/html";
import { addImage, closePoNow, deleteImage, getImageUrl, insertProduct, reorderFeaturedProducts, saveVariants, softDeleteProduct, updateProduct, type ProductInput, type VariantInput } from "@/server/queries/catalog-admin";
import { adjustStock } from "@/server/queries/inventory";
import { tx } from "@/server/db/client";
import { adminTransition, saveWaybill } from "@/server/services/order.service";
import { markPoPacking } from "@/server/queries/orders";
import { createVoucher, setVoucherActive, softDeleteVoucher, updateVoucher, type VoucherInput } from "@/server/queries/vouchers";
import {
  createFreeShippingRule, setFreeShippingRuleActive, softDeleteFreeShippingRule, updateFreeShippingRule, type FreeShippingRuleInput,
} from "@/server/queries/free-shipping";
import {
  createPricePromo, setPricePromoActive, softDeletePricePromo, updatePricePromo, type PricePromoInput,
} from "@/server/queries/price-promos";
import { parseWibDateTime } from "@/lib/schedule";
import { validateComparePrice } from "@/lib/pricing";
import { badRequest } from "@/lib/errors";
import { createBanner, deleteBanner, getBanner, reorderBanners, updateBanner, type BannerInput } from "@/server/queries/banners";
import { approveRefund, markTransferred, rejectRefund } from "@/server/queries/refunds";
import { insertCategory, reorderCategories, updateCategory } from "@/server/queries/categories";
import { deleteBlobIfOwned } from "@/server/blob";
import { flashPath } from "@/lib/admin-flash";
import { slugify } from "@/lib/slug";
import { setAffiliateStatus, updateAffiliateSlug } from "@/server/queries/affiliates";
import { markPayout, upsertGlobalRule } from "@/server/queries/commissions";
import { createMaterial } from "@/server/queries/materials";
import { setAffiliateAutoApprove, updateSettings, type SettingsPatch } from "@/server/queries/settings";
import { deleteInstruction, insertInstruction, reorderPaymentMethods, setPaymentMethodActive, updateInstruction, updatePaymentMethod } from "@/server/queries/payment-methods";
import { updateTemplate } from "@/server/queries/notifications";
import { refreshProductRating, replyReview, setReviewStatus } from "@/server/queries/reviews";
import { VIBES, type Vibe } from "@/lib/theme";
import type { OrderStatus } from "@/lib/status";
import { normalizeRefSlug } from "@/lib/slug";

async function adminId() {
  const session = await requireAdmin();
  if (!session?.adminId) redirect("/admin/login");
  return session.adminId;
}

export async function toggleAffiliateAutoApprove(form: FormData) {
  await adminId();
  const enabled = form.get("enabled") === "true";
  await setAffiliateAutoApprove(enabled);
  revalidatePath("/admin/afiliasi");
}

async function dropShopCache(extra: string[] = []) {
  await invalidateStorefront({
    settings: true,
    payment: extra.includes(CACHE_KEYS.payment),
    extra: extra.filter((key) => key !== CACHE_KEYS.payment),
  });
}

function productFrom(form: FormData): ProductInput {
  const saleType = form.get("saleType") === "preorder" ? "preorder" : "ready";
  const close = String(form.get("poClose") || "");
  return {
    categoryId: Number(form.get("categoryId")),
    name: String(form.get("name")),
    slug: String(form.get("slug")),
    shortDescription: String(form.get("short") || "") || null,
    descriptionHtml: sanitizeRich(String(form.get("html") || "")),
    basePrice: Number(form.get("price")),
    comparePrice: form.get("compare") ? Number(form.get("compare")) : null,
    weightGram: Number(form.get("weight") || 200),
    status: String(form.get("status") || "draft"),
    isFeatured: form.get("featured") === "on",
    saleType,
    poCloseAt: saleType === "preorder" && close ? `${close}T16:59:00.000Z` : null,
    poEstShipDate: saleType === "preorder" ? String(form.get("poShip") || "") || null : null,
    poProductionDays: form.get("poDays") ? Number(form.get("poDays")) : null,
    poQuota: form.get("poQuota") ? Number(form.get("poQuota")) : null,
  };
}

function variantsFrom(form: FormData): VariantInput[] {
  const sku = form.getAll("sku").map(String);
  return sku.map((code, i) => ({
    id: Number(form.getAll("variantId")[i] || 0) || undefined,
    sku: code,
    color: String(form.getAll("color")[i] || ""),
    size: String(form.getAll("size")[i] || ""),
    priceOverride: form.getAll("priceOverride")[i] ? Number(form.getAll("priceOverride")[i]) : null,
    compareAtPriceOverride: form.getAll("compareAtPriceOverride")[i] ? Number(form.getAll("compareAtPriceOverride")[i]) : null,
    weightGram: null,
    stockOnHand: Number(form.getAll("stock")[i] || 0),
  })).filter((v) => v.sku && v.color && v.size);
}

function assertProductPrices(input: ProductInput, variants: VariantInput[]) {
  const productErr = validateComparePrice(input.basePrice, input.comparePrice);
  if (productErr) throw badRequest(productErr, "PRICE");
  for (const variant of variants) {
    const selling = variant.priceOverride ?? input.basePrice;
    const compare = variant.compareAtPriceOverride ?? input.comparePrice;
    const err = validateComparePrice(selling, compare);
    if (err) throw badRequest(`${err} (${variant.color} / ${variant.size})`, "PRICE");
  }
}

export async function saveProduct(form: FormData) {
  await adminId();
  const input = productFrom(form);
  const variants = variantsFrom(form);
  assertProductPrices(input, variants);
  const id = Number(form.get("id") || 0);
  await tx(async (t) => {
    const pid = id ? (await updateProduct(id, input, t), id) : await insertProduct(input, t);
    if (variants.length) await saveVariants(pid, variants, input.saleType, t);
    const urls = form.getAll("imageUrl").map(String).filter(Boolean);
    for (const url of urls) await addImage(pid, url, input.name, t);
    return pid;
  });
  await dropShopCache([CACHE_KEYS.shippingCost]);
  redirect(flashPath("/admin/produk", id ? "updated" : "created"));
}

export async function removeProduct(form: FormData) {
  await adminId();
  await softDeleteProduct(Number(form.get("id")));
  await dropShopCache();
  redirect(flashPath("/admin/produk", "archived"));
}

export async function removeImage(form: FormData) {
  await adminId();
  const imageId = Number(form.get("imageId"));
  const productId = Number(form.get("id"));
  const url = await getImageUrl(imageId, productId);
  await deleteImage(imageId, productId);
  await deleteBlobIfOwned(url);
  await dropShopCache();
}

export async function closePo(form: FormData) {
  await adminId();
  await closePoNow(Number(form.get("id")));
  await dropShopCache();
  revalidatePath("/admin/po");
}

export async function adjustVariantStock(form: FormData) {
  const id = await adminId();
  const ok = await adjustStock(Number(form.get("variantId")), Number(form.get("stock")), id, String(form.get("note") || "Penyesuaian admin"));
  if (!ok) throw new Error("Stok tidak boleh di bawah jumlah yang sudah dipesan");
  await dropShopCache();
}

export async function startProduction(form: FormData) {
  const id = await adminId();
  await tx(async (t) => { await markPoPacking(Number(form.get("id")), id, t); });
  revalidatePath("/admin/po");
}

export async function changeOrder(form: FormData) {
  const id = await adminId();
  await adminTransition(String(form.get("order")), String(form.get("to")) as OrderStatus, id, String(form.get("note") || ""));
  revalidatePath("/admin/pesanan");
}

export async function saveResi(form: FormData) {
  const id = await adminId();
  await saveWaybill(String(form.get("order")), String(form.get("waybill")), id);
  revalidatePath("/admin/pesanan");
}

function voucherFrom(form: FormData): VoucherInput {
  return {
    code: String(form.get("code")),
    name: String(form.get("name")),
    description: String(form.get("description") || "") || null,
    discountType: String(form.get("type")) as VoucherInput["discountType"],
    discountValue: Number(form.get("value")),
    maxDiscount: form.get("max") ? Number(form.get("max")) : null,
    minPurchase: Number(form.get("min") || 0),
    quotaTotal: form.get("quota") ? Number(form.get("quota")) : null,
    perCustomerLimit: Number(form.get("limit") || 1),
    startsAt: parseWibDateTime(String(form.get("starts") || "")),
    endsAt: parseWibDateTime(String(form.get("ends") || "")),
    isPublic: form.get("public") === "on",
    isActive: form.get("active") === "on",
  };
}

export async function saveVoucher(form: FormData) {
  await adminId();
  const id = Number(form.get("id") || 0);
  const input = voucherFrom(form);
  if (id) await updateVoucher(id, input);
  else await createVoucher(input);
  await dropShopCache();
  redirect(flashPath("/admin/voucher", id ? "updated" : "created"));
}

export async function disableVoucher(form: FormData) {
  await adminId();
  await softDeleteVoucher(Number(form.get("id")));
  await dropShopCache();
}

export async function toggleVoucher(form: FormData) {
  await adminId();
  await setVoucherActive(Number(form.get("id")), form.get("active") === "1");
  await dropShopCache();
  revalidatePath("/admin/voucher");
}

function csvOrNull(values: string[]): string | null {
  const clean = values.map((v) => v.trim()).filter(Boolean);
  return clean.length ? clean.join(",") : null;
}

function freeShippingFrom(form: FormData): FreeShippingRuleInput {
  const provinces = form.getAll("province").map(String).filter(Boolean);
  const categories = form.getAll("categoryId").map(Number).filter((n) => n > 0);
  const sale = String(form.get("saleType") || "all");
  return {
    name: String(form.get("name") || "").trim(),
    description: String(form.get("description") || "") || null,
    minPurchase: Number(form.get("min") || 0),
    maxSubsidy: form.get("maxSubsidy") ? Number(form.get("maxSubsidy")) : null,
    targetProvinces: provinces.length ? provinces : null,
    applicableCouriers: csvOrNull(form.getAll("courier").map(String)),
    applicableSaleTypes: sale === "ready" || sale === "preorder" ? sale : "all",
    applicableCategoryIds: categories.length ? categories : null,
    stackableWithVoucher: form.get("stackable") === "on",
    priority: Number(form.get("priority") || 100),
    startsAt: parseWibDateTime(String(form.get("starts") || "")),
    endsAt: parseWibDateTime(String(form.get("ends") || "")),
    isActive: form.get("active") === "on",
  };
}

export async function saveFreeShippingRule(form: FormData) {
  await adminId();
  const input = freeShippingFrom(form);
  if (!input.name) throw badRequest("Nama promo wajib diisi");
  const id = Number(form.get("id") || 0);
  if (id) await updateFreeShippingRule(id, input);
  else await createFreeShippingRule(input);
  await dropShopCache([CACHE_KEYS.shippingCost]);
  redirect(flashPath("/admin/gratis-ongkir", id ? "updated" : "created"));
}

export async function toggleFreeShippingRule(form: FormData) {
  await adminId();
  await setFreeShippingRuleActive(Number(form.get("id")), form.get("active") === "1");
  await dropShopCache([CACHE_KEYS.shippingCost]);
  revalidatePath("/admin/gratis-ongkir");
}

export async function removeFreeShippingRule(form: FormData) {
  await adminId();
  await softDeleteFreeShippingRule(Number(form.get("id")));
  await dropShopCache([CACHE_KEYS.shippingCost]);
  revalidatePath("/admin/gratis-ongkir");
}

function pricePromoFrom(form: FormData): PricePromoInput {
  const scope = String(form.get("scope") || "all");
  const startsAt = parseWibDateTime(String(form.get("starts") || ""));
  const endsAt = parseWibDateTime(String(form.get("ends") || ""));
  if (!startsAt || !endsAt) throw badRequest("Jadwal mulai dan selesai wajib diisi");
  return {
    name: String(form.get("name") || "").trim(),
    badgeLabel: String(form.get("badge") || "") || null,
    discountType: form.get("type") === "fixed" ? "fixed" : "percent",
    discountValue: Number(form.get("value") || 0),
    maxDiscount: form.get("max") ? Number(form.get("max")) : null,
    scopeType: scope === "categories" || scope === "products" ? scope : "all",
    startsAt,
    endsAt,
    priority: Number(form.get("priority") || 100),
    isActive: form.get("active") === "on",
    categoryIds: form.getAll("categoryId").map(Number).filter((n) => n > 0),
    productIds: form.getAll("productId").map(Number).filter((n) => n > 0),
  };
}

export async function savePricePromo(form: FormData) {
  await adminId();
  const input = pricePromoFrom(form);
  if (!input.name) throw badRequest("Nama promo wajib diisi");
  if (input.discountValue <= 0) throw badRequest("Nilai diskon harus lebih dari 0");
  const id = Number(form.get("id") || 0);
  if (id) await updatePricePromo(id, input);
  else await createPricePromo(input);
  await dropShopCache();
  redirect(flashPath("/admin/promo-harga", id ? "updated" : "created"));
}

export async function togglePricePromo(form: FormData) {
  await adminId();
  await setPricePromoActive(Number(form.get("id")), form.get("active") === "1");
  await dropShopCache();
  revalidatePath("/admin/promo-harga");
}

export async function removePricePromo(form: FormData) {
  await adminId();
  await softDeletePricePromo(Number(form.get("id")));
  await dropShopCache();
  revalidatePath("/admin/promo-harga");
}

function bannerFrom(form: FormData): BannerInput {
  return {
    title: String(form.get("title")),
    subtitle: String(form.get("subtitle") || "") || null,
    imageUrl: String(form.get("image")),
    mobileImageUrl: null,
    linkUrl: String(form.get("link") || "") || null,
    placement: "home_hero",
    sortOrder: Number(form.get("sort") || 0),
    isActive: form.get("active") === "on",
    startsAt: null,
    endsAt: null,
  };
}

export async function saveBanner(form: FormData) {
  await adminId();
  const id = Number(form.get("id") || 0);
  const input = bannerFrom(form);
  if (!input.imageUrl) throw badRequest("Gambar banner wajib diunggah");
  if (id) await updateBanner(id, input);
  else await createBanner(input);
  await dropShopCache();
  redirect(flashPath("/admin/banner", id ? "updated" : "created"));
}

export async function removeBanner(form: FormData) {
  await adminId();
  const id = Number(form.get("id"));
  const banner = await getBanner(id);
  await deleteBanner(id);
  await deleteBlobIfOwned(banner?.imageUrl);
  await dropShopCache();
}

export async function saveCategory(form: FormData) {
  await adminId();
  const id = Number(form.get("id") || 0);
  const name = String(form.get("name") || "").trim();
  if (!name) throw badRequest("Nama kategori wajib diisi");
  const input = {
    name,
    slug: String(form.get("slug") || "") || slugify(name),
    description: String(form.get("description") || "") || null,
    imageUrl: String(form.get("image") || "") || null,
    isActive: form.get("active") === "on",
  };
  if (id) await updateCategory(id, input);
  else await insertCategory(input);
  await dropShopCache();
  redirect(flashPath("/admin/kategori", id ? "updated" : "created"));
}

export async function reorderPaymentsAction(ids: number[]) {
  await adminId();
  await reorderPaymentMethods(ids);
  await invalidatePaymentCatalog();
  revalidatePath("/admin/pembayaran");
  revalidatePath("/checkout");
}

export async function reorderBannersAction(ids: number[]) {
  await adminId();
  await reorderBanners(ids);
  await dropShopCache();
}

export async function reorderCategoriesAction(ids: number[]) {
  await adminId();
  await reorderCategories(ids);
  await dropShopCache();
}

export async function reorderFeaturedAction(ids: number[]) {
  await adminId();
  await reorderFeaturedProducts(ids);
  await dropShopCache();
}

export async function togglePaymentMethod(form: FormData) {
  await adminId();
  await setPaymentMethodActive(Number(form.get("id")), form.get("active") === "1");
  await invalidatePaymentCatalog();
  revalidatePath("/admin/pembayaran");
}

export async function transferRefund(form: FormData) {
  const id = await adminId();
  await markTransferred(Number(form.get("id")), id, String(form.get("ref") || "") || null);
  revalidatePath("/admin/refund");
}

export async function approveRefundAction(form: FormData) {
  const id = await adminId();
  await approveRefund(Number(form.get("id")), id);
  revalidatePath("/admin/refund");
}

export async function rejectRefundAction(form: FormData) {
  const id = await adminId();
  await rejectRefund(Number(form.get("id")), id);
  revalidatePath("/admin/refund");
}

export async function setAffiliate(form: FormData) {
  await adminId();
  const status = String(form.get("status")) as "active" | "suspended" | "pending";
  await setAffiliateStatus(Number(form.get("id")), status);
  const slug = normalizeRefSlug(String(form.get("slug") || ""));
  if (slug) await updateAffiliateSlug(Number(form.get("id")), slug);
  revalidatePath("/admin/afiliasi");
  redirect(flashPath("/admin/afiliasi", "updated"));
}

export async function decidePayout(form: FormData) {
  const id = await adminId();
  await markPayout(Number(form.get("id")), String(form.get("status")) as "paid" | "rejected", id, String(form.get("ref") || "") || null);
  revalidatePath("/admin/afiliasi");
}

export async function saveCommissionRule(form: FormData) {
  const id = await adminId();
  const type = form.get("type") === "fixed" ? "fixed" : "percent";
  await upsertGlobalRule({
    type,
    percent: type === "percent" ? Number(form.get("percent")) : null,
    fixed: type === "fixed" ? Number(form.get("fixed")) : null,
    adminId: id,
  });
}

export async function saveMaterial(form: FormData) {
  await adminId();
  await createMaterial({
    title: String(form.get("title")),
    fileUrl: String(form.get("url")),
    captionHtml: sanitizeRich(String(form.get("caption") || "")),
    productId: form.get("productId") ? Number(form.get("productId")) : null,
  });
  revalidatePath("/admin/afiliasi");
  redirect(flashPath("/admin/afiliasi?tab=materi", "created"));
}

export async function saveStore(form: FormData) {
  await adminId();
  const vibe = String(form.get("vibe")) as Vibe;
  const preset = VIBES[vibe] ? vibe : "Ceria";
  const patch: SettingsPatch = {
    storeName: String(form.get("name")),
    tagline: String(form.get("tagline") || "") || null,
    logoUrl: String(form.get("logo") || "") || null,
    faviconUrl: String(form.get("favicon") || "") || null,
    primaryColor: String(form.get("primary")),
    secondaryColor: String(form.get("secondary")),
    vibePreset: preset,
    borderRadiusPx: VIBES[preset].radius,
    headerStyle: VIBES[preset].header,
    whatsappNumber: String(form.get("wa") || "") || null,
    contactEmail: String(form.get("email") || "") || null,
    instagramUrl: String(form.get("ig") || "") || null,
    originShippingAreaId: form.get("origin") ? Number(form.get("origin")) : null,
    originAddressLine: String(form.get("originAddress") || "") || null,
    originContactName: String(form.get("originName") || "") || null,
    originContactPhone: String(form.get("originPhone") || "") || null,
    enabledCouriers: form.getAll("courier").map(String).join(",") || "jne",
    freeShippingThreshold: form.get("freeShip") ? Number(form.get("freeShip")) : null,
    orderExpiryMinutes: Number(form.get("expiry") || 60),
    affiliateEnabled: form.get("aff") === "on",
    affiliateCookieDays: Number(form.get("cookieDays") || 30),
    affiliateHoldDays: Number(form.get("holdDays") || 2),
    affiliateMinPayout: Number(form.get("minPayout") || 20000),
  };
  await updateSettings(patch);
  await dropShopCache([CACHE_KEYS.payment, CACHE_KEYS.shippingCost]);
  revalidatePath("/admin/pengaturan");
  redirect(flashPath("/admin/pengaturan", "saved"));
}

async function dropPaymentCache() {
  await invalidatePaymentCatalog();
}

export async function savePaymentMethod(form: FormData) {
  await adminId();
  await updatePaymentMethod({
    id: Number(form.get("id")),
    name: String(form.get("name")),
    logoUrl: String(form.get("logo") || "") || null,
    adminFeeFlat: Number(form.get("feeFlat") || 0),
    adminFeePct: Number(form.get("feePct") || 0),
    isActive: form.get("active") === "on",
    sortOrder: Number(form.get("sort") || 0),
  });
  await dropPaymentCache();
  revalidatePath("/admin/pembayaran");
  redirect(flashPath("/admin/pembayaran", "updated"));
}

export async function saveInstruction(form: FormData) {
  await adminId();
  const id = Number(form.get("id") || 0);
  const payload = {
    title: String(form.get("title")),
    content: sanitizeRich(String(form.get("content") || "")),
    sortOrder: Number(form.get("sort") || 0),
  };
  if (id) await updateInstruction({ id, ...payload });
  else await insertInstruction({ methodId: Number(form.get("methodId")), ...payload });
  await dropPaymentCache();
  revalidatePath("/admin/pembayaran");
}

export async function removeInstruction(form: FormData) {
  await adminId();
  await deleteInstruction(Number(form.get("id")));
  await dropPaymentCache();
  revalidatePath("/admin/pembayaran");
}

export async function saveNoticeTemplate(form: FormData) {
  await adminId();
  const channel = String(form.get("channel") || "WHATSAPP").toUpperCase();
  const rawMessage = String(form.get("message") || "");
  const message = channel === "EMAIL" ? sanitizeRich(rawMessage) : rawMessage;
  const rawSubject = String(form.get("subject") || "").trim();
  const subject = channel === "EMAIL" ? (rawSubject || null) : null;
  await updateTemplate(Number(form.get("id")), message, form.get("active") === "on", subject);
  revalidatePath("/admin/notifikasi");
  redirect(flashPath("/admin/notifikasi?tab=template", "updated"));
}

export async function toggleReviewStatus(form: FormData) {
  await adminId();
  const id = Number(form.get("id"));
  const status = form.get("status") === "hidden" ? "hidden" : "published";
  await tx(async (t) => {
    const productId = await setReviewStatus(id, status, t);
    if (productId) await refreshProductRating(productId, t);
  });
  await dropShopCache();
  revalidatePath("/admin/testimoni");
  revalidatePath("/");
}

export async function saveReviewReply(form: FormData) {
  await adminId();
  const id = Number(form.get("id"));
  const reply = String(form.get("reply") || "").trim();
  await tx(async (t) => {
    await replyReview(id, reply, t);
  });
  await dropShopCache();
  revalidatePath("/admin/testimoni");
}
