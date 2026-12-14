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
