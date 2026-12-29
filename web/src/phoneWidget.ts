import type { AudioBusName, AudioEngine, MusicPreset } from './audio';
import { getCharacterEra, getEraLabel, resolveCharacterSprite } from './characterEvolution';
import {
  getNotebookEntries,
  getPhoneThreads,
  hasAuraRasuras,
  type NotebookEntry,
  type NotebookSection,
  type PhoneThread,
} from './pocketSystems';
import { resolveAct4Partner } from './story/act4';
import { resolveSecondaryPartner } from './story/act9_10';
import type { CharacterId, GameState, RomancePartnerId, StoryNode } from './types';

export type PhoneAppId =
  | 'home'
  | 'messages'
  | 'notes'
  | 'audio'
  | 'gallery'
  | 'map'
  | 'contacts'
  | 'recorder'
  | 'clock'
  | 'weather';

export interface PhoneWidgetOptions {
  audio: AudioEngine;
  onOpenChange: (isOpen: boolean) => void;
  onClickSfx: () => void;
  onMarkMessagesRead: (ids: string[]) => void;
  onOpenGalleryFull?: () => void;
}

type GalleryTab = 'camera' | 'art';
type MoodOption = 'calmo' | 'cansado' | 'inquieto' | 'deslocado';

interface CameraPhotoItem {
  id: string;
  title: string;
  caption: string;
  src: string;
  pos: string;
  scale: string;
  blurredMemory?: boolean;
}

interface RecorderClip {
  id: string;
  filename: string;
  durationLabel: string;
  subtitle: string;
  badgeLabel?: string;
  minAct: 1 | 2 | 3 | 5 | 7 | 8 | 14 | 19;
  isDread?: boolean;
  dreadIntensity?: number;
  glitchOnPlay?: boolean;
  lines: string[];
}

interface ContactDefinition {
  id: Exclude<CharacterId, 'narrator' | 'aura'>;
  name: string;
  src: string;
  canPing: boolean;
  minAct: 1 | 2 | 3 | 9;
  yearLabel: string;
  fallbackMemory: string;
}

interface ActFlags {
  isAct2: boolean;
  isAct3: boolean;
  isAct4: boolean;
  isAct5: boolean;
  isAct6: boolean;
  isAct7: boolean;
  isCap8Plus: boolean;
  isCap9Plus: boolean;
  isCap11Plus: boolean;
  isCap14Plus: boolean;
  isCap19Plus: boolean;
  isCap21Plus: boolean;
}

const PHONE_STYLE_ID = 'phone-widget-styles';

function ensurePhoneWidgetStyles(): void {
  if (document.getElementById(PHONE_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = PHONE_STYLE_ID;
  style.textContent = `
    .phone-dock-layer {
      position: absolute;
      inset: 0;
      z-index: 18;
      pointer-events: none;
      overflow: hidden;
    }

    .phone-chassis {
      position: absolute;
      right: 22px;
      bottom: 0;
      width: 228px;
      height: 54px;
      padding: 6px 6px 0;
      background: #2a312b;
      border: 2px solid #0e100e;
      border-bottom: none;
      border-radius: 16px 16px 0 0;
      box-shadow: 6px 6px 0 rgba(8, 7, 6, 0.68);
      pointer-events: auto;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      user-select: none;
      transition:
        width 0.3s cubic-bezier(0.22, 1, 0.36, 1),
        height 0.3s cubic-bezier(0.22, 1, 0.36, 1),
        bottom 0.3s cubic-bezier(0.22, 1, 0.36, 1),
        padding 0.3s cubic-bezier(0.22, 1, 0.36, 1),
        border-radius 0.3s cubic-bezier(0.22, 1, 0.36, 1),
        transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.22s ease;
    }

    .phone-chassis *,
    .phone-chassis *::before,
    .phone-chassis *::after {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    .phone-chassis button {
      touch-action: manipulation;
    }

    .phone-chassis:not(.is-open):hover {
      transform: translateY(-8px);
    }

    .phone-chassis.is-open {
      right: 22px;
      bottom: 18px;
      width: clamp(316px, 24vw, 356px);
      height: min(630px, calc(100dvh - 88px));
      padding: 7px;
      border-bottom: 2px solid #0e100e;
      border-radius: 22px;
      cursor: default;
      transform: translateY(0);
    }

    .phone-chassis.is-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(32px);
    }

    .phone-chassis.is-open.is-hidden {
      transform: translateY(32px);
    }

    /* Physical side ridges on right protective case */
    .phone-side-btn {
      position: absolute;
      right: -5px;
      width: 4px;
      background: #2a312b;
      border: 1.5px solid #0e100e;
      border-left: none;
      border-radius: 0 3px 3px 0;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }

    .phone-chassis.is-open .phone-side-btn {
      opacity: 1;
    }

    .phone-side-btn.vol-up {
      top: 96px;
      height: 30px;
    }

    .phone-side-btn.vol-down {
      top: 134px;
      height: 30px;
    }

    .phone-side-btn.power {
      top: 184px;
      height: 44px;
      background: #353d36;
    }

    .phone-bezel {
      position: relative;
      flex: 1;
      min-height: 0;
      width: 100%;
      background: #171513;
      border: 2px solid #0c0b0a;
      border-bottom: none;
      border-radius: 11px 11px 0 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .phone-chassis.is-open .phone-bezel {
      border-bottom: 2px solid #0c0b0a;
      border-radius: 16px;
    }

    .phone-hardware-top {
      height: 16px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: #171513;
    }

    .phone-speaker-slit {
      width: 34px;
      height: 3px;
      border-radius: 2px;
      background: #2c2824;
      border: 1px solid #0c0b0a;
    }

    .phone-camera-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #252b30;
      border: 1px solid #0b0c0d;
    }

    /* Collapsed peek bar */
    .phone-peek-bar {
      height: 32px;
      padding: 0 11px 4px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: #f0e8d8;
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
      flex-shrink: 0;
    }

    .phone-chassis.is-open .phone-peek-bar {
      display: none;
    }

    .phone-peek-clock {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #f0e8d8;
      font-variant-numeric: tabular-nums;
    }

    .phone-peek-badge {
      max-width: 146px;
      padding: 2px 8px;
      border-radius: 2px;
      background: #24211e;
      border: 1.5px solid #4a433b;
      color: #c2b7a5;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .phone-peek-badge.has-unread {
      background: #cf744e;
      border-color: #151311;
      color: #151311;
      box-shadow: 2px 2px 0 #08090D;
    }

    /* Open phone display */
    .phone-screen {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      background: #1e1b18;
      color: #f0e8d8;
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.18s ease;
    }

    .phone-chassis.is-open .phone-screen {
      opacity: 1;
      pointer-events: auto;
    }

    .phone-screen.is-aura {
      background: #0b0d13;
      color: #ddeaf2;
    }

    /* Status bar */
    .phone-status-bar {
      height: 26px;
      padding: 0 11px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      background: rgba(15, 13, 11, 0.56);
      border-bottom: 1px solid rgba(240, 232, 216, 0.1);
      color: #e4dac8;
    }

    .phone-screen.is-aura .phone-status-bar {
      background: rgba(8, 9, 13, 0.78);
      border-bottom-color: rgba(120, 140, 158, 0.24);
      color: #9cb0c2;
    }

    .phone-status-left {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-variant-numeric: tabular-nums;
    }

    .phone-status-right {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-variant-numeric: tabular-nums;
    }

    .phone-signal-bars {
      display: inline-flex;
      align-items: flex-end;
      gap: 1.5px;
      height: 9px;
    }

    .phone-signal-bars span {
      width: 2px;
      background: #6f95a6;
      display: block;
    }

    .phone-signal-bars span:nth-child(1) { height: 3px; }
    .phone-signal-bars span:nth-child(2) { height: 5px; }
    .phone-signal-bars span:nth-child(3) { height: 7px; }
    .phone-signal-bars span:nth-child(4) { height: 9px; }

    .phone-signal-bars.is-weak span {
      background: rgba(120, 140, 158, 0.28);
    }

    .phone-signal-bars.is-weak span:nth-child(1) {
      background: #788C9E;
    }

    .phone-battery-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .phone-battery-icon {
      width: 16px;
      height: 9px;
      padding: 1px;
      border: 1.5px solid currentColor;
      border-radius: 1.5px;
      position: relative;
      display: flex;
      align-items: stretch;
    }

    .phone-battery-icon::after {
      content: '';
      position: absolute;
      right: -3.5px;
      top: 1.5px;
      width: 2px;
      height: 4px;
      background: currentColor;
    }

    .phone-battery-fill {
      background: #cf744e;
      height: 100%;
    }

    .phone-screen.is-aura .phone-battery-fill {
      background: #788C9E;
    }

    /* Main scrollable app body */
    .phone-app-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    .phone-app-body::-webkit-scrollbar {
      width: 5px;
    }

    .phone-app-body::-webkit-scrollbar-thumb {
      background: rgba(240, 232, 216, 0.22);
    }

    /* Bottom home-pill bar */
    .phone-home-bar {
      height: 30px;
      flex-shrink: 0;
      padding: 0 12px;
      background: #141210;
      border-top: 1px solid rgba(240, 232, 216, 0.12);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .phone-screen.is-aura .phone-home-bar {
      background: #08090d;
      border-top-color: rgba(120, 140, 158, 0.22);
    }

    .phone-home-pill-btn {
      flex: 1;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 0;
    }

    .phone-home-pill {
      width: 84px;
      height: 4px;
      border-radius: 3px;
      background: rgba(240, 232, 216, 0.48);
      transition: background-color 0.14s ease, width 0.14s ease;
    }

    .phone-home-pill-btn:hover .phone-home-pill {
      background: #cf744e;
      width: 96px;
    }

    .phone-minimize-btn {
      padding: 3px 7px;
      border-radius: 2px;
      border: 1px solid rgba(240, 232, 216, 0.22);
      background: rgba(240, 232, 216, 0.06);
      color: #c2b7a5;
      font-size: 0.64rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      cursor: pointer;
      transition: border-color 0.14s ease, color 0.14s ease;
    }

    .phone-minimize-btn:hover {
      border-color: #cf744e;
      color: #f0e8d8;
    }

    /* ===========================
       HOME SCREEN & WALLPAPER
       =========================== */

    .phone-home-screen {
      flex: 1;
      min-height: 100%;
      padding: 12px 13px 11px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
      background-color: #1e1b18;
      background-image:
        radial-gradient(circle at 86% 18%, rgba(207, 116, 78, 0.28) 0%, transparent 48%),
        radial-gradient(circle at 14% 78%, rgba(111, 149, 166, 0.24) 0%, transparent 52%),
        linear-gradient(160deg, #241f1b 0%, #1e1b18 54%, #181c20 100%);
    }

    .phone-screen.is-aura .phone-home-screen {
      background-color: #0b0d13;
      background-image:
        radial-gradient(circle at 75% 22%, rgba(120, 140, 158, 0.18) 0%, transparent 50%),
        linear-gradient(165deg, #10141d 0%, #0b0d13 62%, #07080c 100%);
    }

    .phone-weather-card {
      padding: 13px 14px;
      background: rgba(21, 19, 17, 0.88);
      border: 2px solid #f0e8d8;
      box-shadow: 4px 4px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .phone-screen.is-aura .phone-weather-card {
      background: rgba(11, 13, 19, 0.92);
      border-color: #788C9E;
    }

    .phone-day-kicker {
      font-size: 0.66rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #cf744e;
    }

    .phone-screen.is-aura .phone-day-kicker {
      color: #788C9E;
    }

    .phone-home-clock-big {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 2.15rem;
      font-weight: 700;
      line-height: 0.98;
      color: #f0e8d8;
      font-variant-numeric: tabular-nums;
    }

    .phone-weather-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 2px;
      font-size: 0.74rem;
      color: #c2b7a5;
    }

    .phone-app-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px 8px;
      padding: 2px 2px;
    }

    .phone-app-btn {
      position: relative;
      background: transparent;
      border: none;
      padding: 3px 2px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      color: #f0e8d8;
      transition: transform 0.12s ease;
    }

    .phone-app-btn:hover {
      transform: translateY(-2px);
    }

    .phone-app-btn:active {
      transform: translateY(1px);
    }

    .phone-app-tile {
      position: relative;
      width: 50px;
      height: 50px;
      border-radius: 10px;
      border: 2px solid #0e100e;
      box-shadow: 3px 3px 0 #08090D;
      display: grid;
      place-items: center;
      color: #151311;
    }

    .phone-app-tile.is-messages { background: #cf744e; }
    .phone-app-tile.is-contacts { background: #d6c3a5; }
    .phone-app-tile.is-notes { background: #f0e8d8; }
    .phone-app-tile.is-recorder { background: #b85d53; }
    .phone-app-tile.is-clock { background: #8fa3b5; }
    .phone-app-tile.is-weather { background: #7aa4b8; }
    .phone-app-tile.is-audio { background: #6f95a6; }
    .phone-app-tile.is-gallery { background: #d49a6a; }
    .phone-app-tile.is-map { background: #768f78; }

    .phone-screen.is-aura .phone-app-tile {
      border-color: #788C9E;
      filter: saturate(0.75);
    }

    .phone-app-tile svg {
      width: 20px;
      height: 20px;
    }

    .phone-app-badge {
      position: absolute;
      top: -6px;
      right: -6px;
      min-width: 19px;
      height: 19px;
      padding: 0 5px;
      border-radius: 2px;
      background: #151311;
      color: #cf744e;
      border: 1.5px solid #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.65rem;
      font-weight: 800;
      display: inline-grid;
      place-items: center;
    }

    .phone-app-label {
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.01em;
      color: #f0e8d8;
      text-shadow: 1px 1px 0 #08090D;
    }

    .phone-home-foot {
      padding: 7px 10px;
      border-top: 1px dashed rgba(240, 232, 216, 0.18);
      font-size: 0.66rem;
      color: #9e9485;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* ===========================
       SUB-APP HEADER
       =========================== */

    .phone-subhead {
      padding: 9px 11px;
      background: #181512;
      border-bottom: 2px solid rgba(240, 232, 216, 0.16);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-shrink: 0;
    }

    .phone-screen.is-aura .phone-subhead {
      background: #0d1018;
      border-bottom-color: rgba(120, 140, 158, 0.24);
    }

    .phone-back-btn {
      padding: 4px 8px;
      border-radius: 2px;
      border: 1.5px solid rgba(240, 232, 216, 0.28);
      background: #231f1b;
      color: #f0e8d8;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
    }

    .phone-back-btn:hover {
      border-color: #cf744e;
    }

    .phone-subhead-title-wrap {
      flex: 1;
      min-width: 0;
    }

    .phone-subhead-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1.08rem;
      font-weight: 700;
      color: #f0e8d8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .phone-subhead-sub {
      margin: 0;
      font-size: 0.65rem;
      color: #a89d8c;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .phone-subhead-pill {
      padding: 2px 6px;
      border: 1px solid #6f95a6;
      color: #6f95a6;
      font-size: 0.62rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      flex-shrink: 0;
    }

    /* ===========================
       APP 1: MENSAGENS
       =========================== */

    .phone-threads-list {
      display: flex;
      flex-direction: column;
    }

    .phone-thread-row {
      width: 100%;
      padding: 11px 12px;
      background: transparent;
      border: none;
      border-bottom: 1px solid rgba(240, 232, 216, 0.12);
      display: grid;
      grid-template-columns: 36px 1fr auto;
      gap: 10px;
      align-items: center;
      text-align: left;
      cursor: pointer;
      color: #f0e8d8;
    }

    .phone-thread-row:hover {
      background: rgba(240, 232, 216, 0.06);
    }

    .phone-avatar {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-weight: 700;
      font-size: 0.92rem;
      border: 2px solid #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      background: #28241f;
      color: #f0e8d8;
    }

    .phone-avatar[data-accent="terracotta"] { background: #cf744e; color: #151311; }
    .phone-avatar[data-accent="teal"] { background: #6f95a6; color: #151311; }
    .phone-avatar[data-accent="muted"] { background: #2a2826; color: #c2b7a5; border-color: #788C9E; }

    .phone-thread-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .phone-thread-name {
      font-size: 0.82rem;
      font-weight: 700;
      color: #f0e8d8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .phone-thread-preview {
      font-size: 0.7rem;
      color: #b5aa99;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .phone-unread-count {
      min-width: 19px;
      height: 19px;
      padding: 0 5px;
      background: #cf744e;
      color: #151311;
      border: 1.5px solid #151311;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.66rem;
      font-weight: 800;
      display: inline-grid;
      place-items: center;
    }

    .phone-chat-stream {
      flex: 1;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
    }

    .phone-msg-bubble {
      max-width: 88%;
      padding: 8px 10px;
      background: #f0e8d8;
      color: #151311;
      border: 2px solid #151311;
      box-shadow: 3px 3px 0 #08090D;
      align-self: flex-start;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .phone-msg-bubble.is-me {
      align-self: flex-end;
      background: #6f95a6;
    }

    .phone-msg-top {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.62rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #4f463d;
    }

    .phone-msg-text {
      margin: 0;
      font-size: 0.8rem;
      line-height: 1.42;
      color: #151311;
    }

    .phone-draft-bar {
      padding: 8px 11px;
      border-top: 2px solid rgba(240, 232, 216, 0.16);
      background: #171411;
      font-size: 0.72rem;
      line-height: 1.38;
      color: #b7ac9a;
      flex-shrink: 0;
    }

    .phone-draft-bar.is-aura-draft {
      background: #08090D;
      border-top-color: #788C9E;
      color: #DDEAF2;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.82rem;
    }

    .phone-draft-bar.is-aura-draft .phone-draft-strike {
      text-decoration: line-through;
      text-decoration-color: #788C9E;
    }

    .phone-draft-bar.is-ghost-draft {
      background: #0d1017;
      border-top-color: rgba(120, 140, 158, 0.48);
      color: #c7d5e2;
      font-style: italic;
    }

    .phone-ghost-draft-banner {
      margin: 8px 11px 4px;
      padding: 8px 10px;
      background: #0d1017;
      border: 1.5px solid rgba(120, 140, 158, 0.45);
      border-left: 3px solid #788C9E;
      box-shadow: 2px 2px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .phone-ghost-draft-meta {
      font-size: 0.6rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #8fa3b5;
    }

    .phone-ghost-draft-copy {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.8rem;
      line-height: 1.34;
      color: #ddeaf2;
    }

    /* ===========================
       APP 2: NOTAS
       =========================== */

    .phone-tabs-row {
      display: flex;
      gap: 6px;
      padding: 8px 11px;
      background: #e5dac5;
      border-bottom: 2px solid #151311;
      flex-shrink: 0;
    }

    .phone-tab-btn {
      flex: 1;
      padding: 5px 8px;
      border: 2px solid #151311;
      box-shadow: 2px 2px 0 #151311;
      background: #f0e8d8;
      color: #151311;
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
    }

    .phone-tab-btn.is-active {
      background: #cf744e;
      transform: translate(1px, 1px);
      box-shadow: 1px 1px 0 #151311;
    }

    .phone-notes-paper {
      flex: 1;
      padding: 12px 12px 16px 28px;
      background-color: #f0e8d8;
      color: #151311;
      background-image:
        linear-gradient(
          to right,
          transparent 18px,
          rgba(207, 116, 78, 0.55) 18px,
          rgba(207, 116, 78, 0.55) 20px,
          transparent 20px
        ),
        repeating-linear-gradient(
          to bottom,
          transparent 0px,
          transparent 23px,
          rgba(21, 19, 17, 0.11) 23px,
          rgba(21, 19, 17, 0.11) 24px
        );
      display: flex;
      flex-direction: column;
      gap: 11px;
      overflow-y: auto;
    }

    .phone-note-pinned-aura {
      padding: 9px 10px;
      background: #08090D;
      border: 1.5px solid #788C9E;
      border-left: 4px solid #788C9E;
      color: #DDEAF2;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.86rem;
      line-height: 1.38;
      box-shadow: 3px 3px 0 rgba(8, 9, 13, 0.55);
    }

    .phone-note-card {
      padding: 9px 10px;
      background: rgba(255, 250, 240, 0.84);
      border: 2px solid #151311;
      box-shadow: 3px 3px 0 rgba(21, 19, 17, 0.82);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .phone-note-top {
      display: flex;
      justify-content: space-between;
      gap: 6px;
      align-items: center;
    }

    .phone-note-tag {
      padding: 1px 5px;
      background: #151311;
      color: #f0e8d8;
      font-size: 0.58rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .phone-note-tag.is-people {
      background: #6f95a6;
      color: #151311;
      border: 1px solid #151311;
    }

    .phone-note-time {
      font-size: 0.62rem;
      color: #5b5145;
      font-weight: 600;
    }

    .phone-note-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 0.96rem;
      font-weight: 700;
      color: #151311;
      line-height: 1.2;
    }

    .phone-note-body {
      margin: 0;
      font-size: 0.76rem;
      line-height: 1.44;
      color: #26221e;
    }

    .phone-note-body.is-struck {
      text-decoration: line-through;
      text-decoration-color: #08090D;
      text-decoration-thickness: 1.5px;
      color: #4f4841;
    }

    .phone-note-rasura {
      margin-top: 2px;
      padding: 6px 8px;
      background: #08090D;
      border: 1px solid #788C9E;
      border-left: 3px solid #788C9E;
      color: #DDEAF2;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.82rem;
      line-height: 1.32;
    }

    .phone-note-card.is-ghost-note {
      background: #10131b;
      border-color: #788C9E;
      border-left: 4px solid #788C9E;
      box-shadow: 3px 3px 0 rgba(8, 9, 13, 0.72);
    }

    .phone-note-card.is-ghost-note .phone-note-time {
      color: #93a7b8;
    }

    .phone-note-tag.is-ghost {
      background: #232a38;
      color: #ddeaf2;
      border: 1px solid #788C9E;
    }

    .phone-note-body.is-ghost-italic {
      color: #ddeaf2;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.84rem;
      line-height: 1.38;
    }

    /* ===========================
       APP 3: FONES (AUDIO)
       =========================== */

    .phone-audio-body {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .phone-section-kicker {
      font-size: 0.64rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #a89d8c;
      margin: 0 0 6px;
    }

    .phone-preset-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px;
    }

    .phone-preset-btn {
      padding: 8px 8px;
      text-align: left;
      border-radius: 2px;
      background: #231f1b;
      border: 2px solid #3c3630;
      box-shadow: 2px 2px 0 #08090D;
      color: #e4dac8;
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.12s ease, background-color 0.12s ease;
    }

    .phone-preset-btn:hover {
      border-color: #cf744e;
    }

    .phone-preset-btn.is-active {
      background: #cf744e;
      border-color: #f0e8d8;
      color: #151311;
      font-weight: 800;
    }

    .phone-sliders-box {
      padding: 10px 11px;
      background: #171411;
      border: 2px solid #302b26;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .phone-slider-row {
      display: grid;
      grid-template-columns: 62px 1fr 34px;
      align-items: center;
      gap: 8px;
      font-size: 0.72rem;
      color: #e4dac8;
    }

    .phone-slider-input {
      width: 100%;
      accent-color: #cf744e;
      cursor: pointer;
    }

    .phone-slider-pct {
      text-align: right;
      font-size: 0.68rem;
      color: #a89d8c;
      font-variant-numeric: tabular-nums;
    }

    .phone-audio-actions {
      display: flex;
      gap: 8px;
    }

    .phone-audio-toggle-btn {
      flex: 1;
      padding: 8px 10px;
      border: 2px solid #3c3630;
      background: #231f1b;
      color: #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
    }

    .phone-audio-toggle-btn.is-on {
      border-color: #6f95a6;
    }

    .phone-audio-toggle-btn.is-muted {
      background: #cf744e;
      color: #151311;
      border-color: #f0e8d8;
    }

    /* ===========================
       APP 4: GALERIA
       =========================== */

    .phone-gallery-tabs {
      display: flex;
      gap: 6px;
      padding: 8px 11px;
      background: #171411;
      border-bottom: 1px solid rgba(240, 232, 216, 0.14);
      flex-shrink: 0;
    }

    .phone-gal-tab {
      flex: 1;
      padding: 6px 8px;
      border: 1.5px solid #3c3630;
      background: #231f1b;
      color: #c2b7a5;
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
    }

    .phone-gal-tab.is-active {
      background: #d49a6a;
      border-color: #f0e8d8;
      color: #151311;
    }

    .phone-gallery-body {
      padding: 10px 11px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .phone-photo-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
    }

    .phone-photo-card {
      background: #f0e8d8;
      color: #151311;
      border: 2px solid #0e100e;
      box-shadow: 3px 3px 0 #08090D;
      padding: 4px 4px 6px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .phone-photo-frame {
      width: 100%;
      aspect-ratio: 1 / 1;
      overflow: hidden;
      background: #151311;
      border: 1px solid #151311;
      position: relative;
    }

    .phone-photo-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .phone-photo-img.is-memory-blur {
      filter: blur(4.5px) sepia(0.35) brightness(0.75);
    }

    .phone-photo-caption {
      font-size: 0.66rem;
      font-weight: 700;
      line-height: 1.25;
      color: #151311;
      padding: 0 2px;
    }

    .phone-photo-sub {
      font-size: 0.6rem;
      color: #5b5145;
      padding: 0 2px;
      line-height: 1.2;
    }

    .phone-cast-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .phone-cast-card {
      background: #171411;
      border: 2px solid #38322c;
      box-shadow: 2px 2px 0 #08090D;
      padding: 7px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      text-align: center;
    }

    .phone-cast-sprite {
      width: 56px;
      height: 56px;
      object-fit: contain;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }

    .phone-cast-name {
      font-size: 0.7rem;
      font-weight: 700;
      color: #f0e8d8;
    }

    .phone-gallery-full-btn {
      width: 100%;
      padding: 8px 10px;
      border: 2px solid #f0e8d8;
      background: #231f1b;
      color: #f0e8d8;
      box-shadow: 3px 3px 0 #08090D;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
    }

    .phone-gallery-full-btn:hover {
      border-color: #cf744e;
      color: #cf744e;
    }

    /* ===========================
       APP 5: MAPA
       =========================== */

    .phone-map-body {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .phone-map-track {
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    .phone-map-node {
      padding: 10px 11px;
      background: #171411;
      border: 2px solid #38322c;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .phone-map-node.is-current {
      border-color: #cf744e;
      border-left: 5px solid #cf744e;
      background: #241e19;
    }

    .phone-screen.is-aura .phone-map-node.is-current {
      border-color: #788C9E;
      border-left-color: #788C9E;
      background: #111520;
    }

    .phone-map-link {
      width: 2px;
      height: 16px;
      margin-left: 18px;
      background: repeating-linear-gradient(
        to bottom,
        #6f95a6 0 4px,
        transparent 4px 8px
      );
    }

    .phone-map-node-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .phone-map-place {
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1rem;
      font-weight: 700;
      color: #f0e8d8;
    }

    .phone-map-here {
      padding: 1px 6px;
      background: #cf744e;
      color: #151311;
      font-size: 0.6rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .phone-screen.is-aura .phone-map-here {
      background: #788C9E;
      color: #08090D;
    }

    .phone-map-desc {
      margin: 0;
      font-size: 0.7rem;
      color: #b5aa99;
      line-height: 1.35;
    }

    .phone-map-coords {
      font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
      font-size: 0.61rem;
      color: #8f8475;
      letter-spacing: 0.03em;
    }

    .phone-map-count {
      font-size: 0.66rem;
      font-weight: 700;
      color: #6f95a6;
      letter-spacing: 0.04em;
    }

    /* ===========================
       APP 6: CONTATOS
       =========================== */

    .phone-contacts-body {
      padding: 10px 11px 14px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .phone-contact-card {
      padding: 10px;
      background: #171411;
      border: 2px solid #38322c;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .phone-contact-card.is-dating {
      border-color: #cf744e;
      border-left: 4px solid #cf744e;
      background: #231a15;
    }

    .phone-contact-card.is-shaken {
      border-color: #788C9E;
      border-left: 4px solid #788C9E;
      background: #10141c;
    }

    .phone-contact-head {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .phone-contact-avatar {
      width: 44px;
      height: 44px;
      padding: 2px;
      background: #24201c;
      border: 2px solid #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      object-fit: contain;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      flex-shrink: 0;
    }

    .phone-contact-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .phone-contact-name {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1rem;
      font-weight: 700;
      color: #f0e8d8;
      line-height: 1.1;
    }

    .phone-contact-badge {
      align-self: flex-start;
      padding: 2px 6px;
      font-size: 0.6rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      border: 1px solid #4a433b;
      background: #24201c;
      color: #c2b7a5;
    }

    .phone-contact-badge.is-dating {
      background: #cf744e;
      border-color: #f0e8d8;
      color: #151311;
    }

    .phone-contact-badge.is-shaken {
      background: #1f2633;
      border-color: #788C9E;
      color: #ddeaf2;
    }

    .phone-contact-badge.is-close {
      background: #6f95a6;
      border-color: #151311;
      color: #151311;
    }

    .phone-contact-badge.is-family {
      background: #d49a6a;
      border-color: #151311;
      color: #151311;
    }

    .phone-contact-memory {
      margin: 0;
      padding: 6px 8px;
      background: rgba(240, 232, 216, 0.05);
      border-left: 2px solid #6f95a6;
      font-size: 0.72rem;
      line-height: 1.38;
      color: #d6cbb9;
    }

    .phone-contact-ping-btn {
      align-self: flex-start;
      padding: 5px 10px;
      border: 1.5px solid #f0e8d8;
      background: #24201c;
      color: #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.68rem;
      font-weight: 700;
      cursor: pointer;
      transition: border-color 0.12s ease, background-color 0.12s ease;
    }

    .phone-contact-ping-btn:hover {
      border-color: #cf744e;
      color: #cf744e;
    }

    .phone-contact-reply-box {
      padding: 7px 9px;
      background: #0f1215;
      border: 1.5px solid #6f95a6;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .phone-contact-reply-box.is-dating {
      border-color: #cf744e;
      background: #1c1512;
    }

    .phone-contact-ping-sent {
      font-size: 0.62rem;
      font-weight: 700;
      color: #9cb0c2;
    }

    .phone-contact-reply-text {
      margin: 0;
      font-size: 0.73rem;
      line-height: 1.36;
      color: #f0e8d8;
    }

    /* ===========================
       APP 7: GRAVADOR
       =========================== */

    .phone-recorder-body {
      padding: 10px 11px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .phone-rec-card {
      padding: 10px;
      background: #171411;
      border: 2px solid #38322c;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .phone-rec-card.is-playing {
      border-color: #cf744e;
    }

    .phone-rec-card.is-dread {
      background: #0d1017;
      border-color: #4f5f70;
      border-left: 4px solid #788C9E;
    }

    .phone-rec-card.is-dread.is-playing {
      border-color: #9cb0c2;
    }

    .phone-rec-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .phone-rec-title {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 700;
      color: #f0e8d8;
      word-break: break-word;
    }

    .phone-rec-sub {
      margin: 2px 0 0;
      font-size: 0.66rem;
      color: #a89d8c;
    }

    .phone-rec-duration {
      font-size: 0.68rem;
      font-weight: 700;
      color: #d49a6a;
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }

    .phone-rec-badge {
      align-self: flex-start;
      padding: 2px 6px;
      background: #1b2230;
      border: 1px solid #788C9E;
      color: #c7d5e2;
      font-size: 0.59rem;
      font-weight: 700;
      letter-spacing: 0.04em;
    }

    .phone-rec-controls {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .phone-rec-btn {
      padding: 5px 10px;
      border: 1.5px solid #f0e8d8;
      background: #24201c;
      color: #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.68rem;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
    }

    .phone-rec-btn.is-playing {
      background: #cf744e;
      color: #151311;
      border-color: #151311;
    }

    .phone-rec-wave {
      flex: 1;
      height: 22px;
      padding: 0 6px;
      background: #0e0d0c;
      border: 1px solid #302b26;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 3px;
    }

    .phone-rec-wave span {
      flex: 1;
      height: 4px;
      background: #595046;
      transition: height 0.15s ease, background-color 0.15s ease;
    }

    .phone-rec-wave.is-active span {
      background: #cf744e;
      animation: phoneWavePulse 0.72s ease-in-out infinite alternate;
    }

    .phone-rec-card.is-dread .phone-rec-wave.is-active span {
      background: #788C9E;
    }

    .phone-rec-wave.is-active span:nth-child(2n) { animation-delay: 0.14s; }
    .phone-rec-wave.is-active span:nth-child(3n) { animation-delay: 0.28s; }
    .phone-rec-wave.is-active span:nth-child(5n) { animation-delay: 0.42s; }

    @keyframes phoneWavePulse {
      0% { height: 4px; }
      50% { height: 15px; }
      100% { height: 7px; }
    }

    .phone-rec-transcript {
      padding: 8px 9px;
      background: #12100e;
      border: 1px solid #2e2924;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.72rem;
      line-height: 1.4;
      color: #d6cbb9;
    }

    .phone-rec-card.is-dread .phone-rec-transcript {
      background: #08090d;
      border-color: #4f5f70;
      color: #ddeaf2;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.82rem;
    }

    .phone-rec-line {
      margin: 0;
    }

    .phone-rec-idle-hint {
      margin: 0;
      font-size: 0.67rem;
      color: #8f8577;
      font-style: italic;
    }

    /* ===========================
       APP 8: RELÓGIO
       =========================== */

    .phone-clock-body {
      padding: 11px;
      display: flex;
      flex-direction: column;
      gap: 11px;
    }

    .phone-clock-hero {
      padding: 12px;
      background: #171411;
      border: 2px solid #f0e8d8;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .phone-clock-hero-time {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 2.2rem;
      font-weight: 700;
      line-height: 1;
      color: #f0e8d8;
      font-variant-numeric: tabular-nums;
    }

    .phone-clock-hero-sub {
      margin: 0;
      font-size: 0.7rem;
      color: #b5aa99;
    }

    .phone-alarm-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .phone-alarm-row {
      padding: 10px 11px;
      background: #171411;
      border: 2px solid #38322c;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .phone-alarm-row.is-mysterious {
      background: #0d1017;
      border-color: #788C9E;
      border-left: 4px solid #788C9E;
    }

    .phone-alarm-meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .phone-alarm-time {
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1.35rem;
      font-weight: 700;
      line-height: 1;
      color: #f0e8d8;
      font-variant-numeric: tabular-nums;
    }

    .phone-alarm-row:not(.is-on) .phone-alarm-time {
      color: #8b8173;
    }

    .phone-alarm-label {
      font-size: 0.72rem;
      font-weight: 600;
      color: #d6cbb9;
    }

    .phone-alarm-note {
      font-size: 0.63rem;
      font-style: italic;
      color: #9cb0c2;
    }

    .phone-switch {
      position: relative;
      width: 44px;
      height: 24px;
      padding: 2px;
      background: #28231e;
      border: 2px solid #5c5348;
      box-shadow: 2px 2px 0 #08090D;
      cursor: pointer;
      display: flex;
      align-items: center;
      flex-shrink: 0;
      transition: background-color 0.14s ease, border-color 0.14s ease;
    }

    .phone-switch.is-on {
      background: #cf744e;
      border-color: #f0e8d8;
    }

    .phone-alarm-row.is-mysterious .phone-switch.is-on {
      background: #788C9E;
      border-color: #ddeaf2;
    }

    .phone-switch-knob {
      width: 16px;
      height: 16px;
      background: #f0e8d8;
      border: 1.5px solid #0e100e;
      transform: translateX(0);
      transition: transform 0.14s ease;
    }

    .phone-switch.is-on .phone-switch-knob {
      transform: translateX(20px);
    }

    /* ===========================
       APP 9: CLIMA
       =========================== */

    .phone-weather-body {
      padding: 11px;
      display: flex;
      flex-direction: column;
      gap: 11px;
    }

    .phone-weather-hero {
      padding: 12px;
      background: #171411;
      border: 2px solid #f0e8d8;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .phone-weather-hero.is-unstable {
      background: #0d1017;
      border-color: #788C9E;
    }

    .phone-weather-temp {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 2rem;
      font-weight: 700;
      line-height: 1.02;
      color: #f0e8d8;
    }

    .phone-weather-cond {
      margin: 0;
      font-size: 0.76rem;
      color: #c2b7a5;
    }

    .phone-bus-card,
    .phone-mood-card {
      padding: 10px 11px;
      background: #171411;
      border: 2px solid #38322c;
      box-shadow: 3px 3px 0 #08090D;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .phone-bus-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .phone-bus-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 8px;
      background: #211d19;
      border: 1px solid #38322c;
      font-size: 0.72rem;
      color: #e4dac8;
    }

    .phone-bus-time {
      font-weight: 800;
      color: #cf744e;
      font-variant-numeric: tabular-nums;
    }

    .phone-mood-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px;
    }

    .phone-mood-btn {
      padding: 7px 8px;
      border: 2px solid #3c3630;
      background: #231f1b;
      color: #e4dac8;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
    }

    .phone-mood-btn:hover {
      border-color: #cf744e;
    }

    .phone-mood-btn.is-active {
      background: #cf744e;
      border-color: #f0e8d8;
      color: #151311;
    }

    .phone-mood-note {
      margin: 0;
      padding: 7px 9px;
      background: #12100e;
      border-left: 3px solid #6f95a6;
      font-size: 0.72rem;
      line-height: 1.38;
      color: #d6cbb9;
      font-style: italic;
    }

    @media (max-width: 820px) {
      .phone-chassis {
        right: max(10px, env(safe-area-inset-right));
        bottom: env(safe-area-inset-bottom);
        width: 192px;
        height: 44px;
        padding: 4px 5px 0;
      }

      .phone-hardware-top {
        height: 12px;
      }

      .phone-peek-bar {
        height: 28px;
        padding: 0 8px 2px;
      }

      .phone-chassis.is-open {
        width: min(92vw, 320px);
        max-height: 80dvh;
        height: min(560px, 80dvh);
        right: max(8px, env(safe-area-inset-right));
        bottom: max(8px, env(safe-area-inset-bottom));
        padding: 6px;
      }
    }

    @media (max-width: 640px) {
      .phone-chassis {
        right: max(8px, env(safe-area-inset-right));
        bottom: env(safe-area-inset-bottom);
        width: 182px;
        height: 42px;
      }

      .phone-chassis.is-open {
        width: min(92vw, 320px);
        max-height: 80dvh;
        height: min(540px, 80dvh);
        right: max(8px, env(safe-area-inset-right));
        bottom: max(8px, env(safe-area-inset-bottom));
      }

      .phone-back-btn,
      .phone-minimize-btn {
        min-height: 32px;
      }
    }

    @media (max-height: 520px) {
      .phone-chassis {
        right: max(8px, env(safe-area-inset-right));
        bottom: env(safe-area-inset-bottom);
        width: 174px;
        height: 38px;
        padding: 3px 4px 0;
      }

      .phone-hardware-top {
        height: 10px;
      }

      .phone-peek-bar {
        height: 25px;
        padding: 0 8px 2px;
      }

      .phone-chassis.is-open {
        width: min(92vw, 320px);
        max-height: 80dvh;
        height: 80dvh;
        right: max(8px, env(safe-area-inset-right));
        bottom: max(8px, env(safe-area-inset-bottom));
        padding: 6px;
      }
    }
  `;
  document.head.appendChild(style);
}

const APP_ICONS: Record<Exclude<PhoneAppId, 'home'>, string> = {
  messages: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/></svg>`,
  contacts: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  notes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4z"/><path d="M8 4v16"/><path d="M11 9h6M11 13h6M11 17h4"/></svg>`,
  recorder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/><line x1="9" y1="21" x2="15" y2="21"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
  weather: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 16h10.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5a3.5 3.5 0 0 0-.5 6.5Z"/><line x1="9" y1="19" x2="8" y2="21"/><line x1="13" y1="19" x2="12" y2="21"/><line x1="17" y1="19" x2="16" y2="21"/></svg>`,
  audio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
  gallery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-4.5-4.5L11 16l-3-3-5 5"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
};

const CONTACT_DEFINITIONS: ContactDefinition[] = [
  {
    id: 'mother',
    name: 'Mãe',
    src: './art/pixel_mother.png',
    canPing: true,
    minAct: 1,
    yearLabel: 'Família',
    fallbackMemory: 'Chegou em Westbridge tentando manter as caixas em ordem.',
  },
  {
    id: 'father',
    name: 'Pai',
    src: './art/pixel_father.png',
    canPing: true,
    minAct: 1,
    yearLabel: 'Família',
    fallbackMemory: 'Procurando adaptador pras tomadas da sala desde o primeiro dia.',
  },
  {
    id: 'sister',
    name: 'Irmã',
    src: './art/pixel_sister.png',
    canPing: true,
    minAct: 1,
    yearLabel: 'Família',
    fallbackMemory: 'Escolheu o quarto com janela pro jardim antes de todo mundo.',
  },
  {
    id: 'olivia',
    name: 'Olivia Bennett',
    src: './art/pixel_olivia.png',
    canPing: true,
    minAct: 1,
    yearLabel: 'Colega · Year 12',
    fallbackMemory: 'Mostrou a esquina da High Street e os fones no primeiro encontro.',
  },
  {
    id: 'ethan',
    name: 'Ethan Parker',
    src: './art/pixel_ethan.png',
    canPing: true,
    minAct: 2,
    yearLabel: 'Colega · Year 13',
    fallbackMemory: 'Sempre tem uma piada seca pronta perto da saída do pátio.',
  },
  {
    id: 'maya',
    name: 'Maya Collins',
    src: './art/pixel_maya.png',
    canPing: true,
    minAct: 2,
    yearLabel: 'Colega · Year 12',
    fallbackMemory: 'Rabisca margens do caderno quando a aula atrasa.',
  },
  {
    id: 'chloe',
    name: 'Chloe Martin',
    src: './art/pixel_chloe.png',
    canPing: false,
    minAct: 3,
    yearLabel: 'Colega · Year 12',
    fallbackMemory: 'Observa o corredor em silêncio antes de falar qualquer coisa.',
  },
  {
    id: 'noah',
    name: 'Noah',
    src: './art/pixel_noah.png',
    canPing: false,
    minAct: 3,
    yearLabel: 'Colega · Year 12',
    fallbackMemory: 'Costuma aparecer perto dos armários entre uma aula e outra.',
  },
  {
    id: 'leo',
    name: 'Leo',
    src: './art/pixel_leo.png',
    canPing: true,
    minAct: 1,
    yearLabel: 'Amigo · Cidade antiga',
    fallbackMemory: 'Ficou na cidade antiga mandando mensagem cedo antes do ponto de ônibus.',
  },
  {
    id: 'lucas',
    name: 'Lucas Reed',
    src: './art/pixel_lucas.png',
    canPing: true,
    minAct: 3,
    yearLabel: 'Colega · Year 12',
    fallbackMemory: 'Prefere o banco de madeira perto da ponte do Riverside Park.',
  },
  {
    id: 'clara',
    name: 'Profa. Clara',
    src: './art/pixel_clara.png',
    canPing: false,
    minAct: 9,
    yearLabel: 'Docente · Literatura · College',
    fallbackMemory: 'Deixou a sala aberta no Westbridge College e lembrou que o ritmo do dia importa.',
  },
  {
    id: 'arthur',
    name: 'Arthur',
    src: './art/pixel_arthur.png',
    canPing: false,
    minAct: 9,
    yearLabel: 'Corner Coffee · High Street',
    fallbackMemory: 'Serve café quente atrás do balcão e segura a mesa quando a chuva aperta.',
  },
];

const RECORDER_CLIPS: RecorderClip[] = [
  {
    id: 'rec_rain_window',
    filename: 'Chuva_na_janela.m4a',
    durationLabel: '0:14',
    subtitle: 'Primeira noite em Westbridge',
    minAct: 1,
    lines: [
      '[gotas regulares batendo no vidro de guilhotina...]',
      '[aquecedor estalando baixo no canto da sala...]',
      '[sirene distante sumindo além da High Street]',
    ],
  },
  {
    id: 'rec_high_street',
    filename: 'High_Street_tarde.m4a',
    durationLabel: '0:19',
    subtitle: 'Calçada do Corner Coffee',
    minAct: 2,
    lines: [
      '[sino da porta do café... vapor de leite ao fundo...]',
      '[passos apressados sobre tijolo molhado...]',
      '[ônibus parando na esquina em direção ao Westbridge College]',
    ],
  },
  {
    id: 'rec_0317',
    filename: 'Gravacao_03h17.m4a',
    durationLabel: '0:22',
    subtitle: 'Arquivo encontrado na memória interna',
    badgeLabel: '03:17 · Sem título',
    minAct: 3,
    isDread: true,
    dreadIntensity: 0.55,
    lines: [
      '[silêncio abafado...]',
      '[passos lentos no assoalho de madeira...]',
      '[uma maçaneta girando devagar...]',
      "'não adianta fingir que dormiu'",
    ],
  },
  {
    id: 'rec_0402',
    filename: 'Corredor_04h02.m4a',
    durationLabel: '0:18',
    subtitle: 'Capturado sem toque manual',
    badgeLabel: '04:02 · Gravado automaticamente',
    minAct: 5,
    isDread: true,
    dreadIntensity: 0.65,
    glitchOnPlay: true,
    lines: [
      '[tique-taque de relógio...]',
      '[parada súbita...]',
      '[respiração perto do microfone...]',
      "'o prego ainda tá na parede'",
    ],
  },
  {
    id: 'rec_2357',
    filename: 'Porta_23h57.m4a',
    durationLabel: '0:04',
    subtitle: 'Capturado perto da soleira',
    badgeLabel: '23:57 · Gravado há 1 min',
    minAct: 7,
    isDread: true,
    dreadIntensity: 0.75,
    glitchOnPlay: true,
    lines: [
      "[dois toques calmos na madeira... respiração baixa do outro lado... 'não abre a janela ainda']",
    ],
  },
  {
    id: 'rec_2355_corridor',
    filename: 'Voz_no_Corredor_23h55.m4a',
    durationLabel: '0:04',
    subtitle: 'Gravação interrompida antes da porta',
    badgeLabel: '23:55 · Origem desconhecida',
    minAct: 8,
    isDread: true,
    dreadIntensity: 0.8,
    glitchOnPlay: true,
    lines: ['(respiração curta) ...o corredor tá fechando...'],
  },
  {
    id: 'rec_cap14_rain',
    filename: 'Chuva_HighStreet_Cap14.m4a',
    durationLabel: '0:24',
    subtitle: 'High Street · Tempestade da tarde',
    badgeLabel: 'Cap 14 · Gravado no bolso do casaco',
    minAct: 14,
    lines: [
      '[chuva grossa batendo no toldo de lona do Corner Coffee...]',
      '[tráfego lento cortando poças na High Street...]',
      '[tecido encharcado roçando o microfone do celular]',
      "'não dá mais pra fingir que a chuva resolve o que ficou pra trás'",
    ],
  },
  {
    id: 'rec_cap19_overlook',
    filename: 'Mirante_Vento_Cap19.m4a',
    durationLabel: '0:28',
    subtitle: 'Mirante Alto · Vista noturna de Westbridge',
    badgeLabel: 'Cap 19 · Noite sobre o rio',
    minAct: 19,
    lines: [
      '[vento aberto soprando firme contra a grade metálica...]',
      '[som distante da água correndo na ponte do Riverside Park...]',
      '[respiração funda no ar frio antes da resposta]',
      "'segura aqui mais um pouco até a cidade lá embaixo ficar nítida'",
    ],
  },
];

const MOOD_REFLECTIONS: Record<MoodOption, { label: { fem: string; masc: string }; phrase: string }> = {
  calmo: {
    label: { fem: 'Calma', masc: 'Calmo' },
    phrase: 'O barulho da rua diminui quando você não tenta apressar o passo.',
  },
  cansado: {
    label: { fem: 'Cansada', masc: 'Cansado' },
    phrase: 'Os olhos pesam antes mesmo do ônibus passar pela ponte.',
  },
  inquieto: {
    label: { fem: 'Inquieta', masc: 'Inquieto' },
    phrase: 'Parece que tem uma conversa inacabada esperando em cada esquina.',
  },
  deslocado: {
    label: { fem: 'Deslocada', masc: 'Deslocado' },
    phrase: 'Mesmo com o endereço salvo, a casa ainda parece emprestada.',
  },
};

const MUSIC_PRESET_BUTTONS: Array<{ id: MusicPreset; label: string }> = [
  { id: 'autumn', label: 'Piano de Outono' },
  { id: 'rain-only', label: 'Só a Chuva' },
  { id: 'headphones', label: 'Fones no Ônibus' },
  { id: 'quiet', label: 'Silêncio' },
];

export class PhoneWidget {
  private readonly options: PhoneWidgetOptions;
  private readonly chassisEl: HTMLElement;
  private readonly peekClockEl: HTMLElement;
  private readonly peekBadgeEl: HTMLElement;
  private readonly screenEl: HTMLElement;
  private readonly statusClockEl: HTMLElement;
  private readonly statusSignalLabelEl: HTMLElement;
  private readonly statusSignalBarsEl: HTMLElement;
  private readonly statusBatteryPctEl: HTMLElement;
  private readonly statusBatteryFillEl: HTMLElement;
  private readonly appBodyEl: HTMLElement;

  private openState = false;
  private visibleState = false;
  private activeApp: PhoneAppId = 'home';
  private activeThreadId: string | null = null;
  private activeNotesTab: NotebookSection = 'week';
  private activeGalleryTab: GalleryTab = 'camera';
  private activePreset: MusicPreset = 'autumn';

  private readonly sentContactSignals = new Set<string>();
  private playingClipId: string | null = null;
  private playingLineIndex = 0;
  private recorderTimerId: number | null = null;

  private alarm0700Enabled = true;
  private alarm0730Enabled = false;
  private alarm0402Enabled = true;
  private alarm0402StatusNote: 'on' | 'off' | 'reactivated' = 'on';
  private alarm0402ShouldRelockOnReturn = false;
  private alarm0402PendingReactivation = false;
  private alarm0402TimerId: number | null = null;

  private selectedMood: MoodOption | null = null;

  private currentState: GameState | null = null;
  private currentNode: StoryNode | null = null;
  private currentSeenIds: Set<string> = new Set();
  private lastViewFingerprint = '';
  private readonly scrollPositions = new Map<string, number>();

  constructor(hostEl: HTMLElement, options: PhoneWidgetOptions) {
    this.options = options;
    ensurePhoneWidgetStyles();

    const maybePreset = (options.audio as { getMusicPreset?: () => MusicPreset }).getMusicPreset?.();
    if (maybePreset) {
      this.activePreset = maybePreset;
    }

    hostEl.innerHTML = `
      <aside class="phone-chassis is-hidden" data-phone-chassis aria-label="Celular">
        <span class="phone-side-btn vol-up" aria-hidden="true"></span>
        <span class="phone-side-btn vol-down" aria-hidden="true"></span>
        <span class="phone-side-btn power" aria-hidden="true"></span>
        <div class="phone-bezel">
          <div class="phone-hardware-top" aria-hidden="true">
            <span class="phone-speaker-slit"></span>
            <span class="phone-camera-dot"></span>
          </div>
          <div class="phone-peek-bar" data-phone-peek>
            <span class="phone-peek-clock" data-peek-clock>07:45</span>
            <span class="phone-peek-badge" data-peek-badge>Celular · [P]</span>
          </div>
          <div class="phone-screen" data-phone-screen>
            <header class="phone-status-bar">
              <span class="phone-status-left" data-status-clock>07:45</span>
              <span class="phone-status-right">
                <span class="phone-signal-bars" data-status-bars aria-hidden="true">
                  <span></span><span></span><span></span><span></span>
                </span>
                <span data-status-signal>Westbridge 4G</span>
                <span class="phone-battery-pill">
                  <span data-status-battery-pct>92%</span>
                  <span class="phone-battery-icon" aria-hidden="true">
                    <span class="phone-battery-fill" data-status-battery-fill style="width:92%"></span>
                  </span>
                </span>
              </span>
            </header>
            <main class="phone-app-body" data-phone-body></main>
            <footer class="phone-home-bar">
              <button class="phone-home-pill-btn" data-phone-home-pill type="button" title="Início">
                <span class="phone-home-pill"></span>
              </button>
              <button class="phone-minimize-btn" data-phone-close type="button" title="Guardar celular [P]">
                Guardar
              </button>
            </footer>
          </div>
        </div>
      </aside>
    `;

    this.chassisEl = hostEl.querySelector<HTMLElement>('[data-phone-chassis]')!;
    this.peekClockEl = hostEl.querySelector<HTMLElement>('[data-peek-clock]')!;
    this.peekBadgeEl = hostEl.querySelector<HTMLElement>('[data-peek-badge]')!;
    this.screenEl = hostEl.querySelector<HTMLElement>('[data-phone-screen]')!;
    this.statusClockEl = hostEl.querySelector<HTMLElement>('[data-status-clock]')!;
    this.statusSignalLabelEl = hostEl.querySelector<HTMLElement>('[data-status-signal]')!;
    this.statusSignalBarsEl = hostEl.querySelector<HTMLElement>('[data-status-bars]')!;
    this.statusBatteryPctEl = hostEl.querySelector<HTMLElement>('[data-status-battery-pct]')!;
    this.statusBatteryFillEl = hostEl.querySelector<HTMLElement>('[data-status-battery-fill]')!;
    this.appBodyEl = hostEl.querySelector<HTMLElement>('[data-phone-body]')!;

    // Click collapsed peek to open
    this.chassisEl.addEventListener('click', (e) => {
      if (!this.openState && this.visibleState) {
        e.stopPropagation();
        this.options.onClickSfx();
        this.open();
      }
    });

    // Bottom home-pill returns to home screen (or closes if already on home)
    hostEl.querySelector('[data-phone-home-pill]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.options.onClickSfx();
      if (this.activeApp !== 'home' || this.activeThreadId !== null) {
        this.navigateToApp('home');
      } else {
        this.close();
      }
    });

    hostEl.querySelector('[data-phone-close]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.options.onClickSfx();
      this.close();
    });
  }

  public isOpen(): boolean {
    return this.openState;
  }

  public open(app?: PhoneAppId): void {
    const prevApp = this.activeApp;
    if (app) {
      if (prevApp === 'recorder' && app !== 'recorder') {
        this.stopRecorderPlayback();
      }
      if (prevApp === 'clock' && app !== 'clock') {
        this.handleLeaveClock();
      }
      this.activeApp = app;
      if (app !== 'messages') {
        this.activeThreadId = null;
      }
    }
    if (this.activeApp === 'clock') {
      this.reactivateAlarm0402IfPending();
    }
    const wasOpen = this.openState;
    this.openState = true;
    this.chassisEl.classList.add('is-open');
    this.renderBody(true);
    if (!wasOpen) {
      this.options.onOpenChange(true);
    }
  }

  public close(): void {
    if (!this.openState) return;
    this.stopRecorderPlayback();
    this.handleLeaveClock();
    this.saveCurrentScroll();
    this.openState = false;
    this.chassisEl.classList.remove('is-open');
    this.options.onOpenChange(false);
  }

  public toggle(): void {
    if (!this.visibleState) return;
    if (this.openState) {
      this.close();
    } else {
      this.open();
    }
  }

  public handleEscape(): boolean {
    if (!this.openState || !this.visibleState) return false;
    if (this.activeApp === 'messages' && this.activeThreadId !== null) {
      this.options.onClickSfx();
      this.saveCurrentScroll();
      this.activeThreadId = null;
      this.renderBody(true);
      return true;
    }
    if (this.activeApp !== 'home') {
      this.options.onClickSfx();
      this.navigateToApp('home');
      return true;
    }
    this.options.onClickSfx();
    this.close();
    return true;
  }

  public sync(
    state: GameState | null,
    node: StoryNode | null,
    seenMsgIds: Set<string>,
    visible: boolean,
  ): void {
    this.currentState = state;
    this.currentNode = node;
    this.currentSeenIds = seenMsgIds;
    this.visibleState = visible && Boolean(state);

    this.chassisEl.classList.toggle('is-hidden', !this.visibleState);

    if (!this.visibleState && this.openState) {
      this.close();
    }

    if (!state) return;

    const clockText = this.extractClock(state, node);
    const auraActive = this.isAuraAtmosphere(state, node);
    const batteryPct = this.getBatteryPercent(state, node);

    this.peekClockEl.textContent = clockText;
    this.statusClockEl.textContent = clockText;

    this.screenEl.classList.toggle('is-aura', auraActive);
    this.statusSignalBarsEl.classList.toggle('is-weak', auraActive);
    this.statusSignalLabelEl.textContent = auraActive ? '1 barra' : 'Westbridge 4G';
    this.statusBatteryPctEl.textContent = `${batteryPct}%`;
    this.statusBatteryFillEl.style.width = `${batteryPct}%`;

    this.updatePeekBadge(state, seenMsgIds);

    this.renderBody(false);
  }

  private getViewKey(): string {
    return `${this.activeApp}:${this.activeThreadId ?? ''}:${this.activeNotesTab}:${this.activeGalleryTab}`;
  }

  private saveCurrentScroll(): void {
    const key = this.getViewKey();
    const scrollTarget = this.appBodyEl.querySelector<HTMLElement>('[data-phone-scroll]') ?? this.appBodyEl;
    this.scrollPositions.set(key, scrollTarget.scrollTop);
  }

  private restoreScroll(resetToTop: boolean): void {
    const key = this.getViewKey();
    const scrollTarget = this.appBodyEl.querySelector<HTMLElement>('[data-phone-scroll]') ?? this.appBodyEl;
    scrollTarget.scrollTop = resetToTop ? 0 : (this.scrollPositions.get(key) ?? 0);
  }

  private navigateToApp(app: PhoneAppId): void {
    this.saveCurrentScroll();
    if (this.activeApp === 'recorder' && app !== 'recorder') {
      this.stopRecorderPlayback();
    }
    if (this.activeApp === 'clock' && app !== 'clock') {
      this.handleLeaveClock();
    }
    this.activeApp = app;
    if (app !== 'messages') {
      this.activeThreadId = null;
    }
    if (app === 'clock') {
      this.reactivateAlarm0402IfPending();
    }
    this.renderBody(true, true);
  }

  private getActFlags(state: GameState): ActFlags {
    const nodeMatch = state.currentNodeId.match(/^a(\d+)_/);
    const effCap = Math.max(state.chapter, nodeMatch ? Number(nodeMatch[1]) : 0);
    const isCap21Plus = effCap >= 21;
    const isCap19Plus = isCap21Plus || effCap >= 19;
    const isCap14Plus = isCap19Plus || effCap >= 14;
    const isCap11Plus = isCap14Plus || effCap >= 11;
    const isCap9Plus = isCap11Plus || effCap >= 9;
    const isCap8Plus = isCap9Plus || effCap >= 8;
    const isAct7 = isCap8Plus || effCap >= 7;
    const isAct6 = isAct7 || effCap >= 6;
    const isAct5 = isAct6 || effCap >= 5;
    const isAct4 = isAct5 || effCap >= 4;
    const isAct3 = isAct4 || effCap >= 3;
    const isAct2 = isAct3 || effCap >= 2;
    return {
      isAct2,
      isAct3,
      isAct4,
      isAct5,
      isAct6,
      isAct7,
      isCap8Plus,
      isCap9Plus,
      isCap11Plus,
      isCap14Plus,
      isCap19Plus,
      isCap21Plus,
    };
  }

  private getWeatherSummary(
    state: GameState,
    node: StoryNode | null,
  ): { temp: string; condition: string; isUnstable: boolean } {
    const acts = this.getActFlags(state);
    const bg = node?.background ?? '';
    const loc = (node?.locationLabel ?? '').toLowerCase();
    const period = node?.period ?? state.period;

    if (acts.isAct4 && node?.atmosphere === 'subtle-aura') {
      return { temp: '—°C', condition: 'Sinal instável', isUnstable: true };
    }
    if (
      node?.atmosphere === 'subtle-aura' ||
      bg.includes('riverside_park') ||
      loc.includes('riverside')
    ) {
      return { temp: '9°C', condition: 'Neblina no rio', isUnstable: false };
    }
    if (period === 'evening' || node?.atmosphere === 'dream-night') {
      return { temp: '8°C', condition: 'Chuva noturna', isUnstable: false };
    }
    const era = getCharacterEra(state.chapter);
    if (era === 2) {
      return { temp: '4°C', condition: 'Frio seco de inverno', isUnstable: false };
    }
    if (era === 3) {
      return { temp: '13°C', condition: 'Brisa úmida de primavera', isUnstable: false };
    }
    return { temp: '11°C', condition: 'Garoa fina de outono', isUnstable: false };
  }

  private stopRecorderPlayback(): void {
    if (this.recorderTimerId !== null) {
      window.clearInterval(this.recorderTimerId);
      this.recorderTimerId = null;
    }
    this.playingClipId = null;
    this.playingLineIndex = 0;
  }

  private clearAlarm0402Timer(): void {
    if (this.alarm0402TimerId !== null) {
      window.clearTimeout(this.alarm0402TimerId);
      this.alarm0402TimerId = null;
    }
  }

  private handleLeaveClock(): void {
    this.clearAlarm0402Timer();
    if (this.alarm0402ShouldRelockOnReturn) {
      this.alarm0402PendingReactivation = true;
      this.alarm0402ShouldRelockOnReturn = false;
    }
  }

  private reactivateAlarm0402IfPending(): void {
    if (!this.alarm0402PendingReactivation || !this.currentState) return;
    if (!this.getActFlags(this.currentState).isAct3) return;
    this.alarm0402Enabled = true;
    this.alarm0402StatusNote = 'reactivated';
    this.alarm0402PendingReactivation = false;
    this.alarm0402ShouldRelockOnReturn = false;
    this.options.audio.unlock();
    this.options.audio.playMemoryGlitch?.();
  }

  private extractClock(state: GameState, node: StoryNode | null): string {
    const raw = node?.timeLabel ?? '';
    const match = raw.match(/\b(\d{1,2}:\d{2})\b/);
    if (match) return match[1].padStart(5, '0');
    const period = node?.period ?? state.period;
    if (period === 'school') return '10:15';
    if (period === 'afternoon') return '15:40';
    if (period === 'evening') return '21:15';
    return '07:45';
  }

  private getBatteryPercent(state: GameState, node: StoryNode | null): number {
    const period = node?.period ?? state.period;
    if (period === 'evening') return 31;
    if (period === 'afternoon' || period === 'school') return 64;
    return 92;
  }

  private isAuraAtmosphere(state: GameState | null, node: StoryNode | null): boolean {
    if (node?.atmosphere === 'subtle-aura') return true;
    return state ? hasAuraRasuras(state) : false;
  }

  private computeFingerprint(state: GameState, node: StoryNode | null): string {
    const unread = this.countUnreadMessages(this.getAugmentedThreads(state), this.currentSeenIds);
    const inspected = Object.keys(state.inspectedHotspots)
      .filter((k) => state.inspectedHotspots[k])
      .sort()
      .join(',');
    const flagsKey = Object.keys(state.flags)
      .filter((k) => state.flags[k])
      .sort()
      .join(',');
    const s = this.options.audio.getSettings();
    const preset = (this.options.audio as { getMusicPreset?: () => MusicPreset }).getMusicPreset?.() ?? this.activePreset;
    const signalsKey = Array.from(this.sentContactSignals).sort().join(',');
    return [
      this.activeApp,
      this.activeThreadId ?? '',
      this.activeNotesTab,
      this.activeGalleryTab,
      state.currentNodeId,
      node?.atmosphere ?? '',
      unread,
      inspected,
      flagsKey,
      state.romance?.activePartner ?? '',
      state.romance?.brokenWith ?? '',
      state.romance?.affairPartner ?? '',
      state.romance?.betrayed ? '1' : '0',
      state.romance?.affairExposed ? '1' : '0',
      state.romance?.forgivenAfterBetrayal ? '1' : '0',
      state.chapter,
      state.day,
      state.gender,
      preset,
      s.muted ? '1' : '0',
      s.voicesEnabled ? '1' : '0',
      signalsKey,
      this.playingClipId ?? '',
      this.playingLineIndex,
      this.alarm0700Enabled ? '1' : '0',
      this.alarm0730Enabled ? '1' : '0',
      this.alarm0402Enabled ? '1' : '0',
      this.alarm0402StatusNote,
      this.selectedMood ?? '',
    ].join('|');
  }

  private renderBody(force = false, resetScroll = false): void {
    const state = this.currentState;
    if (!state) return;

    const fp = this.computeFingerprint(state, this.currentNode);
    if (!force && fp === this.lastViewFingerprint) {
      if (this.activeApp === 'audio') {
        this.syncAudioControlsInPlace();
      }
      return;
    }

    if (!resetScroll) {
      this.saveCurrentScroll();
    }
    this.lastViewFingerprint = fp;

    if (this.activeApp === 'home') {
      this.renderHome(state, this.currentNode);
    } else if (this.activeApp === 'messages') {
      this.renderMessages(state);
    } else if (this.activeApp === 'contacts') {
      this.renderContactsApp(state);
    } else if (this.activeApp === 'notes') {
      this.renderNotes(state, this.currentNode);
    } else if (this.activeApp === 'recorder') {
      this.renderRecorderApp(state);
    } else if (this.activeApp === 'clock') {
      this.renderClockApp(state, this.currentNode);
    } else if (this.activeApp === 'weather') {
      this.renderWeatherApp(state, this.currentNode);
    } else if (this.activeApp === 'audio') {
      this.renderAudioApp();
    } else if (this.activeApp === 'gallery') {
      this.renderGalleryApp(state);
    } else if (this.activeApp === 'map') {
      this.renderMapApp(state, this.currentNode);
    }

    this.restoreScroll(resetScroll);
  }

  private syncAudioControlsInPlace(): void {
    const s = this.options.audio.getSettings();
    const map: Record<AudioBusName, number> = {
      master: s.master,
      music: s.music,
      ambience: s.ambience,
      sfx: s.sfx,
      voices: s.voices,
    };
    (Object.keys(map) as AudioBusName[]).forEach((bus) => {
      const pct = Math.round(map[bus] * 100);
      const input = this.appBodyEl.querySelector<HTMLInputElement>(`[data-phone-slider="${bus}"]`);
      const label = this.appBodyEl.querySelector<HTMLElement>(`[data-phone-pct="${bus}"]`);
      if (input && document.activeElement !== input) {
        input.value = String(pct);
      }
      if (label) {
        label.textContent = `${pct}%`;
      }
    });
  }

  private renderHome(state: GameState, node: StoryNode | null): void {
    const acts = this.getActFlags(state);
    const week = acts.isCap21Plus
      ? state.chapter >= 24 ||
        state.currentNodeId.startsWith('a24_') ||
        state.currentNodeId.startsWith('a25_')
        ? 10
        : 8
      : acts.isCap11Plus
        ? 7
        : acts.isCap9Plus
          ? 6
          : acts.isAct5
            ? 5
            : acts.isAct3
              ? 4
              : acts.isAct2
                ? 2
                : 1;
    const day = acts.isAct7
      ? Math.max(31, state.day)
      : acts.isAct6
        ? Math.max(30, state.day)
        : acts.isAct5
          ? Math.max(29, state.day)
          : acts.isAct4
            ? Math.max(28, state.day)
            : acts.isAct3
              ? Math.max(22, state.day)
              : acts.isAct2
                ? Math.max(9, state.day)
                : state.day;
    const clock = this.extractClock(state, node);
    const weather = this.getWeatherSummary(state, node);
    const weatherText = `Westbridge · ${weather.temp} · ${weather.condition}`;
    const unread = this.countUnreadMessages(this.getAugmentedThreads(state), this.currentSeenIds);

    const apps: Array<{ id: Exclude<PhoneAppId, 'home'>; label: string; badge?: number }> = [
      { id: 'messages', label: 'Mensagens', badge: unread > 0 ? unread : undefined },
      { id: 'contacts', label: 'Contatos' },
      { id: 'notes', label: 'Notas' },
      { id: 'recorder', label: 'Gravador' },
      { id: 'clock', label: 'Relógio' },
      { id: 'weather', label: 'Clima' },
      { id: 'audio', label: 'Fones' },
      { id: 'gallery', label: 'Galeria' },
      { id: 'map', label: 'Mapa' },
    ];

    const era = getCharacterEra(state.chapter);
    const homeTimelineKicker =
      era === 1
        ? `Outono · Semana ${week} · Dia ${day}`
        : era === 2
          ? 'Inverno · Meses Depois'
          : 'Primavera · 1 Ano Depois';

    this.appBodyEl.innerHTML = `
      <div class="phone-home-screen">
        <section class="phone-weather-card">
          <span class="phone-day-kicker">${homeTimelineKicker}</span>
          <h2 class="phone-home-clock-big">${escapeHtml(clock)}</h2>
          <div class="phone-weather-row">
            <span>${escapeHtml(weatherText)}</span>
            <span>${escapeHtml(node?.locationLabel ?? 'Westbridge')}</span>
          </div>
        </section>

        <nav class="phone-app-grid" aria-label="Aplicativos do celular">
          ${apps
            .map(
              (app) => `
            <button class="phone-app-btn" data-phone-open-app="${app.id}" type="button">
              <span class="phone-app-tile is-${app.id}">
                ${APP_ICONS[app.id]}
                ${app.badge ? `<span class="phone-app-badge">${app.badge}</span>` : ''}
              </span>
              <span class="phone-app-label">${app.label}</span>
            </button>`,
            )
            .join('')}
        </nav>

        <div class="phone-home-foot">
          <span>[P] abrir / guardar</span>
          <span>[Esc] voltar</span>
        </div>
      </div>
    `;

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-phone-open-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const appId = btn.dataset.phoneOpenApp as PhoneAppId;
        this.options.onClickSfx();
        this.navigateToApp(appId);
      });
    });
  }

  private resolveGhostDraftTarget(
    state: GameState,
    threads: PhoneThread[],
  ): { threadId: string; recipientName: string } {
    const lucasScore =
      (state.flags.park_abriu_lucas ? 2 : 0) +
      (state.flags.noah_defendeu_lucas ? 2 : 0);
    const mayaScore = state.flags.maya_conversa_direta ? 2 : 0;
    const ethanScore =
      (state.flags.ethan_ucas_devolvido ? 2 : 0) +
      (state.flags.ethan_piada ? 1 : 0);
    const maxScore = Math.max(lucasScore, mayaScore, ethanScore);

    if (maxScore === 0 && threads.some((t) => t.id === 'olivia')) {
      return { threadId: 'olivia', recipientName: 'Olivia' };
    }
    if (lucasScore === maxScore && maxScore > 0) {
      return { threadId: 'leo', recipientName: 'Leo' };
    }
    if (mayaScore === maxScore && threads.some((t) => t.id === 'maya')) {
      return { threadId: 'maya', recipientName: 'Maya' };
    }
    if (ethanScore === maxScore && threads.some((t) => t.id === 'ethan')) {
      return { threadId: 'ethan', recipientName: 'Ethan' };
    }
    return { threadId: 'leo', recipientName: 'Leo' };
  }

  private getAugmentedThreads(state: GameState): PhoneThread[] {
    const threads = getPhoneThreads(state).map((t) => ({
      ...t,
      messages: [...t.messages],
    }));
    const acts = this.getActFlags(state);

    const datingPresets: Record<
      RomancePartnerId,
      {
        name: string;
        subtitle: string;
        initials: string;
        accent: PhoneThread['accent'];
        sender: string;
        text: string;
      }
    > = {
      olivia: {
        name: 'Olivia Bennett',
        subtitle: 'Year 12 · Westbridge College',
        initials: 'OB',
        accent: 'teal',
        sender: 'Olivia Bennett',
        text: 'cheguei em casa agora. ainda tô ouvindo aquela música do fone... dorme bem hoje, tá?',
      },
      maya: {
        name: 'Maya Collins',
        subtitle: 'Year 12 · High Street',
        initials: 'MC',
        accent: 'muted',
        sender: 'Maya Collins',
        text: 'tô aqui olhando a página do caderno. valeu por não fugir hoje. boa noite.',
      },
      ethan: {
        name: 'Ethan Parker',
        subtitle: 'Year 13 · Westbridge College',
        initials: 'EP',
        accent: 'ink',
        sender: 'Ethan Parker',
        text: 'sem piada dessa vez: foi a melhor tarde que eu tive em meses. me avisa se precisar de qualquer coisa.',
      },
      lucas: {
        name: 'Lucas Reed',
        subtitle: 'Year 12 · Westbridge College',
        initials: 'LR',
        accent: 'teal',
        sender: 'Lucas Reed',
        text: 'a ponte tava ainda mais silenciosa na volta, mas de um jeito bom. descansa, ok?',
      },
    };

    const ensurePartnerThread = (id: RomancePartnerId): PhoneThread => {
      const existing = threads.find((t) => t.id === id);
      if (existing) return existing;
      const preset = datingPresets[id];
      const created: PhoneThread = {
        id,
        name: preset.name,
        subtitle: preset.subtitle,
        initials: preset.initials,
        accent: preset.accent,
        messages: [],
      };
      threads.push(created);
      return created;
    };

    const pushUniqueMessage = (
      thread: PhoneThread,
      msg: PhoneThread['messages'][number],
    ): void => {
      if (!thread.messages.some((m) => m.id === msg.id)) {
        thread.messages.push(msg);
      }
    };

    const isDating = Boolean(state.flags['romance_namorando'] || state.romance?.activePartner);
    const activePartnerId: RomancePartnerId =
      state.romance?.activePartner ?? resolveAct4Partner(state);
    const primaryPartnerId: RomancePartnerId =
      state.romance?.activePartner ?? state.romance?.brokenWith ?? activePartnerId;

    if (isDating) {
      const preset = datingPresets[activePartnerId];
      const thread = ensurePartnerThread(activePartnerId);
      pushUniqueMessage(thread, {
        id: `romance_dating_${activePartnerId}_1922`,
        sender: preset.sender,
        text: preset.text,
        time: 'Sáb · 19:22',
      });
    }

    if (acts.isCap8Plus) {
      const partnerThread = ensurePartnerThread(primaryPartnerId);
      pushUniqueMessage(partnerThread, {
        id: `cap8_unremembered_2357_${primaryPartnerId}`,
        sender: 'Você',
        fromMe: true,
        text: 'não fecha a porta ainda, eu tô tentando explicar',
        time: 'Qui · 23:57',
      });

      if (state.flags.a8_familia_aliada) {
        const familyThread = threads.find((t) => t.id === 'casa_westbridge');
        if (familyThread) {
          pushUniqueMessage(familyThread, {
            id: 'a8_mae_morning_care',
            sender: 'Mãe',
            text: 'deixei café passado na garrafa térmica e torrada coberta na bancada. se precisar descansar mais um pouco antes do College, me avisa que eu ligo na secretaria.',
            time: 'Sem 5 · 07:12',
          });
        }
      }
    }

    if (state.flags.romance_ciumes_ativo || state.flags.a9_escondeu_encontro) {
      const preset = datingPresets[primaryPartnerId];
      const partnerThread = ensurePartnerThread(primaryPartnerId);
      pushUniqueMessage(partnerThread, {
        id: `romance_jealousy_${primaryPartnerId}`,
        sender: preset.sender,
        text: 'vi você saindo do café mais tarde... custa responder?',
        time: 'Sex · 17:12',
      });
    }

    const betrayed = Boolean(state.flags.romance_traiu || state.romance?.betrayed);
    if (betrayed) {
      const affairPartnerId =
        state.romance?.affairPartner ??
        (state.romance?.activePartner || state.romance?.brokenWith
          ? resolveSecondaryPartner(state)
          : null);
      if (affairPartnerId && affairPartnerId !== primaryPartnerId) {
        const affairPreset = datingPresets[affairPartnerId];
        const affairThread = ensurePartnerThread(affairPartnerId);
        affairThread.subtitle = 'Conversa ocultada · mensagens apagadas';
        pushUniqueMessage(affairThread, {
          id: `romance_affair_deleted_${affairPartnerId}`,
          sender: `${affairPreset.sender} (Arquivada)`,
          text: '[trecho apagado] ...tira essa notificação da tela antes que alguém veja.',
          time: 'Oculta · 01:18',
        });
      }
    }

    const betrayalExposed = Boolean(
      state.flags.romance_traicao_descoberta || state.romance?.affairExposed,
    );
    const brokenUp = Boolean(state.flags.romance_terminou);
    if (betrayalExposed || brokenUp) {
      const hurtPartnerId = state.romance?.brokenWith ?? primaryPartnerId;
      const hurtPreset = datingPresets[hurtPartnerId];
      const hurtThread = ensurePartnerThread(hurtPartnerId);
      pushUniqueMessage(hurtThread, {
        id: `romance_confront_${hurtPartnerId}_${betrayalExposed ? 'exposed' : 'breakup'}`,
        sender: hurtPreset.sender,
        text: betrayalExposed
          ? 'eu vi o que você apagou. não me pede pra fingir que foi só cansaço — para de mentir pra mim.'
          : 'cansei de bater na mesma porta fechada e receber silêncio de volta. a gente para por aqui.',
        time: 'Sáb · 09:42',
      });
    }

    if (state.flags.romance_perdoado || state.romance?.forgivenAfterBetrayal) {
      const rebuildPartnerId = state.romance?.activePartner ?? primaryPartnerId;
      const rebuildPreset = datingPresets[rebuildPartnerId];
      const rebuildThread = ensurePartnerThread(rebuildPartnerId);
      pushUniqueMessage(rebuildThread, {
        id: `romance_forgiven_rebuild_${rebuildPartnerId}`,
        sender: rebuildPreset.sender,
        text: 'ainda dói e eu não consigo confiar no automático como antes. mas tô aqui tentando reconstruir devagar, um dia de cada vez.',
        time: 'Recente · 20:15',
      });
    }

    if (
      state.chapter > 17 ||
      Boolean(state.flags.grief_vo_helena) ||
      Boolean(state.flags.grief_supported_family)
    ) {
      const familyThread = threads.find((t) => t.id === 'casa_westbridge');
      if (familyThread) {
        pushUniqueMessage(familyThread, {
          id: 'cap17_mae_grief_vo_helena',
          sender: 'Mãe',
          text: state.flags.grief_supported_family
            ? 'passei no seu quarto antes de sair pro turno e deixei a foto antiga da vó Helena guardada dentro do livro da estante. obrigada por ter segurado firme com a gente aqui em casa ontem à noite; quando voltar, a chaleira vai estar no fogão.'
            : 'passei no seu quarto antes de sair pro turno e deixei a foto antiga da vó Helena guardada dentro do livro da estante. não precisa ter pressa pra falar hoje; quando voltar, a chaleira vai estar no fogão.',
          time: 'Inverno · 06:18',
        });
      }
    }

    if (
      state.chapter > 20 ||
      Boolean(state.flags.grief_arthur) ||
      Boolean(state.flags.grief_arthur_honored)
    ) {
      const checkInId: RomancePartnerId = primaryPartnerId;
      const checkInPreset = datingPresets[checkInId];
      const checkInThread = ensurePartnerThread(checkInId);
      const aloneWord = state.gender === 'fem' ? 'sozinha' : 'sozinho';
      const honoredArthur = Boolean(state.flags.grief_arthur_honored);
      const supportedFamily = Boolean(state.flags.grief_supported_family);
      const checkInByPartner: Record<RomancePartnerId, string> = {
        olivia: honoredArthur
          ? 'vi o bilhete e as flores brancas na porta do Corner Coffee agora cedo. obrigada por ter me contado do Arthur em vez de segurar tudo no escuro. se quiser companhia ou só silêncio depois do College, tô por perto.'
          : 'acabei de passar em frente ao Corner Coffee e vi a fita na porta e as flores na calçada. sinto muito mesmo pelo Arthur. se você precisar de companhia ou só de silêncio depois do College, tô por perto.',
        lucas: honoredArthur
          ? `passei pela High Street agora cedo e vi as flores brancas no degrau do Corner Coffee. ainda bem que você não deixou o adeus ao Arthur passar em branco... se não quiser ficar ${aloneWord} hoje depois do College, me avisa que eu passo aí.`
          : `passei pela High Street agora cedo e vi a fita preta e as flores na porta do Corner Coffee. fiquei sabendo do Arthur... se não quiser ficar ${aloneWord} hoje depois do College, me avisa que eu passo aí.`,
        maya: honoredArthur
          ? 'passei na High Street mais cedo e vi os papéis e as flores na porta do Corner Coffee. o Arthur sempre guardou um canto quente pra gente lá dentro... obrigada por ter honrado isso. se quiser aparecer no ateliê depois do College sem precisar falar nada, a porta tá aberta.'
          : 'acabei de ver a vitrine fechada do Corner Coffee e a fita na porta. o Arthur merecia bem mais tempo com a gente... se não quiser ir direto pra casa depois do College, aparece no ateliê, mesmo que seja só pra ficar em silêncio.',
        ethan: honoredArthur
          ? `vi a fita preta na porta do Corner Coffee e as flores no degrau quando desci do ônibus. ainda bem que você deixou um sinal lá pro Arthur — ele fazia a High Street parecer menos fria. se não quiser voltar ${aloneWord} hoje depois do College, me dá um toque.`
          : 'passei pelo Corner Coffee hoje cedo e vi a porta fechada com a fita na maçaneta. custei a acreditar no que aconteceu com o Arthur. se precisar de alguém pra caminhar junto depois do College, sem piada nem cobrança, tô aqui.',
      };
      const familyCareTail = supportedFamily
        ? ' sei que sua casa já carregou peso demais nesses últimos meses também.'
        : '';
      pushUniqueMessage(checkInThread, {
        id: `cap20_grief_arthur_${checkInId}`,
        sender: checkInPreset.sender,
        text: `${checkInByPartner[checkInId]}${familyCareTail}`,
        time: 'Primavera · 08:14',
      });
    }

    return threads;
  }

  private countUnreadMessages(threads: PhoneThread[], seenMsgIds: Set<string>): number {
    let unread = 0;
    for (const thread of threads) {
      for (const msg of thread.messages) {
        if (!msg.fromMe && !seenMsgIds.has(msg.id)) {
          unread += 1;
        }
      }
    }
    return unread;
  }

  private renderMessages(state: GameState): void {
    const threads = this.getAugmentedThreads(state);

    if (this.activeThreadId) {
      const thread = threads.find((t) => t.id === this.activeThreadId);
      if (thread) {
        this.renderChatView(state, thread);
        return;
      }
      this.activeThreadId = null;
    }

    const acts = this.getActFlags(state);
    const weekLabel = acts.isCap21Plus
      ? 'PRIMAVERA · ATO V'
      : acts.isCap19Plus
        ? 'PRIMAVERA · 1 ANO'
        : acts.isCap11Plus
          ? 'INVERNO'
          : acts.isCap9Plus
            ? 'OUTONO · SEM 6'
            : acts.isAct5
              ? 'SEM 5'
              : acts.isAct4
                ? 'SEM 4 · SÁB'
                : acts.isAct3
                  ? 'SEM 4'
                  : acts.isAct2
                    ? 'SEM 2'
                    : 'SEM 1';

    const showAct4GhostDraft = state.currentNodeId.startsWith('a4_');
    const ghostTarget = showAct4GhostDraft ? this.resolveGhostDraftTarget(state, threads) : null;
    const ghostDraftText = `Rascunho · 03:41: desculpa se eu parecer ${
      state.gender === 'fem' ? 'estranha' : 'estranho'
    } hoje, acho que não dormi de verdade.`;

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Mensagens</h3>
          <p class="phone-subhead-sub">${threads.length} conversas</p>
        </div>
        <span class="phone-subhead-pill">${weekLabel}</span>
      </div>
      <div class="phone-threads-list" data-phone-scroll>
        ${
          ghostTarget
            ? `<div class="phone-ghost-draft-banner" role="note">
                <span class="phone-ghost-draft-meta">Para: ${escapeHtml(ghostTarget.recipientName)} · Não enviado</span>
                <p class="phone-ghost-draft-copy">${escapeHtml(ghostDraftText)}</p>
              </div>`
            : ''
        }
        ${threads
          .map((t) => {
            const unread = t.messages.filter((m) => !m.fromMe && !this.currentSeenIds.has(m.id)).length;
            const last = t.messages[t.messages.length - 1];
            const hasDatingMsg = Boolean(last?.id.startsWith('romance_dating_'));
            const previewText =
              ghostTarget && t.id === ghostTarget.threadId && !hasDatingMsg
                ? ghostDraftText
                : last
                  ? last.text
                  : t.subtitle;
            return `
              <button class="phone-thread-row" data-phone-thread="${escapeHtml(t.id)}" type="button">
                <span class="phone-avatar" data-accent="${t.accent}">${escapeHtml(t.initials)}</span>
                <span class="phone-thread-meta">
                  <span class="phone-thread-name">${escapeHtml(t.name)}</span>
                  <span class="phone-thread-preview">${escapeHtml(previewText)}</span>
                </span>
                ${unread > 0 ? `<span class="phone-unread-count">${unread}</span>` : '<span></span>'}
              </button>`;
          })
          .join('')}
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-phone-thread]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const threadId = btn.dataset.phoneThread;
        if (!threadId) return;
        this.options.onClickSfx();
        const chosen = threads.find((t) => t.id === threadId);
        if (chosen) {
          this.markThreadRead(chosen);
        }
        this.saveCurrentScroll();
        this.activeThreadId = threadId;
        this.renderBody(true, true);
      });
    });
  }

  private markThreadRead(thread: PhoneThread): void {
    const newlyRead: string[] = [];
    for (const msg of thread.messages) {
      if (!msg.fromMe && !this.currentSeenIds.has(msg.id)) {
        this.currentSeenIds.add(msg.id);
        newlyRead.push(msg.id);
      }
    }
    if (newlyRead.length > 0) {
      this.options.onMarkMessagesRead(newlyRead);
      if (this.currentState) {
        this.updatePeekBadge(this.currentState, this.currentSeenIds);
      }
    }
  }

  private updatePeekBadge(state: GameState, seenMsgIds: Set<string>): void {
    const threads = this.getAugmentedThreads(state);
    const unreadCount = this.countUnreadMessages(threads, seenMsgIds);
    if (unreadCount > 0) {
      const firstUnread = threads.find((t) =>
        t.messages.some((m) => !m.fromMe && !seenMsgIds.has(m.id)),
      );
      const shortName = firstUnread ? firstUnread.name.split(' ')[0] : 'Msg';
      this.peekBadgeEl.textContent = `${shortName} · ${unreadCount} ${unreadCount === 1 ? 'nova' : 'novas'}`;
      this.peekBadgeEl.classList.add('has-unread');
    } else {
      this.peekBadgeEl.textContent = 'Celular · [P]';
      this.peekBadgeEl.classList.remove('has-unread');
    }
  }

  private renderChatView(state: GameState, thread: PhoneThread): void {
    this.markThreadRead(thread);

    const auraRasuras = hasAuraRasuras(state);
    const isAct4Node = state.currentNodeId.startsWith('a4_');
    const ghostTarget = isAct4Node
      ? this.resolveGhostDraftTarget(state, this.getAugmentedThreads(state))
      : null;
    const oliviaProx =
      state.relationships.olivia?.protagonist?.proximity ??
      state.relationships.protagonist?.olivia?.proximity;
    const showDraft =
      thread.id === 'leo' ||
      (thread.id === 'olivia' &&
        (oliviaProx === 'distant' || oliviaProx === 'guarded' || auraRasuras));

    let draftHtml = '';
    if (ghostTarget && thread.id === ghostTarget.threadId) {
      draftHtml = `<div class="phone-draft-bar is-ghost-draft">${escapeHtml(
        `Rascunho · 03:41: desculpa se eu parecer ${
          state.gender === 'fem' ? 'estranha' : 'estranho'
        } hoje, acho que não dormi de verdade.`,
      )}</div>`;
    } else if (showDraft) {
      const normalDraft =
        thread.id === 'leo'
          ? 'Rascunho: "tá chovendo desde que a gente chegou..."'
          : 'Rascunho: "valeu por ter indicado a cantina mais cedo..."';
      const auraDraft =
        thread.id === 'leo'
          ? 'Rascunho riscado: "esquece, vocês já estão ocupados aí"'
          : 'Rascunho riscado: "melhor não mandar nada, ela já tem o grupo dela"';

      draftHtml = auraRasuras
        ? `<div class="phone-draft-bar is-aura-draft"><span class="phone-draft-strike">${escapeHtml(auraDraft)}</span></div>`
        : `<div class="phone-draft-bar">${escapeHtml(normalDraft)}</div>`;
    } else {
      draftHtml = `<div class="phone-draft-bar">Westbridge · Somente leitura</div>`;
    }

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-list type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">${escapeHtml(thread.name)}</h3>
          <p class="phone-subhead-sub">${escapeHtml(thread.subtitle)}</p>
        </div>
      </div>
      <div class="phone-chat-stream" data-phone-scroll>
        ${thread.messages
          .map(
            (msg) => `
          <article class="phone-msg-bubble${msg.fromMe ? ' is-me' : ''}">
            <div class="phone-msg-top">
              <span>${escapeHtml(msg.sender)}</span>
              <span>${escapeHtml(msg.time)}</span>
            </div>
            <p class="phone-msg-text">${escapeHtml(msg.text)}</p>
          </article>`,
          )
          .join('')}
      </div>
      ${draftHtml}
    `;

    this.appBodyEl.querySelector('[data-phone-back-list]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.saveCurrentScroll();
      this.activeThreadId = null;
      this.renderBody(true, false);
    });
  }

  private buildActVReflectionNoteHtml(state: GameState, node: StoryNode | null): string {
    const endingLines: Record<NonNullable<StoryNode['endingId']>, { title: string; body: string }> = {
      ancora: {
        title: 'Desfecho · Âncora no chão firme',
        body: 'Eu não precisei apagar a cidade antiga para caber aqui. Tem quem segure a porta aberta sem que eu precise sumir do lado de fora.',
      },
      eco_compartilhado: {
        title: 'Desfecho · Eco compartilhado',
        body: 'O peso não desapareceu de uma hora para outra, mas pela primeira vez não sou só eu ouvindo o corredor respirar dentro da casa.',
      },
      cinzas_no_bolso: {
        title: 'Desfecho · Cinzas no bolso',
        body: 'Eu quis manter duas portas abertas ao mesmo tempo e acabei ficando com a chave fria das duas na mão.',
      },
      vidro_fechado: {
        title: 'Desfecho · Vidro fechado',
        body: 'A chuva continua do lado de fora da janela. Dá para continuar vivendo assim — inteiro o bastante para andar, fechado o bastante para não sentir.',
      },
      corredor_sem_fim: {
        title: 'Desfecho · Corredor sem fim',
        body: 'Se eu não abrir nenhuma fresta agora, amanhã de manhã o quarto vai ter exatamente o mesmo silêncio das quatro e dois.',
      },
      mala_pronta: {
        title: 'Desfecho · Mala pronta',
        body: 'Talvez partir de novo seja só o único jeito que eu ainda sei usar quando uma casa começa a pedir que eu fique.',
      },
    };

    const ending = node?.endingId ? endingLines[node.endingId] : null;
    if (ending) {
      return `<article class="phone-note-card">
          <div class="phone-note-top">
            <span class="phone-note-tag">Ato V · Final</span>
            <span class="phone-note-time">Cap. 25</span>
          </div>
          <h4 class="phone-note-title">${escapeHtml(ending.title)}</h4>
          <p class="phone-note-body">${escapeHtml(ending.body)}</p>
        </article>`;
    }

    const bondClause = state.flags.romance_perdoado
      ? 'O que quebrou ainda deixa marca, mas estamos tentando caminhar sem esconder o estrago.'
      : state.flags.romance_terminou || state.flags.romance_traiu || state.romance?.betrayed
        ? 'O silêncio no celular pesa mais do que o corredor da casa agora.'
        : state.flags.romance_namorando || state.romance?.activePartner
          ? 'Ainda há alguém esperando resposta do outro lado da cidade quando o dia aperta.'
          : `Sigo contando os passos ${
              state.gender === 'fem' ? 'sozinha' : 'sozinho'
            } entre o College e a High Street.`;

    const familyClause = state.flags.a8_familia_aliada
      ? 'Pelo menos dentro de casa não preciso mais fingir que está tudo inteiro.'
      : 'Dentro de casa a mesa ainda parece um lugar emprestado.';

    return `<article class="phone-note-card">
        <div class="phone-note-top">
          <span class="phone-note-tag">Ato V</span>
          <span class="phone-note-time">Primavera · Reflexão</span>
        </div>
        <h4 class="phone-note-title">${escapeHtml('Ato V — O que sobrou depois das 04:02')}</h4>
        <p class="phone-note-body">${escapeHtml(`${bondClause} ${familyClause}`)}</p>
      </article>`;
  }

  private renderNotes(state: GameState, node: StoryNode | null): void {
    const entries: NotebookEntry[] = getNotebookEntries(state);
    const weekCount = entries.filter((e) => e.section === 'week').length;
    const peopleCount = entries.filter((e) => e.section === 'people').length;
    const filtered = entries.filter((e) => e.section === this.activeNotesTab);
    const isSubtleAura = node?.atmosphere === 'subtle-aura';
    const acts = this.getActFlags(state);
    const isAct7 = acts.isAct7;
    const isAct6 = acts.isAct6;
    const isAct5 = acts.isAct5;
    const isAct4 = acts.isAct4;
    const isAct3Or4 = acts.isAct3;
    const weekTabLabel = acts.isCap21Plus
      ? 'Primavera · Ato V'
      : acts.isCap19Plus
        ? 'Primavera'
        : acts.isCap11Plus
          ? 'Inverno'
          : isAct5
            ? 'Semana 1–5'
            : isAct3Or4
              ? 'Semana 1–4'
              : 'Semana 1–2';

    const show0402Revelation = Boolean(state.flags.a8_verdade_0402 || acts.isCap9Plus);
    const revelationNote0402Html = show0402Revelation
      ? `<article class="phone-note-card">
          <div class="phone-note-top">
            <span class="phone-note-tag">04:02</span>
            <span class="phone-note-time">Cap. 8 · Memória destravada</span>
          </div>
          <h4 class="phone-note-title">${escapeHtml(
            '04:02 — O minuto em que o trem saiu da cidade antiga',
          )}</h4>
          <p class="phone-note-body">${escapeHtml(
            'Não era presságio desta casa nem alarme inventado. Foi o minuto exato em que a partida aconteceu sob chuva fechada — e metade de mim ficou parada no meio-fio tentando não desaparecer.',
          )}</p>
        </article>`
      : '';

    const actVReflectionNoteHtml = acts.isCap21Plus
      ? this.buildActVReflectionNoteHtml(state, node)
      : '';

    const ghostNoteCap3Html = isAct3Or4
      ? `<article class="phone-note-card is-ghost-note">
          <div class="phone-note-top">
            <span class="phone-note-tag is-ghost">Rascunho</span>
            <span class="phone-note-time">03:17 · Salva automaticamente</span>
          </div>
          <p class="phone-note-body is-ghost-italic">${escapeHtml(
            `03:17 — não lembro de ter aberto este bloco. se alguém perguntar por que eu fiquei ${
              state.gender === 'fem' ? 'calada' : 'calado'
            } no corredor, diz que foi cansaço.`,
          )}</p>
        </article>`
      : '';

    const ghostNoteCap4Html = isAct4
      ? `<article class="phone-note-card is-ghost-note">
          <div class="phone-note-top">
            <span class="phone-note-tag is-ghost">Rascunho</span>
            <span class="phone-note-time">04:02 · Salva automaticamente</span>
          </div>
          <p class="phone-note-body is-ghost-italic">${escapeHtml(
            '04:02 — não adianta andar mais rápido no corredor. o quadro já estava torto antes de eu chegar.',
          )}</p>
        </article>`
      : '';

    const ghostNoteCap5Html = isAct5
      ? `<article class="phone-note-card is-ghost-note">
          <div class="phone-note-top">
            <span class="phone-note-tag is-ghost">Rascunho</span>
            <span class="phone-note-time">04:02 · Salva automaticamente</span>
          </div>
          <p class="phone-note-body is-ghost-italic">${escapeHtml(
            '04:02 — alarme desligado. o prego ficou na parede.',
          )}</p>
        </article>`
      : '';

    const ghostNoteCap6Html = isAct6
      ? `<article class="phone-note-card is-ghost-note">
          <div class="phone-note-top">
            <span class="phone-note-tag is-ghost">Rascunho</span>
            <span class="phone-note-time">23:46 · Salva automaticamente</span>
          </div>
          <p class="phone-note-body is-ghost-italic">${escapeHtml(
            '23:46 — você trancou a porta por dentro, mas o chão perto da janela ainda tá molhado.',
          )}</p>
        </article>`
      : '';

    const ghostNoteCap7Html = isAct7
      ? `<article class="phone-note-card is-ghost-note">
          <div class="phone-note-top">
            <span class="phone-note-tag is-ghost">Rascunho</span>
            <span class="phone-note-time">23:57 · Salva automaticamente</span>
          </div>
          <p class="phone-note-body is-ghost-italic">${escapeHtml(
            '23:57 — dois toques na madeira. não abre a janela ainda.',
          )}</p>
        </article>`
      : '';

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Notas</h3>
          <p class="phone-subhead-sub">${entries.length} ${entries.length === 1 ? 'registro' : 'registros'}</p>
        </div>
      </div>
      <div class="phone-tabs-row" role="tablist">
        <button class="phone-tab-btn${this.activeNotesTab === 'week' ? ' is-active' : ''}" data-notes-tab="week" type="button">
          ${weekTabLabel} (${weekCount})
        </button>
        <button class="phone-tab-btn${this.activeNotesTab === 'people' ? ' is-active' : ''}" data-notes-tab="people" type="button">
          Pessoas (${peopleCount})
        </button>
      </div>
      <div class="phone-notes-paper" data-phone-scroll>
        ${
          isSubtleAura
            ? `<div class="phone-note-pinned-aura">você anota tudo pra fingir que pertence a algum lugar aqui.</div>`
            : ''
        }
        ${actVReflectionNoteHtml}
        ${revelationNote0402Html}
        ${isAct7 ? ghostNoteCap7Html : isAct6 ? ghostNoteCap6Html : isAct5 ? ghostNoteCap5Html : isAct4 ? ghostNoteCap4Html : ghostNoteCap3Html}
        ${filtered
          .map(
            (entry) => `
          <article class="phone-note-card">
            <div class="phone-note-top">
              <span class="phone-note-tag${entry.section === 'people' ? ' is-people' : ''}">${escapeHtml(entry.tag)}</span>
              <span class="phone-note-time">${escapeHtml(entry.timestamp)}</span>
            </div>
            <h4 class="phone-note-title">${escapeHtml(entry.title)}</h4>
            <p class="phone-note-body${entry.auraStrike ? ' is-struck' : ''}">${escapeHtml(entry.body)}</p>
            ${entry.auraNote ? `<div class="phone-note-rasura">${escapeHtml(entry.auraNote)}</div>` : ''}
          </article>`,
          )
          .join('')}
        ${isAct7 ? `${ghostNoteCap6Html}${ghostNoteCap5Html}${ghostNoteCap4Html}${ghostNoteCap3Html}` : isAct6 ? `${ghostNoteCap5Html}${ghostNoteCap4Html}${ghostNoteCap3Html}` : isAct5 ? `${ghostNoteCap4Html}${ghostNoteCap3Html}` : isAct4 ? ghostNoteCap3Html : ''}
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-notes-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.notesTab as NotebookSection;
        if (nextTab === this.activeNotesTab) return;
        this.options.onClickSfx();
        this.saveCurrentScroll();
        this.activeNotesTab = nextTab;
        this.renderBody(true, true);
      });
    });
  }

  private renderAudioApp(): void {
    const s = this.options.audio.getSettings();
    const currentPreset =
      (this.options.audio as { getMusicPreset?: () => MusicPreset }).getMusicPreset?.() ??
      this.activePreset;

    const sliders: Array<{ key: AudioBusName; label: string; value: number }> = [
      { key: 'master', label: 'Geral', value: s.master },
      { key: 'music', label: 'Música', value: s.music },
      { key: 'ambience', label: 'Ambiente', value: s.ambience },
      { key: 'sfx', label: 'Efeitos', value: s.sfx },
    ];

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Fones</h3>
          <p class="phone-subhead-sub">Trilha & ambiente de Westbridge</p>
        </div>
      </div>
      <div class="phone-audio-body" data-phone-scroll>
        <div>
          <p class="phone-section-kicker">Modo de escuta</p>
          <div class="phone-preset-grid">
            ${MUSIC_PRESET_BUTTONS.map(
              (p) => `
              <button class="phone-preset-btn${currentPreset === p.id ? ' is-active' : ''}" data-phone-preset="${p.id}" type="button">
                ${escapeHtml(p.label)}
              </button>`,
            ).join('')}
          </div>
        </div>

        <div>
          <p class="phone-section-kicker">Níveis</p>
          <div class="phone-sliders-box">
            ${sliders
              .map((item) => {
                const pct = Math.round(item.value * 100);
                return `
                  <label class="phone-slider-row">
                    <span>${item.label}</span>
                    <input class="phone-slider-input" type="range" min="0" max="100" value="${pct}" data-phone-slider="${item.key}" aria-label="Volume de ${item.label}" />
                    <span class="phone-slider-pct" data-phone-pct="${item.key}">${pct}%</span>
                  </label>`;
              })
              .join('')}
          </div>
        </div>

        <div class="phone-audio-actions">
          <button class="phone-audio-toggle-btn${s.muted ? ' is-muted' : ''}" data-phone-mute type="button">
            ${s.muted ? 'Som: Mudo' : 'Som: Ativo'}
          </button>
        </div>
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-phone-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.phonePreset as MusicPreset;
        this.options.audio.unlock();
        this.options.onClickSfx();
        this.activePreset = preset;
        (this.options.audio as { setMusicPreset?: (p: MusicPreset) => void }).setMusicPreset?.(preset);
        this.renderBody(true, false);
      });
    });

    this.appBodyEl.querySelectorAll<HTMLInputElement>('[data-phone-slider]').forEach((input) => {
      input.addEventListener('input', () => {
        this.options.audio.unlock();
        const bus = input.dataset.phoneSlider as AudioBusName;
        const pct = Number(input.value);
        this.options.audio.setVolume(bus, pct / 100);
        const pctEl = this.appBodyEl.querySelector<HTMLElement>(`[data-phone-pct="${bus}"]`);
        if (pctEl) pctEl.textContent = `${Math.round(pct)}%`;
      });
    });

    this.appBodyEl.querySelector('[data-phone-mute]')?.addEventListener('click', () => {
      this.options.audio.unlock();
      const muted = this.options.audio.toggleMute();
      if (!muted) this.options.onClickSfx();
      this.renderBody(true, false);
    });

    this.appBodyEl.querySelector('[data-phone-voices]')?.addEventListener('click', () => {
      this.options.audio.unlock();
      const next = !this.options.audio.getVoicesEnabled();
      this.options.audio.setVoicesEnabled(next);
      this.options.onClickSfx();
      this.renderBody(true, false);
    });
  }

  private buildUnlockedPhotos(state: GameState): CameraPhotoItem[] {
    const hasHotspot = (flag: string, id: string): boolean =>
      Boolean(state.flags[flag] || state.inspectedHotspots[id]);

    const photos: CameraPhotoItem[] = [];

    if (hasHotspot('inspected_caixas', 'caixas')) {
      photos.push({
        id: 'photo_caixas',
        title: 'Caixas da sala',
        caption: 'Etiqueta apressada perto do aquecedor.',
        src: './art/bg_living_room.png',
        pos: '18% 72%',
        scale: 'scale(1.45)',
      });
    }
    if (hasHotspot('inspected_janela', 'janela')) {
      photos.push({
        id: 'photo_janela',
        title: 'Janela de guilhotina',
        caption: 'Garoa fina sobre os telhados de ardósia.',
        src: './art/bg_living_room.png',
        pos: '52% 28%',
        scale: 'scale(1.45)',
      });
    }
    if (hasHotspot('inspected_canecas', 'canecas')) {
      photos.push({
        id: 'photo_canecas',
        title: 'Canecas na mesa de centro',
        caption: 'Uma terracota da mudança, outra clara da primeira noite.',
        src: './art/bg_living_room.png',
        pos: '80% 62%',
        scale: 'scale(1.5)',
      });
    }
    if (hasHotspot('inspected_quadro', 'quadro_parede')) {
      photos.push({
        id: 'photo_quadro',
        title: 'Quadro em cima da caixa',
        caption: 'Ainda no plástico-bolha, esperando prego.',
        src: './art/bg_living_room.png',
        pos: '32% 58%',
        scale: 'scale(1.45)',
      });
    }
    if (hasHotspot('inspected_corner_coffee', 'corner_coffee')) {
      photos.push({
        id: 'photo_corner',
        title: 'Corner Coffee',
        caption: 'Luz quente atrás da vitrine embaçada.',
        src: './art/bg_westbridge_street.png',
        pos: '26% 52%',
        scale: 'scale(1.4)',
      });
    }
    if (hasHotspot('inspected_estacao_placa', 'estacao_placa')) {
      photos.push({
        id: 'photo_estacao',
        title: 'Placa da Estação',
        caption: '400 metros até os trilhos de volta.',
        src: './art/bg_westbridge_street.png',
        pos: '78% 30%',
        scale: 'scale(1.45)',
      });
    }
    if (hasHotspot('inspected_mural_cafe', 'mural_cafe')) {
      photos.push({
        id: 'photo_mural',
        title: 'Mural do café',
        caption: 'Recados, bicicleta usada e terça de quiz.',
        src: './art/bg_westbridge_street.png',
        pos: '22% 48%',
        scale: 'scale(1.5)',
      });
    }
    if (hasHotspot('inspected_vitrine_chuva', 'vitrine_chuva')) {
      photos.push({
        id: 'photo_vitrine',
        title: 'Vitrine sob a chuva',
        caption: 'Toldo pingando no meio-fio da High Street.',
        src: './art/bg_westbridge_street.png',
        pos: '66% 46%',
        scale: 'scale(1.45)',
      });
    }
    if (hasHotspot('inspected_banco', 'banco_rua')) {
      photos.push({
        id: 'photo_banco',
        title: 'Banco da calçada',
        caption: 'Ripas molhadas e folhas de plátano.',
        src: './art/bg_westbridge_street.png',
        pos: '64% 72%',
        scale: 'scale(1.45)',
      });
    }
    if (state.chapter >= 2 || state.currentNodeId.includes('college') || state.flags.olivia_sabe_mudanca) {
      photos.push({
        id: 'photo_college',
        title: 'Pátio do College',
        caption: 'Tijolo vermelho e marquise do Bloco B.',
        src: './art/bg_college.png',
        pos: '50% 45%',
        scale: 'scale(1.2)',
      });
    }

    // 1 blurred old-city memory photo always preserved
    photos.push({
      id: 'photo_old_city',
      title: 'Cidade Antiga',
      caption: 'Foto tremida da última tarde antes das caixas.',
      src: './art/bg_westbridge_street.png',
      pos: '42% 38%',
      scale: 'scale(1.3)',
      blurredMemory: true,
    });

    return photos;
  }

  private getPhoneEraBadge(chapter: number): { shortLabel: string; fullLabel: string } {
    const era = getCharacterEra(chapter);
    const shortLabel = era === 1 ? 'Outono' : era === 2 ? 'Inverno' : 'Primavera · 1 Ano';
    return { shortLabel, fullLabel: getEraLabel(era) };
  }

  private renderGalleryApp(state: GameState): void {
    const photos = this.buildUnlockedPhotos(state);
    const eraBadge = this.getPhoneEraBadge(state.chapter);
    const castEntries: Array<{ id: Exclude<CharacterId, 'narrator' | 'aura'>; name: string }> = [
      { id: 'protagonist', name: 'Você' },
      { id: 'mother', name: 'Mãe' },
      { id: 'father', name: 'Pai' },
      { id: 'sister', name: 'Irmã' },
      { id: 'olivia', name: 'Olivia' },
      { id: 'ethan', name: 'Ethan' },
      { id: 'maya', name: 'Maya' },
    ];
    if (this.getActFlags(state).isAct3) {
      castEntries.push(
        { id: 'chloe', name: 'Chloe' },
        { id: 'noah', name: 'Noah' },
        { id: 'lucas', name: 'Lucas' },
      );
    }
    const castSprites = castEntries.map((c) => ({
      name: c.name,
      src: resolveCharacterSprite(c.id, state.gender, state.chapter),
    }));

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Galeria</h3>
          <p class="phone-subhead-sub">${
            this.activeGalleryTab === 'camera'
              ? `${photos.length} registros guardados`
              : `${castSprites.length} retratos em pixel-art`
          }</p>
        </div>
        <span class="phone-subhead-pill" title="${escapeHtml(eraBadge.fullLabel)}">${escapeHtml(eraBadge.shortLabel)}</span>
      </div>
      <div class="phone-gallery-tabs" role="tablist">
        <button class="phone-gal-tab${this.activeGalleryTab === 'camera' ? ' is-active' : ''}" data-gallery-tab="camera" type="button">
          Rolo da Câmera
        </button>
        <button class="phone-gal-tab${this.activeGalleryTab === 'art' ? ' is-active' : ''}" data-gallery-tab="art" type="button">
          Arte
        </button>
      </div>
      <div class="phone-gallery-body" data-phone-scroll>
        ${
          this.activeGalleryTab === 'camera'
            ? `<div class="phone-photo-grid">
                ${photos
                  .map(
                    (p) => `
                  <article class="phone-photo-card">
                    <div class="phone-photo-frame">
                      <img
                        class="phone-photo-img${p.blurredMemory ? ' is-memory-blur' : ''}"
                        src="${p.src}"
                        alt="${escapeHtml(p.title)}"
                        style="object-position:${p.pos};transform:${p.scale};"
                      />
                    </div>
                    <span class="phone-photo-caption">${escapeHtml(p.title)}</span>
                    <span class="phone-photo-sub">${escapeHtml(p.caption)}</span>
                  </article>`,
                  )
                  .join('')}
              </div>`
            : `<div class="phone-cast-grid">
                ${castSprites
                  .map(
                    (c) => `
                  <div class="phone-cast-card">
                    <img class="phone-cast-sprite" src="${c.src}" alt="${escapeHtml(c.name)}" />
                    <span class="phone-cast-name">${escapeHtml(c.name)}</span>
                  </div>`,
                  )
                  .join('')}
              </div>`
        }
        ${
          this.options.onOpenGalleryFull
            ? `<button class="phone-gallery-full-btn" data-phone-open-full-gallery type="button">Abrir Galeria de Arte Completa</button>`
            : ''
        }
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-gallery-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.galleryTab as GalleryTab;
        if (nextTab === this.activeGalleryTab) return;
        this.options.onClickSfx();
        this.saveCurrentScroll();
        this.activeGalleryTab = nextTab;
        this.renderBody(true, true);
      });
    });

    this.appBodyEl.querySelector('[data-phone-open-full-gallery]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.options.onOpenGalleryFull?.();
    });
  }

  private renderMapApp(state: GameState, node: StoryNode | null): void {
    const acts = this.getActFlags(state);
    const bg = node?.background ?? '';
    const loc = (node?.locationLabel ?? '').toLowerCase();

    const isKitchenGrief = bg.includes('kitchen_grief_night');
    const isKitchen =
      isKitchenGrief ||
      bg.includes('kitchen_home') ||
      (loc.includes('cozinha') && !loc.includes('high street'));
    const isCornerCoffeeMourning = bg.includes('corner_coffee_mourning');
    const isLibrary = bg.includes('library_westbridge') || loc.includes('biblioteca');
    const isArtStudio = bg.includes('art_studio_maya') || loc.includes('ateliê');
    const isRooftop = bg.includes('rooftop_overlook') || loc.includes('mirante');
    const isTrainStation =
      bg.includes('train_station_0402') || (loc.includes('estação') && !bg.includes('westbridge_street'));
    const isOldCity = bg.includes('old_city_street') || loc.includes('cidade antiga');

    const isStreet =
      !isOldCity &&
      !isTrainStation &&
      !isCornerCoffeeMourning &&
      (bg.includes('westbridge_street') || bg.includes('corner_coffee') || loc.includes('high street'));
    const isCollege =
      !isLibrary &&
      !isArtStudio &&
      (bg.includes('college') || loc.includes('college'));
    const isPark = !isRooftop && (bg.includes('riverside_park') || loc.includes('riverside'));
    const isHouse =
      !isKitchen &&
      !isCornerCoffeeMourning &&
      !isLibrary &&
      !isArtStudio &&
      !isRooftop &&
      !isTrainStation &&
      !isOldCity &&
      !isStreet &&
      !isCollege &&
      !isPark;

    const countInspected = (pairs: Array<[string, string]>): number =>
      pairs.filter(([flag, id]) => Boolean(state.flags[flag] || state.inspectedHotspots[id])).length;

    const houseInspected = countInspected([
      ['inspected_caixas', 'caixas'],
      ['inspected_janela', 'janela'],
      ['inspected_canecas', 'canecas'],
      ['inspected_quadro', 'quadro_parede'],
    ]);

    const streetInspected = countInspected([
      ['inspected_corner_coffee', 'corner_coffee'],
      ['inspected_estacao_placa', 'estacao_placa'],
      ['inspected_mural_cafe', 'mural_cafe'],
      ['inspected_vitrine_chuva', 'vitrine_chuva'],
      ['inspected_banco', 'banco_rua'],
    ]);

    const parkInspected = countInspected([
      ['inspected_agua_rio', 'agua_rio'],
      ['inspected_banco_iniciais', 'banco_iniciais'],
      ['inspected_ponte_pedra', 'ponte_pedra'],
    ]);

    const collegeVisited =
      isCollege ||
      state.chapter >= 2 ||
      Boolean(state.flags.olivia_sabe_mudanca) ||
      Boolean(state.flags.olivia_contato_breve) ||
      Boolean(state.flags.olivia_comentou_chuva);

    const locations = [
      {
        name: 'Casa Nova',
        coords: '51.7512° N, 1.2584° W',
        desc: 'Sala de estar, janelas de guilhotina e caixas da mudança.',
        status: `Inspecionados: ${houseInspected} / 4`,
        isCurrent: isHouse,
      },
      {
        name: isKitchenGrief ? 'Cozinha · Madrugada' : 'Cozinha da Casa',
        coords: '51.7512° N, 1.2583° W',
        desc: isKitchenGrief
          ? 'Luz fria sobre a mesa, xícara parada e o silêncio da casa de madrugada.'
          : 'Chaleira no balcão, mesa do café da manhã e conversas antes da saída.',
        status: isKitchenGrief
          ? 'Casa em Westbridge · Madrugada'
          : isKitchen || acts.isCap11Plus
            ? 'Mesa e balcão · Residência'
            : 'Casa em Westbridge',
        isCurrent: isKitchen,
      },
      {
        name: 'High Street',
        coords: '51.7528° N, 1.2561° W',
        desc: 'Corner Coffee, calçada de tijolos e acesso à estação.',
        status: `Inspecionados: ${streetInspected} / 5`,
        isCurrent: isStreet,
      },
      ...(isCornerCoffeeMourning ||
      state.chapter > 20 ||
      Boolean(state.flags.grief_arthur) ||
      Boolean(state.flags.grief_arthur_honored)
        ? [
            {
              name: 'Corner Coffee · Luto',
              coords: '51.7534° N, 1.2557° W',
              desc: 'Fita escura na maçaneta e flores encostadas na vitrine fechada do café.',
              status: 'High Street · Em memória de Arthur',
              isCurrent: isCornerCoffeeMourning,
            },
          ]
        : []),
      {
        name: 'Westbridge College',
        coords: '51.7541° N, 1.2546° W',
        desc: 'Pátio de tijolos vermelhos e secretaria do Year 12.',
        status: collegeVisited ? 'Pátio e corredor · Year 12' : 'Ainda não visitado',
        isCurrent: isCollege,
      },
      {
        name: 'Biblioteca de Westbridge',
        coords: '51.7544° N, 1.2541° W',
        desc: 'Estantes altas de carvalho, ala silenciosa e mesas de estudo do College.',
        status: isLibrary || acts.isCap9Plus ? 'Ala silenciosa · Acervo de Literatura' : 'Ainda não visitado',
        isCurrent: isLibrary,
      },
      {
        name: 'Ateliê de Arte da Maya',
        coords: '51.7548° N, 1.2537° W',
        desc: 'Telas encostadas, cheiro de óleo de linhaça e luz oblíqua pela janela.',
        status: isArtStudio || acts.isCap11Plus ? 'Bloco de Artes · College' : 'Ainda não visitado',
        isCurrent: isArtStudio,
      },
      {
        name: 'Riverside Park',
        coords: '51.7556° N, 1.2519° W',
        desc: 'Margem do rio, banco de madeira e ponte de pedra.',
        status: `Inspecionados: ${parkInspected} / 3`,
        isCurrent: isPark,
      },
      {
        name: 'Mirante do Terraço',
        coords: '51.7563° N, 1.2508° W',
        desc: 'Ponto alto acima do parque com vista aberta para os telhados e para o rio.',
        status: isRooftop || acts.isCap19Plus ? 'Vista panorâmica · Vento aberto' : 'Ainda não visitado',
        isCurrent: isRooftop,
      },
      {
        name: 'Estação de Trem (04:02)',
        coords: '51.7521° N, 1.2695° W',
        desc: 'Plataforma de embarque sob lâmpadas frias onde o relógio trava às 04:02.',
        status: isTrainStation || acts.isCap8Plus ? 'Plataforma 2 · Linha de Westbridge' : 'Ainda não visitado',
        isCurrent: isTrainStation,
      },
      {
        name: 'Rua da Cidade Antiga',
        coords: '51.5094° N, 0.1382° W',
        desc: 'Calçada da antiga vizinhança e esquina do ponto de ônibus deixada para trás.',
        status: isOldCity || acts.isCap8Plus ? 'Memória · Origem antes da mudança' : 'Registro distante',
        isCurrent: isOldCity,
      },
    ];

    const era = getCharacterEra(state.chapter);
    const mapSeasonSub =
      era === 1
        ? 'Westbridge · Trajeto de outono'
        : era === 2
          ? 'Westbridge · Trajeto de inverno'
          : 'Westbridge · Trajeto de primavera';

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Mapa</h3>
          <p class="phone-subhead-sub">${mapSeasonSub}</p>
        </div>
      </div>
      <div class="phone-map-body" data-phone-scroll>
        <div class="phone-map-track">
          ${locations
            .map(
              (item) => `
                <article class="phone-map-node${item.isCurrent ? ' is-current' : ''}">
                  <div class="phone-map-node-top">
                    <span class="phone-map-place">${escapeHtml(item.name)}</span>
                    ${item.isCurrent ? '<span class="phone-map-here">Você está aqui</span>' : ''}
                  </div>
                  <span class="phone-map-coords">${escapeHtml(item.coords)}</span>
                  <p class="phone-map-desc">${escapeHtml(item.desc)}</p>
                  <span class="phone-map-count">${escapeHtml(item.status)}</span>
                </article>`,
            )
            .join('<div class="phone-map-link" aria-hidden="true"></div>')}
        </div>
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });
  }

  private getActiveRomancePartner(state: GameState): RomancePartnerId | null {
    const isDating = Boolean(state.flags.romance_namorando || state.romance?.activePartner);
    if (!isDating) return null;
    return state.romance?.activePartner ?? resolveAct4Partner(state);
  }

  private resolveContactStatus(
    state: GameState,
    contact: ContactDefinition,
    activePartner: RomancePartnerId | null,
  ): { label: string; tone: 'dating' | 'shaken' | 'close' | 'family' | 'peer' } {
    const brokenPartner = state.romance?.brokenWith ?? null;
    const sabotagedPartner = state.flags.romance_act4_sabotaged
      ? (brokenPartner ?? resolveAct4Partner(state))
      : null;
    const affairExposed = Boolean(
      state.flags.romance_traicao_descoberta || state.romance?.affairExposed,
    );
    const forgiven = Boolean(
      state.flags.romance_perdoado || state.romance?.forgivenAfterBetrayal,
    );
    const brokenUp = Boolean(state.flags.romance_terminou);
    const hurtPartner = brokenPartner ?? activePartner ?? resolveAct4Partner(state);

    if (brokenUp && contact.id === hurtPartner) {
      return { label: 'Término recente', tone: 'shaken' };
    }
    if (affairExposed && !forgiven && contact.id === (activePartner ?? hurtPartner)) {
      return { label: 'Relacionamento abalado', tone: 'shaken' };
    }
    if (contact.id === activePartner && state.flags.a6_desconfiou_parceiro) {
      return { label: 'Vínculo abalado', tone: 'shaken' };
    }
    if (contact.id === sabotagedPartner || contact.id === brokenPartner) {
      return { label: 'Vínculo abalado', tone: 'shaken' };
    }
    if (contact.id === activePartner && state.flags.romance_namorando) {
      return { label: 'Namorando', tone: 'dating' };
    }
    if (contact.id === 'mother' || contact.id === 'father' || contact.id === 'sister') {
      return { label: 'Família', tone: 'family' };
    }
    const rel =
      state.relationships.protagonist?.[contact.id] ??
      state.relationships[contact.id]?.protagonist;
    if (rel?.proximity === 'close') {
      return { label: 'Próximo', tone: 'close' };
    }
    return { label: contact.yearLabel, tone: 'peer' };
  }

  private getContactSignalReply(
    contactId: string,
    tone: 'dating' | 'shaken' | 'close' | 'family' | 'peer',
  ): string {
    if (tone === 'shaken') {
      const shakenReplies: Record<string, string> = {
        olivia: '"vi agora. depois a gente conversa direito, tá?"',
        maya: '"recebi. tô aqui ainda, só preciso de um tempo."',
        ethan: '"ok. valeu por avisar."',
        lucas: '"entendi. fica bem por aí."',
      };
      return shakenReplies[contactId] ?? '"recebi aqui."';
    }
    if (tone === 'dating') {
      const datingReplies: Record<string, string> = {
        olivia: '"também tô aqui. passa no banco da saída quando puder."',
        maya: '"vi na hora. guarda um lugar na volta pra gente."',
        ethan: '"boa. tô logo ali perto, não some não."',
        lucas: '"chegou bem na hora. tô pensando em você desde cedo."',
      };
      return datingReplies[contactId] ?? '"tô por perto também."';
    }
    const defaultReplies: Record<string, string> = {
      mother: '"obrigada por avisar, meu bem. não esquece do casaco."',
      father: '"combinado. qualquer coisa dá um toque."',
      sister: '"ok! se passar na padaria traz alguma coisa."',
      olivia: '"bom saber! te vejo no corredor do Westbridge College."',
      maya: '"valeu pelo toque. tô por aqui perto também."',
      ethan: '"anotado. se chover mais forte eu tô embaixo da marquise."',
      lucas: '"recebido. hoje tá mais calmo por aqui."',
      leo: '"saudade daqui também. quando der, conta como tá a rua aí."',
    };
    return defaultReplies[contactId] ?? '"sinal recebido."';
  }

  private renderContactsApp(state: GameState): void {
    const acts = this.getActFlags(state);
    const eraBadge = this.getPhoneEraBadge(state.chapter);
    const activePartner = this.getActiveRomancePartner(state);
    const visibleContacts = CONTACT_DEFINITIONS.filter((c) => {
      if (c.minAct === 1) return true;
      if (c.minAct === 2) return acts.isAct2;
      if (c.minAct === 3) return acts.isAct3;
      return acts.isCap9Plus;
    });

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Contatos</h3>
          <p class="phone-subhead-sub">${visibleContacts.length} vínculos em Westbridge</p>
        </div>
        <span class="phone-subhead-pill" title="${escapeHtml(eraBadge.fullLabel)}">${escapeHtml(eraBadge.shortLabel)}</span>
      </div>
      <div class="phone-contacts-body" data-phone-scroll>
        ${visibleContacts
          .map((contact) => {
            const isArthurMemorial =
              contact.id === 'arthur' &&
              (state.chapter > 20 ||
                Boolean(state.flags.grief_arthur) ||
                Boolean(state.flags.grief_arthur_honored));
            const resolvedContact: ContactDefinition = isArthurMemorial
              ? {
                  ...contact,
                  yearLabel: 'Em memória · Corner Coffee',
                  fallbackMemory:
                    'Servia café quente atrás do balcão e segurava a mesa quando a chuva apertava.',
                }
              : contact;
            const status = this.resolveContactStatus(state, resolvedContact, activePartner);
            const knowledgeList =
              state.relationships.protagonist?.[contact.id]?.knowledge ??
              state.relationships[contact.id]?.protagonist?.knowledge ??
              [];
            const lastMemory =
              knowledgeList.length > 0
                ? knowledgeList[knowledgeList.length - 1]
                : resolvedContact.fallbackMemory;
            const pingSent = this.sentContactSignals.has(contact.id);
            const cardToneClass =
              status.tone === 'dating'
                ? ' is-dating'
                : status.tone === 'shaken'
                  ? ' is-shaken'
                  : '';
            const avatarSrc = resolveCharacterSprite(contact.id, state.gender, state.chapter);

            return `
              <article class="phone-contact-card${cardToneClass}">
                <div class="phone-contact-head">
                  <img class="phone-contact-avatar" src="${avatarSrc}" alt="${escapeHtml(contact.name)}" />
                  <div class="phone-contact-meta">
                    <h4 class="phone-contact-name">${escapeHtml(contact.name)}</h4>
                    <span class="phone-contact-badge is-${status.tone}">${escapeHtml(status.label)}</span>
                  </div>
                </div>
                <p class="phone-contact-memory">${escapeHtml(lastMemory)}</p>
                ${
                  contact.canPing
                    ? pingSent
                      ? `<div class="phone-contact-reply-box${status.tone === 'dating' ? ' is-dating' : ''}">
                          <span class="phone-contact-ping-sent">Sinal enviado — 'tô por perto'</span>
                          <p class="phone-contact-reply-text">${escapeHtml(
                            this.getContactSignalReply(contact.id, status.tone),
                          )}</p>
                        </div>`
                      : `<button class="phone-contact-ping-btn" data-contact-ping="${contact.id}" data-contact-tone="${status.tone}" type="button">Mandar sinal</button>`
                    : ''
                }
              </article>`;
          })
          .join('')}
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-contact-ping]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const contactId = btn.dataset.contactPing;
        const tone = btn.dataset.contactTone;
        if (!contactId || this.sentContactSignals.has(contactId)) return;
        this.sentContactSignals.add(contactId);
        this.options.audio.unlock();
        if (tone === 'dating') {
          this.options.audio.playRomanceWarmth?.();
        } else {
          this.options.onClickSfx();
        }
        this.renderBody(true, false);
      });
    });
  }

  private renderRecorderApp(state: GameState): void {
    const acts = this.getActFlags(state);
    const clips = RECORDER_CLIPS.filter((clip) => {
      if (clip.minAct === 1) return true;
      if (clip.minAct === 2) return acts.isAct2;
      if (clip.minAct === 3) return acts.isAct3;
      if (clip.minAct === 5) return acts.isAct5;
      if (clip.minAct === 7) return acts.isAct7;
      if (clip.minAct === 8) return acts.isCap8Plus;
      if (clip.minAct === 14) return acts.isCap14Plus;
      return acts.isCap19Plus;
    });

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Gravador</h3>
          <p class="phone-subhead-sub">${clips.length} ${clips.length === 1 ? 'faixa salva' : 'faixas salvas'}</p>
        </div>
      </div>
      <div class="phone-recorder-body" data-phone-scroll>
        ${clips
          .map((clip) => {
            const isPlaying = this.playingClipId === clip.id;
            const visibleLines = isPlaying
              ? clip.lines.slice(0, Math.max(1, this.playingLineIndex))
              : [];
            const bars = Array.from({ length: 12 }, () => '<span></span>').join('');
            return `
              <article class="phone-rec-card${isPlaying ? ' is-playing' : ''}${clip.isDread ? ' is-dread' : ''}">
                <div class="phone-rec-top">
                  <div>
                    <h4 class="phone-rec-title">${escapeHtml(clip.filename)}</h4>
                    <p class="phone-rec-sub">${escapeHtml(clip.subtitle)}</p>
                  </div>
                  <span class="phone-rec-duration">${escapeHtml(clip.durationLabel)}</span>
                </div>
                ${
                  clip.badgeLabel
                    ? `<span class="phone-rec-badge">${escapeHtml(clip.badgeLabel)}</span>`
                    : ''
                }
                <div class="phone-rec-controls">
                  <button class="phone-rec-btn${isPlaying ? ' is-playing' : ''}" data-rec-toggle="${clip.id}" type="button">
                    ${isPlaying ? '■ Parar' : '▶ Ouvir'}
                  </button>
                  <div class="phone-rec-wave${isPlaying ? ' is-active' : ''}" aria-hidden="true">
                    ${bars}
                  </div>
                </div>
                <div class="phone-rec-transcript">
                  ${
                    isPlaying
                      ? visibleLines
                          .map((line) => `<p class="phone-rec-line">${escapeHtml(line)}</p>`)
                          .join('')
                      : `<p class="phone-rec-idle-hint">Toque em Ouvir para transcrever o áudio em tempo real.</p>`
                  }
                </div>
              </article>`;
          })
          .join('')}
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-rec-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const clipId = btn.dataset.recToggle;
        if (!clipId) return;
        const clip = clips.find((c) => c.id === clipId);
        if (!clip) return;

        if (this.playingClipId === clipId) {
          this.options.onClickSfx();
          this.stopRecorderPlayback();
          this.renderBody(true, false);
          return;
        }

        this.stopRecorderPlayback();
        this.options.audio.unlock();
        if (clip.glitchOnPlay) {
          this.options.audio.playMemoryGlitch?.();
        }
        if (typeof clip.dreadIntensity === 'number') {
          this.options.audio.playPsychologicalDread?.(clip.dreadIntensity);
        } else {
          this.options.onClickSfx();
        }

        this.playingClipId = clip.id;
        this.playingLineIndex = 1;
        this.renderBody(true, false);

        this.recorderTimerId = window.setInterval(() => {
          if (!this.openState || this.activeApp !== 'recorder' || this.playingClipId !== clip.id) {
            this.stopRecorderPlayback();
            return;
          }
          if (this.playingLineIndex < clip.lines.length) {
            this.playingLineIndex += 1;
            this.renderBody(true, false);
          } else {
            this.stopRecorderPlayback();
            this.renderBody(true, false);
          }
        }, 1400);
      });
    });
  }

  private renderClockApp(state: GameState, node: StoryNode | null): void {
    const acts = this.getActFlags(state);
    const clock = this.extractClock(state, node);
    const periodLabel =
      (node?.period ?? state.period) === 'evening'
        ? 'Noite'
        : (node?.period ?? state.period) === 'afternoon'
          ? 'Tarde'
          : (node?.period ?? state.period) === 'school'
            ? 'Manhã letiva'
            : 'Manhã';

    const alarm0402Caption =
      this.alarm0402StatusNote === 'reactivated'
        ? 'Reativado automaticamente'
        : this.alarm0402StatusNote === 'off'
          ? 'Desligado'
          : 'Ativo sem registro de criação';

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Relógio</h3>
          <p class="phone-subhead-sub">Horário de Westbridge</p>
        </div>
      </div>
      <div class="phone-clock-body" data-phone-scroll>
        <section class="phone-clock-hero">
          <span class="phone-day-kicker">Dia ${state.day} · ${escapeHtml(periodLabel)}</span>
          <h2 class="phone-clock-hero-time">${escapeHtml(clock)}</h2>
          <p class="phone-clock-hero-sub">${escapeHtml(node?.locationLabel ?? 'Westbridge')}</p>
        </section>

        <div>
          <p class="phone-section-kicker">Alarmes</p>
          <div class="phone-alarm-list">
            <div class="phone-alarm-row${this.alarm0700Enabled ? ' is-on' : ''}">
              <div class="phone-alarm-meta">
                <span class="phone-alarm-time">07:00</span>
                <span class="phone-alarm-label">Westbridge College</span>
              </div>
              <button
                class="phone-switch${this.alarm0700Enabled ? ' is-on' : ''}"
                data-alarm-toggle="0700"
                type="button"
                role="switch"
                aria-checked="${this.alarm0700Enabled ? 'true' : 'false'}"
                aria-label="Alarme 07:00 Westbridge College"
              >
                <span class="phone-switch-knob"></span>
              </button>
            </div>

            <div class="phone-alarm-row${this.alarm0730Enabled ? ' is-on' : ''}">
              <div class="phone-alarm-meta">
                <span class="phone-alarm-time">07:30</span>
                <span class="phone-alarm-label">Reserva</span>
              </div>
              <button
                class="phone-switch${this.alarm0730Enabled ? ' is-on' : ''}"
                data-alarm-toggle="0730"
                type="button"
                role="switch"
                aria-checked="${this.alarm0730Enabled ? 'true' : 'false'}"
                aria-label="Alarme 07:30 Reserva"
              >
                <span class="phone-switch-knob"></span>
              </button>
            </div>

            ${
              acts.isAct3
                ? `<div class="phone-alarm-row is-mysterious${this.alarm0402Enabled ? ' is-on' : ''}">
                    <div class="phone-alarm-meta">
                      <span class="phone-alarm-time">04:02</span>
                      <span class="phone-alarm-label">Sem nome</span>
                      <span class="phone-alarm-note">${escapeHtml(alarm0402Caption)}</span>
                    </div>
                    <button
                      class="phone-switch${this.alarm0402Enabled ? ' is-on' : ''}"
                      data-alarm-toggle="0402"
                      type="button"
                      role="switch"
                      aria-checked="${this.alarm0402Enabled ? 'true' : 'false'}"
                      aria-label="Alarme 04:02 Sem nome"
                    >
                      <span class="phone-switch-knob"></span>
                    </button>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-alarm-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.alarmToggle;
        if (!key) return;
        this.options.onClickSfx();

        if (key === '0700') {
          this.alarm0700Enabled = !this.alarm0700Enabled;
          this.renderBody(true, false);
          return;
        }
        if (key === '0730') {
          this.alarm0730Enabled = !this.alarm0730Enabled;
          this.renderBody(true, false);
          return;
        }
        if (key === '0402') {
          if (this.alarm0402Enabled) {
            this.alarm0402Enabled = false;
            this.alarm0402StatusNote = 'off';
            this.alarm0402ShouldRelockOnReturn = true;
            this.alarm0402PendingReactivation = false;
            this.clearAlarm0402Timer();

            if (acts.isAct5) {
              this.alarm0402TimerId = window.setTimeout(() => {
                this.alarm0402TimerId = null;
                if (!this.openState || this.activeApp !== 'clock' || this.alarm0402Enabled) {
                  return;
                }
                this.alarm0402Enabled = true;
                this.alarm0402StatusNote = 'reactivated';
                this.alarm0402ShouldRelockOnReturn = false;
                this.alarm0402PendingReactivation = false;
                this.options.audio.unlock();
                this.options.audio.playMemoryGlitch?.();
                this.renderBody(true, false);
              }, 2400);
            }
          } else {
            this.clearAlarm0402Timer();
            this.alarm0402Enabled = true;
            this.alarm0402StatusNote = 'on';
            this.alarm0402ShouldRelockOnReturn = false;
            this.alarm0402PendingReactivation = false;
          }
          this.renderBody(true, false);
        }
      });
    });
  }

  private renderWeatherApp(state: GameState, node: StoryNode | null): void {
    const weather = this.getWeatherSummary(state, node);
    const busTimes = [
      { time: '08:20', note: 'Linha W1 · Pontual' },
      { time: '08:40', note: 'Linha W1 · 20 min' },
      { time: '09:00', note: 'Linha W2 · Via Ponte' },
    ];
    const moods: MoodOption[] = ['calmo', 'cansado', 'inquieto', 'deslocado'];

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Clima</h3>
          <p class="phone-subhead-sub">Westbridge · Previsão & Rotina</p>
        </div>
      </div>
      <div class="phone-weather-body" data-phone-scroll>
        <section class="phone-weather-hero${weather.isUnstable ? ' is-unstable' : ''}">
          <span class="phone-day-kicker">Agora em Westbridge</span>
          <h2 class="phone-weather-temp">${escapeHtml(weather.temp)}</h2>
          <p class="phone-weather-cond">${escapeHtml(weather.condition)}</p>
        </section>

        <section class="phone-bus-card">
          <p class="phone-section-kicker">Ônibus · High Street → Westbridge College</p>
          <div class="phone-bus-list">
            ${busTimes
              .map(
                (bus) => `
                <div class="phone-bus-row">
                  <span class="phone-bus-time">${bus.time}</span>
                  <span>${escapeHtml(bus.note)}</span>
                </div>`,
              )
              .join('')}
          </div>
        </section>

        <section class="phone-mood-card">
          <p class="phone-section-kicker">Humor do dia</p>
          <div class="phone-mood-grid">
            ${moods
              .map(
                (mood) => `
                <button
                  class="phone-mood-btn${this.selectedMood === mood ? ' is-active' : ''}"
                  data-weather-mood="${mood}"
                  type="button"
                >
                  ${MOOD_REFLECTIONS[mood].label[state.gender]}
                </button>`,
              )
              .join('')}
          </div>
          ${
            this.selectedMood
              ? `<p class="phone-mood-note">${escapeHtml(MOOD_REFLECTIONS[this.selectedMood].phrase)}</p>`
              : ''
          }
        </section>
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
    });

    this.appBodyEl.querySelectorAll<HTMLElement>('[data-weather-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mood = btn.dataset.weatherMood as MoodOption;
        if (!mood) return;
        this.options.onClickSfx();
        this.selectedMood = mood;
        this.renderBody(true, false);
      });
    });
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
