-- Meta Pixel & Conversions API (CAPI) dynamic settings and page-to-event rules
CREATE TABLE IF NOT EXISTS meta_tracking_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  pixel_id TEXT,
  capi_access_token TEXT,
  test_event_code TEXT,
  auto_page_view BOOLEAN NOT NULL DEFAULT TRUE,
  enable_capi BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO meta_tracking_settings (id, enabled, auto_page_view, enable_capi)
VALUES (1, FALSE, TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS meta_tracking_rules (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  path_pattern TEXT NOT NULL,
  match_type TEXT NOT NULL DEFAULT 'wildcard' CHECK (match_type IN ('exact', 'prefix', 'wildcard')),
  event_name TEXT NOT NULL,
  is_custom_event BOOLEAN NOT NULL DEFAULT FALSE,
  send_pixel BOOLEAN NOT NULL DEFAULT TRUE,
  send_capi BOOLEAN NOT NULL DEFAULT TRUE,
  custom_data_json TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meta_tracking_rules_enabled_sort
  ON meta_tracking_rules (enabled, sort_order, id);

INSERT INTO meta_tracking_rules (name, path_pattern, match_type, event_name, is_custom_event, send_pixel, send_capi, custom_data_json, enabled, sort_order)
SELECT v.name, v.path_pattern, v.match_type, v.event_name, v.is_custom_event, v.send_pixel, v.send_capi, v.custom_data_json, v.enabled, v.sort_order
FROM (VALUES
  ('Halaman Detail Produk', '/produk/*', 'wildcard', 'ViewContent', FALSE, TRUE, TRUE, '{"currency":"IDR"}', TRUE, 10),
  ('Halaman Pencarian', '/cari', 'exact', 'Search', FALSE, TRUE, TRUE, NULL, TRUE, 20),
  ('Halaman Keranjang', '/keranjang', 'exact', 'AddToCart', FALSE, TRUE, TRUE, '{"currency":"IDR"}', TRUE, 30),
  ('Halaman Checkout', '/checkout', 'exact', 'InitiateCheckout', FALSE, TRUE, TRUE, '{"currency":"IDR"}', TRUE, 40),
  ('Halaman Pembayaran', '/bayar/*', 'wildcard', 'Purchase', FALSE, TRUE, TRUE, '{"currency":"IDR"}', TRUE, 50)
) AS v(name, path_pattern, match_type, event_name, is_custom_event, send_pixel, send_capi, custom_data_json, enabled, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM meta_tracking_rules LIMIT 1);
