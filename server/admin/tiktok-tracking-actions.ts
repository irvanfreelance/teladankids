"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth";
import {
  createTikTokTrackingRule,
  deleteTikTokTrackingRule,
  getTikTokTrackingSettings,
  toggleTikTokTrackingRule,
  updateTikTokTrackingRule,
  updateTikTokTrackingSettings,
} from "@/server/queries/tiktok-tracking";
import { sendTikTokEventsApiEvent } from "@/server/integrations/tiktok-events";
import { validateCustomDataJson, type MetaMatchType } from "@/lib/meta-tracking";
import { buildTikTokEventId } from "@/lib/tiktok-tracking";
import type { ActionResult } from "./meta-tracking-actions";

async function ensureAdmin() {
  const session = await requireAdmin();
  if (!session?.adminId) redirect("/admin/login");
}

function revalidateTikTokTracking() {
  revalidateTag("tiktok-tracking", "max");
  revalidatePath("/admin/tiktok-tracking");
}

export async function saveTikTokTrackingSettingsAction(
  formData: FormData,
): Promise<ActionResult> {
  await ensureAdmin();

  const enabled = formData.get("enabled") === "on" || formData.get("enabled") === "true";
  const pixelIdRaw = String(formData.get("pixelId") ?? "").trim();
  const tokenRaw = String(formData.get("accessToken") ?? "").trim();
  const clearToken = formData.get("clearAccessToken") === "true";
  const testEventCodeRaw = String(formData.get("testEventCode") ?? "").trim();
  const autoPageView =
    formData.get("autoPageView") === "on" || formData.get("autoPageView") === "true";
  const enableEventsApi =
    formData.get("enableEventsApi") === "on" || formData.get("enableEventsApi") === "true";
  const trackCheckoutSubmit =
    formData.get("trackCheckoutSubmit") === "on" ||
    formData.get("trackCheckoutSubmit") === "true";
  const trackPaidOrder =
    formData.get("trackPaidOrder") === "on" || formData.get("trackPaidOrder") === "true";

  if (enabled && !pixelIdRaw) {
    return {
      ok: false,
      message: "TikTok Pixel ID wajib diisi jika tracking diaktifkan.",
    };
  }

  if (pixelIdRaw && !/^[A-Za-z0-9_-]{6,40}$/.test(pixelIdRaw)) {
    return {
      ok: false,
      message: "Format TikTok Pixel ID tidak valid (biasanya kode alfanumerik 20 karakter).",
    };
  }

  await updateTikTokTrackingSettings({
    enabled,
    pixelId: pixelIdRaw || null,
    accessToken: clearToken ? null : tokenRaw ? tokenRaw : undefined,
    testEventCode: testEventCodeRaw || null,
    autoPageView,
    enableEventsApi,
    trackCheckoutSubmit,
    trackPaidOrder,
  });

  revalidateTikTokTracking();
  return { ok: true, message: "Konfigurasi TikTok Pixel & Events API berhasil disimpan." };
}

export async function testTikTokEventsApiAction(): Promise<ActionResult> {
  await ensureAdmin();
  const settings = await getTikTokTrackingSettings();

  if (!settings.pixelId) {
    return { ok: false, message: "Isi dan simpan TikTok Pixel ID terlebih dahulu." };
  }
  if (!settings.accessToken) {
    return { ok: false, message: "Isi dan simpan TikTok Events API Access Token terlebih dahulu." };
  }

  const appUrl = process.env.APP_URL || "https://teladankids.id";
  const result = await sendTikTokEventsApiEvent({
    pixelId: settings.pixelId,
    accessToken: settings.accessToken,
    testEventCode: settings.testEventCode,
    eventName: "ViewContent",
    eventId: buildTikTokEventId("TestViewContent"),
    eventSourceUrl: `${appUrl.replace(/\/$/, "")}/?tiktok_api_test=1`,
    clientUserAgent: "TeladanKids-Admin-Test/1.0",
    properties: { currency: "IDR", value: 0, description: "admin_test_button" },
  });

  if (!result.ok) {
    return {
      ok: false,
      message: `Gagal kirim test TikTok Events API: ${result.error || "Unknown error"}`,
    };
  }

  const testNote = settings.testEventCode
    ? ` Cek tab Test Events di TikTok Events Manager dengan kode ${settings.testEventCode}.`
    : " (Tips: isi Test Event Code jika ingin melihatnya di tab Test Events TikTok Events Manager).";

  return {
    ok: true,
    message: `Berhasil! TikTok menerima test event (request_id: ${result.requestId ?? "-"}).${testNote}`,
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
  const sendPixel =
    formData.get("sendPixel") === "on" || formData.get("sendPixel") === "true";
  const sendEventsApi =
    formData.get("sendEventsApi") === "on" || formData.get("sendEventsApi") === "true";
  const customDataJsonRaw = String(formData.get("customDataJson") ?? "").trim();
  const enabled =
    formData.get("enabled") === "on" || formData.get("enabled") === "true";
  const sortOrder = Number.parseInt(String(formData.get("sortOrder") ?? "10"), 10);

  if (!name) return { error: "Nama aturan wajib diisi." };
  if (!pathPattern || !pathPattern.startsWith("/")) {
    return { error: "Pola path halaman harus diawali tanda '/' (contoh: /produk/* atau /checkout)." };
  }
  if (!eventName || !/^[A-Za-z][A-Za-z0-9_ -]{1,60}$/.test(eventName)) {
    return { error: "Nama event tidak valid (contoh: ViewContent atau CompletePayment)." };
  }
  if (!sendPixel && !sendEventsApi) {
    return { error: "Pilih minimal satu jalur pengiriman: Pixel (Browser) atau Events API (Server)." };
  }
  const jsonErr = validateCustomDataJson(customDataJsonRaw);
  if (jsonErr) return { error: jsonErr };

  return {
    data: {
      name,
      pathPattern,
      matchType,
      eventName,
      sendPixel,
      sendEventsApi,
      customDataJson: customDataJsonRaw || null,
      enabled,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 10,
    },
  };
}

export async function createTikTokTrackingRuleAction(
  formData: FormData,
): Promise<ActionResult> {
  await ensureAdmin();
  const parsed = parseRuleForm(formData);
  if ("error" in parsed && parsed.error) {
    return { ok: false, message: parsed.error };
  }
  await createTikTokTrackingRule(parsed.data!);
  revalidateTikTokTracking();
  return { ok: true, message: "Aturan event TikTok berhasil ditambahkan." };
}

export async function updateTikTokTrackingRuleAction(
  id: number,
  formData: FormData,
): Promise<ActionResult> {
  await ensureAdmin();
  const parsed = parseRuleForm(formData);
  if ("error" in parsed && parsed.error) {
    return { ok: false, message: parsed.error };
  }
  await updateTikTokTrackingRule(id, parsed.data!);
  revalidateTikTokTracking();
  return { ok: true, message: "Aturan event TikTok berhasil diperbarui." };
}

export async function toggleTikTokTrackingRuleAction(
  id: number,
  enabled: boolean,
): Promise<ActionResult> {
  await ensureAdmin();
  await toggleTikTokTrackingRule(id, enabled);
  revalidateTikTokTracking();
  return {
    ok: true,
    message: enabled ? "Aturan event TikTok diaktifkan." : "Aturan event TikTok dinonaktifkan.",
  };
}

export async function deleteTikTokTrackingRuleAction(id: number): Promise<ActionResult> {
  await ensureAdmin();
  await deleteTikTokTrackingRule(id);
  revalidateTikTokTracking();
  return { ok: true, message: "Aturan event TikTok dihapus." };
}
