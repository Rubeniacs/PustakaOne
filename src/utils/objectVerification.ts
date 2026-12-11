export type PhotoObjectTarget = 'frontCover' | 'pageEdges' | 'ktm';

export interface DetectedObjectLabel {
  text: string;
  confidence: number;
}

export interface ImageQualityMetrics {
  width: number;
  height: number;
  meanLuminance: number; // 0..255
  contrastStdDev: number; // pixel brightness std dev
  sharpnessScore: number; // mean absolute Laplacian edge response
  edgeDensity: number; // ratio 0..1 of strong edges
  stripeScore: number; // ratio 0..1 of parallel horizontal/vertical edge alignment (useful for page edges & card borders)
}

export interface NativeVisionAnalysis {
  labels: DetectedObjectLabel[];
  recognizedText: string;
  textBlockCount: number;
}

export interface ObjectVerificationResult {
  valid: boolean;
  target: PhotoObjectTarget;
  badgeLabel: string;
  confidence: number; // 0..100
  reason: string;
  detectedSummary?: string;
}

const BOOK_POSITIVE_LABELS = new Set([
  'book',
  'publication',
  'paper',
  'paper product',
  'textbook',
  'novel',
  'magazine',
  'notebook',
  'document',
  'comic',
  'brochure',
  'poster',
  'reading',
  'library',
  'bookcase',
  'diary',
  'journal',
  'manual',
  'stationery',
  'binding',
  'page',
  'printing',
  'newspaper',
  'flyer',
  'encyclopedia',
  'dictionary',
  'catalog',
]);

const PAGE_EDGE_EXTRA_LABELS = new Set([
  'stack',
  'cardboard',
  'shelf',
  'shelving',
  'wood',
  'rectangle',
  'material property',
  'tableware',
  'box',
]);

const KTM_POSITIVE_LABELS = new Set([
  'identity document',
  'id card',
  'business card',
  'credit card',
  'document',
  'paper',
  'paper product',
  'card',
  'badge',
  'license',
  'passport',
  'driver license',
  'plastic',
  'rectangle',
  'font',
  'text',
  'screenshot',
  'ticket',
  'receipt',
  'label',
  'sign',
]);

const FORBIDDEN_UNRELATED_LABELS: Record<string, string> = {
  selfie: 'Selfie / Wajah',
  face: 'Wajah',
  smile: 'Wajah',
  person: 'Orang / Wajah',
  human: 'Orang',
  beard: 'Wajah',
  hair: 'Rambut / Wajah',
  eyelash: 'Wajah',
  food: 'Makanan',
  dish: 'Makanan',
  meal: 'Makanan',
  cuisine: 'Makanan',
  drink: 'Minuman',
  beverage: 'Minuman',
  bottle: 'Botol',
  cup: 'Gelas / Cangkir',
  mug: 'Gelas / Cangkir',
  coffee: 'Minuman',
  animal: 'Hewan',
  cat: 'Kucing',
  dog: 'Anjing',
  bird: 'Burung',
  pet: 'Hewan Peliharaan',
  car: 'Kendaraan',
  vehicle: 'Kendaraan',
  motorcycle: 'Motor',
  bicycle: 'Sepeda',
  shoe: 'Sepatu',
  footwear: 'Alas Kaki',
  sneakers: 'Sepatu',
  plant: 'Tanaman',
  flower: 'Bunga',
  tree: 'Pohon',
  leaf: 'Daun',
  sky: 'Langit',
  cloud: 'Langit / Awan',
  ceiling: 'Langit-langit',
  floor: 'Lantai',
  keyboard: 'Keyboard',
  laptop: 'Laptop',
  monitor: 'Layar Monitor',
  television: 'Layar TV',
  mouse: 'Mouse',
  chair: 'Kursi',
  couch: 'Sofa',
  bed: 'Kasur',
  pillow: 'Bantal',
  clothing: 'Pakaian',
  shirt: 'Baju',
  jeans: 'Celana',
  bag: 'Tas',
  backpack: 'Tas',
  eyewear: 'Kacamata',
  glasses: 'Kacamata',
  watch: 'Jam Tangan',
  wheel: 'Roda',
  tire: 'Ban',
  grass: 'Rumput',
  water: 'Air',
  insect: 'Serangga',
  toy: 'Mainan',
  musical: 'Alat Musik',
  guitar: 'Gitar',
  clock: 'Jam',
};

const KTM_KEYWORDS = [
  'unsri',
  'sriwijaya',
  'universitas',
  'kartu',
  'mahasiswa',
  'ktm',
  'nim',
  'fakultas',
  'jurusan',
  'prodi',
  'program',
  'studi',
  'angkatan',
  'palembang',
  'indralaya',
  'identitas',
  'student',
  'identity',
  'card',
  'fasilkom',
  'teknik',
  'ekonomi',
  'hukum',
  'kedokteran',
  'pertanian',
  'mipa',
  'fkip',
  'fisip',
  'fkm',
];

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractWords(value: string): string[] {
  return normalizeText(value)
    .split(' ')
    .filter((w) => w.length >= 2);
}

function findTopForbiddenLabel(
  labels: DetectedObjectLabel[],
  minConfidence = 0.58
): { raw: string; indo: string; confidence: number } | null {
  for (const label of labels) {
    if (label.confidence < minConfidence) continue;
    const key = label.text.trim().toLowerCase();
    if (FORBIDDEN_UNRELATED_LABELS[key]) {
      return {
        raw: label.text,
        indo: FORBIDDEN_UNRELATED_LABELS[key],
        confidence: label.confidence,
      };
    }
    for (const [fKey, indo] of Object.entries(FORBIDDEN_UNRELATED_LABELS)) {
      if (key.includes(fKey)) {
        return { raw: label.text, indo, confidence: label.confidence };
      }
    }
  }
  return null;
}

function findStrongestMatchingLabel(
  labels: DetectedObjectLabel[],
  allowedSet: Set<string>,
  minConfidence = 0.45
): DetectedObjectLabel | null {
  let best: DetectedObjectLabel | null = null;
  for (const label of labels) {
    if (label.confidence < minConfidence) continue;
    const lower = label.text.trim().toLowerCase();
    const matched =
      allowedSet.has(lower) ||
      Array.from(allowedSet).some(
        (allowed) => allowed.length >= 4 && lower.includes(allowed)
      );
    if (matched && (!best || label.confidence > best.confidence)) {
      best = label;
    }
  }
  return best;
}

/**
 * Evaluates image quality (lighting, contrast, blur/sharpness, non-blank) + native ML Kit
 * object labels & OCR text to ensure users cannot upload arbitrary/random photos.
 */
export function evaluateCapturedObject(input: {
  target: PhotoObjectTarget;
  quality: ImageQualityMetrics;
  nativeVision?: NativeVisionAnalysis | null;
  expectedBookTitle?: string;
  expectedUserName?: string;
}): ObjectVerificationResult {
  const { target, quality, nativeVision, expectedBookTitle } = input;

  // 1. Strict Image Quality Gate (runs on BOTH Android & Web)
  if (quality.width < 160 || quality.height < 160) {
    return {
      valid: false,
      target,
      badgeLabel: 'Resolusi Terlalu Kecil',
      confidence: 0,
      reason:
        'Foto ditolak: Resolusi gambar terlalu kecil. Ambil ulang foto objek fisik dengan jelas.',
    };
  }

  if (quality.meanLuminance < 26) {
    return {
      valid: false,
      target,
      badgeLabel: 'Foto Terlalu Gelap',
      confidence: 0,
      reason:
        'Foto ditolak: Gambar terlalu gelap atau lensa tertutup. Pastikan pencahayaan cukup lalu foto ulang.',
    };
  }

  if (quality.meanLuminance > 246 && quality.contrastStdDev < 14) {
    return {
      valid: false,
      target,
      badgeLabel: 'Foto Kosong / Silau',
      confidence: 0,
      reason:
        'Foto ditolak: Gambar terlalu terang/kosong sehingga objek tidak terlihat. Arahkan kamera langsung ke objek.',
    };
  }

  if (quality.contrastStdDev < 13 || quality.edgeDensity < 0.015) {
    return {
      valid: false,
      target,
      badgeLabel: 'Objek Tidak Terdeteksi',
      confidence: 0,
      reason:
        target === 'ktm'
          ? 'Foto ditolak: Permukaan tampak polos (seperti tembok/meja kosong), bukan KTM fisik. Arahkan kamera langsung ke kartu KTM.'
          : 'Foto ditolak: Gambar tampak polos (seperti tembok/langit-langit), bukan buku fisik. Arahkan kamera langsung ke buku.',
    };
  }

  if (quality.sharpnessScore < 5.5) {
    return {
      valid: false,
      target,
      badgeLabel: 'Foto Terlalu Buram',
      confidence: 0,
      reason:
        'Foto ditolak: Gambar terlalu buram/goyang sehingga kondisi objek tidak bisa diverifikasi. Fokuskan kamera lalu jepret ulang.',
    };
  }

  // 2. Native Android Google ML Kit Object + OCR Verification
  if (nativeVision) {
    const labels = [...nativeVision.labels].sort(
      (a, b) => b.confidence - a.confidence
    );
    const recognizedText = nativeVision.recognizedText || '';
    const normText = normalizeText(recognizedText);
    const words = extractWords(recognizedText);
    const topDetectedNames = labels
      .slice(0, 3)
      .map((l) => `${l.text} (${Math.round(l.confidence * 100)}%)`)
      .join(', ');

    if (target === 'frontCover') {
      const bookMatch = findStrongestMatchingLabel(labels, BOOK_POSITIVE_LABELS, 0.46);
      const forbidden = findTopForbiddenLabel(labels, 0.58);

      // Reject immediately if dominant unrelated object (e.g. face/selfie/cup/food/keyboard) with no real book match
      if (forbidden && (!bookMatch || forbidden.confidence > bookMatch.confidence + 0.12)) {
        return {
          valid: false,
          target,
          badgeLabel: `Bukan Buku (${forbidden.indo})`,
          confidence: 0,
          detectedSummary: topDetectedNames,
          reason: `Foto ditolak: Kamera mendeteksi "${forbidden.indo}", bukan Sampul Depan Buku. Arahkan kamera langsung ke sampul buku fisik.`,
        };
      }

      // Check title word match bonus
      const titleWords = expectedBookTitle
        ? extractWords(expectedBookTitle).filter((w) => w.length >= 3)
        : [];
      const matchedTitleWords = titleWords.filter((tw) => normText.includes(tw));
      const hasCoverText = words.length >= 2 && normText.replace(/\s/g, '').length >= 6;

      if (bookMatch) {
        const pct = Math.min(
          99,
          Math.round(bookMatch.confidence * 100 + (matchedTitleWords.length > 0 ? 6 : 0))
        );
        return {
          valid: true,
          target,
          badgeLabel:
            matchedTitleWords.length > 0
              ? `Sampul Cocok · ${pct}%`
              : `Buku Terdeteksi · ${pct}%`,
          confidence: pct,
          detectedSummary: topDetectedNames,
          reason:
            matchedTitleWords.length > 0
              ? 'Sampul depan buku dan judul terverifikasi oleh deteksi objek.'
              : 'Sampul depan buku fisik terverifikasi.',
        };
      }

      if (hasCoverText && !forbidden) {
        const pct = matchedTitleWords.length > 0 ? 88 : 76;
        return {
          valid: true,
          target,
          badgeLabel:
            matchedTitleWords.length > 0
              ? `Judul Terbaca · ${pct}%`
              : `Sampul Terdeteksi · ${pct}%`,
          confidence: pct,
          detectedSummary: topDetectedNames,
          reason: 'Teks sampul buku terdeteksi jelas pada foto.',
        };
      }

      return {
        valid: false,
        target,
        badgeLabel: 'Buku Tidak Terdeteksi',
        confidence: 0,
        detectedSummary: topDetectedNames,
        reason: topDetectedNames
          ? `Foto ditolak: Tidak terdeteksi sampul buku (terdeteksi: ${labels[0]?.text ?? 'objek lain'}). Pastikan seluruh sampul depan buku masuk ke bingkai kamera.`
          : 'Foto ditolak: Sampul depan buku tidak terdeteksi. Pastikan seluruh sampul buku terlihat jelas dan terang.',
      };
    }

    if (target === 'pageEdges') {
      const bookMatch = findStrongestMatchingLabel(labels, BOOK_POSITIVE_LABELS, 0.45);
      const edgeExtraMatch = findStrongestMatchingLabel(
        labels,
        PAGE_EDGE_EXTRA_LABELS,
        0.5
      );
      const forbidden = findTopForbiddenLabel(labels, 0.58);

      if (forbidden && !bookMatch) {
        return {
          valid: false,
          target,
          badgeLabel: `Bukan Buku (${forbidden.indo})`,
          confidence: 0,
          detectedSummary: topDetectedNames,
          reason: `Foto ditolak: Kamera mendeteksi "${forbidden.indo}", bukan Sisi Halaman Buku. Foto bagian tepi tumpukan kertas buku dari samping.`,
        };
      }

      if (bookMatch) {
        const pct = Math.min(99, Math.round(bookMatch.confidence * 100));
        return {
          valid: true,
          target,
          badgeLabel: `Sisi Buku · ${pct}%`,
          confidence: pct,
          detectedSummary: topDetectedNames,
          reason: 'Sisi halaman buku fisik terverifikasi.',
        };
      }

      if (edgeExtraMatch && quality.stripeScore >= 0.14 && !forbidden) {
        const pct = Math.min(90, Math.round(edgeExtraMatch.confidence * 100));
        return {
          valid: true,
          target,
          badgeLabel: `Tepi Halaman · ${pct}%`,
          confidence: pct,
          detectedSummary: topDetectedNames,
          reason: 'Tepi tumpukan halaman buku terverifikasi.',
        };
      }

      return {
        valid: false,
        target,
        badgeLabel: 'Sisi Buku Tidak Terdeteksi',
        confidence: 0,
        detectedSummary: topDetectedNames,
        reason: topDetectedNames
          ? `Foto ditolak: Tidak terdeteksi sisi halaman buku (terdeteksi: ${labels[0]?.text ?? 'objek lain'}). Arahkan kamera ke tepi halaman buku dari samping.`
          : 'Foto ditolak: Tepi halaman buku tidak terdeteksi. Pastikan ketebalan kertas/sisi buku tampak jelas.',
      };
    }

    // target === 'ktm'
    const cardMatch = findStrongestMatchingLabel(labels, KTM_POSITIVE_LABELS, 0.46);
    const forbidden = findTopForbiddenLabel(labels, 0.62);
    const matchedKeywords = KTM_KEYWORDS.filter((kw) => normText.includes(kw));
    const hasNimDigits = /\b\d{8,16}\b/.test(recognizedText.replace(/[\s.-]/g, ''));

    // Note: KTM cards contain a tiny student portrait photo, so allow "Person" ONLY if real KTM text/NIM is clearly read!
    if (
      forbidden &&
      !hasNimDigits &&
      matchedKeywords.length < 2 &&
      !cardMatch
    ) {
      return {
        valid: false,
        target,
        badgeLabel: `Bukan KTM (${forbidden.indo})`,
        confidence: 0,
        detectedSummary: topDetectedNames,
        reason: `Foto ditolak: Kamera mendeteksi "${forbidden.indo}", bukan KTM fisik Unsri. Foto seluruh kartu KTM di tempat terang.`,
      };
    }

    if (hasNimDigits || matchedKeywords.length >= 2) {
      const pct = hasNimDigits && matchedKeywords.length >= 1 ? 96 : 89;
      return {
        valid: true,
        target,
        badgeLabel: hasNimDigits ? `KTM & NIM Terbaca · ${pct}%` : `KTM Terdeteksi · ${pct}%`,
        confidence: pct,
        detectedSummary: topDetectedNames,
        reason: 'Kartu Tanda Mahasiswa (KTM) terverifikasi oleh deteksi objek & teks.',
      };
    }

    if (cardMatch && words.length >= 3 && (!forbidden || forbidden.raw.toLowerCase() === 'person')) {
      const pct = Math.min(86, Math.round(cardMatch.confidence * 100));
      return {
        valid: true,
        target,
        badgeLabel: `Kartu ID Terdeteksi · ${pct}%`,
        confidence: pct,
        detectedSummary: topDetectedNames,
        reason: 'Kartu identitas fisik terverifikasi.',
      };
    }

    return {
      valid: false,
      target,
      badgeLabel: 'KTM Tidak Terdeteksi',
      confidence: 0,
      detectedSummary: topDetectedNames,
      reason:
        'Foto ditolak: Tidak terdeteksi kartu KTM atau teks identitas mahasiswa (NIM/Unsri). Pastikan seluruh kartu KTM berada dalam bingkai dan tulisan terbaca jelas.',
    };
  }

  // 3. Web Browser Fallback (No Native ML Kit — strict Canvas CV structural & texture check)
  if (quality.edgeDensity < 0.035) {
    return {
      valid: false,
      target,
      badgeLabel: 'Detail Objek Kurang Jelas',
      confidence: 0,
      reason:
        target === 'ktm'
          ? 'Foto ditolak: Tidak terdeteksi tepi kartu dan detail teks KTM. Unggah foto kartu KTM yang jelas.'
          : 'Foto ditolak: Tidak terdeteksi detail fisik buku yang cukup jelas. Foto langsung objek buku dengan fokus tajam.',
    };
  }

  const webLabel =
    target === 'ktm'
      ? 'KTM Terverifikasi'
      : target === 'frontCover'
      ? 'Sampul Terverifikasi'
      : 'Sisi Buku Terverifikasi';

  return {
    valid: true,
    target,
    badgeLabel: webLabel,
    confidence: 80,
    reason: 'Kualitas & struktur objek pada foto terverifikasi.',
  };
}
