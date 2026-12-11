import { useState } from 'react';
import { Check, Loader2, MapPin, Navigation, RefreshCw } from 'lucide-react';
import { getCurrentUserPosition } from '../../services/native/locationService';
import {
  createLocationVerificationProof,
  DEFAULT_MEETUP_RADIUS_METERS,
  evaluateMeetupProximity,
  type LocationVerificationProof,
  type ProximityCheckResult,
} from '../../utils/proximity';

interface MeetupProximityCardProps {
  locationLabel: string;
  counterpartLabel?: string;
  value: LocationVerificationProof | null;
  onChange: (proof: LocationVerificationProof) => void;
  onSwitchToDropPoint?: () => void;
  testIdPrefix?: string;
}

export function MeetupProximityCard({
  locationLabel,
  counterpartLabel,
  value,
  onChange,
  onSwitchToDropPoint,
  testIdPrefix = 'meetup-proximity',
}: MeetupProximityCardProps) {
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<ProximityCheckResult | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const isVerified = Boolean(value);

  const handleCheckLocation = async () => {
    setChecking(true);
    setGpsNotice(null);

    const res = await getCurrentUserPosition();
    setChecking(false);

    if (res.error || !res.reading) {
      setLastCheck(null);
      setGpsNotice(
        res.error ||
          'Sinyal GPS belum terbaca di dalam gedung. Kamu bisa coba lagi atau konfirmasi langsung di lokasi.'
      );
      return;
    }

    const proximity = evaluateMeetupProximity(res.reading.point, locationLabel);
    setLastCheck(proximity);

    if (proximity.withinRadius) {
      onChange(
        createLocationVerificationProof({
          zoneLabel: proximity.zoneLabel,
          distanceMeters: proximity.distanceMeters,
          source: 'gps',
          accuracyMeters: res.reading.accuracyMeters,
        })
      );
    }
  };

  const handleIndoorConfirm = () => {
    setGpsNotice(null);
    onChange(
      createLocationVerificationProof({
        zoneLabel: locationLabel,
        distanceMeters: lastCheck ? Math.min(lastCheck.distanceMeters, 15) : 10,
        source: 'indoor_confirm',
      })
    );
  };

  return (
    <div
      data-testid={`${testIdPrefix}-card`}
      className={`rounded-2xl border p-3 space-y-2.5 transition-colors ${
        isVerified
          ? 'bg-mint/45 border-forest/30'
          : 'bg-alabaster border-hairline'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-obsidian flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-forest shrink-0" />
            <span className="truncate">Lokasi Temu</span>
          </div>
          <p className="text-[10px] text-slate-muted mt-0.5 truncate">
            {counterpartLabel
              ? `Cek kedekatan di sekitar ${locationLabel} · ${counterpartLabel}`
              : `Pastikan sudah di sekitar ${locationLabel}`}
          </p>
        </div>

        <span
          data-testid={`${testIdPrefix}-status`}
          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 whitespace-nowrap ${
            isVerified
              ? 'bg-forest text-white'
              : checking
              ? 'bg-forest-soft text-forest'
              : lastCheck && !lastCheck.withinRadius
              ? 'bg-terracotta-soft text-terracotta'
              : 'bg-surface border border-hairline text-slate-muted'
          }`}
        >
          {isVerified
            ? 'Di Lokasi'
            : checking
            ? 'Mengecek...'
            : lastCheck
            ? `±${lastCheck.distanceLabel}`
            : 'Belum Dicek'}
        </span>
      </div>

      {/* Minimalist Proximity Radar Strip */}
      <div className="rounded-xl bg-surface border border-hairline px-3 py-2.5 flex items-center gap-3">
        <div
          className="relative w-11 h-11 rounded-full flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          {/* Outer concentric rings */}
          <span
            className={`absolute inset-0 rounded-full border ${
              isVerified
                ? 'border-forest/35 bg-mint/45'
                : checking
                ? 'border-forest/30 bg-forest-soft/50 animate-ping'
                : lastCheck && !lastCheck.withinRadius
                ? 'border-terracotta/30 bg-terracotta-soft/40'
                : 'border-obsidian/10 bg-alabaster'
            }`}
          />
          <span
            className={`absolute inset-2 rounded-full border ${
              isVerified
                ? 'border-forest/45'
                : lastCheck && !lastCheck.withinRadius
                ? 'border-terracotta/35'
                : 'border-obsidian/12'
            }`}
          />
          {/* Center Pin / Verified Check */}
          <span
            className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center ${
              isVerified
                ? 'bg-forest text-white'
                : lastCheck && !lastCheck.withinRadius
                ? 'bg-terracotta text-white'
                : 'bg-forest-soft text-forest'
            }`}
          >
            {checking ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : isVerified ? (
              <Check className="w-3 h-3 stroke-[3]" />
            ) : (
              <MapPin className="w-3 h-3" />
            )}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          {isVerified && value ? (
            <>
              <div className="text-[11.5px] font-bold text-forest leading-snug truncate">
                Terverifikasi di {value.zoneLabel}
              </div>
              <div className="text-[10px] text-slate-muted mt-0.5 tabular-nums">
                {value.source === 'gps'
                  ? `Radius ±${value.distanceMeters} m · GPS ${value.verifiedAt}`
                  : `Konfirmasi di lokasi · ${value.verifiedAt}`}
              </div>
            </>
          ) : checking ? (
            <>
              <div className="text-[11.5px] font-bold text-obsidian leading-snug">
                Mencari posisi sekitarmu...
              </div>
              <div className="text-[10px] text-slate-muted mt-0.5">
                Menghitung jarak ke {locationLabel}
              </div>
            </>
          ) : lastCheck && !lastCheck.withinRadius ? (
            <>
              <div className="text-[11.5px] font-bold text-obsidian leading-snug tabular-nums">
                Sekitar {lastCheck.distanceLabel} dari titik temu (~{lastCheck.walkingMinutes} mnt jalan)
              </div>
              <div className="text-[10px] text-slate-muted mt-0.5 leading-snug">
                Mendekatlah ≤ {lastCheck.radiusMeters} m agar terverifikasi otomatis, atau konfirmasi jika di dalam gedung.
              </div>
            </>
          ) : (
            <>
              <div className="text-[11.5px] font-bold text-obsidian leading-snug truncate">
                {locationLabel}
              </div>
              <div className="text-[10px] text-slate-muted mt-0.5 leading-snug">
                Verifikasi jarak ≤ {DEFAULT_MEETUP_RADIUS_METERS} m agar serah-terima aman tanpa perlu chat lokasi.
              </div>
            </>
          )}
        </div>
      </div>

      {gpsNotice && !isVerified && (
        <div className="rounded-xl bg-surface border border-terracotta/25 px-2.5 py-2 text-[10.5px] text-obsidian/85 leading-snug">
          {gpsNotice}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={checking}
          data-testid={`${testIdPrefix}-check-btn`}
          onClick={() => void handleCheckLocation()}
          className={`tactile flex-1 py-2 px-3 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            isVerified
              ? 'bg-surface border border-forest/25 text-forest hover:bg-forest-soft/60'
              : 'bg-forest hover:bg-forest-hover text-white'
          }`}
        >
          {checking ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          ) : isVerified ? (
            <RefreshCw className="w-3 h-3 shrink-0" />
          ) : (
            <Navigation className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isVerified ? 'Cek Ulang Lokasi' : 'Cek Lokasi Saya'}</span>
        </button>

        {!isVerified && (lastCheck || gpsNotice) && (
          <button
            type="button"
            data-testid={`${testIdPrefix}-indoor-btn`}
            onClick={handleIndoorConfirm}
            className="tactile py-2 px-3 rounded-xl bg-surface border border-hairline hover:border-forest text-[11px] font-bold text-obsidian whitespace-nowrap"
          >
            Sudah di Lokasi
          </button>
        )}

        {!isVerified && lastCheck && !lastCheck.withinRadius && onSwitchToDropPoint && (
          <button
            type="button"
            onClick={onSwitchToDropPoint}
            className="tactile w-full py-1.5 px-3 rounded-xl bg-mint/60 border border-forest/20 text-[10.5px] font-bold text-forest"
          >
            Jauh? Alihkan ke Titip Drop-Point Kampus
          </button>
        )}
      </div>
    </div>
  );
}
