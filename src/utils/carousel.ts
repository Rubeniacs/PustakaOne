import type { Book } from '../types/pustaka';
import { normalizeBookTitle } from './catalogCopies';

export const SPOTLIGHT_CAROUSEL_LIMIT = 4;

export interface SpotlightSlide {
  book: Book;
  kicker: string;
}

const SLIDE_KICKERS = [
  'Terpopuler #1',
  'Pilihan Kampus #2',
  'Sering Dipinjam #3',
  'Rekomendasi #4',
] as const;

export function buildSpotlightSlides(
  allBooks: Book[],
  limit: number = SPOTLIGHT_CAROUSEL_LIMIT
): SpotlightSlide[] {
  const available = allBooks.filter((b) => b.available);
  const source = available.length > 0 ? available : allBooks;
  const sorted = [...source].sort((a, b) => b.borrowCount - a.borrowCount);
  const seenTitles = new Set<string>();
  const uniqueBooks: Book[] = [];
  for (const book of sorted) {
    const key = normalizeBookTitle(book.title);
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    uniqueBooks.push(book);
    if (uniqueBooks.length >= Math.max(0, limit)) break;
  }
  return uniqueBooks.map((book, idx) => ({
    book,
    kicker: SLIDE_KICKERS[idx] ?? `Pilihan #${idx + 1}`,
  }));
}

export function getNextCarouselIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return (current + 1) % total;
}

export function getPrevCarouselIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return (current - 1 + total) % total;
}
