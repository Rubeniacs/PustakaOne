export type EscrowExplainerAnimationKind =
  | 'vault_hold'
  | 'qris_lock'
  | 'deadline_split'
  | 'pst_refund';

export interface EscrowExplainerStep {
  id: string;
  stepNumber: number;
  badge: string;
  title: string;
  description: string;
  highlight: string;
  animationKind: EscrowExplainerAnimationKind;
}

export const ESCROW_EXPLAINER_STEPS: readonly EscrowExplainerStep[] = [
  {
    id: 'what-is-escrow',
    stepNumber: 1,
    badge: 'Panduan Escrow · 1/4',
    title: 'Apa Itu Escrow? Brankas Netral yang Adil',
    description:
      'Escrow adalah brankas netral di PustakaOne. Saat mahasiswa meminjam buku, dana deposit ditahan aman oleh sistem sehingga Peminjam tenang dan buku Pustakawan terlindungi.',
    highlight: 'Bukan biaya sewa — deposit utuh milik mahasiswa selama buku aman',
    animationKind: 'vault_hold',
  },
  {
    id: 'qris-lock',
    stepNumber: 2,
    badge: 'Panduan Escrow · 2/4',
    title: 'Isi via QRIS & Terkunci Otomatis',
    description:
      'Top-up saldo deposit lewat QRIS e-wallet atau m-banking. Dana baru terkunci otomatis saat kamu mengajukan pinjam, sehingga Pustakawan tenang melepas bukunya.',
    highlight: 'Jika pengajuan ditolak atau dibatalkan, escrow cair seketika',
    animationKind: 'qris_lock',
  },
  {
    id: 'deadline-transparency',
    stepNumber: 3,
    badge: 'Panduan Escrow · 3/4',
    title: 'Tepat Waktu 0 Rupiah, Denda 80/20 Adil',
    description:
      'Pinjam buku gratis Rp 0 biaya sewa—kembalikan sebelum tenggat untuk menerima 100% deposit kembali. Jika terlambat, denda -Rp 15.000/hari dibagi 80% ke Pustakawan (Rp 12rb) dan 20% Kas Server & QRIS (Rp 3rb).',
    highlight: 'Gratis bagi peminjam disiplin, dibiayai secara adil oleh pelanggar tenggat',
    animationKind: 'deadline_split',
  },
  {
    id: 'pst-refund',
    stepNumber: 4,
    badge: 'Panduan Escrow · 4/4',
    title: 'Kode PST + 2 Foto Cepat, Deposit Cair 100%',
    description:
      'Saat serah-terima maupun pengembalian dengan kode PST-XXXX, cukup unggah 2 foto cepat (sampul depan + sisi halaman) selama 5 detik untuk mencegah debat kondisi buku sebelum escrow cair penuh.',
    highlight: 'Akun aktif & siap menjelajah perpustakaan kampus!',
    animationKind: 'pst_refund',
  },
];

export function getNextEscrowStep(
  currentIndex: number,
  total: number = ESCROW_EXPLAINER_STEPS.length
): number {
  if (total <= 0) return 0;
  return Math.min(total - 1, Math.max(0, currentIndex + 1));
}

export function getPrevEscrowStep(currentIndex: number): number {
  return Math.max(0, currentIndex - 1);
}

export function isLastEscrowStep(
  currentIndex: number,
  total: number = ESCROW_EXPLAINER_STEPS.length
): boolean {
  return total > 0 && currentIndex >= total - 1;
}

export function getEscrowProgressPercent(
  currentIndex: number,
  total: number = ESCROW_EXPLAINER_STEPS.length
): number {
  if (total <= 0) return 0;
  const clamped = Math.min(total - 1, Math.max(0, currentIndex));
  return Math.round(((clamped + 1) / total) * 100);
}
