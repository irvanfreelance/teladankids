# Panduan Meta Pixel & Conversions API (CAPI) — Facebook & Instagram Ads

Fitur ini memungkinkan admin Teladan Kids mengatur **Meta Pixel (Browser)** dan **Meta Conversions API / CAPI (Server)** secara dinamis tanpa perlu mengubah kode, termasuk menentukan halaman mana yang memicu event apa.

## 1. Ambil Meta Pixel ID (Dataset ID)
1. Buka **Meta Events Manager** → **Data Sources**.
2. Pilih Dataset/Pixel toko Anda (atau buat baru: **Connect Data → Web**).
3. Masuk ke tab **Settings**, salin **Dataset ID / Pixel ID**.
4. Buka Admin Teladan Kids → **Meta Pixel & CAPI** → tab **Konfigurasi Pixel & CAPI**, tempel Pixel ID.

## 2. Buat Conversions API (CAPI) Access Token
1. Di **Meta Events Manager → Settings**, gulir ke **Conversions API → Set up direct integration**.
2. Klik **Generate access token** lalu salin.
3. Tempel di kolom **CAPI Access Token** pada halaman Admin lalu klik **Simpan Konfigurasi**.
   - Token disimpan hanya di database server dan **tidak pernah dikirim ke browser pengunjung**.

## 3. Atur Pemetaan Halaman → Event (Dinamis)
Di tab **Aturan Halaman & Event**, Anda dapat menambah, mengubah, mengaktifkan/nonaktifkan, atau menghapus aturan:
- **Pola Path** mendukung 3 mode pencocokan:
  - `wildcard`: mendukung `*`, contoh `/produk/*`, `/bayar/*`, `/kategori/*`
  - `exact`: cocok persis, contoh `/checkout`, `/keranjang`, `/`
  - `prefix`: cocok dengan awalan path, contoh `/produk`
- **Event**: pilih Standard Event Meta (`PageView`, `ViewContent`, `Search`, `AddToCart`, `InitiateCheckout`, `AddPaymentInfo`, `Purchase`, `Lead`, `CompleteRegistration`, `Contact`) atau centang **Custom Event** untuk nama event kustom.
- **Deduplikasi otomatis**: setiap kali aturan cocok, sistem membuat `event_id` unik yang dikirim bersamaan ke Pixel (browser) dan CAPI (server) agar tidak terhitung ganda di Meta Events Manager.

## 4. Verifikasi & Testing
1. Salin **Test Event Code** dari **Meta Events Manager → Test Events** (mis. `TEST12345`).
2. Masukkan ke kolom **Test Event Code** di Admin → simpan.
3. Klik **Kirim Test Event CAPI** untuk menguji koneksi server ke Meta Graph API.
4. Buka situs toko dan kunjungi halaman yang sudah diberi aturan; pastikan di Meta Events Manager muncul event dari **Browser** dan **Server** dengan status **Deduplicated**.
5. Setelah selesai uji coba, **kosongkan kembali Test Event Code** lalu simpan.
