# PustakaOne

🇮🇩 [Bahasa Indonesia](README.md) | **🇬🇧 English**

**A Campus Physical Book-Sharing Community App Built to Empower Universitas Sriwijaya Students to Share Their Books and Literacy Freely (Rp 0 Rental) — Powered by QRIS Escrow Deposits, GPS Meetup Location Verification, and On-Device Camera Object Detection.**

PustakaOne was created specifically to make it easier for **Universitas Sriwijaya (Unsri)** students—across both the **Indralaya** and **Bukit Besar** campuses—to share physical books and grow campus literacy together. Borrowing books is **100% free (Rp 0 rental fee)**, while book owners (*Pustakawan / Hosts*) are protected by a refundable **QRIS escrow deposit** that returns in full when books come back on time and intact.

Built with **React + TypeScript + Tailwind CSS + Capacitor 7**, a single codebase runs natively as an **Android App (`.apk` / `.aab`)** as well as a **Web App**.

---

## Download Android App (APK)

[![Download Android APK](https://img.shields.io/badge/Download-PustakaOne_Android_APK-2E7D32?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
[![GitHub Release](https://img.shields.io/github/v/release/Rubeniacs/PustakaOne?style=for-the-badge&label=Latest%20Release)](https://github.com/Rubeniacs/PustakaOne/releases/latest)

- **Direct Latest APK Download:** [`PustakaOne-android.apk`](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
- **All Versions & Release Notes:** [GitHub Releases](https://github.com/Rubeniacs/PustakaOne/releases)

**How to Install on Android:**
1. Tap the **Download PustakaOne Android APK** button above.
2. Open the downloaded `PustakaOne-android.apk` file on your phone.
3. If prompted by Android, enable **Allow from this source** (*Install unknown apps*).
4. Tap **Install** and launch **PustakaOne**.

---

## Why PustakaOne?

Across campus, thousands of valuable textbooks, technology references, philosophy volumes, economics books, and novels sit idle on dorm shelves after being read, while fellow students struggle with high book prices.

PustakaOne removes the two biggest barriers to physical book sharing:
1. **Fear of lost or damaged books** → solved through a **QRIS Escrow Deposit** locked automatically during the loan, mandatory **2-photo condition proof (Before & After)** verified by **on-device camera object detection**, and transparent return inspection & dispute mediation.
2. **Awkward meetup coordination** → solved through **Zero-Chat Handover** using verified campus safe zones, **Campus Drop-Points** (for cross-campus or conflicting schedules), 1-tap presence check-ins (*OTW*, *Arrived*, *Drop-Point*), and GPS-based **Meetup Location Verification**.

---

## Real-World Campus Application & Core Mechanics

### 1. Dual-Role Ecosystem (One Verified Campus Account)
Every student verified via their Universitas Sriwijaya campus email (`@student.unsri.ac.id` / `@unsri.ac.id`) can switch seamlessly between **Borrower (*Peminjam*)** and **Host (*Pustakawan*)** from the top bar while sharing the exact same QRIS escrow wallet.

### 2. QRIS Escrow Deposit & Transparent 80/20 Late Fee Split
- **Borrowing Fee:** **Rp 0 (Free)**.
- **Escrow Deposit:** Temporarily locked from the borrower's active balance when requesting a book, and **refunded 100%** as soon as the host verifies the returned book is in good condition.
- **Late Penalty (Transparent):** **Rp 15,000/day** deducted automatically from escrow if overdue, split fairly:
  - **80% (Rp 12,000/day)** → Direct compensation to the **Host (*Pustakawan*)**.
  - **20% (Rp 3,000/day)** → **Community Operations Fund** (server & QRIS administration).

### 3. Tiered Reputation (*Give-to-Get*)
- **New Student (*Mahasiswa Baru*):** Up to 1 active loan at a time, standard books only (deposit ≤ Rp 60,000).
- **Trusted Reader (*Kontributor*):** Unlocked after **1 on-time return** or **listing 1 personal book** → up to 2 concurrent loans & rare/imported books unlocked.
- **Active Host (*Pustakawan Aktif*):** At least 1 on-time return + ≥ 5 listed books → up to 4 concurrent loans.

### 4. On-Device Camera Object Detection & GPS Proximity Verification
- **Meetup Location Verification (`@capacitor/geolocation`):** Calculates Haversine distance to Unsri campus meetup zones and Drop-Points (≤ 65 m safe radius) before pickup or return handover can be confirmed.
- **Offline Camera Object Detection (Google ML Kit):** Custom native Android plugin (`ObjectDetectorPlugin`) verifies every front-cover photo, page-edges photo, and physical student ID (**KTM**) using **ML Kit Image Labeling + OCR** plus sharpness/brightness analysis—automatically rejecting blurry, dark, blank-wall, or unrelated photos (faces/selfies, cups, keyboards, etc.).
- **ISBN Barcode Scanner (ML Kit):** Scans back-cover ISBN-13/ISBN-10 barcodes and auto-fills title, author, and category via Google Books & OpenLibrary APIs.

---

## How to Use the App

### A. Sign Up & Campus Verification
1. Launch **PustakaOne** and swipe through the 4-step **Onboarding** introduction.
2. Tap **Masuk** (Sign In) or **Daftar Akun** (3-step registration):
   - **Step 1:** Choose initial role (*Peminjam* or *Pustakawan*), enter your **Unsri Campus Email**, **Personal Email**, and password.
   - **Step 2:** Fill in your full name (matching KTM), major, class year, and campus residence.
   - **Step 3:** Enter the **6-digit OTP** and accept the free-borrowing & escrow pledge.
3. Review the quick **Escrow Guide**, then enter the main app.

---

### B. Borrower (*Peminjam*) Guide

1. **Discover Books on `Beranda` (Home)**
   - Search by title/author or filter by category (*Teknologi, Ekonomi, Bisnis, Filsafat, Sejarah & Politik, Fiksi, Pengembangan Diri*).
   - When multiple hosts own the same title, open the book detail sheet and tap **`Cek Jarak`** to compare distance to each host's campus meetup spot and deposit amount.
2. **Top Up Escrow via `QRIS` (If Balance Is Short)**
   - If your active balance is below the required deposit, the button automatically shows the exact shortfall (*Poka-Yoke Guard*).
   - Scan the dynamic QRIS code via any Indonesian e-wallet or m-banking app (*GoPay, OVO, DANA, ShopeePay, Livin', BCA Mobile, etc.*).
3. **Request a Book (Two-Way Approval)**
   - Choose **Zona Kampus** (with a preferred time slot) or **Titip Drop-Point** (24-hour flexible pickup).
   - Tap **Pinjam Gratis · Kunci Escrow**. Your request appears under **`Pinjaman → Menunggu`** (*Awaiting Host Approval*) and is immediately sent to the host's inbox.
4. **Pickup Handover (GPS + 2 Photos)**
   - Once the host approves, the status updates to **Disetujui · Siap Diambil** and **Serah-Terima Ambil** unlocks.
   - Share verification code **`PST-XXXX`**, update 1-tap presence (*OTW / Di Lokasi / Drop-Point*), tap **`Cek Lokasi Saya`** on the **Lokasi Temu** card, and capture **2 initial condition photos** (*Front Cover* & *Page Edges*).
   - Tap **Konfirmasi & Mulai Masa Baca** — the book moves to **`Pinjaman → Aktif`**.
5. **Extend or Return a Book**
   - Need extra reading time? Tap **Perpanjang +3 Hr** (free, max 1× before due date).
   - To return, tap **Kembalikan Buku**, verify **Lokasi Temu**, upload **2 return condition photos**, and tap **Ajukan Pengembalian & Kirim 2 Foto**.
   - Escrow stays safely locked until the host completes physical inspection and taps **Cairkan & Terima Kembali**, refunding 100% of your deposit into your active balance and logging it under **`Pinjaman → Riwayat`** and **`Profil → Mutasi`**.
6. **Engage in `Komunitas` & `Ulasan`**
   - Share reading stories or post a *Book Request* in **`Komunitas`**.
   - Read and submit book essays in the dark editorial **`Ulasan`** tab.

---

### C. Host (*Pustakawan*) Guide

1. **One-Time Host Activation**
   - Switch the top toggle to **`Pustakawan`** and complete 3 verification steps:
     1. **Physical Unsri KTM Photo** (verified via on-device card & NIM/Unsri OCR detection).
     2. **List Your First Book** with 2 physical proof photos.
     3. **80% Compensation Payout Account** (*DANA / GoPay / OVO / Bank*), default campus meetup zone, and Host Pact.
2. **Add Books to Campus Catalog**
   - Tap **`+ Tambah Buku`** (or visit **`Koleksi`**).
   - Tap **`Scan ML Kit`** to scan the ISBN barcode and auto-fill book metadata. Existing titles are automatically grouped as additional copies.
3. **Manage Requests (`Pustakawan → Permintaan`)**
   - Review the borrower's campus profile and locked escrow badge.
   - Choose **Ubah Titik / Drop-Point** to adjust location without chat, **Tolak** (refunds borrower escrow), or **Setujui Pinjaman** with 2 initial handover photos.
4. **Inspect Returns & Release Escrow (`Pustakawan → Dipinjam`)**
   - When a borrower submits a return, the card highlights with **Peminjam Mengajukan Pengembalian · Perlu Cek Fisik** and a **Lokasi Terverifikasi** badge.
   - Tap **Periksa 2 Foto & Cairkan Escrow**, verify code `PST-XXXX`, and compare **Before vs After** photos:
     - **Good Condition:** tap **Cairkan & Terima Kembali** to refund the borrower's escrow (and credit your 80% late compensation if overdue).
     - **Damaged:** switch to **Lapor Kerusakan / Mediasi** for an agreed partial claim or hold escrow for Campus Admin mediation.
5. **Track Literacy Impact (`Dampak`)**
   - View estimated student savings generated by your books, protected escrow total, and fulfill open *Book Requests* from fellow Unsri students in 1 tap.

---

## Architecture & Native Android Capabilities

| Layer | Technology / Plugin | Purpose |
|---|---|---|
| **UI & State** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion | Full-screen mobile shell, Alabaster light theme & NYT dark editorial theme |
| **Camera & Object Detection** | `@capacitor/camera` + `ObjectDetectorPlugin` (ML Kit Image Labeling 17.0.9 & Text Recognition 16.0.1) | Native camera + offline on-device verification for books & Unsri KTM cards |
| **Meetup Proximity (GPS)** | `@capacitor/geolocation` | Haversine distance verification to Unsri campus safe zones & Drop-Points |
| **ISBN Barcode Scanner** | `@capacitor-mlkit/barcode-scanning` | Native ISBN-13/10 scanning + Google Books & OpenLibrary metadata lookup |
| **Push Notifications** | `@capacitor/push-notifications` | Android FCM + 4 Notification Channels (*Handover, Escrow, Community, Editorial*) |
| **Deep Links & Navigation** | `@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/clipboard` | `pustakaone://` scheme, `https://pustakaone.id` App Links, hardware Back & adaptive status bar |
| **Database & Storage** | Supabase (`@supabase/supabase-js`) | ACID PostgreSQL + RLS + Escrow RPCs + private proof-photo bucket |
| **QRIS Payment Gateway** | Midtrans Core API / Xendit QRIS (`server/qrisServer.ts` & `supabase/functions/`) | Live dynamic QRIS generation + SHA-512 / callback-token webhook settlement |

---

## Project Structure

```text
├── android/                     # Native Android Studio project (Capacitor 7 + ML Kit plugin)
├── public/                      # Public static assets (favicon.svg)
├── server/
│   └── qrisServer.ts            # Express QRIS gateway server (Midtrans & Xendit + Webhooks)
├── src/
│   ├── components/
│   │   ├── auth/                # Login, 3-step Sign Up & OTP screens
│   │   ├── onboarding/          # 4-step Onboarding & Escrow Explainer
│   │   ├── sheets/              # Bottom sheets, QuickPhotoCapture, MeetupProximityCard
│   │   └── tabs/                # Beranda, Pinjaman, Komunitas, Ulasan, Pustakawan, Koleksi, Dampak, Profil
│   ├── data/                    # Initial campus catalog, philosophers dataset & tests
│   ├── services/
│   │   ├── native/              # Capacitor bridges (camera, ML Kit vision, barcode, GPS, FCM, deep links)
│   │   ├── authService.ts       # Supabase Auth + persistent local session cache
│   │   ├── dataService.ts       # PostgreSQL & Storage synchronization
│   │   └── qrisService.ts       # QRIS order creation, QR matrix rendering & status polling
│   ├── types/                   # TypeScript domain models (pustaka.ts)
│   └── utils/                   # Business logic (escrow, reputation, proximity, vision, curation) + 60 unit tests
├── supabase/
│   ├── migrations/              # ACID PostgreSQL schema, RLS, triggers & RPCs
│   └── functions/               # Supabase Edge Functions (qris-topup & qris-webhook)
├── ANDROID_SETUP.md             # Detailed guide for Android Studio, Supabase, QRIS & FCM setup
└── .env.example                 # Environment variables template
```

---

## Running & Building Locally

### Prerequisites
- **Node.js 20+**
- **Android Studio & Android SDK** (for building `.apk` / `.aab`)

### 1. Install & Run Web Preview
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### 2. Run Type Check & Unit Tests
```bash
npm run lint
npx tsx --test src/utils/*.test.ts src/data/*.test.ts
```

### 3. Sync & Build Android App (`.apk` / `.aab`)
```bash
# Build web bundle & sync into the Android project
npm run cap:sync

# Open the Android project in Android Studio
npm run cap:open
```
In **Android Studio**, select an Emulator or Android device (with USB Debugging enabled) and click **Run (▶)**, or go to **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

To connect production **Supabase PostgreSQL + Midtrans/Xendit QRIS + Firebase FCM**, copy `.env.example` to `.env` and follow [ANDROID_SETUP.md](ANDROID_SETUP.md).

---

## License

Released under the [MIT License](LICENSE).
