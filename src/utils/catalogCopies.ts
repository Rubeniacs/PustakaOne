import type { Book, BookCategory } from '../types/pustaka';

export interface CatalogTitleGroup {
  normalizedTitle: string;
  primaryBook: Book;
  copies: Book[];
  availableCount: number;
  totalCount: number;
  minDeposit: number;
  ownerNames: string[];
}

export interface IsbnPreset {
  isbn: string;
  title: string;
  author: string;
  category: Exclude<BookCategory, 'Semua'>;
  suggestedDeposit: number;
}

export const ISBN_PRESETS: IsbnPreset[] = [
  {
    isbn: '9780735211292',
    title: 'Atomic Habits',
    author: 'James Clear',
    category: 'Pengembangan Diri',
    suggestedDeposit: 45000,
  },
  {
    isbn: '9780062316097',
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    category: 'Sejarah & Politik',
    suggestedDeposit: 55000,
  },
  {
    isbn: '9780134494166',
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    category: 'Teknologi',
    suggestedDeposit: 60000,
  },
  {
    isbn: '9786024125189',
    title: 'Filosofi Teras',
    author: 'Henry Manampiring',
    category: 'Filsafat',
    suggestedDeposit: 40000,
  },
  {
    isbn: '9780857197689',
    title: 'The Psychology of Money',
    author: 'Morgan Housel',
    category: 'Bisnis',
    suggestedDeposit: 45000,
  },
  {
    isbn: '9789799731234',
    title: 'Bumi Manusia',
    author: 'Pramoedya Ananta Toer',
    category: 'Fiksi',
    suggestedDeposit: 45000,
  },
];

export function normalizeBookTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sortCopiesSmartly(copies: Book[]): Book[] {
  return [...copies].sort((a, b) => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    if (a.deposit !== b.deposit) return a.deposit - b.deposit;
    if (a.borrowCount !== b.borrowCount) return b.borrowCount - a.borrowCount;
    return a.id - b.id;
  });
}

export function groupBooksByTitle(books: Book[]): CatalogTitleGroup[] {
  const order: string[] = [];
  const buckets = new Map<string, Book[]>();

  for (const book of books) {
    const key = normalizeBookTitle(book.title);
    if (!key) continue;
    const existing = buckets.get(key);
    if (existing) {
      existing.push(book);
    } else {
      order.push(key);
      buckets.set(key, [book]);
    }
  }

  return order.map((normalizedTitle) => {
    const rawCopies = buckets.get(normalizedTitle) ?? [];
    const sorted = sortCopiesSmartly(rawCopies);
    const availableCopies = sorted.filter((c) => c.available);
    const depositPool = availableCopies.length > 0 ? availableCopies : sorted;
    const minDeposit = depositPool.reduce(
      (min, item) => Math.min(min, item.deposit),
      depositPool[0]?.deposit ?? 0
    );

    return {
      normalizedTitle,
      primaryBook: sorted[0],
      copies: sorted,
      availableCount: availableCopies.length,
      totalCount: sorted.length,
      minDeposit,
      ownerNames: Array.from(new Set(sorted.map((c) => c.owner))),
    };
  });
}

export function getCopiesForTitle(books: Book[], title: string): Book[] {
  const key = normalizeBookTitle(title);
  if (!key) return [];
  const matched = books.filter((b) => normalizeBookTitle(b.title) === key);
  return sortCopiesSmartly(matched);
}

export function cleanIsbnCode(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, '').toUpperCase();
}

export function lookupIsbnPreset(rawIsbn: string): IsbnPreset | null {
  const cleaned = cleanIsbnCode(rawIsbn);
  if (cleaned.length < 4) return null;
  return (
    ISBN_PRESETS.find((preset) => preset.isbn === cleaned) ??
    ISBN_PRESETS.find((preset) => preset.isbn.endsWith(cleaned)) ??
    null
  );
}

export function findMatchingCatalogTitles(
  books: Book[],
  query: string,
  limit = 3
): CatalogTitleGroup[] {
  const normalizedQuery = normalizeBookTitle(query);
  if (normalizedQuery.length < 2) return [];
  const groups = groupBooksByTitle(books);
  return groups
    .filter(
      (g) =>
        g.normalizedTitle.includes(normalizedQuery) ||
        normalizeBookTitle(g.primaryBook.author).includes(normalizedQuery)
    )
    .sort((a, b) => {
      const aExact = a.normalizedTitle === normalizedQuery ? 1 : 0;
      const bExact = b.normalizedTitle === normalizedQuery ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      const aStarts = a.normalizedTitle.startsWith(normalizedQuery) ? 1 : 0;
      const bStarts = b.normalizedTitle.startsWith(normalizedQuery) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      return b.totalCount - a.totalCount;
    })
    .slice(0, limit);
}
