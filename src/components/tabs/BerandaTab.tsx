import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  LayoutGrid,
  Lock,
  RefreshCw,
  Search,
} from 'lucide-react';
import { BOOK_CATEGORIES } from '../../data/seedData';
import type { Book, BookCategory } from '../../types/pustaka';
import {
  buildSpotlightSlides,
  getNextCarouselIndex,
  getPrevCarouselIndex,
} from '../../utils/carousel';
import {
  getBookAccessTier,
  type ReputationSummary,
} from '../../utils/communityRules';
import { groupBooksByTitle } from '../../utils/catalogCopies';
import { EditorialBookCover } from '../BookCover';

const INITIAL_VISIBLE_BOOKS = 20;

interface BerandaTabProps {
  isLoading: boolean;
  reputation: ReputationSummary;
  allBooks: Book[];
  searchQuery: string;
  selectedCategory: BookCategory;
  books: Book[];
  onSearchChange: (val: string) => void;
  onCategoryChange: (cat: BookCategory) => void;
  onOpenBookDetail: (bookId: number) => void;
  onOpenAddBook: () => void;
  onRefreshCatalog: () => void;
}

export function BerandaTab({
  isLoading,
  reputation,
  allBooks,
  searchQuery,
  selectedCategory,
  books,
  onSearchChange,
  onCategoryChange,
  onOpenBookDetail,
  onOpenAddBook,
  onRefreshCatalog,
}: BerandaTabProps) {
  const slides = useMemo(() => buildSpotlightSlides(allBooks), [allBooks]);
  const groupedBooks = useMemo(() => groupBooksByTitle(books), [books]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_BOOKS);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_BOOKS);
  }, [searchQuery, selectedCategory]);

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;

  useEffect(() => {
    if (isLoading || isPaused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setSlideIndex((prev) => getNextCarouselIndex(prev, slides.length));
    }, 4800);
    return () => window.clearInterval(timer);
  }, [isLoading, isPaused, slides.length]);

  const handleNext = () => {
    if (slides.length <= 1) return;
    setDirection(1);
    setSlideIndex((prev) => getNextCarouselIndex(prev, slides.length));
  };

  const handlePrev = () => {
    if (slides.length <= 1) return;
    setDirection(-1);
    setSlideIndex((prev) => getPrevCarouselIndex(prev, slides.length));
  };

  const handleJumpTo = (idx: number) => {
    if (idx === safeIndex) return;
    setDirection(idx > safeIndex ? 1 : -1);
    setSlideIndex(idx);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -36) {
      handleNext();
    } else if (info.offset.x > 36) {
      handlePrev();
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4" aria-label="Memuat katalog Beranda" aria-busy="true">
        <div className="h-[146px] w-full rounded-2xl skeleton" />
        <div className="h-11 w-full rounded-xl skeleton" />
        <div className="flex gap-2">
          <div className="h-7 w-16 rounded-full skeleton" />
          <div className="h-7 w-20 rounded-full skeleton" />
          <div className="h-7 w-16 rounded-full skeleton" />
          <div className="h-7 w-24 rounded-full skeleton" />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-1">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-2xl bg-surface border border-hairline p-2.5 space-y-2.5"
            >
              <div className="aspect-[2/3] w-full rounded-xl skeleton" />
              <div className="h-3.5 w-4/5 rounded skeleton" />
              <div className="h-3 w-3/5 rounded skeleton" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const activeSlide = slides[safeIndex] ?? null;

  return (
    <div className="space-y-4">
      {/* Minimal 4-Slide Deep Forest Editorial Carousel */}
      {activeSlide && (
        <div
          data-testid="beranda-spotlight-card"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
          className="rounded-2xl bg-forest text-white px-4 pt-4 pb-3 shadow-[var(--shadow-card)] relative overflow-hidden select-none"
          role="region"
          aria-roledescription="carousel"
          aria-label="Rekomendasi Buku Kampus"
        >
          {/* Subtle decorative botanical rings */}
          <div
            className="absolute -right-10 -top-10 w-36 h-36 rounded-full border border-white/10 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute -left-8 -bottom-12 w-28 h-28 rounded-full bg-mint/[0.06] pointer-events-none"
            aria-hidden="true"
          />

          {/* Animated Slide Stage (Swipeable) */}
          <div className="relative min-h-[96px] overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeSlide.book.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={handleDragEnd}
                initial={{ opacity: 0, x: direction * 26 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -26 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-4 cursor-grab active:cursor-grabbing"
              >
                {/* Elevated Tactile Hardcover Spine */}
                <button
                  type="button"
                  onClick={() => onOpenBookDetail(activeSlide.book.id)}
                  aria-label={`Buka detail ${activeSlide.book.title}`}
                  className="tactile relative shrink-0 group focus-visible:outline-none"
                >
                  <div
                    className="w-[62px] h-[88px] rounded-xl book-spine p-2 flex flex-col justify-between border border-white/20 shadow-md -rotate-[2deg] group-hover:rotate-0 transition-transform duration-300"
                    style={{ backgroundColor: activeSlide.book.coverBg }}
                  >
                    <div
                      className="w-5 h-0.5 rounded-full"
                      style={{ backgroundColor: activeSlide.book.coverAccent }}
                    />
                    <div className="font-serif text-[8.5px] font-bold leading-tight text-white line-clamp-3 text-left">
                      {activeSlide.book.title}
                    </div>
                    <div className="text-[6.5px] text-white/75 truncate text-left">
                      {activeSlide.book.author}
                    </div>
                  </div>
                </button>

                {/* Minimal Focused Copy + Single Action */}
                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-mint tracking-wide">
                      <Flame className="w-3 h-3 text-terracotta-coral shrink-0" />
                      <span className="truncate">{activeSlide.kicker}</span>
                    </div>
                    <h2 className="font-serif text-[16.5px] font-bold leading-snug text-white line-clamp-1 mt-0.5">
                      {activeSlide.book.title}
                    </h2>
                    <p className="text-[11.5px] text-white/75 truncate mt-0.5">
                      {activeSlide.book.author}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center">
                    <button
                      type="button"
                      onClick={() => onOpenBookDetail(activeSlide.book.id)}
                      className="tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white text-[11.5px] font-bold shadow-sm whitespace-nowrap"
                    >
                      <span>Pinjam Gratis</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Minimal Carousel Controls: 4-Dot Indicator + Subtle Prev/Next */}
          {slides.length > 1 && (
            <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Slide rekomendasi buku"
              >
                {slides.map((slide, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={slide.book.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Slide ${idx + 1}: ${slide.book.title}`}
                      onClick={() => handleJumpTo(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        active
                          ? 'w-5 bg-mint'
                          : 'w-1.5 bg-white/30 hover:bg-white/55'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Slide sebelumnya"
                  className="tactile w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Slide berikutnya"
                  className="tactile w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <label htmlFor="catalog-search" className="sr-only">
          Cari judul buku, penulis, atau jurusan
        </label>
        <input
          id="catalog-search"
          type="search"
          autoComplete="off"
          aria-label="Cari judul buku, penulis, atau jurusan"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari judul buku, penulis, atau jurusan..."
          className="w-full h-11 pl-10 pr-4 rounded-xl bg-surface border border-obsidian/[0.09] text-[13px] text-obsidian placeholder:text-slate-muted/80 focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/15 transition-all"
        />
      </div>

      {/* Interactive Category Filter Chips */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        role="group"
        aria-label="Filter kategori buku"
      >
        {BOOK_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              aria-pressed={active}
              className={`tactile shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold border whitespace-nowrap transition-colors ${
                active
                  ? 'bg-forest text-white border-forest'
                  : 'bg-surface text-slate-muted border-obsidian/[0.09] hover:text-obsidian'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Compact Give-to-Get Status Strip for New Students */}
      {reputation.tier === 'baru' && (
        <div
          data-testid="beranda-reputation-banner"
          className="rounded-xl bg-terracotta-soft/75 border border-terracotta/25 px-3 py-2.5 flex items-center justify-between gap-2.5"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-terracotta flex items-center gap-1">
              <Lock className="w-3 h-3 shrink-0" />
              <span>Mahasiswa Baru · Kuota {reputation.activeLoansCount}/1 Buku Standar</span>
            </div>
            <p className="text-[10px] text-obsidian/80 mt-0.5 leading-snug">
              Kembalikan 1 buku tepat waktu atau bagikan 1 buku untuk buka akses langka &amp; 2 buku sekaligus.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddBook}
            className="tactile shrink-0 px-2.5 py-1.5 rounded-lg bg-forest text-white text-[10.5px] font-bold whitespace-nowrap"
          >
            + Bagikan
          </button>
        </div>
      )}

      {/* Catalog Header */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h2 className="font-serif text-[16px] font-bold tracking-tight text-obsidian whitespace-nowrap shrink-0">
          Katalog Komunitas
        </h2>
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            data-testid="catalog-count"
            className="text-[11px] font-medium text-slate-muted tabular-nums whitespace-nowrap truncate"
          >
            {groupedBooks.length !== books.length
              ? `${groupedBooks.length} judul · ${books.length} eks`
              : `${groupedBooks.length} buku`}
          </span>
          <button
            type="button"
            onClick={onRefreshCatalog}
            aria-label="Muat ulang katalog"
            className="tactile w-8 h-8 rounded-lg border border-hairline bg-surface flex items-center justify-center text-slate-muted hover:text-forest shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2-Column Editorial Book Grid (1 Judul · Banyak Eksemplar) */}
      {groupedBooks.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-obsidian/[0.08] p-8 text-center shadow-[var(--shadow-card)]">
          <p className="text-[13px] font-bold text-obsidian">Buku tidak ditemukan</p>
          <p className="text-[11.5px] text-slate-muted mt-1">
            Coba kata kunci atau kategori lainnya.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3" data-testid="book-grid">
            {groupedBooks.slice(0, visibleCount).map((group) => {
              const book = group.primaryBook;
              const isMultiCopy = group.availableCount > 1;
              const isRare = getBookAccessTier(book.deposit) === 'langka';
              const isLockedForUser = isRare && !reputation.canBorrowRare;
              return (
                <button
                  key={group.normalizedTitle}
                  type="button"
                  data-testid={`book-card-${book.id}`}
                  onClick={() => onOpenBookDetail(book.id)}
                  aria-label={`${book.title} oleh ${book.author}${isMultiCopy ? `, ${group.availableCount} eksemplar tersedia` : ''}, kondisi ${book.condition}, durasi ${book.duration} hari${isLockedForUser ? ', akses langka terkunci' : ''}`}
                  className="tactile text-left rounded-2xl bg-surface border border-obsidian/[0.08] p-2.5 shadow-[var(--shadow-card)] flex flex-col justify-between hover:border-forest/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  <div className="w-full relative">
                    <EditorialBookCover
                      title={book.title}
                      author={book.author}
                      category={book.category}
                      coverBg={book.coverBg}
                      coverAccent={book.coverAccent}
                    />
                    {isLockedForUser && (
                      <span
                        title="Buku Langka/Impor — buka lewat Give-to-Get"
                        className="absolute top-2 right-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-obsidian/80 text-white text-[9px] font-bold backdrop-blur-[2px]"
                      >
                        <Lock className="w-2.5 h-2.5 shrink-0" />
                        <span>Langka</span>
                      </span>
                    )}

                    <div className="mt-2.5 px-0.5">
                      <h3 className="text-[13px] font-bold text-obsidian leading-snug line-clamp-1">
                        {book.title}
                      </h3>
                      <p className="text-[11px] text-slate-muted mt-0.5 line-clamp-1">
                        {isMultiCopy
                          ? `${group.ownerNames.length} Pustakawan · ${book.category}`
                          : `${book.owner} · ${book.jurusan}`}
                      </p>
                    </div>
                  </div>

                  <div className="w-full mt-2.5 pt-2 border-t border-obsidian/[0.06] flex items-center justify-between gap-2 px-0.5">
                    {isMultiCopy ? (
                      <span
                        data-testid={`book-copies-badge-${book.id}`}
                        className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-mint text-forest text-[10px] font-bold tabular-nums truncate"
                      >
                        {group.availableCount} tersedia
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-semibold text-forest truncate">
                        {book.condition}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-muted tabular-nums shrink-0">
                      {book.duration} Hari
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {visibleCount < groupedBooks.length ? (
            <div
              data-testid="catalog-pagination"
              className="rounded-2xl bg-surface border border-obsidian/[0.08] p-3.5 shadow-[var(--shadow-card)] space-y-3"
            >
              {/* Shelf Progress Header & Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-obsidian">
                    <BookOpen className="w-3.5 h-3.5 text-forest shrink-0" />
                    <span>
                      Menampilkan{' '}
                      <strong className="font-extrabold text-forest">
                        {Math.min(visibleCount, groupedBooks.length)}
                      </strong>{' '}
                      dari {groupedBooks.length} judul
                    </span>
                  </span>
                  <span className="font-bold text-terracotta shrink-0">
                    +{groupedBooks.length - visibleCount} lagi
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full bg-alabaster border border-hairline overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-forest to-emerald-escrow transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(8, Math.round((visibleCount / groupedBooks.length) * 100))
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Dual Editorial Action Buttons */}
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((prev) =>
                      Math.min(groupedBooks.length, prev + INITIAL_VISIBLE_BOOKS)
                    )
                  }
                  className="tactile inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[12px] font-bold shadow-sm tabular-nums whitespace-nowrap"
                >
                  <ChevronDown className="w-4 h-4 text-mint shrink-0" />
                  <span>
                    Muat +
                    {Math.min(INITIAL_VISIBLE_BOOKS, groupedBooks.length - visibleCount)}{' '}
                    Judul
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(groupedBooks.length)}
                  className="tactile inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-alabaster hover:bg-terracotta-soft/80 border border-hairline hover:border-terracotta/40 text-[12px] font-bold text-obsidian hover:text-terracotta tabular-nums whitespace-nowrap transition-colors"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-terracotta shrink-0" />
                  <span>Semua ({groupedBooks.length})</span>
                </button>
              </div>
            </div>
          ) : (
            groupedBooks.length > INITIAL_VISIBLE_BOOKS && (
              <div
                data-testid="catalog-pagination-complete"
                className="rounded-2xl bg-surface/90 border border-obsidian/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] tabular-nums"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-forest">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Seluruh {groupedBooks.length} judul sudah ditampilkan</span>
                </span>
                <button
                  type="button"
                  onClick={() => setVisibleCount(INITIAL_VISIBLE_BOOKS)}
                  className="tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-alabaster border border-hairline hover:border-forest text-[11px] font-bold text-obsidian shrink-0 whitespace-nowrap"
                >
                  <ChevronUp className="w-3.5 h-3.5 text-forest" />
                  <span>Ringkas</span>
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
