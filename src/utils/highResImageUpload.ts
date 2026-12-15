export interface HighResImageOptions {
  /** Maximum length of the longest image side in pixels (default 1600px) */
  maxLongestSide?: number;
  /** Primary WebP/JPEG export quality (default 0.88) */
  quality?: number;
  /** Target byte ceiling so documents stay safely under Firestore's 1 MiB limit (default ~440 KB) */
  maxBytes?: number;
}

export interface OptimizedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalKb: number;
  compressedKb: number;
  format: 'webp' | 'jpeg' | 'original';
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const payload = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.round((payload.length * 3) / 4);
}

function renderScaledCanvas(
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetW));
  canvas.height = Math.max(1, Math.round(targetH));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function encodeCanvasHighClarity(
  canvas: HTMLCanvasElement,
  quality: number
): { dataUrl: string; format: 'webp' | 'jpeg' } {
  try {
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp && webp.startsWith('data:image/webp')) {
      return { dataUrl: webp, format: 'webp' };
    }
  } catch {
    // Fall back to high-clarity JPEG if WebP encoding isn't supported
  }
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    format: 'jpeg',
  };
}

/**
 * Preserves high-resolution clarity for certificates, experience attachments, and project screenshots:
 * - Never shrinks to a tiny thumbnail
 * - Resizes ONLY if the longest side exceeds `maxLongestSide` (default 1600px), preserving aspect ratio
 * - Exports high-clarity WebP/JPEG at 0.88 quality, gently adapting only if > ~440 KB so Firestore stays well under 1 MB
 */
export function optimizeHighResImageFile(
  file: File,
  options: HighResImageOptions = {}
): Promise<OptimizedImageResult> {
  const maxLongestSide = options.maxLongestSide ?? 1600;
  const primaryQuality = options.quality ?? 0.88;
  const maxBytes = options.maxBytes ?? 440 * 1024;

  const lowerName = file.name.toLowerCase();
  const isPassThrough =
    lowerName.endsWith('.svg') ||
    lowerName.endsWith('.gif') ||
    lowerName.endsWith('.ico') ||
    file.type.includes('svg') ||
    file.type.includes('gif') ||
    file.type.includes('icon');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

      const originalKb = Math.max(1, Math.round((file.size || estimateDataUrlBytes(rawDataUrl)) / 1024));

      if (isPassThrough) {
        resolve({
          dataUrl: rawDataUrl,
          width: 0,
          height: 0,
          originalKb,
          compressedKb: originalKb,
          format: 'original',
        });
        return;
      }

      const img = new Image();
      img.onerror = () => {
        resolve({
          dataUrl: rawDataUrl,
          width: 0,
          height: 0,
          originalKb,
          compressedKb: originalKb,
          format: 'original',
        });
      };
      img.onload = () => {
        const naturalW = img.naturalWidth || img.width || maxLongestSide;
        const naturalH = img.naturalHeight || img.height || maxLongestSide;
        const longest = Math.max(naturalW, naturalH);
        const scale = longest > maxLongestSide ? maxLongestSide / longest : 1;

        let targetW = Math.max(1, Math.round(naturalW * scale));
        let targetH = Math.max(1, Math.round(naturalH * scale));

        // If the original file is already small (< 240 KB) and within 1600px, keep it crisp as-is
        const rawBytes = estimateDataUrlBytes(rawDataUrl);
        if (scale === 1 && rawBytes <= 240 * 1024) {
          resolve({
            dataUrl: rawDataUrl,
            width: naturalW,
            height: naturalH,
            originalKb,
            compressedKb: Math.max(1, Math.round(rawBytes / 1024)),
            format: 'original',
          });
          return;
        }

        const canvas = renderScaledCanvas(img, targetW, targetH);
        if (!canvas) {
          resolve({
            dataUrl: rawDataUrl,
            width: naturalW,
            height: naturalH,
            originalKb,
            compressedKb: originalKb,
            format: 'original',
          });
          return;
        }

        // First try primary high-clarity 0.88 export at full (<=1600px) dimensions
        let best = encodeCanvasHighClarity(canvas, primaryQuality);
        let bestBytes = estimateDataUrlBytes(best.dataUrl);

        // Gently step quality only if above the Firestore target ceiling (~440 KB)
        const fallbackQualities = [0.84, 0.78, 0.72];
        for (const q of fallbackQualities) {
          if (bestBytes <= maxBytes) break;
          if (q >= primaryQuality) continue;
          const next = encodeCanvasHighClarity(canvas, q);
          const nextBytes = estimateDataUrlBytes(next.dataUrl);
          best = next;
          bestBytes = nextBytes;
        }

        // Final safety pass for ultra-dense scans: scale slightly to 1360px at high clarity (0.82)
        if (bestBytes > maxBytes && Math.max(targetW, targetH) > 1360) {
          const reducedScale = 1360 / Math.max(targetW, targetH);
          targetW = Math.max(1, Math.round(targetW * reducedScale));
          targetH = Math.max(1, Math.round(targetH * reducedScale));
          const reducedCanvas = renderScaledCanvas(img, targetW, targetH);
          if (reducedCanvas) {
            best = encodeCanvasHighClarity(reducedCanvas, 0.82);
            bestBytes = estimateDataUrlBytes(best.dataUrl);
          }
        }

        resolve({
          dataUrl: best.dataUrl,
          width: targetW,
          height: targetH,
          originalKb,
          compressedKb: Math.max(1, Math.round(bestBytes / 1024)),
          format: best.format,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
