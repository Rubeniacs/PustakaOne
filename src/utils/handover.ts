export type HandoverMode = 'meetup' | 'dropoff';
export type CheckInStatus = 'scheduled' | 'otw' | 'arrived' | 'dropped_off';

export interface HandoverSelection {
  mode: HandoverMode;
  location: string;
  timeSlot: string;
}

export const CAMPUS_SAFE_ZONES: readonly string[] = [
  'Lobby Fasilkom (Indralaya)',
  'Perpustakaan Pusat Lt. 1',
  'Perpustakaan Kampus Bukit',
  'Kantin Pusat / Student Center',
  'Masjid Al-Ghazali Unsri',
];

export const DROP_POINT_ZONES: readonly string[] = [
  'Drop-Point Loket Perpustakaan Pusat',
  'Drop-Point Koperasi Mahasiswa (Indralaya)',
  'Drop-Point Meja Layanan Kampus Bukit',
];

export const HANDOVER_TIME_SLOTS: readonly string[] = [
  'Hari Ini · 12:00–13:30',
  'Hari Ini · 16:00–17:30',
  'Besok · 09:00–11:00',
  'Besok · 13:30–15:00',
];

export const DROPOFF_TIME_SLOT = 'Fleksibel (Titip Maks. 24 Jam)';

export const CHECKIN_STATUS_META: Record<
  CheckInStatus,
  { label: string; shortLabel: string; helper: string }
> = {
  scheduled: {
    label: 'Jadwal Terkonfirmasi',
    shortLabel: 'Terjadwal',
    helper: 'Tunjukkan kode tiket atau update kehadiran 1-tap saat berangkat.',
  },
  otw: {
    label: 'Sedang Menuju Titik',
    shortLabel: 'OTW (±10 mnt)',
    helper: 'Pihak lawan otomatis mendapat notifikasi estimasi tiba tanpa perlu chat.',
  },
  arrived: {
    label: 'Sudah di Titik Temu',
    shortLabel: 'Sudah di Lokasi',
    helper: 'Tunjukkan kode tiket PST untuk verifikasi serah-terima fisik.',
  },
  dropped_off: {
    label: 'Dititipkan di Drop-Point',
    shortLabel: 'Di Drop-Point',
    helper: 'Buku aman di loket kampus. Penerima bisa ambil kapan saja dengan kode PST.',
  },
};

export function getZonesForMode(
  mode: HandoverMode,
  preferredLocation?: string
): string[] {
  const base = mode === 'dropoff' ? [...DROP_POINT_ZONES] : [...CAMPUS_SAFE_ZONES];
  if (
    mode === 'meetup' &&
    preferredLocation &&
    !base.includes(preferredLocation)
  ) {
    return [preferredLocation, ...base];
  }
  return base;
}

export function buildHandoverSelection(
  mode: HandoverMode,
  location: string,
  timeSlot?: string
): HandoverSelection {
  const zones = getZonesForMode(mode);
  const safeLocation = location.trim() || zones[0];
  const safeSlot =
    mode === 'dropoff'
      ? DROPOFF_TIME_SLOT
      : timeSlot?.trim() || HANDOVER_TIME_SLOTS[0];
  return {
    mode,
    location: safeLocation,
    timeSlot: safeSlot,
  };
}

export function formatHandoverSummary(selection: HandoverSelection): string {
  const prefix = selection.mode === 'dropoff' ? 'Drop-Point' : 'Zona Kampus';
  return `${prefix} · ${selection.location} (${selection.timeSlot})`;
}
