# PustakaOne

Aplikasi komunitas pinjam-meminjam buku fisik skala kampus (**Gratis Rp 0**) berbasis sistem **Deposit Escrow QRIS**, peran ganda **Peminjam & Pustakawan**, serah-terima 2 foto dengan **Verifikasi Lokasi Temu**, serta rubrik **Ulasan Editorial**.

Dibangun dengan **React + TypeScript + Tailwind CSS + Capacitor 7** sehingga satu basis kode berjalan langsung sebagai aplikasi **Android Native (`.apk` / `.aab`)** maupun **Web**.

---

## Fitur Utama

- **Peran Ganda (Peminjam & Pustakawan)** dalam satu akun terverifikasi email kampus.
- **Dompet Deposit Escrow QRIS** — peminjaman gratis (Rp 0); deposit hanya dikunci sementara selama masa baca dan kembali 100% saat buku dikembalikan tepat waktu & utuh.
- **Alur Persetujuan Dua Arah** — permintaan pinjam masuk ke kotak masuk Pustakawan sebelum serah-terima ambil, dan pengembalian menunggu verifikasi fisik 2 foto oleh Pustakawan sebelum escrow dicairkan.
- **Lokasi Temu & Serah-Terima Tanpa Chat** — verifikasi jarak berbasis GPS (`@capacitor/geolocation`) di zona aman kampus & Drop-Point, ditambah status kehadiran 1-tap (*OTW*, *Di Lokasi*, *Drop-Point*).
- **Katalog Multi-Eksemplar & Scan Barcode ISBN** — penggabungan judul otomatis, perbandingan jarak/deposit antar Pustakawan, dan pemindaian barcode ISBN via Google ML Kit (`@capacitor-mlkit/barcode-scanning`).
- **Ulasan Editorial (Dark Mode)** — rubrik esai pembaca & kurasi 2-lapis.
- **Backend Produksi Siap Pakai** — skema PostgreSQL ACID + RLS ([supabase/migrations/001_pustakaone_schema.sql](supabase/migrations/001_pustakaone_schema.sql)) serta gateway QRIS Midtrans/Xendit ([server/qrisServer.ts](server/qrisServer.ts) & [supabase/functions/](supabase/functions/)).

---

## Teknologi

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Lucide Icons
- **Android Native Bridge:** Capacitor 7 (`camera`, `geolocation`, `mlkit/barcode-scanning`, `push-notifications`, `app`, `status-bar`, `splash-screen`, `clipboard`)
- **Database & Auth:** Supabase (PostgreSQL, Auth, Storage)
- **Pembayaran QRIS:** Midtrans Core API / Xendit QRIS

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 20+
- Android Studio & Android SDK (untuk build Android `.apk` / `.aab`)

### 1. Instalasi & Preview Web
```bash
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:3000`.

### 2. Pengujian & Cek Tipe
```bash
npm run lint
npx tsx --test src/utils/*.test.ts src/data/*.test.ts
```

### 3. Build & Jalankan di Android
```bash
npm run cap:sync
npm run cap:open
```
Di Android Studio, pilih Emulator atau perangkat Android (USB Debugging aktif) lalu klik **Run (▶)**.

Untuk panduan lengkap konfigurasi Supabase, QRIS live (Midtrans/Xendit), Firebase FCM, dan build Play Store `.aab`, lihat [ANDROID_SETUP.md](ANDROID_SETUP.md).

---

## Variabel Lingkungan

Salin `.env.example` menjadi `.env` lalu sesuaikan kredensial Supabase & gateway QRIS:

```bash
cp .env.example .env
```

> Aplikasi tetap dapat dijalankan langsung dalam mode penyimpanan lokal & QRIS sandbox sebelum kredensial produksi diisi.

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).
