import type {
  Book,
  BorrowRequest,
  CommunityPost,
  CommunityPostType,
  EditorialReview,
  EditorialSection,
  LedgerItem,
  LentBook,
} from '../types/pustaka';
import { normalizeBookTitle } from './catalogCopies';
import { calculatePenaltyDistribution } from './communityRules';
import { computeHostProtectedEscrow, DAILY_LATE_PENALTY } from './escrow';
import { isReviewPublished } from './reviewCuration';

export const AVERAGE_BOOK_RETAIL_VALUE = 120000;

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 701,
    type: 'request',
    authorName: 'Aulia Rahmawati',
    authorInitials: 'AR',
    authorJurusan: 'Ilmu Ekonomi · 2023',
    timeAgo: '18 mnt lalu',
    content:
      'Lagi nyari buku ini buat bahan diskusi kelas minggu depan. Kalau ada yang punya nganggur di kos, boleh banget taruh di katalog ya!',
    bookTitle: 'Filosofi Teras',
    bookAuthor: 'Henry Manampiring',
    likesCount: 6,
    likedByMe: false,
  },
  {
    id: 702,
    type: 'cerita',
    authorName: 'Dimas Prasetyo',
    authorInitials: 'DP',
    authorJurusan: 'Teknik Informatika · 2022',
    timeAgo: '1 jam lalu',
    content:
      'Baru selesai baca buku ini pinjam dari katalog. Penjelasannya bikin paham kenapa sistem aplikasi besar bisa tetap jalan walau ada server yang mati. Wajib baca buat anak IT!',
    bookTitle: 'Designing Data-Intensive Apps',
    bookAuthor: 'Martin Kleppmann',
    linkedBookId: 2,
    likesCount: 14,
    likedByMe: false,
  },
  {
    id: 703,
    type: 'request',
    authorName: 'Nadia Safitri',
    authorInitials: 'NS',
    authorJurusan: 'Sastra & Sejarah · 2024',
    timeAgo: '3 jam lalu',
    content:
      'Ada yang punya novel sejarah ini? Pengin baca santai pas akhir pekan di Indralaya, siap jaga rapi & balikin tepat waktu.',
    bookTitle: 'Bumi Manusia',
    bookAuthor: 'Pramoedya Ananta Toer',
    likesCount: 9,
    likedByMe: false,
  },
  {
    id: 704,
    type: 'cerita',
    authorName: 'Raka Pratama',
    authorInitials: 'RP',
    authorJurusan: 'Sistem Informasi · 2022',
    timeAgo: '5 jam lalu',
    content:
      'Baru taruh Atomic Habits di katalog biar teman-teman yang lagi mau benahin jadwal belajar bisa pinjam gratis. Serah-terimanya bisa di Perpustakaan Pusat ya.',
    bookTitle: 'Atomic Habits',
    bookAuthor: 'James Clear',
    linkedBookId: 3,
    likesCount: 11,
    likedByMe: false,
  },
  {
    id: 705,
    type: 'request',
    authorName: 'Fajar Nugroho',
    authorInitials: 'FN',
    authorJurusan: 'Teknik Sipil · 2026',
    timeAgo: 'Kemarin',
    content:
      'Cari buku pengantar cara berpikir logis biar nggak gampang ketipu argumen di internet. Kalau ada yang punya, kabarin lewat katalog ya!',
    bookTitle: 'Madilog',
    bookAuthor: 'Tan Malaka',
    likesCount: 4,
    likedByMe: false,
  },
];

export const EDITORIAL_REVIEWS: EditorialReview[] = [
  {
    id: 'cover-sapiens',
    section: 'bedah',
    kicker: 'Ulasan Utama · Sejarah & Gagasan',
    title: 'Kenapa "Sapiens" Masih Seru Dibahas di Tongkrongan Kampus?',
    dek: 'Dari cerita api unggun sampai uang kertas di dompet kita: bagaimana Yuval Noah Harari merangkum sejarah manusia dengan bahasa yang enak diikuti.',
    authorName: 'Nadia Safitri',
    authorRole: 'Kontributor Klub Baca Unsri',
    readMinutes: 4,
    publishedLabel: 'Edisi Pekan Ini',
    heroImage: '/src/assets/images/nyt_editorial_sapiens_1796077028067.jpg',
    imageCaption: 'Ilustrasi Redaksi · Koleksi bacaan sejarah populer kampus',
    pullQuote:
      'Uang, negara, dan aturan kampus sebenarnya sama-sama bekerja karena jutaan orang sepakat memercayainya.',
    paragraphs: [
      'Banyak buku sejarah terasa berat di bab pertama, tapi Sapiens justru kebalikannya. Harari mengajak kita melihat hal-hal yang kita anggap wajar sehari-hari—seperti gelar kuliah, uang di rekening, dan batas negara—sebagai "cerita bersama" yang bikin manusia bisa kerja sama dalam jumlah besar.',
      'Buat mahasiswa yang sering kewalahan membaca teori panjang, buku ini cocok jadi pintu masuk. Setiap babnya singkat, penuh contoh dekat, dan bikin kita mikir ulang soal kenapa dunia modern berbentuk seperti sekarang.',
      'Memang tidak semua argumennya perlu ditelan mentah-mentah, dan di situlah serunya: buku ini paling pas dipinjam bergantian lalu didiskusikan bareng teman lintas jurusan di kantin atau perpustakaan.',
    ],
    takeaways: [
      'Enak dibaca lintas jurusan tanpa perlu latar belakang sejarah.',
      'Cocok jadi bahan obrolan kritis soal uang, teknologi, dan kebahagiaan.',
      'Tersedia gratis di katalog PustakaOne—tinggal kunci deposit escrow sementara.',
    ],
    linkedBookTitles: ['Sapiens', 'Nexus'],
    coverBg: '#143D2F',
    coverAccent: '#D4A373',
    featured: true,
  },
  {
    id: 'guide-ai-tanpa-pusing',
    section: 'pilihan',
    kicker: 'Pilihan Editor · Teknologi',
    title: '3 Buku Buat Paham AI Tanpa Harus Jago Coding',
    dek: 'Bingung membedakan mana kabar AI yang nyata dan mana yang cuma sensasi? Tiga buku di katalog kampus ini menjelaskannya dengan jernih.',
    authorName: 'Dimas Prasetyo',
    authorRole: 'Teknik Informatika · 2022',
    readMinutes: 3,
    publishedLabel: '2 hari lalu',
    heroImage: '/src/assets/images/nyt_editorial_ai_1796077027695.jpg',
    imageCaption: 'Ilustrasi Redaksi · Catatan literasi teknologi & kecerdasan buatan',
    pullQuote:
      'AI paling berguna bukan saat menggantikan pikiran kita, melainkan saat diajak bertukar ide seperti rekan belajar.',
    paragraphs: [
      'Hampir setiap minggu muncul berita baru soal kecerdasan buatan yang bikin sebagian orang antusias dan sebagian lain cemas. Masalahnya, sedikit sekali penjelasan yang tenang dan membumi.',
      'Kalau kamu ingin panduan praktis cara memakai AI untuk belajar dan menulis, mulai dari Co-Intelligence karya Ethan Mollick. Bahasanya santai dan langsung ke contoh nyata.',
      'Setelah itu, lanjutkan ke Artificial Intelligence: A Guide for Thinking Humans oleh Melanie Mitchell untuk tahu batas-batas AI saat ini, lalu tutup dengan The Coming Wave bila ingin melihat dampak sosial dan aturannya ke depan.',
    ],
    takeaways: [
      'Urutan baca: Co-Intelligence → Guide for Thinking Humans → The Coming Wave.',
      'Semua memakai contoh sehari-hari, bukan rumus rumit.',
      'Ketiga bukunya sudah ada di rak komunitas dan bisa dipinjam Rp 0.',
    ],
    linkedBookTitles: [
      'Co-Intelligence',
      'Artificial Intelligence: A Guide for Thinking Humans',
      'The Coming Wave',
    ],
    coverBg: '#1E293B',
    coverAccent: '#94A3B8',
  },
  {
    id: 'bedah-negara-maju',
    section: 'bedah',
    kicker: 'Bedah Buku · Ekonomi & Sosial',
    title: 'Kenapa Ada Negara Cepat Maju dan Ada yang Jalan di Tempat?',
    dek: 'Membaca ulang Why Nations Fail dan The Wealth of Nations untuk memahami peran aturan main yang adil di sekitar kita.',
    authorName: 'Aulia Rahmawati',
    authorRole: 'Ilmu Ekonomi · 2023',
    readMinutes: 5,
    publishedLabel: '4 hari lalu',
    heroImage: '/src/assets/images/nyt_editorial_economy_1796077028435.jpg',
    imageCaption: 'Ilustrasi Redaksi · Arsip bacaan ekonomi politik dan pembangunan',
    pullQuote:
      'Bukan sekadar kekayaan alam atau cuaca, tetapi aturan main yang membuka peluang bagi banyak oranglah yang menentukan kemajuan.',
    paragraphs: [
      'Pertanyaan soal kenapa dua daerah yang bersebelahan bisa punya nasib ekonomi berbeda jauh selalu menarik dibahas. Daron Acemoglu dan James Robinson menjawabnya lewat puluhan cerita nyata dari berbagai belahan dunia di Why Nations Fail.',
      'Intinya sederhana: ketika aturan main hanya menguntungkan segelintir orang, inovasi macet. Sebaliknya, ketika kesempatan dan perlindungan hak dibuka luas, kreativitas warga tumbuh sendiri.',
      'Menariknya, prinsip "aturan main yang adil dan saling percaya" ini juga sama persis dengan semangat komunitas berbagi buku di kampus: semakin transparan aturannya, semakin banyak orang berani berbagi.',
    ],
    takeaways: [
      'Penuh studi kasus nyata lintas benua yang mudah dicerna.',
      'Pas disandingkan dengan Poor Economics untuk melihat solusi masalah sehari-hari.',
    ],
    linkedBookTitles: ['Why Nations Fail', 'Poor Economics', 'The Wealth of Nations'],
    coverBg: '#3D2B1F',
    coverAccent: '#E6CCB2',
  },
  {
    id: 'bacaan-santai-sore',
    section: 'santai',
    kicker: 'Bacaan Santai · Pengembangan Diri',
    title: 'Lelah Tugas Kuliah? Dua Buku Ringan Buat Benahi Kebiasaan & Uang Saku',
    dek: 'Bukan ceramah motivasi klise—Atomic Habits dan The Psychology of Money kasih langkah kecil yang bisa langsung dicoba dari kamar kos.',
    authorName: 'Raka Pratama',
    authorRole: 'Sistem Informasi · 2022',
    readMinutes: 3,
    publishedLabel: 'Pekan lalu',
    heroImage: '/src/assets/images/nyt_editorial_habits_1796077028970.jpg',
    imageCaption: 'Ilustrasi Redaksi · Bacaan ringan sore hari di sela kuliah',
    pullQuote:
      'Kebiasaan baik jarang lahir dari tekad besar sekali jadi, tapi dari langkah 2 menit yang diulang setiap hari.',
    paragraphs: [
      'Di tengah tumpukan tugas dan jadwal organisasi, buku tebal kadang bikin ciut duluan. Atomic Habits membantu kita memecah target besar jadi perubahan kecil yang terasa ringan.',
      'Sementara itu, The Psychology of Money mengingatkan bahwa mengatur uang bulanan bukan soal pintar hitung-hitungan, melainkan soal menahan ego dan punya ruang napas saat kondisi darurat.',
      'Keduanya bisa selesai dibaca dalam satu pekan peminjaman tanpa terasa seperti sedang membaca buku teks kuliah.',
    ],
    takeaways: [
      'Sangat ramah buat yang baru mulai membiasakan diri baca buku lagi.',
      'Babnya pendek-pendek, enak dibaca 15 menit sebelum tidur.',
    ],
    linkedBookTitles: ['Atomic Habits', 'The Psychology of Money'],
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
];

export function filterEditorialReviews(
  reviews: EditorialReview[],
  section: EditorialSection,
  savedIds: string[]
): EditorialReview[] {
  const published = reviews.filter(isReviewPublished);
  if (section === 'semua') return published;
  if (section === 'tersimpan') {
    const savedSet = new Set(savedIds);
    return published.filter((review) => savedSet.has(review.id));
  }
  return published.filter((review) => review.section === section);
}

export type CommunityFeedFilter = 'semua' | CommunityPostType;

export function filterCommunityPosts(
  posts: CommunityPost[],
  filter: CommunityFeedFilter
): CommunityPost[] {
  if (filter === 'semua') return posts;
  return posts.filter((post) => post.type === filter);
}

export function validateCommunityPostInput(input: {
  type: CommunityPostType;
  bookTitle: string;
  bookAuthor: string;
  content: string;
}): string | null {
  if (input.bookTitle.trim().length < 2) {
    return input.type === 'request'
      ? 'Tulis judul buku yang sedang kamu cari.'
      : 'Tulis judul buku yang ingin kamu ceritakan.';
  }
  if (input.type === 'request' && input.bookAuthor.trim().length < 2) {
    return 'Tambahkan nama penulis supaya teman kampus mudah mengenali bukunya.';
  }
  if (input.content.trim().length < 10) {
    return 'Tulis pesan singkat minimal 10 karakter.';
  }
  return null;
}

export function findCatalogBookByTitle(books: Book[], title: string): Book | null {
  const needle = title.trim().toLowerCase();
  if (!needle) return null;
  return (
    books.find((b) => b.title.trim().toLowerCase() === needle) ??
    books.find((b) => b.title.trim().toLowerCase().includes(needle)) ??
    null
  );
}

export function getTopCampusBooks(books: Book[], limit = 5): Book[] {
  const sorted = [...books]
    .filter((b) => b.available)
    .sort((a, b) => b.borrowCount - a.borrowCount);
  const seen = new Set<string>();
  const unique: Book[] = [];
  for (const book of sorted) {
    const key = normalizeBookTitle(book.title);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(book);
    if (unique.length >= limit) break;
  }
  return unique;
}

export interface HostImpactStats {
  totalBooksOwned: number;
  availableBooksCount: number;
  totalBorrowsHelped: number;
  estimatedCampusSavings: number;
  activeProtectedEscrow: number;
  earnedCompensation80: number;
  openBookRequestsCount: number;
}

export function computeHostImpactStats(params: {
  myCollection: Book[];
  requests: BorrowRequest[];
  lentOut: LentBook[];
  ledger: LedgerItem[];
  communityPosts: CommunityPost[];
}): HostImpactStats {
  const totalBooksOwned = params.myCollection.length;
  const availableBooksCount = params.myCollection.filter((b) => b.available).length;
  const totalBorrowsHelped = params.myCollection.reduce(
    (sum, b) => sum + b.borrowCount,
    0
  );
  const estimatedCampusSavings = totalBorrowsHelped * AVERAGE_BOOK_RETAIL_VALUE;
  const activeProtectedEscrow = computeHostProtectedEscrow(
    params.requests,
    params.lentOut
  );

  const settledCompensation = params.ledger
    .filter((item) => item.kind === 'in' && item.title.includes('Kompensasi Denda 80%'))
    .reduce((sum, item) => sum + item.amount, 0);

  const accruedCompensation = params.lentOut.reduce((sum, item) => {
    if (item.lateDays <= 0) return sum;
    return sum + calculatePenaltyDistribution(item.lateDays * DAILY_LATE_PENALTY).hostShare;
  }, 0);

  const openBookRequestsCount = params.communityPosts.filter(
    (p) => p.type === 'request' && !p.fulfilledBy
  ).length;

  return {
    totalBooksOwned,
    availableBooksCount,
    totalBorrowsHelped,
    estimatedCampusSavings,
    activeProtectedEscrow,
    earnedCompensation80: settledCompensation + accruedCompensation,
    openBookRequestsCount,
  };
}
