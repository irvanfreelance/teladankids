import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { quoteCheckoutShipping } from "@/server/services/checkout-quote.service";

const body = z.object({
  areaId: z.number().int().positive(),
  noOngkir: z.boolean().optional(),
});

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const data = body.parse(await req.json());
    return json(await quoteCheckoutShipping(data.areaId, data.noOngkir === true));
  } catch (e) {
    return fail(e);
  }
}
