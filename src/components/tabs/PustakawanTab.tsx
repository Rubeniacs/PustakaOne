import { AlertTriangle, Camera, CheckCircle2, Clock, MapPin, ShieldCheck } from 'lucide-react';
import type { Book, BorrowRequest, HostSubTab, LentBook } from '../../types/pustaka';
import { calculatePenaltyDistribution } from '../../utils/communityRules';
import {
  computeHostProtectedEscrow,
  DAILY_LATE_PENALTY,
  formatRupiah,
} from '../../utils/escrow';
import { MiniBookCover } from '../BookCover';

interface PustakawanTabProps {
  requests: BorrowRequest[];
  lentOut: LentBook[];
  myCollection: Book[];
  subTab: HostSubTab;
  onSubTabChange: (tab: HostSubTab) => void;
  onApproveRequest: (reqId: number) => void;
  onOpenReject: (reqId: number) => void;
  onOpenReschedule: (reqId: number) => void;
  onOpenInspect: (lentId: number) => void;
  onResolveMediation: (lentId: number) => void;
}

export function PustakawanTab({
  requests,
  lentOut,
  myCollection,
  subTab,
  onSubTabChange,
  onApproveRequest,
  onOpenReject,
  onOpenReschedule,
  onOpenInspect,
  onResolveMediation,
}: PustakawanTabProps) {
  const pendingRequests = requests.filter((req) => req.status === 'pending');
  const pendingReturnsCount = lentOut.filter((item) => item.returnSubmitted).length;
  const sortedLentOut = [...lentOut].sort((a, b) => {
    if (a.returnSubmitted && !b.returnSubmitted) return -1;
    if (!a.returnSubmitted && b.returnSubmitted) return 1;
    return b.lateDays - a.lateDays;
  });
  const protectedTotal = computeHostProtectedEscrow(requests, lentOut);
  const subTabIndex = subTab === 'permintaan' ? 0 : 1;

  return (
    <div className="space-y-4">
      {/* Dark-Forest Host Protection Banner */}
      <div className="rounded-2xl bg-forest text-white p-4 shadow-[var(--shadow-card)] relative overflow-hidden">
        <div
          className="absolute -right-10 -top-10 w-36 h-36 rounded-full border border-white/10 pointer-events-none"
          aria-hidden="true"
        />

        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80 tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>Total Escrow Melindungi Bukumu</span>
          </div>
          <div
            data-testid="host-protected-total"
            className="text-[24px] font-bold tracking-tight tabular-nums mt-1 leading-tight"
          >
            {formatRupiah(protectedTotal)}
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-white/15 grid grid-cols-3 divide-x divide-white/15 text-center">
          <div className="pr-2">
            <div className="text-[10.5px] text-white/75 font-medium">Koleksi</div>
            <div className="text-[13px] font-bold tabular-nums mt-0.5">
              {myCollection.length} Buku
            </div>
          </div>
          <div className="px-2">
            <div className="text-[10.5px] text-white/75 font-medium">Perlu Aksi</div>
            <div className="text-[13px] font-bold text-amber-200 tabular-nums mt-0.5">
              {pendingRequests.length + pendingReturnsCount} Baru
            </div>
          </div>
          <div className="pl-2">
            <div className="text-[10.5px] text-white/75 font-medium">Dipinjam</div>
            <div className="text-[13px] font-bold text-emerald-300 tabular-nums mt-0.5">
              {lentOut.length} Aktif
            </div>
          </div>
        </div>
      </div>

      {/* 2-Way Segmented Sub-Tab (Permintaan & Sedang Dipinjam) */}
      <div
        className="relative grid grid-cols-2 p-1 rounded-full bg-obsidian/[0.05] border border-hairline"
        role="tablist"
        aria-label="Menu Pustakawan"
      >
        <div
          className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-[var(--shadow-card)] transition-transform duration-300"
          style={{ transform: `translateX(${subTabIndex * 100}%)` }}
          aria-hidden="true"
        />
        {(
          [
            { id: 'permintaan', label: `Permintaan (${pendingRequests.length})` },
            { id: 'dipinjam', label: `Dipinjam (${lentOut.length})` },
          ] as const
        ).map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSubTabChange(tab.id)}
              className={`relative z-10 py-2 text-[11.5px] text-center transition-colors tabular-nums whitespace-nowrap ${
                isActive ? 'font-bold text-obsidian' : 'font-semibold text-slate-muted'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Dynamic Pane */}
      <div className="space-y-3">
        {subTab === 'permintaan' &&
          (pendingRequests.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-hairline p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[13.5px] font-bold text-obsidian">
                Inbox permintaan bersih
              </p>
              <p className="text-[12px] text-slate-muted mt-1">
                Permintaan peminjaman baru dari mahasiswa akan muncul di sini.
              </p>
            </div>
          ) : (
            pendingRequests.map((req) => (
              <article
                key={req.id}
                className="rounded-2xl bg-surface border border-hairline p-4 shadow-[var(--shadow-card)] space-y-3"
              >
                {/* Borrower Identity + Trust Score */}
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#EAE6DD] text-forest text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {req.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13.5px] font-bold text-obsidian truncate">
                        {req.borrower}
                      </span>
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-forest shrink-0"
                        aria-label="Kampus Terverifikasi"
                      />
                    </div>
                    <div className="text-[11px] text-slate-muted mt-0.5 flex flex-wrap items-center gap-x-1.5 tabular-nums">
                      <span>{req.jurusan}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-forest">{req.trustText}</span>
                    </div>
                  </div>
                </div>

                {/* Requested Book Strip */}
                <div className="rounded-xl bg-alabaster border border-hairline p-2.5 flex items-center gap-3">
                  <MiniBookCover
                    title={req.bookTitle}
                    author={req.bookAuthor}
                    coverBg={req.coverBg}
                    coverAccent={req.coverAccent}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-[14px] font-bold text-obsidian leading-snug line-clamp-2">
                      {req.bookTitle}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-slate-muted">
                      <span className="inline-flex items-center gap-1 font-semibold text-obsidian tabular-nums">
                        <Clock className="w-3 h-3 text-slate-muted shrink-0" />
                        <span>{req.duration} Hari</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-muted shrink-0" />
                        <span>{req.meetup}</span>
                      </span>
                    </div>
                    {req.timeSlot && (
                      <div className="mt-1 text-[10px] font-semibold text-forest">
                        {req.handoverMode === 'dropoff' ? 'Drop-Point · ' : 'Slot · '}
                        {req.timeSlot}
                      </div>
                    )}
                  </div>
                </div>

                {/* Zero-Chat Location / Drop-Point Adjustment */}
                <button
                  type="button"
                  onClick={() => onOpenReschedule(req.id)}
                  aria-label={`Ubah titik atau Drop-Point untuk ${req.borrower}`}
                  className="tactile w-full px-3 py-2 rounded-xl bg-alabaster border border-hairline hover:border-forest/40 text-[11px] font-semibold text-obsidian flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-forest shrink-0" />
                    <span className="truncate">Beda domisili? Ubah Titik / Drop-Point</span>
                  </span>
                  <span className="text-[10.5px] font-bold text-forest shrink-0">
                    Ubah
                  </span>
                </button>

                {/* Mint Escrow Lock Proof */}
                <div className="px-3 py-2 rounded-xl bg-mint text-forest text-[11px] font-bold flex items-center gap-1.5 tabular-nums">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{formatRupiah(req.deposit)} Terkunci di Sistem</span>
                </div>

                {/* Approve / Reject */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenReject(req.id)}
                    aria-label={`Tolak permintaan ${req.borrower}`}
                    className="tactile py-2.5 rounded-xl border border-hairline hover:border-crimson hover:text-crimson text-[12px] font-bold text-slate-muted whitespace-nowrap"
                  >
                    Tolak
                  </button>
                  <button
                    type="button"
                    onClick={() => onApproveRequest(req.id)}
                    aria-label={`Setujui pinjaman ${req.borrower}`}
                    className="tactile py-2.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[12px] font-bold whitespace-nowrap"
                  >
                    Setujui Pinjaman
                  </button>
                </div>
              </article>
            ))
          ))}

        {subTab === 'dipinjam' &&
          (lentOut.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-hairline p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[13.5px] font-bold text-obsidian">
                Belum ada buku yang sedang dipinjam
              </p>
              <p className="text-[12px] text-slate-muted mt-1">
                Buku yang kamu setujui akan terlacak otomatis di sini.
              </p>
            </div>
          ) : (
            sortedLentOut.map((item) => {
              const isInMediation = item.dispute?.status === 'mediation';
              const isReturnSubmitted = Boolean(item.returnSubmitted) && !isInMediation;
              const isOverdue = item.lateDays > 0;
              const penaltyDist = calculatePenaltyDistribution(
                item.lateDays * DAILY_LATE_PENALTY
              );
              return (
                <article
                  key={item.id}
                  data-testid={`lent-book-card-${item.id}`}
                  className={`rounded-2xl bg-surface border ${
                    isInMediation
                      ? 'border-crimson/45'
                      : isReturnSubmitted
                      ? 'border-forest/55 ring-1 ring-forest/15'
                      : isOverdue
                      ? 'border-terracotta/40'
                      : 'border-hairline'
                  } p-4 shadow-[var(--shadow-card)] space-y-3`}
                >
                  {isReturnSubmitted && (
                    <div
                      data-testid={`return-submitted-banner-${item.id}`}
                      className="rounded-xl bg-mint/80 border border-forest/20 px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-bold text-forest"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 shrink-0" />
                        <span>Peminjam Mengajukan Pengembalian · Perlu Cek Fisik</span>
                      </span>
                      {item.returnLocationProof && (
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-forest/90">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>Di {item.returnLocationProof.zoneLabel}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span
                      className={`font-bold ${
                        isInMediation
                          ? 'text-crimson'
                          : isOverdue
                          ? 'text-terracotta'
                          : 'text-forest'
                      }`}
                    >
                      {isInMediation
                        ? 'Dalam Mediasi · Escrow Ditahan'
                        : item.dueLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.handoverPhotos?.frontCover &&
                        item.handoverPhotos?.pageEdges && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-mint text-forest text-[9.5px] font-bold">
                            <Camera className="w-2.5 h-2.5 shrink-0" />
                            <span>2 Foto</span>
                          </span>
                        )}
                      <span className="font-mono text-[10.5px] font-bold text-slate-muted">
                        {item.pickupCode}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MiniBookCover
                      title={item.bookTitle}
                      author={item.bookAuthor}
                      coverBg={item.coverBg}
                      coverAccent={item.coverAccent}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-[15px] font-bold text-obsidian leading-snug line-clamp-2">
                        {item.bookTitle}
                      </h3>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-muted">
                        <span className="w-4 h-4 rounded-full bg-alabaster border border-hairline text-obsidian text-[8.5px] font-bold inline-flex items-center justify-center shrink-0">
                          {item.initials}
                        </span>
                        <span className="truncate">
                          {item.borrower} · {item.jurusan}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[10.5px]">
                        <span className="font-bold text-forest tabular-nums">
                          Escrow {formatRupiah(item.deposit)}
                        </span>
                        <span className="text-slate-muted truncate">
                          · {item.meetup}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isInMediation && item.dispute ? (
                    <div
                      data-testid={`lent-mediation-banner-${item.id}`}
                      className="rounded-xl bg-crimson-soft/80 border border-crimson/20 p-3 space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-crimson shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-extrabold text-crimson">
                            {item.dispute.reason}
                          </div>
                          <p className="text-[10.5px] text-obsidian/85 mt-0.5 leading-snug">
                            {item.dispute.note}
                          </p>
                          <div className="text-[10px] text-slate-muted mt-1 tabular-nums">
                            Escrow {formatRupiah(item.dispute.heldAmount)} ditahan · Foto Sebelum &amp; Sesudah dilampirkan ke Admin Kampus ({item.dispute.reportedAt})
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`resolve-mediation-btn-${item.id}`}
                        onClick={() => onResolveMediation(item.id)}
                        className="tactile w-full py-2 rounded-xl bg-surface border border-crimson/30 hover:border-forest hover:text-forest text-[11px] font-bold text-obsidian"
                      >
                        Tandai Mediasi Selesai &amp; Tutup Kasus
                      </button>
                    </div>
                  ) : (
                    <>
                      {isOverdue && (
                        <div className="rounded-xl bg-alabaster border border-hairline px-3 py-2 flex items-center justify-between gap-2 text-[10px] tabular-nums">
                          <span className="font-bold text-forest">
                            Kompensasi 80%: +{formatRupiah(penaltyDist.hostShare)}
                          </span>
                          <span className="text-slate-muted">
                            Kas Server 20%: {formatRupiah(penaltyDist.opsShare)}
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        data-testid={`inspect-lent-btn-${item.id}`}
                        onClick={() => onOpenInspect(item.id)}
                        className={`tactile w-full py-2.5 rounded-xl text-[12px] font-bold ${
                          isReturnSubmitted
                            ? 'bg-forest hover:bg-forest-hover text-white shadow-sm'
                            : 'border border-forest text-forest hover:bg-forest hover:text-white'
                        }`}
                      >
                        {isReturnSubmitted
                          ? 'Periksa 2 Foto & Cairkan Escrow'
                          : 'Cek Kondisi & Terima Kembali'}
                      </button>
                    </>
                  )}
                </article>
              );
            })
          ))}
      </div>
    </div>
  );
}
