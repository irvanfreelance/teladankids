import "server-only";
import { getMetaTrackingSettings } from "@/server/queries/meta-tracking";
import { getTikTokTrackingSettings } from "@/server/queries/tiktok-tracking";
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

function baseUrl(): string {
  return (process.env.APP_URL || "https://teladankids.id").replace(/\/$/, "");
}

/**
 * Mengirim event server-side saat pesanan dibuat (checkout submit):
 * - Meta CAPI: InitiateCheckout
 * - TikTok Events API: PlaceAnOrder
 * Tidak pernah melempar error agar checkout tidak terganggu.
 */
export async function trackCheckoutCreated(payload: ConversionOrderPayload): Promise<void> {
  try {
    const [meta, tiktok] = await Promise.all([
      getMetaTrackingSettings(),
      getTikTokTrackingSettings(),
    ]);

    const tasks: Promise<unknown>[] = [];
    const sourceUrl = `${baseUrl()}/checkout`;

    if (
      meta.enabled &&
      meta.enableCapi &&
      meta.trackCheckoutSubmit &&
      meta.pixelId &&
      meta.capiAccessToken
    ) {
      tasks.push(
        sendMetaCapiEvent({
          pixelId: meta.pixelId,
          accessToken: meta.capiAccessToken,
          testEventCode: meta.testEventCode,
          eventName: "InitiateCheckout",
          eventId: `tk_checkout_${payload.orderNumber}`,
          eventSourceUrl: sourceUrl,
          email: payload.email,
          phone: payload.phone,
          customData: {
            currency: "IDR",
            value: payload.value,
            order_id: payload.orderNumber,
            num_items: payload.numItems,
            content_ids: payload.contentIds,
            content_type: "product",
          },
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
        sendTikTokEventsApiEvent({
          pixelId: tiktok.pixelId,
          accessToken: tiktok.accessToken,
          testEventCode: tiktok.testEventCode,
          eventName: "PlaceAnOrder",
          eventId: `tktt_checkout_${payload.orderNumber}`,
          eventSourceUrl: sourceUrl,
          email: payload.email,
          phone: payload.phone,
          properties: {
            currency: "IDR",
            value: payload.value,
            order_id: payload.orderNumber,
            contents: (payload.contentIds ?? []).map((id) => ({ content_id: id })),
          },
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
 * Tidak pernah melempar error agar webhook pembayaran tetap sukses.
 */
export async function trackOrderPaid(payload: ConversionOrderPayload): Promise<void> {
  try {
    const [meta, tiktok] = await Promise.all([
      getMetaTrackingSettings(),
      getTikTokTrackingSettings(),
    ]);

    const tasks: Promise<unknown>[] = [];
    const sourceUrl = `${baseUrl()}/bayar/${encodeURIComponent(payload.orderNumber)}`;

    if (
      meta.enabled &&
      meta.enableCapi &&
      meta.trackPaidOrder &&
      meta.pixelId &&
      meta.capiAccessToken
    ) {
      tasks.push(
        sendMetaCapiEvent({
          pixelId: meta.pixelId,
          accessToken: meta.capiAccessToken,
          testEventCode: meta.testEventCode,
          eventName: "Purchase",
          eventId: `tk_paid_${payload.orderNumber}`,
          eventSourceUrl: sourceUrl,
          email: payload.email,
          phone: payload.phone,
          customData: {
            currency: "IDR",
            value: payload.value,
            order_id: payload.orderNumber,
            num_items: payload.numItems,
            content_ids: payload.contentIds,
            content_type: "product",
          },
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
        sendTikTokEventsApiEvent({
          pixelId: tiktok.pixelId,
          accessToken: tiktok.accessToken,
          testEventCode: tiktok.testEventCode,
          eventName: "CompletePayment",
          eventId: `tktt_paid_${payload.orderNumber}`,
          eventSourceUrl: sourceUrl,
          email: payload.email,
          phone: payload.phone,
          properties: {
            currency: "IDR",
            value: payload.value,
            order_id: payload.orderNumber,
            contents: (payload.contentIds ?? []).map((id) => ({ content_id: id })),
          },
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
