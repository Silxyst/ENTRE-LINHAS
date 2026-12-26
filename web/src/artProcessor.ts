const portraitCache = new Map<string, Promise<string>>();

function isBrightGreenPixel(r: number, g: number, b: number, a: number): boolean {
  return a > 20 && g > 180 && r < 110 && b < 110;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function chromaKeyGreenScreen(img: HTMLImageElement, src: string): string {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (width === 0 || height === 0) return src;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const corners: Array<[number, number]> = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];

  let hasGreenCorners = false;
  for (const [cx, cy] of corners) {
    const idx = (cy * width + cx) * 4;
    if (isBrightGreenPixel(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) {
      hasGreenCorners = true;
      break;
    }
  }

  if (!hasGreenCorners) {
    return src;
  }

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

    const maxRB = Math.max(r, b);
    const greenDominance = g - maxRB;

    if (isBrightGreenPixel(r, g, b, a) && greenDominance > 55) {
      data[i + 3] = 0;
    } else if (g > 115 && r < 155 && b < 155 && greenDominance > 18) {
      // Soft edge feathering + green spill suppression along character silhouettes
      const factor = Math.min(1, Math.max(0, (greenDominance - 18) / 48));
      data[i + 3] = Math.round(a * (1 - factor));
      data[i + 1] = Math.min(g, maxRB + 10);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Loads a character PNG and cleanly chroma-keys bright green backgrounds if detected.
 * Returns a cached PNG data URL when keyed, or the original `src` if already transparent/non-green.
 */
export function loadPortraitDataUrl(src: string): Promise<string> {
  const cached = portraitCache.get(src);
  if (cached) return cached;

  const task = loadImage(src)
    .then((img) => chromaKeyGreenScreen(img, src))
    .catch(() => src);

  portraitCache.set(src, task);
  return task;
}

/**
 * Probes candidate art paths in order and returns the first asset that loads cleanly,
 * optionally running chroma-key processing for character sprites.
 */
export async function resolveFirstValidArt(
  candidates: string[],
  processPortrait = false,
): Promise<string | null> {
  for (const candidate of candidates) {
    try {
      const img = await loadImage(candidate);
      if (processPortrait) {
        const result = chromaKeyGreenScreen(img, candidate);
        portraitCache.set(candidate, Promise.resolve(result));
        return result;
      }
      return candidate;
    } catch {
      // Try next candidate
    }
  }
  return null;
}
