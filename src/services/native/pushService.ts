import {
  PushNotifications,
  type ActionPerformed,
  type PushNotificationSchema,
  type Token,
} from '@capacitor/push-notifications';
import { isNativeAndroid, isNativePlatform } from './platform';

export const ANDROID_NOTIFICATION_CHANNELS = [
  {
    id: 'pustaka_urgent_handover',
    name: 'Serah-Terima & Permintaan',
    description:
      'Notifikasi permintaan pinjam baru, status OTW/Tiba, dan serah-terima Drop-Point.',
    importance: 5 as const,
    visibility: 1 as const,
    vibration: true,
    sound: 'default',
  },
  {
    id: 'pustaka_escrow_deadline',
    name: 'Escrow QRIS & Tenggat',
    description:
      'Pengingat H-2, H-1, Hari H pengembalian, mutasi QRIS, dan status mediasi.',
    importance: 4 as const,
    visibility: 1 as const,
    vibration: true,
    sound: 'default',
  },
  {
    id: 'pustaka_community',
    name: 'Komunitas & Request Buku',
    description:
      'Pemberitahuan ketika request buku terpenuhi dan interaksi komunitas.',
    importance: 3 as const,
    visibility: 0 as const,
    vibration: false,
  },
  {
    id: 'pustaka_editorial',
    name: 'Ulasan & Kurasi Editorial',
    description:
      'Ajakan menulis ulasan pasca-pengembalian dan pembaruan status kurasi.',
    importance: 3 as const,
    visibility: 0 as const,
    vibration: false,
  },
];

export interface PushNotificationCallbacks {
  onToken?: (token: string) => void;
  onForegroundNotification?: (title: string, body: string) => void;
  onDeepLinkRoute?: (route: string) => void;
}

/**
 * Initializes Android FCM Push Notifications + all 4 official PustakaOne Notification Channels.
 * Returns a cleanup function that removes listeners.
 */
export async function initNativePushNotifications(
  callbacks: PushNotificationCallbacks
): Promise<() => void> {
  if (!isNativePlatform()) {
    return () => {};
  }

  try {
    if (isNativeAndroid()) {
      for (const ch of ANDROID_NOTIFICATION_CHANNELS) {
        await PushNotifications.createChannel(ch);
      }
    }

    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      return () => {};
    }

    const regListener = await PushNotifications.addListener(
      'registration',
      (token: Token) => {
        callbacks.onToken?.(token.value);
      }
    );

    const errListener = await PushNotifications.addListener(
      'registrationError',
      (err) => {
        console.warn('[PustakaOne FCM] Registration error:', err);
      }
    );

    const recvListener = await PushNotifications.addListener(
      'pushNotificationReceived',
      (notification: PushNotificationSchema) => {
        const title = notification.title || 'PustakaOne';
        const body = notification.body || '';
        if (body) {
          callbacks.onForegroundNotification?.(title, body);
        }
      }
    );

    const actionListener = await PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (action: ActionPerformed) => {
        const route = action.notification.data?.route;
        if (typeof route === 'string' && route.trim()) {
          callbacks.onDeepLinkRoute?.(route.trim());
        }
      }
    );

    try {
      await PushNotifications.register();
    } catch (pushErr) {
      console.warn('[PustakaOne FCM] PushNotifications.register skipped (Firebase not configured):', pushErr);
    }

    return () => {
      void regListener.remove();
      void errListener.remove();
      void recvListener.remove();
      void actionListener.remove();
    };
  } catch (err) {
    console.warn('[PustakaOne FCM] Init skipped:', err);
    return () => {};
  }
}
