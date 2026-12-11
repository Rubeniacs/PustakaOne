# PustakaOne — Panduan Build Android (Capacitor + Supabase + QRIS)

Proyek React + TypeScript ini telah dikonversi menjadi aplikasi **Android Native full-screen** menggunakan **Capacitor 7** tanpa mengubah 1 piksel pun dari UI asli (Beranda, NYT Dark Ulasan, semua bottom sheet, animasi, dan doodle background).

---

## 1. Fitur Native Android yang Sudah Terintegrasi

| Fitur | Plugin / Layanan | Lokasi Kode |
|---|---|---|
| **Full-Screen Android Shell** | Safe-area notch & gesture bar, tanpa bingkai HP & tanpa StudioSidebar | `src/App.tsx`, `src/index.css`, `index.html` |
| **Kamera Asli & Galeri** | `@capacitor/camera` (bukti 2 foto serah-terima & foto KTM) | `src/services/native/cameraService.ts`, `QuickPhotoCapture.tsx` |
| **Scan Barcode ISBN (ML Kit)** | `@capacitor-mlkit/barcode-scanning` + lookup live Google Books & OpenLibrary | `src/services/native/barcodeService.ts`, `PrototypeSheets.tsx` |
| **Push Notification Android (FCM)** | `@capacitor/push-notifications` + 4 Notification Channels otomatis | `src/services/native/pushService.ts` |
| **Deep Linking & Tombol Back** | `@capacitor/app` (`pustakaone://...`, `https://pustakaone.id/...`) | `src/services/native/deepLinkService.ts`, `AndroidManifest.xml` |
| **Sinkronisasi Status Bar** | `@capacitor/status-bar` (otomatis Gelap di tab Ulasan NYT & Terang di tab lain) | `src/services/native/statusBarService.ts` |
| **Database & Auth Real** | `@supabase/supabase-js` + skema PostgreSQL ACID + RLS + Storage | `supabase/migrations/001_pustakaone_schema.sql`, `src/services/` |
| **QRIS Dinamis Real** | Midtrans Core API / Xendit QRIS + verifikasi webhook + QR matrix nyata | `server/qrisServer.ts`, `supabase/functions/`, `src/services/qrisService.ts` |

---

## 2. Cara Langsung Jalankan di Android Studio (.apk / .aab)

1. Buka folder `android/` dari proyek ini di **Android Studio** (atau jalankan `npm run cap:open`).
2. Tunggu Gradle Sync selesai.
3. Pilih Emulator Android atau colokkan HP Android (USB Debugging aktif) lalu klik **Run (▶)**.
4. Untuk build Google Play Store:
   - **APK Debug / Test:** `Build → Build Bundle(s) / APK(s) → Build APK(s)`
   - **AAB Play Store:** `Build → Generate Signed Bundle / APK → Android App Bundle (.aab)`

Setiap kali mengubah kode React/TypeScript di `src/`, sinkronkan ke proyek Android dengan:

```bash
npm run cap:sync
```

---

## 3. Mengaktifkan Database Real (Supabase), QRIS Nyata & FCM

Aplikasi dapat langsung dijalankan di Android meskipun `.env` belum diisi (otomatis memakai cache lokal + QRIS EMVCo sandbox agar bisa langsung diuji). Untuk menghubungkan ke server produksi nyata:

### A. Setup Supabase (PostgreSQL + Auth + Storage)
1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu salin dan jalankan seluruh isi file:
   `supabase/migrations/001_pustakaone_schema.sql`
3. Salin `.env.example` menjadi `.env`, lalu isi:
   ```env
   VITE_SUPABASE_URL="https://xxxx.supabase.co"
   VITE_SUPABASE_ANON_KEY="eyJhbGci..."
   ```

### B. Setup QRIS Nyata (Midtrans Core API atau Xendit QRIS)
Pilih salah satu cara deploy gateway QRIS yang sudah tersedia:
- **Opsi 1 (Serverless Supabase Edge Functions):**
  Deploy `supabase/functions/qris-topup` dan `supabase/functions/qris-webhook`, lalu atur `VITE_QRIS_API_URL="https://xxxx.supabase.co/functions/v1"`.
- **Opsi 2 (Node.js Express Server):**
  Jalankan `npm run server:qris` (isi `MIDTRANS_SERVER_KEY` atau `XENDIT_API_KEY` + `SUPABASE_SERVICE_ROLE_KEY` di `.env`), lalu atur `VITE_QRIS_API_URL` ke URL publik server tersebut.
- Daftarkan URL webhook (`/api/v1/webhooks/qris` atau `/functions/v1/qris-webhook`) di dashboard Midtrans/Xendit.

### C. Setup Push Notification Android (Firebase FCM)
1. Buat proyek di [Firebase Console](https://console.firebase.google.com) dan tambahkan aplikasi Android dengan package name **`id.pustakaone.app`**.
2. Unduh file `google-services.json` lalu letakkan di:
   `android/app/google-services.json`
3. Jalankan ulang `npm run cap:sync` dan build di Android Studio.

---

## 4. Pengujian Deep Link di Emulator / ADB

```bash
adb shell am start -W -a android.intent.action.VIEW -d "pustakaone://book/1" id.pustakaone.app
adb shell am start -W -a android.intent.action.VIEW -d "pustakaone://tab/pinjaman" id.pustakaone.app
adb shell am start -W -a android.intent.action.VIEW -d "pustakaone://qris?amount=50000" id.pustakaone.app
```
