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

/** Koneksi HTTP (pooled) untuk query tunggal. */
export const db: Db = {
  async query<T = Row>(text: string, params: unknown[] = []) {
    _sql ??= neon(url());
    return (await _sql.query(text, params)) as T[];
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
