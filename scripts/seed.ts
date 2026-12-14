/**
 * Seed idempoten. Data referensi selalu dijalankan; data demo hanya bila SEED_DEMO=true.
 * Dijalankan lewat endpoint DIRECT (DATABASE_URL_UNPOOLED). Tidak memakai ORM.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { Client } from "pg";

config({ path: ".env.local" });
config();

const read = (name: string) => readFileSync(join(process.cwd(), "db/seeds", name), "utf8");

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED;
  if (!url) throw new Error("DATABASE_URL_UNPOOLED belum diisi");
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(read("reference.sql"));
    await client.query(read("payment.sql"));
    console.log("seed: data referensi selesai");

    // Admin login Google: email diambil dari env, bukan dari repo.
    const email = (process.env.ADMIN_GOOGLE_EMAIL ?? "").trim().toLowerCase();
    if (email) {
      await client.query(
        `INSERT INTO admins (email, name, password_hash)
         VALUES ($1, $2, 'google-login-only')
         ON CONFLICT (lower(email)) DO NOTHING`,
        [email, "Admin Teladan Kids"],
      );
      console.log(`seed: admin ${email} siap`);
    } else {
      console.warn("seed: ADMIN_GOOGLE_EMAIL kosong, tidak ada admin yang dibuat");
    }

    if (process.env.SEED_DEMO === "true") {
      if (process.env.VERCEL_ENV === "production" && process.env.ALLOW_DEMO_IN_PROD !== "yes") {
        throw new Error("SEED_DEMO tidak boleh dijalankan di produksi");
      }
      await client.query(read("demo.sql"));
      console.log("seed: data demo selesai");
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
