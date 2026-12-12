import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areHandoverPhotosComplete,
  calculatePenaltyDistribution,
  checkBookBorrowEligibility,
  countUploadedHandoverPhotos,
  createEmptyHandoverPhotos,
  DAILY_HOST_COMPENSATION,
  DAILY_OPS_CONTRIBUTION,
  evaluateReputationProfile,
  getBookAccessTier,
} from './communityRules';

test('calculatePenaltyDistribution splits late fees 80% Pustakawan and 20% Kas Operasional', () => {
  assert.equal(DAILY_HOST_COMPENSATION, 12000);
  assert.equal(DAILY_OPS_CONTRIBUTION, 3000);

  const oneDay = calculatePenaltyDistribution(15000);
  assert.equal(oneDay.hostShare, 12000);
  assert.equal(oneDay.opsShare, 3000);
  assert.equal(oneDay.hostShare + oneDay.opsShare, 15000);
  assert.equal(oneDay.hostPct, 80);
  assert.equal(oneDay.opsPct, 20);

  const twoDays = calculatePenaltyDistribution(30000);
  assert.equal(twoDays.hostShare, 24000);
  assert.equal(twoDays.opsShare, 6000);

  const zero = calculatePenaltyDistribution(0);
  assert.equal(zero.hostShare, 0);
  assert.equal(zero.opsShare, 0);
});

test('Give-to-Get reputation restricts new students to 1 standard book and unlocks via on-time return or book listing', () => {
  assert.equal(getBookAccessTier(40000), 'standar');
  assert.equal(getBookAccessTier(60000), 'standar');
  assert.equal(getBookAccessTier(65000), 'langka');
  assert.equal(getBookAccessTier(150000), 'langka');

  // New student: 0 returns, 0 books
  const newStudent = evaluateReputationProfile({
    onTimeReturns: 0,
    contributedBooks: 0,
    activeLoansCount: 0,
  });
  assert.equal(newStudent.tier, 'baru');
  assert.equal(newStudent.maxConcurrentLoans, 1);
  assert.equal(newStudent.canBorrowRare, false);

  // Can borrow 1st standard book
  const stdOk = checkBookBorrowEligibility(
    { title: 'Atomic Habits', deposit: 40000 },
    newStudent
  );
  assert.equal(stdOk.allowed, true);
  assert.equal(stdOk.bookTier, 'standar');

  // Blocked from borrowing rare/import book
  const rareBlocked = checkBookBorrowEligibility(
    { title: 'Designing Data-Intensive Apps', deposit: 150000 },
    newStudent
  );
  assert.equal(rareBlocked.allowed, false);
  assert.equal(rareBlocked.blockReason, 'rare_locked');

  // Blocked from borrowing 2nd book while 1 active
  const newStudentAtQuota = evaluateReputationProfile({
    onTimeReturns: 0,
    contributedBooks: 0,
    activeLoansCount: 1,
  });
  const secondBlocked = checkBookBorrowEligibility(
    { title: 'Clean Architecture', deposit: 60000 },
    newStudentAtQuota
  );
  assert.equal(secondBlocked.allowed, false);
  assert.equal(secondBlocked.blockReason, 'quota_reached');

  // Unlocked after contributing 1 personal book
  const contributor = evaluateReputationProfile({
    onTimeReturns: 0,
    contributedBooks: 1,
    activeLoansCount: 1,
  });
  assert.equal(contributor.tier, 'kontributor');
  assert.equal(contributor.maxConcurrentLoans, 2);
  assert.equal(contributor.canBorrowRare, true);

  const rareUnlocked = checkBookBorrowEligibility(
    { title: 'Designing Data-Intensive Apps', deposit: 150000 },
    contributor
  );
  assert.equal(rareUnlocked.allowed, true);

  // Unlocked via 1 on-time return as well
  const onTimeReader = evaluateReputationProfile({
    onTimeReturns: 1,
    contributedBooks: 0,
    activeLoansCount: 1,
  });
  assert.equal(onTimeReader.tier, 'kontributor');
  assert.equal(onTimeReader.canBorrowRare, true);
});

test('2-photo handover gate requires both frontCover and pageEdges photos', () => {
  const empty = createEmptyHandoverPhotos();
  assert.equal(countUploadedHandoverPhotos(empty), 0);
  assert.equal(areHandoverPhotosComplete(empty), false);

  const onlyFront = {
    ...empty,
    frontCover: { previewUrl: null, capturedAt: '09:41 WIB', source: 'camera' as const },
  };
  assert.equal(countUploadedHandoverPhotos(onlyFront), 1);
  assert.equal(areHandoverPhotosComplete(onlyFront), false);

  const complete = {
    ...onlyFront,
    pageEdges: { previewUrl: null, capturedAt: '09:41 WIB', source: 'camera' as const },
  };
  assert.equal(countUploadedHandoverPhotos(complete), 2);
  assert.equal(areHandoverPhotosComplete(complete), true);
});

test('checkBookBorrowEligibility blocks Pustakawan from borrowing their own book', () => {
  const hostReputation = evaluateReputationProfile({
    onTimeReturns: 3,
    contributedBooks: 5,
    activeLoansCount: 0,
  });

  const ownBook = checkBookBorrowEligibility(
    { title: 'Clean Code', deposit: 50000, owner: 'Budi Santoso' },
    hostReputation,
    'budi santoso'
  );
  assert.equal(ownBook.allowed, false);
  assert.equal(ownBook.blockReason, 'self_borrow');
  assert.equal(ownBook.title, 'Buku Koleksi Pribadimu (Pemilik)');

  const otherBook = checkBookBorrowEligibility(
    { title: 'Clean Code', deposit: 50000, owner: 'Siti Rahma' },
    hostReputation,
    'Budi Santoso'
  );
  assert.equal(otherBook.allowed, true);
  assert.equal(otherBook.blockReason, null);
});

test('kontributor tier enforces max 2 active loans and splits 5-day late penalty accurately', () => {
  const fullQuotaContributor = evaluateReputationProfile({
    onTimeReturns: 2,
    contributedBooks: 2,
    activeLoansCount: 2,
  });

  const blocked = checkBookBorrowEligibility(
    { title: 'Clean Code', deposit: 75000, owner: 'Raka Pratama' },
    fullQuotaContributor,
    'Ruben'
  );
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.blockReason, 'quota_reached');

  const fiveDays = calculatePenaltyDistribution(75000);
  assert.equal(fiveDays.hostShare, 60000);
  assert.equal(fiveDays.opsShare, 15000);
});
