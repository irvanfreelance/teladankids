# Panduan Integrasi Webhook Payment Callback Orchestrator — Teladan Kids (`teladankids.com`)

> Dokumen referensi untuk developer dan AI coding agent di repo **teladankids.com**.
> Semua detail (nama header, rumus signature, payload, retry) diambil langsung dari kode live
> `irvanfreelance/payment-callback-orchestrator` branch `main` (per 24 Desember 2026).
> Kode platform: **`TK`** · Secret env: **`PLATFORM_TK_WEBHOOK_SECRET`**

---

## Daftar Isi

1. [Ringkasan Arsitektur & URL Penting](#1-ringkasan-arsitektur--url-penting)
2. [Aturan Format `order_id` & Routing Rules](#2-aturan-format-order_id--routing-rules)
3. [Konfigurasi Secret & Environment Variable](#3-konfigurasi-secret--environment-variable)
4. [Kontrak Webhook Masuk (HTTP Headers & Payload JSON)](#4-kontrak-webhook-masuk-http-headers--payload-json)
5. [Cara Verifikasi Signature HMAC-SHA256](#5-cara-verifikasi-signature-hmac-sha256)
6. [Idempotency, Status Pembayaran, & Response HTTP](#6-idempotency-status-pembayaran--response-http)
7. [Retry, DLQ, & Checklist Go-Live](#7-retry-dlq--checklist-go-live)

---

## 1. Ringkasan Arsitektur & URL Penting

Satu akun Midtrans dipakai bersama oleh `teladankids.com` dan `bisnislevelup.id`. Midtrans hanya bisa mengirim notifikasi ke **satu** URL, yaitu orchestrator. Orchestrator memverifikasi signature Midtrans (SHA-512), menentukan platform tujuan dari prefix `order_id`, lalu meneruskan event ke webhook platform dengan signature HMAC-SHA256 milik platform tersebut.

```
Pembeli bayar di teladankids.com
        │  (order_id WAJIB diawali TK-)
        ▼
     Midtrans
        │  POST notifikasi pembayaran
        ▼
Payment Callback Orchestrator
https://payment-callback-orchestrator.vercel.app/v1/callbacks/midtrans
        │  routing berdasarkan prefix order_id  →  TK
        │  POST + HMAC-SHA256 (secret PLATFORM_TK_WEBHOOK_SECRET)
        ▼
Webhook teladankids.com
https://teladankids.com/api/webhooks/payment-orchestrator
```

| Item | Nilai |
|---|---|
| URL callback Midtrans (Payment Notification URL di dashboard Midtrans) | `https://payment-callback-orchestrator.vercel.app/v1/callbacks/midtrans` |
| Method dari Midtrans | `POST` (JSON) |
| URL webhook Teladan Kids (target, sesuai seed) | `https://teladankids.com/api/webhooks/payment-orchestrator` |
| Method dari orchestrator ke platform | `POST` |
| Admin Panel orchestrator | `https://payment-callback-orchestrator.vercel.app/admin` |
| Kode platform | `TK` |
| Domain platform | `teladankids.com` |

Catatan:
- Orchestrator **tidak mengikuti redirect** (`redirect: "manual"`). Jika URL webhook membalas `301/302/307/308` (misalnya `http` → `https` atau tanpa `www` → `www`), pengiriman dianggap **gagal**. Pastikan URL target langsung `https` final tanpa redirect.
- URL webhook target tersimpan di tabel `platforms` dan bisa diubah admin melalui menu *Platforms*. Jika path di teladankids.com berbeda dari `https://teladankids.com/api/webhooks/payment-orchestrator`, samakan konfigurasinya di Admin Panel.
- Setelah orchestrator aktif, **jangan** lagi mengandalkan notifikasi Midtrans langsung ke teladankids.com; sumber kebenaran notifikasi adalah webhook orchestrator.

---

## 2. Aturan Format `order_id` & Routing Rules

### 2.1 Konvensi wajib

Setiap transaksi Midtrans yang dibuat oleh **teladankids.com** **WAJIB** memakai `order_id` yang diawali **`TK-`** (huruf besar).

Format yang direkomendasikan (sesuai deskripsi rule di seed):

```
TK-YYYYMMDD-XXXXXX
```

Contoh: `TK-20261224-000101`

`order_id` Midtrans maksimal 50 karakter dan harus unik per transaksi.

### 2.2 Routing rules di orchestrator (dari seed)

| match_type | pattern | priority | Platform tujuan |
|---|---|---|---|
| `prefix` | `TK-` | 100 | Teladan Kids (`teladankids.com`) |
| `prefix` | `BLU-` | 100 | Bisnis Level Up (`bisnislevelup.id`) |
| `regex` | `^TKD[0-9]{6,}$` | 200 | Teladan Kids (`teladankids.com`) |

Rule prefix `TK-` untuk Teladan Kids: **match_type `prefix`**, **pattern `TK-`**, **priority `100`**, aktif.
Pencocokan prefix dilakukan dengan SQL `order_id LIKE 'TK-%'` → **case-sensitive**.

Selain rule prefix, ada satu rule **regex** khusus Teladan Kids untuk format donasi lama:

| match_type | pattern | priority | Keterangan |
|---|---|---|---|
| `regex` | `^TKD[0-9]{6,}$` | 200 | Format donasi lama Teladan Kids tanpa tanda hubung (mis. `TKD123456`) |

Urutan evaluasi rule: **exact → prefix → regex**, lalu `priority` menaik (angka kecil menang), lalu panjang pattern menurun. Karena `TK-` dievaluasi sebagai prefix, order `TK-...` selalu masuk ke Teladan Kids.

### 2.3 Contoh valid vs tidak valid untuk Teladan Kids

**Valid (akan di-route ke teladankids.com):**

- `TK-20261224-000101`
- `TK-20261224-000102`
- `TK-ORDER-ABC123` (apa pun yang diawali `TK-` cocok)
- `TKD123456` (cocok dengan regex lama `^TKD[0-9]{6,}$` milik Teladan Kids)

**Tidak valid / salah tujuan:**

| order_id | Akibat |
|---|---|
| `tk-20261224-000101` | Huruf kecil — pencocokan bersifat *case-sensitive* |
| `TELADANKIDS-000101` | Tidak diawali `TK-` |
| `20261224-000101` | Tanpa prefix |
| `ORDER-TK-000101` | Prefix `TK-` tidak berada di awal |
| `BLU-20261224-000201` | Prefix milik Bisnis Level Up → dikirim ke `bisnislevelup.id` |
| `LEGACY-998877` | Tidak cocok rule mana pun → Unrouted |

### 2.4 Jika prefix salah → Unrouted Orders

- Callback Midtrans tetap dicatat dan orchestrator tetap membalas Midtrans `200 OK`.
- Jika `order_id` tidak cocok dengan rule mana pun, transaksi masuk ke menu **Unrouted Orders** di Admin Panel dan **tidak ada webhook yang dikirim** ke platform mana pun.
- Admin dapat melakukan *override routing* manual ke `TK` (dengan alasan). Saat override, orchestrator membuat delivery job ke webhook Teladan Kids. Payload hasil override manual **lebih ringkas**: tidak memuat objek `vendor`, dan `data` hanya berisi `order_id`, `status`, `amount`, `currency`. Handler harus tetap bisa memproses payload seperti ini.
- Admin juga dapat membuat rule prefix otomatis dari order unrouted.

---

## 3. Konfigurasi Secret & Environment Variable

### 3.1 Shared secret

| Sisi | Nama environment variable |
|---|---|
| Orchestrator (Vercel, project `payment-callback-orchestrator`) | `PLATFORM_TK_WEBHOOK_SECRET` — dirujuk di database sebagai `env://PLATFORM_TK_WEBHOOK_SECRET` |
| Teladan Kids (`teladankids.com`) | `PLATFORM_TK_WEBHOOK_SECRET` (disarankan memakai nama yang sama agar mudah dilacak) |

- Secret ini adalah **shared secret** untuk HMAC-SHA256. Nilainya **harus sama persis** (karakter per karakter, tanpa spasi/newline tambahan) di Vercel orchestrator dan di server teladankids.com.
- Secret Teladan Kids **harus berbeda** dari secret platform lain (`PLATFORM_BLU_WEBHOOK_SECRET`), supaya rotasi salah satu tidak berdampak ke yang lain.
- Jangan pernah commit secret ke git, kirim lewat chat publik, atau taruh di kode frontend.

### 3.2 Generate secret aman (32 byte hex = 64 karakter)

```bash
openssl rand -hex 32
```

### 3.3 Pemasangan

1. Generate secret baru dengan perintah di atas.
2. Pasang di **Vercel orchestrator** → Settings → Environment Variables → `PLATFORM_TK_WEBHOOK_SECRET` (environment Production), lalu **Redeploy**.
3. Pasang nilai yang sama di environment server/hosting **teladankids.com** sebagai `PLATFORM_TK_WEBHOOK_SECRET`, lalu restart/redeploy aplikasi.
4. Uji dengan tombol **Test Ping** di Admin Panel orchestrator → menu *Platforms* → Teladan Kids. Ping dikirim dengan signature yang valid; endpoint harus membalas `2xx`.

> Jika `PLATFORM_TK_WEBHOOK_SECRET` belum terpasang di orchestrator, orchestrator tetap mengirim request tetapi dengan header `X-Orchestrator-Signature: v1=missing_secret`, yang pasti gagal diverifikasi.

### 3.4 Rotasi secret

Orchestrator mendukung masa transisi: jika `previous_webhook_secret_ref` diisi, header signature berisi **dua** signature dipisah koma:

```
X-Orchestrator-Signature: v1=<hmac_secret_baru>,v1=<hmac_secret_lama>
```

Karena itu, saat parsing header, **pecah berdasarkan koma** dan terima request jika **salah satu** signature cocok (contoh kode di bagian 5 sudah menangani ini).

Langkah rotasi yang disarankan:
1. Generate secret baru.
2. Di teladankids.com, terima sementara secret baru **dan** lama (opsional), atau langsung ganti ke baru setelah langkah 3.
3. Di orchestrator, pindahkan referensi lama ke `previous_webhook_secret_ref` (fitur rotasi di Admin Panel) dan ubah nilai `PLATFORM_TK_WEBHOOK_SECRET` menjadi secret baru, lalu redeploy.
4. Ganti secret di teladankids.com ke secret baru.
5. Setelah semua delivery stabil, hapus secret lama dari `previous_webhook_secret_ref`.

---

## 4. Kontrak Webhook Masuk (HTTP Headers & Payload JSON)

### 4.1 Request

```
POST /api/webhooks/payment-orchestrator HTTP/1.1
Host: teladankids.com
Content-Type: application/json
X-Orchestrator-Event-Id: eeeeeeee-eeee-4eee-8eee-000000000101
X-Orchestrator-Timestamp: 1798123456
X-Orchestrator-Signature: v1=acabc255731954a4f66e94a4034a1999bc6a6b947d46ff478e4b31a9b93b13e8
X-Orchestrator-Delivery-Attempt: 1
User-Agent: PaymentOrchestrator/1.0
```

| Header | Isi |
|---|---|
| `Content-Type` | `application/json` |
| `X-Orchestrator-Event-Id` | UUID event. **Tetap sama** untuk semua retry dan manual replay dari job yang sama → gunakan sebagai kunci idempotency utama. |
| `X-Orchestrator-Timestamp` | Unix timestamp dalam **detik** (string), dibuat saat pengiriman. **Berubah** pada setiap percobaan kirim. |
| `X-Orchestrator-Signature` | `v1=<hex HMAC-SHA256>`, atau `v1=<baru>,v1=<lama>` saat rotasi secret. |
| `X-Orchestrator-Delivery-Attempt` | Nomor percobaan kirim, mulai dari `1`. |
| `User-Agent` | `PaymentOrchestrator/1.0` |

### 4.2 Payload JSON

Body yang dikirim = `JSON.stringify({ ...payload_job, event_id, sent_at })`. Struktur:

| Field | Tipe | Keterangan |
|---|---|---|
| `event_type` | string | `payment.paid`, `payment.pending`, `payment.failed`, `payment.expired`, `payment.refunded`, `payment.partially_refunded`, `payment.chargeback` |
| `platform.code` | string | `TK` |
| `platform.domain` | string | `teladankids.com` |
| `vendor.code` | string | `midtrans` |
| `vendor.environment` | string | `production` atau `sandbox` (environment kredensial Midtrans yang cocok) |
| `vendor.transaction_id` | string \| null | `transaction_id` Midtrans |
| `vendor.status` | string | Status asli Midtrans: `settlement`, `capture`, `pending`, `expire`, `cancel`, `deny`, `failure`, `refund`, `partial_refund`, `chargeback`, `partial_chargeback` |
| `vendor.status_code` | string | `status_code` Midtrans, mis. `200`, `201`, `202` (bisa tidak ada) |
| `vendor.fraud_status` | string \| null | `accept`, `challenge`, `deny` (bisa tidak ada) |
| `data.order_id` | string | `order_id` Midtrans, diawali `TK-` |
| `data.status` | string | Status ternormalisasi: `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`, `REFUNDED`, `PARTIALLY_REFUNDED`, `CHARGEBACK` |
| `data.previous_status` | string \| null | Status ternormalisasi sebelumnya; `null` jika ini callback pertama untuk order tersebut |
| `data.amount` | string | Nominal `gross_amount`, **string** desimal 2 angka, mis. `"150000.00"` |
| `data.currency` | string | `IDR` |
| `data.payment_method` | string | `payment_type` Midtrans, mis. `qris`, `bank_transfer`, `gopay`, `credit_card` (bisa tidak ada) |
| `data.payment_channel` | string | Channel, mis. `bca`, `gopay`, `permata` (bisa tidak ada) |
| `data.paid_at` | string \| null | Waktu bayar ISO-8601 **UTC** (akhiran `Z`), hanya terisi untuk status `PAID` |
| `event_id` | string | Sama dengan header `X-Orchestrator-Event-Id` |
| `sent_at` | string | Waktu kirim ISO-8601 UTC; **berubah** setiap percobaan kirim |

Field yang bernilai `undefined` tidak muncul di JSON; field yang bernilai `null` muncul sebagai `null`. Handler harus toleran terhadap field opsional yang hilang.

### 4.3 Contoh payload nyata (`payment.paid`)

Body di bawah ini adalah string persis (tanpa spasi) yang dipakai untuk menghitung signature contoh di bagian 5:

```json
{"event_type":"payment.paid","platform":{"code":"TK","domain":"teladankids.com"},"vendor":{"code":"midtrans","environment":"production","transaction_id":"7f3c2a1e-5b6d-4c8e-9a10-11aa22bb3101","status":"settlement","status_code":"200","fraud_status":"accept"},"data":{"order_id":"TK-20261224-000101","status":"PAID","previous_status":null,"amount":"150000.00","currency":"IDR","payment_method":"qris","payment_channel":"gopay","paid_at":"2026-12-24T02:15:50.000Z"},"event_id":"eeeeeeee-eeee-4eee-8eee-000000000101","sent_at":"2026-12-24T02:15:51.120Z"}
```

Contoh status lain yang mungkin diterima: `payment.expired` (`data.status = "EXPIRED"`, `vendor.status = "expire"`), `payment.failed` (`FAILED`, dari `deny`/`cancel`/`failure`), `payment.refunded` (`REFUNDED`).

### 4.4 Test Ping dari Admin Panel

Tombol **Test Ping** mengirim payload berbeda dan **tanpa** header `X-Orchestrator-Delivery-Attempt`:

```json
{"event_type":"ping","platform":"TK","sent_at":"2026-12-24T15:00:00.000Z"}
```

Perhatikan: pada ping, `platform` adalah **string** (`"TK"`), bukan objek. Signature ping dihitung dengan rumus yang sama. Endpoint harus membalas `2xx` untuk ping (cukup verifikasi signature lalu balas `200`, tanpa mengubah data order).

### 4.5 Pengiriman event pending

**`notify_pending = FALSE`** untuk Teladan Kids (nilai seed). Artinya orchestrator **tidak** membuat delivery job untuk event `payment.pending`; Teladan Kids hanya menerima event final/perubahan setelah pending (PAID, FAILED, EXPIRED, REFUNDED, dll.). Nilai ini bisa diubah admin di menu *Platforms*, jadi jangan bergantung pada asumsi ini — handler tetap harus bisa menerima `payment.pending` dengan aman (cukup balas `200` tanpa mengubah status menjadi lunas).

---

## 5. Cara Verifikasi Signature HMAC-SHA256

### 5.1 Rumus eksak

```
signature = "v1=" + hex( HMAC_SHA256( key = PLATFORM_TK_WEBHOOK_SECRET, message = X-Orchestrator-Timestamp + "." + rawBody ) )
```

- Algoritma: **HMAC-SHA256**.
- Input yang ditandatangani: nilai header `X-Orchestrator-Timestamp`, lalu karakter titik `.`, lalu **raw body persis seperti diterima** (byte asli, jangan di-parse lalu di-stringify ulang).
- Output: **hex huruf kecil**, dengan prefix **`v1=`**.
- Perbandingan harus **constant-time** (`crypto.timingSafeEqual` di Node.js / `hash_equals` di PHP).
- Header bisa berisi beberapa signature dipisah koma saat rotasi → cocokkan terhadap masing-masing.

### 5.2 Replay protection (timestamp)

Orchestrator tidak memaksa toleransi waktu di sisi penerima, tetapi sangat disarankan menolak request jika `|waktu_sekarang - X-Orchestrator-Timestamp| > 300 detik` (5 menit). Timestamp dibuat ulang setiap percobaan, jadi retry yang sah tidak akan tertolak oleh aturan ini.

### 5.3 Vektor uji

| Item | Nilai |
|---|---|
| Secret (contoh saja) | `test_secret_contoh_jangan_dipakai_di_production` |
| `X-Orchestrator-Timestamp` | `1798123456` |
| Raw body | lihat bagian 4.3 |
| `X-Orchestrator-Signature` yang benar | `v1=acabc255731954a4f66e94a4034a1999bc6a6b947d46ff478e4b31a9b93b13e8` |

### 5.4 Contoh Node.js / Next.js (App Router, TypeScript)

```ts
// app/api/webhooks/payment-orchestrator/route.ts
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TOLERANCE_SECONDS = 300;

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function verifyOrchestratorSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signatureHeader: string,
): boolean {
  if (!secret || !timestamp || !signatureHeader) return false;
  const expected = "v1=" + createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  // Saat rotasi secret, header bisa berisi "v1=baru,v1=lama"
  return signatureHeader
    .split(",")
    .map((s) => s.trim())
    .some((candidate) => safeEqual(candidate, expected));
}

export async function POST(request: Request) {
  const rawBody = await request.text(); // WAJIB raw body, jangan request.json()
  const timestamp = request.headers.get("x-orchestrator-timestamp") ?? "";
  const signature = request.headers.get("x-orchestrator-signature") ?? "";
  const eventIdHeader = request.headers.get("x-orchestrator-event-id") ?? "";
  const secret = process.env.PLATFORM_TK_WEBHOOK_SECRET ?? "";

  if (!verifyOrchestratorSignature(secret, timestamp, rawBody, signature)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > TOLERANCE_SECONDS) {
    return NextResponse.json({ error: "stale_timestamp" }, { status: 401 });
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  // Test ping dari Admin Panel orchestrator
  if (event.event_type === "ping") {
    return NextResponse.json({ received: true, ping: true }, { status: 200 });
  }

  if (event?.platform?.code !== "TK") {
    return NextResponse.json({ error: "wrong_platform" }, { status: 400 });
  }

  const eventId: string = event.event_id ?? eventIdHeader;

  // TODO: proses idempotent (lihat bagian 6), dalam transaksi database.
  // await processOrchestratorEvent(eventId, event);

  return NextResponse.json({ received: true }, { status: 200 });
}
```

### 5.5 Contoh PHP / Laravel

```php
<?php
// routes/api.php
// Route::post('/webhooks/payment-orchestrator', [PaymentOrchestratorWebhookController::class, 'handle']);

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentOrchestratorWebhookController extends Controller
{
    private const TOLERANCE_SECONDS = 300;

    public function handle(Request $request)
    {
        $rawBody   = $request->getContent(); // WAJIB raw body
        $timestamp = (string) $request->header('X-Orchestrator-Timestamp', '');
        $sigHeader = (string) $request->header('X-Orchestrator-Signature', '');
        $secret    = (string) env('PLATFORM_TK_WEBHOOK_SECRET', '');

        if (!$this->verify($secret, $timestamp, $rawBody, $sigHeader)) {
            return response()->json(['error' => 'invalid_signature'], 401);
        }

        if (!ctype_digit($timestamp) || abs(time() - (int) $timestamp) > self::TOLERANCE_SECONDS) {
            return response()->json(['error' => 'stale_timestamp'], 401);
        }

        $event = json_decode($rawBody, true);
        if (!is_array($event)) {
            return response()->json(['error' => 'bad_json'], 400);
        }

        if (($event['event_type'] ?? '') === 'ping') {
            return response()->json(['received' => true, 'ping' => true], 200);
        }

        if (($event['platform']['code'] ?? '') !== 'TK') {
            return response()->json(['error' => 'wrong_platform'], 400);
        }

        $eventId = $event['event_id'] ?? $request->header('X-Orchestrator-Event-Id');

        // TODO: proses idempotent (lihat bagian 6), dalam DB::transaction().

        return response()->json(['received' => true], 200);
    }

    private function verify(string $secret, string $timestamp, string $rawBody, string $sigHeader): bool
    {
        if ($secret === '' || $timestamp === '' || $sigHeader === '') {
            return false;
        }
        $expected = 'v1=' . hash_hmac('sha256', $timestamp . '.' . $rawBody, $secret);
        // Saat rotasi secret, header bisa berisi "v1=baru,v1=lama"
        foreach (explode(',', $sigHeader) as $candidate) {
            if (hash_equals($expected, trim($candidate))) {
                return true;
            }
        }
        return false;
    }
}
```

> Laravel: kecualikan route webhook ini dari verifikasi CSRF (route di `routes/api.php` sudah bebas CSRF), dan pastikan tidak ada middleware yang mengubah/men-trim body.

### 5.6 PHP native (tanpa framework)

```php
<?php
$rawBody   = file_get_contents('php://input');
$timestamp = $_SERVER['HTTP_X_ORCHESTRATOR_TIMESTAMP'] ?? '';
$sigHeader = $_SERVER['HTTP_X_ORCHESTRATOR_SIGNATURE'] ?? '';
$secret    = getenv('PLATFORM_TK_WEBHOOK_SECRET') ?: '';

$expected = 'v1=' . hash_hmac('sha256', $timestamp . '.' . $rawBody, $secret);
$valid = false;
foreach (explode(',', $sigHeader) as $candidate) {
    if ($secret !== '' && hash_equals($expected, trim($candidate))) { $valid = true; break; }
}
if (!$valid || !ctype_digit($timestamp) || abs(time() - (int) $timestamp) > 300) {
    http_response_code(401);
    exit(json_encode(['error' => 'invalid_signature']));
}
$event = json_decode($rawBody, true);
// proses idempotent ...
http_response_code(200);
echo json_encode(['received' => true]);
```

---

## 6. Idempotency, Status Pembayaran, & Response HTTP

### 6.1 Mengapa harus idempotent

Event yang sama bisa diterima **lebih dari sekali** karena:
- Percobaan sebelumnya timeout di sisi orchestrator padahal platform sebenarnya sudah memproses.
- Retry otomatis setelah platform sempat membalas error.
- **Manual replay** oleh admin dari menu *Retry Center* (mengirim ulang job yang sama dengan `event_id` yang sama).

Midtrans sendiri bisa mengirim notifikasi duplikat; orchestrator sudah menyaring duplikat Midtrans (kunci: `transaction_id + transaction_status + status_code + fraud_status`) sehingga tidak membuat job baru. Namun duplikat di jalur orchestrator → platform tetap mungkin, jadi platform **wajib** idempotent.

### 6.2 Strategi idempotency yang disarankan

1. Buat tabel, mis. `orchestrator_webhook_events` dengan kolom `event_id VARCHAR PRIMARY KEY`, `order_id`, `event_type`, `received_at`.
2. Dalam **satu transaksi database**:
   - `INSERT` `event_id`. Jika sudah ada (unique violation) → event sudah pernah diproses → langsung balas `200 OK` tanpa aksi apa pun.
   - Kunci baris order (`SELECT ... FOR UPDATE`) berdasarkan `data.order_id`.
   - Terapkan perubahan status hanya jika transisi valid (lihat 6.3).
3. Jalankan efek samping (kirim email, aktifkan akses kelas/membership) **hanya** saat transisi pertama kali ke `PAID`, misalnya dengan syarat `UPDATE orders SET status='paid', paid_at=... WHERE order_id=? AND status <> 'paid'` dan cek jumlah baris yang berubah = 1.
4. Balas `200 OK`.

### 6.3 Mapping status

| `vendor.status` (Midtrans) | `data.status` | `event_type` | Aksi yang disarankan di teladankids.com |
|---|---|---|---|
| `settlement` | `PAID` | `payment.paid` | Tandai lunas, aktifkan akses |
| `capture` + `fraud_status=accept` (atau tanpa fraud_status) | `PAID` | `payment.paid` | Tandai lunas, aktifkan akses |
| `capture` + `fraud_status=challenge` | `PENDING` | `payment.pending` | Tahan, jangan aktifkan akses |
| `capture` + `fraud_status=deny` | `FAILED` | `payment.failed` | Tandai gagal |
| `pending`, `authorize` | `PENDING` | `payment.pending` | Simpan info menunggu bayar (hanya dikirim jika `notify_pending` aktif) |
| `deny`, `cancel`, `failure` | `FAILED` | `payment.failed` | Tandai gagal/dibatalkan |
| `expire` | `EXPIRED` | `payment.expired` | Tandai kedaluwarsa; jangan turunkan order yang sudah `PAID` |
| `refund` | `REFUNDED` | `payment.refunded` | Cabut akses / catat refund penuh |
| `partial_refund` | `PARTIALLY_REFUNDED` | `payment.partially_refunded` | Catat refund sebagian |
| `chargeback`, `partial_chargeback` | `CHARGEBACK` | `payment.chargeback` | Tandai sengketa, tinjau akses |

Aturan urutan (mengikuti state machine orchestrator):
- `PENDING` → `PAID` / `FAILED` / `EXPIRED`
- `PAID` → `REFUNDED` / `PARTIALLY_REFUNDED` / `CHARGEBACK`
- `FAILED`, `EXPIRED`, `REFUNDED`, `CHARGEBACK` bersifat final.

Karena retry dapat membuat event lama datang **setelah** event baru, jangan pernah menurunkan status: misalnya abaikan `payment.pending` atau `payment.expired` jika order sudah `PAID`. Gunakan `data.previous_status` sebagai informasi tambahan.

Validasi tambahan yang disarankan:
- `data.order_id` harus ada di database teladankids.com dan diawali `TK-`.
- `data.amount` harus sama dengan total tagihan order (bandingkan sebagai desimal, mis. `"150000.00"`).
- `platform.code` harus `TK`.

### 6.4 Response HTTP yang diharapkan

| Response platform | Dianggap orchestrator sebagai |
|---|---|
| `200`–`299` | **Sukses** — job ditandai `delivered` |
| `3xx` (redirect, tidak diikuti) | Gagal → retry |
| `4xx` (termasuk `400`, `401`, `404`, `429`) | Gagal → retry |
| `5xx` | Gagal → retry |
| Timeout / koneksi gagal | Gagal → retry |

Panduan:
- Balas **`200 OK` secepat mungkin** (idealnya < 2 detik). Timeout orchestrator untuk Teladan Kids adalah **10.000 ms** (`delivery_timeout_ms = 10000`).
- Isi body response bebas (mis. `{"received":true}`); orchestrator hanya melihat status code. Body response disimpan maksimal 4.000 karakter untuk audit.
- Untuk event duplikat yang sudah diproses, tetap balas `200`.
- Untuk signature tidak valid, balas `401`. Perhatikan bahwa `401` tetap akan di-retry oleh orchestrator; ini wajar karena penyebabnya biasanya secret tidak sinkron dan akan berhasil setelah diperbaiki.
- Pekerjaan berat (email, notifikasi WA) sebaiknya dijalankan setelah response atau lewat queue agar tidak timeout.

---

## 7. Retry, DLQ, & Checklist Go-Live

### 7.1 Mekanisme retry

- Pengiriman pertama biasanya langsung setelah callback Midtrans diterima; selain itu worker cron berjalan **setiap menit** (`/api/worker/deliver`).
- Maksimal percobaan untuk Teladan Kids: **10** (`max_delivery_attempts = 10`).
- Jeda retry: exponential backoff `30 detik × 2^(percobaan-1)`, maksimum 6 jam, dengan jitter ±20%:

| Setelah percobaan gagal ke- | Jeda kira-kira |
|---|---|
| 1 | ~30 detik |
| 2 | ~1 menit |
| 3 | ~2 menit |
| 4 | ~4 menit |
| 5 | ~8 menit |
| 6 | ~16 menit |
| 7 | ~32 menit |
| 8 | ~64 menit |
| 9 | ~128 menit |
| 10 | masuk **DLQ** (`dead`) |

- Setiap percobaan memakai `event_id` yang sama, tetapi `X-Orchestrator-Timestamp`, signature, dan `sent_at` baru.
- Circuit breaker: setelah 5 kegagalan berturut-turut ke satu platform, pengiriman dijeda ~60 detik.

### 7.2 DLQ & manual replay

- Setelah 10 percobaan gagal, job berstatus `dead` (Dead Letter Queue) dan muncul di **Retry Center** Admin Panel.
- Admin dapat menjalankan **Retry / Manual Replay** (wajib mengisi alasan; tercatat di audit log). Job dikirim ulang dengan `event_id` yang sama → handler idempotent aman.
- Admin juga dapat menandai job selesai secara manual (**fallback**), yang **tidak** mengirim webhook ke platform. Jika ini terjadi, status order di teladankids.com perlu disinkronkan manual.

### 7.3 Checklist Go-Live Teladan Kids

- [ ] Semua `order_id` Midtrans yang dibuat teladankids.com diawali **`TK-`** (huruf besar), format disarankan `TK-YYYYMMDD-XXXXXX`, ≤ 50 karakter, unik.
- [ ] Payment Notification URL di dashboard Midtrans (production & sandbox) = `https://payment-callback-orchestrator.vercel.app/v1/callbacks/midtrans`.
- [ ] `PLATFORM_TK_WEBHOOK_SECRET` sudah di-generate dengan `openssl rand -hex 32`, terpasang **sama persis** di Vercel orchestrator dan di server teladankids.com, dan berbeda dari secret platform lain.
- [ ] Orchestrator sudah di-redeploy setelah env diubah.
- [ ] Endpoint `https://teladankids.com/api/webhooks/payment-orchestrator` aktif via HTTPS, **tanpa redirect**, dan menerima `POST` JSON.
- [ ] Verifikasi memakai **raw body**, rumus `timestamp + "." + rawBody`, HMAC-SHA256 hex dengan prefix `v1=`, perbandingan constant-time, dan mendukung beberapa signature dipisah koma.
- [ ] Cek timestamp dengan toleransi ±300 detik.
- [ ] Idempotency berdasarkan `event_id` + proteksi transisi status (tidak double-mark-paid, tidak menurunkan status `PAID`).
- [ ] Validasi `platform.code === "TK"`, `order_id` ada, dan `amount` sesuai tagihan.
- [ ] `event_type = "ping"` dibalas `200` tanpa mengubah data.
- [ ] Endpoint membalas `200` dengan cepat (< 10 detik, idealnya < 2 detik).
- [ ] Uji end-to-end di sandbox: bayar → cek transaksi muncul di Admin Panel → webhook diterima → order lunas; kirim ulang/replay → tidak ada efek ganda.
- [ ] Uji Test Ping dari menu *Platforms* → status healthy.
- [ ] Pantau *Retry Center* dan *Unrouted Orders* pada hari-hari pertama production.

---

_Referensi kode: `lib/services/delivery.ts`, `lib/security/hmac.ts`, `lib/security/secrets.ts`, `lib/services/inbound.ts`, `lib/services/unrouted.ts`, `lib/vendors/midtrans.ts`, `lib/db/queries/routing-rules.ts`, `lib/db/queries/delivery-jobs.ts`, `app/api/platforms/[id]/test-ping/route.ts`, `drizzle/seed/seed.ts`, `drizzle/seed/scenarios.sql`, `vercel.json`._
