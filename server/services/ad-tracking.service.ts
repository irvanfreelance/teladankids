import "server-only";
import { getMetaTrackingSettings } from "@/server/queries/meta-tracking";
import { getTikTokTrackingSettings } from "@/server/queries/tiktok-tracking";
import {
  claimAdTrackingEvent,
  getAdTrackingEventById,
  recordAdTrackingResult,
} from "@/server/queries/ad-tracking-events";
import { sendMetaCapiEvent } from "@/server/integrations/meta-capi";
import { sendTikTokEventsApiEvent } from "@/server/integrations/tiktok-events";

export interface ConversionOrderPayload {
  orderNumber: string;
  value: number;
  email?: string | null;
  phone?: string | null;
  numItems?: number;
  contentIds?: string[];
}

interface StoredConversionEvent {
  eventSourceUrl: string;
  value: number;
  orderNumber: string;
  email?: string | null;
  phone?: string | null;
  numItems?: number;
  contentIds?: string[];
}

function baseUrl(): string {
  return (process.env.APP_URL || "https://teladankids.id").replace(/\/$/, "");
}

async function dispatchMetaWithLog(input: {
  eventId: string;
  eventName: string;
  pixelId: string;
  accessToken: string;
  testEventCode?: string | null;
  stored: StoredConversionEvent;
}) {
  const rowId = await claimAdTrackingEvent({
    platform: "meta",
    eventId: input.eventId,
    eventName: input.eventName,
    orderNumber: input.stored.orderNumber,
    payloadJson: JSON.stringify(input.stored),
  });
  // Sudah pernah tercatat (anti-duplikasi)
  if (!rowId) return;

  const res = await sendMetaCapiEvent({
    pixelId: input.pixelId,
    accessToken: input.accessToken,
    testEventCode: input.testEventCode,
    eventName: input.eventName,
    eventId: input.eventId,
    eventSourceUrl: input.stored.eventSourceUrl,
    email: input.stored.email,
    phone: input.stored.phone,
    customData: {
      currency: "IDR",
      value: input.stored.value,
      order_id: input.stored.orderNumber,
      num_items: input.stored.numItems,
      content_ids: input.stored.contentIds,
      content_type: "product",
    },
  });

  await recordAdTrackingResult(rowId, {
    ok: res.ok,
    httpStatus: res.status,
    traceId: res.fbtraceId,
    error: res.error,
  });
}

async function dispatchTikTokWithLog(input: {
  eventId: string;
  eventName: string;
  pixelId: string;
  accessToken: string;
  testEventCode?: string | null;
  stored: StoredConversionEvent;
}) {
  const rowId = await claimAdTrackingEvent({
    platform: "tiktok",
    eventId: input.eventId,
    eventName: input.eventName,
    orderNumber: input.stored.orderNumber,
    payloadJson: JSON.stringify(input.stored),
  });
  // Sudah pernah tercatat (anti-duplikasi)
  if (!rowId) return;

  const res = await sendTikTokEventsApiEvent({
    pixelId: input.pixelId,
    accessToken: input.accessToken,
    testEventCode: input.testEventCode,
    eventName: input.eventName,
    eventId: input.eventId,
    eventSourceUrl: input.stored.eventSourceUrl,
    email: input.stored.email,
    phone: input.stored.phone,
    properties: {
      currency: "IDR",
      value: input.stored.value,
      order_id: input.stored.orderNumber,
      contents: (input.stored.contentIds ?? []).map((id) => ({ content_id: id })),
    },
  });

  await recordAdTrackingResult(rowId, {
    ok: res.ok,
    httpStatus: res.status,
    traceId: res.requestId,
    error: res.error,
  });
}

/**
 * Mengirim event server-side saat pesanan dibuat (checkout submit):
 * - Meta CAPI: InitiateCheckout
 * - TikTok Events API: PlaceAnOrder
 * Dijamin idempoten (tidak duplikat) dan tercatat di ad_tracking_events.
 */
export async function trackCheckoutCreated(payload: ConversionOrderPayload): Promise<void> {
  try {
    const [meta, tiktok] = await Promise.all([
      getMetaTrackingSettings(),
      getTikTokTrackingSettings(),
    ]);

    const tasks: Promise<unknown>[] = [];
    const stored: StoredConversionEvent = {
      eventSourceUrl: `${baseUrl()}/checkout`,
      value: payload.value,
      orderNumber: payload.orderNumber,
      email: payload.email,
      phone: payload.phone,
      numItems: payload.numItems,
      contentIds: payload.contentIds,
    };

    if (
      meta.enabled &&
      meta.enableCapi &&
      meta.trackCheckoutSubmit &&
      meta.pixelId &&
      meta.capiAccessToken
    ) {
      tasks.push(
        dispatchMetaWithLog({
          eventId: `tk_checkout_${payload.orderNumber}`,
          eventName: "InitiateCheckout",
          pixelId: meta.pixelId,
          accessToken: meta.capiAccessToken,
          testEventCode: meta.testEventCode,
          stored,
        }),
      );
    }

    if (
      tiktok.enabled &&
      tiktok.enableEventsApi &&
      tiktok.trackCheckoutSubmit &&
      tiktok.pixelId &&
      tiktok.accessToken
    ) {
      tasks.push(
        dispatchTikTokWithLog({
          eventId: `tktt_checkout_${payload.orderNumber}`,
          eventName: "PlaceAnOrder",
          pixelId: tiktok.pixelId,
          accessToken: tiktok.accessToken,
          testEventCode: tiktok.testEventCode,
          stored,
        }),
      );
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  } catch {
    // Jangan pernah gagalkan checkout karena tracking iklan
  }
}

/**
 * Mengirim event konversi server-side saat pembayaran berstatus PAID:
 * - Meta CAPI: Purchase
 * - TikTok Events API: CompletePayment
 * Dijamin idempoten (tidak duplikat meski webhook retry) dan tercatat di ad_tracking_events.
 */
export async function trackOrderPaid(payload: ConversionOrderPayload): Promise<void> {
  try {
    const [meta, tiktok] = await Promise.all([
      getMetaTrackingSettings(),
      getTikTokTrackingSettings(),
    ]);

    const tasks: Promise<unknown>[] = [];
    const stored: StoredConversionEvent = {
      eventSourceUrl: `${baseUrl()}/bayar/${encodeURIComponent(payload.orderNumber)}`,
      value: payload.value,
      orderNumber: payload.orderNumber,
      email: payload.email,
      phone: payload.phone,
      numItems: payload.numItems,
      contentIds: payload.contentIds,
    };

    if (
      meta.enabled &&
      meta.enableCapi &&
      meta.trackPaidOrder &&
      meta.pixelId &&
      meta.capiAccessToken
    ) {
      tasks.push(
        dispatchMetaWithLog({
          eventId: `tk_paid_${payload.orderNumber}`,
          eventName: "Purchase",
          pixelId: meta.pixelId,
          accessToken: meta.capiAccessToken,
          testEventCode: meta.testEventCode,
          stored,
        }),
      );
    }

    if (
      tiktok.enabled &&
      tiktok.enableEventsApi &&
      tiktok.trackPaidOrder &&
      tiktok.pixelId &&
      tiktok.accessToken
    ) {
      tasks.push(
        dispatchTikTokWithLog({
          eventId: `tktt_paid_${payload.orderNumber}`,
          eventName: "CompletePayment",
          pixelId: tiktok.pixelId,
          accessToken: tiktok.accessToken,
          testEventCode: tiktok.testEventCode,
          stored,
        }),
      );
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  } catch {
    // Jangan pernah gagalkan webhook pembayaran karena tracking iklan
  }
}

/**
 * Mengirim ulang event yang sebelumnya berstatus 'failed' dari halaman Admin.
 * Menggunakan event_id yang sama agar tetap aman dari duplikasi di sisi Meta/TikTok.
 */
export async function retryFailedAdEvent(
  id: number,
): Promise<{ ok: boolean; message: string }> {
  const row = await getAdTrackingEventById(id);
  if (!row) return { ok: false, message: "Log event tidak ditemukan." };
  if (row.status === "sent") {
    return { ok: true, message: "Event ini sudah berhasil terkirim sebelumnya." };
  }

  let stored: StoredConversionEvent;
  try {
    stored = JSON.parse(row.payloadJson) as StoredConversionEvent;
  } catch {
    return { ok: false, message: "Payload event rusak, tidak bisa dikirim ulang." };
  }

  if (row.platform === "meta") {
    const meta = await getMetaTrackingSettings();
    if (!meta.pixelId || !meta.capiAccessToken) {
      return { ok: false, message: "Meta Pixel ID atau CAPI Access Token belum diisi." };
    }
    const res = await sendMetaCapiEvent({
      pixelId: meta.pixelId,
      accessToken: meta.capiAccessToken,
      testEventCode: meta.testEventCode,
      eventName: row.eventName,
      eventId: row.eventId,
      eventSourceUrl: stored.eventSourceUrl,
      email: stored.email,
      phone: stored.phone,
      customData: {
        currency: "IDR",
        value: stored.value,
        order_id: stored.orderNumber,
        num_items: stored.numItems,
        content_ids: stored.contentIds,
        content_type: "product",
      },
    });
    await recordAdTrackingResult(row.id, {
      ok: res.ok,
      httpStatus: res.status,
      traceId: res.fbtraceId,
      error: res.error,
    });
    return res.ok
      ? { ok: true, message: `Berhasil kirim ulang ${row.eventName} ke Meta CAPI.` }
      : { ok: false, message: `Masih gagal: ${res.error ?? "Unknown error"}` };
  }

  const tiktok = await getTikTokTrackingSettings();
  if (!tiktok.pixelId || !tiktok.accessToken) {
    return { ok: false, message: "TikTok Pixel ID atau Access Token belum diisi." };
  }
  const res = await sendTikTokEventsApiEvent({
    pixelId: tiktok.pixelId,
    accessToken: tiktok.accessToken,
    testEventCode: tiktok.testEventCode,
    eventName: row.eventName,
    eventId: row.eventId,
    eventSourceUrl: stored.eventSourceUrl,
    email: stored.email,
    phone: stored.phone,
    properties: {
      currency: "IDR",
      value: stored.value,
      order_id: stored.orderNumber,
      contents: (stored.contentIds ?? []).map((cid) => ({ content_id: cid })),
    },
  });
  await recordAdTrackingResult(row.id, {
    ok: res.ok,
    httpStatus: res.status,
    traceId: res.requestId,
    error: res.error,
  });
  return res.ok
    ? { ok: true, message: `Berhasil kirim ulang ${row.eventName} ke TikTok Events API.` }
    : { ok: false, message: `Masih gagal: ${res.error ?? "Unknown error"}` };
}
