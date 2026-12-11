import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import type { HandoverPhotoItem } from '../../types/pustaka';
import { isNativePlatform } from './platform';

function getCurrentWibLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

/**
 * Captures a real photo using the native Android camera (via @capacitor/camera)
 * or opens the photo gallery. Returns null if the user cancels.
 */
export async function captureNativePhoto(
  mode: 'camera' | 'gallery' = 'camera'
): Promise<HandoverPhotoItem | null> {
  if (!isNativePlatform()) {
    return null;
  }

  try {
    const permissions = await Camera.checkPermissions();
    if (
      (mode === 'camera' && permissions.camera !== 'granted') ||
      (mode === 'gallery' && permissions.photos !== 'granted')
    ) {
      await Camera.requestPermissions({
        permissions: [mode === 'camera' ? 'camera' : 'photos'],
      });
    }

    const photo = await Camera.getPhoto({
      quality: 80,
      width: 1280,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source:
        mode === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      saveToGallery: false,
      promptLabelHeader: 'Ambil Foto PustakaOne',
      promptLabelPhoto: 'Dari Galeri',
      promptLabelPicture: 'Ambil Foto',
    });

    if (!photo.dataUrl) {
      return null;
    }

    return {
      previewUrl: photo.dataUrl,
      capturedAt: getCurrentWibLabel(),
      source: mode === 'camera' ? 'camera' : 'upload',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (
      message.toLowerCase().includes('cancel') ||
      message.toLowerCase().includes('dismiss')
    ) {
      return null;
    }
    throw err;
  }
}
