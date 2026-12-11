import { useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LifeBuoy,
  Lock,
  LogOut,
  Pencil,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { LedgerItem, ProfileSubTab, UserProfile } from '../../types/pustaka';
import type { ReputationSummary } from '../../utils/communityRules';
import { formatRupiah } from '../../utils/escrow';
import { maskPayoutAccount } from '../../utils/hostUpgrade';

interface HelpGuideTopic {
  id: string;
  title: string;
  summary: string;
  body: string;
  icon: typeof BookOpen;
}

const HELP_GUIDE_TOPICS: readonly HelpGuideTopic[] = [
  {
    id: 'borrow',
    title: 'Cara Pinjam Buku Gratis (Rp 0)',
    summary: 'Pilih buku, kunci escrow, ambil di zona kampus',
    body: 'Cari buku di Beranda, pilih jadwal temu kampus atau titip Drop-Point, lalu kunci deposit escrow QRIS. Biaya pinjam Rp 0 gratis — deposit kembali 100% utuh saat buku dikembalikan tepat waktu.',
    icon: BookOpen,
  },
  {
    id: 'escrow',
    title: 'Deposit Escrow & Denda 80/20',
    summary: 'Jaminan aman & pembagian kompensasi adil',
    body: 'Deposit hanya dikunci sementara sebagai jaminan. Jika melewati tenggat, denda Rp 15.000/hari dibagi 80% (Rp 12.000) ke Pustakawan sebagai kompensasi risiko dan 20% (Rp 3.000) ke kas server & QRIS.',
    icon: ShieldCheck,
  },
  {
    id: 'handover',
    title: 'Kode PST-XXXX & 2 Foto Kondisi',
    summary: 'Serah-terima 5 detik tanpa debat kondisi',
    body: 'Saat mengambil maupun mengembalikan buku, masukkan kode tiket PST-XXXX dan unggah 2 foto cepat (Sampul Depan + Sisi Halaman) agar kondisi fisik buku tercatat jelas bagi kedua pihak.',
    icon: Camera,
  },
  {
    id: 'reputation',
    title: 'Reputasi Give-to-Get & Kuota',
    summary: 'Cara buka buku langka & pinjam 2 buku',
    body: 'Mahasiswa Baru dapat meminjam 1 buku standar terlebih dahulu. Setelah 1x mengembalikan tepat waktu atau mendaftarkan minimal 1 buku pribadi, akses buku langka/impor dan kuota 2 buku sekaligus langsung terbuka.',
    icon: Award,
  },
  {
    id: 'host',
    title: 'Aktivasi Pustakawan & Mediasi',
    summary: 'Syarat pinjamkan buku & bantuan sengketa',
    body: 'Pindah ke peran Pustakawan dan lengkapi 3 syarat khusus (foto KTM fisik, buku pertama + 2 foto bukti, serta rekening pencairan 80%). Jika terjadi kerusakan atau kendala serah-terima, ajukan mediasi melalui tombol Bantuan Admin.',
    icon: Sparkles,
  },
];

interface ProfilTabProps {
  profile: UserProfile;
  reputation: ReputationSummary;
  isHostVerified: boolean;
  hostUpgradeCompletedCount: number;
  balance: number;
  locked: number;
  subTab: ProfileSubTab;
  ledger: LedgerItem[];
  onSubTabChange: (tab: ProfileSubTab) => void;
  onOpenQris: (amount: number) => void;
  onOpenAddBook: () => void;
  onOpenHostUpgrade: () => void;
  onOpenEscrowGuide: () => void;
  onContactHelp: () => void;
  onOpenEditProfile: () => void;
  onLogout: () => void;
}

export function ProfilTab({
  profile,
  reputation,
  isHostVerified,
  hostUpgradeCompletedCount,
  balance,
  locked,
  subTab,
  ledger,
  onSubTabChange,
  onOpenQris,
  onOpenAddBook,
  onOpenHostUpgrade,
  onOpenEscrowGuide,
  onContactHelp,
  onOpenEditProfile,
  onLogout,
}: ProfilTabProps) {
  const [openHelpId, setOpenHelpId] = useState<string | null>('borrow');

  return (
    <div className="space-y-5">
      {/* Editorial Profile Header */}
      <div className="pt-1 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-14 h-14 rounded-full bg-[#EAE6DD] text-forest font-serif text-[20px] font-semibold flex items-center justify-center shrink-0">
            {profile.initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-obsidian leading-tight tracking-tight truncate">
              {profile.fullName}
            </h2>
            <p className="text-[12px] text-slate-muted mt-0.5 truncate">
              {profile.jurusan} · {profile.angkatan}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 text-forest">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Mahasiswa Unsri</span>
              </span>
              {isHostVerified && (
                <span
                  data-testid="profile-host-verified-badge"
                  className="inline-flex items-center gap-1 text-terracotta"
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>Pustakawan Terverifikasi</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenEditProfile}
          aria-label="Edit identitas profil"
          className="tactile w-10 h-10 rounded-xl bg-surface border border-hairline flex items-center justify-center text-obsidian hover:border-forest hover:text-forest shrink-0"
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>

      {/* Solid Deep Forest Deposit & QRIS Wallet Card (Moved from Beranda) */}
      <div
        data-testid="profile-deposit-card"
        className="rounded-2xl bg-forest text-white p-4 shadow-[var(--shadow-card)] relative overflow-hidden"
      >
        <div
          className="absolute -right-10 -top-10 w-36 h-36 rounded-full border border-white/10 pointer-events-none"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80 tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Deposit Tersedia</span>
            </div>
            <div
              data-testid="profile-balance"
              className="text-[24px] font-bold tracking-tight tabular-nums mt-1 leading-tight"
            >
              {formatRupiah(balance)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenQris(50000)}
            className="tactile inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white text-[12px] font-semibold shadow-sm shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Isi QRIS</span>
          </button>
        </div>

        <div className="mt-3.5 pt-3 border-t border-white/15 flex items-center justify-between text-[11.5px]">
          <div className="flex items-center gap-1.5 text-white/80">
            <Lock className="w-3.5 h-3.5 text-white/75 shrink-0" />
            <span>Deposit Terkunci</span>
          </div>
          <span
            data-testid="profile-locked"
            className="font-semibold tabular-nums text-white"
          >
            {formatRupiah(locked)}
          </span>
        </div>
      </div>

      {/* Internal Segmented Tab Control */}
      <div
        className="relative grid grid-cols-2 p-1 rounded-full bg-obsidian/[0.05] border border-hairline"
        role="tablist"
        aria-label="Menu Profil"
      >
        <div
          className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-[var(--shadow-card)] transition-transform duration-300"
          style={{ transform: subTab === 'mutasi' ? 'translateX(100%)' : 'translateX(0%)' }}
          aria-hidden="true"
        />
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'identitas'}
          onClick={() => onSubTabChange('identitas')}
          className={`relative z-10 py-2 text-[12px] text-center transition-colors whitespace-nowrap ${
            subTab === 'identitas'
              ? 'font-bold text-obsidian'
              : 'font-semibold text-slate-muted'
          }`}
        >
          Identitas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'mutasi'}
          onClick={() => onSubTabChange('mutasi')}
          className={`relative z-10 py-2 text-[12px] text-center transition-colors whitespace-nowrap ${
            subTab === 'mutasi'
              ? 'font-bold text-obsidian'
              : 'font-semibold text-slate-muted'
          }`}
        >
          Mutasi Deposit
        </button>
      </div>

      {/* Pane 1 — Identitas Pustakawan */}
      {subTab === 'identitas' && (
        <div className="space-y-3">
          {/* DANA Plus-style Upgrade Teaser Banner when user is not yet Host Verified */}
          {!isHostVerified && (
            <button
              type="button"
              data-testid="profile-upgrade-teaser"
              onClick={onOpenHostUpgrade}
              className="tactile w-full rounded-[18px] bg-gradient-to-r from-[#143D2F] to-[#1D5441] text-white p-3.5 flex items-center justify-between gap-3 text-left shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold leading-tight">
                    Aktivasi Pustakawan Plus
                  </div>
                  <div className="text-[10.5px] text-white/80 mt-0.5 truncate tabular-nums">
                    {hostUpgradeCompletedCount}/3 syarat selesai · Pinjamkan buku &amp; buka akses
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-200 shrink-0 whitespace-nowrap">
                <span>Lanjut</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}

          {/* Give-to-Get Reputation & Tiered Access Card */}
          <div
            data-testid="give-to-get-card"
            className="rounded-[18px] bg-surface border border-hairline p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    reputation.tier === 'baru'
                      ? 'bg-terracotta-soft text-terracotta'
                      : 'bg-mint text-forest'
                  }`}
                >
                  <Award className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-semibold text-slate-muted">
                    Reputasi Give-to-Get
                  </div>
                  <div className="text-[13.5px] font-bold text-obsidian leading-tight">
                    {reputation.label}
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold whitespace-nowrap shrink-0 mt-0.5 ${
                  reputation.canBorrowRare
                    ? 'bg-mint text-forest'
                    : 'bg-terracotta-soft text-terracotta'
                }`}
              >
                {reputation.canBorrowRare ? 'Langka Terbuka' : 'Standar Saja'}
              </span>
            </div>

            <p className="text-[11px] text-slate-muted leading-relaxed">
              {reputation.subtitle}
            </p>

            <div className="grid grid-cols-3 rounded-xl bg-alabaster border border-hairline divide-x divide-hairline text-center py-2 tabular-nums">
              <div className="px-1">
                <div className="text-[10px] text-slate-muted">Kuota Pinjam</div>
                <div className="text-[12px] font-bold text-obsidian mt-0.5">
                  {reputation.activeLoansCount}/{reputation.maxConcurrentLoans} Buku
                </div>
              </div>
              <div className="px-1">
                <div className="text-[10px] text-slate-muted">Tepat Waktu</div>
                <div className="text-[12px] font-bold text-forest mt-0.5">
                  {reputation.onTimeReturns}x
                </div>
              </div>
              <div className="px-1">
                <div className="text-[10px] text-slate-muted">Buku Dibagi</div>
                <div className="text-[12px] font-bold text-obsidian mt-0.5">
                  {reputation.contributedBooks} Buku
                </div>
              </div>
            </div>

            {reputation.tier === 'baru' && (
              <button
                type="button"
                onClick={onOpenAddBook}
                className="tactile w-full py-2 rounded-xl bg-forest hover:bg-forest-hover text-white text-[11.5px] font-bold"
              >
                + Daftarkan 1 Buku Pribadi untuk Buka Akses
              </button>
            )}
          </div>

          <div className="rounded-[18px] bg-surface border border-hairline divide-y divide-hairline overflow-hidden">
            <div className="px-4 py-3.5">
              <div className="text-[11px] font-semibold text-slate-muted">Nama Lengkap</div>
              <div className="text-[13px] font-semibold text-obsidian mt-0.5">
                {profile.fullName}
              </div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-[11px] font-semibold text-slate-muted">Jurusan</div>
              <div className="text-[13px] font-semibold text-obsidian mt-0.5">
                {profile.jurusan}
              </div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-[11px] font-semibold text-slate-muted">Alamat</div>
              <div className="text-[13px] font-semibold text-obsidian mt-0.5">
                {profile.address}
              </div>
            </div>
            <div className="px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-muted">
                  Email Kampus Unsri
                </span>
                {profile.verifiedCampus && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-escrow">
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Terverifikasi</span>
                  </span>
                )}
              </div>
              <div className="text-[13px] font-semibold text-obsidian mt-0.5 break-all">
                {profile.campusEmail}
              </div>
            </div>
            <div className="px-4 py-3.5">
              <div className="text-[11px] font-semibold text-slate-muted">Email Asli</div>
              <div className="text-[13px] font-semibold text-obsidian mt-0.5 break-all">
                {profile.personalEmail}
              </div>
            </div>
            {profile.payoutInfo && (
              <div
                data-testid="profile-payout-info"
                className="px-4 py-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-muted">
                    Rekening Pencairan 80%
                  </span>
                  <span className="text-[10.5px] font-semibold text-forest">
                    {profile.payoutInfo.defaultMeetup}
                  </span>
                </div>
                <div className="text-[13px] font-semibold text-obsidian mt-0.5 tabular-nums">
                  {profile.payoutInfo.provider} ·{' '}
                  {maskPayoutAccount(profile.payoutInfo.accountNumber)}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenEditProfile}
            className="tactile w-full py-2.5 rounded-xl border border-hairline bg-surface hover:border-forest text-[12px] font-bold text-obsidian"
          >
            Perbarui Data Identitas Pustakawan
          </button>

          {/* Pusat Bantuan & Panduan Aplikasi */}
          <div
            data-testid="in-app-help-center"
            className="rounded-[18px] bg-surface border border-hairline overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-hairline flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-obsidian">
                <HelpCircle className="w-3.5 h-3.5 text-forest shrink-0" />
                <span>Pusat Bantuan &amp; Panduan</span>
              </div>
              <span className="text-[10.5px] font-medium text-slate-muted">
                Cara Pakai &amp; FAQ
              </span>
            </div>

            <div className="divide-y divide-hairline">
              {HELP_GUIDE_TOPICS.map((topic) => {
                const Icon = topic.icon;
                const isOpen = openHelpId === topic.id;
                return (
                  <div key={topic.id}>
                    <button
                      type="button"
                      data-testid={`help-topic-${topic.id}`}
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenHelpId((prev) => (prev === topic.id ? null : topic.id))
                      }
                      className={`tactile w-full px-4 py-3 flex items-center justify-between gap-2.5 text-left transition-colors ${
                        isOpen ? 'bg-forest-soft/45' : 'hover:bg-alabaster'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isOpen
                              ? 'bg-forest text-white'
                              : 'bg-alabaster border border-hairline text-forest'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-obsidian leading-tight">
                            {topic.title}
                          </div>
                          <div className="text-[10.5px] text-slate-muted mt-0.5 truncate">
                            {topic.summary}
                          </div>
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-muted shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-forest' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div
                        data-testid={`help-answer-${topic.id}`}
                        className="px-4 pb-3.5 pt-1 bg-forest-soft/25 text-[11.5px] text-obsidian/85 leading-relaxed"
                      >
                        {topic.body}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick Interactive Help Actions */}
            <div className="p-3 bg-alabaster/75 border-t border-hairline grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="help-open-escrow-guide"
                onClick={onOpenEscrowGuide}
                className="tactile py-2 px-2.5 rounded-xl bg-forest hover:bg-forest-hover text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Panduan Escrow</span>
              </button>
              <button
                type="button"
                data-testid="help-contact-admin"
                onClick={onContactHelp}
                className="tactile py-2 px-2.5 rounded-xl bg-surface border border-hairline hover:border-forest text-obsidian text-[11px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-terracotta shrink-0" />
                <span>Bantuan Admin</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="tactile w-full py-2.5 rounded-xl border border-hairline bg-alabaster hover:border-crimson hover:text-crimson text-[12px] font-bold text-slate-muted inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar ke Layar Login</span>
          </button>
        </div>
      )}

      {/* Pane 2 — Mutasi Deposit */}
      {subTab === 'mutasi' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[12px] font-semibold text-slate-muted">
              Riwayat Transaksi
            </span>
            <button
              type="button"
              onClick={() => onOpenQris(50000)}
              className="tactile inline-flex items-center gap-1 text-[12px] font-bold text-forest hover:text-forest-hover"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Isi QRIS</span>
            </button>
          </div>
          <div
            data-testid="ledger-list"
            className="rounded-[18px] bg-surface border border-hairline divide-y divide-hairline overflow-hidden"
          >
            {ledger.map((item) => {
              const amountColor =
                item.kind === 'in'
                  ? 'text-emerald-escrow'
                  : item.kind === 'penalty'
                  ? 'text-crimson'
                  : 'text-obsidian';
              const prefix = item.amount > 0 ? '+' : '';
              return (
                <div
                  key={item.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-obsidian truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-muted mt-0.5">{item.time}</div>
                  </div>
                  <div
                    className={`text-[13px] font-bold tabular-nums shrink-0 ${amountColor}`}
                  >
                    {prefix}
                    {formatRupiah(item.amount)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
