# PRD — White-label Single-Store E-commerce

> **Pemilik produk:** Muhammad Irvan Adrian Ramdani — PT Lentera Sinergi Prima
> **Klien/brand pertama (sampel):** Teladan Kids — kaos anak pahlawan muslim (Sa'ad, Al Fatih, Shalahuddin)
> **Versi:** 1.3 · **Tanggal:** 14 Desember 2026 (v7: status **Dibayar** + skema penjualan **Pre-Order**) · **Status:** Draft untuk review
> **Dokumen terkait:** [erd.md](erd.md) · [trd.md](trd.md) · [CLAUDE.md](CLAUDE.md) · [AGENTS.md](AGENTS.md)
> **Referensi visual:** prototipe HTML klik-able (`ecommerce_proto/index.html`) — **hanya referensi, bukan basis kode**.

---

## 1. Latar belakang

Teladan Kids akan membuka penjualan kaos anak karakter pahlawan muslim lewat **PO batch** menjelang Lebaran 2027. Penjualan lewat marketplace membuat brand tidak punya data pelanggan, margin terpotong, dan tampilan toko seragam dengan penjual lain. Dibutuhkan **toko online sendiri (single store, bukan marketplace)** yang familier seperti marketplace populer (Shopee/Tokopedia) sehingga pembeli tidak perlu belajar, tetapi sepenuhnya milik brand.

Pak Irvan berencana **menjual produk e-commerce ini ke brand lain**. Karena itu produk dirancang **white-label**: satu basis kode, **satu deploy Vercel + satu database Neon per toko** (single-tenant), dengan logo, nama toko, warna, dan "vibe" yang dapat diatur dari panel admin tanpa mengubah kode. Teladan Kids menjadi klien pertama sekaligus contoh (demo) untuk calon klien.

Prototipe HTML satu file sudah menunjukkan alur utama (publik, customer, admin, affiliate). Dokumen ini mengubahnya menjadi spesifikasi produk untuk dibangun ulang sebagai aplikasi **Next.js SSR** yang cepat dan ramah SEO.

## 2. Tujuan & metrik keberhasilan

| # | Tujuan | Metrik / target |
|---|--------|-----------------|
| G1 | Pembeli bisa menemukan produk, memilih varian, dan membayar dengan mudah di HP | Rasio checkout selesai ≥ 60% dari yang masuk halaman checkout; konversi pengunjung → pesanan dibayar ≥ 2% |
| G2 | Toko cepat dan terindeks baik di Google | LCP < 2,5 dtk (p75, 4G, mobile); INP < 200 ms; CLS < 0,1; skor Lighthouse SEO ≥ 95, Performance ≥ 90 |
| G3 | Admin mengelola toko sendiri tanpa developer | Tambah produk + varian + stok < 5 menit; ubah branding terlihat di toko < 1 menit |
| G4 | Pembayaran dan ongkir otomatis, minim kerja manual | ≥ 95% pesanan terbayar terkonfirmasi otomatis (webhook); ongkir dihitung otomatis 100% |
| G5 | Affiliate menjadi kanal penjualan terukur | Atribusi benar untuk ≥ 99% pesanan yang berasal dari link affiliate; komisi tercatat otomatis. Pembeli tidak pernah mengetik kode |
| G6 | Produk siap dijual ulang | Provisioning toko baru (deploy + database + branding dasar) ≤ 1 hari kerja dengan checklist ([trd.md §21](trd.md)) |
| G7 | Tahan lonjakan trafik (mis. PO dibuka, konten viral) | Halaman publik tetap < 2,5 dtk LCP pada 200 req/dtk; checkout tidak oversell stok |

## 3. Persona

| Persona | Deskripsi | Kebutuhan utama |
|---------|-----------|-----------------|
| **Bunda Aisyah (Pembeli)** — 32 th, ibu muda, 90% mengakses lewat HP, terbiasa Shopee | Mencari kaos karakter islami untuk anak; ingin cepat, aman, ada pelacakan | Tampilan familier, pilih ukuran/warna jelas, ongkir transparan, bayar QRIS/VA/e-wallet, lacak paket |
| **Pembeli tamu** | Datang dari Instagram/WhatsApp, tidak mau membuat akun | Checkout tanpa daftar, cek status pesanan dengan nomor pesanan |
| **Admin Toko (Mbak Rani)** — pemilik/ops brand, non-teknis | Mengelola produk, stok, pesanan, voucher, banner, laporan | Panel jelas (desktop & HP), ubah status pesanan cepat, ekspor laporan |
| **Affiliate (Rizky, Siti, Ustadz Budi)** — kreator/komunitas | Mempromosikan produk dan mendapat komisi | Link affiliate dengan slug pilihan sendiri, lihat klik/penjualan/komisi per link, materi promosi, ajukan pencairan |
| **Pemilik Produk (Pak Irvan / PT LSP)** | Menjual white-label ke banyak brand | Satu basis kode, branding dari admin, provisioning cepat, biaya infrastruktur per klien rendah |

## 4. Lingkup per area

Prioritas: **M** = Must (MVP), **S** = Should, **C** = Could.

### 4.1 Publik (tamu)

| Fitur | Prio | Catatan |
|-------|------|---------|
| Beranda: banner (carousel), kategori, voucher tampil, produk unggulan & terlaris | M | Tanpa flash sale |
| Pencarian, filter (kategori, rentang harga, ketersediaan), urutkan (terbaru, terlaris, termurah, termahal) | M | Pencarian toleran tanda baca ("saad" menemukan "Sa'ad") |
| Katalog + halaman kategori | M | SSR/ISR, pagination/infinite scroll |
| Detail produk: galeri, pilihan warna & ukuran, stok per varian, harga coret, ulasan, panduan ukuran | M | Varian habis tampil dinonaktifkan |
| **Pre-Order (PO):** badge "Pre-Order, tutup {tanggal}" di kartu & detail produk, hitung mundur tutup PO, estimasi kirim, sisa kuota; setelah tutup tampil "PO ditutup" dan tombol beli nonaktif | M | Bayar penuh (tanpa DP); PO dan Ready Stock tidak digabung dalam satu keranjang/pesanan |
| Keranjang (tamu & customer), ubah jumlah, voucher | M | Keranjang tamu tersimpan di browser/Redis |
| Checkout tamu **atau** login Google | M | Alamat (autocomplete wilayah), pilih kurir (ongkir otomatis), voucher, catatan |
| Pembayaran Midtrans (QRIS, VA bank, GoPay/ShopeePay) | M | Core API utama, Snap popup sebagai cadangan |
| Halaman pesanan sukses + instruksi bayar + hitung mundur batas bayar | M | |
| **Cek status pesanan** dengan nomor pesanan + nomor HP | M | Tanpa login, dibatasi rate limit |
| Tombol WhatsApp penjual | S | |
| Halaman statis (Tentang, Syarat, Kebijakan Privasi, Panduan Ukuran) | S | Konten dari admin (Tiptap) pada fase lanjut |

### 4.2 Customer (login Google saja)

| Fitur | Prio |
|-------|------|
| Login/daftar dengan Google (Auth.js), tanpa password | M |
| Akun: **Edit Profil** (nama, no. HP, jenis kelamin, tanggal lahir) | M |
| Akun: **Rekening Refund** (pilih bank, nomor rekening, nama pemilik; tampil tersamar; simpan/ubah) | M |
| Ajukan refund/pembatalan pesanan yang sudah dibayar memakai rekening refund tersimpan; lihat status refund | M |
| **Pesanan Saya** dengan tab *Belum Bayar · Dibayar · Dikemas · Dikirim · Selesai · Dibatalkan* | M |
| Detail pesanan + **timeline pelacakan** (status + event kurir) | M |
| Pesanan **Pre-Order**: tanggal tutup PO, estimasi kirim, dan status produksi di detail pesanan; refund hanya sebelum PO ditutup | M |
| Bayar ulang / ganti metode untuk pesanan Belum Bayar (selama belum kedaluwarsa) | M |
| Batalkan pesanan Belum Bayar | M |
| **Konfirmasi pesanan diterima** (Dikirim → Selesai) | M |
| Beri ulasan (rating 1–5, komentar, foto opsional) untuk item pesanan Selesai | M |
| Buku alamat: tambah, ubah, hapus, jadikan utama | M |
| Daftar jadi affiliate (menuju area Affiliate) | S |

### 4.3 Admin (1 role admin)

| Fitur | Prio | Catatan |
|-------|------|---------|
| Login email + password + TOTP | M | Lihat [trd.md §17](trd.md) |
| Layout responsif: sidebar lebar di desktop, navigasi bawah/menu di HP | M | |
| Dashboard: omzet, jumlah pesanan, pesanan perlu dikemas, grafik penjualan, stok menipis, top produk | M | Recharts |
| Produk & stok per varian: CRUD, galeri (drag & drop urutan), deskripsi rich text, penyesuaian stok + riwayat | M | Tiptap, dnd-kit, Vercel Blob |
| **Jenis penjualan produk: Ready stock / Pre-order** — untuk Pre-Order admin menentukan **tanggal tutup PO**, estimasi kirim, lama produksi, dan kuota opsional | M | Tutup PO dapat dimajukan ("Tutup PO sekarang") atau diubah lewat tanggal |
| **Rekap Pre-Order** per produk/varian (jumlah produksi dari pesanan yang sudah dibayar), filter pesanan Pre-Order, tombol **Mulai produksi** setelah PO ditutup | M | Mengubah `paid` → `packing` massal |
| Pesanan: daftar + filter, detail, ubah status, input resi / booking kurir, batalkan | M | Perubahan langsung terlihat di sisi customer |
| Voucher: persen / nominal / gratis ongkir, minimal belanja, kuota, periode, tampil publik | M | |
| Banner: CRUD + urutan drag & drop + jadwal | M | |
| Laporan penjualan per periode + **ekspor XLSX dan PDF** | M | |
| Affiliate: setujui/tangguhkan, aturan komisi global & per affiliate (persen ATAU nominal tetap), pencairan, materi promosi | M | |
| **Pengaturan toko:** nama, tagline, logo, favicon, 2 warna, preset vibe (Ceria/Minimalis/Elegan/Bold), WhatsApp, asal pengiriman, kurir aktif, metode bayar aktif, parameter affiliate | M | Diterapkan via CSS variables |
| Audit log perubahan penting | S | |

### 4.4 Affiliate

| Fitur | Prio |
|-------|------|
| Login (akun Google yang sama dengan customer; status affiliate disetujui admin) | M |
| Dashboard: klik, penjualan, komisi *pending / siap cair / sudah dibayar* | M |
| Atribusi **hanya lewat link** (`?ref=slug` / `&ref=slug` di halaman mana pun), tanpa kolom input kode; slug kustom; link toko, **link per produk**, pembuat link, tombol salin/bagikan | M |
| Riwayat komisi per pesanan | M |
| **Materi promosi** yang dapat diunduh (gambar + caption) | M |
| Ajukan pencairan (rekening bank) + riwayat pencairan | M |
| Aturan komisi: **persen atau nominal tetap per penjualan**, global atau per affiliate (diatur admin) | M |

## 5. User stories & kriteria penerimaan

### 5.1 Publik

| ID | Sebagai | Saya ingin | Kriteria penerimaan |
|----|---------|-----------|---------------------|
| PUB-01 | Pembeli | melihat beranda dengan banner, kategori, dan voucher | Beranda dirender server (HTML berisi produk saat View Source); banner aktif tampil sesuai urutan & jadwal; voucher publik aktif tampil dengan syarat; tidak ada elemen flash sale |
| PUB-02 | Pembeli | mencari dan memfilter produk | Pencarian "saad" menemukan "Sa'ad"; filter kategori/harga/ketersediaan dan 4 pilihan urutan bekerja dan tercermin di URL (bisa dibagikan); hasil kosong menampilkan saran; respons < 300 ms (p95) |
| PUB-03 | Pembeli | melihat detail produk dan memilih varian | Pilihan warna & ukuran; stok varian ditampilkan ("Sisa 3"); varian habis tidak bisa dipilih; harga & foto berubah mengikuti varian; tombol *Tambah ke keranjang* nonaktif sampai varian lengkap |
| PUB-04 | Pembeli | membaca ulasan produk | Rating rata-rata & jumlah; daftar ulasan terbaru dulu; hanya ulasan `published`; badge "Pembelian terverifikasi" bila terkait order item |
| PUB-05 | Pembeli | mengelola keranjang | Tambah/ubah/hapus item; jumlah dibatasi stok tersedia; subtotal real-time; keranjang bertahan setelah refresh; saat login keranjang tamu digabung |
| PUB-06 | Pembeli | memakai voucher | Kode divalidasi server (aktif, periode, min. belanja, kuota, limit per customer); pesan galat jelas ("Minimal belanja Rp100.000"); potongan terlihat di ringkasan |
| PUB-07 | Pembeli tamu | checkout tanpa akun | Wajib nama, HP (WhatsApp), alamat lengkap + wilayah; email opsional; tidak ada paksaan login; opsi "Masuk dengan Google" tersedia |
| PUB-08 | Pembeli | mendapat ongkir otomatis | Setelah alamat dipilih, daftar kurir + layanan + estimasi tiba + harga tampil < 3 dtk; kegagalan provider menampilkan pesan & tombol coba lagi, bukan halaman error |
| PUB-09 | Pembeli | membayar dengan metode pilihan | QRIS menampilkan QR + hitung mundur; VA menampilkan nomor VA + salin; e-wallet membuka deeplink/QR; bila Core API gagal, popup Snap muncul otomatis |
| PUB-10 | Pembeli | melihat konfirmasi pesanan | Halaman sukses menampilkan nomor pesanan, ringkasan, status pembayaran yang diperbarui otomatis (polling/SSE) tanpa reload |
| PUB-11 | Pembeli tamu | cek status pesanan | Input nomor pesanan + nomor HP yang cocok → status & timeline; kombinasi salah → pesan generik (tanpa bocor keberadaan nomor); dibatasi 10 percobaan/menit/IP |
| PUB-12 | Pembeli | memesan produk Pre-Order | Kartu/detail produk menampilkan badge **"Pre-Order, tutup {tanggal}"**, hitung mundur, estimasi kirim, dan sisa kuota (bila ada). Sebelum tutup: produk bisa dimasukkan ke keranjang dan dibayar **penuh**. Setelah tutup atau kuota penuh: badge **"PO ditutup"**/"kuota penuh", tombol beli nonaktif, tidak bisa checkout (validasi ulang di server saat checkout). Keranjang berisi produk Pre-Order tidak bisa dicampur dengan Ready Stock (pesan jelas, pilihan: selesaikan/kosongkan keranjang). Keranjang, checkout, halaman sukses, dan detail pesanan menampilkan tanggal tutup & estimasi kirim |

### 5.2 Customer

| ID | Sebagai | Saya ingin | Kriteria penerimaan |
|----|---------|-----------|---------------------|
| CUS-01 | Customer | login dengan Google | Satu klik; akun dibuat otomatis pada login pertama; tidak ada form password; sesi 30 hari; logout menghapus sesi |
| CUS-02 | Customer | melihat Pesanan Saya per tab | 6 tab (Belum Bayar, Dibayar, Dikemas, Dikirim, Selesai, Dibatalkan) dengan jumlah; urut terbaru; paginasi; pesanan tamu dengan email/HP sama dapat ditautkan setelah verifikasi (S) |
| CUS-03 | Customer | melihat timeline pelacakan | Menampilkan riwayat status + event kurir (waktu WIB, lokasi); nomor resi dapat disalin |
| CUS-04 | Customer | membatalkan pesanan Belum Bayar | Tombol hanya untuk `unpaid`; stok reservasi dilepas; voucher dikembalikan kuotanya; status `cancelled` + alasan |
| CUS-05 | Customer | mengonfirmasi pesanan diterima | Hanya untuk `shipped`; status → `completed`; memicu komisi affiliate menjadi siap-cair setelah masa tahan |
| CUS-06 | Customer | memberi ulasan | Hanya item dari pesanan `completed`, satu ulasan per item; rating wajib; rating produk diperbarui; foto ke Vercel Blob (maks 3, 5 MB) |
| CUS-07 | Customer | mengelola alamat | CRUD; tepat satu alamat utama; hapus bersifat soft delete (riwayat pesanan tidak berubah); wilayah via pencarian autocomplete |
| CUS-08 | Customer login | mengubah profil dasar | Layar **Edit Profil**: nama, no. HP/WhatsApp, jenis kelamin (`L`/`P`, opsional), tanggal lahir (opsional). Email dari Google hanya ditampilkan, tidak dapat diubah. Tautan ke Rekening Refund |
| CUS-09 | Customer login | menyimpan rekening untuk refund | Layar **Rekening Refund**: pilih bank (BCA, BNI, Mandiri, BRI, BSI, CIMB Niaga, Permata, BTN, Danamon, OCBC, Maybank, Bank Jago, SeaBank, lainnya), nomor rekening (angka, 6–20 digit), nama pemilik rekening. **Satu rekening per customer**; dapat diubah. Nomor rekening ditampilkan tersamar (mis. `•••• •••• 3456`) |
| CUS-10 | Customer login | mengajukan refund/pembatalan pesanan yang sudah dibayar | Tersedia untuk pesanan **Dibayar** atau **Dikemas** milik customer. **Pesanan Pre-Order hanya bisa diajukan refund sebelum tanggal tutup PO** (status Dibayar); setelah PO ditutup tombol diganti keterangan "PO ditutup, refund tidak tersedia" (kasus khusus ditangani admin). Customer memilih alasan dan memakai rekening refund tersimpan; bila belum ada, muncul ajakan **tambah rekening refund dulu** lalu kembali ke pengajuan. Setelah diajukan pesanan menjadi Dibatalkan dan status refund **Menunggu diproses**; setelah admin mentransfer, customer melihat **Refund selesai** |
| ADM-11 | Admin | memproses refund | Menu **Refund**: daftar pengajuan (filter diajukan/selesai), nomor pesanan, customer, jumlah, alasan, dan **rekening tujuan lengkap** (bank, nomor rekening penuh, nama pemilik; snapshot saat diajukan). Admin mentransfer manual lalu menekan **Tandai Ditransfer** (referensi transfer opsional); status menjadi refund selesai |

### 5.3 Admin

| ID | Sebagai | Saya ingin | Kriteria penerimaan |
|----|---------|-----------|---------------------|
| ADM-01 | Admin | login aman | Email+password+TOTP; 5 gagal / 15 menit mengunci sementara; sesi 8 jam; revoke via `session_version` |
| ADM-02 | Admin | melihat dashboard | Omzet, jumlah pesanan, pesanan perlu dikemas, stok menipis (< 5), grafik 30 hari, top 5 produk; memuat < 2 dtk |
| ADM-03 | Admin | mengelola produk & varian | CRUD; slug unik otomatis; varian warna × ukuran dengan SKU unik; deskripsi rich text disanitasi; produk `draft` tidak tampil di publik |
| ADM-04 | Admin | mengatur galeri | Unggah ke Vercel Blob (validasi tipe & ukuran); urutan drag & drop tersimpan; foto pertama jadi gambar utama |
| ADM-05 | Admin | menyesuaikan stok | Ubah stok per varian dengan alasan; tercatat di `inventory_movements`; tidak boleh membuat stok tersedia negatif |
| ADM-06 | Admin | mengelola pesanan | Filter status/tanggal/cari nomor; ubah status hanya sesuai transisi yang sah; input resi atau booking kurir via Biteship; semua perubahan tercatat riwayat + audit |
| ADM-13 | Admin | menjadikan produk Pre-Order | Di form produk pilih **Jenis penjualan: Ready stock / Pre-order**. Untuk Pre-Order wajib isi **tanggal tutup PO** (otomatis pukul 23.59 WIB) dan **estimasi tanggal kirim** (≥ tanggal tutup); opsional lama produksi (hari) dan **kuota PO** (kosong/0 = tanpa batas). Stok per variasi tidak dipakai. Mengubah tanggal tutup tidak mengubah pesanan lama (snapshot di item pesanan). Admin dapat menutup PO lebih awal. Daftar produk menampilkan badge PO dan pemakaian kuota |
| ADM-14 | Admin | merekap dan memproduksi Pre-Order | Menu **Rekap Pre-Order**: per produk tampil status (Dibuka/Ditutup/Kuota penuh), tanggal tutup, kuota terpakai, matriks warna × ukuran dari pesanan **sudah dibayar** (pesanan belum bayar ditandai terpisah). Setelah PO ditutup tombol **Mulai produksi** mengubah semua pesanan `Dibayar` produk itu menjadi `Dikemas`; sebelum ditutup tombol proses per pesanan nonaktif ("Tunggu PO ditutup"). Daftar pesanan punya filter **Pre-Order** |
| ADM-07 | Admin | mengelola voucher | CRUD 3 tipe; kode unik (tidak peka huruf besar); kuota & pemakaian terlihat; nonaktifkan tanpa menghapus |
| ADM-08 | Admin | mengelola banner | CRUD; urutan drag & drop; jadwal tayang; pratinjau mobile/desktop |
| ADM-09 | Admin | melihat laporan & ekspor | Filter periode & status; ringkasan (omzet, ongkir, diskon, jumlah pesanan, rata-rata nilai pesanan); unduh **XLSX** dan **PDF** dengan angka sama dengan layar |
| ADM-10 | Admin | mengelola affiliate | Setujui/tangguhkan; lihat/ubah **slug link** dan link affiliate, klik, penjualan; atur komisi global dan override per affiliate (persen atau nominal); atur masa berlaku atribusi (`affiliate_cookie_days`); proses pencairan (tandai dibayar + referensi transfer) |
| ADM-11 | Admin | mengatur branding toko | Ubah nama, logo, favicon, warna, vibe → pratinjau langsung; setelah simpan, toko publik memakai tema baru ≤ 1 menit tanpa deploy; kontras teks otomatis aman (WCAG AA) |
| ADM-12 | Admin | memakai panel di HP | Semua fitur admin dapat dipakai di layar 360 px (menu bawah, tabel menjadi kartu) |

### 5.4 Affiliate

| ID | Sebagai | Saya ingin | Kriteria penerimaan |
|----|---------|-----------|---------------------|
| AFF-01 | Calon affiliate | mendaftar | Login Google → isi nama, HP, rekening → status `pending` sampai admin setujui; setelah disetujui affiliate **memilih slug link**-nya sendiri (huruf kecil `a-z`, angka, `-`, 3–30 karakter, unik) |
| AFF-02 | Affiliate | melihat dashboard | Total klik, pesanan, omzet atribusi, komisi `pending` / `siap cair` / `dibayar`, periode dapat diubah |
| AFF-03 | Affiliate | membagikan link | Dashboard berbasis link: **Link toko saya**, slug kustom yang bisa diubah (cek ketersediaan), penjelasan "Tambahkan `?ref=slug` / `&ref=slug` di ujung link halaman mana pun" beserta contoh, **pembuat link** (tempel URL halaman mana pun → hasil dengan ref), link per produk (cari produk, Salin link, Bagikan, QR), tombol bagikan WhatsApp/Telegram/Facebook/X dan Web Share API; statistik per link (klik, order, komisi) |
| AFF-08 | Affiliate | mengubah slug link | Slug unik, lowercase, hanya `a-z0-9-`; admin juga dapat mengubah slug affiliate |
| AFF-04 | Affiliate | melihat riwayat komisi | Per pesanan: tanggal, nomor pesanan (disamarkan sebagian), basis, komisi, status; tidak menampilkan data pribadi pembeli |
| AFF-05 | Affiliate | mengunduh materi promosi | Daftar gambar + caption (salin) yang otomatis menyertakan **link affiliate**, bukan kode; unduhan dihitung |
| AFF-06 | Affiliate | mengajukan pencairan | Hanya saldo `siap cair` ≥ minimum (`affiliate_min_payout`); saldo dikunci ke pengajuan; status `requested → paid/rejected` |
| AFF-07 | Admin | mengatur komisi fleksibel | Aturan global (persen **atau** nominal per penjualan) dan aturan per affiliate yang menimpa global; perubahan hanya berlaku untuk pesanan berikutnya (snapshot di komisi) |

## 6. Alur utama

### 6.1 Checkout

```mermaid
flowchart TD
  A[Keranjang] --> B{Sudah login?}
  B -- Ya --> C[Pilih/isi alamat dari buku alamat]
  B -- Tidak --> B2[Isi data tamu: nama, HP, alamat<br/>atau Masuk dengan Google]
  B2 --> C
  C --> D[Hitung ongkir otomatis<br/>Biteship: kurir + layanan]
  D --> E[Pilih kurir, voucher, catatan]
  E --> F[Review ringkasan: subtotal - diskon + ongkir]
  F --> G[Pilih metode bayar]
  G --> H[POST /api/orders<br/>validasi harga/stok/ongkir/voucher di server]
  H --> I{Stok cukup?}
  I -- Tidak --> J[Tampilkan varian habis, kembali ke keranjang]
  I -- Ya --> K[Transaksi DB: buat order unpaid,<br/>reservasi stok, catat voucher, riwayat]
  K --> L[POST /api/payments: Midtrans Core API charge]
  L --> M{Charge berhasil?}
  M -- Ya --> N[Halaman bayar: QR / VA / deeplink + hitung mundur]
  M -- Gagal --> O[Fallback: buat Snap token, buka popup Snap]
  O --> N
```

Aturan: harga, stok, ongkir, voucher **selalu dihitung ulang di server**; klien tidak pernah dipercaya. Pesanan dibuat dengan batas bayar `order_expiry_minutes` (default 60 menit). Klik ganda dicegah dengan idempotency key.

### 6.2 Pembayaran & webhook

```mermaid
sequenceDiagram
  participant U as Pembeli
  participant W as Web (Next.js)
  participant M as Midtrans
  participant DB as Neon
  U->>W: Pilih metode bayar
  W->>M: Core API charge (order_id = ORD...-1)
  M-->>W: QR string / VA / deeplink
  W->>DB: INSERT payments (pending)
  W-->>U: Instruksi bayar
  U->>M: Bayar (QRIS/VA/e-wallet)
  M->>W: POST notification (signature SHA512)
  W->>W: Verifikasi signature + idempotency key
  W->>DB: Transaksi: payment settlement, order paid (Dibayar),<br/>kurangi stok, buat komisi affiliate, catat riwayat
  W-->>M: 200 OK
  W-->>U: Status halaman otomatis berubah (polling)
```

Kedaluwarsa: notifikasi `expire`/`cancel` atau job terjadwal (`cron`) → order `cancelled` (alasan "Pembayaran kedaluwarsa"), reservasi stok dilepas, kuota voucher dikembalikan.

### 6.3 Atribusi affiliate

```mermaid
flowchart LR
  A["Pengunjung buka halaman mana pun<br/>dengan ?ref=slug atau &ref=slug"] --> B[Island klien membaca ref<br/>dari query string atau hash]
  B --> C[POST /api/affiliate-clicks]
  C --> D[Server: validasi slug aktif, dedupe harian,<br/>simpan klik, set cookie httpOnly tk_ref 30 hari]
  D --> E["Pengunjung menjelajah seluruh toko:<br/>semua halaman & produk teratribusi"]
  E --> F[Checkout: server membaca cookie tk_ref<br/>lalu mengisi orders.affiliate_id dan affiliate_click_id]
  F --> G[Pembayaran sukses: komisi berstatus pending]
  G --> H[Pesanan selesai + masa tahan N hari: komisi ready]
  H --> I[Affiliate ajukan payout, admin bayar: komisi paid]
```

Aturan: atribusi **hanya dari link**; tidak ada kolom untuk mengetik kode di keranjang, checkout, atau pendaftaran. Parameter `ref` boleh ditempel di **URL/halaman mana pun** (`/?ref=aiza`, `/katalog?cat=kaos&ref=aiza`, `/produk/{slug}?ref=aiza`) dan dibaca di mana pun ia muncul (`?ref=` bila belum ada parameter lain, `&ref=` bila sudah ada). Setelah mendarat, **seluruh halaman dan produk** yang dikunjungi teratribusi ke affiliate tersebut (sitewide), dan atribusi bertahan sampai link affiliate lain dibuka (**last-click wins**) atau masa berlaku habis (default 30 hari, dapat diatur: `affiliate_cookie_days`). Pesanan dibuat otomatis teratribusi; pembelian sendiri (email/HP/customer sama dengan affiliate) tidak mendapat komisi; komisi dihitung dari `subtotal − diskon barang` (ongkir tidak termasuk); pesanan dibatalkan → komisi `cancelled`. Halaman publik tetap statis/di-cache karena penangkapan `?ref=` dilakukan oleh island klien kecil.

### 6.5 Refund dengan rekening refund customer

```mermaid
flowchart LR
  A[Customer login simpan rekening refund<br/>bank + nomor + nama pemilik] --> B[Pesanan sudah dibayar<br/>Dibayar / Dikemas]
  B --> C[Customer: Ajukan Refund + alasan]
  C --> D{Punya rekening refund?}
  D -- belum --> E[Arahkan ke Rekening Refund<br/>lalu kembali ke pengajuan]
  E --> C
  D -- sudah --> F[Buat order_refunds: snapshot rekening<br/>pesanan menjadi Dibatalkan]
  F --> G[Admin: menu Refund melihat rekening lengkap]
  G --> H[Admin transfer manual lalu Tandai Ditransfer]
  H --> I[Customer melihat Refund selesai]
```

Aturan: satu rekening refund per customer; refund menyimpan snapshot rekening saat diajukan; maksimal satu refund aktif per pesanan; nomor rekening tersamar di sisi customer dan lengkap di sisi admin. Pencairan otomatis via disbursement Midtrans (Iris), Xendit, atau Flip opsional di fase lanjut.

### 6.4 Siklus status pesanan

```mermaid
stateDiagram-v2
  [*] --> unpaid: Checkout
  unpaid --> paid: Pembayaran settlement (webhook)
  unpaid --> cancelled: Expire / batal customer / deny
  paid --> packing: Admin proses (PO: setelah PO ditutup)
  paid --> cancelled: Refund customer (PO: sebelum tutup) / admin
  packing --> shipped: Admin input resi / booking kurir
  packing --> cancelled: Admin batalkan (refund manual)
  shipped --> completed: Customer konfirmasi / auto-complete H+7
  completed --> [*]
  cancelled --> [*]
```

| Status DB | Label UI | Pemicu | Efek samping |
|-----------|----------|--------|--------------|
| `unpaid` | Belum Bayar | Pesanan dibuat | Stok direservasi, batas bayar berjalan |
| `paid` | Dibayar | Webhook pembayaran sukses | `paid_at` terisi; `stock_on_hand` & `stock_reserved` berkurang (item ready), komisi `pending`, notifikasi ke admin; pesanan PO menunggu PO ditutup |
| `packing` | Dikemas | Admin memproses (PO: setelah PO ditutup / mulai produksi) | `packing_at` terisi; riwayat status dicatat |
| `shipped` | Dikirim | Admin input resi / booking Biteship | Event tracking mulai masuk (webhook Biteship) |
| `completed` | Selesai | Konfirmasi customer atau auto-complete H+7 setelah `delivered` | Ulasan dibuka, komisi `ready` setelah masa tahan |
| `cancelled` | Dibatalkan | Expire, batal customer, refund, atau admin | Stok/voucher/kuota PO dikembalikan, komisi `cancelled`; pesanan yang sudah dibayar memicu refund |

### 6.5 Skema penjualan Pre-Order (PO)

```mermaid
flowchart TD
  A[Admin: produk → Jenis penjualan = Pre-order<br/>isi tanggal tutup, est. kirim, kuota] --> B[Toko: badge Pre-Order, tutup tanggal + hitung mundur]
  B --> C{PO terbuka?<br/>po_close_at lebih dari sekarang<br/>dan kuota belum penuh}
  C -- Tidak --> D[Badge PO ditutup<br/>tombol beli nonaktif]
  C -- Ya --> E[Keranjang: hanya PO saja<br/>tidak dicampur Ready Stock]
  E --> F[Checkout: server validasi PO terbuka + reservasi kuota atomik]
  F --> G[Bayar penuh via Midtrans]
  G --> H[Status Dibayar - menunggu PO ditutup]
  H --> I{Tanggal tutup tercapai<br/>atau admin Tutup PO sekarang}
  I --> J[Admin lihat Rekap Pre-Order<br/>jumlah produksi per varian]
  J --> K[Mulai produksi: Dibayar → Dikemas]
  K --> L[Dikirim sesuai estimasi → Selesai]
```

**Aturan keputusan Pre-Order:**

| # | Aturan | Alasan |
|---|--------|--------|
| 1 | Level **produk** (bukan varian): satu produk `ready` atau `preorder` | Admin hanya mengatur satu tanggal tutup per batch; varian tetap bebas warna/ukuran |
| 2 | Tanggal tutup disimpan sebagai `po_close_at` (default pukul 23.59 WIB); **status buka/tutup dihitung**, bukan disimpan | Tidak butuh job penutup; tidak ada status basi |
| 3 | **Bayar penuh**, tanpa DP/cicilan | Menyederhanakan Midtrans dan rekonsiliasi; DP masuk di luar lingkup v1 |
| 4 | **Tidak boleh campur** PO dan Ready Stock dalam satu keranjang/pesanan | Jadwal kirim berbeda; satu pesanan = satu estimasi kirim; ongkir tidak ambigu |
| 5 | **Kuota opsional** (`po_quota`) dihitung dalam unit; dijaga atomik dan dikembalikan bila pesanan batal/kedaluwarsa | Mencegah pesanan melebihi kapasitas produksi |
| 6 | Pesanan PO yang dibayar tetap `Dibayar` sampai PO ditutup; setelah itu admin **Mulai produksi** (→ `Dikemas`) | Produksi dimulai setelah jumlah final diketahui |
| 7 | Estimasi kirim di item pesanan adalah **snapshot**; mengubah jadwal produk tidak mengubah pesanan lama | Konsistensi janji ke pembeli |
| 8 | Refund customer atas pesanan PO hanya **sebelum PO ditutup**; setelahnya hanya lewat admin | Produksi sudah dihitung dari pesanan terbayar |
| 9 | Stok varian tidak dipakai untuk PO (`stock_on_hand = 0`); tidak ada reservasi stok | Barang belum diproduksi |

## 7. Persyaratan non-fungsional

| Kategori | Persyaratan |
|----------|-------------|
| **Mobile-first** | Dirancang mulai 360 px; area sentuh ≥ 44 px; bottom navigation di HP; admin responsif (sidebar desktop ↔ menu HP) |
| **Performa** | LCP < 2,5 dtk, INP < 200 ms, CLS < 0,1 (p75 mobile 4G); TTFB halaman publik ter-cache < 600 ms; JS awal halaman publik ≤ 170 KB gzip; gambar WebP/AVIF via `next/image` |
| **SEO** | SSR/ISR; metadata, canonical, OG image, JSON-LD `Product`/`BreadcrumbList`, `sitemap.xml`, `robots.txt`, URL bersih berbahasa Indonesia; halaman keranjang/checkout/akun `noindex` |
| **Trafik tinggi** | Target desain: 200 req/dtk baca & 20 checkout/dtk burst; cache CDN + ISR + Redis; stok tidak boleh oversell; webhook idempoten; rate limiting |
| **Ketersediaan** | Target 99,9%; degradasi anggun: bila ongkir/pembayaran Core API gagal ada fallback (Snap, coba lagi) |
| **Keamanan** | HTTPS, zod pada semua input, query berparameter, rate limit, verifikasi signature webhook, sanitasi HTML Tiptap, cookie `httpOnly`+`Secure`+`SameSite`, rahasia hanya di env |
| **Privasi** | Data pribadi minimum; IP affiliate disimpan sebagai hash; patuh UU PDP (hak hapus/anonimisasi customer) |
| **Aksesibilitas** | Kontras WCAG AA (otomatis untuk warna brand), navigasi keyboard, label form, `alt` gambar |
| **Bahasa & lokal** | UI **Bahasa Indonesia**; mata uang Rp (`Intl.NumberFormat('id-ID')`); zona waktu Asia/Jakarta; format tanggal id-ID |
| **Observabilitas** | Log terstruktur, error tracking, metrik pembayaran/webhook, alert (lihat [trd.md §19](trd.md)) |
| **Dapat dijual ulang** | Tanpa kode khusus klien; semua branding dari `store_settings`; provisioning terdokumentasi |

## 8. Di luar lingkup (versi 1)

- **Flash sale** (dikeluarkan dari prototipe dan seluruh dokumen; kandidat fase berikutnya).
- Marketplace / multi-vendor; multi-tenant dalam satu database (dipilih single-tenant).
- Multi-role admin (hanya 1 role admin); manajemen tim dengan izin granular.
- COD, kartu kredit/debit, cicilan, Paylater, **DP/pembayaran bertahap untuk Pre-Order** (PO selalu dibayar penuh).
- Poin loyalti, wishlist, program referral antar-customer, chat langsung.
- Multi-gudang, multi-mata uang, multi-bahasa, aplikasi mobile native.
- Refund otomatis / disbursement otomatis (Midtrans Iris, Xendit, Flip). Refund saat ini ditransfer manual oleh admin ke rekening refund customer dan dicatat di menu Refund.
- CMS halaman bebas dan blog (fase lanjut).

## 9. Fase rilis (indikatif)

| Fase | Isi | Keluaran | Estimasi |
|------|-----|----------|----------|
| **0 — Fondasi** | Repo template, Next.js 16, Tailwind + shadcn/ui, design system + theming CSS variable, Neon + migrasi + seed, Upstash, CI/CD, lint aturan arsitektur | Skeleton yang ter-deploy di Vercel | 1–2 minggu |
| **1 — Etalase & checkout (MVP publik)** | Beranda, katalog, detail produk, pencarian, keranjang, checkout tamu, ongkir Biteship, pembayaran Midtrans (Core + Snap fallback), webhook, cek status | Toko bisa menerima pesanan | 3–4 minggu |
| **2 — Customer & Admin** | Login Google, Pesanan Saya, alamat, ulasan; admin: produk/stok, pesanan, voucher, banner, pengaturan toko, laporan XLSX/PDF, dashboard | Operasional toko mandiri | 3–4 minggu |
| **3 — Affiliate** | Pendaftaran, atribusi, komisi, dashboard, materi promosi, payout, admin affiliate | Kanal affiliate aktif | 2 minggu |
| **4 — Hardening & peluncuran Teladan Kids** | Uji beban, SEO audit, keamanan, observabilitas, UAT, data produk asli, Midtrans & Biteship produksi | Go-live PO Batch 1 | 1–2 minggu |
| **5 — Produktisasi white-label** | Skrip provisioning, dokumentasi klien, demo store, template repo | Siap dijual ke brand kedua | 1–2 minggu |
| **Backlog** | Flash sale, email/WhatsApp notifikasi lanjutan, halaman CMS, poin loyalti, multi-gudang | — | — |

> Target peluncuran Teladan Kids: PO dibuka **15 Desember 2026** (rencana konten). Jadwal fase di atas bersifat indikatif dan perlu disesuaikan: bila tanggal itu tetap, **Fase 1 (publik + checkout) menjadi prioritas tunggal** dan fase 2–3 menyusul setelah PO berjalan; sementara itu pesanan dapat dikelola lewat database/admin minimal.

## 10. Asumsi, risiko, dan pertanyaan terbuka

| Item | Keterangan | Mitigasi / tindak lanjut |
|------|------------|--------------------------|
| Harga kaos Rp79.000 | Diasumsikan sama untuk 3 karakter (belum dikonfirmasi final) | Konfirmasi Pak Irvan; tersimpan di data, mudah diubah |
| Akun Midtrans & Biteship | Butuh verifikasi bisnis dan biaya (MDR, tarif kurir, kuota API) | Mulai pendaftaran sekarang; pakai sandbox saat pengembangan |
| Auth.js dalam mode pemeliharaan | Tim Better Auth hanya merilis perbaikan keamanan | Dibungkus di `src/server/auth/`; opsi migrasi ke Better Auth ([trd.md §17](trd.md)) |
| Lonjakan trafik saat PO dibuka | Stok terbatas, banyak checkout bersamaan | Reservasi stok atomik, rate limit, ISR/CDN, uji beban sebelum 15 Des |
| Satu database per klien | Biaya & operasi bertambah seiring jumlah klien | Skrip provisioning; Neon free/Launch plan per klien; dashboard biaya |
| Notifikasi (email/WhatsApp) | Belum dalam lingkup MVP | Admin memantau pesanan dari panel; tombol WhatsApp pembeli → penjual; email transaksional (Resend) sebagai *Should* |
| Foto produk asli | Prototipe memakai foto stok Unsplash | Foto kaos Teladan Kids diunggah admin ke Vercel Blob sebelum go-live |
