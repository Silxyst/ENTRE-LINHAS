import type { AudioBusName, AudioEngine, MusicPreset } from './audio';
import {
  getNotebookEntries,
  getPhoneThreads,
  hasAuraRasuras,
  type NotebookEntry,
  type NotebookSection,
  type PhoneThread,
} from './pocketSystems';
import { resolveAct4Partner } from './story/act4';
import type { GameState, RomancePartnerId, StoryNode } from './types';

export type PhoneAppId = 'home' | 'messages' | 'notes' | 'audio' | 'gallery' | 'map';

export interface PhoneWidgetOptions {
  audio: AudioEngine;
  onOpenChange: (isOpen: boolean) => void;
  onClickSfx: () => void;
  onMarkMessagesRead: (ids: string[]) => void;
  onOpenGalleryFull?: () => void;
}

type GalleryTab = 'camera' | 'art';

interface CameraPhotoItem {
  id: string;
  title: string;
  caption: string;
  src: string;
  pos: string;
  scale: string;
  blurredMemory?: boolean;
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
      padding: 16px 14px 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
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
      gap: 14px 10px;
      padding: 4px 2px;
    }

    .phone-app-btn {
      position: relative;
      background: transparent;
      border: none;
      padding: 4px 2px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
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
      width: 54px;
      height: 54px;
      border-radius: 10px;
      border: 2px solid #0e100e;
      box-shadow: 3px 3px 0 #08090D;
      display: grid;
      place-items: center;
      color: #151311;
    }

    .phone-app-tile.is-messages { background: #cf744e; }
    .phone-app-tile.is-notes { background: #f0e8d8; }
    .phone-app-tile.is-audio { background: #6f95a6; }
    .phone-app-tile.is-gallery { background: #d49a6a; }
    .phone-app-tile.is-map { background: #768f78; }

    .phone-screen.is-aura .phone-app-tile {
      border-color: #788C9E;
      filter: saturate(0.75);
    }

    .phone-app-tile svg {
      width: 24px;
      height: 24px;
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

    .phone-map-count {
      font-size: 0.66rem;
      font-weight: 700;
      color: #6f95a6;
      letter-spacing: 0.04em;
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
  notes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4z"/><path d="M8 4v16"/><path d="M11 9h6M11 13h6M11 17h4"/></svg>`,
  audio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
  gallery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-4.5-4.5L11 16l-3-3-5 5"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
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
    if (app) {
      this.activeApp = app;
      if (app !== 'messages') {
        this.activeThreadId = null;
      }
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
    this.activeApp = app;
    if (app !== 'messages') {
      this.activeThreadId = null;
    }
    this.renderBody(true, true);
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
      state.chapter,
      state.day,
      state.gender,
      preset,
      s.muted ? '1' : '0',
      s.voicesEnabled ? '1' : '0',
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
    } else if (this.activeApp === 'notes') {
      this.renderNotes(state, this.currentNode);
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
    const isAct5 = state.chapter >= 5 || state.currentNodeId.startsWith('a5_');
    const isAct4 = isAct5 || state.chapter >= 4 || state.currentNodeId.startsWith('a4_');
    const isAct3 = isAct4 || state.chapter >= 3 || state.currentNodeId.startsWith('a3_');
    const isAct2 = !isAct3 && (state.chapter >= 2 || state.currentNodeId.startsWith('a2_'));
    const week = isAct5 ? 5 : isAct3 ? 4 : isAct2 ? 2 : 1;
    const day = isAct5
      ? Math.max(29, state.day)
      : isAct4
        ? Math.max(28, state.day)
        : isAct3
          ? Math.max(22, state.day)
          : isAct2
            ? Math.max(9, state.day)
            : state.day;
    const clock = this.extractClock(state, node);
    const isAura = node?.atmosphere === 'subtle-aura';
    const weatherText = isAura ? 'Westbridge · 9°C · Neblina' : 'Westbridge · 11°C · Garoa';
    const unread = this.countUnreadMessages(this.getAugmentedThreads(state), this.currentSeenIds);

    const apps: Array<{ id: Exclude<PhoneAppId, 'home'>; label: string; badge?: number }> = [
      { id: 'messages', label: 'Mensagens', badge: unread > 0 ? unread : undefined },
      { id: 'notes', label: 'Notas' },
      { id: 'audio', label: 'Fones' },
      { id: 'gallery', label: 'Galeria' },
      { id: 'map', label: 'Mapa' },
    ];

    this.appBodyEl.innerHTML = `
      <div class="phone-home-screen">
        <section class="phone-weather-card">
          <span class="phone-day-kicker">Semana ${week} · Dia ${day}</span>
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

    const isDating = Boolean(state.flags['romance_namorando'] || state.romance?.activePartner);
    if (!isDating) return threads;

    const partnerId: RomancePartnerId = state.romance?.activePartner ?? resolveAct4Partner(state);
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

    const preset = datingPresets[partnerId];
    const datingMsgId = `romance_dating_${partnerId}_1922`;
    const datingMessage = {
      id: datingMsgId,
      sender: preset.sender,
      text: preset.text,
      time: 'Sáb · 19:22',
    };

    const existing = threads.find((t) => t.id === partnerId);
    if (existing) {
      if (!existing.messages.some((m) => m.id === datingMsgId)) {
        existing.messages.push(datingMessage);
      }
    } else {
      threads.push({
        id: partnerId,
        name: preset.name,
        subtitle: preset.subtitle,
        initials: preset.initials,
        accent: preset.accent,
        messages: [datingMessage],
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

    const isAct5 = state.chapter >= 5 || state.currentNodeId.startsWith('a5_');
    const isAct4 = isAct5 || state.chapter >= 4 || state.currentNodeId.startsWith('a4_');
    const isAct3 = isAct4 || state.chapter >= 3 || state.currentNodeId.startsWith('a3_');
    const weekLabel = isAct5
      ? 'SEM 5'
      : isAct4
        ? 'SEM 4 · SÁB'
        : isAct3
          ? 'SEM 4'
          : state.chapter >= 2 || state.currentNodeId.startsWith('a2_')
            ? 'SEM 2'
            : 'SEM 1';

    const showAct4GhostDraft = state.currentNodeId.startsWith('a4_');
    const ghostTarget = showAct4GhostDraft ? this.resolveGhostDraftTarget(state, threads) : null;
    const ghostDraftText =
      'Rascunho · 03:41: desculpa se eu parecer estranho hoje, acho que não dormi de verdade.';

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
        'Rascunho · 03:41: desculpa se eu parecer estranho hoje, acho que não dormi de verdade.',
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

  private renderNotes(state: GameState, node: StoryNode | null): void {
    const entries: NotebookEntry[] = getNotebookEntries(state);
    const weekCount = entries.filter((e) => e.section === 'week').length;
    const peopleCount = entries.filter((e) => e.section === 'people').length;
    const filtered = entries.filter((e) => e.section === this.activeNotesTab);
    const isSubtleAura = node?.atmosphere === 'subtle-aura';
    const isAct5 = state.chapter >= 5 || state.currentNodeId.startsWith('a5_');
    const isAct4 = isAct5 || state.chapter >= 4 || state.currentNodeId.startsWith('a4_');
    const isAct3Or4 =
      isAct4 || state.chapter >= 3 || state.currentNodeId.startsWith('a3_');
    const weekTabLabel = isAct5 ? 'Semana 1–5' : isAct3Or4 ? 'Semana 1–4' : 'Semana 1–2';

    const ghostNoteCap3Html = isAct3Or4
      ? `<article class="phone-note-card is-ghost-note">
          <div class="phone-note-top">
            <span class="phone-note-tag is-ghost">Rascunho</span>
            <span class="phone-note-time">03:17 · Salva automaticamente</span>
          </div>
          <p class="phone-note-body is-ghost-italic">${escapeHtml(
            '03:17 — não lembro de ter aberto este bloco. se alguém perguntar por que eu fiquei calado no corredor, diz que foi cansaço.',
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
        ${isAct5 ? ghostNoteCap5Html : isAct4 ? ghostNoteCap4Html : ghostNoteCap3Html}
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
        ${isAct5 ? `${ghostNoteCap4Html}${ghostNoteCap3Html}` : isAct4 ? ghostNoteCap3Html : ''}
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

  private renderGalleryApp(state: GameState): void {
    const photos = this.buildUnlockedPhotos(state);
    const castSprites = [
      { name: 'Você', src: `./art/pixel_protagonist_${state.gender}.png` },
      { name: 'Mãe', src: './art/pixel_mother.png' },
      { name: 'Pai', src: './art/pixel_father.png' },
      { name: 'Irmã', src: './art/pixel_sister.png' },
      { name: 'Olivia', src: './art/pixel_olivia.png' },
      { name: 'Ethan', src: './art/pixel_ethan.png' },
      { name: 'Maya', src: './art/pixel_maya.png' },
    ];
    if (
      state.chapter >= 3 ||
      state.currentNodeId.startsWith('a3_') ||
      state.currentNodeId.startsWith('a4_') ||
      state.currentNodeId.startsWith('a5_')
    ) {
      castSprites.push(
        { name: 'Chloe', src: './art/pixel_chloe.png' },
        { name: 'Noah', src: './art/pixel_noah.png' },
        { name: 'Lucas', src: './art/pixel_lucas.png' },
      );
    }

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
    const bg = node?.background ?? '';
    const loc = (node?.locationLabel ?? '').toLowerCase();
    const isStreet = bg.includes('westbridge_street') || loc.includes('high street');
    const isCollege = bg.includes('college') || loc.includes('college');
    const isPark = bg.includes('riverside_park') || loc.includes('riverside');
    const isHouse = !isStreet && !isCollege && !isPark;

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

    this.appBodyEl.innerHTML = `
      <div class="phone-subhead">
        <button class="phone-back-btn" data-phone-back-home type="button">←</button>
        <div class="phone-subhead-title-wrap">
          <h3 class="phone-subhead-title">Mapa</h3>
          <p class="phone-subhead-sub">Westbridge · Trajeto de outono</p>
        </div>
      </div>
      <div class="phone-map-body" data-phone-scroll>
        <div class="phone-map-track">
          <article class="phone-map-node${isHouse ? ' is-current' : ''}">
            <div class="phone-map-node-top">
              <span class="phone-map-place">Casa Nova</span>
              ${isHouse ? '<span class="phone-map-here">Você está aqui</span>' : ''}
            </div>
            <p class="phone-map-desc">Sala de estar, janelas de guilhotina e caixas da mudança.</p>
            <span class="phone-map-count">Inspecionados: ${houseInspected} / 4</span>
          </article>

          <div class="phone-map-link" aria-hidden="true"></div>

          <article class="phone-map-node${isStreet ? ' is-current' : ''}">
            <div class="phone-map-node-top">
              <span class="phone-map-place">High Street</span>
              ${isStreet ? '<span class="phone-map-here">Você está aqui</span>' : ''}
            </div>
            <p class="phone-map-desc">Corner Coffee, calçada de tijolos e acesso à estação.</p>
            <span class="phone-map-count">Inspecionados: ${streetInspected} / 5</span>
          </article>

          <div class="phone-map-link" aria-hidden="true"></div>

          <article class="phone-map-node${isCollege ? ' is-current' : ''}">
            <div class="phone-map-node-top">
              <span class="phone-map-place">Westbridge College</span>
              ${isCollege ? '<span class="phone-map-here">Você está aqui</span>' : ''}
            </div>
            <p class="phone-map-desc">Pátio de tijolos vermelhos e secretaria do Year 12.</p>
            <span class="phone-map-count">${
              collegeVisited ? 'Pátio e corredor · Year 12' : 'Ainda não visitado'
            }</span>
          </article>

          <div class="phone-map-link" aria-hidden="true"></div>

          <article class="phone-map-node${isPark ? ' is-current' : ''}">
            <div class="phone-map-node-top">
              <span class="phone-map-place">Riverside Park</span>
              ${isPark ? '<span class="phone-map-here">Você está aqui</span>' : ''}
            </div>
            <p class="phone-map-desc">Margem do rio, banco de madeira e ponte de pedra.</p>
            <span class="phone-map-count">Inspecionados: ${parkInspected} / 3</span>
          </article>
        </div>
      </div>
    `;

    this.appBodyEl.querySelector('[data-phone-back-home]')?.addEventListener('click', () => {
      this.options.onClickSfx();
      this.navigateToApp('home');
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
