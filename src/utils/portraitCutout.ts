import { useEffect, useState } from 'react';

export interface PortraitCutoutResult {
  src: string;
  hasTransparency: boolean;
}

const cutoutCache = new Map<string, PortraitCutoutResult>();

function rgbToSatAndLum(r: number, g: number, b: number): { sat: number; lum: number } {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const sat = max === 0 ? 0 : (max - min) / max;
  return { sat, lum };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Inspects a portrait image and:
 * 1. Returns immediately if it already contains transparency (PNG/WebP cutout).
 * 2. Detects uniform or gently shaded neutral studio backdrops (light gray / off-white / cream)
 *    along the upper frame edges and cleanly removes them via edge-seeded gradient-aware BFS
 *    flood-fill + 2-pass anti-aliased edge feathering + hair fringe decontamination so the warm
 *    editorial peach circle and concentric rings show through cleanly.
 * 3. Protects light-blue/colored shirts, warm skin tones, and dark hair from bleed, and leaves
 *    non-studio / complex-background photos untouched (`hasTransparency: false`).
 */
export async function resolvePortraitCutout(src: string): Promise<PortraitCutoutResult> {
  const cleanSrc = (src || '').trim();
  if (!cleanSrc) {
    return { src: '', hasTransparency: false };
  }

  const cached = cutoutCache.get(cleanSrc);
  if (cached) return cached;

  // Known local pre-cutout assets are already transparent
  if (
    cleanSrc.includes('chandru_portrait_cutout.png') ||
    cleanSrc.includes('chandru_portrait_cutout.webp') ||
    cleanSrc.includes('chandru_portrait_cutout_sm.webp')
  ) {
    const res = { src: cleanSrc, hasTransparency: true };
    cutoutCache.set(cleanSrc, res);
    return res;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { src: cleanSrc, hasTransparency: false };
  }

  return new Promise<PortraitCutoutResult>((resolve) => {
    const img = new Image();
    if (!cleanSrc.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onerror = () => {
      resolve({ src: cleanSrc, hasTransparency: false });
    };

    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve({ src: cleanSrc, hasTransparency: false });
          return;
        }

        const MAX_DIM = 680;
        const scale = Math.min(1, MAX_DIM / Math.max(natW, natH));
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ src: cleanSrc, hasTransparency: false });
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // 1. Check if image already has transparent border pixels
        let transparentTopCount = 0;
        let sampledTopCount = 0;
        for (let x = 0; x < w; x += 2) {
          const idx = x * 4;
          sampledTopCount++;
          if (data[idx + 3] < 220) {
            transparentTopCount++;
          }
        }
        if (sampledTopCount > 0 && transparentTopCount / sampledTopCount >= 0.15) {
          const res = { src: cleanSrc, hasTransparency: true };
          cutoutCache.set(cleanSrc, res);
          resolve(res);
          return;
        }

        // 2. Sample upper border pixels to detect a uniform or softly shaded studio backdrop
        const rs: number[] = [];
        const gs: number[] = [];
        const bs: number[] = [];
        const upperLimitY = Math.max(6, Math.round(h * 0.48));

        const pushPixel = (x: number, y: number) => {
          const idx = (y * w + x) * 4;
          rs.push(data[idx]);
          gs.push(data[idx + 1]);
          bs.push(data[idx + 2]);
        };

        // Top 3 rows
        for (let y = 0; y < Math.min(3, h); y++) {
          for (let x = 0; x < w; x += 2) {
            pushPixel(x, y);
          }
        }
        // Upper left & right 3 cols
        for (let y = 3; y < upperLimitY; y += 2) {
          for (let x = 0; x < Math.min(3, w); x++) pushPixel(x, y);
          for (let x = Math.max(0, w - 3); x < w; x++) pushPixel(x, y);
        }

        const bgR = median(rs);
        const bgG = median(gs);
        const bgB = median(bs);
        const { sat: bgSat, lum: bgLum } = rgbToSatAndLum(bgR, bgG, bgB);

        // Require a light/neutral studio background (avoid mangling outdoor or dark scenes)
        if (bgLum < 135 || bgSat > 0.24) {
          const res = { src: cleanSrc, hasTransparency: false };
          cutoutCache.set(cleanSrc, res);
          resolve(res);
          return;
        }

        // Verify upper border consistency (allows gentle studio light falloff across the wall)
        let consistentSamples = 0;
        for (let i = 0; i < rs.length; i++) {
          const d = Math.hypot(rs[i] - bgR, gs[i] - bgG, bs[i] - bgB);
          if (d <= 44) consistentSamples++;
        }
        if (rs.length === 0 || consistentSamples / rs.length < 0.62) {
          const res = { src: cleanSrc, hasTransparency: false };
          cutoutCache.set(cleanSrc, res);
          resolve(res);
          return;
        }

        const bgBlueBias = bgB - bgR;
        const bgWarmBias = bgR - bgB;

        // 3. Edge-seeded gradient-aware BFS flood-fill from top & upper-side borders
        const visited = new Uint8Array(w * h);
        const bgMask = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let qHead = 0;
        let qTail = 0;

        const isBackgroundPixel = (
          idx4: number,
          parentIdx4: number,
          y: number
        ): boolean => {
          const r = data[idx4];
          const g = data[idx4 + 1];
          const b = data[idx4 + 2];
          const distFromGlobal = Math.hypot(r - bgR, g - bgG, b - bgB);
          const { sat, lum } = rgbToSatAndLum(r, g, b);

          // Protect pale-blue shirts / collars / colored garments from flood-fill bleed
          const blueDelta = (b - r) - bgBlueBias;
          if (blueDelta > 8) {
            return distFromGlobal <= 11;
          }

          // Protect warm skin tones near the edges
          const warmDelta = (r - b) - bgWarmBias;
          if (warmDelta > 13) {
            return distFromGlobal <= 14;
          }

          // Protect darker hair & deep shadows cleanly
          if (bgLum - lum > 56) {
            return false;
          }

          // Tighter chroma guard in the lower torso zone where bright shirt highlights live
          const inLowerShirtBand = y > h * 0.6;
          const maxSat = inLowerShirtBand ? Math.max(0.11, bgSat + 0.05) : Math.max(0.16, bgSat + 0.09);
          if (sat > maxSat) {
            return false;
          }

          // Direct match to global studio wall median
          const directTol = inLowerShirtBand ? 34 : 44;
          if (distFromGlobal <= directTol) {
            return true;
          }

          // Gradient-aware studio shadow falloff (e.g., shaded right wall behind shoulder):
          // accept smooth step from an already-confirmed studio wall pixel up to maxGlobalTol
          if (parentIdx4 >= 0) {
            const stepDist = Math.hypot(
              r - data[parentIdx4],
              g - data[parentIdx4 + 1],
              b - data[parentIdx4 + 2]
            );
            const maxGradTol = inLowerShirtBand ? 52 : 64;
            if (distFromGlobal <= maxGradTol && stepDist <= 16) {
              return true;
            }
          }

          return false;
        };

        const trySeed = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          if (isBackgroundPixel(p * 4, -1, y)) {
            visited[p] = 1;
            bgMask[p] = 1;
            queue[qTail++] = p;
          }
        };

        // Top border
        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
          if (h > 1) trySeed(x, 1);
        }
        // Side borders down to 78% height (avoids seeding inside sleeves/shirt at bottom corners)
        const sideSeedLimitY = Math.round(h * 0.78);
        for (let y = 0; y < sideSeedLimitY; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        while (qHead < qTail) {
          const p = queue[qHead++];
          const x = p % w;
          const y = (p - x) / w;
          const parentIdx4 = p * 4;

          const neighbors = [
            x > 0 ? p - 1 : -1,
            x < w - 1 ? p + 1 : -1,
            y > 0 ? p - w : -1,
            y < h - 1 ? p + w : -1,
          ];

          for (let n = 0; n < 4; n++) {
            const np = neighbors[n];
            if (np < 0 || visited[np]) continue;
            const ny = (np - (np % w)) / w;
            if (isBackgroundPixel(np * 4, parentIdx4, ny)) {
              visited[np] = 1;
              bgMask[np] = 1;
              queue[qTail++] = np;
            }
          }
        }

        // Verify a meaningful studio background area was actually cleared (>= 8% and <= 85%)
        const bgRatio = qTail / (w * h);
        if (bgRatio < 0.08 || bgRatio > 0.85) {
          const res = { src: cleanSrc, hasTransparency: false };
          cutoutCache.set(cleanSrc, res);
          resolve(res);
          return;
        }

        // 4. Apply transparency + 2-ring anti-aliased edge feathering + gray halo decontamination
        for (let p = 0; p < w * h; p++) {
          if (bgMask[p] === 1) {
            data[p * 4 + 3] = 0;
          }
        }

        const alphaCopy = new Uint8ClampedArray(w * h);
        for (let p = 0; p < w * h; p++) {
          alphaCopy[p] = data[p * 4 + 3];
        }

        const boundaryPixels: number[] = [];

        // Ring 1: foreground pixels directly adjacent to removed studio background
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (bgMask[p] === 1) continue;

            let bgNeighbors = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                if (bgMask[(y + dy) * w + (x + dx)] === 1) bgNeighbors++;
              }
            }

            if (bgNeighbors > 0) {
              boundaryPixels.push(p);
              const idx4 = p * 4;
              const r = data[idx4];
              const g = data[idx4 + 1];
              const b = data[idx4 + 2];
              const dist = Math.hypot(r - bgR, g - bgG, b - bgB);

              let nextAlpha = 255;
              if (dist < 68) {
                const factor = Math.max(0, Math.min(1, (dist - 16) / 52));
                const edgeSoft = Math.max(0.14, 1 - bgNeighbors * 0.14);
                nextAlpha = Math.round(255 * Math.min(factor, edgeSoft));
              } else {
                nextAlpha = Math.round(255 * Math.max(0.62, 1 - bgNeighbors * 0.06));
              }
              alphaCopy[p] = nextAlpha;

              // Un-premultiply light-gray background spill from semi-transparent hair/shoulder fringe
              if (nextAlpha > 18 && nextAlpha < 235) {
                const a = Math.max(0.32, nextAlpha / 255);
                const bgWeight = (1 - a) * 0.62;
                data[idx4] = Math.max(0, Math.min(255, Math.round((r - bgR * bgWeight) / (1 - bgWeight))));
                data[idx4 + 1] = Math.max(0, Math.min(255, Math.round((g - bgG * bgWeight) / (1 - bgWeight))));
                data[idx4 + 2] = Math.max(0, Math.min(255, Math.round((b - bgB * bgWeight) / (1 - bgWeight))));
              }
            }
          }
        }

        // Ring 2: subtle secondary softening on pale gray fringe pixels 1px inside Ring 1
        const ring1Mask = new Uint8Array(w * h);
        for (let i = 0; i < boundaryPixels.length; i++) {
          ring1Mask[boundaryPixels[i]] = 1;
        }
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (bgMask[p] === 1 || ring1Mask[p] === 1) continue;
            if (
              ring1Mask[p - 1] ||
              ring1Mask[p + 1] ||
              ring1Mask[p - w] ||
              ring1Mask[p + w]
            ) {
              const idx4 = p * 4;
              const dist = Math.hypot(
                data[idx4] - bgR,
                data[idx4 + 1] - bgG,
                data[idx4 + 2] - bgB
              );
              const blueDelta = (data[idx4 + 2] - data[idx4]) - bgBlueBias;
              if (dist < 42 && blueDelta <= 8) {
                alphaCopy[p] = Math.round(255 * Math.max(0.58, dist / 42));
              }
            }
          }
        }

        for (let p = 0; p < w * h; p++) {
          data[p * 4 + 3] = alphaCopy[p];
        }

        ctx.putImageData(imageData, 0, 0);
        const cutoutUrl = canvas.toDataURL('image/png');
        const res = { src: cutoutUrl, hasTransparency: true };
        cutoutCache.set(cleanSrc, res);
        resolve(res);
      } catch {
        resolve({ src: cleanSrc, hasTransparency: false });
      }
    };

    img.src = cleanSrc;
  });
}

export function usePortraitCutout(rawSrc: string): PortraitCutoutResult {
  const cleanSrc = (rawSrc || '').trim();
  const isKnownCutout =
    cleanSrc.includes('chandru_portrait_cutout.png') ||
    cleanSrc.includes('chandru_portrait_cutout.webp') ||
    cleanSrc.includes('chandru_portrait_cutout_sm.webp');

  const [result, setResult] = useState<PortraitCutoutResult>(() => {
    const cached = cutoutCache.get(cleanSrc);
    if (cached) return cached;
    return { src: cleanSrc, hasTransparency: isKnownCutout };
  });

  useEffect(() => {
    if (!cleanSrc) {
      setResult({ src: '', hasTransparency: false });
      return;
    }

    const cached = cutoutCache.get(cleanSrc);
    if (cached) {
      setResult(cached);
      return;
    }

    let cancelled = false;
    setResult({ src: cleanSrc, hasTransparency: isKnownCutout });

    resolvePortraitCutout(cleanSrc).then((resolved) => {
      if (!cancelled) {
        setResult(resolved);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanSrc, isKnownCutout]);

  return result;
}
