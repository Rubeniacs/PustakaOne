import {
  BookPlus,
  CheckCircle2,
  HeartHandshake,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type {
  Book,
  BorrowRequest,
  CommunityPost,
  LedgerItem,
  LentBook,
  UserProfile,
} from '../../types/pustaka';
import { computeHostImpactStats } from '../../utils/communityFeed';
import { formatRupiah } from '../../utils/escrow';
import { maskPayoutAccount } from '../../utils/hostUpgrade';

interface DampakTabProps {
  profile: UserProfile;
  myCollection: Book[];
  requests: BorrowRequest[];
  lentOut: LentBook[];
  ledger: LedgerItem[];
  communityPosts: CommunityPost[];
  onFulfillRequest: (post: CommunityPost) => void;
}

export function DampakTab({
  profile,
  myCollection,
  requests,
  lentOut,
  ledger,
  communityPosts,
  onFulfillRequest,
}: DampakTabProps) {
  const stats = computeHostImpactStats({
    myCollection,
    requests,
    lentOut,
    ledger,
    communityPosts,
  });

  const bookRequests = communityPosts.filter((p) => p.type === 'request');

  return (
    <div data-testid="dampak-tab" className="space-y-4">
      {/* PART 1 (3B): DAMPAK BERBAGI & PROTEKSI ESCROW */}
      <div className="rounded-[22px] bg-forest text-white p-4 shadow-[var(--shadow-card)] relative overflow-hidden">
        <div
          className="absolute -right-10 -top-10 w-36 h-36 rounded-full border border-white/10 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
            <HeartHandshake className="w-4 h-4 shrink-0" />
            <span>Dampak Berbagimu di Kampus</span>
          </div>

          <div>
            <div className="text-[10.5px] text-white/75">
              Perkiraan uang buku yang berhasil dihemat teman kampus
            </div>
            <div
              data-testid="dampak-estimated-savings"
              className="font-serif text-[25px] font-bold tracking-tight tabular-nums mt-0.5 leading-tight"
            >
              {formatRupiah(stats.estimatedCampusSavings)}
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 grid grid-cols-3 divide-x divide-white/15 text-center tabular-nums">
            <div className="pr-2">
              <div className="text-[10px] text-white/75">Total Dibaca</div>
              <div className="text-[13.5px] font-bold mt-0.5">
                {stats.totalBorrowsHelped}x
              </div>
            </div>
            <div className="px-2">
              <div className="text-[10px] text-white/75">Buku Aktif</div>
              <div className="text-[13.5px] font-bold text-emerald-200 mt-0.5">
                {stats.availableBooksCount} Buku
              </div>
            </div>
            <div className="pl-2">
              <div className="text-[10px] text-white/75">Escrow Aktif</div>
              <div className="text-[13.5px] font-bold mt-0.5">
                {formatRupiah(stats.activeProtectedEscrow)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact 80% Compensation & Payout Card */}
      <div className="rounded-[18px] bg-surface border border-hairline p-3.5 shadow-[var(--shadow-card)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-mint text-forest flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-bold text-obsidian leading-tight">
                Kompensasi Denda 80%
              </div>
              <div className="text-[10.5px] text-slate-muted truncate mt-0.5">
                {profile.payoutInfo
                  ? `Cair ke ${profile.payoutInfo.provider} · ${maskPayoutAccount(profile.payoutInfo.accountNumber)}`
                  : 'Rp 12.000/hari hanya jika peminjam telat'}
              </div>
            </div>
          </div>
          <span
            data-testid="dampak-compensation-total"
            className="text-[13.5px] font-extrabold text-forest tabular-nums shrink-0"
          >
            {formatRupiah(stats.earnedCompensation80)}
          </span>
        </div>

        <div className="rounded-xl bg-alabaster border border-hairline px-3 py-2 flex items-center gap-2 text-[10.5px] text-slate-muted leading-snug">
          <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" />
          <span>
            Pinjam tepat waktu tetap Rp 0 gratis. Kompensasi 80% otomatis menjaga waktu &amp; bukumu jika ada keterlambatan.
          </span>
        </div>
      </div>

      {/* PART 2 (3C): RADAR REQUEST BUKU DARI KOMUNITAS */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div>
            <h3 className="font-serif text-[16px] font-bold text-obsidian leading-tight">
              Buku Lagi Dicari Mahasiswa
            </h3>
            <p className="text-[11px] text-slate-muted mt-0.5">
              Punya bukunya di rak kos? Bantu teman kampus baca gratis.
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-terracotta-soft text-terracotta text-[10.5px] font-bold tabular-nums shrink-0 whitespace-nowrap">
            {stats.openBookRequestsCount} Dicari
          </span>
        </div>

        {bookRequests.length === 0 ? (
          <div className="rounded-2xl bg-surface border border-hairline p-6 text-center shadow-[var(--shadow-card)]">
            <p className="text-[12.5px] font-bold text-obsidian">
              Belum ada request buku baru
            </p>
            <p className="text-[11.5px] text-slate-muted mt-1">
              Permintaan buku dari tab Komunitas akan langsung muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {bookRequests.map((reqPost) => {
              const isFulfilled = Boolean(reqPost.fulfilledBy);
              return (
                <article
                  key={reqPost.id}
                  data-testid={`dampak-request-${reqPost.id}`}
                  className={`rounded-[18px] bg-surface border p-3.5 shadow-[var(--shadow-card)] space-y-2.5 ${
                    isFulfilled ? 'border-forest/30' : 'border-hairline'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isFulfilled
                            ? 'bg-mint text-forest'
                            : 'bg-terracotta-soft text-terracotta'
                        }`}
                      >
                        {isFulfilled ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Search className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="font-serif text-[14px] font-bold text-obsidian leading-tight truncate">
                          {reqPost.bookTitle}
                        </div>
                        <div className="text-[10.5px] text-slate-muted truncate mt-0.5">
                          {reqPost.bookAuthor}
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-terracotta shrink-0 whitespace-nowrap tabular-nums">
                      <Sparkles className="w-3 h-3" />
                      <span>{reqPost.likesCount} cari</span>
                    </span>
                  </div>

                  <p className="text-[11.5px] text-obsidian/85 leading-relaxed">
                    “{reqPost.content}”
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10.5px] text-slate-muted truncate">
                      Diminta oleh <strong className="text-obsidian">{reqPost.authorName}</strong>
                    </span>

                    {isFulfilled ? (
                      <span className="px-2.5 py-1 rounded-lg bg-mint text-forest text-[10.5px] font-bold shrink-0 whitespace-nowrap">
                        Sudah Dipenuhi
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`fulfill-request-${reqPost.id}`}
                        onClick={() => onFulfillRequest(reqPost)}
                        className="tactile px-3 py-1.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                      >
                        <BookPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>Saya Punya Buku Ini</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
