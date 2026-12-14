import { connection } from "next/server";
import { z } from "zod";
import { fail, json } from "@/lib/api";
import { findAreas } from "@/server/services/shipping.service";

export async function GET(req: Request) {
  await connection();
  try {
    const q = z.string().max(80).parse(new URL(req.url).searchParams.get("q") ?? "");
    return json(await findAreas(q));
  } catch (e) {
    return fail(e);
  }
}
