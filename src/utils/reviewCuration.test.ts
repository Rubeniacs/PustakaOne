import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITORIAL_REVIEWS, filterEditorialReviews } from './communityFeed';
import { buildReaderEditorialReview } from './returnDispute';
import {
  approveReview,
  dismissReviewReport,
  getHiddenReviews,
  getInitialReviewStatus,
  getPendingCurationReviews,
  getReportedReviews,
  INITIAL_PENDING_REVIEWS,
  isReviewPublished,
  rejectReview,
  reportReview,
  toggleHideReview,
} from './reviewCuration';

test('getInitialReviewStatus applies 2-layer governance correctly', () => {
  assert.equal(getInitialReviewStatus('pembaca'), 'published');
  assert.equal(getInitialReviewStatus('bedah'), 'pending_curation');
  assert.equal(getInitialReviewStatus('pilihan'), 'pending_curation');
  assert.equal(getInitialReviewStatus('santai'), 'pending_curation');
});

test('filterEditorialReviews excludes pending, hidden, and rejected reviews from public sections', () => {
  const combined = [...EDITORIAL_REVIEWS, ...INITIAL_PENDING_REVIEWS];
  const publicAll = filterEditorialReviews(combined, 'semua', []);
  assert.equal(publicAll.length, EDITORIAL_REVIEWS.length);
  assert.equal(
    publicAll.some((r) => r.id === INITIAL_PENDING_REVIEWS[0].id),
    false
  );

  const pending = getPendingCurationReviews(combined);
  assert.equal(pending.length, 1);
  assert.equal(isReviewPublished(pending[0]), false);
});

test('buildReaderEditorialReview assigns instant published for pembaca and pending_curation for redaksi', () => {
  const readerInstant = buildReaderEditorialReview({
    bookTitle: 'Sapiens',
    headline: 'Catatan santai setelah baca Sapiens',
    body: 'Buku ini sangat seru dibahas bareng teman lintas jurusan di kampus.',
    section: 'pembaca',
    authorName: 'Aulia',
    authorRole: 'Ekonomi · 2023',
    nowId: 1001,
  });
  assert.equal(readerInstant.status, 'published');

  const redaksiDraft = buildReaderEditorialReview({
    bookTitle: 'Sapiens',
    headline: 'Bedah mendalam narasi sejarah dalam Sapiens',
    body: 'Argumen Harari tentang tatanan imajiner membuka diskusi panjang di kelas.',
    section: 'bedah',
    authorName: 'Aulia',
    authorRole: 'Ekonomi · 2023',
    nowId: 1002,
  });
  assert.equal(redaksiDraft.status, 'pending_curation');
});

test('approveReview publishes pending draft and optionally promotes it to sole featured headline', () => {
  const combined = [...EDITORIAL_REVIEWS, ...INITIAL_PENDING_REVIEWS];
  const pendingId = INITIAL_PENDING_REVIEWS[0].id;

  const promoted = approveReview(combined, pendingId, 'Raka Pratama', true);
  assert.equal(getPendingCurationReviews(promoted).length, 0);

  const target = promoted.find((r) => r.id === pendingId);
  assert.ok(target);
  assert.equal(target.status, 'published');
  assert.equal(target.featured, true);
  assert.equal(target.curatedBy, 'Raka Pratama');
  assert.equal(target.publishedLabel, 'Baru terbit');

  const featuredList = promoted.filter((r) => r.featured);
  assert.equal(featuredList.length, 1);
  assert.equal(featuredList[0].id, pendingId);
});

test('rejectReview marks draft as rejected with curator note and keeps it out of public feed', () => {
  const combined = [...EDITORIAL_REVIEWS, ...INITIAL_PENDING_REVIEWS];
  const pendingId = INITIAL_PENDING_REVIEWS[0].id;

  const afterReject = rejectReview(
    combined,
    pendingId,
    'Raka Pratama',
    'Mengandung spoiler penting'
  );
  assert.equal(getPendingCurationReviews(afterReject).length, 0);
  const target = afterReject.find((r) => r.id === pendingId);
  assert.equal(target?.status, 'rejected');
  assert.equal(target?.curatorNote, 'Mengandung spoiler penting');
  assert.equal(
    filterEditorialReviews(afterReject, 'semua', []).length,
    EDITORIAL_REVIEWS.length
  );
});

test('reportReview, dismissReviewReport, and toggleHideReview handle post-moderation end-to-end', () => {
  const targetId = EDITORIAL_REVIEWS[1].id;
  const reported = reportReview(
    EDITORIAL_REVIEWS,
    targetId,
    'Spoiler berlebihan tanpa peringatan'
  );
  assert.equal(getReportedReviews(reported).length, 1);
  assert.equal(getReportedReviews(reported)[0].reportedCount, 1);

  const dismissed = dismissReviewReport(reported, targetId, 'Raka Pratama');
  assert.equal(getReportedReviews(dismissed).length, 0);

  const hidden = toggleHideReview(
    reported,
    targetId,
    'Raka Pratama',
    true,
    'Spoiler berlebihan tanpa peringatan'
  );
  assert.equal(getHiddenReviews(hidden).length, 1);
  assert.equal(
    filterEditorialReviews(hidden, 'semua', []).length,
    EDITORIAL_REVIEWS.length - 1
  );

  const restored = toggleHideReview(hidden, targetId, 'Raka Pratama', false);
  assert.equal(getHiddenReviews(restored).length, 0);
  assert.equal(getReportedReviews(restored).length, 0);
  assert.equal(
    filterEditorialReviews(restored, 'semua', []).length,
    EDITORIAL_REVIEWS.length
  );
});
