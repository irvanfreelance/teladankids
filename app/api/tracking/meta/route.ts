import { NextRequest, NextResponse } from "next/server";
import { getMetaTrackingSettings } from "@/server/queries/meta-tracking";
import { sendMetaCapiEvent } from "@/server/integrations/meta-capi";

interface IncomingMetaEvent {
  eventName?: string;
  eventId?: string;
  eventSourceUrl?: string;
  customData?: Record<string, unknown>;
  fbp?: string;
  fbc?: string;
}

export async function POST(req: NextRequest) {
  let body: IncomingMetaEvent;
  try {
    body = (await req.json()) as IncomingMetaEvent;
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

  const settings = await getMetaTrackingSettings();
  if (
    !settings.enabled ||
    !settings.enableCapi ||
    !settings.pixelId ||
    !settings.capiAccessToken
  ) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const forwarded = req.headers.get("x-forwarded-for");
  const clientIpAddress = forwarded
    ? forwarded.split(",")[0]?.trim() || null
    : req.headers.get("x-real-ip") || null;
  const clientUserAgent = req.headers.get("user-agent") || null;

  const fbp =
    (typeof body.fbp === "string" && body.fbp.trim()) ||
    req.cookies.get("_fbp")?.value ||
    null;
  const fbc =
    (typeof body.fbc === "string" && body.fbc.trim()) ||
    req.cookies.get("_fbc")?.value ||
    null;

  const customData =
    body.customData && typeof body.customData === "object" && !Array.isArray(body.customData)
      ? body.customData
      : undefined;

  const result = await sendMetaCapiEvent({
    pixelId: settings.pixelId,
    accessToken: settings.capiAccessToken,
    testEventCode: settings.testEventCode,
    eventName,
    eventId,
    eventSourceUrl,
    clientIpAddress,
    clientUserAgent,
    fbp,
    fbc,
    customData,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
