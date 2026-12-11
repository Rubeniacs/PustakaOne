import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { PhilosophersDoodleBackground } from '../PhilosophersDoodleBackground';
import {
  ESCROW_EXPLAINER_STEPS,
  getEscrowProgressPercent,
  getNextEscrowStep,
  getPrevEscrowStep,
  isLastEscrowStep,
  type EscrowExplainerAnimationKind,
} from '../../utils/escrowExplainer';

interface EscrowExplainerScreenProps {
  userName: string;
  onComplete: () => void;
  onRunWithLoading: (
    message: string,
    action: () => void,
    quoteIndex?: number
  ) => void;
}

/** Step 1: Neutral Escrow Vault holding deposit safely between Mahasiswa (Almet Kuning) & Pustakawan */
function VaultHoldAnimationScene() {
  return (
    <div
      data-testid="escrow-anim-vault-hold"
      className="relative w-full h-[232px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="relative w-[294px] h-[206px] flex items-center justify-center">
        {/* Soft pulsing vault aura */}
        <motion.div
          animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.45, 0.85, 0.45] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-40 h-40 rounded-full bg-radial from-mint/80 via-forest/10 to-transparent"
        />

        {/* Connection dashed rail */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 294 206"
          fill="none"
        >
          <path
            d="M66 96 L112 96"
            stroke="#CA8A04"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path
            d="M182 96 L228 96"
            stroke="#143D2F"
            strokeOpacity="0.32"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        </svg>

        {/* Left: Peminjam (Animasi Mahasiswa Ber-Almet Kuning) */}
        <motion.div
          data-testid="escrow-mahasiswa-almet"
          animate={{ y: [0, -3.5, 0] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-0 top-[46px] w-[82px] rounded-2xl bg-surface border border-[#EAB308]/35 shadow-[var(--shadow-card)] py-2 px-1.5 flex flex-col items-center text-center"
        >
          <div className="w-12 h-12 rounded-full bg-[#FEF9C3]/85 border border-[#EAB308]/40 flex items-end justify-center overflow-hidden mb-1">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              {/* Yellow University Almamater Blazer (Almet Kuning) */}
              <path
                d="M6 48 C7 37.5 14.5 33.5 24 33.5 C33.5 33.5 41 37.5 42 48 Z"
                fill="#EAB308"
              />
              {/* Almet Blazer Lapels & Collar Fold */}
              <path
                d="M17.5 34 L24 43.5 L30.5 34 L27.5 33 L24 39.5 L20.5 33 Z"
                fill="#CA8A04"
              />
              {/* Crisp White Inner Shirt */}
              <path d="M20.5 33.5 L24 41.5 L27.5 33.5 Z" fill="#FFFFFF" />
              {/* Campus Tie / Center Accent */}
              <path d="M23.1 35.8 L24 41.2 L24.9 35.8 Z" fill="#143D2F" />
              {/* Left-Chest Small Campus Emblem Pin */}
              <circle cx="31.2" cy="40.5" r="2.1" fill="#143D2F" />
              <circle cx="31.2" cy="40.5" r="1.1" fill="#FEF08A" />
              {/* Neck */}
              <rect x="21.2" y="28.5" width="5.6" height="6" rx="2.5" fill="#EAC19E" />
              {/* Animated Head Group (gentle nod) */}
              <motion.g
                style={{ transformOrigin: '24px 28.5px' }}
                animate={{ rotate: [-3.5, 3.5, -3.5] }}
                transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
              >
                {/* Ears */}
                <circle cx="14.8" cy="21.5" r="2.1" fill="#E2B28B" />
                <circle cx="33.2" cy="21.5" r="2.1" fill="#E2B28B" />
                {/* Face */}
                <ellipse cx="24" cy="20.8" rx="9" ry="9.8" fill="#F3CCA9" />
                {/* Neat Campus Student Hair */}
                <path
                  d="M14.4 18.8 C14 11.2 19.6 7.8 25.4 8.2 C31.4 8.8 34.2 13.2 33.6 18.8 C31.8 15.2 29.2 13.8 25.8 14 C21.8 14.3 17.6 14.9 14.4 18.8 Z"
                  fill="#1F2421"
                />
                <path
                  d="M18.2 11 C21.2 9.4 26 9.6 29.4 12"
                  stroke="#3E4540"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                />
                {/* Blinking Eyes */}
                <motion.g
                  style={{ transformOrigin: '24px 21.2px' }}
                  animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
                  transition={{
                    duration: 3.5,
                    repeat: Infinity,
                    times: [0, 0.82, 0.87, 0.92, 1],
                  }}
                >
                  <circle cx="20.6" cy="21.2" r="1.2" fill="#141413" />
                  <circle cx="27.4" cy="21.2" r="1.2" fill="#141413" />
                </motion.g>
                {/* Eyebrows */}
                <path
                  d="M18.7 18.4 Q20.6 17.6 22.3 18.4"
                  stroke="#1F2421"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
                <path
                  d="M25.7 18.4 Q27.4 17.6 29.3 18.4"
                  stroke="#1F2421"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
                {/* Warm Smile */}
                <path
                  d="M21.2 25.2 Q24 27.6 26.8 25.2"
                  stroke="#8C4A32"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
              </motion.g>
            </svg>
          </div>
          <span className="text-[9.5px] font-bold text-obsidian leading-tight">
            Mahasiswa
          </span>
          <span className="text-[8.5px] text-slate-muted">Almet · Titip</span>
        </motion.div>

        {/* Right: Pustakawan (Animasi Pustakawan Berkacamata & Lanyard) */}
        <motion.div
          data-testid="escrow-pustakawan-avatar"
          animate={{ y: [0, 3.5, 0] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          className="absolute right-0 top-[46px] w-[82px] rounded-2xl bg-surface border border-forest/20 shadow-[var(--shadow-card)] py-2 px-1.5 flex flex-col items-center text-center"
        >
          <div className="w-12 h-12 rounded-full bg-forest-soft border border-forest/20 flex items-end justify-center overflow-hidden mb-1">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              {/* Librarian Hair Bun at Top-Back */}
              <circle cx="24" cy="8.2" r="4.8" fill="#241D1B" />
              <path
                d="M20.5 7.5 Q24 5.5 27.5 7.5"
                stroke="#C2542D"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {/* Back Hair Framing */}
              <path
                d="M14 21 C13.5 12.5 18 9 24 9 C30 9 34.5 12.5 34 21 L34.6 31 C31.5 33 16.5 33 13.4 31 Z"
                fill="#241D1B"
              />
              {/* Deep Forest Librarian Cardigan */}
              <path
                d="M6.5 48 C7.5 37.5 14.5 33.8 24 33.8 C33.5 33.8 40.5 37.5 41.5 48 Z"
                fill="#143D2F"
              />
              {/* Cream Blouse Collar */}
              <path d="M18.8 33.8 L24 41.5 L29.2 33.8 Z" fill="#F7F6F2" />
              {/* Librarian Lanyard Strap & Mini ID Card */}
              <path
                d="M20.2 34 L24 42.5 L27.8 34"
                stroke="#C2542D"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="21.6" y="42.2" width="4.8" height="4.2" rx="1" fill="#FFFFFF" stroke="#C2542D" strokeWidth="0.9" />
              <line x1="22.8" y1="44.2" x2="25.2" y2="44.2" stroke="#143D2F" strokeWidth="0.9" strokeLinecap="round" />
              {/* Neck */}
              <rect x="21.5" y="28.8" width="5" height="5.8" rx="2.5" fill="#F2C8A5" />
              {/* Animated Head Group (gentle attentive nod) */}
              <motion.g
                style={{ transformOrigin: '24px 28.8px' }}
                animate={{ rotate: [3.2, -3.2, 3.2] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                {/* Face */}
                <ellipse cx="24" cy="21" rx="8.7" ry="9.5" fill="#F7D2B3" />
                {/* Subtle Cheek Warmth */}
                <ellipse cx="18.4" cy="24" rx="1.6" ry="0.9" fill="#E85D35" fillOpacity="0.2" />
                <ellipse cx="29.6" cy="24" rx="1.6" ry="0.9" fill="#E85D35" fillOpacity="0.2" />
                {/* Neat Side-Parted Librarian Bangs */}
                <path
                  d="M15 18.6 C15.4 11.8 19.8 9.2 24.8 9.4 C30 9.6 33.1 13 33 18.8 C30.4 15.2 27.4 14 23.6 14.2 C19.6 14.4 17.2 16 15 18.6 Z"
                  fill="#241D1B"
                />
                {/* Classic Round Librarian Spectacles */}
                <circle
                  cx="20.4"
                  cy="21.4"
                  r="3.2"
                  stroke="#143D2F"
                  strokeWidth="1.15"
                  fill="#FFFFFF"
                  fillOpacity="0.4"
                />
                <circle
                  cx="27.6"
                  cy="21.4"
                  r="3.2"
                  stroke="#143D2F"
                  strokeWidth="1.15"
                  fill="#FFFFFF"
                  fillOpacity="0.4"
                />
                <line x1="23.6" y1="21.4" x2="24.4" y2="21.4" stroke="#143D2F" strokeWidth="1.05" />
                {/* Blinking Eyes */}
                <motion.g
                  style={{ transformOrigin: '24px 21.4px' }}
                  animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
                  transition={{
                    duration: 3.8,
                    repeat: Infinity,
                    delay: 0.8,
                    times: [0, 0.84, 0.89, 0.94, 1],
                  }}
                >
                  <circle cx="20.4" cy="21.4" r="1.1" fill="#141413" />
                  <circle cx="27.6" cy="21.4" r="1.1" fill="#141413" />
                </motion.g>
                {/* Welcoming Smile */}
                <path
                  d="M21.4 25.7 Q24 28 26.6 25.7"
                  stroke="#9C4A33"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
              </motion.g>
            </svg>
          </div>
          <span className="text-[9.5px] font-bold text-obsidian leading-tight">
            Pustakawan
          </span>
          <span className="text-[8.5px] text-slate-muted">Kurasi · Aman</span>
        </motion.div>

        {/* Gliding Deposit Coin entering Vault */}
        <motion.div
          animate={{
            x: [-88, -32, 0, 0, -88],
            y: [-28, -38, -22, -22, -28],
            scale: [0.85, 1.05, 0.7, 0.7, 0.85],
            opacity: [0, 1, 1, 0, 0],
          }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            times: [0, 0.32, 0.62, 0.85, 1],
            ease: 'easeInOut',
          }}
          className="absolute z-20 px-2 py-0.5 rounded-full bg-terracotta text-white text-[9px] font-extrabold font-mono shadow-sm whitespace-nowrap"
        >
          Rp 50rb
        </motion.div>

        {/* Center: Deep Forest Neutral Escrow Vault */}
        <motion.div
          animate={{ scale: [0.98, 1.03, 0.98] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 w-[96px] h-[108px] rounded-[22px] bg-forest text-white shadow-[var(--shadow-card)] p-2.5 flex flex-col items-center justify-between border border-white/15"
        >
          <div className="w-full flex items-center justify-between text-[8px] font-bold text-mint/90">
            <span>ESCROW</span>
            <motion.span
              animate={{ rotate: [0, -8, 8, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 0.8 }}
            >
              <Lock className="w-3 h-3 text-mint" />
            </motion.span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-white/12 border border-white/15 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-mint" />
          </div>
          <div className="text-[9px] font-bold text-center leading-tight">
            Brankas Netral
          </div>
        </motion.div>

        {/* Bottom Caption Pill */}
        <motion.div
          animate={{ opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 2.4, repeat: Infinity }}
          className="absolute bottom-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-mint border border-forest/15 text-[10.5px] font-bold text-forest whitespace-nowrap"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-escrow" />
          <span>100% Milikmu · Bukan Biaya Sewa</span>
        </motion.div>
      </div>
    </div>
  );
}

/** Step 2: QRIS Scan -> Automatic Escrow Lock Flow */
function QrisLockAnimationScene() {
  return (
    <div
      data-testid="escrow-anim-qris-lock"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="relative w-[274px] h-[196px] flex items-center justify-between px-2">
        {/* Left: QRIS Scan Card */}
        <div className="relative w-[112px] h-[132px] rounded-[20px] bg-surface border border-hairline shadow-[var(--shadow-card)] p-3 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between text-[9px] font-extrabold text-obsidian">
            <span>QRIS</span>
            <span className="font-mono text-terracotta">+50rb</span>
          </div>
          <div className="relative w-16 h-16 rounded-xl bg-alabaster border border-hairline flex items-center justify-center overflow-hidden">
            <QrCode className="w-11 h-11 text-obsidian/85" strokeWidth={1.6} />
            <motion.div
              animate={{ y: [-24, 24, -24] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-x-1 h-[2.5px] rounded-full bg-terracotta shadow-[0_0_8px_rgba(194,84,45,0.8)]"
            />
          </div>
          <span className="text-[9px] font-semibold text-slate-muted">
            Top-Up Instan
          </span>
        </div>

        {/* Center animated transfer dots */}
        <div className="flex items-center gap-1.5">
          {[0, 0.25, 0.5].map((delay, idx) => (
            <motion.span
              key={idx}
              animate={{ scale: [0.6, 1.25, 0.6], opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.3, delay, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-forest"
            />
          ))}
        </div>

        {/* Right: Escrow Lock Card */}
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-[116px] h-[132px] rounded-[20px] bg-forest text-white shadow-[var(--shadow-card)] p-3 flex flex-col justify-between overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-mint/90">DOMPET</span>
            <motion.div
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-5 h-5 rounded-full bg-mint text-forest flex items-center justify-center"
            >
              <Lock className="w-3 h-3" />
            </motion.div>
          </div>
          <div>
            <div className="text-[9px] text-white/70">Terkunci Aman</div>
            <div className="font-mono text-[14px] font-extrabold tabular-nums mt-0.5">
              Rp 50.000
            </div>
          </div>
          <div className="w-full py-1 px-2 rounded-lg bg-white/12 text-[8.5px] font-bold text-mint text-center">
            Siap Dipinjamkan
          </div>
        </motion.div>

        {/* Bottom reassurance badge */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-0 px-3 py-1 rounded-full bg-surface border border-hairline shadow-[var(--shadow-card)] text-[10px] font-semibold text-obsidian whitespace-nowrap">
          Ditolak / Batal? <strong className="text-forest">Otomatis Cair</strong>
        </div>
      </div>
    </div>
  );
}

/** Step 3: Transparent Deadline & Escrow Split Bar Animation */
function DeadlineSplitAnimationScene() {
  return (
    <div
      data-testid="escrow-anim-deadline-split"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="w-[266px] rounded-[22px] bg-surface border border-hairline shadow-[var(--shadow-card)] p-4 space-y-3">
        {/* Top Row: Rule Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-obsidian whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-forest shrink-0" />
            <span>Simulasi Tenggat</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-crimson-soft text-crimson text-[9.5px] font-extrabold tabular-nums whitespace-nowrap shrink-0">
            -Rp 15.000/hr
          </span>
        </div>

        {/* Scenario A: On Time */}
        <div className="rounded-xl bg-alabaster border border-hairline p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
            <span className="text-forest inline-flex items-center gap-1 whitespace-nowrap">
              <CheckCircle2 className="w-3 h-3 text-emerald-escrow shrink-0" />
              <span>Tepat Waktu</span>
            </span>
            <span className="text-emerald-escrow tabular-nums whitespace-nowrap">
              Cair Rp 50.000
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface border border-hairline overflow-hidden">
            <motion.div
              animate={{ scaleX: [0.85, 1, 0.85] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full bg-forest rounded-full"
            />
          </div>
        </div>

        {/* Scenario B: Late +2 Days Animated Split Bar */}
        <div className="rounded-xl bg-crimson-soft/55 border border-crimson/20 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold tabular-nums">
            <span className="text-crimson whitespace-nowrap">Telat +2 Hari</span>
            <span className="text-crimson whitespace-nowrap">Potong -Rp 30.000</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface border border-crimson/20 overflow-hidden flex gap-0.5">
            <motion.div
              animate={{ width: ['100%', '40%', '40%', '100%'] }}
              transition={{
                duration: 4.2,
                repeat: Infinity,
                times: [0, 0.35, 0.78, 1],
                ease: 'easeInOut',
              }}
              className="h-full bg-forest rounded-l-full"
            />
            <motion.div
              animate={{ width: ['0%', '60%', '60%', '0%'] }}
              transition={{
                duration: 4.2,
                repeat: Infinity,
                times: [0, 0.35, 0.78, 1],
                ease: 'easeInOut',
              }}
              className="h-full bg-crimson rounded-r-full"
            />
          </div>
          <div className="flex items-center justify-between text-[9.5px] font-semibold tabular-nums">
            <span className="text-forest">Sisa Cair: Rp 20.000</span>
            <span className="text-slate-muted">Otomatis &amp; Terbuka</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Step 4: PST Code Verification -> 100% Instant Refund Animation */
function PstRefundAnimationScene() {
  return (
    <div
      data-testid="escrow-anim-pst-refund"
      className="relative w-full h-[228px] flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="relative w-[262px] flex flex-col items-center gap-3">
        {/* Boarding-Pass Mini Ticket */}
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="w-full rounded-[20px] bg-surface border border-hairline shadow-[var(--shadow-card)] overflow-hidden"
        >
          <div className="px-4 py-3 flex items-center justify-between bg-alabaster border-b border-hairline">
            <div>
              <div className="text-[9px] font-semibold text-slate-muted">
                Kode Serah-Terima
              </div>
              <div className="font-mono text-[18px] font-extrabold tracking-[0.12em] text-forest tabular-nums">
                PST-7391
              </div>
            </div>
            <motion.div
              animate={{ scale: [0.9, 1.14, 1], rotate: [0, 8, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-9 h-9 rounded-full bg-forest text-white flex items-center justify-center shadow-sm"
            >
              <Check className="w-5 h-5 stroke-[2.6]" />
            </motion.div>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between text-[10.5px]">
            <span className="text-slate-muted font-medium">Kondisi Buku Utuh</span>
            <span className="font-bold text-emerald-escrow">Terverifikasi ✓</span>
          </div>
        </motion.div>

        {/* Animated Refund Release Badge */}
        <motion.div
          animate={{ y: [4, -2, 4], scale: [0.97, 1.03, 0.97] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="w-full rounded-2xl bg-forest text-white px-4 py-3 shadow-[var(--shadow-card)] flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-mint/20 text-mint flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="text-[10px] text-white/75">Saldo Aktif Kamu</div>
              <div className="text-[12px] font-bold">Deposit Cair Utuh</div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-mint text-forest font-mono text-[11px] font-extrabold tabular-nums whitespace-nowrap shrink-0">
            +Rp 50.000
          </span>
        </motion.div>
      </div>
    </div>
  );
}

function EscrowAnimationStage({ kind }: { kind: EscrowExplainerAnimationKind }) {
  switch (kind) {
    case 'vault_hold':
      return <VaultHoldAnimationScene />;
    case 'qris_lock':
      return <QrisLockAnimationScene />;
    case 'deadline_split':
      return <DeadlineSplitAnimationScene />;
    case 'pst_refund':
      return <PstRefundAnimationScene />;
  }
}

export function EscrowExplainerScreen({
  userName,
  onComplete,
  onRunWithLoading,
}: EscrowExplainerScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const step = ESCROW_EXPLAINER_STEPS[stepIndex];
  const isLast = isLastEscrowStep(stepIndex);
  const progressPct = getEscrowProgressPercent(stepIndex);
  const firstName = userName.trim().split(/\s+/)[0] || 'Teman';

  const goToStep = (nextIndex: number) => {
    if (nextIndex === stepIndex) return;
    setDirection(nextIndex > stepIndex ? 1 : -1);
    setStepIndex(nextIndex);
  };

  const handleNext = () => {
    if (!isLast) {
      goToStep(getNextEscrowStep(stepIndex));
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      goToStep(getPrevEscrowStep(stepIndex));
    }
  };

  const handleFinish = () => {
    onRunWithLoading(
      `Menyiapkan beranda & dompet escrow ${firstName}...`,
      () => onComplete(),
      stepIndex
    );
  };

  return (
    <div
      data-testid="escrow-explainer-screen"
      className="relative flex-1 flex flex-col overflow-hidden bg-alabaster"
    >
      {/* Unified Subtle Editorial Doodle Backdrop */}
      <PhilosophersDoodleBackground />

      {/* Top Row: Personalized Welcome Tag + Skip */}
      <div className="relative z-10 px-5 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-mint/85 border border-forest/15 text-[10.5px] font-bold text-forest truncate">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Halo {firstName} · Pahami Escrow</span>
        </span>
        <button
          type="button"
          onClick={handleFinish}
          className="tactile px-3 py-1 rounded-full bg-surface/85 border border-hairline text-[11.5px] font-semibold text-slate-muted hover:text-obsidian hover:border-forest shrink-0"
        >
          Lewati
        </button>
      </div>

      {/* Top Subtle 4-Step Progress Bar */}
      <div className="relative z-10 px-5 pb-1 shrink-0">
        <div
          className="h-1 w-full rounded-full bg-obsidian/10 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-label="Progres panduan escrow"
        >
          <motion.div
            className="h-full bg-forest rounded-full"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          />
        </div>
      </div>

      {/* Animated Escrow Illustration Stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: direction * 28, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction * -28, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            <EscrowAnimationStage kind={step.animationKind} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Editorial Copy & Navigation Card */}
      <div className="relative z-10 bg-surface rounded-t-[28px] border-t border-hairline shadow-[var(--shadow-sheet)] px-5 pt-4 pb-5 flex flex-col justify-between shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
            className="space-y-2.5 min-h-[164px]"
          >
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-terracotta tracking-tight">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{step.badge}</span>
            </div>

            <h1 className="font-serif text-[20px] font-bold text-obsidian leading-snug tracking-tight text-balance">
              {step.title}
            </h1>

            <p className="text-[12.5px] text-slate-muted leading-relaxed">
              {step.description}
            </p>

            <div className="mt-1 rounded-2xl bg-alabaster border border-hairline px-3 py-2 flex items-start gap-2 text-[11px] font-semibold text-forest leading-snug">
              <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" />
              <span>{step.highlight}</span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Interactive 4-Dot Stepper */}
        <div
          className="flex items-center justify-center gap-2 my-4"
          role="tablist"
          aria-label="Langkah Panduan Escrow"
        >
          {ESCROW_EXPLAINER_STEPS.map((item, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Panduan Escrow ${item.stepNumber}: ${item.title}`}
                onClick={() => goToStep(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-7 bg-forest'
                    : idx < stepIndex
                    ? 'w-2 bg-forest/45 hover:bg-forest/70'
                    : 'w-2 bg-obsidian/15 hover:bg-obsidian/30'
                }`}
              />
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Langkah panduan sebelumnya"
              className="tactile h-12 px-4 rounded-2xl bg-alabaster border border-hairline text-[13px] font-bold text-obsidian hover:border-forest inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          )}
          {!isLast ? (
            <button
              type="button"
              onClick={handleNext}
              className="tactile flex-1 h-12 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[var(--shadow-card)]"
            >
              <span>Lanjut</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="tactile flex-1 h-12 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-[var(--shadow-card)] whitespace-nowrap"
            >
              <span>Paham, Masuk App</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
