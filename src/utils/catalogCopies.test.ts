import test from 'node:test';
import assert from 'node:assert/strict';
import type { Book } from '../types/pustaka';
import {
  findMatchingCatalogTitles,
  getCopiesForTitle,
  groupBooksByTitle,
  lookupIsbnPreset,
  normalizeBookTitle,
} from './catalogCopies';

const SAMPLE_BOOKS: Book[] = [
  {
    id: 1,
    ownerBookId: 501,
    available: true,
    title: 'Atomic Habits',
    author: 'James Clear',
    category: 'Pengembangan Diri',
    condition: 'Baik',
    owner: 'Raka Pratama',
    initials: 'RP',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 2 mnt lalu',
    meetup: 'Perpustakaan Pusat Lt. 1',
    deposit: 45000,
    duration: 7,
    borrowCount: 14,
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
  {
    id: 2,
    ownerBookId: null,
    available: true,
    title: '  atomic habits! ',
    author: 'James Clear',
    category: 'Pengembangan Diri',
    condition: 'Seperti Baru',
    owner: 'Rina Wijaya',
    initials: 'RW',
    jurusan: 'Teknik Informatika',
    lastActive: 'Aktif 5 mnt lalu',
    meetup: 'Lobby Fasilkom',
    deposit: 35000,
    duration: 7,
    borrowCount: 6,
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
  {
    id: 3,
    ownerBookId: null,
    available: false,
    title: 'Atomic Habits',
    author: 'James Clear',
    category: 'Pengembangan Diri',
    condition: 'Baik',
    owner: 'Deni Kurniawan',
    initials: 'DK',
    jurusan: 'Sistem Informasi',
    lastActive: 'Aktif 1 jam lalu',
    meetup: 'Taman Fekon',
    deposit: 30000,
    duration: 7,
    borrowCount: 9,
    coverBg: '#9C4221',
    coverAccent: '#FAF3E0',
  },
  {
    id: 4,
    ownerBookId: null,
    available: true,
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    category: 'Teknologi',
    condition: 'Sangat Baik',
    owner: 'Budi Santoso',
    initials: 'BS',
    jurusan: 'Teknik Informatika',
    lastActive: 'Aktif 4 mnt lalu',
    meetup: 'Gedung Kuliah FT',
    deposit: 60000,
    duration: 7,
    borrowCount: 8,
    coverBg: '#1B3B36',
    coverAccent: '#D4A373',
  },
];

test('normalizeBookTitle strips punctuation and casing consistently', () => {
  assert.equal(normalizeBookTitle('  Atomic Habits! '), 'atomic habits');
  assert.equal(normalizeBookTitle('ATOMIC   HABITS'), 'atomic habits');
});

test('groupBooksByTitle deduplicates multi-copy titles and prioritizes available + lowest deposit', () => {
  const groups = groupBooksByTitle(SAMPLE_BOOKS);
  assert.equal(groups.length, 2);

  const atomicGroup = groups[0];
  assert.equal(atomicGroup.normalizedTitle, 'atomic habits');
  assert.equal(atomicGroup.totalCount, 3);
  assert.equal(atomicGroup.availableCount, 2);
  assert.equal(atomicGroup.minDeposit, 35000);
  // Available copy with lowest deposit (id 2, Rp 35.000) should be primary over unavailable Rp 30.000
  assert.equal(atomicGroup.primaryBook.id, 2);
  assert.deepEqual(
    atomicGroup.copies.map((c) => c.id),
    [2, 1, 3]
  );
});

test('getCopiesForTitle returns all copies for a title sorted smartly', () => {
  const copies = getCopiesForTitle(SAMPLE_BOOKS, 'Atomic Habits');
  assert.equal(copies.length, 3);
  assert.equal(copies[0].owner, 'Rina Wijaya');
  assert.equal(copies[2].available, false);
});

test('lookupIsbnPreset matches formatted ISBN-13 and short suffix cleanly', () => {
  const exact = lookupIsbnPreset('978-0-7352-1129-2');
  assert.ok(exact);
  assert.equal(exact.title, 'Atomic Habits');
  assert.equal(exact.author, 'James Clear');

  const suffix = lookupIsbnPreset('16097');
  assert.ok(suffix);
  assert.equal(suffix.title, 'Sapiens');

  assert.equal(lookupIsbnPreset('12'), null);
  assert.equal(lookupIsbnPreset('9999999999999'), null);
});

test('findMatchingCatalogTitles finds deduplicated suggestions for auto-match', () => {
  const matches = findMatchingCatalogTitles(SAMPLE_BOOKS, 'atomic');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].totalCount, 3);

  assert.equal(findMatchingCatalogTitles(SAMPLE_BOOKS, 'a').length, 0);
});
