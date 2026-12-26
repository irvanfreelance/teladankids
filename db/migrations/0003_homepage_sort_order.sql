-- Urutan tampil produk unggulan di beranda. Idempoten, tanpa enum/CHECK.
ALTER TABLE products ADD COLUMN IF NOT EXISTS featured_sort_order integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_products_featured_sort
  ON products (featured_sort_order, id DESC)
  WHERE is_featured AND status = 'active' AND deleted_at IS NULL;
