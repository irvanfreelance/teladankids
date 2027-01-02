-- Delivery log & idempotency table to prevent duplicate or silently dropped ad conversion events
CREATE TABLE IF NOT EXISTS ad_tracking_events (
  id SERIAL PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN ('meta', 'tiktok')),
  event_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  order_number TEXT,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  http_status INTEGER,
  trace_id TEXT,
  last_error TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (platform, event_id)
);

CREATE INDEX IF NOT EXISTS idx_ad_tracking_events_platform_created
  ON ad_tracking_events (platform, created_at DESC);

-- Disable default /bayar/* page-visit Purchase/CompletePayment rules to prevent double-counting
-- with the authoritative server-side PAID webhook trigger.
UPDATE meta_tracking_rules
SET enabled = FALSE, updated_at = NOW()
WHERE path_pattern = '/bayar/*' AND event_name = 'Purchase';

UPDATE tiktok_tracking_rules
SET enabled = FALSE, updated_at = NOW()
WHERE path_pattern = '/bayar/*' AND event_name = 'CompletePayment';
