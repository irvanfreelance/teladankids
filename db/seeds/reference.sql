-- =====================================================================
-- SEED — idempotent (aman dijalankan berkali-kali)
-- BAGIAN A  : data referensi (dipakai di SEMUA environment, termasuk produksi)
-- BAGIAN B  : data demo Teladan Kids (hanya jika SEED_DEMO=true; JANGAN di produksi)
-- Semua INSERT memakai ON CONFLICT DO NOTHING / NOT EXISTS; kunci natural (slug, sku, code, email).
-- =====================================================================

-- ======================= BAGIAN A: REFERENSI =========================

-- A1. Wilayah (contoh/fiktif; di produksi diisi dari RajaOngkir (pencarian tujuan domestik); admin memilih asal kirim nyata di Pengaturan)
INSERT INTO shipping_areas (provider, provider_area_id, province, city, district, postal_code, label) VALUES
 ('rajaongkir','IDNP9IDNC22IDND1004IDZ40291','Jawa Barat','Kota Bandung','Antapani','40291','Antapani, Kota Bandung, Jawa Barat, 40291'),
 ('rajaongkir','IDNP9IDNC22IDND1001IDZ40132','Jawa Barat','Kota Bandung','Coblong','40132','Coblong, Kota Bandung, Jawa Barat, 40132'),
 ('rajaongkir','IDNP9IDNC22IDND1002IDZ40111','Jawa Barat','Kota Bandung','Sumur Bandung','40111','Sumur Bandung, Kota Bandung, Jawa Barat, 40111'),
 ('rajaongkir','IDNP9IDNC22IDND1003IDZ40263','Jawa Barat','Kota Bandung','Lengkong','40263','Lengkong, Kota Bandung, Jawa Barat, 40263'),
 ('rajaongkir','IDNP6IDNC148IDND2001IDZ12110','DKI Jakarta','Jakarta Selatan','Kebayoran Baru','12110','Kebayoran Baru, Jakarta Selatan, DKI Jakarta, 12110'),
 ('rajaongkir','IDNP6IDNC147IDND2002IDZ10310','DKI Jakarta','Jakarta Pusat','Menteng','10310','Menteng, Jakarta Pusat, DKI Jakarta, 10310'),
 ('rajaongkir','IDNP11IDNC50IDND3001IDZ60281','Jawa Timur','Kota Surabaya','Gubeng','60281','Gubeng, Kota Surabaya, Jawa Timur, 60281'),
 ('rajaongkir','IDNP5IDNC20IDND4001IDZ55281','DI Yogyakarta','Kabupaten Sleman','Depok','55281','Depok, Kabupaten Sleman, DI Yogyakarta, 55281'),
 ('rajaongkir','IDNP10IDNC45IDND5001IDZ50263','Jawa Tengah','Kota Semarang','Banyumanik','50263','Banyumanik, Kota Semarang, Jawa Tengah, 50263'),
 ('rajaongkir','IDNP34IDNC30IDND6001IDZ20153','Sumatera Utara','Kota Medan','Medan Baru','20153','Medan Baru, Kota Medan, Sumatera Utara, 20153'),
 ('rajaongkir','IDNP28IDNC60IDND7001IDZ90231','Sulawesi Selatan','Kota Makassar','Panakkukang','90231','Panakkukang, Kota Makassar, Sulawesi Selatan, 90231'),
 ('rajaongkir','IDNP9IDNC30IDND8001IDZ16411','Jawa Barat','Kota Depok','Sukmajaya','16411','Sukmajaya, Kota Depok, Jawa Barat, 16411')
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
FROM shipping_areas a WHERE a.provider = 'rajaongkir' AND a.provider_area_id = 'IDNP9IDNC22IDND1004IDZ40291'
ON CONFLICT DO NOTHING;

-- A3. Admin awal: dibuat oleh scripts/seed.ts dari ADMIN_GOOGLE_EMAIL (login Google, tanpa password).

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
