# TRD — Technical Requirements Document

> **Produk:** White-label Single-Store E-commerce (PT Lentera Sinergi Prima) · **Brand contoh:** Teladan Kids
> **Versi:** 1.3 · **Tanggal:** 14 Desember 2026 (v7: status `paid` + skema Pre-Order)
> **Dokumen terkait:** [prd.md](prd.md) · [erd.md](erd.md) · [CLAUDE.md](CLAUDE.md) · [AGENTS.md](AGENTS.md)

Dokumen ini adalah **kontrak teknis**. Aturan bertanda **WAJIB** tidak boleh dilanggar tanpa persetujuan tertulis pemilik produk.

---

## 1. Aturan teknis wajib (a–l)

| # | Aturan | Ringkasan penerapan | Bagian |
|---|--------|--------------------|--------|
| **a** | **Bukan SPA.** HTML/JSX prototipe hanya referensi. | Semua halaman dibangun ulang di Next.js dengan render server. Dilarang membangun toko sebagai client-side router (React Router, hash routing) atau menyalin kode prototipe. | §3, §9 |
| **b** | **Next.js App Router, SSR/ISR/streaming**, dioptimalkan untuk kecepatan & SEO. | Metadata API, `sitemap.ts`, `robots.ts`, JSON-LD `Product`, OG image dinamis, `next/image`, Suspense streaming. | §9 |
| **c** | **Deploy di Vercel.** | 1 project Vercel per toko; Fluid compute (Node.js) sebagai runtime default; Vercel Cron untuk job terjadwal. | §3, §20, §21 |
| **d** | **Semua gambar & file di Vercel Blob.** | Tidak ada gambar di repo/DB (selain URL). Unggah klien langsung ke Blob dengan token terbatas. | §11 |
| **e** | **Neon serverless Postgres via `@neondatabase/serverless`**, diakses lewat **Next API route handler** dengan **raw SQL**. Setiap model punya contoh `src/app/api/{model}/route.ts`. **Raw query tidak pernah ditulis di dalam komponen**; semuanya di data layer terpisah `src/server/queries/{model}.ts`. | Kode UI → (API / loader) → service → queries → Neon. Dijaga oleh ESLint + skrip CI. | §5, §6, §7 |
| **f** | **Arsitektur modern & komponen dapat dipakai ulang.** | Design system gaya shadcn/ui + Tailwind; tema dari `store_settings` via CSS variables. | §4, §10 |
| **g** | **Drizzle HANYA untuk migrasi dan seed idempoten — bukan ORM, sedikit pun tidak.** | Migrasi SQL-first dijalankan `drizzle-kit migrate`; seed berupa SQL idempoten. Paket `drizzle-orm` **dilarang diimpor** di mana pun. | §8 |
| **h** | **Dependensi:** PDF, XLSX, dnd-kit, Recharts, Tiptap. | `@react-pdf/renderer`, `exceljs`, `@dnd-kit/*`, `recharts`, `@tiptap/*`. | §23 |
| **i** | **Trafik tinggi tetapi nyaman & mulus.** | ISR + tag revalidation, Upstash Redis cache, rate limiting, reservasi stok atomik, idempotency key, QStash opsional, indeks DB, connection pooling, optimistic UI. | §15, §16 |
| **j** | **Midtrans Core API utama, fallback Snap popup.** | Webhook dengan verifikasi signature SHA-512, idempoten, pemetaan status. | §12 |
| **k** | **Upstash Redis** | Daftar penggunaan lengkap. | §16 |
| **l** | **Auth:** Auth.js Google untuk customer; admin & affiliate diusulkan di bagian ini. | Admin: email+password argon2id + TOTP. Affiliate: login Google yang sama dengan customer + persetujuan admin. | §17 |

Aturan turunan: UI **Bahasa Indonesia**; PK `bigserial`; **tanpa enum/CHECK** di DB ([erd.md](erd.md)); semua uang `bigint` rupiah; semua input divalidasi **zod**.

---

## 2. Stack & versi

| Lapisan | Pilihan | Catatan |
|---------|---------|---------|
| Framework | **Next.js 16.x** (App Router, React 19, Turbopack) | Per 6 Des 2026 stabil terbaru 16.5.0. **Pin ke versi patch terbaru** — rilis keamanan terjadwal 15 Des 2026 pada jalur 16.5.x. Middleware bernama `proxy.ts` di Next 16. |
| Bahasa | TypeScript (strict) | `noUncheckedIndexedAccess` aktif |
| UI | Tailwind CSS v4 + komponen gaya shadcn/ui (Radix) | Dimiliki di repo (`src/components/ui`) |
| DB | **Neon Postgres** (region `ap-southeast-1` Singapura) | Endpoint pooled (`-pooler`) untuk runtime, endpoint direct untuk migrasi |
| Driver | `@neondatabase/serverless` | HTTP `neon()` untuk query tunggal; `Pool` WebSocket untuk transaksi |
| Migrasi | `drizzle-kit` (hanya CLI `generate --custom` & `migrate`) | SQL murni |
| Cache/limit | **Upstash Redis** (`@upstash/redis`, `@upstash/ratelimit`), QStash opsional | Region Singapura |
| File | **Vercel Blob** (`@vercel/blob`) | |
| Auth | `next-auth@5.0.0-beta.32` (Auth.js, Google provider, JWT session) | Lihat catatan pemeliharaan §17.1 |
| Pembayaran | Midtrans Core API + Snap | |
| Ongkir | **Biteship** di balik provider adapter | §13 |
| Validasi | `zod` | Skema dibagi klien-server |
| Data klien | TanStack Query (hanya untuk area interaktif: keranjang, admin) | Halaman publik tidak bergantung pada fetch klien |
| Grafik / PDF / XLSX / DnD / Rich text | `recharts` · `@react-pdf/renderer` · `exceljs` · `@dnd-kit/core` + `@dnd-kit/sortable` · `@tiptap/react` + `@tiptap/starter-kit` | §23 |
| Observabilitas | Vercel Observability + Speed Insights, Sentry, `@vercel/otel` | §19 |
| Test | Vitest, Playwright, k6 (beban) | §20 |
| Paket manajer | pnpm | Node.js 22 LTS |

---

## 3. Arsitektur tingkat tinggi

```mermaid
flowchart LR
  subgraph Client[Browser HP/Desktop]
    RSC[HTML dari server + island klien]
  end
  subgraph Vercel[Vercel - 1 project per toko]
    CDN[CDN + ISR cache]
    RSCs[Server Components + loaders]
    API[Route Handlers /api/*]
    SVC[Services]
    Q[Queries - raw SQL]
    CRON[Vercel Cron]
  end
  Client --> CDN --> RSCs
  Client -->|fetch / sendBeacon| API
  RSCs --> SVC
  API --> SVC --> Q
  Q --> NEON[(Neon Postgres - pooled)]
  SVC --> REDIS[(Upstash Redis)]
  SVC --> MID[Midtrans]
  SVC --> BS[Biteship]
  API --> BLOB[(Vercel Blob)]
  MID -- webhook --> API
  BS -- webhook --> API
  CRON --> API
```

Prinsip: **halaman publik dirender di server dan di-cache (ISR/CDN)**; hanya bagian yang personal (jumlah keranjang, menu akun) berupa island klien atau di-stream di balik `<Suspense>`. Mutasi dan data personal lewat route handler/Server Action → service → queries.

---

## 4. Struktur folder

```
.
├─ CLAUDE.md  AGENTS.md  README.md
├─ docs/                     # prd.md erd.md trd.md
├─ db/
│  ├─ migrations/            # 0000_init.sql ... (SQL murni + meta/_journal.json dari drizzle-kit)
│  └─ seeds/                 # reference.sql (Bagian A), demo.sql (Bagian B)
├─ scripts/
│  ├─ seed.ts                # menjalankan db/seeds/*.sql lewat @neondatabase/serverless (tanpa drizzle-orm)
│  ├─ provision-store.ts     # bantu provisioning toko baru
│  └─ check-architecture.ts  # gagal bila ada SQL/driver di luar data layer
├─ drizzle.config.ts         # dialect postgresql, out: ./db/migrations
├─ src/
│  ├─ app/
│  │  ├─ (public)/           # beranda, /produk, /produk/[slug], /kategori/[slug], /keranjang, /checkout, /pesanan/[orderNumber], /cek-pesanan
│  │  ├─ (customer)/akun/    # /akun, /akun/pesanan, /akun/pesanan/[orderNumber], /akun/alamat
│  │  ├─ affiliate/          # /affiliate, /affiliate/komisi, /affiliate/materi, /affiliate/pencairan
│  │  ├─ admin/              # (auth)/login, (panel)/dashboard, pesanan, produk, voucher, banner, laporan, affiliate, pengaturan
│  │  ├─ api/
│  │  │  ├─ products/route.ts            ├─ products/[id]/route.ts
│  │  │  ├─ categories/route.ts          ├─ banners/route.ts
│  │  │  ├─ vouchers/route.ts            ├─ vouchers/validate/route.ts
│  │  │  ├─ carts/route.ts               ├─ orders/route.ts
│  │  │  ├─ payments/route.ts            ├─ payments/midtrans/notification/route.ts
│  │  │  ├─ shipments/route.ts           ├─ shipments/biteship/webhook/route.ts
│  │  │  ├─ shipping/rates/route.ts      ├─ shipping-areas/route.ts
│  │  │  ├─ reviews/route.ts             ├─ addresses/route.ts
│  │  │  ├─ affiliates/route.ts          ├─ affiliate-clicks/route.ts
│  │  │  ├─ promo-materials/route.ts     ├─ settings/route.ts
│  │  │  ├─ reports/sales/route.ts       ├─ uploads/route.ts
│  │  │  └─ cron/expire-orders/route.ts  └─ health/route.ts
│  │  ├─ sitemap.ts  robots.ts  manifest.ts  not-found.tsx  error.tsx  layout.tsx
│  ├─ components/
│  │  ├─ ui/                 # primitif shadcn-style: Button, Input, Sheet, Dialog, Tabs, Badge, Skeleton ...
│  │  ├─ shop/               # ProductCard, VariantPicker, CartDrawer, PriceTag, VoucherChip, OrderTimeline ...
│  │  ├─ admin/              # DataTable, StatCard, SalesChart (Recharts), SortableList (dnd-kit), RichTextEditor (Tiptap)
│  │  └─ affiliate/
│  ├─ server/                # SERVER-ONLY (import 'server-only')
│  │  ├─ db/                 # client.ts (neon + Pool), tx.ts, map.ts
│  │  ├─ queries/            # {model}.ts  <-- SATU-SATUNYA tempat raw SQL
│  │  ├─ services/           # checkout.service.ts, payment.service.ts, commission.service.ts, report.service.ts ...
│  │  ├─ loaders/            # fungsi 'use cache' untuk Server Components (memanggil queries/services)
│  │  ├─ integrations/       # midtrans/, shipping/ (provider adapter + biteship.ts), blob.ts, redis.ts
│  │  ├─ auth/               # auth.ts (Auth.js), admin-session.ts, require.ts
│  │  └─ validators/         # {model}.schema.ts (zod)
│  ├─ lib/                   # money.ts, format.ts, slug.ts, theme.ts (turunan warna), seo.ts, errors.ts
│  └─ proxy.ts               # header keamanan ringan; TIDAK menyentuh DB
├─ tests/                    # unit/ integration/ e2e/
└─ .github/workflows/        # ci.yml, deploy-migrate.yml
```

---

## 5. Aturan layer (dijaga mesin)

```
Komponen UI ──(fetch /api atau Server Action)──▶ Route Handler ──▶ validator (zod)
Server Component ──▶ loader ('use cache')                           │
                              └──────────────▶ service ◀────────────┘
                                                  └──▶ queries/{model}.ts ──▶ db/client ──▶ Neon
```

| Layer | Boleh | Dilarang |
|-------|-------|----------|
| `components/**`, `app/**/page.tsx`, `layout.tsx` | JSX, memanggil loader/service/`fetch('/api/...')` | **Raw SQL, import `@neondatabase/serverless`, import `server/queries/**` langsung** |
| `app/api/**/route.ts` | Parse + validasi (zod), autentikasi/otorisasi, memanggil **service**, memetakan respons & status HTTP, `revalidateTag` | SQL, logika bisnis berat |
| `server/services/**` | Logika bisnis, orkestrasi transaksi, memanggil queries & integrasi | JSX, akses `Request`/`Response` |
| `server/queries/{model}.ts` | **Raw SQL berparameter**, mapping baris → tipe domain | Logika bisnis, memanggil API eksternal |
| `server/db/**` | Konfigurasi driver Neon, helper transaksi | — |

**Enforcement (CI gagal bila dilanggar):**
1. ESLint `no-restricted-imports`: `@neondatabase/serverless` hanya boleh di `src/server/db/**`; `drizzle-orm` dan `drizzle-orm/*` dilarang di seluruh repo (hanya `drizzle-kit` sebagai devDependency); `server/queries/**` hanya boleh diimpor dari `server/services/**`, `server/loaders/**`, dan `tests/**`.
2. `scripts/check-architecture.ts`: memindai `src/app/**` dan `src/components/**` untuk pola `SELECT|INSERT|UPDATE|DELETE ... FROM|INTO` dan `sql\``; gagal bila ditemukan.
3. `import 'server-only'` pada semua modul `src/server/**` agar tidak ikut bundle klien.

---

## 6. Data layer: Neon + raw SQL

### 6.1 Klien & executor

Dua jalur koneksi, satu antarmuka `Db` agar fungsi query yang sama berjalan di luar maupun di dalam transaksi:

```ts
// src/server/db/client.ts
import 'server-only';
import { neon, Pool, type PoolClient } from '@neondatabase/serverless';

export type Row = Record<string, unknown>;
export interface Db {
  query<T extends Row = Row>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

// 1) HTTP: satu query, tanpa koneksi persisten (cocok untuk baca di Server Component / route handler)
const sql = neon(process.env.DATABASE_URL!); // endpoint POOLED (-pooler)
export const db: Db = {
  async query<T extends Row>(text: string, params: unknown[] = []) {
    const rows = (await sql.query(text, params)) as T[];
    return { rows };
  },
};

// 2) WebSocket Pool: hanya untuk transaksi interaktif (checkout, webhook pembayaran, payout)
let pool: Pool | undefined;
const getPool = () => (pool ??= new Pool({ connectionString: process.env.DATABASE_URL!, max: 5 }));

export async function withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
  const client: PoolClient = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn({ query: async (t, p) => ({ rows: (await client.query(t, p)).rows }) });
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
```

Catatan penting:
- **Endpoint pooled (PgBouncer, transaction mode):** jangan memakai `SET` sesi, advisory lock sesi, atau prepared statement bernama. `SELECT ... FOR UPDATE` di dalam transaksi aman.
- **Jangan memanggil API eksternal (Midtrans, Biteship) di dalam transaksi.** Commit dulu, panggil API, lalu catat hasilnya.
- **`bigint` kembali sebagai `string`.** Semua modul query memetakan ke `number` lewat helper (aman karena id & rupiah < 2^53). Hitungan memakai `count(*)::int`.

```ts
// src/server/db/map.ts
export const n = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));
export const nn = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
export const iso = (v: unknown): string | null => (v ? new Date(v as string).toISOString() : null);
```

### 6.2 Contoh modul query (parameterized, tanpa konkatenasi input)

```ts
// src/server/queries/products.ts
import 'server-only';
import { db, type Db } from '@/server/db/client';
import { n, nn } from '@/server/db/map';

export type ProductListItem = {
  id: number; slug: string; name: string; basePrice: number; compareAtPrice: number | null;
  imageUrl: string | null; ratingAvg: number; reviewCount: number; soldCount: number; stockAvailable: number;
};
export type ProductListFilter = {
  categorySlug?: string; q?: string; minPrice?: number; maxPrice?: number; inStock?: boolean;
  sort: 'terbaru' | 'terlaris' | 'termurah' | 'termahal'; limit: number; offset: number;
};

// Whitelist ORDER BY: nilai dari klien TIDAK PERNAH disisipkan ke SQL, hanya dipetakan ke string konstan.
const ORDER_BY = {
  terbaru:  'p.created_at DESC, p.id DESC',
  terlaris: 'p.sold_count DESC, p.id DESC',
  termurah: 'p.base_price ASC, p.id ASC',
  termahal: 'p.base_price DESC, p.id DESC',
} as const;

export async function listActiveProducts(f: ProductListFilter, exec: Db = db) {
  const params: unknown[] = [];
  const where = [`p.status = 'active'`, 'p.deleted_at IS NULL'];
  const add = (v: unknown) => (params.push(v), `$${params.length}`);

  if (f.categorySlug) where.push(`c.slug = ${add(f.categorySlug)}`);
  if (f.q) where.push(`p.search_text LIKE '%' || ${add(f.q)} || '%'`);   // f.q sudah dinormalisasi (huruf kecil, tanpa tanda baca)
  if (f.minPrice != null) where.push(`p.base_price >= ${add(f.minPrice)}`);
  if (f.maxPrice != null) where.push(`p.base_price <= ${add(f.maxPrice)}`);

  if (f.inStock) where.push(`EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active
                                      AND v.deleted_at IS NULL AND v.stock_on_hand - v.stock_reserved > 0)`);

  // Subquery dalam: filter + urut + LIMIT memakai indeks parsial (erd.md §5). Subquery luar hanya melengkapi
  // gambar & stok untuk (limit+1) baris, bukan seluruh katalog.
  const orderBy = ORDER_BY[f.sort];
  const text = `
    SELECT p.id, p.slug, p.name, p.base_price, p.compare_at_price, p.rating_avg, p.review_count, p.sold_count,
           (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1) AS image_url,
           (SELECT COALESCE(SUM(v.stock_on_hand - v.stock_reserved), 0)::int
              FROM product_variants v WHERE v.product_id = p.id AND v.is_active AND v.deleted_at IS NULL) AS available
      FROM (
        SELECT p.id, p.slug, p.name, p.base_price, p.compare_at_price, p.rating_avg, p.review_count, p.sold_count, p.created_at
          FROM products p
          JOIN categories c ON c.id = p.category_id
         WHERE ${where.join(' AND ')}
         ORDER BY ${orderBy}
         LIMIT ${add(f.limit + 1)} OFFSET ${add(f.offset)}
      ) p
     ORDER BY ${orderBy}`;

  const { rows } = await exec.query(text, params);
  const items: ProductListItem[] = rows.slice(0, f.limit).map((r) => ({
    id: n(r.id), slug: String(r.slug), name: String(r.name), basePrice: n(r.base_price),
    compareAtPrice: nn(r.compare_at_price), imageUrl: (r.image_url as string) ?? null,
    ratingAvg: Number(r.rating_avg), reviewCount: n(r.review_count), soldCount: n(r.sold_count),
    stockAvailable: n(r.available),
  }));
  return { items, hasMore: rows.length > f.limit };
}

export async function findProductBySlug(slug: string, exec: Db = db) {
  const { rows } = await exec.query(
    `SELECT id, category_id, name, slug, short_description, description_html, base_price, compare_at_price,
            weight_gram, rating_avg, review_count, sold_count, seo_title, seo_description, updated_at
       FROM products WHERE slug = $1 AND status = 'active' AND deleted_at IS NULL`, [slug]);
  return rows[0] ?? null;
}

export async function insertProduct(input: { categoryId: number; name: string; slug: string; basePrice: number; /* ... */ }, exec: Db = db) {
  const { rows } = await exec.query(
    `INSERT INTO products (category_id, name, slug, base_price) VALUES ($1, $2, $3, $4) RETURNING id`,
    [input.categoryId, input.name, input.slug, input.basePrice]);
  return n(rows[0]!.id);
}
```

Aturan modul query: fungsi **murni data** (tidak ada `if` bisnis); parameter posisi `$1…`; **tidak ada** interpolasi string dari input pengguna selain **whitelist konstan** (kolom sort, arah); menerima `exec: Db` opsional agar bisa dipakai di dalam transaksi; mengembalikan tipe domain (bukan baris mentah) untuk data yang dipakai UI.

### 6.3 Contoh route handler per model

```ts
// src/app/api/products/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { productListQuery, productCreateBody } from '@/server/validators/products.schema';
import { productService } from '@/server/services/product.service';
import { requireAdmin } from '@/server/auth/require';
import { problem } from '@/lib/errors';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const parsed = productListQuery.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return problem(400, 'VALIDATION_ERROR', parsed.error.flatten());
  const data = await productService.list(parsed.data);
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },   // di-cache CDN Vercel
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);                 // melempar 401/403 bila gagal
  const parsed = productCreateBody.safeParse(await req.json());
  if (!parsed.success) return problem(400, 'VALIDATION_ERROR', parsed.error.flatten());
  const created = await productService.create(parsed.data, admin.id);   // service -> queries
  revalidateTag('products', 'max');                      // Next 16: argumen kedua = profil cache
  return NextResponse.json(created, { status: 201 });
}
```

```ts
// src/server/validators/products.schema.ts
import { z } from 'zod';
export const productListQuery = z.object({
  kategori: z.string().max(120).optional(),
  q: z.string().trim().max(80).optional(),
  urut: z.enum(['terbaru', 'terlaris', 'termurah', 'termahal']).default('terbaru'),
  hargaMin: z.coerce.number().int().min(0).optional(),
  hargaMaks: z.coerce.number().int().min(0).optional(),
  tersedia: z.coerce.boolean().optional(),
  halaman: z.coerce.number().int().min(1).max(200).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});
export const productCreateBody = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(3).max(200),
  basePrice: z.number().int().min(1000),
  descriptionHtml: z.string().max(50_000).optional(),          // disanitasi di service sebelum disimpan
  variants: z.array(z.object({ color: z.string().max(40), size: z.string().max(20), sku: z.string().max(60), stock: z.number().int().min(0) })).min(1),
});
```

### 6.4 Transaksi checkout (dekremen stok / reservasi atomik)

```ts
// src/server/services/checkout.service.ts
import 'server-only';
import { withTransaction } from '@/server/db/client';
import { orders } from '@/server/queries/orders';
import { variants } from '@/server/queries/variants';
import { products } from '@/server/queries/products';
import { vouchers } from '@/server/queries/vouchers';
import { AppError } from '@/lib/errors';

export async function createOrder(input: ValidatedCheckout, ctx: { customerId?: number; affiliateId?: number; clickId?: number }) {
  // 0) Di luar transaksi: harga & ongkir dihitung ulang dari DB/Redis (tidak percaya klien)
  const priced = await priceCart(input);                 // subtotal, item snapshot, ongkir tervalidasi (§13)

  return withTransaction(async (tx) => {
    // 1) Nomor pesanan dari sequence
    const orderNumber = await orders.nextOrderNumber(tx);

    // 2) Reservasi stok ATOMIK per varian (urut id -> mencegah deadlock antar transaksi)
    //    Pre-Order (§6.6): item PO TIDAK menyentuh stok; yang dijaga adalah jendela PO + kuota (UPDATE atomik di products)
    if (priced.items.some((i) => i.saleType === 'preorder') && priced.items.some((i) => i.saleType === 'ready'))
      throw new AppError(422, 'MIXED_SALE_TYPE', 'Pre-Order dan Ready Stock tidak bisa dibayar bersamaan');
    for (const it of [...priced.items].sort((a, b) => a.variantId - b.variantId)) {
      if (it.saleType === 'preorder') {
        const ok = await products.reservePoQuota(tx, it.productId, it.quantity);   // UPDATE ... WHERE po_close_at > now() AND kuota cukup RETURNING
        if (!ok) throw new AppError(409, 'PO_CLOSED_OR_FULL', `PO ${it.productName} sudah ditutup atau kuota tidak mencukupi`);
        continue;
      }
      const ok = await variants.reserveStock(tx, it.variantId, it.quantity);   // UPDATE ... WHERE on_hand - reserved >= $qty RETURNING
      if (!ok) throw new AppError(409, 'OUT_OF_STOCK', `Stok ${it.productName} (${it.variantLabel}) tidak mencukupi`);
    }

    // 3) Voucher: klaim kuota secara kondisional (quota_used < quota_total) + cek limit per customer
    let voucher = null;
    if (priced.voucherCode) {
      voucher = await vouchers.claim(tx, priced.voucherCode, { subtotal: priced.subtotal, customerId: ctx.customerId });
      if (!voucher) throw new AppError(422, 'VOUCHER_INVALID', 'Voucher tidak dapat dipakai');
    }

    // 4) Tulis order + item + riwayat + mutasi stok (semua atau tidak sama sekali)
    const orderId = await orders.insert(tx, { orderNumber, ...priced, voucher, ...ctx });
    await orders.insertItems(tx, orderId, priced.items);
    await orders.insertStatusHistory(tx, orderId, { from: null, to: 'unpaid', actorType: 'system' });
    await variants.insertReserveMovements(tx, orderId, priced.items.filter((i) => i.saleType === 'ready'));   // item PO tanpa mutasi stok
    if (voucher) await vouchers.insertUsage(tx, voucher.id, orderId, ctx.customerId, priced.discountTotal + priced.shippingDiscount);

    return { orderId, orderNumber, grandTotal: priced.grandTotal, expiresAt: priced.expiresAt };
  });
  // 5) SETELAH commit: panggil Midtrans (payment.service.charge) — bukan di dalam transaksi
}
```

```ts
// src/server/queries/variants.ts (cuplikan)
export async function reserveStock(tx: Db, variantId: number, qty: number): Promise<boolean> {
  const { rows } = await tx.query(
    `UPDATE product_variants
        SET stock_reserved = stock_reserved + $2
      WHERE id = $1 AND is_active AND deleted_at IS NULL
        AND stock_on_hand - stock_reserved >= $2
      RETURNING id`, [variantId, qty]);
  return rows.length === 1;   // 0 baris = stok tidak cukup; tidak ada race condition karena UPDATE atomik
}
```

Setelah pembayaran sukses (di transaksi webhook): status `unpaid → paid` (+`paid_at`), `stock_on_hand -= qty, stock_reserved -= qty` + movement `sale` (hanya item `ready`). Setelah kedaluwarsa/batal sebelum bayar: `stock_reserved -= qty` + movement `release` (item PO: `po_ordered_count -= qty`). Batal setelah bayar (refund): movement `return` (item PO: `po_ordered_count -= qty`). Semua idempoten karena dijaga status order (`WHERE status = 'unpaid'` untuk bayar/kedaluwarsa).

### 6.5 Pagination & pencarian
- Daftar produk: `OFFSET` cukup untuk katalog < 5.000 produk dan halaman dibatasi ≤ 200; gunakan **keyset** (`WHERE (sold_count, id) < ($1, $2)`) bila katalog tumbuh.
- Pencarian memakai kolom `products.search_text` + trigram GIN (`pg_trgm`) — normalisasi kueri di `lib/slug.ts#normalizeSearch` (huruf kecil, hapus tanda baca).
- Pesanan customer: keyset `(created_at, id)` dengan indeks `idx_orders_customer_status`.

---

### 6.6 Skema Pre-Order (PO): aturan teknis

Kolom (lihat [erd.md](erd.md)): `products.sale_type` (`ready`/`preorder`), `po_close_at`, `po_est_ship_date`, `po_production_days`, `po_quota`, `po_ordered_count`; snapshot `order_items.sale_type/po_close_at/po_est_ship_date`; `orders.has_preorder`, `orders.po_est_ship_date`, `orders.packing_at`.

1. **Buka/tutup dihitung, bukan disimpan.** `isPoOpen(p) = p.sale_type = 'preorder' && p.po_close_at > now() && (p.po_quota == null || p.po_ordered_count < p.po_quota)`. Tidak ada cron penutup. Untuk halaman ISR, hitung di server saat render lalu **revalidate di `po_close_at`** (`revalidateTag('product:{id}')` dijadwalkan lewat QStash `notBefore` atau cron 5 menit) dan hitung mundur di klien; **keputusan akhir selalu di server saat checkout**.
2. **Reservasi kuota atomik** (`products.reservePoQuota`, di transaksi checkout; pola SQL di erd.md §6): `UPDATE products SET po_ordered_count = po_ordered_count + $qty WHERE id = $1 AND sale_type = 'preorder' AND po_close_at > now() AND (po_quota IS NULL OR po_ordered_count + $qty <= po_quota) RETURNING ...`. Mengunci baris produk berurutan menurut `id` untuk menghindari deadlock bila keranjang berisi beberapa produk PO.
3. **Tanpa stok:** varian PO punya `stock_on_hand = 0`; tidak ada `reserve/sale` movement. Validasi form admin: untuk `preorder`, stok diabaikan.
4. **Tidak campur ready + PO:** divalidasi di tiga tempat: `PUT /api/carts` (tolak `409 MIXED_SALE_TYPE` dengan pesan yang dapat ditampilkan), `POST /api/shipping/rates` (opsional), dan `createOrder` (penjaga akhir). Karena itu `orders.has_preorder` boolean cukup.
5. **Snapshot:** `priceCart` menyalin `sale_type`, `po_close_at`, `po_est_ship_date` ke item; `orders.po_est_ship_date` = nilai terlambat antar-item; tidak ikut berubah bila admin mengedit jadwal produk.
6. **Pembayaran & status:** bayar penuh lewat Midtrans seperti biasa; webhook mengubah `unpaid → paid` dan mencatat riwayat. Pesanan PO **tetap `paid`** sampai produksi dimulai. Tombol admin `paid → packing` untuk pesanan PO ditolak server (`409 PO_NOT_CLOSED`) bila masih ada item dengan `products.po_close_at > now()`.
7. **Refund customer:** `POST /api/orders/{no}/refunds` untuk pesanan `has_preorder` hanya diterima bila `status = 'paid'` dan semua item PO masih `po_close_at > now()` (baca dari `products`, sehingga penutupan lebih awal oleh admin langsung berlaku); selain itu `409 PO_REFUND_LOCKED` (admin tetap bisa membatalkan manual).
8. **Kuota dikembalikan** pada pesanan `cancelled` (kedaluwarsa, batal, refund): `UPDATE products SET po_ordered_count = GREATEST(po_ordered_count - $qty, 0)` di transaksi yang sama dengan perubahan status (idempoten karena dijaga status).
9. **Rekap & produksi:** query rekap per varian di erd.md §6 (indeks `idx_order_items_po`). `POST /api/admin/preorders/{productId}/start-production` (hanya bila PO ditutup) memindahkan semua pesanan `paid` produk itu menjadi `packing` dalam satu transaksi (set `packing_at`, tulis riwayat per pesanan) dan mengembalikan jumlah pesanan.
10. **Revalidasi cache:** perubahan jadwal/kuota/penutupan memanggil `revalidateTag('product:{id}')` dan `revalidateTag('home')` (strip PO di beranda).

## 7. Katalog endpoint API per model

Konvensi: JSON; galat memakai format `{ error: { code, message, details? } }` (RFC 9457-style); otorisasi **A** = admin, **C** = customer login, **F** = affiliate aktif, **P** = publik; semua mutasi `A/C/F` memeriksa `Origin` yang sama.

| Model | Method & path | Auth | Fungsi |
|-------|---------------|------|--------|
| **settings** | `GET /api/settings` | P | Pengaturan publik toko (nama, logo, warna, vibe, WA, kurir/metode aktif) |
| | `PUT /api/settings` | A | Simpan pengaturan; `revalidateTag('settings')` |
| **categories** | `GET /api/categories` | P | Daftar kategori aktif |
| | `POST` · `PATCH /api/categories/[id]` · `DELETE /api/categories/[id]` | A | CRUD (soft delete) |
| **products** | `GET /api/products` | P | Daftar + filter/urut/cari |
| | `GET /api/products/[id]` | P/A | Detail (admin: semua status) |
| | `POST /api/products` · `PATCH /api/products/[id]` · `DELETE /api/products/[id]` | A | CRUD, sanitasi Tiptap HTML; field PO: `saleType`, `poCloseAt`, `poEstShipDate`, `poProductionDays`, `poQuota` (zod: untuk `preorder` wajib `poCloseAt` dan `poEstShipDate` ≥ tanggal tutup) |
| | `GET /api/admin/preorders` · `GET /api/admin/preorders/[productId]/recap` | A | Daftar produk PO + status buka/tutup + kuota; rekap produksi per varian (pesanan `paid`+) |
| | `POST /api/admin/preorders/[productId]/close` · `POST /api/admin/preorders/[productId]/start-production` | A | Tutup PO sekarang (`po_close_at = now()`); mulai produksi (`paid → packing` massal, hanya setelah ditutup) |
| | `PUT /api/products/[id]/images/order` | A | Simpan urutan gambar (dnd-kit) |
| | `PATCH /api/products/[id]/variants/[variantId]/stock` | A | Penyesuaian stok + `inventory_movements` |
| **banners** | `GET /api/banners` | P | Banner aktif sesuai jadwal |
| | `POST` · `PATCH /api/banners/[id]` · `DELETE` · `PUT /api/banners/order` | A | CRUD + urutan |
| **vouchers** | `GET /api/vouchers` | P/A | Publik: voucher `is_public` aktif; admin: semua |
| | `POST /api/vouchers/validate` | P | Validasi kode terhadap isi keranjang |
| | `POST` · `PATCH /api/vouchers/[id]` · `DELETE` | A | CRUD |
| **carts** | `GET` · `PUT /api/carts` | P/C | Ambil / simpan keranjang (tamu: cookie `tk_cart` + Redis; customer: DB) |
| | `POST /api/carts/merge` | C | Gabung keranjang tamu saat login |
| **shipping-areas** | `GET /api/shipping-areas?q=` | P | Autocomplete wilayah (cache DB + Biteship Maps) |
| **shipping/rates** | `POST /api/shipping/rates` | P | Ongkir otomatis (area tujuan + isi keranjang) → daftar kurir/layanan |
| **addresses** | `GET` · `POST /api/addresses` · `PATCH` · `DELETE /api/addresses/[id]` | C | CRUD buku alamat; `POST /api/addresses/[id]/default` |
| **customers** | `GET` · `PATCH /api/customers/me` | C | Profil: `name`, `phone`, `gender` (`L`/`P`/null), `birth_date` (tanggal/null) |
| **customer bank account** | `GET` · `PUT /api/customers/me/bank-account` | C | Rekening refund (satu per customer, upsert). Respons untuk customer berisi nomor tersamar; nomor penuh hanya untuk pemilik saat mengubah dan untuk admin |
| **refunds** | `POST /api/orders/[orderNumber]/refunds` · `GET /api/refunds/me` | C | Ajukan refund pesanan Dibayar/Dikemas milik sendiri (pesanan Pre-Order hanya sebelum PO ditutup → selain itu `409 PO_REFUND_LOCKED`; wajib punya rekening refund; jika belum → `409 REFUND_ACCOUNT_REQUIRED`); daftar refund sendiri |
| | `GET /api/admin/refunds` · `PATCH /api/admin/refunds/[id]` | A | Daftar refund dengan rekening lengkap; tandai `transferred` (+ `transfer_reference`) atau `rejected` |
| | `GET /api/customers` | A | Daftar customer (baca saja) |
| **orders** | `POST /api/orders` | P/C | Buat pesanan (checkout) — idempotency-key wajib |
| | `GET /api/orders` | C | Pesanan saya (`?status=unpaid|paid|packing|shipped|completed|cancelled`, keyset); admin: tambah `?preorder=1` |
| | `GET /api/orders/[orderNumber]` | C/A | Detail + timeline |
| | `POST /api/orders/lookup` | P | Cek status: nomor pesanan + HP (rate limit ketat) |
| | `POST /api/orders/[orderNumber]/cancel` | C/A | Batalkan (unpaid; admin juga paid/packing) |
| | `POST /api/orders/[orderNumber]/confirm-received` | C | shipped → completed |
| | `PATCH /api/orders/[orderNumber]/status` | A | Ubah status sesuai transisi sah |
| **payments** | `POST /api/payments` | P/C | Charge Core API (`orderNumber`, `method`) → QR/VA/deeplink; gagal → balas `snapToken` |
| | `POST /api/payments/[orderNumber]/snap` | P/C | Buat Snap token (fallback / "metode lain") |
| | `GET /api/payments/[orderNumber]/status` | P/C | Status terkini untuk polling halaman bayar |
| | `POST /api/payments/midtrans/notification` | Signature | Webhook Midtrans |
| **shipments** | `POST /api/shipments` | A | Booking kurir Biteship atau input resi manual |
| | `GET /api/shipments/[orderNumber]` | C/A | Event tracking |
| | `POST /api/shipments/biteship/webhook` | Secret header | Webhook Biteship (status, resi) |
| **reviews** | `GET /api/reviews?productId=` | P | Ulasan produk (published) |
| | `POST /api/reviews` | C | Buat ulasan untuk `orderItemId` |
| | `PATCH /api/reviews/[id]` | A | Sembunyikan / balas |
| **affiliates** | `POST /api/affiliates` | C | Daftar affiliate (status `pending`) |
| | `GET /api/affiliates/me` · `GET /api/affiliates/me/dashboard` · `/commissions` · `/payouts` | F | Dashboard & riwayat |
| | `PATCH /api/affiliates/me` | F | Ubah rekening/HP/slug link |
| | `GET /api/affiliates/slug-available?slug=` | C/F/A | Cek ketersediaan slug link (unik, lowercase) |
| | `GET /api/affiliates/me/links` | F | Daftar link (toko + per produk) beserta statistik klik/order/komisi per link |
| | `POST /api/affiliates/me/payouts` | F | Ajukan pencairan |
| | `GET /api/affiliates` · `PATCH /api/affiliates/[id]` | A | Daftar (slug link, link, klik, penjualan), setujui/tangguhkan, ubah slug |
| | `PUT /api/affiliates/[id]/commission-rule` · `PUT /api/affiliates/commission-rule` | A | Aturan per affiliate / global (persen **atau** nominal) |
| | `PATCH /api/affiliates/payouts/[id]` | A | Tandai dibayar / tolak (+ referensi transfer) |
| **affiliate-clicks** | `POST /api/affiliate-clicks` | P | Catat klik `?ref=` + set cookie (rate limited, dedupe) |
| **promo-materials** | `GET /api/promo-materials` | F/A | Daftar materi |
| | `GET /api/promo-materials/[id]/download` | F | Hitung unduhan → redirect URL Blob |
| | `POST` · `PATCH` · `DELETE /api/promo-materials/[id]` | A | CRUD |
| **reports** | `GET /api/reports/sales?from=&to=&format=json\|xlsx\|pdf` | A | Laporan penjualan + ekspor |
| | `GET /api/reports/dashboard` | A | Ringkasan dashboard |
| **uploads** | `POST /api/uploads` | A/C/F | Token unggah klien ke Vercel Blob (`handleUpload`; tipe & ukuran dibatasi per konteks) |
| **audit-logs** | `GET /api/audit-logs` | A | Jejak audit |
| **cron** | `GET /api/cron/expire-orders` · `/release-commissions` · `/auto-complete` | Cron secret | Job terjadwal |
| **health** | `GET /api/health` | P | Cek DB + Redis ringan |

---

## 8. Migrasi & seed (Drizzle hanya di sini)

**Prinsip:** `drizzle-kit` dipakai sebagai *migration runner* **SQL-first**. Tidak ada `schema.ts` Drizzle, tidak ada `drizzle(...)`, tidak ada `drizzle-orm` di `dependencies`. Bila `drizzle-kit` menuntut properti `schema` pada konfigurasi, arahkan ke file kosong `db/schema.empty.ts` (`export {}`) — tetap bukan ORM.

```ts
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';
export default defineConfig({
  dialect: 'postgresql',
  out: './db/migrations',
  schema: './db/schema.empty.ts',                   // placeholder kosong; skema ditulis di SQL
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },   // endpoint DIRECT untuk DDL
});
```

Alur migrasi:
```bash
pnpm db:new init        # drizzle-kit generate --custom --name=init  -> db/migrations/0000_init.sql (isi dari erd.md)
pnpm db:migrate         # drizzle-kit migrate (idempoten: tercatat di tabel drizzle.__drizzle_migrations)
```
Aturan migrasi:
1. **Maju saja, SQL murni**, satu perubahan logis per file, **tidak pernah mengedit migrasi yang sudah dirilis**.
2. DDL ditulis defensif (`IF NOT EXISTS`) seperti di [erd.md](erd.md); `CREATE INDEX CONCURRENTLY` untuk tabel besar (file migrasi terpisah, di luar transaksi).
3. Pola **expand → migrate → contract** agar deploy tanpa downtime (tambah kolom nullable → isi → baru wajibkan di rilis berikutnya).
4. Larangan di migrasi: tipe `ENUM`, constraint `CHECK`, tipe `uuid` sebagai PK, `ON DELETE CASCADE` pada data transaksi.

Seed idempoten:
```ts
// scripts/seed.ts — menjalankan SQL idempoten; TIDAK memakai drizzle-orm
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { hash } from '@node-rs/argon2';

const sql = neon(process.env.DATABASE_URL_UNPOOLED!);
const run = async (file: string) => { for (const stmt of splitSql(readFileSync(file, 'utf8'))) await sql.query(stmt); };

await run('db/seeds/reference.sql');                                  // Bagian A: selalu (aman diulang)
if (process.env.SEED_DEMO === 'true') await run('db/seeds/demo.sql'); // Bagian B: hanya dev/staging
await sql.query(                                                       // admin awal: hash saat runtime
  `UPDATE admins SET password_hash = $2 WHERE lower(email) = lower($1) AND password_hash LIKE '$argon2id$PLACEHOLDER%'`,
  [process.env.ADMIN_INITIAL_EMAIL, await hash(process.env.ADMIN_INITIAL_PASSWORD!)]);
```
Aturan seed: `INSERT ... ON CONFLICT DO NOTHING` / `NOT EXISTS` dengan kunci natural; bagian referensi **tidak pernah** `UPDATE` data bisnis; data demo dilarang di produksi (`SEED_DEMO` ditolak jika `VERCEL_ENV=production`). Skrip validasi lokal: jalankan skema+seed 2× pada PGlite/Neon branch dan bandingkan hash tabel (lihat [erd.md §9](erd.md)).

---

## 9. Rendering, SEO & kinerja halaman

### 9.1 Strategi render per halaman

| Halaman | Strategi | Catatan |
|---------|----------|---------|
| `/` beranda | **ISR/Cache Components** (`'use cache'`, `cacheTag('banners','products','settings')`, `cacheLife('minutes')`) | Banner hero = LCP → `next/image priority` |
| `/produk`, `/kategori/[slug]` | Server Component + cache per kombinasi filter (tag `products`), hasil di-stream | URL = state (bisa dibagikan, bisa diindeks untuk kategori) |
| `/produk/[slug]` | **ISR**: `generateStaticParams` (top 50 terlaris) + `dynamicParams` untuk sisanya; tag `product:{id}` | Revalidasi on-demand saat admin mengubah produk/stok |
| Stok & harga terbaru di detail | Island klien kecil + `GET /api/products/[id]` (SWR 30 dtk) | Halaman tetap statis |
| `/keranjang`, `/checkout`, `/pesanan/*`, `/akun/*`, `/affiliate/*`, `/admin/*` | **Dinamis**, `noindex`, di-stream dengan `<Suspense>` + skeleton | Data personal |
| `/cek-pesanan` | Statis + form yang memanggil `POST /api/orders/lookup` | |

### 9.2 SEO
- **Metadata API** (`generateMetadata`) per halaman: `title` template `%s | {store_name}`, deskripsi dari `seo_description`/`short_description`, `alternates.canonical`, Open Graph & Twitter card.
- **OG image dinamis** `opengraph-image.tsx` (`ImageResponse`) memakai logo, warna brand, dan foto produk.
- **JSON-LD** (disisipkan dari Server Component, `<` di-escape menjadi `\u003c`): `Product` (`name`, `image[]`, `description`, `sku`, `brand`, `offers{price, priceCurrency:'IDR', availability, url}`, `aggregateRating`, `review[]`), `BreadcrumbList`, `Organization`, `WebSite` + `SearchAction`.
- `app/sitemap.ts` (produk aktif, kategori, halaman statis; `generateSitemaps` bila > 50.000 URL) dan `app/robots.ts` (`Disallow: /admin /api /akun /keranjang /checkout /affiliate /pesanan`; sertakan URL sitemap).
- URL bersih berbahasa Indonesia (`/produk/kaos-anak-saad-sang-pemberani`), `<html lang="id">`, heading semantik, `alt` gambar dari `product_images.alt_text`, halaman filter kombinasi `noindex,follow`.

### 9.3 Kinerja
- **`next/image`** untuk semua gambar Blob (`images.remotePatterns` ke `*.public.blob.vercel-storage.com`), `sizes` benar, format AVIF/WebP, `priority` hanya pada gambar LCP, `placeholder="blur"` memakai blurDataURL kecil.
- **Streaming**: shell halaman segera; bagian lambat (ulasan, rekomendasi, stok live) di `<Suspense>`.
- **Bundle**: Server Component default; `'use client'` hanya pada island (varian, keranjang, form); Recharts/Tiptap/dnd-kit/react-pdf **hanya** di rute admin lewat `next/dynamic` — tidak pernah masuk bundle publik.
- **Font**: `next/font` (Nunito, Inter, Playfair Display, Poppins) dengan `display: 'swap'`, subset `latin`; hanya font aktif yang terunduh.
- **Prefetch**: `<Link>` bawaan; `prefetch="navigation"` untuk tautan berat.
- **Optimistic UI**: tambah ke keranjang, ubah jumlah, hapus alamat, tandai alamat utama, simpan urutan drag & drop memakai `useOptimistic` / TanStack Query `onMutate` dengan rollback bila galat.
- **Budget**: lihat §24.

---

## 10. Design system, komponen, dan theming

### 10.1 Prinsip
- Komponen **primitif** (`components/ui`, gaya shadcn/ui di atas Radix + Tailwind v4 + `class-variance-authority`) tidak mengenal bisnis; komponen **domain** (`components/shop|admin|affiliate`) menyusun primitif. Satu komponen, satu tanggung jawab; props bertipe; tanpa gaya hard-coded warna/radius — **selalu token**.
- Pola yang dipakai ulang: `DataTable` (tabel di desktop, kartu di HP), `FormField` + zod resolver, `StatusBadge`, `MoneyText`, `EmptyState`, `Sheet` (bottom sheet di HP / dialog di desktop), `Timeline`, `SortableList` (dnd-kit), `RichTextEditor` (Tiptap), `ChartCard` (Recharts).

### 10.2 Theming via CSS variables dari `store_settings`
Root layout (Server Component, di-cache dengan tag `settings`) membuat blok `<style>` — **tanpa rebuild/deploy** saat admin mengubah tema:

```tsx
// src/app/layout.tsx (inti)
const s = await getStoreSettings();                       // loader 'use cache' + cacheTag('settings')
const t = deriveTheme(s);                                 // lib/theme.ts: warna turunan + kontras WCAG
return (
  <html lang="id" data-header={s.headerStyle} className={fontClass[s.fontFamily]}>
    <head>
      <style id="theme" dangerouslySetInnerHTML={{ __html:
        `:root{--primary:${t.primary};--primary-foreground:${t.primaryFg};--secondary:${t.secondary};--secondary-foreground:${t.secondaryFg};` +
        `--primary-soft:color-mix(in oklab,${t.primary} 12%,white);--radius:${s.borderRadiusPx}px;--font-sans:var(${fontVar[s.fontFamily]})}` }} />
    </head>
    <body>{children}</body>
  </html>
);
```
```css
/* globals.css (Tailwind v4) */
@theme inline {
  --color-primary: var(--primary);   --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary); --color-secondary-foreground: var(--secondary-foreground);
  --color-primary-soft: var(--primary-soft);
  --radius-lg: var(--radius);        --font-sans: var(--font-sans);
}
```
- `deriveTheme` memvalidasi hex (`/^#[0-9a-f]{6}$/i`), menghitung teks kontras (rasio ≥ 4,5:1; bila gagal pakai putih/hitam otomatis).
- **Preset vibe** (nilai awal; admin masih bisa mengubah warna sesudahnya) — sama dengan prototipe:

| Vibe | Radius | Font | Header | Aksen default |
|------|--------|------|--------|---------------|
| Ceria | 16 px | Nunito | `solid` (warna utama) | `#F57F35` |
| Minimalis | 4 px | Inter | `light` (putih) | `#111827` |
| Elegan | 2 px | Playfair Display | `dark` | `#B8860B` |
| Bold | 10 px | Poppins | `solid` | `#E11D48` |

- Logo/favicon/OG dari `store_settings` (URL Blob); bila kosong tampil inisial nama toko.
- Pratinjau di admin memakai komponen toko yang sama di dalam kontainer yang menimpa variabel CSS lokal.

---

## 11. Penyimpanan file: Vercel Blob

| Hal | Ketentuan |
|-----|-----------|
| Store | Satu Blob store per toko, akses **public** untuk gambar katalog/banner/logo/materi (disajikan CDN); `BLOB_READ_WRITE_TOKEN` hanya di server |
| Unggah | **Client upload** (`@vercel/blob/client` → `upload()` + route `POST /api/uploads` memakai `handleUpload`) agar file tidak melewati batas body fungsi |
| Pembatasan token | Per konteks: admin (gambar produk/banner/logo, maks 5 MB, `image/jpeg|png|webp|avif`), customer (foto ulasan maks 3 × 3 MB), affiliate (tidak boleh unggah). `addRandomSuffix: true`, jalur `products/{slug}/…`, `banners/…`, `reviews/…`, `brand/…`, `promo/…` |
| Optimasi | Admin mengunggah asli; **`next/image`** yang membuat varian ukuran/format. Disarankan kompres sisi klien (maks 2000 px) sebelum unggah |
| DB | Hanya menyimpan **URL** (`product_images.url`, `banners.image_url`, `store_settings.logo_url`, `promo_materials.file_url`, `reviews.photo_urls`) |
| Hapus | Saat entitas dihapus/diganti: service memanggil `del(url)` setelah commit; job mingguan membersihkan file yatim |
| Unduhan materi | `GET /api/promo-materials/[id]/download` (login affiliate) → hitung → redirect ke URL Blob |
| Keamanan | Validasi tipe di server (magic bytes), larang SVG dari pengguna (risiko XSS), tolak ukuran berlebih |

---

## 12. Pembayaran: Midtrans (Core API utama, Snap fallback)

### 12.1 Metode & endpoint
| Metode | Core API `payment_type` | Data yang disimpan di `payments` |
|--------|-------------------------|----------------------------------|
| QRIS | `qris` (`acquirer: "gopay"`) | `qr_string`, `qr_url` |
| VA BCA/BNI/BRI/Permata | `bank_transfer` (`bank_transfer.bank`) | `bank`, `va_number` |
| VA Mandiri | `echannel` | `biller_code`, `bill_key` |
| GoPay | `gopay` | `deeplink_url`, `qr_url` |
| ShopeePay | `shopeepay` (`callback_url`) | `deeplink_url` |

Autentikasi: HTTP Basic `base64(SERVER_KEY + ':')`. Base URL sandbox `https://api.sandbox.midtrans.com`, produksi `https://api.midtrans.com`. `order_id` ke Midtrans = `payments.midtrans_order_id` = `{order_number}-{attempt}` (unik per percobaan; maks 50 karakter). Waktu kedaluwarsa = sisa waktu `orders.expires_at` (`custom_expiry`).

### 12.2 Alur Core API dengan fallback Snap
```ts
// src/server/services/payment.service.ts (inti)
export async function startPayment(orderNumber: string, method: PayMethod, idemKey: string) {
  const order = await orders.findForPayment(orderNumber);               // harus unpaid & belum kedaluwarsa
  const attempt = await payments.nextAttempt(order.id);
  const midtransOrderId = `${order.orderNumber}-${attempt}`;
  try {
    const res = await midtrans.core.charge(buildChargeBody(order, method, midtransOrderId));   // timeout 8 dtk, retry 1x pada 5xx
    return payments.insertFromCharge(order, method, midtransOrderId, res, idemKey);          // INSERT ... ON CONFLICT (idempotency_key) DO NOTHING -> kembalikan baris yang ada
  } catch (e) {
    if (!isRetryableOrChannelDown(e)) throw e;                                                  // 4xx validasi -> tampilkan ke pengguna
    const snap = await midtrans.snap.createTransaction(buildSnapBody(order, midtransOrderId)); // POST /snap/v1/transactions
    return payments.insertFromSnap(order, midtransOrderId, snap, idemKey);                      // channel_mode='snap', snap_token
  }
}
```
Klien: bila respons memuat `snapToken`, muat `snap.js` (client key) dan panggil `window.snap.pay(token, { onSuccess, onPending, onClose })`. Tombol **"Metode lain"** di halaman bayar juga membuka Snap. **Hasil dari callback Snap di browser tidak dipercaya** — status final hanya dari webhook / pengecekan status server-ke-server.

### 12.3 Webhook & verifikasi signature (SHA-512)
`POST /api/payments/midtrans/notification` (URL didaftarkan di dashboard Midtrans):
```ts
export async function POST(req: Request) {
  const raw = await req.text();
  const body = JSON.parse(raw);                                          // order_id, status_code, gross_amount, transaction_status, signature_key, ...
  const expected = createHash('sha512')
    .update(`${body.order_id}${body.status_code}${body.gross_amount}${process.env.MIDTRANS_SERVER_KEY}`).digest('hex');
  const valid = safeEqualHex(expected, String(body.signature_key));      // crypto.timingSafeEqual
  // Kunci idempotensi hanya untuk notifikasi VALID. Notifikasi palsu diberi kunci terpisah agar tidak
  // "memakai" kunci milik notifikasi asli (penyerang tidak bisa memblokir webhook sah).
  const idemKey = valid
    ? sha256(`${body.order_id}|${body.status_code}|${body.transaction_status}|${body.gross_amount}|${body.transaction_time ?? ''}`)
    : 'invalid:' + sha256(raw);

  const inserted = await paymentNotifications.insertIfNew({ body, valid, idemKey });   // INSERT ... ON CONFLICT (idempotency_key) DO NOTHING RETURNING id
  if (!valid) return new Response('invalid signature', { status: 403 });                // dicatat sebagai invalid_signature
  if (!inserted) return new Response('ok', { status: 200 });                            // duplikat: balas 200, tidak diproses ulang

  await paymentService.applyNotification(body);                                         // transaksi di bawah; jika gagal -> 500 agar Midtrans mencoba lagi
  return new Response('ok', { status: 200 });
}
```
`applyNotification` (satu transaksi):
1. `SELECT ... FROM payments WHERE midtrans_order_id = $1 FOR UPDATE`.
2. **Cek silang**: `gross_amount` webhook harus = `payments.gross_amount`; untuk status `settlement`/`capture` panggil `GET /v2/{order_id}/status` (server-ke-server) dan percaya hasil API.
3. Petakan status (tabel di bawah); **abaikan regresi** (mis. `pending` setelah `settlement`).
4. Bila menjadi *paid* dan `orders.status='unpaid'`: `orders → paid` (+`paid_at`; **bukan** `packing`), `stock_on_hand/reserved` dikurangi + movement `sale`, `sold_count` naik, buat komisi affiliate (`INSERT … ON CONFLICT (order_id) DO NOTHING`), riwayat status, `revalidateTag('product:{id}')`.
5. Bila *expire/cancel/deny*: payment ditandai; jika tidak ada payment lain yang `pending`, `orders → cancelled` (alasan), lepas reservasi stok, kembalikan kuota voucher, komisi `cancelled`.
6. Catat `process_result` (`processed|duplicate|ignored|error`).

### 12.4 Pemetaan status
| Midtrans `transaction_status` | `payments.status` | Efek ke pesanan |
|-------------------------------|-------------------|-----------------|
| `pending` | `pending` | — |
| `settlement` | `settlement` | `unpaid` → **`paid`** (Dibayar) |
| `capture` + `fraud_status=accept` | `capture` | `unpaid` → `paid` (Dibayar) |
| `capture` + `fraud_status=challenge` | `capture` | Tunda; admin review (tidak dipakai untuk metode non-kartu) |
| `deny`, `failure` | `deny` / `failure` | Boleh buat percobaan baru selama pesanan belum kedaluwarsa |
| `cancel` | `cancel` | Batal bila tidak ada percobaan lain |
| `expire` | `expire` | Batal + lepas stok |
| `refund`, `partial_refund` | `refund` / `partial_refund` | Dicatat; admin memutuskan status pesanan (refund manual) |

### 12.5 Ketahanan
- **Idempotensi berlapis:** header `Idempotency-Key` (Redis `SET NX` 24 jam) → `payments.idempotency_key` unik → `payments.midtrans_order_id` unik → `payment_notifications.idempotency_key` unik.
- **Rekonsiliasi:** cron 5 menit memeriksa `payments` `pending` yang melewati `expires_at` atau berumur > 10 menit tanpa notifikasi → `GET /v2/{order_id}/status` lalu terapkan hasilnya.
- **Rate limit** pembuatan pembayaran; **timeout & retry terbatas**; semua panggilan Midtrans dilog (tanpa Server Key).
- **Kunci server** (`MIDTRANS_SERVER_KEY`) tidak pernah ke klien; hanya `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` untuk `snap.js`.

---

## 13. Pengiriman: provider ongkir (Biteship) + resi/tracking

**Rekomendasi: Biteship**, dibungkus **provider adapter** sehingga dapat diganti ke **Komerce/RajaOngkir**.

| Kriteria | Biteship | RajaOngkir/Komerce |
|----------|----------|--------------------|
| Ongkir multi-kurir 1 API | Ya (`POST /v1/rates/couriers`, `area_id` tingkat kecamatan) | Ya |
| Kurir instan (GoSend/Grab) — ada di prototipe ("Instan") | Ya | Terbatas |
| Booking pickup + resi otomatis | Ya (`POST /v1/orders`) | Bergantung paket |
| Tracking **push** via webhook (`order.status`, `order.waybill_id`) | Ya | Umumnya polling |
| Kuota/biaya | Ada kuota rates per paket — **cache hasil ongkir di Redis** | Berbeda per paket |

> Verifikasi harga, kuota, dan daftar kurir langsung di dashboard sebelum kontrak (kondisi Desember 2026).

```ts
// src/server/integrations/shipping/provider.ts — kontrak adapter
export interface ShippingProvider {
  searchAreas(q: string): Promise<AreaDTO[]>;
  getRates(i: { originAreaId: string; destinationAreaId: string; items: RateItem[]; couriers: string[] }): Promise<RateDTO[]>;
  createShipment(i: CreateShipmentInput): Promise<{ providerOrderId: string; waybillId?: string; trackingUrl?: string }>;
  track(i: { waybillId: string; courierCode: string }): Promise<TrackingEventDTO[]>;
  verifyWebhook(req: Request): Promise<boolean>;                       // header signature + (opsional) allowlist IP
  parseWebhook(body: unknown): { providerOrderId: string; waybillId?: string; status: string; at: Date; raw: unknown };
}
export const shipping: ShippingProvider = process.env.SHIPPING_PROVIDER === 'komerce' ? komerce : biteship;
```

Alur:
1. **Wilayah:** pengguna mengetik kecamatan/kode pos → `GET /api/shipping-areas?q=` → cari di `shipping_areas` (trigram), jika kurang → Biteship Maps, hasil di-upsert ke `shipping_areas` (cache 30 hari).
2. **Ongkir:** `POST /api/shipping/rates` → hitung berat (`variant.weight ?? product.weight` × qty), panggil adapter, **cache Redis** `ship:{origin}:{dest}:{berat}:{couriers}` 10 menit; hanya kurir di `store_settings.enabled_couriers`; harga menjadi opsi pilihan klien.
3. **Validasi saat checkout:** server mengambil ulang tarif (cache/API) dan **menolak jika harga yang dikirim klien berbeda** dari tarif terkini (toleransi 0) — mencegah manipulasi ongkir.
4. **Booking (admin):** `POST /api/shipments` → `createShipment` (alamat asal dari `store_settings`) → simpan `shipments` (`provider_order_id`, `waybill_id`) → order `shipped` + `shipped_at`. Alternatif: input resi manual (`source='manual'`).
5. **Tracking:** webhook `POST /api/shipments/biteship/webhook` → verifikasi header rahasia → dedupe via `X-Biteship-Delivery-Id` (Redis) + unique `(shipment_id, event_at, status)` → insert `shipment_trackings`, perbarui `shipments.status`; bila `delivered` → catat `delivered_at` (auto-complete H+7 bila customer tidak konfirmasi). Cron polling `track()` sebagai cadangan untuk pengiriman `in_transit` > 24 jam tanpa event.
6. Balas **2xx cepat** (batas Biteship 45 dtk): simpan event lalu proses ringan; pekerjaan berat lewat QStash bila perlu.

---

## 14. Affiliate: atribusi & komisi (teknis)

- **Skema link:** atribusi affiliate **hanya lewat link**; tidak ada input kode di sisi pembeli (keranjang, checkout, pendaftaran) maupun istilah "kode referral" di UI. Setiap affiliate punya **slug kustom** (`affiliates.ref_slug`, lowercase, pola `^[a-z0-9][a-z0-9-]{2,29}$`, unik lewat `lower(ref_slug)`), dipilih/diubah oleh affiliate dan dapat diubah admin. Saat slug diganti, pesanan lama tetap tertaut lewat `orders.affiliate_id`; link lama dengan slug sebelumnya tidak lagi teratribusi (opsional: simpan riwayat slug bila klien ingin link lama tetap berlaku).
- **Format link:** `ref` dapat ditempel di **URL/halaman mana pun**: `/?ref=aiza` atau, bila URL sudah punya query, `&ref=aiza`, misalnya `/katalog?cat=kaos&ref=aiza` dan `/produk/{slug}?ref=aiza`. `<RefCapture />` membaca `ref` dari `location.search` **dan** dari query di dalam hash (kompatibilitas), tidak peka huruf besar/kecil, lalu menormalkan ke lowercase. Pembuat link di dashboard menempelkan `?ref=`/`&ref=` secara otomatis dan mengganti `ref` lama bila ada.
- **Tangkap `ref`:** island klien `<RefCapture />` (di layout publik, dibungkus `Suspense`) membaca `ref` → `navigator.sendBeacon('/api/affiliate-clicks', {slug, path, productSlug})`. Server: validasi slug aktif → dedupe (`dedupe_key = visitor+affiliate+tanggal` di Redis & unique DB) → `INSERT affiliate_clicks` → set cookie `tk_ref` (httpOnly, Secure, SameSite=Lax, `affiliate_cookie_days`) dan `tk_vid` (visitor anonim). **Halaman tetap statis/ISR.**
- **Cakupan & masa berlaku:** setelah mendarat, cookie `tk_ref` berlaku **sitewide** — semua halaman dan produk yang dikunjungi teratribusi ke affiliate tersebut, bukan hanya produk yang ditautkan. Cookie bertahan sampai link affiliate lain dibuka (**last-click wins**, cookie ditimpa dan `tk_ref` diperbarui) atau sampai `affiliate_cookie_days` (default 30, dapat diatur admin) habis. Menjelajah tanpa `ref` tidak mengubah atribusi. Klik dicatat per link dengan `affiliate_clicks.product_id` (bila halaman produk) dan `landing_path`.
- **Checkout:** service membaca cookie `tk_ref` → cari affiliate aktif → set `orders.affiliate_id/affiliate_ref_slug/affiliate_click_id` (klik terakhir) secara otomatis. Tolak atribusi bila email/HP pembeli = affiliate (pembelian sendiri).
- **Komisi saat pembayaran sukses** (`commission.service`): pilih aturan aktif **per-affiliate** (jika ada) kalau tidak **global**; `percent` → `ROUND((subtotal − discount_total) × persen / 100)`, `fixed` → `fixed_amount`; simpan snapshot aturan; `INSERT … ON CONFLICT (order_id) DO NOTHING` (idempoten).
- **Siap cair:** cron `release-commissions` — `pending → ready` untuk pesanan `completed` + `affiliate_hold_days`. **Pembatalan:** `cancelled`.
- **Payout:** affiliate mengajukan → transaksi: pilih komisi `ready` tanpa `payout_id` (`FOR UPDATE`), pastikan total ≥ `affiliate_min_payout`, buat `affiliate_payouts` (`payout_number` dari `payout_number_seq`) dan set `payout_id`; admin menandai `paid` → komisi `paid`. Penolakan → `payout_id` dilepas.
- Anti-penyalahgunaan: rate limit klik per IP/visitor, `ip_hash` bergaram, deteksi bot sederhana (UA), batas klik/hari per visitor.

---

### 14.1 Profil customer & rekening refund

- **Profil dasar:** `customers.gender` (`varchar(1)`, `L`/`P`, nullable) dan `customers.birth_date` (`date`, nullable). Validasi zod: `gender` enum aplikasi `L|P` opsional, `birth_date` format `YYYY-MM-DD`, tidak di masa depan.
- **Rekening refund:** tabel `customer_bank_accounts` dengan unik `customer_id` (satu rekening per customer). `PUT` melakukan upsert (`INSERT … ON CONFLICT (customer_id) DO UPDATE`). `bank_code` divalidasi terhadap daftar aplikasi: `BCA`, `BNI`, `MANDIRI`, `BRI`, `BSI`, `CIMB`, `PERMATA`, `BTN`, `DANAMON`, `OCBC`, `MAYBANK`, `PANIN`, `MEGA`, `JAGO`, `SEABANK`, `LAINNYA`. `account_number` hanya digit.
- **Penyamaran:** UI customer menampilkan `•••• •••• ` + 4 digit terakhir. Nomor penuh hanya dikirim ke pemilik rekening (form ubah) dan ke admin di menu Refund; jangan tulis nomor rekening ke log.
- **Pengajuan refund:** dalam satu transaksi: kunci pesanan, pastikan milik customer dan status sudah dibayar (`paid`/`packing`, sebelum dikirim; pesanan Pre-Order hanya `paid` dan sebelum `po_close_at`), pastikan rekening refund ada, buat `order_refunds` (`refund_number` dari `refund_number_seq`) dengan snapshot `bank_code`, `account_number`, `account_holder_name` dan `customer_bank_account_id`, lalu ubah pesanan menjadi `cancelled` (riwayat `paid → cancelled`) dan kembalikan stok (movement `return`) atau kuota PO sesuai aturan pembatalan. Partial unique `uq_order_refunds_open` mencegah refund ganda.
- **Admin:** `PATCH` ke `transferred` mengisi `processed_by`, `transferred_at`, `transfer_reference`; customer melihat "Refund selesai". Transfer dilakukan manual oleh admin; integrasi disbursement Midtrans (Iris), Xendit, atau Flip opsional di fase lanjut.
- Pesanan tamu tidak memiliki rekening tersimpan; bila perlu refund, admin mencatat rekening tamu langsung pada kolom snapshot `order_refunds`.

## 15. Trafik tinggi tetapi nyaman & mulus

### 15.1 Lapisan cache
| Lapisan | Isi | TTL / invalidasi |
|---------|-----|------------------|
| CDN Vercel + ISR/Cache Components | HTML halaman publik, `GET /api/products`, `/api/banners`, `/api/settings` (`s-maxage` + SWR) | Revalidate on-demand: `revalidateTag('products' \| 'product:{id}' \| 'banners' \| 'settings' \| 'categories', 'max')` saat admin menyimpan |
| Upstash Redis (data panas) | Hasil query katalog/kategori, pengaturan toko, stok ringkas, ongkir | TTL 30–300 dtk; **kunci berversi** `cat:v{n}:{hash}` — admin menaikkan `INCR ver:catalog` untuk invalidasi seketika |
| Browser | Aset statis immutable, gambar via `next/image` | Cache-Control panjang |
| DB | Indeks di [erd.md §5](erd.md), query sempit (tanpa `SELECT *` di jalur panas) | — |

**Aturan:** data **personal** (keranjang, pesanan, akun, saldo affiliate) **tidak** di-cache CDN (`Cache-Control: private, no-store`). Stok pada halaman produk selalu "terbaru" lewat island klien; keputusan stok final hanya di transaksi checkout.

### 15.2 Rate limiting (`@upstash/ratelimit`, sliding window)
| Endpoint | Batas | Kunci |
|----------|-------|-------|
| `POST /api/orders` | 10 / menit | IP + sesi |
| `POST /api/payments*` | 15 / menit | IP + nomor pesanan |
| `POST /api/orders/lookup` | 10 / menit, 50 / jam | IP |
| `POST /api/vouchers/validate` | 20 / menit | IP |
| `POST /api/affiliate-clicks` | 60 / menit | IP |
| `GET /api/shipping/rates`, `/shipping-areas` | 30 / menit | IP |
| `POST /admin/login` | 5 / 15 menit (+ kunci akun) | IP + email |
| `GET /api/*` publik lain | 120 / menit | IP |
Respons `429` dengan header `Retry-After`. Webhook (Midtrans/Biteship) **tidak** dibatasi tetapi diverifikasi.

### 15.3 Stok, kunci, idempotensi
- **Reservasi stok atomik** di DB (§6.4) — satu-satunya sumber kebenaran; tidak ada cek-lalu-tulis terpisah. Redis hanya **pelindung depan**.
- **Kunci anti klik ganda:** `SET lock:checkout:{customerId|sessionToken} NX EX 15`.
- **Idempotency-Key** (UUID dari klien per percobaan checkout): `SET idem:{key} <hasil> NX EX 86400`; permintaan ulang mengembalikan hasil yang sama. Penjaga akhir tetap constraint unik DB.
- **Kedaluwarsa reservasi:** `orders.expires_at` + cron `expire-orders` tiap 5 menit memakai `idx_orders_unpaid_expiry` (`UPDATE ... WHERE status='unpaid' AND expires_at < now() RETURNING id` lalu lepas stok per pesanan dalam transaksi; untuk item PO kembalikan `po_ordered_count`).
- **Lonjakan saat PO dibuka/ditutup:** kuota PO dijaga atomik di DB (§6.6); halaman produk PO di-cache dengan ISR + revalidasi tepat di `po_close_at`.
- **Antrean opsional (QStash):** pemrosesan webhook berat, email, regenerasi laporan besar, retry pembuatan resi — dengan jaminan *at-least-once* + handler idempoten.

### 15.4 Koneksi database
- Runtime memakai endpoint **pooled** Neon (PgBouncer); `neon()` HTTP untuk query tunggal (tanpa handshake), `Pool` WebSocket (maks 5 per instance, dipakai ulang oleh Fluid compute) hanya untuk transaksi.
- `DATABASE_URL_UNPOOLED` hanya untuk migrasi/seed. Autoscaling & autosuspend Neon disetel: produksi `min 0.25–0.5 CU` tanpa suspend saat jam ramai (atau `suspend_timeout` panjang) untuk menghindari cold start.
- Waktu tunggu: `statement_timeout = 5s` untuk jalur baca publik, `10s` untuk transaksi (diset per koneksi dengan `SET LOCAL` di dalam transaksi).

### 15.5 Runtime: Node vs Edge
- **Default Node.js (Fluid compute)** untuk semua route handler dan halaman: butuh `argon2` native, `exceljs`, `@react-pdf/renderer`, transaksi `Pool`.
- **Edge hanya** untuk handler sangat ringan tanpa dependensi native (mis. `/api/health`, beacon klik bila diinginkan). Jangan memindahkan jalur dengan transaksi/PDF/XLSX ke Edge.

### 15.6 Kenyamanan pengguna saat ramai
Skeleton + streaming, optimistic UI (§9.3), pesan "antre/ coba lagi" yang ramah pada 429, polling status pembayaran dengan *backoff* (2→5→10 dtk), tombol bayar dinonaktifkan sementara (cegah dobel), degradasi anggun (ongkir gagal → coba lagi; Core API gagal → Snap).

---

## 16. Penggunaan Upstash Redis (daftar lengkap)

| # | Fungsi | Kunci / pola | TTL | Catatan |
|---|--------|--------------|-----|---------|
| 1 | Cache katalog & detail produk | `cat:v{ver}:{hash}`, `prod:v{ver}:{slug}` | 60–300 dtk | Invalidasi via `INCR ver:catalog` |
| 2 | Cache pengaturan toko, kategori, banner | `settings`, `categories`, `banners` | 300 dtk | Dihapus saat admin menyimpan |
| 3 | Cache ongkir | `ship:{origin}:{dest}:{berat}:{couriers}` | 10 mnt | Hemat kuota Biteship |
| 4 | Cache wilayah (autocomplete) | `area:{q}` | 24 jam | |
| 5 | Rate limiting | `@upstash/ratelimit` prefix `rl:{route}` | sliding window | §15.2 |
| 6 | Idempotency key | `idem:{key}` | 24 jam | Checkout & payment |
| 7 | Kunci checkout (anti dobel klik) | `lock:checkout:{id}` | 15 dtk | `SET NX EX` |
| 8 | Dedupe klik affiliate & webhook | `click:{vis}:{aff}:{tgl}`, `whk:biteship:{deliveryId}` | 24–48 jam | |
| 9 | Keranjang tamu | `cart:{sessionToken}` (JSON) | 14 hari | Digabung ke DB saat login |
| 10 | Cache validasi sesi admin | `adm:ver:{adminId}` (`session_version`) | 60 dtk | Revoke cepat |
| 11 | Penghitung kunci akun (brute force) | `login:fail:{email}` | 15 mnt | |
| 12 | Penghitung dashboard ringan | `stat:today:*` | 60 dtk | Opsional |
| 13 | Antrean ringan (QStash/Redis) | topik `webhook-retry`, `report-export` | — | Opsional |
Kebijakan: Redis adalah **cache & koordinasi, bukan sumber kebenaran**; semua fitur harus tetap benar (lebih lambat) bila Redis tidak tersedia — gagal Redis ⇒ lewati cache, rate limit *fail-open* untuk baca dan *fail-closed* untuk login/checkout, dan constraint DB tetap menjamin idempotensi.

---

## 17. Autentikasi & otorisasi

### 17.1 Customer — Auth.js (NextAuth v5) + Google
- Paket `next-auth@5.0.0-beta.32` (di-pin), **Google provider saja**, strategi **JWT** (tanpa adapter DB; tidak ada tabel sesi). Callback `signIn` melakukan `upsert` ke `customers` lewat `queries/customers.ts` (kunci `google_sub`, hanya jika `email_verified`), callback `jwt` menyimpan `customerId` dan (bila ada & `active`) `affiliateId`.
- Cookie sesi `__Secure-authjs.session-token` (httpOnly, Secure, SameSite=Lax), masa 30 hari.
- **Catatan risiko:** per Desember 2026 Auth.js v5 masih beta dan dipelihara tim Better Auth (hanya patch keamanan; proyek baru disarankan memakai Better Auth). Keputusan produk: **tetap Auth.js** sesuai permintaan, tetapi seluruh integrasi dikunci di `src/server/auth/` dengan antarmuka `getCustomerSession()` / `requireCustomer()` sehingga dapat ditukar ke Better Auth tanpa menyentuh UI/service. Pantau advisory keamanan dan perbarui pin secara berkala.
- Google Cloud Console: OAuth client tipe Web; redirect URI `https://{domain}/api/auth/callback/google`; layar persetujuan *External*.

### 17.2 Admin — email + password argon2id + TOTP (usulan)
Admin **tidak** lewat Auth.js (permukaan serangan dan kebutuhan berbeda; 1 role).
- Login `POST /api/admin/login`: cek rate limit → `lower(email)` → verifikasi **argon2id** (`@node-rs/argon2`, m=64 MiB, t=3, p=1) → **TOTP wajib** (`otplib`, secret disimpan terenkripsi AES-256-GCM di `admins.totp_secret_enc`; pendaftaran TOTP saat login pertama) → terbitkan sesi.
- Sesi: JWT ditandatangani (`jose`, HS256 / `ADMIN_SESSION_SECRET`) di cookie **`__Host-tk_admin`** (httpOnly, Secure, SameSite=Strict, path `/`), masa 8 jam, berisi `adminId` + `session_version`. Setiap request memeriksa `session_version` (cache Redis 60 dtk) → naikkan kolom untuk mencabut semua sesi.
- Perlindungan: batas 5 gagal/15 menit + penguncian akun sementara, pesan galat generik, log audit login, kebijakan password ≥ 12 karakter, tidak ada "lupa password" otomatis (reset oleh pemilik via `scripts/` / Neon SQL — admin hanya 1–2 orang).
- Seluruh `/admin/**` dan `/api/**` admin dilindungi `requireAdmin()` di **dua tempat**: layout admin (redirect) **dan** setiap route handler (jangan hanya mengandalkan proxy/middleware).
- *Alternatif yang dipertimbangkan:* allowlist email Google (`ADMIN_EMAILS`) — lebih sederhana dan tanpa password, tetapi bergantung pada keamanan akun Google admin & mencampur pintu masuk customer/admin. Dipilih argon2 + TOTP karena independen dan dapat diaudit; allowlist Google boleh diaktifkan sebagai opsi per klien.

### 17.3 Affiliate — login Google yang sama + persetujuan admin (usulan)
- Affiliate **adalah customer** yang memiliki baris `affiliates` (`affiliates.customer_id`, unik). Tidak ada sistem login kedua.
- Pendaftaran: customer klik "Jadi affiliate" → `POST /api/affiliates` → `status='pending'` → admin menyetujui (`active`); affiliate lalu memilih **slug link** sendiri di dashboard (sementara sebelum dipilih, slug awal dibuat dari nama + angka dan dapat diubah). Admin juga bisa **mengundang** lewat email: baris `affiliates` dibuat dengan `email`, otomatis tertaut ke `customer_id` saat email tersebut login Google.
- `requireAffiliate()` memeriksa sesi customer **dan** `affiliates.status = 'active'` (dibaca dari DB/Redis, bukan hanya klaim JWT agar penangguhan berlaku segera).

### 17.4 Otorisasi data
Setiap query data milik pengguna **wajib** memfilter `customer_id`/`affiliate_id` dari sesi (bukan dari input): contoh `WHERE order_number = $1 AND customer_id = $2`. Tidak ada IDOR: id numerik tidak pernah dipercaya tanpa pemeriksaan kepemilikan. Halaman cek status tamu memakai nomor pesanan + HP dan dibatasi rate limit.

---

## 18. Keamanan

| Area | Kontrol |
|------|---------|
| Validasi | **zod** pada semua body/query/params; skema ketat (`.strict()`), batas panjang & ukuran array; angka uang `int` |
| SQL injection | **Hanya query berparameter** (`$1…`); ORDER BY lewat whitelist; lint melarang interpolasi variabel pengguna ke string SQL |
| CSRF | Cookie `SameSite=Lax/Strict`; semua mutasi `POST/PUT/PATCH/DELETE` memeriksa header `Origin` = host sendiri (`assertSameOrigin`); Server Actions memakai cek Origin bawaan Next.js; webhook dikecualikan tetapi diverifikasi signature/secret |
| XSS | Output React ter-escape; HTML Tiptap **disanitasi saat simpan dan saat render** (`sanitize-html` allowlist: p, strong, em, ul, ol, li, a[href], h2, h3, br); JSON-LD di-escape; CSP |
| Header | `proxy.ts` menambah CSP (nonce) , `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`; izinkan `snap.midtrans.com`/`app.midtrans.com` untuk Snap |
| Rahasia | Hanya env Vercel (terenkripsi); tidak pernah di repo/log; rotasi terjadwal; dipisah per environment |
| Upload | Token terbatas, validasi MIME & ukuran, tanpa SVG pengguna |
| Rate limit & bot | §15.2; honeypot pada form publik; pertimbangkan Vercel Firewall/BotID untuk checkout |
| Data pribadi | Minimum; `ip_hash` bergaram; log tanpa PII/kunci; anonimisasi customer atas permintaan (`deleted_at`, nama→"Pengguna dihapus") |
| Webhook | Signature SHA-512 (Midtrans) dengan `timingSafeEqual`, header rahasia (Biteship), verifikasi silang status via API, idempotensi |
| RLS | **Tidak dipakai** (single-tenant, akses hanya lewat server); gantinya otorisasi di service + query berparameter + kredensial DB hanya di server |
| Dependensi | `pnpm audit` & Dependabot di CI; pin versi Next/Auth.js dan perbarui saat advisory |
| Backup | Neon point-in-time restore (atur retensi ≥ 7 hari), ekspor `pg_dump` mingguan ke penyimpanan terpisah |

---

## 19. Observabilitas

| Kebutuhan | Alat |
|-----------|------|
| Error tracking | **Sentry** (`@sentry/nextjs`): server, klien, `tracesSampleRate` rendah; tag `store`, `route`, `orderNumber` (bukan PII) |
| Log terstruktur | `console` JSON via helper `log.info/warn/error` (Vercel Logs); korelasi `requestId` |
| Tracing | `@vercel/otel` (OpenTelemetry) — span untuk Neon, Redis, Midtrans, Biteship |
| Performa nyata | **Vercel Speed Insights** + Web Analytics (LCP, INP, CLS per rute); Lighthouse CI di PR |
| DB | Neon *query insights* + `pg_stat_statements`; alert latensi/koneksi |
| Bisnis | Metrik: pesanan dibuat/dibayar, rasio gagal charge, jumlah fallback Snap, webhook ditolak, stok habis, selisih rekonsiliasi pembayaran |
| Alert | Sentry/Vercel: error rate > 2%, webhook `invalid_signature` > 0, `payments pending` melewati batas, cron gagal, p95 checkout > 2 dtk |
| Uptime | Pemeriksa eksternal ke `/api/health` tiap 1 menit |

---

## 20. Testing, CI/CD

**Testing**
- **Unit (Vitest):** zod schema, `lib/money`, `deriveTheme` (kontras), kalkulasi diskon/komisi, pemetaan status Midtrans, verifikasi signature.
- **Integrasi:** modul `queries/**` dan `services/**` terhadap **Postgres nyata** (service container / Neon branch efemeral): skema dari migrasi + seed demo. Wajib: reservasi stok tidak oversell dengan 50 transaksi paralel; idempotensi webhook (kirim 2×); komisi satu per pesanan; transisi status sah.
- **E2E (Playwright, mobile viewport + desktop admin):** alur tamu → checkout → bayar (Midtrans sandbox/mocked) → cek status; login Google (mock provider); admin ubah status → customer melihat; affiliate `?ref=` → komisi.
- **Beban (k6):** 200 rps baca katalog, 20 checkout/dtk; kriteria lulus: p95 baca < 300 ms, tanpa oversell, galat < 1%.
- **Arsitektur:** `scripts/check-architecture.ts` + ESLint (lihat §5).
- Cakupan target: service & queries ≥ 80%.

**CI (GitHub Actions)**: `pnpm install --frozen-lockfile` → `lint` → `typecheck` → `test:unit` → `db:migrate` ke Postgres service + `seed` 2× (cek idempoten) → `test:integration` → `build` → Lighthouse CI (preview) → Playwright (preview Vercel).
**CD:** PR → **Vercel Preview** + **Neon branch** per PR (variabel `DATABASE_URL` preview menunjuk branch). `main` → job `deploy-migrate.yml` menjalankan `pnpm db:migrate` (endpoint direct) **sebelum** promosi deploy produksi; migrasi harus kompatibel mundur (expand/contract). Rollback: Vercel *Instant Rollback* + migrasi korektif maju (tidak ada `down`).

---

## 21. Checklist provisioning toko baru (single-tenant)

| # | Langkah | Detail |
|---|---------|--------|
| 1 | Kumpulkan data klien | Nama toko, domain, logo (PNG ≥ 512 px), 2 warna, vibe, WhatsApp, alamat gudang/asal kirim, rekening, email admin |
| 2 | Neon | Buat project (region Singapura); catat **pooled** dan **direct** connection string; atur autosuspend produksi |
| 3 | Upstash | Buat Redis (region Singapura); catat REST URL & token; (opsional) QStash |
| 4 | Vercel | Buat project dari repo template (`vercel link`); set Node 22, region fungsi `sin1`; hubungkan domain; aktifkan Speed Insights |
| 5 | Vercel Blob | Buat Blob store di project; `BLOB_READ_WRITE_TOKEN` otomatis |
| 6 | Google OAuth | Buat OAuth client (Web); redirect URI `https://{domain}/api/auth/callback/google`; `AUTH_GOOGLE_ID/SECRET` |
| 7 | Midtrans | Akun merchant (sandbox → produksi setelah verifikasi); Server/Client key; **Notification URL** `https://{domain}/api/payments/midtrans/notification`; Finish/Unfinish/Error URL; aktifkan QRIS, VA, GoPay, ShopeePay |
| 8 | Biteship | API key; konfigurasi webhook `order.status` + `order.waybill_id` ke `https://{domain}/api/shipments/biteship/webhook` dengan header signature; atur kurir aktif |
| 9 | Env | Isi semua variabel §22 di Vercel (Production/Preview/Development terpisah); `ADMIN_SESSION_SECRET`, `ADMIN_TOTP_ENC_KEY`, `CRON_SECRET` acak 32 byte |
| 10 | Migrasi & seed | `pnpm db:migrate` → `pnpm db:seed` (Bagian A saja; **tanpa** `SEED_DEMO` di produksi) |
| 11 | Admin pertama | Isi `ADMIN_INITIAL_EMAIL/PASSWORD` sebelum seed; login → daftarkan TOTP → ganti password awal |
| 12 | Branding | Admin → Pengaturan Toko: nama, tagline, logo, favicon, warna, vibe, WhatsApp, asal pengiriman (pilih wilayah), kurir & metode bayar aktif, parameter affiliate |
| 13 | Konten | Kategori, produk + varian + stok + foto (Blob), voucher, banner, materi promosi |
| 14 | Cron | (Cron tiap menit/5 menit memerlukan plan Vercel Pro.) Pastikan `vercel.json` mendaftarkan: `expire-orders` (*/5 menit), `release-commissions` (harian), `auto-complete` (harian), `reconcile-payments` (*/10 menit); header `Authorization: Bearer $CRON_SECRET` |
| 15 | Uji asap (sandbox) | Pesanan tamu QRIS & VA → webhook → status `paid` (Dibayar), lalu admin → `packing`; fallback Snap (matikan Core sementara); ongkir; resi + tracking; batal/expire melepas stok; **Pre-Order:** PO ditutup menolak checkout, kuota atomik tidak oversell, tidak bisa campur dengan ready, rekap produksi cocok dengan pesanan `paid`, refund PO hanya sebelum tutup; `?ref=` → komisi; ekspor XLSX/PDF |
| 16 | Go-live | Ganti ke kunci Midtrans & Biteship produksi; uji 1 transaksi nyata nominal kecil; kirim `sitemap.xml` ke Google Search Console; verifikasi `robots.txt`, OG, JSON-LD (Rich Results Test); jalankan Lighthouse (mobile) |
| 17 | Operasional | Alert aktif, backup Neon (PITR) dicek, kontak dukungan, dokumen serah-terima ke klien |

---

## 22. Variabel lingkungan

| Variabel | Scope | Keterangan |
|----------|-------|------------|
| `NEXT_PUBLIC_SITE_URL` | publik | URL kanonik toko |
| `DATABASE_URL` | server | Neon **pooled** (runtime) |
| `DATABASE_URL_UNPOOLED` | server/CI | Neon direct (migrasi/seed) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | server | Redis |
| `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | server | Opsional |
| `BLOB_READ_WRITE_TOKEN` | server | Vercel Blob |
| `AUTH_SECRET` | server | Auth.js |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | server | Google OAuth |
| `ADMIN_SESSION_SECRET`, `ADMIN_TOTP_ENC_KEY` | server | Sesi admin & enkripsi secret TOTP |
| `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD` | CI/seed | Hanya saat seed pertama; hapus setelahnya |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION` | server | Kunci rahasia & mode |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | publik | `snap.js` |
| `SHIPPING_PROVIDER` (`biteship`\|`komerce`), `BITESHIP_API_KEY`, `BITESHIP_WEBHOOK_SECRET` | server | Ongkir |
| `CRON_SECRET` | server | Otorisasi job cron |
| `IP_HASH_SALT` | server | Hash IP affiliate |
| `SENTRY_DSN`, `SENTRY_AUTH_TOKEN` | server/CI | Error tracking |
| `RESEND_API_KEY` | server | Opsional (email transaksional) |
| `SEED_DEMO` | CI | `true` hanya dev/staging |
Validasi env saat start dengan zod (`src/server/env.ts`) — aplikasi gagal start bila ada yang kurang.

---

## 23. Dependensi

| Kebutuhan | Paket | Alasan pilihan |
|-----------|-------|----------------|
| **PDF** | `@react-pdf/renderer` | Template PDF ditulis sebagai komponen React (laporan penjualan, invoice); render di server (Node) sebagai stream. Dipilih dibanding `pdf-lib` (level rendah, tata letak manual). |
| **XLSX** | `exceljs` | Dikelola via npm, mendukung *streaming writer* (laporan besar tanpa menghabiskan memori), format & lebar kolom, format angka rupiah. Dipilih dibanding SheetJS (`xlsx` di npm sudah usang dan memiliki advisory; versi terbaru hanya dari CDN SheetJS). |
| **Drag & drop** | `@dnd-kit/core`, `@dnd-kit/sortable` | Urutan galeri produk & banner; aksesibel (keyboard) |
| **Grafik** | `recharts` | Dashboard & laporan admin (hanya di rute admin, `next/dynamic`) |
| **Rich text** | `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link` | Deskripsi produk, caption materi promosi; keluaran HTML disanitasi (`sanitize-html`) |
| Lainnya | `next`, `react`, `tailwindcss`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `zod`, `@tanstack/react-query`, `@neondatabase/serverless`, `@upstash/redis`, `@upstash/ratelimit`, `@vercel/blob`, `next-auth@5.0.0-beta.32`, `jose`, `@node-rs/argon2`, `otplib`, `sanitize-html`, `server-only` | |
| Dev | `typescript`, `eslint`, `vitest`, `@playwright/test`, `drizzle-kit`, `tsx`, `@electric-sql/pglite` (uji skema lokal opsional) | **Tanpa `drizzle-orm`** |

---

## 24. Anggaran performa (performance budget)

| Metrik | Target (p75, mobile 4G) | Penegakan |
|--------|-------------------------|-----------|
| LCP | < 2,5 dtk (beranda & produk) | Lighthouse CI + Speed Insights |
| INP | < 200 ms | Speed Insights |
| CLS | < 0,1 | ukuran gambar eksplisit, skeleton |
| TTFB (ter-cache) | < 600 ms | CDN/ISR |
| JS awal halaman publik | ≤ 170 KB gzip | `next build --analyze`, budget di CI |
| Gambar hero | ≤ 120 KB (AVIF/WebP) | `next/image` |
| API baca publik | p95 < 300 ms | k6 + tracing |
| Checkout (`POST /api/orders`) | p95 < 1,2 dtk | k6 |
| Webhook pembayaran | diproses < 2 dtk | log/metric |
| Dashboard admin | < 2 dtk | tracing |
| Lighthouse (mobile) | Performance ≥ 90, SEO ≥ 95, A11y ≥ 95, Best Practices ≥ 95 | CI memblokir bila turun > 5 poin |

---

## 25. Keputusan kunci & risiko

| Keputusan | Alasan | Risiko / mitigasi |
|-----------|--------|-------------------|
| Single-tenant (1 deploy + 1 DB per toko) | Isolasi data, kustomisasi aman, tagihan jelas per klien | Operasional bertambah → skrip provisioning ([§21](#21-checklist-provisioning-toko-baru-single-tenant)) |
| Raw SQL di data layer | Kontrol penuh performa & indeks, sesuai aturan produk | Rawan salah ketik/injeksi → query berparameter, tipe domain, uji integrasi, lint |
| Drizzle hanya migrasi | Alat migrasi matang tanpa ORM | Tanpa schema TS tidak ada tipe otomatis → tipe domain ditulis manual di `queries/**` |
| Biteship + adapter | Ongkir + booking + tracking push dalam satu API | Ketergantungan vendor → adapter, cache, fallback manual resi |
| Auth.js beta/maintenance | Permintaan produk | Isolasi di `server/auth`, rencana migrasi Better Auth |
| Midtrans Core + Snap | Kontrol UI penuh + cadangan | Dua jalur harus diuji; webhook sebagai satu-satunya sumber status |
| Neon pooled + HTTP | Cocok serverless | Cold start → autosuspend dimatikan saat kampanye; timeouts & retry terbatas |
| Next.js 16 | Cache Components, Turbopack | API cache berubah cepat → pin versi, baca catatan rilis tiap upgrade |
