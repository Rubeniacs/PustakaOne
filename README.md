# PustakaOne

Bahasa Indonesia | [English](README.en.md)

PustakaOne adalah aplikasi pinjam-meminjam buku fisik gratis (Rp 0) yang dibuat untuk mempermudah mahasiswa Universitas Sriwijaya (Kampus Indralaya dan Bukit Besar) membagikan buku dan literasi mereka ke sesama mahasiswa.

Biaya peminjamannya gratis. Sebagai jaminan keamanan bagi pemilik buku (Pustakawan), peminjam menitipkan deposit lewat QRIS yang dikunci di escrow dan dikembalikan 100% saat buku pulang tepat waktu dalam kondisi baik.

Aplikasi ini dibangun memakai React, TypeScript, Tailwind CSS, dan Capacitor 7, sehingga bisa dijalankan di web maupun dibangun langsung menjadi aplikasi Android (`.apk` / `.aab`).

## Coba Langsung & Download

- **Web App Live (Multi-User Supabase):** [https://pustakaone-bay.vercel.app](https://pustakaone-bay.vercel.app)

[![Download Android APK](https://img.shields.io/badge/Download-PustakaOne_Android_APK-2E7D32?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
[![GitHub Release](https://img.shields.io/github/v/release/Rubeniacs/PustakaOne?style=for-the-badge&label=Rilis%20Terbaru)](https://github.com/Rubeniacs/PustakaOne/releases/latest)

- Download langsung APK terbaru: [PustakaOne-android.apk](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
- Semua versi dan catatan rilis: [GitHub Releases](https://github.com/Rubeniacs/PustakaOne/releases)

Cara pasang di HP Android:
1. Unduh file `PustakaOne-android.apk` lewat link di atas.
2. Buka file `.apk` tersebut di HP.
3. Jika muncul peringatan keamanan, izinkan instalasi dari sumber tidak dikenal (*Install unknown apps*).
4. Pilih **Install** lalu buka aplikasi PustakaOne.

## Latar Belakang

Di kampus, banyak mahasiswa punya buku kuliah, teknologi, ekonomi, filsafat, sampai fiksi yang sudah selesai dibaca dan hanya disimpan di rak kos. Di sisi lain, ada mahasiswa lain yang butuh buku fisiknya tapi enggan membeli baru.

PustakaOne mencoba mengatasi dua kendala yang biasanya bikin orang ragu meminjamkan buku:
1. **Khawatir buku hilang atau rusak.** Peminjam perlu mengunci deposit via QRIS sesuai nilai buku, mengambil 2 foto kondisi (sebelum dan sesudah) yang dicek kamera, dan pengembalian harus diperiksa dulu oleh pemilik buku sebelum deposit cair.
2. **Ribet atur jadwal ketemuan.** Serah-terima menggunakan titik zona aman kampus (atau titip di Drop-Point bila jadwal bentrok / beda kampus), tombol status kehadiran cepat (*OTW*, *Di Lokasi*, *Drop-Point*), dan pengecekan jarak GPS di lokasi temu.

## Cara Kerja Sistem

### Satu Akun, Dua Peran
Mahasiswa mendaftar memakai email kampus (`@student.unsri.ac.id` atau `@unsri.ac.id`). Dari satu akun yang sama, pengguna bisa berpindah antara peran **Peminjam** dan **Pustakawan** lewat sakelar di bagian atas dengan satu saldo dompet escrow.

### Deposit Escrow QRIS & Denda Keterlambatan
- Biaya pinjam: Rp 0 (gratis).
- Deposit escrow: dikunci sementara dari saldo saat peminjam mengajukan pinjaman, lalu kembali 100% ke saldo peminjam begitu Pustakawan menyetujui pengembalian buku.
- Denda keterlambatan: Rp 15.000/hari bila melewati jatuh tempo, dipotong otomatis dari deposit dengan pembagian:
  - 80% (Rp 12.000/hari) untuk Pustakawan sebagai kompensasi.
  - 20% (Rp 3.000/hari) untuk kas operasional (server dan biaya admin QRIS).

### Tingkat Reputasi (*Give-to-Get*)
- **Mahasiswa Baru:** maksimal 1 pinjaman aktif, khusus buku standar (deposit maksimal Rp 60.000).
- **Kontributor:** terbuka setelah minimal 1 kali pengembalian tepat waktu atau mendaftarkan 1 buku pribadi. Kuota naik jadi 2 pinjaman aktif dan bisa meminjam buku langka/impor.
- **Pustakawan Aktif:** minimal 1 kali tepat waktu dan memiliki minimal 5 buku terdaftar, kuota hingga 4 pinjaman aktif.

### Pemeriksaan Kamera & Lokasi di Perangkat
- **Lokasi Temu (`@capacitor/geolocation`):** mengecek jarak GPS pengguna ke titik temu kampus atau Drop-Point (radius aman 65 meter) saat ambil dan mengembalikan buku.
- **Deteksi Objek Kamera (`ObjectDetectorPlugin` + Google ML Kit):** memeriksa foto sampul depan, sisi halaman buku, dan KTM fisik langsung di HP secara offline menggunakan ML Kit Image Labeling dan OCR. Foto yang terlalu gelap, buram, tembok kosong, atau objek yang tidak sesuai (seperti selfie, gelas, atau keyboard) akan ditolak.
- **Scan Barcode ISBN:** memindai barcode ISBN-13/ISBN-10 di sampul belakang buku untuk mengisi judul, penulis, dan kategori secara otomatis lewat Google Books dan OpenLibrary API.

## Panduan Penggunaan

### 1. Daftar & Masuk
1. Buka aplikasi dan lewati 4 layar pengenalan awal.
2. Pilih **Masuk** jika sudah punya akun, atau **Daftar Akun** untuk membuat akun baru:
   - Langkah 1: pilih peran awal, isi email Unsri, email pribadi, dan kata sandi.
   - Langkah 2: isi nama sesuai KTM, jurusan, angkatan, dan domisili.
   - Langkah 3: masukkan kode OTP 6 digit dan setujui aturan peminjaman gratis serta escrow.
3. Baca ringkasan singkat cara kerja escrow, lalu masuk ke halaman utama.

### 2. Sebagai Peminjam
1. **Cari buku di tab `Beranda`:** gunakan kolom pencarian atau filter kategori. Jika satu judul dimiliki lebih dari satu Pustakawan, buka detail buku lalu pilih `Cek Jarak` untuk membandingkan titik temu terdekat dan nominal depositnya.
2. **Isi saldo deposit via QRIS:** jika saldo kurang, aplikasi menampilkan nominal kekurangan yang pas. Scan QRIS lewat e-wallet atau m-banking (GoPay, OVO, DANA, ShopeePay, m-banking, dll.).
3. **Ajukan pinjaman:** pilih lokasi temu di **Zona Kampus** (beserta jam) atau **Titip Drop-Point**, lalu tekan **Pinjam Gratis · Kunci Escrow**. Pengajuan masuk ke tab `Pinjaman` bagian `Menunggu` sampai Pustakawan menyetujuinya. Pemilik buku tidak bisa meminjam bukunya sendiri.
4. **Ambil buku:** setelah disetujui Pustakawan, status berubah menjadi siap diambil. Tunjukkan kode tiket `PST-XXXX`, perbarui status kehadiran (*OTW / Di Lokasi / Drop-Point*), klik `Cek Lokasi Saya`, lalu ambil 2 foto kondisi awal (sampul depan dan sisi halaman). Setelah dikonfirmasi, pinjaman pindah ke tab `Aktif`.
5. **Perpanjang atau kembalikan buku:**
   - Perpanjangan gratis +3 hari bisa dipakai maksimal 1 kali sebelum jatuh tempo.
   - Saat mengembalikan, klik **Kembalikan Buku**, cek lokasi temu, lalu unggah 2 foto kondisi buku.
   - Deposit tetap ditahan sementara sampai Pustakawan memeriksa kondisi buku dan menekan **Cairkan & Terima Kembali**. Setelah itu deposit kembali 100% ke saldo aktif dan tercatat di riwayat serta mutasi profil.
6. **Komunitas & Ulasan:** gunakan tab `Komunitas` untuk berbagi cerita bacaan atau membuat *Request Buku*, dan tab `Ulasan` untuk membaca atau menulis ulasan buku.

### 3. Sebagai Pustakawan
1. **Aktivasi (cukup sekali):** geser sakelar atas ke `Pustakawan`, lalu lengkapi 3 tahap:
   - Foto KTM Unsri fisik (dicek kartu dan teks NIM/Unsri).
   - Daftarkan buku pertama beserta 2 foto fisik buku.
   - Isi akun tujuan pencairan 80% (e-wallet atau bank), zona temu utama, dan persetujuan pakta Pustakawan.
2. **Tambah buku baru:** tekan `+ Tambah Buku` atau buka tab `Koleksi`. Gunakan `Scan ML Kit` untuk memindai barcode ISBN agar data buku terisi otomatis.
3. **Terima atau tolak permintaan (`Pustakawan` > `Permintaan`):** cek profil peminjam dan status deposit yang sudah dikunci. Kamu bisa mengubah titik temu/Drop-Point, menolak permintaan (deposit langsung kembali ke peminjam), atau menyetujui pinjaman sambil mengunggah 2 foto kondisi awal buku.
4. **Cek pengembalian & cairkan deposit (`Pustakawan` > `Dipinjam`):** saat peminjam mengajukan pengembalian, buka tombol pemeriksaan, cocokkan kode `PST-XXXX`, lalu bandingkan foto sebelum dan sesudah.
   - Jika buku aman: tekan **Cairkan & Terima Kembali** agar deposit cair ke peminjam (dan kompensasi denda 80% masuk ke saldomu jika ada keterlambatan).
   - Jika buku rusak: buka tab **Lapor Kerusakan / Mediasi** untuk kesepakatan potongan atau menahan escrow untuk mediasi admin kampus.
5. **Tab `Dampak`:** menampilkan perkiraan penghematan mahasiswa dari buku yang dibagikan, total escrow yang diproteksi, dan daftar *Request Buku* dari tab Komunitas.

## Teknologi yang Dipakai

| Bagian | Teknologi / Plugin | Keterangan |
|---|---|---|
| Frontend & UI | React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion | Tampilan mobile layar penuh, tema terang dan mode gelap untuk tab Ulasan |
| Kamera & Deteksi Objek | `@capacitor/camera`, `ObjectDetectorPlugin` (ML Kit Image Labeling 17.0.9 & Text Recognition 16.0.1) | Kamera bawaan Android + cek objek buku dan KTM secara offline |
| GPS Lokasi Temu | `@capacitor/geolocation` | Perhitungan jarak Haversine ke zona temu kampus dan Drop-Point |
| Scan ISBN | `@capacitor-mlkit/barcode-scanning` | Pindai barcode ISBN-13/10 + pencarian metadata Google Books & OpenLibrary |
| Notifikasi | `@capacitor/push-notifications` | FCM Android dengan 4 channel notifikasi (Handover, Escrow, Komunitas, Ulasan) |
| Deep Link & Native UI | `@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/clipboard` | Skema `pustakaone://`, App Links `https://pustakaone.id`, tombol Back Android |
| Database & Storage | Supabase (`@supabase/supabase-js`) | PostgreSQL, Row Level Security, fungsi RPC escrow, dan storage foto |
| Payment QRIS | Midtrans Core API / Xendit QRIS (`server/qrisServer.ts`, `supabase/functions/`) | Pembuatan QRIS dinamis dan verifikasi webhook |

## Struktur Folder

```text
├── android/                     # Proyek Android Studio (Capacitor 7 + plugin ML Kit)
├── api/
│   └── signup.ts                # Vercel Serverless Function pendaftaran akun kampus ke Supabase Auth
├── public/                      # Aset statis (favicon.svg)
├── server/
│   └── qrisServer.ts            # Server Express untuk gateway QRIS & webhook
├── src/
│   ├── components/
│   │   ├── auth/                # Halaman login, pendaftaran 3 langkah, dan OTP
│   │   ├── onboarding/          # Layar onboarding dan penjelasan escrow
│   │   ├── sheets/              # Bottom sheet, QuickPhotoCapture, MeetupProximityCard
│   │   └── tabs/                # Beranda, Pinjaman, Komunitas, Ulasan, Pustakawan, Koleksi, Dampak, Profil
│   ├── data/                    # Data katalog awal, daftar filsuf, dan test data
│   ├── services/
│   │   ├── native/              # Wrapper plugin Capacitor (kamera, ML Kit, barcode, GPS, FCM, deep link)
│   │   ├── authService.ts       # Autentikasi Supabase (termasuk /api/signup) dan cache sesi lokal
│   │   ├── dataService.ts       # Sinkronisasi PostgreSQL, RPC escrow, Storage, dan Supabase Realtime
│   │   └── qrisService.ts       # Order QRIS, generator QR, dan cek status bayar
│   ├── types/                   # Tipe TypeScript utama (pustaka.ts)
│   └── utils/                   # Logika escrow, reputasi, jarak GPS, cek kamera, kurasi, dan unit test
├── supabase/
│   ├── migrations/
│   │   ├── 001_pustakaone_schema.sql      # Skema tabel PostgreSQL, RLS, trigger, dan bucket storage
│   │   └── 002_live_multiuser_rpcs.sql    # RPC transaksi pinjam/escrow atomik dan publikasi Realtime
│   └── functions/               # Supabase Edge Functions (qris-topup & qris-webhook)
├── vercel.json                  # Konfigurasi build Vite & SPA rewrite Vercel (mengecualikan /api/*)
├── .vercelignore                # Pengecualian folder android/ dan cache lokal saat deploy web
├── ANDROID_SETUP.md             # Panduan setup Android Studio, Supabase, QRIS, dan FCM
└── .env.example                 # Contoh konfigurasi environment variable
```

## Integrasi Supabase Live (Multi-User Real-Time)

Versi web di [https://pustakaone-bay.vercel.app](https://pustakaone-bay.vercel.app) sudah terhubung langsung ke database PostgreSQL **Supabase** (region Singapura `sin1`), sehingga pengguna di dua HP atau browser berbeda bisa saling berinteraksi secara nyata.

### Yang Berjalan di Backend Supabase
1. **Skema & Keamanan Data (`001_pustakaone_schema.sql`):** menyimpan tabel `profiles`, `wallets`, `wallet_ledger`, `books`, `loans`, `community_posts`, `editorial_reviews`, serta private storage bucket `pustaka-private` lengkap dengan Row Level Security (RLS).
2. **Transaksi Escrow Atomik (`002_live_multiuser_rpcs.sql`):** semua perubahan saldo dan status peminjaman dijalankan di server PostgreSQL lewat fungsi RPC:
   - `topup_wallet_balance`: menambah saldo aktif dan mencatat mutasi top-up QRIS.
   - `submit_borrow_request`: menolak peminjaman buku milik sendiri, mengunci deposit dari saldo peminjam, menandai buku sedang dipinjam, dan mengirim permintaan ke akun Pustakawan.
   - `host_approve_borrow_request` & `host_reject_borrow_request`: Pustakawan menyetujui permintaan (membuka serah-terima ambil) atau menolak (langsung mengembalikan deposit ke peminjam).
   - `borrower_confirm_pickup` & `borrower_submit_return`: peminjam mengonfirmasi pengambilan dengan 2 foto awal, lalu mengajukan pengembalian dengan 2 foto kondisi kembali.
   - `host_complete_return`: Pustakawan menyelesaikan pengecekan fisik dan mencairkan deposit ke peminjam (serta menyalurkan kompensasi denda 80% jika terlambat).
3. **Sinkronisasi Real-Time (`src/services/dataService.ts`):** `subscribeToLiveSupabaseChanges` mendengarkan perubahan pada tabel `books`, `loans`, `community_posts`, `editorial_reviews`, dan `wallets` lewat Supabase Realtime. Permintaan pinjam, persetujuan, atau buku baru dari satu HP otomatis tampil di HP lain tanpa perlu refresh manual.
4. **Pendaftaran Akun Kampus (`api/signup.ts` & `src/services/authService.ts`):** pendaftaran email `@student.unsri.ac.id` / `@unsri.ac.id` diproses lewat Vercel Serverless Function memakai `SUPABASE_SERVICE_ROLE_KEY` agar akun langsung terkonfirmasi di Supabase Auth (tidak terkendala batas kirim email SMTP gratis), sekaligus membuat profil dan saldo awal komunitas.

### Cara Coba Interaksi Live Antar 2 HP
1. **HP 1 (Pustakawan):** buka [https://pustakaone-bay.vercel.app](https://pustakaone-bay.vercel.app), daftar akun dengan email `@student.unsri.ac.id`, pindah ke peran `Pustakawan`, lalu daftarkan 1 buku pribadi.
2. **HP 2 (Peminjam):** daftar akun kedua, cari buku milik HP 1 di `Beranda`, lalu ajukan pinjaman.
3. **HP 1** otomatis menerima kartu di `Pustakawan` > `Permintaan` untuk disetujui; setelah disetujui, **HP 2** bisa serah-terima ambil dan mengajukan pengembalian; lalu **HP 1** mengecek 2 foto dan mencairkan escrow kembali ke saldo **HP 2**.

### Variabel Lingkungan Supabase (Vercel & Lokal)
Untuk menjalankan koneksi Supabase di proyek sendiri, pasang variabel berikut di Vercel (atau `.env.local` untuk lokal):
- `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (dipakai client frontend).
- `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (khusus server `api/signup.ts`, jangan diekspos ke client).

## Menjalankan & Build Lokal (Setelah Download ZIP / Clone)

**Kenapa ukuran repo / ZIP di GitHub cuma ~4 MB?**
Repository ini hanya menyimpan kode sumber asli. Folder hasil instalasi dan kompilasi seperti `node_modules/` (~200 MB), `dist/`, dan `android/app/build/` (~390 MB) dikecualikan lewat `.gitignore` dan akan dibuat ulang otomatis saat langkah di bawah dijalankan.

- Kalau cuma mau instal aplikasinya di HP Android, langsung unduh [PustakaOne-android.apk](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk) (~116 MB) di halaman Releases tanpa perlu build manual.
- Kalau mau ikut berkontribusi lewat Pull Request, gunakan `git clone https://github.com/Rubeniacs/PustakaOne.git` (file hasil *Download ZIP* tidak membawa folder `.git`).

### Prasyarat
- Node.js 20 atau lebih baru
- Android Studio dan Android SDK (hanya perlu jika ingin build `.apk` / `.aab`)

### 1. Install Dependency (`node_modules/`)
Masuk ke folder proyek lewat PowerShell atau Terminal, lalu jalankan:
```bash
npm install
```

### 2. Salin File Environment (Opsional)
Jika ingin menghubungkan backend Supabase, QRIS Midtrans/Xendit, dan Firebase FCM, salin `.env.example` menjadi `.env.local`:
```powershell
# Windows (PowerShell)
Copy-Item .env.example .env.local
```
```bash
# macOS / Linux
cp .env.example .env.local
```
Tanpa mengisi API key pun aplikasi tetap bisa dijalankan dalam mode simulasi lokal. Detail konfigurasi backend ada di [ANDROID_SETUP.md](ANDROID_SETUP.md).

### 3. Build Web & Sinkronisasi ke Android
```bash
npm run cap:sync
```
Perintah ini menjalankan `vite build` untuk membuat folder `dist/` lalu menyalin hasilnya ke proyek Android.

### 4. Jalankan di Browser
```bash
npm run dev
```
Buka `http://localhost:3000`.

### 5. Build Aplikasi Android (`.apk`)
**Lewat Android Studio:**
```bash
npm run cap:open
```
Tunggu *Gradle Sync* selesai, pilih Emulator atau HP Android (USB Debugging aktif), lalu klik **Run (▶)** atau **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

**Langsung lewat Terminal:**
```powershell
# Windows (PowerShell)
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
cd android
.\gradlew.bat assembleDebug
```
```bash
# macOS / Linux
cd android
./gradlew assembleDebug
```
Hasil APK akan muncul di `android/app/build/outputs/apk/debug/app-debug.apk`.

### 6. Jalankan Type Check & Unit Test
```bash
npm run lint
npx tsx --test src/utils/*.test.ts src/data/*.test.ts
```

## Lisensi

Proyek ini menggunakan lisensi [MIT](LICENSE).
