import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { EditorialReview } from '../../types/pustaka';
import {
  CURATION_REJECT_REASONS,
  getHiddenReviews,
  getPendingCurationReviews,
  getReportedReviews,
  isReviewPublished,
} from '../../utils/reviewCuration';
import { BottomSheet } from './BottomSheet';

interface CurationDeskSheetProps {
  open: boolean;
  reviews: EditorialReview[];
  curatorName: string;
  onClose: () => void;
  onApprove: (reviewId: string, promoteToFeatured: boolean) => void;
  onReject: (reviewId: string, note: string) => void;
  onToggleHide: (reviewId: string, hide: boolean, reason?: string) => void;
  onDismissReport: (reviewId: string) => void;
}

const SECTION_LABELS: Record<EditorialReview['section'], string> = {
  pembaca: 'Ulasan Pembaca',
  bedah: 'Bedah Buku',
  pilihan: 'Pilihan',
  santai: 'Bacaan Santai',
};

export function CurationDeskSheet({
  open,
  reviews,
  curatorName,
  onClose,
  onApprove,
  onReject,
  onToggleHide,
  onDismissReport,
}: CurationDeskSheetProps) {
  const [subTab, setSubTab] = useState<'queue' | 'live'>('queue');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>(
    CURATION_REJECT_REASONS[0]
  );

  const pendingReviews = getPendingCurationReviews(reviews);
  const reportedReviews = getReportedReviews(reviews);
  const publishedReviews = reviews.filter(isReviewPublished);
  const hiddenReviews = getHiddenReviews(reviews);

  const handleConfirmReject = (reviewId: string) => {
    onReject(reviewId, rejectReason);
    setRejectingId(null);
    setRejectReason(CURATION_REJECT_REASONS[0]);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Meja Kurasi Redaksi Kampus"
      zIndexClass="z-40"
    >
      <div data-testid="curation-desk-sheet" className="space-y-4">
        {/* Header */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-forest">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Kurator Kampus · {curatorName}</span>
          </div>
          <h3 className="font-serif text-[18.5px] font-bold text-obsidian leading-snug">
            Meja Kurasi Redaksi Kampus
          </h3>
          <p className="text-[11.5px] text-slate-muted leading-relaxed">
            Rubrik Pembaca terbit langsung (post-moderasi). Rubrik Redaksi &amp;
            Headline Utama ditinjau Kurator Kampus sebelum tampil.
          </p>
        </div>

        {/* 2-Way Segmented Tabs */}
        <div
          className="grid grid-cols-2 p-1 rounded-2xl bg-alabaster border border-hairline"
          role="tablist"
          aria-label="Tab Meja Kurasi"
        >
          <button
            type="button"
            role="tab"
            data-testid="curation-tab-queue"
            aria-selected={subTab === 'queue'}
            onClick={() => setSubTab('queue')}
            className={`py-2 px-2 rounded-xl text-[11.5px] transition-colors whitespace-nowrap ${
              subTab === 'queue'
                ? 'bg-surface text-obsidian font-bold shadow-[var(--shadow-card)]'
                : 'text-slate-muted font-semibold hover:text-obsidian'
            }`}
          >
            Antrean ({pendingReviews.length})
          </button>
          <button
            type="button"
            role="tab"
            data-testid="curation-tab-live"
            aria-selected={subTab === 'live'}
            onClick={() => setSubTab('live')}
            className={`py-2 px-2 rounded-xl text-[11.5px] transition-colors whitespace-nowrap ${
              subTab === 'live'
                ? 'bg-surface text-obsidian font-bold shadow-[var(--shadow-card)]'
                : 'text-slate-muted font-semibold hover:text-obsidian'
            }`}
          >
            {reportedReviews.length > 0
              ? `Terbit & Laporan (${reportedReviews.length})`
              : `Terbit & Laporan (${publishedReviews.length})`}
          </button>
        </div>

        {/* TAB 1: PENDING EDITORIAL QUEUE */}
        {subTab === 'queue' ? (
          pendingReviews.length === 0 ? (
            <div
              data-testid="curation-empty-queue"
              className="rounded-2xl bg-alabaster border border-hairline px-5 py-8 text-center space-y-1.5"
            >
              <CheckCircle2 className="w-6 h-6 mx-auto text-forest" />
              <div className="font-serif text-[15px] font-bold text-obsidian">
                Antrean kurasi sudah bersih
              </div>
              <p className="text-[11.5px] text-slate-muted leading-relaxed">
                Semua kiriman rubrik Redaksi sudah selesai ditinjau. Kiriman baru
                dari mahasiswa akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingReviews.map((review) => {
                const isRejectOpen = rejectingId === review.id;
                return (
                  <article
                    key={review.id}
                    data-testid={`curation-pending-card-${review.id}`}
                    className="rounded-2xl bg-alabaster border border-hairline p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-bold text-terracotta-coral">
                        {SECTION_LABELS[review.section]}
                      </span>
                      <span className="text-slate-muted truncate">
                        {review.authorName} · {review.authorRole}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-serif text-[15px] font-bold text-obsidian leading-snug">
                        {review.title}
                      </h4>
                      <p className="text-[11.5px] text-slate-muted leading-relaxed line-clamp-3">
                        {review.paragraphs[0] || review.dek}
                      </p>
                    </div>

                    {review.linkedBookTitles[0] && (
                      <div className="text-[11px] font-semibold text-forest bg-mint/65 border border-forest/15 rounded-xl px-2.5 py-1.5">
                        Buku terkait: {review.linkedBookTitles[0]}
                      </div>
                    )}

                    <blockquote className="border-l-2 border-forest/35 pl-2.5 text-[11px] font-serif italic text-obsidian/80">
                      “{review.pullQuote}”
                    </blockquote>

                    {/* Action Row */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid={`curate-approve-${review.id}`}
                        onClick={() => onApprove(review.id, false)}
                        className="tactile py-2.5 px-2.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Setujui</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`curate-feature-${review.id}`}
                        onClick={() => onApprove(review.id, true)}
                        className="tactile py-2.5 px-2.5 rounded-xl bg-obsidian hover:bg-obsidian/90 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0 text-terracotta-coral" />
                        <span>Angkat Headline</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid={`curate-reject-toggle-${review.id}`}
                      onClick={() =>
                        setRejectingId(isRejectOpen ? null : review.id)
                      }
                      className="tactile w-full py-2 rounded-xl border border-hairline bg-surface text-[11px] font-semibold text-slate-muted hover:text-crimson hover:border-crimson/30 inline-flex items-center justify-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isRejectOpen
                          ? 'Batal Kembalikan'
                          : 'Kembalikan dengan Catatan'}
                      </span>
                    </button>

                    {isRejectOpen && (
                      <div className="rounded-xl bg-surface border border-crimson/20 p-2.5 space-y-2">
                        <div className="text-[10.5px] font-bold text-obsidian">
                          Pilih catatan perbaikan untuk penulis:
                        </div>
                        <div className="space-y-1.5">
                          {CURATION_REJECT_REASONS.map((reason) => {
                            const selected = rejectReason === reason;
                            return (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => setRejectReason(reason)}
                                className={`tactile w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-medium ${
                                  selected
                                    ? 'bg-crimson-soft border-crimson/35 text-crimson font-semibold'
                                    : 'bg-alabaster border-hairline text-obsidian'
                                }`}
                              >
                                {reason}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          data-testid={`curate-reject-confirm-${review.id}`}
                          onClick={() => handleConfirmReject(review.id)}
                          className="tactile w-full py-2 rounded-xl bg-crimson text-white text-[11.5px] font-bold"
                        >
                          Kembalikan Draf
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )
        ) : (
          /* TAB 2: PUBLISHED & POST-MODERATION REPORTS */
          <div className="space-y-3.5">
            {reportedReviews.length > 0 && (
              <section
                aria-label="Laporan Pembaca"
                className="space-y-2"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-crimson">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Perlu Tinjauan Post-Moderasi ({reportedReviews.length})</span>
                </div>
                {reportedReviews.map((review) => (
                  <div
                    key={review.id}
                    data-testid={`curation-reported-card-${review.id}`}
                    className="rounded-2xl bg-crimson-soft/75 border border-crimson/25 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-bold text-crimson">
                        {review.reportedCount}x dilaporkan pembaca
                      </span>
                      <span className="text-slate-muted truncate">
                        {review.authorName}
                      </span>
                    </div>
                    <div className="font-serif text-[13.5px] font-bold text-obsidian leading-snug">
                      {review.title}
                    </div>
                    {review.reportReason && (
                      <div className="text-[11px] text-crimson font-medium">
                        Alasan: {review.reportReason}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        data-testid={`curate-hide-${review.id}`}
                        onClick={() =>
                          onToggleHide(review.id, true, review.reportReason)
                        }
                        className="tactile py-2 px-2.5 rounded-xl bg-crimson text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Sembunyikan</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`curate-dismiss-${review.id}`}
                        onClick={() => onDismissReport(review.id)}
                        className="tactile py-2 px-2.5 rounded-xl bg-surface border border-hairline text-obsidian text-[11px] font-bold whitespace-nowrap"
                      >
                        Abaikan Laporan
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Published Articles Management */}
            <section aria-label="Artikel Terbit" className="space-y-2">
              <div className="text-[11px] font-bold text-slate-muted">
                Sedang Tayang ({publishedReviews.length})
              </div>
              <div className="divide-y divide-hairline rounded-2xl bg-alabaster border border-hairline overflow-hidden">
                {publishedReviews.map((review) => (
                  <div
                    key={review.id}
                    className="p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold">
                          <span className="text-slate-muted">
                            {SECTION_LABELS[review.section]}
                          </span>
                          {review.featured && (
                            <span className="text-terracotta-coral">
                              · Headline Utama
                            </span>
                          )}
                        </div>
                        <div className="font-serif text-[13px] font-bold text-obsidian leading-snug mt-0.5 line-clamp-2">
                          {review.title}
                        </div>
                        <div className="text-[10.5px] text-slate-muted mt-0.5">
                          {review.authorName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!review.featured && (
                        <button
                          type="button"
                          data-testid={`curate-promote-live-${review.id}`}
                          onClick={() => onApprove(review.id, true)}
                          className="tactile px-2.5 py-1.5 rounded-lg bg-surface border border-hairline text-[10.5px] font-bold text-obsidian hover:border-forest/40 whitespace-nowrap"
                        >
                          Jadikan Headline
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid={`curate-hide-live-${review.id}`}
                        onClick={() =>
                          onToggleHide(review.id, true, 'Disembunyikan kurator')
                        }
                        className="tactile px-2.5 py-1.5 rounded-lg bg-surface border border-hairline text-[10.5px] font-semibold text-slate-muted hover:text-crimson whitespace-nowrap inline-flex items-center gap-1"
                      >
                        <EyeOff className="w-3 h-3 shrink-0" />
                        <span>Sembunyikan</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Hidden Articles (Restore capability) */}
            {hiddenReviews.length > 0 && (
              <section aria-label="Artikel Disembunyikan" className="space-y-2">
                <div className="text-[11px] font-bold text-slate-muted">
                  Disembunyikan ({hiddenReviews.length})
                </div>
                <div className="space-y-2">
                  {hiddenReviews.map((review) => (
                    <div
                      key={review.id}
                      data-testid={`curation-hidden-card-${review.id}`}
                      className="rounded-2xl bg-surface border border-hairline p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-serif text-[12.5px] font-bold text-obsidian truncate">
                          {review.title}
                        </div>
                        <div className="text-[10.5px] text-slate-muted truncate">
                          {review.curatorNote || 'Disembunyikan sementara'}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`curate-restore-${review.id}`}
                        onClick={() => onToggleHide(review.id, false)}
                        className="tactile px-2.5 py-1.5 rounded-lg bg-mint text-forest text-[11px] font-bold shrink-0 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>Pulihkan</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
