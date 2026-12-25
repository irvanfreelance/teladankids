import { NextResponse, type NextRequest } from "next/server";
import { isNoOngkirFlag, NO_ONGKIR_COOKIE, NO_ONGKIR_PARAM } from "@/lib/no-ongkir";

const REF = /^[a-z0-9-]{3,30}$/;

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  if (!request.cookies.get("tk_vid")) {
    res.cookies.set("tk_vid", crypto.randomUUID(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  const ref = request.nextUrl.searchParams.get("ref");
  if (ref && REF.test(ref)) {
    res.cookies.set("tk_ref", ref, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  const noOngkir = request.nextUrl.searchParams.get(NO_ONGKIR_PARAM);
  if (isNoOngkirFlag(noOngkir)) {
    res.cookies.set(NO_ONGKIR_COOKIE, "1", { httpOnly: true, sameSite: "lax", path: "/" });
  } else if (noOngkir === "0") {
    res.cookies.delete(NO_ONGKIR_COOKIE);
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/payments/webhook|api/webhooks/payment-orchestrator).*)"],
};
