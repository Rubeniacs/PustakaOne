import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookOpen, PenLine } from 'lucide-react';
import type { Book, EditorialSection } from '../../types/pustaka';
import { groupBooksByTitle } from '../../utils/catalogCopies';
import { validateReaderReviewInput } from '../../utils/returnDispute';
import { BottomSheet } from './BottomSheet';

export interface WriteReviewPayload {
  bookTitle: string;
  bookAuthor: string;
  headline: string;
  body: string;
  pullQuote: string;
  section: Exclude<EditorialSection, 'semua' | 'tersimpan'>;
}

interface WriteReviewSheetProps {
  open: boolean;
  books: Book[];
  prefilledBook?: { title: string; author: string } | null;
  isPostReturnPrompt?: boolean;
  onClose: () => void;
  onPublish: (payload: WriteReviewPayload) => void;
}

const SECTION_CHOICES: Array<{
  id: Exclude<EditorialSection, 'semua' | 'tersimpan'>;
  label: string;
}> = [
  { id: 'pembaca', label: 'Ulasan Pembaca' },
  { id: 'bedah', label: 'Bedah Buku' },
  { id: 'santai', label: 'Bacaan Santai' },
  { id: 'pilihan', label: 'Pilihan' },
];

export function WriteReviewSheet({
  open,
  books,
  prefilledBook,
  isPostReturnPrompt = false,
  onClose,
  onPublish,
}: WriteReviewSheetProps) {
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [pullQuote, setPullQuote] = useState('');
  const [section, setSection] =
    useState<Exclude<EditorialSection, 'semua' | 'tersimpan'>>('pembaca');
  const [error, setError] = useState<string | null>(null);

  const uniqueCatalogTitles = useMemo(
    () => groupBooksByTitle(books).slice(0, 12),
    [books]
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setHeadline('');
    setBody('');
    setPullQuote('');
    setSection('pembaca');
    if (prefilledBook) {
      setBookTitle(prefilledBook.title);
      setBookAuthor(prefilledBook.author);
    } else {
      setBookTitle('');
      setBookAuthor('');
    }
  }, [open, prefilledBook]);

  const handleSelectQuickBook = (title: string, author: string) => {
    setBookTitle(title);
    setBookAuthor(author);
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateReaderReviewInput({ bookTitle, headline, body });
    if (err) {
      setError(err);
      return;
    }
    onPublish({
      bookTitle: bookTitle.trim(),
      bookAuthor: bookAuthor.trim(),
      headline: headline.trim(),
      body: body.trim(),
      pullQuote: pullQuote.trim(),
      section,
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={
        isPostReturnPrompt
          ? 'Tulis Ulasan Setelah Selesai Membaca'
          : 'Tulis Ulasan Buku untuk Kampus'
      }
      zIndexClass="z-40"
    >
      <div data-testid="write-review-sheet" className="space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-forest">
            {isPostReturnPrompt ? (
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PenLine className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isPostReturnPrompt
                ? 'Selesai Membaca · Bagikan Kesanmu'
                : 'Kiriman Pembaca · Tab Ulasan'}
            </span>
          </div>
          <h3 className="font-serif text-[18.5px] font-bold text-obsidian leading-snug mt-0.5">
            {isPostReturnPrompt && prefilledBook
              ? `Baru selesai baca "${prefilledBook.title}"?`
              : 'Tulis Ulasan Singkatmu'}
          </h3>
          <p className="text-[11.5px] text-slate-muted mt-0.5 leading-relaxed">
            {isPostReturnPrompt
              ? 'Tulis kesan jujurmu 2–3 kalimat saja biar teman kampus tahu buku ini cocok untuk siapa. Langsung terbit di tab Ulasan!'
              : 'Ceritakan bagian paling menarik dari buku yang baru kamu baca supaya makin banyak mahasiswa tertarik meminjamnya.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {/* Book Title Picker / Input */}
          <div>
            <label
              htmlFor="review-book-title"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Buku yang Diulas
            </label>
            <input
              id="review-book-title"
              data-testid="review-book-title-input"
              type="text"
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Contoh: Atomic Habits atau Sapiens"
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-semibold text-obsidian focus:outline-none focus:border-forest"
            />
            {!prefilledBook && (
              <div className="mt-1.5 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {uniqueCatalogTitles.slice(0, 6).map((group) => (
                  <button
                    key={group.normalizedTitle}
                    type="button"
                    onClick={() =>
                      handleSelectQuickBook(
                        group.primaryBook.title,
                        group.primaryBook.author
                      )
                    }
                    className={`tactile shrink-0 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap ${
                      bookTitle.trim().toLowerCase() === group.normalizedTitle
                        ? 'bg-forest text-white border-forest'
                        : 'bg-surface border-hairline text-slate-muted hover:text-obsidian'
                    }`}
                  >
                    {group.primaryBook.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Editorial Section Choice */}
          <div>
            <div className="text-[11.5px] font-bold text-obsidian mb-1">
              Rubrik Ulasan
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SECTION_CHOICES.map((opt) => {
                const active = section === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`write-review-section-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => setSection(opt.id)}
                    className={`tactile py-2 px-2.5 rounded-xl border text-[11px] font-bold text-center whitespace-nowrap ${
                      active
                        ? 'bg-forest text-white border-forest'
                        : 'bg-alabaster border-hairline text-obsidian hover:border-forest/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div
              data-testid="write-review-governance-note"
              className={`mt-2 rounded-xl px-3 py-2 text-[11px] leading-snug border ${
                section === 'pembaca'
                  ? 'bg-mint/65 border-forest/15 text-forest font-medium'
                  : 'bg-alabaster border-hairline text-obsidian/85 font-medium'
              }`}
            >
              {section === 'pembaca'
                ? 'Terbit langsung di rubrik Pembaca · dijaga moderasi komunitas.'
                : 'Masuk antrean Meja Kurasi Redaksi Kampus sebelum tampil di rubrik utama.'}
            </div>
          </div>

          {/* Review Headline */}
          <div>
            <label
              htmlFor="review-headline"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Judul Ulasan
            </label>
            <input
              id="review-headline"
              data-testid="review-headline-input"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Contoh: Kenapa buku ini enak banget dibaca sebelum tidur"
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium text-obsidian focus:outline-none focus:border-forest"
            />
          </div>

          {/* Review Body */}
          <div>
            <label
              htmlFor="review-body"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Isi Ulasan Singkat
            </label>
            <textarea
              id="review-body"
              data-testid="review-body-input"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Apa hal paling berkesan dari buku ini? Cocok dibaca mahasiswa jurusan apa?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[12.5px] text-obsidian leading-relaxed focus:outline-none focus:border-forest resize-none"
            />
          </div>

          {/* Optional Pull Quote */}
          <div>
            <label
              htmlFor="review-quote"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Kutipan / Kesimpulan Favorit{' '}
              <span className="font-normal text-slate-muted">(Opsional)</span>
            </label>
            <input
              id="review-quote"
              data-testid="review-quote-input"
              type="text"
              value={pullQuote}
              onChange={(e) => setPullQuote(e.target.value)}
              placeholder="1 kalimat paling ngena yang kamu ingat dari buku ini"
              className="w-full px-3.5 py-2 rounded-xl bg-alabaster border border-hairline text-[12px] text-obsidian focus:outline-none focus:border-forest"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11.5px] font-semibold text-crimson"
            >
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              data-testid="write-review-cancel-btn"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted hover:text-obsidian whitespace-nowrap"
            >
              {isPostReturnPrompt ? 'Nanti Saja' : 'Batal'}
            </button>
            <button
              type="submit"
              data-testid="write-review-submit-btn"
              className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
            >
              {section === 'pembaca'
                ? 'Terbitkan Langsung'
                : 'Kirim ke Meja Kurasi'}
            </button>
          </div>
        </form>
      </div>
    </BottomSheet>
  );
}
