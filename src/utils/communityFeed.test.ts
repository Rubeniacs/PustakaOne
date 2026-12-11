import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_BOOKS, INITIAL_LEDGER, INITIAL_LENT_OUT, INITIAL_REQUESTS } from '../data/seedData';
import {
  AVERAGE_BOOK_RETAIL_VALUE,
  computeHostImpactStats,
  EDITORIAL_REVIEWS,
  filterCommunityPosts,
  filterEditorialReviews,
  findCatalogBookByTitle,
  getTopCampusBooks,
  INITIAL_COMMUNITY_POSTS,
  validateCommunityPostInput,
} from './communityFeed';

test('filterCommunityPosts filters by semua, cerita, and request accurately', () => {
  const all = filterCommunityPosts(INITIAL_COMMUNITY_POSTS, 'semua');
  const stories = filterCommunityPosts(INITIAL_COMMUNITY_POSTS, 'cerita');
  const requests = filterCommunityPosts(INITIAL_COMMUNITY_POSTS, 'request');

  assert.equal(all.length, INITIAL_COMMUNITY_POSTS.length);
  assert.ok(stories.length > 0 && stories.every((p) => p.type === 'cerita'));
  assert.ok(requests.length > 0 && requests.every((p) => p.type === 'request'));
  assert.equal(stories.length + requests.length, all.length);
});

test('validateCommunityPostInput enforces book title, author for requests, and message length', () => {
  assert.ok(
    validateCommunityPostInput({
      type: 'request',
      bookTitle: '',
      bookAuthor: 'Tan Malaka',
      content: 'Cari buku ini buat diskusi kampus.',
    })
  );
  assert.ok(
    validateCommunityPostInput({
      type: 'request',
      bookTitle: 'Madilog',
      bookAuthor: '',
      content: 'Cari buku ini buat diskusi kampus.',
    })
  );
  assert.ok(
    validateCommunityPostInput({
      type: 'cerita',
      bookTitle: 'Sapiens',
      bookAuthor: '',
      content: 'Bagus',
    })
  );
  assert.equal(
    validateCommunityPostInput({
      type: 'request',
      bookTitle: 'Madilog',
      bookAuthor: 'Tan Malaka',
      content: 'Ada yang punya buku ini? Mau pinjam minggu depan.',
    }),
    null
  );
});

test('EDITORIAL_REVIEWS link to real books in INITIAL_BOOKS and getTopCampusBooks sorts descending', () => {
  for (const review of EDITORIAL_REVIEWS) {
    assert.ok(review.linkedBookTitles.length > 0);
    assert.ok(review.heroImage.startsWith('/src/assets/images/'));
    assert.ok(review.imageCaption.length > 5);
    const matched = review.linkedBookTitles
      .map((t) => findCatalogBookByTitle(INITIAL_BOOKS, t))
      .filter(Boolean);
    assert.ok(
      matched.length > 0,
      `Editorial review "${review.title}" should match at least one catalog book`
    );
  }

  const top5 = getTopCampusBooks(INITIAL_BOOKS, 5);
  assert.equal(top5.length, 5);
  for (let i = 1; i < top5.length; i += 1) {
    assert.ok(top5[i - 1].borrowCount >= top5[i].borrowCount);
  }
});

test('filterEditorialReviews filters by editorial section and saved bookmarks', () => {
  const all = filterEditorialReviews(EDITORIAL_REVIEWS, 'semua', []);
  const pilihan = filterEditorialReviews(EDITORIAL_REVIEWS, 'pilihan', []);
  const bedah = filterEditorialReviews(EDITORIAL_REVIEWS, 'bedah', []);
  const santai = filterEditorialReviews(EDITORIAL_REVIEWS, 'santai', []);
  const savedEmpty = filterEditorialReviews(EDITORIAL_REVIEWS, 'tersimpan', []);
  const savedOne = filterEditorialReviews(EDITORIAL_REVIEWS, 'tersimpan', ['cover-sapiens']);

  assert.equal(all.length, EDITORIAL_REVIEWS.length);
  assert.ok(pilihan.length > 0 && pilihan.every((r) => r.section === 'pilihan'));
  assert.ok(bedah.length > 0 && bedah.every((r) => r.section === 'bedah'));
  assert.ok(santai.length > 0 && santai.every((r) => r.section === 'santai'));
  assert.equal(savedEmpty.length, 0);
  assert.equal(savedOne.length, 1);
  assert.equal(savedOne[0].id, 'cover-sapiens');
});

test('computeHostImpactStats computes savings, protected escrow, 80% compensation, and open requests', () => {
  const myCollection = INITIAL_BOOKS.filter((b) => b.owner === 'Raka Pratama');
  const stats = computeHostImpactStats({
    myCollection,
    requests: INITIAL_REQUESTS,
    lentOut: INITIAL_LENT_OUT,
    ledger: INITIAL_LEDGER,
    communityPosts: INITIAL_COMMUNITY_POSTS,
  });

  const expectedBorrows = myCollection.reduce((s, b) => s + b.borrowCount, 0);
  assert.equal(stats.totalBooksOwned, myCollection.length);
  assert.equal(stats.totalBorrowsHelped, expectedBorrows);
  assert.equal(stats.estimatedCampusSavings, expectedBorrows * AVERAGE_BOOK_RETAIL_VALUE);
  assert.ok(stats.activeProtectedEscrow > 0);
  assert.equal(stats.earnedCompensation80, 12000); // 1 overdue day on INITIAL_LENT_OUT -> 80% of 15,000
  assert.equal(
    stats.openBookRequestsCount,
    INITIAL_COMMUNITY_POSTS.filter((p) => p.type === 'request').length
  );
});
