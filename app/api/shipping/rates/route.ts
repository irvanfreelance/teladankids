import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { quoteRates } from "@/server/services/shipping.service";

const body = z.object({ areaId: z.number().int().positive(), weightGram: z.number().int().positive() });

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const data = body.parse(await req.json());
    return json(await quoteRates(data.areaId, data.weightGram));
  } catch (e) {
    return fail(e);
  }
}
