import "server-only";
import { createHash } from "node:crypto";
import { normalizeEmailForHash, normalizePhoneForHash } from "@/lib/tiktok-tracking";

export interface MetaCapiEventPayload {
  pixelId: string;
  accessToken: string;
  testEventCode?: string | null;
  eventName: string;
  eventId: string;
  eventSourceUrl: string;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  email?: string | null;
  phone?: string | null;
  customData?: Record<string, unknown>;
}

export interface MetaCapiResult {
  ok: boolean;
  status: number;
  eventsReceived?: number;
  fbtraceId?: string;
  error?: string;
}

const GRAPH_VERSION = "v21.0";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function sendMetaCapiEvent(
  payload: MetaCapiEventPayload,
): Promise<MetaCapiResult> {
  const userData: Record<string, unknown> = {};
  if (payload.clientIpAddress) userData.client_ip_address = payload.clientIpAddress;
  if (payload.clientUserAgent) userData.client_user_agent = payload.clientUserAgent;
  if (payload.fbp) userData.fbp = payload.fbp;
  if (payload.fbc) userData.fbc = payload.fbc;

  const email = normalizeEmailForHash(payload.email);
  if (email) userData.em = [sha256(email)];

  const phone = normalizePhoneForHash(payload.phone);
  if (phone) userData.ph = [sha256(phone)];

  const eventObj: Record<string, unknown> = {
    event_name: payload.eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: payload.eventId,
    action_source: "website",
    event_source_url: payload.eventSourceUrl,
    user_data: userData,
  };

  if (payload.customData && Object.keys(payload.customData).length > 0) {
    eventObj.custom_data = payload.customData;
  }

  const body: Record<string, unknown> = {
    data: [eventObj],
  };

  if (payload.testEventCode && payload.testEventCode.trim()) {
    body.test_event_code = payload.testEventCode.trim();
  }

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(payload.pixelId)}/events?access_token=${encodeURIComponent(payload.accessToken)}`;
  const delays = [0, 400, 1200];
  let lastResult: MetaCapiResult = { ok: false, status: 0, error: "Gagal menghubungi Meta Graph API" };

  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) {
      await new Promise((resolve) => setTimeout(resolve, delays[i]));
    }
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });

      const json = (await res.json().catch(() => ({}))) as {
        events_received?: number;
        fbtrace_id?: string;
        error?: { message?: string };
      };

      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          eventsReceived: json.events_received,
          fbtraceId: json.fbtrace_id,
        };
      }

      lastResult = {
        ok: false,
        status: res.status,
        fbtraceId: json.fbtrace_id,
        error: json.error?.message || `Meta Graph API HTTP ${res.status}`,
      };

      // Hanya retry untuk error sementara (429 / 5xx)
      if (res.status !== 429 && res.status < 500) {
        return lastResult;
      }
    } catch (err) {
      lastResult = {
        ok: false,
        status: 0,
        error: err instanceof Error ? err.message : "Gagal menghubungi Meta Graph API",
      };
    }
  }

  return lastResult;
}
