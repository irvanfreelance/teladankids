import { NextRequest, NextResponse } from "next/server";
import { getTikTokTrackingSettings } from "@/server/queries/tiktok-tracking";
import { sendTikTokEventsApiEvent } from "@/server/integrations/tiktok-events";

interface IncomingTikTokEvent {
  eventName?: string;
  eventId?: string;
  eventSourceUrl?: string;
  properties?: Record<string, unknown>;
  ttp?: string;
  ttclid?: string;
}

export async function POST(req: NextRequest) {
  let body: IncomingTikTokEvent;
  try {
    body = (await req.json()) as IncomingTikTokEvent;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const eventName = typeof body.eventName === "string" ? body.eventName.trim() : "";
  const eventId = typeof body.eventId === "string" ? body.eventId.trim() : "";
  const eventSourceUrl =
    typeof body.eventSourceUrl === "string" ? body.eventSourceUrl.trim() : "";

  if (!eventName || !eventId || !eventSourceUrl) {
    return NextResponse.json({ ok: false, error: "Missing required fields" }, { status: 400 });
  }

  const settings = await getTikTokTrackingSettings();
  if (
    !settings.enabled ||
    !settings.enableEventsApi ||
    !settings.pixelId ||
    !settings.accessToken
  ) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const forwarded = req.headers.get("x-forwarded-for");
  const clientIpAddress = forwarded
    ? forwarded.split(",")[0]?.trim() || null
    : req.headers.get("x-real-ip") || null;
  const clientUserAgent = req.headers.get("user-agent") || null;

  const ttp =
    (typeof body.ttp === "string" && body.ttp.trim()) ||
    req.cookies.get("_ttp")?.value ||
    null;
  const ttclid =
    (typeof body.ttclid === "string" && body.ttclid.trim()) ||
    req.cookies.get("ttclid")?.value ||
    null;

  const properties =
    body.properties && typeof body.properties === "object" && !Array.isArray(body.properties)
      ? body.properties
      : undefined;

  const result = await sendTikTokEventsApiEvent({
    pixelId: settings.pixelId,
    accessToken: settings.accessToken,
    testEventCode: settings.testEventCode,
    eventName,
    eventId,
    eventSourceUrl,
    clientIpAddress,
    clientUserAgent,
    ttp,
    ttclid,
    properties,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
