import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Library,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  PHILOSOPHERS_100,
  type PhilosopherEra,
} from '../../data/philosophers100';
import type { UserProfile, UserRole } from '../../types/pustaka';
import {
  getPasswordStrength,
  validateLoginInput,
  validateOtpCode,
  validateSignUpStep1,
  validateSignUpStep2,
} from '../../utils/auth';
import { computeInitials, formatCountdown } from '../../utils/escrow';
import { ApolloEmblem } from '../ApolloEmblem';
import { PhilosophersDoodleBackground } from '../PhilosophersDoodleBackground';
import { BottomSheet } from '../sheets/BottomSheet';
import {
  requestPasswordReset,
  signInWithCampusEmail,
  signUpCampusAccount,
  verifyCampusOtp,
} from '../../services/authService';
import { isSupabaseConfigured } from '../../services/supabaseClient';

interface AuthScreenProps {
  defaultProfile: UserProfile;
  initialMode?: 'login' | 'signup';
  onAuthenticated: (payload: {
    userId?: string;
    role: UserRole;
    profile: UserProfile;
    isNewUser: boolean;
  }) => void;
  onRunWithLoading: (
    message: string,
    action: () => void,
    quoteIndex?: number
  ) => void;
  onShowSnackbar: (message: string) => void;
}

export function AuthScreen({
  defaultProfile,
  initialMode = 'login',
  onAuthenticated,
  onRunWithLoading,
  onShowSnackbar,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [stepLoading, setStepLoading] = useState(false);

  // Login State (blank when connected to live Supabase Auth so users enter real credentials)
  const [loginEmail, setLoginEmail] = useState(
    isSupabaseConfigured() ? '' : defaultProfile.campusEmail
  );
  const [loginPassword, setLoginPassword] = useState(
    isSupabaseConfigured() ? '' : 'Pustaka!24'
  );
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sign Up 3-Step Wizard State
  const [signUpStep, setSignUpStep] = useState<1 | 2 | 3>(1);
  const [chosenRole, setChosenRole] = useState<UserRole>('pustakawan');
  const [campusEmail, setCampusEmail] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPw, setShowSignUpPw] = useState(false);
  const [fullName, setFullName] = useState('');
  const [jurusan, setJurusan] = useState('Sistem Informasi');
  const [angkatan, setAngkatan] = useState('Angkatan 2024');
  const [address, setAddress] = useState('');
  const [otpCode, setOtpCode] = useState(isSupabaseConfigured() ? '' : '123456');
  const [otpDeliveryMode, setOtpDeliveryMode] = useState<'email' | 'instant_web'>('email');
  const [instantOtpHint, setInstantOtpHint] = useState<string | null>(null);
  const [otpSentTo, setOtpSentTo] = useState('');
  const [acceptedPledge, setAcceptedPledge] = useState(true);
  const [otpSeconds, setOtpSeconds] = useState(119);
  const [signUpError, setSignUpError] = useState<string | null>(null);

  // Auxiliary Bottom Sheets (Forgot Password + 100 Philosophers Index)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [rosterOpen, setRosterOpen] = useState(false);
  const [rosterEra, setRosterEra] = useState<'Semua' | PhilosopherEra>('Semua');
  const [rosterQuery, setRosterQuery] = useState('');

  useEffect(() => {
    if (mode !== 'signup' || signUpStep !== 3) return;
    setOtpSeconds(119);
    const id = window.setInterval(() => {
      setOtpSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, signUpStep]);

  const pulseStepTransition = (nextAction: () => void) => {
    setStepLoading(true);
    window.setTimeout(() => {
      nextAction();
      setStepLoading(false);
    }, 220);
  };

  const handleModeSwitch = (nextMode: 'login' | 'signup') => {
    if (nextMode === mode) return;
    setLoginError(null);
    setSignUpError(null);
    pulseStepTransition(() => {
      setMode(nextMode);
      if (nextMode === 'signup') setSignUpStep(1);
    });
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateLoginInput({ email: loginEmail, password: loginPassword });
    if (err) {
      setLoginError(err);
      return;
    }
    setLoginError(null);
    setStepLoading(true);
    try {
      const result = await signInWithCampusEmail(
        loginEmail,
        loginPassword,
        defaultProfile
      );
      if (result.error || !result.data) {
        setLoginError(result.error || 'Gagal masuk ke akun.');
        return;
      }
      const session = result.data;
      onRunWithLoading(
        'Memeriksa akun & sinkronisasi dompet QRIS...',
        () => {
          onAuthenticated({
            userId: session.userId,
            role: session.role,
            profile: session.profile,
            isNewUser: false,
          });
        },
        0
      );
    } finally {
      setStepLoading(false);
    }
  };

  const handleSignUpNextStep1 = (e: FormEvent) => {
    e.preventDefault();
    const err = validateSignUpStep1({
      campusEmail,
      personalEmail,
      password: signUpPassword,
    });
    if (err) {
      setSignUpError(err);
      return;
    }
    setSignUpError(null);
    pulseStepTransition(() => setSignUpStep(2));
  };

  const handleSignUpNextStep2 = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateSignUpStep2({ fullName, jurusan, angkatan, address });
    if (err) {
      setSignUpError(err);
      return;
    }
    setSignUpError(null);
    setStepLoading(true);
    try {
      const signUpRes = await signUpCampusAccount({
        campusEmail,
        personalEmail,
        password: signUpPassword,
        fullName,
        jurusan,
        angkatan,
        address,
      });
      if (signUpRes.error) {
        setSignUpError(signUpRes.error);
        return;
      }
      setOtpDeliveryMode(signUpRes.deliveryMode || 'instant_web');
      setInstantOtpHint(signUpRes.instantOtp || null);
      setOtpSentTo(signUpRes.sentTo || campusEmail.trim());
      if (signUpRes.instantOtp) {
        setOtpCode(signUpRes.instantOtp);
      } else {
        setOtpCode('');
      }
      onRunWithLoading(
        `Menyiapkan kode OTP untuk ${campusEmail.trim()}...`,
        () => {
          setSignUpStep(3);
          onShowSnackbar(
            signUpRes.deliveryMode === 'email'
              ? `Kode OTP 6 digit terkirim ke ${signUpRes.sentTo || campusEmail.trim()}.`
              : `Kode verifikasi 6 digit siap digunakan (${signUpRes.instantOtp}).`
          );
        },
        1
      );
    } finally {
      setStepLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setSignUpError(null);
    setStepLoading(true);
    try {
      const res = await signUpCampusAccount({
        campusEmail,
        personalEmail,
        password: signUpPassword,
        fullName,
        jurusan,
        angkatan,
        address,
      });
      if (res.error) {
        setSignUpError(res.error);
        return;
      }
      setOtpDeliveryMode(res.deliveryMode || 'instant_web');
      setInstantOtpHint(res.instantOtp || null);
      setOtpSentTo(res.sentTo || campusEmail.trim());
      setOtpSeconds(119);
      if (res.instantOtp) {
        setOtpCode(res.instantOtp);
      }
      onShowSnackbar(
        res.deliveryMode === 'email'
          ? `Kode OTP baru dikirim ke ${res.sentTo || campusEmail.trim()}.`
          : `Kode OTP baru siap digunakan: ${res.instantOtp}`
      );
    } finally {
      setStepLoading(false);
    }
  };

  const handleSignUpVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateOtpCode(otpCode, acceptedPledge);
    if (err) {
      setSignUpError(err);
      return;
    }
    setSignUpError(null);
    setStepLoading(true);
    try {
      const cleanName = fullName.trim();
      const nextProfile: UserProfile = {
        fullName: cleanName,
        initials: computeInitials(cleanName),
        jurusan: jurusan.trim(),
        angkatan: angkatan.trim() || 'Angkatan 2024',
        address: address.trim(),
        campusEmail: campusEmail.trim().toLowerCase(),
        personalEmail: personalEmail.trim().toLowerCase(),
        verifiedCampus: true,
        hostVerified: false,
      };
      const verifyRes = await verifyCampusOtp({
        campusEmail,
        otpCode,
        chosenRole,
        profile: nextProfile,
      });
      if (verifyRes.error || !verifyRes.data) {
        setSignUpError(verifyRes.error || 'Verifikasi OTP gagal.');
        return;
      }
      const session = verifyRes.data;
      onRunWithLoading(
        'Memverifikasi identitas & menyiapkan dompet escrow...',
        () => {
          onAuthenticated({
            userId: session.userId,
            role: session.role,
            isNewUser: true,
            profile: session.profile,
          });
        },
        2
      );
    } finally {
      setStepLoading(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      onShowSnackbar('Masukkan alamat email yang valid.');
      return;
    }
    setForgotOpen(false);
    const res = await requestPasswordReset(forgotEmail);
    onRunWithLoading('Mengirim tautan atur ulang sandi...', () => {
      onShowSnackbar(
        res.ok
          ? `Tautan pemulihan dikirim ke ${forgotEmail.trim()}.`
          : res.error || 'Gagal mengirim tautan pemulihan.'
      );
      setForgotEmail('');
    });
  };

  const pwStrength = getPasswordStrength(signUpPassword);
  const filteredRoster = PHILOSOPHERS_100.filter((p) => {
    const matchEra = rosterEra === 'Semua' || p.era === rosterEra;
    const q = rosterQuery.trim().toLowerCase();
    const matchQ =
      !q || p.name.toLowerCase().includes(q) || p.cue.toLowerCase().includes(q);
    return matchEra && matchQ;
  });

  return (
    <div
      data-testid="auth-screen"
      className="relative flex-1 flex flex-col overflow-hidden"
    >
      {/* Full-Bleed 100 Philosophers Editorial Doodle Wallpaper */}
      <PhilosophersDoodleBackground />

      {/* Top Subtle Hero Window Over the Doodle Background */}
      <div className="relative z-10 px-5 pt-4 pb-4 flex flex-col items-center text-center shrink-0">
        <div className="w-full flex items-center justify-between mb-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-alabaster/90 backdrop-blur-[2px] border border-hairline/70 text-[10.5px] font-semibold text-forest">
            Komunitas Buku Kampus
          </span>
          <button
            type="button"
            onClick={() => setRosterOpen(true)}
            className="tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface/90 border border-hairline text-[10.5px] font-bold text-forest shadow-[var(--shadow-card)] hover:border-forest"
          >
            <BookOpen className="w-3 h-3 shrink-0" />
            <span>100 Filsuf Russell</span>
          </button>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-surface/95 border border-hairline shadow-[var(--shadow-card)] flex items-center justify-center mb-3">
          <ApolloEmblem className="w-12 h-12" />
        </div>

        <h1 className="font-serif text-[22px] font-bold text-obsidian leading-tight tracking-tight">
          PustakaOne
        </h1>
        <p className="text-[12px] text-slate-muted mt-1 max-w-[270px] leading-relaxed">
          Pinjam &amp; bagikan buku fisik antar mahasiswa dengan proteksi deposit
          escrow QRIS.
        </p>
      </div>

      {/* Elevated Rounded-Top Auth Card */}
      <div className="relative z-10 flex-1 bg-surface rounded-t-[28px] border-t border-hairline shadow-[var(--shadow-sheet)] flex flex-col overflow-hidden">
        {/* Step / Mode Loading Bar */}
        {stepLoading && (
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[2.5px] bg-forest/15 overflow-hidden z-20"
          >
            <div className="h-full w-full bg-forest animate-splash-bar" />
          </div>
        )}

        <div className="flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-6 space-y-4">
          {/* Segmented Mode Switcher: Masuk | Daftar */}
          <div
            className="grid grid-cols-2 p-1 rounded-full bg-alabaster border border-hairline"
            role="tablist"
            aria-label="Mode Autentikasi"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => handleModeSwitch('login')}
              className={`py-2 text-[12px] text-center rounded-full whitespace-nowrap transition-none ${mode === 'login'
                  ? 'bg-surface font-bold text-forest shadow-[var(--shadow-card)]'
                  : 'font-semibold text-slate-muted hover:text-obsidian'
                }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => handleModeSwitch('signup')}
              className={`py-2 text-[12px] text-center rounded-full whitespace-nowrap transition-none ${mode === 'signup'
                  ? 'bg-surface font-bold text-forest shadow-[var(--shadow-card)]'
                  : 'font-semibold text-slate-muted hover:text-obsidian'
                }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* ================= MODE A: LOGIN ================= */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-3.5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[11.5px] font-bold text-obsidian mb-1"
                >
                  Email Kampus Unsri / Email Asli
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nim@student.unsri.ac.id"
                  className="w-full h-11 px-3.5 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium text-obsidian placeholder:text-slate-muted/70 focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/15"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="login-password"
                    className="text-[11.5px] font-bold text-obsidian"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-[11px] font-semibold text-forest hover:underline"
                  >
                    Lupa sandi?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showLoginPw ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-alabaster border border-hairline text-[13px] font-medium text-obsidian placeholder:text-slate-muted/70 focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((v) => !v)}
                    aria-label={
                      showLoginPw ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-muted hover:text-obsidian"
                  >
                    {showLoginPw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11.5px] font-semibold text-crimson"
                >
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="tactile w-full h-12 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[13px] font-bold shadow-sm flex items-center justify-center gap-2"
              >
                <span>Masuk ke PustakaOne</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="rounded-xl bg-alabaster border border-hairline p-3 flex items-start gap-2.5 text-[11px] text-slate-muted leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                <span>
                  Satu akun terverifikasi dapat digunakan sebagai{' '}
                  <strong className="text-obsidian font-semibold">Peminjam</strong>{' '}
                  maupun{' '}
                  <strong className="text-obsidian font-semibold">Pustakawan</strong>{' '}
                  dengan saldo escrow QRIS yang sama.
                </span>
              </div>
            </form>
          )}

          {/* ================= MODE B: SIGN UP (3-STEP WIZARD) ================= */}
          {mode === 'signup' && (
            <div className="space-y-3.5">
              {/* 3-Step Compact Progress Indicator */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-forest tabular-nums">
                    Langkah {signUpStep} dari 3
                  </span>
                  <span className="font-medium text-slate-muted">
                    {signUpStep === 1
                      ? 'Peran & Akun'
                      : signUpStep === 2
                        ? 'Identitas Pustakawan'
                        : 'Verifikasi Kampus'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-full transition-colors ${signUpStep >= idx ? 'bg-forest' : 'bg-hairline'
                        }`}
                    />
                  ))}
                </div>
              </div>

              {/* STEP 1: Role + Dual Email (Unsri + Personal) + Password */}
              {signUpStep === 1 && (
                <form
                  onSubmit={handleSignUpNextStep1}
                  noValidate
                  className="space-y-3"
                >
                  <div>
                    <span className="block text-[11.5px] font-bold text-obsidian mb-1.5">
                      Peran Awal Kamu
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: 'peminjam',
                            title: 'Peminjam',
                            desc: 'Pinjam & isi QRIS',
                            icon: BookOpen,
                          },
                          {
                            id: 'pustakawan',
                            title: 'Pustakawan',
                            desc: 'Bagikan & konfirmasi',
                            icon: Library,
                          },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = chosenRole === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setChosenRole(opt.id)}
                            aria-pressed={active}
                            className={`tactile p-2.5 rounded-xl border text-left transition-colors ${active
                                ? 'border-forest bg-forest-soft/65'
                                : 'border-hairline bg-alabaster'
                              }`}
                          >
                            <div className="flex items-center justify-between">
                              <Icon
                                className={`w-4 h-4 ${active ? 'text-forest' : 'text-slate-muted'
                                  }`}
                              />
                              {active && (
                                <Check className="w-3.5 h-3.5 text-forest" />
                              )}
                            </div>
                            <div className="text-[12px] font-bold text-obsidian mt-1.5">
                              {opt.title}
                            </div>
                            <div className="text-[10.5px] text-slate-muted">
                              {opt.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-campus-email"
                      className="block text-[11.5px] font-bold text-obsidian mb-1"
                    >
                      Email Kampus Unsri
                    </label>
                    <input
                      id="signup-campus-email"
                      type="email"
                      value={campusEmail}
                      onChange={(e) => setCampusEmail(e.target.value)}
                      placeholder="09031282429001@student.unsri.ac.id"
                      className="w-full h-10 px-3 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-personal-email"
                      className="block text-[11.5px] font-bold text-obsidian mb-1"
                    >
                      Email Asli (Pribadi)
                    </label>
                    <input
                      id="signup-personal-email"
                      type="email"
                      value={personalEmail}
                      onChange={(e) => setPersonalEmail(e.target.value)}
                      placeholder="nama.kamu@gmail.com"
                      className="w-full h-10 px-3 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="signup-password"
                        className="text-[11.5px] font-bold text-obsidian"
                      >
                        Kata Sandi
                      </label>
                      {signUpPassword && (
                        <span
                          className={`text-[10.5px] font-bold ${pwStrength.level === 3
                              ? 'text-emerald-escrow'
                              : pwStrength.level === 2
                                ? 'text-forest'
                                : 'text-terracotta'
                            }`}
                        >
                          {pwStrength.label}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="signup-password"
                        type={showSignUpPw ? 'text' : 'password'}
                        value={signUpPassword}
                        onChange={(e) => setSignUpPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full h-10 pl-3 pr-10 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignUpPw((v) => !v)}
                        aria-label={
                          showSignUpPw
                            ? 'Sembunyikan kata sandi daftar'
                            : 'Lihat kata sandi daftar'
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-muted"
                      >
                        {showSignUpPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {signUpError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11.5px] font-semibold text-crimson"
                    >
                      {signUpError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="tactile w-full h-11 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5"
                  >
                    <span>Lanjut ke Identitas</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* STEP 2: Pustakawan Identity (Nama, Jurusan, Alamat) */}
              {signUpStep === 2 && (
                <form
                  onSubmit={handleSignUpNextStep2}
                  noValidate
                  className="space-y-3"
                >
                  <div>
                    <label
                      htmlFor="signup-fullname"
                      className="block text-[11.5px] font-bold text-obsidian mb-1"
                    >
                      Nama Lengkap (sesuai KTM)
                    </label>
                    <input
                      id="signup-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Nabila Azzahra"
                      className="w-full h-10 px-3 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="signup-jurusan"
                        className="block text-[11.5px] font-bold text-obsidian mb-1"
                      >
                        Jurusan
                      </label>
                      <input
                        id="signup-jurusan"
                        type="text"
                        value={jurusan}
                        onChange={(e) => setJurusan(e.target.value)}
                        placeholder="Sistem Informasi"
                        className="w-full h-10 px-3 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="signup-angkatan"
                        className="block text-[11.5px] font-bold text-obsidian mb-1"
                      >
                        Angkatan
                      </label>
                      <select
                        id="signup-angkatan"
                        value={angkatan}
                        onChange={(e) => setAngkatan(e.target.value)}
                        className="w-full h-10 px-2.5 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                      >
                        <option value="Angkatan 2026">2026</option>
                        <option value="Angkatan 2025">2025</option>
                        <option value="Angkatan 2024">2024</option>
                        <option value="Angkatan 2023">2023</option>
                        <option value="Angkatan 2022">2022</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-address"
                      className="block text-[11.5px] font-bold text-obsidian mb-1"
                    >
                      Alamat Domisili (Indralaya / Palembang)
                    </label>
                    <input
                      id="signup-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jl. Nusantara No. 14, Indralaya"
                      className="w-full h-10 px-3 rounded-xl bg-alabaster border border-hairline text-[12.5px] font-medium focus:outline-none focus:border-forest"
                    />
                  </div>

                  {signUpError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11.5px] font-semibold text-crimson"
                    >
                      {signUpError}
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        pulseStepTransition(() => {
                          setSignUpError(null);
                          setSignUpStep(1);
                        })
                      }
                      className="tactile px-3.5 h-11 rounded-2xl border border-hairline text-[12px] font-bold text-slate-muted flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali</span>
                    </button>
                    <button
                      type="submit"
                      className="tactile flex-1 h-11 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
                    >
                      Kirim Kode OTP
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 3: OTP Verification + Escrow Pledge */}
              {signUpStep === 3 && (
                <form
                  onSubmit={handleSignUpVerifyOtp}
                  noValidate
                  className="space-y-3"
                >
                  <div className="rounded-xl bg-alabaster border border-hairline p-3 text-[11.5px] text-slate-muted space-y-2">
                    {otpDeliveryMode === 'email' ? (
                      <p>
                        Kode 6 digit dikirim ke{' '}
                        <strong className="text-obsidian break-all">
                          {otpSentTo || campusEmail}
                        </strong>
                        . Cek kotak masuk atau folder Spam.
                      </p>
                    ) : (
                      <>
                        <p>
                          Verifikasi instan aktif untuk{' '}
                          <strong className="text-obsidian break-all">
                            {campusEmail}
                          </strong>
                          . Gunakan kode 6 digit dari server di bawah ini:
                        </p>
                        {instantOtpHint && (
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-mint/70 border border-forest/20 px-3 py-2">
                            <div>
                              <div className="text-[10px] font-semibold uppercase tracking-wider text-forest/80">
                                Kode OTP Server
                              </div>
                              <div className="font-mono text-[18px] font-extrabold tracking-[0.28em] text-forest">
                                {instantOtpHint}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOtpCode(instantOtpHint)}
                              className="tactile px-2.5 py-1.5 rounded-lg bg-forest text-white text-[11px] font-bold shrink-0"
                            >
                              Isi Otomatis
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="signup-otp"
                        className="text-[11.5px] font-bold text-obsidian"
                      >
                        Kode Verifikasi OTP
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-terracotta tabular-nums">
                          {formatCountdown(otpSeconds)}
                        </span>
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          disabled={stepLoading}
                          className="text-[11px] font-bold text-forest hover:underline disabled:opacity-50"
                        >
                          Kirim Ulang
                        </button>
                      </div>
                    </div>
                    <input
                      id="signup-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="123456"
                      className="w-full h-12 px-4 rounded-xl bg-alabaster border border-hairline font-mono text-[20px] font-bold tracking-[0.38em] text-center text-forest tabular-nums focus:outline-none focus:border-forest"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-mint/45 border border-forest/15 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedPledge}
                      onChange={(e) => setAcceptedPledge(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#143D2F] rounded shrink-0"
                    />
                    <span className="text-[11px] text-obsidian leading-relaxed">
                      Saya memahami peminjaman buku{' '}
                      <strong className="font-bold">gratis (Rp 0)</strong> dengan jaminan{' '}
                      <strong className="font-bold">deposit escrow QRIS</strong> yang
                      kembali 100%, dan keterlambatan dikenakan denda{' '}
                      <strong className="font-bold text-crimson">
                        -Rp 15.000/hari
                      </strong>
                      .
                    </span>
                  </label>

                  {signUpError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-crimson-soft border border-crimson/20 px-3 py-2 text-[11.5px] font-semibold text-crimson"
                    >
                      {signUpError}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        pulseStepTransition(() => {
                          setSignUpError(null);
                          setSignUpStep(2);
                        })
                      }
                      className="tactile px-3.5 h-11 rounded-2xl border border-hairline text-[12px] font-bold text-slate-muted"
                    >
                      Ubah
                    </button>
                    <button
                      type="submit"
                      className="tactile flex-1 h-11 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
                    >
                      Verifikasi &amp; Mulai
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet: Forgot Password */}
      <BottomSheet
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Atur Ulang Kata Sandi"
      >
        <form onSubmit={handleForgotSubmit} noValidate className="space-y-3.5">
          <div>
            <h3 className="font-serif text-[18px] font-bold text-obsidian">
              Lupa Kata Sandi?
            </h3>
            <p className="text-[12px] text-slate-muted mt-0.5">
              Masukkan email kampus Unsri atau email asli kamu untuk menerima
              tautan pemulihan.
            </p>
          </div>
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-[11.5px] font-bold text-obsidian mb-1"
            >
              Email Terdaftar
            </label>
            <input
              id="forgot-email"
              type="email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="raka.pratama@gmail.com"
              className="w-full h-11 px-3.5 rounded-xl bg-alabaster border border-hairline text-[13px] focus:outline-none focus:border-forest"
            />
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="tactile px-4 py-3 rounded-2xl border border-hairline text-[12.5px] font-bold text-slate-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              className="tactile flex-1 py-3 rounded-2xl bg-forest hover:bg-forest-hover text-white text-[12.5px] font-bold"
            >
              Kirim Tautan
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* Bottom Sheet: 100 Philosophers Roster Explorer */}
      <BottomSheet
        open={rosterOpen}
        onClose={() => setRosterOpen(false)}
        title="Daftar 100 Tokoh History of Western Philosophy"
      >
        <div className="space-y-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-terracotta">
              <Sparkles className="w-3.5 h-3.5" />
              <span>A History of Western Philosophy · Bertrand Russell</span>
            </div>
            <h3 className="font-serif text-[18px] font-bold text-obsidian mt-0.5">
              100 Tokoh Doodle Latar Belakang
            </h3>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rosterQuery}
              onChange={(e) => setRosterQuery(e.target.value)}
              placeholder="Cari Marx, Smith, Bentham, Kant..."
              aria-label="Cari nama filsuf"
              className="w-full h-9 pl-8 pr-3 rounded-xl bg-alabaster border border-hairline text-[12px] focus:outline-none focus:border-forest"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(['Semua', 'Ancient', 'Medieval', 'Modern'] as const).map((era) => {
              const active = rosterEra === era;
              return (
                <button
                  key={era}
                  type="button"
                  onClick={() => setRosterEra(era)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${active
                      ? 'bg-forest text-white border-forest'
                      : 'bg-alabaster text-slate-muted border-hairline'
                    }`}
                >
                  {era}
                </button>
              );
            })}
          </div>

          <div className="max-h-[300px] overflow-y-auto divide-y divide-hairline rounded-xl border border-hairline bg-alabaster/50">
            {filteredRoster.map((item) => (
              <div
                key={item.id}
                className="px-3 py-2 flex items-start justify-between gap-2 text-[11.5px]"
              >
                <div className="min-w-0">
                  <div className="font-bold text-obsidian">
                    <span className="text-slate-muted tabular-nums mr-1.5">
                      #{item.id}
                    </span>
                    {item.name}
                  </div>
                  <div className="text-[10.5px] text-slate-muted truncate">
                    {item.cue}
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-forest shrink-0">
                  {item.era}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRosterOpen(false)}
            className="tactile w-full py-2.5 rounded-xl bg-forest text-white text-[12px] font-bold"
          >
            Tutup Daftar
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
