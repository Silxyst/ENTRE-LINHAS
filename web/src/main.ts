import './styles.css';
import { AudioEngine, type AudioBusName, type SceneAtmosphere } from './audio';
import { CUTSCENES, type CutsceneDefinition, type CutsceneId } from './cutscenes';
import { mountBreathingMiniGame, mountThroatWiresMiniGame } from './auraMinigames';
import { mountMiniGame, type MiniGameId, type MiniGameResult } from './minigames';
import { mountHotspotCutscene, type HotspotCutsceneId } from './hotspotCutscenes';
import {
  applyPresetToSettings,
  DEFAULT_GAME_SETTINGS,
  getFontScaleMultiplier,
  getTypewriterMsPerChar,
  loadGameSettings,
  saveGameSettings,
  type FontScale,
  type GameSettings,
  type GraphicsPreset,
  type TextSpeed,
} from './settings';
import { PhoneWidget } from './phoneWidget';
import { ACT1_NODES, START_NODE_ID } from './story/act1';
import { ACT2_NODES, ACT2_START_NODE_ID } from './story/act2';
import { ACT3_NODES, ACT3_START_NODE_ID, DREAM_START_NODE_ID } from './story/act3';
import { ACT4_NODES, ACT4_START_NODE_ID, resolveAct4Partner } from './story/act4';
import { ACT5_NODES, ACT5_START_NODE_ID } from './story/act5';
import type {
  AuraInterferenceConfig,
  CharacterId,
  ChoiceOption,
  GameState,
  Gender,
  HotspotItem,
  StoryNode,
} from './types';
import {
  AUTOSAVE_SLOT,
  SAVE_SLOTS,
  applyChoiceEffects,
  applyHotspotEffects,
  clearSlot,
  createInitialRomanceState,
  createInitialState,
  exportSaveJson,
  getSaveSummary,
  hasSave,
  loadFromSlot,
  saveToSlot,
} from './state';
import { loadPortraitDataUrl, resolveFirstValidArt } from './artProcessor';
import {
  World2D,
  type NpcId,
  type ProjectedInteractable,
  type WorldEnvironment,
  type WorldInteractableSpec,
  type WorldNpcSpec,
} from './world2d';

type ScreenMode = 'intro' | 'title' | 'game';
type ActiveModal =
  | 'none'
  | 'history'
  | 'save'
  | 'gallery'
  | 'reflection'
  | 'chapters'
  | 'credits'
  | 'settings';
type GalleryTab = 'backdrop' | 'portrait' | 'pixel';

interface GalleryItem {
  title: string;
  caption: string;
  candidates: string[];
  mode: 'backdrop' | 'portrait' | 'pixel';
}

interface ExplorationConfig {
  hotspots: HotspotItem[];
  exitId: string;
  exitLabel: string;
  exitKind: 'npc' | 'exit';
  npcs: WorldNpcSpec[];
}

const PORTRAIT_PATHS: Record<Exclude<CharacterId, 'narrator'>, (g: Gender) => string[]> = {
  protagonist: (g) => [`./art/pixel_protagonist_${g}.png`],
  mother: () => ['./art/pixel_mother.png'],
  father: () => ['./art/pixel_father.png'],
  sister: () => ['./art/pixel_sister.png'],
  olivia: () => ['./art/pixel_olivia.png'],
  ethan: () => ['./art/pixel_ethan.png'],
  maya: () => ['./art/pixel_maya.png'],
  noah: () => ['./art/pixel_noah.png'],
  lucas: () => ['./art/pixel_lucas.png'],
  chloe: () => ['./art/pixel_chloe.png'],
  aura: () => [],
};

const CONCEPT_ART_CANDIDATES: Record<Exclude<CharacterId, 'narrator'>, (g: Gender) => string[]> = {
  protagonist: (g) => [
    `./art/char_protagonist_${g}.png`,
    `./art/protagonist_${g}.png`,
    './art/char_protagonist.png',
    './art/protagonist.png',
  ],
  mother: () => ['./art/char_mother.png', './art/mother.png', './art/mother_default.png'],
  father: () => ['./art/char_father.png', './art/father.png', './art/father_default.png', './art/pixel_father.png'],
  sister: () => ['./art/char_sister.png', './art/sister.png', './art/sister_default.png'],
  olivia: () => ['./art/char_olivia.png', './art/olivia.png', './art/olivia_default.png'],
  ethan: () => ['./art/char_ethan.png', './art/ethan.png', './art/pixel_ethan.png'],
  maya: () => ['./art/char_maya.png', './art/maya.png', './art/pixel_maya.png'],
  noah: () => ['./art/char_noah.png', './art/noah.png', './art/pixel_noah.png'],
  lucas: () => ['./art/char_lucas.png', './art/lucas.png', './art/pixel_lucas.png'],
  chloe: () => ['./art/char_chloe.png', './art/chloe.png', './art/pixel_chloe.png'],
  aura: () => [],
};

const DEFAULT_SPEAKER_NAMES: Record<CharacterId, (g: Gender) => string> = {
  protagonist: () => 'Você',
  mother: () => 'Mãe',
  father: () => 'Pai',
  sister: () => 'Irmã',
  olivia: () => 'Olivia',
  ethan: () => 'Ethan',
  maya: () => 'Maya',
  noah: () => 'Noah Williams',
  lucas: () => 'Lucas Reed',
  chloe: () => 'Chloe Martin',
  aura: () => 'Voz Interior',
  narrator: () => '',
};

// World coordinates matching props & NPCs in World2D
const INTERACTABLE_WORLD_COORDS: Record<string, { x: number; y: number; z: number }> = {
  caixas: { x: -3.35, y: 1.15, z: -1.45 },
  janela: { x: -1.0, y: 2.35, z: -2.45 },
  canecas: { x: 1.25, y: 1.08, z: -0.42 },
  quadro_parede: { x: -2.25, y: 1.55, z: -1.6 },
  exit_mother: { x: 3.45, y: 2.02, z: -0.25 },
  corner_coffee: { x: -1.15, y: 2.05, z: -2.45 },
  estacao_placa: { x: 3.05, y: 2.35, z: -1.65 },
  banco_rua: { x: 1.4, y: 1.35, z: -1.3 },
  exit_college: { x: 4.05, y: 1.45, z: 0.0 },
  mural_cafe: { x: -3.1, y: 2.05, z: -2.15 },
  vitrine_chuva: { x: -0.8, y: 1.95, z: -2.45 },
  exit_maya: { x: 3.65, y: 2.02, z: -0.25 },
  mala_aberta: { x: 1.4, y: 1.0, z: -0.6 },
  espelho_quarto: { x: -0.65, y: 2.1, z: -1.6 },
  escrivaninha_quarto: { x: 3.1, y: 1.8, z: -1.2 },
  exit_downstairs: { x: -2.25, y: 1.9, z: -0.4 },
  agua_rio: { x: 0.2, y: 1.2, z: -1.0 },
  banco_iniciais: { x: -3.1, y: 1.25, z: -0.8 },
  ponte_pedra: { x: -1.4, y: 2.15, z: -2.0 },
  exit_park_talk: { x: 1.2, y: 1.65, z: -0.3 },
  vitrine_sonho: { x: -1.6, y: 1.95, z: -2.2 },
  poste_sonho: { x: 1.2, y: 2.1, z: -1.6 },
  exit_dream_corridor: { x: 3.95, y: 1.75, z: -0.2 },
  relogio_parado: { x: -1.55, y: 2.25, z: -2.0 },
  exit_dream_figure: { x: 1.35, y: 1.85, z: -0.25 },
  vitrine_eco: { x: -1.4, y: 1.95, z: -2.2 },
  recado_mural: { x: 1.2, y: 2.05, z: -2.1 },
  exit_a4_meet: { x: 3.4, y: 1.9, z: -0.25 },
  relogio_cap5: { x: -1.5, y: 2.25, z: -2.0 },
  armario_cap5: { x: 0.4, y: 1.9, z: -1.8 },
  exit_a5_courtyard: { x: 2.2, y: 1.85, z: -0.25 },
};

const EXPLORATION_NODES: Record<string, ExplorationConfig> = {
  a1_00b_bedroom_explore: {
    hotspots: ACT1_NODES.a1_00b_bedroom_explore?.hotspots ?? [],
    exitId: 'exit_downstairs',
    exitLabel: 'Descer para a sala',
    exitKind: 'exit',
    npcs: [],
  },
  a1_02_living_room_explore: {
    hotspots: ACT1_NODES.a1_02_living_room_explore.hotspots ?? [],
    exitId: 'exit_mother',
    exitLabel: 'Falar com a Mãe',
    exitKind: 'npc',
    npcs: [{ id: 'mother', x: 3.45, z: -0.25, active: true }],
  },
  a1_10_westbridge_observe: {
    hotspots: ACT1_NODES.a1_10_westbridge_observe.hotspots ?? [],
    exitId: 'exit_college',
    exitLabel: 'Seguir para o College',
    exitKind: 'exit',
    npcs: [],
  },
  a2_05_high_street_afternoon: {
    hotspots: ACT2_NODES.a2_05_high_street_afternoon?.hotspots ?? [],
    exitId: 'exit_maya',
    exitLabel: 'Falar com Maya',
    exitKind: 'npc',
    npcs: [{ id: 'maya', x: 3.65, z: -0.25, active: true }],
  },
  a3_06_park_explore: {
    hotspots: ACT3_NODES.a3_06_park_explore?.hotspots ?? [],
    exitId: 'exit_park_talk',
    exitLabel: 'Sentar perto do rio',
    exitKind: 'exit',
    npcs: [],
  },
  a3_11a_dream_street: {
    hotspots: ACT3_NODES.a3_11a_dream_street?.hotspots ?? [],
    exitId: 'exit_dream_corridor',
    exitLabel: 'Seguir pela rua vazia',
    exitKind: 'exit',
    npcs: [],
  },
  a3_11b_dream_corridor: {
    hotspots: ACT3_NODES.a3_11b_dream_corridor?.hotspots ?? [],
    exitId: 'exit_dream_figure',
    exitLabel: 'Tentar se aproximar',
    exitKind: 'exit',
    npcs: [],
  },
  a4_02_high_street_echo: {
    hotspots: ACT4_NODES.a4_02_high_street_echo?.hotspots ?? [],
    exitId: 'exit_a4_meet',
    exitLabel: 'Ir até o toldo do café',
    exitKind: 'exit',
    npcs: [],
  },
  a5_02_corridor_echo: {
    hotspots: ACT5_NODES.a5_02_corridor_echo?.hotspots ?? [],
    exitId: 'exit_a5_courtyard',
    exitLabel: 'Sair para o pátio do College',
    exitKind: 'exit',
    npcs: [],
  },
};

const PSYCH_DREAD_NODES = new Set([
  'a3_10_pre_dream_bedroom',
  'a4_01_saturday_notebook',
  'a4_06_evening_frame',
  'a4_07_ep4_aura_finale',
  'a5_01_monday_clock',
  'a5_06_evening_mirror',
  'a5_07_act1_finale_aura',
]);

const ACT4_PARTNER_NODES = new Set([
  'a4_03_connection_meet',
  'a4_04_romance_moment',
  'a4_05a_bond_held',
  'a4_05b_bond_sabotaged',
  'a4_05b_date_scene',
  'a4_05c_confession_choice',
  'a4_05d_dating_accepted',
  'a4_05e_stay_close',
]);

// Controle de capítulos liberados na Demo pública (mude para 5 para liberar Caps 4 e 5)
const DEMO_MAX_CHAPTER = 3;

const ACT5_PARTNER_NODES = new Set([
  'a5_03_partner_check',
  'a5_04_trust_choice',
  'a5_05a_told_truth',
  'a5_05a2_partner_followup',
  'a5_05a3_walk_together',
  'a5_05a4_promise_text',
  'a5_05b_hid_truth',
]);

type ExtraAudioMethods = {
  playPsychologicalDread?: (n?: number) => void;
  playMemoryGlitch?: () => void;
  playRomanceWarmth?: () => void;
};

const HUD_ICONS = {
  history: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2.5 5.7"/><path d="M2.5 2.5v3.2h3.2"/><path d="M8 5.2v3l2.1 1.2"/></svg>`,
  save: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 2.5h8l2.5 2.5V13a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8V3.3a.8.8 0 0 1 .5-.8Z"/><path d="M5.2 2.5v3.6h5V2.5"/><path d="M5 13.8V9.6h6v4.2"/></svg>`,
  menu: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg>`,
  soundOn: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2.5 6.2h2.6l3.4-2.8v9.2L5.1 9.8H2.5V6.2Z"/><path d="M11 5.4a3.6 3.6 0 0 1 0 5.2"/><path d="M12.9 3.6a6 6 0 0 1 0 8.8"/></svg>`,
  soundMuted: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2.5 6.2h2.6l3.4-2.8v9.2L5.1 9.8H2.5V6.2Z"/><path d="m11 5.8 3.2 4.4M14.2 5.8 11 10.2"/></svg>`,
  fullscreenEnter: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2.5 5.8V2.5h3.3M10.2 2.5h3.3v3.3M13.5 10.2v3.3h-3.3M5.8 13.5H2.5v-3.3"/></svg>`,
  fullscreenExit: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M5.8 2.5v3.3H2.5M13.5 5.8h-3.3V2.5M10.2 13.5v-3.3h3.3M2.5 10.2h3.3v3.3"/></svg>`,
  settings: `<svg class="tool-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="8" cy="8" r="2.2"/><path d="M8 2.2v1.4M8 12.4v1.4M2.2 8h1.4M12.4 8h1.4M3.9 3.9l1 1M11.1 11.1l1 1M12.1 3.9l-1 1M4.9 11.1l-1 1"/></svg>`,
};

const appEl = document.getElementById('app');
if (!appEl) {
  throw new Error('Elemento #app não encontrado.');
}
const rootEl: HTMLElement = appEl;

// Persistent DOM shell so World2D stage survives UI re-renders
rootEl.innerHTML = `
  <div class="viewport-shell" data-stage-root>
    <div class="world-stage-host" data-world-host></div>
    <div class="dof-vignette" aria-hidden="true"></div>
    <div class="atmosphere-overlay" data-atmosphere-overlay data-atmosphere="warm-morning"></div>
    <div class="world-prompts-layer" data-world-prompts></div>
    <div class="ui-layer" data-ui-layer></div>
    <div class="phone-dock-layer" data-phone-dock></div>
    <div class="cutscene-overlay" data-cutscene-overlay aria-hidden="true"></div>
    <div class="chapter-card-overlay" data-chapter-card-overlay aria-hidden="true"></div>
    <div class="autosave-indicator" data-autosave-indicator aria-live="polite" aria-hidden="true">
      <span class="autosave-glyph" aria-hidden="true"></span>
      <span class="autosave-label">Salvo</span>
    </div>
    <div class="minigame-overlay" data-minigame-overlay aria-hidden="true"></div>
    <div class="activity-toast-host" data-activity-toast-host aria-live="polite"></div>
  </div>
`;

const stageShellEl = rootEl.querySelector<HTMLElement>('[data-stage-root]');
const worldHostEl = rootEl.querySelector<HTMLElement>('[data-world-host]');
const atmosphereOverlayEl = rootEl.querySelector<HTMLElement>('[data-atmosphere-overlay]');
const promptsLayerEl = rootEl.querySelector<HTMLElement>('[data-world-prompts]');
const uiLayerEl = rootEl.querySelector<HTMLElement>('[data-ui-layer]');
const phoneDockEl = rootEl.querySelector<HTMLElement>('[data-phone-dock]');
const cutsceneOverlayEl = rootEl.querySelector<HTMLElement>('[data-cutscene-overlay]');
const chapterCardOverlayEl = rootEl.querySelector<HTMLElement>('[data-chapter-card-overlay]');
const autosaveIndicatorEl = rootEl.querySelector<HTMLElement>('[data-autosave-indicator]');
const minigameOverlayEl = rootEl.querySelector<HTMLElement>('[data-minigame-overlay]');
const activityToastHostEl = rootEl.querySelector<HTMLElement>('[data-activity-toast-host]');

if (
  !worldHostEl ||
  !atmosphereOverlayEl ||
  !promptsLayerEl ||
  !uiLayerEl ||
  !phoneDockEl ||
  !cutsceneOverlayEl ||
  !chapterCardOverlayEl ||
  !autosaveIndicatorEl ||
  !minigameOverlayEl ||
  !activityToastHostEl
) {
  throw new Error('Falha ao inicializar camadas do palco 2D.');
}

const world2d = new World2D(worldHostEl);
const audio = new AudioEngine();

const INTRO_SEEN_SESSION_KEY = 'entre_linhas_intro_seen_v1';

function hasSeenIntroInSession(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeenInSession(): void {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

let screen: ScreenMode = hasSeenIntroInSession() ? 'title' : 'intro';
let lastSyncedScreen: ScreenMode | null = null;
let selectedGender: Gender = 'fem';
let gameState: GameState | null = null;
let activeModal: ActiveModal = 'none';
let activeGalleryTab: GalleryTab = 'backdrop';
let audioMixerOpen = false;
let gameSettings: GameSettings = loadGameSettings();
let activeHotspotNote: { label: string; text: string } | null = null;
let lastRecordedNodeKey = '';
let activeVoiceForNode = false;

function applyGameSettingsLive(): void {
  (
    world2d as unknown as {
      setGraphicsOptions?: (o: {
        preset: GraphicsPreset;
        particlesEnabled: boolean;
        reducedMotion: boolean;
      }) => void;
    }
  ).setGraphicsOptions?.({
    preset: gameSettings.graphicsPreset,
    particlesEnabled: gameSettings.particlesEnabled,
    reducedMotion: gameSettings.reducedMotion,
  });

  document.documentElement.style.setProperty(
    '--ui-font-scale',
    String(getFontScaleMultiplier(gameSettings.fontScale)),
  );
  document.documentElement.dataset.reducedMotion = gameSettings.reducedMotion ? 'true' : 'false';
  document.documentElement.dataset.gfx = gameSettings.graphicsPreset;

  if (gameSettings.reducedMotion) {
    stageShellEl?.classList.remove('is-aura-shaking');
  }
}

const SEEN_PHONE_STORAGE_KEY = 'entre_linhas_seen_phone_v1';

function loadSeenPhoneMsgIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SEEN_PHONE_STORAGE_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set<string>(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set<string>();
}

function saveSeenPhoneMsgIds(): void {
  try {
    window.localStorage.setItem(
      SEEN_PHONE_STORAGE_KEY,
      JSON.stringify(Array.from(seenPhoneMsgIds)),
    );
  } catch {
    // Ignore storage write errors
  }
}

function clearSeenPhoneMsgIds(): void {
  seenPhoneMsgIds.clear();
  try {
    window.localStorage.removeItem(SEEN_PHONE_STORAGE_KEY);
  } catch {
    // Ignore storage remove errors
  }
}

const seenPhoneMsgIds = loadSeenPhoneMsgIds();

const phoneWidget = new PhoneWidget(phoneDockEl, {
  audio,
  onOpenChange: (isOpen) => {
    stageShellEl?.classList.toggle('is-phone-open', isOpen);
  },
  onClickSfx: () => {
    audio.unlock();
    audio.playUiClick();
  },
  onMarkMessagesRead: (ids) => {
    for (const id of ids) {
      seenPhoneMsgIds.add(id);
    }
    saveSeenPhoneMsgIds();
  },
  onOpenGalleryFull: () => {
    audio.unlock();
    audio.playUiClick();
    phoneWidget.close();
    activeModal = 'gallery';
    syncWorldToCurrentState();
    renderStageOnlyPreserveText();
  },
});

function isTouchDevice(): boolean {
  return (
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window
  );
}

function isFullscreenActive(): boolean {
  return Boolean(
    document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement,
  );
}

function canToggleFullscreen(): boolean {
  const doc = document as Document & { webkitFullscreenEnabled?: boolean };
  if (doc.fullscreenEnabled === false || doc.webkitFullscreenEnabled === false) {
    return false;
  }
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

function toggleFullscreen(): void {
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };

  if (isFullscreenActive()) {
    try {
      const res = doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.();
      if (res && typeof (res as Promise<void>).catch === 'function') {
        (res as Promise<void>).catch(() => {});
      }
    } catch {
      // Ignore fullscreen exit errors
    }
    return;
  }

  try {
    const res = el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.();
    if (res && typeof (res as Promise<void>).catch === 'function') {
      (res as Promise<void>).catch(() => {});
    }
  } catch {
    // Ignore fullscreen request errors
  }

  if (isTouchDevice()) {
    try {
      (window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> })
        ?.lock?.('landscape')
        ?.catch(() => {});
    } catch {
      // Ignore orientation lock errors when not supported by browser
    }
  }
}

function syncPhoneWidget(): void {
  const node = gameState ? getNode(gameState.currentNodeId) : null;
  const visible =
    screen === 'game' &&
    !activeCutscene &&
    !activeMiniGameCleanup &&
    !activeHotspotCutsceneCleanup &&
    node?.atmosphere !== 'dream-night';
  stageShellEl?.classList.toggle('has-phone-visible', visible && Boolean(gameState));
  phoneWidget.sync(gameState, node, seenPhoneMsgIds, visible);
}

// Consequence toast state (Dispatch-style editorial notification)
let consequenceToast: { kicker: string; sub: string; fading: boolean } | null = null;
let consequenceFadeTimer: number | null = null;
let consequenceClearTimer: number | null = null;

// Typewriter state
let fullDialogueText = '';
let revealedLength = 0;
let isTyping = false;
let typewriterTimer: number | null = null;

// Latest projected prompts from World2D
let latestPrompts: ProjectedInteractable[] = [];

// Async portrait resolution generation guard
let renderGeneration = 0;

interface CutscenePlayback {
  def: CutsceneDefinition;
  beatIndex: number;
  gender: Gender;
  beatTimer: number | null;
  onComplete: () => void;
}

let activeCutscene: CutscenePlayback | null = null;
let cutsceneCloseTimer: number | null = null;
let activeMiniGameCleanup: (() => void) | null = null;
let activeHotspotCutsceneCleanup: (() => void) | null = null;
let activityToastFadeTimer: number | null = null;
let activityToastClearTimer: number | null = null;
const clearedAuraNodes = new Set<string>();
const exitNudgedNodes = new Set<string>();
let lastDreamDissolveNode: string | null = null;

// Intro sequence state
const INTRO_BEAT_DURATIONS = [2400, 3000, 2800] as const;
let introRunning = false;
let introExiting = false;
let introFadeTimer: number | null = null;
let introBeatTimer: number | null = null;
let introExitTimer: number | null = null;

// Chapter title card state
let chapterCardHoldTimer: number | null = null;
let chapterCardClearTimer: number | null = null;

// Autosave indicator state
let autosaveIndicatorTimer: number | null = null;

// Cinematic credits state
let creditsPaused = false;
let creditsManualMode = false;
let creditsAnimationDelaySec = 0;

function clearIntroTimers(): void {
  if (introFadeTimer !== null) {
    window.clearTimeout(introFadeTimer);
    introFadeTimer = null;
  }
  if (introBeatTimer !== null) {
    window.clearTimeout(introBeatTimer);
    introBeatTimer = null;
  }
  if (introExitTimer !== null) {
    window.clearTimeout(introExitTimer);
    introExitTimer = null;
  }
  introRunning = false;
  introExiting = false;
}

function clearChapterTitleCard(): void {
  if (chapterCardHoldTimer !== null) {
    window.clearTimeout(chapterCardHoldTimer);
    chapterCardHoldTimer = null;
  }
  if (chapterCardClearTimer !== null) {
    window.clearTimeout(chapterCardClearTimer);
    chapterCardClearTimer = null;
  }
  if (chapterCardOverlayEl) {
    chapterCardOverlayEl.classList.remove('is-active', 'is-leaving');
    chapterCardOverlayEl.setAttribute('aria-hidden', 'true');
    chapterCardOverlayEl.innerHTML = '';
  }
}

function dismissChapterTitleCard(): void {
  if (!chapterCardOverlayEl || !chapterCardOverlayEl.classList.contains('is-active')) return;
  if (chapterCardHoldTimer !== null) {
    window.clearTimeout(chapterCardHoldTimer);
    chapterCardHoldTimer = null;
  }
  if (chapterCardClearTimer !== null) {
    window.clearTimeout(chapterCardClearTimer);
    chapterCardClearTimer = null;
  }
  chapterCardOverlayEl.classList.add('is-leaving');
  chapterCardOverlayEl.setAttribute('aria-hidden', 'true');
  chapterCardClearTimer = window.setTimeout(() => {
    clearChapterTitleCard();
  }, 420);
}

function showChapterTitleCard(kicker: string, title: string, subtitle: string): void {
  if (!chapterCardOverlayEl) return;
  clearChapterTitleCard();

  chapterCardOverlayEl.innerHTML = `
    <div class="chapter-card-inner" data-chapter-card-dismiss>
      <span class="chapter-card-kicker">${escapeHtml(kicker)}</span>
      <h2 class="chapter-card-title">${escapeHtml(title)}</h2>
      <div class="chapter-card-rule" aria-hidden="true"></div>
      <p class="chapter-card-subtitle">${escapeHtml(subtitle)}</p>
    </div>
  `;

  chapterCardOverlayEl.setAttribute('aria-hidden', 'false');
  void chapterCardOverlayEl.offsetWidth;
  chapterCardOverlayEl.classList.add('is-active');

  chapterCardOverlayEl
    .querySelector('[data-chapter-card-dismiss]')
    ?.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.unlock();
      dismissChapterTitleCard();
    });

  chapterCardHoldTimer = window.setTimeout(() => {
    dismissChapterTitleCard();
  }, 2250);
}

function clearAutosaveIndicator(): void {
  if (autosaveIndicatorTimer !== null) {
    window.clearTimeout(autosaveIndicatorTimer);
    autosaveIndicatorTimer = null;
  }
  if (autosaveIndicatorEl) {
    autosaveIndicatorEl.classList.remove('is-visible');
    autosaveIndicatorEl.setAttribute('aria-hidden', 'true');
  }
}

function triggerAutosaveIndicator(): void {
  if (!autosaveIndicatorEl || screen !== 'game') return;
  if (autosaveIndicatorTimer !== null) {
    window.clearTimeout(autosaveIndicatorTimer);
    autosaveIndicatorTimer = null;
  }
  autosaveIndicatorEl.classList.remove('is-visible');
  void autosaveIndicatorEl.offsetWidth;
  autosaveIndicatorEl.classList.add('is-visible');
  autosaveIndicatorEl.setAttribute('aria-hidden', 'false');

  autosaveIndicatorTimer = window.setTimeout(() => {
    autosaveIndicatorEl.classList.remove('is-visible');
    autosaveIndicatorEl.setAttribute('aria-hidden', 'true');
    autosaveIndicatorTimer = null;
  }, 1600);
}

function autosaveGameState(state: GameState, label: string): void {
  saveToSlot(AUTOSAVE_SLOT, state, label);
  triggerAutosaveIndicator();
}

function getActiveInterference(node: StoryNode): AuraInterferenceConfig | null {
  if (!node.auraInterference) return null;
  if (clearedAuraNodes.has(node.id)) return null;
  return node.auraInterference;
}

function findForcedNegativeChoice(
  node: StoryNode,
  state: GameState,
  forcedId: string,
): ChoiceOption | undefined {
  const choices = getVisibleChoices(node, state);
  return (
    choices.find((c) => c.id === forcedId || c.flagToSet === forcedId) ??
    choices.find((c) => c.isNegativeOption)
  );
}

function mapBackgroundToEnvironment(background: string): WorldEnvironment {
  if (background.includes('bg_bedroom.png') || background.includes('bedroom')) return 'bedroom';
  if (background.includes('bg_college_corridor.png') || background.includes('college_corridor')) {
    return 'college_corridor';
  }
  if (background.includes('bg_riverside_park.png') || background.includes('riverside_park')) {
    return 'riverside_park';
  }
  if (background.includes('westbridge_street')) return 'westbridge_street';
  if (background.includes('college')) return 'college';
  return 'living_room';
}

function getNode(nodeId: string): StoryNode {
  const ALL_NODES: Record<string, StoryNode> = {
    ...ACT1_NODES,
    ...ACT2_NODES,
    ...ACT3_NODES,
    ...ACT4_NODES,
    ...ACT5_NODES,
  };
  return ALL_NODES[nodeId] ?? ALL_NODES[START_NODE_ID];
}

function isExplorationNode(nodeId: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXPLORATION_NODES, nodeId);
}

function getExplorationConfig(nodeId: string): ExplorationConfig | null {
  return EXPLORATION_NODES[nodeId] ?? null;
}

function getSpeakerLabel(node: StoryNode, gender: Gender): string {
  if (node.speaker === 'narrator') return '';
  if (node.speakerDisplay) return node.speakerDisplay(gender);
  return DEFAULT_SPEAKER_NAMES[node.speaker](gender);
}

function getVisibleChoices(node: StoryNode, state: GameState): ChoiceOption[] {
  if (!node.choices) return [];
  return node.choices.filter((c) => (c.condition ? c.condition(state) : true));
}

function isNpcId(id: CharacterId): id is NpcId {
  return (
    id === 'mother' ||
    id === 'sister' ||
    id === 'olivia' ||
    id === 'ethan' ||
    id === 'maya' ||
    id === 'father' ||
    id === 'noah' ||
    id === 'lucas' ||
    id === 'chloe'
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stopTypewriter(): void {
  if (typewriterTimer !== null) {
    window.clearTimeout(typewriterTimer);
    typewriterTimer = null;
  }
  isTyping = false;
}

function finishTypewriterImmediately(): void {
  stopTypewriter();
  revealedLength = fullDialogueText.length;
  const textEl = uiLayerEl?.querySelector<HTMLElement>('[data-dialogue-text]');
  if (textEl) {
    textEl.textContent = fullDialogueText;
  }
  updatePostTypewriterControls();
}

function updatePostTypewriterControls(): void {
  const choicesEl = uiLayerEl?.querySelector<HTMLElement>('[data-choices-container]');
  const hintEl = uiLayerEl?.querySelector<HTMLElement>('[data-advance-hint]');
  if (choicesEl) {
    choicesEl.style.display = isTyping ? 'none' : 'flex';
  }
  if (hintEl) {
    hintEl.style.visibility = isTyping ? 'hidden' : 'visible';
  }
}

function startTypewriter(text: string, speaker: CharacterId = 'narrator'): void {
  stopTypewriter();
  fullDialogueText = text;
  revealedLength = 0;
  isTyping = text.length > 0;

  const textEl = uiLayerEl?.querySelector<HTMLElement>('[data-dialogue-text]');
  if (!textEl) return;

  if (!isTyping) {
    textEl.textContent = '';
    updatePostTypewriterControls();
    return;
  }

  const baseMs = getTypewriterMsPerChar(gameSettings.textSpeed);
  if (baseMs <= 0) {
    revealedLength = fullDialogueText.length;
    isTyping = false;
    textEl.textContent = fullDialogueText;
    updatePostTypewriterControls();
    return;
  }

  textEl.textContent = '';
  updatePostTypewriterControls();

  const step = () => {
    if (!isTyping) return;
    revealedLength += 1;
    const currentTextEl = uiLayerEl?.querySelector<HTMLElement>('[data-dialogue-text]');
    if (currentTextEl) {
      currentTextEl.textContent = fullDialogueText.slice(0, revealedLength);
    }

    const ch = fullDialogueText[revealedLength - 1];
    if (ch && !/\s/.test(ch) && revealedLength % 3 === 1 && !activeVoiceForNode) {
      audio.playTypeTick(speaker);
    }

    if (revealedLength >= fullDialogueText.length) {
      stopTypewriter();
      updatePostTypewriterControls();
      return;
    }

    const delay =
      ch === '.' || ch === '!' || ch === '?'
        ? Math.round(baseMs * 6.5)
        : ch === ',' || ch === ';' || ch === ':' || ch === '—'
          ? Math.round(baseMs * 3)
          : baseMs;
    typewriterTimer = window.setTimeout(step, delay);
  };

  typewriterTimer = window.setTimeout(step, baseMs);
}

function clearConsequenceTimers(): void {
  if (consequenceFadeTimer !== null) {
    window.clearTimeout(consequenceFadeTimer);
    consequenceFadeTimer = null;
  }
  if (consequenceClearTimer !== null) {
    window.clearTimeout(consequenceClearTimer);
    consequenceClearTimer = null;
  }
}

function triggerConsequenceToast(choice: ChoiceOption): void {
  if (!choice.decisionId) return;

  audio.playConsequenceSting();
  clearConsequenceTimers();
  consequenceToast = {
    kicker: 'Consequência registrada',
    sub: choice.knowledgePair ? 'Eles vão lembrar disso.' : 'Esse gesto permanece na história.',
    fading: false,
  };

  consequenceFadeTimer = window.setTimeout(() => {
    if (!consequenceToast) return;
    consequenceToast = { ...consequenceToast, fading: true };
    const toastEl = uiLayerEl?.querySelector<HTMLElement>('[data-consequence-toast]');
    toastEl?.classList.add('fading');
  }, 2900);

  consequenceClearTimer = window.setTimeout(() => {
    consequenceToast = null;
    const toastEl = uiLayerEl?.querySelector<HTMLElement>('[data-consequence-toast]');
    toastEl?.remove();
  }, 3450);
}

function getLatestSaveSlot(): string | null {
  const candidates = [AUTOSAVE_SLOT, ...SAVE_SLOTS];
  let bestSlot: string | null = null;
  let bestTime = -1;

  for (const slot of candidates) {
    if (!hasSave(slot)) continue;
    const summary = getSaveSummary(slot);
    const ts = summary?.savedAt ? Date.parse(summary.savedAt) : 0;
    if (ts >= bestTime) {
      bestTime = ts;
      bestSlot = slot;
    }
  }

  return bestSlot;
}

function buildNpcSpecsForNode(node: StoryNode, exploreConfig: ExplorationConfig | null): WorldNpcSpec[] {
  if (exploreConfig) {
    return exploreConfig.npcs;
  }

  const specs: WorldNpcSpec[] = [];
  const seen = new Set<NpcId>();

  const hasTwoNpcs =
    Boolean(node.leftChar && isNpcId(node.leftChar.id)) &&
    Boolean(node.rightChar && isNpcId(node.rightChar.id));

  const defaultNpcX = (id: NpcId, isLeft: boolean): number => {
    if (node.id === 'a2_08_offscreen_college') {
      if (id === 'olivia') return -0.8;
      if (id === 'ethan') return 0.9;
    }
    if (node.id === 'a3_09_offscreen_corridor') {
      if (id === 'noah') return -0.9;
      if (id === 'olivia') return 0.95;
    }
    if (
      node.id === 'a3_03_group_noah_lucas' ||
      node.id === 'a3_04_noah_conflict' ||
      node.id === 'a3_04a_defend_lucas' ||
      node.id === 'a3_04b_challenge_noah' ||
      node.id === 'a3_04c_stay_silent' ||
      node.id === 'a3_04_aura_remark' ||
      node.id === 'a3_05_study_session' ||
      node.id === 'a3_05b_after_board'
    ) {
      if (id === 'noah') return -2.1;
      if (id === 'lucas') return 2.1;
    }
    if (node.id === 'a1_14b_family_dinner') {
      if (id === 'mother') return -1.85;
      if (id === 'father') return 1.95;
    }
    if (node.isOffscreen) return isLeft ? -1.45 : 1.55;
    if (
      id === 'lucas' &&
      (node.id === 'a3_07_park_companion' ||
        node.id === 'a3_07b_park_choice' ||
        node.id === 'a3_07c_park_after' ||
        node.background === 'bg_riverside_park.png')
    ) {
      return 0.95;
    }
    if (hasTwoNpcs) {
      if (node.background === 'bg_college_corridor.png') return isLeft ? 0.6 : 2.15;
      return isLeft ? 1.05 : 2.75;
    }
    if (id === 'mother') return 1.65;
    if (id === 'father') return 1.75;
    if (id === 'sister') return node.id.startsWith('a2_') ? 1.8 : -2.1;
    if (id === 'olivia') return node.id.startsWith('a2_') ? 1.2 : 1.6;
    if (id === 'ethan') return 2.3;
    if (id === 'maya') return 0.65;
    if (id === 'noah') return 1.6;
    if (id === 'lucas') return 2.2;
    if (id === 'chloe') return 2.0;
    return isLeft ? -1.8 : 1.75;
  };

  if (node.leftChar && isNpcId(node.leftChar.id)) {
    seen.add(node.leftChar.id);
    specs.push({
      id: node.leftChar.id,
      x: defaultNpcX(node.leftChar.id, true),
      z: -0.25,
      active: Boolean(node.leftChar.active ?? node.speaker === node.leftChar.id),
    });
  }

  if (node.rightChar && isNpcId(node.rightChar.id) && !seen.has(node.rightChar.id)) {
    seen.add(node.rightChar.id);
    specs.push({
      id: node.rightChar.id,
      x: defaultNpcX(node.rightChar.id, false),
      z: -0.25,
      active: Boolean(node.rightChar.active ?? node.speaker === node.rightChar.id),
    });
  }

  if (node.id === 'a1_11_college_arrival' && !seen.has('olivia')) {
    specs.push({
      id: 'olivia',
      x: 2.1,
      z: -0.25,
      active: false,
    });
  }

  if (
    (node.id === 'a2_02_college_yard' || node.id === 'a2_02b_olivia_greet') &&
    !seen.has('ethan')
  ) {
    specs.push({
      id: 'ethan',
      x: 2.3,
      z: -0.25,
      active: false,
    });
  }

  if (gameState && (ACT4_PARTNER_NODES.has(node.id) || ACT5_PARTNER_NODES.has(node.id))) {
    const partner = resolveAct4Partner(gameState);
    const isAct5Partner = ACT5_PARTNER_NODES.has(node.id);
    const isLucasParkDate =
      !isAct5Partner &&
      partner === 'lucas' &&
      (node.id === 'a4_05b_date_scene' ||
        node.id === 'a4_05c_confession_choice' ||
        node.id === 'a4_05d_dating_accepted' ||
        node.id === 'a4_05e_stay_close' ||
        node.background === 'bg_riverside_park.png');
    const partnerX = isAct5Partner ? 1.65 : isLucasParkDate ? 0.95 : 2.1;
    const existingIdx = specs.findIndex((s) => s.id === partner);
    if (existingIdx >= 0) {
      specs[existingIdx] = { id: partner, x: partnerX, z: -0.25, active: true };
    } else {
      specs.push({ id: partner, x: partnerX, z: -0.25, active: true });
    }
  }

  return specs;
}

function toWorldInteractable(
  id: string,
  label: string,
  kind: 'hotspot' | 'npc' | 'exit',
  inspected?: boolean,
): WorldInteractableSpec {
  const coords = INTERACTABLE_WORLD_COORDS[id] ?? { x: 0, y: 1.5, z: -0.5 };
  return {
    id,
    label,
    x: coords.x,
    y: coords.y,
    z: coords.z,
    kind,
    inspected,
  };
}

function setWorldPlayerVisible(visible: boolean): void {
  (world2d as unknown as { setPlayerVisible?: (v: boolean) => void }).setPlayerVisible?.(visible);
}

function setWorldDreamSilhouette(mode: 'off' | 'present' | 'fading'): void {
  (
    world2d as unknown as {
      setDreamSilhouette?: (m: 'off' | 'present' | 'fading') => void;
    }
  ).setDreamSilhouette?.(mode);
}

function syncWorldToCurrentState(): void {
  if (screen === 'intro' || screen === 'title' || !gameState) {
    stageShellEl?.classList.remove('is-aura-shaking');
    stageShellEl?.classList.remove('is-psych-dread');
    atmosphereOverlayEl?.setAttribute('data-atmosphere', 'warm-morning');
    world2d.setGender(selectedGender);
    world2d.setEnvironment('living_room', 'warm-morning');
    setWorldPlayerVisible(true);
    setWorldDreamSilhouette('off');
    world2d.setCameraZoom(1.0);
    lastDreamDissolveNode = null;
    audio.setSceneAudio('living_room', 'warm-morning');
    if (lastSyncedScreen !== 'title' && lastSyncedScreen !== 'intro') {
      world2d.setPlayerPosition(-0.75, 1);
    }
    lastSyncedScreen = screen;
    world2d.setVisibleNpcs([]);
    world2d.setInteractables([]);
    world2d.setMovementEnabled(false);
    renderWorldPrompts([]);
    return;
  }

  const node = getNode(gameState.currentNodeId);
  const prevEnv = world2d.getEnvironment();
  const isLucasParkDate =
    resolveAct4Partner(gameState) === 'lucas' &&
    (node.id === 'a4_05b_date_scene' ||
      node.id === 'a4_05c_confession_choice' ||
      node.id === 'a4_05d_dating_accepted' ||
      node.id === 'a4_05e_stay_close');
  const env = isLucasParkDate ? 'riverside_park' : mapBackgroundToEnvironment(node.background);
  const interference = getActiveInterference(node);
  const atmosphere =
    interference?.mode === 'breathe' ? 'subtle-aura' : (node.atmosphere ?? 'warm-morning');
  atmosphereOverlayEl?.setAttribute('data-atmosphere', atmosphere);
  stageShellEl?.classList.toggle(
    'is-aura-shaking',
    !gameSettings.reducedMotion && Boolean(interference) && activeModal === 'none',
  );
  stageShellEl?.classList.toggle('is-psych-dread', PSYCH_DREAD_NODES.has(node.id));

  world2d.setGender(gameState.gender);
  world2d.setEnvironment(env, atmosphere);
  setWorldPlayerVisible(
    node.id !== 'a1_14_offscreen_home' &&
      node.id !== 'a2_08_offscreen_college' &&
      node.id !== 'a3_09_offscreen_corridor' &&
      !node.isOffscreen,
  );
  audio.setSceneAudio(env, atmosphere as SceneAtmosphere);

  if (node.id === 'a3_11b_dream_corridor') {
    setWorldDreamSilhouette('present');
    world2d.setCameraZoom(1.06);
    lastDreamDissolveNode = null;
  } else if (node.id === 'a3_11c_dream_eyes') {
    setWorldDreamSilhouette('fading');
    world2d.setCameraZoom(1.0);
    if (lastDreamDissolveNode !== 'a3_11c_dream_eyes') {
      lastDreamDissolveNode = 'a3_11c_dream_eyes';
      (audio as unknown as { playDreamDissolve?: () => void }).playDreamDissolve?.();
    }
  } else {
    setWorldDreamSilhouette('off');
    world2d.setCameraZoom(1.0);
    lastDreamDissolveNode = null;
  }

  if (lastSyncedScreen !== 'game' || prevEnv !== env) {
    const startX =
      node.id === 'a1_01_morning_intro'
        ? -0.8
        : node.id === 'a1_15_evening_window' || node.id === 'a2_09_evening_rain_edge'
          ? -1.6
          : node.id === 'a1_11_college_arrival' || node.id === 'a3_02_corridor_chloe'
            ? -1.2
            : node.id === 'a2_02_college_yard'
              ? -1.4
              : node.id === 'a2_01_week2_morning'
                ? -0.4
                : node.id === 'a3_06_park_explore'
                  ? -1.0
                  : node.id === 'a3_10_pre_dream_bedroom'
                    ? -0.9
                    : node.id === 'a3_11a_dream_street'
                      ? -1.8
                      : node.id === 'a3_11b_dream_corridor'
                        ? -1.4
                        : env === 'westbridge_street'
                          ? -2.2
                          : 0;
    world2d.setPlayerPosition(startX, 1);
    lastSyncedScreen = 'game';
  }

  if (node.id === 'a1_14b_family_dinner') {
    world2d.setPlayerPosition(-0.15, 1);
  } else if (
    node.id === 'a3_03_group_noah_lucas' ||
    node.id === 'a3_04_noah_conflict' ||
    node.id === 'a3_05_study_session'
  ) {
    world2d.setPlayerPosition(0.05, 1);
  }

  const exploreConfig = getExplorationConfig(node.id);
  const npcSpecs = buildNpcSpecsForNode(node, exploreConfig);

  // Universal anti-overlap guard: keep characters cleanly separated in dialogue scenes
  const isPlayerShown =
    node.id !== 'a1_14_offscreen_home' &&
    node.id !== 'a2_08_offscreen_college' &&
    node.id !== 'a3_09_offscreen_corridor' &&
    !node.isOffscreen;

  if (!exploreConfig && isPlayerShown && npcSpecs.length > 0) {
    let px = world2d.getPlayerX();
    const minDist = 1.25;
    const maxDist = 2.25;
    const tooClose = npcSpecs.some((npc) => Math.abs(npc.x - px) < minDist);
    if (tooClose) {
      const avgNpcX = npcSpecs.reduce((sum, n) => sum + n.x, 0) / npcSpecs.length;
      const candidateX = avgNpcX >= 0 ? avgNpcX - 1.55 : avgNpcX + 1.55;
      const candidateStillClose = npcSpecs.some((npc) => Math.abs(npc.x - candidateX) < minDist);
      px = candidateStillClose ? 0 : candidateX;
      world2d.setPlayerPosition(px, avgNpcX >= px ? 1 : -1);
    } else if (npcSpecs.length === 1) {
      const targetNpc = npcSpecs[0];
      if (Math.abs(targetNpc.x - px) > maxDist) {
        const approachDir = targetNpc.x >= -1.0 ? -1 : 1;
        px = targetNpc.x + approachDir * 1.55;
        world2d.setPlayerPosition(px, targetNpc.x >= px ? 1 : -1);
      }
    }
  }

  world2d.setVisibleNpcs(npcSpecs);

  const interactables: WorldInteractableSpec[] = [];
  if (exploreConfig) {
    for (const spot of exploreConfig.hotspots) {
      interactables.push(
        toWorldInteractable(
          spot.id,
          spot.label,
          'hotspot',
          Boolean(gameState.inspectedHotspots[spot.id]),
        ),
      );
    }
    interactables.push(
      toWorldInteractable(exploreConfig.exitId, exploreConfig.exitLabel, exploreConfig.exitKind),
    );
  } else if (node.hotspots && node.hotspots.length > 0) {
    for (const spot of node.hotspots) {
      interactables.push(
        toWorldInteractable(
          spot.id,
          spot.label,
          'hotspot',
          Boolean(gameState.inspectedHotspots[spot.id]),
        ),
      );
    }
  }

  world2d.setInteractables(interactables);
  const canMove = Boolean(exploreConfig) && activeModal === 'none';
  world2d.setMovementEnabled(canMove);

  if (interactables.length === 0) {
    renderWorldPrompts([]);
  }
}

function renderWorldPrompts(prompts: ProjectedInteractable[]): void {
  latestPrompts = prompts;
  if (!promptsLayerEl) return;

  if (screen !== 'game' || activeModal !== 'none' || !gameState || prompts.length === 0) {
    if (promptsLayerEl.childElementCount > 0) {
      promptsLayerEl.innerHTML = '';
    }
    return;
  }

  const activeIds = new Set(prompts.map((p) => p.id));

  // Remove stale prompt buttons that are no longer projected
  Array.from(promptsLayerEl.children).forEach((child) => {
    const el = child as HTMLElement;
    const id = el.dataset.worldPromptId;
    if (!id || !activeIds.has(id)) {
      el.remove();
    }
  });

  const touchDevice = isTouchDevice();

  // Update existing buttons in place or create new ones (prevents click loss at 60fps)
  for (const p of prompts) {
    const isExit = p.kind === 'exit' || p.kind === 'npc';
    const isInspected = !isExit && Boolean(p.inspected ?? gameState.inspectedHotspots[p.id]);

    let btn = promptsLayerEl.querySelector<HTMLButtonElement>(
      `[data-world-prompt-id="${CSS.escape(p.id)}"]`,
    );

    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.worldPromptId = p.id;
      btn.innerHTML = `
        <span class="prompt-key">${touchDevice ? '•' : 'E'}</span>
        <span class="prompt-label"></span>
        <span class="prompt-check" style="display: none;">✓</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleWorldInteract(p.id);
      });
      promptsLayerEl.appendChild(btn);
    }

    const keyEl = btn.querySelector<HTMLElement>('.prompt-key');
    const desiredKey = touchDevice ? '•' : 'E';
    if (keyEl && keyEl.textContent !== desiredKey) {
      keyEl.textContent = desiredKey;
    }

    btn.className = [
      'world-prompt',
      p.inRange ? 'in-range' : 'is-distant',
      isInspected ? 'inspected' : '',
      isExit ? 'exit-trigger' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const viewportWidth = promptsLayerEl.clientWidth || window.innerWidth;
    // Always reserve enough margin for expanded hover/in-range labels so no button ever clips off screen
    const halfMargin = 152;
    const minLeft = halfMargin;
    const maxLeft = Math.max(minLeft, viewportWidth - halfMargin);
    const clampedLeft = Math.min(maxLeft, Math.max(minLeft, Math.round(p.screenX)));

    btn.style.left = `${clampedLeft}px`;
    btn.style.top = `${Math.round(p.screenY)}px`;

    const labelEl = btn.querySelector<HTMLElement>('.prompt-label');
    if (labelEl && labelEl.textContent !== p.label) {
      labelEl.textContent = p.label;
    }

    const checkEl = btn.querySelector<HTMLElement>('.prompt-check');
    if (checkEl) {
      checkEl.style.display = isInspected ? 'inline' : 'none';
    }
  }
}

function findHotspotById(node: StoryNode, id: string): HotspotItem | undefined {
  const direct = node.hotspots?.find((h) => h.id === id);
  if (direct) return direct;

  const exploreConfig = getExplorationConfig(node.id);
  return exploreConfig?.hotspots.find((h) => h.id === id);
}

function handleWorldInteract(interactId: string): void {
  if (
    screen !== 'game' ||
    activeModal !== 'none' ||
    !gameState ||
    activeMiniGameCleanup !== null ||
    activeHotspotCutsceneCleanup !== null
  ) {
    return;
  }
  const node = getNode(gameState.currentNodeId);

  const exploreConfig = getExplorationConfig(node.id);

  if (exploreConfig && interactId === exploreConfig.exitId && node.nextNodeId) {
    const inspectedInRoom = exploreConfig.hotspots.filter((h) =>
      Boolean(gameState!.inspectedHotspots[h.id]),
    ).length;
    const requiredMin = Math.min(2, exploreConfig.hotspots.length);
    if (inspectedInRoom < requiredMin && !exitNudgedNodes.has(node.id)) {
      exitNudgedNodes.add(node.id);
      audio.playUiHover();
      triggerActivityToast('Sem pressa — dê uma olhada ao redor antes de seguir.', 'Exploração');
      return;
    }
    enterNode(node.nextNodeId);
    return;
  }

  const hotspot = findHotspotById(node, interactId);
  if (hotspot) {
    handleHotspotInspect(hotspot);
  }
}

function clearCutsceneTimers(): void {
  if (activeCutscene?.beatTimer !== null && activeCutscene?.beatTimer !== undefined) {
    window.clearTimeout(activeCutscene.beatTimer);
    activeCutscene.beatTimer = null;
  }
  if (cutsceneCloseTimer !== null) {
    window.clearTimeout(cutsceneCloseTimer);
    cutsceneCloseTimer = null;
  }
}

function renderCutsceneShell(): void {
  if (!cutsceneOverlayEl) return;
  cutsceneOverlayEl.innerHTML = `
    <div class="cutscene-bars">
      <div class="cutscene-bar cutscene-bar-top"></div>
      <div class="cutscene-stage-click" data-cutscene-advance></div>
      <div class="cutscene-bar cutscene-bar-bottom" data-cutscene-advance>
        <div class="cutscene-subtitle-wrap">
          <p class="cutscene-subtitle" data-cutscene-subtitle></p>
        </div>
        <div class="cutscene-controls">
          <div class="cutscene-progress-track" aria-hidden="true">
            <div class="cutscene-progress-fill" data-cutscene-progress></div>
          </div>
          <button class="cutscene-skip-btn" data-cutscene-skip type="button">
            <span>Pular ▸</span>
            <kbd class="cutscene-skip-kbd">Esc</kbd>
          </button>
        </div>
      </div>
    </div>
  `;

  cutsceneOverlayEl.querySelectorAll('[data-cutscene-advance]').forEach((el) => {
    el.addEventListener('click', () => {
      if (!activeCutscene) return;
      audio.unlock();
      audio.playUiClick();
      advanceCutsceneBeat();
    });
  });

  cutsceneOverlayEl.querySelector('[data-cutscene-skip]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeCutscene) return;
    audio.unlock();
    audio.playUiClick();
    skipCutscene();
  });
}

function applyCutsceneBeat(index: number): void {
  if (!activeCutscene) return;
  const { def, gender } = activeCutscene;
  if (index >= def.beats.length) {
    finishCutscene(false);
    return;
  }

  if (activeCutscene.beatTimer !== null) {
    window.clearTimeout(activeCutscene.beatTimer);
    activeCutscene.beatTimer = null;
  }

  activeCutscene.beatIndex = index;
  const beat = def.beats[index];

  if (beat.env !== undefined || beat.atmosphere !== undefined) {
    const nextEnv = beat.env ?? world2d.getEnvironment();
    const nextAtmo = beat.atmosphere ?? 'warm-morning';
    atmosphereOverlayEl?.setAttribute('data-atmosphere', nextAtmo);
    world2d.setEnvironment(nextEnv, nextAtmo);
    audio.setSceneAudio(nextEnv, nextAtmo);
  }

  world2d.setGender(gender);

  if (beat.npcs !== undefined) {
    world2d.setVisibleNpcs(beat.npcs);
  }
  if (beat.cameraZoom !== undefined) {
    world2d.setCameraZoom(beat.cameraZoom);
  }
  if (beat.cameraFocusX !== undefined) {
    world2d.setCameraFocusX(beat.cameraFocusX);
  }

  if (beat.actors) {
    for (const actor of beat.actors) {
      if (actor.id === 'protagonist') {
        if (actor.startX !== undefined) {
          world2d.setPlayerPosition(actor.startX, actor.startFacing);
        }
        if (actor.moveToX !== undefined) {
          world2d.movePlayerTo(actor.moveToX, actor.speedScale ?? 1);
        }
      } else {
        if (actor.startX !== undefined) {
          world2d.setNpcPosition(actor.id, actor.startX);
        }
        if (actor.moveToX !== undefined) {
          world2d.moveNpcTo(actor.id, actor.moveToX, actor.speedScale ?? 1);
        }
      }
    }
  }

  const subEl = cutsceneOverlayEl?.querySelector<HTMLElement>('[data-cutscene-subtitle]');
  if (subEl) {
    const text = beat.subtitle(gender);
    subEl.classList.remove('is-visible');
    subEl.textContent = text;
    if (text) {
      void subEl.offsetWidth;
      subEl.classList.add('is-visible');
    }
  }

  const progressEl = cutsceneOverlayEl?.querySelector<HTMLElement>('[data-cutscene-progress]');
  if (progressEl) {
    const totalMs = def.beats.reduce((acc, b) => acc + b.durationMs, 0) || 1;
    let elapsedBefore = 0;
    for (let i = 0; i < index; i++) {
      elapsedBefore += def.beats[i].durationMs;
    }
    const startPct = (elapsedBefore / totalMs) * 100;
    const endPct = ((elapsedBefore + beat.durationMs) / totalMs) * 100;
    progressEl.style.transition = 'none';
    progressEl.style.width = `${startPct.toFixed(1)}%`;
    void progressEl.offsetWidth;
    progressEl.style.transition = `width ${beat.durationMs}ms linear`;
    progressEl.style.width = `${endPct.toFixed(1)}%`;
  }

  activeCutscene.beatTimer = window.setTimeout(() => {
    applyCutsceneBeat(index + 1);
  }, beat.durationMs);
}

function advanceCutsceneBeat(): void {
  if (!activeCutscene) return;
  const nextIdx = activeCutscene.beatIndex + 1;
  if (nextIdx < activeCutscene.def.beats.length) {
    applyCutsceneBeat(nextIdx);
  } else {
    finishCutscene(false);
  }
}

function skipCutscene(): void {
  if (!activeCutscene) return;
  finishCutscene(true);
}

function isOffscreenCutscene(id: CutsceneId): boolean {
  return (
    id === 'cs_offscreen_home' ||
    id === 'cs_a2_offscreen_college' ||
    id === 'cs_a3_offscreen_corridor'
  );
}

function finishCutscene(skipped: boolean): void {
  const playback = activeCutscene;
  if (!playback) return;
  activeCutscene = null;

  if (playback.beatTimer !== null) {
    window.clearTimeout(playback.beatTimer);
    playback.beatTimer = null;
  }

  if (skipped) {
    let finalEnv = world2d.getEnvironment();
    let finalAtmo: SceneAtmosphere = 'warm-morning';
    let finalNpcs: WorldNpcSpec[] | undefined;
    let finalPlayerX: number | undefined;
    let finalFacing: 1 | -1 | undefined;
    const finalNpcPositions = new Map<NpcId, number>();

    for (const beat of playback.def.beats) {
      if (beat.env !== undefined) finalEnv = beat.env;
      if (beat.atmosphere !== undefined) finalAtmo = beat.atmosphere;
      if (beat.npcs !== undefined) finalNpcs = beat.npcs;
      if (beat.actors) {
        for (const actor of beat.actors) {
          if (actor.id === 'protagonist') {
            if (actor.startFacing !== undefined) finalFacing = actor.startFacing;
            if (actor.moveToX !== undefined) finalPlayerX = actor.moveToX;
            else if (actor.startX !== undefined) finalPlayerX = actor.startX;
          } else {
            const targetX = actor.moveToX ?? actor.startX;
            if (targetX !== undefined) {
              finalNpcPositions.set(actor.id, targetX);
            }
          }
        }
      }
    }

    atmosphereOverlayEl?.setAttribute('data-atmosphere', finalAtmo);
    world2d.setEnvironment(finalEnv, finalAtmo);
    audio.setSceneAudio(finalEnv, finalAtmo);
    if (finalNpcs !== undefined) {
      world2d.setVisibleNpcs(finalNpcs);
    }
    for (const [npcId, npcX] of finalNpcPositions.entries()) {
      world2d.setNpcPosition(npcId, npcX);
    }
    if (finalPlayerX !== undefined) {
      world2d.setPlayerPosition(finalPlayerX, finalFacing);
    }
  }

  world2d.setCameraZoom(1.0);
  world2d.setCameraFocusX(null);
  if (!isOffscreenCutscene(playback.def.id)) {
    setWorldPlayerVisible(true);
  }

  if (cutsceneOverlayEl) {
    cutsceneOverlayEl.classList.remove('is-active');
    cutsceneOverlayEl.classList.add('is-closing');
    cutsceneOverlayEl.setAttribute('aria-hidden', 'true');
    cutsceneCloseTimer = window.setTimeout(() => {
      if (activeCutscene) return;
      cutsceneOverlayEl.classList.remove('is-closing');
      cutsceneOverlayEl.innerHTML = '';
    }, 450);
  }

  playback.onComplete();
}

function triggerVoiceForNode(node: StoryNode): void {
  activeVoiceForNode = false;
  const voiceNodeId = node.id;
  void audio.playVoiceLine(voiceNodeId, node.speaker).then((played) => {
    if (screen === 'game' && gameState?.currentNodeId === voiceNodeId) {
      activeVoiceForNode = played;
    }
  });
}

function playCutscene(def: CutsceneDefinition, onComplete: () => void): void {
  clearCutsceneTimers();
  stopTypewriter();
  audio.stopVoiceLine();
  activeVoiceForNode = false;
  activeHotspotNote = null;
  audioMixerOpen = false;
  consequenceToast = null;
  clearConsequenceTimers();

  screen = 'game';
  activeModal = 'none';
  setWorldPlayerVisible(!isOffscreenCutscene(def.id));
  world2d.setInteractables([]);
  world2d.setMovementEnabled(false);
  renderWorldPrompts([]);
  if (uiLayerEl) {
    uiLayerEl.innerHTML = '';
  }

  activeCutscene = {
    def,
    beatIndex: 0,
    gender: gameState?.gender ?? selectedGender,
    beatTimer: null,
    onComplete,
  };
  syncPhoneWidget();

  renderCutsceneShell();
  if (cutsceneOverlayEl) {
    cutsceneOverlayEl.classList.remove('is-closing');
    cutsceneOverlayEl.setAttribute('aria-hidden', 'false');
    void cutsceneOverlayEl.offsetWidth;
    cutsceneOverlayEl.classList.add('is-active');
  }

  applyCutsceneBeat(0);
}

function clearActivityToast(): void {
  if (activityToastFadeTimer !== null) {
    window.clearTimeout(activityToastFadeTimer);
    activityToastFadeTimer = null;
  }
  if (activityToastClearTimer !== null) {
    window.clearTimeout(activityToastClearTimer);
    activityToastClearTimer = null;
  }
  if (activityToastHostEl) {
    activityToastHostEl.innerHTML = '';
  }
}

function triggerActivityToast(summaryText: string, kickerText = 'Atividade concluída'): void {
  if (!activityToastHostEl) return;
  clearActivityToast();

  const toastEl = document.createElement('div');
  toastEl.className = 'consequence-toast';
  toastEl.setAttribute('role', 'status');
  toastEl.innerHTML = `
    <span class="consequence-dot" aria-hidden="true"></span>
    <div class="consequence-text-wrap">
      <span class="consequence-kicker"></span>
      <span class="consequence-sub"></span>
    </div>
  `;
  const kickerEl = toastEl.querySelector<HTMLElement>('.consequence-kicker');
  if (kickerEl) {
    kickerEl.textContent = kickerText;
  }
  const subEl = toastEl.querySelector<HTMLElement>('.consequence-sub');
  if (subEl) {
    subEl.textContent = summaryText;
  }
  activityToastHostEl.appendChild(toastEl);

  activityToastFadeTimer = window.setTimeout(() => {
    toastEl.classList.add('fading');
  }, 3300);

  activityToastClearTimer = window.setTimeout(() => {
    toastEl.remove();
    activityToastFadeTimer = null;
    activityToastClearTimer = null;
  }, 3850);
}

function triggerAuraToast(messageText: string): void {
  if (!activityToastHostEl) return;
  clearActivityToast();

  const toastEl = document.createElement('div');
  toastEl.className = 'consequence-toast is-aura-toast';
  toastEl.setAttribute('role', 'status');
  toastEl.innerHTML = `
    <span class="consequence-dot" aria-hidden="true"></span>
    <div class="consequence-text-wrap">
      <span class="consequence-kicker">Bloqueio</span>
      <span class="consequence-sub"></span>
    </div>
  `;
  const subEl = toastEl.querySelector<HTMLElement>('.consequence-sub');
  if (subEl) {
    subEl.textContent = messageText;
  }
  activityToastHostEl.appendChild(toastEl);

  activityToastFadeTimer = window.setTimeout(() => {
    toastEl.classList.add('fading');
  }, 3300);

  activityToastClearTimer = window.setTimeout(() => {
    toastEl.remove();
    activityToastFadeTimer = null;
    activityToastClearTimer = null;
  }, 3850);
}

function cleanupMiniGame(): void {
  if (activeMiniGameCleanup) {
    const cleanup = activeMiniGameCleanup;
    activeMiniGameCleanup = null;
    cleanup();
  }
  if (minigameOverlayEl) {
    minigameOverlayEl.classList.remove('is-active');
    minigameOverlayEl.setAttribute('aria-hidden', 'true');
  }
  const dockEl = uiLayerEl?.querySelector<HTMLElement>('.dialogue-dock');
  if (dockEl) {
    dockEl.style.display = '';
  }
  syncPhoneWidget();
}

function playMiniGame(id: MiniGameId, onDone: () => void): void {
  if (!minigameOverlayEl) {
    onDone();
    return;
  }

  cleanupMiniGame();
  stopTypewriter();
  activeHotspotNote = null;
  audioMixerOpen = false;
  world2d.setMovementEnabled(false);
  world2d.setInteractables([]);
  renderWorldPrompts([]);

  const dockEl = uiLayerEl?.querySelector<HTMLElement>('.dialogue-dock');
  if (dockEl) {
    dockEl.style.display = 'none';
  }

  minigameOverlayEl.classList.add('is-active');
  minigameOverlayEl.setAttribute('aria-hidden', 'false');
  audio.playMiniGameStart(id);

  const gender = gameState?.gender ?? selectedGender;
  let completed = false;

  activeMiniGameCleanup = mountMiniGame(minigameOverlayEl, id, gender, {
    onClickSfx: () => audio.playMiniGameAction('click'),
    onActionSfx: (kind) => audio.playMiniGameAction(kind),
    onSuccessSfx: () => audio.playMiniGameStepSuccess(),
    onErrorSfx: () => audio.playMiniGameError(),
    onComplete: (result: MiniGameResult) => {
      if (completed) return;
      completed = true;
      cleanupMiniGame();

      if (gameState) {
        const nextFlags = { ...gameState.flags };
        if (result.flagToSet) {
          nextFlags[result.flagToSet] = true;
        }
        const nextHistory = [
          ...gameState.history,
          { speaker: 'Atividade', text: result.summaryText },
        ];
        gameState = {
          ...gameState,
          flags: nextFlags,
          history: nextHistory,
        };
        const currentNode = getNode(gameState.currentNodeId);
        autosaveGameState(gameState, `${currentNode.locationLabel} · ${currentNode.timeLabel}`);
      }

      if (!result.skipped) {
        audio.playMiniGameComplete();
      }
      triggerActivityToast(result.summaryText);
      onDone();
    },
  });
  syncPhoneWidget();
}

function triggerForcedNegativeChoice(
  node: StoryNode,
  interference: AuraInterferenceConfig,
  auraToastText?: string,
): void {
  if (!gameState) return;
  const forcedChoice = findForcedNegativeChoice(
    node,
    gameState,
    interference.forcedNegativeChoiceId,
  );
  if (auraToastText) {
    triggerAuraToast(auraToastText);
  }
  if (forcedChoice) {
    handleChoiceSelect(forcedChoice);
  } else {
    syncWorldToCurrentState();
    renderStageOnlyPreserveText();
  }
}

function openMiniGameOverlayShell(): boolean {
  if (!minigameOverlayEl) return false;
  cleanupMiniGame();
  stopTypewriter();
  activeHotspotNote = null;
  audioMixerOpen = false;
  world2d.setMovementEnabled(false);
  world2d.setInteractables([]);
  renderWorldPrompts([]);

  const dockEl = uiLayerEl?.querySelector<HTMLElement>('.dialogue-dock');
  if (dockEl) {
    dockEl.style.display = 'none';
  }

  minigameOverlayEl.classList.add('is-active');
  minigameOverlayEl.setAttribute('aria-hidden', 'false');
  audio.playMiniGameStart('aura');
  return true;
}

function startBreathingChallenge(node: StoryNode, interference: AuraInterferenceConfig): void {
  if (!minigameOverlayEl || !openMiniGameOverlayShell()) return;

  let completed = false;
  activeMiniGameCleanup = mountBreathingMiniGame(minigameOverlayEl, interference.whisper, {
    onPulseSfx: () => audio.playMiniGameAction('water'),
    onBreathSfx: (phase) => audio.playMiniGameAction(phase === 'in' ? 'breath_in' : 'breath_out'),
    onSuccessSfx: () => audio.playMiniGameStepSuccess(),
    onErrorSfx: () => audio.playMiniGameError(),
    onComplete: (calmed: boolean) => {
      if (completed) return;
      completed = true;
      cleanupMiniGame();
      if (!gameState) return;

      if (calmed) {
        audio.playMiniGameComplete();
        clearedAuraNodes.add(node.id);
        syncWorldToCurrentState();
        renderStageOnlyPreserveText();
      } else {
        audio.playMiniGameError();
        triggerForcedNegativeChoice(node, interference);
      }
    },
  });
  syncPhoneWidget();
}

function startThroatWiresChallenge(
  node: StoryNode,
  choice: ChoiceOption,
  interference: AuraInterferenceConfig,
): void {
  if (!minigameOverlayEl || !openMiniGameOverlayShell()) return;

  const gender = gameState?.gender ?? selectedGender;
  let completed = false;
  activeMiniGameCleanup = mountThroatWiresMiniGame(
    minigameOverlayEl,
    choice.text(gender),
    interference.whisper,
    gender,
    {
      onSnapSfx: () => audio.playWireSnap(),
      onTightenSfx: () => audio.playWireTighten(),
      onErrorSfx: () => audio.playMiniGameError(),
      onPulseSfx: () => audio.playMiniGameAction('cardboard'),
      onComplete: (brokeFree: boolean) => {
        if (completed) return;
        completed = true;
        cleanupMiniGame();
        if (!gameState) return;

        if (brokeFree) {
          audio.playMiniGameComplete();
          handleChoiceSelect(choice);
        } else {
          audio.playMiniGameError();
          triggerForcedNegativeChoice(
            node,
            interference,
            'As palavras travaram na garganta...',
          );
        }
      },
    },
  );
  syncPhoneWidget();
}

function applyLiveNpcEntrances(nodeId: string): void {
  if (nodeId === 'a1_03_mother_entrance' && !gameState?.flags['__seq_a1_03_mother_entrance']) {
    world2d.setNpcPosition('mother', 4.6);
    world2d.moveNpcTo('mother', 1.65);
  } else if (nodeId === 'a1_06_sister_entrance' && !gameState?.flags['__seq_a1_06_sister_entrance']) {
    world2d.setNpcPosition('sister', -4.6);
    world2d.moveNpcTo('sister', -2.1);
  } else if (nodeId === 'a1_12_olivia_meet') {
    world2d.setNpcPosition('olivia', 2.6);
    world2d.moveNpcTo('olivia', 1.6);
  }
}

function commitEnterNode(nodeId: string, resetHistoryRecording = false): void {
  if (!gameState) return;
  const node = getNode(nodeId);
  const nextFlags = { ...gameState.flags };
  if (node.flagToSet) {
    nextFlags[node.flagToSet] = true;
  }

  const nextText = node.text(gameState.gender, {
    ...gameState,
    flags: nextFlags,
  });

  const speakerName = getSpeakerLabel(node, gameState.gender) || 'Narrador';
  const nodeKey = `${node.id}:${gameState.history.length}`;
  const nextHistory = [...gameState.history];

  if (resetHistoryRecording || lastRecordedNodeKey !== nodeKey) {
    const lastEntry = nextHistory[nextHistory.length - 1];
    if (!lastEntry || lastEntry.text !== nextText || lastEntry.speaker !== speakerName) {
      nextHistory.push({ speaker: speakerName, text: nextText });
    }
    lastRecordedNodeKey = `${node.id}:${nextHistory.length}`;
  }

  if (node.id === 'a5_05a_told_truth') {
    nextFlags['__visited_a5_05a_told_truth'] = true;
  } else if (node.id === 'a5_05b_hid_truth') {
    nextFlags['__visited_a5_05b_hid_truth'] = true;
  }

  gameState = {
    ...gameState,
    currentNodeId: node.id,
    currentSceneId: node.sceneId,
    period: node.period,
    flags: nextFlags,
    history: nextHistory,
  };

  activeHotspotNote = null;
  autosaveGameState(gameState, `${node.locationLabel} · ${node.timeLabel}`);
  syncWorldToCurrentState();
  applyLiveNpcEntrances(node.id);

  const extraAudio = audio as unknown as ExtraAudioMethods;
  if (node.id === 'a4_01_saturday_notebook' || node.id === 'a5_01_monday_clock') {
    extraAudio.playMemoryGlitch?.();
  } else if (
    node.id === 'a4_04_romance_moment' ||
    node.id === 'a4_05a_bond_held' ||
    node.id === 'a4_05d_dating_accepted' ||
    node.id === 'a5_05a_told_truth'
  ) {
    extraAudio.playRomanceWarmth?.();
  } else if (node.id === 'a5_06_evening_mirror' || node.id === 'a5_07_act1_finale_aura') {
    extraAudio.playPsychologicalDread?.(0.88);
  } else if (
    node.id === 'a3_10_pre_dream_bedroom' ||
    node.id === 'a4_06_evening_frame' ||
    node.id === 'a4_07_ep4_aura_finale'
  ) {
    extraAudio.playPsychologicalDread?.(0.75);
  }

  triggerVoiceForNode(node);
  render();
  startTypewriter(nextText, node.speaker);
}

function markSequencePlayed(flagKey: string): void {
  if (!gameState) return;
  gameState = {
    ...gameState,
    flags: {
      ...gameState.flags,
      [flagKey]: true,
    },
  };
}

function enterNode(nodeId: string, resetHistoryRecording = false): void {
  if (!gameState) return;
  const fromNodeId = gameState.currentNodeId;

  if (
    fromNodeId === 'a1_00b_bedroom_explore' &&
    nodeId === 'a1_01_morning_intro' &&
    !gameState.flags['__seq_cs_opening_westbridge']
  ) {
    markSequencePlayed('__seq_cs_opening_westbridge');
    playCutscene(CUTSCENES.cs_opening_westbridge, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a1_01_morning_intro', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a1_02_living_room_explore' &&
    nodeId === 'a1_03_mother_entrance' &&
    !gameState.flags['__seq_a1_03_mother_entrance']
  ) {
    markSequencePlayed('__seq_a1_03_mother_entrance');
    playCutscene(CUTSCENES.cs_mother_morning, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a1_03_mother_entrance', resetHistoryRecording);
    });
    return;
  }

  if (
    (fromNodeId === 'a1_05_aura_remark' ||
      fromNodeId === 'a1_05d_living_room_pause' ||
      fromNodeId === 'a1_05f_father_exchange' ||
      fromNodeId === 'a1_05a_mother_help' ||
      fromNodeId === 'a1_05b_mother_space' ||
      fromNodeId === 'a1_05c_mother_care') &&
    nodeId === 'a1_06_sister_entrance' &&
    !gameState.flags['__seq_a1_06_sister_entrance']
  ) {
    markSequencePlayed('__seq_a1_06_sister_entrance');
    const runSisterArrival = () => {
      playCutscene(CUTSCENES.cs_sister_arrival, () => {
        lastSyncedScreen = 'game';
        commitEnterNode('a1_06_sister_entrance', resetHistoryRecording);
      });
    };
    if (gameState.flags['mae_ajuda_imediata']) {
      playMiniGame('mg_unpack_boxes', runSisterArrival);
    } else {
      runSisterArrival();
    }
    return;
  }

  if (
    (fromNodeId === 'a1_08a_sister_share' || fromNodeId === 'a1_08b_sister_space') &&
    nodeId === 'a1_09_westbridge_walk' &&
    !gameState.flags['__seq_a1_09_westbridge_walk']
  ) {
    markSequencePlayed('__seq_a1_09_westbridge_walk');
    const runLeavingHome = () => {
      playCutscene(CUTSCENES.cs_leaving_home, () => {
        lastSyncedScreen = 'game';
        commitEnterNode('a1_09_westbridge_walk', resetHistoryRecording);
      });
    };
    if (gameState.flags['irma_momento_juntos']) {
      playMiniGame('mg_make_tea', runLeavingHome);
    } else {
      runLeavingHome();
    }
    return;
  }

  if (
    fromNodeId === 'a1_10_westbridge_observe' &&
    nodeId === 'a1_11_college_arrival' &&
    !gameState.flags['__seq_a1_11_college_arrival']
  ) {
    markSequencePlayed('__seq_a1_11_college_arrival');
    playMiniGame('mg_westbridge_map', () => {
      playCutscene(CUTSCENES.cs_walk_to_college, () => {
        lastSyncedScreen = 'game';
        commitEnterNode('a1_11_college_arrival', resetHistoryRecording);
      });
    });
    return;
  }

  if (
    (fromNodeId === 'a1_13_aura_remark' ||
      fromNodeId === 'a1_13a_olivia_honest' ||
      fromNodeId === 'a1_13b_olivia_brief' ||
      fromNodeId === 'a1_13c_olivia_weather') &&
    nodeId === 'a1_14_offscreen_home' &&
    !gameState.flags['__seq_a1_14_offscreen_home']
  ) {
    markSequencePlayed('__seq_a1_14_offscreen_home');
    playCutscene(CUTSCENES.cs_offscreen_home, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a1_14_offscreen_home', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a1_14b_family_dinner' &&
    nodeId === 'a1_15_evening_window' &&
    !gameState.flags['__seq_a1_15_evening_window']
  ) {
    markSequencePlayed('__seq_a1_15_evening_window');
    playCutscene(CUTSCENES.cs_evening_reflection, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a1_15_evening_window', resetHistoryRecording);
    });
    return;
  }

  if (nodeId === 'a2_02_college_yard' && !gameState.flags['__seq_a2_02_college_yard']) {
    markSequencePlayed('__seq_a2_02_college_yard');
    playCutscene(CUTSCENES.cs_a2_college_ethan, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a2_02_college_yard', resetHistoryRecording);
    });
    return;
  }

  if (
    (fromNodeId === 'a2_07_aura_remark' ||
      fromNodeId === 'a2_07a_maya_direct' ||
      fromNodeId === 'a2_07b_maya_respect') &&
    nodeId === 'a2_08_offscreen_college' &&
    !gameState.flags['__seq_a2_08_offscreen_college']
  ) {
    markSequencePlayed('__seq_a2_08_offscreen_college');
    playMiniGame('mg_coffee_notes', () => {
      playCutscene(CUTSCENES.cs_a2_offscreen_college, () => {
        lastSyncedScreen = 'game';
        commitEnterNode('a2_08_offscreen_college', resetHistoryRecording);
      });
    });
    return;
  }

  if (nodeId === 'a2_09_evening_rain_edge' && !gameState.flags['__seq_a2_09_evening_rain_edge']) {
    markSequencePlayed('__seq_a2_09_evening_rain_edge');
    playCutscene(CUTSCENES.cs_a2_evening_edge, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a2_09_evening_rain_edge', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_01b_leo_message' &&
    nodeId === 'a3_01c_after_message' &&
    !gameState.flags['__seq_a3_01c_after_message']
  ) {
    markSequencePlayed('__seq_a3_01c_after_message');
    playMiniGame('mg_write_erase', () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_01c_after_message', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_01c_after_message' &&
    nodeId === 'a3_02_corridor_chloe' &&
    !gameState.flags['__seq_a3_02_corridor_chloe']
  ) {
    markSequencePlayed('__seq_a3_02_corridor_chloe');
    playCutscene(CUTSCENES.cs_a3_corridor_arrival, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_02_corridor_chloe', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_05_study_session' &&
    nodeId === 'a3_05b_after_board' &&
    !gameState.flags['__seq_a3_05b_after_board']
  ) {
    markSequencePlayed('__seq_a3_05b_after_board');
    playMiniGame('mg_group_board', () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_05b_after_board', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_05b_after_board' &&
    nodeId === 'a3_06_park_explore' &&
    !gameState.flags['__seq_a3_06_park_explore']
  ) {
    markSequencePlayed('__seq_a3_06_park_explore');
    playCutscene(CUTSCENES.cs_a3_riverside_walk, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_06_park_explore', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_07c_park_after' &&
    nodeId === 'a3_08_father_evening' &&
    !gameState.flags['__seq_a3_08_father_evening']
  ) {
    markSequencePlayed('__seq_a3_08_father_evening');
    playMiniGame('mg_river_breath', () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_08_father_evening', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_08c_father_reply' &&
    nodeId === 'a3_09_offscreen_corridor' &&
    !gameState.flags['__seq_a3_09_offscreen_corridor']
  ) {
    markSequencePlayed('__seq_a3_09_offscreen_corridor');
    playCutscene(CUTSCENES.cs_a3_offscreen_corridor, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_09_offscreen_corridor', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_09_offscreen_corridor' &&
    nodeId === 'a3_10_pre_dream_bedroom' &&
    !gameState.flags['__seq_a3_10_pre_dream_bedroom']
  ) {
    markSequencePlayed('__seq_a3_10_pre_dream_bedroom');
    playCutscene(CUTSCENES.cs_a3_late_night_bedroom, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_10_pre_dream_bedroom', resetHistoryRecording);
    });
    return;
  }

  if (
    fromNodeId === 'a3_10_pre_dream_bedroom' &&
    nodeId === 'a3_11a_dream_street' &&
    !gameState.flags['__seq_a3_11a_dream_street']
  ) {
    markSequencePlayed('__seq_a3_11a_dream_street');
    playCutscene(CUTSCENES.cs_dream_fall_asleep, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_11a_dream_street', resetHistoryRecording);
      showChapterTitleCard('INTERLÚDIO', 'O Lugar Onde Ninguém Está', 'Sonho · Final da Parte 3');
    });
    return;
  }

  if (
    fromNodeId === 'a3_11a_dream_street' &&
    nodeId === 'a3_11b_dream_corridor' &&
    !gameState.flags['__seq_a3_11b_dream_corridor']
  ) {
    markSequencePlayed('__seq_a3_11b_dream_corridor');
    playCutscene(CUTSCENES.cs_dream_morph_corridor, () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a3_11b_dream_corridor', resetHistoryRecording);
    });
    return;
  }

  commitEnterNode(nodeId, resetHistoryRecording);
}

function handleChoiceSelect(choice: ChoiceOption): void {
  if (!gameState) return;
  audio.playChoiceSelect();
  const node = getNode(gameState.currentNodeId);
  gameState = applyChoiceEffects(gameState, choice, node.sceneId);

  if (choice.flagToSet === 'romance_namorando' && gameState) {
    const partner = resolveAct4Partner(gameState);
    const romance = gameState.romance ?? createInitialRomanceState();
    const prev = romance.routes[partner];
    gameState = {
      ...gameState,
      romance: {
        ...romance,
        activePartner: partner,
        brokenWith: romance.brokenWith === partner ? null : romance.brokenWith,
        routes: {
          ...romance.routes,
          [partner]: {
            stage: 'dating',
            moments: (prev?.moments ?? 0) + 1,
            lastBeat: 'Início de namoro sob a chuva de sábado',
          },
        },
      },
    };
  } else if (choice.flagToSet === 'romance_act4_sabotaged' && gameState) {
    const partner = resolveAct4Partner(gameState);
    const romance = gameState.romance ?? createInitialRomanceState();
    const prev = romance.routes[partner];
    gameState = {
      ...gameState,
      romance: {
        ...romance,
        activePartner: romance.activePartner === partner ? null : romance.activePartner,
        brokenWith: partner,
        routes: {
          ...romance.routes,
          [partner]: {
            ...prev,
            stage: 'broken',
          },
        },
      },
    };
  }

  triggerConsequenceToast(choice);
  enterNode(choice.nextNodeId);
}

function attemptChoiceSelection(choice: ChoiceOption): void {
  if (!gameState) return;
  const node = getNode(gameState.currentNodeId);
  const interference = getActiveInterference(node);
  if (interference) {
    const isNegative = Boolean(
      choice.isNegativeOption ||
        choice.id === interference.forcedNegativeChoiceId ||
        choice.flagToSet === interference.forcedNegativeChoiceId,
    );
    if (!isNegative) {
      audio.playUiClick();
      if (interference.mode === 'breathe') {
        startBreathingChallenge(node, interference);
      } else {
        startThroatWiresChallenge(node, choice, interference);
      }
      return;
    }
  }
  handleChoiceSelect(choice);
}

function handleAdvance(): void {
  if (screen !== 'game' || activeModal !== 'none' || !gameState) return;

  if (isTyping) {
    finishTypewriterImmediately();
    return;
  }

  const node = getNode(gameState.currentNodeId);
  const choices = getVisibleChoices(node, gameState);
  if (choices.length > 0) return;

  if (
    node.isEndOfAct1 ||
    node.isEndOfAct2 ||
    node.isEndOfAct3 ||
    node.isEndOfAct4 ||
    node.isEndOfAct5
  ) {
    activeModal = 'reflection';
    syncWorldToCurrentState();
    renderStageOnlyPreserveText();
    return;
  }

  if (node.nextNodeId) {
    enterNode(node.nextNodeId);
  }
}

const HOTSPOT_CUTSCENE_IDS: ReadonlySet<string> = new Set<HotspotCutsceneId>([
  'canecas',
  'caixas',
  'janela',
  'quadro_parede',
  'corner_coffee',
  'estacao_placa',
  'banco_rua',
  'mural_cafe',
  'vitrine_chuva',
  'mala_aberta',
  'espelho_quarto',
  'escrivaninha_quarto',
  'agua_rio',
  'banco_iniciais',
  'ponte_pedra',
]);

function closeHotspotCutscene(): void {
  if (activeHotspotCutsceneCleanup) {
    const fn = activeHotspotCutsceneCleanup;
    activeHotspotCutsceneCleanup = null;
    fn();
  }
}

function handleHotspotInspect(hotspot: HotspotItem): void {
  if (!gameState) return;
  audio.playInspect();
  if (
    hotspot.id === 'vitrine_eco' ||
    hotspot.id === 'recado_mural' ||
    hotspot.id === 'relogio_cap5' ||
    hotspot.id === 'armario_cap5'
  ) {
    (audio as unknown as ExtraAudioMethods).playMemoryGlitch?.();
  }
  const observation = hotspot.description(gameState.gender, gameState);
  gameState = applyHotspotEffects(gameState, hotspot);
  const node = getNode(gameState.currentNodeId);
  autosaveGameState(gameState, `${node.locationLabel} · ${node.timeLabel}`);

  if (HOTSPOT_CUTSCENE_IDS.has(hotspot.id)) {
    closeHotspotCutscene();
    activeHotspotNote = null;
    world2d.setMovementEnabled(false);
    renderStageOnlyPreserveText();

    const shellEl = rootEl.querySelector<HTMLElement>('.viewport-shell') ?? rootEl;
    activeHotspotCutsceneCleanup = mountHotspotCutscene(
      shellEl,
      hotspot.id as HotspotCutsceneId,
      hotspot.label,
      observation,
      {
        onFoley: (kind) => {
          if (kind === 'wood') audio.playFootstep('wood');
          else if (kind === 'paper') audio.playUiClick();
          else if (kind === 'glass') audio.playUiHover();
          else audio.playInspect();
        },
        onClose: () => {
          closeHotspotCutscene();
          syncWorldToCurrentState();
          renderStageOnlyPreserveText();
        },
      },
    );
    syncPhoneWidget();
    return;
  }

  activeHotspotNote = {
    label: hotspot.label,
    text: observation,
  };
  syncWorldToCurrentState();
  renderStageOnlyPreserveText();
}

async function hydratePortraitCard(node: StoryNode, gender: Gender, gen: number): Promise<void> {
  const cardEl = uiLayerEl?.querySelector<HTMLElement>('[data-portrait-card]');
  if (!cardEl) return;

  if (node.speaker === 'narrator') {
    return;
  }

  if (node.speaker === 'aura') {
    cardEl.innerHTML = `
      <div class="aura-silhouette-badge">
        <div class="aura-silhouette-figure">
          <div class="aura-silhouette-eyes">
            <span class="aura-silhouette-eye"></span>
            <span class="aura-silhouette-eye"></span>
          </div>
        </div>
      </div>`;
    return;
  }

  const candidates = PORTRAIT_PATHS[node.speaker](gender);
  const resolvedUrl = await resolveFirstValidArt(candidates, true);
  if (gen !== renderGeneration) return;

  if (!resolvedUrl) {
    cardEl.style.display = 'none';
    return;
  }

  const processed = await loadPortraitDataUrl(resolvedUrl);
  if (gen !== renderGeneration) return;

  cardEl.innerHTML = `<div class="portrait-card-viewport"><img class="portrait-card-img" src="${processed}" alt="${escapeHtml(getSpeakerLabel(node, gender))}" /></div>`;
}

function buildGalleryItems(): GalleryItem[] {
  const bgItems: GalleryItem[] = [
    {
      title: 'Sala de Estar — Casa em Westbridge',
      caption: 'Cenário ilustrado da manhã de mudança: luz natural pelas janelas de guilhotina e caixas por desfazer.',
      candidates: ['./art/bg_living_room.png'],
      mode: 'backdrop',
    },
    {
      title: 'Westbridge High Street',
      caption: 'Rua comercial britânica sob céu nublado de outono: tijolos úmidos, Corner Coffee e placa da estação.',
      candidates: ['./art/bg_westbridge_street.png'],
      mode: 'backdrop',
    },
    {
      title: 'Westbridge Sixth Form College',
      caption: 'Pátio de tijolos vermelhos e arquitetura escolar de outono onde Olivia aparece pela primeira vez.',
      candidates: ['./art/bg_college.png'],
      mode: 'backdrop',
    },
    {
      title: 'Quarto do Protagonista',
      caption: 'Refúgio íntimo na casa nova em Westbridge: luz baixa de quarto, escrivaninha e chuva distante no telhado.',
      candidates: ['./art/bg_bedroom.png'],
      mode: 'backdrop',
    },
    {
      title: 'Corredor do College',
      caption: 'Corredor interno do Westbridge Sixth Form entre aulas, murais estudantis e armários metálicos.',
      candidates: ['./art/bg_college_corridor.png'],
      mode: 'backdrop',
    },
    {
      title: 'Riverside Park',
      caption: 'Passeio arborizado à beira do rio em Westbridge, bancos úmidos e folhas de outono sob a brisa.',
      candidates: ['./art/bg_riverside_park.png'],
      mode: 'backdrop',
    },
  ];

  const charItems: GalleryItem[] = [
    {
      title: selectedGender === 'fem' ? 'Protagonista (Apres. Feminina)' : 'Protagonista (Apres. Masculina)',
      caption: 'Arte conceitual ilustrada da personagem para estudos de figurino e expressão.',
      candidates: CONCEPT_ART_CANDIDATES.protagonist(selectedGender),
      mode: 'portrait',
    },
    {
      title: 'Mãe',
      caption: 'Arte conceitual em paleta outonal sóbria — equilíbrio entre mudança e rotina.',
      candidates: CONCEPT_ART_CANDIDATES.mother(selectedGender),
      mode: 'portrait',
    },
    {
      title: 'Irmã (13 anos)',
      caption: 'Arte conceitual com linguagem corporal reservada de quem perdeu o próprio território na mudança.',
      candidates: CONCEPT_ART_CANDIDATES.sister(selectedGender),
      mode: 'portrait',
    },
    {
      title: 'Olivia Bennett',
      caption: 'Arte conceitual de estudo: observadora, tranquila e atenciosa no pátio do College.',
      candidates: CONCEPT_ART_CANDIDATES.olivia(selectedGender),
      mode: 'portrait',
    },
  ];

  const pixelItems: GalleryItem[] = [
    {
      title: 'Protagonista (Apres. Feminina) — Pixel 2D',
      caption: 'Sprite lateral caminhável no palco parallax de Westbridge.',
      candidates: ['./art/pixel_protagonist_fem.png'],
      mode: 'pixel',
    },
    {
      title: 'Protagonista (Apres. Masculina) — Pixel 2D',
      caption: 'Sprite lateral caminhável no palco parallax de Westbridge.',
      candidates: ['./art/pixel_protagonist_masc.png'],
      mode: 'pixel',
    },
    {
      title: 'Mãe — Pixel 2D',
      caption: 'Sprite inserido na sala de estar.',
      candidates: ['./art/pixel_mother.png'],
      mode: 'pixel',
    },
    {
      title: 'Irmã — Pixel 2D',
      caption: 'Sprite com fone no pescoço e moletom.',
      candidates: ['./art/pixel_sister.png'],
      mode: 'pixel',
    },
    {
      title: 'Olivia — Pixel 2D',
      caption: 'Sprite no pátio do Sixth Form College.',
      candidates: ['./art/pixel_olivia.png'],
      mode: 'pixel',
    },
    {
      title: 'Ethan — Pixel 2D',
      caption: 'Sprite no pátio do College durante a segunda semana.',
      candidates: ['./art/pixel_ethan.png'],
      mode: 'pixel',
    },
    {
      title: 'Maya — Pixel 2D',
      caption: 'Sprite na High Street diante das vitrines de Westbridge.',
      candidates: ['./art/pixel_maya.png'],
      mode: 'pixel',
    },
    {
      title: 'Pai — Pixel 2D',
      caption: 'Sprite do pai na rotina silenciosa entre turnos e caixas da casa nova.',
      candidates: ['./art/pixel_father.png'],
      mode: 'pixel',
    },
    {
      title: 'Noah Williams — Pixel 2D',
      caption: 'Sprite de Noah pelos corredores do Westbridge Sixth Form.',
      candidates: ['./art/pixel_noah.png'],
      mode: 'pixel',
    },
    {
      title: 'Lucas Reed — Pixel 2D',
      caption: 'Sprite de Lucas entre o corredor do College e o Riverside Park.',
      candidates: ['./art/pixel_lucas.png'],
      mode: 'pixel',
    },
    {
      title: 'Chloe Martin — Pixel 2D',
      caption: 'Sprite de Chloe nos encontros de Westbridge.',
      candidates: ['./art/pixel_chloe.png'],
      mode: 'pixel',
    },
  ];

  return [...bgItems, ...charItems, ...pixelItems];
}

async function hydrateGalleryImages(gen: number): Promise<void> {
  const cards = uiLayerEl?.querySelectorAll<HTMLElement>('[data-gallery-card]');
  if (!cards) return;

  for (const card of cards) {
    const rawCandidates = card.dataset.candidates;
    const mode = card.dataset.mode;
    const imgEl = card.querySelector<HTMLImageElement>('img');
    if (!rawCandidates || !imgEl) continue;

    const candidates = JSON.parse(rawCandidates) as string[];
    const resolved = await resolveFirstValidArt(candidates, mode === 'portrait');
    if (gen !== renderGeneration) return;

    if (resolved) {
      imgEl.src = resolved;
      imgEl.style.opacity = '1';
    } else {
      imgEl.alt = 'Arte indisponível nesta versão';
      imgEl.style.opacity = '0.25';
    }
  }
}

function buildReflectionProse(state: GameState): string[] {
  const lines: string[] = [];

  // Literary 2nd-person summary of key Act 1 choices (never exposing raw QA notes)
  if (state.flags['mae_ajuda_imediata']) {
    lines.push(
      'Logo cedo, você arregaçou as mangas para ajudar sua mãe a liberar o corredor antes que as caixas virassem mobília.',
    );
  } else if (state.flags['mae_perguntou_dela']) {
    lines.push(
      'Antes de tocar nas caixas, você reparou no cansaço da sua mãe e perguntou como ela realmente estava segurando a mudança.',
    );
  } else if (state.flags['mae_pediu_espaco']) {
    lines.push(
      'Pela manhã, você pediu um respiro e preferiu tomar um ar antes de encarar a pilha de caixas da sala.',
    );
  }

  if (state.flags['irma_momento_juntos']) {
    lines.push(
      'Com sua irmã, você dividiu chá quente, torradas e a busca pela caixa de fita azul — um pequeno abrigo no meio da casa ainda em desordem.',
    );
  } else if (state.flags['irma_espaco']) {
    lines.push(
      'Você respeitou o silêncio da sua irmã no corredor, deixando que ela encontrasse o próprio tempo para abrir suas coisas.',
    );
  }

  if (state.flags['olivia_sabe_mudanca']) {
    lines.push(
      'No pátio do College, você não escondeu de Olivia que chegou em Westbridge há poucos dias e ainda está decifrando o mapa do prédio.',
    );
  } else if (state.flags['olivia_contato_breve']) {
    lines.push(
      'Sob a garoa do pátio, você manteve o primeiro encontro com Olivia breve e educado, guardando distância antes do sinal.',
    );
  } else if (state.flags['olivia_comentou_chuva']) {
    lines.push(
      'Com Olivia, você puxou conversa sobre a chuva e esse ar provisório que toda a cidade parece vestir em outubro.',
    );
  }

  // Natural highlights from minigames completed
  const activityHighlights: string[] = [];
  if (state.flags['mg_caixas_organizadas']) {
    activityHighlights.push('deixou os primeiros objetos da sala no lugar');
  }
  if (state.flags['mg_cha_perfeito']) {
    activityHighlights.push('acertou em cheio o ponto do chá e da torrada da manhã');
  } else if (state.flags['mg_cha_feito']) {
    activityHighlights.push('preparou chá e torrada antes de encarar a garoa');
  }
  if (state.flags['mg_rota_decorada']) {
    activityHighlights.push('traçou no mapa o caminho pela High Street até o portão do College');
  }
  if (activityHighlights.length > 0) {
    const joinedActivities =
      activityHighlights.length === 1
        ? activityHighlights[0]
        : `${activityHighlights.slice(0, -1).join(', ')} e ${activityHighlights[activityHighlights.length - 1]}`;
    lines.push(`Entre uma conversa e outra, você também ${joinedActivities}.`);
  }

  // Natural highlights from inspected hotspots
  const hotspotPhrases: Record<string, string> = {
    caixas: 'as caixas etiquetadas perto do aquecedor',
    janela: 'a garoa escorrendo pela janela de guilhotina',
    canecas: 'as canecas deixadas sobre a mesa de centro',
    corner_coffee: 'a vitrine quente do Corner Coffee',
    estacao_placa: 'a placa metálica apontando para a estação',
  };
  const observedDetails = Object.entries(state.inspectedHotspots)
    .filter(([, inspected]) => Boolean(inspected))
    .map(([id]) => hotspotPhrases[id])
    .filter((phrase): phrase is string => Boolean(phrase));

  if (observedDetails.length > 0) {
    const joinedSpots =
      observedDetails.length === 1
        ? observedDetails[0]
        : `${observedDetails.slice(0, -1).join(', ')} e ${observedDetails[observedDetails.length - 1]}`;
    lines.push(
      `Pelo caminho, você diminuiu o passo para reparar em ${joinedSpots} — pequenos rastros de uma rotina ainda em rascunho.`,
    );
  } else {
    const inspectedCount = Object.values(state.inspectedHotspots).filter(Boolean).length;
    if (inspectedCount > 0) {
      lines.push(
        `Durante o trajeto, você parou para observar ${inspectedCount} ${
          inspectedCount === 1 ? 'detalhe silencioso do ambiente' : 'detalhes silenciosos pelos ambientes'
        } antes de seguir.`,
      );
    } else {
      lines.push(
        'Você atravessou os cômodos e a High Street sem se deter nos objetos pelo caminho, mantendo o passo voltado apenas ao que vinha adiante.',
      );
    }
  }

  if (lines.length === 0) {
    lines.push(
      'Os primeiros passos em Westbridge foram dados em silêncio — cada conversa e pausa agora compõe a memória desta chegada.',
    );
  }

  return lines;
}

function buildAct2ReflectionProse(state: GameState): string[] {
  const lines: string[] = [];

  if (state.flags['irma_momento_juntos']) {
    lines.push(
      'Na segunda semana em casa, o atrito da chegada deu lugar a uma convivência mais calma com sua irmã entre o corredor já menos cheio e a pressa da manhã.',
    );
  } else {
    lines.push(
      'Entre as caixas que ainda restam pela sala, você e sua irmã continuaram dividindo a casa nova com passos medidos e poucas palavras sobrando.',
    );
  }

  if (state.flags['ethan_piada']) {
    lines.push(
      'No pátio do College, você entrou no humor torto de Ethan para aliviar a conversa sobre planos futuros, deixando espaço para ele respirar sem cobrança.',
    );
  } else if (state.flags['ethan_cutucado']) {
    lines.push(
      'No pátio do College, você pressionou Ethan sobre o que ele realmente planejava depois das aulas — e ele recuou na mesma hora, encerrando a conversa com um sorriso curto.',
    );
  } else if (state.flags['ethan_distante']) {
    lines.push(
      'Diante de Ethan e Olivia no pátio, você preferiu ficar em silêncio e observar de lado antes de escolher em quem confiar.',
    );
  }

  if (state.flags['ethan_ucas_devolvido']) {
    lines.push(
      'Mais tarde, no corredor dos armários, você devolveu em silêncio o envelope da UCAS que escorregou da mochila de Ethan — um gesto discreto que ele guardou sem precisar explicar nada.',
    );
  } else if (state.flags['ethan_ucas_perguntado']) {
    lines.push(
      'No corredor dos armários, você devolveu o envelope da UCAS a Ethan e perguntou de leve sobre o curso, tocando sem rodeios na dúvida que ele vinha adiando.',
    );
  } else if (state.flags['ethan_ucas_ignorado']) {
    lines.push(
      'No corredor dos armários, você deixou que Ethan percebesse sozinho o envelope caído da UCAS e seguiu para o seu lado.',
    );
  }

  if (state.flags['maya_conversa_direta']) {
    lines.push(
      'Na High Street à tarde, você respondeu a Maya sem rodeios diante das vitrines do café, antes de cada um seguir para o seu lado.',
    );
  } else if (state.flags['maya_espaco']) {
    lines.push(
      'Na High Street à tarde, você manteve uma distância educada diante da leitura rápida de Maya, guardando seu espaço antes de virar assunto.',
    );
  }

  if (state.flags['mg_caderno_cafe']) {
    lines.push(
      'Antes que o Corner Coffee baixasse as portas, você passou a limpo três observações no caderno de bolso — pequenos sinais de que Westbridge começa a ganhar contorno próprio.',
    );
  } else {
    lines.push(
      'Perto da vitrine do café, você deixou o caderno fechado no bolso e seguiu com o que ficou apenas na memória.',
    );
  }

  const act2Hotspots: Record<string, string> = {
    mural_cafe: 'o mural de avisos junto ao café',
    vitrine_chuva: 'a vitrine molhada na tarde da High Street',
  };
  const observedAct2 = Object.entries(state.inspectedHotspots)
    .filter(([id, inspected]) => Boolean(inspected) && Boolean(act2Hotspots[id]))
    .map(([id]) => act2Hotspots[id]);

  if (observedAct2.length > 0) {
    lines.push(
      `Pela rua, você ainda parou para reparar em ${observedAct2.join(' e ')} enquanto a chuva esfriava a calçada.`,
    );
  }

  return lines;
}

function buildAct3ReflectionProse(state: GameState): string[] {
  const lines: string[] = [];

  if (state.flags['mg_msg_verdade']) {
    lines.push(
      'No domingo à noite, você resistiu ao impulso de esconder o peso da mudança e mandou a verdade para Leo.',
    );
  } else if (state.flags['mg_msg_seca']) {
    lines.push(
      'Diante da mensagem de Leo, você escolheu um "tudo certo" curto e seguro — deixando o resto trancado no quarto.',
    );
  } else if (state.flags['mg_msg_apagada']) {
    lines.push(
      'Com o celular na mão no quarto, você escreveu, apagou cada palavra para Leo e travou a tela antes de abrir qualquer brecha.',
    );
  } else {
    lines.push(
      'Na noite de domingo, a mensagem de Leo ficou para trás antes mesmo de ganhar resposta.',
    );
  }

  if (state.flags['mg_painel_unido']) {
    lines.push(
      'No corredor do College, você e Noah organizaram o painel da pesquisa sem atrito antes do sinal da aula.',
    );
  } else if (state.flags['mg_painel_tenso']) {
    lines.push(
      'Entre os armários do corredor, você e Noah fecharam o painel às pressas, com a impaciência dele cobrando cada erro.',
    );
  }

  if (state.flags['noah_defendeu_lucas']) {
    lines.push(
      'No corredor do College, você interrompeu Noah para defender a ideia de Lucas na frente do grupo.',
    );
  } else if (state.flags['noah_desafiado']) {
    lines.push(
      'Você encarou o ritmo seco de Noah no corredor e cobrou espaço nas decisões do trabalho.',
    );
  } else if (state.flags['noah_calado']) {
    lines.push(
      'Quando Noah cortou Lucas no corredor, você engoliu a resposta e deixou o silêncio falar por você.',
    );
  }

  if (state.flags['park_abriu_lucas']) {
    lines.push(
      'No banco do Riverside Park, você baixou a guarda por alguns minutos e admitiu para Lucas que a mudança ainda pesa.',
    );
  } else if (state.flags['park_fechou']) {
    lines.push(
      'No banco do Riverside Park, você preferiu manter distância e não deixar Lucas ver o cansaço da semana.',
    );
  }

  if (state.flags['pai_conversa_honesta']) {
    lines.push(
      'Na quinta à noite em casa, você falou com sinceridade ao seu pai sobre o peso desses primeiros dias em Westbridge.',
    );
  } else if (state.flags['pai_disse_tudo_bem']) {
    lines.push(
      'Na quinta à noite em casa, você disse ao seu pai que estava tudo bem para não somar mais preocupação à rotina dele.',
    );
  }

  if (state.flags['mg_rio_respiro']) {
    lines.push(
      'Depois da conversa no Riverside Park, você acompanhou quatro folhas seguirem pela correnteza até a ponte de pedra — um intervalo sem pressa no meio da semana.',
    );
  } else {
    lines.push(
      'Depois da conversa com Lucas no Riverside Park, você seguiu de volta sem se deter à beira da água.',
    );
  }

  const parkHotspots: Record<string, string> = {
    agua_rio: 'a correnteza escura sob as árvores',
    banco_iniciais: 'as iniciais riscadas na madeira úmida do banco',
    ponte_pedra: 'os arcos de pedra da ponte sobre o rio',
  };
  const observedPark = Object.entries(state.inspectedHotspots)
    .filter(([id, inspected]) => Boolean(inspected) && Boolean(parkHotspots[id]))
    .map(([id]) => parkHotspots[id]);

  if (observedPark.length > 0) {
    lines.push(
      `Durante a caminhada pelo parque, você ainda reparou em ${observedPark.join(', ')} antes de seguir para o fim de semana.`,
    );
  }

  lines.push(
    'Entre o corredor do College, o rio e o silêncio do quarto na sexta à noite, algo que vinha sendo adiado começou a pedir nome.',
  );

  return lines;
}

function buildAct4ReflectionProse(state: GameState): string[] {
  const lines: string[] = [];
  const partnerId = resolveAct4Partner(state);
  const partnerNames: Record<ReturnType<typeof resolveAct4Partner>, string> = {
    olivia: 'Olivia',
    maya: 'Maya',
    ethan: 'Ethan',
    lucas: 'Lucas',
  };
  const partnerName = partnerNames[partnerId];

  const heldFlag = ACT4_NODES.a4_05a_bond_held?.flagToSet;
  const sabotagedFlag = ACT4_NODES.a4_05b_bond_sabotaged?.flagToSet;
  const heldChoiceIds = new Set(
    (ACT4_NODES.a4_04_romance_moment?.choices ?? [])
      .filter((c) => c.nextNodeId === 'a4_05a_bond_held')
      .map((c) => c.id),
  );
  const sabotagedChoiceIds = new Set(
    (ACT4_NODES.a4_04_romance_moment?.choices ?? [])
      .filter((c) => c.nextNodeId === 'a4_05b_bond_sabotaged')
      .map((c) => c.id),
  );

  const heldBond = Boolean(
    (heldFlag && state.flags[heldFlag]) ||
      state.flags['romance_act4_held'] ||
      state.flags['romance_act4_honest'] ||
      state.flags['a4_bond_held'] ||
      state.flags['a4_segurou_vinculo'] ||
      state.flags['a4_vinculo_seguro'] ||
      state.decisions.some((d) => heldChoiceIds.has(d.choiceId)),
  );
  const sabotagedBond = Boolean(
    (sabotagedFlag && state.flags[sabotagedFlag]) ||
      state.flags['romance_act4_sabotaged'] ||
      state.flags['a4_bond_sabotaged'] ||
      state.flags['a4_sabotou_vinculo'] ||
      state.flags['a4_vinculo_sabotado'] ||
      state.decisions.some((d) => sabotagedChoiceIds.has(d.choiceId)),
  );

  const echoSpots: string[] = [];
  if (state.inspectedHotspots['vitrine_eco'] || state.flags['inspected_vitrine_eco']) {
    echoSpots.push('o reflexo estranho na vitrine da High Street');
  }
  if (state.inspectedHotspots['recado_mural'] || state.flags['inspected_recado_mural']) {
    echoSpots.push('o recado deslocado no mural');
  }

  if (echoSpots.length > 0) {
    lines.push(
      `Na manhã de sábado após o sonho, você caminhou pela High Street reparando em ${echoSpots.join(' e ')} — como se a cidade guardasse um rascunho de algo que você ainda não lembra de ter vivido.`,
    );
  } else {
    lines.push(
      'Na manhã de sábado após o sonho, você atravessou a High Street tentando deixar o caderno da madrugada para trás antes de chegar ao café.',
    );
  }

  if (heldBond && !sabotagedBond) {
    lines.push(
      `Sob o toldo do café, quando o peso apertou de vez, você segurou a presença de ${partnerName} em vez de recuar — deixando um gesto real atravessar a névoa.`,
    );
  } else if (sabotagedBond) {
    lines.push(
      `Sob o toldo do café, diante da chance de se aproximar de ${partnerName}, você recuou no último segundo e sabotou o próprio espaço antes que o vínculo fechasse.`,
    );
  } else {
    lines.push(
      `Diante do toldo do café, o encontro com ${partnerName} deixou claro que o silêncio dos últimos dias já cobra um preço visível.`,
    );
  }

  if (state.flags['romance_namorando']) {
    const datingPartnerId = state.romance?.activePartner ?? partnerId;
    const datingPartnerName = partnerNames[datingPartnerId];
    lines.push(
      `Ainda sob a garoa de sábado, você e ${datingPartnerName} deram nome ao que estavam sustentando e começaram a namorar — um vínculo real que passa a moldar a história principal e os finais dos próximos capítulos.`,
    );
  }

  lines.push(
    'Ao voltar para casa à noite, o quadro na parede da sala trouxe de volta uma rachadura de memória: algo fora do lugar antes mesmo de você chegar ali.',
  );

  return lines;
}

function buildAct5ReflectionProse(state: GameState): string[] {
  const lines: string[] = [];
  const partnerId = resolveAct4Partner(state);
  const partnerNames: Record<ReturnType<typeof resolveAct4Partner>, string> = {
    olivia: 'Olivia',
    maya: 'Maya',
    ethan: 'Ethan',
    lucas: 'Lucas',
  };
  const partnerName = partnerNames[partnerId];

  const toldFlag = ACT5_NODES.a5_05a_told_truth?.flagToSet;
  const hidFlag = ACT5_NODES.a5_05b_hid_truth?.flagToSet;
  const toldChoiceIds = new Set(
    (ACT5_NODES.a5_04_trust_choice?.choices ?? [])
      .filter((c) => c.nextNodeId === 'a5_05a_told_truth')
      .map((c) => c.id),
  );
  const hidChoiceIds = new Set(
    (ACT5_NODES.a5_04_trust_choice?.choices ?? [])
      .filter((c) => c.nextNodeId === 'a5_05b_hid_truth')
      .map((c) => c.id),
  );

  const toldTruth = Boolean(
    state.flags['__visited_a5_05a_told_truth'] ||
      (toldFlag && state.flags[toldFlag]) ||
      state.flags['a5_told_truth'] ||
      state.flags['a5_contou_verdade'] ||
      state.flags['a5_confiou_parceiro'] ||
      state.decisions.some((d) => toldChoiceIds.has(d.choiceId)),
  );
  const hidTruth = Boolean(
    state.flags['__visited_a5_05b_hid_truth'] ||
      (hidFlag && state.flags[hidFlag]) ||
      state.flags['a5_hid_truth'] ||
      state.flags['a5_escondeu_tudo'] ||
      state.flags['a5_escondeu_verdade'] ||
      state.decisions.some((d) => hidChoiceIds.has(d.choiceId)),
  );

  const morningSpots: string[] = [];
  if (state.inspectedHotspots['relogio_cap5'] || state.flags['inspected_relogio_cap5']) {
    morningSpots.push('o relógio parado na parede');
  }
  if (state.inspectedHotspots['armario_cap5'] || state.flags['inspected_armario_cap5']) {
    morningSpots.push('os armários trancados do corredor');
  }

  if (morningSpots.length > 0) {
    lines.push(
      `Na segunda-feira em que a casa amanheceu muda, você parou diante de ${morningSpots.join(' e ')} — notando que o tempo parecia ter saltado horas sem pedir licença.`,
    );
  } else {
    lines.push(
      'Na segunda-feira em que o alarme não tocou, o prego na parede da sala continuou marcando o espaço de algo que você não lembra de ter pendurado.',
    );
  }

  if (toldTruth && !hidTruth) {
    lines.push(
      `No encontro no College, você escolheu confiar em ${partnerName} e contar sobre os lapsos, o caderno e o prego no gesso — dividindo o peso antes que o silêncio fechasse de vez.`,
    );
  } else if (hidTruth) {
    lines.push(
      `Diante de ${partnerName}, você preferiu esconder tudo atrás de uma resposta ensaiada, guardando sozinho os cortes de memória para não deixar ninguém ver a rachadura.`,
    );
  } else {
    lines.push(
      `No reencontro com ${partnerName}, o que ficou sem ser dito entre vocês pesou tanto quanto as horas que faltam no seu relógio.`,
    );
  }

  lines.push(
    'À noite, diante do espelho, o seu reflexo sustentou o olhar meio segundo depois de você desviar — encerrando o Ato I com a certeza de que alguém está ocupando os intervalos quando você apaga.',
  );

  return lines;
}

function renderCreditsModal(): string {
  const isInGame = screen === 'game';
  const blocks: Array<{ label: string; value: string }> = [
    { label: 'Criação, História & Direção', value: 'Silxyst' },
    {
      label: 'Arco Narrativo & Psicologia',
      value:
        DEMO_MAX_CHAPTER <= 3
          ? 'Demo Jogável (Partes 1–3) · Jornada planejada em 25 Capítulos e 5 Finais'
          : 'Ato I (Capítulos 1–5) · Jornada planejada em 25 Capítulos e 5 Finais',
    },
    {
      label: 'Direção Visual & Pixel-Art 2D',
      value: 'Westbridge · 6 Cenários e 11 Personagens Originais',
    },
    {
      label: 'Trilha Sonora & Design Sonoro',
      value: 'Web Audio API · 100% Original e Livre para Lives (DMCA-Free)',
    },
    {
      label: 'Sistema de Vínculos & Romance',
      value: 'Olivia · Maya · Ethan · Lucas',
    },
    {
      label: 'Dublagem',
      value: 'Em produção com vozes reais da comunidade e amigos',
    },
    {
      label: 'Agradecimentos Especiais',
      value:
        'Obrigado a você que jogou, a quem acompanhou em live e aos amigos que ajudam a tirar Westbridge do papel.',
    },
  ];

  const blocksHtml = blocks
    .map(
      (block) => `
        <article class="credits-cinema-block">
          <span class="credits-cinema-label">${escapeHtml(block.label)}</span>
          <p class="credits-cinema-value">${escapeHtml(block.value)}</p>
        </article>`,
    )
    .join('');

  return `
    <div
      class="credits-cinema-overlay ${creditsPaused ? 'is-paused' : ''} ${creditsManualMode ? 'is-manual' : ''}"
      data-credits-overlay
      role="dialog"
      aria-modal="true"
      aria-label="Créditos de Entre Linhas"
    >
      <div class="credits-cinema-scrim" aria-hidden="true"></div>
      <div class="credits-cinema-topbar">
        <span class="credits-cinema-badge">WESTBRIDGE · ATO I</span>
      </div>

      <div class="credits-cinema-stage" data-credits-stage tabindex="0">
        <div
          class="credits-cinema-track"
          data-credits-track
          style="animation-delay: -${creditsAnimationDelaySec.toFixed(2)}s"
        >
          <header class="credits-cinema-hero">
            <span class="credits-cinema-kicker">OBRIGADO POR JOGAR</span>
            <h2 class="credits-cinema-title">ENTRE LINHAS</h2>
            <p class="credits-cinema-subtitle">O que fica dito nos intervalos.</p>
            <div class="credits-cinema-rule" aria-hidden="true"></div>
          </header>

          <div class="credits-cinema-list">${blocksHtml}</div>

          <footer class="credits-cinema-ending">
            <div class="credits-cinema-rule" aria-hidden="true"></div>
            <p class="credits-cinema-epilogue">A história continua no Ato II — O Ruído Sob a Pele.</p>
          </footer>
        </div>
      </div>

      <footer class="credits-cinema-bar">
        <div class="credits-cinema-bar-actions">
          <button
            class="btn-secondary credits-ctrl-btn"
            data-credits-toggle-pause
            type="button"
            aria-pressed="${creditsPaused ? 'true' : 'false'}"
          >
            ${creditsPaused ? 'Retomar' : 'Pausar'}
          </button>
          ${
            isInGame
              ? `<button class="btn-primary credits-ctrl-btn" data-credits-to-title type="button">Voltar ao Menu</button>`
              : ''
          }
          <button class="btn-secondary credits-ctrl-btn" data-close-modal type="button">Fechar</button>
        </div>
      </footer>
    </div>
  `;
}

function getGraphicsPresetDescription(preset: GraphicsPreset): string {
  if (preset === 'low') {
    return '30 FPS, sem partículas nem sombras pesadas — ideal para PC fraco ou celular.';
  }
  if (preset === 'medium') {
    return '60 FPS com iluminação equilibrada e menor densidade de partículas.';
  }
  return '60 FPS, partículas completas, reflexos e sombras no máximo.';
}

function renderSettingsModal(): string {
  const s = audio.getSettings();
  const audioSliders: Array<{ key: AudioBusName; label: string; value: number }> = [
    { key: 'master', label: 'Geral', value: s.master },
    { key: 'music', label: 'Música', value: s.music },
    { key: 'ambience', label: 'Ambiente', value: s.ambience },
    { key: 'sfx', label: 'Efeitos', value: s.sfx },
  ];

  const slidersHtml = audioSliders
    .map(
      (item) => `
      <label class="audio-slider-row">
        <span class="audio-slider-label">${item.label}</span>
        <input
          class="audio-range"
          type="range"
          min="0"
          max="100"
          value="${Math.round(item.value * 100)}"
          data-audio-slider="${item.key}"
          aria-label="Volume de ${item.label}"
        />
        <span class="audio-slider-pct" data-audio-pct="${item.key}">${Math.round(item.value * 100)}%</span>
      </label>`,
    )
    .join('');

  const presetDescription = getGraphicsPresetDescription(gameSettings.graphicsPreset);

  return `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-card settings-modal" role="dialog" aria-modal="true" aria-label="Configurações">
        <div class="modal-head">
          <h2 class="modal-title">Configurações</h2>
          <button class="modal-close" data-close-modal type="button">Fechar (Esc)</button>
        </div>

        <div class="modal-body settings-modal-body">
          <section class="settings-section" aria-labelledby="settings-gfx-heading">
            <h3 class="settings-section-title" id="settings-gfx-heading">Gráficos &amp; Desempenho</h3>

            <div class="settings-row settings-row-stack">
              <div class="settings-row-info">
                <span class="settings-label">Qualidade Gráfica</span>
                <span class="settings-desc">${escapeHtml(presetDescription)}</span>
              </div>
              <div class="settings-segmented" role="group" aria-label="Qualidade Gráfica">
                <button
                  class="settings-seg-btn ${gameSettings.graphicsPreset === 'high' ? 'is-active' : ''}"
                  data-gfx-preset="high"
                  type="button"
                  aria-pressed="${gameSettings.graphicsPreset === 'high' ? 'true' : 'false'}"
                >Alto</button>
                <button
                  class="settings-seg-btn ${gameSettings.graphicsPreset === 'medium' ? 'is-active' : ''}"
                  data-gfx-preset="medium"
                  type="button"
                  aria-pressed="${gameSettings.graphicsPreset === 'medium' ? 'true' : 'false'}"
                >Médio</button>
                <button
                  class="settings-seg-btn ${gameSettings.graphicsPreset === 'low' ? 'is-active' : ''}"
                  data-gfx-preset="low"
                  type="button"
                  aria-pressed="${gameSettings.graphicsPreset === 'low' ? 'true' : 'false'}"
                >Leve (PC Fraco)</button>
              </div>
            </div>

            <div class="settings-row">
              <div class="settings-row-info">
                <span class="settings-label">Chuva &amp; Partículas</span>
                <span class="settings-desc">Gotas de chuva, folhas e poeira ambiente no cenário.</span>
              </div>
              <button
                class="settings-toggle-btn ${gameSettings.particlesEnabled ? 'is-on' : ''}"
                data-toggle-particles
                type="button"
                aria-pressed="${gameSettings.particlesEnabled ? 'true' : 'false'}"
              >${gameSettings.particlesEnabled ? 'Ligado' : 'Desligado'}</button>
            </div>

            <div class="settings-row">
              <div class="settings-row-info">
                <span class="settings-label">Reduzir Movimento / Tremor</span>
                <span class="settings-desc">Desativa tremores de câmera e pulsações contínuas na tela.</span>
              </div>
              <button
                class="settings-toggle-btn ${gameSettings.reducedMotion ? 'is-on' : ''}"
                data-toggle-reduced-motion
                type="button"
                aria-pressed="${gameSettings.reducedMotion ? 'true' : 'false'}"
              >${gameSettings.reducedMotion ? 'Ligado' : 'Desligado'}</button>
            </div>

            ${
              canToggleFullscreen()
                ? `<div class="settings-row">
                    <div class="settings-row-info">
                      <span class="settings-label">Tela Cheia</span>
                      <span class="settings-desc">Alterna entre modo janela e tela inteira.</span>
                    </div>
                    <button
                      class="settings-toggle-btn ${isFullscreenActive() ? 'is-on' : ''}"
                      data-toggle-fullscreen
                      type="button"
                      aria-pressed="${isFullscreenActive() ? 'true' : 'false'}"
                    >${isFullscreenActive() ? 'Sair da Tela Cheia' : 'Ativar Tela Cheia'}</button>
                  </div>`
                : ''
            }
          </section>

          <section class="settings-section" aria-labelledby="settings-text-heading">
            <h3 class="settings-section-title" id="settings-text-heading">Texto &amp; Leitura</h3>

            <div class="settings-row settings-row-stack">
              <div class="settings-row-info">
                <span class="settings-label">Velocidade do Texto</span>
                <span class="settings-desc">Define o ritmo em que as falas aparecem na caixa de diálogo.</span>
              </div>
              <div class="settings-segmented" role="group" aria-label="Velocidade do Texto">
                <button
                  class="settings-seg-btn ${gameSettings.textSpeed === 'slow' ? 'is-active' : ''}"
                  data-text-speed="slow"
                  type="button"
                  aria-pressed="${gameSettings.textSpeed === 'slow' ? 'true' : 'false'}"
                >Lento</button>
                <button
                  class="settings-seg-btn ${gameSettings.textSpeed === 'normal' ? 'is-active' : ''}"
                  data-text-speed="normal"
                  type="button"
                  aria-pressed="${gameSettings.textSpeed === 'normal' ? 'true' : 'false'}"
                >Normal</button>
                <button
                  class="settings-seg-btn ${gameSettings.textSpeed === 'fast' ? 'is-active' : ''}"
                  data-text-speed="fast"
                  type="button"
                  aria-pressed="${gameSettings.textSpeed === 'fast' ? 'true' : 'false'}"
                >Rápido</button>
                <button
                  class="settings-seg-btn ${gameSettings.textSpeed === 'instant' ? 'is-active' : ''}"
                  data-text-speed="instant"
                  type="button"
                  aria-pressed="${gameSettings.textSpeed === 'instant' ? 'true' : 'false'}"
                >Instantâneo</button>
              </div>
            </div>

            <div class="settings-row settings-row-stack">
              <div class="settings-row-info">
                <span class="settings-label">Tamanho da Fonte</span>
                <span class="settings-desc">Amplia ou mantém a escala padrão de textos e interface.</span>
              </div>
              <div class="settings-segmented" role="group" aria-label="Tamanho da Fonte">
                <button
                  class="settings-seg-btn ${gameSettings.fontScale === 'normal' ? 'is-active' : ''}"
                  data-font-scale="normal"
                  type="button"
                  aria-pressed="${gameSettings.fontScale === 'normal' ? 'true' : 'false'}"
                >Normal</button>
                <button
                  class="settings-seg-btn ${gameSettings.fontScale === 'large' ? 'is-active' : ''}"
                  data-font-scale="large"
                  type="button"
                  aria-pressed="${gameSettings.fontScale === 'large' ? 'true' : 'false'}"
                >Grande</button>
                <button
                  class="settings-seg-btn ${gameSettings.fontScale === 'xlarge' ? 'is-active' : ''}"
                  data-font-scale="xlarge"
                  type="button"
                  aria-pressed="${gameSettings.fontScale === 'xlarge' ? 'true' : 'false'}"
                >Extra Grande</button>
              </div>
            </div>
          </section>

          <section class="settings-section" aria-labelledby="settings-audio-heading">
            <div class="settings-section-head">
              <h3 class="settings-section-title" id="settings-audio-heading">Áudio</h3>
              <button
                class="audio-mute-pill ${s.muted ? 'is-muted' : ''}"
                data-toggle-mute
                type="button"
                aria-pressed="${s.muted ? 'true' : 'false'}"
              >${s.muted ? 'Ativar Som' : 'Mudo'}</button>
            </div>
            <div class="audio-sliders-list settings-audio-sliders">
              ${slidersHtml}
            </div>
          </section>
        </div>

        <footer class="settings-modal-foot">
          <button class="btn-secondary" data-reset-settings type="button">Restaurar Padrões</button>
          <button class="btn-primary" data-close-modal type="button">Fechar</button>
        </footer>
      </div>
    </div>
  `;
}

function renderModal(): string {
  if (activeModal === 'none') return '';

  if (activeModal === 'credits') {
    return renderCreditsModal();
  }

  if (activeModal === 'settings') {
    return renderSettingsModal();
  }

  if (activeModal === 'history' && gameState) {
    const entriesHtml =
      gameState.history.length === 0
        ? `<p class="slot-meta">Nenhuma fala registrada até o momento.</p>`
        : `<div class="history-timeline">${gameState.history
            .map(
              (entry) => `
          <div class="history-entry">
            <div class="history-speaker">${escapeHtml(entry.speaker)}</div>
            <p class="history-line">${escapeHtml(entry.text)}</p>
          </div>`,
            )
            .join('')}</div>`;

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Histórico de diálogos">
          <div class="modal-head">
            <h2 class="modal-title">Histórico de Diálogos</h2>
            <button class="modal-close" data-close-modal type="button">Fechar (Esc)</button>
          </div>
          <div class="modal-body">${entriesHtml}</div>
        </div>
      </div>
    `;
  }

  if (activeModal === 'chapters') {
    const chapters = [
      {
        part: 'Parte 1 — Chegada',
        period: 'Dia 1 · Casa Nova & College',
        synopsis:
          'Os primeiros passos entre caixas por desfazer, a tensão silenciosa em família e o primeiro contato no pátio do College.',
        actionAttr: 'data-start-new',
        buttonLabel: 'Iniciar Parte 1',
      },
      {
        part: 'Parte 2 — Semana 2',
        period: 'Dias 9–12 · Rotina & High Street',
        synopsis:
          'A casa começa a ganhar contorno enquanto o pátio traz novos nomes, encontros sob chuva e o que fica dito pelos cantos.',
        actionAttr: 'data-start-act2',
        buttonLabel: 'Iniciar Parte 2',
      },
      {
        part: 'Parte 3 — Semanas 4–5',
        period: 'Dias 22–28 · Corredores & Riverside Park',
        synopsis:
          'Laços fixos, atritos no grupo de estudo e a voz baixa no quarto ficando cada vez mais difícil de ignorar.',
        actionAttr: 'data-start-act3',
        buttonLabel: 'Iniciar Parte 3',
      },
      {
        part: 'O Lugar Onde Ninguém Está',
        period: 'Sonho · Final da Parte 3',
        synopsis:
          'Uma rua vazia sob a chuva noturna e um corredor comprido demais onde ninguém se aproxima.',
        actionAttr: 'data-start-dream',
        buttonLabel: 'Iniciar Sonho',
      },
      ...(DEMO_MAX_CHAPTER >= 4
        ? [
            {
              part: 'Capítulo 4 — O Eco no Vidro',
              period: 'Sábado · Pós-Sonho',
              synopsis:
                'Rascunhos da madrugada, ecos pela High Street, um momento decisivo sob o toldo do café e o mistério do quadro na parede.',
              actionAttr: 'data-start-act4',
              buttonLabel: 'Iniciar Capítulo 4',
            },
          ]
        : []),
      ...(DEMO_MAX_CHAPTER >= 5
        ? [
            {
              part: 'Capítulo 5 — O Prego no Gesso',
              period: 'Semana 5 · Fim do Ato I',
              synopsis:
                'O alarme desligado na segunda-feira, o eco no corredor do College, a escolha entre confiar ou esconder tudo e o reflexo no espelho à noite.',
              actionAttr: 'data-start-act5',
              buttonLabel: 'Iniciar Capítulo 5',
            },
          ]
        : []),
    ];

    const chaptersHtml = chapters
      .map(
        (ch) => `
        <article class="chapter-card">
          <div class="chapter-card-copy">
            <span class="chapter-period">${escapeHtml(ch.period)}</span>
            <h3 class="chapter-title">${escapeHtml(ch.part)}</h3>
            <p class="chapter-synopsis">${escapeHtml(ch.synopsis)}</p>
          </div>
          <button class="btn-secondary chapter-start-btn" ${ch.actionAttr} type="button">${escapeHtml(ch.buttonLabel)}</button>
        </article>`,
      )
      .join('');

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Capítulos">
          <div class="modal-head">
            <h2 class="modal-title">Capítulos</h2>
            <button class="modal-close" data-close-modal type="button">Fechar (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="chapters-list">${chaptersHtml}</div>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal === 'save' && gameState) {
    const slotsHtml = SAVE_SLOTS.map((slotKey, index) => {
      const summary = getSaveSummary(slotKey);
      const exists = hasSave(slotKey);
      const metaText = exists && summary
        ? `${summary.locationLabel} · ${summary.gender === 'fem' ? 'Apres. Feminina' : 'Apres. Masculina'}${
            summary.savedAt ? ` · ${new Date(summary.savedAt).toLocaleString('pt-BR')}` : ''
          }`
        : 'Espaço vazio';

      return `
        <div class="slot-card">
          <div class="slot-info">
            <span class="slot-name">Registro ${index + 1}</span>
            <span class="slot-meta">${escapeHtml(metaText)}</span>
          </div>
          <div class="slot-actions">
            <button class="btn-mini" data-save-slot="${slotKey}" type="button">Salvar</button>
            <button class="btn-mini neutral" data-load-slot="${slotKey}" type="button" ${exists ? '' : 'disabled'}>Carregar</button>
            <button class="btn-mini neutral" data-delete-slot="${slotKey}" type="button" ${exists ? '' : 'disabled'}>Apagar</button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Salvar e Carregar">
          <div class="modal-head">
            <h2 class="modal-title">Salvar e Carregar</h2>
            <button class="modal-close" data-close-modal type="button">Fechar (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="slots-grid">${slotsHtml}</div>
            <div class="reflection-actions">
              <button class="btn-secondary" data-export-json type="button">Exportar Registro (.json)</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal === 'gallery') {
    const items = buildGalleryItems();
    const backdropItems = items.filter((i) => i.mode === 'backdrop');
    const portraitItems = items.filter((i) => i.mode === 'portrait');
    const pixelItems = items.filter((i) => i.mode === 'pixel');

    const tabs: Array<{ id: GalleryTab; label: string; count: number }> = [
      { id: 'backdrop', label: 'Cenários', count: backdropItems.length },
      { id: 'portrait', label: 'Conceituais', count: portraitItems.length },
      { id: 'pixel', label: 'Pixel-Art', count: pixelItems.length },
    ];

    const renderCards = (mode: GalleryTab) =>
      items
        .filter((i) => i.mode === mode)
        .map((item) => {
          const thumbClass =
            mode === 'portrait'
              ? 'gallery-thumb portrait'
              : mode === 'pixel'
                ? 'gallery-thumb pixel'
                : 'gallery-thumb';
          return `
        <article class="gallery-card" data-gallery-card data-mode="${mode}" data-candidates='${escapeHtml(JSON.stringify(item.candidates))}'>
          <img class="${thumbClass}" alt="${escapeHtml(item.title)}" />
          <div class="gallery-caption">
            <span class="gallery-item-title">${escapeHtml(item.title)}</span>
            <span class="gallery-item-note">${escapeHtml(item.caption)}</span>
          </div>
        </article>`;
        })
        .join('');

    const tabsHtml = tabs
      .map(
        (tab) => `
        <button
          class="gallery-tab ${activeGalleryTab === tab.id ? 'is-active' : ''}"
          data-gallery-tab="${tab.id}"
          type="button"
          role="tab"
          aria-selected="${activeGalleryTab === tab.id ? 'true' : 'false'}"
        >
          <span>${escapeHtml(tab.label)}</span>
          <span class="gallery-tab-count">${tab.count}</span>
        </button>`,
      )
      .join('');

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="Galeria de Arte">
          <div class="modal-head">
            <h2 class="modal-title">Galeria de Arte & Direção Visual</h2>
            <button class="modal-close" data-close-modal type="button">Fechar (Esc)</button>
          </div>
          <div class="modal-body">
            <div class="gallery-tabs" role="tablist" aria-label="Categorias da galeria">${tabsHtml}</div>
            <div class="gallery-grid" role="tabpanel">${renderCards(activeGalleryTab)}</div>
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal === 'reflection' && gameState) {
    const currentNode = getNode(gameState.currentNodeId);
    const isAct5End = Boolean(currentNode.isEndOfAct5);
    const isAct4End = Boolean(currentNode.isEndOfAct4);
    const isAct3End = Boolean(currentNode.isEndOfAct3);
    const isAct2End = Boolean(currentNode.isEndOfAct2);
    const proseItems = (
      isAct5End
        ? buildAct5ReflectionProse(gameState)
        : isAct4End
          ? buildAct4ReflectionProse(gameState)
          : isAct3End
            ? buildAct3ReflectionProse(gameState)
            : isAct2End
              ? buildAct2ReflectionProse(gameState)
              : buildReflectionProse(gameState)
    )
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('');

    if (isAct5End) {
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Capítulo 5 — Fim do Ato I">
          <div class="modal-head">
            <h2 class="modal-title">Fim do Ato I — O Prego no Gesso</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Entre o relógio parado na segunda-feira, a conversa decisiva com quem caminha ao seu lado e o que o espelho devolveu à noite, o primeiro ato se fecha sobre uma fratura que ninguém mais consegue disfarçar.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <p class="slot-meta">Fim do Ato I (Capítulos 1–5) · Ato II — O Ruído Sob a Pele em produção</p>
            <div class="reflection-actions">
              <button class="btn-primary" data-open-credits type="button">Ver Créditos →</button>
              <button class="btn-secondary" data-restart-act5 type="button">Recomeçar Capítulo 5</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    if (isAct4End) {
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Capítulo 4">
          <div class="modal-head">
            <h2 class="modal-title">Fim do Capítulo 4 — O Eco no Vidro</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Entre a madrugada sem sono, o encontro na High Street e o retorno à sala à noite, a fronteira entre o que você escolheu guardar e o que já estava torto na parede ficou impossível de ignorar.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <div class="reflection-actions">
              <button class="btn-primary" data-continue-act5 type="button">Continuar para o Capítulo 5 →</button>
              <button class="btn-secondary" data-open-credits type="button">Ver Créditos →</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    if (isAct3End) {
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão da Parte 3">
          <div class="modal-head">
            <h2 class="modal-title">Fim da Parte 3 — Semanas 4–5</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Entre as semanas 4 e 5 em Westbridge, a rotina ganhou rostos fixos — Chloe, Noah, Lucas — ao mesmo tempo em que a distância em casa e a voz baixa no quarto ficaram mais difíceis de ignorar.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <div class="reflection-actions">
              ${
                DEMO_MAX_CHAPTER >= 4
                  ? `<button class="btn-primary" data-continue-act4 type="button">Continuar para o Capítulo 4 →</button>
              <button class="btn-secondary" data-open-credits type="button">Ver Créditos da Demo →</button>`
                  : `<button class="btn-primary" data-open-credits type="button">Ver Créditos da Demo →</button>`
              }
              <button class="btn-secondary" data-restart-act3 type="button">Recomeçar Parte 3</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    if (isAct2End) {
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Ato 2">
          <div class="modal-head">
            <h2 class="modal-title">Fim da Parte 2 — Semana 2 em Westbridge</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Na segunda semana em Westbridge, a casa deixou de parecer só provisória e o pátio do College passou a trazer nomes novos, conversas pela metade e o que se diz quando você não está por perto.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <div class="reflection-actions">
              <button class="btn-primary" data-continue-act3 type="button">Continuar para a Parte 3 →</button>
              <button class="btn-secondary" data-restart-act2 type="button">Recomeçar Parte 2</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Ato 1">
          <div class="modal-head">
            <h2 class="modal-title">Entre Linhas — Fim da Parte 1</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Westbridge não pediu grandes declarações na chegada. Ainda assim, os gestos pequenos já começaram a desenhar quem você escolheu ser entre os cômodos da casa nova e o caminho até o College.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <div class="reflection-actions">
              <button class="btn-primary" data-continue-act2 type="button">Continuar para a Parte 2 →</button>
              <button class="btn-secondary" data-restart-act1 type="button">Recomeçar Parte 1</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

function renderFullscreenButton(): string {
  if (!canToggleFullscreen()) return '';
  const active = isFullscreenActive();
  const icon = active ? HUD_ICONS.fullscreenExit : HUD_ICONS.fullscreenEnter;
  const label = active ? 'Sair' : 'Tela Cheia';
  return `
    <button
      class="tool-btn fullscreen-toggle-btn ${active ? 'is-active' : ''}"
      data-toggle-fullscreen
      type="button"
      aria-pressed="${active ? 'true' : 'false'}"
      aria-label="${active ? 'Sair da tela cheia' : 'Ativar tela cheia'}"
    >
      ${icon}
      <span>${label}</span>
    </button>
  `;
}

function renderAudioControl(): string {
  const s = audio.getSettings();
  const icon = s.muted ? HUD_ICONS.soundMuted : HUD_ICONS.soundOn;
  const sliders: Array<{ key: AudioBusName; label: string; value: number }> = [
    { key: 'master', label: 'Geral', value: s.master },
    { key: 'music', label: 'Música', value: s.music },
    { key: 'ambience', label: 'Ambiente', value: s.ambience },
    { key: 'sfx', label: 'Efeitos', value: s.sfx },
  ];

  const slidersHtml = sliders
    .map(
      (item) => `
      <label class="audio-slider-row">
        <span class="audio-slider-label">${item.label}</span>
        <input
          class="audio-range"
          type="range"
          min="0"
          max="100"
          value="${Math.round(item.value * 100)}"
          data-audio-slider="${item.key}"
          aria-label="Volume de ${item.label}"
        />
        <span class="audio-slider-pct" data-audio-pct="${item.key}">${Math.round(item.value * 100)}%</span>
      </label>`,
    )
    .join('');

  return `
    <div class="audio-control-wrap" data-audio-control>
      <button
        class="tool-btn audio-toggle-btn ${s.muted ? 'is-muted' : ''} ${audioMixerOpen ? 'is-open' : ''}"
        data-toggle-audio-mixer
        type="button"
        aria-expanded="${audioMixerOpen ? 'true' : 'false'}"
        aria-label="Controles de som"
      >
        <span data-audio-btn-icon>${icon}</span>
        <span>Som</span>
        ${s.muted ? '<span class="audio-muted-dot" title="Mudo" aria-hidden="true"></span>' : ''}
      </button>

      ${
        audioMixerOpen
          ? `
        <div class="audio-mixer-popover" data-audio-popover role="dialog" aria-label="Mixer de Áudio">
          <div class="audio-mixer-head">
            <span class="audio-mixer-title">Áudio</span>
            <button
              class="audio-mute-pill ${s.muted ? 'is-muted' : ''}"
              data-toggle-mute
              type="button"
              aria-pressed="${s.muted ? 'true' : 'false'}"
            >
              ${s.muted ? 'Ativar som' : 'Mudo'}
            </button>
          </div>
          <div class="audio-sliders-list">${slidersHtml}</div>
        </div>`
          : ''
      }
    </div>
  `;
}

function renderIntroBeatHtml(beatIndex: 0 | 1 | 2): string {
  if (beatIndex === 0) {
    return `
      <div class="intro-beat intro-beat-studio" data-intro-beat-card>
        <div class="intro-rule" aria-hidden="true"></div>
        <span class="intro-kicker">UM JOGO INDIE ORIGINAL</span>
        <h1 class="intro-studio-title">SILXYST</h1>
        <p class="intro-studio-sub">apresenta</p>
      </div>
    `;
  }

  if (beatIndex === 1) {
    return `
      <div class="intro-beat intro-beat-advisory" data-intro-beat-card>
        <svg class="intro-headphones-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
          <path d="M3.5 11.5v-1a6.5 6.5 0 0 1 13 0v1"/>
          <rect x="2.5" y="11" width="3.2" height="5.5" rx="1"/>
          <rect x="14.3" y="11" width="3.2" height="5.5" rx="1"/>
        </svg>
        <h2 class="intro-advisory-title">Recomendado usar fones de ouvido</h2>
        <p class="intro-advisory-text">
          Entre Linhas aborda temas sensíveis de isolamento, pressão emocional e percepção. Jogue no seu ritmo.
        </p>
      </div>
    `;
  }

  return `
    <div class="intro-beat intro-beat-title" data-intro-beat-card>
      <div class="intro-rule" aria-hidden="true"></div>
      <h1 class="intro-game-title">ENTRE LINHAS</h1>
      <p class="intro-game-sub">O que fica dito nos intervalos.</p>
    </div>
  `;
}

function renderIntroScreen(): string {
  return `
    <div class="intro-screen" data-intro-screen data-intro-beat="0">
      <div class="intro-backdrop" aria-hidden="true"></div>
      <div class="intro-bar intro-bar-top" aria-hidden="true"></div>
      <div class="intro-stage" data-intro-stage>
        ${renderIntroBeatHtml(0)}
      </div>
      <div class="intro-bar intro-bar-bottom" aria-hidden="true"></div>
      <button class="intro-skip-btn" data-skip-intro type="button">
        Toque ou pressione qualquer tecla para pular
      </button>
    </div>
  `;
}

function finishIntroToTitle(): void {
  if (introExiting) return;
  introExiting = true;
  if (introFadeTimer !== null) {
    window.clearTimeout(introFadeTimer);
    introFadeTimer = null;
  }
  if (introBeatTimer !== null) {
    window.clearTimeout(introBeatTimer);
    introBeatTimer = null;
  }
  markIntroSeenInSession();
  const introEl = uiLayerEl?.querySelector<HTMLElement>('[data-intro-screen]');
  if (introEl) {
    introEl.classList.add('is-exiting');
  }
  introExitTimer = window.setTimeout(() => {
    clearIntroTimers();
    screen = 'title';
    syncWorldToCurrentState();
    render();
  }, 420);
}

function applyIntroBeat(beatIndex: 0 | 1 | 2): void {
  if (!introRunning || introExiting || screen !== 'intro') return;
  const introEl = uiLayerEl?.querySelector<HTMLElement>('[data-intro-screen]');
  const stageEl = uiLayerEl?.querySelector<HTMLElement>('[data-intro-stage]');
  if (!introEl || !stageEl) return;

  introEl.setAttribute('data-intro-beat', String(beatIndex));
  stageEl.innerHTML = renderIntroBeatHtml(beatIndex);
  const cardEl = stageEl.querySelector<HTMLElement>('[data-intro-beat-card]');
  if (cardEl) {
    void cardEl.offsetWidth;
    cardEl.classList.add('is-entering');
  }

  const duration = INTRO_BEAT_DURATIONS[beatIndex];
  const fadeOutAt = Math.max(450, duration - 480);

  introFadeTimer = window.setTimeout(() => {
    const activeCard = uiLayerEl?.querySelector<HTMLElement>('[data-intro-beat-card]');
    activeCard?.classList.remove('is-entering');
    activeCard?.classList.add('is-leaving');
  }, fadeOutAt);

  introBeatTimer = window.setTimeout(() => {
    if (beatIndex < 2) {
      applyIntroBeat((beatIndex + 1) as 0 | 1 | 2);
    } else {
      finishIntroToTitle();
    }
  }, duration);
}

function startIntroSequence(): void {
  if (introRunning) return;
  clearIntroTimers();
  introRunning = true;
  applyIntroBeat(0);
}

function skipIntro(): void {
  if (screen !== 'intro') return;
  audio.unlock();
  audio.playUiClick();
  finishIntroToTitle();
}

function renderTitleScreen(): string {
  const latestSave = getLatestSaveSlot();
  const latestSummary = latestSave ? getSaveSummary(latestSave) : null;
  const latestSaveMeta = latestSummary
    ? [
        latestSummary.locationLabel,
        latestSummary.savedAt
          ? new Date(latestSummary.savedAt).toLocaleString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return `
    <div class="title-top-hud">
      ${renderFullscreenButton()}
      ${renderAudioControl()}
    </div>
    <main class="title-screen">
      <div class="title-panel">
        <div class="title-kicker-row">
          <span class="title-kicker">WESTBRIDGE · OUTONO</span>
          <span class="demo-badge">${DEMO_MAX_CHAPTER <= 3 ? 'DEMO · PARTES 1–3' : 'ATO I · CAPS 1–5'}</span>
        </div>
        <h1 class="title-heading">ENTRE LINHAS</h1>
        <div class="title-rule" aria-hidden="true"></div>
        <p class="title-subtitle">O que fica dito nos intervalos.</p>

        <div class="gender-toggle-group">
          <span class="gender-toggle-label">Protagonista</span>
          <div class="gender-pills" role="group" aria-label="Apresentação do protagonista">
            <button
              class="gender-pill ${selectedGender === 'fem' ? 'active' : ''}"
              data-select-gender="fem"
              type="button"
            >
              <span class="gender-mini-frame" aria-hidden="true">
                <img class="gender-mini-img" src="./art/pixel_protagonist_fem.png" alt="" />
              </span>
              <span>Feminina</span>
            </button>
            <button
              class="gender-pill ${selectedGender === 'masc' ? 'active' : ''}"
              data-select-gender="masc"
              type="button"
            >
              <span class="gender-mini-frame" aria-hidden="true">
                <img class="gender-mini-img" src="./art/pixel_protagonist_masc.png" alt="" />
              </span>
              <span>Masculina</span>
            </button>
          </div>
        </div>

        <div class="title-actions">
          ${
            latestSave
              ? `<button class="btn-primary title-primary-cta" data-continue-save="${latestSave}" type="button">
                  <span class="title-cta-label">Continuar</span>
                  ${latestSaveMeta ? `<span class="title-cta-sub">${escapeHtml(latestSaveMeta)}</span>` : ''}
                </button>`
              : `<button class="btn-primary title-primary-cta" data-start-new type="button">
                  <span class="title-cta-label">Começar</span>
                </button>`
          }

          <nav class="title-menu-list" aria-label="Opções do menu principal">
            ${
              latestSave
                ? `<button class="title-menu-item" data-start-new type="button"><span>Novo Jogo</span></button>`
                : ''
            }
            <button class="title-menu-item" data-open-modal="chapters" type="button"><span>Capítulos</span></button>
            <button class="title-menu-item" data-open-modal="gallery" type="button"><span>Galeria</span></button>
            <button class="title-menu-item" data-open-credits type="button"><span>Créditos</span></button>
            <button class="title-menu-item" data-open-modal="settings" type="button"><span>Configurações</span></button>
            <button class="title-menu-item" data-replay-intro type="button"><span>Rever Intro</span></button>
            ${
              canToggleFullscreen()
                ? `<button class="title-menu-item ${isFullscreenActive() ? 'is-active' : ''}" data-toggle-fullscreen type="button"><span>${isFullscreenActive() ? 'Sair da Tela Cheia' : 'Tela Cheia'}</span></button>`
                : ''
            }
          </nav>
        </div>
      </div>
    </main>
    ${renderModal()}
  `;
}

function renderGameStage(): string {
  if (!gameState) return '';
  const node = getNode(gameState.currentNodeId);
  const speakerLabel = getSpeakerLabel(node, gameState.gender);
  const isNarrator = node.speaker === 'narrator';
  const choices = getVisibleChoices(node, gameState);
  const exploring = isExplorationNode(node.id);

  const exploreConfig = getExplorationConfig(node.id);
  const totalHotspots = exploreConfig ? exploreConfig.hotspots.length : 0;
  const inspectedCount = exploreConfig
    ? exploreConfig.hotspots.filter((h) => Boolean(gameState!.inspectedHotspots[h.id])).length
    : 0;
  const interference = getActiveInterference(node);
  const isBreatheInterference = interference?.mode === 'breathe';
  const isWiresInterference = interference?.mode === 'wires';

  const choicesHtml = choices
    .map((choice, idx) => {
      const isNegative = Boolean(
        choice.isNegativeOption ||
          choice.id === interference?.forcedNegativeChoiceId ||
          choice.flagToSet === interference?.forcedNegativeChoiceId,
      );
      const choiceClass = [
        'choice-card',
        isBreatheInterference ? (isNegative ? 'aura-pushed' : 'aura-obscured') : '',
        isWiresInterference && isNegative ? 'aura-pushed' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `
      <button class="${choiceClass}" data-choice-id="${escapeHtml(choice.id)}" type="button">
        <span class="choice-key">${String(idx + 1).padStart(2, '0')}</span>
        <span class="choice-copy">${escapeHtml(choice.text(gameState!.gender))}</span>
        <span class="choice-arrow" aria-hidden="true">→</span>
      </button>`;
    })
    .join('');

  const interferenceHeaderHtml = interference
    ? `
      <div class="aura-whisper-bar" role="status">
        <span class="aura-whisper-dot" aria-hidden="true"></span>
        <span>${escapeHtml(interference.whisper)}</span>
      </div>
      ${
        isBreatheInterference
          ? `<button class="aura-breathe-cta" data-aura-breathe-cta type="button">
              <kbd class="aura-breathe-kbd">R</kbd>
              <span>Controlar a respiração</span>
            </button>`
          : ''
      }`
    : '';

  const isActEnd = Boolean(
    node.isEndOfAct1 ||
      node.isEndOfAct2 ||
      node.isEndOfAct3 ||
      node.isEndOfAct4 ||
      node.isEndOfAct5,
  );
  const showChevron =
    !exploring &&
    (isActEnd || (choices.length === 0 && Boolean(node.nextNodeId)));
  const advanceHintLabel = node.isEndOfAct1
    ? 'Ver Reflexão da Parte 1'
    : node.isEndOfAct2
      ? 'Ver Reflexão da Parte 2'
      : node.isEndOfAct3
        ? 'Ver Reflexão da Parte 3'
        : node.isEndOfAct4
          ? 'Ver Reflexão do Capítulo 4'
          : node.isEndOfAct5
            ? 'Ver Reflexão — Fim do Ato I'
            : '';

  return `
    <header class="top-hud">
      <div class="hud-left-stack">
        <div class="location-pill">
          <span class="location-name">${escapeHtml(node.locationLabel)}</span>
          <span class="location-sep">·</span>
          <span class="time-label">${escapeHtml(node.timeLabel)}</span>
        </div>
      </div>

      <div class="hud-right-stack">
        <nav class="toolbar" aria-label="Menu rápido">
          <button class="tool-btn" data-open-modal="history" type="button" aria-label="Histórico">${HUD_ICONS.history}<span>Histórico</span></button>
          <button class="tool-btn" data-open-modal="save" type="button" aria-label="Salvar">${HUD_ICONS.save}<span>Salvar</span></button>
          ${renderAudioControl()}
          <button class="tool-btn" data-open-modal="settings" type="button" aria-label="Configurações">${HUD_ICONS.settings}<span>Config.</span></button>
          ${renderFullscreenButton()}
          <button class="tool-btn" data-return-title type="button" aria-label="Menu">${HUD_ICONS.menu}<span>Menu</span></button>
        </nav>

        ${
          consequenceToast
            ? `
          <div class="consequence-toast ${consequenceToast.fading ? 'fading' : ''}" data-consequence-toast role="status">
            <span class="consequence-dot" aria-hidden="true"></span>
            <div class="consequence-text-wrap">
              <span class="consequence-kicker">${escapeHtml(consequenceToast.kicker)}</span>
              <span class="consequence-sub">${escapeHtml(consequenceToast.sub)}</span>
            </div>
          </div>`
            : ''
        }

        ${
          exploring && node.nextNodeId
            ? `<button class="btn-continue-story" data-continue-story type="button">Continuar história →</button>`
            : ''
        }
      </div>
    </header>

    ${
      node.isOffscreen
        ? `
      <div class="offscreen-banner">
        <span class="offscreen-tag">Fora de vista</span>
        <span>${escapeHtml(node.offscreenTitle ?? 'Em outro ponto da casa')}</span>
      </div>`
        : ''
    }

    ${
      activeHotspotNote
        ? `
      <aside class="hotspot-toast" role="status">
        <div class="hotspot-toast-head">
          <span class="hotspot-toast-title">${escapeHtml(activeHotspotNote.label)}</span>
          <button class="hotspot-toast-close" data-close-hotspot type="button">Fechar</button>
        </div>
        <p class="hotspot-toast-body">${escapeHtml(activeHotspotNote.text)}</p>
      </aside>`
        : ''
    }

    <section class="dialogue-dock ${exploring ? 'compact-explore' : ''}" data-speaker="${escapeHtml(node.speaker)}">
      ${
        exploring
          ? `
        <div class="explore-controls-bar">
          ${
            isTouchDevice()
              ? `<span>Toque no chão para andar · Toque nos pontos para interagir</span>`
              : `<span><kbd class="explore-kbd">A</kbd>/<kbd class="explore-kbd">D</kbd> andar</span>
          <span class="explore-sep">·</span>
          <span>Clique chão</span>
          <span class="explore-sep">·</span>
          <span><kbd class="explore-kbd">E</kbd> interagir</span>`
          }
          ${
            totalHotspots > 0
              ? `<span class="explore-sep">·</span><span class="explore-observed">${inspectedCount}/${totalHotspots} observados</span>`
              : ''
          }
        </div>`
          : ''
      }

      ${
        choices.length > 0
          ? `<div class="choices-stack" data-choices-container style="display: ${isTyping ? 'none' : 'flex'}">${interferenceHeaderHtml}${choicesHtml}</div>`
          : ''
      }

      <div class="dialogue-frame">
        ${
          !isNarrator
            ? `<div class="portrait-card" data-portrait-card aria-hidden="true"></div>`
            : ''
        }
        <div class="dialogue-box" data-dialogue-box role="button" tabindex="0">
          <div class="speaker-nameplate">
            <span class="speaker-name ${isNarrator ? 'narrator' : ''}">
              ${isNarrator ? escapeHtml(speakerLabel || 'Observação') : escapeHtml(speakerLabel)}
            </span>
          </div>
          ${exploring ? '<div class="dialogue-header"><span class="dialogue-mode-tag">Exploração livre</span></div>' : ''}
          <p class="dialogue-text ${isNarrator ? 'narrator-text' : ''}" data-dialogue-text>${
            isTyping ? '' : escapeHtml(fullDialogueText)
          }</p>
          ${
            showChevron || advanceHintLabel
              ? `<div class="dialogue-footer">
                  <span class="advance-hint" data-advance-hint style="visibility: ${
                    isTyping ? 'hidden' : 'visible'
                  }">
                    ${advanceHintLabel ? `<span>${escapeHtml(advanceHintLabel)}</span>` : ''}
                    ${showChevron ? '<span class="advance-chevron" aria-hidden="true">▾</span>' : ''}
                  </span>
                </div>`
              : ''
          }
        </div>
      </div>
    </section>

    ${renderModal()}
  `;
}

function renderStageOnlyPreserveText(): void {
  const wasTyping = isTyping;
  const savedText = fullDialogueText;
  render();
  if (wasTyping) {
    finishTypewriterImmediately();
  } else {
    const textEl = uiLayerEl?.querySelector<HTMLElement>('[data-dialogue-text]');
    if (textEl) textEl.textContent = savedText;
  }
}

function bindEvents(): void {
  if (!uiLayerEl) return;

  if (screen === 'intro') {
    uiLayerEl.querySelector('[data-intro-screen]')?.addEventListener('click', () => {
      skipIntro();
    });
    uiLayerEl.querySelector('[data-skip-intro]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      skipIntro();
    });
    return;
  }

  // Fullscreen toggle
  uiLayerEl.querySelectorAll('[data-toggle-fullscreen]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.unlock();
      audio.playUiClick();
      toggleFullscreen();
    });
  });

  // Audio mixer popover toggle & mute/sliders
  uiLayerEl.querySelector('[data-toggle-audio-mixer]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = !audioMixerOpen;
    renderStageOnlyPreserveText();
  });

  uiLayerEl.querySelector('[data-open-audio-panel]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = !audioMixerOpen;
    renderStageOnlyPreserveText();
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-gallery-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      const tab = btn.dataset.galleryTab as GalleryTab | undefined;
      if (tab === 'backdrop' || tab === 'portrait' || tab === 'pixel') {
        activeGalleryTab = tab;
        renderStageOnlyPreserveText();
      }
    });
  });

  uiLayerEl.querySelectorAll('[data-toggle-mute]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.unlock();
      const muted = audio.toggleMute();
      if (!muted) {
        audio.playUiClick();
      }
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelectorAll('[data-toggle-voices]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.unlock();
      const nextEnabled = !audio.getVoicesEnabled();
      audio.setVoicesEnabled(nextEnabled);
      if (!nextEnabled) {
        activeVoiceForNode = false;
      }
      audio.playUiClick();
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelectorAll<HTMLInputElement>('[data-audio-slider]').forEach((input) => {
    input.addEventListener('input', () => {
      audio.unlock();
      const bus = input.dataset.audioSlider as AudioBusName;
      const pct = Number(input.value);
      audio.setVolume(bus, pct / 100);
      uiLayerEl.querySelectorAll<HTMLElement>(`[data-audio-pct="${bus}"]`).forEach((pctEl) => {
        pctEl.textContent = `${Math.round(pct)}%`;
      });
    });
  });

  // Settings modal controls
  uiLayerEl.querySelectorAll<HTMLElement>('[data-gfx-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      const preset = btn.dataset.gfxPreset as GraphicsPreset | undefined;
      if (preset !== 'high' && preset !== 'medium' && preset !== 'low') return;
      gameSettings = applyPresetToSettings(gameSettings, preset);
      saveGameSettings(gameSettings);
      applyGameSettingsLive();
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelector('[data-toggle-particles]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    gameSettings = { ...gameSettings, particlesEnabled: !gameSettings.particlesEnabled };
    saveGameSettings(gameSettings);
    applyGameSettingsLive();
    renderStageOnlyPreserveText();
  });

  uiLayerEl.querySelector('[data-toggle-reduced-motion]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    gameSettings = { ...gameSettings, reducedMotion: !gameSettings.reducedMotion };
    saveGameSettings(gameSettings);
    applyGameSettingsLive();
    renderStageOnlyPreserveText();
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-text-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      const speed = btn.dataset.textSpeed as TextSpeed | undefined;
      if (speed !== 'slow' && speed !== 'normal' && speed !== 'fast' && speed !== 'instant') return;
      gameSettings = { ...gameSettings, textSpeed: speed };
      saveGameSettings(gameSettings);
      applyGameSettingsLive();
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-font-scale]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      const scale = btn.dataset.fontScale as FontScale | undefined;
      if (scale !== 'normal' && scale !== 'large' && scale !== 'xlarge') return;
      gameSettings = { ...gameSettings, fontScale: scale };
      saveGameSettings(gameSettings);
      applyGameSettingsLive();
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelector('[data-reset-settings]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    gameSettings = { ...DEFAULT_GAME_SETTINGS };
    saveGameSettings(gameSettings);
    applyGameSettingsLive();
    audio.setVolume('master', 0.85);
    audio.setVolume('music', 0.72);
    audio.setVolume('ambience', 0.68);
    audio.setVolume('sfx', 0.82);
    if (audio.getSettings().muted) {
      audio.toggleMute();
    }
    renderStageOnlyPreserveText();
  });

  // Gender toggle (live swaps pixel protagonist in 2D room behind title screen)
  uiLayerEl.querySelectorAll<HTMLElement>('[data-select-gender]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      const g = btn.dataset.selectGender;
      selectedGender = g === 'masc' ? 'masc' : 'fem';
      syncWorldToCurrentState();
      render();
    });
  });

  // Replay Intro
  uiLayerEl.querySelector('[data-replay-intro]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    activeModal = 'none';
    clearIntroTimers();
    screen = 'intro';
    syncWorldToCurrentState();
    render();
  });

  // Start new game (Act 1)
  const startFreshAct1 = (gender: Gender) => {
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearChapterTitleCard();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    clearSeenPhoneMsgIds();
    gameState = createInitialState(gender, 'a1_00_bedroom_wake');
    screen = 'game';
    activeModal = 'none';
    commitEnterNode('a1_00_bedroom_wake', true);
    showChapterTitleCard('ATO I · CAPÍTULO 01', 'Chegada', 'Dia 1 · Casa Nova & College');
  };

  uiLayerEl.querySelectorAll('[data-start-new]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startFreshAct1(selectedGender);
    });
  });

  // Continue saved game
  uiLayerEl.querySelector<HTMLElement>('[data-continue-save]')?.addEventListener('click', (e) => {
    audio.unlock();
    audio.playUiClick();
    const slotKey = (e.currentTarget as HTMLElement).dataset.continueSave;
    if (!slotKey) return;
    const loaded = loadFromSlot(slotKey);
    if (!loaded) return;
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    gameState = loaded;
    selectedGender = loaded.gender;
    screen = 'game';
    activeModal = 'none';
    const node = getNode(loaded.currentNodeId);
    const text = node.text(loaded.gender, loaded);
    fullDialogueText = text;
    syncWorldToCurrentState();
    audio.stopVoiceLine();
    triggerVoiceForNode(node);
    render();
    startTypewriter(text, node.speaker);
  });

  // Open modals
  uiLayerEl.querySelectorAll<HTMLElement>('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      audioMixerOpen = false;
      phoneWidget.close();
      const modal = btn.dataset.openModal as ActiveModal;
      activeModal = modal;
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    });
  });

  // Open credits modal (from title menu or end-of-demo reflection)
  uiLayerEl.querySelectorAll<HTMLElement>('[data-open-credits]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      audioMixerOpen = false;
      phoneWidget.close();
      creditsPaused = false;
      creditsManualMode = false;
      creditsAnimationDelaySec = 0;
      activeModal = 'credits';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    });
  });

  // Cinematic credits controls (pause/resume & manual scroll handoff)
  if (activeModal === 'credits') {
    const creditsOverlay = uiLayerEl.querySelector<HTMLElement>('[data-credits-overlay]');
    const creditsStage = uiLayerEl.querySelector<HTMLElement>('[data-credits-stage]');
    const creditsTrack = uiLayerEl.querySelector<HTMLElement>('[data-credits-track]');
    const pauseBtn = uiLayerEl.querySelector<HTMLButtonElement>('[data-credits-toggle-pause]');

    const enterCreditsManualScroll = () => {
      if (!creditsOverlay || !creditsStage || !creditsTrack) return;
      if (!creditsManualMode) {
        const computed = window.getComputedStyle(creditsTrack).transform;
        let currentOffsetY = 0;
        if (computed && computed !== 'none') {
          try {
            const matrix = new DOMMatrix(computed);
            currentOffsetY = Math.max(0, -matrix.m42);
          } catch {
            currentOffsetY = 0;
          }
        }
        creditsManualMode = true;
        creditsPaused = true;
        creditsOverlay.classList.add('is-manual', 'is-paused');
        creditsStage.scrollTop = currentOffsetY;
      } else if (!creditsPaused) {
        creditsPaused = true;
        creditsOverlay.classList.add('is-paused');
      }
      if (pauseBtn) {
        pauseBtn.textContent = 'Retomar';
        pauseBtn.setAttribute('aria-pressed', 'true');
      }
    };

    creditsStage?.addEventListener('wheel', enterCreditsManualScroll, { passive: true });
    creditsStage?.addEventListener('touchstart', enterCreditsManualScroll, { passive: true });
    creditsStage?.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        enterCreditsManualScroll();
      }
    });
    creditsStage?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'PageDown' || e.key === 'PageUp') {
        enterCreditsManualScroll();
      }
    });

    pauseBtn?.addEventListener('click', () => {
      if (!creditsOverlay || !creditsStage || !creditsTrack) return;
      audio.unlock();
      audio.playUiClick();

      if (creditsPaused) {
        if (creditsManualMode) {
          const totalHeight = Math.max(1, creditsTrack.offsetHeight);
          const progress = Math.min(0.99, Math.max(0, creditsStage.scrollTop / totalHeight));
          creditsAnimationDelaySec = progress * 38;
          creditsStage.scrollTop = 0;
          creditsManualMode = false;
          creditsOverlay.classList.remove('is-manual');
          creditsTrack.style.animationDelay = `-${creditsAnimationDelaySec.toFixed(2)}s`;
        }
        creditsPaused = false;
        creditsOverlay.classList.remove('is-paused');
        pauseBtn.textContent = 'Pausar';
        pauseBtn.setAttribute('aria-pressed', 'false');
      } else {
        creditsPaused = true;
        creditsOverlay.classList.add('is-paused');
        pauseBtn.textContent = 'Retomar';
        pauseBtn.setAttribute('aria-pressed', 'true');
      }
    });
  }

  // Return to title menu
  uiLayerEl.querySelectorAll('[data-return-title], [data-credits-to-title]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      stopTypewriter();
      audio.stopVoiceLine();
      activeVoiceForNode = false;
      cleanupMiniGame();
      clearActivityToast();
      clearChapterTitleCard();
      clearAutosaveIndicator();
      audioMixerOpen = false;
      creditsPaused = false;
      creditsManualMode = false;
      creditsAnimationDelaySec = 0;
      activeModal = 'none';
      activeHotspotNote = null;
      consequenceToast = null;
      clearConsequenceTimers();
      clearedAuraNodes.clear();
      exitNudgedNodes.clear();
      screen = 'title';
      syncWorldToCurrentState();
      render();
    });
  });

  // Close modal
  uiLayerEl.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playUiClick();
      activeModal = 'none';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelector('[data-modal-backdrop]')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      audio.playUiClick();
      activeModal = 'none';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    }
  });

  // Close hotspot note
  uiLayerEl.querySelector('[data-close-hotspot]')?.addEventListener('click', () => {
    audio.playUiClick();
    activeHotspotNote = null;
    renderStageOnlyPreserveText();
  });

  // Discreet "Continuar história ->" during exploration
  uiLayerEl.querySelector('[data-continue-story]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.playUiClick();
    const node = getNode(gameState.currentNodeId);
    if (node.nextNodeId) {
      enterNode(node.nextNodeId);
    }
  });

  // Dialogue box click to finish typewriter or advance (in non-exploration nodes)
  uiLayerEl.querySelector('[data-dialogue-box]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    if (isTyping) {
      audio.playUiClick();
      finishTypewriterImmediately();
      return;
    }
    if (!isExplorationNode(gameState.currentNodeId)) {
      audio.playUiClick();
      handleAdvance();
    }
  });

  // Breathe CTA button during Aura breathe interference
  uiLayerEl.querySelector('[data-aura-breathe-cta]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    const node = getNode(gameState.currentNodeId);
    const interference = getActiveInterference(node);
    if (interference?.mode === 'breathe') {
      audio.playUiClick();
      startBreathingChallenge(node, interference);
    }
  });

  // Dispatch-style choice cards
  uiLayerEl.querySelectorAll<HTMLElement>('[data-choice-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!gameState) return;
      audio.unlock();
      const id = btn.dataset.choiceId;
      const node = getNode(gameState.currentNodeId);
      const choice = getVisibleChoices(node, gameState).find((c) => c.id === id);
      if (choice) {
        attemptChoiceSelection(choice);
      }
    });
  });

  // Save/load slot buttons
  uiLayerEl.querySelectorAll<HTMLElement>('[data-save-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!gameState) return;
      audio.playUiClick();
      const slotKey = btn.dataset.saveSlot;
      if (!slotKey) return;
      const node = getNode(gameState.currentNodeId);
      saveToSlot(slotKey, gameState, `${node.locationLabel} · ${node.timeLabel}`);
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-load-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slotKey = btn.dataset.loadSlot;
      if (!slotKey) return;
      audio.playUiClick();
      const loaded = loadFromSlot(slotKey);
      if (!loaded) return;
      clearedAuraNodes.clear();
    exitNudgedNodes.clear();
      gameState = loaded;
      selectedGender = loaded.gender;
      activeModal = 'none';
      activeHotspotNote = null;
      const node = getNode(loaded.currentNodeId);
      const text = node.text(loaded.gender, loaded);
      syncWorldToCurrentState();
      audio.stopVoiceLine();
      triggerVoiceForNode(node);
      render();
      startTypewriter(text, node.speaker);
    });
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-delete-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slotKey = btn.dataset.deleteSlot;
      if (!slotKey) return;
      audio.playUiClick();
      clearSlot(slotKey);
      renderStageOnlyPreserveText();
    });
  });

  uiLayerEl.querySelectorAll('[data-export-json]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playUiClick();
      if (gameState) {
        exportSaveJson(gameState);
      }
    });
  });

  // Start new game at Act 2 directly (testing / quick jump)
  const startFreshAct2 = (gender: Gender) => {
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    clearSeenPhoneMsgIds();
    const baseState = createInitialState(gender, ACT2_START_NODE_ID);
    const relationships = baseState.relationships;
    relationships.olivia.protagonist = {
      ...relationships.olivia.protagonist,
      proximity: 'familiar',
    };
    relationships.protagonist.olivia = {
      ...relationships.protagonist.olivia,
      proximity: 'familiar',
    };
    relationships.sister.protagonist = {
      ...relationships.sister.protagonist,
      trust: 'familiar',
    };
    relationships.protagonist.sister = {
      ...relationships.protagonist.sister,
      trust: 'familiar',
    };
    relationships.mother.protagonist = {
      ...relationships.mother.protagonist,
      proximity: 'familiar',
    };
    relationships.protagonist.mother = {
      ...relationships.protagonist.mother,
      proximity: 'familiar',
    };
    gameState = {
      ...baseState,
      chapter: 2,
      day: 9,
      flags: {
        mae_ajuda_imediata: true,
        irma_momento_juntos: true,
        olivia_sabe_mudanca: true,
        mg_caixas_organizadas: true,
      },
    };
    markSequencePlayed('__seq_cs_a2_week2_morning');
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    playCutscene(CUTSCENES.cs_a2_week2_morning, () => {
      commitEnterNode(ACT2_START_NODE_ID, true);
      showChapterTitleCard('ATO I · CAPÍTULO 02', 'Segunda Semana', 'Dias 9–12 · Rotina & High Street');
    });
  };

  uiLayerEl.querySelectorAll('[data-start-act2]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startFreshAct2(selectedGender);
    });
  });

  // Start new game at Act 3 directly (testing / quick jump)
  const createAct3State = (gender: Gender): GameState => {
    const baseState = createInitialState(gender, ACT3_START_NODE_ID);
    const relationships = baseState.relationships;
    relationships.olivia.protagonist = {
      ...relationships.olivia.protagonist,
      proximity: 'familiar',
    };
    relationships.protagonist.olivia = {
      ...relationships.protagonist.olivia,
      proximity: 'familiar',
    };
    relationships.sister.protagonist = {
      ...relationships.sister.protagonist,
      trust: 'familiar',
    };
    relationships.protagonist.sister = {
      ...relationships.protagonist.sister,
      trust: 'familiar',
    };
    relationships.mother.protagonist = {
      ...relationships.mother.protagonist,
      proximity: 'familiar',
    };
    relationships.protagonist.mother = {
      ...relationships.protagonist.mother,
      proximity: 'familiar',
    };
    return {
      ...baseState,
      chapter: 3,
      day: 22,
      flags: {
        mae_ajuda_imediata: true,
        irma_momento_juntos: true,
        olivia_sabe_mudanca: true,
        mg_caixas_organizadas: true,
        ethan_piada: true,
        ethan_ucas_devolvido: true,
        maya_conversa_direta: true,
        mg_caderno_cafe: true,
      },
    };
  };

  const startFreshAct3 = (gender: Gender) => {
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    clearSeenPhoneMsgIds();
    lastDreamDissolveNode = null;
    gameState = createAct3State(gender);
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT3_START_NODE_ID, true);
    showChapterTitleCard(
      'ATO I · CAPÍTULO 03',
      'O Peso do Silêncio',
      'Dias 22–28 · Corredores & Riverside Park',
    );
  };

  uiLayerEl.querySelectorAll('[data-start-act3]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startFreshAct3(selectedGender);
    });
  });

  uiLayerEl.querySelectorAll('[data-start-dream]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      audioMixerOpen = false;
      cleanupMiniGame();
      clearActivityToast();
      clearChapterTitleCard();
      clearedAuraNodes.clear();
      exitNudgedNodes.clear();
      clearSeenPhoneMsgIds();
      lastDreamDissolveNode = null;
      gameState = {
        ...createAct3State(selectedGender),
        day: 27,
        currentNodeId: DREAM_START_NODE_ID,
      };
      screen = 'game';
      activeModal = 'none';
      lastSyncedScreen = null;
      markSequencePlayed('__seq_cs_dream_fall_asleep');
      playCutscene(CUTSCENES.cs_dream_fall_asleep, () => {
        commitEnterNode(DREAM_START_NODE_ID, true);
        showChapterTitleCard('INTERLÚDIO', 'O Lugar Onde Ninguém Está', 'Sonho · Final da Parte 3');
      });
    });
  });

  const startFreshAct4 = (gender: Gender) => {
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearChapterTitleCard();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    clearSeenPhoneMsgIds();
    lastDreamDissolveNode = null;
    gameState = {
      ...createAct3State(gender),
      chapter: 4,
      day: 28,
      currentNodeId: ACT4_START_NODE_ID,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT4_START_NODE_ID, true);
    showChapterTitleCard('ATO I · CAPÍTULO 04', 'O Eco no Vidro', 'Sábado · Pós-Sonho');
  };

  uiLayerEl.querySelectorAll('[data-start-act4]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startFreshAct4(selectedGender);
    });
  });

  const startFreshAct5 = (gender: Gender) => {
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearChapterTitleCard();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    clearSeenPhoneMsgIds();
    lastDreamDissolveNode = null;
    gameState = {
      ...createAct3State(gender),
      chapter: 5,
      day: 29,
      currentNodeId: ACT5_START_NODE_ID,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT5_START_NODE_ID, true);
    showChapterTitleCard('ATO I · CAPÍTULO 05', 'O Prego no Gesso', 'Semana 5 · Fim do Ato I');
  };

  uiLayerEl.querySelectorAll('[data-start-act5]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startFreshAct5(selectedGender);
    });
  });

  // Continue from End-of-Act-4 Reflection directly into Act 5 preserving all state
  uiLayerEl.querySelector('[data-continue-act5]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    gameState = {
      ...gameState,
      chapter: 5,
      day: Math.max(29, gameState.day),
    };
    activeModal = 'none';
    lastSyncedScreen = 'game';
    enterNode(ACT5_START_NODE_ID, false);
    showChapterTitleCard('ATO I · CAPÍTULO 05', 'O Prego no Gesso', 'Semana 5 · Fim do Ato I');
  });

  uiLayerEl.querySelector('[data-restart-act5]')?.addEventListener('click', () => {
    if (!gameState) {
      startFreshAct5(selectedGender);
      return;
    }
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();

    const preservedFlags: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(gameState.flags)) {
      if (
        key.startsWith('a5_') ||
        key.startsWith('__seq_a5_') ||
        key.startsWith('__visited_a5_') ||
        key === 'inspected_relogio_cap5' ||
        key === 'inspected_armario_cap5'
      ) {
        continue;
      }
      preservedFlags[key] = value;
    }

    const preservedHotspots = { ...gameState.inspectedHotspots };
    delete preservedHotspots.relogio_cap5;
    delete preservedHotspots.armario_cap5;

    gameState = {
      ...gameState,
      chapter: 5,
      day: Math.max(29, gameState.day),
      flags: preservedFlags,
      inspectedHotspots: preservedHotspots,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT5_START_NODE_ID, false);
    showChapterTitleCard('ATO I · CAPÍTULO 05', 'O Prego no Gesso', 'Semana 5 · Fim do Ato I');
  });

  // Continue from End-of-Act-3 Reflection directly into Act 4 preserving all state
  uiLayerEl.querySelector('[data-continue-act4]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    gameState = {
      ...gameState,
      chapter: 4,
      day: Math.max(28, gameState.day),
    };
    activeModal = 'none';
    lastSyncedScreen = 'game';
    enterNode(ACT4_START_NODE_ID, false);
    showChapterTitleCard('ATO I · CAPÍTULO 04', 'O Eco no Vidro', 'Sábado · Pós-Sonho');
  });

  // Continue from End-of-Act-2 Reflection directly into Act 3 preserving all Act 1 & Act 2 state
  uiLayerEl.querySelector('[data-continue-act3]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    gameState = {
      ...gameState,
      chapter: 3,
      day: 22,
    };
    activeModal = 'none';
    lastSyncedScreen = 'game';
    enterNode(ACT3_START_NODE_ID, false);
    showChapterTitleCard(
      'ATO I · CAPÍTULO 03',
      'O Peso do Silêncio',
      'Dias 22–28 · Corredores & Riverside Park',
    );
  });

  uiLayerEl.querySelector('[data-restart-act3]')?.addEventListener('click', () => {
    if (!gameState) {
      startFreshAct3(selectedGender);
      return;
    }
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();

    const preservedFlags: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(gameState.flags)) {
      if (
        key.startsWith('a3_') ||
        key.startsWith('__seq_a3_') ||
        key.startsWith('noah_') ||
        key.startsWith('lucas_') ||
        key.startsWith('chloe_') ||
        key.startsWith('father_') ||
        key === 'pai_conversa_honesta' ||
        key === 'pai_disse_tudo_bem' ||
        key === 'park_abriu_lucas' ||
        key === 'park_fechou' ||
        key.startsWith('mg_msg_') ||
        key.startsWith('mg_painel_') ||
        key.startsWith('mg_rio_') ||
        key === 'inspected_agua_rio' ||
        key === 'inspected_banco_iniciais' ||
        key === 'inspected_ponte_pedra' ||
        key === 'inspected_vitrine_sonho' ||
        key === 'inspected_poste_sonho' ||
        key === 'inspected_relogio_parado'
      ) {
        continue;
      }
      preservedFlags[key] = value;
    }

    const preservedHotspots = { ...gameState.inspectedHotspots };
    delete preservedHotspots.agua_rio;
    delete preservedHotspots.banco_iniciais;
    delete preservedHotspots.ponte_pedra;
    delete preservedHotspots.vitrine_sonho;
    delete preservedHotspots.poste_sonho;
    delete preservedHotspots.relogio_parado;

    gameState = {
      ...gameState,
      chapter: 3,
      day: 22,
      flags: preservedFlags,
      inspectedHotspots: preservedHotspots,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT3_START_NODE_ID, false);
    showChapterTitleCard(
      'ATO I · CAPÍTULO 03',
      'O Peso do Silêncio',
      'Dias 22–28 · Corredores & Riverside Park',
    );
  });

  uiLayerEl.querySelector('[data-restart-act2]')?.addEventListener('click', () => {
    if (!gameState) {
      startFreshAct2(selectedGender);
      return;
    }
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();

    const preservedFlags: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(gameState.flags)) {
      if (
        key.startsWith('a2_') ||
        key.startsWith('__seq_a2_') ||
        key.startsWith('ethan_') ||
        key.startsWith('maya_') ||
        key === 'mg_caderno_cafe' ||
        key === 'inspected_mural_cafe' ||
        key === 'inspected_vitrine_chuva'
      ) {
        continue;
      }
      preservedFlags[key] = value;
    }

    const preservedHotspots = { ...gameState.inspectedHotspots };
    delete preservedHotspots.mural_cafe;
    delete preservedHotspots.vitrine_chuva;

    gameState = {
      ...gameState,
      chapter: 2,
      day: 9,
      flags: preservedFlags,
      inspectedHotspots: preservedHotspots,
    };
    markSequencePlayed('__seq_cs_a2_week2_morning');
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    playCutscene(CUTSCENES.cs_a2_week2_morning, () => {
      commitEnterNode(ACT2_START_NODE_ID, false);
      showChapterTitleCard('ATO I · CAPÍTULO 02', 'Segunda Semana', 'Dias 9–12 · Rotina & High Street');
    });
  });

  // Continue from End-of-Act-1 Reflection directly into Act 2 preserving all Act 1 state
  uiLayerEl.querySelector('[data-continue-act2]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    gameState = {
      ...gameState,
      chapter: 2,
      day: 9,
    };
    markSequencePlayed('__seq_cs_a2_week2_morning');
    activeModal = 'none';
    lastSyncedScreen = 'game';
    playCutscene(CUTSCENES.cs_a2_week2_morning, () => {
      commitEnterNode(ACT2_START_NODE_ID, false);
      showChapterTitleCard('ATO I · CAPÍTULO 02', 'Segunda Semana', 'Dias 9–12 · Rotina & High Street');
    });
  });

  uiLayerEl.querySelector('[data-restart-act1]')?.addEventListener('click', () => {
    startFreshAct1(gameState?.gender ?? selectedGender);
  });
}

function render(): void {
  if (!uiLayerEl) return;
  renderGeneration += 1;
  const currentGen = renderGeneration;

  if (screen === 'intro') {
    uiLayerEl.innerHTML = renderIntroScreen();
    bindEvents();
    startIntroSequence();
    syncPhoneWidget();
    return;
  }

  uiLayerEl.innerHTML = screen === 'title' ? renderTitleScreen() : renderGameStage();
  bindEvents();

  if (screen === 'game' && gameState) {
    const node = getNode(gameState.currentNodeId);
    void hydratePortraitCard(node, gameState.gender, currentGen);
  }

  if (activeModal === 'gallery') {
    void hydrateGalleryImages(currentGen);
  }

  syncPhoneWidget();
}

// Wire World2D callbacks
world2d.onInteract((interactId: string) => {
  handleWorldInteract(interactId);
});

world2d.onHudUpdate((prompts: ProjectedInteractable[]) => {
  renderWorldPrompts(prompts);
});

world2d.onStep((surface) => {
  audio.playFootstep(surface);
});

// Browser autoplay-safe audio unlock on first user gesture
const handleFirstGestureUnlock = () => {
  audio.unlock();
};
window.addEventListener('touchstart', handleFirstGestureUnlock, { once: true, passive: true });
window.addEventListener('pointerdown', handleFirstGestureUnlock, { passive: true });
window.addEventListener('keydown', handleFirstGestureUnlock, { passive: true });

// Subtle UI hover SFX via delegation
let lastHoveredButton: Element | null = null;
const handleDelegatedHover = (e: PointerEvent) => {
  const target = (e.target as Element | null)?.closest(
    'button.choice-card, button.tool-btn, button.btn-primary, button.btn-secondary, button.world-prompt, button.btn-continue-story, button.title-menu-item, button.gallery-tab, button.settings-seg-btn, button.settings-toggle-btn',
  );
  if (!target) {
    lastHoveredButton = null;
    return;
  }
  if (target !== lastHoveredButton) {
    lastHoveredButton = target;
    audio.playUiHover();
  }
};
uiLayerEl.addEventListener('pointerover', handleDelegatedHover);
promptsLayerEl.addEventListener('pointerover', handleDelegatedHover);

// Close audio mixer popover when clicking outside
document.addEventListener('pointerdown', (e) => {
  if (!audioMixerOpen) return;
  const target = e.target as Element | null;
  if (target?.closest('[data-audio-control], [data-open-audio-panel]')) return;
  audioMixerOpen = false;
  renderStageOnlyPreserveText();
});

// Global keyboard shortcuts (Space/Enter advance, 1-4 choices, E interact, Esc closes modals)
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented) return;
  if (screen === 'intro') {
    if (e.key !== 'Shift' && e.key !== 'Control' && e.key !== 'Alt' && e.key !== 'Meta') {
      e.preventDefault();
      skipIntro();
    }
    return;
  }
  if (activeMiniGameCleanup !== null || activeHotspotCutsceneCleanup !== null) return;

  if (activeCutscene) {
    if (e.key === 'Escape') {
      e.preventDefault();
      audio.unlock();
      audio.playUiClick();
      skipCutscene();
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      audio.unlock();
      audio.playUiClick();
      advanceCutsceneBeat();
      return;
    }
    return;
  }

  if (e.key === 'Escape') {
    if (audioMixerOpen) {
      e.preventDefault();
      audioMixerOpen = false;
      renderStageOnlyPreserveText();
      return;
    }
    if (phoneWidget.handleEscape()) {
      e.preventDefault();
      return;
    }
    if (activeModal !== 'none') {
      e.preventDefault();
      activeModal = 'none';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
      return;
    }
    if (activeHotspotNote) {
      e.preventDefault();
      activeHotspotNote = null;
      renderStageOnlyPreserveText();
      return;
    }
  }

  if (screen !== 'game' || activeModal !== 'none' || !gameState) return;

  if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    e.preventDefault();
    audio.unlock();
    audio.playUiClick();
    phoneWidget.toggle();
    return;
  }

  if (e.key === 'e' || e.key === 'E') {
    const inRangePrompt = latestPrompts.find((p) => p.inRange);
    if (inRangePrompt) {
      e.preventDefault();
      handleWorldInteract(inRangePrompt.id);
    }
    return;
  }

  if (e.key === ' ' || e.key === 'Enter') {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'BUTTON') {
      return;
    }
    if (isTyping) {
      e.preventDefault();
      finishTypewriterImmediately();
      return;
    }
    if (e.key === 'Enter' && activeHotspotNote) {
      e.preventDefault();
      activeHotspotNote = null;
      renderStageOnlyPreserveText();
      return;
    }
    if (isExplorationNode(gameState.currentNodeId) && e.key === ' ') {
      return;
    }
    e.preventDefault();
    handleAdvance();
    return;
  }

  if ((e.key === 'r' || e.key === 'R') && !isTyping) {
    const node = getNode(gameState.currentNodeId);
    const interference = getActiveInterference(node);
    if (interference?.mode === 'breathe') {
      e.preventDefault();
      audio.unlock();
      audio.playUiClick();
      startBreathingChallenge(node, interference);
      return;
    }
  }

  if (['1', '2', '3', '4'].includes(e.key) && !isTyping) {
    const idx = Number(e.key) - 1;
    const node = getNode(gameState.currentNodeId);
    const choices = getVisibleChoices(node, gameState);
    const chosen = choices[idx];
    if (chosen) {
      e.preventDefault();
      attemptChoiceSelection(chosen);
    }
  }
});

// Block native browser long-press context menu and accidental text selection on touch
window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});
window.addEventListener('selectstart', (e) => {
  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  e.preventDefault();
});

const handleFullscreenChange = (): void => {
  if (screen === 'intro') return;
  if (screen === 'game') {
    renderStageOnlyPreserveText();
  } else {
    render();
  }
};
document.addEventListener('fullscreenchange', handleFullscreenChange);
document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

// Cleanup on hot reload / unload
window.addEventListener('beforeunload', () => {
  clearIntroTimers();
  clearCutsceneTimers();
  clearChapterTitleCard();
  clearAutosaveIndicator();
  cleanupMiniGame();
  clearActivityToast();
  world2d.dispose();
  audio.dispose();
});

// Initialize live 2D living room behind Title Screen
applyGameSettingsLive();
syncWorldToCurrentState();
render();
