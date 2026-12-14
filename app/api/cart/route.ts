import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { changeItem, readCart } from "@/server/services/cart.service";

export async function GET() {
  await connection();
  try {
    return json(await readCart());
  } catch (e) {
    return fail(e);
  }
}

const body = z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(0).max(99) });

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const data = body.parse(await req.json());
    return json(await changeItem(data.variantId, data.quantity));
  } catch (e) {
    return fail(e);
  }
}
