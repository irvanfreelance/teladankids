import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { auth } from "@/server/auth";
import { placeOrder } from "@/server/services/checkout.service";
import { readCart } from "@/server/services/cart.service";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";

const body = z.object({
  recipientName: z.string().min(2).max(120),
  phone: z.string().min(8).max(20),
  email: z.string().email().optional().or(z.literal("")),
  addressLine: z.string().min(5).max(500),
  areaId: z.number().int().positive(),
  courier: z.string().min(2).max(30),
  service: z.string().min(1).max(40),
  note: z.string().max(500).optional(),
  noOngkir: z.boolean().optional(),
});

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const data = body.parse(await req.json());
    const session = await auth();
    const customerId = session?.customerId && session.portal !== "admin" ? session.customerId : null;
    const cart = await readCart();
    if (!cart.lines.length) return json({ error: { code: "EMPTY", message: "Keranjang kosong" } }, 400);
    if (cart.mixed) return json({ error: { code: "MIXED_SALE_TYPE", message: "Pre-Order dan Ready Stock tidak bisa dicampur" } }, 409);
    const order = await placeOrder({
      customerId,
      cartId: cart.cartId,
      items: cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      recipientName: data.recipientName,
      phone: data.phone,
      email: data.email || null,
      addressLine: data.addressLine,
      areaId: data.areaId,
      courier: data.courier,
      service: data.service,
      note: data.note ?? null,
      noOngkir: data.noOngkir === true,
    });
    await invalidateStorefront();
    return json(order, 201);
  } catch (e) {
    return fail(e);
  }
}
