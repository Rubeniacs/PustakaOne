import type { UserProfile, UserRole } from '../types/pustaka';
import { computeInitials } from '../utils/escrow';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_SESSION_KEY = 'pustakaone_local_session_v1';
const pendingSignupPasswords = new Map<string, string>();

export interface AuthSessionResult {
  userId: string;
  role: UserRole;
  profile: UserProfile;
  isNewUser: boolean;
  mode: 'supabase' | 'local';
}

interface ProfileRow {
  id: string;
  full_name: string;
  initials: string;
  angkatan: string;
  jurusan: string;
  address: string;
  campus_email: string;
  personal_email: string;
  verified_campus: boolean;
  host_verified: boolean;
  payout_provider?: 'DANA' | 'GoPay' | 'OVO' | 'Bank' | null;
  payout_account?: string | null;
  default_meetup?: string | null;
  allow_drop_point?: boolean | null;
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    fullName: row.full_name,
    initials: row.initials || computeInitials(row.full_name),
    angkatan: row.angkatan || 'Angkatan 2024',
    jurusan: row.jurusan || 'Sistem Informasi',
    address: row.address || '',
    campusEmail: row.campus_email,
    personalEmail: row.personal_email || '',
    verifiedCampus: row.verified_campus,
    hostVerified: row.host_verified,
    payoutInfo:
      row.payout_provider && row.payout_account
        ? {
            provider: row.payout_provider,
            accountNumber: row.payout_account,
            defaultMeetup: row.default_meetup || 'Lobby Fasilkom',
            allowDropPoint: row.allow_drop_point !== false,
          }
        : undefined,
  };
}

function saveLocalSession(session: AuthSessionResult | null): void {
  try {
    if (!session) {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    } else {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalSession(): AuthSessionResult | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSessionResult;
  } catch {
    return null;
  }
}

/**
 * Restores an existing Supabase or local session when the Android app boots.
 */
export async function restoreAuthSession(): Promise<AuthSessionResult | null> {
  if (isSupabaseConfigured() && supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return null;
    }
    const user = data.session.user;
    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle<ProfileRow>();

    if (profileRow) {
      return {
        userId: user.id,
        role: profileRow.host_verified ? 'peminjam' : 'peminjam',
        profile: mapProfileRow(profileRow),
        isNewUser: false,
        mode: 'supabase',
      };
    }

    const fallbackName =
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split('@')[0] ||
      'Mahasiswa Unsri';

    return {
      userId: user.id,
      role: 'peminjam',
      profile: {
        fullName: fallbackName,
        initials: computeInitials(fallbackName),
        angkatan: (user.user_metadata?.angkatan as string | undefined) || 'Angkatan 2024',
        jurusan: (user.user_metadata?.jurusan as string | undefined) || 'Sistem Informasi',
        address: (user.user_metadata?.address as string | undefined) || '',
        campusEmail: user.email || '',
        personalEmail: (user.user_metadata?.personal_email as string | undefined) || '',
        verifiedCampus: true,
        hostVerified: false,
      },
      isNewUser: false,
      mode: 'supabase',
    };
  }

  return loadLocalSession();
}

export async function signInWithCampusEmail(
  email: string,
  password: string,
  fallbackProfile: UserProfile
): Promise<{ data?: AuthSessionResult; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured() && supabase) {
    let authEmail = cleanEmail;
    try {
      const { data: resolved } = await supabase.rpc('resolve_login_email', {
        p_email: cleanEmail,
      });
      if (typeof resolved === 'string' && resolved.includes('@')) {
        authEmail = resolved;
      }
    } catch {
      // Fallback to raw email
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password,
    });

    if (error || !data.user) {
      return {
        error:
          error?.message === 'Invalid login credentials'
            ? 'Email atau kata sandi salah. Periksa kembali akun kampusmu.'
            : error?.message || 'Gagal masuk ke server autentikasi.',
      };
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle<ProfileRow>();

    const profile: UserProfile = profileRow
      ? mapProfileRow(profileRow)
      : {
          ...fallbackProfile,
          campusEmail: cleanEmail,
          hostVerified: false,
        };

    return {
      data: {
        userId: data.user.id,
        role: 'peminjam',
        profile,
        isNewUser: false,
        mode: 'supabase',
      },
    };
  }

  const localResult: AuthSessionResult = {
    userId: `local-${cleanEmail}`,
    role: 'peminjam',
    profile: {
      ...fallbackProfile,
      campusEmail: cleanEmail || fallbackProfile.campusEmail,
    },
    isNewUser: false,
    mode: 'local',
  };
  saveLocalSession(localResult);
  return { data: localResult };
}

export async function signUpCampusAccount(params: {
  campusEmail: string;
  personalEmail: string;
  password: string;
  fullName: string;
  jurusan: string;
  angkatan: string;
  address: string;
}): Promise<{
  needsOtp: boolean;
  deliveryMode?: 'email' | 'instant_web';
  instantOtp?: string;
  sentTo?: string;
  error?: string;
}> {
  const cleanCampus = params.campusEmail.trim().toLowerCase();
  const cleanPersonal = params.personalEmail.trim().toLowerCase();
  const cleanName = params.fullName.trim();

  if (isSupabaseConfigured() && supabase) {
    // Use server-side OTP generation + email delivery (/api/signup on Vercel)
    try {
      const apiRes = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campusEmail: cleanCampus,
          personalEmail: cleanPersonal,
          password: params.password,
          fullName: cleanName,
          jurusan: params.jurusan.trim(),
          angkatan: params.angkatan.trim() || 'Angkatan 2024',
          address: params.address.trim(),
        }),
      });
      if (apiRes.ok) {
        const resJson = (await apiRes.json().catch(() => ({}))) as {
          deliveryMode?: 'email' | 'instant_web';
          instantOtp?: string;
          sentTo?: string;
        };
        pendingSignupPasswords.set(cleanCampus, params.password);
        return {
          needsOtp: true,
          deliveryMode: resJson.deliveryMode || 'instant_web',
          instantOtp: resJson.instantOtp,
          sentTo: resJson.sentTo || cleanPersonal || cleanCampus,
        };
      }
      if (apiRes.status === 400 || apiRes.status === 409) {
        const errJson = (await apiRes.json().catch(() => ({}))) as { error?: string };
        return {
          needsOtp: false,
          error: errJson.error || 'Gagal mendaftarkan akun kampus.',
        };
      }
    } catch {
      // Fallback to direct Supabase client signUp (e.g., native Android APK)
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanCampus,
      password: params.password,
      options: {
        data: {
          full_name: cleanName,
          initials: computeInitials(cleanName),
          jurusan: params.jurusan.trim(),
          angkatan: params.angkatan.trim() || 'Angkatan 2024',
          address: params.address.trim(),
          campus_email: cleanCampus,
          personal_email: cleanPersonal,
        },
      },
    });

    if (error) {
      return {
        needsOtp: false,
        error: error.message || 'Gagal mendaftarkan akun kampus.',
      };
    }
    if (data.session) {
      pendingSignupPasswords.set(cleanCampus, params.password);
    }
    return { needsOtp: true, deliveryMode: 'email', sentTo: cleanCampus };
  }

  return { needsOtp: true, deliveryMode: 'instant_web', instantOtp: '123456', sentTo: cleanCampus };
}

export async function verifyCampusOtp(params: {
  campusEmail: string;
  otpCode: string;
  chosenRole: UserRole;
  profile: UserProfile;
}): Promise<{ data?: AuthSessionResult; error?: string }> {
  const cleanCampus = params.campusEmail.trim().toLowerCase();

  if (isSupabaseConfigured() && supabase) {
    const pendingPassword = pendingSignupPasswords.get(cleanCampus);
    let authenticatedUserId: string | null = null;

    if (pendingPassword) {
      if (!/^\d{6}$/.test(params.otpCode.trim())) {
        return { error: 'Masukkan 6 digit kode verifikasi kampus terlebih dahulu.' };
      }

      // Verify OTP on server and create confirmed Supabase user
      const verifyApiRes = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campusEmail: cleanCampus,
          otpCode: params.otpCode.trim(),
          password: pendingPassword,
        }),
      });

      if (!verifyApiRes.ok) {
        const errJson = (await verifyApiRes.json().catch(() => ({}))) as { error?: string };
        return {
          error: errJson.error || 'Kode OTP tidak valid atau sudah kedaluwarsa.',
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanCampus,
        password: pendingPassword,
      });
      if (error || !data.user) {
        return {
          error: error?.message || 'Gagal menyelesaikan autentikasi akun kampus.',
        };
      }
      pendingSignupPasswords.delete(cleanCampus);
      authenticatedUserId = data.user.id;
    } else {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanCampus,
        token: params.otpCode.trim(),
        type: 'signup',
      });

      if (error || !data.user) {
        return {
          error:
            error?.message ||
            'Kode OTP tidak valid atau sudah kedaluwarsa. Periksa email kampusmu.',
        };
      }
      authenticatedUserId = data.user.id;
    }

    await supabase.from('profiles').upsert({
      id: authenticatedUserId,
      full_name: params.profile.fullName,
      initials: params.profile.initials,
      angkatan: params.profile.angkatan,
      jurusan: params.profile.jurusan,
      address: params.profile.address,
      campus_email: cleanCampus,
      personal_email: params.profile.personalEmail,
      verified_campus: true,
      host_verified: false,
    });

    return {
      data: {
        userId: authenticatedUserId,
        role: params.chosenRole,
        profile: { ...params.profile, hostVerified: false },
        isNewUser: true,
        mode: 'supabase',
      },
    };
  }

  const localResult: AuthSessionResult = {
    userId: `local-${cleanCampus}`,
    role: params.chosenRole,
    profile: { ...params.profile, hostVerified: false },
    isNewUser: true,
    mode: 'local',
  };
  saveLocalSession(localResult);
  return { data: localResult };
}

export async function requestPasswordReset(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (isSupabaseConfigured() && supabase) {
    const redirectTo =
      typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
        ? window.location.origin
        : 'pustakaone://auth-callback';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      return { ok: false, error: error.message };
    }
  }
  return { ok: true };
}

export async function signOutAccount(): Promise<void> {
  if (isSupabaseConfigured() && supabase) {
    await supabase.auth.signOut();
  }
  saveLocalSession(null);
}
