import {
  BarcodeFormat,
  BarcodeScanner,
} from '@capacitor-mlkit/barcode-scanning';
import type { BookCategory } from '../../types/pustaka';
import { lookupIsbnPreset } from '../../utils/catalogCopies';
import { isNativeAndroid, isNativePlatform } from './platform';

export interface IsbnBookMetadata {
  isbn: string;
  title: string;
  author: string;
  category: Exclude<BookCategory, 'Semua'>;
  suggestedDeposit: number;
  source: 'google_books' | 'openlibrary' | 'local_preset';
}

function mapRawCategoryToPustaka(
  rawCategories?: string[]
): Exclude<BookCategory, 'Semua'> {
  const joined = (rawCategories ?? []).join(' ').toLowerCase();
  if (
    joined.includes('computer') ||
    joined.includes('software') ||
    joined.includes('technology') ||
    joined.includes('programming')
  ) {
    return 'Teknologi';
  }
  if (joined.includes('econom')) return 'Ekonomi';
  if (joined.includes('business') || joined.includes('finance')) return 'Bisnis';
  if (joined.includes('philosoph') || joined.includes('ethics')) return 'Filsafat';
  if (
    joined.includes('history') ||
    joined.includes('politic') ||
    joined.includes('social')
  ) {
    return 'Sejarah & Politik';
  }
  if (joined.includes('fiction') || joined.includes('novel') || joined.includes('literat')) {
    return 'Fiksi';
  }
  return 'Pengembangan Diri';
}

/**
 * Opens the native Android Google ML Kit barcode scanner to scan an ISBN-13 / ISBN-10 barcode.
 */
export async function scanIsbnBarcodeNative(): Promise<{
  isbn: string | null;
  error?: string;
}> {
  if (!isNativePlatform()) {
    return {
      isbn: null,
      error:
        'Scanner ML Kit aktif di perangkat Android asli. Gunakan input ISBN manual di browser.',
    };
  }

  try {
    if (isNativeAndroid()) {
      const moduleStatus =
        await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
      if (!moduleStatus.available) {
        await BarcodeScanner.installGoogleBarcodeScannerModule();
      }
    }

    const perm = await BarcodeScanner.checkPermissions();
    if (perm.camera !== 'granted') {
      const requested = await BarcodeScanner.requestPermissions();
      if (requested.camera !== 'granted') {
        return {
          isbn: null,
          error: 'Izin kamera diperlukan untuk memindai barcode ISBN.',
        };
      }
    }

    const result = await BarcodeScanner.scan({
      formats: [BarcodeFormat.Ean13, BarcodeFormat.Ean8, BarcodeFormat.UpcA],
    });

    const raw = result.barcodes[0]?.rawValue?.replace(/\D/g, '') ?? '';
    if (!raw) {
      return { isbn: null };
    }

    return { isbn: raw };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.toLowerCase().includes('cancel')) {
      return { isbn: null };
    }
    return {
      isbn: null,
      error: `Gagal membuka scanner ML Kit: ${message}`,
    };
  }
}

/**
 * Resolves ISBN metadata using live Google Books API -> OpenLibrary API -> local ISBN preset fallback.
 */
export async function lookupIsbnLive(
  rawIsbn: string
): Promise<IsbnBookMetadata | null> {
  const cleanIsbn = rawIsbn.replace(/[^0-9Xx]/g, '').trim();
  if (cleanIsbn.length < 10) return null;

  // 1. Try Google Books API
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(cleanIsbn)}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        items?: Array<{
          volumeInfo?: {
            title?: string;
            authors?: string[];
            categories?: string[];
          };
        }>;
      };
      const info = json.items?.[0]?.volumeInfo;
      if (info?.title) {
        return {
          isbn: cleanIsbn,
          title: info.title,
          author: info.authors?.[0] || 'Penulis Tidak Diketahui',
          category: mapRawCategoryToPustaka(info.categories),
          suggestedDeposit: 50000,
          source: 'google_books',
        };
      }
    }
  } catch {
    // Fallback to OpenLibrary
  }

  // 2. Try OpenLibrary API
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(cleanIsbn)}&format=json&jscmd=data`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as Record<
        string,
        {
          title?: string;
          authors?: Array<{ name?: string }>;
          subjects?: Array<{ name?: string }>;
        }
      >;
      const entry = json[`ISBN:${cleanIsbn}`];
      if (entry?.title) {
        return {
          isbn: cleanIsbn,
          title: entry.title,
          author: entry.authors?.[0]?.name || 'Penulis Tidak Diketahui',
          category: mapRawCategoryToPustaka(
            entry.subjects?.map((s) => s.name ?? '')
          ),
          suggestedDeposit: 50000,
          source: 'openlibrary',
        };
      }
    }
  } catch {
    // Fallback to local presets
  }

  // 3. Fallback to curated local presets
  const preset = lookupIsbnPreset(cleanIsbn);
  if (preset) {
    return {
      isbn: preset.isbn,
      title: preset.title,
      author: preset.author,
      category: preset.category,
      suggestedDeposit: preset.suggestedDeposit,
      source: 'local_preset',
    };
  }

  return null;
}
