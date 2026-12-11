export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface MeetupZoneCoordinate extends GeoPoint {
  label: string;
  campus: 'Indralaya' | 'Bukit Besar';
  radiusMeters: number;
}

export interface ProximityCheckResult {
  zoneLabel: string;
  distanceMeters: number;
  withinRadius: boolean;
  radiusMeters: number;
  walkingMinutes: number;
  distanceLabel: string;
  proximityTier: 'at_spot' | 'nearby' | 'approaching' | 'far';
}

export interface LocationVerificationProof {
  zoneLabel: string;
  distanceMeters: number;
  verifiedAt: string;
  source: 'gps' | 'indoor_confirm';
  accuracyMeters?: number;
}

/**
 * Default verification radius in meters for campus meetup spots & drop-points.
 */
export const DEFAULT_MEETUP_RADIUS_METERS = 65;

/**
 * Real approximate coordinates for Universitas Sriwijaya (Indralaya & Bukit Besar)
 * safe meetup zones and campus drop-points.
 */
export const CAMPUS_ZONE_COORDINATES: readonly MeetupZoneCoordinate[] = [
  {
    label: 'Lobby Fasilkom (Indralaya)',
    campus: 'Indralaya',
    lat: -3.2194,
    lng: 104.6512,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Perpustakaan Pusat Lt. 1',
    campus: 'Indralaya',
    lat: -3.2165,
    lng: 104.6494,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Perpustakaan Kampus Bukit',
    campus: 'Bukit Besar',
    lat: -2.9854,
    lng: 104.7322,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Kantin Pusat / Student Center',
    campus: 'Indralaya',
    lat: -3.2182,
    lng: 104.6503,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Masjid Al-Ghazali Unsri',
    campus: 'Indralaya',
    lat: -3.2156,
    lng: 104.6481,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Drop-Point Loket Perpustakaan Pusat',
    campus: 'Indralaya',
    lat: -3.2166,
    lng: 104.6495,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Drop-Point Koperasi Mahasiswa (Indralaya)',
    campus: 'Indralaya',
    lat: -3.2179,
    lng: 104.6508,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
  {
    label: 'Drop-Point Meja Layanan Kampus Bukit',
    campus: 'Bukit Besar',
    lat: -2.9856,
    lng: 104.7324,
    radiusMeters: DEFAULT_MEETUP_RADIUS_METERS,
  },
];

const FALLBACK_ZONE = CAMPUS_ZONE_COORDINATES[0];

/**
 * Resolves a human-readable meetup spot string (e.g. "Lobby Fasilkom", "Kantin FT")
 * to the closest known Unsri campus coordinate.
 */
export function resolveMeetupZoneCoordinate(
  locationLabel: string
): MeetupZoneCoordinate {
  const normalized = locationLabel.trim().toLowerCase();
  if (!normalized) return FALLBACK_ZONE;

  const exact = CAMPUS_ZONE_COORDINATES.find(
    (z) => z.label.toLowerCase() === normalized
  );
  if (exact) return exact;

  if (normalized.includes('bukit')) {
    return (
      CAMPUS_ZONE_COORDINATES.find((z) => z.campus === 'Bukit Besar') ??
      FALLBACK_ZONE
    );
  }
  if (normalized.includes('perpus') || normalized.includes('loket')) {
    return (
      CAMPUS_ZONE_COORDINATES.find((z) =>
        z.label.toLowerCase().includes('perpustakaan pusat')
      ) ?? FALLBACK_ZONE
    );
  }
  if (normalized.includes('koperasi')) {
    return (
      CAMPUS_ZONE_COORDINATES.find((z) =>
        z.label.toLowerCase().includes('koperasi')
      ) ?? FALLBACK_ZONE
    );
  }
  if (normalized.includes('kantin') || normalized.includes('student')) {
    return (
      CAMPUS_ZONE_COORDINATES.find((z) =>
        z.label.toLowerCase().includes('kantin')
      ) ?? FALLBACK_ZONE
    );
  }
  if (normalized.includes('masjid') || normalized.includes('ghazali')) {
    return (
      CAMPUS_ZONE_COORDINATES.find((z) =>
        z.label.toLowerCase().includes('masjid')
      ) ?? FALLBACK_ZONE
    );
  }
  if (normalized.includes('fasilkom')) {
    return CAMPUS_ZONE_COORDINATES[0];
  }

  return {
    ...FALLBACK_ZONE,
    label: locationLabel.trim(),
  };
}

/**
 * Calculates great-circle distance in meters between two GPS coordinates using Haversine formula.
 */
export function calculateDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const earthRadiusMeters = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Math.round(earthRadiusMeters * c);
}

export function formatDistanceLabel(distanceMeters: number): string {
  const safe = Math.max(0, Math.round(distanceMeters));
  if (safe < 1000) {
    return `${safe} m`;
  }
  const tenthsKm = Math.round(safe / 100) / 10;
  return `${tenthsKm.toFixed(1).replace('.', ',')} km`;
}

/**
 * Evaluates whether a user's current coordinate is within verification range of a meetup zone.
 */
export function evaluateMeetupProximity(
  userPoint: GeoPoint,
  locationLabel: string,
  customRadiusMeters?: number
): ProximityCheckResult {
  const zone = resolveMeetupZoneCoordinate(locationLabel);
  const radiusMeters = customRadiusMeters ?? zone.radiusMeters;
  const distanceMeters = calculateDistanceMeters(userPoint, zone);
  const withinRadius = distanceMeters <= radiusMeters;
  const walkingMinutes = Math.max(1, Math.round(distanceMeters / 75));

  let proximityTier: ProximityCheckResult['proximityTier'] = 'far';
  if (withinRadius) {
    proximityTier = 'at_spot';
  } else if (distanceMeters <= 250) {
    proximityTier = 'nearby';
  } else if (distanceMeters <= 1200) {
    proximityTier = 'approaching';
  }

  return {
    zoneLabel: locationLabel.trim() || zone.label,
    distanceMeters,
    withinRadius,
    radiusMeters,
    walkingMinutes,
    distanceLabel: formatDistanceLabel(distanceMeters),
    proximityTier,
  };
}

export function getCurrentWibTimeLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

/**
 * Creates a verified LocationVerificationProof object.
 */
export function createLocationVerificationProof(input: {
  zoneLabel: string;
  distanceMeters: number;
  source: 'gps' | 'indoor_confirm';
  accuracyMeters?: number;
}): LocationVerificationProof {
  return {
    zoneLabel: input.zoneLabel,
    distanceMeters: Math.max(0, Math.round(input.distanceMeters)),
    verifiedAt: getCurrentWibTimeLabel(),
    source: input.source,
    accuracyMeters: input.accuracyMeters
      ? Math.round(input.accuracyMeters)
      : undefined,
  };
}
