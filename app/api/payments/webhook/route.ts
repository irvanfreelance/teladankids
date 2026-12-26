import { connection, NextResponse } from "next/server";
import { handleNotification } from "@/server/services/payment.service";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";

export async function POST(req: Request) {
  await connection();
  const body = (await req.json()) as Record<string, string | undefined>;
  try {
    await handleNotification(body);
    await invalidateStorefront();
  } catch (e) {
    console.error(e);
  }
  return NextResponse.json({ ok: true });
}
