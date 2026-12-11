import { registerPlugin } from '@capacitor/core';
import {
  evaluateCapturedObject,
  type ImageQualityMetrics,
  type NativeVisionAnalysis,
  type ObjectVerificationResult,
  type PhotoObjectTarget,
} from '../../utils/objectVerification';
import { isNativePlatform } from './platform';

interface ObjectDetectorPluginInterface {
  analyzeImage(options: { base64: string }): Promise<
    NativeVisionAnalysis & { width: number; height: number }
  >;
}

const ObjectDetector =
  registerPlugin<ObjectDetectorPluginInterface>('ObjectDetector');

/**
 * Computes real luminance, contrast, Laplacian sharpness, edge density, and stripe alignment
 * directly from an image dataUrl on an offscreen HTML5 canvas.
 */
async function analyzeCanvasQuality(
  dataUrl: string
): Promise<ImageQualityMetrics> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;

      const sampleW = 160;
      const sampleH = Math.max(
        90,
        Math.round((origH / Math.max(1, origW)) * sampleW)
      );

      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
      const totalPixels = sampleW * sampleH;
      const lum = new Float32Array(totalPixels);

      let sum = 0;
      for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
        const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        lum[p] = y;
        sum += y;
      }
      const meanLuminance = sum / totalPixels;

      let sqDiffSum = 0;
      for (let p = 0; p < totalPixels; p += 1) {
        const diff = lum[p] - meanLuminance;
        sqDiffSum += diff * diff;
      }
      const contrastStdDev = Math.sqrt(sqDiffSum / totalPixels);

      // Compute Laplacian sharpness, edge density, and horizontal/vertical stripe alignment
      let lapSum = 0;
      let edgeCount = 0;
      let alignedCount = 0;
      let innerCount = 0;

      for (let y = 1; y < sampleH - 1; y += 1) {
        for (let x = 1; x < sampleW - 1; x += 1) {
          const idx = y * sampleW + x;
          const center = lum[idx];
          const left = lum[idx - 1];
          const right = lum[idx + 1];
          const top = lum[idx - sampleW];
          const bottom = lum[idx + sampleW];

          const lap = Math.abs(4 * center - left - right - top - bottom);
          lapSum += lap;

          const gx = Math.abs(right - left);
          const gy = Math.abs(bottom - top);
          const grad = gx + gy;
          if (grad > 28) {
            edgeCount += 1;
            if (Math.abs(gx - gy) > 14) {
              alignedCount += 1;
            }
          }
          innerCount += 1;
        }
      }

      resolve({
        width: origW,
        height: origH,
        meanLuminance,
        contrastStdDev,
        sharpnessScore: lapSum / Math.max(1, innerCount),
        edgeDensity: edgeCount / Math.max(1, innerCount),
        stripeScore: alignedCount / Math.max(1, innerCount),
      });
    };
    img.onerror = () => reject(new Error('Gagal membaca gambar untuk analisis objek.'));
    img.src = dataUrl;
  });
}

/**
 * Verifies a captured/uploaded photo against the expected object target
 * ('frontCover' | 'pageEdges' | 'ktm') using Canvas CV + Native Android ML Kit (Image Labeling + OCR).
 */
export async function verifyPhotoObject(
  dataUrl: string,
  target: PhotoObjectTarget,
  context?: { bookTitle?: string; expectedUserName?: string }
): Promise<ObjectVerificationResult> {
  try {
    const quality = await analyzeCanvasQuality(dataUrl);
    let nativeVision: NativeVisionAnalysis | null = null;

    if (isNativePlatform()) {
      try {
        const res = await ObjectDetector.analyzeImage({ base64: dataUrl });
        nativeVision = {
          labels: Array.isArray(res.labels) ? res.labels : [],
          recognizedText: res.recognizedText || '',
          textBlockCount: res.textBlockCount || 0,
        };
      } catch (err) {
        return {
          valid: false,
          target,
          badgeLabel: 'Gagal Analisis Objek',
          confidence: 0,
          reason:
            err instanceof Error
              ? `Deteksi objek gagal memproses foto: ${err.message}. Silakan coba ambil ulang.`
              : 'Deteksi objek gagal memproses foto. Silakan coba ambil ulang.',
        };
      }
    }

    return evaluateCapturedObject({
      target,
      quality,
      nativeVision,
      expectedBookTitle: context?.bookTitle,
      expectedUserName: context?.expectedUserName,
    });
  } catch (err) {
    return {
      valid: false,
      target,
      badgeLabel: 'Foto Tidak Valid',
      confidence: 0,
      reason:
        err instanceof Error
          ? err.message
          : 'Foto tidak dapat dibaca. Silakan ambil ulang.',
    };
  }
}
