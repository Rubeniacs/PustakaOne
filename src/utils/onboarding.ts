export type OnboardingAnimationKind =
  | 'reading'
  | 'dual_role'
  | 'escrow_qris'
  | 'verified_campus';

export interface OnboardingStep {
  id: string;
  stepNumber: number;
  badge: string;
  title: string;
  description: string;
  highlight: string;
  animationKind: OnboardingAnimationKind;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  {
    id: 'reading-community',
    stepNumber: 1,
    badge: 'Langkah 1 · Komunitas Baca',
    title: 'Satu Rak Buku untuk Seluruh Kampus',
    description:
      'Jelajahi buku kuliah, teknologi, dan sastra milik sesama mahasiswa. Pinjam buku fisik lintas fakultas tanpa harus membeli baru.',
    highlight: 'Katalog hidup yang terus bertambah dari rak mahasiswa',
    animationKind: 'reading',
  },
  {
    id: 'dual-role-sharing',
    stepNumber: 2,
    badge: 'Langkah 2 · Dua Peran',
    title: 'Pinjam Sebagai Mahasiswa atau Jadi Pustakawan',
    description:
      'Satu akun terverifikasi untuk dua peran: pinjam buku fisik dari sesama mahasiswa kampus, atau buka rak pribadimu dan setujui permintaan langsung.',
    highlight: 'Kendali penuh atas koleksi, jadwal temu, dan konfirmasi',
    animationKind: 'dual_role',
  },
  {
    id: 'qris-escrow',
    stepNumber: 3,
    badge: 'Langkah 3 · Proteksi Escrow',
    title: 'Deposit QRIS Aman, Cair Utuh Saat Kembali',
    description:
      'Pinjam buku gratis tanpa biaya sewa. Deposit QRIS hanya sebagai jaminan yang kembali 100% saat tepat waktu, dan dipotong Rp 15.000/hari jika melewati tenggat.',
    highlight: 'Transparan, otomatis, dan tanpa rasa khawatir',
    animationKind: 'escrow_qris',
  },
  {
    id: 'campus-verification',
    stepNumber: 4,
    badge: 'Langkah 4 · Akun Terverifikasi',
    title: 'Identitas Kampus Jelas, Saling Percaya',
    description:
      'Setiap anggota terverifikasi dengan Email Kampus Unsri, Email Pribadi, dan data jurusan agar serah-terima buku fisik tetap aman di area kampus.',
    highlight: 'Siap masuk atau buat akun pertamamu dalam 1 menit',
    animationKind: 'verified_campus',
  },
];

export function getNextOnboardingStep(
  currentIndex: number,
  total: number = ONBOARDING_STEPS.length
): number {
  if (total <= 0) return 0;
  return Math.min(total - 1, Math.max(0, currentIndex + 1));
}

export function getPrevOnboardingStep(currentIndex: number): number {
  return Math.max(0, currentIndex - 1);
}

export function isLastOnboardingStep(
  currentIndex: number,
  total: number = ONBOARDING_STEPS.length
): boolean {
  return total > 0 && currentIndex >= total - 1;
}

export function getOnboardingProgressPercent(
  currentIndex: number,
  total: number = ONBOARDING_STEPS.length
): number {
  if (total <= 0) return 0;
  const clamped = Math.min(total - 1, Math.max(0, currentIndex));
  return Math.round(((clamped + 1) / total) * 100);
}
