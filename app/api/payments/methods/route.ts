import { connection } from "next/server";
import { fail, json } from "@/lib/api";
import { paymentOptions } from "@/server/services/payment-catalog";

export async function GET() {
  await connection();
  try {
    return json(await paymentOptions());
  } catch (e) {
    return fail(e);
  }
}
