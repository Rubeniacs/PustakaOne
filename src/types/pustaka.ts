export type UserRole = 'peminjam' | 'pustakawan';
export type ActiveTab =
  | 'beranda'
  | 'pinjaman'
  | 'komunitas'
  | 'ulasan'
  | 'pustakawan'
  | 'koleksi'
  | 'dampak'
  | 'profil';
export type ProfileSubTab = 'identitas' | 'mutasi';
export type LoanSubTab = 'aktif' | 'menunggu' | 'riwayat';
export type HostSubTab = 'permintaan' | 'dipinjam';
export type StudioTab = 'controls' | 'research' | 'prompt';

export type BookCategory =
  | 'Semua'
  | 'Teknologi'
  | 'Ekonomi'
  | 'Bisnis'
  | 'Filsafat'
  | 'Sejarah & Politik'
  | 'Fiksi'
  | 'Pengembangan Diri';

export interface Book {
  id: number;
  ownerId?: string | null;
  ownerBookId: number | null;
  available: boolean;
  title: string;
  author: string;
  isbn?: string;
  category: Exclude<BookCategory, 'Semua'>;
  condition: string;
  owner: string;
  initials: string;
  jurusan: string;
  lastActive: string;
  meetup: string;
  deposit: number;
  duration: number;
  borrowCount: number;
  coverBg: string;
  coverAccent: string;
}

export type LoanStatus = 'active' | 'late' | 'pending' | 'approved' | 'return_pending';

export type BookAccessTier = 'standar' | 'langka';
export type UserReputationTier = 'baru' | 'kontributor' | 'pustakawan_aktif';

export interface HandoverPhotoItem {
  previewUrl: string | null;
  capturedAt: string;
  source: 'camera' | 'upload';
  detectedLabel?: string;
  verifiedConfidence?: number;
}

export interface HandoverPhotoProof {
  frontCover: HandoverPhotoItem | null;
  pageEdges: HandoverPhotoItem | null;
}

export interface LocationVerificationProof {
  zoneLabel: string;
  distanceMeters: number;
  verifiedAt: string;
  source: 'gps' | 'indoor_confirm';
  accuracyMeters?: number;
}

export interface Loan {
  id: number;
  title: string;
  author: string;
  owner: string;
  jurusan: string;
  pickup: string;
  handoverMode?: 'meetup' | 'dropoff';
  timeSlot?: string;
  checkInStatus?: 'scheduled' | 'otw' | 'arrived' | 'dropped_off';
  handoverCode: string;
  handoverPhotos?: HandoverPhotoProof;
  returnPhotos?: HandoverPhotoProof;
  pickupLocationProof?: LocationVerificationProof;
  returnLocationProof?: LocationVerificationProof;
  status: LoanStatus;
  requestedAt?: string;
  daysLeft: number;
  totalDays: number;
  dueDateLabel: string;
  extended: boolean;
  depositLocked: number;
  lateDays: number;
  penalty: number;
  coverBg: string;
  coverAccent: string;
}

export interface LoanHistoryItem {
  id: number;
  title: string;
  author: string;
  owner: string;
  jurusan: string;
  returnedDate: string;
  depositLocked: number;
  penalty: number;
  refunded: number;
  returnPhotos?: HandoverPhotoProof;
  coverBg: string;
  coverAccent: string;
}

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface BorrowRequest {
  id: number;
  linkedLoanId?: number;
  handoverCode?: string;
  borrower: string;
  initials: string;
  jurusan: string;
  trustText: string;
  bookTitle: string;
  bookAuthor: string;
  duration: number;
  meetup: string;
  handoverMode?: 'meetup' | 'dropoff';
  timeSlot?: string;
  deposit: number;
  status: RequestStatus;
  coverBg: string;
  coverAccent: string;
}

export interface ReturnDisputeRecord {
  status: 'mediation' | 'settled_claim';
  reason: string;
  note: string;
  claimAmount: number;
  heldAmount: number;
  reportedAt: string;
  returnPhotos?: HandoverPhotoProof;
}

export interface LentBook {
  id: number;
  linkedLoanId?: number;
  bookTitle: string;
  bookAuthor: string;
  borrower: string;
  initials: string;
  jurusan: string;
  daysLeft: number;
  lateDays: number;
  dueLabel: string;
  pickupCode: string;
  deposit: number;
  meetup: string;
  handoverMode?: 'meetup' | 'dropoff';
  timeSlot?: string;
  handoverPhotos?: HandoverPhotoProof;
  pickupLocationProof?: LocationVerificationProof;
  returnSubmitted?: boolean;
  borrowerReturnPhotos?: HandoverPhotoProof;
  returnLocationProof?: LocationVerificationProof;
  dispute?: ReturnDisputeRecord;
  coverBg: string;
  coverAccent: string;
}

export interface LedgerItem {
  id: number;
  title: string;
  time: string;
  amount: number;
  kind: 'in' | 'penalty' | 'lock';
}

export type HostPayoutProvider = 'DANA' | 'GoPay' | 'OVO' | 'Bank';

export interface HostPayoutInfo {
  provider: HostPayoutProvider;
  accountNumber: string;
  defaultMeetup: string;
  allowDropPoint: boolean;
}

export interface UserProfile {
  fullName: string;
  initials: string;
  angkatan: string;
  jurusan: string;
  address: string;
  campusEmail: string;
  personalEmail: string;
  verifiedCampus: boolean;
  hostVerified?: boolean;
  payoutInfo?: HostPayoutInfo;
}

export type CommunityPostType = 'cerita' | 'request';

export interface CommunityPost {
  id: number;
  type: CommunityPostType;
  authorName: string;
  authorInitials: string;
  authorJurusan: string;
  timeAgo: string;
  content: string;
  bookTitle: string;
  bookAuthor: string;
  linkedBookId?: number;
  likesCount: number;
  likedByMe?: boolean;
  fulfilledBy?: string;
  fulfilledBookId?: number;
}

export type EditorialSection =
  | 'semua'
  | 'pilihan'
  | 'bedah'
  | 'santai'
  | 'pembaca'
  | 'tersimpan';

export type ReviewModerationStatus =
  | 'published'
  | 'pending_curation'
  | 'hidden'
  | 'rejected';

export interface EditorialReview {
  id: string;
  section: Exclude<EditorialSection, 'semua' | 'tersimpan'>;
  kicker: string;
  title: string;
  dek: string;
  authorName: string;
  authorRole: string;
  readMinutes: number;
  publishedLabel: string;
  heroImage: string;
  imageCaption: string;
  pullQuote: string;
  paragraphs: string[];
  takeaways: string[];
  linkedBookTitles: string[];
  coverBg: string;
  coverAccent: string;
  featured?: boolean;
  isReaderSubmission?: boolean;
  status?: ReviewModerationStatus;
  reportedCount?: number;
  reportReason?: string;
  curatorNote?: string;
  curatedBy?: string;
}


