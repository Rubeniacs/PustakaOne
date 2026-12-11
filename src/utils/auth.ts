export interface LoginInput {
  email: string;
  password: string;
}

export interface SignUpStep1Input {
  campusEmail: string;
  personalEmail: string;
  password: string;
}

export interface SignUpStep2Input {
  fullName: string;
  jurusan: string;
  angkatan: string;
  address: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidUnsriEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) return false;
  return (
    normalized.endsWith('@student.unsri.ac.id') ||
    normalized.endsWith('@unsri.ac.id')
  );
}

export function validateLoginInput(input: LoginInput): string | null {
  const email = input.email.trim();
  if (!email) {
    return 'Masukkan email kampus Unsri atau email asli kamu.';
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Format email tidak valid.';
  }
  if (!input.password || input.password.length < 6) {
    return 'Kata sandi minimal 6 karakter.';
  }
  return null;
}

export function validateSignUpStep1(input: SignUpStep1Input): string | null {
  if (!isValidUnsriEmail(input.campusEmail)) {
    return 'Email kampus harus berakhiran @student.unsri.ac.id atau @unsri.ac.id.';
  }
  const personal = input.personalEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(personal)) {
    return 'Format email asli tidak valid.';
  }
  if (personal === input.campusEmail.trim().toLowerCase()) {
    return 'Email asli sebaiknya berbeda dari email kampus untuk pemulihan akun.';
  }
  if (!input.password || input.password.length < 6) {
    return 'Kata sandi minimal 6 karakter.';
  }
  return null;
}

export function validateSignUpStep2(input: SignUpStep2Input): string | null {
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    return 'Nama lengkap wajib diisi (minimal 2 karakter).';
  }
  if (!input.jurusan.trim()) {
    return 'Jurusan wajib diisi.';
  }
  if (!input.address.trim() || input.address.trim().length < 5) {
    return 'Alamat domisili minimal 5 karakter.';
  }
  return null;
}

export function validateOtpCode(otp: string, acceptedPledge: boolean): string | null {
  const cleaned = otp.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) {
    return 'Masukkan 6 digit kode verifikasi OTP.';
  }
  if (!acceptedPledge) {
    return 'Setujui ketentuan deposit escrow QRIS terlebih dahulu.';
  }
  return null;
}

export function getPasswordStrength(password: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!password) return { level: 0, label: 'Belum diisi' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10 || /[0-9]/.test(password)) score += 1;
  if (/[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { level: 1, label: 'Lemah' };
  if (score === 2) return { level: 2, label: 'Cukup Kuat' };
  return { level: 3, label: 'Kuat' };
}
