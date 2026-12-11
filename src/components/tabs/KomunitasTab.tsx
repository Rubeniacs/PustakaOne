import { useState, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Heart,
  PenLine,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Book, CommunityPost, CommunityPostType } from '../../types/pustaka';
import {
  filterCommunityPosts,
  findCatalogBookByTitle,
  validateCommunityPostInput,
  type CommunityFeedFilter,
} from '../../utils/communityFeed';

interface KomunitasTabProps {
  posts: CommunityPost[];
  books: Book[];
  onCreatePost: (payload: {
    type: CommunityPostType;
    bookTitle: string;
    bookAuthor: string;
    content: string;
  }) => void;
  onToggleLike: (postId: number) => void;
  onOpenBookDetail: (bookId: number) => void;
}

export function KomunitasTab({
  posts,
  books,
  onCreatePost,
  onToggleLike,
  onOpenBookDetail,
}: KomunitasTabProps) {
  const [filter, setFilter] = useState<CommunityFeedFilter>('semua');
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState<CommunityPostType>('request');
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const visiblePosts = filterCommunityPosts(posts, filter);
  const openRequestsCount = posts.filter(
    (p) => p.type === 'request' && !p.fulfilledBy
  ).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErr = validateCommunityPostInput({
      type: postType,
      bookTitle,
      bookAuthor,
      content,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    onCreatePost({
      type: postType,
      bookTitle: bookTitle.trim(),
      bookAuthor: bookAuthor.trim() || 'Penulis Komunitas',
      content: content.trim(),
    });
    setBookTitle('');
    setBookAuthor('');
    setContent('');
    setError(null);
    setComposerOpen(false);
    setFilter(postType === 'request' ? 'request' : 'semua');
  };

  return (
    <div data-testid="komunitas-tab" className="space-y-4">
      {/* Warm Editorial Community Header */}
      <div className="flex items-start justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <h2 className="font-serif text-[21px] font-bold text-obsidian leading-tight tracking-tight">
            Komunitas Kampus
          </h2>
          <p className="text-[11.5px] text-slate-muted mt-0.5 leading-snug">
            Cerita buku yang dibagi &amp; request buku yang sedang dicari.
          </p>
        </div>

        <button
          type="button"
          data-testid="komunitas-open-composer"
          onClick={() => {
            setError(null);
            setComposerOpen((prev) => !prev);
          }}
          className={`tactile px-3 py-2 rounded-xl text-[11.5px] font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-[var(--shadow-card)] ${
            composerOpen
              ? 'bg-surface border border-hairline text-obsidian'
              : 'bg-forest hover:bg-forest-hover text-white'
          }`}
        >
          {composerOpen ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <PenLine className="w-3.5 h-3.5" />
              <span>Tulis / Request</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Post & Request Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          data-testid="komunitas-composer"
          className="rounded-[20px] bg-surface border border-forest/30 p-3.5 shadow-[var(--shadow-card)] space-y-3"
        >
          {/* Toggle Cerita Buku vs Request Buku */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-alabaster border border-hairline gap-1">
            <button
              type="button"
              data-testid="composer-type-request"
              onClick={() => {
                setPostType('request');
                setError(null);
              }}
              className={`py-1.5 rounded-lg text-[11.5px] transition-colors ${
                postType === 'request'
                  ? 'bg-terracotta text-white font-bold shadow-xs'
                  : 'text-slate-muted font-semibold'
              }`}
            >
              Request Buku
            </button>
            <button
              type="button"
              data-testid="composer-type-cerita"
              onClick={() => {
                setPostType('cerita');
                setError(null);
              }}
              className={`py-1.5 rounded-lg text-[11.5px] transition-colors ${
                postType === 'cerita'
                  ? 'bg-forest text-white font-bold shadow-xs'
                  : 'text-slate-muted font-semibold'
              }`}
            >
              Cerita Buku
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="komunitas-book-title"
                className="block text-[10.5px] font-bold text-obsidian mb-1"
              >
                {postType === 'request' ? 'Judul Buku Dicari' : 'Judul Buku'}
              </label>
              <input
                id="komunitas-book-title"
                data-testid="composer-book-title"
                type="text"
                value={bookTitle}
                onChange={(e) => {
                  setBookTitle(e.target.value);
                  setError(null);
                }}
                placeholder={
                  postType === 'request' ? 'Mis. Laut Bercerita' : 'Mis. Sapiens'
                }
                className="w-full px-3 py-2 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12px] text-obsidian"
              />
            </div>
            <div>
              <label
                htmlFor="komunitas-book-author"
                className="block text-[10.5px] font-bold text-obsidian mb-1"
              >
                Penulis
              </label>
              <input
                id="komunitas-book-author"
                data-testid="composer-book-author"
                type="text"
                value={bookAuthor}
                onChange={(e) => {
                  setBookAuthor(e.target.value);
                  setError(null);
                }}
                placeholder="Nama penulis"
                className="w-full px-3 py-2 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12px] text-obsidian"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="komunitas-content"
              className="block text-[10.5px] font-bold text-obsidian mb-1"
            >
              {postType === 'request'
                ? 'Kenapa lagi cari buku ini?'
                : 'Kesan atau kutipan singkat'}
            </label>
            <textarea
              id="komunitas-content"
              data-testid="composer-content"
              rows={2}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setError(null);
              }}
              placeholder={
                postType === 'request'
                  ? 'Contoh: Buat bahan diskusi minggu depan, kalau ada yang punya boleh taruh di katalog ya!'
                  : 'Contoh: Bab 3-nya seru banget, bikin paham cara kerja kebiasaan sehari-hari.'
              }
              className="w-full px-3 py-2 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12px] text-obsidian resize-none leading-relaxed"
            />
          </div>

          {postType === 'request' && (
            <p className="text-[10.5px] text-forest bg-mint/60 rounded-xl px-3 py-2 leading-snug">
              Request kamu otomatis muncul di radar <strong>Tab Dampak Pustakawan</strong> supaya pemilik buku bisa langsung menawarkannya.
            </p>
          )}

          {error && (
            <div className="rounded-xl bg-crimson-soft border border-crimson/25 px-3 py-2 text-[11px] font-semibold text-crimson">
              {error}
            </div>
          )}

          <button
            type="button"
            data-testid="composer-submit"
            onClick={handleSubmit}
            className={`tactile w-full py-2.5 rounded-xl text-white text-[12px] font-bold ${
              postType === 'request'
                ? 'bg-terracotta hover:bg-terracotta-hover'
                : 'bg-forest hover:bg-forest-hover'
            }`}
          >
            {postType === 'request'
              ? 'Kirim Request ke Komunitas'
              : 'Bagikan ke Feed Komunitas'}
          </button>
        </form>
      )}

      {/* 3-Way Feed Filter Strip */}
      <div
        className="grid grid-cols-3 p-1 rounded-full bg-obsidian/[0.05] border border-hairline gap-1"
        role="tablist"
        aria-label="Filter Feed Komunitas"
      >
        {(
          [
            { id: 'semua', label: 'Semua' },
            { id: 'cerita', label: 'Cerita Buku' },
            { id: 'request', label: `Dicari (${openRequestsCount})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`komunitas-filter-${tab.id}`}
              onClick={() => setFilter(tab.id)}
              className={`py-1.5 rounded-full text-[11px] text-center transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-surface text-obsidian font-bold shadow-[var(--shadow-card)]'
                  : 'text-slate-muted font-semibold hover:text-obsidian'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Social Feed Cards */}
      <div className="space-y-3">
        {visiblePosts.map((post) => {
          const matchedBook =
            (post.fulfilledBookId
              ? books.find((b) => b.id === post.fulfilledBookId)
              : null) ??
            (post.linkedBookId
              ? books.find((b) => b.id === post.linkedBookId)
              : null) ??
            findCatalogBookByTitle(books, post.bookTitle);

          const isRequest = post.type === 'request';
          const isFulfilled = Boolean(post.fulfilledBy);

          return (
            <article
              key={post.id}
              data-testid={`komunitas-post-${post.id}`}
              className="rounded-[20px] bg-surface border border-hairline p-4 shadow-[var(--shadow-card)] space-y-3"
            >
              {/* Author & Tag Header */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#EAE6DD] text-forest text-[11.5px] font-bold flex items-center justify-center shrink-0">
                    {post.authorInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold text-obsidian leading-tight truncate">
                      {post.authorName}
                    </div>
                    <div className="text-[10.5px] text-slate-muted mt-0.5 truncate">
                      {post.authorJurusan} · {post.timeAgo}
                    </div>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 whitespace-nowrap ${
                    isFulfilled
                      ? 'bg-mint text-forest'
                      : isRequest
                      ? 'bg-terracotta-soft text-terracotta'
                      : 'bg-forest-soft text-forest'
                  }`}
                >
                  {isFulfilled
                    ? 'Tersedia!'
                    : isRequest
                    ? 'Dicari'
                    : 'Cerita Buku'}
                </span>
              </div>

              {/* Post Copy */}
              <p className="text-[12.5px] text-obsidian/90 leading-relaxed">
                {post.content}
              </p>

              {/* Embedded Book Reference Strip */}
              <div className="rounded-xl bg-alabaster border border-hairline px-3 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isFulfilled
                        ? 'bg-mint text-forest'
                        : isRequest
                        ? 'bg-terracotta-soft text-terracotta'
                        : 'bg-forest text-white'
                    }`}
                  >
                    {isFulfilled ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : isRequest ? (
                      <Search className="w-4 h-4" />
                    ) : (
                      <BookOpen className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-serif text-[13px] font-bold text-obsidian leading-tight truncate">
                      {post.bookTitle}
                    </div>
                    <div className="text-[10.5px] text-slate-muted truncate mt-0.5">
                      {isFulfilled
                        ? `Baru dibagi oleh ${post.fulfilledBy}`
                        : post.bookAuthor}
                    </div>
                  </div>
                </div>

                {matchedBook && (
                  <button
                    type="button"
                    onClick={() => onOpenBookDetail(matchedBook.id)}
                    className="tactile px-2.5 py-1.5 rounded-lg bg-forest hover:bg-forest-hover text-white text-[10.5px] font-bold shrink-0 whitespace-nowrap"
                  >
                    Pinjam Rp 0
                  </button>
                )}
              </div>

              {/* Action Footer */}
              <div className="flex items-center justify-between pt-0.5 text-[11px]">
                <button
                  type="button"
                  data-testid={`komunitas-like-${post.id}`}
                  onClick={() => onToggleLike(post.id)}
                  className={`tactile inline-flex items-center gap-1.5 font-bold transition-colors ${
                    post.likedByMe
                      ? 'text-terracotta'
                      : 'text-slate-muted hover:text-obsidian'
                  }`}
                >
                  {isRequest ? (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Heart
                      className={`w-3.5 h-3.5 shrink-0 ${
                        post.likedByMe ? 'fill-current' : ''
                      }`}
                    />
                  )}
                  <span className="tabular-nums">
                    {isRequest
                      ? `${post.likesCount} ikut cari`
                      : `${post.likesCount} suka`}
                  </span>
                </button>

                <span className="text-[10.5px] text-slate-muted">
                  {isFulfilled
                    ? 'Sudah masuk katalog'
                    : isRequest
                    ? 'Tampil di radar Pustakawan'
                    : 'Pembaca Kampus'}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
