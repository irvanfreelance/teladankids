import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, json } from "@/lib/api";
import { rateLimit } from "@/server/integrations/redis";
import { getOrderForGuest } from "@/server/queries/orders";
import { normalizePhone } from "@/lib/format";
import { listHistory } from "@/server/queries/orders";
import { trackShipment } from "@/server/services/shipping.service";

const body = z.object({ orderNumber: z.string().min(4).max(30), phone: z.string().min(8).max(20) });

export async function POST(req: Request) {
  await connection();
  try {
    assertSameOrigin(req);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!(await rateLimit(`track:${ip}`, 10, 60))) {
      return json({ error: { code: "RATE", message: "Terlalu banyak percobaan. Coba lagi sebentar." } }, 429);
    }
    const data = body.parse(await req.json());
    const order = await getOrderForGuest(data.orderNumber.trim(), normalizePhone(data.phone));
    if (!order) return json({ error: { code: "NOT_FOUND", message: "Nomor pesanan atau nomor HP tidak cocok" } }, 404);
    const history = await listHistory(order.id);
    let tracking: { time: string; description: string }[] = [];
    if (order.waybill) {
      try {
        tracking = await trackShipment(order.waybill, order.courierCode);
      } catch {
        tracking = [];
      }
    }
    return json({
      orderNumber: order.orderNumber,
      status: order.status,
      waybill: order.waybill,
      courier: order.courierLabel,
      history,
      tracking,
    });
  } catch (e) {
    return fail(e);
  }
}
