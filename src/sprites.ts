import { ShipId } from './types';

export type SpriteKey =
  | ShipId
  | 'boss'
  | 'enemy_scout'
  | 'enemy_striker'
  | 'enemy_heavy'
  | 'enemy_elite';

const SPRITE_URLS: Record<SpriteKey, string> = {
  falcon: '/sprites/falcon.jpg',
  raptor: '/sprites/raptor.jpg',
  phantom: '/sprites/phantom.jpg',
  valkyrie: '/sprites/valkyrie.jpg',
  frostdragon: '/sprites/frostdragon.jpg',
  seraphim: '/sprites/seraphim.jpg',
  celestial: '/sprites/celestial.jpg',
  boss: '/sprites/boss.jpg',
  enemy_scout: '/sprites/enemy_scout.jpg',
  enemy_striker: '/sprites/enemy_striker.jpg',
  enemy_heavy: '/sprites/enemy_heavy.jpg',
  enemy_elite: '/sprites/enemy_elite.jpg',
};

const processedSprites: Partial<Record<SpriteKey, HTMLCanvasElement>> = {};
let loadingStarted = false;

/**
 * Configures a Canvas for ultra-sharp HiDPI rendering (at least 2x, up to 3x physical pixels)
 * while preserving the logical coordinate space.
 */
export function setupHiDpiCanvas(
  canvas: HTMLCanvasElement,
  logicalW: number,
  logicalH: number
): { ctx: CanvasRenderingContext2D; dpr: number } {
  // 2x HiDPI (960x1440) is razor-sharp while cutting fill-rate cost by >2x vs 3x
  const dpr = Math.max(1.5, Math.min(2, window.devicePixelRatio || 2));
  canvas.width = Math.round(logicalW * dpr);
  canvas.height = Math.round(logicalH * dpr);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { ctx, dpr };
}

/**
 * Stepped mipmap downscaling prevents aliasing and blurriness when drawing
 * large (~1024px) sprites into crisp ~180-360px physical game slots.
 */
function stepDownscale(source: HTMLCanvasElement, maxDim: number): HTMLCanvasElement {
  let current = source;
  while (Math.max(current.width, current.height) > maxDim * 1.65) {
    const nextW = Math.max(1, Math.round(current.width * 0.5));
    const nextH = Math.max(1, Math.round(current.height * 0.5));
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sctx = step.getContext('2d')!;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(current, 0, 0, nextW, nextH);
    current = step;
  }
  return current;
}

/**
 * Strips solid lime-green (#00FF00) chroma-key background via flood-fill from
 * the image edges + green-spill suppression, tightly crops, and creates a sharp mipmap.
 */
function chromaKeyAndCrop(img: HTMLImageElement, targetMaxDim: number): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const ctx = raw.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const isGreenBg = (idx: number): boolean => {
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    return g > 76 && g - Math.max(r, b) > 25;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueueIfBg = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    if (isGreenBg(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    d[p * 4 + 3] = 0;

    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueueIfBg(x - 1, y);
    if (x < w - 1) enqueueIfBg(x + 1, y);
    if (y > 0) enqueueIfBg(x, y - 1);
    if (y < h - 1) enqueueIfBg(x, y + 1);
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (d[idx + 3] === 0) continue;

      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const maxRB = Math.max(r, b);

      // Despill green fringe & subtle metallic contrast boost
      if (g > maxRB + 6) {
        const excess = g - maxRB;
        d[idx + 1] = Math.round(maxRB + excess * 0.08);
        if (excess > 22) {
          d[idx + 3] = Math.max(0, Math.round(255 - (excess - 22) * 5.5));
        }
      }

      if (d[idx + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return stepDownscale(raw, targetMaxDim);
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(raw, minX, minY, cw, ch, 0, 0, cw, ch);
  return stepDownscale(cropped, targetMaxDim);
}

export function preloadSprites(): void {
  if (loadingStarted) return;
  loadingStarted = true;

  (Object.keys(SPRITE_URLS) as SpriteKey[]).forEach((key) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Keep generous mipmap size (420px for boss, 320px for ships) so 2x/3x HiDPI stays razor-sharp
      const targetMaxDim = key === 'boss' ? 420 : 320;
      processedSprites[key] = chromaKeyAndCrop(img, targetMaxDim);
    };
    img.src = SPRITE_URLS[key];
  });
}

export function getSprite(key: SpriteKey): HTMLCanvasElement | null {
  return processedSprites[key] ?? null;
}
