import type {
  EditorialReview,
  EditorialSection,
  ReviewModerationStatus,
} from '../types/pustaka';

export const REPORT_REASONS = [
  'Spoiler berlebihan tanpa peringatan',
  'Spam / promosi di luar buku',
  'Bahasa kurang pantas',
  'Isi tidak sesuai buku',
] as const;

export const CURATION_REJECT_REASONS = [
  'Perlu tambah argumen / isi ulasan',
  'Mengandung spoiler penting',
  'Topik di luar bahasan buku',
] as const;

export const INITIAL_PENDING_REVIEWS: EditorialReview[] = [
  {
    id: 'pending-clean-arch-farhan',
    section: 'bedah',
    kicker: 'Bedah Buku · Teknologi',
    title:
      'Kenapa Kode Tugas Besar Cepat Berantakan—dan Cara "Clean Architecture" Menyelamatkannya',
    dek: 'Pelajaran paling praktis dari Robert C. Martin buat mahasiswa yang sering pusing saat harus mengubah fitur di malam sebelum demo proyek.',
    authorName: 'Farhan Hakim',
    authorRole: 'Teknik Elektro · 2023',
    readMinutes: 4,
    publishedLabel: 'Menunggu Kurasi',
    heroImage: '/src/assets/images/nyt_editorial_ai_1796077027695.jpg',
    imageCaption: 'Kiriman Mahasiswa · Catatan bedah buku Clean Architecture',
    pullQuote:
      'Arsitektur yang baik bukan soal membuat kode terlihat rumit, tapi menunda keputusan teknis sampai kita benar-benar butuh.',
    paragraphs: [
      'Hampir semua kelompok tugas besar pernah mengalami hal yang sama: minggu pertama terasa mulus, lalu di minggu kelima setiap perubahan kecil di database malah merusak halaman depan. Clean Architecture menjelaskan akar masalahnya dengan sangat jernih.',
      'Robert C. Martin menekankan pemisahan aturan inti bisnis dari urusan tampilan atau framework. Buat mahasiswa yang baru mulai membangun proyek tim, bab tentang batas dependensi sangat membuka mata dan langsung bisa dipraktikkan.',
      'Buku ini tidak harus dibaca sekali duduk—cukup baca dua bab awal sebelum mulai merancang folder proyek, sisanya bisa dijadikan referensi bergantian lewat pinjaman katalog PustakaOne.',
    ],
    takeaways: [
      'Wajib baca sebelum memulai proyek tim atau skripsi berbasis perangkat lunak.',
      'Menjelaskan kenapa pemisahan logika inti menghemat jam begadang saat revisi.',
      'Tersedia lebih dari 1 eksemplar gratis di katalog PustakaOne.',
    ],
    linkedBookTitles: ['Clean Architecture'],
    coverBg: '#1E293B',
    coverAccent: '#94A3B8',
    isReaderSubmission: true,
    status: 'pending_curation',
  },
];

export function isReviewPublished(review: EditorialReview): boolean {
  return !review.status || review.status === 'published';
}

export function getInitialReviewStatus(
  section: Exclude<EditorialSection, 'semua' | 'tersimpan'>
): ReviewModerationStatus {
  return section === 'pembaca' ? 'published' : 'pending_curation';
}

export function getPendingCurationReviews(
  reviews: EditorialReview[]
): EditorialReview[] {
  return reviews.filter((r) => r.status === 'pending_curation');
}

export function getReportedReviews(
  reviews: EditorialReview[]
): EditorialReview[] {
  return reviews.filter(
    (r) => isReviewPublished(r) && (r.reportedCount ?? 0) > 0
  );
}

export function getHiddenReviews(
  reviews: EditorialReview[]
): EditorialReview[] {
  return reviews.filter((r) => r.status === 'hidden');
}

export function approveReview(
  reviews: EditorialReview[],
  reviewId: string,
  curatorName: string,
  promoteToFeatured = false
): EditorialReview[] {
  const exists = reviews.some((r) => r.id === reviewId);
  if (!exists) return reviews;

  return reviews.map((review) => {
    if (review.id === reviewId) {
      return {
        ...review,
        status: 'published',
        publishedLabel:
          review.publishedLabel === 'Menunggu Kurasi'
            ? 'Baru terbit'
            : review.publishedLabel,
        curatedBy: curatorName,
        curatorNote: undefined,
        featured: promoteToFeatured ? true : review.featured,
      };
    }
    if (promoteToFeatured && review.featured) {
      return {
        ...review,
        featured: false,
      };
    }
    return review;
  });
}

export function rejectReview(
  reviews: EditorialReview[],
  reviewId: string,
  curatorName: string,
  note: string
): EditorialReview[] {
  const cleanNote = note.trim() || CURATION_REJECT_REASONS[0];
  return reviews.map((review) =>
    review.id === reviewId
      ? {
          ...review,
          status: 'rejected',
          curatedBy: curatorName,
          curatorNote: cleanNote,
          featured: false,
        }
      : review
  );
}

export function toggleHideReview(
  reviews: EditorialReview[],
  reviewId: string,
  curatorName: string,
  hide: boolean,
  reason?: string
): EditorialReview[] {
  return reviews.map((review) => {
    if (review.id !== reviewId) return review;
    if (hide) {
      return {
        ...review,
        status: 'hidden',
        featured: false,
        curatedBy: curatorName,
        curatorNote: reason?.trim() || review.reportReason || 'Disembunyikan kurator',
      };
    }
    return {
      ...review,
      status: 'published',
      curatedBy: curatorName,
      curatorNote: undefined,
      reportedCount: 0,
      reportReason: undefined,
    };
  });
}

export function reportReview(
  reviews: EditorialReview[],
  reviewId: string,
  reason: string
): EditorialReview[] {
  const cleanReason = reason.trim() || REPORT_REASONS[0];
  return reviews.map((review) =>
    review.id === reviewId
      ? {
          ...review,
          reportedCount: (review.reportedCount ?? 0) + 1,
          reportReason: cleanReason,
        }
      : review
  );
}

export function dismissReviewReport(
  reviews: EditorialReview[],
  reviewId: string,
  curatorName: string
): EditorialReview[] {
  return reviews.map((review) =>
    review.id === reviewId
      ? {
          ...review,
          reportedCount: 0,
          reportReason: undefined,
          curatedBy: curatorName,
        }
      : review
  );
}
