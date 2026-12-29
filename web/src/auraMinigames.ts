import { resolveCharacterSprite } from './characterEvolution';
import { clampFrameDt, isTrustedInput, secureNow } from './security';

export interface BreathingCallbacks {
  onPulseSfx: () => void;
  onBreathSfx?: (phase: 'in' | 'out') => void;
  onSuccessSfx: () => void;
  onErrorSfx?: () => void;
  onComplete: (calmed: boolean) => void;
}

export interface ThroatWiresCallbacks {
  onSnapSfx: () => void;
  onTightenSfx: () => void;
  onErrorSfx?: () => void;
  onPulseSfx?: () => void;
  onComplete: (brokeFree: boolean) => void;
}

const STYLE_ELEMENT_ID = 'aura-mg-styles';
const CANVAS_W = 392;
const CANVAS_H = 220;

const PALETTE = {
  black: '#08090D',
  charcoal: '#191B24',
  slate: '#788C9E',
  light: '#DDEAF2',
} as const;

type WireKey = 'A' | 'S' | 'D' | 'Espaço';

interface InkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  tone: 'charcoal' | 'slate';
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  bright: boolean;
}

interface RippleRing {
  radius: number;
  alpha: number;
  speed: number;
}

interface WireStrand {
  index: number;
  yOffset: number;
  tilt: number;
  bow: number;
  snapped: boolean;
  snapAnim: number;
  knotT: number;
  key: WireKey;
  barbOffsets: number[];
}

interface BakedSilhouette {
  dark: HTMLCanvasElement;
  bright: HTMLCanvasElement;
}

const silhouetteCache = new Map<string, Promise<BakedSilhouette | null>>();

function ensureAuraStyles(): void {
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .aura-mg-root {
      width: 100%;
      min-height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      background: rgba(8, 9, 13, 0.92);
      color: #DDEAF2;
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .aura-mg-root *,
    .aura-mg-root *::before,
    .aura-mg-root *::after {
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .aura-mg-card,
    .aura-mg-card * {
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .aura-mg-card img,
    .aura-mg-card button,
    .aura-mg-card canvas {
      -webkit-user-drag: none;
    }

    .aura-mg-card {
      width: min(94vw, 1060px);
      max-width: 100%;
      background: #08090D;
      border: 2px solid #788C9E;
      border-radius: 0;
      box-shadow: 8px 8px 0 #040508;
      padding: clamp(18px, 2.5vw, 30px);
      display: flex;
      flex-direction: column;
      gap: 14px;
      position: relative;
    }

    .aura-mg-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      border-bottom: 2px solid #191B24;
      padding-bottom: 12px;
    }

    .aura-mg-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: clamp(1.35rem, 2.2vw, 1.7rem);
      font-weight: 700;
      letter-spacing: 0.02em;
      color: #DDEAF2;
      line-height: 1.15;
    }

    .aura-mg-counter {
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #788C9E;
      border: 2px solid #191B24;
      background: #08090D;
      padding: 6px 14px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .aura-mg-counter.is-lit {
      color: #DDEAF2;
      border-color: #788C9E;
    }

    .aura-mg-whisper {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: clamp(1.1rem, 1.6vw, 1.3rem);
      line-height: 1.35;
      color: #9bb0c2;
      text-align: center;
      min-height: 1.35em;
      transition: color 0.25s ease;
    }

    .aura-mg-whisper.is-intense {
      color: #DDEAF2;
    }

    .aura-mg-instruction-banner {
      margin: 0;
      background: #191B24;
      border: 2px solid #788C9E;
      padding: 10px 16px;
      font-size: clamp(1.05rem, 1.5vw, 1.22rem);
      font-weight: 700;
      line-height: 1.35;
      color: #DDEAF2;
      text-align: center;
    }

    .aura-mg-target-line {
      background: #191B24;
      border: 2px solid #788C9E;
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .aura-mg-target-label {
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #9bb0c2;
    }

    .aura-mg-target-quote {
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: clamp(1.15rem, 1.6vw, 1.35rem);
      line-height: 1.3;
      color: #DDEAF2;
      word-break: break-word;
    }

    .aura-mg-timer-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .aura-mg-timer-track {
      flex: 1;
      height: 16px;
      background: #08090D;
      border: 2px solid #788C9E;
      position: relative;
      overflow: hidden;
    }

    .aura-mg-timer-fill {
      height: 100%;
      width: 100%;
      background: #DDEAF2;
      transform-origin: left center;
      transition: background-color 0.2s ease;
    }

    .aura-mg-timer-fill.is-low {
      background: #788C9E;
    }

    .aura-mg-timer-text {
      font-size: 1.15rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: #DDEAF2;
      min-width: 56px;
      text-align: right;
    }

    .aura-mg-stage {
      width: 100%;
      aspect-ratio: 16 / 9;
      max-height: 54vh;
      display: flex;
      justify-content: center;
      align-items: center;
      background: #08090D;
      border: 2px solid #191B24;
      padding: 6px;
    }

    .aura-mg-canvas {
      display: block;
      width: min(100%, calc(52vh * 16 / 9));
      height: auto;
      max-height: 100%;
      aspect-ratio: 16 / 9;
      background: #08090D;
      image-rendering: pixelated;
      touch-action: none;
    }

    .aura-mg-canvas.is-clickable {
      cursor: pointer;
    }

    .aura-mg-cue {
      margin: 0;
      font-size: clamp(1.12rem, 1.6vw, 1.32rem);
      font-weight: 700;
      line-height: 1.35;
      color: #DDEAF2;
      background: #191B24;
      border: 2px solid #788C9E;
      padding: 11px 16px;
      text-align: center;
      min-height: 2.6em;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .aura-mg-cue.is-calm {
      border-color: #DDEAF2;
      background: #222634;
    }

    .aura-mg-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }

    .aura-mg-hold-btn {
      flex: 1;
      appearance: none;
      background: #191B24;
      color: #DDEAF2;
      border: 2px solid #788C9E;
      border-radius: 0;
      padding: 14px 22px;
      font-family: inherit;
      font-size: 1.15rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      cursor: pointer;
      touch-action: none;
      box-shadow: 4px 4px 0 #040508;
      transition: background-color 0.12s ease, border-color 0.12s ease, transform 0.08s ease;
    }

    .aura-mg-hold-btn:hover {
      border-color: #DDEAF2;
    }

    .aura-mg-hold-btn.is-active,
    .aura-mg-hold-btn:active {
      background: #232836;
      border-color: #DDEAF2;
      transform: translate(1px, 1px);
    }

    .aura-mg-yield-btn {
      appearance: none;
      background: #08090D;
      color: #9bb0c2;
      border: 2px solid #191B24;
      border-radius: 0;
      padding: 14px 18px;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      cursor: pointer;
      transition: color 0.12s ease, border-color 0.12s ease;
      flex-shrink: 0;
    }

    .aura-mg-yield-btn:hover {
      color: #DDEAF2;
      border-color: #788C9E;
    }

    .aura-mg-keybar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .aura-mg-keychip {
      appearance: none;
      background: #08090D;
      color: #9bb0c2;
      border: 2px solid #191B24;
      border-radius: 0;
      min-width: 68px;
      height: 52px;
      padding: 0 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: inherit;
      font-size: 1.15rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      cursor: pointer;
      touch-action: none;
      transition: border-color 0.1s ease, color 0.1s ease, background-color 0.1s ease;
    }

    .aura-mg-keychip.is-target {
      color: #DDEAF2;
      background: #191B24;
      border-color: #DDEAF2;
      box-shadow: 3px 3px 0 #040508;
    }

    .aura-mg-keychip:hover {
      border-color: #788C9E;
      color: #DDEAF2;
    }

    @media (max-width: 600px) {
      .aura-mg-card {
        padding: 14px;
        gap: 10px;
      }

      .aura-mg-actions {
        flex-direction: column;
        align-items: stretch;
      }
    }

    @media (max-width: 820px), (max-height: 520px) and (pointer: coarse) {
      .aura-mg-card {
        width: min(95vw, 1060px);
        max-height: 90dvh;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }

      .aura-mg-card button {
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      .aura-mg-card .aura-mg-hold-btn,
      .aura-mg-card .aura-mg-keychip,
      .aura-mg-card .aura-mg-canvas {
        touch-action: none;
      }
    }

    @media (max-height: 520px) and (pointer: coarse) {
      .aura-mg-card {
        padding: 12px 14px;
        gap: 8px;
      }

      .aura-mg-stage {
        max-height: 42dvh;
      }

      .aura-mg-canvas {
        width: min(100%, calc(40dvh * 16 / 9));
      }
    }
  `;
  document.head.appendChild(style);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function loadProtagonistSilhouette(
  gender: 'fem' | 'masc',
  chapter = 1,
): Promise<BakedSilhouette | null> {
  const src = resolveCharacterSprite('protagonist', gender, chapter);
  const cached = silhouetteCache.get(src);
  if (cached) return cached;

  const task = new Promise<BakedSilhouette | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const fullW = img.naturalWidth || 70;
      const fullH = img.naturalHeight || 224;
      const cropW = fullW;
      const cropH = Math.max(48, Math.round(fullH * 0.43));

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = cropW;
      srcCanvas.height = cropH;
      const srcCtx = srcCanvas.getContext('2d');
      if (!srcCtx) {
        resolve(null);
        return;
      }
      srcCtx.imageSmoothingEnabled = false;
      srcCtx.drawImage(img, 0, 0, cropW, cropH, 0, 0, cropW, cropH);

      const imgData = srcCtx.getImageData(0, 0, cropW, cropH);
      const px = imgData.data;

      const darkCanvas = document.createElement('canvas');
      darkCanvas.width = cropW;
      darkCanvas.height = cropH;
      const darkCtx = darkCanvas.getContext('2d');

      const brightCanvas = document.createElement('canvas');
      brightCanvas.width = cropW;
      brightCanvas.height = cropH;
      const brightCtx = brightCanvas.getContext('2d');

      if (!darkCtx || !brightCtx) {
        resolve(null);
        return;
      }

      const darkData = darkCtx.createImageData(cropW, cropH);
      const brightData = brightCtx.createImageData(cropW, cropH);

      const isOpaque = (x: number, y: number): boolean => {
        if (x < 0 || y < 0 || x >= cropW || y >= cropH) return false;
        return px[(y * cropW + x) * 4 + 3] > 50;
      };

      for (let y = 0; y < cropH; y++) {
        for (let x = 0; x < cropW; x++) {
          const idx = (y * cropW + x) * 4;
          const a = px[idx + 3];
          if (a <= 50) continue;

          const topEmpty = !isOpaque(x, y - 1);
          const leftEmpty = !isOpaque(x - 1, y);
          const rightEmpty = !isOpaque(x + 1, y);
          const bottomEmpty = !isOpaque(x, y + 1);
          const isRim = topEmpty || leftEmpty || rightEmpty;
          const isSoftRim = isRim || bottomEmpty;

          // Dark moody silhouette: #08090D core, #191B24 body mid, #788C9E subtle top/side rim
          if (isRim && y < cropH - 2) {
            darkData.data[idx] = 120; // #788C9E
            darkData.data[idx + 1] = 140;
            darkData.data[idx + 2] = 158;
            darkData.data[idx + 3] = 215;
          } else if (isSoftRim) {
            darkData.data[idx] = 25; // #191B24
            darkData.data[idx + 1] = 27;
            darkData.data[idx + 2] = 36;
            darkData.data[idx + 3] = 255;
          } else {
            darkData.data[idx] = 15;
            darkData.data[idx + 1] = 17;
            darkData.data[idx + 2] = 24;
            darkData.data[idx + 3] = 255;
          }

          // Bright win silhouette: original sprite softly lifted with #DDEAF2 clarity
          brightData.data[idx] = Math.min(255, Math.round(lerp(px[idx], 221, 0.22)));
          brightData.data[idx + 1] = Math.min(255, Math.round(lerp(px[idx + 1], 234, 0.22)));
          brightData.data[idx + 2] = Math.min(255, Math.round(lerp(px[idx + 2], 242, 0.22)));
          brightData.data[idx + 3] = a;
        }
      }

      darkCtx.putImageData(darkData, 0, 0);
      brightCtx.putImageData(brightData, 0, 0);
      resolve({ dark: darkCanvas, bright: brightCanvas });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

  silhouetteCache.set(src, task);
  return task;
}

export function mountBreathingMiniGame(
  container: HTMLElement,
  whisper: string,
  callbacks: BreathingCallbacks,
): () => void {
  ensureAuraStyles();
  container.innerHTML = '';

  const root = document.createElement('div');
  root.className = 'aura-mg-root';

  const card = document.createElement('div');
  card.className = 'aura-mg-card';

  const header = document.createElement('div');
  header.className = 'aura-mg-header';

  const titleEl = document.createElement('h3');
  titleEl.className = 'aura-mg-title';
  titleEl.textContent = 'Controlar a Respiração';

  const counterEl = document.createElement('div');
  counterEl.className = 'aura-mg-counter';
  counterEl.textContent = '0 / 2';

  header.append(titleEl, counterEl);

  const whisperEl = document.createElement('p');
  whisperEl.className = 'aura-mg-whisper';
  whisperEl.textContent = whisper ? `“${whisper}”` : '';

  const stage = document.createElement('div');
  stage.className = 'aura-mg-stage';

  const canvas = document.createElement('canvas');
  canvas.className = 'aura-mg-canvas';
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  stage.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for breathing canvas');
  }

  const cueEl = document.createElement('p');
  cueEl.className = 'aura-mg-cue';
  cueEl.textContent = '1. SEGURE [ESPAÇO] ou o botão para inspirar';

  const actions = document.createElement('div');
  actions.className = 'aura-mg-actions';

  const holdBtn = document.createElement('button');
  holdBtn.type = 'button';
  holdBtn.className = 'aura-mg-hold-btn';
  holdBtn.textContent = 'Segurar para inspirar';

  const yieldBtn = document.createElement('button');
  yieldBtn.type = 'button';
  yieldBtn.className = 'aura-mg-yield-btn';
  yieldBtn.textContent = 'Ceder';

  actions.append(holdBtn, yieldBtn);
  card.append(header, whisperEl, stage, cueEl, actions);
  root.appendChild(card);
  container.appendChild(root);

  const particles: InkParticle[] = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 47) % CANVAS_W,
    y: (i * 31) % CANVAS_H,
    vx: ((i % 5) - 2) * 3.2,
    vy: -4 - (i % 4) * 2.2,
    radius: 4 + (i % 6) * 2.4,
    alpha: 0.14 + (i % 4) * 0.06,
    phase: i * 0.7,
    tone: i % 3 === 0 ? 'slate' : 'charcoal',
  }));

  const ripples: RippleRing[] = [];

  const TOTAL_CYCLES = 2;
  const BAND_MIN = 0.50;
  const BAND_MAX = 0.88;
  const HOLD_REQUIRED_SEC = 0.45;
  const MIN_RADIUS = 20;
  const MAX_RADIUS = 82;

  let cyclesCompleted = 0;
  let breath = 0.08;
  let holdInBandSec = 0;
  let pulsedThisCycle = false;
  let phase: 'idle' | 'inhale' | 'exhale' | 'settling' = 'idle';
  let keyHeld = false;
  let pointerHeld = false;
  let dismounted = false;
  let completed = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let lastTime = secureNow();
  let elapsed = 0;

  const isHolding = (): boolean => keyHeld || pointerHeld;

  const finish = (calmed: boolean): void => {
    if (completed || dismounted) return;
    completed = true;
    callbacks.onComplete(calmed);
  };

  const updateHoldVisuals = (): void => {
    holdBtn.classList.toggle('is-active', isHolding() && !completed);
  };

  const updateCue = (): void => {
    if (phase === 'settling') {
      cueEl.textContent = 'Respiração firme. O ruído recua.';
      cueEl.classList.add('is-calm');
      return;
    }
    if (pulsedThisCycle || phase === 'exhale') {
      cueEl.textContent = '3. SOLTE DEVAGAR para expirar';
      cueEl.classList.remove('is-calm');
      return;
    }
    if (isHolding()) {
      if (breath >= BAND_MIN && breath <= BAND_MAX) {
        cueEl.textContent = '2. MANTENHA NA FAIXA CALMA';
        cueEl.classList.add('is-calm');
      } else if (breath > BAND_MAX) {
        cueEl.textContent = '2. MANTENHA NA FAIXA CALMA';
        cueEl.classList.remove('is-calm');
      } else {
        cueEl.textContent = '1. SEGURE [ESPAÇO] ou o botão para inspirar';
        cueEl.classList.remove('is-calm');
      }
      return;
    }
    cueEl.textContent = '1. SEGURE [ESPAÇO] ou o botão para inspirar';
    cueEl.classList.remove('is-calm');
  };

  const drawFrame = (dt: number): void => {
    elapsed += dt;

    if (phase !== 'settling' && !completed) {
      const prevPhase = phase;
      if (isHolding()) {
        if (phase === 'exhale') {
          // Allow seamless re-inhale if player presses again after exhale started
          if (breath <= 0.16) {
            phase = 'inhale';
            pulsedThisCycle = false;
            holdInBandSec = 0;
          }
        } else {
          phase = 'inhale';
        }

        if (phase === 'inhale') {
          if (pulsedThisCycle) {
            // Gently hover near center of calm zone until player releases
            const target = 0.69;
            breath = lerp(breath, target, Math.min(1, dt * 4.5));
          } else {
            breath = Math.min(0.95, breath + dt * 0.22);
            if (breath >= BAND_MIN && breath <= BAND_MAX) {
              holdInBandSec += dt;
              if (holdInBandSec >= HOLD_REQUIRED_SEC) {
                pulsedThisCycle = true;
                ripples.push({
                  radius: lerp(MIN_RADIUS, MAX_RADIUS, breath),
                  alpha: 0.85,
                  speed: 38,
                });
                callbacks.onPulseSfx();
              }
            } else {
              holdInBandSec = Math.max(0, holdInBandSec - dt * 0.5);
            }
          }
        }
      } else {
        if (pulsedThisCycle) {
          phase = 'exhale';
          breath = Math.max(0.08, breath - dt * 0.26);
          if (breath <= 0.10) {
            pulsedThisCycle = false;
            holdInBandSec = 0;
            cyclesCompleted += 1;
            counterEl.textContent = `${cyclesCompleted} / ${TOTAL_CYCLES}`;
            counterEl.classList.add('is-lit');
            ripples.push({
              radius: lerp(MIN_RADIUS, MAX_RADIUS, 0.12),
              alpha: 0.65,
              speed: 52,
            });
            callbacks.onSuccessSfx();

            if (cyclesCompleted >= TOTAL_CYCLES) {
              phase = 'settling';
              finishTimer = window.setTimeout(() => {
                finish(true);
              }, 380);
            } else {
              phase = 'idle';
            }
          }
        } else {
          phase = 'idle';
          holdInBandSec = 0;
          breath = Math.max(0.08, breath - dt * 0.25);
        }
      }
      if (phase !== prevPhase) {
        if (phase === 'inhale') {
          callbacks.onBreathSfx?.('in');
        } else if (phase === 'exhale') {
          callbacks.onBreathSfx?.('out');
        }
      }
      updateCue();
    } else if (phase === 'settling') {
      breath = lerp(breath, 0.14, Math.min(1, dt * 4));
    }

    // Stability factor 0 -> 1 as cycles complete & breath enters calm zone
    const cycleStability = cyclesCompleted / TOTAL_CYCLES;
    const activeStability = pulsedThisCycle ? 0.22 : 0;
    const stability = clamp(cycleStability + activeStability, 0, 1);

    // Clear deep black background
    ctx.fillStyle = PALETTE.black;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle atmospheric ink gradient in center
    const bgGrad = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.52,
      12,
      CANVAS_W * 0.5,
      CANVAS_H * 0.52,
      175,
    );
    bgGrad.addColorStop(0, 'rgba(25, 27, 36, 0.48)');
    bgGrad.addColorStop(1, 'rgba(8, 9, 13, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Drifting ink-in-water shadow particles
    const speedScale = lerp(1, 0.35, stability);
    const particleAlphaScale = lerp(1, 0.4, stability);
    for (const p of particles) {
      p.x += (p.vx * speedScale + Math.sin(elapsed * 0.8 + p.phase) * 3.5) * dt;
      p.y += p.vy * speedScale * dt;

      if (p.y < -p.radius * 2) {
        p.y = CANVAS_H + p.radius * 2;
        p.x = (p.x + 73) % CANVAS_W;
      }
      if (p.x < -p.radius * 2) p.x = CANVAS_W + p.radius;
      if (p.x > CANVAS_W + p.radius * 2) p.x = -p.radius;

      ctx.save();
      ctx.globalAlpha = p.alpha * particleAlphaScale;
      ctx.fillStyle = p.tone === 'slate' ? PALETTE.slate : PALETTE.charcoal;
      ctx.beginPath();
      ctx.ellipse(
        p.x,
        p.y,
        p.radius * (1 + 0.18 * Math.sin(elapsed + p.phase)),
        p.radius * 0.72,
        Math.sin(p.phase) * 0.4,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }

    // Two subtle distant pale eyes that fade out as breathing stabilizes
    const eyeAlpha = Math.max(0, (1 - stability * 1.05) * (0.52 + 0.08 * Math.sin(elapsed * 2.1)));
    if (eyeAlpha > 0.01) {
      const eyeY = 66;
      const leftEyeX = CANVAS_W * 0.5 - 16;
      const rightEyeX = CANVAS_W * 0.5 + 16;

      ctx.save();
      for (const ex of [leftEyeX, rightEyeX]) {
        const halo = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, 14);
        halo.addColorStop(0, `rgba(221, 234, 242, ${(eyeAlpha * 0.85).toFixed(3)})`);
        halo.addColorStop(0.35, `rgba(120, 140, 158, ${(eyeAlpha * 0.32).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(8, 9, 13, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ex, eyeY, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = eyeAlpha;
        ctx.fillStyle = PALETTE.light;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 3.2, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const cx = CANVAS_W * 0.5;
    const cy = 120;
    const bandInnerR = lerp(MIN_RADIUS, MAX_RADIUS, BAND_MIN);
    const bandOuterR = lerp(MIN_RADIUS, MAX_RADIUS, BAND_MAX);
    const bandCenterR = (bandInnerR + bandOuterR) * 0.5;

    // Calm zone band fill + dashed target ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, bandOuterR, 0, Math.PI * 2);
    ctx.arc(cx, cy, bandInnerR, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(120, 140, 158, 0.18)';
    ctx.fill();

    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -elapsed * 8;
    ctx.strokeStyle = PALETTE.light;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, bandCenterR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = 'rgba(221, 234, 242, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, bandInnerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, bandOuterR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Expanding pulse ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.radius += rp.speed * dt;
      rp.alpha -= dt * 0.85;
      if (rp.alpha <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = PALETTE.light;
      ctx.globalAlpha = rp.alpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Luminous pale breathing ring
    const currentR = lerp(MIN_RADIUS, MAX_RADIUS, breath);
    const inBand = breath >= BAND_MIN && breath <= BAND_MAX;
    const holdRatio = clamp(holdInBandSec / HOLD_REQUIRED_SEC, 0, 1);

    ctx.save();
    // Soft outer halo on breathing ring
    ctx.strokeStyle = inBand || pulsedThisCycle ? 'rgba(221, 234, 242, 0.25)' : 'rgba(120, 140, 158, 0.16)';
    ctx.lineWidth = pulsedThisCycle ? 8 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, currentR, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp main ring
    ctx.strokeStyle = PALETTE.light;
    ctx.lineWidth = inBand || pulsedThisCycle ? 2.6 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, currentR, 0, Math.PI * 2);
    ctx.stroke();

    // Hold-progress arc when inside calm band
    if (inBand && !pulsedThisCycle && holdRatio > 0.02) {
      ctx.strokeStyle = PALETTE.light;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, currentR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdRatio);
      ctx.stroke();
    }

    // Subtle inner core dot
    ctx.fillStyle = pulsedThisCycle ? PALETTE.light : PALETTE.slate;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const loop = (): void => {
    if (dismounted) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
    lastTime = now;
    drawFrame(dt);
    rafId = window.requestAnimationFrame(loop);
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (!isTrustedInput(e)) return;
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (!keyHeld) {
        keyHeld = true;
        updateHoldVisuals();
      }
    }
  };

  const onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      keyHeld = false;
      updateHoldVisuals();
    }
  };

  const onPointerDown = (e: PointerEvent): void => {
    if (!isTrustedInput(e)) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    pointerHeld = true;
    updateHoldVisuals();
  };

  const onPointerUp = (): void => {
    if (pointerHeld) {
      pointerHeld = false;
      updateHoldVisuals();
    }
  };

  const onBlur = (): void => {
    keyHeld = false;
    pointerHeld = false;
    updateHoldVisuals();
  };

  const onYieldClick = (): void => {
    finish(false);
  };

  const preventHoldMenu = (e: Event): void => {
    e.preventDefault();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', onBlur);
  holdBtn.addEventListener('contextmenu', preventHoldMenu);
  holdBtn.addEventListener('touchstart', preventHoldMenu, { passive: false });
  holdBtn.addEventListener('pointerdown', onPointerDown);
  holdBtn.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('contextmenu', preventHoldMenu);
  canvas.addEventListener('touchstart', preventHoldMenu, { passive: false });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointercancel', onPointerUp);
  yieldBtn.addEventListener('click', onYieldClick);

  rafId = window.requestAnimationFrame(loop);

  return () => {
    dismounted = true;
    window.cancelAnimationFrame(rafId);
    if (finishTimer !== null) {
      window.clearTimeout(finishTimer);
      finishTimer = null;
    }
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('blur', onBlur);
    holdBtn.removeEventListener('contextmenu', preventHoldMenu);
    holdBtn.removeEventListener('touchstart', preventHoldMenu);
    holdBtn.removeEventListener('pointerdown', onPointerDown);
    holdBtn.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('contextmenu', preventHoldMenu);
    canvas.removeEventListener('touchstart', preventHoldMenu);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointercancel', onPointerUp);
    yieldBtn.removeEventListener('click', onYieldClick);
    container.innerHTML = '';
  };
}

function buildWireStrands(): WireStrand[] {
  const keys: WireKey[] = ['A', 'S', 'D', 'Espaço'];
  // Shuffle key sequence so each breakout feels tense and unscripted
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = keys[i];
    keys[i] = keys[j];
    keys[j] = tmp;
  }

  const configs: Array<{ yOffset: number; tilt: number; bow: number; knotT: number }> = [
    { yOffset: -11, tilt: -5, bow: 8, knotT: 0.34 },
    { yOffset: -3, tilt: 4, bow: 10, knotT: 0.64 },
    { yOffset: 5, tilt: -4, bow: 9, knotT: 0.42 },
    { yOffset: 13, tilt: 6, bow: 11, knotT: 0.58 },
  ];

  return configs.map((cfg, index) => ({
    index,
    yOffset: cfg.yOffset,
    tilt: cfg.tilt,
    bow: cfg.bow,
    snapped: false,
    snapAnim: 0,
    knotT: cfg.knotT,
    key: keys[index],
    barbOffsets: [0.22, 0.38, 0.52, 0.67, 0.81],
  }));
}

function evalQuadBezier(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number,
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * p0x + 2 * inv * t * cx + t * t * p1x,
    y: inv * inv * p0y + 2 * inv * t * cy + t * t * p1y,
  };
}

export function mountThroatWiresMiniGame(
  container: HTMLElement,
  targetChoiceText: string,
  whisper: string,
  gender: 'fem' | 'masc',
  callbacks: ThroatWiresCallbacks,
  chapter = 1,
): () => void {
  ensureAuraStyles();
  container.innerHTML = '';

  const root = document.createElement('div');
  root.className = 'aura-mg-root';

  const card = document.createElement('div');
  card.className = 'aura-mg-card';

  const header = document.createElement('div');
  header.className = 'aura-mg-header';

  const titleEl = document.createElement('h3');
  titleEl.className = 'aura-mg-title';
  titleEl.textContent = 'Arames na Garganta';

  const counterEl = document.createElement('div');
  counterEl.className = 'aura-mg-counter';
  counterEl.textContent = '0 / 4';

  header.append(titleEl, counterEl);

  const targetBox = document.createElement('div');
  targetBox.className = 'aura-mg-target-line';

  const targetLabel = document.createElement('span');
  targetLabel.className = 'aura-mg-target-label';
  targetLabel.textContent = 'Tentando dizer';

  const targetQuote = document.createElement('span');
  targetQuote.className = 'aura-mg-target-quote';
  const cleanQuoteText = targetChoiceText.trim().replace(/^[“”"']+|[“”"']+$/g, '');
  targetQuote.textContent = `“${cleanQuoteText}”`;

  targetBox.append(targetLabel, targetQuote);

  const timerRow = document.createElement('div');
  timerRow.className = 'aura-mg-timer-row';

  const timerTrack = document.createElement('div');
  timerTrack.className = 'aura-mg-timer-track';

  const timerFill = document.createElement('div');
  timerFill.className = 'aura-mg-timer-fill';
  timerTrack.appendChild(timerFill);

  const timerText = document.createElement('span');
  timerText.className = 'aura-mg-timer-text';
  timerText.textContent = '22.0s';

  timerRow.append(timerTrack, timerText);

  const instructionBanner = document.createElement('p');
  instructionBanner.className = 'aura-mg-instruction-banner';
  instructionBanner.textContent =
    'Arrebente os 4 nós antes do tempo acabar — aperte a tecla destacada ou clique no nó brilhando';

  const stage = document.createElement('div');
  stage.className = 'aura-mg-stage';

  const canvas = document.createElement('canvas');
  canvas.className = 'aura-mg-canvas is-clickable';
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  stage.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for throat wires canvas');
  }

  const whisperEl = document.createElement('p');
  whisperEl.className = 'aura-mg-whisper';
  whisperEl.textContent = whisper ? `“${whisper}”` : '';

  const keybar = document.createElement('div');
  keybar.className = 'aura-mg-keybar';

  const keyChips = new Map<WireKey, HTMLButtonElement>();
  const allKeys: WireKey[] = ['A', 'S', 'D', 'Espaço'];
  for (const k of allKeys) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'aura-mg-keychip';
    chip.textContent = k === 'Espaço' ? '[Espaço]' : `[${k}]`;
    keyChips.set(k, chip);
    keybar.appendChild(chip);
  }

  card.append(header, targetBox, timerRow, instructionBanner, stage, whisperEl, keybar);
  root.appendChild(card);
  container.appendChild(root);

  const TOTAL_TIME_SEC = 22.0;
  const TOTAL_KNOTS = 4;

  // Sprite drawn at 4x pixel scale: 35*4=140px wide, 48*4=192px tall
  const SPRITE_SCALE = 4;
  const SPRITE_W = 35 * SPRITE_SCALE;
  const SPRITE_H = 48 * SPRITE_SCALE;
  const SPRITE_DX = Math.round((CANVAS_W - SPRITE_W) / 2);
  const SPRITE_DY = CANVAS_H - SPRITE_H;

  // Neck and eye coordinates measured from the 35x48 head/shoulders crop
  const neckCenterX = SPRITE_DX + (gender === 'fem' ? 18.5 : 19.5) * SPRITE_SCALE;
  const neckCenterY = SPRITE_DY + (gender === 'fem' ? 19.5 : 18.5) * SPRITE_SCALE;
  const eyeLeftX = SPRITE_DX + (gender === 'fem' ? 18.5 : 20.5) * SPRITE_SCALE;
  const eyeRightX = SPRITE_DX + (gender === 'fem' ? 23.0 : 25.0) * SPRITE_SCALE;
  const eyeY = SPRITE_DY + (gender === 'fem' ? 10.2 : 11.0) * SPRITE_SCALE;

  const strands = buildWireStrands();
  const dust: DustParticle[] = [];
  const bgParticles: InkParticle[] = Array.from({ length: 20 }, (_, i) => ({
    x: (i * 59) % CANVAS_W,
    y: (i * 41) % CANVAS_H,
    vx: ((i % 3) - 1) * 4,
    vy: -5 - (i % 4) * 2.5,
    radius: 3 + (i % 5) * 2,
    alpha: 0.14 + (i % 3) * 0.05,
    phase: i * 0.9,
    tone: i % 2 === 0 ? 'charcoal' : 'slate',
  }));

  let silhouettes: BakedSilhouette | null = null;
  let dismounted = false;
  let outcome: 'playing' | 'won' | 'failed' = 'playing';
  let completed = false;
  let timeLeft = TOTAL_TIME_SEC;
  let tightness = 0.15;
  let snappedCount = 0;
  let shakeTimer = 0;
  let eyeFlashTimer = 0;
  let outcomeElapsed = 0;
  let elapsed = 0;
  let activeKnotPos: { x: number; y: number } = { x: neckCenterX, y: neckCenterY };
  let pulseTimer = 0;
  let rafId = 0;
  let endTimer: number | null = null;
  let lastTime = secureNow();

  void loadProtagonistSilhouette(gender, chapter).then((loaded) => {
    if (!dismounted) {
      silhouettes = loaded;
    }
  });

  const getActiveStrand = (): WireStrand | undefined => strands.find((s) => !s.snapped);

  const syncTargetChip = (): void => {
    const active = getActiveStrand();
    for (const [k, chip] of keyChips.entries()) {
      chip.classList.toggle('is-target', outcome === 'playing' && active?.key === k);
    }
  };
  syncTargetChip();

  const spawnBurst = (x: number, y: number, count: number, speed = 85): void => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      dust.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 14,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.95,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        bright: i % 3 !== 0,
      });
    }
  };

  const triggerWin = (): void => {
    if (outcome !== 'playing') return;
    outcome = 'won';
    outcomeElapsed = 0;
    syncTargetChip();
    canvas.classList.remove('is-clickable');
    whisperEl.textContent = 'Você força a voz além do nó.';
    whisperEl.classList.add('is-intense');

    // Shatter dust along the neck coils
    for (let i = 0; i < 40; i++) {
      const px = neckCenterX + (Math.random() - 0.5) * 140;
      const py = neckCenterY + (Math.random() - 0.5) * 36;
      dust.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 65,
        size: 1.8 + Math.random() * 2.4,
        alpha: 0.95,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        bright: i % 2 === 0,
      });
    }

    endTimer = window.setTimeout(() => {
      if (!completed && !dismounted) {
        completed = true;
        callbacks.onComplete(true);
      }
    }, 550);
  };

  const triggerFail = (): void => {
    if (outcome !== 'playing') return;
    outcome = 'failed';
    outcomeElapsed = 0;
    tightness = 1.0;
    syncTargetChip();
    canvas.classList.remove('is-clickable');
    whisperEl.textContent = whisper ? `“${whisper}”` : 'As palavras travam na garganta.';
    whisperEl.classList.add('is-intense');
    callbacks.onTightenSfx();

    endTimer = window.setTimeout(() => {
      if (!completed && !dismounted) {
        completed = true;
        callbacks.onComplete(false);
      }
    }, 800);
  };

  const computeStrandGeometry = (
    strand: WireStrand,
    tVal: number,
  ): { p0x: number; p0y: number; cx: number; cy: number; p1x: number; p1y: number } => {
    const pinch = lerp(18, 2, tVal);
    const span = lerp(128, 72, tVal);
    const yBase = neckCenterY + strand.yOffset * lerp(1.2, 0.72, tVal);
    const vib = Math.sin(elapsed * (7 + tVal * 15) + strand.index * 1.9) * (0.6 + tVal * 1.6);

    const p0x = neckCenterX - span;
    const p0y = yBase - strand.tilt * 1.8 + vib;
    const p1x = neckCenterX + span;
    const p1y = yBase + strand.tilt * 1.8 - vib;
    const cx = neckCenterX;
    const cy = yBase + strand.bow + pinch * (strand.index % 2 === 0 ? -0.45 : 0.45);

    return { p0x, p0y, cx, cy, p1x, p1y };
  };

  const attemptKey = (pressedKey: WireKey): void => {
    if (outcome !== 'playing') return;
    const active = getActiveStrand();
    if (!active) return;

    if (pressedKey === active.key) {
      active.snapped = true;
      active.snapAnim = 1;
      snappedCount += 1;
      counterEl.textContent = `${snappedCount} / ${TOTAL_KNOTS}`;
      counterEl.classList.add('is-lit');
      tightness = Math.max(0.12, tightness - 0.2);

      const geom = computeStrandGeometry(active, tightness);
      const pos = evalQuadBezier(geom.p0x, geom.p0y, geom.cx, geom.cy, geom.p1x, geom.p1y, active.knotT);
      spawnBurst(pos.x, pos.y, 18, 95);
      callbacks.onSnapSfx();

      if (snappedCount >= TOTAL_KNOTS) {
        triggerWin();
      } else {
        syncTargetChip();
      }
    } else {
      handleWrongInput();
    }
  };

  const handleWrongInput = (): void => {
    if (outcome !== 'playing') return;
    tightness = Math.min(1.0, tightness + 0.12);
    shakeTimer = 0.24;
    eyeFlashTimer = 0.28;
    callbacks.onTightenSfx();
    callbacks.onErrorSfx?.();
    if (tightness >= 1.0) {
      triggerFail();
    }
  };

  const drawCanvas = (dt: number): void => {
    elapsed += dt;

    if (outcome === 'playing') {
      timeLeft = Math.max(0, timeLeft - dt);
      tightness = Math.min(1.0, tightness + dt * 0.037);

      if (tightness >= 0.38) {
        pulseTimer += dt;
        const pulseInterval = lerp(1.35, 0.65, tightness);
        if (pulseTimer >= pulseInterval) {
          pulseTimer = 0;
          callbacks.onPulseSfx?.();
        }
      }

      const ratio = clamp(timeLeft / TOTAL_TIME_SEC, 0, 1);
      timerFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      timerFill.classList.toggle('is-low', timeLeft <= 5.0);
      timerText.textContent = `${timeLeft.toFixed(1)}s`;

      if (timeLeft <= 0 || tightness >= 1.0) {
        triggerFail();
      }
    } else {
      outcomeElapsed += dt;
    }

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (eyeFlashTimer > 0) eyeFlashTimer = Math.max(0, eyeFlashTimer - dt);

    const shakeMag = shakeTimer > 0 ? (shakeTimer / 0.24) * 5.5 : outcome === 'failed' ? 1.4 : 0;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    ctx.save();
    ctx.fillStyle = PALETTE.black;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle atmospheric radial behind silhouette
    const halo = ctx.createRadialGradient(
      neckCenterX,
      neckCenterY - 12,
      10,
      neckCenterX,
      neckCenterY - 12,
      155,
    );
    if (outcome === 'won') {
      const winGlow = clamp(outcomeElapsed / 0.35, 0, 1);
      halo.addColorStop(0, `rgba(221, 234, 242, ${(0.24 * winGlow).toFixed(3)})`);
      halo.addColorStop(0.55, 'rgba(120, 140, 158, 0.14)');
      halo.addColorStop(1, 'rgba(8, 9, 13, 0)');
    } else {
      halo.addColorStop(0, 'rgba(25, 27, 36, 0.72)');
      halo.addColorStop(1, 'rgba(8, 9, 13, 0)');
    }
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.translate(shakeX, shakeY);

    // Drifting ink particles behind silhouette
    for (const p of bgParticles) {
      p.x += (p.vx + Math.sin(elapsed + p.phase) * 3) * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = CANVAS_H + 10;
        p.x = (p.x + 67) % CANVAS_W;
      }
      ctx.save();
      ctx.globalAlpha = outcome === 'won' ? p.alpha * 0.4 : p.alpha;
      ctx.fillStyle = p.tone === 'slate' ? PALETTE.slate : PALETTE.charcoal;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw real protagonist sprite zoomed cleanly as moody silhouette
    ctx.imageSmoothingEnabled = false;
    if (silhouettes) {
      ctx.drawImage(silhouettes.dark, SPRITE_DX, SPRITE_DY, SPRITE_W, SPRITE_H);
      if (outcome === 'won') {
        const winAlpha = clamp(outcomeElapsed / 0.35, 0, 1);
        ctx.save();
        ctx.globalAlpha = winAlpha;
        ctx.drawImage(silhouettes.bright, SPRITE_DX, SPRITE_DY, SPRITE_W, SPRITE_H);
        ctx.restore();
      }
    }

    // Draw subtle choking collar shadow darkening the neck as tightness climbs
    if (outcome !== 'won') {
      const chokeAlpha = clamp(tightness * 0.75, 0.08, 0.78);
      const chokeGrad = ctx.createRadialGradient(
        neckCenterX,
        neckCenterY,
        4,
        neckCenterX,
        neckCenterY,
        56,
      );
      chokeGrad.addColorStop(0, `rgba(8, 9, 13, ${chokeAlpha.toFixed(3)})`);
      chokeGrad.addColorStop(1, 'rgba(8, 9, 13, 0)');
      ctx.fillStyle = chokeGrad;
      ctx.fillRect(neckCenterX - 65, neckCenterY - 35, 130, 70);
    }

    // Draw barbed wire strands coiled around throat
    const activeStrand = getActiveStrand();
    for (const strand of strands) {
      if (strand.snapped) {
        if (strand.snapAnim > 0) {
          strand.snapAnim = Math.max(0, strand.snapAnim - dt * 3.5);
          const geom = computeStrandGeometry(strand, tightness);
          ctx.save();
          ctx.globalAlpha = strand.snapAnim;
          ctx.strokeStyle = PALETTE.slate;
          ctx.lineWidth = 2;
          // Recoiling snapped wire stubs
          ctx.beginPath();
          ctx.moveTo(geom.p0x, geom.p0y);
          ctx.lineTo(lerp(geom.p0x, geom.cx, 0.25), geom.p0y + 6);
          ctx.moveTo(geom.p1x, geom.p1y);
          ctx.lineTo(lerp(geom.p1x, geom.cx, 0.25), geom.p1y + 6);
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }

      const geom = computeStrandGeometry(strand, tightness);
      const isActive = outcome === 'playing' && activeStrand?.index === strand.index;

      // Back coil wrap shadow (curves around throat sides)
      ctx.save();
      ctx.strokeStyle = PALETTE.black;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(geom.p0x, geom.p0y);
      ctx.quadraticCurveTo(geom.cx, geom.cy, geom.p1x, geom.p1y);
      ctx.stroke();

      // Main metallic/ink wire strand
      ctx.strokeStyle = isActive ? PALETTE.slate : PALETTE.charcoal;
      ctx.lineWidth = isActive ? 2.6 : 2.1;
      ctx.beginPath();
      ctx.moveTo(geom.p0x, geom.p0y);
      ctx.quadraticCurveTo(geom.cx, geom.cy, geom.p1x, geom.p1y);
      ctx.stroke();

      // Secondary twisted wire filament
      ctx.strokeStyle = isActive ? 'rgba(221, 234, 242, 0.48)' : 'rgba(120, 140, 158, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(geom.p0x, geom.p0y + 1.5);
      ctx.quadraticCurveTo(geom.cx, geom.cy - 2.5, geom.p1x, geom.p1y - 1.5);
      ctx.stroke();

      // Sharp barbed wire ticks + pale glint ticks along the curve
      for (let b = 0; b < strand.barbOffsets.length; b++) {
        const bt = strand.barbOffsets[b];
        const pt = evalQuadBezier(geom.p0x, geom.p0y, geom.cx, geom.cy, geom.p1x, geom.p1y, bt);
        const dir = b % 2 === 0 ? 1 : -1;

        ctx.strokeStyle = PALETTE.slate;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pt.x - 4, pt.y - 4 * dir);
        ctx.lineTo(pt.x + 4, pt.y + 4 * dir);
        ctx.moveTo(pt.x - 3, pt.y + 3 * dir);
        ctx.lineTo(pt.x + 3, pt.y - 3 * dir);
        ctx.stroke();

        // Tiny pale metallic glint tick
        ctx.fillStyle = PALETTE.light;
        ctx.globalAlpha = isActive ? 0.85 : 0.45;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y - 1), 2, 2);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    // Active pulsing tension knot
    if (outcome === 'playing' && activeStrand) {
      const geom = computeStrandGeometry(activeStrand, tightness);
      const pos = evalQuadBezier(
        geom.p0x,
        geom.p0y,
        geom.cx,
        geom.cy,
        geom.p1x,
        geom.p1y,
        activeStrand.knotT,
      );
      activeKnotPos = pos;

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 7.0);
      const outerR = 25 + pulse * 6;
      const boxW = activeStrand.key === 'Espaço' ? 72 : 36;
      const boxH = 30;

      ctx.save();
      // Soft glowing beacon behind active knot
      const knotGlow = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, outerR + 14);
      knotGlow.addColorStop(0, `rgba(221, 234, 242, ${(0.34 + pulse * 0.22).toFixed(3)})`);
      knotGlow.addColorStop(0.55, 'rgba(120, 140, 158, 0.18)');
      knotGlow.addColorStop(1, 'rgba(8, 9, 13, 0)');
      ctx.fillStyle = knotGlow;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, outerR + 14, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing outer ring around knot
      ctx.strokeStyle = `rgba(221, 234, 242, ${(0.55 + pulse * 0.4).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Sharp ink badge for key prompt
      ctx.fillStyle = PALETTE.black;
      ctx.fillRect(Math.round(pos.x - boxW / 2), Math.round(pos.y - boxH / 2), boxW, boxH);
      ctx.strokeStyle = PALETTE.light;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(Math.round(pos.x - boxW / 2), Math.round(pos.y - boxH / 2), boxW, boxH);

      ctx.fillStyle = PALETTE.light;
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeStrand.key, pos.x, pos.y + 0.5);
      ctx.restore();
    }

    // Pale luminous eyes flash on wrong key or glow intensely on failure
    const failEyeStrength = outcome === 'failed' ? clamp(outcomeElapsed / 0.25, 0.35, 1) : 0;
    const flashEyeStrength = eyeFlashTimer > 0 ? clamp(eyeFlashTimer / 0.28, 0, 1) : 0;
    const eyeStrength = Math.max(failEyeStrength, flashEyeStrength);

    if (eyeStrength > 0.02) {
      ctx.save();
      if (outcome === 'failed') {
        // Darken surroundings on fail so the two pale eyes dominate
        ctx.fillStyle = `rgba(8, 9, 13, ${(0.55 * failEyeStrength).toFixed(3)})`;
        ctx.fillRect(-10, -10, CANVAS_W + 20, CANVAS_H + 20);
      }

      for (const ex of [eyeLeftX, eyeRightX]) {
        const eyeGlow = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, 16);
        eyeGlow.addColorStop(0, `rgba(221, 234, 242, ${(eyeStrength * 0.95).toFixed(3)})`);
        eyeGlow.addColorStop(0.35, `rgba(120, 140, 158, ${(eyeStrength * 0.45).toFixed(3)})`);
        eyeGlow.addColorStop(1, 'rgba(8, 9, 13, 0)');
        ctx.fillStyle = eyeGlow;
        ctx.beginPath();
        ctx.arc(ex, eyeY, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = eyeStrength;
        ctx.fillStyle = PALETTE.light;
        ctx.fillRect(Math.round(ex - 2), Math.round(eyeY - 1), 4, 3);
      }
      ctx.restore();
    }

    // Dust & spark particles on snap or shatter
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        dust.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      const alpha = (1 - p.life / p.maxLife) * p.alpha;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.bright ? PALETTE.light : PALETTE.slate;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.size), Math.ceil(p.size));
      ctx.restore();
    }

    ctx.restore();
  };

  const loop = (): void => {
    if (dismounted) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
    lastTime = now;
    drawCanvas(dt);
    rafId = window.requestAnimationFrame(loop);
  };

  const ignoredKeys = new Set([
    'Shift',
    'Control',
    'Alt',
    'Meta',
    'CapsLock',
    'Tab',
    'Escape',
    'F1',
    'F2',
    'F3',
    'F4',
    'F5',
    'F6',
    'F7',
    'F8',
    'F9',
    'F10',
    'F11',
    'F12',
  ]);

  const onKeyDown = (e: KeyboardEvent): void => {
    if (!isTrustedInput(e)) return;
    if (outcome !== 'playing') return;
    if (ignoredKeys.has(e.key)) return;
    if (e.repeat) return;

    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      attemptKey('Espaço');
      return;
    }

    const upper = e.key.toUpperCase();
    if (upper === 'A' || upper === 'S' || upper === 'D') {
      e.preventDefault();
      attemptKey(upper);
      return;
    }

    if (e.key.length === 1) {
      e.preventDefault();
      handleWrongInput();
    }
  };

  const onCanvasPointerDown = (e: PointerEvent): void => {
    if (!isTrustedInput(e)) return;
    if (outcome !== 'playing') return;
    const active = getActiveStrand();
    if (!active) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const dx = cx - activeKnotPos.x;
    const dy = cy - activeKnotPos.y;
    // Generous hit radius around the pulsing tension knot
    if (dx * dx + dy * dy <= 48 * 48) {
      e.preventDefault();
      attemptKey(active.key);
    }
  };

  const preventHoldMenu = (e: Event): void => {
    e.preventDefault();
  };

  const chipCleanups: Array<() => void> = [];
  for (const [k, chip] of keyChips.entries()) {
    const onChipPointerDown = (e: PointerEvent): void => {
      if (!isTrustedInput(e)) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      chip.blur();
      attemptKey(k);
    };
    const onChipClick = (e: MouseEvent): void => {
      if (e.detail !== 0) return;
      chip.blur();
      attemptKey(k);
    };
    chip.addEventListener('contextmenu', preventHoldMenu);
    chip.addEventListener('touchstart', preventHoldMenu, { passive: false });
    chip.addEventListener('pointerdown', onChipPointerDown);
    chip.addEventListener('click', onChipClick);
    chipCleanups.push(() => {
      chip.removeEventListener('contextmenu', preventHoldMenu);
      chip.removeEventListener('touchstart', preventHoldMenu);
      chip.removeEventListener('pointerdown', onChipPointerDown);
      chip.removeEventListener('click', onChipClick);
    });
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('contextmenu', preventHoldMenu);
  canvas.addEventListener('touchstart', preventHoldMenu, { passive: false });
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  rafId = window.requestAnimationFrame(loop);

  return () => {
    dismounted = true;
    window.cancelAnimationFrame(rafId);
    if (endTimer !== null) {
      window.clearTimeout(endTimer);
      endTimer = null;
    }
    window.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('contextmenu', preventHoldMenu);
    canvas.removeEventListener('touchstart', preventHoldMenu);
    canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    for (const fn of chipCleanups) fn();
    container.innerHTML = '';
  };
}
