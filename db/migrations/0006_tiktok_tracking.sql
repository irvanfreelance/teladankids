-- Add checkout & paid server-side conversion toggles to Meta tracking
ALTER TABLE meta_tracking_settings
  ADD COLUMN IF NOT EXISTS track_checkout_submit BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS track_paid_order BOOLEAN NOT NULL DEFAULT TRUE;

-- TikTok Pixel & Events API dynamic settings and page-to-event rules
CREATE TABLE IF NOT EXISTS tiktok_tracking_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  pixel_id TEXT,
  access_token TEXT,
  test_event_code TEXT,
  auto_page_view BOOLEAN NOT NULL DEFAULT TRUE,
  enable_events_api BOOLEAN NOT NULL DEFAULT TRUE,
  track_checkout_submit BOOLEAN NOT NULL DEFAULT TRUE,
  track_paid_order BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO tiktok_tracking_settings (id, enabled, auto_page_view, enable_events_api, track_checkout_submit, track_paid_order)
VALUES (1, FALSE, TRUE, TRUE, TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS tiktok_tracking_rules (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  path_pattern TEXT NOT NULL,
  match_type TEXT NOT NULL DEFAULT 'wildcard' CHECK (match_type IN ('exact', 'prefix', 'wildcard')),
  event_name TEXT NOT NULL,
  send_pixel BOOLEAN NOT NULL DEFAULT TRUE,
  send_events_api BOOLEAN NOT NULL DEFAULT TRUE,
  custom_data_json TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tiktok_tracking_rules_enabled_sort
  ON tiktok_tracking_rules (enabled, sort_order, id);

INSERT INTO tiktok_tracking_rules (name, path_pattern, match_type, event_name, send_pixel, send_events_api, custom_data_json, enabled, sort_order)
SELECT v.name, v.path_pattern, v.match_type, v.event_name, v.send_pixel, v.send_events_api, v.custom_data_json, v.enabled, v.sort_order
FROM (VALUES
  ('Halaman Detail Produk', '/produk/*', 'wildcard', 'ViewContent', TRUE, TRUE, '{"currency":"IDR"}', TRUE, 10),
  ('Halaman Pencarian', '/cari', 'exact', 'Search', TRUE, TRUE, NULL, TRUE, 20),
  ('Halaman Keranjang', '/keranjang', 'exact', 'AddToCart', TRUE, TRUE, '{"currency":"IDR"}', TRUE, 30),
  ('Halaman Checkout', '/checkout', 'exact', 'InitiateCheckout', TRUE, TRUE, '{"currency":"IDR"}', TRUE, 40),
  ('Halaman Pembayaran', '/bayar/*', 'wildcard', 'CompletePayment', TRUE, TRUE, '{"currency":"IDR"}', TRUE, 50)
) AS v(name, path_pattern, match_type, event_name, send_pixel, send_events_api, custom_data_json, enabled, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM tiktok_tracking_rules LIMIT 1);
