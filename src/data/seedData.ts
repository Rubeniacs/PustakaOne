import type {
  Book,
  BookCategory,
  BorrowRequest,
  LedgerItem,
  LentBook,
  Loan,
  LoanHistoryItem,
  UserProfile,
} from '../types/pustaka';
import { CATALOG_100_BOOKS, COMMUNITY_USERS, type CommunityUser } from './catalog100';

export { CATALOG_100_BOOKS, COMMUNITY_USERS, type CommunityUser };

export const BOOK_CATEGORIES: BookCategory[] = [
  'Semua',
  'Teknologi',
  'Ekonomi',
  'Bisnis',
  'Filsafat',
  'Sejarah & Politik',
  'Fiksi',
  'Pengembangan Diri',
];

export const INITIAL_PROFILE: UserProfile = {
  fullName: COMMUNITY_USERS[0].fullName,
  initials: COMMUNITY_USERS[0].initials,
  angkatan: COMMUNITY_USERS[0].angkatan,
  jurusan: COMMUNITY_USERS[0].jurusan,
  address: COMMUNITY_USERS[0].address,
  campusEmail: COMMUNITY_USERS[0].campusEmail,
  personalEmail: COMMUNITY_USERS[0].personalEmail,
  verifiedCampus: COMMUNITY_USERS[0].verifiedCampus,
  hostVerified: true,
};

export const INITIAL_BOOKS: Book[] = [
  {
    id: 1,
    ownerBookId: 501,
    available: true,
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    category: 'Teknologi',
    condition: 'Sangat Baik',
    owner: 'Raka Pratama',
    initials: 'RP',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 2 mnt lalu',
    meetup: 'Lobby Fasilkom',
    deposit: 60000,
    duration: 7,
    borrowCount: 9,
    coverBg: '#1B3B36',
    coverAccent: '#D4A373',
  },
  {
    id: 2,
    ownerBookId: null,
    available: true,
    title: 'Designing Data-Intensive Apps',
    author: 'Martin Kleppmann',
    category: 'Teknologi',
    condition: 'Seperti Baru',
    owner: 'Budi Santoso',
    initials: 'BS',
    jurusan: 'Teknik Informatika',
    lastActive: 'Aktif 4 mnt lalu',
    meetup: 'Perpustakaan Pusat Lt. 1',
    deposit: 150000,
    duration: 14,
    borrowCount: 12,
    coverBg: '#27272A',
    coverAccent: '#E07A5F',
  },
  {
    id: 3,
    ownerBookId: 502,
    available: true,
    title: 'Atomic Habits',
    author: 'James Clear',
    category: 'Pengembangan Diri',
    condition: 'Baik',
    owner: 'Raka Pratama',
    initials: 'RP',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 2 mnt lalu',
    meetup: 'Perpustakaan Pusat Lt. 1',
    deposit: 40000,
    duration: 7,
    borrowCount: 14,
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
  {
    id: 4,
    ownerBookId: 503,
    available: true,
    title: 'The Psychology of Money',
    author: 'Morgan Housel',
    category: 'Bisnis',
    condition: 'Sangat Baik',
    owner: 'Raka Pratama',
    initials: 'RP',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 2 mnt lalu',
    meetup: 'Taman Fekon',
    deposit: 45000,
    duration: 7,
    borrowCount: 7,
    coverBg: '#1E293B',
    coverAccent: '#94A3B8',
  },
  {
    id: 5,
    ownerBookId: 504,
    available: false,
    title: 'Laut Bercerita',
    author: 'Leila S. Chudori',
    category: 'Fiksi',
    condition: 'Baik',
    owner: 'Raka Pratama',
    initials: 'RP',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 2 mnt lalu',
    meetup: 'Gazebo FISIP',
    deposit: 35000,
    duration: 7,
    borrowCount: 5,
    coverBg: '#16324F',
    coverAccent: '#CBD5E1',
  },
  {
    id: 6,
    ownerBookId: null,
    available: true,
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '9780735211292',
    category: 'Pengembangan Diri',
    condition: 'Seperti Baru',
    owner: 'Rina Wijaya',
    initials: 'RW',
    jurusan: 'Teknik Informatika',
    lastActive: 'Aktif 5 mnt lalu',
    meetup: 'Lobby Fasilkom',
    deposit: 35000,
    duration: 7,
    borrowCount: 8,
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
  {
    id: 7,
    ownerBookId: null,
    available: true,
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    isbn: '9780134494166',
    category: 'Teknologi',
    condition: 'Seperti Baru',
    owner: 'Budi Santoso',
    initials: 'BS',
    jurusan: 'Teknik Informatika',
    lastActive: 'Aktif 4 mnt lalu',
    meetup: 'Gedung Kuliah FT',
    deposit: 55000,
    duration: 10,
    borrowCount: 6,
    coverBg: '#1B3B36',
    coverAccent: '#D4A373',
  },
  {
    id: 8,
    ownerBookId: 505,
    available: true,
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    isbn: '9780062316097',
    category: 'Sejarah & Politik',
    condition: 'Sangat Baik',
    owner: 'Raka Pratama',
    initials: 'RP',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 2 mnt lalu',
    meetup: 'Perpustakaan Bukit Besar',
    deposit: 50000,
    duration: 10,
    borrowCount: 11,
    coverBg: '#143D2F',
    coverAccent: '#D4A373',
  },
  ...CATALOG_100_BOOKS,
];

export const INITIAL_LOANS: Loan[] = [
  {
    id: 102,
    title: 'The Pragmatic Programmer',
    author: 'Andrew Hunt',
    owner: 'Rina Wijaya',
    jurusan: 'Teknik Informatika',
    pickup: 'Perpustakaan Pusat Lt. 1',
    handoverCode: 'PST-8492',
    status: 'late',
    daysLeft: 0,
    totalDays: 7,
    dueDateLabel: '24 Nov 2026',
    extended: false,
    depositLocked: 60000,
    lateDays: 2,
    penalty: 30000,
    coverBg: '#27272A',
    coverAccent: '#E07A5F',
  },
  {
    id: 101,
    title: 'Refactoring UI',
    author: 'Adam Wathan',
    owner: 'Deni Kurniawan',
    jurusan: 'Sistem Informasi',
    pickup: 'Lobby Fasilkom',
    handoverCode: 'PST-3109',
    status: 'active',
    daysLeft: 4,
    totalDays: 7,
    dueDateLabel: '30 Nov 2026',
    extended: false,
    depositLocked: 30000,
    lateDays: 0,
    penalty: 0,
    coverBg: '#1B3B36',
    coverAccent: '#D4A373',
  },
  {
    id: 103,
    title: 'Zero to One',
    author: 'Peter Thiel',
    owner: 'Farhan Hakim',
    jurusan: 'Teknik Elektro',
    pickup: 'Gedung Kuliah FT',
    handoverCode: 'PST-6041',
    status: 'pending',
    requestedAt: 'Diajukan 18 menit lalu',
    daysLeft: 7,
    totalDays: 7,
    dueDateLabel: '3 Des 2026',
    extended: false,
    depositLocked: 50000,
    lateDays: 0,
    penalty: 0,
    coverBg: '#3D2B1F',
    coverAccent: '#E6CCB2',
  },
];

export const INITIAL_LOAN_HISTORY: LoanHistoryItem[] = [
  {
    id: 201,
    title: 'Filosofi Teras',
    author: 'Henry Manampiring',
    owner: 'Nadia Putri',
    jurusan: 'Ilmu Komunikasi',
    returnedDate: '18 Nov 2026',
    depositLocked: 40000,
    penalty: 0,
    refunded: 40000,
    coverBg: '#16324F',
    coverAccent: '#CBD5E1',
  },
];

export const INITIAL_REQUESTS: BorrowRequest[] = [
  {
    id: 301,
    borrower: 'Dimas Pratama',
    initials: 'DP',
    jurusan: "Sistem Informasi '24",
    trustText: '98% Tepat Waktu · 6x Pinjam',
    bookTitle: 'Clean Architecture',
    bookAuthor: 'Robert C. Martin',
    duration: 7,
    meetup: 'Lobby Fasilkom',
    deposit: 60000,
    status: 'pending',
    coverBg: '#1B3B36',
    coverAccent: '#D4A373',
  },
  {
    id: 302,
    borrower: 'Aulia Azzahra',
    initials: 'AA',
    jurusan: "Teknik Komputer '23",
    trustText: '100% Tepat Waktu · 4x Pinjam',
    bookTitle: 'Atomic Habits',
    bookAuthor: 'James Clear',
    duration: 7,
    meetup: 'Perpustakaan Pusat Lt. 1',
    deposit: 40000,
    status: 'pending',
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
];

export const INITIAL_LENT_OUT: LentBook[] = [
  {
    id: 401,
    bookTitle: 'The Psychology of Money',
    bookAuthor: 'Morgan Housel',
    borrower: 'Bagas Prakoso',
    initials: 'BP',
    jurusan: "Teknik Informatika '23",
    daysLeft: 3,
    lateDays: 0,
    dueLabel: 'Sisa 3 Hari',
    pickupCode: 'PST-7721',
    deposit: 60000,
    meetup: 'Perpustakaan Pusat Lt. 1',
    handoverPhotos: {
      frontCover: {
        previewUrl: null,
        capturedAt: '24 Nov · 10:15 WIB',
        source: 'camera',
      },
      pageEdges: {
        previewUrl: null,
        capturedAt: '24 Nov · 10:16 WIB',
        source: 'camera',
      },
    },
    coverBg: '#1E293B',
    coverAccent: '#94A3B8',
  },
  {
    id: 402,
    bookTitle: 'Designing Data-Intensive Apps',
    bookAuthor: 'Martin Kleppmann',
    borrower: 'Citra Lestari',
    initials: 'CL',
    jurusan: "Akuntansi '24",
    daysLeft: 0,
    lateDays: 1,
    dueLabel: 'Terlambat 1 Hari · Denda Rp 15.000',
    pickupCode: 'PST-5190',
    deposit: 80000,
    meetup: 'Taman Fekon',
    handoverPhotos: {
      frontCover: {
        previewUrl: null,
        capturedAt: '20 Nov · 14:05 WIB',
        source: 'camera',
      },
      pageEdges: {
        previewUrl: null,
        capturedAt: '20 Nov · 14:06 WIB',
        source: 'camera',
      },
    },
    coverBg: '#27272A',
    coverAccent: '#E07A5F',
  },
];

export const INITIAL_LEDGER: LedgerItem[] = [
  {
    id: 1,
    title: 'Top-up Deposit QRIS',
    time: 'Hari ini, 08:20',
    amount: 100000,
    kind: 'in',
  },
  {
    id: 2,
    title: 'Denda 2 Hr (80% Pustakawan · 20% Server)',
    time: 'Kemarin, 19:00',
    amount: -30000,
    kind: 'penalty',
  },
  {
    id: 3,
    title: 'Escrow Terkunci · Refactoring UI',
    time: '3 hari lalu',
    amount: -30000,
    kind: 'lock',
  },
];

export const RESEARCH_SECTIONS = [
  {
    number: '01',
    title: 'Riset Masalah & Konteks Kampus',
    points: [
      'Harga buku teks teknis & pengembangan diri sering memberatkan mahasiswa lintas fakultas (Indralaya & Bukit Besar), sementara banyak koleksi pribadi menganggur di rak kos.',
      'PustakaOne dibangun secara non-komersial untuk saling membantu: biaya pinjam buku 100% Gratis (Rp 0), tanpa biaya sewa.',
      'Pembagian Denda 80/20: Denda keterlambatan (-Rp 15.000/hari) dibagi 80% (Rp 12.000) untuk kompensasi Pustakawan dan 20% (Rp 3.000) untuk kas operasional server & biaya QRIS.',
      'Reputasi Give-to-Get & 2 Foto Cepat: Mahasiswa baru mulai dari 1 buku standar hingga punya riwayat tepat waktu atau mendaftarkan 1 buku pribadi; serah-terima kode PST-XXXX mewajibkan 2 foto (sampul depan + sisi halaman).',
    ],
  },
  {
    number: '02',
    title: 'Arah Tema: Warm Editorial Library × Quiet Fintech',
    points: [
      'Sengaja TIDAK memakai warna kuning/biru institusi kampus agar terasa seperti ruang baca independen modern sekaligus dompet escrow yang kredibel.',
      'Palet 60-30-10: Alabaster (#F7F6F2) sebagai kertas hangat, Putih (#FFFFFF) & hairline (#ECEAE4) untuk permukaan, Deep Forest (#143D2F) untuk kepercayaan finansial, Terracotta (#C2542D) untuk aksi isi QRIS, dan Crimson (#C53030) khusus denda terlambat.',
      'Tipografi: Fraunces (serif editorial untuk judul buku & tajuk) dipasangkan dengan Plus Jakarta Sans (tabular-nums untuk nominal Rupiah, hitung mundur QRIS, dan kode serah-terima).',
    ],
  },
  {
    number: '03',
    title: 'Arsitektur Dual-Role & Identitas Pustakawan',
    points: [
      'Peminjam: Fokus katalog .book-spine, Poka-Yoke Guard (otomatis hitung selisih kurang saldo ke QRIS), Escrow Split Bar untuk keterlambatan, dan Boarding-Pass serah-terima.',
      'Pustakawan: Dossier permintaan (skor ketepatan waktu peminjam + bukti escrow terkunci), persetujuan atau penolakan beralasan, checklist inspeksi kondisi buku, serta toggle ketersediaan Koleksi yang langsung sinkron ke Beranda.',
      'Identitas Wajib Pustakawan: Nama Lengkap, Jurusan, Alamat Domisili, Email Kampus Unsri (@student.unsri.ac.id terverifikasi), dan Email Asli untuk pemulihan akun & bukti mutasi.',
    ],
  },
  {
    number: '04',
    title: 'Koreografi Loading di Setiap Tahap',
    points: [
      'Cold Start: Splash screen dengan Apollo Emblem mandiri + progress bar halus (1,2 dtk) dilanjutkan Skeleton Shimmer katalog (0,85 dtk).',
      'Transaksi & Konfirmasi: Modal loading kontekstual setiap klik aksi kritis (verifikasi QRIS, kunci escrow, konfirmasi pustakawan, inspeksi pengembalian, tambah buku, simpan profil).',
      'Feedback Pasca-Aksi: Material 3 Snackbar di atas floating dock tanpa browser alert() yang mengganggu.',
    ],
  },
];

export const MASTER_AI_PROMPT = `Role: Senior Product Designer (Material 3 / Editorial Fintech) & Lead Android Developer (Kotlin + Jetpack Compose).

Project Brief — PustakaOne (Campus Book-Sharing Community App):
Build an Android application named "PustakaOne" for a university campus book-sharing community (serving Unsri students across Indralaya & Bukit Besar). CRITICAL: Do NOT use university yellow/blue colors as the UI theme. Instead, craft a "Warm Editorial Library × Quiet Botanical Fintech" theme.

1. Visual Design System & Brand Identity:
- Palette:
  • Canvas Background: Alabaster Paper #F7F6F2
  • Card Surface: Pure White #FFFFFF with 1px hairline border #ECEAE4
  • Primary Trust / Escrow: Deep Forest #143D2F (Pine #1B4332)
  • Secondary Action / Top-up Accent: Terracotta #C2542D (Burnt Coral #E85D35)
  • Safe Escrow State: Soft Mint #DFF3E4
  • Overdue Penalty Alert: Crimson #C53030 (Soft Tint #FEF2F2)
  • Typography Ink: Obsidian #141413 & Muted Slate #6B6863
- Typography:
  • Editorial Serif (Fraunces) for book titles and section headlines.
  • Clean Geometric Sans (Plus Jakarta Sans) with tabular numerals (tnum) for IDR balances, QRIS countdown timers, and handover codes.
- Brand Mark: Standalone Apollo Emblem (sunburst + classical lyre + open book + symmetrical laurel wreath in #1B4332 and #E85D35) on the Splash Screen and Top App Bar with no text attached.

2. Dual-Role User Architecture (Segmented Role Switcher + Floating Glassmorphic Bottom Dock):
- Role A — Peminjam (Borrower):
  • Beranda: Deep Forest deposit card (Saldo Tersedia, Deposit Terkunci, "+ Isi QRIS" CTA), live search, category filter chips, 2-column matte hardcover (.book-spine) book grid.
  • Poka-Yoke Deposit Guard: If available balance < book deposit, disable direct borrow and display shortfall button ("Saldo Kurang Rp X · Isi QRIS") that opens QRIS pre-filled with the exact shortfall amount.
  • QRIS Top-Up Sheet: Nominal chips + exact shortfall chip, dynamic QRIS card, live 15-minute countdown timer, verification loading state, instant balance & ledger update.
  • Pinjaman Hub: Escrow Shield Summary Bar (Rp 0 Gratis) + 3-way sub-tabs (Aktif, Menunggu, Riwayat). Overdue loans pinned first with an Escrow Split Bar (strict -Rp 15.000/day late penalty). Active loans include a 4-step Milestone Stepper (Disetujui -> Diambil -> Masa Baca -> Kembali), free +3 day extension (max 1x), and Boarding-Pass Return Handover sheet with verification code (PST-xxxx).
- Role B — Pustakawan (Book Owner):
  • Host Protection Banner: Total escrow value protecting owner's books + 3 hairline metrics (Koleksi, Perlu Aksi, Dipinjam).
  • Permintaan Tab: Trust-first borrower dossier cards (verified campus badge, on-time rate, meetup spot, escrow lock proof) with "Setujui Pinjaman" and "Tolak" (opens Reject Reason Bottom Sheet).
  • Dipinjam Tab: Active lent tracker with "Cek Kondisi & Terima Kembali" opening a 3-point physical condition checklist + handover code verification before releasing borrower's escrow.
  • Koleksi Tab + Floating "+ Tambah Buku" FAB: Personal book shelf with interactive availability toggle synced in real time to Beranda.

3. Pustakawan Identity Profile & Deposit Ledger (Profil Tab):
- Mandatory Identity Fields:
  • Nama Lengkap
  • Jurusan & Angkatan
  • Alamat Domisili
  • Email Kampus Unsri (@student.unsri.ac.id with Terverifikasi badge)
  • Email Asli (personal email)
- Include Edit Identity bottom sheet with domain validation and a segmented "Mutasi Deposit" ledger tab showing every QRIS top-up, escrow lock, late penalty deduction, and refund.

4. Comprehensive Loading Choreography (Every Stage):
- App Launch: Animated Apollo Splash Screen (1.2s) -> Skeleton Shimmer loaders for deposit card, chips, and 2-column book grid (0.85s).
- Interactive Transitions: Contextual loading overlay modal for every state-changing action (QRIS verification, borrow lock, host approval/rejection, extension, return inspection, adding books, saving profile), followed by non-blocking Material 3 Snackbar confirmation.

5. Technical Stack Deliverables:
- Provide clean MVVM / UDF architecture (Jetpack Compose + Material 3 + StateFlow), decoupled EscrowEngine domain logic with unit tests, and realistic Indonesian campus seed data.`;
