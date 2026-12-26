import { connection, NextResponse } from "next/server";
import {
  authenticateOrchestratorRequest,
  isPingPayload,
  parseOrchestratorJson,
  readOrchestratorHeaders,
} from "@/lib/orchestrator-webhook";
import { handleOrchestratorEvent } from "@/server/services/payment.service";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";

export async function POST(req: Request) {
  await connection();
  const rawBody = await req.text();
  const headers = readOrchestratorHeaders(req.headers);
  const secret = process.env.PLATFORM_TK_WEBHOOK_SECRET ?? "";

  const auth = authenticateOrchestratorRequest({
    secret,
    timestamp: headers.timestamp,
    signature: headers.signature,
    rawBody,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  let parsed: unknown;
  try {
    parsed = parseOrchestratorJson(rawBody);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  if (isPingPayload(parsed)) {
    return NextResponse.json({ ok: true, pong: true });
  }

  try {
    const result = await handleOrchestratorEvent(parsed, headers.eventId);
    if (result.status === 200) await invalidateStorefront();
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
