import type {
  BookCategory,
  HandoverPhotoItem,
  HandoverPhotoProof,
  HostPayoutProvider,
} from '../types/pustaka';
import {
  areHandoverPhotosComplete,
  createEmptyHandoverPhotos,
} from './communityRules';
import { validateNewBookInput } from './escrow';

export type HostUpgradeStepKey = 'ktm' | 'first_book' | 'payout_pact';

export interface HostUpgradeDraft {
  // Step 1: Physical KTM verification (does NOT repeat Sign Up email/name/address)
  ktmPhoto: HandoverPhotoItem | null;
  ktmActiveConfirmed: boolean;

  // Step 2: Minimum 1 personal book + 2 physical ownership proof photos
  bookTitle: string;
  bookAuthor: string;
  bookCategory: Exclude<BookCategory, 'Semua'>;
  bookDeposit: number;
  bookPhotos: HandoverPhotoProof;

  // Step 3: Payout destination for 80% late compensation + Default Handover Zone + Host-only pact
  payoutProvider: HostPayoutProvider;
  payoutAccount: string;
  defaultMeetup: string;
  allowDropPoint: boolean;
  pactOwnedBook: boolean;
  pactFastResponse: boolean;
}

export const HOST_PAYOUT_PROVIDERS: readonly HostPayoutProvider[] = [
  'DANA',
  'GoPay',
  'OVO',
  'Bank',
];

export function createInitialHostUpgradeDraft(
  defaultMeetup: string = 'Lobby Fasilkom'
): HostUpgradeDraft {
  return {
    ktmPhoto: null,
    ktmActiveConfirmed: true,
    bookTitle: '',
    bookAuthor: '',
    bookCategory: 'Teknologi',
    bookDeposit: 50000,
    bookPhotos: createEmptyHandoverPhotos(),
    payoutProvider: 'DANA',
    payoutAccount: '',
    defaultMeetup,
    allowDropPoint: true,
    pactOwnedBook: false,
    pactFastResponse: false,
  };
}

export function validateKtmStep(
  draft: Pick<HostUpgradeDraft, 'ktmPhoto' | 'ktmActiveConfirmed'>
): string | null {
  if (!draft.ktmPhoto || !draft.ktmPhoto.capturedAt.trim()) {
    return 'Unggah atau jepret foto KTM Unsri kamu terlebih dahulu.';
  }
  if (!draft.ktmActiveConfirmed) {
    return 'Konfirmasi bahwa status mahasiswa pada KTM masih aktif semester ini.';
  }
  return null;
}

export function validateFirstBookStep(
  draft: Pick<
    HostUpgradeDraft,
    'bookTitle' | 'bookAuthor' | 'bookDeposit' | 'bookPhotos'
  >
): string | null {
  const baseErr = validateNewBookInput({
    title: draft.bookTitle,
    author: draft.bookAuthor,
    deposit: draft.bookDeposit,
  });
  if (baseErr) return baseErr;
  if (!areHandoverPhotosComplete(draft.bookPhotos)) {
    return 'Wajib unggah 2 foto bukti buku fisik (Sampul Depan + Sisi Halaman).';
  }
  return null;
}

export function validatePayoutPactStep(
  draft: Pick<
    HostUpgradeDraft,
    | 'payoutProvider'
    | 'payoutAccount'
    | 'defaultMeetup'
    | 'pactOwnedBook'
    | 'pactFastResponse'
  >
): string | null {
  const digits = draft.payoutAccount.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 16) {
    return draft.payoutProvider === 'Bank'
      ? 'Nomor rekening bank harus 9–16 digit angka.'
      : `Nomor ${draft.payoutProvider} harus 9–16 digit angka (contoh: 0812xxxxxxxx).`;
  }
  if (!draft.defaultMeetup.trim()) {
    return 'Pilih zona serah-terima utama kampus.';
  }
  if (!draft.pactOwnedBook || !draft.pactFastResponse) {
    return 'Centang kedua poin Pakta Pustakawan untuk mengaktifkan ruang host.';
  }
  return null;
}

export interface HostUpgradeProgress {
  ktmDone: boolean;
  firstBookDone: boolean;
  payoutPactDone: boolean;
  completedCount: number;
  totalSteps: number;
  percent: number;
  isReadyToActivate: boolean;
  nextIncompleteStep: HostUpgradeStepKey | null;
}

export function evaluateHostUpgradeProgress(
  draft: HostUpgradeDraft
): HostUpgradeProgress {
  const ktmDone = validateKtmStep(draft) === null;
  const firstBookDone = validateFirstBookStep(draft) === null;
  const payoutPactDone = validatePayoutPactStep(draft) === null;
  const completedCount =
    (ktmDone ? 1 : 0) + (firstBookDone ? 1 : 0) + (payoutPactDone ? 1 : 0);
  const totalSteps = 3;
  const percent = Math.round((completedCount / totalSteps) * 100);

  let nextIncompleteStep: HostUpgradeStepKey | null = null;
  if (!ktmDone) nextIncompleteStep = 'ktm';
  else if (!firstBookDone) nextIncompleteStep = 'first_book';
  else if (!payoutPactDone) nextIncompleteStep = 'payout_pact';

  return {
    ktmDone,
    firstBookDone,
    payoutPactDone,
    completedCount,
    totalSteps,
    percent,
    isReadyToActivate: completedCount === totalSteps,
    nextIncompleteStep,
  };
}

export function maskPayoutAccount(account: string): string {
  const digits = account.replace(/\D/g, '');
  if (digits.length <= 6) return digits;
  return `${digits.slice(0, 4)}••••${digits.slice(-4)}`;
}
