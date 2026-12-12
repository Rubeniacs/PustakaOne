import type {
  Book,
  BookAccessTier,
  HandoverPhotoProof,
  UserReputationTier,
} from '../types/pustaka';
import { DAILY_LATE_PENALTY } from './escrow';

/**
 * 1. PEMBAGIAN DENDA 80 / 20
 * - 80% (Rp 12.000/hari) -> Kompensasi waktu & risiko untuk Pustakawan (pemilik buku)
 * - 20% (Rp 3.000/hari)  -> Kas Operasional Komunitas (server & biaya admin QRIS)
 */
export const HOST_PENALTY_RATIO = 0.8;
export const OPS_PENALTY_RATIO = 0.2;
export const DAILY_HOST_COMPENSATION = Math.round(DAILY_LATE_PENALTY * HOST_PENALTY_RATIO);
export const DAILY_OPS_CONTRIBUTION = DAILY_LATE_PENALTY - DAILY_HOST_COMPENSATION;

export interface PenaltyDistribution {
  total: number;
  hostShare: number;
  opsShare: number;
  hostPct: number;
  opsPct: number;
}

export function calculatePenaltyDistribution(totalPenalty: number): PenaltyDistribution {
  const safeTotal = Math.max(0, Math.round(totalPenalty));
  const hostShare = Math.round(safeTotal * HOST_PENALTY_RATIO);
  const opsShare = safeTotal - hostShare;
  return {
    total: safeTotal,
    hostShare,
    opsShare,
    hostPct: 80,
    opsPct: 20,
  };
}

/**
 * 2. REPUTASI & AKSES BERTINGKAT (GIVE-TO-GET)
 * - Buku Standar (deposit <= Rp 60.000) vs Buku Langka / Impor (deposit >= Rp 65.000)
 * - Mahasiswa Baru (0 kembali tepat waktu & 0 buku terdaftar):
 *   maks 1 buku, hanya kategori standar.
 * - Kontributor / Tepercaya (>= 1 kembali tepat waktu ATAU >= 1 buku pribadi terdaftar):
 *   maks 2 buku sekaligus, akses buku langka/impor terbuka.
 * - Pustakawan Aktif (>= 1 kembali tepat waktu DAN >= 5 buku terdaftar):
 *   maks 4 buku sekaligus, akses penuh buku langka/impor.
 */
export const RARE_BOOK_DEPOSIT_THRESHOLD = 65000;

export function getBookAccessTier(deposit: number): BookAccessTier {
  return deposit >= RARE_BOOK_DEPOSIT_THRESHOLD ? 'langka' : 'standar';
}

export interface ReputationSummary {
  tier: UserReputationTier;
  label: string;
  subtitle: string;
  onTimeReturns: number;
  contributedBooks: number;
  activeLoansCount: number;
  maxConcurrentLoans: number;
  canBorrowRare: boolean;
}

export function evaluateReputationProfile(input: {
  onTimeReturns: number;
  contributedBooks: number;
  activeLoansCount: number;
}): ReputationSummary {
  const onTimeReturns = Math.max(0, Math.floor(input.onTimeReturns));
  const contributedBooks = Math.max(0, Math.floor(input.contributedBooks));
  const activeLoansCount = Math.max(0, Math.floor(input.activeLoansCount));

  if (onTimeReturns >= 1 && contributedBooks >= 5) {
    return {
      tier: 'pustakawan_aktif',
      label: 'Pustakawan Aktif',
      subtitle: 'Akses buku langka/impor & kuota hingga 4 buku sekaligus.',
      onTimeReturns,
      contributedBooks,
      activeLoansCount,
      maxConcurrentLoans: 4,
      canBorrowRare: true,
    };
  }

  if (onTimeReturns >= 1 || contributedBooks >= 1) {
    return {
      tier: 'kontributor',
      label: 'Pembaca Tepercaya',
      subtitle: 'Terbuka: akses buku langka/impor & pinjam 2 buku sekaligus.',
      onTimeReturns,
      contributedBooks,
      activeLoansCount,
      maxConcurrentLoans: 2,
      canBorrowRare: true,
    };
  }

  return {
    tier: 'baru',
    label: 'Mahasiswa Baru',
    subtitle:
      'Maks 1 buku standar. Kembalikan 1 buku tepat waktu atau daftarkan 1 buku pribadimu untuk membuka akses langka & 2 buku sekaligus.',
    onTimeReturns,
    contributedBooks,
    activeLoansCount,
    maxConcurrentLoans: 1,
    canBorrowRare: false,
  };
}

export interface BorrowEligibility {
  allowed: boolean;
  bookTier: BookAccessTier;
  blockReason: 'rare_locked' | 'quota_reached' | 'self_borrow' | null;
  title: string | null;
  message: string | null;
}

export function checkBookBorrowEligibility(
  book: Pick<Book, 'deposit' | 'title'> & { owner?: string; ownerId?: string | null },
  reputation: ReputationSummary,
  currentUserName?: string,
  currentUserId?: string | null
): BorrowEligibility {
  const bookTier = getBookAccessTier(book.deposit);

  const isSameOwner =
    book.ownerId && currentUserId
      ? book.ownerId === currentUserId
      : Boolean(
          currentUserName &&
            book.owner &&
            currentUserName.trim().toLowerCase() === book.owner.trim().toLowerCase()
        );

  if (isSameOwner) {
    return {
      allowed: false,
      bookTier,
      blockReason: 'self_borrow',
      title: 'Buku Koleksi Pribadimu (Pemilik)',
      message:
        'Kamu adalah pemilik/pustakawan dari buku ini. Kamu tidak dapat meminjam buku koleksi pribadimu sendiri.',
    };
  }

  if (bookTier === 'langka' && !reputation.canBorrowRare) {
    return {
      allowed: false,
      bookTier,
      blockReason: 'rare_locked',
      title: 'Akses Buku Langka / Impor Terkunci',
      message:
        'Mahasiswa baru hanya dapat meminjam buku kategori standar. Kembalikan 1 buku tepat waktu atau daftarkan minimal 1 buku pribadimu ke katalog untuk membuka akses.',
    };
  }

  if (reputation.activeLoansCount >= reputation.maxConcurrentLoans) {
    return {
      allowed: false,
      bookTier,
      blockReason: 'quota_reached',
      title: `Kuota Pinjaman Penuh (${reputation.activeLoansCount}/${reputation.maxConcurrentLoans} Buku)`,
      message:
        reputation.tier === 'baru'
          ? 'Mahasiswa baru maksimal meminjam 1 buku sekaligus. Kembalikan tepat waktu atau daftarkan 1 buku pribadimu untuk membuka kuota 2 buku.'
          : `Kamu sudah mencapai batas maksimal ${reputation.maxConcurrentLoans} buku aktif/menunggu. Selesaikan 1 pinjaman terlebih dahulu.`,
    };
  }

  return {
    allowed: true,
    bookTier,
    blockReason: null,
    title: null,
    message: null,
  };
}

/**
 * 3. WAJIB 2 FOTO CEPAT SERAH-TERIMA & PENGEMBALIAN (SAMPUL DEPAN + SISI HALAMAN)
 */
export function createEmptyHandoverPhotos(): HandoverPhotoProof {
  return {
    frontCover: null,
    pageEdges: null,
  };
}

export function countUploadedHandoverPhotos(photos: HandoverPhotoProof): number {
  return (photos.frontCover ? 1 : 0) + (photos.pageEdges ? 1 : 0);
}

export function areHandoverPhotosComplete(photos: HandoverPhotoProof): boolean {
  return Boolean(
    photos.frontCover &&
      photos.frontCover.capturedAt.trim().length > 0 &&
      photos.pageEdges &&
      photos.pageEdges.capturedAt.trim().length > 0
  );
}
