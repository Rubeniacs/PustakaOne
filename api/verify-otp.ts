import { createClient } from '@supabase/supabase-js';

declare const process: { env: Record<string, string | undefined> };

interface VerifyOtpPayload {
  campusEmail?: string;
  otpCode?: string;
  password?: string;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    res.status(503).json({ error: 'Server database belum terkonfigurasi.' });
    return;
  }

  const body: VerifyOtpPayload =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  const campusEmail = String(body.campusEmail || '').trim().toLowerCase();
  const otpCode = String(body.otpCode || '').trim();
  const password = String(body.password || '');

  if (!campusEmail || !/^\d{6}$/.test(otpCode) || password.length < 6) {
    res.status(400).json({
      error: 'Masukkan 6 digit kode OTP yang valid untuk menyelesaikan pendaftaran.',
    });
    return;
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: otpRow, error: fetchErr } = await supabaseAdmin
    .from('signup_otps')
    .select('*')
    .eq('campus_email', campusEmail)
    .maybeSingle();

  if (fetchErr || !otpRow) {
    res.status(400).json({
      error: 'Sesi OTP tidak ditemukan. Klik "Kirim Ulang OTP" untuk mendapatkan kode baru.',
    });
    return;
  }

  if (new Date(otpRow.expires_at).getTime() < Date.now()) {
    await supabaseAdmin.from('signup_otps').delete().eq('campus_email', campusEmail);
    res.status(400).json({
      error: 'Kode OTP sudah kedaluwarsa. Klik "Kirim Ulang OTP" untuk kode baru.',
    });
    return;
  }

  if (Number(otpRow.attempts || 0) >= 5) {
    await supabaseAdmin.from('signup_otps').delete().eq('campus_email', campusEmail);
    res.status(429).json({
      error: 'Terlalu banyak percobaan OTP salah. Silakan kirim ulang kode baru.',
    });
    return;
  }

  const expectedHash = await sha256Hex(`${campusEmail}:${otpCode}`);
  if (expectedHash !== otpRow.code_hash) {
    await supabaseAdmin
      .from('signup_otps')
      .update({ attempts: Number(otpRow.attempts || 0) + 1 })
      .eq('campus_email', campusEmail);
    res.status(400).json({
      error: 'Kode OTP tidak cocok. Periksa kembali 6 digit kode verifikasimu.',
    });
    return;
  }

  const meta = (otpRow.payload || {}) as {
    fullName?: string;
    initials?: string;
    jurusan?: string;
    angkatan?: string;
    address?: string;
    personalEmail?: string;
  };

  const fullName = meta.fullName || campusEmail.split('@')[0];
  const initials = meta.initials || fullName.slice(0, 2).toUpperCase();
  const jurusan = meta.jurusan || 'Sistem Informasi';
  const angkatan = meta.angkatan || 'Angkatan 2024';
  const address = meta.address || '';
  const personalEmail = meta.personalEmail || otpRow.personal_email || '';

  const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
    email: campusEmail,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      initials,
      jurusan,
      angkatan,
      address,
      campus_email: campusEmail,
      personal_email: personalEmail,
    },
  });

  if (createErr || !created.user) {
    const msg = createErr?.message || 'Gagal membuat akun.';
    const alreadyExists =
      msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered');
    res.status(alreadyExists ? 409 : 400).json({
      error: alreadyExists
        ? 'Email kampus ini sudah terdaftar. Silakan masuk lewat tab Masuk.'
        : msg,
    });
    return;
  }

  await supabaseAdmin.from('profiles').upsert({
    id: created.user.id,
    full_name: fullName,
    initials,
    angkatan,
    jurusan,
    address,
    campus_email: campusEmail,
    personal_email: personalEmail,
    verified_campus: true,
    host_verified: false,
  });

  await supabaseAdmin
    .from('wallets')
    .upsert(
      { user_id: created.user.id, active_balance: 120000, locked_balance: 0 },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );

  await supabaseAdmin.from('signup_otps').delete().eq('campus_email', campusEmail);

  res.status(201).json({
    ok: true,
    userId: created.user.id,
  });
}
