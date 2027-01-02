"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth";
import {
  createMetaTrackingRule,
  deleteMetaTrackingRule,
  getMetaTrackingSettings,
  toggleMetaTrackingRule,
  updateMetaTrackingRule,
  updateMetaTrackingSettings,
} from "@/server/queries/meta-tracking";
import { sendMetaCapiEvent } from "@/server/integrations/meta-capi";
import { retryFailedAdEvent } from "@/server/services/ad-tracking.service";
import {
  buildMetaEventId,
  validateCustomDataJson,
  type MetaMatchType,
} from "@/lib/meta-tracking";

export interface ActionResult {
  ok: boolean;
  message: string;
}

async function ensureAdmin() {
  const session = await requireAdmin();
  if (!session?.adminId) redirect("/admin/login");
}

function revalidateMetaTracking() {
  revalidateTag("meta-tracking", "max");
  revalidatePath("/admin/meta-tracking");
}

export async function saveMetaTrackingSettingsAction(
  formData: FormData,
): Promise<ActionResult> {
  await ensureAdmin();

  const enabled = formData.get("enabled") === "on" || formData.get("enabled") === "true";
  const pixelIdRaw = String(formData.get("pixelId") ?? "").trim();
  const capiTokenRaw = String(formData.get("capiAccessToken") ?? "").trim();
  const clearCapiToken = formData.get("clearCapiToken") === "true";
  const testEventCodeRaw = String(formData.get("testEventCode") ?? "").trim();
  const autoPageView =
    formData.get("autoPageView") === "on" || formData.get("autoPageView") === "true";
  const enableCapi =
    formData.get("enableCapi") === "on" || formData.get("enableCapi") === "true";
  const trackCheckoutSubmit =
    formData.get("trackCheckoutSubmit") === "on" || formData.get("trackCheckoutSubmit") === "true";
  const trackPaidOrder =
    formData.get("trackPaidOrder") === "on" || formData.get("trackPaidOrder") === "true";

  if (enabled && !pixelIdRaw) {
    return {
      ok: false,
      message: "Meta Pixel ID wajib diisi jika tracking diaktifkan.",
    };
  }

  if (pixelIdRaw && !/^\d{5,25}$/.test(pixelIdRaw)) {
    return {
      ok: false,
      message: "Format Meta Pixel ID harus berupa angka (5–25 digit).",
    };
  }

  await updateMetaTrackingSettings({
    enabled,
    pixelId: pixelIdRaw || null,
    capiAccessToken: clearCapiToken ? null : capiTokenRaw ? capiTokenRaw : undefined,
    testEventCode: testEventCodeRaw || null,
    autoPageView,
    enableCapi,
    trackCheckoutSubmit,
    trackPaidOrder,
  });

  revalidateMetaTracking();
  return { ok: true, message: "Konfigurasi Meta Pixel & CAPI berhasil disimpan." };
}

export async function testMetaCapiAction(): Promise<ActionResult> {
  await ensureAdmin();
  const settings = await getMetaTrackingSettings();

  if (!settings.pixelId) {
    return { ok: false, message: "Isi dan simpan Meta Pixel ID terlebih dahulu." };
  }
  if (!settings.capiAccessToken) {
    return { ok: false, message: "Isi dan simpan CAPI Access Token terlebih dahulu." };
  }

  const appUrl = process.env.APP_URL || "https://teladankids.id";
  const result = await sendMetaCapiEvent({
    pixelId: settings.pixelId,
    accessToken: settings.capiAccessToken,
    testEventCode: settings.testEventCode,
    eventName: "PageView",
    eventId: buildMetaEventId("TestPageView"),
    eventSourceUrl: `${appUrl.replace(/\/$/, "")}/?meta_capi_test=1`,
    clientUserAgent: "TeladanKids-Admin-Test/1.0",
    customData: { source: "admin_test_button" },
  });

  if (!result.ok) {
    return {
      ok: false,
      message: `Gagal kirim test CAPI: ${result.error || "Unknown error"}`,
    };
  }

  const testNote = settings.testEventCode
    ? ` Cek tab Test Events di Meta Events Manager dengan kode ${settings.testEventCode}.`
    : " (Tips: isi Test Event Code jika ingin melihatnya di tab Test Events Meta Events Manager).";

  return {
    ok: true,
    message: `Berhasil! Meta menerima ${result.eventsReceived ?? 1} event (trace: ${result.fbtraceId ?? "-"}).${testNote}`,
  };
}

function parseRuleForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const pathPattern = String(formData.get("pathPattern") ?? "").trim();
  const matchTypeRaw = String(formData.get("matchType") ?? "wildcard").trim();
  const matchType: MetaMatchType =
    matchTypeRaw === "exact" || matchTypeRaw === "prefix" || matchTypeRaw === "wildcard"
      ? matchTypeRaw
      : "wildcard";
  const eventName = String(formData.get("eventName") ?? "").trim();
  const isCustomEvent =
    formData.get("isCustomEvent") === "on" || formData.get("isCustomEvent") === "true";
  const sendPixel =
    formData.get("sendPixel") === "on" || formData.get("sendPixel") === "true";
  const sendCapi =
    formData.get("sendCapi") === "on" || formData.get("sendCapi") === "true";
  const customDataJsonRaw = String(formData.get("customDataJson") ?? "").trim();
  const enabled =
    formData.get("enabled") === "on" || formData.get("enabled") === "true";
  const sortOrder = Number.parseInt(String(formData.get("sortOrder") ?? "10"), 10);

  if (!name) return { error: "Nama aturan wajib diisi." };
  if (!pathPattern || !pathPattern.startsWith("/")) {
    return { error: "Pola path halaman harus diawali tanda '/' (contoh: /produk/* atau /checkout)." };
  }
  if (!eventName || !/^[A-Za-z][A-Za-z0-9_ -]{1,60}$/.test(eventName)) {
    return { error: "Nama event tidak valid (gunakan huruf/angka, mis. ViewContent atau PromoKlik)." };
  }
  if (!sendPixel && !sendCapi) {
    return { error: "Pilih minimal satu jalur pengiriman: Pixel (Browser) atau CAPI (Server)." };
  }
  const jsonErr = validateCustomDataJson(customDataJsonRaw);
  if (jsonErr) return { error: jsonErr };

  return {
    data: {
      name,
      pathPattern,
      matchType,
      eventName,
      isCustomEvent,
      sendPixel,
      sendCapi,
      customDataJson: customDataJsonRaw || null,
      enabled,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 10,
    },
  };
}

export async function createMetaTrackingRuleAction(
  formData: FormData,
): Promise<ActionResult> {
  await ensureAdmin();
  const parsed = parseRuleForm(formData);
  if ("error" in parsed && parsed.error) {
    return { ok: false, message: parsed.error };
  }
  await createMetaTrackingRule(parsed.data!);
  revalidateMetaTracking();
  return { ok: true, message: "Aturan event berhasil ditambahkan." };
}

export async function updateMetaTrackingRuleAction(
  id: number,
  formData: FormData,
): Promise<ActionResult> {
  await ensureAdmin();
  const parsed = parseRuleForm(formData);
  if ("error" in parsed && parsed.error) {
    return { ok: false, message: parsed.error };
  }
  await updateMetaTrackingRule(id, parsed.data!);
  revalidateMetaTracking();
  return { ok: true, message: "Aturan event berhasil diperbarui." };
}

export async function toggleMetaTrackingRuleAction(
  id: number,
  enabled: boolean,
): Promise<ActionResult> {
  await ensureAdmin();
  await toggleMetaTrackingRule(id, enabled);
  revalidateMetaTracking();
  return {
    ok: true,
    message: enabled ? "Aturan event diaktifkan." : "Aturan event dinonaktifkan.",
  };
}

export async function deleteMetaTrackingRuleAction(id: number): Promise<ActionResult> {
  await ensureAdmin();
  await deleteMetaTrackingRule(id);
  revalidateMetaTracking();
  return { ok: true, message: "Aturan event dihapus." };
}

export async function retryAdEventAction(id: number): Promise<ActionResult> {
  await ensureAdmin();
  const res = await retryFailedAdEvent(id);
  revalidatePath("/admin/meta-tracking");
  revalidatePath("/admin/tiktok-tracking");
  return res;
}
