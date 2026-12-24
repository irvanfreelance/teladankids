import "server-only";
import { Redis } from "@upstash/redis";

let client: Redis | null | undefined;

function getRedis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

const P = "tk:";

/** TTL (detik) untuk setiap kelompok cache. TTL hanya batas atas; admin menghapus kunci saat simpan. */
export const TTL = {
  products: 5 * 60,
  payment: 60 * 60,
  shippingAreas: 0, // tanpa TTL (permanen)
  shippingCost: 30 * 24 * 60 * 60, // 1 bulan (30 hari)
} as const;

/** Baca-isi cache. Gangguan Redis tidak boleh mematikan toko: jatuh ke sumber asli. */
export async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const r = getRedis();
  if (!r) return load();
  try {
    const hit = await r.get<T>(P + key);
    if (hit !== null && hit !== undefined) return hit;
  } catch {
    return load();
  }
  const value = await load();
  try {
    if (ttl > 0) {
      await r.set(P + key, value as unknown as object, { ex: ttl });
    } else {
      await r.set(P + key, value as unknown as object);
    }
  } catch {
    /* abaikan kegagalan tulis cache */
  }
  return value;
}

/**
 * Hapus kunci menurut pola (akhiran `*` = prefiks). Melempar bila gagal,
 * sehingga simpan di admin ikut gagal dan tidak ada jendela data basi.
 */
export async function invalidate(...patterns: string[]): Promise<void> {
  const r = getRedis();
  if (!r) return;
  for (const pattern of patterns) {
    if (!pattern.endsWith("*")) {
      await r.del(P + pattern);
      continue;
    }
    let cursor = "0";
    do {
      const [next, keys] = await r.scan(cursor, { match: P + pattern, count: 200 });
      cursor = String(next);
      if (keys.length) await r.del(...keys);
    } while (cursor !== "0");
  }
}

export const CACHE_KEYS = {
  products: "products:*",
  payment: "payment:*",
  shippingCost: "ship:cost:*",
  shippingAreas: "ship:areas:*",
} as const;

/** Pembatas laju jendela tetap. Mengembalikan true bila masih boleh. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const r = getRedis();
  if (!r) return true;
  try {
    const k = `${P}rl:${key}`;
    const count = await r.incr(k);
    if (count === 1) await r.expire(k, windowSec);
    return count <= limit;
  } catch {
    return true;
  }
}
