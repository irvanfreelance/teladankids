import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(e: unknown) {
  if (e instanceof ZodError) {
    const msg = e.issues[0]?.message ?? "Data tidak valid";
    return NextResponse.json({ error: { code: "VALIDATION", message: msg } }, { status: 400 });
  }
  if (e instanceof AppError) {
    return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  }
  console.error(e);
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Terjadi kendala. Silakan coba lagi." } },
    { status: 500 },
  );
}

/** Tolak mutasi dari origin lain. Webhook tidak memakai ini. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return;
  if (new URL(origin).host !== host) {
    throw new AppError(403, "FORBIDDEN", "Permintaan ditolak");
  }
}
