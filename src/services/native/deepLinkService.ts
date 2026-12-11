import { App as CapApp, type URLOpenListenerEvent } from '@capacitor/app';
import type { ActiveTab } from '../../types/pustaka';
import { isNativePlatform } from './platform';

export type ParsedDeepLink =
  | { kind: 'book'; bookId: number }
  | { kind: 'tab'; tab: ActiveTab }
  | { kind: 'qris'; amount?: number }
  | { kind: 'unknown'; raw: string };

const VALID_TABS: ActiveTab[] = [
  'beranda',
  'pinjaman',
  'komunitas',
  'ulasan',
  'pustakawan',
  'koleksi',
  'dampak',
  'profil',
];

/**
 * Parses deep link URLs such as:
 * - pustakaone://book/12
 * - pustakaone://tab/pinjaman
 * - pustakaone://qris?amount=50000
 * - https://pustakaone.id/book/12
 * - /pinjaman
 */
export function parseDeepLinkUrl(rawUrl: string): ParsedDeepLink {
  try {
    let pathPart = rawUrl.trim();
    let searchParams = new URLSearchParams();

    if (pathPart.includes('://')) {
      const url = new URL(pathPart);
      searchParams = url.searchParams;
      // For custom scheme pustakaone://book/12 -> host='book', pathname='/12'
      if (url.protocol === 'pustakaone:') {
        pathPart = `/${url.host}${url.pathname}`;
      } else {
        pathPart = url.pathname;
      }
    } else if (pathPart.includes('?')) {
      const [p, qs] = pathPart.split('?');
      pathPart = p;
      searchParams = new URLSearchParams(qs);
    }

    const segments = pathPart
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean);

    if (segments[0] === 'book' && segments[1]) {
      const bookId = Number(segments[1]);
      if (Number.isFinite(bookId) && bookId > 0) {
        return { kind: 'book', bookId };
      }
    }

    if (segments[0] === 'tab' && segments[1]) {
      const tab = segments[1] as ActiveTab;
      if (VALID_TABS.includes(tab)) {
        return { kind: 'tab', tab };
      }
    }

    if (segments[0] && VALID_TABS.includes(segments[0] as ActiveTab)) {
      return { kind: 'tab', tab: segments[0] as ActiveTab };
    }

    if (segments[0] === 'qris') {
      const amt = Number(searchParams.get('amount') ?? '');
      return {
        kind: 'qris',
        amount: Number.isFinite(amt) && amt >= 10000 ? amt : undefined,
      };
    }
  } catch {
    // ignore malformed URL
  }
  return { kind: 'unknown', raw: rawUrl };
}

/**
 * Subscribes to Android App Links / custom scheme URLs and Android hardware Back button.
 */
export async function initNativeAppListeners(options: {
  onDeepLink: (parsed: ParsedDeepLink) => void;
  onHardwareBack: () => boolean; // return true if handled inside app, false to exit
}): Promise<() => void> {
  if (!isNativePlatform()) {
    return () => {};
  }

  try {
    const launch = await CapApp.getLaunchUrl();
    if (launch?.url) {
      const parsed = parseDeepLinkUrl(launch.url);
      if (parsed.kind !== 'unknown') {
        options.onDeepLink(parsed);
      }
    }

    const urlListener = await CapApp.addListener(
      'appUrlOpen',
      (event: URLOpenListenerEvent) => {
        if (!event.url) return;
        const parsed = parseDeepLinkUrl(event.url);
        if (parsed.kind !== 'unknown') {
          options.onDeepLink(parsed);
        }
      }
    );

    const backListener = await CapApp.addListener('backButton', () => {
      const handled = options.onHardwareBack();
      if (!handled) {
        void CapApp.exitApp();
      }
    });

    return () => {
      void urlListener.remove();
      void backListener.remove();
    };
  } catch {
    return () => {};
  }
}
