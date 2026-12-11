import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLateDayPenalty,
  calculateEscrowSplit,
  calculateShortfall,
  computeHostProtectedEscrow,
  computeInitials,
  computeTotalLockedEscrow,
  DAILY_LATE_PENALTY,
  filterCatalogBooks,
  formatCountdown,
  formatRupiah,
  sortActiveLoansOverdueFirst,
  validateNewBookInput,
  validateProfileInput,
} from './escrow';
import type { Book, BorrowRequest, LentBook, Loan } from '../types/pustaka';

test('formatRupiah formats positive, negative, and zero IDR values consistently', () => {
  assert.equal(formatRupiah(120000), 'Rp 120.000');
  assert.equal(formatRupiah(-10000), '-Rp 10.000');
  assert.equal(formatRupiah(0), 'Rp 0');
});

test('calculateShortfall computes Poka-Yoke deposit shortfall', () => {
  assert.equal(calculateShortfall(120000, 150000), 30000);
  assert.equal(calculateShortfall(150000, 150000), 0);
  assert.equal(calculateShortfall(200000, 60000), 0);
});

test('calculateEscrowSplit computes refundable balance and clamped percentages', () => {
  const split = calculateEscrowSplit(40000, 10000);
  assert.equal(split.refundable, 30000);
  assert.equal(split.penalty, 10000);
  assert.equal(split.penaltyPct, 25);
  assert.equal(split.refundPct, 75);

  const capped = calculateEscrowSplit(40000, 55000);
  assert.equal(capped.refundable, 0);
  assert.equal(capped.penalty, 40000);
  assert.equal(capped.penaltyPct, 100);
  const freeOverdue = calculateEscrowSplit(0, 30000);
  assert.equal(freeOverdue.refundable, 0);
  assert.equal(freeOverdue.penalty, 30000);
  assert.equal(freeOverdue.penaltyPct, 100);
  assert.equal(freeOverdue.refundPct, 0);
});

test('applyLateDayPenalty uses Rp 15.000/day default, supports free Rp 0 loans, and caps deposit-backed loans', () => {
  assert.equal(DAILY_LATE_PENALTY, 15000);

  const freeLoan: Loan = {
    id: 2,
    title: 'Free Book',
    author: 'Author',
    owner: 'Owner',
    jurusan: 'SI',
    pickup: 'Lobby',
    handoverCode: 'PST-2000',
    status: 'late',
    daysLeft: 0,
    totalDays: 7,
    dueDateLabel: '24 Nov 2026',
    extended: false,
    depositLocked: 0,
    lateDays: 2,
    penalty: 30000,
    coverBg: '#1B3B36',
    coverAccent: '#D4A373',
  };

  const freeRes = applyLateDayPenalty(freeLoan);
  assert.equal(freeRes.deductedAmount, 15000);
  assert.equal(freeRes.updatedLoan.lateDays, 3);
  assert.equal(freeRes.updatedLoan.penalty, 45000);

  const baseLoan: Loan = {
    ...freeLoan,
    id: 1,
    depositLocked: 12000,
    penalty: 10000,
  };

  const { updatedLoan, deductedAmount } = applyLateDayPenalty(baseLoan, 5000);
  assert.equal(deductedAmount, 2000);
  assert.equal(updatedLoan.lateDays, 3);
  assert.equal(updatedLoan.penalty, 12000);
  assert.equal(updatedLoan.status, 'late');
});

test('computeTotalLockedEscrow and computeHostProtectedEscrow sum deposits accurately', () => {
  const loans: Loan[] = [
    {
      id: 1,
      title: 'A',
      author: 'A',
      owner: 'O',
      jurusan: 'J',
      pickup: 'P',
      handoverCode: 'PST-1',
      status: 'active',
      daysLeft: 4,
      totalDays: 7,
      dueDateLabel: '30 Nov',
      extended: false,
      depositLocked: 30000,
      lateDays: 0,
      penalty: 0,
      coverBg: '#000',
      coverAccent: '#fff',
    },
    {
      id: 2,
      title: 'B',
      author: 'B',
      owner: 'O',
      jurusan: 'J',
      pickup: 'P',
      handoverCode: 'PST-2',
      status: 'late',
      daysLeft: 0,
      totalDays: 7,
      dueDateLabel: '24 Nov',
      extended: false,
      depositLocked: 40000,
      lateDays: 2,
      penalty: 10000,
      coverBg: '#000',
      coverAccent: '#fff',
    },
  ];
  assert.equal(computeTotalLockedEscrow(loans), 70000);
  const sorted = sortActiveLoansOverdueFirst(loans);
  assert.equal(sorted[0].id, 2);

  const reqs: BorrowRequest[] = [
    {
      id: 1,
      borrower: 'Dimas',
      initials: 'DP',
      jurusan: 'SI',
      trustText: '98%',
      bookTitle: 'Clean Architecture',
      bookAuthor: 'Martin',
      duration: 7,
      meetup: 'Lobby',
      deposit: 60000,
      status: 'pending',
      coverBg: '#000',
      coverAccent: '#fff',
    },
    {
      id: 2,
      borrower: 'Rejected',
      initials: 'RJ',
      jurusan: 'SI',
      trustText: '90%',
      bookTitle: 'Other',
      bookAuthor: 'Other',
      duration: 7,
      meetup: 'Lobby',
      deposit: 50000,
      status: 'rejected',
      coverBg: '#000',
      coverAccent: '#fff',
    },
  ];
  const lentOut: LentBook[] = [
    {
      id: 10,
      bookTitle: 'Money',
      bookAuthor: 'Housel',
      borrower: 'Bagas',
      initials: 'BP',
      jurusan: 'TI',
      daysLeft: 3,
      lateDays: 0,
      dueLabel: 'Sisa 3 Hari',
      pickupCode: 'PST-7721',
      deposit: 80000,
      meetup: 'Perpus',
      coverBg: '#000',
      coverAccent: '#fff',
    },
  ];
  assert.equal(computeHostProtectedEscrow(reqs, lentOut), 140000);
});

test('filterCatalogBooks excludes unavailable books and filters by category and search query', () => {
  const books: Book[] = [
    {
      id: 1,
      ownerBookId: 501,
      available: true,
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      category: 'Teknologi',
      condition: 'Baik',
      owner: 'Raka Pratama',
      initials: 'RP',
      jurusan: 'Sistem Informasi',
      lastActive: 'Aktif',
      meetup: 'Fasilkom',
      deposit: 60000,
      duration: 7,
      borrowCount: 5,
      coverBg: '#1B3B36',
      coverAccent: '#D4A373',
    },
    {
      id: 2,
      ownerBookId: 502,
      available: false,
      title: 'Laut Bercerita',
      author: 'Leila S. Chudori',
      category: 'Fiksi',
      condition: 'Baik',
      owner: 'Raka Pratama',
      initials: 'RP',
      jurusan: 'Sistem Informasi',
      lastActive: 'Aktif',
      meetup: 'FISIP',
      deposit: 35000,
      duration: 7,
      borrowCount: 5,
      coverBg: '#16324F',
      coverAccent: '#CBD5E1',
    },
  ];

  assert.equal(filterCatalogBooks(books, 'Semua', '').length, 1);
  assert.equal(filterCatalogBooks(books, 'Teknologi', 'martin').length, 1);
  assert.equal(filterCatalogBooks(books, 'Bisnis', '').length, 0);
});

test('validators enforce required fields and Unsri campus email format', () => {
  assert.ok(validateNewBookInput({ title: '', author: 'A', deposit: 50000 }));
  assert.ok(validateNewBookInput({ title: 'Buku', author: 'Penulis', deposit: 5000 }));
  assert.equal(validateNewBookInput({ title: 'Filosofi Teras', author: 'Henry', deposit: 45000 }), null);

  assert.ok(
    validateProfileInput({
      fullName: 'Raka Pratama',
      jurusan: 'Sistem Informasi',
      address: 'Indralaya',
      campusEmail: 'raka@gmail.com',
      personalEmail: 'raka@gmail.com',
    })
  );
  assert.equal(
    validateProfileInput({
      fullName: 'Raka Pratama',
      jurusan: 'Sistem Informasi',
      address: 'Indralaya',
      campusEmail: '09031282429001@student.unsri.ac.id',
      personalEmail: 'raka.pratama@gmail.com',
    }),
    null
  );
  assert.equal(computeInitials('Raka Pratama'), 'RP');
  assert.equal(formatCountdown(899), '14:59');
});

test('sortActiveLoansOverdueFirst includes late, return_pending, and active while excluding pending/approved', () => {
  const base: Omit<Loan, 'id' | 'status' | 'lateDays'> = {
    title: 'Book',
    author: 'Author',
    owner: 'Owner',
    jurusan: 'SI',
    pickup: 'Lobby',
    handoverCode: 'PST-9999',
    daysLeft: 3,
    totalDays: 7,
    dueDateLabel: '3 Des',
    extended: false,
    depositLocked: 50000,
    penalty: 0,
    coverBg: '#000',
    coverAccent: '#fff',
  };
  const sorted = sortActiveLoansOverdueFirst([
    { ...base, id: 1, status: 'pending', lateDays: 0 },
    { ...base, id: 2, status: 'approved', lateDays: 0 },
    { ...base, id: 3, status: 'active', lateDays: 0 },
    { ...base, id: 4, status: 'return_pending', lateDays: 0 },
    { ...base, id: 5, status: 'late', lateDays: 2 },
  ]);
  assert.deepEqual(
    sorted.map((l) => l.id),
    [5, 4, 3]
  );
});
