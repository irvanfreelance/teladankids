import "server-only";
import { createHash } from "node:crypto";
import { normalizeEmailForHash, normalizePhoneForHash } from "@/lib/tiktok-tracking";

export interface TikTokEventsApiPayload {
  pixelId: string;
  accessToken: string;
  testEventCode?: string | null;
  eventName: string;
  eventId: string;
  eventSourceUrl: string;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
  ttp?: string | null;
  ttclid?: string | null;
  email?: string | null;
  phone?: string | null;
  properties?: Record<string, unknown>;
}

export interface TikTokEventsApiResult {
  ok: boolean;
  status: number;
  requestId?: string;
  error?: string;
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

const TIKTOK_ENDPOINT = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

export async function sendTikTokEventsApiEvent(
  payload: TikTokEventsApiPayload,
): Promise<TikTokEventsApiResult> {
  const user: Record<string, unknown> = {};
  if (payload.clientIpAddress) user.ip = payload.clientIpAddress;
  if (payload.clientUserAgent) user.user_agent = payload.clientUserAgent;
  if (payload.ttp) user.ttp = payload.ttp;
  if (payload.ttclid) user.ttclid = payload.ttclid;

  const email = normalizeEmailForHash(payload.email);
  if (email) user.email = [sha256(email)];

  const phone = normalizePhoneForHash(payload.phone);
  if (phone) user.phone = [sha256(`+${phone}`)];

  const eventItem: Record<string, unknown> = {
    event: payload.eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: payload.eventId,
    user,
    page: {
      url: payload.eventSourceUrl,
    },
  };

  if (payload.properties && Object.keys(payload.properties).length > 0) {
    eventItem.properties = payload.properties;
  }

  const body: Record<string, unknown> = {
    event_source: "web",
    event_source_id: payload.pixelId,
    data: [eventItem],
  };

  if (payload.testEventCode && payload.testEventCode.trim()) {
    body.test_event_code = payload.testEventCode.trim();
  }

  const delays = [0, 400, 1200];
  let lastResult: TikTokEventsApiResult = {
    ok: false,
    status: 0,
    error: "Gagal menghubungi TikTok Events API",
  };

  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) {
      await new Promise((resolve) => setTimeout(resolve, delays[i]));
    }
    try {
      const res = await fetch(TIKTOK_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Access-Token": payload.accessToken,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });

      const json = (await res.json().catch(() => ({}))) as {
        code?: number;
        message?: string;
        request_id?: string;
      };

      if (res.ok && (typeof json.code !== "number" || json.code === 0)) {
        return {
          ok: true,
          status: res.status,
          requestId: json.request_id,
        };
      }

      lastResult = {
        ok: false,
        status: res.status,
        requestId: json.request_id,
        error: json.message || `TikTok Events API HTTP ${res.status}`,
      };

      // Hanya retry untuk error sementara (429 / 5xx)
      if (res.status !== 429 && res.status < 500) {
        return lastResult;
      }
    } catch (err) {
      lastResult = {
        ok: false,
        status: 0,
        error: err instanceof Error ? err.message : "Gagal menghubungi TikTok Events API",
      };
    }
  }

  return lastResult;
}
