-- Dukungan subjek email dan waktu ubah untuk template notifikasi, serta pesan error di log.
ALTER TABLE notification_templates ADD COLUMN IF NOT EXISTS subject varchar(255);
ALTER TABLE notification_templates ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE notification_logs ADD COLUMN IF NOT EXISTS error_message text;
