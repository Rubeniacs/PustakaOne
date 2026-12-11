import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_100_BOOKS, COMMUNITY_USERS } from './catalog100';
import { BOOK_CATEGORIES, INITIAL_BOOKS } from './seedData';
import { filterCatalogBooks, validateProfileInput } from '../utils/escrow';

test('COMMUNITY_USERS defines exactly 10 unique verified Unsri campus users', () => {
  assert.equal(COMMUNITY_USERS.length, 10);

  const ids = new Set(COMMUNITY_USERS.map((u) => u.id));
  const emails = new Set(COMMUNITY_USERS.map((u) => u.campusEmail));
  const names = new Set(COMMUNITY_USERS.map((u) => u.fullName));

  assert.equal(ids.size, 10);
  assert.equal(emails.size, 10);
  assert.equal(names.size, 10);

  for (const user of COMMUNITY_USERS) {
    assert.equal(validateProfileInput(user), null);
    assert.equal(user.verifiedCampus, true);
    assert.ok(user.initialBalance >= 50000);
  }
});

test('CATALOG_100_BOOKS includes all 100 requested books distributed 10 per user', () => {
  assert.equal(CATALOG_100_BOOKS.length, 100);
  assert.equal(CATALOG_100_BOOKS[0].title, 'Sejarah Filsafat Barat');
  assert.equal(CATALOG_100_BOOKS[0].author, 'Bertrand Russell');
  assert.equal(CATALOG_100_BOOKS[99].title, 'The Great Reset');
  assert.equal(CATALOG_100_BOOKS[99].author, 'Klaus Schwab & Thierry Malleret');

  const uniqueIds = new Set(CATALOG_100_BOOKS.map((b) => b.id));
  assert.equal(uniqueIds.size, 100);

  const validCategories = new Set(BOOK_CATEGORIES.filter((c) => c !== 'Semua'));
  const ownerCounts = new Map<string, number>();

  for (const book of CATALOG_100_BOOKS) {
    assert.ok(validCategories.has(book.category), `Invalid category: ${book.category}`);
    assert.ok(book.deposit >= 15000, `Expected refundable escrow deposit >= 15000 for ${book.title}`);
    assert.equal(book.condition.includes('%'), false, `Unexpected % in condition: ${book.condition}`);
    ownerCounts.set(book.owner, (ownerCounts.get(book.owner) ?? 0) + 1);
  }

  for (const book of INITIAL_BOOKS) {
    assert.ok(book.deposit >= 15000, `Expected refundable escrow deposit >= 15000 for ${book.title}`);
    assert.equal(book.condition.includes('%'), false, `Unexpected % in condition: ${book.condition}`);
  }

  assert.equal(ownerCounts.size, 10);
  for (const user of COMMUNITY_USERS) {
    assert.equal(
      ownerCounts.get(user.fullName),
      10,
      `Expected 10 catalog books for ${user.fullName}`
    );
  }
});

test('INITIAL_BOOKS exposes all 100 books plus starter books and supports owner + category filtering', () => {
  assert.ok(INITIAL_BOOKS.length >= 100);
  const allAvailable = filterCatalogBooks(INITIAL_BOOKS, 'Semua', '');
  assert.ok(allAvailable.length >= 100);

  const nadiaBooks = filterCatalogBooks(
    INITIAL_BOOKS,
    'Semua',
    '',
    'Nadia Putri Maharani'
  );
  assert.equal(nadiaBooks.length, 10);

  const russellMatches = filterCatalogBooks(INITIAL_BOOKS, 'Filsafat', 'Bertrand Russell');
  assert.equal(russellMatches.length, 1);
  assert.equal(russellMatches[0].title, 'Sejarah Filsafat Barat');

  const greatResetMatches = filterCatalogBooks(INITIAL_BOOKS, 'Semua', 'The Great Reset');
  assert.equal(greatResetMatches.length, 1);
  assert.equal(greatResetMatches[0].author, 'Klaus Schwab & Thierry Malleret');
});
