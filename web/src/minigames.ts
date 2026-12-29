import { playEmotionalCatharsis, type MiniGameActionKind } from './audio';
import { clampFrameDt, secureNow } from './security';

export type MiniGameId =
  | 'mg_unpack_boxes'
  | 'mg_make_tea'
  | 'mg_westbridge_map'
  | 'mg_coffee_notes'
  | 'mg_write_erase'
  | 'mg_group_board'
  | 'mg_river_breath'
  | 'clock_0402'
  | 'delete_messages'
  | 'unpack_memories'
  | 'frame_wall';

export interface MiniGameResult {
  id: MiniGameId;
  success: boolean;
  perfect: boolean;
  skipped?: boolean;
  flagToSet?: string;
  summaryText: string;
  completed?: boolean;
  outcome?: 'steady' | 'shaken';
  bonusFlag?: string;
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

    /* ---------- MG 8: CLOCK 04:02 ---------- */

    .mg-clock-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .mg-clock-hold-btn {
      appearance: none;
      flex: 1 1 240px;
      min-height: 52px;
      padding: 12px 20px;
      background: var(--mg-terracotta);
      color: var(--mg-ink);
      border: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      cursor: pointer;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      transition: transform 0.08s ease, background-color 0.12s ease;
    }

    .mg-clock-hold-btn.is-holding {
      background: #e6b865;
      transform: translate(2px, 2px);
      box-shadow: 2px 2px 0 #090807;
    }

    .mg-clock-markers {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .mg-clock-pip {
      width: 34px;
      height: 34px;
      border: 2px solid rgba(240, 232, 216, 0.5);
      background: #100e0c;
      color: #a99e8d;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      font-weight: 800;
      box-shadow: 2px 2px 0 #090807;
    }

    .mg-clock-pip.is-active {
      border-color: #e6b865;
      color: #f6e3ba;
    }

    .mg-clock-pip.is-locked {
      background: var(--mg-sage);
      border-color: var(--mg-parchment);
      color: var(--mg-ink);
    }

    /* ---------- MG 9: DELETE MESSAGES ---------- */

    .mg-phone-stage {
      position: relative;
      z-index: 3;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 10px 14px;
    }

    .mg-phone-screen {
      width: min(94%, 560px);
      height: 100%;
      max-height: 100%;
      background: #12100e;
      border: 2px solid var(--mg-parchment);
      box-shadow: 5px 5px 0 #090807;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
      overflow: hidden;
    }

    .mg-phone-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid rgba(240, 232, 216, 0.24);
      padding-bottom: 6px;
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--mg-parchment);
    }

    .mg-phone-meter-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.76rem;
      color: var(--mg-parchment-dim);
    }

    .mg-phone-meter {
      width: 88px;
      height: 10px;
      background: #1f1b18;
      border: 1px solid rgba(240, 232, 216, 0.45);
      overflow: hidden;
    }

    .mg-phone-meter-fill {
      height: 100%;
      width: 0%;
      background: var(--mg-terracotta);
      transition: width 0.18s ease, background-color 0.18s ease;
    }

    .mg-phone-preview-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      overflow: hidden;
      flex: 1 1 auto;
      justify-content: center;
    }

    .mg-phone-preview-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 5px 8px;
      background: #1c1814;
      border-left: 3px solid rgba(240, 232, 216, 0.35);
      font-size: 0.82rem;
      line-height: 1.25;
      color: var(--mg-parchment);
    }

    .mg-phone-preview-row.is-deleted {
      border-left-color: var(--mg-crimson);
      background: #171211;
      color: #8b7f74;
      text-decoration: line-through;
    }

    .mg-phone-preview-row.is-kept {
      border-left-color: var(--mg-sage);
      background: #19211b;
      color: #dcecdb;
    }

    .mg-phone-preview-tag {
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      flex-shrink: 0;
      color: #b7aa97;
    }

    .mg-msg-deck {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .mg-msg-card {
      background: var(--mg-surface);
      border: 2px solid rgba(240, 232, 216, 0.38);
      box-shadow: 3px 3px 0 #090807;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
    }

    .mg-msg-card.is-deleted {
      border-color: rgba(184, 50, 39, 0.72);
      background: #1a1413;
    }

    .mg-msg-card.is-kept {
      border-color: var(--mg-sage);
      background: #19201b;
    }

    .mg-msg-quote {
      font-size: 0.94rem;
      font-weight: 700;
      line-height: 1.3;
      color: var(--mg-parchment);
    }

    .mg-msg-card.is-deleted .mg-msg-quote {
      color: #8c8075;
      text-decoration: line-through;
    }

    .mg-msg-actions {
      display: flex;
      gap: 8px;
    }

    .mg-msg-btn {
      appearance: none;
      flex: 1 1 0;
      min-height: 44px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 0.84rem;
      font-weight: 800;
      letter-spacing: 0.02em;
      border: 2px solid var(--mg-parchment);
      box-shadow: 2px 2px 0 #090807;
      cursor: pointer;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      transition: transform 0.08s ease, background-color 0.12s ease, opacity 0.12s ease;
    }

    .mg-msg-btn.is-erase {
      background: #2b1a18;
      color: #f4cfc8;
      border-color: var(--mg-crimson);
    }

    .mg-msg-btn.is-erase.is-chosen {
      background: var(--mg-crimson);
      color: var(--mg-parchment);
    }

    .mg-msg-btn.is-keep {
      background: #1e2820;
      color: #dcecdb;
      border-color: var(--mg-sage);
    }

    .mg-msg-btn.is-keep.is-chosen {
      background: var(--mg-sage);
      color: var(--mg-ink);
    }

    .mg-msg-btn:disabled {
      cursor: default;
      opacity: 0.55;
      box-shadow: none;
    }

    /* ---------- MG 10: UNPACK MEMORIES ---------- */

    .mg-memory-note-box {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 12px;
      z-index: 4;
      background: rgba(21, 19, 17, 0.94);
      border: 2px solid var(--mg-parchment);
      border-left: 4px solid #e6b865;
      box-shadow: 4px 4px 0 #090807;
      padding: 9px 12px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      pointer-events: none;
    }

    .mg-memory-note-box.is-hidden {
      display: none;
    }

    .mg-memory-note-title {
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #e6b865;
    }

    .mg-memory-note-copy {
      font-size: 0.9rem;
      line-height: 1.32;
      color: var(--mg-parchment);
    }

    .mg-memory-close-row {
      display: flex;
      justify-content: flex-end;
    }

    .mg-memory-close-btn {
      appearance: none;
      width: 100%;
      min-height: 48px;
      padding: 10px 18px;
      background: var(--mg-sage);
      color: var(--mg-ink);
      border: 2px solid var(--mg-parchment);
      box-shadow: 4px 4px 0 #090807;
      font-family: inherit;
      font-size: 0.98rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      cursor: pointer;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .mg-memory-close-btn:disabled {
      background: #231f1b;
      color: #7d7467;
      border-color: rgba(240, 232, 216, 0.28);
      box-shadow: none;
      cursor: default;
    }

    /* ---------- MG 11: FRAME WALL ---------- */

    .mg-frame-controls {
      display: grid;
      grid-template-columns: 1fr 1fr auto;
      gap: 10px;
      align-items: stretch;
    }

    .mg-frame-tilt-btn {
      appearance: none;
      min-height: 50px;
      padding: 10px 16px;
      background: var(--mg-parchment);
      color: var(--mg-ink);
      border: 2px solid var(--mg-ink);
      box-shadow: 4px 4px 0 #090807;
      font-family: inherit;
      font-size: 1rem;
      font-weight: 800;
      cursor: pointer;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .mg-frame-tilt-btn.is-active {
      background: #f5d8b8;
      border-color: var(--mg-terracotta);
      transform: translate(1px, 1px);
      box-shadow: 2px 2px 0 #090807;
    }

    .mg-frame-leave-btn {
      appearance: none;
      min-height: 50px;
      padding: 10px 16px;
      background: #24201c;
      color: var(--mg-parchment-dim);
      border: 2px solid rgba(240, 232, 216, 0.45);
      box-shadow: 3px 3px 0 #090807;
      font-family: inherit;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }

    .mg-frame-leave-btn:hover {
      border-color: var(--mg-terracotta);
      color: var(--mg-parchment);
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

      .mg-msg-deck {
        grid-template-columns: 1fr;
      }

      .mg-frame-controls {
        grid-template-columns: 1fr 1fr;
      }

      .mg-frame-leave-btn {
        grid-column: 1 / -1;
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
      .mg-root .mg-clock-hold-btn,
      .mg-root .mg-msg-btn,
      .mg-root .mg-memory-close-btn,
      .mg-root .mg-frame-tilt-btn,
      .mg-root .mg-frame-leave-btn,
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
  let lastTime = secureNow();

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

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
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
  let lastTime = secureNow();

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

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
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
  let lastTime = secureNow();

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

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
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
  let lastTime = secureNow();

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

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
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
  let lastTime = secureNow();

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

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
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
   8. CLOCK_0402 — Parar o Relógio das 04:02 (Cap. 8 & Cap. 16)
   ============================================================================ */

function mountClock0402(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Parar o Relógio das 04:02',
    '0 / 3 travas',
    'Segure o botão (ou Espaço) para empurrar o ponteiro além das 04:02 e solte dentro da zona dourada.',
  );

  const { canvas, ctx } = createOverlayCanvas();
  frame.viewport.appendChild(canvas);

  const bgImage = new Image();
  let bgLoaded = false;
  bgImage.onload = () => {
    bgLoaded = true;
  };
  bgImage.src = './art/bg_bedroom_night.png';

  const controlsRow = document.createElement('div');
  controlsRow.className = 'mg-clock-controls';

  const holdBtn = document.createElement('button');
  holdBtn.type = 'button';
  holdBtn.className = 'mg-clock-hold-btn';
  holdBtn.textContent = 'Segurar para firmar o ponteiro';

  const markersRow = document.createElement('div');
  markersRow.className = 'mg-clock-markers';
  const markerPips: HTMLSpanElement[] = [];
  for (let i = 0; i < 3; i += 1) {
    const pip = document.createElement('span');
    pip.className = 'mg-clock-pip';
    pip.textContent = `${i + 1}`;
    markersRow.appendChild(pip);
    markerPips.push(pip);
  }

  controlsRow.append(holdBtn, markersRow);
  frame.root.insertBefore(controlsRow, frame.captionEl);

  const MARKER_ZONES: ReadonlyArray<{ min: number; max: number }> = [
    { min: 0.56, max: 0.78 },
    { min: 0.60, max: 0.78 },
    { min: 0.63, max: 0.78 },
  ];

  let progress = 0.24;
  let held = false;
  let lockedCount = 0;
  let misses = 0;
  let disposed = false;
  let completed = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let lastTime = secureNow();
  let tickTimer = 0;
  let flashAlpha = 0;
  let shakeTimer = 0;
  const particles: FxParticle[] = [];

  function syncPips(): void {
    markerPips.forEach((pip, idx) => {
      pip.classList.toggle('is-locked', idx < lockedCount);
      pip.classList.toggle('is-active', idx === lockedCount && lockedCount < 3);
    });
  }
  syncPips();

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    const outcome: 'steady' | 'shaken' = !skipped && misses <= 1 ? 'steady' : 'shaken';
    const flag = skipped ? undefined : 'mg_clock_0402_passed';
    callbacks.onComplete({
      id: 'clock_0402',
      success: true,
      perfect: !skipped && misses === 0,
      skipped,
      completed: true,
      outcome,
      flagToSet: flag,
      bonusFlag: flag,
      summaryText: skipped
        ? 'Você desviou os olhos do mostrador travado em 04:02 até o zumbido diminuir.'
        : outcome === 'steady'
          ? 'Você firmou os três marcadores sem recuar — o visor saltou de 04:02 para 04:03.'
          : 'Entre a estática e o tremor, você forçou o ponteiro até 04:03.',
    });
  }

  function spawnLockBurst(): void {
    for (let i = 0; i < 16; i += 1) {
      const ang = (Math.PI * 2 * i) / 16;
      const spd = 24 + Math.random() * 44;
      particles.push({
        x: SCENE_W * 0.5,
        y: SCENE_H * 0.47,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        color: i % 2 === 0 ? '#e6b865' : '#7eb089',
        size: 2,
        gravity: 16,
        alpha: 0.9,
      });
    }
  }

  function releaseHold(): void {
    if (!held || disposed || completed || lockedCount >= 3) return;
    held = false;
    holdBtn.classList.remove('is-holding');

    const zone = MARKER_ZONES[lockedCount];
    if (progress >= zone.min && progress <= zone.max) {
      lockedCount += 1;
      flashAlpha = 0.22;
      spawnLockBurst();
      syncPips();
      frame.counterEl.textContent = `${lockedCount} / 3 travas`;
      callbacks.onSuccessSfx();

      if (lockedCount < 3) {
        progress = 0.18;
        setCaption('good', `Marca ${lockedCount} de 3 travada! Segure de novo para vencer o próximo recuo.`);
      } else {
        holdBtn.disabled = true;
        holdBtn.textContent = '04:03 · Tempo retomado';
        playEmotionalCatharsis();
        setCaption('good', 'O último marcador se fecha. O relógio respira e vira para 04:03.');
        finishTimer = window.setTimeout(() => completeGame(false), 1250);
      }
    } else {
      misses += 1;
      shakeTimer = 0.32;
      emitErrorSfx(callbacks);
      setCaption(
        'accent',
        progress < zone.min
          ? 'Soltou cedo demais — o ponteiro voltou para 04:02.'
          : 'Passou da marca dourada — segure firme e solte dentro do arco.',
      );
      progress = Math.min(progress, 0.26);
    }
  }

  function startHold(): void {
    if (disposed || completed || lockedCount >= 3 || held) return;
    held = true;
    holdBtn.classList.add('is-holding');
    callbacks.onClickSfx();
  }

  function preventHoldMenu(e: Event): void {
    e.preventDefault();
  }

  function onBtnPointerDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    startHold();
  }

  function onPointerUp(): void {
    releaseHold();
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code !== 'Space' || e.repeat || disposed || completed) return;
    e.preventDefault();
    startHold();
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.code !== 'Space' || disposed || completed) return;
    e.preventDefault();
    releaseHold();
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
    lastTime = now;
    const t = now / 1000;

    if (lockedCount < 3) {
      if (held) {
        const speed = 0.58 + lockedCount * 0.08;
        progress = Math.min(1, progress + speed * dt);
        tickTimer += dt;
        if (tickTimer >= 0.16) {
          tickTimer = 0;
          callbacks.onClickSfx();
        }
        if (progress >= 0.99) {
          misses += 1;
          shakeTimer = 0.28;
          emitErrorSfx(callbacks);
          progress = 0.15;
          held = false;
          holdBtn.classList.remove('is-holding');
          setCaption('accent', 'O visor escapou pelo tremor! Segure e solte na faixa dourada.');
        }
      } else {
        const backwardPull = 0.28 + lockedCount * 0.05;
        progress = Math.max(0.04, progress - backwardPull * dt);
        tickTimer += dt;
        if (tickTimer >= 0.62) {
          tickTimer = 0;
          emitActionSfx(callbacks, 'paper');
        }
      }
    }

    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 0.9);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    if (bgLoaded && bgImage.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(bgImage, 0, 0, SCENE_W, SCENE_H);
      ctx.restore();
    }

    ctx.fillStyle = lockedCount >= 3 ? 'rgba(18, 16, 14, 0.58)' : 'rgba(10, 9, 12, 0.72)';
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    const tremor = lockedCount >= 3 ? 0 : (shakeTimer > 0 ? 3.5 : held ? 1.1 : 1.7);
    const ox = (Math.random() - 0.5) * tremor;
    const oy = (Math.random() - 0.5) * tremor;

    // Subtle pixel static lines before 04:03
    if (lockedCount < 3) {
      for (let i = 0; i < 12; i += 1) {
        const sy = Math.floor(Math.random() * SCENE_H);
        const sw = 24 + Math.floor(Math.random() * 80);
        const sx = Math.floor(Math.random() * (SCENE_W - sw));
        ctx.fillStyle = 'rgba(240, 232, 216, 0.08)';
        ctx.fillRect(sx, sy, sw, 1);
      }
    }

    const cx = Math.round(SCENE_W * 0.5 + ox);
    const cy = Math.round(SCENE_H * 0.46 + oy);
    const radius = 72;

    // Pixel-styled wooden/brass clock housing
    ctx.fillStyle = '#090807';
    ctx.fillRect(cx - 88, cy - 82, 180, 168);
    ctx.fillStyle = '#2c221b';
    ctx.fillRect(cx - 90, cy - 84, 180, 168);
    ctx.strokeStyle = '#f0e8d8';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 90, cy - 84, 180, 168);

    // Dial face
    ctx.fillStyle = '#14110f';
    ctx.beginPath();
    ctx.arc(cx, cy - 4, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9ceb8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 12 dial tick marks
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + Math.cos(a) * (radius - 9);
      const y1 = cy - 4 + Math.sin(a) * (radius - 9);
      const x2 = cx + Math.cos(a) * (radius - 3);
      const y2 = cy - 4 + Math.sin(a) * (radius - 3);
      ctx.strokeStyle = i % 3 === 0 ? '#f0e8d8' : '#7b7164';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    const startAngle = -Math.PI * 0.85;
    const spanAngle = Math.PI * 1.45;
    const zone = MARKER_ZONES[Math.min(2, lockedCount)];

    // Sweet lock zone arc
    if (lockedCount < 3) {
      const zStart = startAngle + zone.min * spanAngle;
      const zEnd = startAngle + zone.max * spanAngle;
      ctx.strokeStyle = '#e6b865';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, radius - 16, zStart, zEnd);
      ctx.stroke();
    }

    // 3 glowing markers along the outer dial
    for (let i = 0; i < 3; i += 1) {
      const mFrac = 0.65 + i * 0.04;
      const ma = startAngle + mFrac * spanAngle;
      const mx = cx + Math.cos(ma) * (radius - 16);
      const my = cy - 4 + Math.sin(ma) * (radius - 16);
      const isLocked = i < lockedCount;
      ctx.fillStyle = isLocked ? '#7eb089' : i === lockedCount ? '#e6b865' : '#4d443b';
      ctx.fillRect(Math.round(mx - 4), Math.round(my - 4), 8, 8);
    }

    // Minute hand (spins/drifts backwards when released, advances when held)
    const handFrac = lockedCount >= 3 ? 0.72 : progress;
    const handAngle = startAngle + handFrac * spanAngle + (held ? 0 : Math.sin(t * 9) * 0.03);
    ctx.strokeStyle = lockedCount >= 3 ? '#7eb089' : '#cf744e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx + Math.cos(handAngle) * (radius - 20), cy - 4 + Math.sin(handAngle) * (radius - 20));
    ctx.stroke();

    // Hour hand near 4
    const hourAngle = Math.PI * 0.17;
    ctx.strokeStyle = '#f0e8d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx + Math.cos(hourAngle) * 34, cy - 4 + Math.sin(hourAngle) * 34);
    ctx.stroke();

    ctx.fillStyle = '#f0e8d8';
    ctx.fillRect(cx - 3, cy - 7, 6, 6);

    // Digital readout badge inside clock bottom
    ctx.fillStyle = '#090807';
    ctx.fillRect(cx - 34, cy + 44, 68, 22);
    ctx.strokeStyle = lockedCount >= 3 ? '#7eb089' : '#cf744e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 34, cy + 44, 68, 22);
    ctx.fillStyle = lockedCount >= 3 ? '#dcecdb' : '#f0e8d8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const timeLabel = lockedCount >= 3 ? '04:03' : !held && progress < 0.12 ? '04:01' : '04:02';
    ctx.fillText(timeLabel, cx, cy + 55);

    stepParticles(ctx, particles, dt);

    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(230, 184, 101, ${flashAlpha})`;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }

    rafId = window.requestAnimationFrame(render);
  }

  holdBtn.addEventListener('contextmenu', preventHoldMenu);
  holdBtn.addEventListener('touchstart', preventHoldMenu, { passive: false });
  holdBtn.addEventListener('pointerdown', onBtnPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    holdBtn.removeEventListener('contextmenu', preventHoldMenu);
    holdBtn.removeEventListener('touchstart', preventHoldMenu);
    holdBtn.removeEventListener('pointerdown', onBtnPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   9. DELETE_MESSAGES — Apagar Rastros / Segurar a Verdade (Cap. 12 & Cap. 14)
   ============================================================================ */

type MessageDecision = 'pending' | 'deleted' | 'kept';

interface GuiltyMessageDef {
  id: string;
  text: string;
  senderTag: string;
}

const GUILTY_MESSAGES: readonly GuiltyMessageDef[] = [
  { id: 'msg1', text: 'Não conta pra ninguém', senderTag: '00:41 · Leo' },
  { id: 'msg2', text: 'A gente se vê depois da aula?', senderTag: '11:18 · Rascunho' },
  { id: 'msg3', text: 'Desculpa, meu celular acabou a bateria', senderTag: '22:07 · Enviada' },
  { id: 'msg4', text: 'Você não respondeu ontem à noite', senderTag: '07:54 · Não lida' },
];

function mountDeleteMessages(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Apagar Rastros / Segurar a Verdade',
    '0 / 4 decididas',
    'Decida o destino de cada mensagem na tela: apagar o rastro ou deixá-la visível para encarar.',
  );

  const bgImg = document.createElement('img');
  bgImg.className = 'mg-bg-img mg-bedroom-night-bg';
  bgImg.src = './art/bg_bedroom_night.png';
  bgImg.alt = 'Quarto à noite';

  const tint = document.createElement('div');
  tint.className = 'mg-bedroom-night-tint';

  const stage = document.createElement('div');
  stage.className = 'mg-phone-stage';

  const phoneScreen = document.createElement('div');
  phoneScreen.className = 'mg-phone-screen';

  const phoneTop = document.createElement('div');
  phoneTop.className = 'mg-phone-topbar';
  const contactTitle = document.createElement('span');
  contactTitle.textContent = 'Registro de Mensagens';

  const meterWrap = document.createElement('div');
  meterWrap.className = 'mg-phone-meter-wrap';
  const meterLabel = document.createElement('span');
  meterLabel.textContent = 'Sigilo: 0%';
  const meterTrack = document.createElement('div');
  meterTrack.className = 'mg-phone-meter';
  const meterFill = document.createElement('div');
  meterFill.className = 'mg-phone-meter-fill';
  meterTrack.appendChild(meterFill);
  meterWrap.append(meterLabel, meterTrack);
  phoneTop.append(contactTitle, meterWrap);

  const previewList = document.createElement('div');
  previewList.className = 'mg-phone-preview-list';

  phoneScreen.append(phoneTop, previewList);
  stage.appendChild(phoneScreen);
  frame.viewport.append(bgImg, tint, stage);

  const deck = document.createElement('div');
  deck.className = 'mg-msg-deck';
  frame.root.insertBefore(deck, frame.captionEl);

  const decisions = new Map<string, MessageDecision>();
  const previewRows = new Map<string, { row: HTMLElement; tag: HTMLElement }>();
  const cardRefs = new Map<
    string,
    { card: HTMLElement; eraseBtn: HTMLButtonElement; keepBtn: HTMLButtonElement }
  >();

  let disposed = false;
  let completed = false;
  let finishTimer: number | null = null;

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function countStats(): { decided: number; deletedCount: number } {
    let decided = 0;
    let deletedCount = 0;
    for (const d of decisions.values()) {
      if (d !== 'pending') decided += 1;
      if (d === 'deleted') deletedCount += 1;
    }
    return { decided, deletedCount };
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    const { deletedCount } = countStats();
    const flag = skipped
      ? undefined
      : deletedCount >= 2
        ? 'mg_apagou_rastros'
        : 'mg_deixou_verdade';
    callbacks.onComplete({
      id: 'delete_messages',
      success: true,
      perfect: !skipped,
      skipped,
      completed: true,
      flagToSet: flag,
      bonusFlag: flag,
      summaryText: skipped
        ? 'Você travou a tela antes de mexer no histórico de mensagens.'
        : deletedCount >= 2
          ? `Você apagou ${deletedCount} de 4 mensagens, escondendo os rastros sob a luz fria da tela.`
          : 'Você deixou a maior parte das mensagens visíveis para não fugir do que ficou escrito.',
    });
  }

  function syncUi(): void {
    const { decided, deletedCount } = countStats();
    const secrecyPct = Math.round((deletedCount / GUILTY_MESSAGES.length) * 100);
    meterLabel.textContent = `Sigilo: ${secrecyPct}%`;
    meterFill.style.width = `${secrecyPct}%`;
    meterFill.style.backgroundColor = deletedCount >= 2 ? '#b83227' : '#7eb089';
    frame.counterEl.textContent = `${decided} / ${GUILTY_MESSAGES.length} decididas`;

    for (const msg of GUILTY_MESSAGES) {
      const status = decisions.get(msg.id) ?? 'pending';
      const prev = previewRows.get(msg.id);
      if (prev) {
        prev.row.classList.toggle('is-deleted', status === 'deleted');
        prev.row.classList.toggle('is-kept', status === 'kept');
        prev.tag.textContent =
          status === 'deleted' ? 'Apagada' : status === 'kept' ? 'Visível' : msg.senderTag;
      }
      const ref = cardRefs.get(msg.id);
      if (ref) {
        ref.card.classList.toggle('is-deleted', status === 'deleted');
        ref.card.classList.toggle('is-kept', status === 'kept');
        ref.eraseBtn.classList.toggle('is-chosen', status === 'deleted');
        ref.keepBtn.classList.toggle('is-chosen', status === 'kept');
        ref.eraseBtn.disabled = decided >= GUILTY_MESSAGES.length;
        ref.keepBtn.disabled = decided >= GUILTY_MESSAGES.length;
      }
    }
  }

  function decideMessage(id: string, choice: 'deleted' | 'kept'): void {
    if (disposed || completed) return;
    decisions.set(id, choice);
    if (choice === 'deleted') {
      emitActionSfx(callbacks, 'erase');
    } else {
      emitActionSfx(callbacks, 'pin');
      callbacks.onSuccessSfx();
    }
    syncUi();

    const { decided, deletedCount } = countStats();
    if (decided < GUILTY_MESSAGES.length) {
      setCaption(
        choice === 'deleted' ? 'accent' : 'good',
        choice === 'deleted'
          ? 'Mensagem removida do histórico. Sigilo subiu.'
          : 'Mensagem mantida à vista — você decidiu encarar o texto.',
      );
    } else {
      const erasedEnding = deletedCount >= 2;
      setCaption(
        erasedEnding ? 'accent' : 'good',
        erasedEnding
          ? 'Histórico limpo. O silêncio pesa mais leve no bolso, por enquanto.'
          : 'Você guardou o aparelho com as mensagens intactas.',
      );
      if (!erasedEnding) playEmotionalCatharsis();
      finishTimer = window.setTimeout(() => completeGame(false), 950);
    }
  }

  const blockContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  for (const msg of GUILTY_MESSAGES) {
    decisions.set(msg.id, 'pending');

    const prevRow = document.createElement('div');
    prevRow.className = 'mg-phone-preview-row';
    const prevQuote = document.createElement('span');
    prevQuote.textContent = `"${msg.text}"`;
    const prevTag = document.createElement('span');
    prevTag.className = 'mg-phone-preview-tag';
    prevTag.textContent = msg.senderTag;
    prevRow.append(prevQuote, prevTag);
    previewList.appendChild(prevRow);
    previewRows.set(msg.id, { row: prevRow, tag: prevTag });

    const card = document.createElement('div');
    card.className = 'mg-msg-card';

    const quote = document.createElement('div');
    quote.className = 'mg-msg-quote';
    quote.textContent = `"${msg.text}"`;

    const actions = document.createElement('div');
    actions.className = 'mg-msg-actions';

    const eraseBtn = document.createElement('button');
    eraseBtn.type = 'button';
    eraseBtn.className = 'mg-msg-btn is-erase';
    eraseBtn.textContent = 'Apagar';
    eraseBtn.addEventListener('contextmenu', blockContextMenu);
    eraseBtn.addEventListener('click', () => decideMessage(msg.id, 'deleted'));

    const keepBtn = document.createElement('button');
    keepBtn.type = 'button';
    keepBtn.className = 'mg-msg-btn is-keep';
    keepBtn.textContent = 'Deixar visível (Encarar)';
    keepBtn.addEventListener('contextmenu', blockContextMenu);
    keepBtn.addEventListener('click', () => decideMessage(msg.id, 'kept'));

    actions.append(eraseBtn, keepBtn);
    card.append(quote, actions);
    deck.appendChild(card);
    cardRefs.set(msg.id, { card, eraseBtn, keepBtn });
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }

  frame.skipBtn.addEventListener('click', onSkip);
  syncUi();

  container.innerHTML = '';
  container.appendChild(frame.root);

  return () => {
    disposed = true;
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    frame.skipBtn.removeEventListener('click', onSkip);
    container.innerHTML = '';
  };
}

/* ============================================================================
   10. UNPACK_MEMORIES — Caixa da Cidade Antiga (Cap. 17)
   ============================================================================ */

interface KeepsakeMemoryDef {
  id: 'ticket' | 'mug' | 'photo' | 'headphones';
  label: string;
  note: string;
  actionKind: MiniGameActionKind;
  color: string;
  tableX: number;
  tableY: number;
}

const KEEPSAKE_MEMORIES: readonly KeepsakeMemoryDef[] = [
  {
    id: 'ticket',
    label: 'Bilhete de Trem (04:02)',
    note: 'Bilhete de Trem (04:02) — Leo dobrou o canhoto na plataforma vazia e prometeu que você não ia desaparecer naquela viagem.',
    actionKind: 'paper',
    color: '#d9ceb8',
    tableX: 252,
    tableY: 112,
  },
  {
    id: 'mug',
    label: 'Caneca Azul Lascada',
    note: 'Caneca Azul Lascada — Sua mãe tomava chá frio às duas da manhã escondendo as contas vencidas para ninguém acordar preocupado.',
    actionKind: 'ceramic',
    color: '#5a87a6',
    tableX: 306,
    tableY: 108,
  },
  {
    id: 'photo',
    label: 'Foto Desbotada da Rua Antiga',
    note: 'Foto Desbotada da Rua Antiga — Seu pai ainda guarda a chave da oficina antiga no bolso, com saudade do cheiro de madeira serrada.',
    actionKind: 'paper',
    color: '#cf744e',
    tableX: 358,
    tableY: 114,
  },
  {
    id: 'headphones',
    label: 'Fones Antigos com Fita',
    note: 'Fones Antigos com Fita — Sua irmã gravou uma última playlist inteira antes de se despedir da melhor amiga no portão.',
    actionKind: 'cardboard',
    color: '#7eb089',
    tableX: 314,
    tableY: 138,
  },
];

function mountUnpackMemories(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Caixa da Cidade Antiga',
    '0 / 4 lembranças',
    'Clique em cada lembrança dentro da caixa para colocá-la sobre a mesa e ler o que ficou guardado.',
  );

  const { canvas, ctx } = createOverlayCanvas();
  frame.viewport.appendChild(canvas);

  const bgImage = new Image();
  let bgLoaded = false;
  bgImage.onload = () => {
    bgLoaded = true;
  };
  bgImage.src = './art/bg_living_room_settled.png';

  const noteBox = document.createElement('div');
  noteBox.className = 'mg-memory-note-box is-hidden';
  const noteTitle = document.createElement('div');
  noteTitle.className = 'mg-memory-note-title';
  const noteCopy = document.createElement('div');
  noteCopy.className = 'mg-memory-note-copy';
  noteBox.append(noteTitle, noteCopy);
  frame.viewport.appendChild(noteBox);

  const tray = document.createElement('div');
  tray.className = 'mg-tray';
  frame.root.insertBefore(tray, frame.captionEl);

  const closeRow = document.createElement('div');
  closeRow.className = 'mg-memory-close-row';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'mg-memory-close-btn';
  closeBtn.textContent = 'Fechar a caixa com calma (0 / 4)';
  closeBtn.disabled = true;
  closeRow.appendChild(closeBtn);
  frame.root.insertBefore(closeRow, frame.captionEl);

  interface AnimItem {
    def: KeepsakeMemoryDef;
    t: number;
  }

  const unpacked = new Set<KeepsakeMemoryDef['id']>();
  const animItems: AnimItem[] = [];
  const itemButtons = new Map<KeepsakeMemoryDef['id'], HTMLButtonElement>();
  const particles: FxParticle[] = [];

  let boxClosed = false;
  let disposed = false;
  let completed = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let lastTime = secureNow();

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function completeGame(skipped: boolean): void {
    if (disposed || completed) return;
    completed = true;
    const flag = skipped ? undefined : 'mg_caixa_desempacotada';
    callbacks.onComplete({
      id: 'unpack_memories',
      success: true,
      perfect: !skipped,
      skipped,
      completed: true,
      flagToSet: flag,
      bonusFlag: flag,
      summaryText: skipped
        ? 'Você deixou a caixa da cidade antiga fechada perto da parede por enquanto.'
        : 'Você tirou cada lembrança da caixa, leu o que pesava em silêncio e fechou as abas de papelão com calma.',
    });
  }

  function spawnWarmChimeSparks(x: number, y: number): void {
    for (let i = 0; i < 14; i += 1) {
      const ang = (Math.PI * 2 * i) / 14;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * (16 + Math.random() * 24),
        vy: Math.sin(ang) * (16 + Math.random() * 24) - 10,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.4,
        color: i % 2 === 0 ? '#e6b865' : '#f0e8d8',
        size: 2,
        gravity: 20,
        alpha: 0.9,
      });
    }
  }

  function unpackItem(def: KeepsakeMemoryDef): void {
    if (disposed || completed || unpacked.has(def.id)) return;
    unpacked.add(def.id);
    animItems.push({ def, t: 0 });
    emitActionSfx(callbacks, def.actionKind);
    callbacks.onSuccessSfx();
    spawnWarmChimeSparks(def.tableX, def.tableY);

    const btn = itemButtons.get(def.id);
    if (btn) {
      btn.classList.add('is-placed');
      btn.disabled = true;
    }

    noteBox.classList.remove('is-hidden');
    noteTitle.textContent = def.label;
    noteCopy.textContent = def.note;

    frame.counterEl.textContent = `${unpacked.size} / 4 lembranças`;

    if (unpacked.size < KEEPSAKE_MEMORIES.length) {
      closeBtn.textContent = `Fechar a caixa com calma (${unpacked.size} / 4)`;
      setCaption('', def.note);
    } else {
      closeBtn.disabled = false;
      closeBtn.textContent = 'Fechar a caixa com calma';
      setCaption('good', 'Todas as lembranças estão sobre a mesa. Feche a caixa quando estiver pronto.');
    }
  }

  function onCloseBox(): void {
    if (disposed || completed || unpacked.size < KEEPSAKE_MEMORIES.length || boxClosed) return;
    boxClosed = true;
    closeBtn.disabled = true;
    emitActionSfx(callbacks, 'cardboard');
    playEmotionalCatharsis();
    setCaption('good', 'As abas de papelão se fecham devagar. Nada se perdeu — apenas ganhou lugar.');
    finishTimer = window.setTimeout(() => completeGame(false), 1100);
  }

  const blockContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  for (const def of KEEPSAKE_MEMORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-item-card';
    btn.textContent = def.label;
    btn.addEventListener('contextmenu', blockContextMenu);
    btn.addEventListener('click', () => unpackItem(def));
    tray.appendChild(btn);
    itemButtons.set(def.id, btn);
  }

  closeBtn.addEventListener('contextmenu', blockContextMenu);
  closeBtn.addEventListener('click', onCloseBox);

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame(true);
  }
  frame.skipBtn.addEventListener('click', onSkip);

  function drawKeepsakeSprite(id: KeepsakeMemoryDef['id'], x: number, y: number): void {
    const px = Math.round(x);
    const py = Math.round(y);
    ctx.save();
    if (id === 'ticket') {
      ctx.fillStyle = '#090807';
      ctx.fillRect(px - 11, py - 6, 22, 12);
      ctx.fillStyle = '#f0e8d8';
      ctx.fillRect(px - 10, py - 5, 20, 10);
      ctx.fillStyle = '#cf744e';
      ctx.fillRect(px - 8, py - 2, 10, 2);
      ctx.fillStyle = '#1d1a16';
      ctx.fillRect(px - 8, py + 1, 14, 1);
    } else if (id === 'mug') {
      ctx.fillStyle = '#090807';
      ctx.fillRect(px - 8, py - 9, 17, 16);
      ctx.fillStyle = '#5a87a6';
      ctx.fillRect(px - 7, py - 8, 12, 14);
      ctx.fillStyle = '#d9ceb8';
      ctx.fillRect(px + 2, py - 7, 3, 4); // chip
      ctx.fillStyle = '#5a87a6';
      ctx.fillRect(px + 5, py - 5, 3, 8);
    } else if (id === 'photo') {
      ctx.fillStyle = '#090807';
      ctx.fillRect(px - 11, py - 9, 22, 18);
      ctx.fillStyle = '#f0e8d8';
      ctx.fillRect(px - 10, py - 8, 20, 16);
      ctx.fillStyle = '#a8674b';
      ctx.fillRect(px - 8, py - 6, 16, 10);
      ctx.fillStyle = '#e6b865';
      ctx.fillRect(px - 6, py - 3, 6, 5);
    } else {
      ctx.fillStyle = '#090807';
      ctx.fillRect(px - 10, py - 9, 20, 18);
      ctx.fillStyle = '#7eb089';
      ctx.fillRect(px - 7, py - 8, 14, 3);
      ctx.fillRect(px - 9, py - 5, 4, 10);
      ctx.fillRect(px + 5, py - 5, 4, 10);
      ctx.fillStyle = '#f0e8d8';
      ctx.fillRect(px - 9, py, 4, 2); // tape
    }
    ctx.restore();
  }

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
    lastTime = now;

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    if (bgLoaded && bgImage.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.drawImage(bgImage, 0, 0, SCENE_W, SCENE_H);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(16, 14, 12, 0.45)';
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    // Wooden table surface
    ctx.fillStyle = '#3b2b21';
    ctx.fillRect(24, 92, SCENE_W - 48, 86);
    ctx.fillStyle = '#4e392b';
    ctx.fillRect(24, 92, SCENE_W - 48, 6);
    ctx.strokeStyle = '#151311';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 92, SCENE_W - 48, 86);

    // Cardboard memory box on the left
    const bx = 56;
    const by = 84;
    ctx.fillStyle = '#8b6848';
    ctx.fillRect(bx, by, 96, 62);
    ctx.strokeStyle = '#151311';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 96, 62);

    if (boxClosed) {
      ctx.fillStyle = '#a37b56';
      ctx.fillRect(bx - 2, by - 4, 100, 12);
      ctx.strokeRect(bx - 2, by - 4, 100, 12);
    } else {
      ctx.fillStyle = '#5a422d';
      ctx.fillRect(bx + 4, by + 4, 88, 18);
      ctx.fillStyle = '#a37b56';
      ctx.fillRect(bx - 10, by - 8, 52, 12);
      ctx.fillRect(bx + 54, by - 8, 52, 12);
    }

    // Label on box
    ctx.fillStyle = '#f0e8d8';
    ctx.fillRect(bx + 18, by + 28, 60, 18);
    ctx.fillStyle = '#151311';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CIDADE ANTIGA', bx + 48, by + 37);

    // Animate unpacked items hopping from box onto the table
    for (const item of animItems) {
      item.t = Math.min(1, item.t + dt * 2.4);
      const ease = 1 - Math.pow(1 - item.t, 3);
      const sx = bx + 48;
      const sy = by + 10;
      const curX = sx + (item.def.tableX - sx) * ease;
      const arc = Math.sin(item.t * Math.PI) * 28;
      const curY = sy + (item.def.tableY - sy) * ease - arc;
      drawKeepsakeSprite(item.def.id, curX, curY);
    }

    stepParticles(ctx, particles, dt);
    rafId = window.requestAnimationFrame(render);
  }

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
   11. FRAME_WALL — Endireitar o Quadro na Parede (Cap. 23)
   ============================================================================ */

function mountFrameWall(
  container: HTMLElement,
  _gender: 'fem' | 'masc',
  callbacks: MiniGameCallbacks,
): () => void {
  const frame = buildFrame(
    'Endireitar o Quadro na Parede',
    '0.0s / 3.0s',
    'Use ← / → (ou A / D) para segurar o quadro firme na faixa verde do nível por 3 segundos.',
  );

  const { canvas, ctx } = createOverlayCanvas();
  frame.viewport.appendChild(canvas);

  const bgImage = new Image();
  let bgLoaded = false;
  bgImage.onload = () => {
    bgLoaded = true;
  };
  bgImage.src = './art/bg_living_room_settled.png';

  const controlsRow = document.createElement('div');
  controlsRow.className = 'mg-frame-controls';

  const leftBtn = document.createElement('button');
  leftBtn.type = 'button';
  leftBtn.className = 'mg-frame-tilt-btn';
  leftBtn.textContent = '← Inclinar Esq.';

  const rightBtn = document.createElement('button');
  rightBtn.type = 'button';
  rightBtn.className = 'mg-frame-tilt-btn';
  rightBtn.textContent = 'Inclinar Dir. →';

  const leaveBtn = document.createElement('button');
  leaveBtn.type = 'button';
  leaveBtn.className = 'mg-frame-leave-btn';
  leaveBtn.textContent = 'Deixar como está';

  controlsRow.append(leftBtn, rightBtn, leaveBtn);
  frame.root.insertBefore(controlsRow, frame.captionEl);

  let angleDeg = -9.5;
  let holdDir = 0; // -1 left, 0 none, 1 right
  let steadyTime = 0;
  let lastBeepSec = 0;
  let nudgeSfxTimer = 0;
  let tremorPhase = 0.7;
  let disposed = false;
  let completed = false;
  let alignedDone = false;
  let rafId = 0;
  let finishTimer: number | null = null;
  let lastTime = secureNow();
  const particles: FxParticle[] = [];

  const LEVEL_THRESHOLD = 2.4;
  const TARGET_SECONDS = 3.0;

  function setCaption(tone: '' | 'accent' | 'good', text: string): void {
    frame.captionEl.dataset.tone = tone;
    frame.captionEl.textContent = text;
  }

  function completeGame(choice: 'aligned' | 'crooked' | 'skipped'): void {
    if (disposed || completed) return;
    completed = true;
    const flag =
      choice === 'skipped'
        ? undefined
        : choice === 'aligned'
          ? 'mg_quadro_alinhado'
          : 'mg_quadro_torto';
    callbacks.onComplete({
      id: 'frame_wall',
      success: true,
      perfect: choice === 'aligned',
      skipped: choice === 'skipped',
      completed: true,
      flagToSet: flag,
      bonusFlag: flag,
      summaryText:
        choice === 'skipped'
          ? 'Você passou direto pelo quadro inclinado na parede da sala.'
          : choice === 'aligned'
            ? 'O nível parou no centro dourado — o quadro enfim descansa alinhado na parede.'
            : 'Você decidiu deixar o quadro levemente torto, como sinal de que a casa ainda é viva.',
    });
  }

  function spawnAlignSparks(): void {
    for (let i = 0; i < 18; i += 1) {
      particles.push({
        x: SCENE_W * 0.5 + (Math.random() - 0.5) * 90,
        y: 96 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 32,
        vy: -14 - Math.random() * 26,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.4,
        color: i % 2 === 0 ? '#7eb089' : '#e6b865',
        size: 2,
        gravity: 14,
        alpha: 0.9,
      });
    }
  }

  function setHoldDir(dir: number): void {
    if (disposed || completed || alignedDone) return;
    holdDir = dir;
    leftBtn.classList.toggle('is-active', dir === -1);
    rightBtn.classList.toggle('is-active', dir === 1);
    if (dir !== 0) callbacks.onClickSfx();
  }

  const preventHoldMenu = (e: Event): void => {
    e.preventDefault();
  };

  function onLeftDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    setHoldDir(-1);
  }

  function onRightDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    setHoldDir(1);
  }

  function onPointerRelease(): void {
    if (holdDir !== 0) setHoldDir(0);
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (disposed || completed || alignedDone) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      if (holdDir !== -1) setHoldDir(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      if (holdDir !== 1) setHoldDir(1);
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      if (holdDir === -1) setHoldDir(0);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      if (holdDir === 1) setHoldDir(0);
    }
  }

  function onLeaveCrooked(): void {
    if (disposed || completed || alignedDone) return;
    callbacks.onClickSfx();
    completeGame('crooked');
  }

  function onSkip(): void {
    if (disposed || completed) return;
    callbacks.onClickSfx();
    completeGame('skipped');
  }

  function render(): void {
    if (disposed) return;
    const now = secureNow();
    const dt = Math.max(0.001, clampFrameDt((now - lastTime) / 1000, 0.05));
    lastTime = now;

    if (!alignedDone && !completed) {
      tremorPhase += dt;
      const tremorForce = Math.sin(tremorPhase * 2.1) * 4.4 + Math.cos(tremorPhase * 4.3) * 2.1;
      const userForce = holdDir * 17.5;
      angleDeg = Math.max(-18, Math.min(18, angleDeg + (userForce + tremorForce) * dt));

      if (holdDir !== 0) {
        nudgeSfxTimer += dt;
        if (nudgeSfxTimer >= 0.24) {
          nudgeSfxTimer = 0;
          emitActionSfx(callbacks, 'cardboard');
        }
      }

      const inZone = Math.abs(angleDeg) <= LEVEL_THRESHOLD;
      if (inZone) {
        steadyTime = Math.min(TARGET_SECONDS, steadyTime + dt);
        const secStep = Math.floor(steadyTime);
        if (secStep > lastBeepSec && secStep < 3) {
          lastBeepSec = secStep;
          callbacks.onSuccessSfx();
        }
        frame.counterEl.textContent = `${steadyTime.toFixed(1)}s / 3.0s`;
        if (steadyTime >= TARGET_SECONDS) {
          alignedDone = true;
          angleDeg = 0;
          holdDir = 0;
          leftBtn.disabled = true;
          rightBtn.disabled = true;
          leaveBtn.disabled = true;
          leftBtn.classList.remove('is-active');
          rightBtn.classList.remove('is-active');
          spawnAlignSparks();
          callbacks.onSuccessSfx();
          playEmotionalCatharsis();
          setCaption('good', 'Quadro alinhado no prumo! A parede enfim parece firme.');
          finishTimer = window.setTimeout(() => completeGame('aligned'), 1150);
        }
      } else {
        steadyTime = Math.max(0, steadyTime - dt * 0.65);
        lastBeepSec = Math.floor(steadyTime);
        frame.counterEl.textContent = `${steadyTime.toFixed(1)}s / 3.0s`;
      }
    }

    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    if (bgLoaded && bgImage.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.drawImage(bgImage, 0, 0, SCENE_W, SCENE_H);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(18, 15, 13, 0.58)';
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    // Wall backdrop panel
    ctx.fillStyle = '#2d2620';
    ctx.fillRect(92, 16, SCENE_W - 184, 152);
    ctx.strokeStyle = '#151311';
    ctx.lineWidth = 2;
    ctx.strokeRect(92, 16, SCENE_W - 184, 152);

    // Brass nail at pivot
    const pivotX = SCENE_W * 0.5;
    const pivotY = 44;
    ctx.fillStyle = '#e6b865';
    ctx.fillRect(pivotX - 2, pivotY - 2, 4, 4);

    // Crooked wooden picture frame hanging from nail
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate((angleDeg * Math.PI) / 180);

    // Hanging wire
    ctx.strokeStyle = '#b9ad99';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-28, 18);
    ctx.moveTo(0, 0);
    ctx.lineTo(28, 18);
    ctx.stroke();

    // Wooden frame border
    ctx.fillStyle = '#090807';
    ctx.fillRect(-54, 18, 112, 82);
    ctx.fillStyle = '#734b30';
    ctx.fillRect(-56, 16, 112, 82);
    ctx.strokeStyle = '#151311';
    ctx.lineWidth = 2;
    ctx.strokeRect(-56, 16, 112, 82);

    // Inner mat & warm autumn street art
    ctx.fillStyle = '#f0e8d8';
    ctx.fillRect(-46, 26, 92, 62);
    ctx.fillStyle = '#3a4a58';
    ctx.fillRect(-40, 32, 80, 32);
    ctx.fillStyle = '#cf744e';
    ctx.fillRect(-40, 62, 80, 20);
    ctx.fillStyle = '#e6b865';
    ctx.fillRect(-16, 42, 16, 20);
    ctx.restore();

    // Horizontal spirit-level bar at bottom
    const barW = 240;
    const barH = 24;
    const barX = (SCENE_W - barW) * 0.5;
    const barY = 186;
    const inZone = Math.abs(angleDeg) <= LEVEL_THRESHOLD;

    ctx.fillStyle = '#100e0c';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = '#f0e8d8';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);

    // Green/gold center target zone
    const zoneW = (LEVEL_THRESHOLD / 18) * barW;
    ctx.fillStyle = inZone ? 'rgba(126, 176, 137, 0.45)' : 'rgba(230, 184, 101, 0.25)';
    ctx.fillRect(SCENE_W * 0.5 - zoneW * 0.5, barY + 2, zoneW, barH - 4);
    ctx.strokeStyle = inZone ? '#7eb089' : '#e6b865';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(SCENE_W * 0.5 - zoneW * 0.5, barY + 2, zoneW, barH - 4);

    // Spirit bubble indicator
    const norm = Math.max(-1, Math.min(1, angleDeg / 18));
    const bubbleX = SCENE_W * 0.5 + norm * (barW * 0.44);
    ctx.fillStyle = inZone ? '#7eb089' : '#cf744e';
    ctx.fillRect(Math.round(bubbleX - 7), barY + 4, 14, barH - 8);

    // Stabilization progress strip above spirit level
    const fillRatio = steadyTime / TARGET_SECONDS;
    ctx.fillStyle = '#24201c';
    ctx.fillRect(barX, barY - 10, barW, 5);
    ctx.fillStyle = alignedDone ? '#7eb089' : '#e6b865';
    ctx.fillRect(barX, barY - 10, Math.round(barW * fillRatio), 5);

    stepParticles(ctx, particles, dt);
    rafId = window.requestAnimationFrame(render);
  }

  leftBtn.addEventListener('contextmenu', preventHoldMenu);
  leftBtn.addEventListener('touchstart', preventHoldMenu, { passive: false });
  leftBtn.addEventListener('pointerdown', onLeftDown);

  rightBtn.addEventListener('contextmenu', preventHoldMenu);
  rightBtn.addEventListener('touchstart', preventHoldMenu, { passive: false });
  rightBtn.addEventListener('pointerdown', onRightDown);

  leaveBtn.addEventListener('contextmenu', preventHoldMenu);
  leaveBtn.addEventListener('click', onLeaveCrooked);

  window.addEventListener('pointerup', onPointerRelease);
  window.addEventListener('pointercancel', onPointerRelease);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  frame.skipBtn.addEventListener('click', onSkip);

  container.innerHTML = '';
  container.appendChild(frame.root);
  rafId = window.requestAnimationFrame(render);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    if (finishTimer !== null) window.clearTimeout(finishTimer);
    leftBtn.removeEventListener('contextmenu', preventHoldMenu);
    leftBtn.removeEventListener('touchstart', preventHoldMenu);
    leftBtn.removeEventListener('pointerdown', onLeftDown);
    rightBtn.removeEventListener('contextmenu', preventHoldMenu);
    rightBtn.removeEventListener('touchstart', preventHoldMenu);
    rightBtn.removeEventListener('pointerdown', onRightDown);
    leaveBtn.removeEventListener('contextmenu', preventHoldMenu);
    leaveBtn.removeEventListener('click', onLeaveCrooked);
    window.removeEventListener('pointerup', onPointerRelease);
    window.removeEventListener('pointercancel', onPointerRelease);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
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
    case 'clock_0402':
      return mountClock0402(container, gender, callbacks);
    case 'delete_messages':
      return mountDeleteMessages(container, gender, callbacks);
    case 'unpack_memories':
      return mountUnpackMemories(container, gender, callbacks);
    case 'frame_wall':
      return mountFrameWall(container, gender, callbacks);
  }
}
