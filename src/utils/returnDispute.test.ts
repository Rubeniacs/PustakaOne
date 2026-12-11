import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReaderEditorialReview,
  calculateDisputeSettlement,
  validateReaderReviewInput,
} from './returnDispute';

test('calculateDisputeSettlement handles clean return with 80/20 late penalty split', () => {
  const res = calculateDisputeSettlement({
    deposit: 80000,
    latePenalty: 15000,
    damageDeduction: 0,
    resolution: 'clean',
  });
  assert.equal(res.valid, true);
  assert.equal(res.lateHostShare, 12000);
  assert.equal(res.lateOpsShare, 3000);
  assert.equal(res.totalHostPayout, 12000);
  assert.equal(res.borrowerRefund, 65000);
  assert.equal(res.heldInMediation, 0);
});

test('calculateDisputeSettlement computes agreed partial damage claim within deposit', () => {
  const res = calculateDisputeSettlement({
    deposit: 60000,
    latePenalty: 0,
    damageDeduction: 20000,
    resolution: 'partial_claim',
  });
  assert.equal(res.valid, true);
  assert.equal(res.damageHostClaim, 20000);
  assert.equal(res.totalHostPayout, 20000);
  assert.equal(res.borrowerRefund, 40000);
});

test('calculateDisputeSettlement rejects partial claim exceeding remaining escrow', () => {
  const res = calculateDisputeSettlement({
    deposit: 60000,
    latePenalty: 30000,
    damageDeduction: 40000,
    resolution: 'partial_claim',
  });
  assert.equal(res.valid, false);
  assert.ok(res.error?.includes('melebihi sisa escrow'));
});

test('calculateDisputeSettlement holds full escrow during mediation', () => {
  const res = calculateDisputeSettlement({
    deposit: 80000,
    latePenalty: 15000,
    damageDeduction: 0,
    resolution: 'mediation',
  });
  assert.equal(res.valid, true);
  assert.equal(res.heldInMediation, 80000);
  assert.equal(res.totalHostPayout, 0);
  assert.equal(res.borrowerRefund, 0);
});

test('validateReaderReviewInput enforces minimum fields and buildReaderEditorialReview constructs review', () => {
  assert.ok(
    validateReaderReviewInput({ bookTitle: '', headline: 'Bagus banget', body: 'Panjang sekali isinya.' })
  );
  assert.ok(
    validateReaderReviewInput({ bookTitle: 'Sapiens', headline: 'Pendek', body: 'Isinya sudah cukup panjang lebih dari 24 karakter.' })
  );
  assert.ok(
    validateReaderReviewInput({ bookTitle: 'Sapiens', headline: 'Buku yang bikin mikir ulang', body: 'Terlalu singkat' })
  );
  assert.equal(
    validateReaderReviewInput({
      bookTitle: 'Sapiens',
      headline: 'Buku sejarah yang enak dibaca di sela kuliah',
      body: 'Bahasa di buku ini ringan tapi tetap bikin kita mikir ulang soal cara manusia bekerja sama.',
    }),
    null
  );

  const built = buildReaderEditorialReview({
    bookTitle: 'Atomic Habits',
    bookAuthor: 'James Clear',
    headline: 'Trik 2 menit yang bikin jadwal belajar jadi jalan',
    body: 'Awalnya skeptis sama buku pengembangan diri, tapi ternyata bab soal membentuk kebiasaan kecil gampang banget dipraktikkan di kamar kos.\n\nCocok banget dipinjam 7 hari.',
    pullQuote: 'Perubahan kecil setiap hari jauh lebih kuat daripada niat besar sekali saja.',
    authorName: 'Raka Pratama',
    authorRole: 'Sistem Informasi · 2022',
    nowId: 12345,
  });

  assert.equal(built.id, 'reader-12345');
  assert.equal(built.section, 'pembaca');
  assert.equal(built.isReaderSubmission, true);
  assert.equal(built.paragraphs.length, 2);
  assert.deepEqual(built.linkedBookTitles, ['Atomic Habits']);
  assert.equal(built.publishedLabel, 'Baru saja');
});
