import { AlertCircle, Camera, Check, Clock, Lock, MapPin, ShieldCheck } from 'lucide-react';
import type { Loan, LoanHistoryItem, LoanSubTab } from '../../types/pustaka';
import { calculatePenaltyDistribution } from '../../utils/communityRules';
import {
  calculateEscrowSplit,
  formatRupiah,
  sortActiveLoansOverdueFirst,
} from '../../utils/escrow';
import { CHECKIN_STATUS_META } from '../../utils/handover';
import { MiniBookCover } from '../BookCover';

interface PinjamanTabProps {
  lockedTotal: number;
  loans: Loan[];
  history: LoanHistoryItem[];
  subTab: LoanSubTab;
  onSubTabChange: (tab: LoanSubTab) => void;
  onOpenPickup: (loanId: number) => void;
  onOpenReturn: (loanId: number) => void;
  onOpenExtend: (loanId: number) => void;
  onCancelPending: (loanId: number) => void;
}

export function PinjamanTab({
  lockedTotal,
  loans,
  history,
  subTab,
  onSubTabChange,
  onOpenPickup,
  onOpenReturn,
  onOpenExtend,
  onCancelPending,
}: PinjamanTabProps) {
  const activeLoans = sortActiveLoansOverdueFirst(loans);
  const pendingLoans = loans.filter(
    (loan) => loan.status === 'pending' || loan.status === 'approved'
  );
  const lateLoans = activeLoans.filter((loan) => loan.status === 'late');

  const subTabIndex = subTab === 'aktif' ? 0 : subTab === 'menunggu' ? 1 : 2;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-serif text-[20px] font-bold text-obsidian tracking-tight">
          Pinjaman Kamu
        </h2>
        <p className="text-[12px] text-slate-muted mt-0.5">
          Pantau masa baca, serah-terima, dan status escrow.
        </p>
      </div>

      {/* Escrow Shield Summary Bar */}
      <div className="rounded-2xl bg-surface border border-hairline px-4 py-3.5 shadow-[var(--shadow-card)] flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" />
            <span>Total Escrow Terkunci</span>
          </div>
          <div
            data-testid="loan-shield-locked"
            className="text-[19px] font-extrabold text-obsidian tabular-nums mt-0.5 leading-tight"
          >
            {formatRupiah(lockedTotal)}
          </div>
        </div>

        {lateLoans.length > 0 ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-crimson-soft text-crimson text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{lateLoans.length} Perlu Aksi Segera</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-mint text-forest text-[11px] font-bold shrink-0 whitespace-nowrap">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Semua Aman</span>
          </div>
        )}
      </div>

      {/* 3-Way Segmented Sub-Tab */}
      <div
        className="relative grid grid-cols-3 p-1 rounded-full bg-obsidian/[0.05] border border-hairline"
        role="tablist"
        aria-label="Filter Pinjaman"
      >
        <div
          className="absolute top-1 bottom-1 left-1 w-[calc(33.333%-3px)] rounded-full bg-surface shadow-[var(--shadow-card)] transition-transform duration-300"
          style={{ transform: `translateX(${subTabIndex * 100}%)` }}
          aria-hidden="true"
        />
        {(
          [
            { id: 'aktif', label: `Aktif (${activeLoans.length})` },
            { id: 'menunggu', label: `Menunggu (${pendingLoans.length})` },
            { id: 'riwayat', label: `Riwayat (${history.length})` },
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
              className={`relative z-10 py-2 text-[11px] text-center transition-colors tabular-nums whitespace-nowrap ${
                isActive ? 'font-bold text-obsidian' : 'font-semibold text-slate-muted'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab Content */}
      <div className="space-y-3.5">
        {subTab === 'aktif' &&
          (activeLoans.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-hairline p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[13.5px] font-bold text-obsidian">
                Tidak ada pinjaman aktif
              </p>
              <p className="text-[12px] text-slate-muted mt-1">
                Jelajahi katalog di Beranda untuk mulai meminjam.
              </p>
            </div>
          ) : (
            activeLoans.map((loan) => {
              if (loan.status === 'late') {
                const split = calculateEscrowSplit(loan.depositLocked, loan.penalty);
                const penaltyDist = calculatePenaltyDistribution(split.penalty);
                return (
                  <article
                    key={loan.id}
                    className="rounded-2xl bg-surface border border-crimson/35 overflow-hidden shadow-[var(--shadow-card)]"
                  >
                    <div className="px-4 py-2 bg-crimson-soft border-b border-crimson/15 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-crimson tabular-nums">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Terlambat {loan.lateDays} Hari · -Rp 15.000/hari
                        </span>
                      </span>
                    </div>

                    <div className="p-4 space-y-3.5">
                      <div className="flex items-start gap-3">
                        <MiniBookCover
                          title={loan.title}
                          author={loan.author}
                          coverBg={loan.coverBg}
                          coverAccent={loan.coverAccent}
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-[15.5px] font-bold text-obsidian leading-snug line-clamp-2">
                            {loan.title}
                          </h3>
                          <p className="text-[11.5px] text-slate-muted mt-0.5 truncate">
                            {loan.owner} · {loan.jurusan}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                            <span className="inline-flex items-center gap-1 font-semibold text-obsidian">
                              <MapPin className="w-3.5 h-3.5 text-slate-muted shrink-0" />
                              <span className="truncate">{loan.pickup}</span>
                            </span>
                            {loan.checkInStatus && loan.checkInStatus !== 'scheduled' && (
                              <span className="px-2 py-0.5 rounded-md bg-forest-soft text-forest text-[10px] font-bold">
                                {CHECKIN_STATUS_META[loan.checkInStatus].shortLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Escrow Split Bar + 80/20 Allocation */}
                      <div className="rounded-xl bg-alabaster border border-hairline p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-muted">
                          <span className="tabular-nums">
                            Escrow ({formatRupiah(loan.depositLocked)})
                          </span>
                          <span className="text-crimson font-bold">Denda Aktif</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5 bg-surface border border-hairline">
                          <div
                            className="h-full bg-forest rounded-l-full transition-all duration-300"
                            style={{ width: `${split.refundPct}%` }}
                          />
                          <div
                            className="h-full bg-crimson rounded-r-full transition-all duration-300"
                            style={{ width: `${split.penaltyPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                          <span className="text-forest">
                            Sisa Cair {formatRupiah(split.refundable)}
                          </span>
                          <span className="text-crimson">
                            Potongan {formatRupiah(-split.penalty)}
                          </span>
                        </div>
                        <div
                          data-testid="penalty-split-80-20"
                          className="pt-2 border-t border-hairline flex items-center justify-between gap-2 text-[10px] text-slate-muted tabular-nums"
                        >
                          <span>
                            80% Pustakawan:{' '}
                            <strong className="text-obsidian">
                              {formatRupiah(penaltyDist.hostShare)}
                            </strong>
                          </span>
                          <span>
                            20% Kas Server:{' '}
                            <strong className="text-obsidian">
                              {formatRupiah(penaltyDist.opsShare)}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenReturn(loan.id)}
                        className="tactile w-full py-2.5 rounded-xl bg-crimson hover:bg-crimson-hover text-white text-[12.5px] font-bold shadow-sm"
                      >
                        Serahkan &amp; Kembalikan
                      </button>
                    </div>
                  </article>
                );
              }

              if (loan.status === 'return_pending') {
                return (
                  <article
                    key={loan.id}
                    data-testid={`loan-return-pending-${loan.id}`}
                    className="rounded-2xl bg-surface border border-terracotta/40 overflow-hidden shadow-[var(--shadow-card)]"
                  >
                    <div className="px-4 py-2 bg-terracotta-soft border-b border-terracotta/20 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-terracotta">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Menunggu Verifikasi &amp; Cek Kondisi Pustakawan</span>
                      </span>
                    </div>

                    <div className="p-4 space-y-3.5">
                      <div className="flex items-start gap-3">
                        <MiniBookCover
                          title={loan.title}
                          author={loan.author}
                          coverBg={loan.coverBg}
                          coverAccent={loan.coverAccent}
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-[15.5px] font-bold text-obsidian leading-snug line-clamp-2">
                            {loan.title}
                          </h3>
                          <p className="text-[11.5px] text-slate-muted mt-0.5 truncate">
                            {loan.owner} · {loan.jurusan}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-mint text-forest text-[10px] font-bold">
                              <Camera className="w-3 h-3 shrink-0" />
                              <span>2 Foto Kembali Terkirim</span>
                            </span>
                            {loan.returnLocationProof && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-forest-soft text-forest text-[10px] font-bold">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>Lokasi Terverifikasi</span>
                              </span>
                            )}
                            <span className="font-bold text-forest tabular-nums">
                              Escrow Terkunci {formatRupiah(loan.depositLocked)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl bg-alabaster border border-hairline px-3 py-2.5 text-[11px] text-slate-muted leading-relaxed">
                        Deposit escrow <strong className="text-obsidian tabular-nums">{formatRupiah(loan.depositLocked)}</strong> tetap terkunci sementara hingga <strong className="text-obsidian">{loan.owner}</strong> selesai mengecek fisik buku dan menekan <strong className="text-forest">Cairkan &amp; Terima Kembali</strong>.
                      </div>

                      <button
                        type="button"
                        disabled
                        className="w-full py-2.5 rounded-xl bg-obsidian/[0.06] border border-hairline text-slate-muted text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Menunggu Persetujuan Pengembalian Pustakawan</span>
                      </button>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={loan.id}
                  className="rounded-2xl bg-surface border border-hairline p-4 shadow-[var(--shadow-card)] space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-forest">
                        Sisa {loan.daysLeft} Hari · Aman
                      </span>
                      {loan.handoverPhotos?.frontCover &&
                        loan.handoverPhotos?.pageEdges && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-mint text-forest text-[9.5px] font-bold">
                            <Camera className="w-2.5 h-2.5 shrink-0" />
                            <span>2 Foto</span>
                          </span>
                        )}
                    </div>
                    <span className="font-medium text-slate-muted">
                      Tenggat {loan.dueDateLabel}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    <MiniBookCover
                      title={loan.title}
                      author={loan.author}
                      coverBg={loan.coverBg}
                      coverAccent={loan.coverAccent}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-[15.5px] font-bold text-obsidian leading-snug line-clamp-2">
                        {loan.title}
                      </h3>
                      <p className="text-[11.5px] text-slate-muted mt-0.5 truncate">
                        {loan.owner} · {loan.jurusan}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 font-medium text-obsidian">
                          <MapPin className="w-3 h-3 text-slate-muted shrink-0" />
                          <span>{loan.pickup}</span>
                        </span>
                        <span className="font-bold text-forest tabular-nums">
                          Escrow {formatRupiah(loan.depositLocked)}
                        </span>
                        {loan.checkInStatus && loan.checkInStatus !== 'scheduled' && (
                          <span className="px-2 py-0.5 rounded-md bg-mint text-forest text-[10px] font-bold">
                            {CHECKIN_STATUS_META[loan.checkInStatus].shortLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 4-Step Horizontal Milestone Stepper */}
                  <div className="rounded-xl bg-alabaster border border-hairline px-3 py-2.5">
                    <div className="relative flex items-center justify-between">
                      <div
                        className="absolute left-3.5 right-3.5 top-[7px] h-[2px] bg-obsidian/10"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute left-3.5 top-[7px] h-[2px] bg-forest"
                        style={{ width: '63%' }}
                        aria-hidden="true"
                      />

                      <div className="relative z-10 flex flex-col items-center gap-1">
                        <span className="w-3.5 h-3.5 rounded-full bg-forest flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                        </span>
                        <span className="text-[9.5px] font-semibold text-obsidian">
                          Disetujui
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center gap-1">
                        <span className="w-3.5 h-3.5 rounded-full bg-forest flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                        </span>
                        <span className="text-[9.5px] font-semibold text-obsidian">
                          Diambil
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center gap-1">
                        <span className="w-3.5 h-3.5 rounded-full bg-forest ring-2 ring-white" />
                        <span className="text-[9.5px] font-bold text-forest">
                          Masa Baca
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center gap-1">
                        <span className="w-3.5 h-3.5 rounded-full bg-surface border-2 border-obsidian/20" />
                        <span className="text-[9.5px] font-medium text-slate-muted">
                          Kembali
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={loan.extended}
                      onClick={() => onOpenExtend(loan.id)}
                      className={`tactile py-2.5 rounded-xl border text-[12px] font-bold whitespace-nowrap ${
                        loan.extended
                          ? 'bg-alabaster border-hairline text-slate-muted/60 cursor-not-allowed'
                          : 'bg-alabaster hover:bg-forest-soft/70 border-hairline text-obsidian'
                      }`}
                    >
                      {loan.extended ? 'Diperpanjang (1/1)' : 'Perpanjang +3 Hr'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenReturn(loan.id)}
                      className="tactile py-2.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[12px] font-bold whitespace-nowrap"
                    >
                      Kembalikan Buku
                    </button>
                  </div>
                </article>
              );
            })
          ))}

        {subTab === 'menunggu' &&
          (pendingLoans.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-hairline p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[13.5px] font-bold text-obsidian">
                Tidak ada permintaan menunggu
              </p>
              <p className="text-[12px] text-slate-muted mt-1">
                Ajukan pinjam buku dari Beranda untuk melihat statusnya di sini.
              </p>
            </div>
          ) : (
            pendingLoans.map((loan) => {
              const isHostApproved = loan.status === 'approved';
              return (
                <article
                  key={loan.id}
                  data-testid={`pending-loan-card-${loan.id}`}
                  className={`rounded-2xl bg-surface border ${
                    isHostApproved ? 'border-forest/40' : 'border-hairline'
                  } p-4 shadow-[var(--shadow-card)] space-y-3.5`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    {isHostApproved ? (
                      <span className="inline-flex items-center gap-1.5 font-bold text-forest">
                        <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />
                        <span>Disetujui Pustakawan · Siap Diambil</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-bold text-terracotta">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Menunggu Persetujuan Pustakawan</span>
                      </span>
                    )}
                    <span className="text-slate-muted">
                      {loan.requestedAt || 'Baru saja'}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    <MiniBookCover
                      title={loan.title}
                      author={loan.author}
                      coverBg={loan.coverBg}
                      coverAccent={loan.coverAccent}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-[15.5px] font-bold text-obsidian leading-snug line-clamp-2">
                        {loan.title}
                      </h3>
                      <p className="text-[11.5px] text-slate-muted mt-0.5 truncate">
                        Pustakawan: {loan.owner} ({loan.jurusan})
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-muted">
                        <span className="inline-flex items-center gap-1 font-medium text-obsidian">
                          <MapPin className="w-3 h-3 text-forest shrink-0" />
                          <span>{loan.pickup}</span>
                        </span>
                        {loan.timeSlot && (
                          <span className="text-forest font-semibold">
                            · {loan.timeSlot}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] tabular-nums">
                        <span className="font-bold text-forest">
                          Escrow Terkunci {formatRupiah(loan.depositLocked)}
                        </span>
                        <span className="text-slate-muted">· {loan.totalDays} Hari</span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl px-3 py-2 text-[10.5px] leading-snug ${
                      isHostApproved
                        ? 'bg-mint/70 text-forest font-semibold'
                        : 'bg-alabaster border border-hairline text-slate-muted'
                    }`}
                  >
                    {isHostApproved
                      ? `Permintaan disetujui! Tunjukkan kode ${loan.handoverCode} & unggah 2 foto kondisi awal saat mengambil buku.`
                      : `Permintaan sudah dikirim ke kotak masuk ${loan.owner}. Tombol serah-terima ambil akan terbuka setelah Pustakawan menyetujui.`}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onCancelPending(loan.id)}
                      className="tactile py-2.5 rounded-xl border border-hairline hover:border-crimson hover:text-crimson text-[11.5px] font-bold text-slate-muted whitespace-nowrap"
                    >
                      Batalkan
                    </button>
                    {isHostApproved ? (
                      <button
                        type="button"
                        data-testid={`pickup-loan-btn-${loan.id}`}
                        onClick={() => onOpenPickup(loan.id)}
                        className="tactile py-2.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[11.5px] font-bold whitespace-nowrap"
                      >
                        Serah-Terima Ambil
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        data-testid={`pickup-locked-btn-${loan.id}`}
                        className="py-2.5 px-2 rounded-xl bg-obsidian/[0.06] border border-hairline text-slate-muted text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-not-allowed whitespace-nowrap"
                      >
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Menunggu ACC</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          ))}

        {subTab === 'riwayat' &&
          (history.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-hairline p-8 text-center shadow-[var(--shadow-card)]">
              <p className="text-[13.5px] font-bold text-obsidian">
                Belum ada riwayat pinjaman
              </p>
              <p className="text-[12px] text-slate-muted mt-1">
                Buku yang sudah dikembalikan akan tercatat di sini.
              </p>
            </div>
          ) : (
            history.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl bg-surface border border-hairline p-3.5 shadow-[var(--shadow-card)] flex items-center gap-3"
              >
                <MiniBookCover
                  title={item.title}
                  author={item.author}
                  coverBg={item.coverBg}
                  coverAccent={item.coverAccent}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-muted">
                        {item.returnedDate}
                      </span>
                      {item.returnPhotos?.frontCover &&
                        item.returnPhotos?.pageEdges && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-mint text-forest text-[9.5px] font-bold">
                            <Camera className="w-2.5 h-2.5 shrink-0" />
                            <span>2 Foto</span>
                          </span>
                        )}
                    </div>
                    <span className="font-bold text-emerald-escrow tabular-nums shrink-0">
                      Escrow Cair +{formatRupiah(item.refunded)}
                    </span>
                  </div>
                  <h3 className="font-serif text-[14.5px] font-bold text-obsidian leading-snug truncate mt-1">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-slate-muted truncate">
                    {item.owner} · {item.jurusan}
                  </p>
                </div>
              </article>
            ))
          ))}
      </div>
    </div>
  );
}
