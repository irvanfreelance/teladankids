# ERD — Skema Database PostgreSQL (Neon)

> **Produk:** White-label Single-Store E-commerce (PT Lentera Sinergi Prima) · **Brand contoh:** Teladan Kids
> **Versi dokumen:** 1.3 · **Tanggal:** 14 Desember 2026 (v7: status `paid`/Dibayar + skema penjualan Pre-Order) · **Dokumen terkait:** [prd.md](prd.md) · [trd.md](trd.md) · [CLAUDE.md](CLAUDE.md) · [AGENTS.md](AGENTS.md)

Dokumen ini berisi **DDL lengkap** dan **seed realistis** yang sudah dijalankan tiga kali berturut-turut pada PostgreSQL (PGlite 17 + `pg_trgm`) untuk membuktikan idempotensi dan validitas semua foreign key. File SQL yang sama tersedia di `sql/schema.sql` dan `sql/seed.sql` (isinya identik dengan bagian 7 dan 8 di bawah).

---

## 1. Aturan desain (wajib diikuti)

| # | Aturan | Penjelasan |
|---|--------|------------|
| 1 | **PK `bigserial`** | Semua tabel memakai `id bigserial PRIMARY KEY`. **Tidak ada UUID.** Referensi eksternal memakai kode `varchar` terpisah (`order_number`, `payout_number`, `code`, `slug`, `ref_slug`, `sku`). |
| 2 | **Tanpa enum, tanpa `CHECK`** | Kolom bertipe status memakai `varchar`. Nilai yang diizinkan didokumentasikan di komentar DDL dan di tabel bagian 4, dan **divalidasi di aplikasi (zod)**. Alasannya: menambah status baru tidak butuh migrasi `ALTER TYPE`/`DROP CONSTRAINT` dan aman untuk deploy tanpa downtime. |
| 3 | **Semua FK terdeklarasi** | 55 foreign key, tidak ada kolom `*_id` yang menggantung. Tidak ada FK polimorfik (aktor riwayat dipecah menjadi `admin_id` dan `customer_id`). |
| 4 | **Uang = `bigint` rupiah** | Rupiah tidak memakai sen pada transaksi e-commerce; Midtrans (`gross_amount`) dan Biteship menerima/mengembalikan bilangan bulat. `bigint` menghindari error pembulatan `float`, lebih kecil dan lebih cepat daripada `numeric(14,2)`, serta mudah dijumlah di SQL. Persentase (komisi) memakai `numeric(5,2)` lalu dibulatkan `ROUND()` ke rupiah. |
| 5 | **Waktu = `timestamptz`** | Disimpan UTC, ditampilkan di zona `store_settings.timezone` (default `Asia/Jakarta`). |
| 6 | **Soft delete seperlunya** | `deleted_at` pada entitas yang direferensikan data historis: `customers`, `customer_addresses`, `categories`, `products`, `product_variants`, `vouchers`, `affiliates`. Tabel transaksi tidak dihapus. |
| 7 | **Snapshot di transaksi** | `order_items` menyimpan nama, SKU, harga satuan; `orders` menyimpan alamat tujuan dan kurir; `affiliate_commissions` menyimpan aturan yang berlaku. Mengubah katalog/alamat/aturan tidak mengubah riwayat. |
| 8 | **Idempotensi bawaan** | Kunci unik untuk mencegah dobel: `payments.idempotency_key`, `payments.midtrans_order_id`, `payment_notifications.idempotency_key`, `affiliate_commissions(order_id)`, `voucher_usages(voucher_id, order_id)`, `shipment_trackings(shipment_id, event_at, status)`, `inventory_movements.idempotency_key`. |
| 9 | **Single-tenant** | Satu database per toko → **tidak ada kolom `tenant_id`**. `store_settings` dibatasi satu baris dengan `UNIQUE INDEX ((true))`. |

> **Catatan driver:** `bigint` (int8) dikembalikan driver Postgres JavaScript sebagai **string**. Data layer wajib memetakan ke `number` (aman, id/rupiah < 2^53). Lihat [trd.md §6](trd.md).

---

## 2. Diagram ER

Diagram dipecah per domain agar terbaca. Entitas "stub" (hanya `id`) adalah tabel dari domain lain yang direferensikan. Garis `||--o{` = FK wajib (NOT NULL); `|o--o{` = FK opsional (nullable). Setiap diagram hanya menampilkan kolom kunci; daftar kolom lengkap ada di DDL (bagian 7).

#### Diagram A. Identitas, wilayah & pengaturan

```mermaid
erDiagram
  admins {
    bigint id PK
    varchar name
    varchar email
    varchar password_hash
  }
  customers {
    bigint id PK
    varchar name
    varchar email
    varchar google_sub
  }
  customer_addresses {
    bigint id PK
    bigint customer_id FK
    bigint shipping_area_id FK
    varchar label
    varchar recipient_name
    varchar phone
  }
  shipping_areas {
    bigint id PK
    varchar label
    varchar provider
    varchar provider_area_id
  }
  store_settings {
    bigint id PK
    bigint origin_shipping_area_id FK
    varchar store_name
    varchar tagline
    text logo_url
  }
  audit_logs {
    bigint id PK
    bigint admin_id FK
    varchar action
    varchar entity_type
    bigint entity_id
  }
  admins |o--o{ audit_logs : "admin_id"
  shipping_areas ||--o{ customer_addresses : "shipping_area_id"
  customers ||--o{ customer_addresses : "customer_id"
  shipping_areas |o--o{ store_settings : "origin_shipping_area_id"
  customer_bank_accounts {
    bigint id PK
    bigint customer_id FK
    varchar bank_code
    varchar account_number
    varchar account_holder_name
  }
  customers ||--o| customer_bank_accounts : "customer_id"
```

#### Diagram B. Katalog, stok, keranjang & promo

```mermaid
erDiagram
  categories {
    bigint id PK
    bigint parent_id FK
    varchar name
    varchar slug
    text description
  }
  products {
    bigint id PK
    bigint category_id FK
    varchar name
    varchar slug
    varchar status
  }
  product_variants {
    bigint id PK
    bigint product_id FK
    varchar sku
    int stock_on_hand
    varchar color
  }
  product_images {
    bigint id PK
    bigint product_id FK
    bigint variant_id FK
    text url
    varchar alt_text
    int width
  }
  inventory_movements {
    bigint id PK
    bigint variant_id FK
    bigint order_id FK
    bigint admin_id FK
    varchar movement_type
    int quantity_change
    int on_hand_after
  }
  carts {
    bigint id PK
    bigint customer_id FK
    bigint voucher_id FK
    bigint affiliate_id FK
    varchar status
    varchar session_token
    timestamptz expires_at
  }
  cart_items {
    bigint id PK
    bigint cart_id FK
    bigint variant_id FK
    int quantity
    timestamptz created_at
    timestamptz updated_at
  }
  vouchers {
    bigint id PK
    varchar name
    varchar code
    varchar description
  }
  banners {
    bigint id PK
    varchar title
    varchar subtitle
    text image_url
  }
  reviews {
    bigint id PK
    bigint product_id FK
    bigint order_item_id FK
    bigint customer_id FK
    varchar status
    int rating
    varchar reviewer_name
  }
  admins {
    bigint id PK
  }
  affiliates {
    bigint id PK
  }
  customers {
    bigint id PK
  }
  order_items {
    bigint id PK
  }
  orders {
    bigint id PK
  }
  product_variants ||--o{ cart_items : "variant_id"
  carts ||--o{ cart_items : "cart_id"
  vouchers |o--o{ carts : "voucher_id"
  customers |o--o{ carts : "customer_id"
  affiliates |o--o{ carts : "affiliate_id"
  categories |o--o{ categories : "parent_id"
  orders |o--o{ inventory_movements : "order_id"
  admins |o--o{ inventory_movements : "admin_id"
  product_variants ||--o{ inventory_movements : "variant_id"
  product_variants |o--o{ product_images : "variant_id"
  products ||--o{ product_images : "product_id"
  products ||--o{ product_variants : "product_id"
  categories ||--o{ products : "category_id"
  order_items |o--o{ reviews : "order_item_id"
  customers |o--o{ reviews : "customer_id"
  products ||--o{ reviews : "product_id"
```

#### Diagram C. Order, pembayaran & pengiriman

```mermaid
erDiagram
  orders {
    bigint id PK
    bigint customer_id FK
    bigint ship_area_id FK
    bigint voucher_id FK
    bigint affiliate_id FK
    bigint affiliate_click_id FK
    varchar order_number
    varchar status
    bigint grand_total
  }
  order_items {
    bigint id PK
    bigint order_id FK
    bigint product_id FK
    bigint variant_id FK
    varchar sku
    int quantity
    varchar product_name
  }
  order_status_histories {
    bigint id PK
    bigint order_id FK
    bigint admin_id FK
    bigint customer_id FK
    varchar from_status
    varchar to_status
    varchar actor_type
  }
  voucher_usages {
    bigint id PK
    bigint voucher_id FK
    bigint order_id FK
    bigint customer_id FK
    bigint discount_amount
    timestamptz created_at
  }
  payments {
    bigint id PK
    bigint order_id FK
    varchar status
    varchar payment_type
    varchar midtrans_order_id
  }
  payment_notifications {
    bigint id PK
    bigint payment_id FK
    varchar midtrans_order_id
    varchar transaction_id
    varchar transaction_status
  }
  shipments {
    bigint id PK
    bigint order_id FK
    varchar status
    varchar waybill_id
    varchar provider
  }
  shipment_trackings {
    bigint id PK
    bigint shipment_id FK
    varchar status
    varchar description
    varchar location
  }
  admins {
    bigint id PK
  }
  affiliate_clicks {
    bigint id PK
  }
  affiliates {
    bigint id PK
  }
  customers {
    bigint id PK
  }
  product_variants {
    bigint id PK
  }
  products {
    bigint id PK
  }
  shipping_areas {
    bigint id PK
  }
  vouchers {
    bigint id PK
  }
  orders ||--o{ order_items : "order_id"
  product_variants ||--o{ order_items : "variant_id"
  products ||--o{ order_items : "product_id"
  customers |o--o{ order_status_histories : "customer_id"
  admins |o--o{ order_status_histories : "admin_id"
  orders ||--o{ order_status_histories : "order_id"
  affiliates |o--o{ orders : "affiliate_id"
  vouchers |o--o{ orders : "voucher_id"
  customers |o--o{ orders : "customer_id"
  affiliate_clicks |o--o{ orders : "affiliate_click_id"
  shipping_areas ||--o{ orders : "ship_area_id"
  payments |o--o{ payment_notifications : "payment_id"
  orders ||--o{ payments : "order_id"
  shipments ||--o{ shipment_trackings : "shipment_id"
  orders ||--o{ shipments : "order_id"
  customers |o--o{ voucher_usages : "customer_id"
  vouchers ||--o{ voucher_usages : "voucher_id"
  orders ||--o{ voucher_usages : "order_id"
  order_refunds {
    bigint id PK
    bigint order_id FK
    bigint customer_id FK
    bigint customer_bank_account_id FK
    bigint processed_by FK
    varchar refund_number
    bigint amount
    varchar status
  }
  customer_bank_accounts {
    bigint id PK
  }
  orders ||--o{ order_refunds : "order_id"
  customers |o--o{ order_refunds : "customer_id"
  customer_bank_accounts |o--o{ order_refunds : "customer_bank_account_id"
  admins |o--o{ order_refunds : "processed_by"
```

#### Diagram D. Affiliate

```mermaid
erDiagram
  affiliates {
    bigint id PK
    bigint customer_id FK
    varchar name
    varchar ref_slug
    varchar email
  }
  affiliate_commission_rules {
    bigint id PK
    bigint affiliate_id FK
    bigint created_by FK
    varchar commission_type
    numeric percent_value
    bigint fixed_amount
  }
  affiliate_clicks {
    bigint id PK
    bigint affiliate_id FK
    bigint product_id FK
    varchar visitor_id
    varchar landing_path
    varchar referrer
  }
  affiliate_commissions {
    bigint id PK
    bigint affiliate_id FK
    bigint order_id FK
    bigint rule_id FK
    bigint payout_id FK
    varchar status
    bigint commission_amount
    varchar commission_type
  }
  affiliate_payouts {
    bigint id PK
    bigint affiliate_id FK
    bigint processed_by FK
    varchar status
    bigint amount
    varchar payout_number
  }
  promo_materials {
    bigint id PK
    bigint product_id FK
    varchar title
    varchar material_type
    text file_url
  }
  admins {
    bigint id PK
  }
  customers {
    bigint id PK
  }
  orders {
    bigint id PK
  }
  products {
    bigint id PK
  }
  products |o--o{ affiliate_clicks : "product_id"
  affiliates ||--o{ affiliate_clicks : "affiliate_id"
  affiliates |o--o{ affiliate_commission_rules : "affiliate_id"
  admins |o--o{ affiliate_commission_rules : "created_by"
  affiliate_payouts |o--o{ affiliate_commissions : "payout_id"
  affiliate_commission_rules |o--o{ affiliate_commissions : "rule_id"
  orders ||--o{ affiliate_commissions : "order_id"
  affiliates ||--o{ affiliate_commissions : "affiliate_id"
  admins |o--o{ affiliate_payouts : "processed_by"
  affiliates ||--o{ affiliate_payouts : "affiliate_id"
  customers |o--o{ affiliates : "customer_id"
  products |o--o{ promo_materials : "product_id"
```


---

## 3. Deskripsi tabel

### 3.1 Identitas, wilayah & pengaturan

| Tabel | Fungsi | Catatan kunci |
|-------|--------|---------------|
| `admins` | Akun admin (hanya 1 role). | `password_hash` argon2id, `totp_secret_enc` terenkripsi, `session_version` untuk revoke sesi. Unik `lower(email)`. |
| `customers` | Pelanggan, dibuat saat login Google pertama. | Unik `google_sub` dan `lower(email)`. Soft delete. Profil dasar: `gender` (`L`/`P`, nullable) dan `birth_date` (`date`, nullable). |
| `customer_bank_accounts` | Rekening refund customer login. | **Satu rekening per customer** (unik `customer_id`). `bank_code` varchar (`BCA`, `BNI`, `MANDIRI`, `BRI`, `BSI`, …). Nomor rekening disimpan apa adanya, ditampilkan tersamar di UI customer. |
| `shipping_areas` | Cache wilayah dari provider ongkir (Biteship `area_id`). | Unik `(provider, provider_area_id)`; trigram pada `label` untuk autocomplete. |
| `customer_addresses` | Buku alamat customer (CRUD). | Satu alamat default per customer (partial unique index). FK ke `shipping_areas`. |
| `store_settings` | Branding & konfigurasi toko, **tepat 1 baris**. | Warna, vibe preset, font, logo (Blob URL), asal pengiriman, kurir aktif, metode bayar aktif, parameter affiliate. |
| `audit_logs` | Jejak perubahan oleh admin. | `before_data`/`after_data` `jsonb`; indeks per entitas dan per admin. |

### 3.2 Katalog, stok, keranjang & promo

| Tabel | Fungsi | Catatan kunci |
|-------|--------|---------------|
| `categories` | Kategori (hierarki opsional via `parent_id`). | Unik `slug`. |
| `products` | Produk induk (harga dasar, deskripsi Tiptap HTML, SEO). | **Jenis penjualan** `sale_type` `ready`/`preorder`; untuk Pre-Order: `po_close_at` (tanggal/jam tutup), `po_est_ship_date`, `po_production_days`, `po_quota` (NULL = tanpa batas), `po_ordered_count` (kolom cache). Status buka/tutup PO **dihitung** dari `po_close_at` (tidak ada kolom status yang harus dijaga job). Unik `slug`; `rating_avg`, `review_count`, `sold_count` adalah **kolom cache**; `search_text` adalah *generated column* (huruf kecil tanpa tanda baca, sehingga "saad" menemukan "Sa'ad"). |
| `product_variants` | Varian warna × ukuran + stok. | Unik `sku` dan `(product_id, color, size)`. Stok tersedia = `stock_on_hand - stock_reserved`. **Varian produk PO tidak memakai stok** (`stock_on_hand = 0`); batas pesanan PO ada di `products.po_quota`. |
| `product_images` | Galeri gambar (Vercel Blob), urutan lewat dnd-kit. | `variant_id` opsional untuk foto khusus warna. |
| `inventory_movements` | Ledger stok (audit & rekonsiliasi). | `idempotency_key` unik; jumlah `quantity_change` jenis `initial/sale/restock/adjustment/return` = `stock_on_hand`; jenis `reserve/release` = `stock_reserved`. |
| `carts`, `cart_items` | Keranjang customer (DB) dan tamu (`session_token`). | Satu keranjang aktif per customer. Keranjang tamu utamanya di Redis; tabel ini dipakai saat perlu persisten. |
| `vouchers` | Kode promo. | `discount_type`: `percent`/`fixed`/`free_shipping`. Unik `upper(code)`. |
| `voucher_usages` | Pemakaian voucher per pesanan. | Unik `(voucher_id, order_id)`; dasar cek `per_customer_limit`. |
| `banners` | Banner beranda. | Urutan lewat dnd-kit, jadwal tayang opsional. |
| `reviews` | Ulasan produk. | Satu ulasan per `order_item` (partial unique); `order_item_id` null = ulasan impor. |

### 3.3 Order, pembayaran & pengiriman

| Tabel | Fungsi | Catatan kunci |
|-------|--------|---------------|
| `orders` | Header pesanan. | `order_number` unik (`ORD{yymmdd}{seq}` dari `order_number_seq`); `customer_id` null = tamu; status `unpaid → paid → packing → shipped → completed` (+ `cancelled`); `paid_at` (dibayar) dan `packing_at` (mulai diproses/diproduksi) terpisah; `has_preorder` + `po_est_ship_date` (penanda & estimasi kirim PO, snapshot); snapshot alamat & kurir; atribusi link `affiliate_id`/`affiliate_ref_slug` (snapshot slug)/`affiliate_click_id`; diisi otomatis dari cookie link, pembeli tidak mengetik kode. |
| `order_items` | Baris pesanan. | Unik `(order_id, variant_id)`; snapshot nama/harga; snapshot PO `sale_type`, `po_close_at`, `po_est_ship_date` (mengubah jadwal produk tidak mengubah pesanan lama). |
| `order_status_histories` | Riwayat perubahan status. | Aktor: `system/customer/admin/midtrans/biteship`. Satu baris per transisi, termasuk `unpaid → paid` (webhook Midtrans) dan `paid → packing` (admin). |
| `payments` | Satu baris per **percobaan** pembayaran Midtrans. | `midtrans_order_id` = `{order_number}-{attempt}`; `channel_mode` `core`/`snap`; QR/VA/deeplink/snap token. |
| `payment_notifications` | Log webhook Midtrans (append-only). | `signature_valid`, `idempotency_key` unik, `payload jsonb`, `process_result`. |
| `shipments` | Pengiriman per pesanan (1:1). | Unik `(courier_code, waybill_id)` dan `provider_order_id`. |
| `shipment_trackings` | Timeline tracking. | Unik `(shipment_id, event_at, status)` → webhook/polling idempoten. |
| `order_refunds` | Pengajuan refund pesanan yang sudah dibayar (batal setelah bayar / retur). | `refund_number` unik; maks. 1 refund aktif per pesanan (partial unique); snapshot `bank_code`/`account_number`/`account_holder_name` saat diajukan; `status` `requested/approved/transferred/rejected`. |

### 3.4 Affiliate

| Tabel | Fungsi | Catatan kunci |
|-------|--------|---------------|
| `affiliates` | Akun affiliate; login memakai akun Google customer (`customer_id`). | `ref_slug` = slug link yang dipilih affiliate sendiri (lowercase `a-z0-9-`, unik via `lower(ref_slug)`), dipakai di `?ref=slug` / `&ref=slug`. `status`: `pending/active/suspended`. |
| `affiliate_commission_rules` | Aturan komisi: **persen ATAU nominal tetap per penjualan**. | `affiliate_id` null = global. Maks. 1 aturan aktif global dan 1 per affiliate (partial unique). Prioritas: aturan affiliate > global. |
| `affiliate_clicks` | Klik link affiliate (volume tinggi). | `visitor_id` cookie anonim, `ip_hash` (bukan IP asli), `dedupe_key` anti-spam. Kandidat partisi bulanan. |
| `affiliate_commissions` | Komisi per pesanan (1 pesanan = 1 komisi). | Snapshot aturan; `status` `pending/ready/paid/cancelled`; `payout_id` saat diajukan. |
| `affiliate_payouts` | Pengajuan pencairan. | `payout_number` unik; snapshot rekening; `status` `requested/paid/rejected`. |
| `promo_materials` | Materi promosi unduhan affiliate. | File di Vercel Blob; `download_count`. |

---

**Atribusi affiliate berbasis link.** Pembeli tidak pernah mengetik kode. Parameter `ref` (`?ref=slug` atau `&ref=slug`) dapat ditempel di URL/halaman mana pun; klik dicatat di `affiliate_clicks` (`product_id` bila halaman produk, `landing_path`). Atribusi disimpan di cookie selama `store_settings.affiliate_cookie_days` (default 30), berlaku untuk seluruh halaman/produk (sitewide), dan link affiliate lain menimpanya (last-click wins). Saat checkout, pesanan otomatis mengisi `orders.affiliate_id`, `affiliate_ref_slug`, dan `affiliate_click_id`.

## 4. Nilai yang diizinkan (varchar, divalidasi di aplikasi)

| Tabel.kolom | Nilai |
|-------------|-------|
| `products.status` | `draft`, `active`, `archived` |
| `orders.status` | `unpaid` (Belum Bayar), `paid` (Dibayar), `packing` (Dikemas), `shipped` (Dikirim), `completed` (Selesai), `cancelled` (Dibatalkan) |
| `products.sale_type` / `order_items.sale_type` | `ready` (stok tersedia, default), `preorder` (Pre-Order) |
| `order_status_histories.actor_type` | `system`, `customer`, `admin`, `midtrans`, `biteship` |
| `vouchers.discount_type` | `percent`, `fixed`, `free_shipping` |
| `payments.channel_mode` | `core`, `snap` |
| `payments.payment_type` | `qris`, `bank_transfer`, `echannel` (Mandiri Bill), `gopay`, `shopeepay`; mode Snap boleh nilai lain dari Midtrans |
| `payments.bank` | `bca`, `bni`, `bri`, `mandiri`, `permata` |
| `payments.status` | `pending`, `settlement`, `capture`, `deny`, `cancel`, `expire`, `failure`, `refund`, `partial_refund` |
| `payment_notifications.process_result` | `processed`, `duplicate`, `ignored`, `invalid_signature`, `error` |
| `shipments.status` | `pending`, `confirmed`, `picked_up`, `in_transit`, `delivered`, `returned`, `cancelled` |
| `shipment_trackings.source` | `webhook`, `poll`, `manual` |
| `inventory_movements.movement_type` | `initial`, `restock`, `adjustment`, `reserve`, `release`, `sale`, `return` |
| `carts.status` | `active`, `converted`, `abandoned` |
| `reviews.status` | `published`, `hidden` |
| `affiliates.status` | `pending`, `active`, `suspended` |
| `customers.gender` | `L` (laki-laki), `P` (perempuan), `NULL` (belum diisi) |
| `customer_bank_accounts.bank_code` / `order_refunds.bank_code` | `BCA`, `BNI`, `MANDIRI`, `BRI`, `BSI`, `CIMB`, `PERMATA`, `BTN`, `DANAMON`, `OCBC`, `MAYBANK`, `PANIN`, `MEGA`, `JAGO`, `SEABANK`, `LAINNYA` |
| `order_refunds.status` | `requested` (diajukan), `approved` (disetujui), `transferred` (sudah ditransfer = refund selesai), `rejected` (ditolak) |
| `order_refunds.reason_type` | `cancel_paid` (batal setelah dibayar), `return` (retur barang), `other` |
| `affiliate_commission_rules.commission_type` / `affiliate_commissions.commission_type` | `percent`, `fixed` |
| `affiliate_commissions.status` | `pending`, `ready`, `paid`, `cancelled` |
| `affiliate_payouts.status` | `requested`, `paid`, `rejected` |
| `banners.placement` | `home_hero`, `home_middle` |
| `promo_materials.material_type` | `image`, `caption`, `video` |
| `store_settings.vibe_preset` | `Ceria`, `Minimalis`, `Elegan`, `Bold` |
| `store_settings.header_style` | `solid`, `light`, `dark` |

**Transisi status pesanan:** `unpaid → paid` (webhook Midtrans `settlement`/`capture`+`accept`; stok final berkurang, komisi dibuat `pending`), `unpaid → cancelled` (expire/cancel/deny, batal oleh customer, atau job kedaluwarsa; stok/kuota PO dilepas), `paid → packing` (admin memproses; untuk PO hanya setelah PO ditutup), `packing → shipped` (admin input resi / booking Biteship), `shipped → completed` (customer konfirmasi terima atau auto-complete H+N), `paid → cancelled` (refund diajukan customer atau dibatalkan admin; untuk PO customer hanya sebelum `po_close_at`), `packing → cancelled` hanya oleh admin (disertai refund manual). Lihat [prd.md §6](prd.md).

**Skema Pre-Order (PO).** Satu produk dijual sebagai `ready` atau `preorder` (level produk, bukan varian). Aturan:

1. **Buka/tutup dihitung:** PO terbuka bila `sale_type = 'preorder' AND po_close_at > now()` dan kuota belum penuh (`po_quota IS NULL OR po_ordered_count < po_quota`). Tidak ada job penutup; admin bisa menutup lebih awal dengan mengisi `po_close_at = now()`.
2. **Bayar penuh**, tanpa DP. Pesanan PO tetap `paid` sampai PO ditutup; setelah itu admin memulai produksi (`paid → packing`, `packing_at`), lalu `shipped → completed`.
3. **Tidak boleh campur:** satu keranjang/pesanan hanya berisi produk `ready` **atau** `preorder` (divalidasi di aplikasi saat tambah keranjang dan checkout); karena itu `orders.has_preorder` cukup boolean.
4. **Kuota opsional:** `po_quota` (unit) dijaga atomik lewat `po_ordered_count` (lihat §6). Pesanan `cancelled`/kedaluwarsa mengembalikan kuota.
5. **Snapshot:** `order_items.sale_type/po_close_at/po_est_ship_date` menyimpan jadwal saat pesanan dibuat; `orders.po_est_ship_date` = estimasi terlambat di antara item.
6. **Refund:** pesanan PO `paid` boleh dibatalkan/refund customer **hanya sebelum `po_close_at`**; setelah ditutup, refund hanya lewat admin.

---

**Refund & rekening refund.** Customer login menyimpan satu rekening refund di `customer_bank_accounts`. Saat customer mengajukan refund/pembatalan untuk pesanan yang sudah dibayar, aplikasi menyalin rekening tersebut ke `order_refunds` (snapshot `bank_code`, `account_number`, `account_holder_name`) dan menautkan `customer_bank_account_id`, sehingga perubahan rekening kemudian tidak mengubah refund yang sudah diajukan. Bila customer belum punya rekening, ia diminta menambahkannya dulu. Untuk pesanan tamu (`customer_id` null) rekening dicatat manual oleh admin di kolom snapshot. Nomor rekening ditampilkan tersamar di sisi customer (mis. `•••• 3456`); admin melihat nomor lengkap untuk transfer manual, lalu menandai `transferred` (+ `transfer_reference`). Pencairan otomatis lewat disbursement Midtrans (Iris), Xendit, atau Flip bersifat opsional di fase lanjut.

## 5. Strategi indeks (high traffic)

Total **153 indeks** (termasuk PK dan unique). Prinsip:

1. **Setiap FK punya indeks** (diperiksa otomatis pada validasi: hasilnya 0 FK tanpa indeks).
2. **Partial index** `WHERE status='active' AND deleted_at IS NULL` pada `products` → indeks kecil, hanya baris yang tampil di etalase.
3. **Composite index** sesuai pola query nyata (kolom sort di belakang kolom filter).
4. **Trigram GIN** (`pg_trgm`) untuk pencarian nama produk dan label wilayah (`ILIKE '%kata%'`).
5. **Unique index ekspresi** (`lower(email)`, `upper(code)`) → pencarian case-insensitive tanpa `citext`.
6. **Partial unique index** untuk aturan bisnis (satu alamat default, satu keranjang aktif, satu aturan komisi aktif).

| Query kritis | Indeks yang dipakai |
|--------------|--------------------|
| Etalase kategori, urut terlaris/terbaru/termurah | `idx_products_cat_popular` / `_cat_newest` / `_cat_price` |
| Semua produk, urut terlaris/terbaru/termurah | `idx_products_active_popular` / `_active_newest` / `_active_price` |
| Cari produk (`ILIKE`) | `idx_products_name_trgm` |
| Detail produk berdasarkan slug | `uq_products_slug` |
| Varian + stok produk | `idx_variants_product` |
| Pesanan saya (tab status) | `idx_orders_customer_status (customer_id, status, created_at DESC)` |
| Admin: daftar pesanan per status | `idx_orders_status_created` |
| Antrean kerja admin (`paid` + `packing`) | `idx_orders_work_queue` (partial `status IN ('paid','packing')`) |
| Admin: filter pesanan Pre-Order | `idx_orders_preorder` (partial `has_preorder`) |
| Rekap produksi PO per produk/varian | `idx_order_items_po` (partial `sale_type='preorder'`) |
| Daftar produk PO (buka/tutup, urut tanggal tutup) | `idx_products_preorder` (partial `sale_type='preorder'`) |
| Job kedaluwarsa pesanan | `idx_orders_unpaid_expiry` (partial `status='unpaid'`) |
| Cek status tamu (nomor + HP) | `uq_orders_number` + `idx_orders_guest_phone` |
| Webhook Midtrans | `uq_payments_midtrans_order`, `uq_pay_notif_idem` |
| Dashboard affiliate (klik, komisi) | `idx_aff_clicks_aff_time`, `idx_commissions_aff_status` |
| Saldo siap cair | `idx_commissions_ready` (partial) |
| Laporan penjualan per periode | `idx_orders_paid_at` |
| Ulasan produk | `idx_reviews_product` (partial `published`) |

**Operasional:** jalankan `VACUUM (ANALYZE)` terjadwal (Neon autovacuum sudah aktif); pantau `pg_stat_statements`; partisi `affiliate_clicks`, `payment_notifications`, `audit_logs` per bulan bila >50 juta baris; arsipkan `payment_notifications` > 12 bulan.

---

## 6. Pola SQL penting

**Nomor pesanan** (di data layer, dalam transaksi checkout):
```sql
SELECT 'ORD' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYMMDD') || nextval('order_number_seq') AS order_number;
```

**Reservasi stok atomik** (gagal bila stok tidak cukup, tanpa race condition):
```sql
UPDATE product_variants
SET stock_reserved = stock_reserved + $2
WHERE id = $1 AND is_active AND deleted_at IS NULL
  AND stock_on_hand - stock_reserved >= $2
RETURNING id, stock_on_hand, stock_reserved;       -- 0 baris = stok tidak cukup
```

**Pembayaran sukses** (webhook): status `unpaid → paid` + `paid_at`, baris `order_status_histories`; `stock_on_hand -= qty, stock_reserved -= qty` + movement `sale` (hanya item `ready`); **kedaluwarsa/batal sebelum bayar**: `stock_reserved -= qty` + movement `release`; **batal setelah bayar (refund)**: movement `return`. Item PO tidak menyentuh stok.

**Reservasi kuota Pre-Order atomik** (gagal bila PO tutup atau kuota habis, tanpa race condition):
```sql
UPDATE products
SET po_ordered_count = po_ordered_count + $2
WHERE id = $1 AND sale_type = 'preorder' AND status = 'active' AND deleted_at IS NULL
  AND po_close_at > now()
  AND (po_quota IS NULL OR po_ordered_count + $2 <= po_quota)
RETURNING id, po_close_at, po_est_ship_date;        -- 0 baris = PO ditutup / kuota tidak cukup
-- pesanan batal/kedaluwarsa: po_ordered_count = GREATEST(po_ordered_count - qty, 0)
```

**Rekap produksi PO** (per produk & varian, hanya pesanan sudah dibayar):
```sql
SELECT oi.product_id, oi.product_name, oi.variant_label, oi.sku, SUM(oi.quantity) AS qty_produksi
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE oi.sale_type = 'preorder' AND oi.product_id = $1
  AND o.status IN ('paid', 'packing', 'shipped', 'completed')
GROUP BY oi.product_id, oi.product_name, oi.variant_label, oi.sku
ORDER BY oi.variant_label;
```

**Antrean admin pesanan PO yang siap diproduksi** (PO sudah ditutup, masih `paid`):
```sql
SELECT o.order_number, o.paid_at, o.po_est_ship_date
FROM orders o
WHERE o.status = 'paid' AND o.has_preorder
  AND NOT EXISTS (SELECT 1 FROM order_items oi JOIN products p ON p.id = oi.product_id
                  WHERE oi.order_id = o.id AND oi.sale_type = 'preorder' AND p.po_close_at > now())
ORDER BY o.paid_at;
```

**Komisi** (saat pembayaran sukses, idempoten lewat `uq_commissions_order`): lihat query B20 di seed — aturan affiliate aktif didahulukan, jika tidak ada pakai aturan global; basis komisi = `subtotal - discount_total` (ongkir tidak ikut).

**Saldo affiliate:**
```sql
SELECT
  COALESCE(SUM(commission_amount) FILTER (WHERE status = 'pending'), 0) AS pending,
  COALESCE(SUM(commission_amount) FILTER (WHERE status = 'ready' AND payout_id IS NULL), 0) AS available,
  COALESCE(SUM(commission_amount) FILTER (WHERE status = 'ready' AND payout_id IS NOT NULL), 0) AS processing,
  COALESCE(SUM(commission_amount) FILTER (WHERE status = 'paid'), 0) AS paid
FROM affiliate_commissions WHERE affiliate_id = $1;
```

**Pencarian produk:**
```sql
SELECT id, name, slug, base_price FROM products
WHERE status = 'active' AND deleted_at IS NULL AND search_text LIKE '%' || $1 || '%'   -- $1 dinormalisasi di app: huruf kecil, tanpa tanda baca
ORDER BY similarity(search_text, $1) DESC, sold_count DESC LIMIT 24;
```

---

## 7. DDL lengkap (`sql/schema.sql`)

Dijalankan sebagai migrasi `0000_init.sql` lewat `drizzle-kit migrate` (lihat [trd.md §8](trd.md)). Idempoten: `IF NOT EXISTS` di seluruh objek.

```sql
-- =====================================================================
-- White-label Single-Store E-commerce — PostgreSQL 17 (Neon) schema
-- Aturan: PK bigserial | tanpa enum | tanpa CHECK | semua FK terdeklarasi
-- Uang: bigint rupiah | waktu: timestamptz | idempotent (IF NOT EXISTS)
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS payout_number_seq START 1;
CREATE SEQUENCE IF NOT EXISTS refund_number_seq START 1;

-- ---------- IDENTITAS ----------
-- admins: 1 role admin saja. Login email+password (argon2id) + TOTP.
CREATE TABLE IF NOT EXISTS admins (
  id               bigserial PRIMARY KEY,
  email            varchar(255) NOT NULL,
  name             varchar(120) NOT NULL,
  password_hash    varchar(255) NOT NULL,            -- argon2id
  totp_secret_enc  varchar(255),                     -- AES-GCM terenkripsi, null = 2FA belum aktif
  session_version  integer NOT NULL DEFAULT 1,       -- naikkan untuk revoke semua sesi
  is_active        boolean NOT NULL DEFAULT true,
  last_login_at    timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_email ON admins (lower(email));

-- customers: dibuat/di-upsert saat login Google pertama (Auth.js signIn callback)
CREATE TABLE IF NOT EXISTS customers (
  id             bigserial PRIMARY KEY,
  google_sub     varchar(64)  NOT NULL,              -- "sub" dari Google ID token
  email          varchar(255) NOT NULL,
  name           varchar(120) NOT NULL,
  phone          varchar(20),
  gender         varchar(1),                         -- L = laki-laki, P = perempuan, NULL = belum diisi
  birth_date     date,                               -- tanggal lahir (opsional)
  avatar_url     text,
  is_active      boolean NOT NULL DEFAULT true,
  last_login_at  timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customers_google_sub ON customers (google_sub);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customers_email ON customers (lower(email));
-- migrasi idempoten untuk database yang sudah ada
ALTER TABLE customers ADD COLUMN IF NOT EXISTS gender varchar(1);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS birth_date date;

-- ---------- REKENING REFUND CUSTOMER ----------
-- Satu rekening refund tersimpan per customer login (unik customer_id). bank_code: BCA | BNI | MANDIRI | BRI | BSI | CIMB | PERMATA | BTN |
--   DANAMON | OCBC | MAYBANK | PANIN | MEGA | JAGO | SEABANK | LAINNYA (divalidasi di aplikasi).
CREATE TABLE IF NOT EXISTS customer_bank_accounts (
  id                   bigserial PRIMARY KEY,
  customer_id          bigint NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  bank_code            varchar(20)  NOT NULL,
  account_number       varchar(30)  NOT NULL,          -- hanya angka; ditampilkan tersamar di UI customer
  account_holder_name  varchar(120) NOT NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cust_bank_customer ON customer_bank_accounts (customer_id);   -- 1 rekening refund per customer

-- ---------- WILAYAH PENGIRIMAN (cache dari provider ongkir) ----------
CREATE TABLE IF NOT EXISTS shipping_areas (
  id                bigserial PRIMARY KEY,
  provider          varchar(30)  NOT NULL DEFAULT 'biteship',
  provider_area_id  varchar(100) NOT NULL,           -- mis. IDNP9IDNC...IDZ40132
  province          varchar(100) NOT NULL,
  city              varchar(100) NOT NULL,
  district          varchar(100) NOT NULL,
  postal_code       varchar(10)  NOT NULL,
  label             varchar(255) NOT NULL,           -- "Coblong, Kota Bandung, Jawa Barat, 40132"
  cached_at         timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipping_areas_provider ON shipping_areas (provider, provider_area_id);
CREATE INDEX IF NOT EXISTS idx_shipping_areas_postal ON shipping_areas (postal_code);
CREATE INDEX IF NOT EXISTS idx_shipping_areas_label_trgm ON shipping_areas USING gin (lower(label) gin_trgm_ops);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id               bigserial PRIMARY KEY,
  customer_id      bigint NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  shipping_area_id bigint NOT NULL REFERENCES shipping_areas(id) ON DELETE RESTRICT,
  label            varchar(50)  NOT NULL DEFAULT 'Rumah',
  recipient_name   varchar(120) NOT NULL,
  phone            varchar(20)  NOT NULL,
  address_line     text NOT NULL,                    -- jalan, RT/RW, kelurahan, patokan
  latitude         numeric(9,6),
  longitude        numeric(9,6),
  is_default       boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);
CREATE INDEX IF NOT EXISTS idx_cust_addr_customer ON customer_addresses (customer_id, is_default DESC, id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cust_addr_area ON customer_addresses (shipping_area_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cust_addr_default ON customer_addresses (customer_id) WHERE is_default AND deleted_at IS NULL;

-- ---------- PENGATURAN TOKO (tepat 1 baris per deploy) ----------
CREATE TABLE IF NOT EXISTS store_settings (
  id                         bigserial PRIMARY KEY,
  store_name                 varchar(120) NOT NULL,
  tagline                    varchar(200),
  logo_url                   text,
  favicon_url                text,
  og_image_url               text,
  primary_color              varchar(7)  NOT NULL DEFAULT '#3FB8B0',
  secondary_color            varchar(7)  NOT NULL DEFAULT '#F57F35',
  vibe_preset                varchar(20) NOT NULL DEFAULT 'Ceria',   -- Ceria | Minimalis | Elegan | Bold
  border_radius_px           smallint    NOT NULL DEFAULT 16,
  font_family                varchar(60) NOT NULL DEFAULT 'Nunito',
  header_style               varchar(10) NOT NULL DEFAULT 'solid',   -- solid | light | dark
  whatsapp_number            varchar(20),
  contact_email              varchar(255),
  instagram_url              varchar(255),
  origin_shipping_area_id    bigint REFERENCES shipping_areas(id) ON DELETE RESTRICT,
  origin_address_line        text,
  origin_contact_name        varchar(120),
  origin_contact_phone       varchar(20),
  enabled_couriers           varchar(255) NOT NULL DEFAULT 'jne,jnt,sicepat,gojek',  -- CSV kode kurir Biteship
  free_shipping_threshold    bigint,                                 -- null = tidak ada
  order_expiry_minutes       integer NOT NULL DEFAULT 60,            -- batas bayar
  payment_methods_enabled    varchar(255) NOT NULL DEFAULT 'qris,bca_va,bni_va,bri_va,mandiri_va,permata_va,gopay,shopeepay',
  affiliate_enabled          boolean NOT NULL DEFAULT true,
  affiliate_cookie_days      integer NOT NULL DEFAULT 30,          -- masa berlaku atribusi link (hari)
  affiliate_hold_days        integer NOT NULL DEFAULT 2,             -- komisi "siap cair" N hari setelah pesanan selesai
  affiliate_min_payout       bigint  NOT NULL DEFAULT 20000,
  seo_default_title          varchar(160),
  seo_default_description    varchar(300),
  currency_code              varchar(3)  NOT NULL DEFAULT 'IDR',
  timezone                   varchar(40) NOT NULL DEFAULT 'Asia/Jakarta',
  created_at                 timestamptz NOT NULL DEFAULT now(),
  updated_at                 timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_store_settings_single ON store_settings ((true));   -- paksa 1 baris
CREATE INDEX IF NOT EXISTS idx_store_settings_origin ON store_settings (origin_shipping_area_id);

-- ---------- KATALOG ----------
CREATE TABLE IF NOT EXISTS categories (
  id          bigserial PRIMARY KEY,
  parent_id   bigint REFERENCES categories(id) ON DELETE SET NULL,
  name        varchar(100) NOT NULL,
  slug        varchar(120) NOT NULL,
  description text,
  image_url   text,
  sort_order  integer NOT NULL DEFAULT 0,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_slug ON categories (slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories (parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON categories (sort_order, id) WHERE is_active AND deleted_at IS NULL;

-- products.status: draft | active | archived
CREATE TABLE IF NOT EXISTS products (
  id                 bigserial PRIMARY KEY,
  category_id        bigint NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name               varchar(200) NOT NULL,
  slug               varchar(220) NOT NULL,
  short_description  varchar(300),
  description_html   text,                           -- output Tiptap (disanitasi saat simpan)
  base_price         bigint NOT NULL,                -- harga jual (Rp)
  compare_at_price   bigint,                         -- harga coret
  weight_gram        integer NOT NULL DEFAULT 200,
  status             varchar(20) NOT NULL DEFAULT 'draft',
  is_featured        boolean NOT NULL DEFAULT false,
  sold_count         integer NOT NULL DEFAULT 0,
  rating_avg         numeric(3,2) NOT NULL DEFAULT 0,
  review_count       integer NOT NULL DEFAULT 0,
  seo_title          varchar(160),
  seo_description    varchar(300),
  -- skema penjualan: ready (stok ready) | preorder (Pre-Order, bayar penuh di muka, tanpa DP)
  sale_type          varchar(20) NOT NULL DEFAULT 'ready',
  po_close_at        timestamptz,                    -- batas akhir pemesanan PO; setelah ini PO ditutup (dihitung, tanpa status tersimpan)
  po_est_ship_date   date,                           -- estimasi tanggal kirim (info ke pembeli)
  po_production_days integer,                        -- lama produksi (hari), opsional; alternatif perkiraan = po_close_at + n hari
  po_quota           integer,                        -- kuota total unit PO; NULL = tanpa batas
  po_ordered_count   integer NOT NULL DEFAULT 0,     -- unit PO yang sudah dipesan (tidak termasuk pesanan batal/kedaluwarsa)
  -- teks pencarian ternormalisasi: huruf kecil, tanpa tanda baca ("Sa'ad" -> "saad")
  search_text        text GENERATED ALWAYS AS (lower(regexp_replace(name, '[^[:alnum:] ]', '', 'g'))) STORED,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_slug ON products (slug);
-- migrasi idempoten untuk database yang sudah ada (skema Pre-Order)
ALTER TABLE products ADD COLUMN IF NOT EXISTS sale_type varchar(20) NOT NULL DEFAULT 'ready';
ALTER TABLE products ADD COLUMN IF NOT EXISTS po_close_at timestamptz;
ALTER TABLE products ADD COLUMN IF NOT EXISTS po_est_ship_date date;
ALTER TABLE products ADD COLUMN IF NOT EXISTS po_production_days integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS po_quota integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS po_ordered_count integer NOT NULL DEFAULT 0;
-- daftar & job penutupan PO: hanya produk preorder (kecil)
CREATE INDEX IF NOT EXISTS idx_products_preorder ON products (po_close_at, id) WHERE sale_type = 'preorder' AND deleted_at IS NULL;
-- listing kategori: category + active + urutan (partial -> kecil & cepat)
CREATE INDEX IF NOT EXISTS idx_products_cat_newest ON products (category_id, created_at DESC, id DESC) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_cat_popular ON products (category_id, sold_count DESC, id DESC) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_cat_price ON products (category_id, base_price, id) WHERE status = 'active' AND deleted_at IS NULL;
-- listing semua kategori
CREATE INDEX IF NOT EXISTS idx_products_active_newest ON products (created_at DESC, id DESC) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_active_popular ON products (sold_count DESC, id DESC) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_active_price ON products (base_price, id) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_featured ON products (created_at DESC) WHERE is_featured AND status = 'active' AND deleted_at IS NULL;
-- pencarian: trigram (ILIKE '%kata%' & similarity)
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (search_text gin_trgm_ops) WHERE deleted_at IS NULL;
-- admin list
CREATE INDEX IF NOT EXISTS idx_products_admin ON products (status, updated_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS product_variants (
  id               bigserial PRIMARY KEY,
  product_id       bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku              varchar(60) NOT NULL,
  color            varchar(40) NOT NULL,
  size             varchar(20) NOT NULL,             -- S, M, L, XL, All Size
  price_override   bigint,                           -- null = pakai products.base_price
  weight_gram      integer,                          -- null = pakai products.weight_gram
  stock_on_hand    integer NOT NULL DEFAULT 0,       -- fisik di gudang
  stock_reserved   integer NOT NULL DEFAULT 0,       -- dipesan, belum dibayar. tersedia = on_hand - reserved
  sort_order       integer NOT NULL DEFAULT 0,
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_variants_sku ON product_variants (sku);
CREATE UNIQUE INDEX IF NOT EXISTS uq_variants_combo ON product_variants (product_id, color, size);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants (product_id, sort_order) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_variants_low_stock ON product_variants ((stock_on_hand - stock_reserved)) WHERE is_active AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS product_images (
  id          bigserial PRIMARY KEY,
  product_id  bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id  bigint REFERENCES product_variants(id) ON DELETE SET NULL,   -- foto khusus warna (opsional)
  url         text NOT NULL,                         -- Vercel Blob public URL
  alt_text    varchar(200),
  width       integer,
  height      integer,
  sort_order  integer NOT NULL DEFAULT 0,            -- diatur drag & drop (dnd-kit)
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images (product_id, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_product_images_variant ON product_images (variant_id) WHERE variant_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_images_url ON product_images (product_id, url);

-- ---------- PROMO ----------
-- vouchers.discount_type: percent | fixed | free_shipping
CREATE TABLE IF NOT EXISTS vouchers (
  id                   bigserial PRIMARY KEY,
  code                 varchar(30)  NOT NULL,
  name                 varchar(120) NOT NULL,
  description          varchar(300),
  discount_type        varchar(20)  NOT NULL,
  discount_value       bigint NOT NULL,              -- percent: 10 = 10% | fixed/free_shipping: nominal Rp (plafon ongkir)
  max_discount         bigint,                       -- plafon untuk percent
  min_purchase         bigint NOT NULL DEFAULT 0,
  quota_total          integer,                      -- null = tak terbatas
  quota_used           integer NOT NULL DEFAULT 0,
  per_customer_limit   integer NOT NULL DEFAULT 1,
  starts_at            timestamptz,
  ends_at              timestamptz,
  is_public            boolean NOT NULL DEFAULT true, -- tampil di beranda/keranjang
  is_active            boolean NOT NULL DEFAULT true,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  deleted_at           timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_vouchers_code ON vouchers (upper(code));
CREATE INDEX IF NOT EXISTS idx_vouchers_public ON vouchers (ends_at) WHERE is_active AND is_public AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS banners (
  id               bigserial PRIMARY KEY,
  title            varchar(150) NOT NULL,
  subtitle         varchar(250),
  image_url        text NOT NULL,
  mobile_image_url text,
  link_url         varchar(300),
  placement        varchar(30) NOT NULL DEFAULT 'home_hero',   -- home_hero | home_middle
  sort_order       integer NOT NULL DEFAULT 0,
  is_active        boolean NOT NULL DEFAULT true,
  starts_at        timestamptz,
  ends_at          timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_banners_active ON banners (placement, sort_order, id) WHERE is_active;

-- ---------- AFFILIATE (dibuat sebelum orders karena orders mereferensikan) ----------
-- affiliates.status: pending | active | suspended
CREATE TABLE IF NOT EXISTS affiliates (
  id                    bigserial PRIMARY KEY,
  customer_id           bigint REFERENCES customers(id) ON DELETE SET NULL,   -- login = akun Google customer
  ref_slug              varchar(30)  NOT NULL,                                -- slug link affiliate yang dipilih sendiri, huruf kecil [a-z0-9-]; dipakai di ?ref=slug / &ref=slug
  name                  varchar(120) NOT NULL,
  email                 varchar(255) NOT NULL,
  phone                 varchar(20),
  status                varchar(20)  NOT NULL DEFAULT 'pending',
  bank_name             varchar(60),
  bank_account_number   varchar(40),
  bank_account_name     varchar(120),
  approved_at           timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  deleted_at            timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_affiliates_ref_slug ON affiliates (lower(ref_slug));
CREATE UNIQUE INDEX IF NOT EXISTS uq_affiliates_customer ON affiliates (customer_id) WHERE customer_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_affiliates_email ON affiliates (lower(email));
CREATE INDEX IF NOT EXISTS idx_affiliates_status ON affiliates (status, created_at DESC) WHERE deleted_at IS NULL;

-- Aturan komisi. affiliate_id NULL = aturan global. Prioritas: aturan affiliate aktif > global aktif.
-- commission_type: percent | fixed
CREATE TABLE IF NOT EXISTS affiliate_commission_rules (
  id                bigserial PRIMARY KEY,
  affiliate_id      bigint REFERENCES affiliates(id) ON DELETE CASCADE,
  commission_type   varchar(20) NOT NULL,
  percent_value     numeric(5,2),                   -- dipakai jika percent (10.00 = 10%)
  fixed_amount      bigint,                         -- dipakai jika fixed (Rp per penjualan/pesanan)
  is_active         boolean NOT NULL DEFAULT true,
  valid_from        timestamptz,
  valid_until       timestamptz,
  note              varchar(200),
  created_by        bigint REFERENCES admins(id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_comm_rule_affiliate ON affiliate_commission_rules (affiliate_id) WHERE is_active AND affiliate_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_comm_rule_global ON affiliate_commission_rules ((true)) WHERE is_active AND affiliate_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_comm_rule_admin ON affiliate_commission_rules (created_by) WHERE created_by IS NOT NULL;

-- Volume tinggi: pertimbangkan partisi bulanan (PARTITION BY RANGE (created_at)) saat > 50 jt baris.
CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id            bigserial PRIMARY KEY,
  affiliate_id  bigint NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  product_id    bigint REFERENCES products(id) ON DELETE SET NULL,   -- link per produk
  visitor_id    varchar(64) NOT NULL,                                -- cookie anonim
  landing_path  varchar(300) NOT NULL DEFAULT '/',
  referrer      varchar(300),
  user_agent    varchar(300),
  ip_hash       varchar(64),                                         -- sha256(ip+salt), bukan IP asli
  dedupe_key    varchar(100),                                        -- idempotensi/anti-spam (visitor+affiliate+hari)
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_aff_clicks_aff_time ON affiliate_clicks (affiliate_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_aff_clicks_product ON affiliate_clicks (product_id) WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_aff_clicks_visitor ON affiliate_clicks (visitor_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_aff_clicks_dedupe ON affiliate_clicks (dedupe_key) WHERE dedupe_key IS NOT NULL;

-- ---------- ORDER ----------
-- orders.status: unpaid | paid | packing | shipped | completed | cancelled
--   UI: Belum Bayar | Dibayar | Dikemas | Dikirim | Selesai | Dibatalkan
--   alur: unpaid -> paid (webhook settlement) -> packing (admin mulai proses/produksi) -> shipped -> completed; batal: unpaid/paid/packing -> cancelled
CREATE TABLE IF NOT EXISTS orders (
  id                    bigserial PRIMARY KEY,
  order_number          varchar(30) NOT NULL,                    -- publik: ORD{yymmdd}{seq}
  customer_id           bigint REFERENCES customers(id) ON DELETE SET NULL,   -- null = tamu
  guest_name            varchar(120),
  guest_email           varchar(255),
  guest_phone           varchar(20),
  status                varchar(20) NOT NULL DEFAULT 'unpaid',
  -- snapshot alamat tujuan (tidak berubah walau customer edit alamat)
  ship_recipient_name   varchar(120) NOT NULL,
  ship_phone            varchar(20)  NOT NULL,
  ship_address_line     text NOT NULL,
  ship_area_id          bigint NOT NULL REFERENCES shipping_areas(id) ON DELETE RESTRICT,
  ship_city             varchar(100) NOT NULL,                   -- denormalisasi untuk tampilan/laporan
  ship_postal_code      varchar(10)  NOT NULL,
  courier_code          varchar(30)  NOT NULL,
  courier_service       varchar(40)  NOT NULL,
  courier_label         varchar(100) NOT NULL,
  shipping_cost         bigint NOT NULL DEFAULT 0,
  -- voucher & rincian uang (semua Rp, bigint)
  voucher_id            bigint REFERENCES vouchers(id) ON DELETE SET NULL,
  voucher_code          varchar(30),
  subtotal              bigint NOT NULL DEFAULT 0,
  discount_total        bigint NOT NULL DEFAULT 0,               -- potongan harga barang
  shipping_discount     bigint NOT NULL DEFAULT 0,               -- potongan ongkir (voucher free_shipping)
  grand_total           bigint NOT NULL DEFAULT 0,               -- subtotal - discount + shipping - shipping_discount
  total_weight_gram     integer NOT NULL DEFAULT 0,
  -- pre-order: pesanan hanya berisi produk ready ATAU produk PO (tidak dicampur)
  has_preorder          boolean NOT NULL DEFAULT false,
  po_est_ship_date      date,                                    -- estimasi kirim terlambat di antara item PO (snapshot)
  -- afiliasi
  affiliate_id          bigint REFERENCES affiliates(id) ON DELETE SET NULL,
  affiliate_ref_slug    varchar(30),                             -- snapshot slug link saat pesanan dibuat
  affiliate_click_id    bigint REFERENCES affiliate_clicks(id) ON DELETE SET NULL,
  customer_note         varchar(500),
  cancel_reason         varchar(200),
  expires_at            timestamptz,                             -- batas bayar
  paid_at               timestamptz,
  packing_at            timestamptz,                             -- admin mulai memproses/mengemas (atau memulai produksi PO)
  shipped_at            timestamptz,
  completed_at          timestamptz,
  cancelled_at          timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_number ON orders (order_number);
CREATE INDEX IF NOT EXISTS idx_orders_customer_status ON orders (customer_id, status, created_at DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_unpaid_expiry ON orders (expires_at) WHERE status = 'unpaid';
CREATE INDEX IF NOT EXISTS idx_orders_affiliate ON orders (affiliate_id, created_at DESC) WHERE affiliate_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_guest_phone ON orders (guest_phone) WHERE guest_phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_voucher ON orders (voucher_id) WHERE voucher_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_ship_area ON orders (ship_area_id);
CREATE INDEX IF NOT EXISTS idx_orders_aff_click ON orders (affiliate_click_id) WHERE affiliate_click_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_paid_at ON orders (paid_at DESC) WHERE paid_at IS NOT NULL;   -- laporan penjualan
-- antrean kerja admin: pesanan yang sudah dibayar tapi belum dikirim (paid, packing)
CREATE INDEX IF NOT EXISTS idx_orders_work_queue ON orders (status, created_at) WHERE status IN ('paid', 'packing');
ALTER TABLE orders ADD COLUMN IF NOT EXISTS packing_at timestamptz;
-- filter pesanan Pre-Order (kolom ditambah idempoten dulu untuk database lama)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS has_preorder boolean NOT NULL DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS po_est_ship_date date;
CREATE INDEX IF NOT EXISTS idx_orders_preorder ON orders (status, created_at DESC) WHERE has_preorder;

CREATE TABLE IF NOT EXISTS order_items (
  id             bigserial PRIMARY KEY,
  order_id       bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id     bigint NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  variant_id     bigint NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  product_name   varchar(200) NOT NULL,                  -- snapshot
  variant_label  varchar(100) NOT NULL,                  -- "Tosca / M"
  sku            varchar(60)  NOT NULL,
  image_url      text,
  unit_price     bigint  NOT NULL,
  quantity       integer NOT NULL,
  line_total     bigint  NOT NULL,
  weight_gram    integer NOT NULL DEFAULT 0,
  -- snapshot skema penjualan saat pesanan dibuat (tidak berubah walau admin mengubah produk)
  sale_type        varchar(20) NOT NULL DEFAULT 'ready',   -- ready | preorder
  po_close_at      timestamptz,
  po_est_ship_date date,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_items_variant ON order_items (order_id, variant_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_variant ON order_items (variant_id);
-- rekap produksi PO per produk/varian (kolom ditambah idempoten dulu untuk database lama)
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS sale_type varchar(20) NOT NULL DEFAULT 'ready';
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS po_close_at timestamptz;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS po_est_ship_date date;
CREATE INDEX IF NOT EXISTS idx_order_items_po ON order_items (product_id, variant_id) WHERE sale_type = 'preorder';

CREATE TABLE IF NOT EXISTS order_status_histories (
  id            bigserial PRIMARY KEY,
  order_id      bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status   varchar(20),
  to_status     varchar(20) NOT NULL,
  actor_type    varchar(20) NOT NULL DEFAULT 'system',   -- system | customer | admin | midtrans | biteship
  admin_id      bigint REFERENCES admins(id) ON DELETE SET NULL,
  customer_id   bigint REFERENCES customers(id) ON DELETE SET NULL,
  note          varchar(300),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_hist_order ON order_status_histories (order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_order_hist_admin ON order_status_histories (admin_id) WHERE admin_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_hist_customer ON order_status_histories (customer_id) WHERE customer_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS voucher_usages (
  id               bigserial PRIMARY KEY,
  voucher_id       bigint NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
  order_id         bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  customer_id      bigint REFERENCES customers(id) ON DELETE SET NULL,
  discount_amount  bigint NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_voucher_usage_order ON voucher_usages (voucher_id, order_id);
CREATE INDEX IF NOT EXISTS idx_voucher_usage_customer ON voucher_usages (voucher_id, customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_voucher_usage_order ON voucher_usages (order_id);
CREATE INDEX IF NOT EXISTS idx_voucher_usage_cust ON voucher_usages (customer_id) WHERE customer_id IS NOT NULL;

-- ---------- KERANJANG ----------
-- carts.status: active | converted | abandoned. Tamu: session_token (cookie httpOnly).
CREATE TABLE IF NOT EXISTS carts (
  id             bigserial PRIMARY KEY,
  customer_id    bigint REFERENCES customers(id) ON DELETE CASCADE,
  session_token  varchar(64),
  status         varchar(20) NOT NULL DEFAULT 'active',
  voucher_id     bigint REFERENCES vouchers(id) ON DELETE SET NULL,
  affiliate_id   bigint REFERENCES affiliates(id) ON DELETE SET NULL,
  expires_at     timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_customer_active ON carts (customer_id) WHERE status = 'active' AND customer_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_session ON carts (session_token) WHERE session_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_carts_voucher ON carts (voucher_id) WHERE voucher_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_carts_affiliate ON carts (affiliate_id) WHERE affiliate_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_carts_expiry ON carts (expires_at) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS cart_items (
  id          bigserial PRIMARY KEY,
  cart_id     bigint NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  variant_id  bigint NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity    integer NOT NULL DEFAULT 1,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cart_items_variant ON cart_items (cart_id, variant_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_variant ON cart_items (variant_id);

-- ---------- STOK ----------
-- inventory_movements.movement_type: initial | restock | adjustment | reserve | release | sale | return
CREATE TABLE IF NOT EXISTS inventory_movements (
  id               bigserial PRIMARY KEY,
  variant_id       bigint NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  movement_type    varchar(20) NOT NULL,
  quantity_change  integer NOT NULL,                     -- + masuk, - keluar (pada on_hand) / pada reserved untuk reserve & release
  on_hand_after    integer,
  reserved_after   integer,
  order_id         bigint REFERENCES orders(id) ON DELETE SET NULL,
  admin_id         bigint REFERENCES admins(id) ON DELETE SET NULL,
  note             varchar(300),
  idempotency_key  varchar(100),
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_inv_mov_variant ON inventory_movements (variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_mov_order ON inventory_movements (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inv_mov_admin ON inventory_movements (admin_id) WHERE admin_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_inv_mov_idem ON inventory_movements (idempotency_key) WHERE idempotency_key IS NOT NULL;

-- ---------- PEMBAYARAN (Midtrans) ----------
-- payments.status (transaction_status Midtrans): pending | settlement | capture | deny | cancel | expire | failure | refund | partial_refund
-- payments.channel_mode: core | snap
CREATE TABLE IF NOT EXISTS payments (
  id                  bigserial PRIMARY KEY,
  order_id            bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider            varchar(20) NOT NULL DEFAULT 'midtrans',
  channel_mode        varchar(10) NOT NULL DEFAULT 'core',
  attempt             integer NOT NULL DEFAULT 1,
  midtrans_order_id   varchar(60) NOT NULL,              -- {order_number}-{attempt}, unik per percobaan
  transaction_id      varchar(64),                       -- dari Midtrans
  payment_type        varchar(30) NOT NULL,              -- qris | bank_transfer | gopay | shopeepay | (snap: any)
  bank                varchar(20),                       -- bca | bni | bri | mandiri | permata
  status              varchar(20) NOT NULL DEFAULT 'pending',
  fraud_status        varchar(20),
  gross_amount        bigint NOT NULL,
  va_number           varchar(40),
  biller_code         varchar(20),
  bill_key            varchar(40),
  qr_string           text,
  qr_url              text,
  deeplink_url        text,
  snap_token          varchar(100),
  snap_redirect_url   text,
  idempotency_key     varchar(80) NOT NULL,              -- dari checkout, cegah dobel charge
  expires_at          timestamptz,
  paid_at             timestamptz,
  raw_response        jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_midtrans_order ON payments (midtrans_order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_idem ON payments (idempotency_key);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_transaction ON payments (transaction_id) WHERE transaction_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments (order_id, attempt DESC);
CREATE INDEX IF NOT EXISTS idx_payments_pending_expiry ON payments (expires_at) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS payment_notifications (
  id                  bigserial PRIMARY KEY,
  payment_id          bigint REFERENCES payments(id) ON DELETE SET NULL,
  midtrans_order_id   varchar(60) NOT NULL,
  transaction_id      varchar(64),
  transaction_status  varchar(20),
  status_code         varchar(5),
  gross_amount        varchar(20),                       -- persis string dari Midtrans ("157200.00") untuk verifikasi signature
  signature_key       varchar(160),
  signature_valid     boolean NOT NULL DEFAULT false,
  idempotency_key     varchar(100) NOT NULL,             -- sha256(order_id|status_code|transaction_status|gross_amount|transaction_time)
  payload             jsonb NOT NULL,
  process_result      varchar(30),                       -- processed | duplicate | ignored | invalid_signature | error
  error_message       text,
  received_at         timestamptz NOT NULL DEFAULT now(),
  processed_at        timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pay_notif_idem ON payment_notifications (idempotency_key);
CREATE INDEX IF NOT EXISTS idx_pay_notif_payment ON payment_notifications (payment_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_pay_notif_order ON payment_notifications (midtrans_order_id);

-- ---------- PENGIRIMAN ----------
-- shipments.status: pending | confirmed | picked_up | in_transit | delivered | returned | cancelled
CREATE TABLE IF NOT EXISTS shipments (
  id                   bigserial PRIMARY KEY,
  order_id             bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider             varchar(20) NOT NULL DEFAULT 'biteship',
  provider_order_id    varchar(60),
  courier_code         varchar(30) NOT NULL,
  courier_service      varchar(40) NOT NULL,
  waybill_id           varchar(60),                      -- nomor resi
  status               varchar(20) NOT NULL DEFAULT 'pending',
  shipping_cost        bigint NOT NULL DEFAULT 0,
  tracking_url         text,
  estimated_delivery   varchar(40),
  shipped_at           timestamptz,
  delivered_at         timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipments_order ON shipments (order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipments_waybill ON shipments (courier_code, waybill_id) WHERE waybill_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipments_provider_order ON shipments (provider_order_id) WHERE provider_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments (status, updated_at DESC) WHERE status IN ('confirmed','picked_up','in_transit');

CREATE TABLE IF NOT EXISTS shipment_trackings (
  id           bigserial PRIMARY KEY,
  shipment_id  bigint NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status       varchar(30) NOT NULL,
  description  varchar(300) NOT NULL,
  location     varchar(120),
  source       varchar(20) NOT NULL DEFAULT 'webhook',   -- webhook | poll | manual
  event_at     timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipment_tracking_event ON shipment_trackings (shipment_id, event_at, status);
CREATE INDEX IF NOT EXISTS idx_shipment_tracking_time ON shipment_trackings (shipment_id, event_at DESC);

-- ---------- ULASAN ----------
-- reviews.status: published | hidden
CREATE TABLE IF NOT EXISTS reviews (
  id              bigserial PRIMARY KEY,
  product_id      bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_item_id   bigint REFERENCES order_items(id) ON DELETE SET NULL,   -- null = ulasan impor/legacy
  customer_id     bigint REFERENCES customers(id) ON DELETE SET NULL,
  reviewer_name   varchar(80) NOT NULL,                  -- nama tampilan (boleh disamarkan)
  rating          smallint NOT NULL,                     -- 1..5 (divalidasi zod, bukan CHECK)
  comment         text,
  photo_urls      jsonb NOT NULL DEFAULT '[]'::jsonb,
  status          varchar(20) NOT NULL DEFAULT 'published',
  admin_reply     text,
  replied_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reviews_order_item ON reviews (order_item_id) WHERE order_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews (product_id, created_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON reviews (customer_id) WHERE customer_id IS NOT NULL;

-- ---------- AFFILIATE: komisi & payout ----------
-- affiliate_payouts.status: requested | paid | rejected
CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id                   bigserial PRIMARY KEY,
  payout_number        varchar(30) NOT NULL,             -- PYT-YYMM-0001
  affiliate_id         bigint NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  amount               bigint NOT NULL,
  status               varchar(20) NOT NULL DEFAULT 'requested',
  bank_name            varchar(60) NOT NULL,             -- snapshot rekening saat diajukan
  bank_account_number  varchar(40) NOT NULL,
  bank_account_name    varchar(120) NOT NULL,
  transfer_reference   varchar(100),
  admin_note           varchar(300),
  processed_by         bigint REFERENCES admins(id) ON DELETE SET NULL,
  requested_at         timestamptz NOT NULL DEFAULT now(),
  processed_at         timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payouts_number ON affiliate_payouts (payout_number);
CREATE INDEX IF NOT EXISTS idx_payouts_affiliate ON affiliate_payouts (affiliate_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON affiliate_payouts (status, requested_at) WHERE status = 'requested';
CREATE INDEX IF NOT EXISTS idx_payouts_admin ON affiliate_payouts (processed_by) WHERE processed_by IS NOT NULL;

-- affiliate_commissions.status: pending (pesanan dibayar, belum selesai) | ready (siap cair) | paid | cancelled
CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id                 bigserial PRIMARY KEY,
  affiliate_id       bigint NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  order_id           bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  rule_id            bigint REFERENCES affiliate_commission_rules(id) ON DELETE SET NULL,
  payout_id          bigint REFERENCES affiliate_payouts(id) ON DELETE SET NULL,
  commission_type    varchar(20) NOT NULL,               -- snapshot aturan
  percent_value      numeric(5,2),
  fixed_amount       bigint,
  base_amount        bigint NOT NULL,                    -- subtotal - discount_total
  commission_amount  bigint NOT NULL,
  status             varchar(20) NOT NULL DEFAULT 'pending',
  ready_at           timestamptz,
  paid_at            timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_commissions_order ON affiliate_commissions (order_id);   -- 1 pesanan = 1 komisi (idempoten)
CREATE INDEX IF NOT EXISTS idx_commissions_aff_status ON affiliate_commissions (affiliate_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_commissions_payout ON affiliate_commissions (payout_id) WHERE payout_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_commissions_rule ON affiliate_commissions (rule_id) WHERE rule_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_commissions_ready ON affiliate_commissions (affiliate_id) WHERE status = 'ready' AND payout_id IS NULL;

-- promo_materials.material_type: image | caption | video
CREATE TABLE IF NOT EXISTS promo_materials (
  id             bigserial PRIMARY KEY,
  product_id     bigint REFERENCES products(id) ON DELETE SET NULL,
  title          varchar(150) NOT NULL,
  material_type  varchar(20) NOT NULL DEFAULT 'image',
  file_url       text NOT NULL,                          -- Vercel Blob
  thumbnail_url  text,
  caption_html   text,                                   -- Tiptap
  sort_order     integer NOT NULL DEFAULT 0,
  download_count integer NOT NULL DEFAULT 0,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_promo_active ON promo_materials (sort_order, id) WHERE is_active;
CREATE INDEX IF NOT EXISTS idx_promo_product ON promo_materials (product_id) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_promo_file ON promo_materials (file_url);

-- ---------- REFUND ----------
-- order_refunds.status: requested (diajukan) | approved (disetujui) | transferred (sudah ditransfer = refund selesai) | rejected (ditolak)
-- order_refunds.reason_type: cancel_paid (batal setelah dibayar) | return (retur barang) | other
CREATE TABLE IF NOT EXISTS order_refunds (
  id                       bigserial PRIMARY KEY,
  refund_number            varchar(30) NOT NULL,                  -- RF-yymmdd-xxxx dari refund_number_seq
  order_id                 bigint NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  customer_id              bigint REFERENCES customers(id) ON DELETE SET NULL,   -- null = tamu (rekening diisi manual oleh admin)
  customer_bank_account_id bigint REFERENCES customer_bank_accounts(id) ON DELETE SET NULL,  -- rekening tersimpan yang dipakai saat pengajuan
  amount                   bigint NOT NULL,                       -- rupiah
  reason_type              varchar(20) NOT NULL DEFAULT 'cancel_paid',
  reason                   varchar(500),
  status                   varchar(20) NOT NULL DEFAULT 'requested',
  -- snapshot rekening tujuan saat refund diajukan (tidak berubah walau customer mengubah rekeningnya)
  bank_code                varchar(20),
  account_number           varchar(30),
  account_holder_name      varchar(120),
  transfer_reference       varchar(100),                          -- referensi transfer bank dari admin
  admin_note               varchar(300),
  processed_by             bigint REFERENCES admins(id) ON DELETE SET NULL,
  requested_at             timestamptz NOT NULL DEFAULT now(),
  transferred_at           timestamptz,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_refunds_number ON order_refunds (refund_number);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_refunds_open ON order_refunds (order_id) WHERE status <> 'rejected';   -- maks. 1 refund aktif per pesanan
CREATE INDEX IF NOT EXISTS idx_order_refunds_order ON order_refunds (order_id);
CREATE INDEX IF NOT EXISTS idx_order_refunds_customer ON order_refunds (customer_id, requested_at DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_refunds_account ON order_refunds (customer_bank_account_id) WHERE customer_bank_account_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_refunds_status ON order_refunds (status, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_refunds_admin ON order_refunds (processed_by) WHERE processed_by IS NOT NULL;

-- ---------- AUDIT ----------
CREATE TABLE IF NOT EXISTS audit_logs (
  id           bigserial PRIMARY KEY,
  admin_id     bigint REFERENCES admins(id) ON DELETE SET NULL,
  action       varchar(60)  NOT NULL,                    -- product.update, order.status_change, payout.paid, settings.update ...
  entity_type  varchar(40)  NOT NULL,
  entity_id    bigint,
  before_data  jsonb,
  after_data   jsonb,
  ip_address   varchar(45),
  user_agent   varchar(300),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_admin ON audit_logs (admin_id, created_at DESC) WHERE admin_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);

-- ---------- TRIGGER updated_at ----------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admins','customers','customer_addresses','store_settings','categories','products','product_variants',
    'vouchers','banners','affiliates','affiliate_commission_rules','orders','carts','cart_items','payments',
    'shipments','reviews','affiliate_payouts','affiliate_commissions','promo_materials',
    'customer_bank_accounts','order_refunds'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$I', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;
```

---

## 8. Seed (`sql/seed.sql`)

- **Bagian A (referensi)** wajib di semua environment: wilayah asal, `store_settings`, admin awal, kategori, aturan komisi global.
- **Bagian B (demo Teladan Kids)** hanya bila `SEED_DEMO=true` — **jangan di produksi** (beberapa langkah `UPDATE` menghitung ulang kolom turunan seperti total pesanan, stok reservasi, rating).
- Semua `INSERT` memakai kunci natural (`slug`, `sku`, `code`, `email`, `order_number`) dengan `ON CONFLICT DO NOTHING`/`NOT EXISTS`, sehingga tidak bergantung pada nilai `id`. Sequence `order_number_seq` dan `payout_number_seq` disetel dengan `setval(GREATEST(...))`.
- Data fiktif: email `@example.com`, nomor telepon `0812000001xx`, `google_sub` rekaan, Blob URL placeholder `tkdemo.public.blob.vercel-storage.com`. Password admin **bukan** di SQL; seed script men-hash `ADMIN_INITIAL_PASSWORD`.

Isi data demo: 1 toko, 5 kategori, 12 produk (80 varian; 10 ready stock + **2 Pre-Order**: 1 dibuka sampai 31 Jan 2027, 1 sudah ditutup 6 Des 2026), 36 gambar, 4 voucher, 3 banner, 8 customer, 6 alamat, 12 wilayah, 3 affiliate (+3 aturan komisi), 341 klik, 18 pesanan (semua status termasuk **`paid`/Dibayar**; 23 item; 5 pesanan Pre-Order), 18 pembayaran + 17 log webhook (termasuk 1 signature palsu), 8 pengiriman + 36 event tracking, 14 ulasan, 11 komisi, 2 payout, 3 materi promosi, 99 mutasi stok (termasuk `return` untuk pesanan refund), 58 riwayat status, 4 rekening refund, 2 refund.

```sql
-- =====================================================================
-- SEED — idempotent (aman dijalankan berkali-kali)
-- BAGIAN A  : data referensi (dipakai di SEMUA environment, termasuk produksi)
-- BAGIAN B  : data demo Teladan Kids (hanya jika SEED_DEMO=true; JANGAN di produksi)
-- Semua INSERT memakai ON CONFLICT DO NOTHING / NOT EXISTS; kunci natural (slug, sku, code, email).
-- =====================================================================

-- ======================= BAGIAN A: REFERENSI =========================

-- A1. Wilayah (contoh/fiktif; di produksi diisi dari Biteship Maps API `GET /v1/maps/areas`)
INSERT INTO shipping_areas (provider, provider_area_id, province, city, district, postal_code, label) VALUES
 ('biteship','IDNP9IDNC22IDND1004IDZ40291','Jawa Barat','Kota Bandung','Antapani','40291','Antapani, Kota Bandung, Jawa Barat, 40291'),
 ('biteship','IDNP9IDNC22IDND1001IDZ40132','Jawa Barat','Kota Bandung','Coblong','40132','Coblong, Kota Bandung, Jawa Barat, 40132'),
 ('biteship','IDNP9IDNC22IDND1002IDZ40111','Jawa Barat','Kota Bandung','Sumur Bandung','40111','Sumur Bandung, Kota Bandung, Jawa Barat, 40111'),
 ('biteship','IDNP9IDNC22IDND1003IDZ40263','Jawa Barat','Kota Bandung','Lengkong','40263','Lengkong, Kota Bandung, Jawa Barat, 40263'),
 ('biteship','IDNP6IDNC148IDND2001IDZ12110','DKI Jakarta','Jakarta Selatan','Kebayoran Baru','12110','Kebayoran Baru, Jakarta Selatan, DKI Jakarta, 12110'),
 ('biteship','IDNP6IDNC147IDND2002IDZ10310','DKI Jakarta','Jakarta Pusat','Menteng','10310','Menteng, Jakarta Pusat, DKI Jakarta, 10310'),
 ('biteship','IDNP11IDNC50IDND3001IDZ60281','Jawa Timur','Kota Surabaya','Gubeng','60281','Gubeng, Kota Surabaya, Jawa Timur, 60281'),
 ('biteship','IDNP5IDNC20IDND4001IDZ55281','DI Yogyakarta','Kabupaten Sleman','Depok','55281','Depok, Kabupaten Sleman, DI Yogyakarta, 55281'),
 ('biteship','IDNP10IDNC45IDND5001IDZ50263','Jawa Tengah','Kota Semarang','Banyumanik','50263','Banyumanik, Kota Semarang, Jawa Tengah, 50263'),
 ('biteship','IDNP34IDNC30IDND6001IDZ20153','Sumatera Utara','Kota Medan','Medan Baru','20153','Medan Baru, Kota Medan, Sumatera Utara, 20153'),
 ('biteship','IDNP28IDNC60IDND7001IDZ90231','Sulawesi Selatan','Kota Makassar','Panakkukang','90231','Panakkukang, Kota Makassar, Sulawesi Selatan, 90231'),
 ('biteship','IDNP9IDNC30IDND8001IDZ16411','Jawa Barat','Kota Depok','Sukmajaya','16411','Sukmajaya, Kota Depok, Jawa Barat, 16411')
ON CONFLICT DO NOTHING;

-- A2. Pengaturan toko (1 baris). Ganti nilai per klien saat provisioning.
INSERT INTO store_settings (
  store_name, tagline, logo_url, favicon_url, og_image_url, primary_color, secondary_color, vibe_preset,
  border_radius_px, font_family, header_style, whatsapp_number, contact_email, instagram_url,
  origin_shipping_area_id, origin_address_line, origin_contact_name, origin_contact_phone,
  enabled_couriers, free_shipping_threshold, order_expiry_minutes, affiliate_cookie_days, affiliate_hold_days,
  affiliate_min_payout, seo_default_title, seo_default_description)
SELECT 'Teladan Kids', 'Kaos anak pahlawan muslim',
  'https://tkdemo.public.blob.vercel-storage.com/brand/logo.png',
  'https://tkdemo.public.blob.vercel-storage.com/brand/favicon.png',
  'https://tkdemo.public.blob.vercel-storage.com/brand/og-default.jpg',
  '#3FB8B0', '#F57F35', 'Ceria', 16, 'Nunito', 'solid',
  '6281200000000', 'halo@teladankids.example', 'https://www.instagram.com/teladan_kids/',
  a.id, 'Jl. Antapani Lama No. 21 (gudang & pickup)', 'Admin Teladan Kids', '081200000000',
  'jne,jnt,sicepat,gojek', NULL, 60, 30, 2, 20000,
  'Teladan Kids — Kaos Anak Pahlawan Muslim',
  'Kaos anak karakter pahlawan Islam: Sa''ad, Al Fatih, Shalahuddin. Cotton combed 30s, adem, awet, kirim ke seluruh Indonesia.'
FROM shipping_areas a WHERE a.provider = 'biteship' AND a.provider_area_id = 'IDNP9IDNC22IDND1004IDZ40291'
ON CONFLICT DO NOTHING;

-- A3. Admin awal. password_hash HANYA placeholder: seed script Drizzle meng-hash ADMIN_INITIAL_PASSWORD (argon2id)
--     lalu meng-UPDATE hanya jika masih placeholder. Jangan simpan password di repo.
INSERT INTO admins (email, name, password_hash) VALUES
 ('admin@teladankids.example', 'Admin Teladan Kids', '$argon2id$PLACEHOLDER$replaced-by-seed-script')
ON CONFLICT DO NOTHING;

-- A4. Kategori
INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES
 ('Kaos', 'kaos', 'Kaos anak karakter pahlawan muslim', 'https://tkdemo.public.blob.vercel-storage.com/categories/kaos.webp', 1),
 ('Lengan Panjang', 'lengan-panjang', 'Kaos lengan panjang, menutup aurat dan nyaman', 'https://tkdemo.public.blob.vercel-storage.com/categories/lengan-panjang.webp', 2),
 ('Hoodie & Jaket', 'hoodie-jaket', 'Hoodie dan jaket anak', 'https://tkdemo.public.blob.vercel-storage.com/categories/hoodie.webp', 3),
 ('Gamis & Koko', 'gamis-koko', 'Busana muslim anak untuk ibadah dan acara keluarga', 'https://tkdemo.public.blob.vercel-storage.com/categories/gamis-koko.webp', 4),
 ('Aksesori', 'aksesori', 'Topi, tas, dan perlengkapan anak', 'https://tkdemo.public.blob.vercel-storage.com/categories/aksesori.webp', 5)
ON CONFLICT DO NOTHING;

-- A5. Aturan komisi global (10%). Admin dapat mengubah/menambah aturan per affiliate.
INSERT INTO affiliate_commission_rules (affiliate_id, commission_type, percent_value, note)
SELECT NULL, 'percent', 10.00, 'Aturan global default'
WHERE NOT EXISTS (SELECT 1 FROM affiliate_commission_rules WHERE affiliate_id IS NULL AND is_active)
ON CONFLICT DO NOTHING;

-- ======================= BAGIAN B: DEMO ==============================

-- B1. Produk (harga Rp). sold_count = angka tampilan awal.
INSERT INTO products (category_id, name, slug, short_description, description_html, base_price, compare_at_price, weight_gram, status, is_featured, sold_count, seo_title, seo_description, created_at)
SELECT c.id, x.name, x.slug, x.short_desc, x.descr, x.price, x.old_price, x.weight, 'active', x.featured, x.sold, x.name || ' | Teladan Kids', x.short_desc, x.created_at::timestamptz
FROM (VALUES
 ('kaos','Kaos Anak Sa''ad – Sang Pemberani','kaos-anak-saad-sang-pemberani','Kaos anak karakter Sa''ad, cotton combed 30s adem dan lembut.',
  '<p>Kaos anak karakter <strong>Sa''ad</strong>, pahlawan muda penuh keberanian. Bahan cotton combed 30s adem dan lembut, sablon plastisol awet tidak mudah retak.</p><p>Panduan ukuran: S = 2-3 th, M = 4-5 th, L = 6-7 th, XL = 8-9 th.</p>',
  79000,99000,180,true,342,'2026-11-10 09:00+07'),
 ('kaos','Kaos Anak Al Fatih – Sang Penakluk','kaos-anak-al-fatih-sang-penakluk','Kaos anak karakter Al Fatih, jahitan rantai di bahu.',
  '<p>Kaos anak karakter <strong>Al Fatih</strong>. Cotton combed 30s, jahitan rantai di bahu, nyaman dipakai seharian bermain dan mengaji.</p><p>Panduan ukuran: S = 2-3 th, M = 4-5 th, L = 6-7 th, XL = 8-9 th.</p>',
  79000,99000,180,true,287,'2026-11-09 09:00+07'),
 ('kaos','Kaos Anak Shalahuddin – Ksatria Hattin','kaos-anak-shalahuddin-ksatria-hattin','Kaos anak karakter Shalahuddin, warna tidak mudah pudar.',
  '<p>Kaos anak karakter <strong>Shalahuddin</strong>. Cotton combed 30s, warna tidak mudah pudar, desain bersih tanpa gambar berlebihan.</p><p>Panduan ukuran: S = 2-3 th, M = 4-5 th, L = 6-7 th, XL = 8-9 th.</p>',
  79000,99000,180,true,221,'2026-11-08 09:00+07'),
 ('lengan-panjang','Kaos Lengan Panjang Jersey Teladan','kaos-lengan-panjang-jersey-teladan','Kaos lengan panjang model jersey, kerah V, bahu kontras, tanpa garis di lengan.',
  '<p>Kaos lengan panjang model jersey, kerah V dan bahu kontras, <em>tanpa garis di lengan</em>. Cocok untuk anak aktif dan menutup aurat dengan nyaman.</p>',
  109000,129000,230,false,156,'2026-11-07 09:00+07'),
 ('kaos','Paket Hemat 2 Kaos Pahlawan Pilihan','paket-hemat-2-kaos-pahlawan','Beli 2 kaos karakter bebas pilih, lebih hemat.',
  '<p>Beli 2 kaos karakter bebas pilih lebih hemat. Tulis pilihan karakter di catatan pesanan.</p>',
  149000,178000,360,true,98,'2026-11-06 09:00+07'),
 ('hoodie-jaket','Hoodie Anak Teladan Fleece Tebal','hoodie-anak-teladan-fleece-tebal','Hoodie fleece tebal dan hangat dengan kantong kanguru.',
  '<p>Hoodie fleece tebal dan hangat dengan kantong kanguru dan tali serut. Cocok untuk cuaca dingin dan perjalanan.</p>',
  189000,219000,450,false,64,'2026-11-05 09:00+07'),
 ('gamis-koko','Gamis Anak Salma Motif Polkadot','gamis-anak-salma-motif-polkadot','Gamis anak perempuan bahan ceruty lembut, ada karet di pergelangan tangan.',
  '<p>Gamis anak perempuan bahan ceruty lembut dan jatuh, ada karet di pergelangan tangan dan resleting depan ramah busui.</p>',
  159000,189000,400,false,118,'2026-11-04 09:00+07'),
 ('gamis-koko','Setelan Koko Anak Hafidz','setelan-koko-anak-hafidz','Setelan koko anak laki-laki, katun twill adem.',
  '<p>Setelan koko anak laki-laki, atasan dan celana panjang. Bahan katun twill adem, cocok untuk salat Jumat dan acara keluarga.</p>',
  139000,169000,380,false,87,'2026-11-03 09:00+07'),
 ('aksesori','Kupluk Anak Beruang Lucu','kupluk-anak-beruang-lucu','Topi kupluk rajut lembut dengan telinga beruang, all size 1-6 tahun.',
  '<p>Topi kupluk rajut lembut dengan telinga beruang. All size untuk usia 1-6 tahun.</p>',
  79000,95000,80,false,73,'2026-11-02 09:00+07'),
 ('aksesori','Tas Ransel Anak Karakter Teladan','tas-ransel-anak-karakter-teladan','Ransel anak ringan, tahan air, kantong botol minum.',
  '<p>Ransel anak ringan, tahan air, dengan tali punggung empuk dan kantong botol minum. Muat buku TK dan SD kelas rendah.</p>',
  129000,149000,420,false,59,'2026-11-01 09:00+07')
) AS x(cat_slug, name, slug, short_desc, descr, price, old_price, weight, featured, sold, created_at)
JOIN categories c ON c.slug = x.cat_slug
ON CONFLICT DO NOTHING;

-- B1b. Produk Pre-Order (skema penjualan PO, bayar penuh): 1 PO dibuka (tutup 31 Jan 2027), 1 PO sudah ditutup (6 Des 2026).
--      Stok varian PO = 0 (tidak dipakai); batas pemesanan memakai po_quota & po_ordered_count.
INSERT INTO products (category_id, name, slug, short_description, description_html, base_price, compare_at_price, weight_gram, status, is_featured, sold_count,
  sale_type, po_close_at, po_est_ship_date, po_production_days, po_quota, seo_title, seo_description, created_at)
SELECT c.id, x.name, x.slug, x.short_desc, x.descr, x.price, x.old_price, x.weight, 'active', x.featured, 0,
  'preorder', x.close_at::timestamptz, x.est_ship::date, x.prod_days, x.quota, x.name || ' | Teladan Kids', x.short_desc, x.created_at::timestamptz
FROM (VALUES
 ('kaos','Kaos Anak Superhero Muslim – Edisi Lebaran 2027 (Pre-Order)','kaos-anak-superhero-muslim-lebaran-2027','Edisi terbatas Lebaran 2027, dipesan lebih dulu lalu diproduksi.',
  '<p>Kaos anak <strong>Superhero Muslim</strong> edisi Lebaran 2027. Sistem <em>Pre-Order</em>: pesan sebelum tanggal tutup, produksi dimulai setelah PO ditutup, barang dikirim sesuai estimasi.</p><p>Panduan ukuran: S = 2-3 th, M = 4-5 th, L = 6-7 th, XL = 8-9 th.</p>',
  89000,109000,180,true,'2027-01-31 23:59+07','2027-02-20',21,50,'2026-12-05 09:00+07'),
 ('gamis-koko','Setelan Koko Anak Edisi Maulid – Batch 1 (Pre-Order)','setelan-koko-anak-edisi-maulid-batch-1','Setelan koko edisi Maulid, PO Batch 1 sudah ditutup.',
  '<p>Setelan koko anak edisi <strong>Maulid</strong>, atasan dan celana. PO Batch 1 sudah ditutup; pantau batch berikutnya.</p>',
  149000,175000,380,false,'2026-12-06 23:59+07','2026-12-27',21,30,'2026-11-20 09:00+07')
) AS x(cat_slug, name, slug, short_desc, descr, price, old_price, weight, featured, close_at, est_ship, prod_days, quota, created_at)
JOIN categories c ON c.slug = x.cat_slug
ON CONFLICT DO NOTHING;

-- B2. Gambar produk (3 per produk; placeholder URL Vercel Blob)
INSERT INTO product_images (product_id, url, alt_text, width, height, sort_order)
SELECT p.id, 'https://tkdemo.public.blob.vercel-storage.com/products/' || p.slug || '/' || n || '.webp',
       p.name || ' — foto ' || n, 1200, 1200, n
FROM products p CROSS JOIN generate_series(1, 3) AS n
ON CONFLICT DO NOTHING;

-- B3. Varian (warna x ukuran) + stok. Rumus stok deterministik; 2 pengecualian untuk demo "stok habis / menipis".
INSERT INTO product_variants (product_id, sku, color, size, stock_on_hand, sort_order)
SELECT p.id,
       'TK-' || v.code || '-' || split_part(col.c, ':', 2) || '-' || CASE WHEN sz.s = 'All Size' THEN 'ALL' ELSE sz.s END,
       split_part(col.c, ':', 1), sz.s,
       CASE
         WHEN p.sale_type = 'preorder' THEN 0            -- PO: tanpa stok, dibatasi po_quota
         WHEN v.code = 'SAAD' AND split_part(col.c, ':', 2) = 'PTH' AND sz.s = 'XL' THEN 0
         WHEN v.code = 'KOKO' AND split_part(col.c, ':', 2) = 'NVY' AND sz.s = 'XL' THEN 2
         ELSE ((v.n * 5 + (col.ci - 1) * 3 + (sz.si - 1) * 7) % 11) + 4
       END,
       (col.ci - 1) * 10 + sz.si
FROM (VALUES
 (1,'SAAD','kaos-anak-saad-sang-pemberani',        ARRAY['Tosca:TOS','Putih:PTH'],              ARRAY['S','M','L','XL']),
 (2,'FATIH','kaos-anak-al-fatih-sang-penakluk',    ARRAY['Biru Navy:NVY','Putih:PTH'],          ARRAY['S','M','L','XL']),
 (3,'SHLH','kaos-anak-shalahuddin-ksatria-hattin', ARRAY['Tosca Tua:TTU','Mustard:MST'],        ARRAY['S','M','L','XL']),
 (4,'JERSEY','kaos-lengan-panjang-jersey-teladan', ARRAY['Tosca:TOS','Biru Navy:NVY'],          ARRAY['S','M','L','XL']),
 (5,'PAKET','paket-hemat-2-kaos-pahlawan',         ARRAY['Mix Tosca:MXT','Mix Biru:MXB'],       ARRAY['S','M','L','XL']),
 (6,'HOODIE','hoodie-anak-teladan-fleece-tebal',   ARRAY['Mustard:MST','Abu Tua:ABU'],          ARRAY['S','M','L','XL']),
 (7,'GAMIS','gamis-anak-salma-motif-polkadot',     ARRAY['Hitam Polkadot:HPK','Navy Polkadot:NPK'], ARRAY['S','M','L']),
 (8,'KOKO','setelan-koko-anak-hafidz',             ARRAY['Putih:PTH','Navy:NVY'],               ARRAY['S','M','L','XL']),
 (9,'KUPLUK','kupluk-anak-beruang-lucu',           ARRAY['Cokelat:CKL','Krem:KRM'],             ARRAY['All Size']),
 (10,'RANSEL','tas-ransel-anak-karakter-teladan',  ARRAY['Navy:NVY','Tosca:TOS'],               ARRAY['All Size']),
 (11,'LBR27','kaos-anak-superhero-muslim-lebaran-2027', ARRAY['Tosca:TOS','Putih:PTH'],        ARRAY['S','M','L','XL']),
 (12,'KOKOMLD','setelan-koko-anak-edisi-maulid-batch-1', ARRAY['Putih:PTH','Hijau Botol:HJB'], ARRAY['S','M','L'])
) AS v(n, code, slug, colors, sizes)
JOIN products p ON p.slug = v.slug
CROSS JOIN LATERAL unnest(v.colors) WITH ORDINALITY AS col(c, ci)
CROSS JOIN LATERAL unnest(v.sizes)  WITH ORDINALITY AS sz(s, si)
ON CONFLICT DO NOTHING;

-- B4. Voucher
INSERT INTO vouchers (code, name, description, discount_type, discount_value, max_discount, min_purchase, quota_total, per_customer_limit, starts_at, ends_at, is_public, is_active) VALUES
 ('HEMAT10','Diskon 10%','Diskon 10% maks Rp30.000, min. belanja Rp100.000','percent',10,30000,100000,500,1,'2026-11-01 00:00+07','2027-01-31 23:59+07',true,true),
 ('ONGKIR','Gratis Ongkir','Potongan ongkir s.d. Rp15.000, min. belanja Rp75.000','free_shipping',15000,NULL,75000,1000,1,'2026-11-01 00:00+07','2027-01-31 23:59+07',true,true),
 ('TELADAN20','Potongan Rp20.000','Potongan Rp20.000, min. belanja Rp150.000','fixed',20000,NULL,150000,200,1,'2026-11-01 00:00+07','2027-01-31 23:59+07',true,true),
 ('LEBARAN','Promo Lebaran 25%','Diskon 25% maks Rp75.000, min. belanja Rp200.000 (belum aktif)','percent',25,75000,200000,300,1,'2027-03-01 00:00+07','2027-03-30 23:59+07',true,false)
ON CONFLICT DO NOTHING;

-- B5. Banner (tanpa flash sale)
INSERT INTO banners (title, subtitle, image_url, mobile_image_url, link_url, placement, sort_order, is_active)
SELECT x.* FROM (VALUES
 ('PO Batch 1 Dibuka!','Kaos pahlawan muslim untuk si kecil','https://tkdemo.public.blob.vercel-storage.com/banners/po-batch-1.webp','https://tkdemo.public.blob.vercel-storage.com/banners/po-batch-1-m.webp','/produk?kategori=kaos','home_hero',1,true),
 ('Gratis Ongkir','Pakai voucher ONGKIR, min. belanja Rp75.000','https://tkdemo.public.blob.vercel-storage.com/banners/gratis-ongkir.webp','https://tkdemo.public.blob.vercel-storage.com/banners/gratis-ongkir-m.webp','/produk','home_hero',2,true),
 ('Koleksi Pahlawan Muslim','Sa''ad, Al Fatih, dan Shalahuddin','https://tkdemo.public.blob.vercel-storage.com/banners/koleksi-pahlawan.webp','https://tkdemo.public.blob.vercel-storage.com/banners/koleksi-pahlawan-m.webp','/produk?urut=terlaris','home_hero',3,true)
) AS x(title, subtitle, image_url, mobile_image_url, link_url, placement, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM banners b WHERE b.title = x.title);

-- B6. Customer (google_sub fiktif, kontak fiktif)
INSERT INTO customers (google_sub, email, name, phone, gender, birth_date, last_login_at, created_at) VALUES
 ('108400000000000000001','aisyah.putri@example.com','Aisyah Putri','081200000101','P','1992-04-17','2026-12-06 20:40+07','2026-11-20 08:00+07'),
 ('108400000000000000002','ratna.wulandari@example.com','Ratna Wulandari','081200000102','P','1988-09-03','2026-11-29 14:10+07','2026-11-29 14:05+07'),
 ('108400000000000000003','dewi.lestari@example.com','Dewi Lestari','081200000103','P',NULL,'2026-12-04 09:50+07','2026-12-01 19:30+07'),
 ('108400000000000000004','nur.aini@example.com','Nur Aini','081200000104','P','1995-01-26','2026-12-05 20:10+07','2026-12-05 20:05+07'),
 ('108400000000000000005','rizky.pratama@example.com','Rizky Pratama','081200000105','L','1996-07-11','2026-12-06 09:00+07','2026-11-15 10:00+07'),
 ('108400000000000000006','siti.nurhaliza@example.com','Siti Nurhaliza','081200000106','P',NULL,'2026-12-06 08:10+07','2026-11-16 10:00+07'),
 ('108400000000000000007','budi.santoso@example.com','Ustadz Budi Santoso','081200000107','L','1985-12-02','2026-12-05 19:00+07','2026-11-17 10:00+07'),
 ('108400000000000000008','rudi.hartono@example.com','Rudi Hartono','081200000108',NULL,NULL,'2026-12-02 12:00+07','2026-12-02 11:50+07')
ON CONFLICT DO NOTHING;

-- Profil dasar (jenis kelamin & tanggal lahir) untuk seed yang sudah ada sebelumnya
UPDATE customers SET gender = x.g, birth_date = x.b::date
FROM (VALUES ('aisyah.putri@example.com','P','1992-04-17'),('ratna.wulandari@example.com','P','1988-09-03'),('nur.aini@example.com','P','1995-01-26'),
             ('rizky.pratama@example.com','L','1996-07-11'),('budi.santoso@example.com','L','1985-12-02'),('siti.nurhaliza@example.com','P',NULL)) AS x(email, g, b)
WHERE lower(customers.email) = x.email AND customers.gender IS NULL AND customers.birth_date IS NULL;

-- B7. Alamat customer
INSERT INTO customer_addresses (customer_id, shipping_area_id, label, recipient_name, phone, address_line, is_default)
SELECT c.id, a.id, x.label, x.recipient, x.phone, x.line, x.is_default
FROM (VALUES
 ('aisyah.putri@example.com','IDNP9IDNC22IDND1001IDZ40132','Rumah','Aisyah Putri','081200000101','Jl. Kenanga No. 12 RT 03/05, Kel. Lebakgede',true),
 ('aisyah.putri@example.com','IDNP9IDNC22IDND1002IDZ40111','Kantor','Aisyah Putri (Kantor)','081200000101','Jl. Asia Afrika No. 88, Lantai 3',false),
 ('ratna.wulandari@example.com','IDNP6IDNC148IDND2001IDZ12110','Rumah','Ratna Wulandari','081200000102','Jl. Senopati Raya No. 45, Kel. Senayan',true),
 ('dewi.lestari@example.com','IDNP11IDNC50IDND3001IDZ60281','Rumah','Dewi Lestari','081200000103','Jl. Raya Gubeng No. 27, Kel. Gubeng',true),
 ('nur.aini@example.com','IDNP5IDNC20IDND4001IDZ55281','Rumah','Nur Aini','081200000104','Jl. Kaliurang Km 5 No. 9, Caturtunggal',true),
 ('rizky.pratama@example.com','IDNP9IDNC30IDND8001IDZ16411','Rumah','Rizky Pratama','081200000105','Jl. Merdeka No. 18, Kel. Mekarjaya',true)
) AS x(email, area_pid, label, recipient, phone, line, is_default)
JOIN customers c ON lower(c.email) = x.email
JOIN shipping_areas a ON a.provider = 'biteship' AND a.provider_area_id = x.area_pid
WHERE NOT EXISTS (SELECT 1 FROM customer_addresses ca WHERE ca.customer_id = c.id AND ca.label = x.label AND ca.deleted_at IS NULL);

-- B8. Affiliate + aturan komisi per affiliate
INSERT INTO affiliates (customer_id, ref_slug, name, email, phone, status, bank_name, bank_account_number, bank_account_name, approved_at, created_at)
SELECT c.id, x.ref_slug, c.name, c.email, c.phone, 'active', x.bank, x.acc, c.name, x.approved::timestamptz, x.approved::timestamptz
FROM (VALUES
 ('rizky.pratama@example.com','rizky','BCA','1234567890','2026-11-16 09:00+07'),
 ('siti.nurhaliza@example.com','siti','BRI','098701002233','2026-11-17 09:00+07'),
 ('budi.santoso@example.com','budi','Bank Syariah Indonesia','7123456789','2026-11-18 09:00+07')
) AS x(email, ref_slug, bank, acc, approved)
JOIN customers c ON lower(c.email) = x.email
ON CONFLICT DO NOTHING;

INSERT INTO affiliate_commission_rules (affiliate_id, commission_type, percent_value, fixed_amount, note)
SELECT a.id, x.ctype, x.pct, x.fixed, x.note
FROM (VALUES
 ('siti','fixed',NULL::numeric,10000::bigint,'Rp10.000 per penjualan'),
 ('budi','percent',12.00,NULL::bigint,'Komisi 12% (ustadz/komunitas)')
) AS x(ref_slug, ctype, pct, fixed, note)
JOIN affiliates a ON lower(a.ref_slug) = x.ref_slug
WHERE NOT EXISTS (SELECT 1 FROM affiliate_commission_rules r WHERE r.affiliate_id = a.id AND r.is_active)
ON CONFLICT DO NOTHING;

-- B9. Klik affiliate: 184 / 96 / 61 klik selama 20 Nov – 6 Des 2026 (deterministik)
INSERT INTO affiliate_clicks (affiliate_id, product_id, visitor_id, landing_path, referrer, user_agent, ip_hash, dedupe_key, created_at)
SELECT a.id,
       CASE WHEN n % 3 = 0 THEN (SELECT p.id FROM products p ORDER BY p.id OFFSET (n % 10) LIMIT 1) END,
       md5('visitor-' || a.ref_slug || '-' || n),
       CASE WHEN n % 3 = 0 THEN '/produk/kaos-anak-saad-sang-pemberani' ELSE '/' END,
       CASE n % 4 WHEN 0 THEN 'https://www.instagram.com/' WHEN 1 THEN 'https://wa.me/' WHEN 2 THEN 'https://www.tiktok.com/' ELSE NULL END,
       'Mozilla/5.0 (Linux; Android 14) Mobile Safari/537.36',
       encode(sha256(convert_to('ip-' || a.ref_slug || '-' || n, 'UTF8')), 'hex'),
       'seed-click-' || a.ref_slug || '-' || n,
       '2026-11-20 06:00+07'::timestamptz + (n * (1425600.0 / t.total)) * interval '1 second'
FROM (VALUES ('rizky',184),('siti',96),('budi',61)) AS t(ref_slug, total)
JOIN affiliates a ON lower(a.ref_slug) = t.ref_slug
CROSS JOIN LATERAL generate_series(1, t.total) AS n
ON CONFLICT DO NOTHING;

-- B10. Materi promosi (Vercel Blob)
INSERT INTO promo_materials (product_id, title, material_type, file_url, thumbnail_url, caption_html, sort_order)
SELECT NULL, x.title, 'image', x.file_url, x.thumb, x.caption, x.sort_order
FROM (VALUES
 ('Banner Feed 1:1','https://tkdemo.public.blob.vercel-storage.com/promo/banner-feed-1x1.png','https://tkdemo.public.blob.vercel-storage.com/promo/banner-feed-1x1-thumb.webp','<p>Si kecil suka cerita pahlawan Islam? 🌟 Kaos karakter keren, bahan adem. Order via link di bio!</p>',1),
 ('Banner Promo PO','https://tkdemo.public.blob.vercel-storage.com/promo/banner-promo-po.png','https://tkdemo.public.blob.vercel-storage.com/promo/banner-promo-po-thumb.webp','<p>PO Batch 1 sudah dibuka! Kuota terbatas, amankan ukuran anak kamu sekarang 👕✨</p>',2),
 ('Banner Ramadhan','https://tkdemo.public.blob.vercel-storage.com/promo/banner-ramadhan.png','https://tkdemo.public.blob.vercel-storage.com/promo/banner-ramadhan-thumb.webp','<p>Cari kado lebaran untuk anak? Ada kaos, koko dan gamis lucu. Cek koleksinya ya!</p>',3)
) AS x(title, file_url, thumb, caption, sort_order)
ON CONFLICT DO NOTHING;

-- B11. Pesanan (18 pesanan, semua status termasuk paid/Dibayar dan 5 pesanan Pre-Order). Nomor: ORD{yymmdd}{seq}, seq dari order_number_seq.
--      Total dihitung setelah item dimasukkan (B12).
INSERT INTO orders (order_number, customer_id, guest_name, guest_email, guest_phone, status,
  ship_recipient_name, ship_phone, ship_address_line, ship_area_id, ship_city, ship_postal_code,
  courier_code, courier_service, courier_label, shipping_cost,
  voucher_id, voucher_code, discount_total, shipping_discount,
  affiliate_id, affiliate_ref_slug, customer_note, cancel_reason,
  expires_at, paid_at, shipped_at, completed_at, cancelled_at, created_at)
SELECT x.order_number, c.id, x.guest_name, x.guest_email, x.guest_phone, x.status,
  x.recipient, x.phone, x.line, a.id, a.city, a.postal_code,
  x.courier_code, x.courier_service, x.courier_label, x.ship_cost,
  v.id, v.code, x.discount, x.ship_discount,
  af.id, af.ref_slug, x.note, x.cancel_reason,
  x.created_at::timestamptz + interval '60 minutes',
  x.paid_at::timestamptz, x.shipped_at::timestamptz, x.completed_at::timestamptz, x.cancelled_at::timestamptz, x.created_at::timestamptz
FROM (VALUES
 -- no, cust_email, guest_name, guest_email, guest_phone, status, recipient, phone, line, area_pid, courier, service, label, ship, voucher, disc, shipdisc, aff, note, cancel_reason, created, paid, shipped, completed, cancelled
 ('ORD2611251001','aisyah.putri@example.com',NULL,NULL,NULL,'completed','Aisyah Putri','081200000101','Jl. Kenanga No. 12 RT 03/05, Kel. Lebakgede','IDNP9IDNC22IDND1001IDZ40132','jnt','ez','J&T EZ (Hemat)',9000,NULL,0,0,'siti',NULL,NULL,'2026-11-25 09:05+07','2026-11-25 09:12+07','2026-11-26 10:00+07','2026-11-29 13:40+07',NULL),
 ('ORD2611261002',NULL,'Hendra Saputra','hendra.s@example.com','081200000201','completed','Hendra Saputra','081200000201','Jl. Gatot Subroto No. 77, Kel. Medan Baru','IDNP34IDNC30IDND6001IDZ20153','jne','reg','JNE REG',15000,NULL,0,0,'siti',NULL,NULL,'2026-11-26 08:30+07','2026-11-26 08:41+07','2026-11-27 09:30+07','2026-11-30 15:20+07',NULL),
 ('ORD2611271003','aisyah.putri@example.com',NULL,NULL,NULL,'completed','Aisyah Putri','081200000101','Jl. Kenanga No. 12 RT 03/05, Kel. Lebakgede','IDNP9IDNC22IDND1001IDZ40132','jne','reg','JNE REG',15000,'HEMAT10',15800,0,'rizky',NULL,NULL,'2026-11-27 10:15+07','2026-11-27 10:22+07','2026-11-28 13:00+07','2026-12-01 16:30+07',NULL),
 ('ORD2611291004','ratna.wulandari@example.com',NULL,NULL,NULL,'completed','Ratna Wulandari','081200000102','Jl. Senopati Raya No. 45, Kel. Senayan','IDNP6IDNC148IDND2001IDZ12110','jne','reg','JNE REG',15000,'HEMAT10',23700,0,'rizky','Tolong dibungkus rapi ya',NULL,'2026-11-29 14:20+07','2026-11-29 14:31+07','2026-11-30 10:10+07','2026-12-03 11:45+07',NULL),
 ('ORD2611301005',NULL,'Rina Marlina','rina.m@example.com','081200000202','completed','Rina Marlina','081200000202','Jl. Burangrang No. 8, Kel. Burangrang','IDNP9IDNC22IDND1003IDZ40263','gojek','instant','GoSend Instan',35000,NULL,0,0,'rizky',NULL,NULL,'2026-11-30 13:00+07','2026-11-30 13:04+07','2026-11-30 17:30+07','2026-11-30 19:10+07',NULL),
 ('ORD2612011006','dewi.lestari@example.com',NULL,NULL,NULL,'completed','Dewi Lestari','081200000103','Jl. Raya Gubeng No. 27, Kel. Gubeng','IDNP11IDNC50IDND3001IDZ60281','jne','reg','JNE REG',15000,'TELADAN20',20000,0,'siti',NULL,NULL,'2026-12-01 19:40+07','2026-12-01 19:48+07','2026-12-02 14:00+07','2026-12-04 10:05+07',NULL),
 ('ORD2612031007','aisyah.putri@example.com',NULL,NULL,NULL,'cancelled','Aisyah Putri','081200000101','Jl. Kenanga No. 12 RT 03/05, Kel. Lebakgede','IDNP9IDNC22IDND1001IDZ40132','jnt','ez','J&T EZ (Hemat)',9000,NULL,0,0,NULL,NULL,'Pembayaran kedaluwarsa','2026-12-03 08:00+07',NULL,NULL,NULL,'2026-12-03 09:00+07'),
 ('ORD2612041008',NULL,'Fajar Nugroho','fajar.n@example.com','081200000203','shipped','Fajar Nugroho','081200000203','Jl. Cikini Raya No. 31, Kel. Cikini','IDNP6IDNC147IDND2002IDZ10310','jnt','ez','J&T EZ (Hemat)',9000,NULL,0,0,'rizky',NULL,NULL,'2026-12-04 11:10+07','2026-12-04 11:20+07','2026-12-05 09:00+07',NULL,NULL),
 ('ORD2612041009','aisyah.putri@example.com',NULL,NULL,NULL,'shipped','Aisyah Putri (Kantor)','081200000101','Jl. Asia Afrika No. 88, Lantai 3','IDNP9IDNC22IDND1002IDZ40111','jne','reg','JNE REG',15000,NULL,0,0,'budi',NULL,NULL,'2026-12-04 16:30+07','2026-12-04 16:41+07','2026-12-05 11:15+07',NULL,NULL),
 ('ORD2612051010','aisyah.putri@example.com',NULL,NULL,NULL,'cancelled','Aisyah Putri','081200000101','Jl. Kenanga No. 12 RT 03/05, Kel. Lebakgede','IDNP9IDNC22IDND1001IDZ40132','jne','reg','JNE REG',15000,NULL,0,0,NULL,NULL,'Refund diajukan: salah pilih warna','2026-12-05 09:45+07','2026-12-05 09:52+07',NULL,NULL,'2026-12-06 11:20+07'),
 ('ORD2612051011','nur.aini@example.com',NULL,NULL,NULL,'packing','Nur Aini','081200000104','Jl. Kaliurang Km 5 No. 9, Caturtunggal','IDNP5IDNC20IDND4001IDZ55281','jne','reg','JNE REG',15000,'ONGKIR',0,15000,'budi',NULL,NULL,'2026-12-05 20:15+07','2026-12-05 20:25+07',NULL,NULL,NULL),
 ('ORD2612061012',NULL,'Maya Sari','maya.s@example.com','081200000204','paid','Maya Sari','081200000204','Jl. AP Pettarani No. 102, Kel. Tamamaung','IDNP28IDNC60IDND7001IDZ90231','jne','reg','JNE REG',15000,'HEMAT10',23700,0,NULL,NULL,NULL,'2026-12-06 14:30+07','2026-12-06 14:39+07',NULL,NULL,NULL),
 ('ORD2612061013','aisyah.putri@example.com',NULL,NULL,NULL,'unpaid','Aisyah Putri','081200000101','Jl. Kenanga No. 12 RT 03/05, Kel. Lebakgede','IDNP9IDNC22IDND1001IDZ40132','jnt','ez','J&T EZ (Hemat)',9000,NULL,0,0,NULL,NULL,NULL,'2026-12-06 20:50+07',NULL,NULL,NULL,NULL),
 ('ORD2612061014','ratna.wulandari@example.com',NULL,NULL,NULL,'paid','Ratna Wulandari','081200000102','Jl. Senopati Raya No. 45, Kel. Senayan','IDNP6IDNC148IDND2001IDZ12110','jne','reg','JNE REG',15000,NULL,0,0,'siti','PO Lebaran, tolong dikemas rapi',NULL,'2026-12-06 21:10+07','2026-12-06 21:18+07',NULL,NULL,NULL),
 ('ORD2612061015',NULL,'Dian Pratiwi','dian.p@example.com','081200000205','unpaid','Dian Pratiwi','081200000205','Jl. Pemuda No. 12, Kel. Braga','IDNP9IDNC22IDND1002IDZ40111','jnt','ez','J&T EZ (Hemat)',9000,NULL,0,0,NULL,NULL,NULL,'2026-12-06 21:40+07',NULL,NULL,NULL,NULL),
 ('ORD2612061016','nur.aini@example.com',NULL,NULL,NULL,'paid','Nur Aini','081200000104','Jl. Kaliurang Km 5 No. 9, Caturtunggal','IDNP5IDNC20IDND4001IDZ55281','jne','reg','JNE REG',15000,NULL,0,0,NULL,NULL,NULL,'2026-12-06 22:05+07','2026-12-06 22:12+07',NULL,NULL,NULL),
 ('ORD2612061017',NULL,'Hendra Saputra','hendra.s@example.com','081200000201','cancelled','Hendra Saputra','081200000201','Jl. Gatot Subroto No. 77, Kel. Medan Baru','IDNP34IDNC30IDND6001IDZ20153','jne','reg','JNE REG',15000,NULL,0,0,NULL,NULL,'Pembayaran kedaluwarsa','2026-12-06 22:30+07',NULL,NULL,NULL,'2026-12-06 23:30+07'),
 ('ORD2612061018',NULL,'Rina Marlina','rina.m@example.com','081200000202','paid','Rina Marlina','081200000202','Jl. Burangrang No. 8, Kel. Burangrang','IDNP9IDNC22IDND1003IDZ40263','jnt','ez','J&T EZ (Hemat)',9000,NULL,0,0,'rizky',NULL,NULL,'2026-12-06 23:20+07','2026-12-06 23:26+07',NULL,NULL,NULL)
) AS x(order_number, cust_email, guest_name, guest_email, guest_phone, status, recipient, phone, line, area_pid,
       courier_code, courier_service, courier_label, ship_cost, voucher, discount, ship_discount, aff, note, cancel_reason,
       created_at, paid_at, shipped_at, completed_at, cancelled_at)
LEFT JOIN customers c ON lower(c.email) = x.cust_email
JOIN shipping_areas a ON a.provider = 'biteship' AND a.provider_area_id = x.area_pid
LEFT JOIN vouchers v ON upper(v.code) = x.voucher
LEFT JOIN affiliates af ON lower(af.ref_slug) = x.aff
ON CONFLICT DO NOTHING;
SELECT setval('order_number_seq', GREATEST((SELECT last_value FROM order_number_seq), 1018));

-- B12. Item pesanan (snapshot nama/harga dari katalog) + total pesanan
INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_label, sku, image_url, unit_price, quantity, line_total, weight_gram,
  sale_type, po_close_at, po_est_ship_date)
SELECT o.id, p.id, v.id, p.name, v.color || ' / ' || v.size, v.sku,
       'https://tkdemo.public.blob.vercel-storage.com/products/' || p.slug || '/1.webp',
       COALESCE(v.price_override, p.base_price), x.qty, COALESCE(v.price_override, p.base_price) * x.qty,
       COALESCE(v.weight_gram, p.weight_gram) * x.qty,
       p.sale_type, CASE WHEN p.sale_type = 'preorder' THEN p.po_close_at END, CASE WHEN p.sale_type = 'preorder' THEN p.po_est_ship_date END
FROM (VALUES
 ('ORD2611251001','TK-GAMIS-HPK-M',1),
 ('ORD2611261002','TK-SHLH-MST-XL',1), ('ORD2611261002','TK-FATIH-PTH-L',1),
 ('ORD2611271003','TK-SAAD-TOS-M',1),  ('ORD2611271003','TK-FATIH-PTH-M',1),
 ('ORD2611291004','TK-SAAD-TOS-S',2),  ('ORD2611291004','TK-SHLH-TTU-S',1),
 ('ORD2611301005','TK-PAKET-MXT-M',1),
 ('ORD2612011006','TK-HOODIE-MST-M',1),
 ('ORD2612031007','TK-KUPLUK-KRM-ALL',1),
 ('ORD2612041008','TK-KOKO-PTH-M',1),  ('ORD2612041008','TK-RANSEL-NVY-ALL',1),
 ('ORD2612041009','TK-SHLH-MST-L',2),
 ('ORD2612051010','TK-JERSEY-TOS-M',1),
 ('ORD2612051011','TK-FATIH-NVY-M',2),
 ('ORD2612061012','TK-SAAD-PTH-L',3),
 ('ORD2612061013','TK-KOKO-NVY-S',1),
 -- Pre-Order
 ('ORD2612061014','TK-LBR27-TOS-M',2), ('ORD2612061014','TK-LBR27-PTH-S',1),
 ('ORD2612061015','TK-LBR27-TOS-L',1),
 ('ORD2612061016','TK-KOKOMLD-PTH-M',1),
 ('ORD2612061017','TK-KOKOMLD-HJB-S',1),
 ('ORD2612061018','TK-KOKOMLD-PTH-L',2)
) AS x(order_number, sku, qty)
JOIN orders o ON o.order_number = x.order_number
JOIN product_variants v ON v.sku = x.sku
JOIN products p ON p.id = v.product_id
ON CONFLICT DO NOTHING;

UPDATE orders o
SET subtotal = s.sub,
    total_weight_gram = s.w,
    grand_total = s.sub - o.discount_total + o.shipping_cost - o.shipping_discount
FROM (SELECT order_id, sum(line_total) AS sub, sum(weight_gram) AS w FROM order_items GROUP BY order_id) s
WHERE s.order_id = o.id
  AND (o.subtotal, o.grand_total) IS DISTINCT FROM (s.sub, s.sub - o.discount_total + o.shipping_cost - o.shipping_discount);

-- Tandai pesanan Pre-Order + estimasi kirim terlambat; hitung penggunaan kuota PO (tidak termasuk pesanan batal/kedaluwarsa)
UPDATE orders o SET has_preorder = true, po_est_ship_date = s.d
FROM (SELECT order_id, max(po_est_ship_date) AS d FROM order_items WHERE sale_type = 'preorder' GROUP BY order_id) s
WHERE s.order_id = o.id AND (o.has_preorder, o.po_est_ship_date) IS DISTINCT FROM (true, s.d);
UPDATE products p SET po_ordered_count = s.q
FROM (SELECT oi.product_id, sum(oi.quantity)::int AS q FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.sale_type = 'preorder' AND o.status <> 'cancelled' GROUP BY oi.product_id) s
WHERE s.product_id = p.id AND p.po_ordered_count IS DISTINCT FROM s.q;
UPDATE orders SET packing_at = paid_at + interval '3 hours'
WHERE packing_at IS NULL AND paid_at IS NOT NULL AND status IN ('packing', 'shipped', 'completed');

-- B13. Riwayat status (diturunkan dari timestamp pesanan)
INSERT INTO order_status_histories (order_id, from_status, to_status, actor_type, note, created_at)
SELECT o.id, h.from_status, h.to_status, h.actor, h.note, h.at
FROM orders o
CROSS JOIN LATERAL (VALUES
 (NULL::varchar,   'unpaid',    'system',   'Pesanan dibuat, menunggu pembayaran',  o.created_at),
 ('unpaid'::varchar,'paid',     'midtrans', 'Pembayaran diterima',                  o.paid_at),
 ('paid'::varchar,'packing',     'admin',    CASE WHEN o.has_preorder THEN 'Produksi/pengemasan PO dimulai' ELSE 'Pesanan mulai dikemas' END, o.packing_at),
 ('packing'::varchar,'shipped',  'admin',    'Pesanan diserahkan ke kurir',          o.shipped_at),
 ('shipped'::varchar,'completed','customer', 'Pesanan diterima pembeli',             o.completed_at),
 (CASE WHEN o.paid_at IS NOT NULL THEN 'paid' ELSE 'unpaid' END::varchar,'cancelled',
  CASE WHEN o.paid_at IS NOT NULL THEN 'customer' ELSE 'system' END, o.cancel_reason, o.cancelled_at)
) AS h(from_status, to_status, actor, note, at)
WHERE h.at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM order_status_histories x WHERE x.order_id = o.id AND x.to_status = h.to_status);

-- B14. Pemakaian voucher + kuota
INSERT INTO voucher_usages (voucher_id, order_id, customer_id, discount_amount, created_at)
SELECT o.voucher_id, o.id, o.customer_id, o.discount_total + o.shipping_discount, o.paid_at
FROM orders o WHERE o.voucher_id IS NOT NULL AND o.paid_at IS NOT NULL
ON CONFLICT DO NOTHING;
UPDATE vouchers v SET quota_used = u.n
FROM (SELECT voucher_id, count(*)::int AS n FROM voucher_usages GROUP BY voucher_id) u
WHERE u.voucher_id = v.id AND v.quota_used IS DISTINCT FROM u.n;

-- B15. Pembayaran Midtrans (1 percobaan per pesanan). Core API utama; ORD2611261002-1 memakai Snap (fallback).
INSERT INTO payments (order_id, channel_mode, attempt, midtrans_order_id, transaction_id, payment_type, bank, status, fraud_status,
  gross_amount, va_number, biller_code, bill_key, qr_string, qr_url, snap_token, snap_redirect_url, idempotency_key,
  expires_at, paid_at, raw_response, created_at)
SELECT o.id, x.mode, 1, o.order_number || '-1', md5('seed-trx-' || o.order_number)::uuid::text, x.ptype, x.bank,
  CASE WHEN o.paid_at IS NOT NULL THEN 'settlement' WHEN o.status = 'cancelled' THEN 'expire' ELSE 'pending' END,
  CASE WHEN o.paid_at IS NOT NULL THEN 'accept' END,
  o.grand_total, x.va, x.biller, x.bill_key,
  CASE WHEN x.ptype = 'qris' THEN '00020101021226670016COM.NOBUBANK.WWW01189360050300000879140214' || lpad(o.id::text, 14, '0') || '5204481253033605802ID5909TELADAN K6007BANDUNG6304ABCD' END,
  CASE WHEN x.ptype = 'qris' THEN 'https://api.sandbox.midtrans.com/v2/qris/' || md5('seed-trx-' || o.order_number) || '/qr-code' END,
  CASE WHEN x.mode = 'snap' THEN 'snap-' || md5('seed-snap-' || o.order_number) END,
  CASE WHEN x.mode = 'snap' THEN 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-' || md5('seed-snap-' || o.order_number) END,
  'idem-' || o.order_number || '-1', o.expires_at, o.paid_at,
  jsonb_build_object('status_code', CASE WHEN o.status = 'cancelled' THEN '407' WHEN o.paid_at IS NOT NULL THEN '200' ELSE '201' END,
                     'order_id', o.order_number || '-1', 'payment_type', x.ptype, 'gross_amount', o.grand_total::text || '.00'),
  o.created_at + interval '20 seconds'
FROM (VALUES
 ('ORD2611251001','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2611261002','snap','bank_transfer','bca','81234500000261',NULL,NULL),
 ('ORD2611271003','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2611291004','core','gopay',NULL,NULL,NULL,NULL),
 ('ORD2611301005','core','shopeepay',NULL,NULL,NULL,NULL),
 ('ORD2612011006','core','bank_transfer','bni','9881234500000612',NULL,NULL),
 ('ORD2612031007','core','bank_transfer','bri','26215123400000731',NULL,NULL),
 ('ORD2612041008','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2612041009','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2612051010','core','gopay',NULL,NULL,NULL,NULL),
 ('ORD2612051011','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2612061012','core','echannel','mandiri',NULL,'70012','812345678901'),
 ('ORD2612061013','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2612061014','core','gopay',NULL,NULL,NULL,NULL),
 ('ORD2612061015','core','qris',NULL,NULL,NULL,NULL),
 ('ORD2612061016','core','bank_transfer','bca','81234500000616',NULL,NULL),
 ('ORD2612061017','core','gopay',NULL,NULL,NULL,NULL),
 ('ORD2612061018','core','qris',NULL,NULL,NULL,NULL)
) AS x(order_number, mode, ptype, bank, va, biller, bill_key)
JOIN orders o ON o.order_number = x.order_number
ON CONFLICT DO NOTHING;

-- B16. Log webhook Midtrans (signature = SHA512(order_id + status_code + gross_amount + ServerKey) — ServerKey demo)
INSERT INTO payment_notifications (payment_id, midtrans_order_id, transaction_id, transaction_status, status_code, gross_amount,
  signature_key, signature_valid, idempotency_key, payload, process_result, received_at, processed_at)
SELECT p.id, p.midtrans_order_id, p.transaction_id, p.status,
  CASE p.status WHEN 'expire' THEN '407' WHEN 'pending' THEN '201' ELSE '200' END,
  p.gross_amount::text || '.00',
  encode(sha512(convert_to(p.midtrans_order_id || CASE p.status WHEN 'expire' THEN '407' WHEN 'pending' THEN '201' ELSE '200' END || p.gross_amount::text || '.00' || 'SERVER-KEY-DEMO', 'UTF8')), 'hex'),
  true,
  encode(sha256(convert_to(p.midtrans_order_id || '|' || p.status || '|' || p.gross_amount::text || '.00', 'UTF8')), 'hex'),
  jsonb_build_object('order_id', p.midtrans_order_id, 'transaction_id', p.transaction_id, 'transaction_status', p.status,
                     'payment_type', p.payment_type, 'gross_amount', p.gross_amount::text || '.00'),
  'processed',
  COALESCE(p.paid_at, p.expires_at) + interval '3 seconds',
  COALESCE(p.paid_at, p.expires_at) + interval '4 seconds'
FROM payments p
WHERE p.status <> 'pending'
ON CONFLICT DO NOTHING;
-- contoh notifikasi dengan signature salah (ditolak, tidak memproses apa pun)
INSERT INTO payment_notifications (payment_id, midtrans_order_id, transaction_status, status_code, gross_amount, signature_key,
  signature_valid, idempotency_key, payload, process_result, error_message, received_at)
SELECT p.id, p.midtrans_order_id, 'settlement', '200', '228300.00', 'deadbeef', false, 'seed:invalid-signature-1',
  '{"order_id":"ORD2612061012-1","transaction_status":"settlement","note":"signature palsu (contoh)"}'::jsonb,
  'invalid_signature', 'Signature SHA512 tidak cocok', '2026-12-06 14:35+07'
FROM payments p WHERE p.midtrans_order_id = 'ORD2612061012-1'
ON CONFLICT DO NOTHING;

-- B17. Pengiriman + tracking (Biteship)
INSERT INTO shipments (order_id, provider_order_id, courier_code, courier_service, waybill_id, status, shipping_cost, tracking_url, estimated_delivery, shipped_at, delivered_at)
SELECT o.id, 'bs-' || substr(md5('seed-ship-' || o.order_number), 1, 20), o.courier_code, o.courier_service, x.waybill,
  CASE WHEN o.completed_at IS NOT NULL THEN 'delivered' ELSE 'in_transit' END,
  o.shipping_cost, 'https://biteship.com/id/tracking/' || x.waybill, x.eta, o.shipped_at,
  CASE WHEN o.completed_at IS NOT NULL THEN o.completed_at - interval '1 hour' END
FROM (VALUES
 ('ORD2611251001','JX8800137001','4-7 hari'),
 ('ORD2611261002','0312012345678901','2-4 hari'),
 ('ORD2611271003','0312012345678902','2-4 hari'),
 ('ORD2611291004','0312012345678903','2-4 hari'),
 ('ORD2611301005','GK-260111-0001','Hari ini'),
 ('ORD2612011006','0312012345678904','2-4 hari'),
 ('ORD2612041008','JX8800137002','4-7 hari'),
 ('ORD2612041009','0312012345678905','2-4 hari')
) AS x(order_number, waybill, eta)
JOIN orders o ON o.order_number = x.order_number
ON CONFLICT DO NOTHING;

INSERT INTO shipment_trackings (shipment_id, status, description, location, source, event_at)
SELECT s.id, e.status, e.descr, e.loc, 'webhook', e.at
FROM shipments s
JOIN orders o ON o.id = s.order_id
CROSS JOIN LATERAL (
  SELECT s.shipped_at - interval '2 hours' AS t0,
         s.shipped_at AS t1,
         s.shipped_at + (COALESCE(s.delivered_at, s.shipped_at + interval '24 hours') - s.shipped_at) * 0.4 AS t2,
         s.shipped_at + (COALESCE(s.delivered_at, s.shipped_at + interval '24 hours') - s.shipped_at) * 0.8 AS t3
) tt
CROSS JOIN LATERAL (VALUES
 ('confirmed',        'Pesanan dikonfirmasi kurir, menunggu pickup',        'Antapani, Bandung',  tt.t0, true),
 ('picked_up',        'Paket diserahkan ke kurir ' || upper(s.courier_code), 'Antapani, Bandung',  tt.t1, true),
 ('in_transit',       'Paket dalam perjalanan ke kota tujuan',               'Hub transit',        tt.t2, true),
 ('out_for_delivery', 'Paket sedang diantar ke alamat tujuan',               o.ship_city,          tt.t3, s.delivered_at IS NOT NULL),
 ('delivered',        'Paket telah diterima',                                o.ship_city,          s.delivered_at, s.delivered_at IS NOT NULL)
) AS e(status, descr, loc, at, wanted)
WHERE e.wanted
ON CONFLICT DO NOTHING;

-- B18. Stok: ledger awal + penjualan + reservasi (ledger on_hand: jumlah quantity_change = stock_on_hand)
INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, on_hand_after, reserved_after, note, idempotency_key, created_at)
SELECT v.id, 'initial',
       v.stock_on_hand + COALESCE((SELECT sum(oi.quantity) FROM order_items oi JOIN orders o ON o.id = oi.order_id
                                   WHERE oi.variant_id = v.id AND o.paid_at IS NOT NULL AND o.status <> 'cancelled' AND oi.sale_type = 'ready'), 0)::int,
       v.stock_on_hand + COALESCE((SELECT sum(oi.quantity) FROM order_items oi JOIN orders o ON o.id = oi.order_id
                                   WHERE oi.variant_id = v.id AND o.paid_at IS NOT NULL AND o.status <> 'cancelled' AND oi.sale_type = 'ready'), 0)::int,
       0, 'Stok awal (produksi batch 1)', 'seed:initial:' || v.sku, '2026-11-10 08:00+07'
FROM product_variants v
ON CONFLICT DO NOTHING;

INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, order_id, note, idempotency_key, created_at)
SELECT oi.variant_id, 'sale', -oi.quantity, o.id, 'Penjualan ' || o.order_number, 'seed:sale:' || oi.id, o.paid_at
FROM order_items oi JOIN orders o ON o.id = oi.order_id
WHERE o.paid_at IS NOT NULL AND oi.sale_type = 'ready'
ON CONFLICT DO NOTHING;

INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, order_id, note, idempotency_key, created_at)
SELECT oi.variant_id, 'reserve', oi.quantity, o.id, 'Reservasi stok ' || o.order_number, 'seed:reserve:' || oi.id, o.created_at
FROM order_items oi JOIN orders o ON o.id = oi.order_id
WHERE (o.status = 'unpaid' OR (o.status = 'cancelled' AND o.paid_at IS NULL)) AND oi.sale_type = 'ready'
ON CONFLICT DO NOTHING;

INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, order_id, note, idempotency_key, created_at)
SELECT oi.variant_id, 'release', -oi.quantity, o.id, 'Reservasi dilepas (kedaluwarsa) ' || o.order_number, 'seed:release:' || oi.id, o.cancelled_at
FROM order_items oi JOIN orders o ON o.id = oi.order_id
WHERE o.status = 'cancelled' AND o.paid_at IS NULL AND oi.sale_type = 'ready'
ON CONFLICT DO NOTHING;

-- Pesanan yang sudah dibayar lalu dibatalkan (refund): stok dikembalikan lewat movement 'return'
INSERT INTO inventory_movements (variant_id, movement_type, quantity_change, order_id, note, idempotency_key, created_at)
SELECT oi.variant_id, 'return', oi.quantity, o.id, 'Stok kembali (refund) ' || o.order_number, 'seed:return:' || oi.id, o.cancelled_at
FROM order_items oi JOIN orders o ON o.id = oi.order_id
WHERE o.status = 'cancelled' AND o.paid_at IS NOT NULL AND oi.sale_type = 'ready'
ON CONFLICT DO NOTHING;

UPDATE product_variants v SET stock_reserved = r.qty
FROM (SELECT oi.variant_id, sum(oi.quantity)::int AS qty
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.status = 'unpaid' AND oi.sale_type = 'ready' GROUP BY oi.variant_id) r
WHERE r.variant_id = v.id AND v.stock_reserved IS DISTINCT FROM r.qty;

-- B19. Atribusi klik terakhir ke pesanan affiliate
UPDATE orders o SET affiliate_click_id = (
  SELECT c.id FROM affiliate_clicks c
  WHERE c.affiliate_id = o.affiliate_id AND c.created_at <= o.created_at
  ORDER BY c.created_at DESC LIMIT 1)
WHERE o.affiliate_id IS NOT NULL AND o.affiliate_click_id IS NULL;

-- B20. Komisi affiliate (dibuat saat pesanan dibayar; siap cair setelah hold N hari pasca "Selesai").
--      Referensi waktu seed: 7 Des 2026 00:00 WIB.
INSERT INTO affiliate_commissions (affiliate_id, order_id, rule_id, commission_type, percent_value, fixed_amount,
  base_amount, commission_amount, status, ready_at, created_at)
SELECT o.affiliate_id, o.id, r.id, r.commission_type, r.percent_value, r.fixed_amount,
  o.subtotal - o.discount_total,
  CASE r.commission_type WHEN 'percent' THEN round((o.subtotal - o.discount_total) * r.percent_value / 100)::bigint
                         ELSE r.fixed_amount END,
  CASE WHEN o.status = 'cancelled' THEN 'cancelled'
       WHEN o.completed_at IS NOT NULL AND o.completed_at + (ss.affiliate_hold_days * interval '1 day') <= '2026-12-07 00:00+07' THEN 'ready'
       ELSE 'pending' END,
  CASE WHEN o.completed_at IS NOT NULL THEN o.completed_at + (ss.affiliate_hold_days * interval '1 day') END,
  o.paid_at
FROM orders o
CROSS JOIN (SELECT affiliate_hold_days FROM store_settings LIMIT 1) ss
CROSS JOIN LATERAL (
  SELECT * FROM affiliate_commission_rules r
  WHERE r.is_active AND (r.affiliate_id = o.affiliate_id OR r.affiliate_id IS NULL)
  ORDER BY (r.affiliate_id IS NULL) LIMIT 1) r
WHERE o.affiliate_id IS NOT NULL AND o.paid_at IS NOT NULL
ON CONFLICT DO NOTHING;

-- B21. Payout affiliate: 1 sudah dibayar (RIZKY10), 1 diajukan (SITI)
INSERT INTO affiliate_payouts (payout_number, affiliate_id, amount, status, bank_name, bank_account_number, bank_account_name,
  transfer_reference, admin_note, processed_by, requested_at, processed_at)
SELECT x.pno, a.id, x.amount, x.status, a.bank_name, a.bank_account_number, a.bank_account_name,
       x.ref, x.note, CASE WHEN x.status = 'paid' THEN (SELECT id FROM admins ORDER BY id LIMIT 1) END,
       x.requested::timestamptz, x.processed::timestamptz
FROM (VALUES
 ('PYT-2612-0001','rizky',35550,'paid','BCA-TRF-20261206-0098','Transfer manual via m-banking','2026-12-05 13:00+07','2026-12-06 09:30+07'),
 ('PYT-2612-0002','siti',20000,'requested',NULL,NULL,'2026-12-06 08:15+07',NULL)
) AS x(pno, ref_slug, amount, status, ref, note, requested, processed)
JOIN affiliates a ON lower(a.ref_slug) = x.ref_slug
ON CONFLICT DO NOTHING;
SELECT setval('payout_number_seq', GREATEST((SELECT last_value FROM payout_number_seq), 2));

UPDATE affiliate_commissions c
SET payout_id = p.id,
    status = CASE WHEN p.status = 'paid' THEN 'paid' ELSE c.status END,
    paid_at = CASE WHEN p.status = 'paid' THEN p.processed_at END
FROM (VALUES ('ORD2611271003','PYT-2612-0001'),('ORD2611291004','PYT-2612-0001'),
             ('ORD2611251001','PYT-2612-0002'),('ORD2611261002','PYT-2612-0002')) AS m(order_number, pno)
JOIN orders o ON o.order_number = m.order_number
JOIN affiliate_payouts p ON p.payout_number = m.pno
WHERE c.order_id = o.id AND c.payout_id IS NULL;

-- B22. Ulasan (sebagian terhubung ke item pesanan = pembelian terverifikasi, sebagian impor/legacy)
INSERT INTO reviews (product_id, order_item_id, customer_id, reviewer_name, rating, comment, status, admin_reply, replied_at, created_at)
SELECT p.id, oi.id, c.id, x.reviewer, x.rating, x.comment, 'published', x.reply, CASE WHEN x.reply IS NOT NULL THEN x.created_at::timestamptz + interval '3 hours' END, x.created_at::timestamptz
FROM (VALUES
 ('kaos-anak-saad-sang-pemberani','ORD2611271003','TK-SAAD-TOS-M','aisyah.putri@example.com','Aisyah P.',5,'Anak saya suka banget, bahannya adem dan sablonnya bagus!','Terima kasih Bunda, salam untuk si kecil 😊','2026-12-02 09:00+07'),
 ('kaos-anak-al-fatih-sang-penakluk','ORD2611271003','TK-FATIH-PTH-M','aisyah.putri@example.com','Aisyah P.',5,'Desain karakternya keren dan edukatif. Recommended!',NULL,'2026-12-02 09:02+07'),
 ('kaos-anak-saad-sang-pemberani','ORD2611291004','TK-SAAD-TOS-S','ratna.wulandari@example.com','Bunda Rafi',5,'Pengiriman cepat, ukuran pas. Rafi minta beli yang Al Fatih juga.',NULL,'2026-12-04 10:00+07'),
 ('kaos-anak-shalahuddin-ksatria-hattin','ORD2611291004','TK-SHLH-TTU-S','ratna.wulandari@example.com','Bunda Rafi',5,'Anak jadi suka cerita sejarah. Kaosnya nyaman.',NULL,'2026-12-04 10:02+07'),
 ('hoodie-anak-teladan-fleece-tebal','ORD2612011006','TK-HOODIE-MST-M','dewi.lestari@example.com','Dewi L.',5,'Tebal dan hangat, kantongnya besar.',NULL,'2026-12-05 08:00+07'),
 ('gamis-anak-salma-motif-polkadot','ORD2611251001','TK-GAMIS-HPK-M','aisyah.putri@example.com','Aisyah P.',5,'Gamisnya jatuh dan adem, anak nyaman.',NULL,'2026-12-01 10:00+07'),
 ('kaos-anak-shalahuddin-ksatria-hattin','ORD2611261002','TK-SHLH-MST-XL','','Hendra',4,'Sesuai deskripsi, packing rapi.',NULL,'2026-12-03 12:00+07'),
 ('kaos-anak-saad-sang-pemberani',NULL,NULL,'','Dewi',4,'Bagus, warna sesuai foto. Hanya agak longgar di ukuran L.',NULL,'2026-11-22 12:00+07'),
 ('kaos-anak-al-fatih-sang-penakluk',NULL,NULL,'','Nur Aini',5,'Kualitas premium, tidak luntur setelah 5x cuci.',NULL,'2026-11-23 12:00+07'),
 ('kaos-lengan-panjang-jersey-teladan',NULL,NULL,'','Siti',5,'Lengan panjang tanpa garis jadi lebih elegan, bahan lembut.',NULL,'2026-11-24 12:00+07'),
 ('paket-hemat-2-kaos-pahlawan',NULL,NULL,'','Yuni',5,'Hemat banget belinya paket. Dua-duanya bagus.',NULL,'2026-11-24 15:00+07'),
 ('setelan-koko-anak-hafidz',NULL,NULL,'','Fajar',4,'Koko-nya rapi, cocok buat Jumatan.',NULL,'2026-11-25 12:00+07'),
 ('kupluk-anak-beruang-lucu',NULL,NULL,'','Ika',5,'Lucu sekali! Anak tidak mau dilepas.',NULL,'2026-11-26 12:00+07'),
 ('tas-ransel-anak-karakter-teladan',NULL,NULL,'rudi.hartono@example.com','Rudi',5,'Tasnya ringan dan muat banyak, anak senang.',NULL,'2026-12-03 12:00+07')
) AS x(slug, order_number, sku, email, reviewer, rating, comment, reply, created_at)
JOIN products p ON p.slug = x.slug
LEFT JOIN orders o ON o.order_number = x.order_number
LEFT JOIN product_variants v ON v.sku = x.sku
LEFT JOIN order_items oi ON oi.order_id = o.id AND oi.variant_id = v.id
LEFT JOIN customers c ON lower(c.email) = x.email
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.product_id = p.id AND r.reviewer_name = x.reviewer);

UPDATE products p SET rating_avg = r.avg_rating, review_count = r.cnt
FROM (SELECT product_id, round(avg(rating)::numeric, 2) AS avg_rating, count(*)::int AS cnt
      FROM reviews WHERE status = 'published' GROUP BY product_id) r
WHERE r.product_id = p.id AND (p.rating_avg, p.review_count) IS DISTINCT FROM (r.avg_rating, r.cnt);

-- B23. Keranjang aktif (customer & tamu)
INSERT INTO carts (customer_id, session_token, status, expires_at)
SELECT c.id, NULL, 'active', '2027-01-05 00:00+07' FROM customers c WHERE lower(c.email) = 'dewi.lestari@example.com'
ON CONFLICT DO NOTHING;
INSERT INTO carts (customer_id, session_token, status, affiliate_id, expires_at)
SELECT NULL, 'seed-guest-session-0001', 'active', a.id, '2026-12-20 00:00+07' FROM affiliates a WHERE lower(a.ref_slug) = 'siti'
ON CONFLICT DO NOTHING;
INSERT INTO cart_items (cart_id, variant_id, quantity)
SELECT ct.id, v.id, x.qty
FROM (VALUES ('cust','TK-FATIH-NVY-L',1),('cust','TK-SHLH-TTU-L',1),('guest','TK-SAAD-TOS-S',2)) AS x(kind, sku, qty)
JOIN product_variants v ON v.sku = x.sku
JOIN carts ct ON (x.kind = 'cust' AND ct.customer_id = (SELECT id FROM customers WHERE lower(email) = 'dewi.lestari@example.com') AND ct.status = 'active')
              OR (x.kind = 'guest' AND ct.session_token = 'seed-guest-session-0001')
ON CONFLICT DO NOTHING;

-- B24. Audit log contoh
INSERT INTO audit_logs (admin_id, action, entity_type, entity_id, before_data, after_data, ip_address, created_at)
SELECT (SELECT id FROM admins ORDER BY id LIMIT 1), 'settings.update', 'store_settings', (SELECT id FROM store_settings LIMIT 1),
       '{"vibe_preset":"Minimalis"}'::jsonb, '{"vibe_preset":"Ceria"}'::jsonb, '203.0.113.10', '2026-11-09 10:00+07'
WHERE NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'settings.update' AND created_at = '2026-11-09 10:00+07');
INSERT INTO audit_logs (admin_id, action, entity_type, entity_id, before_data, after_data, ip_address, created_at)
SELECT (SELECT id FROM admins ORDER BY id LIMIT 1), 'order.status_change', 'order', o.id,
       '{"status":"packing"}'::jsonb, '{"status":"shipped"}'::jsonb, '203.0.113.10', '2026-12-05 09:00+07'
FROM orders o WHERE o.order_number = 'ORD2612041008'
  AND NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'order.status_change' AND entity_id = o.id);

-- B25. Rekening refund customer (1 per customer login; sebagian customer belum mengisi)
INSERT INTO customer_bank_accounts (customer_id, bank_code, account_number, account_holder_name)
SELECT c.id, x.bank, x.acc, x.holder
FROM (VALUES
 ('aisyah.putri@example.com','BCA','5270123456','Aisyah Putri'),
 ('ratna.wulandari@example.com','MANDIRI','1310009876543','Ratna Wulandari'),
 ('dewi.lestari@example.com','BRI','012301098765501','Dewi Lestari'),
 ('rizky.pratama@example.com','BSI','7198765432','Rizky Pratama')
) AS x(email, bank, acc, holder)
JOIN customers c ON lower(c.email) = x.email
ON CONFLICT DO NOTHING;

-- B26. Refund pesanan (snapshot rekening saat diajukan). 1 sudah ditransfer, 1 masih diajukan.
INSERT INTO order_refunds (refund_number, order_id, customer_id, customer_bank_account_id, amount, reason_type, reason, status,
  bank_code, account_number, account_holder_name, transfer_reference, admin_note, processed_by, requested_at, transferred_at, created_at)
SELECT x.rno, o.id, o.customer_id, ba.id, x.amount, x.rtype, x.reason, x.status,
       ba.bank_code, ba.account_number, ba.account_holder_name, x.tref, x.note,
       CASE WHEN x.status = 'transferred' THEN (SELECT id FROM admins ORDER BY id LIMIT 1) END,
       x.req::timestamptz, x.trf::timestamptz, x.req::timestamptz
FROM (VALUES
 ('RF-261202-0001','ORD2611291004',79000::bigint,'return','Ukuran tidak sesuai, barang dikembalikan','transferred','BCA-TRF-20261204-0031','Retur diterima, refund sebagian ditransfer','2026-12-02 10:00+07','2026-12-04 14:00+07'),
 ('RF-261206-0002','ORD2612051010',0::bigint,'cancel_paid','Salah pilih warna, mohon dibatalkan','requested',NULL,NULL,'2026-12-06 11:20+07',NULL)
) AS x(rno, order_number, amount, rtype, reason, status, tref, note, req, trf)
JOIN orders o ON o.order_number = x.order_number
LEFT JOIN customer_bank_accounts ba ON ba.customer_id = o.customer_id
WHERE NOT EXISTS (SELECT 1 FROM order_refunds r WHERE r.refund_number = x.rno);
-- refund kedua: jumlah penuh = total pesanan
UPDATE order_refunds r SET amount = o.grand_total FROM orders o WHERE r.order_id = o.id AND r.refund_number = 'RF-261206-0002' AND r.amount = 0;
SELECT setval('refund_number_seq', GREATEST((SELECT last_value FROM refund_number_seq), 3));
```

---

## 9. Hasil validasi

Dijalankan dengan **PGlite 17 (PostgreSQL WASM) + `pg_trgm`**: `schema.sql` + `seed.sql` dieksekusi **3 kali berturut-turut** pada database yang sama.

| Pemeriksaan | Hasil |
|---|---|
| DDL + seed dijalankan 3× tanpa error | ✅ |
| Jumlah baris **dan** hash isi setiap tabel (tanpa `updated_at`) identik antar-run (idempoten) | ✅ identik |
| Jumlah tabel / FK / indeks | 32 / 55 / 153 |
| Enum type / CHECK constraint / kolom uuid | 0 / 0 / 0 |
| PK bukan bigint | 0 |
| FK tanpa indeks pendukung | 0 |
| Insert dengan FK tidak valid | ditolak (insert or update on table "order_items" violates foreign key constraint "order_i) |
| Insert slug produk duplikat | ditolak (unique slug) |
| Pembayaran: `gross_amount` ≠ `orders.grand_total` | 0 baris |
| Rumus total pesanan (subtotal − diskon + ongkir − diskon ongkir) salah | 0 baris |
| Payout: `amount` ≠ jumlah komisi terkait | 0 baris |
| Stok: ledger `on_hand` ≠ `stock_on_hand` | 0 varian |
| Stok: ledger reservasi ≠ `stock_reserved` | 0 varian |
| Status pesanan di luar `unpaid/paid/packing/shipped/completed/cancelled` | 0 baris |
| Status dibayar+ tanpa `paid_at` | 0 baris |
| Pesanan tanpa riwayat status ke status saat ini | 0 baris |
| PO: `po_ordered_count` ≠ jumlah item PO aktif | 0 produk |
| PO: pesanan campuran ready + PO | 0 pesanan |
| PO: `orders.has_preorder` tidak sinkron dengan item | 0 pesanan |
| PO: varian PO dengan stok ≠ 0 | 0 varian |
| Produk Pre-Order (per 14 Des 2026) | 1 dibuka / 1 ditutup |
| Stok tersedia negatif | 0 varian |

Jumlah baris per tabel setelah seed (bagian A + B):

| Tabel | Baris |
|---|---|
| `admins` | 1 |
| `affiliate_clicks` | 341 |
| `affiliate_commission_rules` | 3 |
| `affiliate_commissions` | 11 |
| `affiliate_payouts` | 2 |
| `affiliates` | 3 |
| `audit_logs` | 2 |
| `banners` | 3 |
| `cart_items` | 3 |
| `carts` | 2 |
| `categories` | 5 |
| `customer_addresses` | 6 |
| `customer_bank_accounts` | 4 |
| `customers` | 8 |
| `inventory_movements` | 99 |
| `order_items` | 23 |
| `order_refunds` | 2 |
| `order_status_histories` | 58 |
| `orders` | 18 |
| `payment_notifications` | 17 |
| `payments` | 18 |
| `product_images` | 36 |
| `product_variants` | 80 |
| `products` | 12 |
| `promo_materials` | 3 |
| `reviews` | 14 |
| `shipment_trackings` | 36 |
| `shipments` | 8 |
| `shipping_areas` | 12 |
| `store_settings` | 1 |
| `voucher_usages` | 5 |
| `vouchers` | 4 |

> Catatan: PGlite adalah build WASM dari PostgreSQL asli sehingga perilaku DDL/DML sama dengan Neon, namun **belum dijalankan di Neon sungguhan**. Jalankan ulang `pnpm db:migrate && SEED_DEMO=true pnpm db:seed` pada branch Neon staging sebelum rilis.
