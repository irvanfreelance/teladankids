# Panduan TikTok Pixel & Events API

Fitur ini memungkinkan admin Teladan Kids mengatur **TikTok Pixel (Browser)** dan **TikTok Events API (Server)** secara dinamis, termasuk pemetaan halaman → event dan trigger otomatis saat checkout & pembayaran `PAID`.

## 1. Ambil TikTok Pixel ID & Access Token
1. Buka **TikTok Ads Manager → Tools → Events → Web Events**.
2. Pilih Pixel Anda (atau buat baru: **Manual Setup → TikTok Pixel + Events API**).
3. Di tab **Settings**:
   - Salin **Pixel ID** → tempel di Admin **TikTok Pixel & API → Konfigurasi**.
   - Klik **Generate Access Token** di bagian **Events API** → tempel di kolom **Access Token** lalu simpan.

## 2. Aturan Dinamis Halaman → Event
Di tab **Aturan Halaman & Event**, Anda bisa mengatur halaman mana memicu event apa (`ViewContent`, `Search`, `AddToCart`, `InitiateCheckout`, `PlaceAnOrder`, `CompletePayment`, `CompleteRegistration`, `Contact`, `SubmitForm`, atau nama event manual). Setiap event membawa `event_id` yang sama antara Browser & Server agar otomatis terdeduplikasi.

## 3. Trigger Server-Side Checkout & PAID
- **Checkout Submit** → mengirim `PlaceAnOrder` dengan nominal pesanan, order ID, dan hash SHA-256 email/HP.
- **Pembayaran PAID (Midtrans / Orchestrator)** → mengirim `CompletePayment` dengan nominal transaksi lunas dan hash SHA-256 email/HP.

## 4. Testing
Salin **Test Event Code** dari tab **Test Events** di TikTok Events Manager, tempel di Admin, lalu klik **Kirim Test Event TikTok**. Setelah sukses, kosongkan kembali Test Event Code agar data masuk ke produksi.
