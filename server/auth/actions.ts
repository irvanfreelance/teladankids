"use server";

import { cookies } from "next/headers";
import { signIn, signOut } from "@/server/auth";
import type { Portal } from "@/types/auth";

const INTENT = "tk_login_intent";

export async function startGoogleLogin(intent: Portal, redirectTo: string) {
  const jar = await cookies();
  jar.set(INTENT, intent, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  await signIn("google", { redirectTo });
}

export async function logout(redirectTo = "/") {
  await signOut({ redirectTo });
}
