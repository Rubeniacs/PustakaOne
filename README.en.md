# PustakaOne

[Bahasa Indonesia](README.md) | English

PustakaOne is a free (Rp 0) physical book-sharing app built to make it easier for Universitas Sriwijaya students (Indralaya and Bukit Besar campuses) to share books and reading culture with each other.

Borrowing is free. To protect book owners (Hosts / *Pustakawan*), borrowers lock a refundable QRIS escrow deposit that is returned 100% once the book comes back on time and in good condition.

Built with React, TypeScript, Tailwind CSS, and Capacitor 7, the same codebase runs on the web and builds into a native Android app (`.apk` / `.aab`).

## Live Demo & Download

- **Live Web App (Multi-User Supabase):** [https://pustakaone-bay.vercel.app](https://pustakaone-bay.vercel.app)

[![Download Android APK](https://img.shields.io/badge/Download-PustakaOne_Android_APK-2E7D32?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
[![GitHub Release](https://img.shields.io/github/v/release/Rubeniacs/PustakaOne?style=for-the-badge&label=Latest%20Release)](https://github.com/Rubeniacs/PustakaOne/releases/latest)

- Direct latest APK download: [PustakaOne-android.apk](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk)
- All versions and release notes: [GitHub Releases](https://github.com/Rubeniacs/PustakaOne/releases)

How to install on Android:
1. Download `PustakaOne-android.apk` using the link above.
2. Open the downloaded `.apk` file on your phone.
3. If prompted, allow installation from unknown sources (*Install unknown apps*).
4. Tap **Install** and open PustakaOne.

## Why We Built This

Many students on campus have textbooks, programming books, economics volumes, philosophy books, and novels sitting unread on their dorm shelves, while other students need those same books but do not want to buy them new.

PustakaOne addresses two common reasons students hesitate to lend physical books:
1. **Worry about lost or damaged books.** Borrowers lock a QRIS deposit matching the book's deposit value, capture 2 condition photos (before and after) verified by the camera, and the owner inspects the returned book before the deposit is released.
2. **Hassle coordinating meetups.** Handovers use predefined campus safe zones (or Drop-Points for cross-campus/conflicting schedules), quick presence status buttons (*OTW*, *Arrived*, *Drop-Point*), and GPS distance checks at the meetup point.

## How It Works

### One Account, Two Roles
Students sign up with their campus email (`@student.unsri.ac.id` or `@unsri.ac.id`). One account can switch between **Borrower** (*Peminjam*) and **Host** (*Pustakawan*) from the top bar using the same escrow wallet balance.

### QRIS Escrow Deposit & Late Fee Split
- Rental fee: Rp 0 (free).
- Escrow deposit: temporarily locked from the borrower's balance upon request, and returned 100% once the host confirms the return in good condition.
- Late fee: Rp 15,000/day past the due date, deducted automatically from the locked deposit:
  - 80% (Rp 12,000/day) goes directly to the book owner as compensation.
  - 20% (Rp 3,000/day) goes to the community operations fund (server and QRIS admin fees).

### Give-to-Get Reputation Tiers
- **New Student (*Mahasiswa Baru*):** up to 1 active loan, standard books only (deposit up to Rp 60,000).
- **Contributor (*Kontributor*):** unlocked after at least 1 on-time return or listing 1 personal book. Limit increases to 2 active loans and includes rare/imported books.
- **Active Host (*Pustakawan Aktif*):** at least 1 on-time return and 5+ listed books, up to 4 active loans.

### On-Device Camera & Location Checks
- **Meetup Location Check (`@capacitor/geolocation`):** calculates Haversine distance to campus safe zones or Drop-Points (65 m safe radius) before pickup or return confirmation.
- **Offline Camera Object Detection (`ObjectDetectorPlugin` + Google ML Kit):** checks front cover photos, page-edge photos, and physical student ID cards (KTM) directly on Android using ML Kit Image Labeling and OCR. Blurry, dark, blank-wall, or unrelated photos (selfies, cups, keyboards, etc.) are rejected.
- **ISBN Barcode Scanner:** scans ISBN-13/ISBN-10 back-cover barcodes and auto-fills book metadata via Google Books and OpenLibrary APIs.

## User Guide

### 1. Sign Up & Login
1. Open the app and swipe through the 4 intro screens.
2. Tap **Masuk** (Sign In) or **Daftar Akun** (Sign Up):
   - Step 1: pick an initial role, enter your Unsri email, personal email, and password.
   - Step 2: enter your name (matching your KTM), major, class year, and campus residence.
   - Step 3: enter the 6-digit OTP and agree to the free-borrowing and escrow rules.
3. Read the brief escrow overview, then enter the home screen.

### 2. As a Borrower
1. **Browse in `Beranda` (Home):** search by title/author or filter by category. If multiple hosts own the same title, open the book details and tap `Cek Jarak` to compare meetup distance and deposit amount.
2. **Top up via QRIS:** if your balance is short, the app calculates the exact shortfall needed. Scan the QRIS code with any Indonesian e-wallet or m-banking app.
3. **Request a book:** pick a **Zona Kampus** meetup spot (with a time slot) or **Titip Drop-Point**, then tap **Pinjam Gratis · Kunci Escrow**. The request goes to `Pinjaman` > `Menunggu` until the host approves it. Owners cannot borrow their own books.
4. **Pick up the book:** once approved by the host, show ticket code `PST-XXXX`, update your arrival status (*OTW / Di Lokasi / Drop-Point*), tap `Cek Lokasi Saya`, and take 2 initial condition photos (front cover and page edges). Confirming moves the loan to `Aktif`.
5. **Extend or return:**
   - One free +3 day extension is available before the due date.
   - To return, tap **Kembalikan Buku**, verify your meetup location, and upload 2 return photos.
   - The deposit stays locked until the host inspects the book and taps **Cairkan & Terima Kembali**, refunding 100% of the deposit back to your balance.
6. **Community & Reviews:** use `Komunitas` to share reading updates or post a *Request Buku*, and `Ulasan` to read or submit book reviews.

### 3. As a Host (*Pustakawan*)
1. **One-time activation:** switch the top toggle to `Pustakawan` and finish 3 steps:
   - Take a photo of your physical Unsri KTM (checked via card detection and NIM/Unsri OCR).
   - List your first book with 2 physical photos.
   - Add your payout account for 80% late-fee compensation, set a default meetup zone, and accept the host agreement.
2. **Add books:** tap `+ Tambah Buku` or go to `Koleksi`. Use `Scan ML Kit` to scan ISBN barcodes and auto-fill book details.
3. **Handle requests (`Pustakawan` > `Permintaan`):** review the borrower's profile and locked deposit. You can change the meetup spot/Drop-Point, reject the request (immediately refunds the borrower), or approve it while uploading 2 initial condition photos.
4. **Inspect returns & release escrow (`Pustakawan` > `Dipinjam`):** when a borrower submits a return, open the inspection sheet, match code `PST-XXXX`, and compare before/after photos.
   - If intact: tap **Cairkan & Terima Kembali** to refund the borrower (and credit your 80% late fee if overdue).
   - If damaged: switch to **Lapor Kerusakan / Mediasi** to agree on a partial deduction or hold escrow for campus admin mediation.
5. **`Dampak` tab:** shows estimated student savings from books you shared, total protected escrow, and open *Book Requests* from the community tab.

## Tech Stack

| Layer | Tech / Plugin | Role |
|---|---|---|
| Frontend & UI | React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion | Full-screen mobile UI, light theme and dark mode for Reviews |
| Camera & Vision | `@capacitor/camera`, `ObjectDetectorPlugin` (ML Kit Image Labeling 17.0.9 & Text Recognition 16.0.1) | Native Android camera + offline book and KTM object verification |
| Meetup GPS | `@capacitor/geolocation` | Haversine distance check to campus safe zones and Drop-Points |
| ISBN Scanner | `@capacitor-mlkit/barcode-scanning` | ISBN-13/10 barcode scan + Google Books & OpenLibrary lookup |
| Notifications | `@capacitor/push-notifications` | Android FCM with 4 notification channels (Handover, Escrow, Community, Reviews) |
| Deep Links & Native UI | `@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/clipboard` | `pustakaone://` scheme, `https://pustakaone.id` App Links, Android Back button |
| Database & Storage | Supabase (`@supabase/supabase-js`) | PostgreSQL, Row Level Security, escrow RPCs, and photo storage |
| QRIS Payments | Midtrans Core API / Xendit QRIS (`server/qrisServer.ts`, `supabase/functions/`) | Dynamic QRIS generation and webhook verification |

## Project Structure

```text
├── android/                     # Android Studio project (Capacitor 7 + ML Kit plugin)
├── api/
│   └── signup.ts                # Vercel Serverless Function for campus account signup into Supabase Auth
├── public/                      # Static assets (favicon.svg)
├── server/
│   └── qrisServer.ts            # Express server for QRIS gateway & webhooks
├── src/
│   ├── components/
│   │   ├── auth/                # Login, 3-step sign up, and OTP screens
│   │   ├── onboarding/          # Intro screens and escrow guide
│   │   ├── sheets/              # Bottom sheets, QuickPhotoCapture, MeetupProximityCard
│   │   └── tabs/                # Beranda, Pinjaman, Komunitas, Ulasan, Pustakawan, Koleksi, Dampak, Profil
│   ├── data/                    # Starter catalog, philosophers dataset, and data tests
│   ├── services/
│   │   ├── native/              # Capacitor wrappers (camera, ML Kit, barcode, GPS, FCM, deep links)
│   │   ├── authService.ts       # Supabase auth (with /api/signup) and local session cache
│   │   ├── dataService.ts       # PostgreSQL sync, escrow RPCs, Storage, and Supabase Realtime
│   │   └── qrisService.ts       # QRIS orders, QR rendering, and status polling
│   ├── types/                   # Core TypeScript types (pustaka.ts)
│   └── utils/                   # Escrow, reputation, GPS, vision checks, curation, and unit tests
├── supabase/
│   ├── migrations/
│   │   ├── 001_pustakaone_schema.sql      # PostgreSQL tables, RLS, triggers, and private storage bucket
│   │   └── 002_live_multiuser_rpcs.sql    # Atomic borrow/escrow RPCs and Realtime publication
│   └── functions/               # Supabase Edge Functions (qris-topup & qris-webhook)
├── vercel.json                  # Vercel Vite build & SPA rewrite config (excludes /api/*)
├── .vercelignore                # Excludes android/ and local caches from web deploys
├── ANDROID_SETUP.md             # Setup guide for Android Studio, Supabase, QRIS, and FCM
└── .env.example                 # Example environment variables
```

## Live Supabase Integration (Multi-User Real-Time)

The live web deployment at [https://pustakaone-bay.vercel.app](https://pustakaone-bay.vercel.app) is connected to a **Supabase** PostgreSQL database (Singapore `sin1`), allowing users on separate phones or browsers to interact in real time.

### What Runs on Supabase
1. **Schema & Row Level Security (`001_pustakaone_schema.sql`):** defines `profiles`, `wallets`, `wallet_ledger`, `books`, `loans`, `community_posts`, `editorial_reviews`, and the private storage bucket `pustaka-private` with RLS policies.
2. **Atomic Escrow & Loan RPCs (`002_live_multiuser_rpcs.sql`):** balance updates and two-way borrow/return transitions execute atomically in PostgreSQL:
   - `topup_wallet_balance`: credits active balance and appends a ledger entry.
   - `submit_borrow_request`: blocks self-borrowing, locks deposit in escrow, marks the book unavailable, and routes the request to the book owner.
   - `host_approve_borrow_request` & `host_reject_borrow_request`: lets the host approve (unlocking pickup) or reject (immediately refunding the borrower).
   - `borrower_confirm_pickup` & `borrower_submit_return`: records 2-photo handover proofs for pickup and return submission.
   - `host_complete_return`: completes physical inspection, releases deposit back to the borrower, and credits the 80% late fee split to the host if overdue.
3. **Real-Time Multi-Device Sync (`src/services/dataService.ts`):** `subscribeToLiveSupabaseChanges` listens to Supabase Realtime changes on `books`, `loans`, `community_posts`, `editorial_reviews`, and `wallets`, so requests, approvals, and new listings show up on other devices automatically.
4. **Campus Account Signup (`api/signup.ts` & `src/services/authService.ts`):** `@student.unsri.ac.id` / `@unsri.ac.id` signups are handled via a Vercel Serverless Function using `SUPABASE_SERVICE_ROLE_KEY`, creating confirmed Supabase Auth accounts without hitting free-tier SMTP rate limits and initializing starter community wallet balances.

### Testing Live Across Two Phones
1. **Phone 1 (Host):** open [https://pustakaone-bay.vercel.app](https://pustakaone-bay.vercel.app), sign up with an `@student.unsri.ac.id` email, switch to `Pustakawan`, and list a book.
2. **Phone 2 (Borrower):** sign up with a second campus email, find Phone 1's book in `Beranda`, and submit a borrow request.
3. **Phone 1** receives the request in `Pustakawan` > `Permintaan` automatically; once approved, **Phone 2** completes pickup and submits return with 2 photos, and **Phone 1** inspects and releases escrow back to **Phone 2**.

### Supabase Environment Variables (Vercel & Local)
To run against your own Supabase project, set these variables in Vercel (or `.env.local` locally):
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (client-side).
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-side only for `api/signup.ts`).

## Running & Building Locally (After Downloading ZIP / Cloning)

**Why is the GitHub repo / ZIP only ~4 MB?**
The repository only tracks source code. Generated folders such as `node_modules/` (~200 MB), `dist/`, and `android/app/build/` (~390 MB) are excluded via `.gitignore` and rebuilt automatically using the steps below.

- If you only want to install the app on an Android phone, download [PustakaOne-android.apk](https://github.com/Rubeniacs/PustakaOne/releases/latest/download/PustakaOne-android.apk) (~116 MB) directly from Releases.
- If you plan to contribute via Pull Requests, use `git clone https://github.com/Rubeniacs/PustakaOne.git` instead of *Download ZIP* (the ZIP file does not include `.git`).

### Prerequisites
- Node.js 20 or newer
- Android Studio and Android SDK (only needed for building `.apk` / `.aab`)

### 1. Install Dependencies (`node_modules/`)
Open the project folder in PowerShell or Terminal and run:
```bash
npm install
```

### 2. Copy Environment File (Optional)
If you want to connect Supabase, Midtrans/Xendit QRIS, and Firebase FCM, copy `.env.example` to `.env.local`:
```powershell
# Windows (PowerShell)
Copy-Item .env.example .env.local
```
```bash
# macOS / Linux
cp .env.example .env.local
```
Without API keys, the app still runs in local simulation mode. See [ANDROID_SETUP.md](ANDROID_SETUP.md) for backend setup details.

### 3. Build Web Bundle & Sync to Android
```bash
npm run cap:sync
```
This runs `vite build` to create `dist/` and copies the output into the Android project.

### 4. Run in Browser
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Build the Android APK
**With Android Studio:**
```bash
npm run cap:open
```
Wait for *Gradle Sync* to finish, select an Emulator or Android device (with USB Debugging enabled), and click **Run (▶)** or **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

**From the Terminal:**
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
The built APK will be saved to `android/app/build/outputs/apk/debug/app-debug.apk`.

### 6. Run Type Check & Unit Tests
```bash
npm run lint
npx tsx --test src/utils/*.test.ts src/data/*.test.ts
```

## License

Released under the [MIT License](LICENSE).
