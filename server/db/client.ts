import "server-only";
import { neon, Pool } from "@neondatabase/serverless";

export type Row = Record<string, unknown>;

/** Antarmuka minimal agar queries bisa berjalan di koneksi biasa maupun di dalam transaksi. */
export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}

function url(): string {
  const u = process.env.DATABASE_URL;
  if (!u) throw new Error("DATABASE_URL belum diisi");
  return u;
}

let _sql: ReturnType<typeof neon> | undefined;
let _pool: Pool | undefined;

/** Koneksi HTTP (pooled) untuk query tunggal, dengan retry otomatis untuk AbortError/cold-start Neon. */
export const db: Db = {
  async query<T = Row>(text: string, params: unknown[] = []) {
    _sql ??= neon(url());
    const maxAttempts = 4;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return (await _sql.query(text, params)) as T[];
      } catch (err) {
        const src = (err as { sourceError?: unknown })?.sourceError;
        const isAbort =
          (err instanceof Error &&
            (err.name === "AbortError" ||
              err.message.includes("AbortError") ||
              err.message.includes("This operation was aborted"))) ||
          (src instanceof Error && src.name === "AbortError");
        if (!isAbort) {
          throw err;
        }
        if (attempt === maxAttempts) {
          _pool ??= new Pool({ connectionString: url(), max: 5 });
          const res = await _pool.query(text, params as unknown[]);
          return res.rows as T[];
        }
        await new Promise((r) => setTimeout(r, attempt * 400));
      }
    }
    return [] as T[];
  },
};

/** Transaksi (WebSocket pool). Jangan panggil API eksternal di dalam callback. */
export async function tx<T>(fn: (t: Db) => Promise<T>): Promise<T> {
  _pool ??= new Pool({ connectionString: url(), max: 5 });
  const client = await _pool.connect();
  const t: Db = {
    async query<R = Row>(text: string, params: unknown[] = []) {
      const res = await client.query(text, params as unknown[]);
      return res.rows as R[];
    },
  };
  try {
    await client.query("BEGIN");
    const out = await fn(t);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* abaikan */
    }
    throw e;
  } finally {
    client.release();
  }
}
