# PustakaOne

**🇮🇩 Bahasa Indonesia** | 🇬🇧 [English](README.en.md)

**Aplikasi Komunitas Pinjam-Meminjam Buku Fisik untuk Mempermudah Mahasiswa Universitas Sriwijaya Membagikan Literasi Mereka (Gratis Rp 0) — Berbasis Deposit Escrow QRIS, Verifikasi Lokasi Temu, dan Deteksi Objek Kamera.**

PustakaOne dibuat khusus untuk mempermudah mahasiswa **Universitas Sriwijaya (Unsri)** — baik di **Kampus Indralaya** maupun **Kampus Bukit Besar** — dalam membagikan buku fisik dan budaya literasi mereka kepada sesama mahasiswa. Peminjaman buku sepenuhnya **gratis (Rp 0 biaya sewa)**, sementara pemilik buku (*Pustakawan*) terlindungi penuh oleh jaminan **deposit escrow QRIS** yang kembali 100% saat buku pulang tepat waktu dalam kondisi utuh.

Dibangun menggunakan **React + TypeScript + Tailwind CSS + Capacitor 7** sehingga satu basis kode berjalan mulus sebagai **Aplikasi Android Native (`.apk` / `.aab`)** maupun **Web**.

---

## Unduh Aplikasi Android (APK)

[![Download Android APK](https://img.shields.io/badge/Download-PustakaOne_Android_APK-2E7D32?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
[![GitHub Release](https://img.shields.io/github/v/release/Rubeniacs/PustakaOne?style=for-the-badge&label=Rilis%20Terbaru)](https://github.com/Rubeniacs/PustakaOne/releases/latest)

- **Download Langsung APK Terbaru:** [`PustakaOne-android.apk`](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
- **Semua Versi & Catatan Rilis:** [GitHub Releases](https://github.com/Rubeniacs/PustakaOne/releases)

**Cara Pasang di HP Android:**
1. Klik tombol **Download PustakaOne Android APK** di atas.
2. Buka file `PustakaOne-android.apk` setelah selesai diunduh.
3. Jika Android meminta izin, aktifkan **Izinkan instalasi dari sumber ini** (*Install unknown apps*).
4. Ketuk **Pasang (Install)** lalu buka aplikasi **PustakaOne**.

---

## Mengapa PustakaOne Dibuat?

Di lingkungan kampus, banyak mahasiswa memiliki buku referensi kuliah, teknologi, ekonomi, filsafat, hingga fiksi yang sudah selesai dibaca dan hanya tersimpan di rak kos. Di sisi lain, banyak mahasiswa lain membutuhkan buku fisik tersebut tetapi terkendala harga beli.

PustakaOne menyelesaikan dua hambatan utama berbagi buku fisik:
1. **Rasa khawatir buku hilang atau rusak** → diatasi dengan **Deposit Escrow QRIS** yang terkunci otomatis selama peminjaman, wajib **2 foto bukti kondisi (Sebelum & Sesudah)** dengan **deteksi objek kamera**, serta fitur inspeksi & mediasi kerusakan.
2. **Koordinasi ketemuan yang ribet** → diatasi dengan **Serah-Terima Tanpa Chat** berbasis zona aman kampus, **Titip Drop-Point** (untuk beda kampus/jadwal bentrok), status kehadiran 1-tap (*OTW*, *Di Lokasi*, *Drop-Point*), dan verifikasi **Lokasi Temu** berbasis GPS.

---

## Pengaplikasian & Mekanisme Sistem

### 1. Ekosistem Peran Ganda (Satu Akun)
Setiap mahasiswa yang terverifikasi menggunakan email kampus (`@student.unsri.ac.id` / `@unsri.ac.id`) dapat berpindah peran secara instan lewat sakelar **Peminjam ↔ Pustakawan** di bilah atas dengan saldo dompet escrow yang sama.

### 2. Sistem Deposit Escrow QRIS & Pembagian Denda 80/20
- **Biaya Pinjam:** **Rp 0 (Gratis)**.
- **Deposit Escrow:** Dikunci sementara dari saldo aktif saat mengajukan pinjaman, dan **cair 100%** kembali ke saldo Peminjam begitu Pustakawan mengonfirmasi pengembalian buku dalam kondisi baik.
- **Denda Keterlambatan (Transparan):** **Rp 15.000/hari** otomatis dipotong dari deposit escrow bila melewati tenggat, dengan alokasi:
  - **80% (Rp 12.000/hari)** → Kompensasi langsung untuk **Pustakawan** (pemilik buku).
  - **20% (Rp 3.000/hari)** → **Kas Operasional Komunitas** (biaya server & admin QRIS).

### 3. Reputasi Bertingkat (*Give-to-Get*)
- **Mahasiswa Baru:** Maksimal 1 pinjaman aktif, khusus buku kategori standar (deposit ≤ Rp 60.000).
- **Pembaca Tepercaya (Kontributor):** Terbuka setelah minimal **1× pengembalian tepat waktu** atau **mendaftarkan 1 buku pribadi** → maksimal 2 pinjaman aktif & akses buku langka/impor terbuka.
- **Pustakawan Aktif:** Minimal 1× tepat waktu + ≥ 5 buku terdaftar → kuota hingga 4 pinjaman aktif.

### 4. Keamanan Fisik Berbasis Kamera & Lokasi (On-Device)
- **Verifikasi Lokasi Temu (`@capacitor/geolocation`):** Menghitung jarak pengguna ke titik temu kampus (radius aman ≤ 65 m) sebelum serah-terima ambil maupun pengembalian dapat diselesaikan.
- **Deteksi Objek Kamera Offline (Google ML Kit):** Plugin native Android (`ObjectDetectorPlugin`) memeriksa setiap foto sampul depan, sisi halaman buku, dan KTM fisik menggunakan **ML Kit Image Labeling + OCR** serta analisis ketajaman/kecerahan—otomatis menolak foto buram, gelap, tembok polos, atau objek yang tidak sesuai (wajah/selfie, gelas, keyboard, dll.).
- **Scan Barcode ISBN (ML Kit):** Memindai barcode ISBN-13/ISBN-10 di sampul belakang buku dan mengisi judul, penulis, serta kategori secara otomatis melalui Google Books & OpenLibrary API.

---

## Cara Menggunakan Aplikasi

### A. Masuk & Pendaftaran Akun
1. Buka aplikasi **PustakaOne** — ikuti 4 layar pengenalan singkat (*Onboarding*).
2. Pilih **Masuk** (jika sudah punya akun) atau **Daftar Akun** (wizard 3 langkah):
   - **Langkah 1:** Pilih peran awal (*Peminjam* / *Pustakawan*), masukkan **Email Kampus**, **Email Pribadi**, dan kata sandi.
   - **Langkah 2:** Lengkapi nama sesuai KTM, jurusan, angkatan, dan domisili.
   - **Langkah 3:** Masukkan kode **OTP 6 digit** dan setujui komitmen peminjaman gratis + aturan escrow.
3. Pahami ringkasan singkat cara kerja **Dompet Escrow QRIS**, lalu masuk ke halaman utama.

---

### B. Panduan untuk Peminjam

1. **Cari & Pilih Buku di Tab `Beranda`**
   - Gunakan kolom pencarian atau filter kategori (*Teknologi*, *Ekonomi*, *Bisnis*, *Filsafat*, *Sejarah & Politik*, *Fiksi*, *Pengembangan Diri*).
   - Jika satu judul dimiliki beberapa Pustakawan, tekan kartu buku lalu klik **`Cek Jarak`** untuk membandingkan titik temu terdekat dan nominal depositnya.
2. **Isi Saldo Deposit via `QRIS` (Jika Saldo Kurang)**
   - Bila saldo belum mencukupi, tombol otomatis menampilkan nominal kurang yang pas (*Poka-Yoke Guard*).
   - Scan kode QRIS lewat e-wallet atau m-banking (*GoPay, OVO, DANA, ShopeePay, Livin', BCA Mobile, dll.*) lalu verifikasi.
3. **Ajukan Pinjaman (Persetujuan Dua Arah)**
   - Pilih mode **Zona Kampus** (beserta slot waktu) atau **Titip Drop-Point** (fleksibel 24 jam).
   - Tekan **Pinjam Gratis · Kunci Escrow**. Permintaan masuk ke tab **`Pinjaman → Menunggu`** dengan status *Menunggu Persetujuan Pustakawan* dan otomatis muncul di kotak masuk Pustakawan.
4. **Serah-Terima Ambil Buku**
   - Setelah Pustakawan menyetujui, status berubah menjadi **Disetujui · Siap Diambil** dan tombol **Serah-Terima Ambil** terbuka.
   - Tunjukkan kode tiket **`PST-XXXX`**, gunakan tombol kehadiran 1-tap (*OTW / Di Lokasi / Drop-Point*), klik **`Cek Lokasi Saya`** pada kartu **Lokasi Temu**, lalu ambil **2 foto kondisi awal** (*1. Sampul Depan* & *2. Sisi Halaman*).
   - Tekan **Konfirmasi & Mulai Masa Baca** — buku berpindah ke **`Pinjaman → Aktif`**.
5. **Perpanjang atau Kembalikan Buku**
   - Butuh waktu tambahan? Gunakan **Perpanjang +3 Hr** (gratis, maks. 1× sebelum jatuh tempo).
   - Saat mengembalikan, tekan **Kembalikan Buku**, verifikasi **Lokasi Temu**, unggah **2 foto kondisi kembali**, lalu tekan **Ajukan Pengembalian & Kirim 2 Foto**.
   - Deposit escrow tetap terkunci sementara sampai Pustakawan menyelesaikan pemeriksaan fisik dan menekan **Cairkan & Terima Kembali**, setelah itu saldo kembali 100% dan tercatat di **`Pinjaman → Riwayat`** serta **`Profil → Mutasi`**.
6. **Berinteraksi di `Komunitas` & `Ulasan`**
   - Bagikan cerita bacaan atau ajukan *Request Buku* yang belum ada di katalog melalui tab **`Komunitas`**.
   - Baca dan tulis esai/ulasan buku bergaya editorial gelap (*Dark Mode*) di tab **`Ulasan`**.

---

### C. Panduan untuk Pustakawan

1. **Aktivasi Ruang Pustakawan (1× Saja)**
   - Geser sakelar peran atas ke **`Pustakawan`**, lalu selesaikan 3 syarat aktivasi:
     1. **Foto KTM Fisik** (otomatis diverifikasi deteksi kartu & OCR NIM/Unsri).
     2. **Daftarkan Buku Pertama** lengkap dengan 2 foto bukti buku fisik di rak.
     3. **Rekening/E-Wallet Pencairan 80%** (*DANA / GoPay / OVO / Bank*), zona serah-terima utama, & pakta Pustakawan.
2. **Bagikan Koleksi Buku Baru**
   - Tekan tombol **`+ Tambah Buku`** (atau masuk ke tab **`Koleksi`**).
   - Gunakan **`Scan ML Kit`** untuk memindai barcode ISBN sampul belakang agar judul, penulis, dan kategori terisi otomatis. Jika judul sudah ada di katalog, bukumu otomatis digabung sebagai eksemplar baru.
3. **Proses Permintaan di Tab `Pustakawan → Permintaan`**
   - Tinjau profil Peminjam dan bukti deposit escrow yang sudah terkunci di sistem.
   - Pilih **Ubah Titik / Drop-Point** bila jadwal bentrok, **Tolak** (escrow otomatis kembali ke Peminjam), atau **Setujui Pinjaman** dengan mengunggah 2 foto kondisi awal buku.
4. **Inspeksi Pengembalian & Cairkan Escrow (`Pustakawan → Dipinjam`)**
   - Saat Peminjam mengajukan pengembalian, kartu langsung ditandai **Peminjam Mengajukan Pengembalian · Perlu Cek Fisik** lengkap dengan badge **Lokasi Terverifikasi**.
   - Tekan **Periksa 2 Foto & Cairkan Escrow**, cocokkan kode `PST-XXXX`, bandingkan foto **Sebelum vs Sesudah**:
     - **Kondisi Aman:** tekan **Cairkan & Terima Kembali** → escrow cair ke Peminjam (dan kompensasi denda 80% masuk ke saldomu bila terlambat).
     - **Ada Kerusakan:** pilih tab **Lapor Kerusakan / Mediasi** untuk potongan sepakat atau menahan escrow untuk mediasi Admin Kampus.
5. **Pantau Dampak di Tab `Dampak`**
   - Lihat estimasi total penghematan mahasiswa dari buku yang kamu bagikan, total escrow terproteksi, dan daftar *Request Buku* dari tab Komunitas yang bisa langsung kamu penuhi dengan 1 klik.

---

## Ringkasan Teknologi & Fitur Native Android

| Lapisan | Teknologi / Plugin | Fungsi |
|---|---|---|
| **UI & State** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion | Full-screen mobile shell, tema terang Alabaster & gelap NYT Ulasan |
| **Kamera & Deteksi Objek** | `@capacitor/camera` + `ObjectDetectorPlugin` (ML Kit Image Labeling 17.0.9 & Text Recognition 16.0.1) | Kamera asli + verifikasi objek buku & KTM offline di perangkat |
| **Lokasi Temu (GPS)** | `@capacitor/geolocation` | Verifikasi jarak Haversine ke zona aman kampus & Drop-Point |
| **Scan Barcode ISBN** | `@capacitor-mlkit/barcode-scanning` | Pindai ISBN-13/10 + lookup Google Books & OpenLibrary |
| **Push Notification** | `@capacitor/push-notifications` | FCM Android + 4 Notification Channels (*Handover, Escrow, Komunitas, Ulasan*) |
| **Deep Link & Navigasi** | `@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/clipboard` | Skema `pustakaone://`, App Links `https://pustakaone.id`, tombol Back & status bar adaptif |
| **Database & Storage** | Supabase (`@supabase/supabase-js`) | PostgreSQL ACID + RLS + RPC Escrow + Private Bucket foto bukti |
| **Gateway QRIS** | Midtrans Core API / Xendit QRIS (`server/qrisServer.ts` & `supabase/functions/`) | Pembuatan QR dinamis real + verifikasi webhook SHA-512 / callback token |

---

## Struktur Direktori

```text
├── android/                     # Proyek native Android Studio (Capacitor 7 + ML Kit plugin)
├── public/                      # Aset statis publik (favicon.svg)
├── server/
│   └── qrisServer.ts            # Express API gateway QRIS (Midtrans & Xendit + Webhook)
├── src/
│   ├── components/
│   │   ├── auth/                # Layar Login, Daftar 3 langkah & OTP
│   │   ├── onboarding/          # Onboarding 4 langkah & Panduan Escrow
│   │   ├── sheets/              # Bottom sheet, QuickPhotoCapture, MeetupProximityCard
│   │   └── tabs/                # Beranda, Pinjaman, Komunitas, Ulasan, Pustakawan, Koleksi, Dampak, Profil
│   ├── data/                    # Katalog awal, data filsuf, & unit test katalog
│   ├── services/
│   │   ├── native/              # Bridge Capacitor (kamera, ML Kit objek, barcode, GPS, FCM, deep link)
│   │   ├── authService.ts       # Autentikasi Supabase & cache sesi lokal
│   │   ├── dataService.ts       # Sinkronisasi PostgreSQL & Storage
│   │   └── qrisService.ts       # Pembuatan order QRIS, QR matrix & polling status
│   ├── types/                   # Definisi tipe TypeScript (pustaka.ts)
│   └── utils/                   # Logika bisnis (escrow, reputasi, jarak, verifikasi objek, kurasi) + 60 unit test
├── supabase/
│   ├── migrations/              # Skema PostgreSQL ACID, RLS, trigger & RPC
│   └── functions/               # Supabase Edge Functions (qris-topup & qris-webhook)
├── ANDROID_SETUP.md             # Panduan lengkap setup Android Studio, Supabase, QRIS & FCM
└── .env.example                 # Template variabel lingkungan
```

---

## Menjalankan & Membangun Proyek (Setelah Download ZIP / Clone)

> **Mengapa ukuran repository / file ZIP di GitHub hanya ~4 MB?**
> GitHub hanya menyimpan *source code* asli aplikasi (`src/`, `server/`, `supabase/`, dan konfigurasi native `android/`). Folder besar hasil instalasi & kompilasi seperti `node_modules/` (~200 MB), `dist/`, dan `android/app/build/` (~390 MB) sengaja dikecualikan di `.gitignore` dan akan terbentuk kembali secara otomatis lewat langkah di bawah ini.
>
> - **Hanya ingin pasang di HP Android?** Tidak perlu mengunduh ZIP atau build manual — langsung unduh file jadi **`PustakaOne-android.apk` (~116 MB)** di [GitHub Releases](https://github.com/Rubeniacs/PustakaOne/releases/latest).
> - **Ingin ikut berkontribusi / Pull Request?** Gunakan `git clone https://github.com/Rubeniacs/PustakaOne.git` (karena hasil *Download ZIP* tidak memiliki folder `.git` untuk `git push`).

### Prasyarat
- **Node.js 20+** (wajib untuk web & Capacitor)
- **Android Studio & Android SDK** (sudah termasuk JDK — diperlukan jika ingin build `.apk` / `.aab`)

### 1. Ekstrak ZIP / Clone & Install Library (`node_modules/`)
Buka folder hasil ekstrak ZIP (atau hasil `git clone`) di **PowerShell / Terminal**, lalu jalankan:
```bash
npm install
```

### 2. Siapkan Variabel Lingkungan (Opsional)
Salin `.env.example` menjadi `.env.local` jika ingin menghubungkan backend produksi (**Supabase PostgreSQL + QRIS Midtrans/Xendit + Firebase FCM**):
```powershell
# Windows (PowerShell)
Copy-Item .env.example .env.local
```
```bash
# macOS / Linux
cp .env.example .env.local
```
*(Tanpa mengisi API key pun aplikasi tetap langsung berjalan penuh dalam mode simulasi lokal. Lihat panduan konfigurasi lengkap di [ANDROID_SETUP.md](ANDROID_SETUP.md).)*

### 3. Build Web (`dist/`) & Sinkronkan ke Proyek Android
```bash
npm run cap:sync
```
Perintah ini menjalankan `vite build` untuk membuat folder `dist/` sekaligus menyalin bundel web dan plugin Capacitor ke folder `android/`.

### 4. Jalankan Preview Web di Browser
```bash
npm run dev
```
Buka `http://localhost:3000` di browser.

### 5. Build & Jalankan Aplikasi Android (`.apk` / `.aab`)
**Cara A — Lewat Android Studio (Direkomendasikan):**
```bash
npm run cap:open
```
Tunggu proses *Gradle Sync* selesai, pilih Emulator atau HP Android (USB Debugging aktif), lalu klik **Run (▶)** atau menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

**Cara B — Langsung lewat Terminal (Tanpa Buka Android Studio):**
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
Hasil APK siap pasang akan tersimpan di `android/app/build/outputs/apk/debug/app-debug.apk`.

### 6. Menjalankan Pengujian (Type Check & Unit Test)
```bash
npm run lint
npx tsx --test src/utils/*.test.ts src/data/*.test.ts
```

---

## Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).
