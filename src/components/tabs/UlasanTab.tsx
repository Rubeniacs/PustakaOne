import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Clock,
  Flag,
  PenLine,
} from 'lucide-react';
import type {
  Book,
  EditorialReview,
  EditorialSection,
} from '../../types/pustaka';
import {
  filterEditorialReviews,
  findCatalogBookByTitle,
  getTopCampusBooks,
} from '../../utils/communityFeed';
import { isReviewPublished, REPORT_REASONS } from '../../utils/reviewCuration';
import { MiniBookCover } from '../BookCover';

interface UlasanTabProps {
  books: Book[];
  reviews: EditorialReview[];
  pendingCurationCount: number;
  reportedCount: number;
  onOpenBookDetail: (bookId: number) => void;
  onOpenWriteReview: () => void;
  onOpenCurationDesk: () => void;
  onReportReview: (reviewId: string, reason: string) => void;
  onShowSnackbar?: (message: string) => void;
}

type ReaderFontSize = 'normal' | 'nyaman' | 'besar';

const READER_FONT_CLASSES: Record<ReaderFontSize, string> = {
  normal: 'text-[14px] leading-[1.78]',
  nyaman: 'text-[15.5px] leading-[1.82]',
  besar: 'text-[17px] leading-[1.85]',
};

const READER_FONT_ORDER: ReaderFontSize[] = ['normal', 'nyaman', 'besar'];

const SECTION_TABS: Array<{ id: EditorialSection; label: string }> = [
  { id: 'semua', label: 'Hari Ini' },
  { id: 'pembaca', label: 'Pembaca' },
  { id: 'pilihan', label: 'Pilihan' },
  { id: 'bedah', label: 'Bedah Buku' },
  { id: 'santai', label: 'Santai' },
  { id: 'tersimpan', label: 'Tersimpan' },
];

function EditorialPhoto({
  src,
  alt,
  title,
  className,
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#1A1A19] text-[#9A968E] border border-white/10 p-3 text-center ${className ?? ''}`}
      >
        <BookOpen className="w-5 h-5 mb-1.5 text-[#C8C4BC]" />
        <span className="font-serif text-[11px] leading-snug line-clamp-2">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function UlasanTab({
  books,
  reviews,
  pendingCurationCount,
  reportedCount,
  onOpenBookDetail,
  onOpenWriteReview,
  onOpenCurationDesk,
  onReportReview,
  onShowSnackbar,
}: UlasanTabProps) {
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<EditorialSection>('semua');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [fontSize, setFontSize] = useState<ReaderFontSize>('normal');
  const [readProgress, setReadProgress] = useState(0);
  const [reportPanelOpen, setReportPanelOpen] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState<string>(
    REPORT_REASONS[0]
  );
  const readerRootRef = useRef<HTMLElement | null>(null);
  const reportPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reportPanelOpen) {
      window.requestAnimationFrame(() => {
        reportPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'end',
        });
      });
    }
  }, [reportPanelOpen]);

  const selectedReview: EditorialReview | null =
    reviews.find((item) => item.id === selectedReviewId && isReviewPublished(item)) ??
    null;

  const visibleReviews = filterEditorialReviews(
    reviews,
    activeSection,
    savedIds
  );

  const topCampusBooks = getTopCampusBooks(books, 5);

  const handleToggleSave = (review: EditorialReview) => {
    setSavedIds((prev) => {
      const exists = prev.includes(review.id);
      const next = exists
        ? prev.filter((id) => id !== review.id)
        : [review.id, ...prev];
      onShowSnackbar?.(
        exists
          ? `Ulasan dihapus dari daftar Tersimpan.`
          : `Ulasan disimpan ke daftar bacaan Tersimpan.`
      );
      return next;
    });
  };

  const handleOpenReview = (reviewId: string) => {
    setSelectedReviewId(reviewId);
    setReportPanelOpen(false);
    setSelectedReportReason(REPORT_REASONS[0]);
    setReadProgress(0);
    const scroller = readerRootRef.current?.closest(
      '[data-testid="main-scroll-viewport"]'
    );
    if (scroller instanceof HTMLElement) {
      scroller.scrollTop = 0;
    }
  };

  useEffect(() => {
    if (!selectedReviewId) {
      setReadProgress(0);
      return;
    }
    const scroller = readerRootRef.current?.closest(
      '[data-testid="main-scroll-viewport"]'
    );
    if (!(scroller instanceof HTMLElement)) return;
    scroller.scrollTop = 0;

    const handleScroll = () => {
      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll <= 0) {
        setReadProgress(100);
        return;
      }
      const ratio = Math.min(100, Math.max(0, (scroller.scrollTop / maxScroll) * 100));
      setReadProgress(ratio);
    };

    handleScroll();
    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, [selectedReviewId]);

  const handleStepFontSize = (delta: -1 | 1) => {
    setFontSize((prev) => {
      const idx = READER_FONT_ORDER.indexOf(prev);
      const nextIdx = Math.min(
        READER_FONT_ORDER.length - 1,
        Math.max(0, idx + delta)
      );
      return READER_FONT_ORDER[nextIdx];
    });
  };

  // =========================================================================
  // 1. NYT MOBILE APP DARK READER VIEW (Unboxed Print-to-Digital Broadsheet)
  // =========================================================================
  if (selectedReview) {
    const isSaved = savedIds.includes(selectedReview.id);
    const linkedBooks = selectedReview.linkedBookTitles
      .map((title) => findCatalogBookByTitle(books, title))
      .filter((b): b is Book => b !== null);
    const currentFontIdx = READER_FONT_ORDER.indexOf(fontSize);

    return (
      <article
        ref={readerRootRef}
        data-testid="ulasan-reader-view"
        className="text-[#F2F0EB] pb-16"
      >
        {/* Sticky Minimal NYT Reader Header + Reading Progress Rule */}
        <div className="sticky top-0 z-20 bg-[#121212]/95 backdrop-blur-md border-b border-white/10">
          <div className="px-4 h-12 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="ulasan-back-btn"
              onClick={() => setSelectedReviewId(null)}
              className="tactile inline-flex items-center gap-1.5 min-h-[40px] pr-2 text-[12.5px] font-medium text-[#E5E3DC] hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Ulasan</span>
            </button>

            <div className="flex items-center gap-1.5">
              {/* Crisp NYT A- / A+ Typography Control */}
              <div
                className="inline-flex items-center border border-white/15 rounded-[4px] bg-[#181817] overflow-hidden"
                role="group"
                aria-label="Ukuran huruf bacaan"
              >
                <button
                  type="button"
                  data-testid="ulasan-font-decrease"
                  disabled={currentFontIdx === 0}
                  onClick={() => handleStepFontSize(-1)}
                  aria-label="Perkecil huruf"
                  className="tactile px-2.5 h-8 text-[11px] font-serif font-medium text-[#E5E3DC] disabled:opacity-30 hover:bg-white/[0.06]"
                >
                  A-
                </button>
                <span className="w-[1px] h-4 bg-white/14" aria-hidden="true" />
                <button
                  type="button"
                  data-testid="ulasan-font-increase"
                  disabled={currentFontIdx === READER_FONT_ORDER.length - 1}
                  onClick={() => handleStepFontSize(1)}
                  aria-label="Perbesar huruf"
                  className="tactile px-2.5 h-8 text-[13px] font-serif font-medium text-[#E5E3DC] disabled:opacity-30 hover:bg-white/[0.06]"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                data-testid="ulasan-reader-save-btn"
                onClick={() => handleToggleSave(selectedReview)}
                aria-label={isSaved ? 'Hapus dari tersimpan' : 'Simpan ulasan'}
                aria-pressed={isSaved}
                className={`tactile w-10 h-10 inline-flex items-center justify-center rounded-[4px] transition-colors ${
                  isSaved
                    ? 'text-[#F2F0EB] bg-white/[0.08]'
                    : 'text-[#A09C94] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Bookmark
                  className="w-[17px] h-[17px]"
                  fill={isSaved ? 'currentColor' : 'none'}
                />
              </button>
            </div>
          </div>

          {/* Hairline Reading Progress Bar */}
          <div className="h-[2px] w-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full bg-[#D46A4C] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.03, readProgress / 100)})` }}
            />
          </div>
        </div>

        {/* Editorial Headline Block */}
        <header className="px-4 pt-5 pb-4 space-y-2.5">
          <div className="text-[11px] font-semibold tracking-[0.04em] text-[#D46A4C]">
            {selectedReview.kicker}
          </div>
          <h1 className="font-serif text-[23px] font-semibold text-[#F4F2EC] leading-[1.2] tracking-[-0.02em] text-balance">
            {selectedReview.title}
          </h1>
          <p className="font-serif text-[14.5px] font-normal text-[#B8B4AC] leading-[1.55]">
            {selectedReview.dek}
          </p>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11.5px] text-[#8E8A82]">
            <div className="min-w-0 truncate">
              <span>Oleh </span>
              <span className="text-[#E6E3DC] font-medium">
                {selectedReview.authorName}
              </span>
              <span> · {selectedReview.publishedLabel}</span>
            </div>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#A6A29A]">
              <Clock className="w-3 h-3" />
              <span>{selectedReview.readMinutes} mnt</span>
            </span>
          </div>
        </header>

        {/* Edge-to-Edge Editorial Lead Photography */}
        <figure className="mb-6">
          <div className="relative aspect-[16/9] w-full bg-[#181817] border-y border-white/10 overflow-hidden">
            <EditorialPhoto
              src={selectedReview.heroImage}
              alt={selectedReview.title}
              title={selectedReview.title}
              className="w-full h-full object-cover"
            />
          </div>
          <figcaption className="px-4 pt-2 text-[11px] font-serif italic text-[#87847C]">
            {selectedReview.imageCaption}
          </figcaption>
        </figure>

        {/* Long-Form Body Prose with Classic Print Drop Cap */}
        <div className="px-4">
          <div
            data-testid="ulasan-reader-body"
            data-font-size={fontSize}
            className={`space-y-4 text-[#DAD7CE] tracking-[0.008em] ${READER_FONT_CLASSES[fontSize]}`}
          >
            {selectedReview.paragraphs.map((paragraph, idx) => (
              <p
                key={paragraph.slice(0, 28)}
                className={idx === 0 ? 'nyt-dropcap' : undefined}
              >
                {paragraph}
              </p>
            ))}
          </div>

          {/* NYT Hairline-Bounded Centered Pull Quote (True Italic Serif, Zero Thick Borders) */}
          <blockquote className="my-7 py-5 px-2 border-y border-white/15 text-center space-y-2">
            <p className="font-serif text-[17.5px] italic font-normal text-[#F4F2EC] leading-[1.45] text-balance">
              “{selectedReview.pullQuote}”
            </p>
            <footer className="text-[11px] text-[#8E8A82]">
              {selectedReview.isReaderSubmission
                ? `Catatan Pembaca · ${selectedReview.authorName}`
                : 'Catatan Redaksi PustakaOne'}
            </footer>
          </blockquote>

          {/* Unboxed Editorial Key Takeaways (Hairline-Bounded, Numbered Prose) */}
          <section className="py-4 border-b border-white/12 space-y-3">
            <h2 className="font-serif text-[15px] font-semibold text-[#F4F2EC]">
              Intisari Bacaan
            </h2>
            <ol className="space-y-2.5 text-[13px] text-[#CCC8BF] leading-[1.58]">
              {selectedReview.takeaways.map((point, idx) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="font-mono text-[11px] text-[#8E8A82] pt-0.5 shrink-0 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Unboxed Hairline-Divided Catalog Book Links */}
          {linkedBooks.length > 0 && (
            <section className="pt-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-[16px] font-semibold text-[#F4F2EC]">
                  Buku yang Dibahas
                </h2>
                <span className="text-[11px] text-[#8E8A82] whitespace-nowrap">
                  Tersedia di katalog
                </span>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {linkedBooks.map((book) => (
                  <div
                    key={book.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MiniBookCover
                        title={book.title}
                        author={book.author}
                        coverBg={book.coverBg}
                        coverAccent={book.coverAccent}
                      />
                      <div className="min-w-0">
                        <div className="font-serif text-[14px] font-semibold text-[#F4F2EC] leading-snug truncate">
                          {book.title}
                        </div>
                        <div className="text-[11.5px] text-[#96928A] truncate mt-0.5">
                          {book.author}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`ulasan-borrow-book-${book.id}`}
                      onClick={() => onOpenBookDetail(book.id)}
                      className="tactile px-3 py-2 min-h-[38px] rounded-[3px] border border-white/30 bg-transparent hover:bg-[#F2F0EB] hover:text-[#121212] text-[#F2F0EB] text-[11.5px] font-semibold shrink-0 whitespace-nowrap"
                    >
                      Pinjam Rp 0
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Quiet NYT Dark Broadsheet Post-Moderation Footer */}
          <footer className="mt-7 pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#8E8A82]">
              <span className="truncate">
                {selectedReview.curatedBy
                  ? `Dikurasi ${selectedReview.curatedBy}`
                  : selectedReview.isReaderSubmission
                  ? 'Kiriman Pembaca · Post-Moderasi'
                  : 'Redaksi PustakaOne'}
              </span>
              <button
                type="button"
                data-testid="ulasan-report-btn"
                onClick={() => setReportPanelOpen((prev) => !prev)}
                className="tactile inline-flex items-center gap-1 text-[#A4A098] hover:text-[#F2F0EB] border-b border-white/20 pb-0.5 shrink-0 whitespace-nowrap"
              >
                <Flag className="w-3 h-3 shrink-0" />
                <span>{reportPanelOpen ? 'Tutup' : 'Laporkan'}</span>
              </button>
            </div>

            {reportPanelOpen && (
              <div
                ref={reportPanelRef}
                data-testid="ulasan-report-panel"
                className="bg-[#181817] border border-white/15 p-3.5 space-y-2.5"
              >
                <div className="text-[11.5px] font-semibold text-[#F2F0EB]">
                  Laporkan ulasan ini ke Kurator Kampus
                </div>
                <div className="space-y-1.5">
                  {REPORT_REASONS.map((reason) => {
                    const active = selectedReportReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setSelectedReportReason(reason)}
                        className={`tactile w-full text-left px-3 py-2 text-[11.5px] border transition-colors ${
                          active
                            ? 'border-[#D46A4C] bg-[#D46A4C]/12 text-[#F5F3EE] font-semibold'
                            : 'border-white/12 bg-transparent text-[#B8B4AC] hover:border-white/25'
                        }`}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  data-testid="ulasan-report-submit-btn"
                  onClick={() => {
                    onReportReview(selectedReview.id, selectedReportReason);
                    setReportPanelOpen(false);
                  }}
                  className="tactile w-full py-2.5 border border-[#D46A4C] bg-[#D46A4C]/18 hover:bg-[#D46A4C]/28 text-[#F5F3EE] text-[11.5px] font-semibold"
                >
                  Kirim Laporan ke Kurator
                </button>
              </div>
            )}
          </footer>
        </div>
      </article>
    );
  }

  // =========================================================================
  // 2. NYT MOBILE APP DARK FRONT PAGE HUB (Zero Rounded Cards, Pure Broadsheet)
  // =========================================================================
  const leadReview =
    activeSection === 'semua'
      ? visibleReviews.find((item) => item.featured) ?? visibleReviews[0] ?? null
      : visibleReviews[0] ?? null;

  const feedReviews = leadReview
    ? visibleReviews.filter((item) => item.id !== leadReview.id)
    : [];

  const leadCatalogBook = leadReview
    ? findCatalogBookByTitle(books, leadReview.linkedBookTitles[0])
    : null;

  return (
    <div data-testid="ulasan-tab" className="text-[#F2F0EB]">
      {/* Authoritative NYT Masthead (Classic Double Rule + Quiet Curation & Submission Links) */}
      <header className="px-4 pt-3 pb-2.5 text-center border-b-[2px] border-[#E8E6E0]/85">
        <h2 className="font-serif text-[25px] font-semibold text-[#F5F3EE] tracking-[-0.025em] leading-none">
          Ulasan PustakaOne
        </h2>
        <div className="mt-2 flex items-center justify-between gap-2 text-[10.5px] text-[#928E86] tracking-[0.02em]">
          <span className="truncate">30 Nov 2026 · Kampus</span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              data-testid="ulasan-curation-btn"
              onClick={onOpenCurationDesk}
              className="tactile inline-flex items-center gap-1 text-[#C8C4BC] hover:text-white font-semibold border-b border-white/25 pb-0.5 shrink-0 whitespace-nowrap"
            >
              <span>Kurasi</span>
              {pendingCurationCount + reportedCount > 0 && (
                <span className="text-[#D46A4C] font-bold tabular-nums">
                  ({pendingCurationCount + reportedCount})
                </span>
              )}
            </button>
            <button
              type="button"
              data-testid="ulasan-write-btn"
              onClick={onOpenWriteReview}
              className="tactile inline-flex items-center gap-1 text-[#E6E3DC] hover:text-white font-semibold border-b border-white/30 pb-0.5 shrink-0 whitespace-nowrap"
            >
              <PenLine className="w-3 h-3 shrink-0" />
              <span>Tulis Ulasan</span>
            </button>
          </div>
        </div>
      </header>
      <div className="h-[3px] border-b border-white/20" aria-hidden="true" />

      {/* NYT Sticky Horizontal Section Tabs (Clean Text + 2px Ivory Underline) */}
      <nav
        aria-label="Rubrik Ulasan"
        className="sticky top-0 z-10 bg-[#121212]/95 backdrop-blur-md border-b border-white/12 px-4 flex items-center gap-4 overflow-x-auto no-scrollbar"
      >
        {SECTION_TABS.map((tab) => {
          const isActive = activeSection === tab.id;
          const labelWithCount =
            tab.id === 'tersimpan' && savedIds.length > 0
              ? `${tab.label} (${savedIds.length})`
              : tab.label;

          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`ulasan-section-${tab.id}`}
              aria-pressed={isActive}
              onClick={() => setActiveSection(tab.id)}
              className={`relative py-2.5 text-[12px] whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'font-semibold text-[#F5F3EE]'
                  : 'font-normal text-[#8E8A82] hover:text-[#D8D5CD]'
              }`}
            >
              {labelWithCount}
              {isActive && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5F3EE]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Empty State for Tersimpan / Pembaca */}
      {!leadReview ? (
        <div
          data-testid="ulasan-empty-saved"
          className="px-6 py-12 text-center space-y-2.5 border-b border-white/10"
        >
          {activeSection === 'pembaca' ? (
            <PenLine className="w-5 h-5 mx-auto text-[#8A867E]" />
          ) : (
            <Bookmark className="w-5 h-5 mx-auto text-[#8A867E]" />
          )}
          <h3 className="font-serif text-[17px] font-semibold text-[#F2F0EB]">
            {activeSection === 'pembaca'
              ? 'Belum ada kiriman ulasan pembaca'
              : 'Belum ada ulasan tersimpan'}
          </h3>
          <p className="text-[12.5px] text-[#928E86] leading-relaxed max-w-[260px] mx-auto">
            {activeSection === 'pembaca'
              ? 'Selesai membaca buku dari katalog? Jadilah yang pertama menulis ulasan singkat untuk teman kampus.'
              : 'Ketuk ikon simpan di sudut artikel mana saja untuk membacanya lagi nanti.'}
          </p>
          <button
            type="button"
            onClick={
              activeSection === 'pembaca'
                ? onOpenWriteReview
                : () => setActiveSection('semua')
            }
            className="tactile mt-2 inline-flex items-center justify-center px-4 py-2 rounded-[3px] border border-white/25 text-[12px] font-semibold text-[#F2F0EB] hover:bg-white/[0.06]"
          >
            {activeSection === 'pembaca' ? 'Tulis Ulasan Pertama' : 'Kembali ke Hari Ini'}
          </button>
        </div>
      ) : (
        <>
          {/* LEAD STORY — Authentic NYT Front-Page Story (No Clunky SaaS CTA Boxes) */}
          <article data-testid="ulasan-cover-story" className="pb-5 border-b border-white/12">
            {/* Edge-to-Edge 16:9 Editorial Photograph */}
            <button
              type="button"
              onClick={() => handleOpenReview(leadReview.id)}
              className="block w-full text-left group focus-visible:outline-none"
            >
              <div className="relative aspect-[16/9] w-full bg-[#181817] overflow-hidden">
                <EditorialPhoto
                  src={leadReview.heroImage}
                  alt={leadReview.title}
                  title={leadReview.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                />
              </div>
              <div className="px-4 pt-1.5 text-[10.5px] font-serif italic text-[#827F77]">
                {leadReview.imageCaption}
              </div>
            </button>

            {/* Lead Headline, Deck & Minimal Inline Utility Row */}
            <div className="px-4 pt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.03em] text-[#D46A4C]">
                  {leadReview.kicker}
                </span>
                <button
                  type="button"
                  data-testid={`ulasan-save-${leadReview.id}`}
                  onClick={() => handleToggleSave(leadReview)}
                  aria-label={
                    savedIds.includes(leadReview.id)
                      ? `Hapus ${leadReview.title} dari tersimpan`
                      : `Simpan ${leadReview.title}`
                  }
                  aria-pressed={savedIds.includes(leadReview.id)}
                  className={`tactile w-9 h-9 -mr-2 inline-flex items-center justify-center rounded-[4px] ${
                    savedIds.includes(leadReview.id)
                      ? 'text-[#F4F2EC]'
                      : 'text-[#8C8880] hover:text-[#F2F0EB]'
                  }`}
                >
                  <Bookmark
                    className="w-[16px] h-[16px]"
                    fill={savedIds.includes(leadReview.id) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              <button
                type="button"
                data-testid="ulasan-read-cover"
                onClick={() => handleOpenReview(leadReview.id)}
                className="block w-full text-left space-y-2 group"
              >
                <h3 className="font-serif text-[21.5px] font-semibold text-[#F4F2EC] leading-[1.2] tracking-[-0.02em] text-balance group-hover:text-white">
                  {leadReview.title}
                </h3>
                <p className="text-[13px] text-[#B8B4AC] leading-[1.58]">
                  {leadReview.dek}
                </p>
              </button>

              {/* Quiet Editorial Footer Row: Metadata Left · Direct Borrow Link Right */}
              <div className="pt-2 flex items-center justify-between gap-3 text-[11px]">
                <span className="text-[#8A867E] truncate tabular-nums">
                  {leadReview.authorName} · {leadReview.readMinutes} mnt baca
                </span>
                {leadCatalogBook && (
                  <button
                    type="button"
                    data-testid="ulasan-cover-borrow-btn"
                    onClick={() => onOpenBookDetail(leadCatalogBook.id)}
                    className="tactile inline-flex items-center gap-0.5 text-[#E8E6E0] hover:text-white font-semibold border-b border-white/35 pb-0.5 whitespace-nowrap shrink-0"
                  >
                    <span>Pinjam {leadCatalogBook.title}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </article>

          {/* SECONDARY STORIES — NYT Hairline-Separated Asymmetric Feed Rows */}
          {feedReviews.length > 0 && (
            <section aria-label="Daftar Ulasan Lainnya">
              <div className="px-4 pt-4 pb-2 flex items-baseline justify-between">
                <h3 className="font-serif text-[14.5px] font-semibold text-[#F4F2EC] tracking-[-0.01em]">
                  Pilihan Redaksi
                </h3>
              </div>

              <div className="divide-y divide-white/[0.10] border-t border-white/[0.10]">
                {feedReviews.map((review) => {
                  const isSaved = savedIds.includes(review.id);
                  return (
                    <article key={review.id} className="px-4 py-4">
                      <div className="flex items-start justify-between gap-3.5">
                        <button
                          type="button"
                          data-testid={`ulasan-item-${review.id}`}
                          onClick={() => handleOpenReview(review.id)}
                          className="min-w-0 flex-1 text-left space-y-1.5 group"
                        >
                          <div className="text-[10.5px] font-medium text-[#9A968E]">
                            {review.kicker}
                          </div>
                          <h4 className="font-serif text-[15.5px] font-semibold text-[#F2F0EB] leading-[1.26] tracking-[-0.015em] text-balance group-hover:text-white">
                            {review.title}
                          </h4>
                          <p className="text-[12px] text-[#A4A098] leading-[1.52] line-clamp-2">
                            {review.dek}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenReview(review.id)}
                          aria-label={`Buka ulasan ${review.title}`}
                          className="shrink-0 w-[92px] h-[72px] rounded-[2px] overflow-hidden border border-white/10 bg-[#1A1A19] mt-1"
                        >
                          <EditorialPhoto
                            src={review.heroImage}
                            alt={review.title}
                            title={review.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#86827A]">
                        <span className="truncate tabular-nums">
                          {review.authorName} · {review.readMinutes} mnt ·{' '}
                          {review.publishedLabel}
                        </span>
                        <button
                          type="button"
                          data-testid={`ulasan-save-${review.id}`}
                          onClick={() => handleToggleSave(review)}
                          aria-label={
                            isSaved
                              ? `Hapus ${review.title} dari tersimpan`
                              : `Simpan ${review.title}`
                          }
                          aria-pressed={isSaved}
                          className={`tactile w-8 h-8 -mr-1.5 inline-flex items-center justify-center rounded-[4px] shrink-0 ${
                            isSaved
                              ? 'text-[#F4F2EC]'
                              : 'text-[#86827A] hover:text-[#F2F0EB]'
                          }`}
                        >
                          <Bookmark
                            className="w-[15px] h-[15px]"
                            fill={isSaved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* NYT BEST SELLERS — Full-Bleed Double-Rule Broadsheet Section (Zero Rounded Card Box) */}
      <section
        aria-label="Buku Paling Ramai di Kampus"
        className="mt-2 bg-[#161615] border-t-[3px] border-t-[#E8E6E0]/85"
      >
        <div className="h-[3px] border-b border-white/20" aria-hidden="true" />
        <div className="px-4 py-3.5 border-b border-white/10 flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-[16px] font-semibold text-[#F4F2EC] tracking-[-0.01em]">
            Paling Ramai di Kampus
          </h3>
          <span className="text-[11px] text-[#8E8A82] shrink-0 whitespace-nowrap">
            Pekan Ini
          </span>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {topCampusBooks.map((book, idx) => (
            <button
              key={book.id}
              type="button"
              onClick={() => onOpenBookDetail(book.id)}
              className="tactile w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-white/[0.03] transition-colors"
            >
              <span className="font-serif text-[19px] font-normal text-[#9A968E] w-4 shrink-0 tabular-nums leading-none">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-serif text-[14px] font-semibold text-[#F2F0EB] leading-snug truncate">
                  {book.title}
                </div>
                <div className="text-[11px] text-[#8E8A82] truncate mt-0.5 tabular-nums">
                  {book.author} · {book.borrowCount}x dipinjam
                </div>
              </div>
              <span className="text-[11.5px] font-medium text-[#DCD9D0] border-b border-white/30 pb-0.5 shrink-0 whitespace-nowrap">
                Pinjam
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
