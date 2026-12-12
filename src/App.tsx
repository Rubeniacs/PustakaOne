import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  HeartHandshake,
  Library,
  Loader2,
  MessageSquareText,
  Newspaper,
  Package,
  Plus,
  User,
} from 'lucide-react';
import { ApolloEmblem } from './components/ApolloEmblem';
import { AuthScreen } from './components/auth/AuthScreen';
import { EscrowExplainerScreen } from './components/onboarding/EscrowExplainerScreen';
import { OnboardingScreen } from './components/onboarding/OnboardingScreen';
import { LOADING_QUOTES } from './data/philosophers100';
import {
  AddBookSheet,
  ApproveHandoverSheet,
  BookDetailSheet,
  EditProfileSheet,
  ExtendLoanSheet,
  InspectReturnSheet,
  PickupHandoverSheet,
  QrisTopupSheet,
  RejectRequestSheet,
  RescheduleMeetupSheet,
  ReturnHandoverSheet,
  type InspectDisputePayload,
} from './components/sheets/PrototypeSheets';
import { CurationDeskSheet } from './components/sheets/CurationDeskSheet';
import {
  WriteReviewSheet,
  type WriteReviewPayload,
} from './components/sheets/WriteReviewSheet';
import { BerandaTab } from './components/tabs/BerandaTab';
import { DampakTab } from './components/tabs/DampakTab';
import { KoleksiTab } from './components/tabs/KoleksiTab';
import { KomunitasTab } from './components/tabs/KomunitasTab';
import { PinjamanTab } from './components/tabs/PinjamanTab';
import { ProfilTab } from './components/tabs/ProfilTab';
import { PustakawanTab } from './components/tabs/PustakawanTab';
import { PustakawanUpgradeGate } from './components/tabs/PustakawanUpgradeGate';
import { UlasanTab } from './components/tabs/UlasanTab';
import type {
  ActiveTab,
  Book,
  BookCategory,
  BorrowRequest,
  CommunityPost,
  CommunityPostType,
  EditorialReview,
  HandoverPhotoProof,
  HostSubTab,
  LedgerItem,
  LentBook,
  Loan,
  LoanHistoryItem,
  LoanSubTab,
  LocationVerificationProof,
  ProfileSubTab,
  UserProfile,
  UserRole,
} from './types/pustaka';
import { getCopiesForTitle, normalizeBookTitle } from './utils/catalogCopies';
import { findCatalogBookByTitle } from './utils/communityFeed';
import {
  areHandoverPhotosComplete,
  calculatePenaltyDistribution,
  checkBookBorrowEligibility,
  evaluateReputationProfile,
} from './utils/communityRules';
import {
  computeInitials,
  computeTotalLockedEscrow,
  DAILY_LATE_PENALTY,
  filterCatalogBooks,
  formatRupiah,
} from './utils/escrow';
import {
  CHECKIN_STATUS_META,
  DROP_POINT_ZONES,
  DROPOFF_TIME_SLOT,
  type CheckInStatus,
  type HandoverSelection,
} from './utils/handover';
import {
  createInitialHostUpgradeDraft,
  evaluateHostUpgradeProgress,
  type HostUpgradeDraft,
} from './utils/hostUpgrade';
import {
  buildReaderEditorialReview,
  calculateDisputeSettlement,
} from './utils/returnDispute';
import {
  approveReview,
  dismissReviewReport,
  getPendingCurationReviews,
  getReportedReviews,
  rejectReview,
  reportReview,
  toggleHideReview,
} from './utils/reviewCuration';
import { restoreAuthSession, signOutAccount } from './services/authService';
import { isSupabaseConfigured } from './services/supabaseClient';
import {
  fetchSupabaseAppState,
  loadLocalPersistedState,
  saveLocalPersistedState,
  subscribeToLiveSupabaseChanges,
  syncBookAvailabilityToSupabase,
  syncBookInsertToSupabase,
  syncBorrowerCancelLoanToSupabase,
  syncBorrowerPickupToSupabase,
  syncBorrowerReturnToSupabase,
  syncBorrowRequestToSupabase,
  syncCommunityPostFulfilledToSupabase,
  syncCommunityPostLikeToSupabase,
  syncCommunityPostToSupabase,
  syncDeviceFcmToken,
  syncHostApproveToSupabase,
  syncHostCompleteReturnToSupabase,
  syncHostRejectToSupabase,
  syncHostStartMediationToSupabase,
  syncLoanCheckInToSupabase,
  syncLoanExtendToSupabase,
  syncLoanRescheduleToSupabase,
  syncProfileToSupabase,
  syncReviewToSupabase,
  syncTopUpToSupabase,
  uploadProofPhotoToSupabase,
} from './services/dataService';
import {
  initNativeAppListeners,
  parseDeepLinkUrl,
  type ParsedDeepLink,
} from './services/native/deepLinkService';
import { initNativePushNotifications } from './services/native/pushService';
import {
  copyToClipboardNative,
  hideNativeSplash,
  syncNativeStatusBar,
} from './services/native/statusBarService';

const MATTE_PALETTES = [
  { bg: '#1B3B36', accent: '#D4A373' },
  { bg: '#1E293B', accent: '#94A3B8' },
  { bg: '#3D2B1F', accent: '#E6CCB2' },
  { bg: '#16324F', accent: '#CBD5E1' },
];

export default function App() {
  const initialStore = useMemo(() => loadLocalPersistedState(), []);

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';
  const skipIntro =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('skipIntro') === '1';

  // First-arrival Onboarding (4 steps) -> Auth gate -> Post-SignUp Escrow Explainer -> Main App
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(
    () =>
      skipIntro ||
      (typeof localStorage !== 'undefined' &&
        localStorage.getItem('pustakaone_seen_onboarding') === '1')
  );
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('login');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showEscrowExplainer, setShowEscrowExplainer] = useState(false);

  // Splash & Skeleton loading states
  const [showSplash, setShowSplash] = useState(!isAutostart);
  const [splashFading, setSplashFading] = useState(false);
  const [splashKey, setSplashKey] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [navLoading, setNavLoading] = useState(false);

  // Navigation & Filter state
  const [role, setRole] = useState<UserRole>('peminjam');
  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [loanSubTab, setLoanSubTab] = useState<LoanSubTab>('aktif');
  const [hostSubTab, setHostSubTab] = useState<HostSubTab>('permintaan');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('identitas');
  const [selectedCategory, setSelectedCategory] = useState<BookCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  // Core Application Store (Backed by Supabase PostgreSQL + Persistent Local Cache)
  const [balance, setBalance] = useState(initialStore.balance);
  const [books, setBooks] = useState<Book[]>(initialStore.books);
  const [loans, setLoans] = useState<Loan[]>(initialStore.loans);
  const [loanHistory, setLoanHistory] = useState<LoanHistoryItem[]>(
    initialStore.loanHistory
  );
  const [requests, setRequests] = useState<BorrowRequest[]>(initialStore.requests);
  const [lentOut, setLentOut] = useState<LentBook[]>(initialStore.lentOut);
  const [ledger, setLedger] = useState<LedgerItem[]>(initialStore.ledger);
  const [profile, setProfile] = useState<UserProfile>(initialStore.profile);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(
    initialStore.communityPosts
  );
  const [editorialReviews, setEditorialReviews] = useState<EditorialReview[]>(
    initialStore.editorialReviews
  );
  const [hostUpgradeDraft, setHostUpgradeDraft] = useState<HostUpgradeDraft>(() =>
    createInitialHostUpgradeDraft()
  );

  // Active Bottom Sheet states
  const [detailBookId, setDetailBookId] = useState<number | null>(null);
  const [pendingBookIdAfterTopup, setPendingBookIdAfterTopup] = useState<number | null>(
    null
  );
  const [qrisConfig, setQrisConfig] = useState<{
    open: boolean;
    amount: number;
    shortfall: number | null;
  }>({ open: false, amount: 50000, shortfall: null });
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [addBookPrefill, setAddBookPrefill] = useState<{
    title: string;
    author: string;
    requesterName?: string;
  } | null>(null);
  const [fulfillingPostId, setFulfillingPostId] = useState<number | null>(null);
  const [reopenDetailAfterAddBook, setReopenDetailAfterAddBook] = useState<number | null>(
    null
  );
  const [pickupLoanId, setPickupLoanId] = useState<number | null>(null);
  const [returnLoanId, setReturnLoanId] = useState<number | null>(null);
  const [extendLoanId, setExtendLoanId] = useState<number | null>(null);
  const [approveReqId, setApproveReqId] = useState<number | null>(null);
  const [rejectReqId, setRejectReqId] = useState<number | null>(null);
  const [rescheduleReqId, setRescheduleReqId] = useState<number | null>(null);
  const [inspectLentId, setInspectLentId] = useState<number | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [writeReviewState, setWriteReviewState] = useState<{
    open: boolean;
    prefilledBook: { title: string; author: string } | null;
    isPostReturnPrompt: boolean;
  }>({
    open: false,
    prefilledBook: null,
    isPostReturnPrompt: false,
  });
  const [curationDeskOpen, setCurationDeskOpen] = useState(false);

  // Loading Modal & Material 3 Snackbar
  const [loadingModal, setLoadingModal] = useState<{
    message: string;
    quoteIndex?: number;
  } | null>(null);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const snackbarTimerRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const skeletonTimerRef = useRef<number | null>(null);
  const bootTimersRef = useRef<number[]>([]);
  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  const lockedTotal = useMemo(() => computeTotalLockedEscrow(loans), [loans]);

  const filteredBooks = useMemo(
    () => filterCatalogBooks(books, selectedCategory, searchQuery),
    [books, selectedCategory, searchQuery]
  );

  const myCollection = useMemo(
    () => books.filter((b) => b.owner === profile.fullName),
    [books, profile.fullName]
  );

  const onTimeReturnsCount = useMemo(
    () => loanHistory.filter((item) => item.penalty === 0).length,
    [loanHistory]
  );

  const reputation = useMemo(
    () =>
      evaluateReputationProfile({
        onTimeReturns: onTimeReturnsCount,
        contributedBooks: myCollection.length,
        activeLoansCount: loans.length,
      }),
    [onTimeReturnsCount, myCollection.length, loans.length]
  );

  const isHostVerified = profile.hostVerified !== false;

  const hostUpgradeProgress = useMemo(
    () => evaluateHostUpgradeProgress(hostUpgradeDraft),
    [hostUpgradeDraft]
  );

  const hasLateLoan = useMemo(
    () => loans.some((loan) => loan.status === 'late'),
    [loans]
  );

  const hasPendingRequest = useMemo(
    () =>
      isHostVerified &&
      (requests.some((req) => req.status === 'pending') ||
        lentOut.some((item) => item.returnSubmitted)),
    [isHostVerified, requests, lentOut]
  );

  const hasOpenBookRequest = useMemo(
    () =>
      isHostVerified &&
      communityPosts.some((post) => post.type === 'request' && !post.fulfilledBy),
    [isHostVerified, communityPosts]
  );

  const pendingCurationCount = useMemo(
    () => getPendingCurationReviews(editorialReviews).length,
    [editorialReviews]
  );

  const reportedReviewsCount = useMemo(
    () => getReportedReviews(editorialReviews).length,
    [editorialReviews]
  );

  const detailBook = useMemo(
    () => books.find((b) => b.id === detailBookId) ?? null,
    [books, detailBookId]
  );
  const detailBookCopies = useMemo(
    () => (detailBook ? getCopiesForTitle(books, detailBook.title) : []),
    [books, detailBook]
  );
  const pickupLoan = useMemo(
    () => loans.find((l) => l.id === pickupLoanId) ?? null,
    [loans, pickupLoanId]
  );
  const returnLoan = useMemo(
    () => loans.find((l) => l.id === returnLoanId) ?? null,
    [loans, returnLoanId]
  );
  const extendLoan = useMemo(
    () => loans.find((l) => l.id === extendLoanId) ?? null,
    [loans, extendLoanId]
  );
  const approveRequest = useMemo(
    () => requests.find((r) => r.id === approveReqId) ?? null,
    [requests, approveReqId]
  );
  const rejectRequest = useMemo(
    () => requests.find((r) => r.id === rejectReqId) ?? null,
    [requests, rejectReqId]
  );
  const rescheduleRequest = useMemo(
    () => requests.find((r) => r.id === rescheduleReqId) ?? null,
    [requests, rescheduleReqId]
  );
  const inspectLent = useMemo(
    () => lentOut.find((i) => i.id === inspectLentId) ?? null,
    [lentOut, inspectLentId]
  );

  const showSnackbar = useCallback((message: string) => {
    setSnackbarMessage(message);
    if (snackbarTimerRef.current) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbarMessage(null);
    }, 3200);
  }, []);

  const runWithLoading = useCallback(
    (message: string, action: () => void, quoteIndex?: number, ms = 680) => {
      setLoadingModal({ message, quoteIndex });
      window.setTimeout(() => {
        action();
        setLoadingModal(null);
      }, ms);
    },
    []
  );

  const clearBootTimers = () => {
    bootTimersRef.current.forEach((id) => window.clearTimeout(id));
    bootTimersRef.current = [];
  };

  const triggerSkeletonLoad = useCallback(
    (notify = false) => {
      if (skeletonTimerRef.current) {
        window.clearTimeout(skeletonTimerRef.current);
      }
      setCatalogLoading(true);
      skeletonTimerRef.current = window.setTimeout(() => {
        setCatalogLoading(false);
        skeletonTimerRef.current = null;
        if (notify) showSnackbar('Katalog komunitas selesai diperbarui.');
      }, 780);
    },
    [showSnackbar]
  );

  const runBootSequence = useCallback(() => {
    clearBootTimers();
    setShowSplash(true);
    setSplashFading(false);
    setSplashKey((k) => k + 1);

    const t1 = window.setTimeout(() => {
      setSplashFading(true);
      const t2 = window.setTimeout(() => {
        setShowSplash(false);
        setSplashFading(false);
        if (isAuthenticatedRef.current) {
          triggerSkeletonLoad(false);
        }
      }, 340);
      bootTimersRef.current.push(t2);
    }, 1150);

    bootTimersRef.current.push(t1);
  }, [triggerSkeletonLoad]);

  const hydrateFromSupabase = useCallback(async (userId: string) => {
    const remote = await fetchSupabaseAppState(userId);
    if (!remote) return;
    if (typeof remote.balance === 'number') setBalance(remote.balance);
    if (remote.books) setBooks(remote.books);
    if (remote.loans) setLoans(remote.loans);
    if (remote.loanHistory) setLoanHistory(remote.loanHistory);
    if (remote.requests) setRequests(remote.requests);
    if (remote.lentOut) setLentOut(remote.lentOut);
    if (remote.ledger) setLedger(remote.ledger);
    if (remote.communityPosts) setCommunityPosts(remote.communityPosts);
    if (remote.editorialReviews) setEditorialReviews(remote.editorialReviews);
  }, []);

  // Live multi-user Supabase Realtime sync across devices
  useEffect(() => {
    if (!isAuthenticated || !currentUserId || !isSupabaseConfigured()) return;
    return subscribeToLiveSupabaseChanges(currentUserId, () => {
      void hydrateFromSupabase(currentUserId);
    });
  }, [isAuthenticated, currentUserId, hydrateFromSupabase]);

  // Persist local cache so Android restarts never lose state even when offline
  useEffect(() => {
    saveLocalPersistedState({
      balance,
      books,
      loans,
      loanHistory,
      requests,
      lentOut,
      ledger,
      profile,
      communityPosts,
      editorialReviews,
    });
  }, [
    balance,
    books,
    loans,
    loanHistory,
    requests,
    lentOut,
    ledger,
    profile,
    communityPosts,
    editorialReviews,
  ]);

  useEffect(() => {
    void hideNativeSplash();
    if (!isAutostart) {
      runBootSequence();
    }
    // Restore persisted Supabase or local auth session on Android boot
    void restoreAuthSession().then((session) => {
      if (!session) return;
      setCurrentUserId(session.userId);
      setProfile(session.profile);
      setRole(session.role);
      setHasSeenOnboarding(true);
      setIsAuthenticated(true);
      void hydrateFromSupabase(session.userId);
    });

    return () => {
      clearBootTimers();
      if (skeletonTimerRef.current) {
        window.clearTimeout(skeletonTimerRef.current);
      }
      if (snackbarTimerRef.current) {
        window.clearTimeout(snackbarTimerRef.current);
      }
      if (navTimerRef.current) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, [isAutostart, runBootSequence, hydrateFromSupabase]);

  const pulseNavLoading = useCallback(() => {
    setNavLoading(true);
    if (navTimerRef.current) {
      window.clearTimeout(navTimerRef.current);
    }
    navTimerRef.current = window.setTimeout(() => {
      setNavLoading(false);
    }, 240);
  }, []);

  const copyTextSafely = useCallback(
    (text: string, successMessage?: string) => {
      void copyToClipboardNative(text).then((copied) => {
        if (copied) {
          showSnackbar(successMessage || `Berhasil disalin.`);
          return;
        }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showSnackbar(successMessage || `Berhasil disalin.`);
        } catch {
          showSnackbar(successMessage || `Salin manual: ${text.slice(0, 24)}`);
        }
        document.body.removeChild(ta);
      });
    },
    [showSnackbar]
  );

  // Navigation Handlers
  const handleSwitchTab = (tab: ActiveTab) => {
    if (tab !== activeTab) {
      pulseNavLoading();
    }
    setActiveTab(tab);
    if (
      (tab === 'pustakawan' || tab === 'koleksi' || tab === 'dampak') &&
      role !== 'pustakawan'
    ) {
      setRole('pustakawan');
    } else if (
      (tab === 'beranda' ||
        tab === 'pinjaman' ||
        tab === 'komunitas' ||
        tab === 'ulasan') &&
      role !== 'peminjam'
    ) {
      setRole('peminjam');
    }
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }
  };

  const handleSetRole = (nextRole: UserRole) => {
    pulseNavLoading();
    setRole(nextRole);
    setActiveTab(nextRole === 'pustakawan' ? 'pustakawan' : 'beranda');
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = 0;
    }
    if (nextRole === 'pustakawan' && !isHostVerified) {
      setSnackbarMessage(null);
      return;
    }
    showSnackbar(
      nextRole === 'pustakawan'
        ? 'Masuk ke Ruang Pustakawan'
        : 'Masuk ke Mode Peminjam'
    );
  };

  const handleAuthenticated = (payload: {
    userId?: string;
    role: UserRole;
    profile: UserProfile;
    isNewUser: boolean;
  }) => {
    if (payload.userId) {
      setCurrentUserId(payload.userId);
      void hydrateFromSupabase(payload.userId);
    }
    setProfile({
      ...payload.profile,
      hostVerified: payload.isNewUser
        ? false
        : payload.profile.hostVerified !== false,
    });
    if (payload.isNewUser) {
      setHostUpgradeDraft(createInitialHostUpgradeDraft());
    }
    setRole(payload.role);
    setActiveTab(payload.role === 'pustakawan' ? 'pustakawan' : 'beranda');
    setIsAuthenticated(true);
    if (payload.isNewUser) {
      setLoans([]);
      setLoanHistory([]);
      setShowEscrowExplainer(true);
      showSnackbar(
        `Akun ${payload.profile.fullName} terverifikasi! Kenali cara kerja Escrow dulu.`
      );
      return;
    }
    setShowEscrowExplainer(false);
    if (payload.role === 'peminjam') {
      triggerSkeletonLoad(false);
    }
    showSnackbar(`Selamat datang kembali, ${payload.profile.fullName}!`);
  };

  const handleFinishEscrowExplainer = () => {
    setShowEscrowExplainer(false);
    if (role === 'peminjam') {
      triggerSkeletonLoad(false);
    }
    showSnackbar(`Selamat datang, ${profile.fullName}! Dompet Escrow siap digunakan.`);
  };

  const handleLogout = () => {
    runWithLoading('Menyimpan sesi & keluar akun...', () => {
      void signOutAccount();
      setCurrentUserId(null);
      setShowEscrowExplainer(false);
      setIsAuthenticated(false);
      showSnackbar('Kamu keluar ke layar Login PustakaOne.');
    });
  };

  // Borrower Actions
  const handleOpenQris = (amount: number, shortfall: number | null = null) => {
    setQrisConfig({ open: true, amount, shortfall });
  };

  const handleStartShortfallTopup = (bookId: number, shortfall: number) => {
    setPendingBookIdAfterTopup(bookId);
    setDetailBookId(null);
    handleOpenQris(shortfall, shortfall);
  };

  const handleVerifyQris = (amount: number) => {
    setQrisConfig((prev) => ({ ...prev, open: false }));
    runWithLoading('Memverifikasi mutasi QRIS...', () => {
      setBalance((prev) => prev + amount);
      setLedger((prev) => [
        {
          id: Date.now(),
          title: 'Top-up Deposit QRIS',
          time: 'Baru saja',
          amount,
          kind: 'in',
        },
        ...prev,
      ]);
      if (isSupabaseConfigured() && currentUserId) {
        void syncTopUpToSupabase(amount, 'Top-up Deposit QRIS').then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }
      showSnackbar(`Saldo bertambah ${formatRupiah(amount)} via QRIS.`);

      if (pendingBookIdAfterTopup !== null) {
        const reopenId = pendingBookIdAfterTopup;
        setPendingBookIdAfterTopup(null);
        window.setTimeout(() => setDetailBookId(reopenId), 240);
      }
    });
  };

  const handleSubmitBorrow = (bookId: number, handover: HandoverSelection) => {
    const targetBook = books.find((b) => b.id === bookId);
    if (!targetBook) return;
    if (targetBook.ownerId && currentUserId && targetBook.ownerId === currentUserId) {
      showSnackbar('Kamu tidak dapat meminjam buku koleksi pribadimu sendiri.');
      return;
    }
    const eligibility = checkBookBorrowEligibility(
      targetBook,
      reputation,
      profile.fullName,
      currentUserId
    );
    if (!eligibility.allowed) {
      showSnackbar(
        eligibility.message || 'Akses buku belum terbuka untuk tier saat ini.'
      );
      return;
    }
    setDetailBookId(null);

    if (isSupabaseConfigured() && currentUserId) {
      const handoverCode = `PST-${Math.floor(1000 + Math.random() * 9000)}`;
      setLoadingModal({
        message: 'Mengirim permintaan ke Pustakawan & mengunci deposit...',
      });
      void (async () => {
        try {
          const res = await syncBorrowRequestToSupabase({
            bookId: targetBook.id,
            pickup: handover.location,
            handoverMode: handover.mode,
            timeSlot: handover.timeSlot,
            handoverCode,
            dueDateLabel: `${targetBook.duration} hari baca`,
          });
          if (!res.ok) {
            showSnackbar(res.error || 'Gagal mengajukan pinjaman.');
            return;
          }
          await hydrateFromSupabase(currentUserId);
          handleSwitchTab('pinjaman');
          setLoanSubTab('menunggu');
          showSnackbar(
            targetBook.ownerId
              ? `Permintaan pinjam "${targetBook.title}" terkirim ke ${targetBook.owner}. Menunggu persetujuan Pustakawan.`
              : `Pinjaman "${targetBook.title}" siap diambil! Silakan lakukan serah-terima.`
          );
        } catch {
          showSnackbar('Terjadi kesalahan jaringan saat mengajukan pinjaman. Coba lagi.');
        } finally {
          setLoadingModal(null);
        }
      })();
      return;
    }

    runWithLoading('Mengirim permintaan ke Pustakawan & mengunci deposit...', () => {
      const newLoanId = Date.now();
      const handoverCode = `PST-${Math.floor(1000 + Math.random() * 9000)}`;
      setBalance((prev) => prev - targetBook.deposit);
      setLoans((prev) => [
        {
          id: newLoanId,
          title: targetBook.title,
          author: targetBook.author,
          owner: targetBook.owner,
          jurusan: targetBook.jurusan,
          pickup: handover.location,
          handoverMode: handover.mode,
          timeSlot: handover.timeSlot,
          checkInStatus: 'scheduled',
          handoverCode,
          status: 'pending',
          requestedAt: 'Diajukan baru saja',
          daysLeft: targetBook.duration,
          totalDays: targetBook.duration,
          dueDateLabel: '3 Des 2026',
          extended: false,
          depositLocked: targetBook.deposit,
          lateDays: 0,
          penalty: 0,
          coverBg: targetBook.coverBg,
          coverAccent: targetBook.coverAccent,
        },
        ...prev,
      ]);
      // Automatically send the BorrowRequest into Pustakawan's incoming requests inbox
      setRequests((prev) => [
        {
          id: newLoanId + 1,
          linkedLoanId: newLoanId,
          handoverCode,
          borrower: profile.fullName,
          initials: profile.initials,
          jurusan: profile.jurusan,
          trustText: reputation.label,
          bookTitle: targetBook.title,
          bookAuthor: targetBook.author,
          duration: targetBook.duration,
          meetup: handover.location,
          handoverMode: handover.mode,
          timeSlot: handover.timeSlot,
          deposit: targetBook.deposit,
          status: 'pending',
          coverBg: targetBook.coverBg,
          coverAccent: targetBook.coverAccent,
        },
        ...prev,
      ]);
      setLedger((prev) => [
        {
          id: newLoanId + 2,
          title: `Escrow Terkunci · ${targetBook.title}`,
          time: 'Baru saja',
          amount: -targetBook.deposit,
          kind: 'lock',
        },
        ...prev,
      ]);
      handleSwitchTab('pinjaman');
      setLoanSubTab('menunggu');
      showSnackbar(
        `Permintaan pinjam "${targetBook.title}" terkirim ke ${targetBook.owner}. Menunggu persetujuan Pustakawan.`
      );
    });
  };

  const handleUpdateLoanCheckIn = (loanId: number, status: CheckInStatus) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target) return;
    const switchToDropPoint = status === 'dropped_off';
    const nextPickup =
      switchToDropPoint && !DROP_POINT_ZONES.includes(target.pickup)
        ? DROP_POINT_ZONES[0]
        : target.pickup;

    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? {
              ...l,
              checkInStatus: status,
              pickup: nextPickup,
              handoverMode: switchToDropPoint ? 'dropoff' : l.handoverMode,
              timeSlot: switchToDropPoint ? DROPOFF_TIME_SLOT : l.timeSlot,
            }
          : l
      )
    );
    if (isSupabaseConfigured() && currentUserId) {
      void syncLoanCheckInToSupabase(
        loanId,
        status,
        nextPickup,
        switchToDropPoint ? 'dropoff' : target.handoverMode,
        switchToDropPoint ? DROPOFF_TIME_SLOT : target.timeSlot
      );
    }
    showSnackbar(
      switchToDropPoint
        ? `Dialihkan ke ${nextPickup}. Pustakawan otomatis menerima notifikasi kode PST.`
        : `Status "${CHECKIN_STATUS_META[status].label}" terkirim ke ${target.owner} tanpa chat.`
    );
  };

  const handleConfirmExtend = (loanId: number) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target) return;
    setExtendLoanId(null);

    runWithLoading('Memperbarui tenggat peminjaman...', () => {
      const nextDaysLeft = target.daysLeft + 3;
      const nextTotalDays = target.totalDays + 3;
      setLoans((prev) =>
        prev.map((l) =>
          l.id === loanId
            ? {
                ...l,
                daysLeft: nextDaysLeft,
                totalDays: nextTotalDays,
                dueDateLabel: '3 Des 2026',
                extended: true,
              }
            : l
        )
      );
      if (isSupabaseConfigured() && currentUserId) {
        void syncLoanExtendToSupabase(loanId, nextDaysLeft, nextTotalDays, '3 Des 2026');
      }
      showSnackbar(
        `Masa baca "${target.title}" diperpanjang +3 hari hingga 3 Des 2026.`
      );
    });
  };

  const handleCancelPendingLoan = (loanId: number) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target) return;

    runWithLoading('Membatalkan permintaan & mencairkan escrow...', () => {
      setLoans((prev) => prev.filter((l) => l.id !== loanId));
      setRequests((prev) => prev.filter((r) => r.linkedLoanId !== loanId));
      setLentOut((prev) => prev.filter((item) => item.linkedLoanId !== loanId));
      setBalance((prev) => prev + target.depositLocked);
      setLedger((prev) => [
        {
          id: Date.now(),
          title: `Escrow Batal Cair · ${target.title}`,
          time: 'Baru saja',
          amount: target.depositLocked,
          kind: 'in',
        },
        ...prev,
      ]);
      if (isSupabaseConfigured() && currentUserId) {
        void syncBorrowerCancelLoanToSupabase(loanId).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }
      showSnackbar(
        `Permintaan dibatalkan. ${formatRupiah(target.depositLocked)} kembali ke saldo.`
      );
    });
  };

  const handleConfirmPickup = (
    loanId: number,
    photos: HandoverPhotoProof,
    locationProof?: LocationVerificationProof
  ) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target || !areHandoverPhotosComplete(photos)) return;
    if (target.status !== 'approved') {
      showSnackbar(
        'Menunggu persetujuan Pustakawan sebelum serah-terima ambil dapat dilakukan.'
      );
      return;
    }
    setPickupLoanId(null);

    runWithLoading('Memverifikasi lokasi temu, 2 foto kondisi & mengaktifkan pinjaman...', () => {
      setLoans((prev) =>
        prev.map((l) =>
          l.id === loanId
            ? {
                ...l,
                status: 'active',
                handoverPhotos: photos,
                pickupLocationProof: locationProof ?? l.pickupLocationProof,
              }
            : l
        )
      );
      if (locationProof) {
        setLentOut((prev) =>
          prev.map((item) =>
            item.linkedLoanId === loanId ||
            item.pickupCode.toUpperCase() === target.handoverCode.toUpperCase()
              ? { ...item, pickupLocationProof: locationProof }
              : item
          )
        );
      }
      if (photos.frontCover?.previewUrl) {
        void uploadProofPhotoToSupabase(currentUserId, 'handover', photos.frontCover.previewUrl);
      }
      if (photos.pageEdges?.previewUrl) {
        void uploadProofPhotoToSupabase(currentUserId, 'handover', photos.pageEdges.previewUrl);
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncBorrowerPickupToSupabase(loanId, photos, target.pickup).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }
      setLoanSubTab('aktif');
      showSnackbar(
        locationProof
          ? `Pinjaman "${target.title}" Aktif! Lokasi (${locationProof.zoneLabel}) & 2 foto tersimpan.`
          : `Pinjaman "${target.title}" kini Aktif! Kode ${target.handoverCode} & 2 foto tersimpan.`
      );
    });
  };

  const handleConfirmReturn = (
    loanId: number,
    photos: HandoverPhotoProof,
    locationProof?: LocationVerificationProof
  ) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target || !areHandoverPhotosComplete(photos)) return;
    setReturnLoanId(null);

    runWithLoading('Mengirim bukti lokasi & 2 foto pengembalian ke Pustakawan...', () => {
      // Keep escrow LOCKED until Pustakawan physically inspects & confirms return
      setLoans((prev) =>
        prev.map((l) =>
          l.id === loanId
            ? {
                ...l,
                status: 'return_pending',
                returnPhotos: photos,
                returnLocationProof: locationProof ?? l.returnLocationProof,
              }
            : l
        )
      );

      if (photos.frontCover?.previewUrl) {
        void uploadProofPhotoToSupabase(currentUserId, 'handover', photos.frontCover.previewUrl);
      }
      if (photos.pageEdges?.previewUrl) {
        void uploadProofPhotoToSupabase(currentUserId, 'handover', photos.pageEdges.previewUrl);
      }

      if (isSupabaseConfigured() && currentUserId) {
        void syncBorrowerReturnToSupabase(loanId, photos).then((res) => {
          void hydrateFromSupabase(currentUserId);
          if (res.autoSettled) {
            showSnackbar(`Pengembalian "${target.title}" terverifikasi! Deposit cair 100% ke saldomu.`);
          }
        });
      }

      // Sync to Pustakawan's Dipinjam tab so host can inspect & release escrow
      setLentOut((prev) => {
        const matchIdx = prev.findIndex(
          (item) =>
            item.linkedLoanId === loanId ||
            item.pickupCode.toUpperCase() === target.handoverCode.toUpperCase()
        );
        if (matchIdx >= 0) {
          return prev.map((item, idx) =>
            idx === matchIdx
              ? {
                  ...item,
                  linkedLoanId: loanId,
                  lateDays: target.lateDays,
                  returnSubmitted: true,
                  borrowerReturnPhotos: photos,
                  returnLocationProof: locationProof ?? item.returnLocationProof,
                }
              : item
          );
        }
        return [
          {
            id: Date.now(),
            linkedLoanId: loanId,
            bookTitle: target.title,
            bookAuthor: target.author,
            borrower: profile.fullName,
            initials: profile.initials,
            jurusan: profile.jurusan,
            daysLeft: target.daysLeft,
            lateDays: target.lateDays,
            dueLabel:
              target.lateDays > 0
                ? `Telat ${target.lateDays} Hari`
                : `Sisa ${target.daysLeft} Hari`,
            pickupCode: target.handoverCode,
            deposit: target.depositLocked,
            meetup: target.pickup,
            handoverMode: target.handoverMode,
            timeSlot: target.timeSlot,
            handoverPhotos: target.handoverPhotos,
            pickupLocationProof: target.pickupLocationProof,
            returnSubmitted: true,
            borrowerReturnPhotos: photos,
            returnLocationProof: locationProof,
            coverBg: target.coverBg,
            coverAccent: target.coverAccent,
          },
          ...prev,
        ];
      });

      setLoanSubTab('aktif');
      showSnackbar(
        locationProof
          ? `Lokasi (${locationProof.zoneLabel}) & 2 foto pengembalian terkirim! Menunggu cek fisik ${target.owner}.`
          : `2 foto pengembalian "${target.title}" terkirim! Menunggu verifikasi fisik ${target.owner} untuk pencairan escrow.`
      );
    });
  };

  // Pustakawan Actions
  const handleConfirmApproveRequest = (
    reqId: number,
    handoverCode: string,
    photos: HandoverPhotoProof
  ) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req || !areHandoverPhotosComplete(photos)) return;
    setApproveReqId(null);
    const finalCode = req.handoverCode || handoverCode;

    runWithLoading('Menyimpan 2 foto serah-terima & menyetujui pinjaman...', () => {
      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'approved' } : r))
      );
      setLentOut((prev) => [
        {
          id: Date.now(),
          linkedLoanId: req.linkedLoanId,
          bookTitle: req.bookTitle,
          bookAuthor: req.bookAuthor,
          borrower: req.borrower,
          initials: req.initials,
          jurusan: req.jurusan,
          daysLeft: req.duration,
          lateDays: 0,
          dueLabel: `Sisa ${req.duration} Hari`,
          pickupCode: finalCode,
          deposit: req.deposit,
          meetup: req.meetup,
          handoverMode: req.handoverMode,
          timeSlot: req.timeSlot,
          handoverPhotos: photos,
          coverBg: req.coverBg,
          coverAccent: req.coverAccent,
        },
        ...prev,
      ]);
      // Unlock borrower's Handover Pickup button now that Pustakawan has approved!
      if (req.linkedLoanId !== undefined) {
        setLoans((prev) =>
          prev.map((l) =>
            l.id === req.linkedLoanId
              ? {
                  ...l,
                  status: 'approved',
                  handoverCode: finalCode,
                }
              : l
          )
        );
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncHostApproveToSupabase(req.linkedLoanId ?? req.id, photos).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }
      setHostSubTab('dipinjam');
      showSnackbar(
        `Disetujui! Kode ${finalCode} & 2 foto kondisi awal terkunci — ${req.borrower} kini bisa serah-terima ambil.`
      );
    });
  };

  const handleConfirmReschedule = (reqId: number, handover: HandoverSelection) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req) return;
    setRescheduleReqId(null);

    runWithLoading('Memperbarui titik & jadwal tanpa chat...', () => {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === reqId
            ? {
                ...r,
                meetup: handover.location,
                handoverMode: handover.mode,
                timeSlot: handover.timeSlot,
              }
            : r
        )
      );
      if (req.linkedLoanId !== undefined) {
        setLoans((prev) =>
          prev.map((l) =>
            l.id === req.linkedLoanId
              ? {
                  ...l,
                  pickup: handover.location,
                  handoverMode: handover.mode,
                  timeSlot: handover.timeSlot,
                }
              : l
          )
        );
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncLoanRescheduleToSupabase(
          req.linkedLoanId ?? req.id,
          handover.location,
          handover.mode,
          handover.timeSlot
        );
      }
      showSnackbar(
        `Titik temu ${req.borrower} diperbarui ke ${handover.location}.`
      );
    });
  };

  const handleConfirmReject = (reqId: number, reason: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req) return;
    setRejectReqId(null);

    runWithLoading('Menolak permintaan & melepas escrow...', () => {
      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'rejected' } : r))
      );
      const linkedLoan =
        req.linkedLoanId !== undefined
          ? loans.find((l) => l.id === req.linkedLoanId)
          : undefined;
      if (linkedLoan) {
        setLoans((prev) => prev.filter((l) => l.id !== linkedLoan.id));
        setBalance((prev) => prev + linkedLoan.depositLocked);
        setLedger((prev) => [
          {
            id: Date.now(),
            title: `Escrow Ditolak Cair · ${req.bookTitle}`,
            time: 'Baru saja',
            amount: linkedLoan.depositLocked,
            kind: 'in',
          },
          ...prev,
        ]);
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncHostRejectToSupabase(req.linkedLoanId ?? req.id).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }
      showSnackbar(
        `Permintaan ${req.borrower} ditolak (${reason}). Escrow ${formatRupiah(req.deposit)} dicairkan kembali.`
      );
    });
  };

  const handleConfirmInspectRelease = (
    lentId: number,
    photos: HandoverPhotoProof
  ) => {
    const item = lentOut.find((i) => i.id === lentId);
    if (!item || !areHandoverPhotosComplete(photos)) return;
    setInspectLentId(null);

    runWithLoading('Memverifikasi 2 foto kondisi & mencairkan escrow...', () => {
      const latePenaltyTotal = item.lateDays * DAILY_LATE_PENALTY;
      const penaltyDist = calculatePenaltyDistribution(latePenaltyTotal);
      const borrowerRefund = Math.max(0, item.deposit - latePenaltyTotal);
      const linkedLoan = loans.find(
        (l) =>
          (item.linkedLoanId !== undefined && l.id === item.linkedLoanId) ||
          l.handoverCode.toUpperCase() === item.pickupCode.toUpperCase()
      );

      setLentOut((prev) => prev.filter((i) => i.id !== lentId));

      const newLedgerEntries: LedgerItem[] = [];
      let balanceDelta = 0;

      if (linkedLoan) {
        setLoans((prev) => prev.filter((l) => l.id !== linkedLoan.id));
        setLoanHistory((prev) => [
          {
            id: Date.now(),
            title: linkedLoan.title,
            author: linkedLoan.author,
            owner: linkedLoan.owner,
            jurusan: linkedLoan.jurusan,
            returnedDate: 'Hari ini',
            depositLocked: linkedLoan.depositLocked,
            penalty: latePenaltyTotal,
            refunded: borrowerRefund,
            returnPhotos: photos,
            coverBg: linkedLoan.coverBg,
            coverAccent: linkedLoan.coverAccent,
          },
          ...prev,
        ]);
        balanceDelta += borrowerRefund;
        newLedgerEntries.push({
          id: Date.now() + 1,
          title: `Escrow Cair · ${linkedLoan.title}`,
          time: 'Baru saja',
          amount: borrowerRefund,
          kind: 'in',
        });
      }

      if (penaltyDist.hostShare > 0) {
        balanceDelta += penaltyDist.hostShare;
        newLedgerEntries.push({
          id: Date.now() + 2,
          title: `Kompensasi Denda 80% · ${item.bookTitle}`,
          time: 'Baru saja',
          amount: penaltyDist.hostShare,
          kind: 'in',
        });
      }

      if (balanceDelta > 0) {
        setBalance((prev) => prev + balanceDelta);
      }
      if (newLedgerEntries.length > 0) {
        setLedger((prev) => [...newLedgerEntries, ...prev]);
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncHostCompleteReturnToSupabase(
          item.linkedLoanId ?? item.id,
          latePenaltyTotal,
          0,
          null
        ).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }

      showSnackbar(
        penaltyDist.hostShare > 0
          ? `Pengembalian disetujui (2 foto)! Sisa ${formatRupiah(borrowerRefund)} cair ke Peminjam · Kompensasi 80% (${formatRupiah(penaltyDist.hostShare)}) ke Pustakawan & 20% (${formatRupiah(penaltyDist.opsShare)}) Kas Server.`
          : `Pengembalian "${item.bookTitle}" disetujui (2 foto)! Escrow ${formatRupiah(borrowerRefund)} dicairkan penuh ke Peminjam.`
      );
    });
  };

  const handleReportInspectDispute = (
    lentId: number,
    payload: InspectDisputePayload
  ) => {
    const item = lentOut.find((i) => i.id === lentId);
    if (!item || !areHandoverPhotosComplete(payload.returnPhotos)) return;
    setInspectLentId(null);

    const latePenaltyTotal = item.lateDays * DAILY_LATE_PENALTY;
    const settlement = calculateDisputeSettlement({
      deposit: item.deposit,
      latePenalty: latePenaltyTotal,
      damageDeduction: payload.damageDeduction,
      resolution: payload.resolution,
    });
    if (!settlement.valid) return;

    if (payload.resolution === 'mediation') {
      const disputeObj = {
        status: 'mediation' as const,
        reason: payload.reason,
        note: payload.note,
        claimAmount: 0,
        heldAmount: settlement.heldInMediation,
        reportedAt: 'Baru saja',
        returnPhotos: payload.returnPhotos,
      };
      runWithLoading('Menahan escrow & mengirim foto Sebelum–Sesudah ke Admin...', () => {
        setLentOut((prev) =>
          prev.map((entry) =>
            entry.id === lentId
              ? {
                  ...entry,
                  dispute: disputeObj,
                }
              : entry
          )
        );
        if (isSupabaseConfigured() && currentUserId) {
          void syncHostStartMediationToSupabase(
            item.linkedLoanId ?? item.id,
            disputeObj
          ).then(() => {
            void hydrateFromSupabase(currentUserId);
          });
        }
        showSnackbar(
          `Escrow ${formatRupiah(settlement.heldInMediation)} ditahan · Foto Sebelum & Sesudah dikirim untuk Mediasi Admin.`
        );
      });
      return;
    }

    runWithLoading('Memproses potongan kesepakatan & mencairkan sisa escrow...', () => {
      const linkedLoan = loans.find(
        (l) =>
          (item.linkedLoanId !== undefined && l.id === item.linkedLoanId) ||
          l.handoverCode.toUpperCase() === item.pickupCode.toUpperCase()
      );
      setLentOut((prev) => prev.filter((entry) => entry.id !== lentId));

      const newLedgerEntries: LedgerItem[] = [];
      let balanceDelta = 0;

      if (linkedLoan) {
        setLoans((prev) => prev.filter((l) => l.id !== linkedLoan.id));
        setLoanHistory((prev) => [
          {
            id: Date.now(),
            title: linkedLoan.title,
            author: linkedLoan.author,
            owner: linkedLoan.owner,
            jurusan: linkedLoan.jurusan,
            returnedDate: 'Hari ini',
            depositLocked: linkedLoan.depositLocked,
            penalty: latePenaltyTotal + payload.damageDeduction,
            refunded: settlement.borrowerRefund,
            returnPhotos: payload.returnPhotos,
            coverBg: linkedLoan.coverBg,
            coverAccent: linkedLoan.coverAccent,
          },
          ...prev,
        ]);
        if (settlement.borrowerRefund > 0) {
          balanceDelta += settlement.borrowerRefund;
          newLedgerEntries.push({
            id: Date.now() + 1,
            title: `Sisa Escrow Cair · ${linkedLoan.title}`,
            time: 'Baru saja',
            amount: settlement.borrowerRefund,
            kind: 'in',
          });
        }
      }

      if (settlement.totalHostPayout > 0) {
        balanceDelta += settlement.totalHostPayout;
        newLedgerEntries.push({
          id: Date.now() + 2,
          title: `Kompensasi Kerusakan · ${item.bookTitle}`,
          time: 'Baru saja',
          amount: settlement.totalHostPayout,
          kind: 'in',
        });
      }

      if (balanceDelta > 0) {
        setBalance((prev) => prev + balanceDelta);
      }
      if (newLedgerEntries.length > 0) {
        setLedger((prev) => [...newLedgerEntries, ...prev]);
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncHostCompleteReturnToSupabase(
          item.linkedLoanId ?? item.id,
          latePenaltyTotal,
          payload.damageDeduction,
          {
            status: 'resolved',
            reason: payload.reason,
            note: payload.note,
            claimAmount: payload.damageDeduction,
            heldAmount: 0,
            reportedAt: 'Baru saja',
            returnPhotos: payload.returnPhotos,
          }
        ).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }

      showSnackbar(
        `Sepakat! Kompensasi ${formatRupiah(settlement.totalHostPayout)} masuk saldomu & sisa ${formatRupiah(settlement.borrowerRefund)} cair ke ${item.borrower}.`
      );
    });
  };

  const handleResolveMediation = (lentId: number) => {
    const item = lentOut.find((i) => i.id === lentId);
    if (!item) return;
    runWithLoading('Menyelesaikan catatan mediasi & menutup kasus...', () => {
      const linkedLoan = loans.find(
        (l) =>
          (item.linkedLoanId !== undefined && l.id === item.linkedLoanId) ||
          l.handoverCode.toUpperCase() === item.pickupCode.toUpperCase()
      );
      setLentOut((prev) => prev.filter((entry) => entry.id !== lentId));
      if (linkedLoan) {
        setLoans((prev) => prev.filter((l) => l.id !== linkedLoan.id));
        setLoanHistory((prev) => [
          {
            id: Date.now(),
            title: linkedLoan.title,
            author: linkedLoan.author,
            owner: linkedLoan.owner,
            jurusan: linkedLoan.jurusan,
            returnedDate: 'Hari ini (Mediasi)',
            depositLocked: linkedLoan.depositLocked,
            penalty: linkedLoan.penalty,
            refunded: Math.max(0, linkedLoan.depositLocked - linkedLoan.penalty),
            returnPhotos: item.dispute?.returnPhotos,
            coverBg: linkedLoan.coverBg,
            coverAccent: linkedLoan.coverAccent,
          },
          ...prev,
        ]);
      }
      if (isSupabaseConfigured() && currentUserId) {
        void syncHostCompleteReturnToSupabase(
          item.linkedLoanId ?? item.id,
          linkedLoan?.penalty ?? 0,
          0,
          item.dispute ? { ...item.dispute, status: 'resolved' } : null
        ).then(() => {
          void hydrateFromSupabase(currentUserId);
        });
      }
      showSnackbar(
        `Mediasi "${item.bookTitle}" selesai & kasus ditutup bersama Admin Kampus.`
      );
    });
  };

  const handlePublishReaderReview = (payload: WriteReviewPayload) => {
    setWriteReviewState({
      open: false,
      prefilledBook: null,
      isPostReturnPrompt: false,
    });
    const matchedBook = findCatalogBookByTitle(books, payload.bookTitle);
    const newReview = buildReaderEditorialReview({
      bookTitle: payload.bookTitle,
      bookAuthor: payload.bookAuthor || matchedBook?.author,
      headline: payload.headline,
      body: payload.body,
      pullQuote: payload.pullQuote,
      section: payload.section,
      authorName: profile.fullName,
      authorRole: `${profile.jurusan} · ${profile.angkatan.replace('Angkatan ', '')}`,
      matchedBook,
    });

    const isPendingCuration = newReview.status === 'pending_curation';

    runWithLoading(
      isPendingCuration
        ? 'Mengirim draf ke Meja Kurasi Redaksi Kampus...'
        : 'Menerbitkan ulasanmu ke rubrik Pembaca...',
      () => {
        setEditorialReviews((prev) => [newReview, ...prev]);
        void syncReviewToSupabase(currentUserId, newReview);
        setRole('peminjam');
        setActiveTab('ulasan');
        if (scrollAreaRef.current) {
          scrollAreaRef.current.scrollTop = 0;
        }
        showSnackbar(
          isPendingCuration
            ? `Draf "${payload.bookTitle}" terkirim ke Meja Kurasi Redaksi Kampus untuk ditinjau!`
            : `Ulasanmu tentang "${payload.bookTitle}" langsung terbit di rubrik Pembaca!`
        );
      }
    );
  };

  const handleApproveReview = (reviewId: string, promoteToFeatured: boolean) => {
    const target = editorialReviews.find((r) => r.id === reviewId);
    if (!target) return;
    const nextList = approveReview(
      editorialReviews,
      reviewId,
      profile.fullName,
      promoteToFeatured
    );
    setEditorialReviews(nextList);
    const updated = nextList.find((r) => r.id === reviewId);
    if (updated) void syncReviewToSupabase(currentUserId, updated);
    if (promoteToFeatured) {
      setCurationDeskOpen(false);
    }
    showSnackbar(
      promoteToFeatured
        ? `Disetujui & diangkat ke Headline Utama Hari Ini!`
        : `Ulasan disetujui & langsung terbit di tab Ulasan.`
    );
  };

  const handleRejectReview = (reviewId: string, note: string) => {
    const target = editorialReviews.find((r) => r.id === reviewId);
    if (!target) return;
    const nextList = rejectReview(editorialReviews, reviewId, profile.fullName, note);
    setEditorialReviews(nextList);
    const updated = nextList.find((r) => r.id === reviewId);
    if (updated) void syncReviewToSupabase(currentUserId, updated);
    showSnackbar(`Draf "${target.title}" dikembalikan ke penulis (${note}).`);
  };

  const handleToggleHideReview = (
    reviewId: string,
    hide: boolean,
    reason?: string
  ) => {
    const target = editorialReviews.find((r) => r.id === reviewId);
    if (!target) return;
    const nextList = toggleHideReview(
      editorialReviews,
      reviewId,
      profile.fullName,
      hide,
      reason
    );
    setEditorialReviews(nextList);
    const updated = nextList.find((r) => r.id === reviewId);
    if (updated) void syncReviewToSupabase(currentUserId, updated);
    showSnackbar(
      hide
        ? `Ulasan "${target.title}" disembunyikan dari publik.`
        : `Ulasan "${target.title}" dipulihkan kembali ke tab Ulasan.`
    );
  };

  const handleDismissReviewReport = (reviewId: string) => {
    const nextList = dismissReviewReport(
      editorialReviews,
      reviewId,
      profile.fullName
    );
    setEditorialReviews(nextList);
    const updated = nextList.find((r) => r.id === reviewId);
    if (updated) void syncReviewToSupabase(currentUserId, updated);
    showSnackbar('Laporan ditandai selesai & artikel tetap tayang.');
  };

  const handleReportReview = (reviewId: string, reason: string) => {
    const nextList = reportReview(editorialReviews, reviewId, reason);
    setEditorialReviews(nextList);
    const updated = nextList.find((r) => r.id === reviewId);
    if (updated) void syncReviewToSupabase(currentUserId, updated);
    showSnackbar(
      `Laporan terkirim ke Kurator Kampus (${reason}). Terima kasih sudah menjaga kualitas Ulasan!`
    );
  };

  const handleToggleCollectionAvailability = (bookId: number) => {
    const target = books.find((b) => b.id === bookId);
    if (!target) return;
    const nextAvailable = !target.available;
    setBooks((prev) =>
      prev.map((b) => (b.id === bookId ? { ...b, available: nextAvailable } : b))
    );
    if (isSupabaseConfigured() && currentUserId) {
      void syncBookAvailabilityToSupabase(bookId, nextAvailable);
    }
    showSnackbar(
      nextAvailable
        ? `"${target.title}" kini Tersedia di katalog Beranda.`
        : `"${target.title}" diset Disimpan (disembunyikan dari Beranda).`
    );
  };

  const handleCreateCommunityPost = (payload: {
    type: CommunityPostType;
    bookTitle: string;
    bookAuthor: string;
    content: string;
  }) => {
    const newPost: CommunityPost = {
      id: Date.now(),
      type: payload.type,
      authorName: profile.fullName,
      authorInitials: profile.initials,
      authorJurusan: `${profile.jurusan} · ${profile.angkatan.replace('Angkatan ', '')}`,
      timeAgo: 'Baru saja',
      content: payload.content,
      bookTitle: payload.bookTitle,
      bookAuthor: payload.bookAuthor,
      likesCount: 1,
      likedByMe: true,
    };
    setCommunityPosts((prev) => [newPost, ...prev]);
    void syncCommunityPostToSupabase(currentUserId, newPost);
    showSnackbar(
      payload.type === 'request'
        ? `Request "${payload.bookTitle}" terbit & langsung muncul di radar Pustakawan!`
        : `Cerita bukumu tentang "${payload.bookTitle}" sudah dibagikan ke Komunitas.`
    );
  };

  const handleTogglePostLike = (postId: number) => {
    const target = communityPosts.find((p) => p.id === postId);
    if (!target) return;
    const nextLiked = !target.likedByMe;
    const nextCount = Math.max(0, target.likesCount + (nextLiked ? 1 : -1));
    setCommunityPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              likedByMe: nextLiked,
              likesCount: nextCount,
            }
          : post
      )
    );
    void syncCommunityPostLikeToSupabase(currentUserId, postId, nextLiked, nextCount);
  };

  const handleStartFulfillRequest = (post: CommunityPost) => {
    setFulfillingPostId(post.id);
    setAddBookPrefill({
      title: post.bookTitle,
      author: post.bookAuthor,
      requesterName: post.authorName,
    });
    setAddBookOpen(true);
  };

  const handleAddBook = (data: {
    title: string;
    author: string;
    isbn?: string;
    category: Exclude<BookCategory, 'Semua'>;
    deposit: number;
    meetup: string;
  }) => {
    const wasNewStudent = reputation.tier === 'baru';
    const reopenBookId = reopenDetailAfterAddBook;
    const targetFulfillId = fulfillingPostId;
    const isExtraCopy = books.some(
      (b) => normalizeBookTitle(b.title) === normalizeBookTitle(data.title)
    );
    setAddBookOpen(false);
    setAddBookPrefill(null);
    setFulfillingPostId(null);
    setReopenDetailAfterAddBook(null);
    const palette = MATTE_PALETTES[books.length % MATTE_PALETTES.length];
    const newId = Date.now();

    runWithLoading('Menambahkan buku ke Koleksi & Beranda...', () => {
      const createdBook: Book = {
        id: newId,
        ownerId: currentUserId,
        ownerBookId: newId,
        available: true,
        title: data.title,
        author: data.author,
        isbn: data.isbn,
        category: data.category,
        condition: 'Sangat Baik',
        owner: profile.fullName,
        initials: profile.initials,
        jurusan: profile.jurusan,
        lastActive: 'Baru saja aktif',
        meetup: data.meetup,
        deposit: data.deposit,
        duration: 7,
        borrowCount: 0,
        coverBg: palette.bg,
        coverAccent: palette.accent,
      };
      setBooks((prev) => [createdBook, ...prev]);
      void syncBookInsertToSupabase(currentUserId, createdBook).then(
        (insertedId) => {
          if (targetFulfillId !== null) {
            void syncCommunityPostFulfilledToSupabase(
              targetFulfillId,
              profile.fullName,
              insertedId
            );
          }
          if (currentUserId && isSupabaseConfigured()) {
            void hydrateFromSupabase(currentUserId);
          }
        }
      );

      if (targetFulfillId !== null) {
        setCommunityPosts((prev) =>
          prev.map((post) =>
            post.id === targetFulfillId
              ? {
                  ...post,
                  fulfilledBy: profile.fullName,
                  fulfilledBookId: newId,
                }
              : post
          )
        );
      }

      if (role === 'pustakawan' && isHostVerified && targetFulfillId === null) {
        setActiveTab('koleksi');
      }

      showSnackbar(
        targetFulfillId !== null
          ? `Keren! Request "${data.title}" terpenuhi & langsung masuk katalog Beranda.`
          : isExtraCopy
          ? `Eksemplar baru "${data.title}" digabung otomatis ke kartu katalog Beranda!`
          : wasNewStudent
          ? `"${data.title}" terbit! Reputasi naik ke Pembaca Tepercaya (akses buku langka & 2 buku terbuka).`
          : `"${data.title}" berhasil terbit di Koleksi & Beranda!`
      );
      if (reopenBookId !== null) {
        window.setTimeout(() => setDetailBookId(reopenBookId), 240);
      }
    });
  };

  const handleSaveProfile = (
    updated: Pick<
      UserProfile,
      'fullName' | 'jurusan' | 'address' | 'campusEmail' | 'personalEmail'
    >
  ) => {
    setEditProfileOpen(false);
    const previousOwnerName = profile.fullName;
    runWithLoading('Menyimpan data identitas pustakawan...', () => {
      const nextInitials = computeInitials(updated.fullName);
      const nextProfile: UserProfile = {
        ...profile,
        ...updated,
        initials: nextInitials,
        verifiedCampus: true,
      };
      setProfile(nextProfile);
      void syncProfileToSupabase(currentUserId, nextProfile);
      setBooks((prev) =>
        prev.map((book) =>
          book.owner === previousOwnerName
            ? {
                ...book,
                owner: updated.fullName,
                initials: nextInitials,
                jurusan: updated.jurusan,
              }
            : book
        )
      );
      showSnackbar('Data identitas pustakawan berhasil diperbarui.');
    });
  };

  const handleCompleteHostUpgrade = (draft: HostUpgradeDraft) => {
    const progress = evaluateHostUpgradeProgress(draft);
    if (!progress.isReadyToActivate) return;
    const palette = MATTE_PALETTES[books.length % MATTE_PALETTES.length];
    const newId = Date.now();
    const cleanedTitle = draft.bookTitle.trim();
    const cleanedAuthor = draft.bookAuthor.trim();
    const cleanedAccount = draft.payoutAccount.replace(/\D/g, '');

    runWithLoading('Memverifikasi KTM, bukti buku & akun pencairan...', () => {
      const firstBook: Book = {
        id: newId,
        ownerId: currentUserId,
        ownerBookId: newId,
        available: true,
        title: cleanedTitle,
        author: cleanedAuthor,
        category: draft.bookCategory,
        condition: 'Sangat Baik',
        owner: profile.fullName,
        initials: profile.initials,
        jurusan: profile.jurusan,
        lastActive: 'Baru saja aktif',
        meetup: draft.defaultMeetup,
        deposit: draft.bookDeposit,
        duration: 7,
        borrowCount: 0,
        coverBg: palette.bg,
        coverAccent: palette.accent,
      };
      setBooks((prev) => [firstBook, ...prev]);
      void syncBookInsertToSupabase(currentUserId, firstBook).then(() => {
        if (currentUserId && isSupabaseConfigured()) {
          void hydrateFromSupabase(currentUserId);
        }
      });

      const nextProfile: UserProfile = {
        ...profile,
        hostVerified: true,
        payoutInfo: {
          provider: draft.payoutProvider,
          accountNumber: cleanedAccount,
          defaultMeetup: draft.defaultMeetup,
          allowDropPoint: draft.allowDropPoint,
        },
      };
      setProfile(nextProfile);
      void syncProfileToSupabase(currentUserId, nextProfile);
      if (draft.ktmPhoto?.previewUrl) {
        void uploadProofPhotoToSupabase(currentUserId, 'ktm', draft.ktmPhoto.previewUrl);
      }
      setHostUpgradeDraft(createInitialHostUpgradeDraft());
      setRole('pustakawan');
      setActiveTab('koleksi');
      setHostSubTab('permintaan');
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTop = 0;
      }
      showSnackbar(
        `Selamat! Ruang Pustakawan aktif, "${cleanedTitle}" terbit & reputasi naik ke Pembaca Tepercaya.`
      );
    });
  };

  const isMainShell = isAuthenticated && !showEscrowExplainer;
  const isUlasanDark = isMainShell && activeTab === 'ulasan';
  const isPeminjamCanvas =
    isMainShell &&
    (activeTab === 'beranda' ||
      activeTab === 'pinjaman' ||
      activeTab === 'komunitas');
  const isPustakawanCanvas =
    isMainShell &&
    (activeTab === 'pustakawan' ||
      activeTab === 'koleksi' ||
      activeTab === 'dampak');

  const headerThemeClass = isUlasanDark
    ? 'bg-[#121212]/95 border-white/10'
    : 'bg-alabaster/95 border-hairline';

  const viewportBgClass = isUlasanDark
    ? 'ulasan-nyt-dark-bg'
    : isPeminjamCanvas
    ? 'peminjam-doodle-bg'
    : isPustakawanCanvas
    ? 'pustakawan-doodle-bg'
    : 'bg-alabaster';

  // Sync native Android StatusBar color & icon contrast with Alabaster Light vs NYT Dark
  useEffect(() => {
    void syncNativeStatusBar(isUlasanDark);
  }, [isUlasanDark]);

  // Handle Deep Links (pustakaone://book/12, pustakaone://tab/pinjaman, pustakaone://qris)
  const applyDeepLinkRef = useRef<(parsed: ParsedDeepLink) => void>(() => {});
  applyDeepLinkRef.current = (parsed: ParsedDeepLink) => {
    if (!isAuthenticatedRef.current) return;
    if (parsed.kind === 'book') {
      handleSwitchTab('beranda');
      setDetailBookId(parsed.bookId);
    } else if (parsed.kind === 'tab') {
      handleSwitchTab(parsed.tab);
    } else if (parsed.kind === 'qris') {
      handleOpenQris(parsed.amount ?? 50000, null);
    }
  };

  // Handle Android Hardware Back Button (closes bottom sheets first -> root tab -> exit)
  const handleHardwareBackRef = useRef<() => boolean>(() => false);
  handleHardwareBackRef.current = () => {
    if (detailBookId !== null) {
      setDetailBookId(null);
      return true;
    }
    if (qrisConfig.open) {
      setQrisConfig((prev) => ({ ...prev, open: false }));
      return true;
    }
    if (addBookOpen) {
      setAddBookOpen(false);
      return true;
    }
    if (pickupLoanId !== null) {
      setPickupLoanId(null);
      return true;
    }
    if (returnLoanId !== null) {
      setReturnLoanId(null);
      return true;
    }
    if (extendLoanId !== null) {
      setExtendLoanId(null);
      return true;
    }
    if (approveReqId !== null) {
      setApproveReqId(null);
      return true;
    }
    if (rejectReqId !== null) {
      setRejectReqId(null);
      return true;
    }
    if (rescheduleReqId !== null) {
      setRescheduleReqId(null);
      return true;
    }
    if (inspectLentId !== null) {
      setInspectLentId(null);
      return true;
    }
    if (writeReviewState.open) {
      setWriteReviewState({
        open: false,
        prefilledBook: null,
        isPostReturnPrompt: false,
      });
      return true;
    }
    if (curationDeskOpen) {
      setCurationDeskOpen(false);
      return true;
    }
    if (editProfileOpen) {
      setEditProfileOpen(false);
      return true;
    }
    if (isMainShell && activeTab !== 'beranda' && activeTab !== 'pustakawan') {
      handleSwitchTab(role === 'pustakawan' ? 'pustakawan' : 'beranda');
      return true;
    }
    return false;
  };

  // Initialize Native Android Deep Linking + Hardware Back Button
  useEffect(() => {
    let cleanup = () => {};
    void initNativeAppListeners({
      onDeepLink: (parsed) => applyDeepLinkRef.current(parsed),
      onHardwareBack: () => handleHardwareBackRef.current(),
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, []);

  // Initialize Native Android Push Notifications (FCM + 4 Notification Channels)
  useEffect(() => {
    if (!isAuthenticated) return;
    let cleanup = () => {};
    void initNativePushNotifications({
      onToken: (fcmToken) => {
        void syncDeviceFcmToken(currentUserId, fcmToken);
      },
      onForegroundNotification: (title, body) => {
        showSnackbar(`${title}: ${body}`);
      },
      onDeepLinkRoute: (route) => {
        const parsed = parseDeepLinkUrl(route);
        if (parsed.kind !== 'unknown') {
          applyDeepLinkRef.current(parsed);
        }
      },
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [isAuthenticated, currentUserId, showSnackbar]);

  return (
    <main
      aria-label="PustakaOne"
      className={`h-[100dvh] w-full ${
        isUlasanDark ? 'bg-[#121212]' : 'bg-alabaster'
      } text-obsidian relative overflow-hidden flex flex-col`}
    >
      {/* 1. SPLASH SCREEN (Standalone Apollo Emblem ONLY — No Text) */}
      {showSplash && (
        <div
          data-testid="splash-screen"
          className={`fixed inset-0 bg-alabaster z-50 flex flex-col items-center justify-between py-20 px-10 transition-opacity duration-300 ${
            splashFading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div />
          <div className="relative flex items-center justify-center w-56 h-56">
            <div className="absolute inset-0 rounded-full splash-glow" />
            <ApolloEmblem className="relative w-36 h-36" />
          </div>
          <div className="w-36 h-[3px] bg-obsidian/10 rounded-full overflow-hidden">
            <div
              key={splashKey}
              className="h-full w-full bg-forest rounded-full animate-splash-bar"
            />
          </div>
        </div>
      )}

      {!isAuthenticated && !hasSeenOnboarding ? (
        <div className="flex-1 flex flex-col overflow-hidden safe-top safe-bottom">
          <OnboardingScreen
            onComplete={(targetMode) => {
              try {
                localStorage.setItem('pustakaone_seen_onboarding', '1');
              } catch {
                // Ignore
              }
              setAuthInitialMode(targetMode);
              setHasSeenOnboarding(true);
            }}
            onRunWithLoading={(msg, action, quoteIdx) =>
              runWithLoading(msg, action, quoteIdx)
            }
          />
        </div>
      ) : !isAuthenticated ? (
        <div className="flex-1 flex flex-col overflow-hidden safe-top safe-bottom">
          <AuthScreen
            key={authInitialMode}
            defaultProfile={profile}
            initialMode={authInitialMode}
            onAuthenticated={handleAuthenticated}
            onRunWithLoading={(msg, action, quoteIdx) =>
              runWithLoading(msg, action, quoteIdx)
            }
            onShowSnackbar={showSnackbar}
          />
        </div>
      ) : showEscrowExplainer ? (
        <div className="flex-1 flex flex-col overflow-hidden safe-top safe-bottom">
          <EscrowExplainerScreen
            userName={profile.fullName}
            onComplete={handleFinishEscrowExplainer}
            onRunWithLoading={(msg, action, quoteIdx) =>
              runWithLoading(msg, action, quoteIdx)
            }
          />
        </div>
      ) : (
        <>
          {/* 2. TOP APP BAR (Standalone 32x32 Apollo Emblem + Role Switcher + Safe Area Top) */}
          <header
            className={`relative safe-top px-4 py-2 ${headerThemeClass} transition-colors duration-300 backdrop-blur-sm border-b flex items-center justify-between z-20 shrink-0`}
          >
                <button
                  type="button"
                  onClick={() => handleSwitchTab('beranda')}
                  aria-label="Kembali ke Beranda"
                  className={`tactile flex items-center justify-center transition-colors ${
                    isUlasanDark
                      ? 'w-9 h-9 rounded-full bg-[#EAE5DA] ring-1 ring-white/15 hover:bg-[#F5F2EA]'
                      : 'w-10 h-10 rounded-xl hover:bg-obsidian/[0.04]'
                  }`}
                >
                  <ApolloEmblem className={isUlasanDark ? 'w-7 h-7' : 'w-8 h-8'} />
                </button>

                <div
                  className={`relative grid grid-cols-2 p-1 rounded-full border w-[198px] transition-colors duration-300 ${
                    isUlasanDark
                      ? 'bg-white/[0.07] border-white/10'
                      : 'bg-obsidian/[0.06] border-hairline'
                  }`}
                  role="tablist"
                  aria-label="Pilih Peran"
                >
                  <div
                    className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full transition-transform duration-300 ${
                      isUlasanDark
                        ? 'bg-[#262624] shadow-sm'
                        : 'bg-surface shadow-[var(--shadow-card)]'
                    }`}
                    style={{
                      transform:
                        role === 'pustakawan'
                          ? 'translateX(100%)'
                          : 'translateX(0%)',
                    }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === 'peminjam'}
                    onClick={() => handleSetRole('peminjam')}
                    className={`relative z-10 py-1.5 text-[11.5px] text-center transition-colors whitespace-nowrap ${
                      role === 'peminjam'
                        ? isUlasanDark
                          ? 'font-bold text-[#F5F3EE]'
                          : 'font-bold text-forest'
                        : isUlasanDark
                        ? 'font-semibold text-[#9A968E]'
                        : 'font-semibold text-slate-muted'
                    }`}
                  >
                    Peminjam
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === 'pustakawan'}
                    onClick={() => handleSetRole('pustakawan')}
                    className={`relative z-10 py-1.5 text-[11.5px] text-center transition-colors whitespace-nowrap ${
                      role === 'pustakawan'
                        ? isUlasanDark
                          ? 'font-bold text-[#F5F3EE]'
                          : 'font-bold text-forest'
                        : isUlasanDark
                        ? 'font-semibold text-[#9A968E]'
                        : 'font-semibold text-slate-muted'
                    }`}
                  >
                    Pustakawan
                  </button>
                </div>

                {navLoading && (
                  <div
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden ${
                      isUlasanDark ? 'bg-white/15' : 'bg-forest/20'
                    }`}
                  >
                    <div
                      className={`h-full w-full animate-splash-bar ${
                        isUlasanDark ? 'bg-[#D46A4C]' : 'bg-forest'
                      }`}
                    />
                  </div>
                )}
              </header>

              {/* MAIN SCROLLABLE VIEWPORT */}
              <div
                ref={scrollAreaRef}
                data-testid="main-scroll-viewport"
                className={`flex-1 overflow-y-auto no-scrollbar ${
                  isUlasanDark ? 'px-0 pt-0 pb-28' : 'px-4 pt-4 pb-36'
                } ${viewportBgClass} transition-colors duration-300`}
              >
                {activeTab === 'beranda' && (
                  <BerandaTab
                    isLoading={catalogLoading}
                    reputation={reputation}
                    allBooks={books}
                    searchQuery={searchQuery}
                    selectedCategory={selectedCategory}
                    books={filteredBooks}
                    onSearchChange={setSearchQuery}
                    onCategoryChange={setSelectedCategory}
                    onOpenBookDetail={(id) => setDetailBookId(id)}
                    onOpenAddBook={() => setAddBookOpen(true)}
                    onRefreshCatalog={() => triggerSkeletonLoad(true)}
                  />
                )}

                {activeTab === 'pinjaman' && (
                  <PinjamanTab
                    lockedTotal={lockedTotal}
                    loans={loans}
                    history={loanHistory}
                    subTab={loanSubTab}
                    onSubTabChange={setLoanSubTab}
                    onOpenPickup={(id) => setPickupLoanId(id)}
                    onOpenReturn={(id) => setReturnLoanId(id)}
                    onOpenExtend={(id) => setExtendLoanId(id)}
                    onCancelPending={handleCancelPendingLoan}
                  />
                )}

                {activeTab === 'komunitas' && (
                  <KomunitasTab
                    posts={communityPosts}
                    books={books}
                    onCreatePost={handleCreateCommunityPost}
                    onToggleLike={handleTogglePostLike}
                    onOpenBookDetail={(id) => setDetailBookId(id)}
                  />
                )}

                {activeTab === 'ulasan' && (
                  <UlasanTab
                    books={books}
                    reviews={editorialReviews}
                    pendingCurationCount={pendingCurationCount}
                    reportedCount={reportedReviewsCount}
                    onOpenBookDetail={(id) => setDetailBookId(id)}
                    onOpenWriteReview={() =>
                      setWriteReviewState({
                        open: true,
                        prefilledBook: null,
                        isPostReturnPrompt: false,
                      })
                    }
                    onOpenCurationDesk={() => setCurationDeskOpen(true)}
                    onReportReview={handleReportReview}
                    onShowSnackbar={showSnackbar}
                  />
                )}

                {(activeTab === 'pustakawan' ||
                  activeTab === 'koleksi' ||
                  activeTab === 'dampak') &&
                  (!isHostVerified ? (
                    <PustakawanUpgradeGate
                      profile={profile}
                      draft={hostUpgradeDraft}
                      onChangeDraft={setHostUpgradeDraft}
                      onCompleteActivation={handleCompleteHostUpgrade}
                      onBackToBorrower={() => handleSetRole('peminjam')}
                    />
                  ) : activeTab === 'pustakawan' ? (
                    <PustakawanTab
                      requests={requests}
                      lentOut={lentOut}
                      myCollection={myCollection}
                      subTab={hostSubTab}
                      onSubTabChange={setHostSubTab}
                      onApproveRequest={(id) => setApproveReqId(id)}
                      onOpenReject={(id) => setRejectReqId(id)}
                      onOpenReschedule={(id) => setRescheduleReqId(id)}
                      onOpenInspect={(id) => setInspectLentId(id)}
                      onResolveMediation={handleResolveMediation}
                    />
                  ) : activeTab === 'koleksi' ? (
                    <KoleksiTab
                      myCollection={myCollection}
                      onToggleAvailability={handleToggleCollectionAvailability}
                      onOpenAddBook={() => {
                        setAddBookPrefill(null);
                        setFulfillingPostId(null);
                        setAddBookOpen(true);
                      }}
                    />
                  ) : (
                    <DampakTab
                      profile={profile}
                      myCollection={myCollection}
                      requests={requests}
                      lentOut={lentOut}
                      ledger={ledger}
                      communityPosts={communityPosts}
                      onFulfillRequest={handleStartFulfillRequest}
                    />
                  ))}

                {activeTab === 'profil' && (
                  <ProfilTab
                    profile={profile}
                    reputation={reputation}
                    isHostVerified={isHostVerified}
                    hostUpgradeCompletedCount={hostUpgradeProgress.completedCount}
                    balance={balance}
                    locked={lockedTotal}
                    subTab={profileSubTab}
                    ledger={ledger}
                    onSubTabChange={setProfileSubTab}
                    onOpenQris={(amt) => handleOpenQris(amt, null)}
                    onOpenAddBook={() => {
                      setAddBookPrefill(null);
                      setFulfillingPostId(null);
                      setAddBookOpen(true);
                    }}
                    onOpenHostUpgrade={() => handleSetRole('pustakawan')}
                    onOpenEscrowGuide={() => setShowEscrowExplainer(true)}
                    onContactHelp={() =>
                      showSnackbar(
                        'Bantuan Komunitas: Loket Perpustakaan Pusat Lt. 1 · bantuan@pustakaone.id (08.00–17.00 WIB).'
                      )
                    }
                    onOpenEditProfile={() => setEditProfileOpen(true)}
                    onLogout={handleLogout}
                  />
                )}
              </div>

              {/* FLOATING "+ TAMBAH BUKU" FAB (Visible only on verified Pustakawan operational tab) */}
              {activeTab === 'pustakawan' && isHostVerified && (
                <button
                  type="button"
                  onClick={() => {
                    setAddBookPrefill(null);
                    setFulfillingPostId(null);
                    setAddBookOpen(true);
                  }}
                  className="tactile fixed right-4 fab-safe-bottom z-20 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold shadow-[var(--shadow-dock)] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Tambah Buku</span>
                </button>
              )}

              {/* FLOATING GLASSMORPHIC ROLE-ADAPTIVE BOTTOM DOCK */}
              <nav
                aria-label="Navigasi Utama"
                data-testid="bottom-nav-dock"
                className={`${
                  isUlasanDark
                    ? 'glass-dock-dark border border-white/10'
                    : 'glass-dock shadow-[var(--shadow-dock)] border border-white/75'
                } fixed dock-safe-bottom left-3.5 right-3.5 h-[62px] rounded-full px-1.5 flex items-center justify-around z-20 transition-colors duration-300`}
              >
                {(role === 'peminjam'
                  ? ([
                      { id: 'beranda', label: 'Beranda', icon: BookOpen, alert: false },
                      { id: 'pinjaman', label: 'Pinjaman', icon: Clock, alert: hasLateLoan },
                      {
                        id: 'komunitas',
                        label: 'Komunitas',
                        icon: MessageSquareText,
                        alert: false,
                      },
                      { id: 'ulasan', label: 'Ulasan', icon: Newspaper, alert: false },
                      { id: 'profil', label: 'Profil', icon: User, alert: false },
                    ] as const)
                  : ([
                      {
                        id: 'pustakawan',
                        label: 'Pustakawan',
                        icon: Package,
                        alert: hasPendingRequest,
                      },
                      { id: 'koleksi', label: 'Koleksi', icon: Library, alert: false },
                      {
                        id: 'dampak',
                        label: 'Dampak',
                        icon: HeartHandshake,
                        alert: hasOpenBookRequest,
                      },
                      { id: 'profil', label: 'Profil', icon: User, alert: false },
                    ] as const)
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const isFiveTab = role === 'peminjam';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`nav-tab-${item.id}`}
                      onClick={() => handleSwitchTab(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`tactile relative flex flex-col items-center justify-center gap-0.5 ${
                        isFiveTab ? 'px-2.5' : 'px-3.5'
                      } py-1.5 rounded-full min-h-[44px] ${
                        active
                          ? isUlasanDark
                            ? 'bg-white/[0.13] text-[#F5F3EE]'
                            : 'bg-forest-soft text-forest'
                          : isUlasanDark
                          ? 'text-[#928E86] hover:text-[#F2F0EB]'
                          : 'text-slate-muted hover:text-obsidian'
                      }`}
                    >
                      {item.alert && (
                        <span
                          className={`absolute top-1.5 ${
                            isFiveTab ? 'right-2' : 'right-3'
                          } w-2 h-2 rounded-full ring-2 ${
                            isUlasanDark ? 'ring-[#181817]' : 'ring-white'
                          } ${
                            item.id === 'pinjaman'
                              ? 'bg-crimson'
                              : 'bg-terracotta-coral'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <Icon className="w-[17px] h-[17px]" />
                      <span
                        className={`text-[9.5px] whitespace-nowrap ${
                          active ? 'font-bold' : 'font-semibold'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </>
          )}

          {/* BOTTOM SHEETS */}
          <BookDetailSheet
            book={detailBook}
            copies={detailBookCopies}
            balance={balance}
            reputation={reputation}
            currentUserName={profile.fullName}
            currentUserId={currentUserId}
            onClose={() => setDetailBookId(null)}
            onStartShortfallTopup={handleStartShortfallTopup}
            onSubmitBorrow={handleSubmitBorrow}
            onOpenAddBookForTier={() => {
              setReopenDetailAfterAddBook(detailBookId);
              setDetailBookId(null);
              setAddBookPrefill(null);
              setFulfillingPostId(null);
              setAddBookOpen(true);
            }}
          />

          <QrisTopupSheet
            open={qrisConfig.open}
            initialAmount={qrisConfig.amount}
            customShortfall={qrisConfig.shortfall}
            userId={currentUserId}
            onClose={() => setQrisConfig((prev) => ({ ...prev, open: false }))}
            onVerify={handleVerifyQris}
          />

          <AddBookSheet
            open={addBookOpen}
            existingBooks={books}
            prefill={addBookPrefill}
            onClose={() => {
              setAddBookOpen(false);
              setAddBookPrefill(null);
              setFulfillingPostId(null);
              setReopenDetailAfterAddBook(null);
            }}
            onSubmit={handleAddBook}
          />

          <PickupHandoverSheet
            loan={pickupLoan}
            onClose={() => setPickupLoanId(null)}
            onCopyCode={(code) =>
              copyTextSafely(code, `Kode ${code} berhasil disalin.`)
            }
            onUpdateCheckIn={handleUpdateLoanCheckIn}
            onConfirmPickup={handleConfirmPickup}
          />

          <ReturnHandoverSheet
            loan={returnLoan}
            onClose={() => setReturnLoanId(null)}
            onCopyCode={(code) =>
              copyTextSafely(code, `Kode ${code} berhasil disalin.`)
            }
            onUpdateCheckIn={handleUpdateLoanCheckIn}
            onConfirmReturn={handleConfirmReturn}
          />

          <ExtendLoanSheet
            loan={extendLoan}
            onClose={() => setExtendLoanId(null)}
            onConfirmExtend={handleConfirmExtend}
          />

          <ApproveHandoverSheet
            request={approveRequest}
            onClose={() => setApproveReqId(null)}
            onConfirmApprove={handleConfirmApproveRequest}
          />

          <RejectRequestSheet
            request={rejectRequest}
            onClose={() => setRejectReqId(null)}
            onConfirmReject={handleConfirmReject}
          />

          <RescheduleMeetupSheet
            request={rescheduleRequest}
            onClose={() => setRescheduleReqId(null)}
            onConfirmReschedule={handleConfirmReschedule}
          />

          <InspectReturnSheet
            lentBook={inspectLent}
            onClose={() => setInspectLentId(null)}
            onConfirmRelease={handleConfirmInspectRelease}
            onReportDispute={handleReportInspectDispute}
          />

          <WriteReviewSheet
            open={writeReviewState.open}
            books={books}
            prefilledBook={writeReviewState.prefilledBook}
            isPostReturnPrompt={writeReviewState.isPostReturnPrompt}
            onClose={() =>
              setWriteReviewState({
                open: false,
                prefilledBook: null,
                isPostReturnPrompt: false,
              })
            }
            onPublish={handlePublishReaderReview}
          />

          <CurationDeskSheet
            open={curationDeskOpen}
            reviews={editorialReviews}
            curatorName={profile.fullName}
            onClose={() => setCurationDeskOpen(false)}
            onApprove={handleApproveReview}
            onReject={handleRejectReview}
            onToggleHide={handleToggleHideReview}
            onDismissReport={handleDismissReviewReport}
          />

          <EditProfileSheet
            open={editProfileOpen}
            profile={profile}
            onClose={() => setEditProfileOpen(false)}
            onSave={handleSaveProfile}
          />

          {/* LOADING MODAL OVERLAY */}
          {loadingModal && (
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-0 bg-obsidian/45 backdrop-blur-[3px] z-50 flex items-center justify-center px-7"
            >
              <div className="w-full max-w-[270px] rounded-[24px] bg-surface p-6 shadow-[var(--shadow-sheet)] flex flex-col items-center text-center">
                <Loader2 className="w-9 h-9 text-forest animate-spin mb-3.5" />
                <p className="text-[13.5px] font-bold text-obsidian leading-snug">
                  {loadingModal.message}
                </p>
                {loadingModal.quoteIndex !== undefined ? (
                  <p className="text-[11px] text-slate-muted mt-2 italic leading-relaxed">
                    “{LOADING_QUOTES[loadingModal.quoteIndex % LOADING_QUOTES.length].text}”
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-muted mt-1">
                    Mohon tunggu sebentar
                  </p>
                )}
              </div>
            </div>
          )}

          {/* MATERIAL 3 SNACKBAR TOAST */}
          {snackbarMessage && (() => {
            const hasSheetOverlay =
              !isAuthenticated ||
              showEscrowExplainer ||
              Boolean(detailBook) ||
              qrisConfig.open ||
              addBookOpen ||
              Boolean(pickupLoan) ||
              Boolean(returnLoan) ||
              Boolean(extendLoan) ||
              Boolean(approveRequest) ||
              Boolean(rejectRequest) ||
              Boolean(rescheduleRequest) ||
              Boolean(inspectLent) ||
              writeReviewState.open ||
              curationDeskOpen ||
              editProfileOpen;

            const positionClass = hasSheetOverlay
              ? 'top-[calc(14px+env(safe-area-inset-top,0px))]'
              : isUlasanDark
              ? 'bottom-[calc(86px+env(safe-area-inset-bottom,0px))]'
              : 'top-[calc(68px+env(safe-area-inset-top,0px))]';

            return (
              <div
                role="status"
                aria-live="polite"
                className={`fixed ${positionClass} left-4 right-4 ${
                  isUlasanDark
                    ? 'bg-[#1D1D1B] border border-white/15 text-[#F5F3EE]'
                    : 'bg-obsidian text-white'
                } px-4 py-3 rounded-2xl shadow-[var(--shadow-dock)] z-50 flex items-center justify-between gap-3`}
              >
                <span className="text-[12px] font-medium leading-snug">
                  {snackbarMessage}
                </span>
                <button
                  type="button"
                  onClick={() => setSnackbarMessage(null)}
                  className="text-[11.5px] font-bold text-terracotta-coral shrink-0"
                >
                  OK
                </button>
              </div>
            );
          })()}
    </main>
  );
}
