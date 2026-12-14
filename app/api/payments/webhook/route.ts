import { connection, NextResponse } from "next/server";
import { handleNotification } from "@/server/services/payment.service";
import { invalidate, CACHE_KEYS } from "@/server/integrations/redis";

export async function POST(req: Request) {
  await connection();
  const body = (await req.json()) as Record<string, string | undefined>;
  try {
    await handleNotification(body);
    await invalidate(CACHE_KEYS.products);
  } catch (e) {
    console.error(e);
  }
  return NextResponse.json({ ok: true });
}
