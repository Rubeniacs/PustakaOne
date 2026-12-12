import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Barcode,
  Camera,
  Check,
  Clock,
  Copy,
  Loader2,
  Lock,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  Book,
  BookCategory,
  BorrowRequest,
  HandoverPhotoProof,
  LentBook,
  Loan,
  LocationVerificationProof,
  UserProfile,
} from '../../types/pustaka';
import {
  areHandoverPhotosComplete,
  calculatePenaltyDistribution,
  checkBookBorrowEligibility,
  createEmptyHandoverPhotos,
  type ReputationSummary,
} from '../../utils/communityRules';
import {
  calculateShortfall,
  DAILY_LATE_PENALTY,
  formatCountdown,
  formatRupiah,
  validateNewBookInput,
  validateProfileInput,
} from '../../utils/escrow';
import {
  buildHandoverSelection,
  CHECKIN_STATUS_META,
  DROPOFF_TIME_SLOT,
  getZonesForMode,
  HANDOVER_TIME_SLOTS,
  type CheckInStatus,
  type HandoverMode,
  type HandoverSelection,
} from '../../utils/handover';
import {
  findMatchingCatalogTitles,
  ISBN_PRESETS,
  normalizeBookTitle,
} from '../../utils/catalogCopies';
import {
  calculateDisputeSettlement,
  DAMAGE_CATEGORIES,
  type InspectionResolutionMode,
} from '../../utils/returnDispute';
import { EditorialBookCover } from '../BookCover';
import { BottomSheet } from './BottomSheet';
import { MeetupProximityCard } from './MeetupProximityCard';
import { QuickPhotoCapture } from './QuickPhotoCapture';
import {
  lookupIsbnLive,
  scanIsbnBarcodeNative,
} from '../../services/native/barcodeService';
import { getCurrentUserPosition } from '../../services/native/locationService';
import { isNativePlatform } from '../../services/native/platform';
import {
  checkQrisOrderStatus,
  createQrisOrder,
  type QrisOrderSession,
} from '../../services/qrisService';
import { evaluateMeetupProximity, type GeoPoint } from '../../utils/proximity';

/* =========================================================
   1. BOOK DETAIL & POKA-YOKE DEPOSIT GUARD SHEET
   ========================================================= */
interface BookDetailSheetProps {
  book: Book | null;
  copies?: Book[];
  balance: number;
  reputation: ReputationSummary;
  currentUserName?: string;
  currentUserId?: string | null;
  onClose: () => void;
  onStartShortfallTopup: (bookId: number, shortfall: number) => void;
  onSubmitBorrow: (bookId: number, handover: HandoverSelection) => void;
  onOpenAddBookForTier: () => void;
}

export function BookDetailSheet({
  book,
  copies,
  balance,
  reputation,
  currentUserName,
  currentUserId,
  onClose,
  onStartShortfallTopup,
  onSubmitBorrow,
  onOpenAddBookForTier,
}: BookDetailSheetProps) {
  const [selectedCopyId, setSelectedCopyId] = useState<number | null>(null);
  const [handoverMode, setHandoverMode] = useState<HandoverMode>('meetup');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<string>(HANDOVER_TIME_SLOTS[0]);
  const [userGeo, setUserGeo] = useState<GeoPoint | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const handleCheckCopyDistances = async () => {
    setGeoLoading(true);
    const res = await getCurrentUserPosition();
    setGeoLoading(false);
    if (res.reading) {
      setUserGeo(res.reading.point);
    }
  };

  const copyList = useMemo(() => {
    if (!book) return [];
    if (copies && copies.length > 0) return copies;
    return [book];
  }, [book, copies]);

  useEffect(() => {
    if (book) {
      setSelectedCopyId(book.id);
      setHandoverMode('meetup');
      setSelectedLocation(book.meetup);
      setSelectedSlot(HANDOVER_TIME_SLOTS[0]);
    } else {
      setSelectedCopyId(null);
    }
  }, [book]);

  const activeBook =
    copyList.find((item) => item.id === selectedCopyId) ?? book;

  const availableCopiesCount = copyList.filter((item) => item.available).length;

  const handleSelectCopy = (copy: Book) => {
    if (!copy.available) return;
    setSelectedCopyId(copy.id);
    setHandoverMode('meetup');
    setSelectedLocation(copy.meetup);
  };

  const zones = activeBook
    ? getZonesForMode(handoverMode, activeBook.meetup)
    : [];
  const activeLocation = zones.includes(selectedLocation)
    ? selectedLocation
    : zones[0] ?? '';

  const handleModeChange = (nextMode: HandoverMode) => {
    setHandoverMode(nextMode);
    const nextZones = getZonesForMode(nextMode, activeBook?.meetup);
    setSelectedLocation(nextZones[0] ?? '');
  };

  const shortfall = activeBook ? calculateShortfall(balance, activeBook.deposit) : 0;
  const isShort = shortfall > 0;
  const eligibility = activeBook
    ? checkBookBorrowEligibility(activeBook, reputation, currentUserName, currentUserId)
    : null;

  return (
    <BottomSheet
      open={Boolean(activeBook)}
      onClose={onClose}
      title={activeBook ? `Detail buku ${activeBook.title}` : 'Detail buku'}
      zIndexClass="z-30"
    >
      {activeBook && (
        <div data-testid="book-detail-sheet">
          <div className="flex gap-4 mb-4">
            <EditorialBookCover
              title={activeBook.title}
              author={activeBook.author}
              category={activeBook.category}
              coverBg={activeBook.coverBg}
              coverAccent={activeBook.coverAccent}
              compact
            />
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="text-[11px] font-semibold text-forest">
                  {activeBook.category}
                </span>
                {copyList.length > 1 && (
                  <span className="px-2 py-0.5 rounded-md bg-mint text-forest text-[9.5px] font-bold whitespace-nowrap tabular-nums">
                    {availableCopiesCount} Eksemplar
                  </span>
                )}
                {eligibility?.bookTier === 'langka' && (
                  <span className="px-2 py-0.5 rounded-md bg-terracotta-soft text-terracotta text-[9.5px] font-bold whitespace-nowrap">
                    Langka / Impor
                  </span>
                )}
              </div>
              <h3 className="font-serif text-[18px] font-bold text-obsidian leading-snug">
                {activeBook.title}
              </h3>
              <p className="text-[12.5px] font-medium text-slate-muted mt-0.5">
                {activeBook.author}
              </p>
              <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-forest">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Kondisi: {activeBook.condition}</span>
              </div>
            </div>
          </div>

          {/* Multi-Pustakawan Copy Switcher (1 Judul · Banyak Eksemplar) */}
          {copyList.length > 1 ? (
            <div
              data-testid="multi-copy-selector"
              className="mb-3.5 rounded-2xl bg-alabaster border border-hairline p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-obsidian">
                  <Users className="w-3.5 h-3.5 text-forest shrink-0" />
                  <span>Pilih Pustakawan ({availableCopiesCount} tersedia)</span>
                </span>
                <button
                  type="button"
                  disabled={geoLoading}
                  onClick={() => void handleCheckCopyDistances()}
                  className="tactile inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-hairline hover:border-forest text-[10px] font-bold text-forest shrink-0"
                >
                  {geoLoading ? (
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                  ) : (
                    <Navigation className="w-2.5 h-2.5" />
                  )}
                  <span>{userGeo ? 'Jarak Aktif' : 'Cek Jarak'}</span>
                </button>
              </div>

              <div className="space-y-1.5" role="radiogroup" aria-label="Pilih eksemplar pustakawan">
                {copyList.map((copy) => {
                  const isSelected = copy.id === activeBook.id;
                  return (
                    <button
                      key={copy.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={!copy.available}
                      data-testid={`copy-option-${copy.id}`}
                      onClick={() => handleSelectCopy(copy)}
                      className={`tactile w-full p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2.5 ${!copy.available
                          ? 'bg-surface/50 border-hairline opacity-55 cursor-not-allowed'
                          : isSelected
                            ? 'bg-surface border-forest ring-1 ring-forest/25 shadow-xs'
                            : 'bg-surface/85 border-hairline hover:border-forest/40'
                        }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${isSelected
                              ? 'bg-forest text-white'
                              : 'bg-[#EAE6DD] text-forest'
                            }`}
                        >
                          {copy.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-obsidian truncate flex items-center gap-1.5">
                            <span className="truncate">{copy.owner}</span>
                            {currentUserName &&
                              copy.owner.trim().toLowerCase() ===
                              currentUserName.trim().toLowerCase() && (
                                <span className="px-1.5 py-0.5 rounded bg-forest-soft text-forest text-[9px] font-bold shrink-0">
                                  Milikmu
                                </span>
                              )}
                          </div>
                          <div className="text-[10.5px] text-slate-muted truncate">
                            {copy.meetup} · {copy.condition}
                            {userGeo && (
                              <span className="text-forest font-semibold">
                                {' '}· ±{evaluateMeetupProximity(userGeo, copy.meetup).distanceLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="text-[11.5px] font-extrabold text-forest">
                          {formatRupiah(copy.deposit)}
                        </div>
                        <div className="text-[9.5px] text-slate-muted">
                          {copy.available ? `${copy.duration} hr` : 'Dipinjam'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-alabaster border border-hairline p-3 flex items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-forest text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">
                  {activeBook.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-obsidian truncate">
                    {activeBook.owner}
                  </div>
                  <div className="text-[11px] text-slate-muted truncate">
                    {activeBook.jurusan}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-emerald-escrow shrink-0">
                {activeBook.lastActive}
              </span>
            </div>
          )}

          <div className="rounded-2xl bg-surface border border-hairline overflow-hidden mb-4 text-[12px] tabular-nums">
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-muted font-medium">Biaya Pinjam</span>
                <span className="font-extrabold text-emerald-escrow">
                  Gratis (Rp 0)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-muted font-medium">
                  Deposit Escrow{' '}
                  <span className="text-[10.5px] text-forest font-semibold">
                    (Kembali 100%)
                  </span>
                </span>
                <span
                  data-testid="detail-active-deposit"
                  className="font-extrabold text-forest"
                >
                  {formatRupiah(activeBook.deposit)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-muted font-medium">Maksimal Durasi</span>
                <span className="font-bold text-obsidian">
                  {activeBook.duration} Hari
                </span>
              </div>

              {/* Zero-Chat Handover Selector (shown only when eligible to borrow) */}
              {eligibility?.allowed && (
                <div className="pt-2.5 border-t border-hairline space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-obsidian flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-forest shrink-0" />
                      <span>Serah-Terima Tanpa Chat</span>
                    </span>
                    <div
                      className="inline-flex p-0.5 rounded-lg bg-alabaster border border-hairline"
                      role="radiogroup"
                      aria-label="Mode serah-terima"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={handoverMode === 'meetup'}
                        onClick={() => handleModeChange('meetup')}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors whitespace-nowrap ${handoverMode === 'meetup'
                            ? 'bg-forest text-white'
                            : 'text-slate-muted hover:text-obsidian'
                          }`}
                      >
                        Zona Kampus
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={handoverMode === 'dropoff'}
                        onClick={() => handleModeChange('dropoff')}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors whitespace-nowrap ${handoverMode === 'dropoff'
                            ? 'bg-forest text-white'
                            : 'text-slate-muted hover:text-obsidian'
                          }`}
                      >
                        Titip Drop-Point
                      </button>
                    </div>
                  </div>

                  <select
                    aria-label="Pilih titik serah-terima"
                    value={activeLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-alabaster border border-hairline text-[11.5px] font-semibold text-obsidian focus:outline-none focus:border-forest"
                  >
                    {zones.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>

                  {handoverMode === 'meetup' ? (
                    <select
                      aria-label="Pilih slot waktu"
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-alabaster border border-hairline text-[11.5px] font-medium text-obsidian focus:outline-none focus:border-forest"
                    >
                      {HANDOVER_TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="px-3 py-2 rounded-xl bg-mint/60 text-forest text-[10.5px] font-semibold leading-snug">
                      {DROPOFF_TIME_SLOT} · Beda kampus/kos tetap aman, ambil pakai kode PST tanpa ketemuan langsung.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="px-3.5 py-2.5 bg-crimson-soft/80 border-t border-crimson/15 flex items-start gap-2 text-[11px] text-crimson leading-relaxed">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Pinjam gratis (Rp 0). Denda keterlambatan{' '}
                <strong className="font-bold">-Rp 15.000/hari</strong> dibagi{' '}
                <strong className="font-bold">80% Pustakawan (Rp 12rb)</strong> &amp;{' '}
                <strong className="font-bold">20% Kas Server/QRIS (Rp 3rb)</strong>.
              </span>
            </div>
          </div>

          {eligibility && !eligibility.allowed ? (
            eligibility.blockReason === 'self_borrow' ? (
              <div
                data-testid="self-borrow-guard"
                className="space-y-2.5"
              >
                <div className="rounded-2xl bg-forest-soft/75 border border-forest/25 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[12px] font-extrabold text-forest">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>{eligibility.title}</span>
                  </div>
                  <p className="text-[11px] text-obsidian/85 leading-relaxed">
                    {eligibility.message}
                  </p>
                </div>
                <button
                  type="button"
                  disabled
                  data-testid="self-borrow-locked-btn"
                  className="w-full py-3.5 rounded-2xl bg-obsidian/[0.08] border border-hairline text-slate-muted text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Buku Koleksi Pribadimu (Pemilik)</span>
                </button>
              </div>
            ) : (
              <div
                data-testid="give-to-get-guard"
                className="space-y-2.5"
              >
                <div className="rounded-2xl bg-terracotta-soft/75 border border-terracotta/25 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[12px] font-extrabold text-terracotta">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>{eligibility.title}</span>
                  </div>
                  <p className="text-[11px] text-obsidian/85 leading-relaxed">
                    {eligibility.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAddBookForTier}
                  className="tactile w-full py-3.5 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold shadow-sm"
                >
                  Daftarkan 1 Buku Pribadi (Buka Akses Give-to-Get)
                </button>
              </div>
            )
          ) : isShort ? (
            <div>
              <div className="mb-2 flex items-center justify-between text-[11.5px]">
                <span className="text-slate-muted">
                  Saldo tersedia:{' '}
                  <strong className="text-obsidian tabular-nums">
                    {formatRupiah(balance)}
                  </strong>
                </span>
                <span className="font-bold text-terracotta tabular-nums">
                  Kurang {formatRupiah(shortfall)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onStartShortfallTopup(activeBook.id, shortfall)}
                className="tactile w-full py-3.5 rounded-2xl bg-terracotta hover:bg-terracotta-hover text-white text-[13px] font-bold tabular-nums shadow-sm"
              >
                Saldo Kurang {formatRupiah(shortfall)} · Isi QRIS
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="detail-borrow-submit-btn"
              onClick={() =>
                onSubmitBorrow(
                  activeBook.id,
                  buildHandoverSelection(handoverMode, activeLocation, selectedSlot)
                )
              }
              className="tactile w-full py-3.5 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[13px] font-bold tabular-nums shadow-sm"
            >
              Pinjam Gratis · Kunci Escrow {formatRupiah(activeBook.deposit)}
            </button>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   2. QRIS ESCROW TOP-UP SHEET WITH LIVE COUNTDOWN
   ========================================================= */
interface QrisTopupSheetProps {
  open: boolean;
  initialAmount: number;
  customShortfall: number | null;
  userId?: string | null;
  onClose: () => void;
  onVerify: (amount: number) => void;
}

export function QrisTopupSheet({
  open,
  initialAmount,
  customShortfall,
  userId,
  onClose,
  onVerify,
}: QrisTopupSheetProps) {
  const [selectedAmount, setSelectedAmount] = useState(initialAmount);
  const [secondsLeft, setSecondsLeft] = useState(899);
  const [qrisOrder, setQrisOrder] = useState<QrisOrderSession | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedAmount(initialAmount || 50000);
    setSecondsLeft(899);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [open, initialAmount]);

  // Generate real QRIS order & scannable QR matrix whenever sheet opens or amount changes
  useEffect(() => {
    if (!open || !selectedAmount) return;
    let cancelled = false;
    setLoadingQr(true);
    setQrError(null);

    createQrisOrder(selectedAmount, userId)
      .then((order) => {
        if (!cancelled) {
          setQrisOrder(order);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQrError(
            err instanceof Error ? err.message : 'Gagal membuat kode QRIS.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingQr(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectedAmount, userId]);

  // Poll live Midtrans/Xendit webhook settlement automatically every 4s
  useEffect(() => {
    if (!open || !qrisOrder?.isLiveGateway) return;
    const pollId = window.setInterval(() => {
      void checkQrisOrderStatus(qrisOrder.gatewayOrderId).then((res) => {
        if (res.status === 'paid') {
          onVerify(qrisOrder.amount);
        }
      });
    }, 4000);
    return () => window.clearInterval(pollId);
  }, [open, qrisOrder, onVerify]);

  const handleManualVerify = async () => {
    if (qrisOrder?.isLiveGateway) {
      setCheckingStatus(true);
      setQrError(null);
      try {
        const res = await checkQrisOrderStatus(qrisOrder.gatewayOrderId);
        if (res.status === 'paid') {
          onVerify(selectedAmount);
        } else if (res.status === 'expired' || res.status === 'failed') {
          setQrError('Tagihan QRIS kedaluwarsa. Pilih nominal ulang untuk membuat QR baru.');
        } else {
          setQrError(
            'Pembayaran belum masuk dari gateway QRIS. Selesaikan scan di e-wallet/m-banking lalu coba cek lagi.'
          );
        }
      } finally {
        setCheckingStatus(false);
      }
      return;
    }
    onVerify(selectedAmount);
  };

  const nominals = [25000, 50000, 100000, 200000];
  if (customShortfall && !nominals.includes(customShortfall)) {
    nominals.unshift(customShortfall);
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Isi Saldo Deposit QRIS">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <div>
            <h3 className="font-serif text-[18px] font-bold text-obsidian">
              Isi Saldo Deposit
            </h3>
            <p className="text-[11.5px] text-slate-muted mt-0.5">
              Scan lewat e-wallet atau m-banking kamu
            </p>
          </div>
          <span
            data-testid="qris-countdown"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-terracotta-soft text-terracotta text-[11px] font-extrabold tabular-nums shrink-0"
          >
            <Clock className="w-3 h-3 shrink-0" />
            <span>{formatCountdown(secondsLeft)}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {nominals.map((amt) => {
            const active = selectedAmount === amt;
            const isPas = customShortfall === amt;
            const label = isPas ? `${formatRupiah(amt)} (Pas)` : `${amt / 1000}rb`;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => setSelectedAmount(amt)}
                aria-pressed={active}
                className={`tactile flex-1 min-w-[68px] py-2 px-2.5 rounded-xl border text-[11px] font-bold tabular-nums whitespace-nowrap ${active
                    ? 'border-forest bg-forest-soft text-forest'
                    : 'border-hairline bg-surface text-obsidian'
                  }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-alabaster border border-hairline p-4 flex flex-col items-center mb-4">
          <div className="w-full flex items-center justify-between mb-3 px-1">
            <span className="text-[12px] font-extrabold tracking-widest text-obsidian">
              QRIS
            </span>
            <span className="text-[11px] font-bold text-forest">
              {qrisOrder?.isLiveGateway
                ? qrisOrder.gateway === 'xendit'
                  ? 'Xendit QRIS Live'
                  : 'Midtrans QRIS Live'
                : 'PustakaOne Escrow'}
            </span>
          </div>

          <div className="w-40 h-40 rounded-2xl bg-surface p-2 border border-hairline shadow-[var(--shadow-card)] flex items-center justify-center">
            {loadingQr ? (
              <Loader2 className="w-7 h-7 text-forest animate-spin" />
            ) : qrisOrder?.qrDataUrl ? (
              <img
                src={qrisOrder.qrDataUrl}
                alt={`Kode QRIS PustakaOne ${formatRupiah(selectedAmount)}`}
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <div className="text-[10.5px] text-slate-muted text-center px-2">
                Gagal memuat QRIS
              </div>
            )}
          </div>

          <div className="mt-3 text-center">
            <div className="text-[11px] font-medium text-slate-muted">
              Nominal Transfer
            </div>
            <div
              data-testid="qris-amount-display"
              className="text-[20px] font-extrabold text-forest tabular-nums mt-0.5"
            >
              {formatRupiah(selectedAmount)}
            </div>
            {qrisOrder && (
              <div className="text-[9.5px] font-mono text-slate-muted mt-1">
                Ref: {qrisOrder.gatewayOrderId}
              </div>
            )}
          </div>
        </div>

        {qrError && (
          <div
            role="alert"
            className="mb-3 rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11px] font-semibold text-crimson"
          >
            {qrError}
          </div>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted hover:text-obsidian"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loadingQr || checkingStatus}
            onClick={() => void handleManualVerify()}
            className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {checkingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {qrisOrder?.isLiveGateway
                ? 'Cek Status Pembayaran'
                : 'Verifikasi Pembayaran'}
            </span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

/* =========================================================
   3. ADD BOOK SHEET (PUSTAKAWAN)
   ========================================================= */
interface AddBookSheetProps {
  open: boolean;
  existingBooks?: Book[];
  prefill?: { title: string; author: string; requesterName?: string } | null;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    author: string;
    isbn?: string;
    category: Exclude<BookCategory, 'Semua'>;
    deposit: number;
    meetup: string;
  }) => void;
}

export function AddBookSheet({
  open,
  existingBooks = [],
  prefill,
  onClose,
  onSubmit,
}: AddBookSheetProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] =
    useState<Exclude<BookCategory, 'Semua'>>('Teknologi');
  const [depositStr, setDepositStr] = useState('50000');
  const [meetup, setMeetup] = useState('Lobby Fasilkom');
  const [showScanner, setShowScanner] = useState(false);
  const [isbnQuery, setIsbnQuery] = useState('');
  const [isbnLoading, setIsbnLoading] = useState(false);
  const [isbnFeedback, setIsbnFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setShowScanner(false);
      setIsbnQuery('');
      setIsbnFeedback(null);
      if (prefill) {
        setTitle(prefill.title);
        setAuthor(prefill.author);
      }
    }
  }, [open, prefill]);

  const matchingGroups = useMemo(
    () => findMatchingCatalogTitles(existingBooks, title, 3),
    [existingBooks, title]
  );

  const exactMatchGroup = useMemo(() => {
    const norm = normalizeBookTitle(title);
    if (!norm) return null;
    return matchingGroups.find((g) => g.normalizedTitle === norm) ?? null;
  }, [matchingGroups, title]);

  const applyIsbnPreset = (preset: (typeof ISBN_PRESETS)[number]) => {
    setIsbn(preset.isbn);
    setTitle(preset.title);
    setAuthor(preset.author);
    setCategory(preset.category);
    setDepositStr(String(preset.suggestedDeposit));
    setIsbnFeedback(`ISBN ${preset.isbn} terdeteksi · "${preset.title}" diisi otomatis.`);
    setShowScanner(false);
    setError(null);
  };

  const resolveIsbnMetadata = async (rawIsbn: string) => {
    setIsbnLoading(true);
    setIsbnFeedback(`Mencari metadata ISBN ${rawIsbn}...`);
    try {
      const meta = await lookupIsbnLive(rawIsbn);
      if (!meta) {
        setIsbn(rawIsbn.replace(/[^0-9Xx]/g, ''));
        setIsbnFeedback(
          `ISBN ${rawIsbn} terbaca, namun judul belum ditemukan otomatis. Silakan ketik judul manual.`
        );
        return;
      }
      setIsbn(meta.isbn);
      setTitle(meta.title);
      setAuthor(meta.author);
      setCategory(meta.category);
      setDepositStr(String(meta.suggestedDeposit));
      setIsbnFeedback(
        `ISBN ${meta.isbn} terdeteksi (${meta.source === 'google_books' ? 'Google Books' : meta.source === 'openlibrary' ? 'OpenLibrary' : 'Katalog Cepat'}) · "${meta.title}" diisi otomatis.`
      );
      setShowScanner(false);
      setError(null);
    } finally {
      setIsbnLoading(false);
    }
  };

  const handleLookupIsbn = () => {
    const clean = isbnQuery.trim();
    if (!clean) return;
    void resolveIsbnMetadata(clean);
  };

  const handleNativeBarcodeScan = async () => {
    if (!isNativePlatform()) {
      setShowScanner((prev) => !prev);
      return;
    }
    setIsbnLoading(true);
    setIsbnFeedback('Membuka kamera ML Kit Scanner...');
    const scanRes = await scanIsbnBarcodeNative();
    if (scanRes.error) {
      setIsbnLoading(false);
      setIsbnFeedback(scanRes.error);
      setShowScanner(true);
      return;
    }
    if (!scanRes.isbn) {
      setIsbnLoading(false);
      setIsbnFeedback(null);
      return;
    }
    setIsbnQuery(scanRes.isbn);
    await resolveIsbnMetadata(scanRes.isbn);
  };

  const handleApplyMatchedGroup = (group: (typeof matchingGroups)[number]) => {
    setTitle(group.primaryBook.title);
    setAuthor(group.primaryBook.author);
    setCategory(group.primaryBook.category);
    setDepositStr(String(group.minDeposit));
    if (group.primaryBook.isbn) {
      setIsbn(group.primaryBook.isbn);
    }
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const deposit = Number(depositStr);
    const err = validateNewBookInput({ title, author, deposit, meetup });
    if (err) {
      setError(err);
      return;
    }
    onSubmit({
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim() || undefined,
      category,
      deposit,
      meetup: meetup.trim() || 'Lobby Fasilkom',
    });
    setTitle('');
    setAuthor('');
    setIsbn('');
    setDepositStr('50000');
    setError(null);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Bagikan Buku ke Kampus">
      <div data-testid="add-book-sheet">
        <h3 className="font-serif text-[18px] font-bold text-obsidian mb-1">
          {prefill?.requesterName
            ? `Penuhi Request ${prefill.requesterName}`
            : 'Bagikan Buku ke Kampus'}
        </h3>
        <p className="text-[11.5px] text-slate-muted mb-3">
          {prefill?.requesterName
            ? 'Setelah terbit, buku langsung tampil di Koleksi, Beranda & status request di Komunitas otomatis berubah jadi Tersedia.'
            : 'Scan barcode ISBN atau ketik judul—judul yang sama otomatis digabung sebagai eksemplar baru.'}
        </p>

        {/* Scan Barcode ISBN Quick Bar */}
        <div className="mb-3 rounded-2xl bg-alabaster border border-hairline p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-obsidian">
              <Barcode className="w-3.5 h-3.5 text-forest shrink-0" />
              <span>Scan Barcode ISBN (Auto-Isi)</span>
            </div>
            <div className="flex items-center gap-1.5">
              {isNativePlatform() && (
                <button
                  type="button"
                  disabled={isbnLoading}
                  onClick={() => void handleNativeBarcodeScan()}
                  className="tactile px-2.5 py-1 rounded-lg bg-forest text-white text-[10.5px] font-bold whitespace-nowrap inline-flex items-center gap-1"
                >
                  {isbnLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  <span>Scan ML Kit</span>
                </button>
              )}
              <button
                type="button"
                data-testid="toggle-isbn-scanner-btn"
                onClick={() => setShowScanner((prev) => !prev)}
                className={`tactile px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap ${isNativePlatform()
                    ? 'bg-surface border border-hairline text-obsidian'
                    : 'bg-forest text-white'
                  }`}
              >
                {showScanner ? 'Tutup' : isNativePlatform() ? 'Manual' : 'Scan ISBN'}
              </button>
            </div>
          </div>

          {isbnFeedback && (
            <div
              data-testid="isbn-feedback"
              className="rounded-xl bg-mint/70 px-2.5 py-1.5 text-[10.5px] font-semibold text-forest"
            >
              {isbnFeedback}
            </div>
          )}

          {showScanner && (
            <div data-testid="isbn-scanner-panel" className="space-y-2 pt-1">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="isbn-manual-input"
                  value={isbnQuery}
                  onChange={(e) => setIsbnQuery(e.target.value)}
                  placeholder="Ketik 13 digit ISBN (mis. 9780735211292)"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-surface border border-hairline text-[11.5px] font-mono tabular-nums focus:outline-none focus:border-forest"
                />
                <button
                  type="button"
                  data-testid="isbn-lookup-btn"
                  onClick={handleLookupIsbn}
                  className="tactile px-3 py-1.5 rounded-xl bg-forest text-white text-[11px] font-bold shrink-0"
                >
                  Cari
                </button>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-muted mb-1">
                  Simulasi Scan Barcode Sampul Belakang:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ISBN_PRESETS.slice(0, 4).map((preset) => (
                    <button
                      key={preset.isbn}
                      type="button"
                      data-testid={`isbn-preset-${preset.isbn}`}
                      onClick={() => applyIsbnPreset(preset)}
                      className="tactile px-2 py-1 rounded-lg bg-surface border border-hairline hover:border-forest text-[10px] font-semibold text-obsidian tabular-nums"
                    >
                      {preset.title} · {preset.isbn.slice(-5)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div>
            <label
              htmlFor="input-book-title"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Judul Buku
            </label>
            <input
              id="input-book-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Filosofi Teras atau Atomic Habits"
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
            />

            {/* Auto-Match Judul Banner / Suggestions */}
            {exactMatchGroup ? (
              <div
                data-testid="auto-match-exact-banner"
                className="mt-1.5 rounded-xl bg-mint/75 border border-forest/20 px-3 py-2 text-[10.5px] text-forest flex items-start gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  <strong className="font-bold">
                    Buku ini sudah ada di katalog ({exactMatchGroup.totalCount} eksemplar).
                  </strong>{' '}
                  Bukumu akan digabung otomatis ke kartu yang sama agar katalog tetap rapi.
                </span>
              </div>
            ) : (
              matchingGroups.length > 0 && (
                <div
                  data-testid="auto-match-suggestions"
                  className="mt-1.5 rounded-xl bg-alabaster border border-forest/25 p-2 space-y-1.5"
                >
                  <div className="text-[10px] font-bold text-forest flex items-center gap-1">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Sudah ada di katalog · Tambah sebagai eksemplar baru?</span>
                  </div>
                  {matchingGroups.map((group) => (
                    <button
                      key={group.normalizedTitle}
                      type="button"
                      data-testid={`auto-match-pick-${group.primaryBook.id}`}
                      onClick={() => handleApplyMatchedGroup(group)}
                      className="tactile w-full px-2.5 py-1.5 rounded-lg bg-surface border border-hairline hover:border-forest text-left flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-bold text-obsidian truncate">
                          {group.primaryBook.title}
                        </div>
                        <div className="text-[10px] text-slate-muted truncate">
                          {group.primaryBook.author} · {group.totalCount} eksemplar aktif
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-forest shrink-0">
                        Pakai
                      </span>
                    </button>
                  ))}
                </div>
              )
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="input-book-author"
                className="block text-[11.5px] font-bold text-obsidian mb-1"
              >
                Penulis
              </label>
              <input
                id="input-book-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Henry Manampiring"
                className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <label
                htmlFor="input-book-category"
                className="block text-[11.5px] font-bold text-obsidian mb-1"
              >
                Kategori
              </label>
              <select
                id="input-book-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<BookCategory, 'Semua'>)
                }
                className="w-full px-3 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
              >
                <option value="Teknologi">Teknologi</option>
                <option value="Ekonomi">Ekonomi</option>
                <option value="Bisnis">Bisnis</option>
                <option value="Filsafat">Filsafat</option>
                <option value="Sejarah & Politik">Sejarah &amp; Politik</option>
                <option value="Fiksi">Fiksi</option>
                <option value="Pengembangan Diri">Pengembangan Diri</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="input-book-deposit"
                className="block text-[11.5px] font-bold text-obsidian mb-1"
              >
                Deposit Escrow (Rp)
              </label>
              <input
                id="input-book-deposit"
                type="number"
                min={15000}
                step={5000}
                value={depositStr}
                onChange={(e) => setDepositStr(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-bold tabular-nums focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <label
                htmlFor="input-book-meetup"
                className="block text-[11.5px] font-bold text-obsidian mb-1"
              >
                Titik Temu
              </label>
              <input
                id="input-book-meetup"
                type="text"
                value={meetup}
                onChange={(e) => setMeetup(e.target.value)}
                placeholder="Lobby Fasilkom"
                className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11.5px] font-semibold text-crimson"
            >
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
            >
              {exactMatchGroup
                ? 'Tambah Eksemplar Baru'
                : 'Publikasikan Buku'}
            </button>
          </div>
        </form>
      </div>
    </BottomSheet>
  );
}

/* =========================================================
   4. RETURN HANDOVER SHEET (BOARDING-PASS STYLE)
   ========================================================= */
interface ReturnHandoverSheetProps {
  loan: Loan | null;
  onClose: () => void;
  onCopyCode: (code: string) => void;
  onUpdateCheckIn: (loanId: number, status: CheckInStatus) => void;
  onConfirmReturn: (
    loanId: number,
    photos: HandoverPhotoProof,
    locationProof?: LocationVerificationProof
  ) => void;
}

export function ReturnHandoverSheet({
  loan,
  onClose,
  onCopyCode,
  onUpdateCheckIn,
  onConfirmReturn,
}: ReturnHandoverSheetProps) {
  const [photos, setPhotos] = useState<HandoverPhotoProof>(() =>
    createEmptyHandoverPhotos()
  );
  const [locationProof, setLocationProof] =
    useState<LocationVerificationProof | null>(null);

  useEffect(() => {
    if (loan) {
      setPhotos(createEmptyHandoverPhotos());
      setLocationProof(loan.returnLocationProof ?? null);
    }
  }, [loan]);

  const refundable = loan ? Math.max(0, loan.depositLocked - loan.penalty) : 0;
  const isLate = loan ? loan.penalty > 0 : false;
  const penaltyDist = calculatePenaltyDistribution(loan?.penalty ?? 0);
  const currentStatus: CheckInStatus = loan?.checkInStatus ?? 'scheduled';
  const photosReady = areHandoverPhotosComplete(photos);
  const locationReady = Boolean(locationProof);
  const canSubmitReturn = photosReady && locationReady;

  return (
    <BottomSheet
      open={Boolean(loan)}
      onClose={onClose}
      title="Tiket Serah-Terima Pengembalian"
    >
      {loan && (
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-forest">
              Tiket Serah-Terima
            </span>
            <h3 className="font-serif text-[19px] font-bold text-obsidian leading-snug mt-0.5">
              {loan.title}
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              Pustakawan: {loan.owner} ·{' '}
              <strong className="text-obsidian">{loan.pickup}</strong>
              {loan.timeSlot ? ` · ${loan.timeSlot}` : ''}
            </p>
          </div>

          <div className="rounded-2xl bg-alabaster border border-hairline overflow-hidden">
            <div className="p-4 text-center">
              <div className="text-[11px] font-semibold text-slate-muted">
                Kode Verifikasi Serah-Terima
              </div>
              <div className="mt-2 flex items-center justify-center gap-2">
                <span className="font-mono text-[26px] font-extrabold tracking-[0.12em] text-forest tabular-nums">
                  {loan.handoverCode}
                </span>
                <button
                  type="button"
                  onClick={() => onCopyCode(loan.handoverCode)}
                  aria-label={`Salin kode verifikasi ${loan.handoverCode}`}
                  className="tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface border border-hairline text-[11px] font-bold text-obsidian hover:border-forest"
                >
                  <Copy className="w-3.5 h-3.5 text-forest" />
                  <span>Salin</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-muted mt-1.5">
                {CHECKIN_STATUS_META[currentStatus].helper}
              </p>

              {/* 1-Tap Zero-Chat Presence Check-In */}
              <div className="mt-3 pt-3 border-t border-hairline/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-muted mb-2">
                  Status Kehadiran 1-Tap (Tanpa Chat)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'otw', label: 'OTW ±10 mnt' },
                      { id: 'arrived', label: 'Di Lokasi' },
                      { id: 'dropped_off', label: 'Drop-Point' },
                    ] as const
                  ).map((btn) => {
                    const active = currentStatus === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateCheckIn(loan.id, btn.id)}
                        className={`tactile py-2 px-1.5 rounded-xl border text-[10.5px] font-bold whitespace-nowrap ${active
                            ? 'bg-forest border-forest text-white'
                            : 'bg-surface border-hairline text-obsidian hover:border-forest/50'
                          }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="relative flex items-center" aria-hidden="true">
              <span className="w-3.5 h-3.5 rounded-full bg-surface border-r border-hairline -ml-2 shrink-0" />
              <div className="flex-1 h-[1px] ticket-divider mx-1" />
              <span className="w-3.5 h-3.5 rounded-full bg-surface border-l border-hairline -mr-2 shrink-0" />
            </div>

            <div className="p-4 space-y-2 text-[12px] tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-muted">Deposit Terkunci</span>
                <span className="font-bold text-obsidian">
                  {formatRupiah(loan.depositLocked)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-muted">
                  Potongan Keterlambatan {isLate ? `(${loan.lateDays} hr)` : ''}
                </span>
                <span
                  className={`font-bold ${isLate ? 'text-crimson' : 'text-emerald-escrow'
                    }`}
                >
                  {isLate ? formatRupiah(-loan.penalty) : 'Rp 0'}
                </span>
              </div>
              {isLate && (
                <div className="rounded-xl bg-crimson-soft/65 border border-crimson/15 px-3 py-2 text-[10.5px] text-obsidian space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-muted">Pustakawan (80%)</span>
                    <span className="font-bold text-forest">
                      {formatRupiah(penaltyDist.hostShare)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-muted">Kas Server &amp; QRIS (20%)</span>
                    <span className="font-bold text-obsidian">
                      {formatRupiah(penaltyDist.opsShare)}
                    </span>
                  </div>
                </div>
              )}
              <div className="pt-2 border-t border-hairline flex items-center justify-between text-[13.5px]">
                <span className="font-bold text-obsidian">Estimasi Cair Setelah Cek</span>
                <span className="font-extrabold text-forest">
                  {formatRupiah(refundable)}
                </span>
              </div>
              <p className="text-[10px] text-slate-muted leading-snug pt-0.5">
                Deposit escrow tetap terkunci sampai Pustakawan memeriksa fisik buku &amp; menyetujui pengembalian.
              </p>
            </div>
          </div>

          {/* Proximity Location Verification before Return Handover */}
          <MeetupProximityCard
            locationLabel={loan.pickup}
            counterpartLabel={loan.owner}
            value={locationProof}
            onChange={(proof) => {
              setLocationProof(proof);
              if (currentStatus !== 'dropped_off') {
                onUpdateCheckIn(loan.id, 'arrived');
              }
            }}
            onSwitchToDropPoint={() => onUpdateCheckIn(loan.id, 'dropped_off')}
            testIdPrefix="return-proximity"
          />

          {/* Mandatory 2-Photo Quick Proof */}
          <QuickPhotoCapture
            title="Bukti 2 Foto Pengembalian"
            bookTitle={loan.title}
            coverBg={loan.coverBg}
            coverAccent={loan.coverAccent}
            value={photos}
            onChange={setPhotos}
            testIdPrefix="return-photo"
          />

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Nanti
            </button>
            <button
              type="button"
              disabled={!canSubmitReturn}
              onClick={() =>
                onConfirmReturn(loan.id, photos, locationProof ?? undefined)
              }
              className={`tactile flex-1 py-3 rounded-2xl text-[12.5px] font-bold ${
                !canSubmitReturn
                  ? 'bg-obsidian/15 text-slate-muted cursor-not-allowed'
                  : isLate
                  ? 'bg-crimson hover:bg-crimson-hover text-white'
                  : 'bg-forest hover:bg-forest-hover text-white'
              }`}
            >
              {!locationReady
                ? 'Cek Lokasi Temu Terlebih Dahulu'
                : !photosReady
                ? 'Unggah 2 Foto untuk Ajukan Kembali'
                : 'Ajukan Pengembalian & Kirim 2 Foto'}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   5. EXTENSION SHEET (+3 HARI)
   ========================================================= */
interface ExtendLoanSheetProps {
  loan: Loan | null;
  onClose: () => void;
  onConfirmExtend: (loanId: number) => void;
}

export function ExtendLoanSheet({
  loan,
  onClose,
  onConfirmExtend,
}: ExtendLoanSheetProps) {
  return (
    <BottomSheet
      open={Boolean(loan)}
      onClose={onClose}
      title="Konfirmasi Perpanjangan Masa Baca"
    >
      {loan && (
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-forest">
              Gratis · Maks 1x
            </span>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-1">
              Perpanjang Masa Baca +3 Hari?
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              {loan.title} · Pustakawan {loan.owner}
            </p>
          </div>

          <div className="rounded-2xl bg-alabaster border border-hairline p-3.5 space-y-2 text-[12px] tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-slate-muted">Tenggat Saat Ini</span>
              <span className="font-semibold text-obsidian">
                {loan.dueDateLabel}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-muted">Tenggat Baru (+3 Hari)</span>
              <span className="font-extrabold text-forest">3 Des 2026</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-hairline">
              <span className="text-slate-muted">Biaya Tambahan</span>
              <span className="font-bold text-emerald-escrow">Rp 0 (Gratis)</span>
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onConfirmExtend(loan.id)}
              className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
            >
              Konfirmasi Perpanjangan
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   6. REJECT REASON SHEET (PUSTAKAWAN)
   ========================================================= */
const REJECT_REASONS = [
  'Buku sedang dipakai',
  'Jadwal bertemu tidak cocok',
  'Lainnya',
];

interface RejectRequestSheetProps {
  request: BorrowRequest | null;
  onClose: () => void;
  onConfirmReject: (reqId: number, reason: string) => void;
}

export function RejectRequestSheet({
  request,
  onClose,
  onConfirmReject,
}: RejectRequestSheetProps) {
  const [reason, setReason] = useState(REJECT_REASONS[0]);

  useEffect(() => {
    if (request) setReason(REJECT_REASONS[0]);
  }, [request]);

  return (
    <BottomSheet
      open={Boolean(request)}
      onClose={onClose}
      title="Alasan Penolakan Permintaan"
    >
      {request && (
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-crimson">
              Tolak Permintaan
            </span>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-0.5">
              {request.bookTitle}
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              Peminjam: {request.borrower} · Escrow{' '}
              {formatRupiah(request.deposit)} akan dicairkan penuh.
            </p>
          </div>

          <div className="space-y-2" role="radiogroup" aria-label="Pilih alasan penolakan">
            {REJECT_REASONS.map((opt) => {
              const active = reason === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setReason(opt)}
                  className={`tactile w-full px-3.5 py-3 rounded-xl border text-left text-[12.5px] font-semibold flex items-center justify-between ${active
                      ? 'border-crimson bg-crimson-soft/75 text-crimson'
                      : 'border-hairline bg-alabaster text-obsidian'
                    }`}
                >
                  <span>{opt}</span>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? 'border-crimson' : 'border-obsidian/25'
                      }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${active ? 'bg-crimson' : 'bg-transparent'
                        }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onConfirmReject(request.id, reason)}
              className="tactile flex-1 py-3 rounded-2xl bg-crimson hover:bg-crimson-hover text-white text-[12.5px] font-bold"
            >
              Tolak &amp; Cairkan Escrow
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   7. BOOK INSPECTION & ESCROW RELEASE SHEET (PUSTAKAWAN)
   ========================================================= */
export interface InspectDisputePayload {
  resolution: Exclude<InspectionResolutionMode, 'clean'>;
  reason: string;
  note: string;
  damageDeduction: number;
  returnPhotos: HandoverPhotoProof;
}

interface InspectReturnSheetProps {
  lentBook: LentBook | null;
  onClose: () => void;
  onConfirmRelease: (lentId: number, photos: HandoverPhotoProof) => void;
  onReportDispute: (lentId: number, payload: InspectDisputePayload) => void;
}

export function InspectReturnSheet({
  lentBook,
  onClose,
  onConfirmRelease,
  onReportDispute,
}: InspectReturnSheetProps) {
  const [inspectMode, setInspectMode] = useState<'clean' | 'dispute'>('clean');
  const [checks, setChecks] = useState([true, true, true]);
  const [codeInput, setCodeInput] = useState('');
  const [photos, setPhotos] = useState<HandoverPhotoProof>(() =>
    createEmptyHandoverPhotos()
  );
  const [damageCategoryId, setDamageCategoryId] = useState(DAMAGE_CATEGORIES[0].id);
  const [disputeResolution, setDisputeResolution] = useState<
    'partial_claim' | 'mediation'
  >('mediation');
  const [damageDeductionStr, setDamageDeductionStr] = useState('15000');
  const [disputeNote, setDisputeNote] = useState('');

  useEffect(() => {
    if (lentBook) {
      setInspectMode('clean');
      setChecks([true, true, true]);
      setCodeInput(lentBook.pickupCode);
      setPhotos(
        lentBook.borrowerReturnPhotos?.frontCover &&
          lentBook.borrowerReturnPhotos?.pageEdges
          ? lentBook.borrowerReturnPhotos
          : createEmptyHandoverPhotos()
      );
      setDamageCategoryId(DAMAGE_CATEGORIES[0].id);
      setDisputeResolution('mediation');
      setDamageDeductionStr(String(DAMAGE_CATEGORIES[0].defaultDeduction));
      setDisputeNote('');
    }
  }, [lentBook]);

  const allChecked = checks.every(Boolean);
  const codeMatched =
    lentBook !== null &&
    codeInput.trim().toUpperCase() === lentBook.pickupCode.toUpperCase();
  const photosReady = areHandoverPhotosComplete(photos);

  const latePenaltyTotal = lentBook ? lentBook.lateDays * DAILY_LATE_PENALTY : 0;
  const penaltyDist = calculatePenaltyDistribution(latePenaltyTotal);
  const remainingAfterLate = lentBook
    ? Math.max(0, lentBook.deposit - latePenaltyTotal)
    : 0;

  const selectedCategory =
    DAMAGE_CATEGORIES.find((c) => c.id === damageCategoryId) ?? DAMAGE_CATEGORIES[0];

  const disputeSettlement = lentBook
    ? calculateDisputeSettlement({
      deposit: lentBook.deposit,
      latePenalty: latePenaltyTotal,
      damageDeduction: Number(damageDeductionStr) || 0,
      resolution: inspectMode === 'clean' ? 'clean' : disputeResolution,
    })
    : null;

  const canSubmitClean = allChecked && codeMatched && photosReady;
  const canSubmitDispute =
    codeMatched &&
    photosReady &&
    disputeNote.trim().length >= 5 &&
    Boolean(disputeSettlement?.valid);

  const toggleCheck = (idx: number) => {
    setChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleSelectDamageCategory = (catId: string) => {
    setDamageCategoryId(catId);
    const cat = DAMAGE_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    if (cat.id === 'hilang_berat') {
      setDisputeResolution('mediation');
    } else if (cat.defaultDeduction > 0) {
      setDamageDeductionStr(
        String(Math.min(remainingAfterLate, cat.defaultDeduction))
      );
    }
  };

  const hasBeforePhotos = Boolean(
    lentBook?.handoverPhotos?.frontCover && lentBook?.handoverPhotos?.pageEdges
  );

  return (
    <BottomSheet
      open={Boolean(lentBook)}
      onClose={onClose}
      title="Cek Kondisi Buku & Pelepasan Escrow"
    >
      {lentBook && (
        <div data-testid="inspect-return-sheet" className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-forest">
              Inspeksi Sebelum–Sesudah &amp; Escrow
            </span>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-0.5">
              {lentBook.bookTitle}
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              Dikembalikan oleh {lentBook.borrower} · Escrow{' '}
              {formatRupiah(lentBook.deposit)}
            </p>
          </div>

          {lentBook.returnLocationProof && (
            <div
              data-testid="inspect-return-location-proof"
              className="rounded-xl bg-mint/70 border border-forest/20 px-3 py-2 flex items-center gap-2 text-[11px] text-forest"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="leading-snug">
                <strong className="font-bold">Lokasi Terverifikasi:</strong>{' '}
                {lentBook.returnLocationProof.zoneLabel} ·{' '}
                {lentBook.returnLocationProof.source === 'gps'
                  ? `±${lentBook.returnLocationProof.distanceMeters} m`
                  : 'Konfirmasi di lokasi'}{' '}
                ({lentBook.returnLocationProof.verifiedAt})
              </span>
            </div>
          )}

          {/* Segmented Mode: Kondisi Aman vs Lapor Kerusakan / Mediasi */}
          <div
            className="grid grid-cols-2 p-1 rounded-xl bg-alabaster border border-hairline"
            role="radiogroup"
            aria-label="Hasil inspeksi kondisi buku"
          >
            <button
              type="button"
              role="radio"
              aria-checked={inspectMode === 'clean'}
              data-testid="inspect-mode-clean"
              onClick={() => setInspectMode('clean')}
              className={`py-2 px-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${inspectMode === 'clean'
                  ? 'bg-forest text-white shadow-xs'
                  : 'text-slate-muted hover:text-obsidian'
                }`}
            >
              Kondisi Aman
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={inspectMode === 'dispute'}
              data-testid="inspect-mode-dispute"
              onClick={() => setInspectMode('dispute')}
              className={`py-2 px-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${inspectMode === 'dispute'
                  ? 'bg-crimson text-white shadow-xs'
                  : 'text-slate-muted hover:text-crimson'
                }`}
            >
              Lapor Kerusakan / Mediasi
            </button>
          </div>

          {/* Side-by-Side Before-After Photo Comparison */}
          {hasBeforePhotos && lentBook.handoverPhotos && (
            <div
              data-testid="before-after-comparison"
              className="rounded-2xl bg-alabaster border border-hairline p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-obsidian">
                  <Camera className="w-3.5 h-3.5 text-forest shrink-0" />
                  <span>Bandingkan Foto Sebelum vs Sesudah</span>
                </span>
                <span className="text-[9.5px] font-semibold text-forest">
                  Bukti Anti-Sengketa
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Before (Saat Dipinjam) */}
                <div className="rounded-xl bg-surface border border-hairline p-2 space-y-1.5">
                  <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-forest">
                    Sebelum (Saat Dipinjam)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div
                      className="h-12 rounded-lg p-1.5 flex flex-col justify-between text-left"
                      style={{ backgroundColor: lentBook.coverBg }}
                    >
                      <div
                        className="w-4 h-0.5 rounded-full"
                        style={{ backgroundColor: lentBook.coverAccent }}
                      />
                      <div className="text-[6.5px] font-mono text-white/90 truncate">
                        SAMPUL
                      </div>
                    </div>
                    <div className="h-12 rounded-lg bg-[#EFECE4] p-1.5 flex flex-col justify-between">
                      <div className="space-y-[2px] pt-1">
                        <div className="h-[1.5px] bg-obsidian/20 rounded" />
                        <div className="h-[1.5px] bg-obsidian/20 rounded" />
                        <div className="h-[1.5px] bg-obsidian/20 rounded" />
                      </div>
                      <div className="text-[6.5px] font-mono text-obsidian/70 truncate">
                        SISI HAL
                      </div>
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-muted font-mono truncate">
                    {lentBook.handoverPhotos.frontCover?.capturedAt}
                  </div>
                </div>

                {/* After (Saat Kembali) */}
                <div className="rounded-xl bg-surface border border-hairline p-2 space-y-1.5">
                  <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-terracotta">
                    Sesudah (Saat Kembali)
                  </div>
                  {photosReady ? (
                    <>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div
                          className="h-12 rounded-lg p-1.5 flex flex-col justify-between text-left overflow-hidden"
                          style={{ backgroundColor: lentBook.coverBg }}
                        >
                          {photos.frontCover?.previewUrl ? (
                            <img
                              src={photos.frontCover.previewUrl}
                              alt="Foto kembali sampul"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <>
                              <div
                                className="w-4 h-0.5 rounded-full"
                                style={{ backgroundColor: lentBook.coverAccent }}
                              />
                              <div className="text-[6.5px] font-mono text-white/90 truncate">
                                BARU ✓
                              </div>
                            </>
                          )}
                        </div>
                        <div className="h-12 rounded-lg bg-[#EFECE4] p-1.5 flex flex-col justify-between overflow-hidden">
                          {photos.pageEdges?.previewUrl ? (
                            <img
                              src={photos.pageEdges.previewUrl}
                              alt="Foto kembali sisi halaman"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <>
                              <div className="space-y-[2px] pt-1">
                                <div className="h-[1.5px] bg-obsidian/25 rounded" />
                                <div className="h-[1.5px] bg-obsidian/25 rounded" />
                                <div className="h-[1.5px] bg-obsidian/25 rounded" />
                              </div>
                              <div className="text-[6.5px] font-mono text-forest truncate">
                                BARU ✓
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="text-[9px] text-forest font-mono truncate">
                        {photos.frontCover?.capturedAt}
                      </div>
                    </>
                  ) : (
                    <div className="h-[62px] rounded-lg border border-dashed border-obsidian/20 bg-alabaster flex items-center justify-center text-center px-2">
                      <span className="text-[9.5px] text-slate-muted leading-tight">
                        Ambil 2 foto di bawah untuk bandingkan
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {inspectMode === 'clean' ? (
            <>
              {latePenaltyTotal > 0 && (
                <div className="rounded-xl bg-mint/70 border border-forest/15 px-3.5 py-2.5 text-[11px] tabular-nums space-y-1">
                  <div className="font-bold text-forest">
                    Pembagian Denda 80/20 ({lentBook.lateDays} hari terlambat)
                  </div>
                  <div className="flex items-center justify-between text-obsidian">
                    <span>Kompensasi Pustakawan (80%)</span>
                    <strong className="text-forest">
                      +{formatRupiah(penaltyDist.hostShare)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-muted">
                    <span>Kas Server &amp; QRIS (20%)</span>
                    <span className="font-semibold">
                      {formatRupiah(penaltyDist.opsShare)}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-muted">
                  Checklist Kondisi Fisik Buku
                </div>
                {[
                  'Sampul & jilid utuh',
                  'Halaman lengkap & bersih',
                  'Tidak terkena air atau sobek',
                ].map((label, idx) => (
                  <label
                    key={label}
                    className="flex items-center gap-3 p-3 rounded-xl bg-alabaster border border-hairline cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checks[idx]}
                      onChange={() => toggleCheck(idx)}
                      className="w-4 h-4 accent-[#143D2F] rounded"
                    />
                    <span className="text-[12.5px] font-semibold text-obsidian">
                      {label}
                    </span>
                  </label>
                ))}
              </div>
            </>
          ) : (
            /* Dispute / Light Mediation Panel */
            <div
              data-testid="inspect-dispute-panel"
              className="rounded-2xl bg-crimson-soft/55 border border-crimson/20 p-3.5 space-y-3"
            >
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                <div>
                  <div className="text-[12px] font-extrabold text-crimson">
                    Jalur Sengketa &amp; Mediasi Ringan
                  </div>
                  <p className="text-[10.5px] text-obsidian/80 leading-snug mt-0.5">
                    Pilih jenis kerusakan, lampirkan 2 foto kondisi kembali sebagai pembanding, lalu tentukan penyelesaiannya.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="dispute-damage-category"
                  className="block text-[11px] font-bold text-obsidian mb-1"
                >
                  Jenis Kerusakan yang Ditemukan
                </label>
                <select
                  id="dispute-damage-category"
                  data-testid="dispute-damage-select"
                  value={damageCategoryId}
                  onChange={(e) => handleSelectDamageCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-hairline text-[12px] font-semibold text-obsidian focus:outline-none focus:border-crimson"
                >
                  {DAMAGE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-muted mt-1">
                  {selectedCategory.hint}
                </p>
              </div>

              {/* Resolution Path Choice */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="dispute-res-mediation"
                  onClick={() => setDisputeResolution('mediation')}
                  className={`tactile p-2.5 rounded-xl border text-left transition-colors ${disputeResolution === 'mediation'
                      ? 'bg-surface border-crimson text-crimson'
                      : 'bg-surface/75 border-hairline text-obsidian'
                    }`}
                >
                  <div className="text-[11px] font-extrabold">Tahan · Mediasi</div>
                  <div className="text-[9.5px] text-slate-muted mt-0.5 leading-snug">
                    Admin kampus tinjau foto Sebelum &amp; Sesudah
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="dispute-res-partial"
                  onClick={() => setDisputeResolution('partial_claim')}
                  className={`tactile p-2.5 rounded-xl border text-left transition-colors ${disputeResolution === 'partial_claim'
                      ? 'bg-surface border-forest text-forest'
                      : 'bg-surface/75 border-hairline text-obsidian'
                    }`}
                >
                  <div className="text-[11px] font-extrabold">Potongan Sepakat</div>
                  <div className="text-[9.5px] text-slate-muted mt-0.5 leading-snug">
                    Sepakati potongan ringan langsung di tempat
                  </div>
                </button>
              </div>

              {disputeResolution === 'partial_claim' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] tabular-nums">
                    <label
                      htmlFor="dispute-claim-amount"
                      className="font-bold text-obsidian"
                    >
                      Nominal Potongan Kerusakan (Rp)
                    </label>
                    <span className="text-slate-muted">
                      Maks {formatRupiah(remainingAfterLate)}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {[15000, 25000, 30000]
                      .filter((amt) => amt <= remainingAfterLate)
                      .map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDamageDeductionStr(String(amt))}
                          className={`tactile px-2.5 py-1 rounded-lg border text-[10.5px] font-bold tabular-nums ${Number(damageDeductionStr) === amt
                              ? 'bg-forest text-white border-forest'
                              : 'bg-surface border-hairline text-obsidian'
                            }`}
                        >
                          {amt / 1000}rb
                        </button>
                      ))}
                    <input
                      id="dispute-claim-amount"
                      type="number"
                      min={5000}
                      max={remainingAfterLate}
                      step={5000}
                      value={damageDeductionStr}
                      onChange={(e) => setDamageDeductionStr(e.target.value)}
                      className="flex-1 min-w-[80px] px-2.5 py-1 rounded-lg bg-surface border border-hairline text-[11.5px] font-bold tabular-nums focus:outline-none focus:border-forest"
                    />
                  </div>
                  {disputeSettlement && !disputeSettlement.valid ? (
                    <p className="text-[10.5px] font-semibold text-crimson">
                      {disputeSettlement.error}
                    </p>
                  ) : (
                    disputeSettlement && (
                      <div className="rounded-xl bg-surface border border-hairline px-3 py-2 text-[10.5px] tabular-nums space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-slate-muted">Masuk ke Pustakawan</span>
                          <strong className="text-forest">
                            +{formatRupiah(disputeSettlement.totalHostPayout)}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-muted">Kembali ke Peminjam</span>
                          <strong className="text-obsidian">
                            {formatRupiah(disputeSettlement.borrowerRefund)}
                          </strong>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="dispute-note-input"
                  className="block text-[11px] font-bold text-obsidian mb-1"
                >
                  Catatan Singkat Kerusakan
                </label>
                <textarea
                  id="dispute-note-input"
                  data-testid="dispute-note-input"
                  rows={2}
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  placeholder="Contoh: Halaman 42-48 terkena tumpahan kopi, sudut sampul belakang terlipat."
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-hairline text-[12px] text-obsidian focus:outline-none focus:border-crimson resize-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="inspect-code-input"
              className="block text-[11px] font-bold text-slate-muted mb-1.5"
            >
              Kode Serah-Terima Peminjam
            </label>
            <div className="flex gap-2">
              <input
                id="inspect-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline font-mono text-[14px] font-bold tracking-widest text-forest uppercase focus:outline-none focus:border-forest tabular-nums"
              />
              <span
                className={`inline-flex items-center gap-1 px-3 rounded-xl text-[11px] font-bold shrink-0 ${codeMatched
                    ? 'bg-mint text-forest'
                    : 'bg-crimson-soft text-crimson'
                  }`}
              >
                {codeMatched ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Cocok</span>
                  </>
                ) : (
                  <span>Tidak Cocok</span>
                )}
              </span>
            </div>
          </div>

          {/* Mandatory 2-Photo Return Verification */}
          <QuickPhotoCapture
            title="Bukti 2 Foto Kondisi Kembali"
            bookTitle={lentBook.bookTitle}
            coverBg={lentBook.coverBg}
            coverAccent={lentBook.coverAccent}
            value={photos}
            onChange={setPhotos}
            testIdPrefix="inspect-photo"
          />

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            {inspectMode === 'clean' ? (
              <button
                type="button"
                data-testid="inspect-submit-clean-btn"
                disabled={!canSubmitClean}
                onClick={() => onConfirmRelease(lentBook.id, photos)}
                className={`tactile flex-1 py-3 rounded-2xl text-[12px] font-bold ${canSubmitClean
                    ? 'bg-forest hover:bg-forest-hover text-white'
                    : 'bg-obsidian/15 text-slate-muted cursor-not-allowed'
                  }`}
              >
                {photosReady
                  ? 'Cairkan & Terima Kembali'
                  : 'Unggah 2 Foto Kondisi'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="inspect-submit-dispute-btn"
                disabled={!canSubmitDispute}
                onClick={() =>
                  onReportDispute(lentBook.id, {
                    resolution: disputeResolution,
                    reason: selectedCategory.label,
                    note: disputeNote.trim(),
                    damageDeduction:
                      disputeResolution === 'partial_claim'
                        ? Number(damageDeductionStr) || 0
                        : 0,
                    returnPhotos: photos,
                  })
                }
                className={`tactile flex-1 py-3 rounded-2xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 ${canSubmitDispute
                    ? 'bg-crimson hover:bg-crimson-hover text-white'
                    : 'bg-obsidian/15 text-slate-muted cursor-not-allowed'
                  }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {!photosReady
                    ? 'Unggah 2 Foto Bukti'
                    : disputeResolution === 'mediation'
                      ? 'Tahan Escrow & Ajukan Mediasi'
                      : 'Selesaikan Potongan Kesepakatan'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   8. EDIT PROFILE IDENTITY SHEET (PUSTAKAWAN DATA)
   ========================================================= */
interface EditProfileSheetProps {
  open: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSave: (updated: Pick<UserProfile, 'fullName' | 'jurusan' | 'address' | 'campusEmail' | 'personalEmail'>) => void;
}

export function EditProfileSheet({
  open,
  profile,
  onClose,
  onSave,
}: EditProfileSheetProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [jurusan, setJurusan] = useState(profile.jurusan);
  const [address, setAddress] = useState(profile.address);
  const [campusEmail, setCampusEmail] = useState(profile.campusEmail);
  const [personalEmail, setPersonalEmail] = useState(profile.personalEmail);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFullName(profile.fullName);
      setJurusan(profile.jurusan);
      setAddress(profile.address);
      setCampusEmail(profile.campusEmail);
      setPersonalEmail(profile.personalEmail);
      setError(null);
    }
  }, [open, profile]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      fullName: fullName.trim(),
      jurusan: jurusan.trim(),
      address: address.trim(),
      campusEmail: campusEmail.trim(),
      personalEmail: personalEmail.trim(),
    };
    const err = validateProfileInput(payload);
    if (err) {
      setError(err);
      return;
    }
    onSave(payload);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Edit Data Identitas Pustakawan"
    >
      <div>
        <h3 className="font-serif text-[18px] font-bold text-obsidian mb-1">
          Identitas Pustakawan
        </h3>
        <p className="text-[11.5px] text-slate-muted mb-4">
          Email kampus Unsri wajib aktif untuk verifikasi komunitas.
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div>
            <label
              htmlFor="profile-fullname"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Nama Lengkap
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div>
            <label
              htmlFor="profile-jurusan"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Jurusan
            </label>
            <input
              id="profile-jurusan"
              type="text"
              value={jurusan}
              onChange={(e) => setJurusan(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div>
            <label
              htmlFor="profile-address"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Alamat Domisili
            </label>
            <input
              id="profile-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div>
            <label
              htmlFor="profile-campus-email"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Email Kampus Unsri
            </label>
            <input
              id="profile-campus-email"
              type="email"
              value={campusEmail}
              onChange={(e) => setCampusEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div>
            <label
              htmlFor="profile-personal-email"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Email Asli
            </label>
            <input
              id="profile-personal-email"
              type="email"
              value={personalEmail}
              onChange={(e) => setPersonalEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium focus:outline-none focus:border-forest"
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

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </BottomSheet>
  );
}

/* =========================================================
   9. RESCHEDULE MEETUP / DROP-POINT SHEET (ZERO-CHAT HOST)
   ========================================================= */
interface RescheduleMeetupSheetProps {
  request: BorrowRequest | null;
  onClose: () => void;
  onConfirmReschedule: (reqId: number, handover: HandoverSelection) => void;
}

export function RescheduleMeetupSheet({
  request,
  onClose,
  onConfirmReschedule,
}: RescheduleMeetupSheetProps) {
  const [mode, setMode] = useState<HandoverMode>('meetup');
  const [location, setLocation] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>(HANDOVER_TIME_SLOTS[0]);

  useEffect(() => {
    if (request) {
      const initialMode: HandoverMode = request.handoverMode ?? 'meetup';
      setMode(initialMode);
      setLocation(request.meetup);
      setTimeSlot(request.timeSlot ?? HANDOVER_TIME_SLOTS[0]);
    }
  }, [request]);

  const zones = request ? getZonesForMode(mode, request.meetup) : [];
  const activeLocation = zones.includes(location) ? location : zones[0] ?? '';

  const handleModeSwitch = (nextMode: HandoverMode) => {
    setMode(nextMode);
    const nextZones = getZonesForMode(nextMode, request?.meetup);
    setLocation(nextZones[0] ?? '');
  };

  return (
    <BottomSheet
      open={Boolean(request)}
      onClose={onClose}
      title="Ubah Titik Temu atau Drop-Point"
    >
      {request && (
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-forest">
              Koordinasi Tanpa Chat
            </span>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-0.5">
              Ubah Titik / Pilih Drop-Point
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              {request.bookTitle} · Peminjam {request.borrower}
            </p>
          </div>

          <div className="space-y-3">
            <div
              className="grid grid-cols-2 p-1 rounded-xl bg-alabaster border border-hairline"
              role="radiogroup"
              aria-label="Pilih metode serah-terima"
            >
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'meetup'}
                onClick={() => handleModeSwitch('meetup')}
                className={`py-2 rounded-lg text-[11.5px] font-bold transition-colors ${mode === 'meetup'
                    ? 'bg-forest text-white'
                    : 'text-slate-muted hover:text-obsidian'
                  }`}
              >
                Zona Kampus
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'dropoff'}
                onClick={() => handleModeSwitch('dropoff')}
                className={`py-2 rounded-lg text-[11.5px] font-bold transition-colors ${mode === 'dropoff'
                    ? 'bg-forest text-white'
                    : 'text-slate-muted hover:text-obsidian'
                  }`}
              >
                Titip Drop-Point
              </button>
            </div>

            <div>
              <label
                htmlFor="reschedule-zone-select"
                className="block text-[11.5px] font-bold text-obsidian mb-1"
              >
                {mode === 'dropoff'
                  ? 'Loket Drop-Point Kampus'
                  : 'Titik Zona Aman Kampus'}
              </label>
              <select
                id="reschedule-zone-select"
                value={activeLocation}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-semibold text-obsidian focus:outline-none focus:border-forest"
              >
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'meetup' ? (
              <div>
                <label
                  htmlFor="reschedule-slot-select"
                  className="block text-[11.5px] font-bold text-obsidian mb-1"
                >
                  Slot Waktu Alternatif
                </label>
                <select
                  id="reschedule-slot-select"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium text-obsidian focus:outline-none focus:border-forest"
                >
                  {HANDOVER_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="rounded-xl bg-mint/70 px-3.5 py-2.5 text-[11px] font-semibold text-forest leading-relaxed">
                {DROPOFF_TIME_SLOT}. Titipkan buku di loket kampus saat sempat, peminjam tinggal ambil dengan kode PST tanpa perlu janjian tatap muka.
              </div>
            )}
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() =>
                onConfirmReschedule(
                  request.id,
                  buildHandoverSelection(mode, activeLocation, timeSlot)
                )
              }
              className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
            >
              Perbarui Titik &amp; Jadwal
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   10. APPROVE & INITIAL HANDOVER 2-PHOTO SHEET (PUSTAKAWAN)
   ========================================================= */
interface ApproveHandoverSheetProps {
  request: BorrowRequest | null;
  onClose: () => void;
  onConfirmApprove: (
    reqId: number,
    handoverCode: string,
    photos: HandoverPhotoProof
  ) => void;
}

export function ApproveHandoverSheet({
  request,
  onClose,
  onConfirmApprove,
}: ApproveHandoverSheetProps) {
  const [photos, setPhotos] = useState<HandoverPhotoProof>(() =>
    createEmptyHandoverPhotos()
  );
  const [handoverCode, setHandoverCode] = useState('PST-4821');

  useEffect(() => {
    if (request) {
      setPhotos(createEmptyHandoverPhotos());
      const codeNum = 1000 + ((request.id * 173 + 529) % 9000);
      setHandoverCode(request.handoverCode || `PST-${codeNum}`);
    }
  }, [request]);

  const photosReady = areHandoverPhotosComplete(photos);

  return (
    <BottomSheet
      open={Boolean(request)}
      onClose={onClose}
      title="Serah-Terima Awal & Foto Kondisi Buku"
    >
      {request && (
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-forest">
              Aktifkan Pinjaman · Kode PST
            </span>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-0.5">
              {request.bookTitle}
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              Peminjam: {request.borrower} · {request.meetup}
            </p>
          </div>

          <div className="rounded-2xl bg-alabaster border border-hairline px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10.5px] font-semibold text-slate-muted">
                Kode Serah-Terima Aktif
              </div>
              <div className="font-mono text-[20px] font-extrabold tracking-[0.1em] text-forest tabular-nums mt-0.5">
                {handoverCode}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-mint text-forest text-[10.5px] font-bold tabular-nums shrink-0">
              Escrow {formatRupiah(request.deposit)}
            </span>
          </div>

          <QuickPhotoCapture
            title="Bukti 2 Foto Serah-Terima Awal"
            bookTitle={request.bookTitle}
            coverBg={request.coverBg}
            coverAccent={request.coverAccent}
            value={photos}
            onChange={setPhotos}
            testIdPrefix="approve-photo"
          />

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!photosReady}
              onClick={() => onConfirmApprove(request.id, handoverCode, photos)}
              className={`tactile flex-1 py-3 rounded-2xl text-[12px] font-bold ${photosReady
                  ? 'bg-forest hover:bg-forest-hover text-white'
                  : 'bg-obsidian/15 text-slate-muted cursor-not-allowed'
                }`}
            >
              {photosReady
                ? 'Konfirmasi & Aktifkan Pinjaman'
                : 'Unggah 2 Foto untuk Aktifkan'}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/* =========================================================
   11. BORROWER PICKUP HANDOVER 2-PHOTO SHEET (PENDING -> AKTIF)
   ========================================================= */
interface PickupHandoverSheetProps {
  loan: Loan | null;
  onClose: () => void;
  onCopyCode: (code: string) => void;
  onUpdateCheckIn: (loanId: number, status: CheckInStatus) => void;
  onConfirmPickup: (
    loanId: number,
    photos: HandoverPhotoProof,
    locationProof?: LocationVerificationProof
  ) => void;
}

export function PickupHandoverSheet({
  loan,
  onClose,
  onCopyCode,
  onUpdateCheckIn,
  onConfirmPickup,
}: PickupHandoverSheetProps) {
  const [photos, setPhotos] = useState<HandoverPhotoProof>(() =>
    createEmptyHandoverPhotos()
  );
  const [locationProof, setLocationProof] =
    useState<LocationVerificationProof | null>(null);

  useEffect(() => {
    if (loan) {
      setPhotos(createEmptyHandoverPhotos());
      setLocationProof(loan.pickupLocationProof ?? null);
    }
  }, [loan]);

  const currentStatus: CheckInStatus = loan?.checkInStatus ?? 'scheduled';
  const photosReady = areHandoverPhotosComplete(photos);
  const locationReady = Boolean(locationProof);
  const canConfirmPickup = photosReady && locationReady;

  return (
    <BottomSheet
      open={Boolean(loan)}
      onClose={onClose}
      title="Serah-Terima Ambil & Verifikasi Lokasi"
    >
      {loan && (
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-bold text-forest">
              Serah-Terima Awal · Kode PST
            </span>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-0.5">
              {loan.title}
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              Pustakawan: {loan.owner} ·{' '}
              <strong className="text-obsidian">{loan.pickup}</strong>
            </p>
          </div>

          <div className="rounded-2xl bg-alabaster border border-hairline px-4 py-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10.5px] font-semibold text-slate-muted">
                  Kode Verifikasi Ambil
                </div>
                <div className="font-mono text-[22px] font-extrabold tracking-[0.1em] text-forest tabular-nums mt-0.5">
                  {loan.handoverCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCopyCode(loan.handoverCode)}
                aria-label={`Salin kode ambil ${loan.handoverCode}`}
                className="tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface border border-hairline text-[11px] font-bold text-obsidian hover:border-forest"
              >
                <Copy className="w-3.5 h-3.5 text-forest" />
                <span>Salin</span>
              </button>
            </div>

            <div className="pt-2.5 border-t border-hairline/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-muted mb-1.5">
                Kehadiran 1-Tap (Tanpa Chat)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'otw', label: 'OTW ±10 mnt' },
                    { id: 'arrived', label: 'Di Lokasi' },
                    { id: 'dropped_off', label: 'Drop-Point' },
                  ] as const
                ).map((btn) => {
                  const active = currentStatus === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateCheckIn(loan.id, btn.id)}
                      className={`tactile py-2 px-1.5 rounded-xl border text-[10.5px] font-bold whitespace-nowrap ${
                        active
                          ? 'bg-forest border-forest text-white'
                          : 'bg-surface border-hairline text-obsidian hover:border-forest/50'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <MeetupProximityCard
            locationLabel={loan.pickup}
            counterpartLabel={loan.owner}
            value={locationProof}
            onChange={(proof) => {
              setLocationProof(proof);
              if (currentStatus !== 'dropped_off') {
                onUpdateCheckIn(loan.id, 'arrived');
              }
            }}
            onSwitchToDropPoint={() => onUpdateCheckIn(loan.id, 'dropped_off')}
            testIdPrefix="pickup-proximity"
          />

          <QuickPhotoCapture
            title="Bukti 2 Foto Kondisi Awal"
            bookTitle={loan.title}
            coverBg={loan.coverBg}
            coverAccent={loan.coverAccent}
            value={photos}
            onChange={setPhotos}
            testIdPrefix="pickup-photo"
          />

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Nanti
            </button>
            <button
              type="button"
              disabled={!canConfirmPickup}
              onClick={() =>
                onConfirmPickup(loan.id, photos, locationProof ?? undefined)
              }
              className={`tactile flex-1 py-3 rounded-2xl text-[12px] font-bold ${
                canConfirmPickup
                  ? 'bg-forest hover:bg-forest-hover text-white'
                  : 'bg-obsidian/15 text-slate-muted cursor-not-allowed'
              }`}
            >
              {!locationReady
                ? 'Cek Lokasi Temu Terlebih Dahulu'
                : !photosReady
                ? 'Unggah 2 Foto untuk Aktif'
                : 'Konfirmasi & Mulai Masa Baca'}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

