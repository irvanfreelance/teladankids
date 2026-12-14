# AGENTS.md — Panduan untuk AI Coding Agent (netral-alat)

White-label **single-store e-commerce** (PT Lentera Sinergi Prima). Brand pertama/sampel: **Teladan Kids** (kaos anak pahlawan muslim). Dibangun dengan **Next.js (App Router, SSR/ISR)**, **Neon Postgres (raw SQL)**, **Vercel**. Berlaku untuk semua agen (Codex, Cursor, Claude Code, Copilot, dll.). Baca dokumen ini sebelum mengubah kode. Isinya setara dengan `CLAUDE.md`; bila ada perbedaan, **aturan keras §3 yang berlaku**. Detail ada di `docs/prd.md`, `docs/erd.md`, `docs/trd.md`.

## 1. Ringkasan proyek
- **Single-tenant:** 1 deploy Vercel + 1 database Neon per toko. Tidak ada `tenant_id`.
- **Area aplikasi:** Publik (tamu) · Customer (login Google) · Admin (1 role) · Affiliate.
- **Branding dinamis:** nama, logo, 2 warna, vibe (Ceria/Minimalis/Elegan/Bold) dari tabel `store_settings`, diterapkan lewat **CSS variables** — jangan hard-code warna/brand.
- **Bahasa:** **seluruh teks UI, pesan galat, dan metadata dalam Bahasa Indonesia**. Kode, nama variabel, komentar teknis, commit message: Inggris.
- **Di luar lingkup:** **tidak ada flash sale**, tidak ada marketplace/multi-vendor, tidak ada multi-role admin, tidak ada COD.

## 2. Stack
Next.js 16 (App Router, React 19) · TypeScript strict · Tailwind v4 + komponen gaya shadcn/ui · `@neondatabase/serverless` (**raw SQL**) · Upstash Redis (`@upstash/redis`, `@upstash/ratelimit`) · Vercel Blob · Auth.js v5 Google (customer & affiliate) · login admin sendiri (argon2id + TOTP) · Midtrans (Core API utama, Snap fallback) · Biteship (di balik adapter) · zod · Recharts · `@react-pdf/renderer` · `exceljs` · dnd-kit · Tiptap · Vitest · Playwright · pnpm.

## 3. ATURAN KERAS (jangan dilanggar)
1. **Bukan SPA.** `ecommerce_proto/*.html|jsx` hanya referensi visual — jangan disalin/di-port. Semua halaman Server Components + ISR/streaming. Jangan memakai React Router/hash routing.
2. **Raw SQL hanya di `src/server/queries/{model}.ts`.** Dilarang SQL di komponen, `page.tsx`, `layout.tsx`, `route.ts`, atau service. Dilarang import `@neondatabase/serverless` di luar `src/server/db/**`.
3. **Dilarang ORM, termasuk Drizzle.** Jangan menambah/mengimpor `drizzle-orm`, Prisma, Kysely, TypeORM. **`drizzle-kit` hanya untuk migrasi** (SQL-first). Seed = SQL idempoten dijalankan `scripts/seed.ts`.
4. **Query selalu berparameter** (`$1, $2…`). Jangan menyisipkan input pengguna ke string SQL. `ORDER BY`/kolom dinamis hanya lewat **whitelist konstan**.
5. **PK `bigserial`** (bukan UUID). Referensi publik pakai kode `varchar` (`order_number`, `code`, `slug`, `sku`).
6. **Tanpa `ENUM` dan tanpa `CHECK`.** Kolom status = `varchar` + nilai sah didokumentasikan di `docs/erd.md §4` dan **divalidasi dengan zod** di aplikasi.
7. **Semua FK terdeklarasi** dengan `ON DELETE` yang masuk akal dan **diindeks**. Tidak ada FK polimorfik.
8. **Uang = `bigint` rupiah** (bilangan bulat). Jangan pakai float. Format tampilan dengan `Intl.NumberFormat('id-ID')` lewat `lib/money.ts`.
9. **`bigint` dari driver berupa string** → petakan ke `number` dengan helper `n()/nn()` di `src/server/db/map.ts`.
10. **Semua gambar & file di Vercel Blob.** Simpan hanya URL di DB. Jangan taruh aset pengguna di repo. Unggah lewat client upload (`/api/uploads`).
11. **Deploy Vercel; runtime default Node.js.** Jangan memindah jalur transaksi/PDF/XLSX/argon2 ke Edge.
12. **Layer:** `route.ts / loader → service → queries → db`. UI tidak pernah memanggil `queries` langsung. Server Component memakai `server/loaders` (`'use cache'`); klien memakai `fetch('/api/...')`, Server Action, atau TanStack Query.
13. **Validasi zod di setiap route handler/Server Action** (body, query, params). Tidak ada `any` pada batas I/O.
14. **Jangan percaya klien:** harga, stok, ongkir, voucher, komisi **dihitung ulang di server**. Pemeriksaan kepemilikan (`customer_id` dari sesi) di setiap query data pribadi.
15. **Jangan panggil API eksternal (Midtrans/Biteship) di dalam transaksi DB.** Commit dulu.
16. **Webhook:** verifikasi signature, idempoten (kunci unik), balas 2xx cepat. Status pembayaran final hanya dari webhook/cek status server-ke-server — bukan dari callback browser.
17. **Stok:** reservasi atomik `UPDATE … WHERE stock_on_hand - stock_reserved >= $qty`. Jangan pola cek-lalu-tulis.
18. **Tema via CSS variables** (`--primary`, `--secondary`, `--radius`, …). Komponen memakai token Tailwind (`bg-primary`), bukan hex.
19. **Rahasia hanya di env.** Jangan commit `.env*`, kunci Midtrans/Biteship/Neon, atau data pribadi asli. Jangan log PII/kunci.
20. **Sanitasi HTML Tiptap** (`sanitize-html`) saat simpan dan render. Jangan `dangerouslySetInnerHTML` tanpa sanitasi.

## 4. Struktur folder
```
db/migrations/   SQL murni (drizzle-kit)        db/seeds/   reference.sql, demo.sql
scripts/         seed.ts, provision-store.ts, check-architecture.ts
src/app/         (public) (customer)/akun affiliate admin api/{model}/route.ts sitemap.ts robots.ts
src/components/  ui/ (primitif)  shop/  admin/  affiliate/
src/server/      db/ queries/ services/ loaders/ integrations/ auth/ validators/   (semua 'server-only')
src/lib/         money, format, slug, theme, seo, errors
src/proxy.ts     header keamanan saja (tanpa DB)
docs/            prd.md erd.md trd.md
```
Penamaan: file `kebab-case.ts`; komponen `PascalCase`; query/service per model (`products.ts`, `orders.ts`); skema zod `{model}.schema.ts`; route handler `src/app/api/{model}/route.ts`.

## 5. Perintah
```bash
pnpm install
pnpm dev                       # dev server (Turbopack)
pnpm lint && pnpm typecheck    # ESLint (termasuk aturan arsitektur) + tsc
pnpm check:arch                # scripts/check-architecture.ts (gagal bila ada SQL/driver di luar data layer)
pnpm test                      # Vitest unit
pnpm test:int                  # integrasi (Postgres nyata / Neon branch)
pnpm test:e2e                  # Playwright
pnpm db:new <nama>             # drizzle-kit generate --custom --name=<nama>  (isi SQL manual)
pnpm db:migrate                # drizzle-kit migrate (pakai DATABASE_URL_UNPOOLED)
pnpm db:seed                   # seed referensi (Bagian A)
SEED_DEMO=true pnpm db:seed    # + data demo (HANYA dev/staging)
pnpm build && pnpm start
```

## 6. Standar kode
- TypeScript `strict`; hindari `any`; tipe domain di `queries/**` dan `validators/**` (skema zod → `z.infer`).
- Server Component sebagai default; `'use client'` hanya untuk island interaktif (varian, keranjang, form).
- Komponen kecil dan dapat dipakai ulang; ekstrak ke `components/ui` bila dipakai ≥ 2 tempat. Props bertipe, tanpa gaya inline hard-coded.
- Galat: lempar `AppError(status, code, message)`; route handler mengubahnya menjadi `{ error: { code, message } }`. Pesan ke pengguna dalam Bahasa Indonesia.
- Cache: halaman publik ISR/`'use cache'` + `cacheTag`; setelah mutasi admin panggil `revalidateTag(tag, 'max')`. Data personal: `no-store`.
- Aksesibilitas: label form, `alt` gambar, fokus terlihat, kontras AA (warna brand diproses `deriveTheme`).
- Performa: gambar via `next/image` (`sizes` benar, `priority` hanya LCP); Recharts/Tiptap/dnd-kit/react-pdf hanya di rute admin lewat `next/dynamic`.
- Commit: Conventional Commits (`feat:`, `fix:`, `chore:` …), satu perubahan logis per commit.

## 7. Cara menambah model baru (mis. `wishlists`)
1. **Migrasi:** `pnpm db:new add_wishlists` → tulis SQL (`bigserial`, FK + indeks, `varchar` status, tanpa enum/CHECK, `timestamptz`). Perbarui `docs/erd.md` (DDL, tabel nilai, diagram).
2. **Seed:** tambahkan data referensi/demo idempoten (`ON CONFLICT DO NOTHING`) bila perlu.
3. **Query:** `src/server/queries/wishlists.ts` — raw SQL berparameter, terima `exec: Db = db`, kembalikan tipe domain (pakai `n()/nn()`).
4. **Validator:** `src/server/validators/wishlists.schema.ts` (zod).
5. **Service:** `src/server/services/wishlist.service.ts` — logika bisnis, transaksi bila multi-tabel.
6. **Route:** `src/app/api/wishlists/route.ts` (+ `[id]/route.ts`) — parse zod → auth → service → respons; `revalidateTag` bila perlu.
7. **UI:** komponen di `components/…`, data via loader/`fetch`. **Tanpa SQL di UI.**
8. **Tes:** unit (validator/logika), integrasi (query+service pada Postgres), e2e bila alur pengguna berubah.
9. **Dokumen:** tambahkan endpoint ke katalog `docs/trd.md §7`.

## 8. Definition of Done
- [ ] Sesuai `docs/prd.md` (kriteria penerimaan) dan tidak melanggar §3.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm check:arch`, `pnpm test`, `pnpm test:int` hijau.
- [ ] Migrasi **maju-saja**, idempoten, kompatibel mundur (expand/contract); seed dijalankan 2× tanpa perubahan data.
- [ ] Input divalidasi zod; otorisasi & kepemilikan diperiksa; tidak ada IDOR.
- [ ] Teks UI Bahasa Indonesia; format Rp & tanggal id-ID; zona WIB.
- [ ] Mobile-first (360 px) dicek; admin responsif; aksesibilitas dasar lolos.
- [ ] Performa: tanpa regresi anggaran (LCP < 2,5 dtk, JS awal ≤ 170 KB gzip); tidak ada N+1; query baru memakai indeks (cek `EXPLAIN`).
- [ ] Cache: tag/revalidasi benar setelah mutasi; data personal tidak ter-cache publik.
- [ ] Tidak ada rahasia/PII di kode, log, atau commit.
- [ ] Dokumen terkait (erd/trd/prd) diperbarui bila kontrak berubah.

## 9. Pointer dokumen
- **Produk, user story, alur, NFR:** `docs/prd.md`
- **Skema DB, indeks, seed, nilai status:** `docs/erd.md` (+ `sql/schema.sql`, `sql/seed.sql`)
- **Arsitektur, aturan teknis, API, Midtrans, Biteship, auth, caching, CI/CD, provisioning:** `docs/trd.md`
- Referensi visual (jangan disalin): `ecommerce_proto/index.html`

## 10. Catatan untuk agen
- Untuk perubahan lintas layer (skema + query + route + UI), buat rencana singkat dulu lalu kerjakan per layer sesuai urutan §7. Satu PR = satu perubahan logis.
- Sebelum menulis query baru, baca `docs/erd.md` untuk nama tabel/kolom/indeks yang ada; jangan mengarang kolom.
- Jalankan perintah di §5 sebelum menyatakan selesai; lampirkan hasilnya di deskripsi PR. Jangan menonaktifkan lint/test untuk meloloskan perubahan.
- Jangan menjalankan migrasi/seed ke database produksi dan jangan memakai `SEED_DEMO=true` di produksi. Gunakan Neon branch atau database lokal untuk uji.
- Bila aturan keras terasa menghalangi tugas, **berhenti dan minta konfirmasi** — jangan mencari jalan pintas.
- Jangan menambahkan dependensi baru (terutama ORM/query builder) tanpa persetujuan; dependensi yang disetujui tercantum di `docs/trd.md §23`.
- Jangan membuat file dokumentasi baru kecuali diminta; perbarui dokumen yang ada.

## Affiliate: atribusi berbasis link
- Atribusi affiliate **hanya lewat link**; jangan membuat input kode referral di keranjang, checkout, atau pendaftaran, dan jangan memakai istilah "kode referral" di UI.
- Setiap affiliate punya slug kustom (`affiliates.ref_slug`, lowercase `a-z0-9-`, unik) yang dapat diubah affiliate maupun admin.
- `ref` boleh ada di URL/halaman mana pun sebagai `?ref=slug` atau `&ref=slug` (juga di query hash). Tangkap di layout publik.
- Setelah mendarat, atribusi berlaku sitewide (semua halaman/produk) dan bertahan sampai link affiliate lain menimpanya (last-click wins) atau `affiliate_cookie_days` (default 30) habis.
- Pesanan menyimpan `orders.affiliate_id`, `affiliate_ref_slug`, `affiliate_click_id`. Klik dicatat di `affiliate_clicks` (`product_id`, `landing_path`).
- Dashboard affiliate berpusat pada link: Link toko saya, slug, cara menyebar link, pembuat link, link per produk, salin/bagikan/QR, statistik per link.

## Profil customer & rekening refund
- Profil dasar customer: `customers.gender` (`L`/`P`, nullable) dan `customers.birth_date` (`date`, nullable). Layar Edit Profil: nama, no. HP, jenis kelamin, tanggal lahir.
- Rekening refund: `customer_bank_accounts`, **satu rekening per customer** (unik `customer_id`): `bank_code` (varchar, mis. `BCA`, `BNI`, `MANDIRI`, `BRI`, `BSI`), `account_number`, `account_holder_name`.
- Refund: `order_refunds` menyimpan snapshot rekening saat diajukan dan menautkan `customer_bank_account_id`. Customer tanpa rekening diminta menambahkannya dulu.
- Nomor rekening tersamar di UI customer (`•••• 3456`); admin melihat nomor lengkap untuk transfer manual lalu menandai `transferred` (customer melihat "Refund selesai"). Jangan log nomor rekening. Disbursement otomatis (Midtrans/Xendit/Flip) opsional di fase lanjut.


## Status pesanan: `paid` (Dibayar) dipisah dari `packing` (Dikemas)
- Alur: `unpaid → paid → packing → shipped → completed`, plus `cancelled`. Nilai sah ada di `docs/erd.md §4`; kolom `varchar` (tanpa enum/CHECK), validasi dengan zod.
- Webhook Midtrans `settlement`/`capture`+`accept` hanya mengubah `unpaid → paid` (isi `paid_at`, kurangi stok final item ready, buat komisi `pending`, tulis riwayat). **Jangan** langsung ke `packing`.
- Admin yang memproses `paid → packing` (isi `packing_at`). Setiap transisi menulis satu baris `order_status_histories`.
- Batal setelah dibayar = refund: `paid`/`packing → cancelled` + `order_refunds`; stok dikembalikan (movement `return`) atau kuota PO dikembalikan.
- Label UI: Belum Bayar, Dibayar, Dikemas, Dikirim, Selesai, Dibatalkan (tab Pesanan Saya memakai keenamnya).

## Skema penjualan Pre-Order (PO)
- Level produk: `products.sale_type` = `ready` (default) atau `preorder`. PO punya `po_close_at` (tanggal tutup, default 23.59 WIB), `po_est_ship_date`, `po_production_days`, `po_quota` (NULL = tanpa batas), `po_ordered_count`.
- **Buka/tutup dihitung**, jangan disimpan sebagai status: terbuka bila `po_close_at > now()` dan kuota belum penuh. Tidak ada cron penutup. Keputusan akhir selalu di server saat checkout.
- **Bayar penuh**, tanpa DP. **Jangan campur** produk PO dan ready dalam satu keranjang/pesanan (`409 MIXED_SALE_TYPE`).
- Kuota dijaga **atomik** dengan `UPDATE products SET po_ordered_count = po_ordered_count + $qty WHERE ... po_close_at > now() AND (po_quota IS NULL OR po_ordered_count + $qty <= po_quota) RETURNING ...`; dikembalikan saat pesanan `cancelled`. Item PO tidak memakai stok varian (`stock_on_hand = 0`).
- Snapshot ke `order_items` (`sale_type`, `po_close_at`, `po_est_ship_date`) dan `orders.has_preorder`/`po_est_ship_date`; mengubah jadwal produk tidak mengubah pesanan lama.
- Pesanan PO yang sudah dibayar tetap `paid` sampai PO ditutup; admin lalu **Mulai produksi** (`paid → packing`, ditolak `409 PO_NOT_CLOSED` bila PO masih buka). Customer hanya bisa refund pesanan PO **sebelum** PO ditutup (`409 PO_REFUND_LOCKED`).
- UI: badge "Pre-Order, tutup {tanggal}", hitung mundur, estimasi kirim, "PO ditutup" (tombol beli nonaktif); admin: form produk (Jenis penjualan, tanggal tutup, estimasi kirim, kuota), filter pesanan Pre-Order, menu Rekap Pre-Order (matriks warna × ukuran dari pesanan sudah dibayar). Tidak ada flash sale.
