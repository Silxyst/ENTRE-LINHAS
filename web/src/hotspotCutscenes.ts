export type HotspotCutsceneId =
  | 'canecas'
  | 'caixas'
  | 'janela'
  | 'quadro_parede'
  | 'corner_coffee'
  | 'estacao_placa'
  | 'mural_cafe'
  | 'vitrine_chuva'
  | 'banco_rua'
  | 'mala_aberta'
  | 'espelho_quarto'
  | 'escrivaninha_quarto'
  | 'agua_rio'
  | 'banco_iniciais'
  | 'ponte_pedra';

export interface HotspotCutsceneCallbacks {
  onFoley: (kind: 'wood' | 'paper' | 'glass' | 'chime') => void;
  onClose: () => void;
}

const CANVAS_W = 320;
const CANVAS_H = 180;
const ZOOM_DURATION_SEC = 7.5;
const STYLE_ELEMENT_ID = 'hc-styles';

function ensureStyles(): void {
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .hc-overlay {
      position: fixed;
      inset: 0;
      z-index: 32;
      background: #0c0b0a;
      color: #f0e8d8;
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: stretch;
      overflow: hidden;
      user-select: none;
      animation: hcFadeIn 220ms ease-out forwards;
    }

    @keyframes hcFadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    .hc-letterbox {
      background: #0c0b0a;
      width: 100%;
      flex-shrink: 0;
    }

    .hc-letterbox--top {
      flex: 1 1 2.2rem;
      min-height: 1.4rem;
      border-bottom: 2px solid rgba(240, 232, 216, 0.14);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 0 1.25rem 0.5rem;
    }

    .hc-kicker {
      font-size: 0.72rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #8f8474;
      font-weight: 600;
    }

    .hc-stage {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0.75rem 1.25rem;
      background: #0c0b0a;
    }

    .hc-cinema-frame {
      width: min(92vw, 1080px, calc((100dvh - 13.2rem) * 16 / 9));
      min-width: 280px;
      aspect-ratio: 16 / 9;
      background: #151311;
      border: 2px solid rgba(240, 232, 216, 0.28);
      border-radius: 2px;
      box-shadow: 5px 5px 0 rgba(5, 4, 4, 0.75);
      overflow: hidden;
      position: relative;
    }

    .hc-art-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: crisp-edges;
      image-rendering: pixelated;
      will-change: transform;
      pointer-events: none;
    }

    .hc-vignette {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .hc-vignette--warm {
      background: radial-gradient(
        ellipse at center,
        rgba(24, 18, 13, 0) 42%,
        rgba(14, 11, 9, 0.56) 82%,
        rgba(10, 8, 7, 0.82) 100%
      );
    }

    .hc-vignette--window {
      background: radial-gradient(
        ellipse at 26% 45%,
        rgba(170, 198, 218, 0.08) 18%,
        rgba(14, 12, 11, 0.45) 75%,
        rgba(10, 8, 7, 0.78) 100%
      );
    }

    .hc-vignette--street {
      background: radial-gradient(
        ellipse at center,
        rgba(18, 16, 15, 0.04) 44%,
        rgba(11, 10, 9, 0.54) 84%,
        rgba(8, 7, 7, 0.82) 100%
      );
    }

    .hc-amber-glow {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        circle at 34% 58%,
        rgba(244, 174, 96, 0.24) 0%,
        rgba(218, 130, 62, 0.1) 24%,
        rgba(20, 14, 10, 0) 56%
      );
      will-change: opacity;
    }

    .hc-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      pointer-events: none;
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: crisp-edges;
      image-rendering: pixelated;
    }

    .hc-letterbox--bottom {
      flex: 1 1 auto;
      min-height: 6.4rem;
      border-top: 2px solid rgba(240, 232, 216, 0.14);
      background: #0c0b0a;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0.85rem 1.5rem 1.15rem;
    }

    .hc-caption-strip {
      width: min(92vw, 1080px);
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1.5rem;
      background: #151311;
      border: 2px solid rgba(240, 232, 216, 0.22);
      border-radius: 2px;
      padding: 0.9rem 1.2rem;
      box-shadow: 4px 4px 0 rgba(5, 4, 4, 0.65);
    }

    .hc-caption-copy {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.28rem;
    }

    .hc-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: clamp(1.15rem, 1.8vw, 1.45rem);
      font-weight: 700;
      line-height: 1.15;
      color: #cf744e;
      letter-spacing: 0.02em;
    }

    .hc-caption {
      margin: 0;
      font-size: clamp(0.92rem, 1.25vw, 1.06rem);
      line-height: 1.48;
      color: #f0e8d8;
      font-weight: 400;
    }

    .hc-continue-btn {
      flex: 0 0 auto;
      background: #1e1b18;
      color: #f0e8d8;
      border: 2px solid #cf744e;
      border-radius: 2px;
      padding: 0.55rem 1rem;
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 600;
      letter-spacing: 0.03em;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 3px 3px 0 rgba(5, 4, 4, 0.7);
      transition: background-color 140ms ease, transform 100ms ease, border-color 140ms ease;
    }

    .hc-continue-btn:hover,
    .hc-continue-btn:focus-visible {
      background: #cf744e;
      color: #151311;
      border-color: #f0e8d8;
      outline: none;
    }

    .hc-continue-btn:active {
      transform: translate(1px, 1px);
    }

    @media (max-width: 720px) {
      .hc-caption-strip {
        flex-direction: column;
        align-items: stretch;
        gap: 0.75rem;
        padding: 0.8rem 0.95rem;
      }

      .hc-continue-btn {
        align-self: flex-end;
      }
    }

    @media (max-height: 520px) and (pointer: coarse) {
      .hc-overlay {
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }

      .hc-letterbox--top {
        flex: 0 0 auto;
        min-height: 1.2rem;
        padding: 0.35rem 1rem 0.25rem;
      }

      .hc-stage {
        padding: 0.35rem 1rem;
      }

      .hc-cinema-frame {
        width: min(92vw, calc(48dvh * 16 / 9));
      }

      .hc-letterbox--bottom {
        flex: 1 0 auto;
        min-height: auto;
        padding: 0.45rem 1rem max(0.6rem, env(safe-area-inset-bottom));
      }

      .hc-caption-strip {
        padding: 0.6rem 0.9rem;
        gap: 0.9rem;
      }
    }
  `;
  document.head.appendChild(style);
}

// ============================================================================
// MATH & ATMOSPHERIC PARTICLE FX
// ============================================================================

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

interface DustMote {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  phase: number;
  size: 1 | 2;
}

interface GlassDroplet {
  x: number;
  startY: number;
  speed: number;
  phase: number;
}

interface AutumnLeaf {
  startX: number;
  startY: number;
  speedX: number;
  speedY: number;
  phase: number;
  color: string;
}

const CANECAS_MOTES: readonly DustMote[] = [
  { x: 118, y: 52, speedX: 2.2, speedY: 0.9, phase: 0.3, size: 1 },
  { x: 148, y: 38, speedX: 1.7, speedY: 0.7, phase: 1.4, size: 2 },
  { x: 184, y: 66, speedX: 2.5, speedY: 1.1, phase: 2.6, size: 1 },
  { x: 214, y: 46, speedX: 1.8, speedY: 0.8, phase: 3.9, size: 1 },
  { x: 242, y: 84, speedX: 2.1, speedY: 1.0, phase: 5.1, size: 2 },
  { x: 162, y: 94, speedX: 1.6, speedY: 0.6, phase: 4.3, size: 1 },
];

const CAIXAS_MOTES: readonly DustMote[] = [
  { x: 22, y: 36, speedX: 2.3, speedY: 0.9, phase: 0.2, size: 1 },
  { x: 48, y: 64, speedX: 1.9, speedY: 1.1, phase: 1.5, size: 2 },
  { x: 76, y: 42, speedX: 2.6, speedY: 0.8, phase: 2.8, size: 1 },
  { x: 108, y: 78, speedX: 1.8, speedY: 1.0, phase: 3.7, size: 1 },
  { x: 136, y: 54, speedX: 2.2, speedY: 0.7, phase: 4.9, size: 2 },
  { x: 60, y: 108, speedX: 1.5, speedY: 0.9, phase: 5.5, size: 1 },
  { x: 164, y: 88, speedX: 2.0, speedY: 0.8, phase: 0.9, size: 1 },
];

const JANELA_DROPLETS: readonly GlassDroplet[] = [
  { x: 34, startY: 24, speed: 12, phase: 0.1 },
  { x: 58, startY: 16, speed: 15, phase: 1.3 },
  { x: 84, startY: 32, speed: 11, phase: 2.4 },
  { x: 106, startY: 18, speed: 14, phase: 3.6 },
  { x: 46, startY: 52, speed: 13, phase: 4.2 },
  { x: 72, startY: 44, speed: 16, phase: 5.1 },
];

const AUTUMN_LEAVES: readonly AutumnLeaf[] = [
  { startX: 332, startY: 24, speedX: 34, speedY: 10, phase: 0.4, color: '#cf744e' },
  { startX: 274, startY: 52, speedX: 28, speedY: 12, phase: 1.7, color: '#c48f44' },
  { startX: 310, startY: 88, speedX: 38, speedY: 9, phase: 2.9, color: '#a84f32' },
  { startX: 236, startY: 18, speedX: 31, speedY: 11, phase: 3.8, color: '#d89b4c' },
  { startX: 292, startY: 114, speedX: 26, speedY: 13, phase: 4.9, color: '#b8623b' },
  { startX: 350, startY: 68, speedX: 33, speedY: 10, phase: 5.6, color: '#c48f44' },
];

function drawSteamWisps(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  t: number,
  height: number,
  seed: number,
  alphaScale: number,
): void {
  const steps = Math.round(height);
  for (let i = 0; i < steps; i += 2) {
    const progress = i / steps;
    const sway = Math.sin(t * 2.1 - progress * 4.8 + seed) * (1.2 + progress * 2.8);
    const riseOffset = (t * 8 + seed * 5) % 4;
    const px = Math.round(anchorX + sway);
    const py = Math.round(anchorY - i - riseOffset * 0.5);
    const alpha = (1 - progress) * 0.42 * alphaScale;
    if (alpha > 0.08) {
      ctx.fillStyle = `rgba(244, 236, 222, ${alpha.toFixed(2)})`;
      ctx.fillRect(px, py, i < steps * 0.45 ? 2 : 1, 2);
    }
  }
}

function drawDustMotes(
  ctx: CanvasRenderingContext2D,
  motes: readonly DustMote[],
  t: number,
  regionX: number,
  regionY: number,
  regionW: number,
  regionH: number,
): void {
  for (const m of motes) {
    const localX = ((m.x + t * m.speedX * 4 + Math.sin(t * 1.1 + m.phase) * 3) % regionW + regionW) % regionW;
    const localY = ((m.y + t * m.speedY * 2.4 + Math.cos(t * 0.9 + m.phase) * 2) % regionH + regionH) % regionH;
    const alpha = 0.24 + 0.22 * Math.sin(t * 2.2 + m.phase);
    ctx.fillStyle = `rgba(255, 236, 198, ${Math.max(0.08, alpha).toFixed(2)})`;
    ctx.fillRect(Math.round(regionX + localX), Math.round(regionY + localY), m.size, m.size);
  }
}

function drawDiagonalRain(
  ctx: CanvasRenderingContext2D,
  t: number,
  count: number,
  dx: number,
  dy: number,
  speedX: number,
  speedY: number,
  color: string,
  maxX = CANVAS_W,
  maxY = CANVAS_H,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const rx = ((i * 47 + Math.floor(t * speedX)) % (maxX + 40)) - 20;
    const ry = ((i * 31 + Math.floor(t * speedY)) % (maxY + 24)) - 12;
    const ix = Math.round(rx) + 0.5;
    const iy = Math.round(ry) + 0.5;
    ctx.moveTo(ix, iy);
    ctx.lineTo(ix + dx, iy + dy);
  }
  ctx.stroke();
}

function renderCanecasFx(ctx: CanvasRenderingContext2D, t: number): void {
  // Rising steam wisps anchored directly on the two real mug rims (cream: 187,104; terracotta: 254,114)
  drawSteamWisps(ctx, 187, 104, t, 26, 0.4, 0.92);
  drawSteamWisps(ctx, 254, 114, t + 0.9, 24, 1.8, 0.86);
  drawDustMotes(ctx, CANECAS_MOTES, t, 96, 22, 180, 122);
}

function renderCaixasFx(ctx: CanvasRenderingContext2D, t: number): void {
  // Sunlit drifting pixel dust motes floating above the cardboard boxes (focal origin 10% 76%)
  drawDustMotes(ctx, CAIXAS_MOTES, t, 12, 24, 195, 118);
}

function renderJanelaFx(ctx: CanvasRenderingContext2D, t: number): void {
  // Clip rain & droplets strictly inside the two real window glass panes (never on the interior wall!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(6, 8, 98, 138);
  ctx.rect(226, 8, 66, 138);
  ctx.clip();

  drawDiagonalRain(ctx, t, 28, -4, 10, 52, 165, 'rgba(206, 224, 238, 0.22)', CANVAS_W, 152);

  for (const drop of JANELA_DROPLETS) {
    const dy = ((drop.startY + t * drop.speed + Math.sin(t * 1.8 + drop.phase) * 2) % 124) + 14;
    const wobble = Math.round(Math.sin(t * 2.4 + drop.phase));
    const px = Math.round(drop.x + wobble);
    const py = Math.round(dy);

    ctx.fillStyle = 'rgba(182, 208, 226, 0.2)';
    ctx.fillRect(px, py - 4, 1, 4);
    ctx.fillStyle = 'rgba(226, 240, 250, 0.42)';
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

function renderCornerCoffeeFx(ctx: CanvasRenderingContext2D, t: number): void {
  // Gentle street rain streaks & faint cafe steam near focal origin (34% 58%)
  drawDiagonalRain(ctx, t, 28, -4, 9, 46, 150, 'rgba(204, 220, 234, 0.24)');
  drawSteamWisps(ctx, 108, 96, t, 20, 1.1, 0.65);
  drawSteamWisps(ctx, 116, 100, t + 1.3, 18, 2.5, 0.52);
}

function renderEstacaoPlacaFx(ctx: CanvasRenderingContext2D, t: number): void {
  // Fine drizzle streaks + 6 drifting amber autumn leaves crossing the frame
  drawDiagonalRain(ctx, t, 30, -3, 8, 54, 168, 'rgba(212, 226, 238, 0.24)');

  for (const leaf of AUTUMN_LEAVES) {
    const spanW = CANVAS_W + 48;
    const lx = ((leaf.startX - t * leaf.speedX) % spanW + spanW) % spanW - 24;
    const ly = ((leaf.startY + t * leaf.speedY + Math.sin(t * 3.2 + leaf.phase) * 7) % (CANVAS_H - 12)) + 6;
    const spin = Math.floor(t * 5 + leaf.phase) % 2;
    const ix = Math.round(lx);
    const iy = Math.round(ly);

    ctx.fillStyle = 'rgba(30, 19, 13, 0.72)';
    ctx.fillRect(ix, iy, spin === 0 ? 3 : 2, spin === 0 ? 2 : 3);
    ctx.fillStyle = leaf.color;
    ctx.fillRect(ix, iy, spin === 0 ? 2 : 1, 2);
  }
}

// ============================================================================
// SCENE CONFIG & MOUNT CONTROLLER
// ============================================================================

interface SceneConfig {
  imageSrc: string;
  focalOrigin: string;
  zoomStart: number;
  zoomEnd: number;
  vignetteClass: 'hc-vignette--warm' | 'hc-vignette--window' | 'hc-vignette--street';
  hasAmberGlow?: boolean;
  foleyTimeSec: number;
  foleyKind: 'wood' | 'paper' | 'glass' | 'chime';
  renderFx: (ctx: CanvasRenderingContext2D, t: number) => void;
}

const SCENE_CONFIGS: Record<HotspotCutsceneId, SceneConfig> = {
  canecas: {
    imageSrc: './art/bg_living_room.png',
    focalOrigin: '62% 76%',
    zoomStart: 2.45,
    zoomEnd: 2.85,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'wood',
    renderFx: renderCanecasFx,
  },
  caixas: {
    imageSrc: './art/bg_living_room.png',
    focalOrigin: '10% 76%',
    zoomStart: 2.15,
    zoomEnd: 2.5,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'paper',
    renderFx: renderCaixasFx,
  },
  janela: {
    imageSrc: './art/bg_living_room.png',
    focalOrigin: '16% 42%',
    zoomStart: 2.05,
    zoomEnd: 2.4,
    vignetteClass: 'hc-vignette--window',
    foleyTimeSec: 0.5,
    foleyKind: 'glass',
    renderFx: renderJanelaFx,
  },
  quadro_parede: {
    imageSrc: './art/bg_living_room.png',
    focalOrigin: '33% 62%',
    zoomStart: 2.2,
    zoomEnd: 2.55,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'wood',
    renderFx: renderCaixasFx,
  },
  corner_coffee: {
    imageSrc: './art/bg_westbridge_street.png',
    focalOrigin: '34% 58%',
    zoomStart: 2.15,
    zoomEnd: 2.5,
    vignetteClass: 'hc-vignette--street',
    hasAmberGlow: true,
    foleyTimeSec: 0.45,
    foleyKind: 'chime',
    renderFx: renderCornerCoffeeFx,
  },
  estacao_placa: {
    imageSrc: './art/bg_westbridge_street.png',
    focalOrigin: '76% 48%',
    zoomStart: 2.05,
    zoomEnd: 2.4,
    vignetteClass: 'hc-vignette--street',
    foleyTimeSec: 0.5,
    foleyKind: 'wood',
    renderFx: renderEstacaoPlacaFx,
  },
  mural_cafe: {
    imageSrc: './art/bg_westbridge_street.png',
    focalOrigin: '24% 54%',
    zoomStart: 2.25,
    zoomEnd: 2.6,
    vignetteClass: 'hc-vignette--street',
    hasAmberGlow: true,
    foleyTimeSec: 0.45,
    foleyKind: 'paper',
    renderFx: renderCornerCoffeeFx,
  },
  vitrine_chuva: {
    imageSrc: './art/bg_westbridge_street.png',
    focalOrigin: '42% 58%',
    zoomStart: 2.3,
    zoomEnd: 2.65,
    vignetteClass: 'hc-vignette--street',
    hasAmberGlow: true,
    foleyTimeSec: 0.45,
    foleyKind: 'glass',
    renderFx: renderCornerCoffeeFx,
  },
  banco_rua: {
    imageSrc: './art/bg_westbridge_street.png',
    focalOrigin: '66% 72%',
    zoomStart: 2.2,
    zoomEnd: 2.55,
    vignetteClass: 'hc-vignette--street',
    foleyTimeSec: 0.45,
    foleyKind: 'wood',
    renderFx: renderEstacaoPlacaFx,
  },
  mala_aberta: {
    imageSrc: './art/bg_bedroom.png',
    focalOrigin: '84% 86%',
    zoomStart: 2.2,
    zoomEnd: 2.55,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'paper',
    renderFx: renderCaixasFx,
  },
  espelho_quarto: {
    imageSrc: './art/bg_bedroom.png',
    focalOrigin: '41% 46%',
    zoomStart: 2.3,
    zoomEnd: 2.65,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'glass',
    renderFx: renderCaixasFx,
  },
  escrivaninha_quarto: {
    imageSrc: './art/bg_bedroom.png',
    focalOrigin: '86% 62%',
    zoomStart: 2.2,
    zoomEnd: 2.55,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'wood',
    renderFx: renderCaixasFx,
  },
  agua_rio: {
    imageSrc: './art/bg_riverside_park.png',
    focalOrigin: '72% 68%',
    zoomStart: 2.15,
    zoomEnd: 2.5,
    vignetteClass: 'hc-vignette--street',
    foleyTimeSec: 0.45,
    foleyKind: 'glass',
    renderFx: renderEstacaoPlacaFx,
  },
  banco_iniciais: {
    imageSrc: './art/bg_riverside_park.png',
    focalOrigin: '18% 76%',
    zoomStart: 2.2,
    zoomEnd: 2.55,
    vignetteClass: 'hc-vignette--warm',
    foleyTimeSec: 0.45,
    foleyKind: 'wood',
    renderFx: renderEstacaoPlacaFx,
  },
  ponte_pedra: {
    imageSrc: './art/bg_riverside_park.png',
    focalOrigin: '48% 48%',
    zoomStart: 2.1,
    zoomEnd: 2.45,
    vignetteClass: 'hc-vignette--street',
    foleyTimeSec: 0.45,
    foleyKind: 'wood',
    renderFx: renderEstacaoPlacaFx,
  },
};

export function mountHotspotCutscene(
  container: HTMLElement,
  id: HotspotCutsceneId,
  title: string,
  caption: string,
  callbacks: HotspotCutsceneCallbacks,
): () => void {
  ensureStyles();

  const config = SCENE_CONFIGS[id];

  const overlay = document.createElement('div');
  overlay.className = 'hc-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', title);

  const topBar = document.createElement('div');
  topBar.className = 'hc-letterbox hc-letterbox--top';
  const kicker = document.createElement('span');
  kicker.className = 'hc-kicker';
  kicker.textContent = 'Observação em cena';
  topBar.appendChild(kicker);

  const stage = document.createElement('div');
  stage.className = 'hc-stage';

  const frame = document.createElement('div');
  frame.className = 'hc-cinema-frame';

  const artImg = document.createElement('img');
  artImg.className = 'hc-art-img';
  artImg.src = config.imageSrc;
  artImg.alt = title;
  artImg.draggable = false;
  artImg.style.transformOrigin = config.focalOrigin;
  artImg.style.transform = `scale(${config.zoomStart.toFixed(4)})`;

  const vignette = document.createElement('div');
  vignette.className = `hc-vignette ${config.vignetteClass}`;

  let amberGlowEl: HTMLDivElement | null = null;
  if (config.hasAmberGlow) {
    amberGlowEl = document.createElement('div');
    amberGlowEl.className = 'hc-amber-glow';
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'hc-canvas';
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
  }

  frame.appendChild(artImg);
  frame.appendChild(vignette);
  if (amberGlowEl) {
    frame.appendChild(amberGlowEl);
  }
  frame.appendChild(canvas);
  stage.appendChild(frame);

  const bottomBar = document.createElement('div');
  bottomBar.className = 'hc-letterbox hc-letterbox--bottom';

  const captionStrip = document.createElement('div');
  captionStrip.className = 'hc-caption-strip';

  const copyWrap = document.createElement('div');
  copyWrap.className = 'hc-caption-copy';

  const titleEl = document.createElement('h2');
  titleEl.className = 'hc-title';
  titleEl.textContent = title;

  const captionEl = document.createElement('p');
  captionEl.className = 'hc-caption';
  captionEl.textContent = caption;

  copyWrap.appendChild(titleEl);
  copyWrap.appendChild(captionEl);

  const continueBtn = document.createElement('button');
  continueBtn.type = 'button';
  continueBtn.className = 'hc-continue-btn';
  continueBtn.textContent = 'Continuar (Espaço)';

  captionStrip.appendChild(copyWrap);
  captionStrip.appendChild(continueBtn);
  bottomBar.appendChild(captionStrip);

  overlay.appendChild(topBar);
  overlay.appendChild(stage);
  overlay.appendChild(bottomBar);
  container.appendChild(overlay);

  let closed = false;
  let rafId = 0;
  let elapsedSec = 0;
  let lastTimestamp: number | null = null;
  let foleyFired = false;

  const teardown = (): void => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('keydown', handleKeyDown, true);
    continueBtn.removeEventListener('click', handleCloseClick);
    overlay.remove();
  };

  const triggerClose = (): void => {
    if (closed) return;
    closed = true;
    teardown();
    callbacks.onClose();
  };

  const handleCloseClick = (): void => {
    triggerClose();
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Space' || event.key === ' ' || event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      triggerClose();
    }
  };

  continueBtn.addEventListener('click', handleCloseClick);
  window.addEventListener('keydown', handleKeyDown, true);

  const tick = (nowMs: number): void => {
    if (closed) return;
    if (lastTimestamp === null) {
      lastTimestamp = nowMs;
    }
    const rawDt = (nowMs - lastTimestamp) / 1000;
    lastTimestamp = nowMs;
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    elapsedSec += dt;

    if (!foleyFired && elapsedSec >= config.foleyTimeSec) {
      foleyFired = true;
      callbacks.onFoley(config.foleyKind);
    }

    const zoomProgress = easeOutCubic(clamp01(elapsedSec / ZOOM_DURATION_SEC));
    const currentScale = lerp(config.zoomStart, config.zoomEnd, zoomProgress);
    artImg.style.transform = `scale(${currentScale.toFixed(4)})`;

    if (amberGlowEl) {
      const pulse = 0.72 + 0.28 * Math.sin(elapsedSec * 2.1);
      amberGlowEl.style.opacity = pulse.toFixed(3);
    }

    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      config.renderFx(ctx, elapsedSec);
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    if (closed) return;
    closed = true;
    teardown();
  };
}
