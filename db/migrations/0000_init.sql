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
  provider          varchar(30)  NOT NULL DEFAULT 'rajaongkir',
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
  enabled_couriers           varchar(255) NOT NULL DEFAULT 'jne,jnt,sicepat,gojek',  -- CSV kode kurir RajaOngkir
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
  actor_type    varchar(20) NOT NULL DEFAULT 'system',   -- system | customer | admin | midtrans | rajaongkir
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
  provider             varchar(20) NOT NULL DEFAULT 'rajaongkir',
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
