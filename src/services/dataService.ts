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

    if (Array.isArray(ledgerRes.data)) {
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
        ownerId: b.owner_id ? String(b.owner_id) : null,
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

    if (Array.isArray(loansRes.data)) {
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
              linkedLoanId: Number(row.id),
              handoverCode: String(row.handover_code),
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
          } else if (
            row.status === 'approved' ||
            row.status === 'active' ||
            row.status === 'late' ||
            row.status === 'return_pending' ||
            row.status === 'mediation'
          ) {
            hostLent.push({
              id: Number(row.id),
              linkedLoanId: Number(row.id),
              bookTitle: String(row.title),
              bookAuthor: String(row.author),
              borrower: String(row.borrower_name),
              initials: String(row.borrower_initials),
              jurusan: String(row.jurusan),
              daysLeft: Number(row.days_left ?? 7),
              lateDays: Number(row.late_days || 0),
              dueLabel:
                row.status === 'approved'
                  ? 'Siap Diambil'
                  : row.status === 'return_pending'
                  ? 'Ajukan Kembali'
                  : Number(row.late_days || 0) > 0
                  ? `Telat ${row.late_days} Hari`
                  : `Sisa ${row.days_left} Hari`,
              pickupCode: String(row.handover_code),
              deposit: Number(row.deposit_locked),
              meetup: String(row.pickup),
              handoverMode: row.handover_mode || 'meetup',
              timeSlot: row.time_slot || undefined,
              handoverPhotos: row.handover_photos || undefined,
              returnSubmitted: row.status === 'return_pending',
              borrowerReturnPhotos: row.return_photos || undefined,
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
): Promise<number | null> {
  if (!userId || !isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('books')
      .insert({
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
      })
      .select('id')
      .single();
    if (error || !data) return null;
    return Number(data.id);
  } catch {
    return null;
  }
}

export async function syncBookAvailabilityToSupabase(
  bookId: number,
  available: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase
      .from('books')
      .update({ available })
      .eq('id', bookId);
    return !error;
  } catch {
    return false;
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

export async function syncTopUpToSupabase(
  amount: number,
  title = 'Top-up Deposit QRIS'
): Promise<number | null> {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase.rpc('topup_wallet_balance', {
      p_amount: amount,
      p_title: title,
    });
    if (error) return null;
    return typeof data === 'number' ? data : null;
  } catch {
    return null;
  }
}

export async function syncBorrowRequestToSupabase(params: {
  bookId: number;
  pickup: string;
  handoverMode: 'meetup' | 'dropoff';
  timeSlot?: string;
  handoverCode: string;
  dueDateLabel: string;
}): Promise<{ ok: boolean; loanId?: number; error?: string }> {
  if (!isSupabaseConfigured() || !supabase) return { ok: false };
  try {
    const { data, error } = await supabase.rpc('submit_borrow_request', {
      p_book_id: params.bookId,
      p_pickup: params.pickup,
      p_handover_mode: params.handoverMode,
      p_time_slot: params.timeSlot ?? null,
      p_handover_code: params.handoverCode,
      p_due_date_label: params.dueDateLabel,
    });
    if (error) return { ok: false, error: error.message };
    const payload = data as { ok?: boolean; loan_id?: number; error?: string } | null;
    if (!payload?.ok) {
      return { ok: false, error: payload?.error || 'Gagal mengajukan pinjaman.' };
    }
    return { ok: true, loanId: payload.loan_id };
  } catch {
    return { ok: false, error: 'Gagal terhubung ke server database.' };
  }
}

export async function syncHostApproveToSupabase(
  loanId: number,
  photos: unknown
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc('host_approve_borrow_request', {
      p_loan_id: loanId,
      p_handover_photos: photos ?? null,
    });
    return !error && Boolean((data as { ok?: boolean } | null)?.ok);
  } catch {
    return false;
  }
}

export async function syncHostRejectToSupabase(loanId: number): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc('host_reject_borrow_request', {
      p_loan_id: loanId,
    });
    return !error && Boolean((data as { ok?: boolean } | null)?.ok);
  } catch {
    return false;
  }
}

export async function syncBorrowerPickupToSupabase(
  loanId: number,
  photos: unknown,
  pickup: string
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc('borrower_confirm_pickup', {
      p_loan_id: loanId,
      p_handover_photos: photos ?? null,
      p_pickup: pickup,
    });
    return !error && Boolean((data as { ok?: boolean } | null)?.ok);
  } catch {
    return false;
  }
}

export async function syncBorrowerReturnToSupabase(
  loanId: number,
  photos: unknown
): Promise<{ ok: boolean; autoSettled?: boolean }> {
  if (!isSupabaseConfigured() || !supabase) return { ok: false };
  try {
    const { data, error } = await supabase.rpc('borrower_submit_return', {
      p_loan_id: loanId,
      p_return_photos: photos ?? null,
    });
    const payload = data as { ok?: boolean; auto_settled?: boolean } | null;
    return { ok: !error && Boolean(payload?.ok), autoSettled: Boolean(payload?.auto_settled) };
  } catch {
    return { ok: false };
  }
}

export async function syncHostCompleteReturnToSupabase(
  loanId: number,
  penalty = 0,
  damageClaim = 0,
  dispute: unknown = null
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc('host_complete_return', {
      p_loan_id: loanId,
      p_penalty: penalty,
      p_damage_claim: damageClaim,
      p_dispute: dispute ?? null,
    });
    return !error && Boolean((data as { ok?: boolean } | null)?.ok);
  } catch {
    return false;
  }
}

export async function syncBorrowerCancelLoanToSupabase(
  loanId: number
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc('borrower_cancel_pending_loan', {
      p_loan_id: loanId,
    });
    return !error && Boolean((data as { ok?: boolean } | null)?.ok);
  } catch {
    return false;
  }
}

export async function syncLoanExtendToSupabase(
  loanId: number,
  daysLeft: number,
  totalDays: number,
  dueDateLabel: string
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase
      .from('loans')
      .update({
        days_left: daysLeft,
        total_days: totalDays,
        due_date_label: dueDateLabel,
        extended: true,
      })
      .eq('id', loanId);
    return !error;
  } catch {
    return false;
  }
}

export async function syncLoanCheckInToSupabase(
  loanId: number,
  checkInStatus: 'scheduled' | 'otw' | 'arrived' | 'dropped_off',
  pickup: string,
  handoverMode: 'meetup' | 'dropoff',
  timeSlot?: string
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase
      .from('loans')
      .update({
        check_in_status: checkInStatus,
        pickup,
        handover_mode: handoverMode,
        time_slot: timeSlot ?? null,
      })
      .eq('id', loanId);
    return !error;
  } catch {
    return false;
  }
}

export async function syncLoanRescheduleToSupabase(
  loanId: number,
  pickup: string,
  handoverMode: 'meetup' | 'dropoff',
  timeSlot?: string
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase
      .from('loans')
      .update({
        pickup,
        handover_mode: handoverMode,
        time_slot: timeSlot ?? null,
      })
      .eq('id', loanId);
    return !error;
  } catch {
    return false;
  }
}

export async function syncHostStartMediationToSupabase(
  loanId: number,
  dispute: unknown
): Promise<boolean> {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase.rpc('host_start_mediation', {
      p_loan_id: loanId,
      p_dispute: dispute,
    });
    return !error && Boolean((data as { ok?: boolean } | null)?.ok);
  } catch {
    return false;
  }
}

export async function syncCommunityPostLikeToSupabase(
  userId: string | null,
  postId: number,
  liked: boolean,
  likesCount: number
): Promise<void> {
  if (!userId || !isSupabaseConfigured() || !supabase) return;
  try {
    if (liked) {
      await supabase
        .from('community_post_likes')
        .upsert({ post_id: postId, user_id: userId }, { onConflict: 'post_id,user_id' });
    } else {
      await supabase
        .from('community_post_likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId);
    }
    await supabase
      .from('community_posts')
      .update({ likes_count: likesCount })
      .eq('id', postId);
  } catch {
    // Non-fatal
  }
}

export async function syncCommunityPostFulfilledToSupabase(
  postId: number,
  fulfilledBy: string,
  fulfilledBookId: number | null
): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;
  try {
    await supabase
      .from('community_posts')
      .update({
        fulfilled_by: fulfilledBy,
        fulfilled_book_id: fulfilledBookId,
      })
      .eq('id', postId);
  } catch {
    // Non-fatal
  }
}

/**
 * Subscribes to live PostgreSQL Realtime changes across core PustakaOne tables
 * so actions by User A appear automatically on User B's device.
 */
export function subscribeToLiveSupabaseChanges(
  userId: string,
  onChange: () => void
): () => void {
  if (!isSupabaseConfigured() || !supabase || !userId) {
    return () => {};
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  const triggerDebounced = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      onChange();
    }, 350);
  };

  const channel = supabase
    .channel(`pustakaone-live-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'books' },
      triggerDebounced
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'loans' },
      triggerDebounced
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'community_posts' },
      triggerDebounced
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'editorial_reviews' },
      triggerDebounced
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'wallets', filter: `user_id=eq.${userId}` },
      triggerDebounced
    )
    .subscribe();

  return () => {
    if (timer) clearTimeout(timer);
    void supabase?.removeChannel(channel);
  };
}
