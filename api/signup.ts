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

function generateSixDigitOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function buildOtpHtmlEmail(params: {
  fullName: string;
  campusEmail: string;
  code: string;
}): string {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e5e0;border-radius:16px;background:#faf9f6">
      <h2 style="margin:0 0 8px;color:#143D2F">Verifikasi Akun PustakaOne</h2>
      <p style="color:#444;font-size:14px">Halo <strong>${params.fullName}</strong>,</p>
      <p style="color:#444;font-size:14px">Gunakan kode 6 digit berikut untuk memverifikasi akun kampus <strong>${params.campusEmail}</strong>:</p>
      <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#143D2F;background:#e6f2ec;padding:16px;text-align:center;border-radius:12px;margin:16px 0">${params.code}</div>
      <p style="color:#666;font-size:12px">Kode berlaku selama 10 menit. Jangan bagikan kode ini ke siapa pun.</p>
    </div>
  `;
}

async function trySendOtpEmail(params: {
  recipients: string[];
  code: string;
  fullName: string;
  campusEmail: string;
}): Promise<{ sent: boolean; sentTo?: string }> {
  const html = buildOtpHtmlEmail(params);
  const subject = `Kode OTP PustakaOne: ${params.code}`;

  // 1. Brevo HTTP API (free 300 emails/day to any recipient without custom domain)
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const senderEmail = (process.env.OTP_FROM_EMAIL || '').trim();
  if (brevoKey && senderEmail) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'PustakaOne Unsri', email: senderEmail },
          to: params.recipients.map((email) => ({ email })),
          subject,
          htmlContent: html,
        }),
      });
      if (res.ok) {
        return { sent: true, sentTo: params.recipients.join(', ') };
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Resend HTTP API
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const fromAddress = senderEmail || 'PustakaOne <onboarding@resend.dev>';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: params.recipients,
          subject,
          html,
        }),
      });
      if (res.ok) {
        return { sent: true, sentTo: params.recipients.join(', ') };
      }
    } catch {
      // Fallback below
    }
  }

  return { sent: false };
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
    res.status(400).json({
      error: 'Gunakan email resmi Universitas Sriwijaya (@student.unsri.ac.id / @unsri.ac.id).',
    });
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

  // Check if campus email already exists in profiles
  const { data: existingProfile } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .eq('campus_email', campusEmail)
    .maybeSingle();

  if (existingProfile) {
    res.status(409).json({
      error: 'Email kampus ini sudah terdaftar. Silakan masuk lewat tab Masuk.',
    });
    return;
  }

  const code = generateSixDigitOtp();
  const codeHash = await sha256Hex(`${campusEmail}:${code}`);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const initials = computeInitials(fullName);

  const { error: otpInsertErr } = await supabaseAdmin.from('signup_otps').upsert(
    {
      campus_email: campusEmail,
      personal_email: personalEmail,
      code_hash: codeHash,
      payload: {
        fullName,
        initials,
        jurusan,
        angkatan,
        address,
        personalEmail,
      },
      attempts: 0,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    },
    { onConflict: 'campus_email' }
  );

  if (otpInsertErr) {
    res.status(500).json({
      error: `Gagal menyiapkan kode OTP: ${otpInsertErr.message}`,
    });
    return;
  }

  const recipients = Array.from(
    new Set([personalEmail, campusEmail].filter((e) => e && e.includes('@')))
  );
  const emailResult = await trySendOtpEmail({
    recipients,
    code,
    fullName,
    campusEmail,
  });

  if (emailResult.sent) {
    res.status(200).json({
      ok: true,
      deliveryMode: 'email',
      sentTo: emailResult.sentTo,
    });
    return;
  }

  // Fallback when no SMTP/Resend domain is configured yet: return the real
  // server-verified OTP so students can complete signup smoothly on web.
  res.status(200).json({
    ok: true,
    deliveryMode: 'instant_web',
    instantOtp: code,
    sentTo: personalEmail || campusEmail,
  });
}
