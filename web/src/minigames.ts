import type { MiniGameActionKind } from './audio';

export type MiniGameId =
  | 'mg_unpack_boxes'
  | 'mg_make_tea'
  | 'mg_westbridge_map'
  | 'mg_coffee_notes'
  | 'mg_write_erase'
  | 'mg_group_board'
  | 'mg_river_breath';

export interface MiniGameResult {
  id: MiniGameId;
  success: boolean;
  perfect: boolean;
  skipped?: boolean;
  flagToSet?: string;
  summaryText: string;
}

export interface MiniGameCallbacks {
  onClickSfx: () => void;
  onActionSfx?: (kind: MiniGameActionKind) => void;
  onSuccessSfx: () => void;
  onErrorSfx?: () => void;
  onComplete: (result: MiniGameResult) => void;
}

function emitActionSfx(callbacks: MiniGameCallbacks, kind: MiniGameActionKind): void {
  if (callbacks.onActionSfx) {
    callbacks.onActionSfx(kind);
  } else {
    callbacks.onClickSfx();
  }
}

function emitErrorSfx(callbacks: MiniGameCallbacks): void {
  if (callbacks.onErrorSfx) {
    callbacks.onErrorSfx();
  } else {
    callbacks.onClickSfx();
  }
}

const SCENE_W = 426;
const SCENE_H = 240;
const STYLE_ELEMENT_ID = 'mg-styles';

function ensureStyles(): void {
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .mg-root {
      --mg-ink: #151311;
      --mg-surface: #1d1a16;
      --mg-parchment: #f0e8d8;
      --mg-parchment-dim: #d9ceb8;
      --mg-terracotta: #cf744e;
      --mg-terracotta-dark: #a65232;
      --mg-sage: #7eb089;
      --mg-crimson: #b83227;
      --mg-shadow: 4px 4px 0 #090807;

      width: min(94vw, 1080px);
      max-width: 100%;
      margin: 0 auto;
      padding: clamp(16px, 2.2vw, 26px);
      background: var(--mg-ink);
      border: 2px solid var(--mg-parchment);
      border-radius: 0;
      box-shadow: var(--mg-shadow);
      color: var(--mg-parchment);
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
      display: flex;
      flex-direction: column;
      gap: 14px;
      position: relative;
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .mg-root *,
    .mg-root *::before,
    .mg-root *::after {
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .mg-root img,
    .mg-root button,
    .mg-root canvas {
      -webkit-user-drag: none;
    }

    .mg-viewport canvas {
      touch-action: none;
    }

    .mg-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 2px;
    }

    .mg-title-row {
      display: flex;
      align-items: baseline;
      gap: 14px;
      min-width: 0;
    }

    .mg-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: clamp(1.35rem, 2.2vw, 1.75rem);
      font-weight: 700;
      line-height: 1.1;
      color: var(--mg-parchment);
      letter-spacing: 0.01em;
    }

    .mg-counter {
      font-size: 0.98rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--mg-terracotta);
      white-space: nowrap;
    }

    .mg-skip-btn {
      appearance: none;
      background: #221e1a;
      color: #c2b7a5;
      border: 2px solid rgba(240, 232, 216, 0.45);
      border-radius: 0;
      padding: 7px 15px;
      font-family: inherit;
      font-size: 0.95rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      cursor: pointer;
      box-shadow: 2px 2px 0 #090807;
      transition: color 0.12s ease, border-color 0.12s ease, transform 0.08s ease;
      flex-shrink: 0;
    }

    .mg-skip-btn:hover {
      color: var(--mg-parchment);
      border-color: var(--mg-terracotta);
    }

    .mg-skip-btn:active {
      transform: translate(1px, 1px);
      box-shadow: 1px 1px 0 #090807;
    }

    .mg-viewport {
      width: min(100%, calc(56vh * 426 / 240));
      max-height: 56vh;
      margin: 0 auto;
      aspect-ratio: 426 / 240;
      background: #100e0c;
      border: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      overflow: hidden;
      position: relative;
    }

    .mg-bg-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      pointer-events: none;
    }

    .mg-fx-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      pointer-events: none;
    }

    .mg-caption {
      min-height: 2.85rem;
      padding: 10px 14px;
      background: var(--mg-surface);
      border: 2px solid rgba(240, 232, 216, 0.35);
      font-size: 1.08rem;
      line-height: 1.4;
      color: var(--mg-parchment);
      display: flex;
      align-items: center;
    }

    .mg-caption[data-tone='accent'] {
      border-color: var(--mg-terracotta);
      color: #f6d9cb;
    }

    .mg-caption[data-tone='good'] {
      border-color: var(--mg-sage);
      color: #dcecdb;
    }

    /* ---------- MG 1: UNPACK BOXES ---------- */

    .mg-dropzone {
      position: absolute;
      border: 2px dashed rgba(240, 232, 216, 0.55);
      background: rgba(21, 19, 17, 0.22);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      padding: 5px;
      transition: border-color 0.14s ease, background-color 0.14s ease, box-shadow 0.14s ease;
    }

    .mg-dropzone.is-selectable {
      border-color: rgba(207, 116, 78, 0.85);
      background: rgba(207, 116, 78, 0.14);
      box-shadow: inset 0 0 0 1px rgba(240, 232, 216, 0.25);
    }

    .mg-dropzone.is-hot {
      border-style: solid;
      border-color: var(--mg-parchment);
      background: rgba(207, 116, 78, 0.32);
      box-shadow: 0 0 0 2px var(--mg-terracotta);
    }

    .mg-dropzone.is-wrong {
      border-style: solid;
      border-color: var(--mg-crimson);
      background: rgba(184, 50, 39, 0.28);
      animation: mg-shake 0.32s ease;
    }

    .mg-zone-label {
      background: var(--mg-ink);
      color: var(--mg-parchment);
      border: 2px solid var(--mg-parchment);
      box-shadow: 2px 2px 0 #090807;
      padding: 4px 8px;
      font-size: 0.84rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      line-height: 1.15;
    }

    .mg-zone-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      width: 100%;
    }

    .mg-placed-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: var(--mg-parchment);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      box-shadow: 2px 2px 0 #090807;
      padding: 3px 7px;
      font-size: 0.78rem;
      font-weight: 700;
      line-height: 1.15;
    }

    .mg-tray {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }

    .mg-item-card {
      appearance: none;
      background: var(--mg-parchment);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      box-shadow: 4px 4px 0 #090807;
      padding: 12px 14px;
      min-height: 52px;
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 700;
      text-align: left;
      cursor: grab;
      touch-action: none;
      transition: transform 0.1s ease, border-color 0.1s ease, background-color 0.1s ease;
    }

    .mg-item-card:hover:not(:disabled) {
      transform: translate(-1px, -1px);
      border-color: var(--mg-terracotta);
    }

    .mg-item-card.is-selected {
      background: #f7dfc9;
      border-color: var(--mg-terracotta);
      box-shadow: 4px 4px 0 var(--mg-terracotta-dark);
      transform: translate(-1px, -2px);
    }

    .mg-item-card.is-dragging-origin {
      opacity: 0.35;
    }

    .mg-item-card.is-placed {
      background: #231f1b;
      color: #8f8576;
      border-color: rgba(240, 232, 216, 0.25);
      box-shadow: 2px 2px 0 #090807;
      cursor: default;
      text-decoration: line-through;
    }

    .mg-drag-ghost {
      position: fixed;
      z-index: 9999;
      pointer-events: none;
      background: var(--mg-parchment);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      box-shadow: 6px 6px 0 #090807;
      padding: 7px 10px;
      display: flex;
      align-items: center;
      gap: 7px;
      font-family: var(--font-sans, 'Inter', sans-serif);
      font-size: 0.8rem;
      font-weight: 700;
      transform: translate(-50%, -50%) rotate(-3deg) scale(1.04);
    }

    .mg-item-icon {
      width: 22px;
      height: 22px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .mg-item-icon svg {
      width: 100%;
      height: 100%;
    }

    /* ---------- MG 2: MAKE TEA & TOAST ---------- */

    .mg-tea-hud {
      position: absolute;
      inset: 0;
      pointer-events: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
    }

    .mg-tea-column-wrap {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 14px;
      background: rgba(21, 19, 17, 0.92);
      border: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      padding: 14px 16px;
      height: 84%;
    }

    .mg-tea-column-wrap.is-hidden {
      display: none;
    }

    .mg-tea-gauge {
      width: 34px;
      height: 100%;
      background: #100e0c;
      border: 2px solid var(--mg-parchment);
      position: relative;
      overflow: hidden;
    }

    .mg-tea-sweetzone {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 68%;
      height: 18%;
      background: rgba(126, 176, 137, 0.25);
      border-top: 2px dashed var(--mg-sage);
      border-bottom: 2px dashed var(--mg-sage);
      z-index: 2;
      pointer-events: none;
    }

    .mg-tea-liquid {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 0%;
      background: linear-gradient(to top, #8f4318 0%, #cf744e 75%, #ebac63 100%);
      transition: height 0.03s linear;
    }

    .mg-tea-liquid-ripple {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--mg-parchment);
      opacity: 0.75;
    }

    .mg-tea-meta {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
      min-width: 132px;
      gap: 8px;
    }

    .mg-tea-step-tag {
      font-size: 0.9rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--mg-terracotta);
    }

    .mg-tea-readout {
      font-size: 1.45rem;
      font-weight: 700;
      color: var(--mg-parchment);
      font-variant-numeric: tabular-nums;
    }

    .mg-toast-panel {
      pointer-events: auto;
      margin: auto;
      width: min(490px, 90%);
      background: rgba(21, 19, 17, 0.92);
      border: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .mg-toast-panel.is-hidden {
      display: none;
    }

    .mg-toast-track {
      height: 34px;
      background: #100e0c;
      border: 2px solid var(--mg-parchment);
      position: relative;
      overflow: hidden;
    }

    .mg-toast-heat-fill {
      position: absolute;
      inset: 0 auto 0 0;
      width: 0%;
      background: linear-gradient(90deg, #b87b44 0%, #cf744e 65%, #7a271c 100%);
      opacity: 0.45;
    }

    .mg-toast-sweet {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 58%;
      width: 24%;
      background: rgba(227, 166, 66, 0.28);
      border-left: 2px dashed #e8be6b;
      border-right: 2px dashed #e8be6b;
    }

    .mg-toast-cursor {
      position: absolute;
      top: -2px;
      bottom: -2px;
      width: 6px;
      background: var(--mg-parchment);
      border: 2px solid var(--mg-ink);
      box-shadow: 0 0 8px #ffae42;
      transform: translateX(-50%);
      left: 0%;
    }

    .mg-controls-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }

    .mg-action-btn {
      appearance: none;
      background: var(--mg-terracotta);
      color: var(--mg-ink);
      border: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      padding: 13px 24px;
      font-family: inherit;
      font-size: 1.08rem;
      font-weight: 800;
      letter-spacing: 0.03em;
      cursor: pointer;
      touch-action: none;
      transition: transform 0.08s ease, background-color 0.1s ease;
    }

    .mg-action-btn:hover:not(:disabled) {
      background: #de855f;
    }

    .mg-action-btn:active:not(:disabled),
    .mg-action-btn.is-pressed {
      transform: translate(2px, 2px);
      box-shadow: 2px 2px 0 #090807;
      background: #e39574;
    }

    .mg-action-btn:disabled {
      opacity: 0.48;
      cursor: default;
    }

    .mg-key-hint {
      font-size: 0.95rem;
      color: #c2b7a5;
    }

    /* ---------- MG 3: WESTBRIDGE STREET-ATLAS ---------- */

    .mg-atlas-bg {
      filter: sepia(0.58) contrast(1.04) brightness(0.9) saturate(0.85);
    }

    .mg-atlas-creases {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(to right, transparent 33.2%, rgba(21, 19, 17, 0.24) 33.3%, rgba(240, 232, 216, 0.26) 33.55%, transparent 33.7%),
        linear-gradient(to right, transparent 66.5%, rgba(21, 19, 17, 0.24) 66.6%, rgba(240, 232, 216, 0.26) 66.85%, transparent 67%),
        linear-gradient(to bottom, transparent 49.8%, rgba(21, 19, 17, 0.22) 50%, rgba(240, 232, 216, 0.24) 50.25%, transparent 50.4%);
      box-shadow: inset 0 0 36px rgba(21, 19, 17, 0.55);
    }

    .mg-atlas-college-inset {
      position: absolute;
      top: 9px;
      right: 10px;
      width: 26%;
      aspect-ratio: 426 / 240;
      border: 2px solid var(--mg-ink);
      outline: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      overflow: hidden;
      background: #1a1612;
      pointer-events: none;
      transition: filter 0.35s ease, transform 0.35s ease;
    }

    .mg-atlas-college-inset img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      image-rendering: pixelated;
      filter: sepia(0.55) contrast(1.02) brightness(0.92);
      transition: filter 0.35s ease;
    }

    .mg-atlas-college-inset.is-unlocked img {
      filter: sepia(0.12) contrast(1.04) brightness(1);
    }

    .mg-atlas-inset-tag {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      background: rgba(21, 19, 17, 0.88);
      color: var(--mg-parchment);
      font-size: 0.56rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 2px 4px;
      text-align: center;
    }

    .mg-compass {
      position: absolute;
      right: 12px;
      bottom: 10px;
      width: 44px;
      height: 44px;
      background: rgba(240, 232, 216, 0.92);
      border: 2px solid var(--mg-ink);
      box-shadow: 3px 3px 0 #090807;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    .mg-pin-btn {
      position: absolute;
      transform: translate(-50%, -50%);
      background: transparent;
      border: none;
      padding: 0;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      z-index: 4;
    }

    .mg-wax-seal {
      width: 30px;
      height: 30px;
      background: var(--mg-crimson);
      border: 2px solid var(--mg-parchment);
      box-shadow: 3px 3px 0 #090807;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--mg-parchment);
      font-size: 0.86rem;
      font-weight: 800;
      position: relative;
      transition: transform 0.12s ease, background-color 0.15s ease;
    }

    .mg-wax-seal::after {
      content: '';
      position: absolute;
      inset: -5px;
      border: 2px solid rgba(184, 50, 39, 0.65);
      animation: mg-pulse 1.6s ease-out infinite;
      pointer-events: none;
    }

    .mg-pin-btn:hover .mg-wax-seal {
      transform: scale(1.1);
      background: var(--mg-terracotta);
    }

    .mg-pin-btn.is-visited .mg-wax-seal {
      background: var(--mg-sage);
      color: var(--mg-ink);
      border-color: var(--mg-ink);
    }

    .mg-pin-btn.is-visited .mg-wax-seal::after {
      display: none;
    }

    .mg-pin-btn.is-wrong .mg-wax-seal {
      animation: mg-shake 0.32s ease;
      background: #701a13;
    }

    .mg-pin-label {
      background: var(--mg-parchment);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      box-shadow: 2px 2px 0 #090807;
      padding: 3px 8px;
      font-size: 0.84rem;
      font-weight: 800;
      letter-spacing: 0.03em;
      white-space: nowrap;
      line-height: 1.15;
    }

    .mg-pin-btn.is-visited .mg-pin-label {
      background: #dcecdb;
    }

    @keyframes mg-pulse {
      0% {
        transform: scale(0.95);
        opacity: 0.9;
      }
      100% {
        transform: scale(1.45);
        opacity: 0;
      }
    }

    /* ---------- MG 4: COFFEE NOTES (CADERNO DE BOLSO) ---------- */

    .mg-coffee-bg {
      transform-origin: 34% 58%;
      transform: scale(2.15);
      filter: sepia(0.28) saturate(1.14) brightness(0.76) contrast(1.06);
    }

    .mg-coffee-amber {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        circle at 32% 54%,
        rgba(244, 174, 96, 0.28) 0%,
        rgba(196, 114, 52, 0.14) 44%,
        rgba(14, 11, 9, 0.56) 100%
      );
    }

    .mg-notebook-stage {
      position: relative;
      z-index: 3;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      pointer-events: none;
    }

    .mg-notebook-page {
      pointer-events: auto;
      position: relative;
      width: min(94%, 580px);
      padding: 16px 20px 16px 38px;
      background:
        repeating-linear-gradient(
          to bottom,
          transparent 0,
          transparent 29px,
          rgba(111, 149, 166, 0.24) 29px,
          rgba(111, 149, 166, 0.24) 30px
        ),
        linear-gradient(180deg, #f3ebd9 0%, #e7dcc6 100%);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      outline: 2px solid rgba(240, 232, 216, 0.45);
      box-shadow: 5px 5px 0 #090807;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mg-notebook-page::before {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: 26px;
      width: 1px;
      background: rgba(184, 50, 39, 0.42);
    }

    .mg-notebook-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1px solid rgba(21, 19, 17, 0.22);
      padding-bottom: 5px;
    }

    .mg-notebook-kicker {
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      color: #6b5d4d;
    }

    .mg-notebook-date {
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 1rem;
      color: #4a3f34;
    }

    .mg-notebook-lines {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .mg-notebook-line {
      position: relative;
      min-height: 28px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 3px 2px 4px;
    }

    .mg-line-num {
      font-size: 0.84rem;
      font-weight: 800;
      color: #8f7e6a;
      flex-shrink: 0;
    }

    .mg-line-text {
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1.16rem;
      font-weight: 600;
      line-height: 1.2;
      color: #6b5d4d;
      font-style: italic;
    }

    .mg-notebook-line.is-filled .mg-line-text {
      color: #151311;
      font-style: normal;
    }

    .mg-ink-underline {
      position: absolute;
      left: 20px;
      right: 0;
      bottom: 0;
      height: 2px;
      background: var(--mg-terracotta-dark);
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .mg-notebook-line.is-filled .mg-ink-underline {
      transform: scaleX(1);
    }

    .mg-coffee-fragments {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .mg-fragment-btn {
      appearance: none;
      text-align: left;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      background: var(--mg-surface);
      color: var(--mg-parchment);
      border: 2px solid rgba(240, 232, 216, 0.38);
      border-left: 4px solid var(--mg-terracotta);
      box-shadow: 3px 3px 0 #090807;
      font-family: inherit;
      font-size: 0.98rem;
      line-height: 1.3;
      cursor: pointer;
      transition:
        transform 0.1s ease,
        background-color 0.12s ease,
        border-color 0.12s ease,
        opacity 0.15s ease;
    }

    .mg-fragment-btn:hover:not(:disabled) {
      background: #28231e;
      border-color: var(--mg-parchment);
      transform: translate(-1px, -1px);
    }

    .mg-fragment-btn.is-picked {
      background: #2a241c;
      border-color: var(--mg-sage);
      border-left-color: var(--mg-sage);
      color: #dcecdb;
    }

    .mg-fragment-btn:disabled {
      opacity: 0.65;
      cursor: default;
    }

    .mg-fragment-mark {
      font-size: 0.95rem;
      font-weight: 800;
      color: var(--mg-terracotta);
      flex-shrink: 0;
    }

    .mg-fragment-btn.is-picked .mg-fragment-mark {
      color: var(--mg-sage);
    }

    @keyframes mg-shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-4px); }
      55% { transform: translateX(4px); }
      80% { transform: translateX(-2px); }
    }

    /* ---------- MG 5: WRITE & ERASE (MENSAGEM PARA LEO) ---------- */

    .mg-bedroom-night-bg {
      filter: brightness(0.46) contrast(1.08) saturate(0.78);
    }

    .mg-bedroom-night-tint {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        circle at 74% 58%,
        rgba(207, 116, 78, 0.16) 0%,
        rgba(12, 11, 14, 0.54) 55%,
        rgba(8, 7, 9, 0.78) 100%
      );
    }

    .mg-chat-stage {
      position: relative;
      z-index: 3;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px 16px;
    }

    .mg-chat-card {
      width: min(92%, 560px);
      background: rgba(21, 19, 17, 0.94);
      border: 2px solid var(--mg-parchment);
      box-shadow: 5px 5px 0 #090807;
      padding: 12px 15px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .mg-chat-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(240, 232, 216, 0.2);
      padding-bottom: 6px;
    }

    .mg-chat-contact {
      font-size: 0.9rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--mg-parchment);
    }

    .mg-chat-status {
      font-size: 0.76rem;
      color: #a99e8d;
      letter-spacing: 0.04em;
    }

    .mg-chat-bubble-in {
      align-self: flex-start;
      max-width: 85%;
      background: #27221d;
      border: 1px solid rgba(240, 232, 216, 0.34);
      border-left: 3px solid var(--mg-sage);
      padding: 8px 11px;
      font-size: 0.98rem;
      color: var(--mg-parchment);
      line-height: 1.35;
    }

    .mg-chat-input-wrap {
      display: flex;
      align-items: stretch;
      gap: 8px;
    }

    .mg-chat-input-box {
      flex: 1 1 auto;
      min-height: 46px;
      background: #100e0c;
      border: 2px solid rgba(240, 232, 216, 0.48);
      padding: 7px 10px;
      font-size: 0.92rem;
      line-height: 1.32;
      color: var(--mg-parchment);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .mg-chat-input-box.is-locked {
      border-color: rgba(184, 50, 39, 0.65);
      background: #141010;
      color: #9e9183;
      font-style: italic;
    }

    .mg-chat-cursor {
      display: inline-block;
      width: 2px;
      height: 1em;
      background: var(--mg-terracotta);
      vertical-align: text-bottom;
      margin-left: 2px;
      animation: mg-blink 0.8s steps(2, start) infinite;
    }

    @keyframes mg-blink {
      0%, 50% { opacity: 1; }
      51%, 100% { opacity: 0; }
    }

    .mg-chat-send-btn {
      flex: 0 0 auto;
      appearance: none;
      background: var(--mg-terracotta);
      color: var(--mg-ink);
      border: 2px solid var(--mg-parchment);
      box-shadow: 3px 3px 0 #090807;
      padding: 0 14px;
      font-family: inherit;
      font-size: 0.86rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      cursor: pointer;
    }

    .mg-chat-send-btn:disabled {
      opacity: 0.35;
      cursor: default;
      box-shadow: none;
    }

    .mg-chat-send-btn:hover:not(:disabled) {
      background: #de855f;
    }

    .mg-aura-flash {
      min-height: 2.35rem;
      padding: 6px 10px;
      background: rgba(184, 50, 39, 0.14);
      border: 1px solid rgba(184, 50, 39, 0.45);
      border-left: 3px solid var(--mg-crimson);
      color: #e6c6be;
      font-size: 0.84rem;
      line-height: 1.3;
      display: flex;
      align-items: center;
      gap: 8px;
      opacity: 0;
      transition: opacity 0.18s ease;
    }

    .mg-aura-flash.is-visible {
      opacity: 1;
    }

    .mg-aura-flash-tag {
      font-size: 0.7rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #e88d82;
      flex-shrink: 0;
    }

    .mg-draft-choices {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }

    .mg-draft-btn {
      appearance: none;
      text-align: left;
      background: var(--mg-surface);
      color: var(--mg-parchment);
      border: 2px solid rgba(240, 232, 216, 0.42);
      border-left: 4px solid var(--mg-terracotta);
      box-shadow: 3px 3px 0 #090807;
      padding: 10px 12px;
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 700;
      line-height: 1.3;
      cursor: pointer;
      transition: transform 0.1s ease, border-color 0.12s ease, background-color 0.12s ease;
    }

    .mg-draft-btn:hover:not(:disabled) {
      background: #27221d;
      border-color: var(--mg-parchment);
      transform: translate(-1px, -1px);
    }

    .mg-draft-btn.is-active {
      background: #2d241c;
      border-color: var(--mg-terracotta);
      box-shadow: 3px 3px 0 var(--mg-terracotta-dark);
    }

    /* ---------- MG 6: GROUP BOARD (PAINEL COM NOAH) ---------- */

    .mg-corridor-bg {
      filter: brightness(0.68) contrast(1.04) saturate(0.88);
    }

    .mg-board-stage {
      position: relative;
      z-index: 3;
      width: 100%;
      height: 100%;
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
    }

    .mg-noah-bar {
      align-self: center;
      width: min(96%, 680px);
      background: rgba(21, 19, 17, 0.92);
      border: 2px solid rgba(240, 232, 216, 0.45);
      border-left: 4px solid var(--mg-terracotta);
      padding: 6px 11px;
      font-size: 0.86rem;
      color: var(--mg-parchment);
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 3px 3px 0 #090807;
    }

    .mg-noah-tag {
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--mg-terracotta);
      flex-shrink: 0;
    }

    .mg-board-cols {
      flex: 1 1 auto;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      width: min(96%, 680px);
      margin: 0 auto;
    }

    .mg-board-col {
      background: rgba(21, 19, 17, 0.86);
      border: 2px dashed rgba(240, 232, 216, 0.55);
      padding: 9px 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 6px;
      cursor: pointer;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }

    .mg-board-col.is-selectable {
      border-color: var(--mg-terracotta);
      background: rgba(207, 116, 78, 0.16);
    }

    .mg-board-col.is-hot {
      border-style: solid;
      border-color: var(--mg-parchment);
      background: rgba(207, 116, 78, 0.28);
    }

    .mg-board-col.is-wrong {
      border-style: solid;
      border-color: var(--mg-crimson);
      background: rgba(184, 50, 39, 0.28);
      animation: mg-shake 0.32s ease;
    }

    .mg-board-col-head {
      background: var(--mg-ink);
      color: var(--mg-parchment);
      border: 2px solid var(--mg-parchment);
      padding: 4px 8px;
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      text-align: center;
    }

    .mg-board-col-items {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      gap: 5px;
      justify-content: flex-start;
    }

    .mg-board-placed {
      background: var(--mg-parchment);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      box-shadow: 2px 2px 0 #090807;
      padding: 4px 8px;
      font-size: 0.8rem;
      font-weight: 800;
    }

    .mg-board-card {
      flex-direction: column;
      align-items: flex-start;
      gap: 3px;
      padding: 10px 12px;
    }

    .mg-board-card-sub {
      font-size: 0.78rem;
      font-weight: 500;
      color: #4f463b;
      line-height: 1.25;
    }

    .mg-board-card.is-placed .mg-board-card-sub {
      color: #6d6559;
    }

    /* ---------- MG 7: RIVER BREATH (RESPIRO À BEIRA DO RIO) ---------- */

    .mg-river-hit {
      position: absolute;
      inset: 0;
      z-index: 4;
      cursor: pointer;
      touch-action: none;
    }

    .mg-river-hint-pill {
      position: absolute;
      right: 12px;
      bottom: 10px;
      z-index: 3;
      pointer-events: none;
      background: rgba(21, 19, 17, 0.86);
      border: 2px solid rgba(240, 232, 216, 0.45);
      padding: 5px 10px;
      font-size: 0.8rem;
      color: var(--mg-parchment);
      box-shadow: 2px 2px 0 #090807;
    }

    @media (max-width: 640px) {
      .mg-root {
        padding: 12px;
        gap: 10px;
      }

      .mg-title {
        font-size: 1.25rem;
      }

      .mg-tray {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .mg-caption {
        font-size: 0.96rem;
        padding: 8px 10px;
      }

      .mg-tea-column-wrap {
        padding: 10px;
        gap: 10px;
      }

      .mg-tea-meta {
        min-width: 94px;
      }

      .mg-atlas-college-inset {
        width: 30%;
      }

      .mg-coffee-fragments {
        grid-template-columns: 1fr;
      }

      .mg-notebook-page {
        padding: 12px 12px 12px 28px;
      }

      .mg-draft-choices {
        grid-template-columns: 1fr;
      }

      .mg-board-cols {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 820px), (max-height: 520px) and (pointer: coarse) {
      .mg-root {
        width: min(95vw, 1080px);
        max-height: 90dvh;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }

      .mg-root button {
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      .mg-root .mg-item-card,
      .mg-root .mg-board-card,
      .mg-root .mg-action-btn,
      .mg-root .mg-river-hit,
      .mg-root canvas {
        touch-action: none;
      }
    }

    @media (max-height: 520px) and (pointer: coarse) {
      .mg-root {
        padding: 10px 14px;
        gap: 8px;
      }

      .mg-viewport {
        max-height: 46dvh;
      }
    }
  `;
  document.head.appendChild(style);
}

interface GameFrame {
  root: HTMLElement;
  viewport: HTMLElement;
  counterEl: HTMLElement;
  captionEl: HTMLElement;
  skipBtn: HTMLButtonElement;
}

function buildFrame(title: string, initialCounter: string, initialCaption: string): GameFrame {
  const root = document.createElement('section');
  root.className = 'mg-root';
  root.setAttribute('aria-label', title);

  const topbar = document.createElement('div');
  topbar.className = 'mg-topbar';

  const titleRow = document.createElement('div');
  titleRow.className = 'mg-title-row';

  const titleEl = document.createElement('h2');
  titleEl.className = 'mg-title';
  titleEl.textContent = title;

  const counterEl = document.createElement('span');
  counterEl.className = 'mg-counter';
  counterEl.textContent = initialCounter;

  titleRow.append(titleEl, counterEl);

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'mg-skip-btn';
  skipBtn.textContent = 'Pular';

  topbar.append(titleRow, skipBtn);

  const viewport = document.createElement('div');
  viewport.className = 'mg-viewport';

  const captionEl = document.createElement('div');
  captionEl.className = 'mg-caption';
  captionEl.textContent = initialCaption;

  root.append(topbar, viewport, captionEl);
  return { root, viewport, counterEl, captionEl, skipBtn };
}

function createOverlayCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.className = 'mg-fx-canvas';
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for minigame FX canvas');
  }
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
  alpha: number;
}

function stepParticles(ctx: CanvasRenderingContext2D, particles: FxParticle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const fade = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = p.alpha * fade;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

/* ============================================================================
   1. MG_UNPACK_BOXES — Organizar a Sala sobre bg_living_room.png
   ============================================================================ */

type UnpackItemId = 'notebook' | 'headphones' | 'mug' | 'frame';
type UnpackZoneId = 'bookshelf' | 'coffee_table' | 'sister_crate';

interface UnpackItemDef {
  id: UnpackItemId;
  label: string;
  targetZone: UnpackZoneId;
  memory: string;
  svgIcon: string;
}

interface UnpackZoneDef {
  id: UnpackZoneId;
  label: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  fxX: number;
  fxY: number;
}

const UNPACK_ZONES: UnpackZoneDef[] = [
  {
    id: 'bookshelf',
    label: 'Lado da Janela',
    leftPct: 26,
    topPct: 47,
    widthPct: 19.5,
    heightPct: 36,
    fxX: 148,
    fxY: 152,
  },
  {
    id: 'coffee_table',
    label: 'Mesa de Centro',
    leftPct: 50.5,
    topPct: 65,
    widthPct: 24.5,
    heightPct: 25.5,
    fxX: 266,
    fxY: 184,
  },
  {
    id: 'sister_crate',
    label: 'Caixa da Irmã',
    leftPct: 86,
    topPct: 66,
    widthPct: 13.2,
    heightPct: 29,
    fxX: 394,
    fxY: 192,
  },
];

const UNPACK_ITEMS: UnpackItemDef[] = [
  {
    id: 'notebook',
    label: 'Caderno espiral',
    targetZone: 'bookshelf',
    memory: 'Caderno espiral — ainda tem os horários de ônibus da cidade antiga na contracapa.',
    svgIcon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="2" width="9" height="12" fill="#cf744e"/><path d="M2.5 4h2M2.5 7h2M2.5 10h2M2.5 13h2M6.5 5.5h4.5"/></svg>',
  },
  {
    id: 'headphones',
    label: 'Fones da Irmã',
    targetZone: 'sister_crate',
    memory: 'Fones da Irmã — ela passou a manhã inteira procurando por isso.',
    svgIcon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9V7.5a5 5 0 0 1 10 0V9"/><rect x="2" y="8.5" width="3" height="5" fill="#6f95a6"/><rect x="11" y="8.5" width="3" height="5" fill="#6f95a6"/></svg>',
  },
  {
    id: 'mug',
    label: 'Caneca lascada',
    targetZone: 'coffee_table',
    memory: 'Caneca lascada da Mãe — veio embrulhada em três folhas de jornal.',
    svgIcon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="8" height="9" fill="#cf744e"/><path d="M11 6h2a1.5 1.5 0 0 1 0 3.5h-2"/><path d="M5 2v1.5M8 2v1.5"/></svg>',
  },
  {
    id: 'frame',
    label: 'Porta-retrato',
    targetZone: 'bookshelf',
    memory: 'Porta-retrato — o vidro sobreviveu à viagem sem nenhum risco.',
    svgIcon: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="2.5" width="11" height="11" fill="#d9ceb8"/><path d="M4 11l3-3 2 2 1.5-1.5L12.5 11"/></svg>',
  },
];

function mountUnpackBoxes(
  container: HTMLElement,
  gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Organizar a Sala',
    '0 / 4',
    'Arraste um cartão (ou clique para pegar e depois no canto da sala).',
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img';
  bgImg.src = './art/bg_living_room.png';
  bgImg.alt = 'Sala de estar em Westbridge';

  const { canvas, ctx } = createOverlayCanvas();
  frame.viewport.append(bgImg, canvas);

  const zoneEls = new Map<UnpackZoneId, { root: HTMLButtonElement; badges: HTMLElement }>();
  for (const z of UNPACK_ZONES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-dropzone';
    btn.style.left = `${z.leftPct}%`;
    btn.style.top = `${z.topPct}%`;
    btn.style.width = `${z.widthPct}%`;
    btn.style.height = `${z.heightPct}%`;
    btn.dataset.zoneId = z.id;

    const tag = document.createElement('span');
    tag.className = 'mg-zone-label';
    tag.textContent = z.label;

    const badges = document.createElement('div');
    badges.className = 'mg-zone-badges';

    btn.append(tag, badges);
    frame.viewport.appendChild(btn);
    zoneEls.set(z.id, { root: btn, badges });
  }

  const tray = document.createElement('div');
  tray.className = 'mg-tray';
  frame.root.insertBefore(tray, frame.captionEl);

  const cardEls = new Map<UnpackItemId, HTMLButtonElement>();
  const placedItems = new Set<UnpackItemId>();
  let selectedId: UnpackItemId | null = null;
  let draggingId: UnpackItemId | null = null;
  let dragMoved = false;
  let downX = 0;
  let downY = 0;
  let dragGhost: HTMLElement | null = null;
  let hoveredZone: UnpackZoneId | null = null;

  let mistakes = 0;
  let disposed = false;
  let completed = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let wrongTimer: number | null = null;
  let lastTime = performance.now();

  const particles: FxParticle[] = [];
  const motes: Array<{ x: number; y: number; vx: number; vy: number; phase: number }> = [];
  for (let i = 0; i < 16; i += 1) {
    motes.push({
      x: 35 + ((i * 29) % 360),
      y: 25 + ((i * 41) % 175),
      vx: 2 + (i % 3) * 1.4,
      vy: 1.5 + (i % 2) * 1.2,
      phase: i * 0.9,
    });
  }

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function syncZoneHighlights(): void {
    const canPlace = Boolean(selectedId || draggingId);
    for (const [id, entry] of zoneEls) {
      entry.root.classList.toggle('is-selectable', canPlace);
      entry.root.classList.toggle('is-hot', hoveredZone === id);
    }
  }

  function syncCardStates(): void {
    for (const [id, btn] of cardEls) {
      const placed = placedItems.has(id);
      btn.disabled = placed;
      btn.classList.toggle('is-placed', placed);
      btn.classList.toggle('is-selected', selectedId === id && !placed);
      btn.classList.toggle('is-dragging-origin', draggingId === id);
    }
    syncZoneHighlights();
  }

  function spawnSparkleBurst(cx: number, cy: number): void {
    const palette = ['#f0e8d8', '#cf744e', '#f5c77e', '#7eb089'];
    for (let i = 0; i < 20; i += 1) {
      const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.3;
      const speed = 20 + Math.random() * 38;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 2 : 1,
        gravity: 28,
        alpha: 0.95,
      });
    }
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    const readyWord = gender === 'fem' ? 'pronta' : 'pronto';
    callbacks.onComplete({
      id: 'mg_unpack_boxes',
      success: true,
      perfect: !skipped && mistakes === 0,
      skipped,
      flagToSet: skipped ? undefined : 'mg_caixas_organizadas',
      summaryText: skipped
        ? 'Você deixou o resto das caixas para desembalar depois.'
        : mistakes === 0
          ? `Sala com os primeiros cantos no lugar — a casa já parece um pouco mais ${readyWord} para Westbridge.`
          : 'Com alguns objetos trocados de mão no caminho, a sala ganhou seus primeiros pontos familiares.',
    });
  }

  function attemptPlace(itemId: UnpackItemId, zoneId: UnpackZoneId): void {
    const item = UNPACK_ITEMS.find((it) => it.id === itemId);
    const zone = UNPACK_ZONES.find((z) => z.id === zoneId);
    if (!item || !zone || placedItems.has(item.id)) return;

    if (item.targetZone === zone.id) {
      placedItems.add(item.id);
      selectedId = null;
      hoveredZone = null;
      frame.counterEl.textContent = `${placedItems.size} / ${UNPACK_ITEMS.length}`;
      emitActionSfx(callbacks, 'cardboard');
      callbacks.onSuccessSfx();
      spawnSparkleBurst(zone.fxX, zone.fxY);

      const zoneEntry = zoneEls.get(zone.id);
      if (zoneEntry) {
        const badge = document.createElement('span');
        badge.className = 'mg-placed-badge';
        badge.innerHTML = `<span class="mg-item-icon">${item.svgIcon}</span><span>${item.label}</span>`;
        zoneEntry.badges.appendChild(badge);
      }

      setCaption('good', item.memory);
      syncCardStates();

      if (placedItems.size >= UNPACK_ITEMS.length) {
        finishTimer = window.setTimeout(() => completeGame(false), 950);
      }
    } else {
      mistakes += 1;
      selectedId = null;
      hoveredZone = null;
      emitErrorSfx(callbacks);
      const zoneEntry = zoneEls.get(zone.id);
      if (zoneEntry) {
        zoneEntry.root.classList.remove('is-wrong');
        void zoneEntry.root.offsetWidth;
        zoneEntry.root.classList.add('is-wrong');
        if (wrongTimer !== null) window.clearTimeout(wrongTimer);
        wrongTimer = window.setTimeout(() => {
          zoneEntry.root.classList.remove('is-wrong');
        }, 360);
      }
      setCaption('accent', `${item.label} não combina aqui — experimente outro canto da sala.`);
      syncCardStates();
    }
  }

  function findZoneAtPoint(clientX: number, clientY: number): UnpackZoneId | null {
    for (const [id, entry] of zoneEls) {
      const rect = entry.root.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return id;
      }
    }
    return null;
  }

  function removeDragGhost(): void {
    if (dragGhost) {
      dragGhost.remove();
      dragGhost = null;
    }
  }

  function onGlobalPointerMove(e: PointerEvent): void {
    if (disposed || completed || !draggingId) return;
    if (!dragMoved && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
      dragMoved = true;
      emitActionSfx(callbacks, 'cardboard');
      const item = UNPACK_ITEMS.find((it) => it.id === draggingId);
      if (item) {
        dragGhost = document.createElement('div');
        dragGhost.className = 'mg-drag-ghost';
        dragGhost.innerHTML = `<span class="mg-item-icon">${item.svgIcon}</span><span>${item.label}</span>`;
        document.body.appendChild(dragGhost);
        syncCardStates();
      }
    }
    if (dragMoved && dragGhost) {
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      const hitZone = findZoneAtPoint(e.clientX, e.clientY);
      if (hitZone !== hoveredZone) {
        hoveredZone = hitZone;
        syncZoneHighlights();
      }
    }
  }

  function onGlobalPointerUp(e: PointerEvent): void {
    if (disposed || !draggingId) return;
    const activeDragId = draggingId;
    const wasMoved = dragMoved;
    draggingId = null;
    dragMoved = false;
    removeDragGhost();

    if (wasMoved) {
      const hitZone = findZoneAtPoint(e.clientX, e.clientY);
      if (hitZone) {
        attemptPlace(activeDragId, hitZone);
      } else {
        hoveredZone = null;
        selectedId = null;
        syncCardStates();
      }
    } else {
      // Click-to-pick toggle
      selectedId = selectedId === activeDragId ? null : activeDragId;
      emitActionSfx(callbacks, 'cardboard');
      const item = UNPACK_ITEMS.find((it) => it.id === activeDragId);
      if (selectedId && item) {
        setCaption('', `${item.label} selecionado — clique em um dos cantos destacados da sala.`);
      } else {
        setCaption('', 'Arraste um cartão (ou clique para pegar e depois no canto da sala).');
      }
      syncCardStates();
    }
  }

  const preventHoldMenu = (e: Event): void => {
    e.preventDefault();
  };

  for (const item of UNPACK_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-item-card';
    btn.innerHTML = `<span class="mg-item-icon">${item.svgIcon}</span><span>${item.label}</span>`;

    btn.addEventListener('contextmenu', preventHoldMenu);
    btn.addEventListener('touchstart', preventHoldMenu, { passive: false });
    btn.addEventListener('pointerdown', (e: PointerEvent) => {
      if (disposed || completed || placedItems.has(item.id)) return;
      e.preventDefault();
      draggingId = item.id;
      dragMoved = false;
      downX = e.clientX;
      downY = e.clientY;
    });

    tray.appendChild(btn);
    cardEls.set(item.id, btn);
  }

  for (const [zoneId, entry] of zoneEls) {
    entry.root.addEventListener('click', () => {
      if (disposed || completed || !selectedId) return;
      attemptPlace(selectedId, zoneId);
    });
    entry.root.addEventListener('pointerenter', () => {
      if (selectedId && !draggingId) {
        hoveredZone = zoneId;
        syncZoneHighlights();
      }
    });
    entry.root.addEventListener('pointerleave', () => {
      if (hoveredZone === zoneId && !draggingId) {
        hoveredZone = null;
        syncZoneHighlights();
      }
    });
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  function render(now: number): void {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now / 1000;

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    // Subtle warm window/lamp sunlight beam + drifting dust motes
    const beam = ctx.createRadialGradient(268, 92, 6, 268, 92, 130);
    beam.addColorStop(0, 'rgba(255, 212, 148, 0.16)');
    beam.addColorStop(1, 'rgba(255, 212, 148, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    for (const m of motes) {
      m.x = (m.x + m.vx * dt) % (SCENE_W - 20);
      m.y = (m.y + Math.sin(t * 1.1 + m.phase) * 3.5 * dt + SCENE_H) % SCENE_H;
      const pulse = 0.25 + 0.25 * Math.sin(t * 2.2 + m.phase);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#f5dfb8';
      ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
    }
    ctx.globalAlpha = 1;

    // Warm pulse halo on hovered drop zone
    if (hoveredZone) {
      const z = UNPACK_ZONES.find((entry) => entry.id === hoveredZone);
      if (z) {
        const glowAlpha = 0.18 + 0.08 * Math.sin(t * 7);
        const halo = ctx.createRadialGradient(z.fxX, z.fxY, 4, z.fxX, z.fxY, 54);
        halo.addColorStop(0, `rgba(207, 116, 78, ${glowAlpha})`);
        halo.addColorStop(1, 'rgba(207, 116, 78, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      }
    }

    stepParticles(ctx, particles, dt);
    rafId = window.requestAnimationFrame(render);
  }

  window.addEventListener('pointermove', onGlobalPointerMove);
  window.addEventListener('pointerup', onGlobalPointerUp);
  window.addEventListener('pointercancel', onGlobalPointerUp);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    if (wrongTimer !== null) window.clearTimeout(wrongTimer);
    removeDragGhost();
    window.removeEventListener('pointermove', onGlobalPointerMove);
    window.removeEventListener('pointerup', onGlobalPointerUp);
    window.removeEventListener('pointercancel', onGlobalPointerUp);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   2. MG_MAKE_TEA — Chá & Torrada sobre zoom real de bg_living_room.png
   ============================================================================ */

function mountMakeTea(
  container: HTMLElement,
  gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Chá & Torrada da Manhã',
    'Passo 1 / 2',
    'Segure para servir o chá até a marca dourada (68%–86%).',
  );

  const { canvas, ctx } = createOverlayCanvas();
  frame.viewport.appendChild(canvas);

  const bgImage = new Image();
  let bgLoaded = false;
  bgImage.onload = () => {
    bgLoaded = true;
  };
  bgImage.src = './art/bg_living_room.png';

  // Diegetic HUD over the zoomed coffee-table mugs
  const hud = document.createElement('div');
  hud.className = 'mg-tea-hud';

  const teaColumnWrap = document.createElement('div');
  teaColumnWrap.className = 'mg-tea-column-wrap';

  const teaGauge = document.createElement('div');
  teaGauge.className = 'mg-tea-gauge';
  const teaSweet = document.createElement('div');
  teaSweet.className = 'mg-tea-sweetzone';
  const teaLiquid = document.createElement('div');
  teaLiquid.className = 'mg-tea-liquid';
  const teaRipple = document.createElement('div');
  teaRipple.className = 'mg-tea-liquid-ripple';
  teaLiquid.appendChild(teaRipple);
  teaGauge.append(teaSweet, teaLiquid);

  const teaMeta = document.createElement('div');
  teaMeta.className = 'mg-tea-meta';
  const teaStepTag = document.createElement('span');
  teaStepTag.className = 'mg-tea-step-tag';
  teaStepTag.textContent = 'Caneca · 68–86%';
  const teaReadout = document.createElement('span');
  teaReadout.className = 'mg-tea-readout';
  teaReadout.textContent = '0%';
  teaMeta.append(teaStepTag, teaReadout);

  teaColumnWrap.append(teaGauge, teaMeta);

  const toastPanel = document.createElement('div');
  toastPanel.className = 'mg-toast-panel is-hidden';

  const toastTag = document.createElement('span');
  toastTag.className = 'mg-tea-step-tag';
  toastTag.textContent = 'Torrada · Ponto Dourado (58–82%)';

  const toastTrack = document.createElement('div');
  toastTrack.className = 'mg-toast-track';
  const toastHeatFill = document.createElement('div');
  toastHeatFill.className = 'mg-toast-heat-fill';
  const toastSweet = document.createElement('div');
  toastSweet.className = 'mg-toast-sweet';
  const toastCursor = document.createElement('div');
  toastCursor.className = 'mg-toast-cursor';
  toastTrack.append(toastHeatFill, toastSweet, toastCursor);
  toastPanel.append(toastTag, toastTrack);

  hud.append(teaColumnWrap, toastPanel);
  frame.viewport.appendChild(hud);

  const controlsRow = document.createElement('div');
  controlsRow.className = 'mg-controls-row';

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.className = 'mg-action-btn';
  actionBtn.textContent = 'Segurar para servir';

  const keyHint = document.createElement('span');
  keyHint.className = 'mg-key-hint';
  keyHint.textContent = 'Dica: você também pode usar a barra Espaço.';

  controlsRow.append(actionBtn, keyHint);
  frame.root.insertBefore(controlsRow, frame.captionEl);

  type TeaPhase = 'pouring' | 'pour_settled' | 'toasting' | 'done';

  let phase: TeaPhase = 'pouring';
  let pouringHeld = false;
  let teaFill = 0;
  let teaPerfect = false;

  let toastPos = 0;
  let toastDir = 1;
  let toastPerfect = false;
  let flashAlpha = 0;

  const particles: FxParticle[] = [];
  let steamTimer = 0;
  let disposed = false;
  let completed = false;
  let rafId = 0;
  let stageTimer: number | null = null;
  let lastTime = performance.now();

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    const perfect = !skipped && teaPerfect && toastPerfect;
    const preparedWord = gender === 'fem' ? 'preparada' : 'preparado';
    let summaryText: string;

    if (skipped) {
      summaryText = 'Um chá rápido e uma torrada improvisada antes da chuva apertar.';
    } else if (perfect) {
      summaryText = `Chá no ponto e torrada dourada — café da manhã digno antes de sair ${preparedWord} para Westbridge.`;
    } else if (teaPerfect || toastPerfect) {
      summaryText = 'Pelo menos metade do café da manhã saiu de cinema; o resto desce bem com manteiga.';
    } else {
      summaryText = 'Chá meio torto e torrada teimosa, mas o vapor já espantou o frio inglês.';
    }

    callbacks.onComplete({
      id: 'mg_make_tea',
      success: true,
      perfect,
      skipped,
      flagToSet: skipped ? undefined : perfect ? 'mg_cha_perfeito' : 'mg_cha_feito',
      summaryText,
    });
  }

  function spawnSteamWisp(x: number, y: number, hotBoost: number): void {
    particles.push({
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: (Math.random() - 0.5) * (8 + hotBoost * 6),
      vy: -16 - Math.random() * (14 + hotBoost * 10),
      life: 0,
      maxLife: 1.0 + Math.random() * 0.5,
      color: Math.random() > 0.3 ? '#f0e8d8' : '#e6cfb3',
      size: hotBoost > 0.6 && Math.random() > 0.45 ? 2 : 1,
      gravity: -5,
    alpha: 0.65 + hotBoost * 0.25,
    });
  }

  function spawnToastBurst(): void {
    const colors = ['#f0e8d8', '#f5c77e', '#cf744e', '#ffba5c'];
    for (let i = 0; i < 24; i += 1) {
      const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
      const spd = 25 + Math.random() * 45;
      particles.push({
        x: 213,
        y: 130,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 16,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.3,
        color: colors[i % colors.length],
        size: i % 2 === 0 ? 2 : 1,
        gravity: 34,
        alpha: 0.95,
      });
    }
  }

  function finishPour(): void {
    if (phase !== 'pouring' || teaFill < 10) return;
    pouringHeld = false;
    actionBtn.classList.remove('is-pressed');
    actionBtn.disabled = true;
    phase = 'pour_settled';
    teaPerfect = teaFill >= 68 && teaFill <= 86;

    for (let i = 0; i < 8; i += 1) {
      spawnSteamWisp(165, 132, 1);
      spawnSteamWisp(262, 134, 0.7);
    }

    if (teaPerfect) {
      emitActionSfx(callbacks, 'ceramic');
      callbacks.onSuccessSfx();
      setCaption('good', 'Chá na medida exata — vapor subindo na sala silenciosa.');
    } else if (teaFill < 68) {
      emitActionSfx(callbacks, 'ceramic');
      setCaption('accent', 'Ficou meio raso na caneca, mas o vapor já aquece.');
    } else {
      emitActionSfx(callbacks, 'ceramic');
      setCaption('accent', teaFill > 93 ? 'Quase transbordou no pires! Forte do jeito inglês.' : 'Quase na borda — chá bem servido para enfrentar a garoa.');
    }

    stageTimer = window.setTimeout(() => {
      if (disposed || completed) return;
      phase = 'toasting';
      frame.counterEl.textContent = 'Passo 2 / 2';
      teaColumnWrap.classList.add('is-hidden');
      toastPanel.classList.remove('is-hidden');
      actionBtn.disabled = false;
      actionBtn.textContent = 'Tirar do forno / torradeira';
      setCaption('', 'Aperte Espaço ou o botão quando o ponteiro passar pela zona dourada.');
    }, 950);
  }

  function finishToast(): void {
    if (phase !== 'toasting') return;
    phase = 'done';
    actionBtn.disabled = true;
    toastPerfect = toastPos >= 58 && toastPos <= 82;
    flashAlpha = toastPerfect ? 0.52 : 0.25;
    spawnToastBurst();

    if (toastPerfect) {
      emitActionSfx(callbacks, 'ceramic');
      callbacks.onSuccessSfx();
      setCaption('good', 'Torrada dourada no ponto perfeito!');
    } else if (toastPos < 58) {
      emitErrorSfx(callbacks);
      setCaption('accent', 'Saiu clarinha e macia — um segundo a mais dourava.');
    } else {
      emitErrorSfx(callbacks);
      setCaption('accent', 'Passou um pouco do ponto — cheirinho de crocante forte.');
    }

    stageTimer = window.setTimeout(() => completeGame(false), 1050);
  }

  let pourSfxTimer = 0;

  function onHoldStart(): void {
    if (disposed || completed) return;
    if (phase === 'pouring') {
      pouringHeld = true;
      pourSfxTimer = 0;
      emitActionSfx(callbacks, 'pour');
      actionBtn.classList.add('is-pressed');
    } else if (phase === 'toasting') {
      finishToast();
    }
  }

  function onHoldEnd(): void {
    if (disposed || completed) return;
    actionBtn.classList.remove('is-pressed');
    if (phase === 'pouring' && pouringHeld) {
      pouringHeld = false;
      if (teaFill >= 10) {
        finishPour();
      }
    }
  }

  function onBtnPointerDown(e: PointerEvent): void {
    e.preventDefault();
    actionBtn.setPointerCapture(e.pointerId);
    onHoldStart();
  }

  function onBtnPointerUp(e: PointerEvent): void {
    if (actionBtn.hasPointerCapture(e.pointerId)) {
      actionBtn.releasePointerCapture(e.pointerId);
    }
    onHoldEnd();
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) onHoldStart();
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      onHoldEnd();
    }
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  function render(now: number): void {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now / 1000;

    if (phase === 'pouring') {
      if (pouringHeld) {
        teaFill = Math.min(100, teaFill + 26 * dt);
        pourSfxTimer += dt;
        if (pourSfxTimer >= 0.34) {
          pourSfxTimer = 0;
          emitActionSfx(callbacks, 'pour');
        }
        teaLiquid.style.height = `${teaFill.toFixed(1)}%`;
        teaReadout.textContent = `${Math.round(teaFill)}%`;
        if (teaFill >= 100) {
          finishPour();
        }
      }
    } else if (phase === 'toasting') {
      toastPos += toastDir * 42 * dt;
      if (toastPos >= 100) {
        toastPos = 100;
        toastDir = -1;
      } else if (toastPos <= 0) {
        toastPos = 0;
        toastDir = 1;
      }
      toastCursor.style.left = `${toastPos.toFixed(1)}%`;
      toastHeatFill.style.width = `${toastPos.toFixed(1)}%`;
    }

    // Dynamic rising steam from real ceramic mugs on bg_living_room.png
    const steamRate = pouringHeld ? 0.055 : teaFill > 15 ? 0.14 : 0.34;
    steamTimer += dt;
    if (steamTimer >= steamRate) {
      steamTimer = 0;
      const intensity = Math.min(1, teaFill / 85 + (pouringHeld ? 0.35 : 0));
      spawnSteamWisp(165, 134, intensity);
      if (Math.random() > 0.35) {
        spawnSteamWisp(262, 136, intensity * 0.75);
      }
    }

    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 1.3);
    }

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    // Camera framing: proportional close-up crop onto the real ceramic mugs & wooden coffee table
    if (bgLoaded && bgImage.naturalWidth > 0 && bgImage.naturalHeight > 0) {
      const nw = bgImage.naturalWidth;
      const nh = bgImage.naturalHeight;
      const zoomDrift = Math.sin(t * 0.45) * 0.0035;
      const pourZoom = pouringHeld ? 0.012 : 0;
      const sx = nw * (0.481 + zoomDrift + pourZoom * 0.4);
      const sy = nh * (0.512 + pourZoom * 0.25);
      const sw = nw * (0.333 - pourZoom * 0.8);
      const sh = nh * (0.333 - pourZoom * 0.5);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgImage, sx, sy, sw, sh, 0, 0, SCENE_W, SCENE_H);
    }

    // Warm morning light shimmer & lamp glow overlay
    const lampPulse = 0.22 + 0.06 * Math.sin(t * 2.1) + (pouringHeld ? 0.09 : 0);
    const warmGlow = ctx.createRadialGradient(212, 128, 18, 212, 128, 220);
    warmGlow.addColorStop(0, `rgba(255, 206, 138, ${lampPulse})`);
    warmGlow.addColorStop(0.6, 'rgba(207, 116, 78, 0.09)');
    warmGlow.addColorStop(1, 'rgba(15, 12, 10, 0.42)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    stepParticles(ctx, particles, dt);

    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 224, 158, ${flashAlpha})`;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }

    rafId = window.requestAnimationFrame(render);
  }

  function preventActionHoldMenu(e: Event): void {
    e.preventDefault();
  }

  actionBtn.addEventListener('contextmenu', preventActionHoldMenu);
  actionBtn.addEventListener('touchstart', preventActionHoldMenu, { passive: false });
  actionBtn.addEventListener('pointerdown', onBtnPointerDown);
  actionBtn.addEventListener('pointerup', onBtnPointerUp);
  actionBtn.addEventListener('pointercancel', onBtnPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (stageTimer !== null) window.clearTimeout(stageTimer);
    actionBtn.removeEventListener('contextmenu', preventActionHoldMenu);
    actionBtn.removeEventListener('touchstart', preventActionHoldMenu);
    actionBtn.removeEventListener('pointerdown', onBtnPointerDown);
    actionBtn.removeEventListener('pointerup', onBtnPointerUp);
    actionBtn.removeEventListener('pointercancel', onBtnPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   3. MG_WESTBRIDGE_MAP — British Street-Atlas sobre bg_westbridge_street & bg_college
   ============================================================================ */

type LandmarkId = 'home' | 'coffee' | 'station' | 'college';

interface AtlasPinDef {
  id: LandmarkId;
  label: string;
  sealCode: string;
  xPct: number;
  yPct: number;
  wrongHint: string;
}

const ATLAS_PINS: AtlasPinDef[] = [
  {
    id: 'home',
    label: 'Casa',
    sealCode: 'I',
    xPct: 14,
    yPct: 68,
    wrongHint: 'Ainda não — comece pelas fachadas de tijolo no canto esquerdo da rua.',
  },
  {
    id: 'coffee',
    label: 'Corner Coffee',
    sealCode: 'II',
    xPct: 38,
    yPct: 53,
    wrongHint: 'Dica: procure a esquina iluminada com toldo claro e mesas na calçada.',
  },
  {
    id: 'station',
    label: 'Estação',
    sealCode: 'III',
    xPct: 86,
    yPct: 58,
    wrongHint: 'O caminho para os trilhos segue longe da aula — tente outro marco da rota.',
  },
  {
    id: 'college',
    label: 'Westbridge Sixth Form',
    sealCode: 'IV',
    xPct: 79,
    yPct: 24,
    wrongHint: 'Dica: siga até o portão de ferro cercado por árvores douradas de outono.',
  },
];

const ATLAS_ROUTE_ORDER: LandmarkId[] = ['home', 'coffee', 'college'];

const ATLAS_CLUES = [
  '1/3 · Onde a manhã começou: o sobrado de tijolo no canto esquerdo da rua.',
  '2/3 · A esquina iluminada sob o toldo claro, com mesas na calçada.',
  '3/3 · O portão de ferro cercado por árvores douradas de outono.',
];

function samplePolyline(
  pts: Array<{ x: number; y: number }>,
  progress: number,
  stepDist: number,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(len);
    total += len;
  }
  const maxDist = total * Math.max(0, Math.min(1, progress));
  let walked = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const len = segLens[i];
    const p0 = pts[i];
    const p1 = pts[i + 1];
    for (let d = 0; d <= len; d += stepDist) {
      if (walked + d > maxDist) return out;
      const u = len > 0 ? d / len : 0;
      out.push({
        x: p0.x + (p1.x - p0.x) * u,
        y: p0.y + (p1.y - p0.y) * u,
      });
    }
    walked += len;
  }
  return out;
}

function mountWestbridgeMap(
  container: HTMLElement,
  gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Traçar o Caminho por Westbridge',
    '0 / 3',
    ATLAS_CLUES[0],
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img mg-atlas-bg';
  bgImg.src = './art/bg_westbridge_street.png';
  bgImg.alt = 'Rua de Westbridge';

  const creases = document.createElement('div');
  creases.className = 'mg-atlas-creases';

  const collegeInset = document.createElement('div');
  collegeInset.className = 'mg-atlas-college-inset';
  const collegeImg = document.createElement('img');
  collegeImg.src = './art/bg_college.png';
  collegeImg.alt = 'Portão de Westbridge Sixth Form';
  const insetTag = document.createElement('div');
  insetTag.className = 'mg-atlas-inset-tag';
  insetTag.textContent = 'Destino Norte';
  collegeInset.append(collegeImg, insetTag);

  const compass = document.createElement('div');
  compass.className = 'mg-compass';
  compass.innerHTML = `
    <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
      <circle cx="18" cy="18" r="14" fill="none" stroke="#151311" stroke-width="1.5"/>
      <polygon points="18,4 21,17 15,17" fill="#b83227"/>
      <polygon points="18,32 21,19 15,19" fill="#151311"/>
      <polygon points="4,18 17,15 17,21" fill="#6e6253"/>
      <polygon points="32,18 19,15 19,21" fill="#6e6253"/>
      <text x="18" y="10" text-anchor="middle" font-size="6" font-weight="700" fill="#f0e8d8">N</text>
    </svg>
  `;

  const { canvas, ctx } = createOverlayCanvas();
  frame.viewport.append(bgImg, creases, collegeInset, canvas, compass);

  const pinBtns = new Map<LandmarkId, HTMLButtonElement>();
  for (const pin of ATLAS_PINS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-pin-btn';
    btn.style.left = `${pin.xPct}%`;
    btn.style.top = `${pin.yPct}%`;

    const seal = document.createElement('span');
    seal.className = 'mg-wax-seal';
    seal.textContent = pin.sealCode;

    const label = document.createElement('span');
    label.className = 'mg-pin-label';
    label.textContent = pin.label;

    btn.append(seal, label);
    frame.viewport.appendChild(btn);
    pinBtns.set(pin.id, btn);
  }

  // Waypoints in 426x240 overlay canvas coordinates matching pin percentages
  const seg1Pts = [
    { x: 0.14 * SCENE_W, y: 0.68 * SCENE_H },
    { x: 0.24 * SCENE_W, y: 0.66 * SCENE_H },
    { x: 0.31 * SCENE_W, y: 0.59 * SCENE_H },
    { x: 0.38 * SCENE_W, y: 0.53 * SCENE_H },
  ];
  const seg2Pts = [
    { x: 0.38 * SCENE_W, y: 0.53 * SCENE_H },
    { x: 0.54 * SCENE_W, y: 0.49 * SCENE_H },
    { x: 0.66 * SCENE_W, y: 0.37 * SCENE_H },
    { x: 0.79 * SCENE_W, y: 0.24 * SCENE_H },
  ];

  let stepIndex = 0;
  let mistakes = 0;
  const visited = new Set<LandmarkId>();
  let seg1Progress = 0;
  let seg2Progress = 0;
  const particles: FxParticle[] = [];

  let disposed = false;
  let completed = false;
  let rafId = 0;
  let hintTimer: number | null = null;
  let finishTimer: number | null = null;
  let wrongTimer: number | null = null;
  let lastTime = performance.now();

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function spawnInkFlecks(xPct: number, yPct: number): void {
    const cx = (xPct / 100) * SCENE_W;
    const cy = (yPct / 100) * SCENE_H;
    for (let i = 0; i < 14; i += 1) {
      const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.35;
      const spd = 18 + Math.random() * 30;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.2,
        color: i % 2 === 0 ? '#b83227' : '#f0e8d8',
        size: i % 3 === 0 ? 2 : 1,
        gravity: 0,
        alpha: 0.95,
      });
    }
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    const oriented = gender === 'fem' ? 'situada' : 'situado';
    callbacks.onComplete({
      id: 'mg_westbridge_map',
      success: true,
      perfect: !skipped && mistakes === 0,
      skipped,
      flagToSet: skipped ? undefined : 'mg_rota_decorada',
      summaryText: skipped
        ? 'Você dobrou o mapa no bolso — a High Street não tem muito erro.'
        : mistakes === 0
          ? `Trajeto traçado sem um desvio — você já sai mais ${oriented} pelas ruas de Westbridge.`
          : 'Com um desvio rápido pelo mapa, o caminho até o portão do College ficou claro.',
    });
  }

  function onPinClick(pin: AtlasPinDef): void {
    if (disposed || completed) return;
    if (visited.has(pin.id)) {
      emitActionSfx(callbacks, 'paper');
      return;
    }

    const expected = ATLAS_ROUTE_ORDER[stepIndex];
    const btn = pinBtns.get(pin.id);

    if (pin.id === expected) {
      visited.add(pin.id);
      emitActionSfx(callbacks, 'pin');
      callbacks.onSuccessSfx();
      spawnInkFlecks(pin.xPct, pin.yPct);

      if (btn) {
        btn.classList.add('is-visited');
        const seal = btn.querySelector('.mg-wax-seal');
        if (seal) seal.textContent = '✓';
      }

      if (pin.id === 'college') {
        collegeInset.classList.add('is-unlocked');
      }

      if (hintTimer !== null) {
        window.clearTimeout(hintTimer);
        hintTimer = null;
      }

      stepIndex += 1;
      frame.counterEl.textContent = `${stepIndex} / 3`;

      if (stepIndex < ATLAS_CLUES.length) {
        setCaption('good', ATLAS_CLUES[stepIndex]);
      } else {
        setCaption('good', 'Rota traçada até o portão de Westbridge Sixth Form!');
        finishTimer = window.setTimeout(() => completeGame(false), 1200);
      }
    } else {
      mistakes += 1;
      emitActionSfx(callbacks, 'paper');
      emitErrorSfx(callbacks);
      if (btn) {
        btn.classList.remove('is-wrong');
        void btn.offsetWidth;
        btn.classList.add('is-wrong');
        if (wrongTimer !== null) window.clearTimeout(wrongTimer);
        wrongTimer = window.setTimeout(() => btn.classList.remove('is-wrong'), 360);
      }
      setCaption('accent', pin.wrongHint);

      if (hintTimer !== null) window.clearTimeout(hintTimer);
      hintTimer = window.setTimeout(() => {
        if (!disposed && !completed && stepIndex < ATLAS_CLUES.length) {
          setCaption('', ATLAS_CLUES[stepIndex]);
        }
      }, 2100);
    }
  }

  for (const pin of ATLAS_PINS) {
    const btn = pinBtns.get(pin.id);
    if (btn) {
      btn.addEventListener('click', () => onPinClick(pin));
    }
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  function drawInkTrail(pts: Array<{ x: number; y: number }>, progress: number): void {
    if (progress <= 0) return;
    const dots = samplePolyline(pts, progress, 5);
    for (let i = 0; i < dots.length; i += 1) {
      const d = dots[i];
      // Hand-sketched red-ink dotted path with slight parchment halo for contrast
      ctx.fillStyle = '#f0e8d8';
      ctx.fillRect(Math.round(d.x) - 1, Math.round(d.y) - 1, 4, 4);
      ctx.fillStyle = '#b83227';
      ctx.fillRect(Math.round(d.x), Math.round(d.y), 2, 2);
    }
  }

  function render(now: number): void {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (stepIndex >= 2 && seg1Progress < 1) {
      seg1Progress = Math.min(1, seg1Progress + dt * 1.8);
    }
    if (stepIndex >= 3 && seg2Progress < 1) {
      seg2Progress = Math.min(1, seg2Progress + dt * 1.6);
    }

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    // Subtle warm sepia vignette over street atlas
    const vig = ctx.createRadialGradient(SCENE_W / 2, SCENE_H / 2, 95, SCENE_W / 2, SCENE_H / 2, 260);
    vig.addColorStop(0, 'rgba(240, 232, 216, 0.04)');
    vig.addColorStop(1, 'rgba(21, 19, 17, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    drawInkTrail(seg1Pts, seg1Progress);
    drawInkTrail(seg2Pts, seg2Progress);
    stepParticles(ctx, particles, dt);

    rafId = window.requestAnimationFrame(render);
  }

  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (hintTimer !== null) window.clearTimeout(hintTimer);
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    if (wrongTimer !== null) window.clearTimeout(wrongTimer);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   4. MG_COFFEE_NOTES — Caderno de Bolso sobre bg_westbridge_street.png
   ============================================================================ */

interface CoffeeFragmentDef {
  id: string;
  text: string;
}

const COFFEE_FRAGMENTS: CoffeeFragmentDef[] = [
  { id: 'onibus_irma', text: 'O ônibus da irmã passa às 8h20 na esquina' },
  { id: 'corner_coffee', text: 'O Corner Coffee fica aberto quando a High Street esvazia' },
  { id: 'ethan_ano_que_vem', text: 'Ethan muda de assunto toda vez que falam do ano que vem' },
  { id: 'janela_empena', text: 'A janela da sala empena um pouco nos dias de chuva' },
  { id: 'olivia_caderno', text: 'Olivia sempre carrega um caderno espiral debaixo do braço' },
  { id: 'maya_toldo', text: 'Maya prefere ficar debaixo do toldo do que entrar no café' },
];

function mountCoffeeNotes(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Caderno de Bolso — Semana 2',
    '0 / 3',
    'Escolha 3 observações de Westbridge para passar a limpo antes do café fechar.',
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img mg-coffee-bg';
  bgImg.src = './art/bg_westbridge_street.png';
  bgImg.alt = 'Vitrine do Corner Coffee em Westbridge';

  const amberOverlay = document.createElement('div');
  amberOverlay.className = 'mg-coffee-amber';

  const { canvas, ctx } = createOverlayCanvas();

  const notebookStage = document.createElement('div');
  notebookStage.className = 'mg-notebook-stage';

  const notebookPage = document.createElement('div');
  notebookPage.className = 'mg-notebook-page';
  notebookPage.innerHTML = `
    <div class="mg-notebook-head">
      <span class="mg-notebook-kicker">Caderno de Bolso</span>
      <span class="mg-notebook-date">Westbridge · Semana 2</span>
    </div>
  `;

  const linesContainer = document.createElement('div');
  linesContainer.className = 'mg-notebook-lines';

  const lineSlots: Array<{ row: HTMLElement; textEl: HTMLElement }> = [];
  for (let i = 0; i < 3; i += 1) {
    const row = document.createElement('div');
    row.className = 'mg-notebook-line';

    const num = document.createElement('span');
    num.className = 'mg-line-num';
    num.textContent = `0${i + 1}`;

    const textEl = document.createElement('span');
    textEl.className = 'mg-line-text';
    textEl.textContent = '...';

    const underline = document.createElement('span');
    underline.className = 'mg-ink-underline';

    row.append(num, textEl, underline);
    linesContainer.appendChild(row);
    lineSlots.push({ row, textEl });
  }

  notebookPage.appendChild(linesContainer);
  notebookStage.appendChild(notebookPage);
  frame.viewport.append(bgImg, amberOverlay, canvas, notebookStage);

  const fragmentsGrid = document.createElement('div');
  fragmentsGrid.className = 'mg-coffee-fragments';
  frame.root.insertBefore(fragmentsGrid, frame.captionEl);

  const pickedIds: string[] = [];
  const fragmentBtns = new Map<string, HTMLButtonElement>();
  const particles: FxParticle[] = [];
  const rainDrops: Array<{ x: number; y: number; len: number; spd: number }> = [];
  for (let i = 0; i < 22; i += 1) {
    rainDrops.push({
      x: (i * 23) % SCENE_W,
      y: (i * 37) % SCENE_H,
      len: 7 + (i % 4) * 3,
      spd: 95 + (i % 3) * 28,
    });
  }

  let steamAccum = 0;
  let disposed = false;
  let completed = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let lastTime = performance.now();

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function spawnInkDust(lineIdx: number): void {
    const cy = 92 + lineIdx * 28;
    for (let i = 0; i < 12; i += 1) {
      particles.push({
        x: 115 + Math.random() * 190,
        y: cy + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 26,
        vy: -10 - Math.random() * 18,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.2,
        color: i % 2 === 0 ? '#cf744e' : '#f0e8d8',
        size: 1,
        gravity: 0,
        alpha: 0.85,
      });
    }
  }

  function syncNotebookUI(): void {
    frame.counterEl.textContent = `${pickedIds.length} / 3`;
    for (let i = 0; i < 3; i += 1) {
      const slot = lineSlots[i];
      const fragId = pickedIds[i];
      const frag = fragId ? COFFEE_FRAGMENTS.find((f) => f.id === fragId) : undefined;
      if (frag) {
        slot.row.classList.add('is-filled');
        slot.textEl.textContent = frag.text;
      } else {
        slot.row.classList.remove('is-filled');
        slot.textEl.textContent = '...';
      }
    }

    const locked = pickedIds.length >= 3;
    for (const [id, btn] of fragmentBtns) {
      const picked = pickedIds.includes(id);
      btn.classList.toggle('is-picked', picked);
      btn.disabled = locked;
      const mark = btn.querySelector('.mg-fragment-mark');
      if (mark) {
        mark.textContent = picked ? '✓' : '+';
      }
    }
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    callbacks.onComplete({
      id: 'mg_coffee_notes',
      success: true,
      perfect: !skipped,
      skipped,
      flagToSet: skipped ? undefined : 'mg_caderno_cafe',
      summaryText: skipped
        ? 'Você guardou o caderno no bolso sem anotar nada — algumas impressões ficaram só de cabeça.'
        : 'Três anotações rápidas na página do caderno de bolso antes da luz do Corner Coffee diminuir.',
    });
  }

  for (const frag of COFFEE_FRAGMENTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-fragment-btn';
    btn.innerHTML = `<span class="mg-fragment-mark">+</span><span>${frag.text}</span>`;
    btn.addEventListener('click', () => {
      if (disposed || completed || pickedIds.length >= 3) return;
      const existingIdx = pickedIds.indexOf(frag.id);
      if (existingIdx >= 0) {
        pickedIds.splice(existingIdx, 1);
        emitActionSfx(callbacks, 'paper');
        syncNotebookUI();
        setCaption('', 'Escolha 3 observações de Westbridge para passar a limpo antes do café fechar.');
        return;
      }

      pickedIds.push(frag.id);
      emitActionSfx(callbacks, pickedIds.length >= 3 ? 'ceramic' : 'paper');
      callbacks.onSuccessSfx();
      spawnInkDust(pickedIds.length - 1);
      syncNotebookUI();

      if (pickedIds.length < 3) {
        setCaption('accent', `Anotado (${pickedIds.length}/3): "${frag.text}".`);
      } else {
        setCaption('good', 'Página preenchida — você fecha o caderno antes de seguir.');
        finishTimer = window.setTimeout(() => completeGame(false), 900);
      }
    });
    fragmentsGrid.appendChild(btn);
    fragmentBtns.set(frag.id, btn);
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  function render(now: number): void {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    steamAccum += dt;
    if (steamAccum > 0.16) {
      steamAccum = 0;
      particles.push({
        x: 68 + Math.random() * 96,
        y: 165 + Math.random() * 24,
        vx: 3 + Math.random() * 5,
        vy: -14 - Math.random() * 10,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.45,
        color: '#f0e8d8',
        size: 1,
        gravity: -2,
        alpha: 0.24,
      });
    }

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    // Subtle diagonal rain outside the Corner Coffee window
    ctx.strokeStyle = 'rgba(205, 224, 238, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const drop of rainDrops) {
      drop.y += drop.spd * dt;
      drop.x -= drop.spd * 0.16 * dt;
      if (drop.y > SCENE_H + 12) {
        drop.y = -12;
        drop.x = Math.random() * (SCENE_W + 40);
      }
      ctx.moveTo(Math.round(drop.x), Math.round(drop.y));
      ctx.lineTo(Math.round(drop.x - drop.len * 0.16), Math.round(drop.y + drop.len));
    }
    ctx.stroke();

    stepParticles(ctx, particles, dt);
    rafId = window.requestAnimationFrame(render);
  }

  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   5. MG_WRITE_ERASE — Escrever e Apagar (Mensagem para Leo) sobre bg_bedroom.png
   ============================================================================ */

interface WriteEraseDraft {
  id: 'verdade' | 'seca' | 'apagada';
  buttonLabel: string;
  confirmLabel: string;
  draftText: string;
  eraseToLocked?: boolean;
  auraComment: string;
  flagToSet: 'mg_msg_verdade' | 'mg_msg_seca' | 'mg_msg_apagada';
  summaryText: string;
}

const WRITE_ERASE_DRAFTS: readonly WriteEraseDraft[] = [
  {
    id: 'verdade',
    buttonLabel: 'Enviar a verdade',
    confirmLabel: 'Enviar mensagem',
    draftText: 'Na verdade está sendo mais difícil do que eu esperava. A casa ainda parece estranha e não conheço quase ninguém.',
    auraComment: 'Se você mandar isso agora, ele vai achar que você não aguenta uma semana fora de casa.',
    flagToSet: 'mg_msg_verdade',
    summaryText: 'Você escreveu a verdade para Leo — mesmo com a hesitação tentando travar seus dedos no teclado.',
  },
  {
    id: 'seca',
    buttonLabel: 'Responder seco ("tudo certo")',
    confirmLabel: 'Enviar "tudo certo"',
    draftText: 'tudo certo por aqui. semana cheia no College, nada de mais.',
    auraComment: 'Mais seguro. Ninguém precisa saber que você passou o domingo olhando para o teto.',
    flagToSet: 'mg_msg_seca',
    summaryText: 'Você mandou um "tudo certo" seco para Leo, mantendo o assunto na superfície.',
  },
  {
    id: 'apagada',
    buttonLabel: 'Apagar tudo e travar a tela',
    confirmLabel: 'Travar tela',
    draftText: 'olha, eu queria falar uma coisa sobre',
    eraseToLocked: true,
    auraComment: 'Melhor nem começar uma conversa que você não sabe como terminar.',
    flagToSet: 'mg_msg_apagada',
    summaryText: 'Você começou a digitar para Leo, apagou tudo linha por linha e travou a tela do celular.',
  },
];

function mountWriteErase(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Escrever e Apagar — Mensagem para Leo',
    'Rascunho',
    'Escolha um rascunho para testar na caixa de texto antes de decidir o que fazer com a mensagem de Leo.',
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img mg-bedroom-night-bg';
  bgImg.src = './art/bg_bedroom.png';
  bgImg.alt = 'Quarto à noite em Westbridge';

  const tint = document.createElement('div');
  tint.className = 'mg-bedroom-night-tint';

  const chatStage = document.createElement('div');
  chatStage.className = 'mg-chat-stage';

  const chatCard = document.createElement('div');
  chatCard.className = 'mg-chat-card';

  const header = document.createElement('div');
  header.className = 'mg-chat-header';
  header.innerHTML = `<span class="mg-chat-contact">Leo</span><span class="mg-chat-status">visto por último agora há pouco</span>`;

  const incoming = document.createElement('div');
  incoming.className = 'mg-chat-bubble-in';
  incoming.textContent = 'E aí, sobreviveu aí?';

  const inputWrap = document.createElement('div');
  inputWrap.className = 'mg-chat-input-wrap';

  const inputBox = document.createElement('div');
  inputBox.className = 'mg-chat-input-box';

  const inputTextEl = document.createElement('span');
  inputTextEl.textContent = 'Toque em um rascunho abaixo...';

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.className = 'mg-chat-send-btn';
  confirmBtn.textContent = 'Enviar';
  confirmBtn.disabled = true;

  inputWrap.append(inputBox, confirmBtn);
  inputBox.appendChild(inputTextEl);

  const auraFlash = document.createElement('div');
  auraFlash.className = 'mg-aura-flash';
  const auraTag = document.createElement('span');
  auraTag.className = 'mg-aura-flash-tag';
  auraTag.textContent = 'Voz Interior';
  const auraCopy = document.createElement('span');
  auraFlash.append(auraTag, auraCopy);

  chatCard.append(header, incoming, inputWrap, auraFlash);
  chatStage.appendChild(chatCard);
  frame.viewport.append(bgImg, tint, chatStage);

  const choicesRow = document.createElement('div');
  choicesRow.className = 'mg-draft-choices';
  frame.root.insertBefore(choicesRow, frame.captionEl);

  let disposed = false;
  let completed = false;
  let typingTimer: number | null = null;
  let selectedDraft: WriteEraseDraft | null = null;
  let typingDone = false;
  const draftButtons = new Map<WriteEraseDraft['id'], HTMLButtonElement>();

  function clearTyping(): void {
    if (typingTimer !== null) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
    }
  }

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    clearTyping();
    const chosen = selectedDraft;
    callbacks.onComplete({
      id: 'mg_write_erase',
      success: true,
      perfect: !skipped,
      skipped,
      flagToSet: skipped || !chosen ? undefined : chosen.flagToSet,
      summaryText:
        skipped || !chosen
          ? 'Você virou o celular para baixo na escrivaninha sem responder a Leo.'
          : chosen.summaryText,
    });
  }

  function renderTypedContent(text: string, locked: boolean, showCursor: boolean): void {
    inputBox.classList.toggle('is-locked', locked);
    inputTextEl.textContent = text;
    if (showCursor) {
      const cursor = document.createElement('span');
      cursor.className = 'mg-chat-cursor';
      inputTextEl.appendChild(cursor);
    }
  }

  function startDraftAnimation(draft: WriteEraseDraft): void {
    clearTyping();
    selectedDraft = draft;
    typingDone = false;
    confirmBtn.disabled = true;
    confirmBtn.textContent = draft.confirmLabel;

    for (const [id, btn] of draftButtons) {
      btn.classList.toggle('is-active', id === draft.id);
    }

    auraCopy.textContent = draft.auraComment;
    auraFlash.classList.add('is-visible');
    frame.counterEl.textContent = draft.eraseToLocked ? 'Apagando...' : 'Digitando...';
    setCaption('accent', `Rascunho selecionado: ${draft.buttonLabel}.`);

    const target = draft.draftText;
    let len = 0;
    let erasing = false;
    let stepCount = 0;

    const step = () => {
      if (disposed || completed) return;
      stepCount += 1;
      if (!erasing) {
        len = Math.min(target.length, len + 2);
        renderTypedContent(target.slice(0, len), false, true);
        if (stepCount % 4 === 1) {
          emitActionSfx(callbacks, 'pencil');
        }
        if (len < target.length) {
          typingTimer = window.setTimeout(step, 28);
        } else if (draft.eraseToLocked) {
          erasing = true;
          typingTimer = window.setTimeout(step, 260);
        } else {
          typingDone = true;
          confirmBtn.disabled = false;
          frame.counterEl.textContent = 'Pronto';
          renderTypedContent(target, false, true);
          setCaption('good', `Pronto para confirmar: "${draft.confirmLabel}". Você ainda pode testar outra opção.`);
        }
      } else {
        len = Math.max(0, len - 3);
        if (len > 0) {
          if (stepCount % 3 === 1) {
            emitActionSfx(callbacks, 'erase');
          }
          renderTypedContent(target.slice(0, len), false, true);
          typingTimer = window.setTimeout(step, 24);
        } else {
          emitActionSfx(callbacks, 'erase');
          typingDone = true;
          confirmBtn.disabled = false;
          frame.counterEl.textContent = 'Tela travada';
          renderTypedContent('Rascunho apagado — pronto para travar a tela.', true, false);
          setCaption('good', 'Rascunho limpo. Confirme para travar a tela ou teste outro caminho.');
        }
      }
    };

    typingTimer = window.setTimeout(step, 40);
  }

  for (const draft of WRITE_ERASE_DRAFTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-draft-btn';
    btn.textContent = draft.buttonLabel;
    btn.addEventListener('click', () => {
      if (disposed || completed) return;
      emitActionSfx(callbacks, 'pencil');
      startDraftAnimation(draft);
    });
    choicesRow.appendChild(btn);
    draftButtons.set(draft.id, btn);
  }

  function onConfirm(): void {
    if (disposed || completed || !selectedDraft || !typingDone) return;
    callbacks.onSuccessSfx();
    completeGame(false);
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  confirmBtn.addEventListener('click', onConfirm);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);

  return () => {
    disposed = true;
    clearTyping();
    confirmBtn.removeEventListener('click', onConfirm);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   6. MG_GROUP_BOARD — Organizar o Painel com Noah sobre bg_college_corridor.png
   ============================================================================ */

type BoardColumnId = 'pesquisa' | 'apresentacao';
type BoardCardId = 'dados' | 'entrevistas' | 'mapa' | 'conclusao';

interface BoardCardDef {
  id: BoardCardId;
  label: string;
  hint: string;
  targetCol: BoardColumnId;
}

const BOARD_CARDS: readonly BoardCardDef[] = [
  {
    id: 'dados',
    label: 'Dados do bairro',
    hint: 'Tabelas e levantamento de campo',
    targetCol: 'pesquisa',
  },
  {
    id: 'entrevistas',
    label: 'Entrevistas',
    hint: 'Anotações feitas com moradores',
    targetCol: 'pesquisa',
  },
  {
    id: 'mapa',
    label: 'Mapa antigo',
    hint: 'Lâmina principal para projetar na frente',
    targetCol: 'apresentacao',
  },
  {
    id: 'conclusao',
    label: 'Conclusão',
    hint: 'Fechamento do roteiro oral para a turma',
    targetCol: 'apresentacao',
  },
];

const NOAH_IMPATIENT_LINES: readonly string[] = [
  'Não, isso vai na outra coluna — estamos sem tempo.',
  'Olha a etiqueta antes de pregar no painel, por favor.',
  'A aula começa em minutos. Tenta de novo.',
];

function mountGroupBoard(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Organizar o Painel com Noah',
    '0 / 4',
    'Arraste ou clique em cada ficha e coloque na coluna certa do painel: Pesquisa de Campo ou Apresentação.',
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img mg-corridor-bg';
  bgImg.src = './art/bg_college_corridor.png';
  bgImg.alt = 'Corredor do Westbridge Sixth Form College';

  const boardStage = document.createElement('div');
  boardStage.className = 'mg-board-stage';

  const noahBar = document.createElement('div');
  noahBar.className = 'mg-noah-bar';
  const noahTag = document.createElement('span');
  noahTag.className = 'mg-noah-tag';
  noahTag.textContent = 'Noah';
  const noahCopy = document.createElement('span');
  noahCopy.textContent = 'Organiza essas quatro fichas rápido antes que abram a sala.';
  noahBar.append(noahTag, noahCopy);

  const colsWrap = document.createElement('div');
  colsWrap.className = 'mg-board-cols';

  const colDefs: Array<{ id: BoardColumnId; title: string }> = [
    { id: 'pesquisa', title: 'Pesquisa de Campo' },
    { id: 'apresentacao', title: 'Apresentação' },
  ];

  const colEls = new Map<BoardColumnId, { root: HTMLDivElement; list: HTMLDivElement }>();
  for (const def of colDefs) {
    const colEl = document.createElement('div');
    colEl.className = 'mg-board-col';
    colEl.dataset.colId = def.id;

    const head = document.createElement('div');
    head.className = 'mg-board-col-head';
    head.textContent = def.title;

    const list = document.createElement('div');
    list.className = 'mg-board-col-items';

    colEl.append(head, list);
    colsWrap.appendChild(colEl);
    colEls.set(def.id, { root: colEl, list });
  }

  boardStage.append(noahBar, colsWrap);
  frame.viewport.append(bgImg, boardStage);

  const tray = document.createElement('div');
  tray.className = 'mg-tray';
  frame.root.insertBefore(tray, frame.captionEl);

  const placed = new Set<BoardCardId>();
  const cardButtons = new Map<BoardCardId, HTMLButtonElement>();
  let selectedCardId: BoardCardId | null = null;
  let mistakes = 0;
  let disposed = false;
  let completed = false;
  let finishTimer: number | null = null;
  let dragCardId: BoardCardId | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let isDragging = false;
  let dragGhost: HTMLDivElement | null = null;
  let hoveredCol: BoardColumnId | null = null;

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function removeGhost(): void {
    if (dragGhost) {
      dragGhost.remove();
      dragGhost = null;
    }
  }

  function syncColumnsHighlight(): void {
    for (const [colId, col] of colEls) {
      col.root.classList.toggle('is-selectable', selectedCardId !== null || isDragging);
      col.root.classList.toggle('is-hot', hoveredCol === colId);
    }
  }

  function selectCard(id: BoardCardId | null): void {
    selectedCardId = id;
    for (const [cId, btn] of cardButtons) {
      btn.classList.toggle('is-selected', cId === id);
    }
    syncColumnsHighlight();
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    removeGhost();
    const united = mistakes <= 1;
    callbacks.onComplete({
      id: 'mg_group_board',
      success: true,
      perfect: !skipped && mistakes === 0,
      skipped,
      flagToSet: skipped ? undefined : united ? 'mg_painel_unido' : 'mg_painel_tenso',
      summaryText: skipped
        ? 'Você deixou Noah terminar de montar as fichas do painel sozinho.'
        : united
          ? 'Vocês alinharam as fichas do painel sem atrito antes da aula começar.'
          : 'O painel ficou montado a tempo, mas os erros deixaram o clima mais tenso com Noah.',
    });
  }

  function attemptPlace(cardId: BoardCardId, colId: BoardColumnId): void {
    if (disposed || completed || placed.has(cardId)) return;
    const cardDef = BOARD_CARDS.find((c) => c.id === cardId);
    const colObj = colEls.get(colId);
    if (!cardDef || !colObj) return;

    if (cardDef.targetCol === colId) {
      placed.add(cardId);
      const btn = cardButtons.get(cardId);
      if (btn) {
        btn.disabled = true;
        btn.classList.add('is-placed');
        btn.classList.remove('is-selected');
      }
      const badge = document.createElement('div');
      badge.className = 'mg-board-placed';
      badge.textContent = cardDef.label;
      colObj.list.appendChild(badge);

      selectedCardId = null;
      syncColumnsHighlight();
      emitActionSfx(callbacks, 'pin');
      callbacks.onSuccessSfx();
      frame.counterEl.textContent = `${placed.size} / 4`;

      if (placed.size < 4) {
        noahCopy.textContent = 'Boa. Próxima ficha.';
        setCaption('good', `"${cardDef.label}" encaixado em ${colId === 'pesquisa' ? 'Pesquisa de Campo' : 'Apresentação'}.`);
      } else {
        noahCopy.textContent =
          mistakes <= 1 ? 'Fechou. Pelo menos isso saiu inteiro.' : 'Pronto. Na próxima lê com calma.';
        setCaption('good', 'Painel completo antes da troca de aula.');
        finishTimer = window.setTimeout(() => completeGame(false), 850);
      }
    } else {
      mistakes += 1;
      emitErrorSfx(callbacks);
      colObj.root.classList.remove('is-wrong');
      void colObj.root.offsetWidth;
      colObj.root.classList.add('is-wrong');
      noahCopy.textContent = NOAH_IMPATIENT_LINES[(mistakes - 1) % NOAH_IMPATIENT_LINES.length];
      setCaption('accent', `"${cardDef.label}" não pertence a essa coluna.`);
    }
  }

  function findColUnderPoint(x: number, y: number): BoardColumnId | null {
    for (const [colId, colObj] of colEls) {
      const rect = colObj.root.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return colId;
      }
    }
    return null;
  }

  function onPointerMove(e: PointerEvent): void {
    if (!dragCardId) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (!isDragging && Math.hypot(dx, dy) > 6) {
      isDragging = true;
      emitActionSfx(callbacks, 'paper');
      const cardDef = BOARD_CARDS.find((c) => c.id === dragCardId);
      const originBtn = cardButtons.get(dragCardId);
      originBtn?.classList.add('is-dragging-origin');
      dragGhost = document.createElement('div');
      dragGhost.className = 'mg-drag-ghost';
      dragGhost.textContent = cardDef?.label ?? '';
      document.body.appendChild(dragGhost);
    }
    if (isDragging && dragGhost) {
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      hoveredCol = findColUnderPoint(e.clientX, e.clientY);
      syncColumnsHighlight();
    }
  }

  function onPointerUp(e: PointerEvent): void {
    if (!dragCardId) return;
    const cardId = dragCardId;
    const originBtn = cardButtons.get(cardId);
    originBtn?.classList.remove('is-dragging-origin');

    if (isDragging) {
      const targetCol = findColUnderPoint(e.clientX, e.clientY);
      isDragging = false;
      dragCardId = null;
      hoveredCol = null;
      removeGhost();
      syncColumnsHighlight();
      if (targetCol) {
        attemptPlace(cardId, targetCol);
      }
    } else {
      dragCardId = null;
      emitActionSfx(callbacks, 'paper');
      selectCard(selectedCardId === cardId ? null : cardId);
      if (selectedCardId) {
        const cardDef = BOARD_CARDS.find((c) => c.id === selectedCardId);
        setCaption('', `Ficha selecionada: ${cardDef?.label}. Clique em uma coluna do painel.`);
      }
    }
  }

  const preventCardHoldMenu = (e: Event): void => {
    e.preventDefault();
  };

  for (const card of BOARD_CARDS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-item-card mg-board-card';
    btn.innerHTML = `<span>${card.label}</span><span class="mg-board-card-sub">${card.hint}</span>`;
    btn.addEventListener('contextmenu', preventCardHoldMenu);
    btn.addEventListener('touchstart', preventCardHoldMenu, { passive: false });
    btn.addEventListener('pointerdown', (e) => {
      if (disposed || completed || placed.has(card.id)) return;
      e.preventDefault();
      dragCardId = card.id;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      isDragging = false;
    });
    tray.appendChild(btn);
    cardButtons.set(card.id, btn);
  }

  for (const [colId, colObj] of colEls) {
    colObj.root.addEventListener('click', () => {
      if (disposed || completed || !selectedCardId) return;
      attemptPlace(selectedCardId, colId);
    });
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);

  return () => {
    disposed = true;
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    removeGhost();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   7. MG_RIVER_BREATH — Respiro à Beira do Rio sobre bg_riverside_park.png
   ============================================================================ */

interface RiverRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface DriftingLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  color: string;
  rippleTimer: number;
}

const RIVER_LEAF_COLORS = ['#cf744e', '#d69747', '#b55636', '#c97e42'] as const;

function mountRiverBreath(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Respiro à Beira do Rio',
    '0 / 4',
    'Sem pressa e sem relógio. Clique 4 vezes sobre a água do rio para soltar folhas de outono rumo à ponte de pedra.',
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img';
  bgImg.src = './art/bg_riverside_park.png';
  bgImg.alt = 'Riverside Park e ponte de pedra';

  const { canvas, ctx } = createOverlayCanvas();

  const hintPill = document.createElement('div');
  hintPill.className = 'mg-river-hint-pill';
  hintPill.textContent = 'Clique na água do rio (0 / 4)';

  const hitLayer = document.createElement('div');
  hitLayer.className = 'mg-river-hit';
  hitLayer.setAttribute('role', 'button');
  hitLayer.setAttribute('tabindex', '0');
  hitLayer.setAttribute('aria-label', 'Soltar folha de outono na água do rio');

  frame.viewport.append(bgImg, canvas, hintPill, hitLayer);

  const ripples: RiverRipple[] = [];
  const leaves: DriftingLeaf[] = [];
  let droppedCount = 0;
  let disposed = false;
  let completed = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let ambientTimer = 0;
  let lastTime = performance.now();

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    callbacks.onComplete({
      id: 'mg_river_breath',
      success: true,
      perfect: !skipped,
      skipped,
      flagToSet: skipped ? undefined : 'mg_rio_respiro',
      summaryText: skipped
        ? 'Você seguiu pela margem sem parar para soltar folhas na correnteza.'
        : 'Quatro folhas de outono seguiram devagar pela correnteza até sumir sob a ponte de pedra.',
    });
  }

  function dropLeafAt(sceneX: number, sceneY: number): void {
    if (disposed || completed || droppedCount >= 4) return;
    // Clamp gently onto the visible river stretch if user clicked near the bank
    const clampedX = Math.max(152, Math.min(SCENE_W - 14, sceneX));
    const clampedY = Math.max(122, Math.min(SCENE_H - 14, sceneY));

    const targetX = 205 + (Math.random() - 0.5) * 18;
    const targetY = 116 + (Math.random() - 0.5) * 6;
    const dx = targetX - clampedX;
    const dy = targetY - clampedY;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speed = 13 + Math.random() * 4;

    leaves.push({
      x: clampedX,
      y: clampedY,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.9,
      color: RIVER_LEAF_COLORS[droppedCount % RIVER_LEAF_COLORS.length],
      rippleTimer: 0,
    });

    ripples.push({
      x: clampedX,
      y: clampedY,
      radius: 2,
      maxRadius: 20,
      alpha: 0.68,
    });

    droppedCount += 1;
    emitActionSfx(callbacks, 'water');
    emitActionSfx(callbacks, droppedCount % 2 === 1 ? 'breath_in' : 'breath_out');
    callbacks.onSuccessSfx();
    frame.counterEl.textContent = `${droppedCount} / 4`;
    hintPill.textContent =
      droppedCount < 4 ? `Clique na água do rio (${droppedCount} / 4)` : 'Observando a correnteza...';

    if (droppedCount < 4) {
      setCaption('', `Folha ${droppedCount} de 4 — a água leva cada uma devagar até os arcos da ponte.`);
    } else {
      setCaption('good', 'Você acompanha as quatro folhas deslizarem sob a ponte de pedra.');
      finishTimer = window.setTimeout(() => completeGame(false), 1450);
    }
  }

  function preventRiverHoldMenu(e: Event): void {
    e.preventDefault();
  }

  function onRiverPointerDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (disposed || completed || droppedCount >= 4) return;
    const rect = hitLayer.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
    const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H;
    dropLeafAt(sx, sy);
  }

  function onRiverKeyDown(e: KeyboardEvent): void {
    if (disposed || completed || droppedCount >= 4) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      dropLeafAt(260 + Math.random() * 110, 150 + Math.random() * 55);
    }
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  function render(now: number): void {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    ambientTimer += dt;
    if (ambientTimer > 0.75) {
      ambientTimer = 0;
      ripples.push({
        x: 180 + Math.random() * 210,
        y: 128 + Math.random() * 90,
        radius: 1.5,
        maxRadius: 12 + Math.random() * 6,
        alpha: 0.25,
      });
    }

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    // Soft elliptical water ripples
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const r = ripples[i];
      r.radius += 11 * dt;
      r.alpha -= 0.34 * dt;
      if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = `rgba(240, 232, 216, ${r.alpha.toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Drifting autumn leaves moving calmly toward the stone bridge
    for (const leaf of leaves) {
      leaf.x += leaf.vx * dt;
      leaf.y += leaf.vy * dt + Math.sin(now * 0.0025 + leaf.x * 0.05) * 2.2 * dt;
      leaf.angle += leaf.spin * dt;
      leaf.rippleTimer += dt;
      if (leaf.rippleTimer > 0.9) {
        leaf.rippleTimer = 0;
        ripples.push({
          x: leaf.x,
          y: leaf.y + 1,
          radius: 1.5,
          maxRadius: 11,
          alpha: 0.3,
        });
      }

      if (leaf.y < 114) {
        leaf.vx *= 0.96;
        leaf.vy *= 0.96;
      }

      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.angle);
      ctx.fillStyle = leaf.color;
      ctx.strokeStyle = 'rgba(21, 19, 17, 0.75)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(0, -3.5, 4.5, 0);
      ctx.quadraticCurveTo(0, 3.5, -4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    rafId = window.requestAnimationFrame(render);
  }

  hitLayer.addEventListener('contextmenu', preventRiverHoldMenu);
  hitLayer.addEventListener('touchstart', preventRiverHoldMenu, { passive: false });
  hitLayer.addEventListener('pointerdown', onRiverPointerDown);
  hitLayer.addEventListener('keydown', onRiverKeyDown);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    hitLayer.removeEventListener('contextmenu', preventRiverHoldMenu);
    hitLayer.removeEventListener('touchstart', preventRiverHoldMenu);
    hitLayer.removeEventListener('pointerdown', onRiverPointerDown);
    hitLayer.removeEventListener('keydown', onRiverKeyDown);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   PUBLIC ENTRYPOINT
   ============================================================================ */

export function mountMiniGame(
  container: HTMLElement,
  id: MiniGameId,
  gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  ensureStyles();
  switch (id) {
    case 'mg_unpack_boxes':
      return mountUnpackBoxes(container, gender, callbacks);
    case 'mg_make_tea':
      return mountMakeTea(container, gender, callbacks);
    case 'mg_westbridge_map':
      return mountWestbridgeMap(container, gender, callbacks);
    case 'mg_coffee_notes':
      return mountCoffeeNotes(container, gender, callbacks);
    case 'mg_write_erase':
      return mountWriteErase(container, gender, callbacks);
    case 'mg_group_board':
      return mountGroupBoard(container, gender, callbacks);
    case 'mg_river_breath':
      return mountRiverBreath(container, gender, callbacks);
  }
}
