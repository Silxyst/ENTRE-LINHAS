export interface SpriteAnimFrames {
  idle0: string;
  idle1: string;
  idleBlink: string;
  walk0: string; // contact A (left leg forward, right leg back)
  walk1: string; // passing A (body up -2px, legs narrow)
  walk2: string; // contact B (right leg forward, left leg back)
  walk3: string; // passing B (body up -2px, legs narrow)
}

interface EyeSpot {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  a: number;
}

const PAD_X = 7; // +14px total horizontal margin for ±5px stride and ±1px lean
const PAD_TOP = 4; // +4px top margin so -2px passing lift never clips hair
const HIP_RATIO = 0.54;

const frameCache = new Map<string, Promise<SpriteAnimFrames>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sprite: ${src}`));
    img.src = src;
  });
}

function findLegSplitX(src: Uint8ClampedArray, w: number, h: number): number {
  const yStart = Math.max(0, Math.round(h * 0.58));
  const yEnd = Math.min(h, Math.round(h * 0.90));
  const xStart = Math.max(1, Math.floor(w * 0.28));
  const xEnd = Math.min(w - 2, Math.ceil(w * 0.72));
  const center = Math.floor(w / 2);

  let bestX = center;
  let bestOpaque = Infinity;
  let bestDist = Infinity;

  for (let x = xStart; x <= xEnd; x++) {
    let opaqueCount = 0;
    for (let y = yStart; y < yEnd; y++) {
      const a = src[(y * w + x) * 4 + 3];
      if (a > 40) {
        opaqueCount++;
      }
    }
    const dist = Math.abs(x - center);
    if (opaqueCount < bestOpaque || (opaqueCount === bestOpaque && dist < bestDist)) {
      bestOpaque = opaqueCount;
      bestDist = dist;
      bestX = x;
    }
  }

  // Fallback to center if no clear separation exists
  const spanRows = Math.max(1, yEnd - yStart);
  if (bestOpaque > spanRows * 0.85) {
    return center;
  }
  return bestX;
}

function isWarmSkinTone(r: number, g: number, b: number, a: number): boolean {
  if (a < 200) return false;
  return r > 155 && g > 105 && b > 75 && r >= g && g >= b - 10 && r - b < 115;
}

function detectEyeBlinkSpots(src: Uint8ClampedArray, w: number, h: number): EyeSpot[] {
  const yMin = Math.max(2, Math.round(h * 0.06));
  const yMax = Math.min(Math.round(h * 0.17), h - 2);
  const xMin = Math.max(2, Math.floor(w * 0.26));
  const xMax = Math.min(w - 3, Math.ceil(w * 0.76));

  const spots: EyeSpot[] = [];

  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const idx = (y * w + x) * 4;
      const r = src[idx];
      const g = src[idx + 1];
      const b = src[idx + 2];
      const a = src[idx + 3];
      if (a < 180) continue;

      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const isEyeFeature = luma < 115 || (r > 215 && g > 215 && b > 215);
      if (!isEyeFeature) continue;

      // Require warm skin tone directly above (eyelid) and nearby horizontally
      const aboveIdx = ((y - 1) * w + x) * 4;
      const above2Idx = ((y - 2) * w + x) * 4;
      const leftIdx = (y * w + (x - 1)) * 4;
      const rightIdx = (y * w + (x + 1)) * 4;
      const belowIdx = ((y + 1) * w + x) * 4;

      const aboveSkin = isWarmSkinTone(
        src[aboveIdx],
        src[aboveIdx + 1],
        src[aboveIdx + 2],
        src[aboveIdx + 3],
      );
      const above2Skin = isWarmSkinTone(
        src[above2Idx],
        src[above2Idx + 1],
        src[above2Idx + 2],
        src[above2Idx + 3],
      );
      const belowSkin = isWarmSkinTone(
        src[belowIdx],
        src[belowIdx + 1],
        src[belowIdx + 2],
        src[belowIdx + 3],
      );
      const sideSkin =
        isWarmSkinTone(src[leftIdx], src[leftIdx + 1], src[leftIdx + 2], src[leftIdx + 3]) ||
        isWarmSkinTone(src[rightIdx], src[rightIdx + 1], src[rightIdx + 2], src[rightIdx + 3]);

      if ((aboveSkin || above2Skin) && (belowSkin || sideSkin)) {
        const refIdx = aboveSkin ? aboveIdx : above2Idx;
        // Slightly warm-shadowed closed eyelid color derived from skin above
        spots.push({
          x,
          y,
          r: Math.max(0, Math.round(src[refIdx] * 0.86)),
          g: Math.max(0, Math.round(src[refIdx + 1] * 0.83)),
          b: Math.max(0, Math.round(src[refIdx + 2] * 0.82)),
          a: 255,
        });
      }
    }
  }

  // Sanity guard: a blink only touches 2..14 eye pixels
  if (spots.length < 2 || spots.length > 14) {
    return [];
  }
  return spots;
}

function blitPixel(
  dst: Uint8ClampedArray,
  dstW: number,
  dstH: number,
  dx: number,
  dy: number,
  r: number,
  g: number,
  b: number,
  a: number,
): void {
  const ix = Math.round(dx);
  const iy = Math.round(dy);
  if (a === 0 || ix < 0 || iy < 0 || ix >= dstW || iy >= dstH) return;

  const idx = (iy * dstW + ix) * 4;
  if (a >= 255 || dst[idx + 3] === 0) {
    dst[idx] = r;
    dst[idx + 1] = g;
    dst[idx + 2] = b;
    dst[idx + 3] = a;
    return;
  }

  const sa = a / 255;
  const da = dst[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  dst[idx] = Math.round((r * sa + dst[idx] * da * (1 - sa)) / outA);
  dst[idx + 1] = Math.round((g * sa + dst[idx + 1] * da * (1 - sa)) / outA);
  dst[idx + 2] = Math.round((b * sa + dst[idx + 2] * da * (1 - sa)) / outA);
  dst[idx + 3] = Math.round(outA * 255);
}

function createFrameDataUrl(
  outW: number,
  outH: number,
  pixels: Uint8ClampedArray,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  const imgData = new ImageData(new Uint8ClampedArray(pixels), outW, outH);
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

function drawRegion(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  dst: Uint8ClampedArray,
  outW: number,
  outH: number,
  yMin: number,
  yMax: number,
  xMin: number,
  xMax: number,
  offsetFn: (x: number, y: number) => { dx: number; dy: number },
): void {
  const cy0 = Math.max(0, yMin);
  const cy1 = Math.min(h, yMax);
  const cx0 = Math.max(0, xMin);
  const cx1 = Math.min(w, xMax);

  for (let y = cy0; y < cy1; y++) {
    for (let x = cx0; x < cx1; x++) {
      const idx = (y * w + x) * 4;
      const a = src[idx + 3];
      if (a === 0) continue;
      const { dx, dy } = offsetFn(x, y);
      blitPixel(
        dst,
        outW,
        outH,
        x + PAD_X + dx,
        y + PAD_TOP + dy,
        src[idx],
        src[idx + 1],
        src[idx + 2],
        a,
      );
    }
  }
}

function synthesizeFrames(img: HTMLImageElement, srcUrl: string): SpriteAnimFrames {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w < 8 || h < 16) {
    return {
      idle0: srcUrl,
      idle1: srcUrl,
      idleBlink: srcUrl,
      walk0: srcUrl,
      walk1: srcUrl,
      walk2: srcUrl,
      walk3: srcUrl,
    };
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) {
    return {
      idle0: srcUrl,
      idle1: srcUrl,
      idleBlink: srcUrl,
      walk0: srcUrl,
      walk1: srcUrl,
      walk2: srcUrl,
      walk3: srcUrl,
    };
  }
  srcCtx.imageSmoothingEnabled = false;
  srcCtx.drawImage(img, 0, 0, w, h);
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outW = w + PAD_X * 2;
  const outH = h + PAD_TOP;
  const hipY = Math.round(h * HIP_RATIO);
  const splitX = findLegSplitX(src, w, h);
  const eyeSpots = detectEyeBlinkSpots(src, w, h);
  const legSpan = Math.max(1, h - 1 - hipY);
  const armTopY = Math.round(h * 0.25);
  const armLeftMaxX = Math.floor(w * 0.25);
  const armRightMinX = Math.ceil(w * 0.75);

  // idle0: base sprite centered and grounded
  const idle0Buf = new Uint8ClampedArray(outW * outH * 4);
  drawRegion(src, w, h, idle0Buf, outW, outH, 0, h, 0, w, () => ({ dx: 0, dy: 0 }));

  // idle1: breathing settle — upper body shifted down 1px cleanly onto the legs
  const idle1Buf = new Uint8ClampedArray(outW * outH * 4);
  drawRegion(src, w, h, idle1Buf, outW, outH, hipY, h, 0, w, () => ({ dx: 0, dy: 0 }));
  drawRegion(src, w, h, idle1Buf, outW, outH, 0, hipY, 0, w, () => ({ dx: 0, dy: 1 }));

  // idleBlink: natural eye-blink (or subtle 1px head settle if no eye pixels matched)
  const blinkBuf = new Uint8ClampedArray(idle0Buf);
  if (eyeSpots.length >= 2) {
    for (const spot of eyeSpots) {
      const ix = spot.x + PAD_X;
      const iy = spot.y + PAD_TOP;
      const idx = (iy * outW + ix) * 4;
      blinkBuf[idx] = spot.r;
      blinkBuf[idx + 1] = spot.g;
      blinkBuf[idx + 2] = spot.b;
      blinkBuf[idx + 3] = spot.a;
    }
  } else {
    const headCutoff = Math.round(h * 0.22);
    blinkBuf.fill(0);
    drawRegion(src, w, h, blinkBuf, outW, outH, headCutoff, h, 0, w, () => ({ dx: 0, dy: 0 }));
    drawRegion(src, w, h, blinkBuf, outW, outH, 0, headCutoff, 0, w, () => ({ dx: 0, dy: 1 }));
  }

  // walk0: Contact A — left leg forward (+5px), right leg back (-5px, heel lifted 1px)
  const walk0Buf = new Uint8ClampedArray(outW * outH * 4);
  drawRegion(src, w, h, walk0Buf, outW, outH, hipY, h, splitX, w, (_x, y) => {
    const t = Math.min(1, Math.max(0, (y - hipY) / legSpan));
    return {
      dx: -Math.round(t * 5),
      dy: -Math.round(t),
    };
  });
  drawRegion(src, w, h, walk0Buf, outW, outH, hipY, h, 0, splitX, (_x, y) => {
    const t = Math.min(1, Math.max(0, (y - hipY) / legSpan));
    return {
      dx: Math.round(t * 5),
      dy: 0,
    };
  });
  drawRegion(src, w, h, walk0Buf, outW, outH, 0, hipY, 0, w, () => ({ dx: 1, dy: 1 }));
  // Subtle opposite arm sway on contact A
  drawRegion(src, w, h, walk0Buf, outW, outH, armTopY, hipY, 0, armLeftMaxX + 1, () => ({
    dx: 0,
    dy: 1,
  }));
  drawRegion(src, w, h, walk0Buf, outW, outH, armTopY, hipY, armRightMinX, w, () => ({
    dx: 2,
    dy: 1,
  }));

  // walk1: Passing A — body up -2px, left leg grounded, right leg tucked inward (-1px) & lifted -2px
  const walk1Buf = new Uint8ClampedArray(outW * outH * 4);
  // Hip bridge prevents any transparent slit when upper body lifts -2px
  drawRegion(src, w, h, walk1Buf, outW, outH, Math.max(0, hipY - 3), hipY + 1, 0, w, () => ({
    dx: 0,
    dy: 0,
  }));
  drawRegion(src, w, h, walk1Buf, outW, outH, hipY, h, 0, splitX, () => ({ dx: 0, dy: 0 }));
  drawRegion(src, w, h, walk1Buf, outW, outH, hipY, h, splitX, w, (_x, y) => {
    const t = Math.min(1, Math.max(0, (y - hipY) / legSpan));
    return {
      dx: -1,
      dy: -Math.round(t * 2),
    };
  });
  drawRegion(src, w, h, walk1Buf, outW, outH, 0, hipY, 0, w, () => ({ dx: 0, dy: -2 }));

  // walk2: Contact B — right leg forward (+5px), left leg back (-5px, heel lifted 1px)
  const walk2Buf = new Uint8ClampedArray(outW * outH * 4);
  drawRegion(src, w, h, walk2Buf, outW, outH, hipY, h, 0, splitX, (_x, y) => {
    const t = Math.min(1, Math.max(0, (y - hipY) / legSpan));
    return {
      dx: -Math.round(t * 5),
      dy: -Math.round(t),
    };
  });
  drawRegion(src, w, h, walk2Buf, outW, outH, hipY, h, splitX, w, (_x, y) => {
    const t = Math.min(1, Math.max(0, (y - hipY) / legSpan));
    return {
      dx: Math.round(t * 5),
      dy: 0,
    };
  });
  drawRegion(src, w, h, walk2Buf, outW, outH, 0, hipY, 0, w, () => ({ dx: 1, dy: 1 }));
  // Opposite arm/shoulder settle on contact B
  drawRegion(src, w, h, walk2Buf, outW, outH, armTopY, hipY, 0, armLeftMaxX + 1, () => ({
    dx: 1,
    dy: 0,
  }));
  drawRegion(src, w, h, walk2Buf, outW, outH, armTopY, hipY, armRightMinX, w, () => ({
    dx: 1,
    dy: 2,
  }));

  // walk3: Passing B — body up -2px, right leg grounded, left leg tucked inward (+1px) & lifted -2px
  const walk3Buf = new Uint8ClampedArray(outW * outH * 4);
  drawRegion(src, w, h, walk3Buf, outW, outH, Math.max(0, hipY - 3), hipY + 1, 0, w, () => ({
    dx: 0,
    dy: 0,
  }));
  drawRegion(src, w, h, walk3Buf, outW, outH, hipY, h, splitX, w, () => ({ dx: 0, dy: 0 }));
  drawRegion(src, w, h, walk3Buf, outW, outH, hipY, h, 0, splitX, (_x, y) => {
    const t = Math.min(1, Math.max(0, (y - hipY) / legSpan));
    return {
      dx: 1,
      dy: -Math.round(t * 2),
    };
  });
  drawRegion(src, w, h, walk3Buf, outW, outH, 0, hipY, 0, w, () => ({ dx: 0, dy: -2 }));

  return {
    idle0: createFrameDataUrl(outW, outH, idle0Buf),
    idle1: createFrameDataUrl(outW, outH, idle1Buf),
    idleBlink: createFrameDataUrl(outW, outH, blinkBuf),
    walk0: createFrameDataUrl(outW, outH, walk0Buf),
    walk1: createFrameDataUrl(outW, outH, walk1Buf),
    walk2: createFrameDataUrl(outW, outH, walk2Buf),
    walk3: createFrameDataUrl(outW, outH, walk3Buf),
  };
}

/**
 * Generates and caches crisp 1:1 pixel-art idle & 4-frame walk cycle PNG data URLs
 * from a single character sprite URL.
 */
export function buildPixelAnimFrames(srcUrl: string): Promise<SpriteAnimFrames> {
  const existing = frameCache.get(srcUrl);
  if (existing) return existing;

  const task = loadImage(srcUrl)
    .then((img) => synthesizeFrames(img, srcUrl))
    .catch(() => ({
      idle0: srcUrl,
      idle1: srcUrl,
      idleBlink: srcUrl,
      walk0: srcUrl,
      walk1: srcUrl,
      walk2: srcUrl,
      walk3: srcUrl,
    }));

  frameCache.set(srcUrl, task);
  return task;
}
