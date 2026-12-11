import type { Book, EditorialReview } from '../types/pustaka';
import { calculatePenaltyDistribution } from './communityRules';
import { getInitialReviewStatus } from './reviewCuration';

export interface DamageCategoryOption {
  id: string;
  label: string;
  defaultDeduction: number;
  hint: string;
}

export const DAMAGE_CATEGORIES: DamageCategoryOption[] = [
  {
    id: 'lipat_sobek',
    label: 'Halaman sobek / terlipat parah',
    defaultDeduction: 15000,
    hint: 'Potongan ringan untuk perbaikan / ganti sampul pelindung.',
  },
  {
    id: 'noda_air',
    label: 'Terkena air / noda kopi',
    defaultDeduction: 25000,
    hint: 'Kertas bergelombang atau bernoda di beberapa halaman.',
  },
  {
    id: 'jilid_lepas',
    label: 'Sampul rusak / jilid lepas',
    defaultDeduction: 30000,
    hint: 'Perlu jilid ulang agar layak dipinjam mahasiswa lain.',
  },
  {
    id: 'hilang_berat',
    label: 'Buku hilang / rusak berat',
    defaultDeduction: 0, // resolved dynamically to remaining escrow
    hint: 'Disarankan tahan escrow & selesaikan lewat mediasi admin kampus.',
  },
];

export type InspectionResolutionMode = 'clean' | 'partial_claim' | 'mediation';

export interface DisputeSettlementResult {
  valid: boolean;
  error?: string;
  resolution: InspectionResolutionMode;
  lateHostShare: number;
  lateOpsShare: number;
  damageHostClaim: number;
  totalHostPayout: number;
  borrowerRefund: number;
  heldInMediation: number;
}

export function calculateDisputeSettlement(params: {
  deposit: number;
  latePenalty: number;
  damageDeduction: number;
  resolution: InspectionResolutionMode;
}): DisputeSettlementResult {
  const safeDeposit = Math.max(0, Math.round(params.deposit));
  const effectiveLate = Math.min(safeDeposit, Math.max(0, Math.round(params.latePenalty)));
  const lateSplit = calculatePenaltyDistribution(effectiveLate);
  const remainingAfterLate = Math.max(0, safeDeposit - effectiveLate);

  if (params.resolution === 'clean') {
    return {
      valid: true,
      resolution: 'clean',
      lateHostShare: lateSplit.hostShare,
      lateOpsShare: lateSplit.opsShare,
      damageHostClaim: 0,
      totalHostPayout: lateSplit.hostShare,
      borrowerRefund: remainingAfterLate,
      heldInMediation: 0,
    };
  }

  if (params.resolution === 'mediation') {
    return {
      valid: true,
      resolution: 'mediation',
      lateHostShare: lateSplit.hostShare,
      lateOpsShare: lateSplit.opsShare,
      damageHostClaim: 0,
      totalHostPayout: 0,
      borrowerRefund: 0,
      heldInMediation: safeDeposit,
    };
  }

  // partial_claim
  const requestedClaim = Math.round(params.damageDeduction);
  if (Number.isNaN(requestedClaim) || requestedClaim < 5000) {
    return {
      valid: false,
      error: 'Nominal potongan kesepakatan minimal Rp 5.000.',
      resolution: 'partial_claim',
      lateHostShare: lateSplit.hostShare,
      lateOpsShare: lateSplit.opsShare,
      damageHostClaim: 0,
      totalHostPayout: lateSplit.hostShare,
      borrowerRefund: remainingAfterLate,
      heldInMediation: 0,
    };
  }

  if (requestedClaim > remainingAfterLate) {
    return {
      valid: false,
      error: `Nominal potongan melebihi sisa escrow (maks Rp ${remainingAfterLate.toLocaleString('id-ID')}).`,
      resolution: 'partial_claim',
      lateHostShare: lateSplit.hostShare,
      lateOpsShare: lateSplit.opsShare,
      damageHostClaim: remainingAfterLate,
      totalHostPayout: lateSplit.hostShare + remainingAfterLate,
      borrowerRefund: 0,
      heldInMediation: 0,
    };
  }

  return {
    valid: true,
    resolution: 'partial_claim',
    lateHostShare: lateSplit.hostShare,
    lateOpsShare: lateSplit.opsShare,
    damageHostClaim: requestedClaim,
    totalHostPayout: lateSplit.hostShare + requestedClaim,
    borrowerRefund: Math.max(0, remainingAfterLate - requestedClaim),
    heldInMediation: 0,
  };
}

export function validateReaderReviewInput(input: {
  bookTitle: string;
  headline: string;
  body: string;
}): string | null {
  if (input.bookTitle.trim().length < 2) {
    return 'Pilih atau tulis judul buku yang kamu ulas.';
  }
  if (input.headline.trim().length < 8) {
    return 'Tulis judul ulasan singkat minimal 8 karakter.';
  }
  if (input.body.trim().length < 24) {
    return 'Ceritakan isi ulasanmu minimal 24 karakter supaya bermanfaat untuk teman kampus.';
  }
  return null;
}

const FALLBACK_EDITORIAL_IMAGES: Record<string, string> = {
  Teknologi: '/src/assets/images/nyt_editorial_ai_1796077027695.jpg',
  Ekonomi: '/src/assets/images/nyt_editorial_economy_1796077028435.jpg',
  Bisnis: '/src/assets/images/nyt_editorial_economy_1796077028435.jpg',
  'Sejarah & Politik': '/src/assets/images/nyt_editorial_sapiens_1796077028067.jpg',
  Filsafat: '/src/assets/images/nyt_editorial_sapiens_1796077028067.jpg',
  Fiksi: '/src/assets/images/nyt_editorial_habits_1796077028970.jpg',
  'Pengembangan Diri': '/src/assets/images/nyt_editorial_habits_1796077028970.jpg',
};

export function buildReaderEditorialReview(input: {
  bookTitle: string;
  bookAuthor?: string;
  headline: string;
  dek?: string;
  body: string;
  pullQuote?: string;
  section?: 'pilihan' | 'bedah' | 'santai' | 'pembaca';
  authorName: string;
  authorRole: string;
  matchedBook?: Book | null;
  nowId?: number;
}): EditorialReview {
  const cleanTitle = input.bookTitle.trim();
  const cleanHeadline = input.headline.trim();
  const paragraphs = input.body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.min(8, Math.ceil(wordCount / 130)));

  const cleanDek =
    input.dek?.trim() ||
    (paragraphs[0]
      ? paragraphs[0].length > 130
        ? `${paragraphs[0].slice(0, 127).trim()}...`
        : paragraphs[0]
      : `Catatan pembaca kampus setelah selesai membaca ${cleanTitle}.`);

  const cleanQuote =
    input.pullQuote?.trim() ||
    `Buku "${cleanTitle}" layak dibaca bergantian bareng teman lintas jurusan di kampus.`;

  const category = input.matchedBook?.category ?? null;
  const heroImage =
    (category ? FALLBACK_EDITORIAL_IMAGES[category] : null) ??
    '/src/assets/images/nyt_editorial_habits_1796077028970.jpg';

  const section = input.section ?? 'pembaca';
  const kickerSuffix = category ?? 'Kampus';
  const kickerMap: Record<typeof section, string> = {
    pembaca: `Ulasan Pembaca · ${kickerSuffix}`,
    bedah: `Bedah Buku · ${kickerSuffix}`,
    pilihan: `Pilihan Pembaca · ${kickerSuffix}`,
    santai: `Bacaan Santai · ${kickerSuffix}`,
  };

  return {
    id: `reader-${input.nowId ?? Date.now()}`,
    section,
    kicker: kickerMap[section],
    title: cleanHeadline,
    dek: cleanDek,
    authorName: input.authorName,
    authorRole: input.authorRole,
    readMinutes,
    publishedLabel: 'Baru saja',
    heroImage,
    imageCaption: `Kiriman Pembaca · Catatan selesai baca ${cleanTitle}`,
    pullQuote: cleanQuote,
    paragraphs: paragraphs.length > 0 ? paragraphs : [cleanDek],
    takeaways: [
      `Ulasan asli mahasiswa setelah selesai membaca ${cleanTitle}${input.bookAuthor ? ` karya ${input.bookAuthor}` : ''}.`,
      'Tersedia di katalog PustakaOne untuk dipinjam gratis (Rp 0) oleh teman kampus lainnya.',
    ],
    linkedBookTitles: [cleanTitle],
    coverBg: input.matchedBook?.coverBg ?? '#143D2F',
    coverAccent: input.matchedBook?.coverAccent ?? '#D4A373',
    isReaderSubmission: true,
    status: getInitialReviewStatus(section),
  };
}
