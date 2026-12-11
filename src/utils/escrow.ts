import type {
  Book,
  BookCategory,
  BorrowRequest,
  LentBook,
  Loan,
  UserProfile,
} from '../types/pustaka';

export const DAILY_LATE_PENALTY = 15000;

export function formatRupiah(amount: number): string {
  const prefix = amount < 0 ? '-Rp ' : 'Rp ';
  const rounded = Math.round(Math.abs(amount));
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${prefix}${formatted}`;
}

export function calculateShortfall(balance: number, requiredDeposit: number): number {
  return Math.max(0, requiredDeposit - balance);
}

export interface EscrowSplit {
  refundable: number;
  penalty: number;
  penaltyPct: number;
  refundPct: number;
}

export function calculateEscrowSplit(depositLocked: number, penalty: number): EscrowSplit {
  const safeDeposit = Math.max(0, depositLocked);
  const safePenalty = Math.max(0, penalty);
  if (safeDeposit === 0) {
    return {
      refundable: 0,
      penalty: safePenalty,
      penaltyPct: safePenalty > 0 ? 100 : 0,
      refundPct: safePenalty > 0 ? 0 : 100,
    };
  }
  const clampedPenalty = Math.min(safeDeposit, safePenalty);
  const refundable = Math.max(0, safeDeposit - clampedPenalty);
  const penaltyPct = Math.min(100, Math.round((clampedPenalty / safeDeposit) * 100));
  const refundPct = 100 - penaltyPct;
  return {
    refundable,
    penalty: clampedPenalty,
    penaltyPct,
    refundPct,
  };
}

export function applyLateDayPenalty(
  loan: Loan,
  dailyPenalty: number = DAILY_LATE_PENALTY
): { updatedLoan: Loan; deductedAmount: number } {
  const currentPenalty = Math.max(0, loan.penalty);
  const deductedAmount =
    loan.depositLocked <= 0
      ? Math.max(0, dailyPenalty)
      : Math.min(Math.max(0, dailyPenalty), Math.max(0, loan.depositLocked - currentPenalty));
  const updatedLoan: Loan = {
    ...loan,
    status: 'late',
    daysLeft: 0,
    lateDays: loan.lateDays + 1,
    penalty: currentPenalty + deductedAmount,
  };
  return { updatedLoan, deductedAmount };
}

export function computeTotalLockedEscrow(loans: Loan[]): number {
  return loans.reduce((sum, loan) => sum + loan.depositLocked, 0);
}

export function computeHostProtectedEscrow(
  requests: BorrowRequest[],
  lentOut: LentBook[]
): number {
  const pendingTotal = requests
    .filter((req) => req.status === 'pending')
    .reduce((sum, req) => sum + req.deposit, 0);
  const lentTotal = lentOut.reduce((sum, item) => sum + item.deposit, 0);
  return pendingTotal + lentTotal;
}

export function sortActiveLoansOverdueFirst(loans: Loan[]): Loan[] {
  const rank = (status: Loan['status']): number => {
    if (status === 'late') return 0;
    if (status === 'return_pending') return 1;
    return 2;
  };
  return loans
    .filter(
      (loan) =>
        loan.status === 'active' ||
        loan.status === 'late' ||
        loan.status === 'return_pending'
    )
    .sort((a, b) => {
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return b.lateDays - a.lateDays;
    });
}

export function filterCatalogBooks(
  books: Book[],
  category: BookCategory,
  query: string,
  ownerFilter: string = 'Semua'
): Book[] {
  const normalizedQuery = query.toLowerCase().trim();
  const normalizedOwner = ownerFilter.trim();
  return books.filter((book) => {
    if (!book.available) return false;
    const matchesCategory = category === 'Semua' || book.category === category;
    if (!matchesCategory) return false;
    const matchesOwner =
      !normalizedOwner || normalizedOwner === 'Semua' || book.owner === normalizedOwner;
    if (!matchesOwner) return false;
    if (!normalizedQuery) return true;
    return (
      book.title.toLowerCase().includes(normalizedQuery) ||
      book.author.toLowerCase().includes(normalizedQuery) ||
      book.jurusan.toLowerCase().includes(normalizedQuery) ||
      book.owner.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function computeInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P1';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function validateNewBookInput(input: {
  title: string;
  author: string;
  deposit: number;
  meetup?: string;
}): string | null {
  if (!input.title.trim() || input.title.trim().length < 2) {
    return 'Judul buku minimal 2 karakter.';
  }
  if (!input.author.trim() || input.author.trim().length < 2) {
    return 'Nama penulis minimal 2 karakter.';
  }
  if (!Number.isFinite(input.deposit) || input.deposit < 15000) {
    return 'Nominal deposit escrow minimal Rp 15.000.';
  }
  if (input.deposit > 500000) {
    return 'Nominal deposit escrow maksimal Rp 500.000.';
  }
  return null;
}

export function validateProfileInput(profile: Pick<UserProfile, 'fullName' | 'jurusan' | 'address' | 'campusEmail' | 'personalEmail'>): string | null {
  if (!profile.fullName.trim() || profile.fullName.trim().length < 2) {
    return 'Nama lengkap wajib diisi.';
  }
  if (!profile.jurusan.trim()) {
    return 'Jurusan wajib diisi.';
  }
  if (!profile.address.trim()) {
    return 'Alamat domisili wajib diisi.';
  }
  const campusEmail = profile.campusEmail.trim().toLowerCase();
  if (!campusEmail.endsWith('@student.unsri.ac.id') && !campusEmail.endsWith('@unsri.ac.id')) {
    return 'Email kampus harus menggunakan domain @student.unsri.ac.id atau @unsri.ac.id.';
  }
  const personalEmail = profile.personalEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) {
    return 'Format email asli tidak valid.';
  }
  return null;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}
