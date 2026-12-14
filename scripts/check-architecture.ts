/**
 * Gagal bila ada SQL / driver DB di luar data layer, atau ORM terpasang.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SCAN = ["app", "components", "lib", "server"];
const errors: string[] = [];

function walk(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}

const SQL_RE = /\b(SELECT\s[\s\S]{0,80}?\sFROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b/;

for (const d of SCAN) {
  let files: string[] = [];
  try {
    files = walk(join(ROOT, d));
  } catch {
    continue;
  }
  for (const file of files) {
    const rel = relative(ROOT, file);
    const src = readFileSync(file, "utf8");
    const inQueries = rel.startsWith("server/queries/");
    const inDb = rel.startsWith("server/db/");
    if (/from\s+["']@neondatabase\/serverless["']/.test(src) && !inDb) {
      errors.push(`${rel}: import @neondatabase/serverless hanya boleh di server/db/**`);
    }
    if (/drizzle-orm|@prisma\/client|from\s+["']kysely["']|typeorm/.test(src)) {
      errors.push(`${rel}: ORM dilarang`);
    }
    if (!inQueries && SQL_RE.test(src)) {
      errors.push(`${rel}: SQL mentah hanya boleh di server/queries/{model}.ts`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("check:arch OK");
