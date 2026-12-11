import { Geolocation } from '@capacitor/geolocation';
import type { GeoPoint } from '../../utils/proximity';
import { isNativePlatform } from './platform';

export interface NativeLocationReading {
  point: GeoPoint;
  accuracyMeters: number;
}

/**
 * Reads the user's real GPS position using @capacitor/geolocation on Android/iOS
 * or navigator.geolocation on Web browsers.
 */
export async function getCurrentUserPosition(
  timeoutMs = 8000
): Promise<{ reading?: NativeLocationReading; error?: string }> {
  try {
    if (isNativePlatform()) {
      const perm = await Geolocation.checkPermissions();
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        const requested = await Geolocation.requestPermissions();
        if (
          requested.location !== 'granted' &&
          requested.coarseLocation !== 'granted'
        ) {
          return {
            error: 'Izin lokasi diperlukan agar sistem bisa mengecek jarak ke titik temu.',
          };
        }
      }

      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15000,
      });

      return {
        reading: {
          point: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          },
          accuracyMeters: pos.coords.accuracy || 15,
        },
      };
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return {
        error: 'Perangkat ini tidak mendukung GPS otomatis.',
      };
    }

    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15000,
      });
    });

    return {
      reading: {
        point: {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        },
        accuracyMeters: pos.coords.accuracy || 20,
      },
    };
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 1) {
      return {
        error: 'Izin lokasi ditolak. Aktifkan izin lokasi atau konfirmasi di tempat.',
      };
    }
    return {
      error:
        'Sinyal GPS belum terbaca (mis. di dalam gedung). Coba lagi atau konfirmasi kehadiran di lokasi.',
    };
  }
}
