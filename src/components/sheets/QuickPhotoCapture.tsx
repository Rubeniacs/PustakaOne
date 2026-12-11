import { useRef, useState, type ChangeEvent } from 'react';
import { AlertCircle, Camera, Check, Loader2, ShieldCheck, Upload } from 'lucide-react';
import type { HandoverPhotoItem, HandoverPhotoProof } from '../../types/pustaka';
import { countUploadedHandoverPhotos } from '../../utils/communityRules';
import { captureNativePhoto } from '../../services/native/cameraService';
import { verifyPhotoObject } from '../../services/native/objectDetectionService';
import { isNativePlatform } from '../../services/native/platform';

interface QuickPhotoCaptureProps {
  title: string;
  bookTitle: string;
  coverBg: string;
  coverAccent: string;
  value: HandoverPhotoProof;
  onChange: (next: HandoverPhotoProof) => void;
  testIdPrefix?: string;
}

function getCurrentWibLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

export function QuickPhotoCapture({
  title,
  bookTitle,
  coverBg,
  coverAccent,
  value,
  onChange,
  testIdPrefix = 'handover-photo',
}: QuickPhotoCaptureProps) {
  const frontInputRef = useRef<HTMLInputElement>(null);
  const edgesInputRef = useRef<HTMLInputElement>(null);
  const [analyzingSlot, setAnalyzingSlot] = useState<'frontCover' | 'pageEdges' | null>(
    null
  );
  const [rejectionNotice, setRejectionNotice] = useState<string | null>(null);
  const uploadedCount = countUploadedHandoverPhotos(value);
  const isComplete = uploadedCount === 2;

  const verifyAndAcceptPhoto = async (
    slot: 'frontCover' | 'pageEdges',
    dataUrl: string,
    source: 'camera' | 'upload'
  ) => {
    setAnalyzingSlot(slot);
    setRejectionNotice(null);
    try {
      const verdict = await verifyPhotoObject(dataUrl, slot, { bookTitle });
      if (!verdict.valid) {
        setRejectionNotice(verdict.reason);
        return;
      }

      const item: HandoverPhotoItem = {
        previewUrl: dataUrl,
        capturedAt: getCurrentWibLabel(),
        source,
        detectedLabel: verdict.badgeLabel,
        verifiedConfidence: verdict.confidence,
      };
      onChange({ ...value, [slot]: item });
    } catch {
      setRejectionNotice(
        'Gagal mendeteksi objek pada foto. Pastikan kamera fokus ke buku fisik lalu coba lagi.'
      );
    } finally {
      setAnalyzingSlot(null);
    }
  };

  const handleInstantCapture = async (slot: 'frontCover' | 'pageEdges') => {
    const targetRef = slot === 'frontCover' ? frontInputRef : edgesInputRef;
    setRejectionNotice(null);

    if (isNativePlatform()) {
      setAnalyzingSlot(slot);
      try {
        const nativeItem = await captureNativePhoto('camera');
        if (!nativeItem?.previewUrl) {
          setAnalyzingSlot(null);
          return;
        }
        await verifyAndAcceptPhoto(slot, nativeItem.previewUrl, 'camera');
      } catch {
        setAnalyzingSlot(null);
        targetRef.current?.click();
      }
      return;
    }

    // Web browser: always trigger real camera/file input (never accept fake blank photo)
    targetRef.current?.click();
  };

  const handleGalleryPick = async (
    slot: 'frontCover' | 'pageEdges',
    inputRef: typeof frontInputRef
  ) => {
    setRejectionNotice(null);
    if (isNativePlatform()) {
      setAnalyzingSlot(slot);
      try {
        const nativeItem = await captureNativePhoto('gallery');
        if (!nativeItem?.previewUrl) {
          setAnalyzingSlot(null);
          return;
        }
        await verifyAndAcceptPhoto(slot, nativeItem.previewUrl, 'upload');
      } catch {
        setAnalyzingSlot(null);
        inputRef.current?.click();
      }
      return;
    }
    inputRef.current?.click();
  };

  const handleFileChange = (
    slot: 'frontCover' | 'pageEdges',
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      void verifyAndAcceptPhoto(slot, result, 'upload');
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const slots: Array<{
    key: 'frontCover' | 'pageEdges';
    label: string;
    hint: string;
    ref: typeof frontInputRef;
  }> = [
    {
      key: 'frontCover',
      label: '1. Sampul Depan',
      hint: 'Arahkan ke sampul buku',
      ref: frontInputRef,
    },
    {
      key: 'pageEdges',
      label: '2. Sisi Halaman',
      hint: 'Foto tepi kertas buku',
      ref: edgesInputRef,
    },
  ];

  return (
    <div
      data-testid={`${testIdPrefix}-module`}
      className="rounded-2xl bg-alabaster border border-hairline p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-obsidian flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-forest shrink-0" />
            <span className="truncate">{title}</span>
          </div>
          <p className="text-[10px] text-slate-muted mt-0.5">
            Kamera otomatis mendeteksi objek buku fisik &amp; menolak foto buram/bukan buku.
          </p>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 whitespace-nowrap ${
            isComplete
              ? 'bg-mint text-forest'
              : 'bg-terracotta-soft text-terracotta'
          }`}
        >
          {uploadedCount}/2 Foto
        </span>
      </div>

      {rejectionNotice && (
        <div
          role="alert"
          data-testid={`${testIdPrefix}-rejection`}
          className="rounded-xl bg-crimson-soft border border-crimson/25 px-3 py-2 flex items-start gap-2 text-[10.5px] font-semibold text-crimson leading-snug"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{rejectionNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {slots.map((slot) => {
          const item = value[slot.key];
          const isChecking = analyzingSlot === slot.key;
          return (
            <div
              key={slot.key}
              className={`rounded-xl border p-2 transition-colors ${
                item
                  ? 'bg-surface border-forest/35'
                  : 'bg-surface/80 border-dashed border-obsidian/20'
              }`}
            >
              <input
                ref={slot.ref}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                aria-label={`Unggah foto ${slot.label}`}
                onChange={(e) => handleFileChange(slot.key, e)}
              />

              {/* Preview Box */}
              <div className="relative h-[78px] w-full rounded-lg overflow-hidden bg-alabaster border border-hairline flex items-center justify-center">
                {isChecking ? (
                  <div className="text-center px-1.5">
                    <Loader2 className="w-4 h-4 text-forest animate-spin mx-auto" />
                    <div className="text-[9px] font-bold text-forest mt-1 leading-tight">
                      Mendeteksi objek...
                    </div>
                  </div>
                ) : item ? (
                  item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={`${slot.label} ${bookTitle}`}
                      className="w-full h-full object-cover"
                    />
                  ) : slot.key === 'frontCover' ? (
                    <div
                      className="w-full h-full p-2 flex flex-col justify-between text-left relative"
                      style={{ backgroundColor: coverBg }}
                    >
                      <div
                        className="w-6 h-0.5 rounded-full"
                        style={{ backgroundColor: coverAccent }}
                      />
                      <div className="font-serif text-[8.5px] font-bold text-white line-clamp-2 leading-tight">
                        {bookTitle}
                      </div>
                      <span className="text-[7px] font-mono text-white/80">
                        CAM · {item.capturedAt}
                      </span>
                    </div>
                  ) : (
                    <div className="w-full h-full bg-[#EFECE4] p-2 flex flex-col justify-between relative">
                      <div className="flex-1 flex flex-col justify-center gap-[2.5px] px-1">
                        {[0, 1, 2, 3, 4, 5].map((line) => (
                          <div
                            key={line}
                            className="h-[2px] w-full rounded-full bg-obsidian/20"
                          />
                        ))}
                      </div>
                      <span className="text-[7px] font-mono font-semibold text-obsidian/70">
                        SISI HAL · {item.capturedAt}
                      </span>
                    </div>
                  )
                ) : (
                  <div className="text-center px-1.5">
                    <Camera className="w-4 h-4 text-slate-muted/75 mx-auto" />
                    <div className="text-[9.5px] text-slate-muted mt-1 leading-tight">
                      {slot.hint}
                    </div>
                  </div>
                )}

                {item && !isChecking && (
                  <>
                    <span
                      className="absolute top-1 right-1 w-4 h-4 rounded-full bg-forest text-white flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    {item.detectedLabel && (
                      <span className="absolute bottom-1 left-1 right-1 px-1.5 py-0.5 rounded bg-forest/90 text-white text-[8px] font-bold truncate flex items-center gap-0.5">
                        <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{item.detectedLabel}</span>
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="mt-1.5">
                <div className="text-[10.5px] font-bold text-obsidian truncate">
                  {slot.label}
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    data-testid={`${testIdPrefix}-snap-${slot.key}`}
                    disabled={analyzingSlot !== null}
                    onClick={() => void handleInstantCapture(slot.key)}
                    className={`tactile flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold whitespace-nowrap inline-flex items-center justify-center gap-1 ${
                      item
                        ? 'bg-mint text-forest'
                        : 'bg-forest text-white hover:bg-forest-hover'
                    }`}
                  >
                    {isChecking ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : item ? (
                      'Foto Ulang'
                    ) : (
                      'Ambil Foto'
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={analyzingSlot !== null}
                    onClick={() => void handleGalleryPick(slot.key, slot.ref)}
                    aria-label={`Pilih file ${slot.label}`}
                    title="Unggah dari galeri"
                    className="tactile w-7 h-7 rounded-lg border border-hairline bg-alabaster hover:border-forest text-slate-muted hover:text-forest flex items-center justify-center shrink-0"
                  >
                    <Upload className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
