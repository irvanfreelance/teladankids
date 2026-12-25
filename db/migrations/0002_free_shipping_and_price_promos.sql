-- Gratis ongkir berbasis aturan + harga coret per varian + promo harga terjadwal.
-- Idempoten, tanpa enum, tanpa CHECK. Nilai sah divalidasi di aplikasi.

-- ---------- GRATIS ONGKIR ----------
CREATE TABLE IF NOT EXISTS free_shipping_rules (
  id                      bigserial PRIMARY KEY,
  name                    varchar(120) NOT NULL,
  description             varchar(300),
  min_purchase            bigint NOT NULL DEFAULT 0,
  max_subsidy             bigint,                          -- NULL = gratis penuh; angka = plafon Rp
  target_provinces        text[],                          -- NULL/kosong = seluruh Indonesia
  applicable_couriers     text,                            -- CSV kode kurir; NULL/kosong = semua kurir
  applicable_sale_types   text,                            -- all | ready | preorder; NULL = all
  applicable_category_ids bigint[],                        -- NULL/kosong = semua kategori
  stackable_with_voucher  boolean NOT NULL DEFAULT true,
  priority                integer NOT NULL DEFAULT 100,
  starts_at               timestamptz,
  ends_at                 timestamptz,
  is_active               boolean NOT NULL DEFAULT true,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  deleted_at              timestamptz
);
CREATE INDEX IF NOT EXISTS idx_fsr_live ON free_shipping_rules (priority, id)
  WHERE is_active AND deleted_at IS NULL;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS free_shipping_rule_id bigint REFERENCES free_shipping_rules(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS free_shipping_rule_name text;
CREATE INDEX IF NOT EXISTS idx_orders_fsr ON orders (free_shipping_rule_id) WHERE free_shipping_rule_id IS NOT NULL;

-- Sinkronkan ambang lama di pengaturan toko menjadi satu aturan default, agar tidak ada dua sumber kebenaran.
INSERT INTO free_shipping_rules (
  name, description, min_purchase, max_subsidy, applicable_sale_types,
  stackable_with_voucher, priority, is_active
)
SELECT
  'Gratis ongkir dari pengaturan toko',
  'Dipindahkan otomatis dari ambang gratis ongkir di pengaturan toko.',
  s.free_shipping_threshold,
  NULL,
  'all',
  true,
  100,
  true
FROM store_settings s
WHERE s.free_shipping_threshold IS NOT NULL
  AND s.free_shipping_threshold > 0
  AND NOT EXISTS (
    SELECT 1 FROM free_shipping_rules r
    WHERE r.deleted_at IS NULL AND r.name = 'Gratis ongkir dari pengaturan toko'
  );

-- ---------- HARGA CORET PER VARIAN ----------
ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS compare_at_price_override bigint;

-- ---------- PROMO HARGA TERJADWAL ----------
-- discount_type: percent | fixed
-- scope_type: all | categories | products
CREATE TABLE IF NOT EXISTS price_promos (
  id              bigserial PRIMARY KEY,
  name            varchar(120) NOT NULL,
  badge_label     varchar(40),
  discount_type   varchar(20) NOT NULL,
  discount_value  bigint NOT NULL,
  max_discount    bigint,
  scope_type      varchar(20) NOT NULL,
  starts_at       timestamptz NOT NULL,
  ends_at         timestamptz NOT NULL,
  priority        integer NOT NULL DEFAULT 100,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);
CREATE INDEX IF NOT EXISTS idx_price_promos_live ON price_promos (starts_at, ends_at, priority, id)
  WHERE is_active AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS price_promo_targets (
  id           bigserial PRIMARY KEY,
  promo_id     bigint NOT NULL REFERENCES price_promos(id) ON DELETE CASCADE,
  category_id  bigint REFERENCES categories(id) ON DELETE CASCADE,
  product_id   bigint REFERENCES products(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ppt_promo ON price_promo_targets (promo_id);
CREATE INDEX IF NOT EXISTS idx_ppt_category ON price_promo_targets (category_id) WHERE category_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ppt_product ON price_promo_targets (product_id) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_ppt_promo_category ON price_promo_targets (promo_id, category_id) WHERE category_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_ppt_promo_product ON price_promo_targets (promo_id, product_id) WHERE product_id IS NOT NULL;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['free_shipping_rules', 'price_promos'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$I', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;
