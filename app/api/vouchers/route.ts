import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { applyVoucher } from "@/server/services/cart.service";

const body = z.object({ code: z.string().max(30) });

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const data = body.parse(await req.json());
    return json(await applyVoucher(data.code.trim()));
  } catch (e) {
    return fail(e);
  }
}
