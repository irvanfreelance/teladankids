-- Katalog metode bayar, instruksi, jejak panggilan gateway, dan template notifikasi pesanan.
-- Bukan salinan payments / payment_notifications / admins.

CREATE TABLE IF NOT EXISTS payment_methods (
  id                bigserial PRIMARY KEY,
  code              varchar(50) NOT NULL,
  name              varchar(100) NOT NULL,
  logo_url          varchar(255),
  type              varchar(50) NOT NULL,
  provider          varchar(50) NOT NULL DEFAULT 'midtrans',
  admin_fee_flat    bigint NOT NULL DEFAULT 0,
  admin_fee_pct     numeric(5,2) NOT NULL DEFAULT 0,
  is_active         boolean NOT NULL DEFAULT true,
  is_redirect       boolean NOT NULL DEFAULT false,
  sort_order        integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_methods_code ON payment_methods (code);

CREATE TABLE IF NOT EXISTS payment_instructions (
  id                  bigserial PRIMARY KEY,
  payment_method_id   bigint NOT NULL REFERENCES payment_methods(id) ON DELETE CASCADE,
  title               varchar(255) NOT NULL,
  content             text NOT NULL,
  sort_order          integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_instructions_title ON payment_instructions (payment_method_id, title);

CREATE TABLE IF NOT EXISTS payment_logs (
  id                bigserial PRIMARY KEY,
  order_number      varchar(60) NOT NULL,
  endpoint          varchar(255),
  type              varchar(50),
  request_payload   text,
  response_payload  text,
  http_status       integer,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payment_logs_order ON payment_logs (order_number);

CREATE TABLE IF NOT EXISTS notification_templates (
  id                bigserial PRIMARY KEY,
  event_trigger     varchar(50) NOT NULL,
  channel           varchar(20) NOT NULL,
  message_content   text NOT NULL,
  is_active         boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_notification_templates_event ON notification_templates (event_trigger, channel);

CREATE TABLE IF NOT EXISTS notification_logs (
  id                bigserial PRIMARY KEY,
  template_id       bigint REFERENCES notification_templates(id) ON DELETE SET NULL,
  order_number      varchar(50),
  recipient         varchar(150) NOT NULL,
  channel           varchar(20) NOT NULL,
  request_payload   text,
  response_payload  text,
  status            varchar(20),
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notification_logs_template ON notification_logs (template_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_order ON notification_logs (order_number);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS admin_fee bigint NOT NULL DEFAULT 0;

ALTER TABLE store_settings DROP COLUMN IF EXISTS payment_methods_enabled;
