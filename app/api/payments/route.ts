import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { auth } from "@/server/auth";
import { startPayment } from "@/server/services/payment.service";

const body = z.object({
  orderNumber: z.string().min(4).max(30),
  paymentCode: z.string().min(3).max(30),
});

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const data = body.parse(await req.json());
    const session = await auth();
    const customerId = session?.customerId && session.portal !== "admin" ? session.customerId : null;
    return json(await startPayment(data.orderNumber, data.paymentCode, { customerId }));
  } catch (e) {
    return fail(e);
  }
}
