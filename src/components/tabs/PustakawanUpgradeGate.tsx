import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  BookPlus,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Upload,
  Wallet,
} from 'lucide-react';
import { BOOK_CATEGORIES } from '../../data/seedData';
import type { BookCategory, UserProfile } from '../../types/pustaka';
import { formatRupiah } from '../../utils/escrow';
import { CAMPUS_SAFE_ZONES } from '../../utils/handover';
import {
  evaluateHostUpgradeProgress,
  HOST_PAYOUT_PROVIDERS,
  maskPayoutAccount,
  validateFirstBookStep,
  validateKtmStep,
  validatePayoutPactStep,
  type HostUpgradeDraft,
  type HostUpgradeStepKey,
} from '../../utils/hostUpgrade';
import { QuickPhotoCapture } from '../sheets/QuickPhotoCapture';
import { captureNativePhoto } from '../../services/native/cameraService';
import { verifyPhotoObject } from '../../services/native/objectDetectionService';
import { isNativePlatform } from '../../services/native/platform';

interface PustakawanUpgradeGateProps {
  profile: UserProfile;
  draft: HostUpgradeDraft;
  onChangeDraft: (next: HostUpgradeDraft) => void;
  onCompleteActivation: (draft: HostUpgradeDraft) => void;
  onBackToBorrower: () => void;
}

type GateView = 'overview' | HostUpgradeStepKey;

function getCurrentWibLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

const BOOK_FORM_CATEGORIES = BOOK_CATEGORIES.filter(
  (c): c is Exclude<BookCategory, 'Semua'> => c !== 'Semua'
);

export function PustakawanUpgradeGate({
  profile,
  draft,
  onChangeDraft,
  onCompleteActivation,
  onBackToBorrower,
}: PustakawanUpgradeGateProps) {
  const [view, setView] = useState<GateView>('overview');
  const [stepError, setStepError] = useState<string | null>(null);
  const [verifyingKtm, setVerifyingKtm] = useState(false);
  const ktmFileInputRef = useRef<HTMLInputElement>(null);

  const progress = evaluateHostUpgradeProgress(draft);
  const campusNim = profile.campusEmail.split('@')[0] || '09021282429001';
  const meetupOptions = CAMPUS_SAFE_ZONES.includes(draft.defaultMeetup)
    ? [...CAMPUS_SAFE_ZONES]
    : [draft.defaultMeetup, ...CAMPUS_SAFE_ZONES];

  const openStep = (step: HostUpgradeStepKey) => {
    setStepError(null);
    setView(step);
  };

  const handleBackToOverview = () => {
    setStepError(null);
    setView('overview');
  };

  const verifyAndAcceptKtm = async (
    dataUrl: string,
    source: 'camera' | 'upload'
  ) => {
    setVerifyingKtm(true);
    setStepError(null);
    try {
      const verdict = await verifyPhotoObject(dataUrl, 'ktm', {
        expectedUserName: profile.fullName,
      });
      if (!verdict.valid) {
        setStepError(verdict.reason);
        return;
      }
      onChangeDraft({
        ...draft,
        ktmPhoto: {
          previewUrl: dataUrl,
          capturedAt: getCurrentWibLabel(),
          source,
          detectedLabel: verdict.badgeLabel,
          verifiedConfidence: verdict.confidence,
        },
      });
    } catch {
      setStepError(
        'Gagal memverifikasi objek KTM. Pastikan seluruh kartu KTM terlihat jelas lalu foto ulang.'
      );
    } finally {
      setVerifyingKtm(false);
    }
  };

  const handleInstantKtmCapture = async () => {
    setStepError(null);
    if (isNativePlatform()) {
      setVerifyingKtm(true);
      try {
        const nativePhoto = await captureNativePhoto('camera');
        if (!nativePhoto?.previewUrl) {
          setVerifyingKtm(false);
          return;
        }
        await verifyAndAcceptKtm(nativePhoto.previewUrl, 'camera');
      } catch {
        setVerifyingKtm(false);
        ktmFileInputRef.current?.click();
      }
      return;
    }
    // Web browser: trigger real file/camera input instead of dummy blank KTM
    ktmFileInputRef.current?.click();
  };

  const handleKtmGalleryPick = async () => {
    setStepError(null);
    if (isNativePlatform()) {
      setVerifyingKtm(true);
      try {
        const nativePhoto = await captureNativePhoto('gallery');
        if (!nativePhoto?.previewUrl) {
          setVerifyingKtm(false);
          return;
        }
        await verifyAndAcceptKtm(nativePhoto.previewUrl, 'upload');
      } catch {
        setVerifyingKtm(false);
        ktmFileInputRef.current?.click();
      }
      return;
    }
    ktmFileInputRef.current?.click();
  };

  const handleKtmFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      void verifyAndAcceptKtm(result, 'upload');
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSaveKtm = () => {
    const err = validateKtmStep(draft);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setView('overview');
  };

  const handleSaveFirstBook = () => {
    const err = validateFirstBookStep(draft);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setView('overview');
  };

  const handleSavePayoutPact = () => {
    const err = validatePayoutPactStep(draft);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setView('overview');
  };

  const handlePrimaryCta = () => {
    if (progress.isReadyToActivate) {
      onCompleteActivation(draft);
      return;
    }
    if (progress.nextIncompleteStep) {
      openStep(progress.nextIncompleteStep);
    }
  };

  // =========================================================================
  // SUB-VIEW 1: PHYSICAL KTM VERIFICATION
  // =========================================================================
  if (view === 'ktm') {
    const ktm = draft.ktmPhoto;
    return (
      <div data-testid="upgrade-view-ktm" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToOverview}
            className="tactile inline-flex items-center gap-1.5 text-[12px] font-bold text-forest hover:text-forest-hover"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Daftar Syarat</span>
          </button>
          <span className="text-[11px] font-bold text-slate-muted tabular-nums">
            Langkah 1 dari 3
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="font-serif text-[20px] font-bold text-obsidian leading-tight">
            Foto KTM Fisik Unsri
          </h2>
          <p className="text-[12px] text-slate-muted leading-relaxed">
            Nama, jurusan, dan email kampus diambil otomatis dari akunmu. Cukup foto fisik KTM untuk mencegah akun fiktif.
          </p>
        </div>

        <div className="rounded-[20px] bg-surface border border-hairline p-4 space-y-3.5 shadow-[var(--shadow-card)]">
          <input
            ref={ktmFileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            aria-label="Unggah foto KTM fisik"
            onChange={handleKtmFileChange}
          />

          {/* KTM Preview Frame */}
          <div
            className={`relative h-[168px] w-full rounded-2xl overflow-hidden border transition-colors ${ktm
                ? 'border-forest/40 bg-forest'
                : 'border-dashed border-obsidian/25 bg-alabaster flex items-center justify-center'
              }`}
          >
            {verifyingKtm ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-alabaster text-center px-5 space-y-2">
                <Loader2 className="w-7 h-7 text-forest animate-spin" />
                <div className="text-[12px] font-bold text-forest">
                  Mendeteksi KTM &amp; Teks Identitas...
                </div>
                <p className="text-[10.5px] text-slate-muted">
                  Memastikan foto menampilkan kartu KTM asli yang jelas.
                </p>
              </div>
            ) : ktm ? (
              ktm.previewUrl ? (
                <div className="relative w-full h-full">
                  <img
                    src={ktm.previewUrl}
                    alt="Foto KTM Mahasiswa Unsri"
                    className="w-full h-full object-cover"
                  />
                  {ktm.detectedLabel && (
                    <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-forest/90 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow-xs">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      <span>{ktm.detectedLabel}</span>
                    </span>
                  )}
                </div>
              ) : (
                /* Stylized Captured KTM Card Proof */
                <div className="w-full h-full p-4 bg-gradient-to-br from-[#143D2F] via-[#1C4D3B] to-[#0E2B21] text-white flex flex-col justify-between relative">
                  <div
                    className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full border border-white/10 pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[9px] uppercase tracking-[0.12em] text-emerald-200/90 font-semibold">
                        Kartu Tanda Mahasiswa · Unsri
                      </div>
                      <div className="font-serif text-[15px] font-bold text-white mt-0.5 leading-tight">
                        {profile.fullName}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[9.5px] font-bold text-emerald-200 shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      Terdeteksi
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                    <div>
                      <div className="text-white/60 text-[9px]">NIM Kampus</div>
                      <div className="font-mono font-semibold tracking-wide tabular-nums">
                        {campusNim}
                      </div>
                    </div>
                    <div>
                      <div className="text-white/60 text-[9px]">Program Studi</div>
                      <div className="font-semibold truncate">{profile.jurusan}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/15 text-[9.5px] text-white/75 font-mono">
                    <span>{profile.angkatan}</span>
                    <span>KTM CAM · {ktm.capturedAt}</span>
                  </div>
                </div>
              )
            ) : (
              <div className="text-center px-5 space-y-1.5">
                <div className="w-11 h-11 rounded-2xl bg-forest-soft text-forest flex items-center justify-center mx-auto">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="text-[12.5px] font-bold text-obsidian">
                  Arahkan KTM Fisik ke Kamera
                </div>
                <p className="text-[11px] text-slate-muted leading-relaxed">
                  Pastikan nama <strong className="text-obsidian">{profile.fullName}</strong> &amp; NIM terbaca jelas tanpa pantulan.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="ktm-snap-btn"
              disabled={verifyingKtm}
              onClick={() => void handleInstantKtmCapture()}
              className={`tactile py-2.5 px-3 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 ${ktm
                  ? 'bg-mint text-forest'
                  : 'bg-forest hover:bg-forest-hover text-white'
                }`}
            >
              {verifyingKtm ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Camera className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{ktm ? 'Foto Ulang' : 'Ambil Foto KTM'}</span>
            </button>

            <button
              type="button"
              disabled={verifyingKtm}
              onClick={() => void handleKtmGalleryPick()}
              className="tactile py-2.5 px-3 rounded-xl border border-hairline bg-alabaster hover:border-forest text-[12px] font-bold text-obsidian inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Unggah Galeri</span>
            </button>
          </div>

          <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              data-testid="ktm-active-checkbox"
              checked={draft.ktmActiveConfirmed}
              onChange={(e) => {
                setStepError(null);
                onChangeDraft({ ...draft, ktmActiveConfirmed: e.target.checked });
              }}
              className="mt-0.5 w-4 h-4 rounded accent-[#143D2F] shrink-0"
            />
            <span className="text-[11.5px] text-obsidian leading-snug">
              Saya konfirmasi KTM ini asli milik saya &amp; status mahasiswa Unsri masih aktif semester ini.
            </span>
          </label>
        </div>

        {stepError && (
          <div className="rounded-xl bg-crimson-soft border border-crimson/25 px-3.5 py-2.5 text-[11.5px] font-semibold text-crimson">
            {stepError}
          </div>
        )}

        <button
          type="button"
          data-testid="ktm-save-btn"
          onClick={handleSaveKtm}
          className="tactile w-full py-3 rounded-xl bg-forest hover:bg-forest-hover text-white text-[13px] font-bold shadow-[var(--shadow-card)]"
        >
          Simpan Syarat 1/3
        </button>
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW 2: MINIMUM 1 PERSONAL BOOK + 2 PHYSICAL PROOF PHOTOS
  // =========================================================================
  if (view === 'first_book') {
    return (
      <div data-testid="upgrade-view-first_book" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToOverview}
            className="tactile inline-flex items-center gap-1.5 text-[12px] font-bold text-forest hover:text-forest-hover"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Daftar Syarat</span>
          </button>
          <span className="text-[11px] font-bold text-slate-muted tabular-nums">
            Langkah 2 dari 3
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="font-serif text-[20px] font-bold text-obsidian leading-tight">
            Daftarkan Buku Pertama
          </h2>
          <p className="text-[12px] text-slate-muted leading-relaxed">
            Minimal 1 buku fisik pribadi agar katalog hidup sekaligus menaikkan reputasi Give-to-Get ke <strong className="text-obsidian">Pembaca Tepercaya</strong>.
          </p>
        </div>

        <div className="rounded-[20px] bg-surface border border-hairline p-4 space-y-3 shadow-[var(--shadow-card)]">
          <div>
            <label
              htmlFor="upgrade-book-title"
              className="block text-[11px] font-bold text-obsidian mb-1"
            >
              Judul Buku Pribadi
            </label>
            <input
              id="upgrade-book-title"
              data-testid="upgrade-book-title"
              type="text"
              value={draft.bookTitle}
              onChange={(e) => {
                setStepError(null);
                onChangeDraft({ ...draft, bookTitle: e.target.value });
              }}
              placeholder="Contoh: Filosofi Teras"
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12.5px] text-obsidian"
            />
          </div>

          <div>
            <label
              htmlFor="upgrade-book-author"
              className="block text-[11px] font-bold text-obsidian mb-1"
            >
              Penulis
            </label>
            <input
              id="upgrade-book-author"
              data-testid="upgrade-book-author"
              type="text"
              value={draft.bookAuthor}
              onChange={(e) => {
                setStepError(null);
                onChangeDraft({ ...draft, bookAuthor: e.target.value });
              }}
              placeholder="Contoh: Henry Manampiring"
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12.5px] text-obsidian"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="upgrade-book-category"
                className="block text-[11px] font-bold text-obsidian mb-1"
              >
                Kategori
              </label>
              <select
                id="upgrade-book-category"
                value={draft.bookCategory}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    bookCategory: e.target.value as Exclude<BookCategory, 'Semua'>,
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12px] font-semibold text-obsidian"
              >
                {BOOK_FORM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="upgrade-book-deposit"
                className="block text-[11px] font-bold text-obsidian mb-1"
              >
                Deposit Escrow (Rp)
              </label>
              <input
                id="upgrade-book-deposit"
                data-testid="upgrade-book-deposit"
                type="number"
                min={15000}
                step={5000}
                value={draft.bookDeposit || ''}
                onChange={(e) => {
                  setStepError(null);
                  onChangeDraft({
                    ...draft,
                    bookDeposit: Number(e.target.value) || 0,
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12.5px] font-bold tabular-nums text-obsidian"
              />
            </div>
          </div>

          <p className="text-[10.5px] text-slate-muted leading-relaxed">
            Pinjam tetap Rp 0 gratis. Deposit (min Rp 15.000) hanya dikunci sementara sebagai jaminan &amp; kembali 100% ke peminjam saat buku aman.
          </p>

          <QuickPhotoCapture
            title="Bukti Buku Fisik (Di Rak)"
            bookTitle={draft.bookTitle.trim() || 'Buku Pertamamu'}
            coverBg="#143D2F"
            coverAccent="#D4A373"
            value={draft.bookPhotos}
            onChange={(nextPhotos) => {
              setStepError(null);
              onChangeDraft({ ...draft, bookPhotos: nextPhotos });
            }}
            testIdPrefix="upgrade-book-photo"
          />
        </div>

        {stepError && (
          <div className="rounded-xl bg-crimson-soft border border-crimson/25 px-3.5 py-2.5 text-[11.5px] font-semibold text-crimson">
            {stepError}
          </div>
        )}

        <button
          type="button"
          data-testid="first-book-save-btn"
          onClick={handleSaveFirstBook}
          className="tactile w-full py-3 rounded-xl bg-forest hover:bg-forest-hover text-white text-[13px] font-bold shadow-[var(--shadow-card)]"
        >
          Simpan Syarat 2/3
        </button>
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW 3: PAYOUT DESTINATION (80% COMPENSATION) + DEFAULT ZONE + HOST PACT
  // =========================================================================
  if (view === 'payout_pact') {
    return (
      <div data-testid="upgrade-view-payout_pact" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToOverview}
            className="tactile inline-flex items-center gap-1.5 text-[12px] font-bold text-forest hover:text-forest-hover"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Daftar Syarat</span>
          </button>
          <span className="text-[11px] font-bold text-slate-muted tabular-nums">
            Langkah 3 dari 3
          </span>
        </div>

        <div className="space-y-0.5">
          <h2 className="font-serif text-[19px] font-bold text-obsidian leading-tight">
            Pencairan 80% &amp; Pakta Host
          </h2>
          <p className="text-[11.5px] text-slate-muted leading-snug">
            Kompensasi 80% (Rp 12.000/hari) saat peminjam telat cair otomatis ke akun ini.
          </p>
        </div>

        <div className="rounded-[20px] bg-surface border border-hairline p-3.5 space-y-3 shadow-[var(--shadow-card)]">
          {/* Provider Chips */}
          <div>
            <div className="text-[11px] font-bold text-obsidian mb-1.5">
              Tujuan Pencairan Kompensasi
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {HOST_PAYOUT_PROVIDERS.map((provider) => {
                const active = draft.payoutProvider === provider;
                return (
                  <button
                    key={provider}
                    type="button"
                    data-testid={`payout-provider-${provider}`}
                    onClick={() => {
                      setStepError(null);
                      onChangeDraft({ ...draft, payoutProvider: provider });
                    }}
                    className={`tactile py-2 rounded-xl text-[11.5px] font-bold border transition-colors ${active
                        ? 'bg-forest text-white border-forest'
                        : 'bg-alabaster text-obsidian border-hairline hover:border-forest/40'
                      }`}
                  >
                    {provider}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payout Account Input */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="upgrade-payout-account"
                className="text-[11px] font-bold text-obsidian"
              >
                {draft.payoutProvider === 'Bank'
                  ? 'Nomor Rekening Bank'
                  : `Nomor ${draft.payoutProvider}`}
              </label>
              <span className="text-[10px] font-semibold text-forest truncate">
                a.n. {profile.fullName}
              </span>
            </div>
            <input
              id="upgrade-payout-account"
              data-testid="upgrade-payout-account"
              type="tel"
              inputMode="numeric"
              value={draft.payoutAccount}
              onChange={(e) => {
                setStepError(null);
                onChangeDraft({ ...draft, payoutAccount: e.target.value });
              }}
              placeholder={
                draft.payoutProvider === 'Bank'
                  ? 'Masukkan 10–16 digit rekening'
                  : '0812xxxxxxxx'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[13px] font-semibold tabular-nums text-obsidian"
            />
          </div>

          {/* Default Campus Meetup Zone */}
          <div className="pt-1 border-t border-hairline space-y-2.5">
            <div>
              <label
                htmlFor="upgrade-default-meetup"
                className="flex items-center gap-1.5 text-[11px] font-bold text-obsidian mb-1"
              >
                <MapPin className="w-3.5 h-3.5 text-forest shrink-0" />
                <span>Zona Serah-Terima Utama Kampus</span>
              </label>
              <select
                id="upgrade-default-meetup"
                data-testid="upgrade-default-meetup"
                value={draft.defaultMeetup}
                onChange={(e) =>
                  onChangeDraft({ ...draft, defaultMeetup: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-alabaster border border-hairline focus:border-forest focus:bg-surface outline-none text-[12px] font-semibold text-obsidian"
              >
                {meetupOptions.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer rounded-xl bg-alabaster border border-hairline px-3 py-2.5">
              <input
                type="checkbox"
                checked={draft.allowDropPoint}
                onChange={(e) =>
                  onChangeDraft({ ...draft, allowDropPoint: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 rounded accent-[#143D2F] shrink-0"
              />
              <span className="text-[11px] text-obsidian leading-snug">
                <strong>Izinkan Titip Drop-Point Kampus</strong> — peminjam bisa ambil/pulangkan lewat loket kampus saat jadwal bentrok tanpa perlu chat.
              </span>
            </label>
          </div>

          {/* Host-Only Commitments (does NOT repeat Sign Up borrower escrow pledge) */}
          <div className="pt-1 border-t border-hairline space-y-2">
            <div className="text-[11px] font-bold text-obsidian">
              Pakta Khusus Pustakawan
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                data-testid="upgrade-pact-owned"
                checked={draft.pactOwnedBook}
                onChange={(e) => {
                  setStepError(null);
                  onChangeDraft({ ...draft, pactOwnedBook: e.target.checked });
                }}
                className="mt-0.5 w-4 h-4 rounded accent-[#143D2F] shrink-0"
              />
              <span className="text-[11.5px] text-obsidian leading-snug">
                Buku yang saya bagikan adalah milik pribadi dalam kondisi utuh &amp; layak baca.
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                data-testid="upgrade-pact-fast"
                checked={draft.pactFastResponse}
                onChange={(e) => {
                  setStepError(null);
                  onChangeDraft({ ...draft, pactFastResponse: e.target.checked });
                }}
                className="mt-0.5 w-4 h-4 rounded accent-[#143D2F] shrink-0"
              />
              <span className="text-[11.5px] text-obsidian leading-snug">
                Saya siap merespons permintaan maks. 1×24 jam &amp; mengambil 2 foto kondisi saat serah-terima kode PST-XXXX.
              </span>
            </label>
          </div>
        </div>

        {stepError && (
          <div className="rounded-xl bg-crimson-soft border border-crimson/25 px-3.5 py-2.5 text-[11.5px] font-semibold text-crimson">
            {stepError}
          </div>
        )}

        <button
          type="button"
          data-testid="payout-pact-save-btn"
          onClick={handleSavePayoutPact}
          className="tactile w-full py-3 rounded-xl bg-forest hover:bg-forest-hover text-white text-[13px] font-bold shadow-[var(--shadow-card)]"
        >
          Simpan Syarat 3/3
        </button>
      </div>
    );
  }

  // =========================================================================
  // MAIN OVERVIEW: DANA PLUS-STYLE UPGRADE CHECKLIST HUB
  // =========================================================================
  const steps: Array<{
    key: HostUpgradeStepKey;
    number: number;
    title: string;
    subtitle: string;
    done: boolean;
    icon: typeof CreditCard;
  }> = [
      {
        key: 'ktm',
        number: 1,
        title: 'Foto KTM Fisik Unsri',
        subtitle: progress.ktmDone && draft.ktmPhoto
          ? `Terverifikasi · KTM aktif (${draft.ktmPhoto.capturedAt})`
          : 'Bukti mahasiswa aktif · 1 foto (±5 dtk)',
        done: progress.ktmDone,
        icon: CreditCard,
      },
      {
        key: 'first_book',
        number: 2,
        title: 'Buku Pertama (2 Foto)',
        subtitle: progress.firstBookDone
          ? `${draft.bookTitle.trim()} · Escrow ${formatRupiah(draft.bookDeposit)}`
          : 'Min. 1 buku pribadi & bukti fisik di rak',
        done: progress.firstBookDone,
        icon: BookPlus,
      },
      {
        key: 'payout_pact',
        number: 3,
        title: 'Rekening 80% & Pakta',
        subtitle: progress.payoutPactDone
          ? `${draft.payoutProvider} ${maskPayoutAccount(draft.payoutAccount)} · ${draft.defaultMeetup}`
          : 'Pencairan denda, zona kampus & pakta',
        done: progress.payoutPactDone,
        icon: Wallet,
      },
    ];

  return (
    <div data-testid="pustakawan-upgrade-gate" className="space-y-3">
      {/* Hero DANA Plus-Style Upgrade Card */}
      <div className="rounded-[20px] bg-forest text-white p-3.5 shadow-[var(--shadow-card)] relative overflow-hidden">
        <div
          className="absolute -right-10 -top-10 w-32 h-32 rounded-full border border-white/10 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-emerald-200">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>Pustakawan Plus · Aktivasi 1x</span>
          </div>

          <div>
            <h2 className="font-serif text-[19px] font-bold leading-tight tracking-tight">
              Aktifkan Ruang Pustakawan
            </h2>
            <p className="text-[11px] text-white/80 leading-snug mt-0.5">
              Pinjamkan bukumu dengan jaminan escrow penuh. Tanpa isi ulang data akun awal — cukup 3 syarat khusus.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <div className="rounded-xl bg-white/10 px-2 py-1.5">
              <div className="text-[10.5px] font-bold text-white">Escrow 100%</div>
              <div className="text-[9px] text-white/75 leading-tight">
                Jaminan QRIS
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-2 py-1.5">
              <div className="text-[10.5px] font-bold text-emerald-200">80% Denda</div>
              <div className="text-[9px] text-white/75 leading-tight">
                Rp 12rb/hr telat
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-2 py-1.5">
              <div className="text-[10.5px] font-bold text-white">Tier Naik</div>
              <div className="text-[9px] text-white/75 leading-tight">
                Buka buku langka
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Already Verified Sign-Up Data Strip (Zero Repetition Guarantee) */}
      <div
        data-testid="upgrade-verified-identity-strip"
        className="rounded-2xl bg-mint/70 border border-forest/20 px-3 py-2 flex items-center gap-2.5"
      >
        <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-forest leading-tight">
            Identitas &amp; Email Unsri sudah terverifikasi
          </div>
          <div className="text-[10px] text-forest/80 truncate">
            {profile.fullName} · {profile.jurusan} · Tidak perlu isi ulang
          </div>
        </div>
      </div>

      {/* Progress Tracker + 3 Checklist Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <span
            data-testid="upgrade-progress-label"
            className="text-[11.5px] font-bold text-obsidian tabular-nums"
          >
            Syarat Aktivasi ({progress.completedCount}/{progress.totalSteps})
          </span>
          <span className="text-[11px] font-extrabold text-forest tabular-nums">
            {progress.percent}%
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-obsidian/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-forest transition-all duration-300"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <div className="space-y-1.5 pt-0.5">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <button
                key={step.key}
                type="button"
                data-testid={`upgrade-step-${step.key}`}
                onClick={() => openStep(step.key)}
                className={`tactile w-full rounded-[16px] bg-surface border px-3 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors ${step.done
                    ? 'border-forest/35'
                    : 'border-hairline hover:border-forest/45'
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${step.done
                        ? 'bg-mint text-forest'
                        : 'bg-alabaster text-obsidian border border-hairline'
                      }`}
                  >
                    {step.done ? (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold text-obsidian leading-tight">
                      {step.number}. {step.title}
                    </div>
                    <div className="text-[10.5px] text-slate-muted mt-0.5 truncate">
                      {step.subtitle}
                    </div>
                  </div>
                </div>

                {step.done ? (
                  <span className="px-2 py-0.5 rounded-full bg-mint text-forest text-[10px] font-extrabold shrink-0 whitespace-nowrap">
                    Selesai
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-terracotta shrink-0 whitespace-nowrap">
                    <span>Lengkapi</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Activation / Next Step CTA */}
      <div className="space-y-1 pt-0.5">
        <button
          type="button"
          data-testid="upgrade-primary-cta"
          onClick={handlePrimaryCta}
          className={`tactile w-full py-3 px-4 rounded-2xl text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[var(--shadow-card)] ${progress.isReadyToActivate
              ? 'bg-forest hover:bg-forest-hover'
              : 'bg-terracotta hover:bg-terracotta-hover'
            }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {progress.isReadyToActivate
              ? 'Aktifkan Ruang Pustakawan Sekarang'
              : `Lanjutkan Aktivasi (${progress.completedCount}/${progress.totalSteps})`}
          </span>
        </button>

        <button
          type="button"
          onClick={onBackToBorrower}
          className="tactile w-full py-1.5 text-[11px] font-semibold text-slate-muted hover:text-obsidian text-center"
        >
          Nanti saja, kembali ke Mode Peminjam
        </button>
      </div>
    </div>
  );
}
