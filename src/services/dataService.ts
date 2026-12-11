import {
  INITIAL_BOOKS,
  INITIAL_LEDGER,
  INITIAL_LENT_OUT,
  INITIAL_LOAN_HISTORY,
  INITIAL_LOANS,
  INITIAL_PROFILE,
  INITIAL_REQUESTS,
} from '../data/seedData';
import type {
  Book,
  BorrowRequest,
  CommunityPost,
  EditorialReview,
  LedgerItem,
  LentBook,
  Loan,
  LoanHistoryItem,
  UserProfile,
} from '../types/pustaka';
import { normalizeBookTitle } from '../utils/catalogCopies';
import { EDITORIAL_REVIEWS, INITIAL_COMMUNITY_POSTS } from '../utils/communityFeed';
import { INITIAL_PENDING_REVIEWS } from '../utils/reviewCuration';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_STORE_KEY = 'pustakaone_app_state_v1';

export interface PersistedAppState {
  balance: number;
  books: Book[];
  loans: Loan[];
  loanHistory: LoanHistoryItem[];
  requests: BorrowRequest[];
  lentOut: LentBook[];
  ledger: LedgerItem[];
  profile: UserProfile;
  communityPosts: CommunityPost[];
  editorialReviews: EditorialReview[];
}

export function getDefaultAppState(): PersistedAppState {
  return {
    balance: 120000,
    books: INITIAL_BOOKS,
    loans: INITIAL_LOANS,
    loanHistory: INITIAL_LOAN_HISTORY,
    requests: INITIAL_REQUESTS,
    lentOut: INITIAL_LENT_OUT,
    ledger: INITIAL_LEDGER,
    profile: INITIAL_PROFILE,
    communityPosts: INITIAL_COMMUNITY_POSTS,
    editorialReviews: [...EDITORIAL_REVIEWS, ...INITIAL_PENDING_REVIEWS],
  };
}

export function loadLocalPersistedState(): PersistedAppState {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return getDefaultAppState();
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const defaults = getDefaultAppState();
    return {
      balance: typeof parsed.balance === 'number' ? parsed.balance : defaults.balance,
      books: Array.isArray(parsed.books) && parsed.books.length > 0 ? parsed.books : defaults.books,
      loans: Array.isArray(parsed.loans) ? parsed.loans : defaults.loans,
      loanHistory: Array.isArray(parsed.loanHistory) ? parsed.loanHistory : defaults.loanHistory,
      requests: Array.isArray(parsed.requests) ? parsed.requests : defaults.requests,
      lentOut: Array.isArray(parsed.lentOut) ? parsed.lentOut : defaults.lentOut,
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : defaults.ledger,
      profile: parsed.profile ? { ...defaults.profile, ...parsed.profile } : defaults.profile,
      communityPosts: Array.isArray(parsed.communityPosts)
        ? parsed.communityPosts
        : defaults.communityPosts,
      editorialReviews: Array.isArray(parsed.editorialReviews)
        ? parsed.editorialReviews
        : defaults.editorialReviews,
    };
  } catch {
    return getDefaultAppState();
  }
}

export function saveLocalPersistedState(state: PersistedAppState): void {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads live PostgreSQL data from Supabase for an authenticated user.
 */
export async function fetchSupabaseAppState(
  userId: string
): Promise<Partial<PersistedAppState> | null> {
  if (!isSupabaseConfigured() || !supabase) return null;

  try {
    const [walletRes, ledgerRes, booksRes, loansRes, postsRes, reviewsRes] =
      await Promise.all([
        supabase
          .from('wallets')
          .select('active_balance')
          .eq('user_id', userId)
          .maybeSingle<{ active_balance: number }>(),
        supabase
          .from('wallet_ledger')
          .select('id, title, amount, kind, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('books')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('loans')
          .select('*')
          .or(`borrower_id.eq.${userId},host_id.eq.${userId}`)
          .order('created_at', { ascending: false }),
        supabase
          .from('community_posts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('editorial_reviews')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(60),
      ]);

    const result: Partial<PersistedAppState> = {};

    if (walletRes.data && typeof walletRes.data.active_balance === 'number') {
      result.balance = walletRes.data.active_balance;
    }

    if (ledgerRes.data && ledgerRes.data.length > 0) {
      result.ledger = ledgerRes.data.map((row) => ({
        id: Number(row.id),
        title: String(row.title),
        time: new Date(String(row.created_at)).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
        }),
        amount: Number(row.amount),
        kind: row.kind as LedgerItem['kind'],
      }));
    }

    if (booksRes.data && booksRes.data.length > 0) {
      result.books = booksRes.data.map((b) => ({
        id: Number(b.id),
        ownerBookId: b.owner_book_id ? Number(b.owner_book_id) : null,
        available: Boolean(b.available),
        title: String(b.title),
        author: String(b.author),
        isbn: b.isbn ? String(b.isbn) : undefined,
        category: b.category as Book['category'],
        condition: String(b.condition),
        owner: String(b.owner_name),
        initials: String(b.owner_initials),
        jurusan: String(b.jurusan),
        lastActive: String(b.last_active || 'Aktif'),
        meetup: String(b.meetup),
        deposit: Number(b.deposit),
        duration: Number(b.duration || 7),
        borrowCount: Number(b.borrow_count || 0),
        coverBg: String(b.cover_bg || '#1B3B36'),
        coverAccent: String(b.cover_accent || '#D4A373'),
      }));
    }

    if (loansRes.data && loansRes.data.length > 0) {
      const activeLoans: Loan[] = [];
      const historyItems: LoanHistoryItem[] = [];
      const hostRequests: BorrowRequest[] = [];
      const hostLent: LentBook[] = [];

      for (const row of loansRes.data) {
        if (row.borrower_id === userId) {
          if (row.status === 'returned') {
            historyItems.push({
              id: Number(row.id),
              title: String(row.title),
              author: String(row.author),
              owner: String(row.owner_name),
              jurusan: String(row.jurusan),
              returnedDate: row.returned_at
                ? new Date(String(row.returned_at)).toLocaleDateString('id-ID')
                : 'Selesai',
              depositLocked: Number(row.deposit_locked),
              penalty: Number(row.penalty || 0),
              refunded: Number(row.refunded || 0),
              returnPhotos: row.return_photos || undefined,
              coverBg: String(row.cover_bg || '#1B3B36'),
              coverAccent: String(row.cover_accent || '#D4A373'),
            });
          } else if (row.status !== 'cancelled' && row.status !== 'rejected') {
            activeLoans.push({
              id: Number(row.id),
              title: String(row.title),
              author: String(row.author),
              owner: String(row.owner_name),
              jurusan: String(row.jurusan),
              pickup: String(row.pickup),
              handoverMode: row.handover_mode || 'meetup',
              timeSlot: row.time_slot || undefined,
              checkInStatus: row.check_in_status || 'scheduled',
              handoverCode: String(row.handover_code),
              handoverPhotos: row.handover_photos || undefined,
              returnPhotos: row.return_photos || undefined,
              status:
                row.status === 'late'
                  ? 'late'
                  : row.status === 'pending'
                  ? 'pending'
                  : row.status === 'approved'
                  ? 'approved'
                  : row.status === 'return_pending'
                  ? 'return_pending'
                  : 'active',
              requestedAt: row.requested_at || undefined,
              daysLeft: Number(row.days_left ?? 7),
              totalDays: Number(row.total_days ?? 7),
              dueDateLabel: String(row.due_date_label || ''),
              extended: Boolean(row.extended),
              depositLocked: Number(row.deposit_locked),
              lateDays: Number(row.late_days || 0),
              penalty: Number(row.penalty || 0),
              coverBg: String(row.cover_bg || '#1B3B36'),
              coverAccent: String(row.cover_accent || '#D4A373'),
            });
          }
        }

        if (row.host_id === userId) {
          if (row.status === 'pending' || row.status === 'rejected') {
            hostRequests.push({
              id: Number(row.id),
              borrower: String(row.borrower_name),
              initials: String(row.borrower_initials),
              jurusan: String(row.jurusan),
              trustText: 'Mahasiswa Unsri Terverifikasi',
              bookTitle: String(row.title),
              bookAuthor: String(row.author),
              duration: Number(row.total_days ?? 7),
              meetup: String(row.pickup),
              handoverMode: row.handover_mode || 'meetup',
              timeSlot: row.time_slot || undefined,
              deposit: Number(row.deposit_locked),
              status: row.status === 'rejected' ? 'rejected' : 'pending',
              coverBg: String(row.cover_bg || '#1B3B36'),
              coverAccent: String(row.cover_accent || '#D4A373'),
            });
          } else if (row.status === 'active' || row.status === 'late' || row.status === 'mediation') {
            hostLent.push({
              id: Number(row.id),
              bookTitle: String(row.title),
              bookAuthor: String(row.author),
              borrower: String(row.borrower_name),
              initials: String(row.borrower_initials),
              jurusan: String(row.jurusan),
              daysLeft: Number(row.days_left ?? 7),
              lateDays: Number(row.late_days || 0),
              dueLabel:
                Number(row.late_days || 0) > 0
                  ? `Telat ${row.late_days} Hari`
                  : `Sisa ${row.days_left} Hari`,
              pickupCode: String(row.handover_code),
              deposit: Number(row.deposit_locked),
              meetup: String(row.pickup),
              handoverMode: row.handover_mode || 'meetup',
              timeSlot: row.time_slot || undefined,
              handoverPhotos: row.handover_photos || undefined,
              dispute: row.dispute || undefined,
              coverBg: String(row.cover_bg || '#1B3B36'),
              coverAccent: String(row.cover_accent || '#D4A373'),
            });
          }
        }
      }

      result.loans = activeLoans;
      result.loanHistory = historyItems;
      result.requests = hostRequests;
      result.lentOut = hostLent;
    }

    if (postsRes.data && postsRes.data.length > 0) {
      result.communityPosts = postsRes.data.map((p) => ({
        id: Number(p.id),
        type: p.type as CommunityPost['type'],
        authorName: String(p.author_name),
        authorInitials: String(p.author_initials),
        authorJurusan: String(p.author_jurusan),
        timeAgo: 'Baru saja',
        content: String(p.content),
        bookTitle: String(p.book_title),
        bookAuthor: String(p.book_author),
        linkedBookId: p.linked_book_id ? Number(p.linked_book_id) : undefined,
        likesCount: Number(p.likes_count || 0),
        fulfilledBy: p.fulfilled_by ? String(p.fulfilled_by) : undefined,
        fulfilledBookId: p.fulfilled_book_id ? Number(p.fulfilled_book_id) : undefined,
      }));
    }

    if (reviewsRes.data && reviewsRes.data.length > 0) {
      result.editorialReviews = reviewsRes.data.map((r) => ({
        id: String(r.id),
        section: r.section as EditorialReview['section'],
        kicker: String(r.kicker),
        title: String(r.title),
        dek: String(r.dek),
        authorName: String(r.author_name),
        authorRole: String(r.author_role),
        readMinutes: Number(r.read_minutes || 4),
        publishedLabel: String(r.published_label || 'Hari ini'),
        heroImage: String(r.hero_image || ''),
        imageCaption: String(r.image_caption || ''),
        pullQuote: String(r.pull_quote || ''),
        paragraphs: Array.isArray(r.paragraphs) ? (r.paragraphs as string[]) : [],
        takeaways: Array.isArray(r.takeaways) ? (r.takeaways as string[]) : [],
        linkedBookTitles: Array.isArray(r.linked_book_titles)
          ? (r.linked_book_titles as string[])
          : [],
        coverBg: String(r.cover_bg || '#1B3B36'),
        coverAccent: String(r.cover_accent || '#D4A373'),
        featured: Boolean(r.featured),
        isReaderSubmission: Boolean(r.is_reader_submission),
        status: r.status as EditorialReview['status'],
        reportedCount: Number(r.reported_count || 0),
        reportReason: r.report_reason ? String(r.report_reason) : undefined,
        curatorNote: r.curator_note ? String(r.curator_note) : undefined,
        curatedBy: r.curated_by ? String(r.curated_by) : undefined,
      }));
    }

    return result;
  } catch (err) {
    console.warn('[PustakaOne DB] Failed to fetch Supabase state:', err);
    return null;
  }
}

export async function syncDeviceFcmToken(
  userId: string | null,
  token: string
): Promise<void> {
  if (!userId || !isSupabaseConfigured() || !supabase) return;
  try {
    await supabase.from('user_devices').upsert(
      {
        user_id: userId,
        fcm_token: token,
        platform: 'android',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'fcm_token' }
    );
  } catch {
    // Non-fatal
  }
}

export async function syncBookInsertToSupabase(
  userId: string | null,
  book: Book
): Promise<void> {
  if (!userId || !isSupabaseConfigured() || !supabase) return;
  try {
    await supabase.from('books').insert({
      owner_id: userId,
      available: book.available,
      title: book.title,
      normalized_title: normalizeBookTitle(book.title),
      author: book.author,
      isbn: book.isbn || null,
      category: book.category,
      condition: book.condition,
      owner_name: book.owner,
      owner_initials: book.initials,
      jurusan: book.jurusan,
      last_active: book.lastActive,
      meetup: book.meetup,
      deposit: book.deposit,
      duration: book.duration,
      borrow_count: book.borrowCount,
      cover_bg: book.coverBg,
      cover_accent: book.coverAccent,
    });
  } catch {
    // Non-fatal sync
  }
}

export async function syncProfileToSupabase(
  userId: string | null,
  profile: UserProfile
): Promise<void> {
  if (!userId || !isSupabaseConfigured() || !supabase) return;
  try {
    await supabase
      .from('profiles')
      .update({
        full_name: profile.fullName,
        initials: profile.initials,
        angkatan: profile.angkatan,
        jurusan: profile.jurusan,
        address: profile.address,
        personal_email: profile.personalEmail,
        host_verified: Boolean(profile.hostVerified),
        payout_provider: profile.payoutInfo?.provider ?? null,
        payout_account: profile.payoutInfo?.accountNumber ?? null,
        default_meetup: profile.payoutInfo?.defaultMeetup ?? null,
        allow_drop_point: profile.payoutInfo?.allowDropPoint ?? true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
  } catch {
    // Non-fatal
  }
}

export async function syncCommunityPostToSupabase(
  userId: string | null,
  post: CommunityPost
): Promise<void> {
  if (!userId || !isSupabaseConfigured() || !supabase) return;
  try {
    await supabase.from('community_posts').insert({
      type: post.type,
      author_id: userId,
      author_name: post.authorName,
      author_initials: post.authorInitials,
      author_jurusan: post.authorJurusan,
      content: post.content,
      book_title: post.bookTitle,
      book_author: post.bookAuthor,
      linked_book_id: post.linkedBookId ?? null,
      likes_count: post.likesCount,
    });
  } catch {
    // Non-fatal
  }
}

export async function syncReviewToSupabase(
  userId: string | null,
  review: EditorialReview
): Promise<void> {
  if (!userId || !isSupabaseConfigured() || !supabase) return;
  try {
    await supabase.from('editorial_reviews').upsert({
      id: review.id,
      section: review.section,
      kicker: review.kicker,
      title: review.title,
      dek: review.dek,
      author_id: userId,
      author_name: review.authorName,
      author_role: review.authorRole,
      read_minutes: review.readMinutes,
      published_label: review.publishedLabel,
      hero_image: review.heroImage,
      image_caption: review.imageCaption,
      pull_quote: review.pullQuote,
      paragraphs: review.paragraphs,
      takeaways: review.takeaways,
      linked_book_titles: review.linkedBookTitles,
      cover_bg: review.coverBg,
      cover_accent: review.coverAccent,
      featured: Boolean(review.featured),
      is_reader_submission: Boolean(review.isReaderSubmission),
      status: review.status || 'published',
      reported_count: review.reportedCount || 0,
      report_reason: review.reportReason ?? null,
      curator_note: review.curatorNote ?? null,
      curated_by: review.curatedBy ?? null,
    });
  } catch {
    // Non-fatal
  }
}

export async function uploadProofPhotoToSupabase(
  userId: string | null,
  folder: 'ktm' | 'handover' | 'books',
  dataUrl: string
): Promise<string | null> {
  if (!userId || !isSupabaseConfigured() || !supabase) return null;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const path = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('pustaka-private')
      .upload(path, blob, { contentType: blob.type || 'image/jpeg' });
    if (error) return null;
    return path;
  } catch {
    return null;
  }
}
