import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n, nn } from "@/server/db/map";

export interface StoreSettings {
  id: number;
  storeName: string;
  tagline: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  ogImageUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  vibePreset: string;
  borderRadiusPx: number;
  fontFamily: string;
  headerStyle: string;
  whatsappNumber: string | null;
  contactEmail: string | null;
  instagramUrl: string | null;
  originShippingAreaId: number | null;
  originAddressLine: string | null;
  originContactName: string | null;
  originContactPhone: string | null;
  originAreaLabel: string | null;
  originProviderAreaId: string | null;
  enabledCouriers: string;
  freeShippingThreshold: number | null;
  orderExpiryMinutes: number;
  affiliateEnabled: boolean;
  affiliateAutoApprove?: boolean;
  affiliateCookieDays: number;
  affiliateHoldDays: number;
  affiliateMinPayout: number;
  seoDefaultTitle: string | null;
  seoDefaultDescription: string | null;
}

const SELECT = `
  s.id, s.store_name, s.tagline, s.logo_url, s.favicon_url, s.og_image_url, s.primary_color, s.secondary_color,
  s.vibe_preset, s.border_radius_px, s.font_family, s.header_style, s.whatsapp_number, s.contact_email, s.instagram_url,
  s.origin_shipping_area_id, s.origin_address_line, s.origin_contact_name, s.origin_contact_phone,
  a.label AS origin_area_label, a.provider_area_id AS origin_provider_area_id,
  s.enabled_couriers, s.free_shipping_threshold, s.order_expiry_minutes,
  s.affiliate_enabled, s.affiliate_auto_approve, s.affiliate_cookie_days, s.affiliate_hold_days, s.affiliate_min_payout,
  s.seo_default_title, s.seo_default_description`;

const map = (r: Row): StoreSettings => ({
  id: n(r.id),
  storeName: String(r.store_name),
  tagline: (r.tagline as string) ?? null,
  logoUrl: (r.logo_url as string) ?? null,
  faviconUrl: (r.favicon_url as string) ?? null,
  ogImageUrl: (r.og_image_url as string) ?? null,
  primaryColor: String(r.primary_color),
  secondaryColor: String(r.secondary_color),
  vibePreset: String(r.vibe_preset),
  borderRadiusPx: n(r.border_radius_px),
  fontFamily: String(r.font_family),
  headerStyle: String(r.header_style),
  whatsappNumber: (r.whatsapp_number as string) ?? null,
  contactEmail: (r.contact_email as string) ?? null,
  instagramUrl: (r.instagram_url as string) ?? null,
  originShippingAreaId: nn(r.origin_shipping_area_id),
  originAddressLine: (r.origin_address_line as string) ?? null,
  originContactName: (r.origin_contact_name as string) ?? null,
  originContactPhone: (r.origin_contact_phone as string) ?? null,
  originAreaLabel: (r.origin_area_label as string) ?? null,
  originProviderAreaId: (r.origin_provider_area_id as string) ?? null,
  enabledCouriers: String(r.enabled_couriers),
  freeShippingThreshold: nn(r.free_shipping_threshold),
  orderExpiryMinutes: n(r.order_expiry_minutes),
  affiliateEnabled: Boolean(r.affiliate_enabled),
  affiliateCookieDays: n(r.affiliate_cookie_days),
  affiliateHoldDays: n(r.affiliate_hold_days),
  affiliateMinPayout: n(r.affiliate_min_payout),
  affiliateAutoApprove: Boolean(r.affiliate_auto_approve),
  seoDefaultTitle: (r.seo_default_title as string) ?? null,
  seoDefaultDescription: (r.seo_default_description as string) ?? null,
});

export async function getSettings(exec: Db = db): Promise<StoreSettings | null> {
  const rows = await exec.query(
    `SELECT ${SELECT} FROM store_settings s LEFT JOIN shipping_areas a ON a.id = s.origin_shipping_area_id LIMIT 1`,
  );
  return rows[0] ? map(rows[0]) : null;
}

export async function setAffiliateAutoApprove(enabled: boolean, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE store_settings SET affiliate_auto_approve = $1`, [enabled]);
}

export interface SettingsPatch {
  storeName: string;
  tagline: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  vibePreset: string;
  borderRadiusPx: number;
  headerStyle: string;
  whatsappNumber: string | null;
  contactEmail: string | null;
  instagramUrl: string | null;
  originShippingAreaId: number | null;
  originAddressLine: string | null;
  originContactName: string | null;
  originContactPhone: string | null;
  enabledCouriers: string;
  freeShippingThreshold: number | null;
  orderExpiryMinutes: number;
  affiliateEnabled: boolean;
  affiliateAutoApprove?: boolean;
  affiliateCookieDays: number;
  affiliateHoldDays: number;
  affiliateMinPayout: number;
}

export async function updateSettings(p: SettingsPatch, exec: Db = db): Promise<void> {
  await exec.query(
    `UPDATE store_settings SET
       store_name=$1, tagline=$2, logo_url=$3, favicon_url=$4, primary_color=$5, secondary_color=$6, vibe_preset=$7,
       border_radius_px=$8, header_style=$9, whatsapp_number=$10, contact_email=$11, instagram_url=$12,
       origin_shipping_area_id=$13, origin_address_line=$14, origin_contact_name=$15, origin_contact_phone=$16,
       enabled_couriers=$17, free_shipping_threshold=$18, order_expiry_minutes=$19,
       affiliate_enabled=$20, affiliate_cookie_days=$21, affiliate_hold_days=$22, affiliate_min_payout=$23`,
    [
      p.storeName, p.tagline, p.logoUrl, p.faviconUrl, p.primaryColor, p.secondaryColor, p.vibePreset,
      p.borderRadiusPx, p.headerStyle, p.whatsappNumber, p.contactEmail, p.instagramUrl,
      p.originShippingAreaId, p.originAddressLine, p.originContactName, p.originContactPhone,
      p.enabledCouriers, p.freeShippingThreshold, p.orderExpiryMinutes,
      p.affiliateEnabled, p.affiliateCookieDays, p.affiliateHoldDays, p.affiliateMinPayout,
    ],
  );
}
