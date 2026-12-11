import { BookPlus } from 'lucide-react';
import type { Book } from '../../types/pustaka';
import { MiniBookCover } from '../BookCover';

interface KoleksiTabProps {
  myCollection: Book[];
  onToggleAvailability: (bookId: number) => void;
  onOpenAddBook: () => void;
}

export function KoleksiTab({
  myCollection,
  onToggleAvailability,
  onOpenAddBook,
}: KoleksiTabProps) {
  const availableCount = myCollection.filter((b) => b.available).length;
  const totalBorrows = myCollection.reduce((sum, b) => sum + b.borrowCount, 0);

  return (
    <div data-testid="koleksi-tab" className="space-y-4">
      {/* Header + Add Book Action */}
      <div className="flex items-start justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <h2 className="font-serif text-[21px] font-bold text-obsidian leading-tight tracking-tight">
            Koleksi Bukuku
          </h2>
          <p className="text-[11.5px] text-slate-muted mt-0.5 leading-snug">
            Atur buku mana yang sedang tersedia di katalog kampus.
          </p>
        </div>

        <button
          type="button"
          data-testid="koleksi-add-book-btn"
          onClick={onOpenAddBook}
          className="tactile px-3 py-2 rounded-xl bg-forest hover:bg-forest-hover text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-[var(--shadow-card)]"
        >
          <BookPlus className="w-3.5 h-3.5" />
          <span>Tambah Buku</span>
        </button>
      </div>

      {/* Compact Shelf Stats */}
      <div className="grid grid-cols-3 rounded-2xl bg-surface border border-hairline divide-x divide-hairline text-center py-2.5 shadow-[var(--shadow-card)] tabular-nums">
        <div className="px-2">
          <div className="text-[10.5px] text-slate-muted">Total Buku</div>
          <div className="text-[14px] font-bold text-obsidian mt-0.5">
            {myCollection.length}
          </div>
        </div>
        <div className="px-2">
          <div className="text-[10.5px] text-slate-muted">Tersedia</div>
          <div className="text-[14px] font-bold text-forest mt-0.5">
            {availableCount}
          </div>
        </div>
        <div className="px-2">
          <div className="text-[10.5px] text-slate-muted">Total Dibaca</div>
          <div className="text-[14px] font-bold text-terracotta mt-0.5">
            {totalBorrows}x
          </div>
        </div>
      </div>

      {/* Shelf List */}
      {myCollection.length === 0 ? (
        <div className="rounded-2xl bg-surface border border-hairline p-8 text-center shadow-[var(--shadow-card)] space-y-2.5">
          <p className="text-[13.5px] font-bold text-obsidian">
            Rak bukumu masih kosong
          </p>
          <p className="text-[12px] text-slate-muted leading-relaxed">
            Bagikan buku yang sedang tidak dipakai supaya teman kampus bisa ikut baca gratis.
          </p>
          <button
            type="button"
            onClick={onOpenAddBook}
            className="tactile inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[12px] font-bold"
          >
            <BookPlus className="w-4 h-4" />
            <span>Tambah Buku Pertama</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {myCollection.map((book) => (
            <article
              key={book.id}
              className="rounded-2xl bg-surface border border-hairline p-3.5 shadow-[var(--shadow-card)] flex items-center gap-3"
            >
              <MiniBookCover
                title={book.title}
                author={book.author}
                coverBg={book.coverBg}
                coverAccent={book.coverAccent}
              />
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-[14.5px] font-bold text-obsidian leading-snug truncate">
                  {book.title}
                </h3>
                <p className="text-[11px] text-slate-muted truncate mt-0.5">
                  {book.category} · {book.borrowCount}x dipinjam
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] whitespace-nowrap">
                  <span className="font-bold text-forest">{book.condition}</span>
                  <span
                    className={`font-semibold ${
                      book.available ? 'text-emerald-escrow' : 'text-slate-muted'
                    }`}
                  >
                    · {book.available ? 'Tersedia' : 'Disimpan'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={book.available}
                aria-label={`Ubah ketersediaan ${book.title}`}
                onClick={() => onToggleAvailability(book.id)}
                className={`tactile relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  book.available ? 'bg-forest' : 'bg-obsidian/15'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    book.available ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
