import { createClient } from '@supabase/supabase-js';

declare const process: { env: Record<string, string | undefined> };

interface SignupPayload {
  campusEmail?: string;
  personalEmail?: string;
  password?: string;
  fullName?: string;
  jurusan?: string;
  angkatan?: string;
  address?: string;
}

function isValidCampusEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return /^[^\s@]+@(student\.)?unsri\.ac\.id$/.test(clean);
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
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

  const body: SignupPayload =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  const campusEmail = String(body.campusEmail || '').trim().toLowerCase();
  const personalEmail = String(body.personalEmail || '').trim().toLowerCase();
  const password = String(body.password || '');
  const fullName = String(body.fullName || '').trim();
  const jurusan = String(body.jurusan || 'Sistem Informasi').trim() || 'Sistem Informasi';
  const angkatan = String(body.angkatan || 'Angkatan 2024').trim() || 'Angkatan 2024';
  const address = String(body.address || '').trim();

  if (!isValidCampusEmail(campusEmail)) {
    res.status(400).json({ error: 'Gunakan email resmi Universitas Sriwijaya (@student.unsri.ac.id / @unsri.ac.id).' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
    return;
  }
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Nama lengkap wajib diisi sesuai KTM.' });
    return;
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const initials = computeInitials(fullName);

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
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

  if (error || !data.user) {
    const msg = error?.message || 'Gagal mendaftarkan akun.';
    const alreadyExists =
      msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered');
    res.status(alreadyExists ? 409 : 400).json({
      error: alreadyExists
        ? 'Email kampus ini sudah terdaftar. Silakan masuk lewat tab Masuk.'
        : msg,
    });
    return;
  }

  // Ensure profile and starter wallet exist cleanly even if trigger lagged
  await supabaseAdmin.from('profiles').upsert({
    id: data.user.id,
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
      { user_id: data.user.id, active_balance: 120000, locked_balance: 0 },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );

  res.status(201).json({
    ok: true,
    userId: data.user.id,
  });
}
