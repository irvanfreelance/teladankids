-- Katalog Midtrans. ON CONFLICT tidak menimpa perubahan admin.
INSERT INTO payment_methods (code, name, logo_url, type, provider, admin_fee_flat, admin_fee_pct, is_active, is_redirect, sort_order)
VALUES
  ('qris', 'QRIS', 'https://upload.wikimedia.org/wikipedia/commons/a/a2/Logo_QRIS.svg', 'qr_code', 'midtrans', 0, 0, true, false, 1),
  ('gopay', 'GoPay', 'https://upload.wikimedia.org/wikipedia/commons/8/86/Gopay_logo.svg', 'ewallet', 'midtrans', 0, 0, true, false, 2),
  ('ovo', 'OVO', 'https://upload.wikimedia.org/wikipedia/commons/e/eb/Logo_ovo_purple.svg', 'ewallet', 'midtrans', 0, 0, true, false, 3),
  ('bca_va', 'BCA Virtual Account', 'https://4jgsaomzelkwriht.public.blob.vercel-storage.com/bca9-IbKNyHu93Cn6SG23ej52n4WGSr9Q8i.jpg', 'va', 'midtrans', 0, 0, true, false, 4),
  ('bni_va', 'BNI Virtual Account', 'https://4jgsaomzelkwriht.public.blob.vercel-storage.com/bni-YU2aAc67bEdD0QHeYCWqhRRmpAErd0.png', 'va', 'midtrans', 0, 0, true, false, 5),
  ('bri_va', 'BRI Virtual Account', 'https://4jgsaomzelkwriht.public.blob.vercel-storage.com/bri-PAGx45zIqEWTHhyJvBkbAXZouRYTfG.png', 'va', 'midtrans', 0, 0, true, false, 6),
  ('mandiri_va', 'Mandiri Bill', 'https://4jgsaomzelkwriht.public.blob.vercel-storage.com/mandiri-OiJcNXAXphLUz93kRkHBT0cDlelKq4.png', 'va', 'midtrans', 0, 0, true, false, 7),
  ('permata_va', 'Permata Virtual Account', 'https://4jgsaomzelkwriht.public.blob.vercel-storage.com/permata-0IaHmiPhtQlQLBmBp1vtp6nmfwosK2.jpg', 'va', 'midtrans', 0, 0, true, false, 8)
ON CONFLICT (code) DO NOTHING;

INSERT INTO payment_instructions (payment_method_id, title, content, sort_order)
SELECT m.id, v.title, v.content, v.sort_order
FROM payment_methods m
JOIN (VALUES
  ('qris', 'Bayar dengan QRIS', '<ol><li>Buka aplikasi pembayaran (GoPay, DANA, OVO, m-banking, atau e-wallet lain).</li><li>Pilih menu <strong>Pindai</strong> atau <strong>Bayar</strong>.</li><li>Pindai kode QR yang tampil di halaman ini.</li><li>Pastikan nominal sama dengan total pesanan, lalu masukkan PIN.</li></ol>', 1),
  ('gopay', 'Bayar dengan GoPay', '<ol><li>Buka aplikasi Gojek atau GoPay.</li><li>Ketuk tautan bayar di halaman ini, atau pindai kode QR.</li><li>Periksa nama toko dan nominal.</li><li>Konfirmasi dengan PIN GoPay.</li></ol>', 1),
  ('ovo', 'Bayar dengan OVO', '<ol><li>Ketuk tombol <strong>Buka Aplikasi Pembayaran</strong> di halaman ini atau cek notifikasi di aplikasi OVO Anda.</li><li>Pastikan nama toko dan nominal pesanan sudah sesuai.</li><li>Konfirmasi pembayaran dengan PIN OVO Anda.</li><li>Selesaikan pembayaran sebelum waktu habis (sekitar 55 detik), lalu kembali ke halaman ini.</li></ol>', 1),
  ('bca_va', 'm-BCA', '<ol><li>Buka BCA Mobile, pilih m-Transfer.</li><li>Pilih BCA Virtual Account.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Periksa nama dan nominal, lalu masukkan PIN.</li></ol>', 1),
  ('bca_va', 'KlikBCA', '<ol><li>Masuk ke KlikBCA.</li><li>Pilih Transfer ke BCA Virtual Account.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Konfirmasi dengan KeyBCA.</li></ol>', 2),
  ('bca_va', 'ATM BCA', '<ol><li>Masukkan kartu dan PIN.</li><li>Pilih Transfer ke BCA Virtual Account.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Periksa detail, lalu pilih Ya.</li></ol>', 3),
  ('bni_va', 'BNI Mobile', '<ol><li>Buka BNI Mobile Banking.</li><li>Pilih Transfer, lalu Virtual Account Billing.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Nominal muncul otomatis. Konfirmasi dengan password transaksi.</li></ol>', 1),
  ('bni_va', 'ATM BNI', '<ol><li>Masukkan kartu dan PIN.</li><li>Pilih Transfer, lalu Virtual Account.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Konfirmasi pembayaran.</li></ol>', 2),
  ('bri_va', 'BRImo', '<ol><li>Buka BRImo.</li><li>Pilih Pembayaran, lalu BRIVA.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Periksa nominal, lalu masukkan PIN.</li></ol>', 1),
  ('bri_va', 'ATM BRI', '<ol><li>Masukkan kartu dan PIN.</li><li>Pilih Pembayaran Lainnya, lalu BRIVA.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Konfirmasi dengan Ya.</li></ol>', 2),
  ('mandiri_va', 'Livin'' by Mandiri', '<ol><li>Buka Livin'' by Mandiri.</li><li>Pilih Bayar, lalu Multi Payment.</li><li>Masukkan kode perusahaan dan kode bayar yang tampil di halaman ini.</li><li>Periksa nominal, lalu masukkan PIN.</li></ol>', 1),
  ('mandiri_va', 'ATM Mandiri', '<ol><li>Masukkan kartu dan PIN.</li><li>Pilih Bayar, lalu Multi Payment.</li><li>Masukkan kode perusahaan dan kode bayar yang tampil di halaman ini.</li><li>Konfirmasi detail pembayaran.</li></ol>', 2),
  ('permata_va', 'PermataMobile', '<ol><li>Buka PermataMobile X.</li><li>Pilih Pembayaran Tagihan, lalu Virtual Account.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Konfirmasi dengan token.</li></ol>', 1),
  ('permata_va', 'ATM Permata', '<ol><li>Masukkan kartu dan PIN.</li><li>Pilih Pembayaran Lainnya, lalu Virtual Account.</li><li>Masukkan nomor VA yang tampil di halaman ini.</li><li>Konfirmasi pembayaran.</li></ol>', 2)
) AS v(code, title, content, sort_order) ON v.code = m.code
ON CONFLICT (payment_method_id, title) DO NOTHING;

INSERT INTO notification_templates (event_trigger, channel, subject, message_content, is_active)
VALUES
  (
    'ORDER_PENDING',
    'WHATSAPP',
    NULL,
    'Halo {nama}, pesanan *{order}* sebesar *{nominal}* menunggu pembayaran via {metode}. Nomor bayar: {va_number}. Mohon selesaikan pembayaran sebelum batas waktu. Terima kasih!',
    true
  ),
  (
    'ORDER_PAID',
    'WHATSAPP',
    NULL,
    'Terima kasih {nama}, pembayaran sebesar *{nominal}* untuk pesanan *{order}* via {metode} sudah kami terima. Pesanan Anda segera kami proses.',
    true
  ),
  (
    'ORDER_SHIPPED',
    'WHATSAPP',
    NULL,
    'Halo {nama}, pesanan *{order}* sudah dikirim lewat *{kurir}*. Nomor resi: *{resi}*. Terima kasih telah berbelanja di Teladan Kids!',
    true
  ),
  (
    'ORDER_PENDING',
    'EMAIL',
    'Menunggu Pembayaran - Pesanan {order}',
    '<h2>Halo {nama},</h2><p>Terima kasih telah berbelanja di <strong>Teladan Kids</strong>. Pesanan Anda dengan nomor <strong>{order}</strong> telah kami terima dan sedang menunggu pembayaran.</p><ul><li><strong>Total Pembayaran:</strong> {nominal}</li><li><strong>Metode Pembayaran:</strong> {metode}</li><li><strong>Nomor Bayar / VA:</strong> {va_number}</li><li><strong>Kurir:</strong> {kurir}</li></ul><p>Mohon segera selesaikan pembayaran sebelum batas waktu berakhir agar pesanan Anda dapat segera kami proses.</p><p>Salam hangat,<br /><strong>Tim Teladan Kids</strong></p>',
    true
  ),
  (
    'ORDER_PAID',
    'EMAIL',
    'Pembayaran Diterima - Pesanan {order}',
    '<h2>Terima kasih, {nama}!</h2><p>Pembayaran Anda untuk pesanan <strong>{order}</strong> telah berhasil kami terima.</p><ul><li><strong>Total Dibayar:</strong> {nominal}</li><li><strong>Metode Pembayaran:</strong> {metode}</li><li><strong>Kurir:</strong> {kurir}</li></ul><p>Pesanan Anda sedang kami siapkan untuk pengiriman. Kami akan mengirimkan notifikasi kembali beserta nomor resi setelah paket dikirim.</p><p>Salam hangat,<br /><strong>Tim Teladan Kids</strong></p>',
    true
  ),
  (
    'ORDER_SHIPPED',
    'EMAIL',
    'Pesanan Dikirim - Pesanan {order}',
    '<h2>Halo {nama}, pesanan Anda sudah dikirim!</h2><p>Kabar baik! Pesanan <strong>{order}</strong> telah kami serahkan ke jasa kirim.</p><ul><li><strong>Kurir:</strong> {kurir}</li><li><strong>Nomor Resi:</strong> {resi}</li><li><strong>Total Pesanan:</strong> {nominal}</li></ul><p>Silakan gunakan nomor resi di atas untuk melacak status pengiriman paket Anda.</p><p>Salam hangat,<br /><strong>Tim Teladan Kids</strong></p>',
    true
  )
ON CONFLICT (event_trigger, channel) DO NOTHING;
