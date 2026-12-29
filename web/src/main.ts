import './styles.css';
import {
  AudioEngine,
  playEmotionalCatharsis,
  playHeartbreakChord,
  playJealousyTension,
  type AudioBusName,
  type SceneAtmosphere,
} from './audio';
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
import { ACT6_NODES, ACT6_START_NODE_ID } from './story/act6';
import { ACT7_NODES, ACT7_START_NODE_ID } from './story/act7';
import { ACT8_NODES, CAP8_START_NODE_ID } from './story/act8';
import {
  ACT9_10_NODES,
  CAP9_START_NODE_ID,
  CAP10_START_NODE_ID,
  resolveSecondaryPartner,
} from './story/act9_10';
import {
  ACT11_13_NODES,
  CAP11_START_NODE_ID,
  CAP12_START_NODE_ID,
  CAP13_START_NODE_ID,
} from './story/act11_13';
import {
  ACT14_15_NODES,
  CAP14_START_NODE_ID,
  CAP15_START_NODE_ID,
} from './story/act14_15';
import {
  ACT16_18_NODES,
  CAP16_START_NODE_ID,
  CAP17_START_NODE_ID,
  CAP18_START_NODE_ID,
} from './story/act16_18';
import {
  ACT19_20_NODES,
  CAP19_START_NODE_ID,
  CAP20_START_NODE_ID,
} from './story/act19_20';
import {
  ACT21_23_NODES,
  CAP21_START_NODE_ID,
  CAP22_START_NODE_ID,
  CAP23_START_NODE_ID,
} from './story/act21_23';
import {
  ACT24_25_NODES,
  CAP24_START_NODE_ID,
  CAP25_START_NODE_ID,
} from './story/act24_25';
import type {
  AuraInterferenceConfig,
  CharacterId,
  ChoiceOption,
  EndingId,
  GameState,
  Gender,
  HotspotItem,
  RomancePartnerId,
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
  importSaveJson,
  loadFromSlot,
  saveToSlot,
  setValidNodeIds,
} from './state';
import {
  ACHIEVEMENTS,
  loadUnlockedAchievements,
  unlockAchievement,
  type AchievementId,
} from './achievements';
import { hapticPulse } from './gameFeel';
import { startGamepadBridge } from './gamepad';
import {
  createActionRateLimiter,
  gameStateGuard,
  initRuntimeSecurity,
  isTrustedInput,
  readSecureStorage,
  removeSecureStorage,
  safeEscapeHtml,
  secureNow,
  writeSecureStorage,
} from './security';
import { loadPortraitDataUrl, resolveFirstValidArt } from './artProcessor';
import {
  EVOLVING_CHARACTERS,
  getCharacterEra,
  getEraLabel,
  resolveCharacterSprite,
} from './characterEvolution';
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
type GalleryTab = 'backdrop' | 'portrait' | 'pixel' | 'achievements' | 'jukebox';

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
  leo: () => ['./art/pixel_leo.png'],
  clara: () => ['./art/pixel_clara.png'],
  arthur: () => ['./art/pixel_arthur.png'],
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
  leo: () => ['./art/pixel_leo.png'],
  clara: () => ['./art/pixel_clara.png'],
  arthur: () => ['./art/pixel_arthur.png'],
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
  leo: () => 'Leo',
  clara: () => 'Profa. Clara',
  arthur: () => 'Arthur',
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
  mural_cap6: { x: -1.45, y: 2.05, z: -2.0 },
  janela_corredor_cap6: { x: 0.65, y: 2.1, z: -2.0 },
  exit_a6_paranoia: { x: 2.15, y: 1.85, z: -0.25 },
  banco_cap7: { x: -3.1, y: 1.25, z: -0.8 },
  agua_cap7: { x: -1.35, y: 1.2, z: -1.0 },
  exit_a7_partner: { x: -0.45, y: 1.65, z: -0.3 },
  // Cap 8
  botas_molhadas: { x: -2.6, y: 1.15, z: -0.9 },
  quadro_no_escuro: { x: -1.05, y: 1.65, z: -1.6 },
  caixa_documentos_0402: { x: 1.35, y: 1.2, z: -1.2 },
  exit_a8_living_room: { x: 3.1, y: 1.9, z: -0.3 },
  vitrine_madrugada: { x: -1.4, y: 1.95, z: -2.2 },
  ponto_onibus_vazio: { x: 1.4, y: 1.65, z: -1.4 },
  exit_a8_street_rain: { x: 3.4, y: 1.85, z: -0.25 },
  armario_aberto_cap8: { x: -1.6, y: 1.9, z: -1.8 },
  mural_limpo_cap8: { x: 0.7, y: 2.05, z: -2.0 },
  exit_a8_chloe_noah: { x: 2.6, y: 1.85, z: -0.25 },
  // Caps 16-25 hotspots
  portao_a16: { x: -1.8, y: 1.75, z: -1.8 },
  poca_a16: { x: 1.4, y: 1.1, z: -0.9 },
  relogio_a16: { x: -1.2, y: 2.25, z: -2.0 },
  armario_a16: { x: 1.5, y: 1.85, z: -1.7 },
  caixa_lacrada_a17: { x: -2.1, y: 1.2, z: -1.2 },
  quadro_a17: { x: 1.2, y: 1.65, z: -1.6 },
  xicara_a18: { x: -1.1, y: 1.2, z: -0.7 },
  vidro_cafe_a18: { x: 1.4, y: 1.95, z: -2.2 },
  ponte_pedra_c19: { x: -1.5, y: 1.7, z: -1.4 },
  agua_escura_c19: { x: 1.3, y: 1.2, z: -1.0 },
  vitrine_sonho_c20: { x: -1.5, y: 1.95, z: -2.2 },
  relogio_rua_c20: { x: 1.3, y: 2.2, z: -1.8 },
  celular_cap21: { x: 1.8, y: 1.55, z: -1.1 },
  espelho_cap21: { x: -1.4, y: 2.05, z: -1.6 },
  caderno_cap21: { x: 0.2, y: 1.4, z: -1.2 },
  armario_half_term: { x: -1.5, y: 1.85, z: -1.7 },
  quadro_avisos_cap22: { x: 1.3, y: 2.05, z: -2.0 },
  caixas_abertas_cap23: { x: -2.4, y: 1.15, z: -1.3 },
  mesa_jantar_cap23: { x: 1.1, y: 1.2, z: -0.8 },
  quadro_parede_cap23: { x: -0.8, y: 1.7, z: -1.6 },
  janela_manha_cap25: { x: -1.7, y: 2.15, z: -2.1 },
  caderno_escrivaninha_cap25: { x: 1.1, y: 1.55, z: -1.1 },
  macaneta_quarto_cap25: { x: 2.7, y: 1.75, z: -0.7 },
  // Caps 16-23 exploration exits
  exit_a16_courtyard: { x: 3.1, y: 1.85, z: -0.25 },
  exit_a16_corridor: { x: 3.0, y: 1.85, z: -0.25 },
  exit_a17_box: { x: 2.8, y: 1.75, z: -0.3 },
  exit_a18_booth: { x: 2.65, y: 1.85, z: -0.25 },
  exit_a19_bridge: { x: 2.8, y: 1.75, z: -0.3 },
  exit_a20_corridor: { x: 3.2, y: 1.85, z: -0.25 },
  exit_a21_bedroom: { x: 3.0, y: 1.85, z: -0.3 },
  exit_a22_courtyard: { x: 3.0, y: 1.85, z: -0.25 },
  exit_a23_family: { x: 2.0, y: 2.02, z: -0.25 },
  exit_a25_morning: { x: 3.4, y: 1.55, z: -1.2 },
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
  a6_03_corridor_whispers: {
    hotspots: ACT6_NODES.a6_03_corridor_whispers?.hotspots ?? [],
    exitId: 'exit_a6_paranoia',
    exitLabel: 'Aproximar-se da roda no corredor',
    exitKind: 'exit',
    npcs: [],
  },
  a7_03_park_escape: {
    hotspots: ACT7_NODES.a7_03_park_escape?.hotspots ?? [],
    exitId: 'exit_a7_partner',
    exitLabel: 'Sentar perto da ponte',
    exitKind: 'exit',
    npcs: [],
  },
  a8_03_living_room_dark_explore: {
    hotspots: ACT8_NODES.a8_03_living_room_dark_explore?.hotspots ?? [],
    exitId: 'exit_a8_living_room',
    exitLabel: 'Ouvir a escada',
    exitKind: 'exit',
    npcs: [],
  },
  a8_10_midnight_street_explore: {
    hotspots: ACT8_NODES.a8_10_midnight_street_explore?.hotspots ?? [],
    exitId: 'exit_a8_street_rain',
    exitLabel: 'Seguir pela chuva',
    exitKind: 'exit',
    npcs: [],
  },
  a8_18_thursday_college_explore: {
    hotspots: ACT8_NODES.a8_18_thursday_college_explore?.hotspots ?? [],
    exitId: 'exit_a8_chloe_noah',
    exitLabel: 'Falar com Chloe e Noah',
    exitKind: 'exit',
    npcs: [],
  },
  a16_02_courtyard_echo: {
    hotspots: ACT16_18_NODES.a16_02_courtyard_echo?.hotspots ?? [],
    exitId: 'exit_a16_courtyard',
    exitLabel: 'Entrar no corredor',
    exitKind: 'exit',
    npcs: [],
  },
  a16_03_corridor_clock: {
    hotspots: ACT16_18_NODES.a16_03_corridor_clock?.hotspots ?? [],
    exitId: 'exit_a16_corridor',
    exitLabel: 'Seguir até os armários',
    exitKind: 'exit',
    npcs: [],
  },
  a17_01_old_boxes: {
    hotspots: ACT16_18_NODES.a17_01_old_boxes?.hotspots ?? [],
    exitId: 'exit_a17_box',
    exitLabel: 'Aproximar-se da caixa',
    exitKind: 'exit',
    npcs: [],
  },
  a18_04_coffee_booth: {
    hotspots: ACT16_18_NODES.a18_04_coffee_booth?.hotspots ?? [],
    exitId: 'exit_a18_booth',
    exitLabel: 'Tentar responder',
    exitKind: 'exit',
    npcs: [],
  },
  a19_01_river_night: {
    hotspots: ACT19_20_NODES.a19_01_river_night?.hotspots ?? [],
    exitId: 'exit_a19_bridge',
    exitLabel: 'Subir para a ponte',
    exitKind: 'exit',
    npcs: [],
  },
  a20_02_street_threshold: {
    hotspots: ACT19_20_NODES.a20_02_street_threshold?.hotspots ?? [],
    exitId: 'exit_a20_corridor',
    exitLabel: 'Entrar no corredor',
    exitKind: 'exit',
    npcs: [],
  },
  a21_02_bedroom_objects: {
    hotspots: ACT21_23_NODES.a21_02_bedroom_objects?.hotspots ?? [],
    exitId: 'exit_a21_bedroom',
    exitLabel: 'Olhar o espelho',
    exitKind: 'exit',
    npcs: [],
  },
  a22_02_corridor_lockers: {
    hotspots: ACT21_23_NODES.a22_02_corridor_lockers?.hotspots ?? [],
    exitId: 'exit_a22_courtyard',
    exitLabel: 'Encontrar Chloe e Noah',
    exitKind: 'exit',
    npcs: [],
  },
  a23_02_living_room_hotspots: {
    hotspots: ACT21_23_NODES.a23_02_living_room_hotspots?.hotspots ?? [],
    exitId: 'exit_a23_family',
    exitLabel: 'Sentar com a família',
    exitKind: 'exit',
    npcs: [
      { id: 'mother', x: 1.05, z: -0.25, active: false },
      { id: 'father', x: 2.75, z: -0.25, active: false },
    ],
  },
  a25_01_dawn_crossroads: {
    hotspots: ACT24_25_NODES.a25_01_dawn_crossroads?.hotspots ?? [],
    exitId: 'exit_a25_morning',
    exitLabel: 'Seguir para o corredor',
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
  'a6_01_tuesday_noise',
  'a6_04_chloe_noah_misread',
  'a6_07_tuesday_night_steps',
  'a6_08_act6_aura_finale',
  'a7_01_wednesday_dawn',
  'a7_06_night_door',
  'a7_07_act7_aura_finale',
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

// Controle de capítulos liberados (mude para 3 para publicar uma demo pública até a Parte 3)
const DEMO_MAX_CHAPTER = 3;

interface ChapterMetaEntry {
  startNodeId: string;
  title: string;
  actLabel: string;
  period: string;
  synopsis: string;
  day: number;
}

const CHAPTER_META: Record<number, ChapterMetaEntry> = {
  8: {
    startNodeId: CAP8_START_NODE_ID,
    title: 'A Verdade de 04:02',
    actLabel: 'Ato II · O Ruído Sob a Pele',
    period: 'Semana 5 · Quinta, Madrugada',
    synopsis:
      'A porta aberta à meia-noite, o confronto na sala escura, a vigília das 04:02 e a memória exata do trem da mudança.',
    day: 32,
  },
  9: {
    startNodeId: CAP9_START_NODE_ID,
    title: 'O Peso do Ciúme',
    actLabel: 'Ato II · O Ruído Sob a Pele',
    period: 'Semana 5 · Sexta-feira',
    synopsis:
      'Um café reservado no Corner Coffee, mensagens silenciadas e a primeira rachadura de ciúme na High Street.',
    day: 35,
  },
  10: {
    startNodeId: CAP10_START_NODE_ID,
    title: 'Ruído Sob a Pele',
    actLabel: 'Ato II · Clímax do Ato II',
    period: 'Semana 6 · Segunda-feira',
    synopsis:
      'A pressão no corredor do College, o rascunho fantasma no celular e o reflexo que atrasa na janela do quarto.',
    day: 38,
  },
  11: {
    startNodeId: CAP11_START_NODE_ID,
    title: 'A Segunda Chave',
    actLabel: 'Ato III · A Fissura',
    period: 'Inverno · Meses Depois · Sexta, Entardecer',
    synopsis:
      'Abrigo da chuva no Corner Coffee e uma confissão inesperada que testa até onde você protege quem ama.',
    day: 47,
  },
  12: {
    startNodeId: CAP12_START_NODE_ID,
    title: 'Mensagens Apagadas',
    actLabel: 'Ato III · A Fissura',
    period: 'Inverno · Meses Depois · Sábado',
    synopsis:
      'Olhares no pátio de revisão, cadernos com tinta das três da manhã e a cobrança direta perto do portão.',
    day: 48,
  },
  13: {
    startNodeId: CAP13_START_NODE_ID,
    title: 'Espelho Rachado',
    actLabel: 'Ato III · A Fissura',
    period: 'Inverno · Meses Depois · Segunda-feira',
    synopsis:
      'O corredor sem ar entre os armários e uma rachadura nova dividindo o reflexo do quarto antes da meia-noite.',
    day: 50,
  },
  14: {
    startNodeId: CAP14_START_NODE_ID,
    title: 'Tempestade na High Street',
    actLabel: 'Ato III · A Fissura',
    period: 'Inverno · Meses Depois · Sexta-feira',
    synopsis:
      'O acerto sob o temporal na High Street, a casa que parece escutar atrás das paredes e o quadro fora do prumo.',
    day: 54,
  },
  15: {
    startNodeId: CAP15_START_NODE_ID,
    title: 'A Fissura Aberta',
    actLabel: 'Ato III · Clímax do Ato III',
    period: 'Inverno · Meses Depois · Madrugada',
    synopsis:
      'Caixas antigas na sala, o confronto aberto no quarto e a decisão entre pedir ajuda real ou selar as portas.',
    day: 55,
  },
  16: {
    startNodeId: CAP16_START_NODE_ID,
    title: '04:02 de Novo',
    actLabel: 'Ato IV · O Peso da Verdade',
    period: 'Inverno · Meses Depois · Manhã Travada',
    synopsis:
      'Um pátio imóvel sob o relógio parado em 04:02 e falas repetidas como roteiro no corredor do College.',
    day: 56,
  },
  17: {
    startNodeId: CAP17_START_NODE_ID,
    title: 'O Que Ficou no Trem',
    actLabel: 'Ato IV · O Peso da Verdade',
    period: 'Inverno · Meses Depois · Fim de Tarde',
    synopsis:
      'A última caixa lacrada com seu pai e sua irmã, uma fotografia antiga e o luto real pela despedida interrompida.',
    day: 57,
  },
  18: {
    startNodeId: CAP18_START_NODE_ID,
    title: 'Duas Vozes na Mesma Sala',
    actLabel: 'Ato IV · O Peso da Verdade',
    period: 'Inverno · Meses Depois · Manhã no Café',
    synopsis:
      'Quando outra voz tenta responder pela sua boca diante de quem espera você falar de verdade.',
    day: 58,
  },
  19: {
    startNodeId: CAP19_START_NODE_ID,
    title: 'Ponte Sem Margem',
    actLabel: 'Ato IV · O Peso da Verdade',
    period: 'Primavera · 1 Ano Depois · Noite no Rio',
    synopsis:
      'O encontro noturno sobre a ponte de pedra do Riverside Park onde perdão, promessa ou silêncio cobram seu peso.',
    day: 59,
  },
  20: {
    startNodeId: CAP20_START_NODE_ID,
    title: 'O Lugar Onde Ninguém Está',
    actLabel: 'Ato IV · Clímax do Ato IV',
    period: 'Primavera · 1 Ano Depois · Madrugada',
    synopsis:
      'O retorno ao corredor do sonho cara a cara com a silhueta até o relógio finalmente virar para 04:03.',
    day: 60,
  },
  21: {
    startNodeId: CAP21_START_NODE_ID,
    title: 'Manhã de Vidro',
    actLabel: 'Ato V · Depois da Chuva',
    period: 'Primavera · 1 Ano Depois · Sexta, Manhã',
    synopsis:
      'O dia seguinte à travessia do corredor, o espelho em tempo real e a saída para o último dia antes do recesso.',
    day: 61,
  },
  22: {
    startNodeId: CAP22_START_NODE_ID,
    title: 'Última Chuva no College',
    actLabel: 'Ato V · Depois da Chuva',
    period: 'Primavera · 1 Ano Depois · Sexta, Tarde',
    synopsis:
      'Armários esvaziados para o half-term, despedida com Chloe e Noah e a conversa decisiva no portão.',
    day: 62,
  },
  23: {
    startNodeId: CAP23_START_NODE_ID,
    title: 'As Caixas Abertas',
    actLabel: 'Ato V · Depois da Chuva',
    period: 'Primavera · 1 Ano Depois · Noite em Casa',
    synopsis:
      'A sala finalmente desempacotada em família e o gesto de endireitar — ou deixar torto — o quadro na parede.',
    day: 63,
  },
  24: {
    startNodeId: CAP24_START_NODE_ID,
    title: 'Entre Linhas',
    actLabel: 'Ato V · O Confronto Final',
    period: 'Primavera · 1 Ano Depois · Meia-Noite',
    synopsis:
      'O último confronto com a própria voz interior diante de tudo o que você enfrentou ou ocultou em Westbridge.',
    day: 64,
  },
  25: {
    startNodeId: CAP25_START_NODE_ID,
    title: 'Depois da Chuva',
    actLabel: 'Ato V · Epílogo Final',
    period: 'Primavera · 1 Ano Depois · Amanhecer',
    synopsis:
      'A manhã limpa depois da tempestade: seis caminhos possíveis conforme a história que você construiu.',
    day: 65,
  },
};

const ACTIVE_PARTNER_NODES_CAP8_25 = new Set([
  'a8_11a_partner_in_rain',
  'a8_12_partner_sabotaged_choice',
  'a8_13a_anchor_vow',
  'a9_06_street_encounter',
  'a9_07a_warm_reassurance',
  'a9_07b_jealousy_confrontation',
  'a10_04_partner_fallout',
  'a10_05a_fragile_truce',
  'a10_05b_cold_distance',
  'a12_05a_jealousy_ask',
  'a13_03_wires_choke',
  'a13_04a_voice_broken_through',
  'a14_02a_betrayal_discovery',
  'a14_03a_betrayal_confrontation',
  'a14_04a_betrayal_confess',
  'a14_04b_betrayal_breakup',
  'a14_02b_loyal_shelter',
  'a14_03b_loyal_moment',
  'a18_02_corridor_intercept',
  'a18_03a_walk_coffee',
  'a18_03b_pulled_coffee',
  'a18_04_coffee_booth',
  'a18_05_two_voices_hijack',
  'a18_06a_broke_static',
  'a18_06b_ceded_noise',
  'a19_03a_reckoning_meet',
  'a19_04a_reckoning_choice',
  'a19_05a_reckoning_aftermath',
  'a19_03b_loyal_meet',
  'a19_04b_loyal_promise',
  'a19_05b_loyal_aftermath',
  'a22_05_partner_courtyard',
  'a22_06a_partner_held',
  'a22_06b_partner_distance',
  'a22_06c_painful_nod',
  'a25_end_ancora_1',
  'a25_end_ancora_2',
  'a25_end_ancora_3',
  'a25_end_ancora_4',
  'a25_end_cinzas_1',
]);

const SECONDARY_PARTNER_NODES_CAP8_25 = new Set([
  'a9_01_friday_cafe',
  'a9_02_close_booth',
  'a9_03_phone_buzz',
  'a9_04a_transparent_reply',
  'a9_04b_silenced_phone',
  'a9_04c_secret_flirt',
  'a9_05_coffee_exit',
  'a11_01_dusk_temptation',
  'a11_02_coffee_shelter',
  'a11_03_rain_confession',
  'a11_04a_loyal_boundary',
  'a11_04b_secret_kiss',
  'a11_04c_single_start',
  'a11_04d_single_guarded',
  'a12_04_college_courtyard',
]);

const ACT5_PARTNER_NODES = new Set([
  'a5_03_partner_check',
  'a5_04_trust_choice',
  'a5_05a_told_truth',
  'a5_05a2_partner_followup',
  'a5_05a3_walk_together',
  'a5_05a4_promise_text',
  'a5_05b_hid_truth',
]);

const ACT6_PARTNER_NODES = new Set([
  'a6_05_partner_tension',
  'a6_06a_anchor_moment',
  'a6_06b_crack_in_trust',
]);

const ACT7_PARTNER_NODES = new Set([
  'a7_04_partner_crossroads',
  'a7_05a_partner_stays',
  'a7_05b_partner_leaves',
]);

type ExtraAudioMethods = {
  playPsychologicalDread?: (n?: number) => void;
  playMemoryGlitch?: () => void;
  playRomanceWarmth?: () => void;
  playDoorKnock?: () => void;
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
let lastSyncedNodeId: string | null = null;
let selectedGender: Gender = 'fem';
let gameState: GameState | null = null;
let activeModal: ActiveModal = 'none';
let activeGalleryTab: GalleryTab = 'backdrop';
let audioMixerOpen = false;
let gameSettings: GameSettings = loadGameSettings();
let activeHotspotNote: { label: string; text: string } | null = null;
let lastRecordedNodeKey = '';
let activeVoiceForNode = false;
const unlockedSabotagedChoices = new Set<string>();
let sabotagedHoldRaf: number | null = null;

function clearSabotagedHoldTimer(): void {
  if (sabotagedHoldRaf !== null) {
    window.cancelAnimationFrame(sabotagedHoldRaf);
    sabotagedHoldRaf = null;
  }
}

function getSabotagedKey(nodeId: string, choiceId: string): string {
  return `${nodeId}:${choiceId}`;
}

function isSabotagedChoiceUnlocked(nodeId: string, choiceId: string): boolean {
  return unlockedSabotagedChoices.has(getSabotagedKey(nodeId, choiceId));
}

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
  document.documentElement.dataset.highContrast = gameSettings.highContrast ? 'true' : 'false';
  document.documentElement.dataset.dyslexiaFont = gameSettings.dyslexiaFont ? 'true' : 'false';

  if (gameSettings.reducedMotion) {
    stageShellEl?.classList.remove('is-aura-shaking');
  }
}

const SEEN_PHONE_STORAGE_KEY = 'entre_linhas_seen_phone_v1';
const ENDINGS_STORAGE_KEY = 'entre_linhas_endings_v1';
const MAX_CHAPTER_STORAGE_KEY = 'entre_linhas_max_chapter_v1';
const DREAM_UNLOCKED_STORAGE_KEY = 'entre_linhas_dream_unlocked_v1';
const ALL_ENDING_IDS: readonly EndingId[] = Object.freeze([
  'ancora',
  'eco_compartilhado',
  'cinzas_no_bolso',
  'vidro_fechado',
  'corredor_sem_fim',
  'mala_pronta',
]);

const choiceRateLimiter = createActionRateLimiter(55);
let lastTamperToastAt = 0;

function verifyGameStateIntegrity(): boolean {
  if (!gameState) return true;
  if (gameStateGuard.verify(gameState)) return true;
  const restored = gameStateGuard.restoreLastClean();
  if (restored) {
    gameState = restored;
    syncWorldToCurrentState();
    renderStageOnlyPreserveText();
  }
  return false;
}

function loadUnlockedEndings(): EndingId[] {
  try {
    const parsed = readSecureStorage<unknown>(ENDINGS_STORAGE_KEY);
    if (!Array.isArray(parsed)) return [];
    const validSet = new Set<string>(ALL_ENDING_IDS);
    return Array.from(
      new Set(
        parsed.filter((item): item is EndingId => typeof item === 'string' && validSet.has(item)),
      ),
    );
  } catch {
    return [];
  }
}

function triggerAchievement(id: AchievementId): void {
  const { newlyUnlocked, achievement } = unlockAchievement(id);
  if (!newlyUnlocked) return;
  audio.playMiniGameStepSuccess();
  hapticPulse('unlock', gameSettings.reducedMotion);
  triggerActivityToast(`Conquista: ${achievement.icon} ${achievement.title}`);
}

function recordUnlockedEnding(endingId: EndingId): void {
  if (gameState && !verifyGameStateIntegrity()) return;
  const unlocked = loadUnlockedEndings();
  if (!unlocked.includes(endingId)) {
    unlocked.push(endingId);
    writeSecureStorage(ENDINGS_STORAGE_KEY, unlocked);
  }
  triggerAchievement('first_ending');
  if (unlocked.length >= ALL_ENDING_IDS.length) {
    triggerAchievement('all_endings');
  }
}

function loadHighestChapter(): number {
  let stored = 1;
  try {
    const parsed = readSecureStorage<unknown>(MAX_CHAPTER_STORAGE_KEY);
    if (typeof parsed === 'number' && Number.isFinite(parsed) && parsed >= 1) {
      stored = Math.min(DEMO_MAX_CHAPTER, Math.floor(parsed));
    }
  } catch {
    // Ignore storage read errors
  }
  return Math.min(DEMO_MAX_CHAPTER, Math.max(1, stored, gameState?.chapter ?? 1));
}

function recordHighestChapter(chapter: number): void {
  const normalized = Math.max(1, Math.min(DEMO_MAX_CHAPTER, Math.floor(chapter)));
  const currentMax = loadHighestChapter();
  const nextMax = Math.max(currentMax, normalized);
  writeSecureStorage(MAX_CHAPTER_STORAGE_KEY, nextMax);
}

function isChapterUnlocked(chapter: number): boolean {
  return chapter <= DEMO_MAX_CHAPTER && (chapter <= 1 || chapter <= loadHighestChapter());
}

function isDreamUnlocked(): boolean {
  if (loadHighestChapter() >= 4) return true;
  return (
    readSecureStorage<boolean>(DREAM_UNLOCKED_STORAGE_KEY, { suppressTamperReport: true }) ===
    true
  );
}

function recordDreamUnlocked(): void {
  writeSecureStorage(DREAM_UNLOCKED_STORAGE_KEY, true);
}

function loadSeenPhoneMsgIds(): Set<string> {
  try {
    const parsed = readSecureStorage<unknown>(SEEN_PHONE_STORAGE_KEY);
    if (Array.isArray(parsed)) {
      return new Set<string>(
        parsed.filter((item): item is string => typeof item === 'string').slice(0, 1000),
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set<string>();
}

function saveSeenPhoneMsgIds(): void {
  writeSecureStorage(SEEN_PHONE_STORAGE_KEY, Array.from(seenPhoneMsgIds).slice(0, 1000));
}

function clearSeenPhoneMsgIds(): void {
  seenPhoneMsgIds.clear();
  removeSecureStorage(SEEN_PHONE_STORAGE_KEY);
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
  gameStateGuard.seal(state);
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
  if (background.includes('living_room_night')) return 'living_room_night';
  if (background.includes('living_room_settled')) return 'living_room_settled';
  if (background.includes('bedroom_night')) return 'bedroom_night';
  if (background.includes('corner_coffee_mourning')) return 'corner_coffee_mourning';
  if (background.includes('corner_coffee_interior')) return 'corner_coffee_interior';
  if (background.includes('train_station_0402')) return 'train_station_0402';
  if (background.includes('old_city_street')) return 'old_city_street';
  if (background.includes('library_westbridge')) return 'library_westbridge';
  if (background.includes('kitchen_grief_night')) return 'kitchen_grief_night';
  if (background.includes('kitchen_home')) return 'kitchen_home';
  if (background.includes('art_studio_maya')) return 'art_studio_maya';
  if (background.includes('rooftop_overlook')) return 'rooftop_overlook';
  if (background.includes('bg_bedroom.png') || background.includes('bedroom')) return 'bedroom';
  if (background.includes('bg_college_corridor.png') || background.includes('college_corridor')) {
    return 'college_corridor';
  }
  if (background.includes('riverside_park_dusk')) return 'riverside_park_dusk';
  if (background.includes('bg_riverside_park.png') || background.includes('riverside_park')) {
    return 'riverside_park';
  }
  if (background.includes('westbridge_street_night')) return 'westbridge_street_night';
  if (background.includes('westbridge_street')) return 'westbridge_street';
  if (background.includes('college')) return 'college';
  return 'living_room';
}

const ALL_NODES: Record<string, StoryNode> = {
  ...ACT1_NODES,
  ...ACT2_NODES,
  ...ACT3_NODES,
  ...ACT4_NODES,
  ...ACT5_NODES,
  ...ACT6_NODES,
  ...ACT7_NODES,
  ...ACT8_NODES,
  ...ACT9_10_NODES,
  ...ACT11_13_NODES,
  ...ACT14_15_NODES,
  ...ACT16_18_NODES,
  ...ACT19_20_NODES,
  ...ACT21_23_NODES,
  ...ACT24_25_NODES,
};

setValidNodeIds(new Set(Object.keys(ALL_NODES)));

initRuntimeSecurity({
  onTamper: (event) => {
    const now = secureNow();
    if (now - lastTamperToastAt < 3500) return;
    lastTamperToastAt = now;
    if (event.reason === 'storage_tamper') {
      triggerAuraToast('Registro alterado detectado e descartado por segurança.');
    } else if (event.reason === 'memory_tamper') {
      triggerAuraToast('Alteração de estado em memória bloqueada.');
    } else if (event.reason === 'speedhack_detected' || event.reason === 'clock_hook') {
      triggerAuraToast('Anomalia de relógio detectada. Cronômetro protegido.');
    }
  },
});

function getNode(nodeId: string): StoryNode {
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
    id === 'chloe' ||
    id === 'leo' ||
    id === 'clara' ||
    id === 'arthur'
  );
}

function escapeHtml(value: string): string {
  return safeEscapeHtml(value);
}

let autoPlayEnabled = false;
let autoPlayTimer: number | null = null;

function clearAutoPlayTimer(): void {
  if (autoPlayTimer !== null) {
    window.clearTimeout(autoPlayTimer);
    autoPlayTimer = null;
  }
}

function scheduleAutoPlayIfEligible(): void {
  clearAutoPlayTimer();
  if (!autoPlayEnabled || screen !== 'game' || activeModal !== 'none' || !gameState) return;
  if (isTyping || activeCutscene || activeMiniGameCleanup || activeHotspotCutsceneCleanup) return;
  const node = getNode(gameState.currentNodeId);
  const choices = getVisibleChoices(node, gameState);
  if (choices.length > 0 || isExplorationNode(gameState.currentNodeId)) return;

  const readWaitMs = Math.max(1800, Math.min(5500, 1400 + fullDialogueText.length * 22));
  autoPlayTimer = window.setTimeout(() => {
    autoPlayTimer = null;
    if (autoPlayEnabled && screen === 'game' && activeModal === 'none' && !isTyping) {
      handleAdvance();
    }
  }, readWaitMs);
}

function toggleAutoPlay(): void {
  autoPlayEnabled = !autoPlayEnabled;
  if (!autoPlayEnabled) {
    clearAutoPlayTimer();
  } else {
    scheduleAutoPlayIfEligible();
  }
  renderStageOnlyPreserveText();
}

function stopTypewriter(): void {
  if (typewriterTimer !== null) {
    window.clearTimeout(typewriterTimer);
    typewriterTimer = null;
  }
  clearAutoPlayTimer();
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
  scheduleAutoPlayIfEligible();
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
  if (!isTyping) {
    scheduleAutoPlayIfEligible();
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
    if (ACTIVE_PARTNER_NODES_CAP8_25.has(node.id) && gameState) {
      const partner: RomancePartnerId =
        gameState.romance?.activePartner ??
        gameState.romance?.brokenWith ??
        resolveAct4Partner(gameState);
      if (!exploreConfig.npcs.some((n) => n.id === partner)) {
        return [...exploreConfig.npcs, { id: partner, x: 1.65, z: -0.25, active: true }];
      }
    }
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
    if (
      node.id === 'a1_14b_family_dinner' ||
      node.id === 'a6_02_parents_hush' ||
      node.id === 'a6_02a_parents_honest' ||
      node.id === 'a6_02b_parents_quiet' ||
      node.id === 'a7_05d_quiet_dinner' ||
      node.id === 'a7_05e_dinner_soft' ||
      node.id === 'a7_05f_dinner_retreat'
    ) {
      if (id === 'mother') return -1.85;
      if (id === 'father') return 1.95;
    }
    if (
      node.id === 'a6_04_chloe_noah_misread' ||
      node.id === 'a6_04a_chloe_shocked' ||
      node.id === 'a6_04b_reality_check' ||
      node.id === 'a7_02d_college_hall' ||
      node.id === 'a7_02e_summary_proof' ||
      node.id === 'a7_02f_summary_mask'
    ) {
      if (id === 'chloe') return -1.85;
      if (id === 'noah') return 1.85;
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

  if (
    gameState &&
    (ACT4_PARTNER_NODES.has(node.id) ||
      ACT5_PARTNER_NODES.has(node.id) ||
      ACT6_PARTNER_NODES.has(node.id) ||
      ACT7_PARTNER_NODES.has(node.id))
  ) {
    const partner = resolveAct4Partner(gameState);
    const isAct5Or6Partner =
      ACT5_PARTNER_NODES.has(node.id) || ACT6_PARTNER_NODES.has(node.id);
    const isAct7Partner = ACT7_PARTNER_NODES.has(node.id);
    const isLucasParkDate =
      !isAct5Or6Partner &&
      !isAct7Partner &&
      partner === 'lucas' &&
      (node.id === 'a4_05b_date_scene' ||
        node.id === 'a4_05c_confession_choice' ||
        node.id === 'a4_05d_dating_accepted' ||
        node.id === 'a4_05e_stay_close' ||
        node.background === 'bg_riverside_park.png');
    const partnerX = isAct7Partner ? -0.45 : isAct5Or6Partner ? 1.65 : isLucasParkDate ? -0.45 : 2.1;
    const existingIdx = specs.findIndex((s) => s.id === partner);
    if (existingIdx >= 0) {
      specs[existingIdx] = { id: partner, x: partnerX, z: -0.25, active: true };
    } else {
      specs.push({ id: partner, x: partnerX, z: -0.25, active: true });
    }
  } else if (gameState) {
    const activePartner: RomancePartnerId =
      gameState.romance?.activePartner ??
      gameState.romance?.brokenWith ??
      resolveAct4Partner(gameState);
    const hasMidnightCap8Partner = Boolean(
      gameState.flags.romance_namorando || gameState.flags.a7_abriu_parque,
    );
    const isCap8RainPartner =
      hasMidnightCap8Partner &&
      (node.id === 'a8_11a_partner_in_rain' ||
        node.id === 'a8_12_partner_sabotaged_choice' ||
        node.id === 'a8_13a_anchor_vow' ||
        (node.id === 'a8_13b_rain_distance' && Boolean(gameState.flags.a8_afastou_chuva)));
    const isCap12DatingSupport =
      node.id === 'a12_05b_loyal_support' &&
      Boolean(gameState.flags.romance_namorando || gameState.romance?.activePartner);
    const isCap19BridgePartner =
      node.id === 'a19_02_bridge_threshold' &&
      Boolean(
        (gameState.flags.romance_namorando || gameState.romance?.activePartner) &&
          !gameState.flags.romance_terminou,
      );

    // Replace placeholder 'olivia' speaker/npc on a8..a25 partner nodes (never on Olivia's dedicated backstory node!)
    for (let i = 0; i < specs.length; i++) {
      if (
        specs[i].id === 'olivia' &&
        node.id !== 'a10_03c2_library_olivia_past' &&
        (node.id.startsWith('a8_') ||
          node.id.startsWith('a9_') ||
          /^a(1\d|2[0-5])_/.test(node.id))
      ) {
        specs[i] = { ...specs[i], id: activePartner };
      }
    }

    if (SECONDARY_PARTNER_NODES_CAP8_25.has(node.id)) {
      const secondary = resolveSecondaryPartner(gameState);
      if (!specs.some((s) => s.id === secondary)) {
        const secX = node.background.includes('corner_coffee') ? 1.55 : 1.75;
        specs.push({ id: secondary, x: secX, z: -0.25, active: true });
      }
    } else if (
      isCap8RainPartner ||
      isCap12DatingSupport ||
      isCap19BridgePartner ||
      (ACTIVE_PARTNER_NODES_CAP8_25.has(node.id) &&
        node.id !== 'a8_11a_partner_in_rain' &&
        node.id !== 'a8_12_partner_sabotaged_choice' &&
        node.id !== 'a8_13a_anchor_vow')
    ) {
      if (!specs.some((s) => s.id === activePartner)) {
        const isRiver = node.background.includes('riverside_park');
        const hasChloe = specs.some((s) => s.id === 'chloe');
        const partnerX = hasChloe ? -1.85 : isRiver ? -0.45 : 1.65;
        specs.push({ id: activePartner, x: partnerX, z: -0.25, active: true });
      }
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

function setWorldChapter(chapter: number): void {
  (world2d as unknown as { setChapter?: (chapter: number) => void }).setChapter?.(chapter);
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
    setWorldChapter(1);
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
    lastSyncedNodeId = null;
    world2d.setVisibleNpcs([]);
    world2d.setInteractables([]);
    world2d.setMovementEnabled(false);
    renderWorldPrompts([]);
    return;
  }

  const node = getNode(gameState.currentNodeId);
  const prevEnv = world2d.getEnvironment();
  const isAct4DateNode =
    node.id === 'a4_05b_date_scene' ||
    node.id === 'a4_05c_confession_choice' ||
    node.id === 'a4_05d_dating_accepted' ||
    node.id === 'a4_05e_stay_close';
  const act4Partner = isAct4DateNode ? resolveAct4Partner(gameState) : null;
  const env: WorldEnvironment = node.id.startsWith('a17_grief_')
    ? 'kitchen_grief_night'
    : node.id.startsWith('a20_arthur_')
      ? 'corner_coffee_mourning'
      : isAct4DateNode
        ? act4Partner === 'lucas'
          ? 'riverside_park_dusk'
          : act4Partner === 'maya'
            ? 'corner_coffee_interior'
            : 'westbridge_street'
        : mapBackgroundToEnvironment(node.background);
  const interference = getActiveInterference(node);
  const atmosphere =
    interference?.mode === 'breathe' ? 'subtle-aura' : (node.atmosphere ?? 'warm-morning');
  atmosphereOverlayEl?.setAttribute('data-atmosphere', atmosphere);
  stageShellEl?.classList.toggle(
    'is-aura-shaking',
    !gameSettings.reducedMotion && Boolean(interference) && activeModal === 'none',
  );
  stageShellEl?.classList.toggle(
    'is-psych-dread',
    PSYCH_DREAD_NODES.has(node.id) ||
      node.audioCue === 'dread' ||
      Boolean(node.sabotagedChoice),
  );

  setWorldChapter(gameState.chapter);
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
                        : env === 'westbridge_street' || env === 'westbridge_street_night'
                          ? -2.2
                          : 0;
    world2d.setPlayerPosition(startX, 1);
    lastSyncedScreen = 'game';
  }

  if (
    node.id === 'a1_14b_family_dinner' ||
    node.id === 'a6_02_parents_hush' ||
    node.id === 'a6_02a_parents_honest' ||
    node.id === 'a6_02b_parents_quiet' ||
    node.id === 'a7_05d_quiet_dinner' ||
    node.id === 'a7_05e_dinner_soft' ||
    node.id === 'a7_05f_dinner_retreat'
  ) {
    world2d.setPlayerPosition(-0.15, 1);
  } else if (
    node.id === 'a3_03_group_noah_lucas' ||
    node.id === 'a3_04_noah_conflict' ||
    node.id === 'a3_05_study_session' ||
    node.id === 'a6_04_chloe_noah_misread' ||
    node.id === 'a6_04a_chloe_shocked' ||
    node.id === 'a6_04b_reality_check' ||
    node.id === 'a7_02d_college_hall' ||
    node.id === 'a7_02e_summary_proof' ||
    node.id === 'a7_02f_summary_mask'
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

  if ((!exploreConfig || lastSyncedNodeId !== node.id) && isPlayerShown && npcSpecs.length > 0) {
    let px = world2d.getPlayerX();
    const minDist = 1.25;
    const maxDist = 2.25;
    const tooClose = npcSpecs.some((npc) => Math.abs(npc.x - px) < minDist);
    if (tooClose) {
      const avgNpcX = npcSpecs.reduce((sum, n) => sum + n.x, 0) / npcSpecs.length;
      const candidateX = env === 'riverside_park_dusk' ? avgNpcX - 1.55 : avgNpcX >= 0 ? avgNpcX - 1.55 : avgNpcX + 1.55;
      const candidateStillClose = npcSpecs.some((npc) => Math.abs(npc.x - candidateX) < minDist);
      const zeroCrowded = npcSpecs.some((npc) => Math.abs(npc.x - 0) < minDist);
      const fallbackX = env === 'riverside_park_dusk' ? -2.2 : zeroCrowded ? -2.4 : 0;
      px = candidateStillClose ? fallbackX : candidateX;
      world2d.setPlayerPosition(px, avgNpcX >= px ? 1 : -1);
    } else if (!exploreConfig && npcSpecs.length === 1) {
      const targetNpc = npcSpecs[0];
      if (Math.abs(targetNpc.x - px) > maxDist) {
        const approachDir = env === 'riverside_park_dusk' ? -1 : targetNpc.x >= -1.0 ? -1 : 1;
        px = targetNpc.x + approachDir * 1.55;
        world2d.setPlayerPosition(px, targetNpc.x >= px ? 1 : -1);
      }
    }
  }
  lastSyncedNodeId = node.id;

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

  const audioCue = (beat as { audioCue?: string }).audioCue;
  if (audioCue) {
    const cueAudio = audio as unknown as {
      playPsychologicalDread?: (n?: number) => void;
      playMemoryGlitch?: () => void;
      playRomanceWarmth?: () => void;
      playDoorKnock?: () => void;
      playCutsceneSwell?: () => void;
    };
    switch (audioCue) {
      case 'dread':
        cueAudio.playPsychologicalDread?.(0.75);
        break;
      case 'glitch':
        cueAudio.playMemoryGlitch?.();
        break;
      case 'warmth':
        cueAudio.playRomanceWarmth?.();
        break;
      case 'knock':
        cueAudio.playDoorKnock?.();
        break;
      case 'swell':
        cueAudio.playCutsceneSwell?.();
        break;
    }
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
        hapticPulse('success', gameSettings.reducedMotion);
        triggerAchievement('steady_hands');
        if (result.perfect) {
          triggerAchievement('flawless_focus');
        }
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
        hapticPulse('success', gameSettings.reducedMotion);
        triggerAchievement('steady_breath');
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
  } else if (node.id === 'a6_02a_parents_honest') {
    nextFlags['__visited_a6_02a_parents_honest'] = true;
  } else if (node.id === 'a6_02b_parents_quiet') {
    nextFlags['__visited_a6_02b_parents_quiet'] = true;
  } else if (node.id === 'a6_04a_chloe_shocked') {
    nextFlags['__visited_a6_04a_chloe_shocked'] = true;
  } else if (node.id === 'a6_04b_reality_check') {
    nextFlags['__visited_a6_04b_reality_check'] = true;
  } else if (node.id === 'a6_06a_anchor_moment') {
    nextFlags['__visited_a6_06a_anchor_moment'] = true;
  } else if (node.id === 'a6_06b_crack_in_trust') {
    nextFlags['__visited_a6_06b_crack_in_trust'] = true;
  } else if (node.id === 'a7_02a_sister_ally') {
    nextFlags['__visited_a7_02a_sister_ally'] = true;
  } else if (node.id === 'a7_02b_sister_hurt') {
    nextFlags['__visited_a7_02b_sister_hurt'] = true;
  } else if (node.id === 'a7_05a_partner_stays') {
    nextFlags['__visited_a7_05a_partner_stays'] = true;
  } else if (node.id === 'a7_05b_partner_leaves') {
    nextFlags['__visited_a7_05b_partner_leaves'] = true;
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
  recordHighestChapter(gameState.chapter);
  if (node.id === DREAM_START_NODE_ID) {
    recordDreamUnlocked();
  }
  if (node.endingId) {
    recordUnlockedEnding(node.endingId);
  }
  setWorldChapter(gameState.chapter);
  autosaveGameState(gameState, `${node.locationLabel} · ${node.timeLabel}`);
  syncWorldToCurrentState();
  applyLiveNpcEntrances(node.id);

  const extraAudio = audio as unknown as ExtraAudioMethods;
  if (node.audioCue) {
    switch (node.audioCue) {
      case 'catharsis':
        playEmotionalCatharsis();
        break;
      case 'jealousy':
        playJealousyTension();
        break;
      case 'heartbreak':
        playHeartbreakChord();
        break;
      case 'dread':
        extraAudio.playPsychologicalDread?.(0.85);
        break;
      case 'glitch':
        extraAudio.playMemoryGlitch?.();
        break;
      case 'warmth':
        extraAudio.playRomanceWarmth?.();
        break;
      case 'knock':
        extraAudio.playDoorKnock?.();
        break;
    }
  } else if (
    node.id === 'a4_01_saturday_notebook' ||
    node.id === 'a5_01_monday_clock' ||
    node.id === 'a6_01_tuesday_noise' ||
    node.id === 'a7_01_wednesday_dawn' ||
    node.id === 'a7_02e_summary_proof'
  ) {
    extraAudio.playMemoryGlitch?.();
  } else if (
    node.id === 'a4_04_romance_moment' ||
    node.id === 'a4_05a_bond_held' ||
    node.id === 'a4_05d_dating_accepted' ||
    node.id === 'a5_05a_told_truth' ||
    node.id === 'a6_06a_anchor_moment' ||
    node.id === 'a7_05a_partner_stays'
  ) {
    extraAudio.playRomanceWarmth?.();
  } else if (node.id === 'a7_06_night_door' || node.id === 'a7_07_act7_aura_finale') {
    extraAudio.playPsychologicalDread?.(0.95);
  } else if (
    node.id === 'a6_07_tuesday_night_steps' ||
    node.id === 'a6_08_act6_aura_finale'
  ) {
    extraAudio.playPsychologicalDread?.(0.92);
  } else if (node.id === 'a5_06_evening_mirror' || node.id === 'a5_07_act1_finale_aura') {
    extraAudio.playPsychologicalDread?.(0.88);
  } else if (
    node.id === 'a3_10_pre_dream_bedroom' ||
    node.id === 'a4_06_evening_frame' ||
    node.id === 'a4_07_ep4_aura_finale' ||
    node.id === 'a6_02a_parents_honest' ||
    node.id === 'a7_02_sister_witness'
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
  gameStateGuard.seal(gameState);
}

interface TransitionCutsceneRule {
  from?: readonly string[];
  to: string;
  flag: string;
  cutsceneId: CutsceneId;
}

const TRANSITION_CUTSCENES: readonly TransitionCutsceneRule[] = [
  // Cap 1
  {
    from: ['a1_05d_living_room_pause'],
    to: 'a1_05e_father_arrival',
    flag: '__seq_a1_05e_father_arrival',
    cutsceneId: 'cs_father_arrival',
  },
  {
    from: ['a1_14_offscreen_home'],
    to: 'a1_14b_family_dinner',
    flag: '__seq_a1_14b_family_dinner',
    cutsceneId: 'cs_family_dinner',
  },
  // Cap 2
  {
    from: ['a2_05_high_street_afternoon'],
    to: 'a2_06_maya_encounter',
    flag: '__seq_a2_06_maya_encounter',
    cutsceneId: 'cs_a2_maya_arrival',
  },
  // Cap 4
  {
    to: 'a4_01_saturday_notebook',
    flag: '__seq_cs_a4_notebook_morning',
    cutsceneId: 'cs_a4_notebook_morning',
  },
  {
    from: ['a4_01b_house_departure'],
    to: 'a4_02_high_street_echo',
    flag: '__seq_a4_02_high_street_echo',
    cutsceneId: 'cs_a4_street_echo',
  },
  {
    from: ['a4_05c_dusk_return'],
    to: 'a4_06_evening_frame',
    flag: '__seq_a4_06_evening_frame',
    cutsceneId: 'cs_a4_crooked_frame',
  },
  // Cap 5
  {
    from: ['a5_01a2_dawn_window'],
    to: 'a5_01b_living_room_nail',
    flag: '__seq_a5_01b_living_room_nail',
    cutsceneId: 'cs_a5_nail_in_wall',
  },
  {
    from: ['a5_01d_father_plaster_silence'],
    to: 'a5_02_corridor_echo',
    flag: '__seq_a5_02_corridor_echo',
    cutsceneId: 'cs_a5_corridor_and_yard',
  },
  {
    from: ['a5_05c_rain_walk_home'],
    to: 'a5_06_evening_mirror',
    flag: '__seq_a5_06_evening_mirror',
    cutsceneId: 'cs_a5_mirror_dread',
  },
  // Cap 6
  {
    from: ['a6_01_tuesday_noise'],
    to: 'a6_02_parents_hush',
    flag: '__seq_a6_02_parents_hush',
    cutsceneId: 'cs_a6_parents_hush',
  },
  {
    from: ['a6_02e_college_gate_pause'],
    to: 'a6_03_corridor_whispers',
    flag: '__seq_a6_03_corridor_whispers',
    cutsceneId: 'cs_a6_corridor_whispers',
  },
  {
    from: ['a6_06e_bedroom_lock_ritual'],
    to: 'a6_07_tuesday_night_steps',
    flag: '__seq_a6_07_tuesday_night_steps',
    cutsceneId: 'cs_a6_locked_door_steps',
  },
  // Cap 7
  {
    from: ['a7_01_wednesday_dawn'],
    to: 'a7_02_sister_witness',
    flag: '__seq_a7_02_sister_witness',
    cutsceneId: 'cs_a7_sister_morning',
  },
  {
    from: ['a7_02e_summary_proof', 'a7_02f_summary_mask'],
    to: 'a7_03_park_escape',
    flag: '__seq_a7_03_park_escape',
    cutsceneId: 'cs_a7_park_dusk_walk',
  },
  {
    from: ['a7_05c_dusk_street'],
    to: 'a7_05d_quiet_dinner',
    flag: '__seq_a7_05d_quiet_dinner',
    cutsceneId: 'cs_a7_dusk_dinner',
  },
  {
    from: ['a7_05e_dinner_soft', 'a7_05f_dinner_retreat'],
    to: 'a7_06_night_door',
    flag: '__seq_a7_06_night_door',
    cutsceneId: 'cs_a7_midnight_knock',
  },
  // Cap 8
  {
    to: 'a8_01_open_the_door',
    flag: '__seq_a8_01_open_the_door',
    cutsceneId: 'cs_a8_midnight_door',
  },
  {
    from: ['a8_10b_street_rain_crossroads'],
    to: 'a8_11a_partner_in_rain',
    flag: '__seq_a8_11a_partner_in_rain',
    cutsceneId: 'cs_a8_rain_reunion',
  },
  // Cap 11
  {
    to: 'a11_01_dusk_temptation',
    flag: '__seq_a11_01_dusk_temptation',
    cutsceneId: 'cs_a11_dusk_temptation',
  },
  // Cap 14
  {
    from: ['a14_01_storm_afternoon'],
    to: 'a14_02a_betrayal_discovery',
    flag: '__seq_a14_02a_betrayal_discovery',
    cutsceneId: 'cs_a14_betrayal_rain',
  },
  // Cap 16
  {
    to: 'a16_01_loop_morning',
    flag: '__seq_a16_01_loop_morning',
    cutsceneId: 'cs_a16_clock_loop',
  },
  // Cap 17
  {
    to: 'a17_grief_call_mother',
    flag: '__seq_cs_a17_grandma_call',
    cutsceneId: 'cs_a17_grandma_call',
  },
  // Cap 20
  {
    to: 'a20_01_return_corridor',
    flag: '__seq_a20_01_return_corridor',
    cutsceneId: 'cs_a20_corridor_return',
  },
  {
    to: 'a20_arthur_closed_door',
    flag: '__seq_cs_a20_arthur_closed_door',
    cutsceneId: 'cs_a20_arthur_closed_door',
  },
  // Cap 24
  {
    to: 'a24_01_final_confrontation',
    flag: '__seq_a24_01_final_confrontation',
    cutsceneId: 'cs_a24_final_confrontation',
  },
  // Cap 25
  {
    to: 'a25_01_dawn_crossroads',
    flag: '__seq_a25_01_dawn_crossroads',
    cutsceneId: 'cs_a25_ending_dawn',
  },
];

function enterNode(
  nodeId: string,
  resetHistoryRecording = false,
  onEntered?: () => void,
): void {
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

  if (
    (nodeId === 'a8_15_alarm_0402_triggers' || nodeId === 'a16_03b_frozen_0402_study') &&
    !gameState.flags[`__seq_${nodeId}`]
  ) {
    markSequencePlayed(`__seq_${nodeId}`);
    playMiniGame('clock_0402', () => {
      lastSyncedScreen = 'game';
      commitEnterNode(nodeId, resetHistoryRecording);
      onEntered?.();
    });
    return;
  }

  if (
    nodeId === 'a12_02_living_room_table' &&
    (gameState.flags['romance_traiu'] || gameState.romance?.betrayed) &&
    !gameState.flags['__seq_a12_02_living_room_table']
  ) {
    markSequencePlayed('__seq_a12_02_living_room_table');
    playMiniGame('delete_messages', () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a12_02_living_room_table', resetHistoryRecording);
      onEntered?.();
    });
    return;
  }

  if (
    nodeId === 'a17_02b_childhood_mug' &&
    !gameState.flags['__seq_a17_02b_childhood_mug']
  ) {
    markSequencePlayed('__seq_a17_02b_childhood_mug');
    playMiniGame('unpack_memories', () => {
      lastSyncedScreen = 'game';
      commitEnterNode('a17_02b_childhood_mug', resetHistoryRecording);
      onEntered?.();
    });
    return;
  }

  if (
    (nodeId === 'a23_05_crooked_frame' || nodeId === 'a23_05_frame_choice') &&
    !gameState.flags[`__seq_${nodeId}`]
  ) {
    markSequencePlayed(`__seq_${nodeId}`);
    playMiniGame('frame_wall', () => {
      lastSyncedScreen = 'game';
      commitEnterNode(nodeId, resetHistoryRecording);
      onEntered?.();
    });
    return;
  }

  const matchedCutscene = TRANSITION_CUTSCENES.find(
    (rule) =>
      rule.to === nodeId &&
      (!rule.from || rule.from.includes(fromNodeId)) &&
      !gameState?.flags[rule.flag],
  );
  if (matchedCutscene) {
    markSequencePlayed(matchedCutscene.flag);
    playCutscene(CUTSCENES[matchedCutscene.cutsceneId], () => {
      lastSyncedScreen = 'game';
      commitEnterNode(nodeId, resetHistoryRecording);
      onEntered?.();
    });
    return;
  }

  commitEnterNode(nodeId, resetHistoryRecording);
  onEntered?.();
}

function handleChoiceSelect(choice: ChoiceOption): void {
  if (!gameState) return;
  audio.playChoiceSelect();
  const node = getNode(gameState.currentNodeId);
  gameState = applyChoiceEffects(gameState, choice, node.sceneId);

  if (choice.id === 'a4_date_accept' && choice.flagToSet === 'romance_namorando' && gameState) {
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
  if (!verifyGameStateIntegrity()) return;
  if (!choiceRateLimiter.allow()) return;
  const node = getNode(gameState.currentNodeId);
  const visible = getVisibleChoices(node, gameState);
  if (!visible.some((c) => c.id === choice.id)) return;
  const isSabotagedTarget = node.sabotagedChoice?.choiceId === choice.id;
  if (isSabotagedTarget) {
    if (!isSabotagedChoiceUnlocked(node.id, choice.id)) {
      (audio as unknown as ExtraAudioMethods).playMemoryGlitch?.();
      triggerAuraToast('Segure o botão para recuperar sua voz antes de escolher.');
      return;
    }
    // Recovering a sabotaged choice already overcame the voice interference on this node
    clearedAuraNodes.add(node.id);
  }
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
  if (!verifyGameStateIntegrity()) return;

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
    node.isEndOfAct5 ||
    node.isEndOfAct6 ||
    node.isEndOfAct7 ||
    typeof node.endOfChapter === 'number' ||
    Boolean(node.endingId)
  ) {
    if (node.isEndOfAct1) recordHighestChapter(2);
    if (node.isEndOfAct2) recordHighestChapter(3);
    if (node.isEndOfAct3) {
      recordDreamUnlocked();
      recordHighestChapter(4);
    }
    if (node.isEndOfAct4) recordHighestChapter(5);
    if (node.isEndOfAct5) recordHighestChapter(6);
    if (node.isEndOfAct6) recordHighestChapter(7);
    if (node.isEndOfAct7) recordHighestChapter(8);
    if (typeof node.endOfChapter === 'number') {
      recordHighestChapter(Math.min(DEMO_MAX_CHAPTER, node.endOfChapter + 1));
    }
    if (node.endingId) {
      recordUnlockedEnding(node.endingId);
    }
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
    hotspot.id === 'armario_cap5' ||
    hotspot.id === 'mural_cap6' ||
    hotspot.id === 'janela_corredor_cap6' ||
    hotspot.id === 'banco_cap7' ||
    hotspot.id === 'agua_cap7' ||
    hotspot.id === 'quadro_no_escuro' ||
    hotspot.id === 'caixa_documentos_0402' ||
    hotspot.id === 'vitrine_madrugada' ||
    hotspot.id === 'relogio_a16' ||
    hotspot.id === 'vitrine_sonho_c20' ||
    hotspot.id === 'espelho_cap21'
  ) {
    (audio as unknown as ExtraAudioMethods).playMemoryGlitch?.();
  }
  const observation = hotspot.description(gameState.gender, gameState);
  gameState = applyHotspotEffects(gameState, hotspot);
  const inspectedCount = Object.values(gameState.inspectedHotspots).filter(Boolean).length;
  if (inspectedCount >= 5) triggerAchievement('curious_eye');
  if (inspectedCount >= 15) triggerAchievement('deep_observer');
  hapticPulse('tap', gameSettings.reducedMotion);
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

  const chapter = gameState?.chapter ?? 1;
  const evolvedSprite = resolveCharacterSprite(node.speaker, gender, chapter);
  const fallbackCandidates = PORTRAIT_PATHS[node.speaker](gender);
  const candidates = Array.from(new Set([evolvedSprite, ...fallbackCandidates]));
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
      title: 'Sala de Estar (Assentada) — Casa em Westbridge',
      caption: 'A mesma sala semanas depois da mudança: caixas desfeitas, prateleiras ocupadas e luz de rotina.',
      candidates: ['./art/bg_living_room_settled.png'],
      mode: 'backdrop',
    },
    {
      title: 'Sala de Estar — Noite',
      caption: 'A sala de Westbridge ao cair da noite: abajur aceso, sombras longas no carpete e chuva calma lá fora.',
      candidates: ['./art/bg_living_room_night.png'],
      mode: 'backdrop',
    },
    {
      title: 'Westbridge High Street',
      caption: 'Rua comercial britânica sob céu nublado de outono: tijolos úmidos, Corner Coffee e placa da estação.',
      candidates: ['./art/bg_westbridge_street.png'],
      mode: 'backdrop',
    },
    {
      title: 'Westbridge High Street — Noite',
      caption: 'A rua principal de Westbridge à noite: postes alaranjados no asfalto molhado e vitrines apagadas.',
      candidates: ['./art/bg_westbridge_street_night.png'],
      mode: 'backdrop',
    },
    {
      title: 'Corner Coffee — Interior',
      caption: 'Interior acolhedor do café de Westbridge: madeira quente, vapor de espresso e chuva na vitrine.',
      candidates: ['./art/bg_corner_coffee_interior.png'],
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
      title: 'Quarto do Protagonista — Noite',
      caption: 'Silêncio noturno no quarto em Westbridge: luz fria pela janela e sombras suaves antes do sono.',
      candidates: ['./art/bg_bedroom_night.png'],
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
    {
      title: 'Riverside Park — Entardecer',
      caption: 'Ponte e margens do rio no crepúsculo em Westbridge: céu dourado-violáceo e reflexos calmos na água.',
      candidates: ['./art/bg_riverside_park_dusk.png'],
      mode: 'backdrop',
    },
    {
      title: 'Estação de Trem (04:02)',
      caption: 'Plataforma vazia da antiga estação sob lâmpadas frias no instante suspenso das quatro e dois.',
      candidates: ['./art/bg_train_station_0402.png'],
      mode: 'backdrop',
    },
    {
      title: 'Rua da Cidade Antiga',
      caption: 'Calçada e fachadas da antiga vizinhança onde os ecos da mudança ainda não fecharam.',
      candidates: ['./art/bg_old_city_street.png'],
      mode: 'backdrop',
    },
    {
      title: 'Biblioteca de Westbridge',
      caption: 'Estantes altas de madeira e luz amarela de mesa onde o silêncio pesa mais do que o estudo.',
      candidates: ['./art/bg_library_westbridge.png'],
      mode: 'backdrop',
    },
    {
      title: 'Cozinha da Casa',
      caption: 'Cozinha da casa em Westbridge: chaleira no balcão, canecas da manhã e conversas antes da saída.',
      candidates: ['./art/bg_kitchen_home.png'],
      mode: 'backdrop',
    },
    {
      title: 'Ateliê de Arte da Maya',
      caption: 'Espaço de trabalho de Maya entre telas, pincéis e luz oblíqua entrando pela janela do ateliê.',
      candidates: ['./art/bg_art_studio_maya.png'],
      mode: 'backdrop',
    },
    {
      title: 'Mirante do Terraço',
      caption: 'Terraço alto sobre Westbridge onde o vento noturno abre vista para os telhados e para o rio.',
      candidates: ['./art/bg_rooftop_overlook.png'],
      mode: 'backdrop',
    },
    {
      title: 'Cozinha da Casa — Madrugada',
      caption: 'A cozinha de Westbridge sob luz fria de madrugada: silêncio pesado e sombras longas sobre o balcão.',
      candidates: ['./art/bg_kitchen_grief_night.png'],
      mode: 'backdrop',
    },
    {
      title: 'Corner Coffee — Manhã de Chuva',
      caption: 'Calçada diante do Corner Coffee sob chuva fria e luz pálida após a perda.',
      candidates: ['./art/bg_corner_coffee_mourning.png'],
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
    {
      title: 'Leo — Pixel 2D',
      caption: 'Sprite do melhor amigo deixado na plataforma às 04:02.',
      candidates: ['./art/pixel_leo.png'],
      mode: 'pixel',
    },
    {
      title: 'Profa. Clara — Pixel 2D',
      caption: 'Sprite da professora de literatura do Westbridge College.',
      candidates: ['./art/pixel_clara.png'],
      mode: 'pixel',
    },
    {
      title: 'Arthur — Pixel 2D',
      caption: 'Sprite do dono do Corner Coffee na High Street.',
      candidates: ['./art/pixel_arthur.png'],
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
      `Diante de ${partnerName}, você preferiu esconder tudo atrás de uma resposta ensaiada, guardando ${state.gender === 'fem' ? 'sozinha' : 'sozinho'} os cortes de memória para não deixar ninguém ver a rachadura.`,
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

function buildAct6ReflectionProse(state: GameState): string[] {
  const lines: string[] = [];
  const partnerId = resolveAct4Partner(state);
  const partnerNames: Record<ReturnType<typeof resolveAct4Partner>, string> = {
    olivia: 'Olivia',
    maya: 'Maya',
    ethan: 'Ethan',
    lucas: 'Lucas',
  };
  const partnerName = partnerNames[partnerId];

  const parentsHonestFlag = ACT6_NODES.a6_02a_parents_honest?.flagToSet;
  const parentsQuietFlag = ACT6_NODES.a6_02b_parents_quiet?.flagToSet;
  const corridorShockedFlag = ACT6_NODES.a6_04a_chloe_shocked?.flagToSet;
  const corridorRealityFlag = ACT6_NODES.a6_04b_reality_check?.flagToSet;
  const anchorFlag = ACT6_NODES.a6_06a_anchor_moment?.flagToSet;
  const crackFlag = ACT6_NODES.a6_06b_crack_in_trust?.flagToSet;

  const parentsHonest = Boolean(
    state.flags['__visited_a6_02a_parents_honest'] ||
      (parentsHonestFlag && state.flags[parentsHonestFlag]),
  );
  const parentsQuiet = Boolean(
    state.flags['__visited_a6_02b_parents_quiet'] ||
      (parentsQuietFlag && state.flags[parentsQuietFlag]),
  );
  const corridorShocked = Boolean(
    state.flags['__visited_a6_04a_chloe_shocked'] ||
      (corridorShockedFlag && state.flags[corridorShockedFlag]),
  );
  const corridorReality = Boolean(
    state.flags['__visited_a6_04b_reality_check'] ||
      (corridorRealityFlag && state.flags[corridorRealityFlag]),
  );
  const anchorHeld = Boolean(
    state.flags['__visited_a6_06a_anchor_moment'] ||
      (anchorFlag && state.flags[anchorFlag]),
  );
  const trustCracked = Boolean(
    state.flags['__visited_a6_06b_crack_in_trust'] ||
      (crackFlag && state.flags[crackFlag]),
  );

  if (parentsHonest && !parentsQuiet) {
    lines.push(
      'Na manhã de terça-feira em casa, você quebrou a conversa interrompida dos seus pais e colocou na mesa o que ninguém estava dizendo — sentindo o ar da cozinha gelar antes mesmo de sair para a rua.',
    );
  } else if (parentsQuiet) {
    lines.push(
      'Na cozinha, quando seus pais cortaram a frase pela metade ao ouvir seus passos, você engoliu a pergunta e deixou o silêncio fechar o assunto antes que o nome da mudança voltasse.',
    );
  } else {
    lines.push(
      'Na abertura do Ato II, a conversa pela metade com seus pais na cozinha deixou claro que até dentro de casa existem coisas sendo ditas só quando você não está no cômodo.',
    );
  }

  const corridorSpots: string[] = [];
  if (state.inspectedHotspots['mural_cap6'] || state.flags['inspected_mural_cap6']) {
    corridorSpots.push('o mural do corredor');
  }
  if (
    state.inspectedHotspots['janela_corredor_cap6'] ||
    state.flags['inspected_janela_corredor_cap6']
  ) {
    corridorSpots.push('a janela do corredor');
  }
  const corridorContext =
    corridorSpots.length > 0 ? `Depois de reparar em ${corridorSpots.join(' e ')}, n` : 'N';

  if (corridorShocked && !corridorReality) {
    lines.push(
      `${corridorContext}o corredor do College, você leu o riso baixo de Chloe e Noah como um ataque direto — deixando a paranoia falar mais alto e transformando uma roda comum num confronto que ninguém esperava.`,
    );
  } else if (corridorReality) {
    lines.push(
      `${corridorContext}o corredor do College, mesmo com o ruído apertando os ouvidos diante de Chloe e Noah, você respirou antes de reagir e checou o que realmente estava sendo dito.`,
    );
  } else {
    lines.push(
      `${corridorContext}o corredor do College, a roda entre Chloe e Noah testou até onde o ruído sob a pele consegue distorcer o olhar de quem passa perto.`,
    );
  }

  if (anchorHeld && !trustCracked) {
    lines.push(
      `Mais tarde, diante de ${partnerName}, você segurou a confiança entre vocês sem deixar o medo ditar a resposta — mantendo uma âncora firme antes que os passos da noite de terça-feira começassem perto da janela.`,
    );
  } else if (trustCracked) {
    lines.push(
      `Diante de ${partnerName}, a desconfiança escapou antes que você pudesse segurar, abrindo uma rachadura visível entre vocês justo na noite em que passos estranhos voltaram a rondar o quarto.`,
    );
  } else {
    lines.push(
      `No encontro com ${partnerName}, a tensão do dia cobrou resposta antes de a noite de terça-feira fechar com passos e umidade junto à janela.`,
    );
  }

  return lines;
}

function buildAct7ReflectionProse(state: GameState): string[] {
  const lines: string[] = [];
  const partnerId = resolveAct4Partner(state);
  const partnerNames: Record<ReturnType<typeof resolveAct4Partner>, string> = {
    olivia: 'Olivia',
    maya: 'Maya',
    ethan: 'Ethan',
    lucas: 'Lucas',
  };
  const partnerName = partnerNames[partnerId];

  const sisterDenied = Boolean(
    state.flags['__visited_a7_02b_sister_hurt'] || state.flags['a7_negou_irma'],
  );
  const sisterAllied = Boolean(
    !sisterDenied &&
      (state.flags['__visited_a7_02a_sister_ally'] || state.flags['a7_admitiu_irma']),
  );

  if (sisterAllied) {
    lines.push(
      'Na madrugada de quarta-feira, quando sua irmã cruzou o corredor com os olhos presos nos seus, você parou de negar o que estava acontecendo — puxando-a para dentro do segredo antes que a casa inteira voltasse a fingir normalidade.',
    );
  } else if (sisterDenied) {
    lines.push(
      `Na madrugada de quarta-feira, diante da desconfiança da sua irmã, você negou até o último instante — fechando a porta entre vocês para carregar o peso ${state.gender === 'fem' ? 'sozinha' : 'sozinho'} mesmo sabendo que ela ouviu os passos.`,
    );
  } else {
    lines.push(
      'Na manhã de quarta-feira, o encontro com sua irmã no corredor testou o limite entre dividir o que ronda a casa ou sustentar o silêncio até que alguém percebesse sozinho.',
    );
  }

  const parkSpots: string[] = [];
  if (state.inspectedHotspots['banco_cap7'] || state.flags['inspected_banco_cap7']) {
    parkSpots.push('o banco úmido do Riverside Park');
  }
  if (state.inspectedHotspots['agua_cap7'] || state.flags['inspected_agua_cap7']) {
    parkSpots.push('a margem escura do rio');
  }
  const parkContext =
    parkSpots.length > 0 ? `Depois de observar ${parkSpots.join(' e ')}, n` : 'N';

  const partnerStayed = Boolean(
    state.flags['__visited_a7_05a_partner_stays'] || state.flags['a7_abriu_parque'],
  );
  const partnerLeft = Boolean(
    state.flags['__visited_a7_05b_partner_leaves'] ||
      state.flags['a7_afastou_parque'] ||
      state.romance?.brokenWith === partnerId,
  );

  if (partnerStayed && !partnerLeft) {
    lines.push(
      `${parkContext}a margem seca perto da ponte, ${partnerName} escolheu ficar apesar do desgaste — segurando o vínculo num momento em que qualquer palavra errada teria partido tudo ao meio.`,
    );
  } else if (partnerLeft) {
    lines.push(
      `${parkContext}a margem seca perto da ponte, a distância venceu e ${partnerName} deu as costas pelo caminho do parque — deixando o silêncio mais pesado do que a neblina do rio.`,
    );
  } else {
    lines.push(
      `${parkContext}o ponto de virada junto à ponte do Riverside Park, o diálogo com ${partnerName} definiu quanto ainda resta de chão firme fora da sua cabeça.`,
    );
  }

  lines.push(
    'À meia-noite, dois toques calmos bateram do outro lado da porta — lembrando que o que quer que esteja falando baixo não espera mais que você apague a luz para se aproximar.',
  );

  return lines;
}

const PARTNER_PROSE_NAMES: Record<RomancePartnerId, string> = {
  olivia: 'Olivia',
  maya: 'Maya',
  ethan: 'Ethan',
  lucas: 'Lucas',
};

function buildGenericChapterReflectionProse(state: GameState, chapterNum: number): string[] {
  const lines: string[] = [];
  const meta = CHAPTER_META[chapterNum];
  const partnerId =
    state.romance?.activePartner ?? state.romance?.brokenWith ?? resolveAct4Partner(state);
  const partnerName = PARTNER_PROSE_NAMES[partnerId];
  const route = state.romance?.routes?.[partnerId];

  if (state.decisions.length > 0) {
    const recent = state.decisions.slice(-3);
    for (const dec of recent) {
      if (dec.auditNote) {
        lines.push(dec.auditNote);
      }
    }
  }

  if (lines.length === 0 && meta) {
    lines.push(meta.synopsis);
  }

  if (state.romance?.betrayed) {
    lines.push(
      state.romance?.forgivenAfterBetrayal || state.flags.romance_perdoado
        ? `No vínculo com ${partnerName}, a ferida da traição foi colocada às claras e ainda busca espaço para reconstrução.`
        : `No vínculo com ${partnerName}, a traição marcou o caminho com um peso impossível de disfarçar.`,
    );
  } else if (state.romance?.brokenWith) {
    lines.push(
      `O laço com ${PARTNER_PROSE_NAMES[state.romance.brokenWith]} se partiu pelo caminho, deixando o eco do que não pôde ser sustentado.`,
    );
  } else if (state.romance?.activePartner) {
    const jealousy = route?.jealousy ?? 0;
    if (jealousy >= 35) {
      lines.push(
        `Com ${partnerName}, o namoro segue de pé, mas o ciúme acumulado e os silêncios pela metade ainda rondam cada conversa.`,
      );
    } else {
      lines.push(
        `Com ${partnerName}, você sustentou o vínculo aberto mesmo quando o ruído dentro de casa e no College apertou.`,
      );
    }
  }

  if (state.flags.a8_familia_aliada || state.flags.a23_endireitou_quadro) {
    lines.push(
      'Em casa, a barreira de silêncio com sua família cedeu espaço para que alguém finalmente enxergasse o que pesava em você.',
    );
  } else if (state.flags.a8_familia_fratura) {
    lines.push(
      'Em casa, as portas seguiram fechadas por dentro — mantendo o desgaste longe das perguntas da sala.',
    );
  }

  return lines;
}

interface EndingCardMeta {
  title: string;
  lead: string;
  summary: string;
  toneClass: string;
}

const ENDING_META: Record<EndingId, EndingCardMeta> = {
  ancora: {
    title: 'Final 1/6 — Âncora (Integração & Namoro)',
    lead: 'Você enfrentou a própria sombra sem se apagar e escolheu permanecer ao lado de quem caminhou com você através da tempestade.',
    summary:
      'O ruído das madrugadas deixou de comandar suas respostas. Com os pés firmes em Westbridge e a mão segurada no claro, o recomeço finalmente ganhou chão real.',
    toneClass: 'is-ending-warm',
  },
  eco_compartilhado: {
    title: 'Final 2/6 — Eco Compartilhado (Abertura Vulnerável)',
    lead: 'Mesmo sem fechar um romance até o fim, você derrubou a parede de silêncio dentro de casa e aceitou ser ouvido de verdade.',
    summary:
      'O quadro voltou ao prumo e a casa deixou de ser um palco de frases ensaiadas. Pela primeira vez desde a mudança, não há ninguém fingindo que está tudo bem sozinho.',
    toneClass: 'is-ending-warm',
  },
  cinzas_no_bolso: {
    title: 'Final 3/6 — Cinzas no Bolso (O Preço da Traição)',
    lead: 'Algumas perdas não permitem atalho: a confiança quebrada na chuva permaneceu como cinza fria impossível de devolver.',
    summary:
      'O College e as ruas de Westbridge seguem no mesmo ritmo, mas o encontro vazio no Corner Coffee selou o custo irreversível do que foi traído.',
    toneClass: 'is-ending-cold',
  },
  vidro_fechado: {
    title: 'Final 4/6 — Vidro Fechado (Sobrevivência Fria)',
    lead: 'Você atravessou o ano sem trincar por fora, respondendo no horário certo atrás de uma armadura de vidro.',
    summary:
      'Não há mais sustos às 04:02 — apenas a disciplina rígida de quem sobreviveu mantendo o mundo inteiro do lado de fora da soleira.',
    toneClass: 'is-ending-cold',
  },
  corredor_sem_fim: {
    title: 'Final 5/6 — Corredor Sem Fim (Dissociação)',
    lead: 'Sem integrar o que doía, o corpo seguiu pela rotina no piloto automático enquanto a voz por dentro continuou falando atrás do vidro.',
    summary:
      'Mesmo sob a luz da manhã de sábado, a distância entre o que você sente e o que você mostra manteve o corredor esticado dentro de casa.',
    toneClass: 'is-ending-dark',
  },
  mala_pronta: {
    title: 'Final 6/6 — Mala Pronta (Fuga e Repetição)',
    lead: 'Quando Westbridge cobrou raízes e respostas que você não quis dar, partir de novo pareceu a única saída limpa.',
    summary:
      'Com a mala fechada junto à porta, o ciclo da partida se repete antes que qualquer vínculo tenha tempo de criar peso definitivo.',
    toneClass: 'is-ending-dark',
  },
};

function buildEndingRecapItems(state: GameState): string[] {
  const items: string[] = [];
  const activePartner = state.romance?.activePartner;
  const brokenPartner = state.romance?.brokenWith;

  if (activePartner) {
    const name = PARTNER_PROSE_NAMES[activePartner];
    const route = state.romance?.routes?.[activePartner];
    const jealousy = route?.jealousy ?? 0;
    if (state.romance?.betrayed && state.romance?.forgivenAfterBetrayal) {
      items.push(`Romance: namoro reconstruído com ${name} após confissão e perdão marcado por cicatriz.`);
    } else if (jealousy >= 35) {
      items.push(`Romance: vínculo mantido com ${name}, atravessando episódios de ciúme e desconfiança.`);
    } else {
      items.push(`Romance: namoro e confiança sustentados com ${name} até depois da chuva.`);
    }
  } else if (brokenPartner) {
    const name = PARTNER_PROSE_NAMES[brokenPartner];
    if (state.romance?.betrayed) {
      items.push(`Romance: rompimento definitivo com ${name} após a traição vir à tona.`);
    } else {
      items.push(`Romance: vínculo com ${name} encerrado ao longo da travessia em Westbridge.`);
    }
  } else {
    items.push('Romance: você atravessou a reta final sem assumir um relacionamento fixo.');
  }

  if (state.romance?.betrayed) {
    const affairName = state.romance.affairPartner
      ? PARTNER_PROSE_NAMES[state.romance.affairPartner]
      : null;
    items.push(
      affairName
        ? `Desvio e ciúme: houve envolvimento oculto com ${affairName} e quebra de confiança registrada.`
        : 'Desvio e ciúme: houve traição e quebra de confiança registrada durante a história.',
    );
  } else if (state.flags.a9_escondeu_encontro || state.flags.a9_flerte_secreto) {
    items.push('Ciúme e tensão: encontros omitidos no Corner Coffee geraram atrito, sem chegar à ruptura total.');
  } else {
    items.push('Fidelidade e transparência: sem traição consumada ao longo dos capítulos.');
  }

  if (state.flags.a23_endireitou_quadro || state.flags.a8_familia_aliada) {
    items.push('Família: a conversa dentro de casa abriu espaço real entre seus pais e sua irmã.');
  } else if (state.flags.a8_familia_fratura || state.flags.a23_deixou_torto || state.flags.a23_deixou_quadro_torto) {
    items.push('Família: a distância e o silêncio educado permaneceram entre os cômodos da casa.');
  } else {
    items.push('Família: a convivência em Westbridge terminou entre gestos contidos e rotina cautelosa.');
  }

  if (state.flags.a24_integrou_sombra) {
    items.push('Voz Interior: você enfrentou e integrou o próprio medo no confronto final.');
  } else if (state.flags.a24_cedeu_sombra) {
    items.push('Voz Interior: você cedeu ao silenciamento na madrugada da última noite.');
  }

  return items;
}

function renderCreditsModal(): string {
  const isInGame = screen === 'game';
  const blocks: Array<{ label: string; value: string }> = [
    { label: 'Criação, História & Direção', value: 'Silxyst' },
    {
      label: 'Arco Narrativo & Psicologia',
      value:
        DEMO_MAX_CHAPTER >= 25
          ? 'Obra Completa (Capítulos 1–25 · Atos I–V) · 6 Finais Desbloqueáveis'
          : DEMO_MAX_CHAPTER >= 7
            ? 'Atos I–II (Capítulos 1–7) · Jornada planejada em 25 Capítulos e 6 Finais'
            : DEMO_MAX_CHAPTER <= 3
              ? 'Demo Jogável (Partes 1–3) · Jornada planejada em 25 Capítulos e 6 Finais'
              : 'Ato I (Capítulos 1–5) · Jornada planejada em 25 Capítulos e 6 Finais',
    },
    {
      label: 'Direção Visual & Pixel-Art 2D',
      value: 'Westbridge · 18 Cenários e 14 Personagens Originais',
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
        <span class="credits-cinema-badge">WESTBRIDGE · ${DEMO_MAX_CHAPTER >= 25 ? 'ATO I–V' : DEMO_MAX_CHAPTER >= 6 ? 'ATO I–II' : 'ATO I'}</span>
      </div>

      <div class="credits-cinema-stage" data-credits-stage tabindex="0">
        <div
          class="credits-cinema-track"
          data-credits-track
          style="animation-delay: -${creditsAnimationDelaySec.toFixed(2)}s"
        >
          <header class="credits-cinema-hero">
            <span class="credits-cinema-kicker">MARGEM STUDIO · OBRIGADO POR JOGAR</span>
            <h2 class="credits-cinema-title">ENTRE LINHAS</h2>
            <p class="credits-cinema-subtitle">O que fica dito nos intervalos.</p>
            <div class="credits-cinema-rule" aria-hidden="true"></div>
          </header>

          <div class="credits-cinema-list">${blocksHtml}</div>

          <footer class="credits-cinema-ending">
            <div class="credits-cinema-rule" aria-hidden="true"></div>
            <p class="credits-cinema-epilogue">${
              DEMO_MAX_CHAPTER >= 25
                ? 'História completa — Capítulos 1 a 25 · 6 Finais'
                : 'A história continua no Ato II — O Ruído Sob a Pele.'
            }</p>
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

            <div class="settings-row">
              <div class="settings-row-info">
                <span class="settings-label">Alto Contraste</span>
                <span class="settings-desc">Aumenta o contraste da caixa de diálogo, bordas e botões.</span>
              </div>
              <button
                class="settings-toggle-btn ${gameSettings.highContrast ? 'is-on' : ''}"
                data-toggle-high-contrast
                type="button"
                aria-pressed="${gameSettings.highContrast ? 'true' : 'false'}"
              >${gameSettings.highContrast ? 'Ligado' : 'Desligado'}</button>
            </div>

            <div class="settings-row">
              <div class="settings-row-info">
                <span class="settings-label">Fonte de Leitura Facilitada</span>
                <span class="settings-desc">Aplica espaçamento ampliado e fonte sem serifa amigável à leitura.</span>
              </div>
              <button
                class="settings-toggle-btn ${gameSettings.dyslexiaFont ? 'is-on' : ''}"
                data-toggle-dyslexia-font
                type="button"
                aria-pressed="${gameSettings.dyslexiaFont ? 'true' : 'false'}"
              >${gameSettings.dyslexiaFont ? 'Ligado' : 'Desligado'}</button>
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
    const highestChapter = loadHighestChapter();
    const dreamUnlocked = isDreamUnlocked();
    const chapters = [
      {
        part: 'Parte 1 — Chegada',
        period: 'Dia 1 · Casa Nova & College',
        synopsis:
          'Os primeiros passos entre caixas por desfazer, a tensão silenciosa em família e o primeiro contato no pátio do College.',
        actionAttr: 'data-start-new',
        buttonLabel: 'Iniciar Parte 1',
        unlocked: true,
        lockHint: '',
      },
      {
        part: 'Parte 2 — Semana 2',
        period: 'Dias 9–12 · Rotina & High Street',
        synopsis:
          'A casa começa a ganhar contorno enquanto o pátio traz novos nomes, encontros sob chuva e o que fica dito pelos cantos.',
        actionAttr: 'data-start-act2',
        buttonLabel: 'Iniciar Parte 2',
        unlocked: isChapterUnlocked(2),
        lockHint: 'Conclua a Parte 1 para desbloquear.',
      },
      {
        part: 'Parte 3 — Semanas 4–5',
        period: 'Dias 22–28 · Corredores & Riverside Park',
        synopsis:
          'Laços fixos, atritos no grupo de estudo e a voz baixa no quarto ficando cada vez mais difícil de ignorar.',
        actionAttr: 'data-start-act3',
        buttonLabel: 'Iniciar Parte 3',
        unlocked: isChapterUnlocked(3),
        lockHint: 'Conclua a Parte 2 para desbloquear.',
      },
      {
        part: 'O Lugar Onde Ninguém Está',
        period: 'Sonho · Final da Parte 3',
        synopsis:
          'Uma rua vazia sob a chuva noturna e um corredor comprido demais onde ninguém se aproxima.',
        actionAttr: 'data-start-dream',
        buttonLabel: 'Iniciar Sonho',
        unlocked: dreamUnlocked,
        lockHint: 'Conclua a Parte 3 para desbloquear.',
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
              unlocked: isChapterUnlocked(4),
              lockHint: 'Conclua a Parte 3 para desbloquear.',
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
              unlocked: isChapterUnlocked(5),
              lockHint: 'Conclua o Capítulo 4 para desbloquear.',
            },
          ]
        : []),
      ...(DEMO_MAX_CHAPTER >= 6
        ? [
            {
              part: 'Capítulo 6 — Conversa Pela Metade',
              period: 'Ato II · O Ruído Sob a Pele',
              synopsis:
                'A conversa interrompida com seus pais, a paranoia no corredor do College com Chloe e Noah e a prova de confiança antes dos passos na noite de terça.',
              actionAttr: 'data-start-act6',
              buttonLabel: 'Iniciar Capítulo 6',
              unlocked: isChapterUnlocked(6),
              lockHint: 'Conclua o Capítulo 5 para desbloquear.',
            },
          ]
        : []),
      ...(DEMO_MAX_CHAPTER >= 7
        ? [
            {
              part: 'Capítulo 7 — O Outro Lado da Porta',
              period: 'Ato II · O Ruído Sob a Pele',
              synopsis:
                'O confronto com sua irmã na quarta-feira de madrugada, a fuga para o Riverside Park, a encruzilhada com quem caminha ao seu lado e os toques na porta à meia-noite.',
              actionAttr: 'data-start-act7',
              buttonLabel: 'Iniciar Capítulo 7',
              unlocked: isChapterUnlocked(7),
              lockHint: 'Conclua o Capítulo 6 para desbloquear.',
            },
          ]
        : []),
      ...Object.entries(CHAPTER_META)
        .map(([numStr, meta]) => ({ num: Number(numStr), meta }))
        .filter(({ num }) => num <= DEMO_MAX_CHAPTER)
        .sort((a, b) => a.num - b.num)
        .map(({ num, meta }) => ({
          part: `Capítulo ${num} — ${meta.title}`,
          period: `${meta.actLabel} · ${meta.period}`,
          synopsis: meta.synopsis,
          actionAttr: `data-start-chapter="${num}"`,
          buttonLabel: `Iniciar Capítulo ${num}`,
          unlocked: isChapterUnlocked(num),
          lockHint: `Conclua o Capítulo ${num - 1} para desbloquear.`,
        })),
    ];

    const chaptersHtml = chapters
      .map((ch) =>
        ch.unlocked
          ? `
        <article class="chapter-card">
          <div class="chapter-card-copy">
            <span class="chapter-period">${escapeHtml(ch.period)}</span>
            <h3 class="chapter-title">${escapeHtml(ch.part)}</h3>
            <p class="chapter-synopsis">${escapeHtml(ch.synopsis)}</p>
          </div>
          <button class="btn-secondary chapter-start-btn" ${ch.actionAttr} type="button">${escapeHtml(ch.buttonLabel)}</button>
        </article>`
          : `
        <article class="chapter-card is-locked">
          <div class="chapter-card-copy">
            <span class="chapter-period">${escapeHtml(ch.period)}</span>
            <h3 class="chapter-title">${escapeHtml(ch.part)}</h3>
            <p class="chapter-synopsis">${escapeHtml(ch.lockHint)}</p>
          </div>
          <button class="btn-secondary chapter-start-btn is-locked" type="button" disabled aria-disabled="true">Bloqueado</button>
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
            <p class="chapters-progress-note">Progresso desbloqueado: ${Math.min(highestChapter, DEMO_MAX_CHAPTER)} / ${DEMO_MAX_CHAPTER} capítulos · Conclua cada capítulo para liberar o próximo.</p>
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
              <button class="btn-secondary" data-import-json type="button">Importar Registro (.json)</button>
              <input type="file" accept="application/json,.json" data-import-json-input hidden />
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

    const unlockedAchievements = loadUnlockedAchievements();
    const unlockedAchSet = new Set<AchievementId>(unlockedAchievements);

    const jukeboxTracks: Array<{
      id: string;
      title: string;
      subtitle: string;
      env: WorldEnvironment;
      atmosphere: SceneAtmosphere;
    }> = [
      {
        id: 'warm',
        title: 'Manhã em Westbridge',
        subtitle: 'Sala de estar · Piano leve e luz de outono',
        env: 'living_room',
        atmosphere: 'warm-morning',
      },
      {
        id: 'rain',
        title: 'High Street sob Chuva',
        subtitle: 'Rua · Garoa constante e passos no asfalto',
        env: 'westbridge_street',
        atmosphere: 'overcast-street',
      },
      {
        id: 'college',
        title: 'Pátio do College',
        subtitle: 'Outono · Conversas distantes e sino ao fundo',
        env: 'college',
        atmosphere: 'autumn-college',
      },
      {
        id: 'quiet',
        title: 'Sala Quieta (Off-Screen)',
        subtitle: 'Silêncio doméstico e relógio de parede',
        env: 'living_room_night',
        atmosphere: 'quiet-offscreen',
      },
      {
        id: 'aura',
        title: 'O Ruído Sob a Pele',
        subtitle: 'Tensão psicológica e eco abafado',
        env: 'bedroom_night',
        atmosphere: 'subtle-aura',
      },
      {
        id: 'dream',
        title: 'O Lugar Onde Ninguém Está',
        subtitle: 'Sonho · Estação 04:02 e corredor sem fim',
        env: 'train_station_0402',
        atmosphere: 'dream-night',
      },
    ];

    const tabs: Array<{ id: GalleryTab; label: string; count: number }> = [
      { id: 'backdrop', label: 'Cenários', count: backdropItems.length },
      { id: 'portrait', label: 'Conceituais', count: portraitItems.length },
      { id: 'pixel', label: 'Pixel-Art', count: pixelItems.length },
      { id: 'achievements', label: 'Conquistas', count: unlockedAchievements.length },
      { id: 'jukebox', label: 'Trilha Sonora', count: jukeboxTracks.length },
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

    const unlockedEndings = loadUnlockedEndings();
    const unlockedEndingsSet = new Set<EndingId>(unlockedEndings);
    const endingsTrackerHtml = ALL_ENDING_IDS.map((endingId, index) => {
      const isUnlocked = unlockedEndingsSet.has(endingId);
      const meta = ENDING_META[endingId];
      const titleText = isUnlocked ? meta.title : `Final ${index + 1}/6 — ??? (Bloqueado)`;
      return `
        <article class="gallery-ending-item ${isUnlocked ? `is-unlocked ${meta.toneClass}` : 'is-locked'}">
          <span class="gallery-ending-status">${isUnlocked ? 'Desbloqueado' : 'Bloqueado'}</span>
          <span class="gallery-ending-title">${escapeHtml(titleText)}</span>
        </article>`;
    }).join('');

    const highestChapter = loadHighestChapter();
    const currentUnlockedEra = getCharacterEra(highestChapter);
    const galleryGender = gameState?.gender ?? selectedGender;
    const evolutionChars: Array<{
      id: 'protagonist' | 'sister' | 'olivia' | 'lucas' | 'maya' | 'ethan';
      label: string;
    }> = [
      { id: 'protagonist', label: 'Protagonista' },
      { id: 'sister', label: 'Irmã' },
      { id: 'olivia', label: 'Olivia' },
      { id: 'lucas', label: 'Lucas' },
      { id: 'maya', label: 'Maya' },
      { id: 'ethan', label: 'Ethan' },
    ];
    const evolutionEras: Array<{
      era: 1 | 2 | 3;
      repChapter: number;
      minChapter: number;
      shortLabel: string;
      lockedLabel: string;
    }> = [
      {
        era: 1,
        repChapter: 1,
        minChapter: 1,
        shortLabel: 'Outono',
        lockedLabel: 'Outono',
      },
      {
        era: 2,
        repChapter: 11,
        minChapter: 11,
        shortLabel: 'Inverno',
        lockedLabel: '??? (Cap. 11+)',
      },
      {
        era: 3,
        repChapter: 19,
        minChapter: 19,
        shortLabel: 'Primavera · 1 Ano Depois',
        lockedLabel: '??? (Cap. 19+)',
      },
    ];

    const evolutionRowsHtml = evolutionChars
      .filter((char) => EVOLVING_CHARACTERS.has(char.id))
      .map((char) => {
        const slotsHtml = evolutionEras
          .map((eraDef) => {
            const unlocked = highestChapter >= eraDef.minChapter;
            if (!unlocked) {
              return `
                <div class="gallery-evo-slot is-locked" title="${escapeHtml(eraDef.lockedLabel)}">
                  <span class="gallery-evo-locked-badge" aria-hidden="true">?</span>
                  <span class="gallery-evo-era">${escapeHtml(eraDef.lockedLabel)}</span>
                </div>`;
            }
            const spritePath = resolveCharacterSprite(char.id, galleryGender, eraDef.repChapter);
            const fullEraTitle = getEraLabel(eraDef.era);
            return `
              <div
                class="gallery-evo-slot is-unlocked"
                data-gallery-card
                data-mode="pixel"
                data-candidates='${escapeHtml(JSON.stringify([spritePath]))}'
                title="${escapeHtml(`${char.label} — ${fullEraTitle}`)}"
              >
                <img class="gallery-evo-sprite" alt="${escapeHtml(`${char.label} — ${fullEraTitle}`)}" />
                <span class="gallery-evo-era">${escapeHtml(eraDef.shortLabel)}</span>
              </div>`;
          })
          .join('');

        return `
          <div class="gallery-evo-row">
            <span class="gallery-evo-name">${escapeHtml(char.label)}</span>
            <div class="gallery-evo-slots">${slotsHtml}</div>
          </div>`;
      })
      .join('');

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card wide" role="dialog" aria-modal="true" aria-label="Galeria de Arte">
          <div class="modal-head">
            <h2 class="modal-title">Galeria de Arte & Direção Visual</h2>
            <button class="modal-close" data-close-modal type="button">Fechar (Esc)</button>
          </div>
          <div class="modal-body">
            <section class="gallery-endings-section" aria-label="Finais Desbloqueados">
              <div class="gallery-endings-head">
                <h3 class="gallery-endings-heading">Finais Desbloqueados (${unlockedEndings.length}/6)</h3>
              </div>
              <div class="gallery-endings-grid">${endingsTrackerHtml}</div>
            </section>
            <section class="gallery-evolution-section" aria-label="Evolução dos Personagens (Eras)">
              <div class="gallery-evolution-head">
                <h3 class="gallery-endings-heading">Evolução dos Personagens (Eras)</h3>
                <span class="gallery-evolution-status">${escapeHtml(getEraLabel(currentUnlockedEra))}</span>
              </div>
              <div class="gallery-evo-grid">${evolutionRowsHtml}</div>
            </section>
            <div class="gallery-tabs" role="tablist" aria-label="Categorias da galeria">${tabsHtml}</div>
            ${
              activeGalleryTab === 'achievements'
                ? `<div class="achievements-panel" role="tabpanel">
                    <p class="chapters-progress-note">Conquistas desbloqueadas: ${unlockedAchievements.length} / ${ACHIEVEMENTS.length}</p>
                    <div class="achievements-grid">
                      ${ACHIEVEMENTS.map((ach) => {
                        const unlocked = unlockedAchSet.has(ach.id);
                        return `
                          <article class="achievement-card ${unlocked ? 'is-unlocked' : 'is-locked'}">
                            <span class="achievement-icon" aria-hidden="true">${unlocked ? ach.icon : '🔒'}</span>
                            <div class="achievement-copy">
                              <h4 class="achievement-title">${escapeHtml(ach.title)}</h4>
                              <p class="achievement-desc">${escapeHtml(ach.description)}</p>
                            </div>
                          </article>`;
                      }).join('')}
                    </div>
                  </div>`
                : activeGalleryTab === 'jukebox'
                  ? `<div class="jukebox-panel" role="tabpanel">
                      <div class="jukebox-head">
                        <p class="chapters-progress-note">Ouça os temas e atmosferas sonoras de ENTRE LINHAS.</p>
                        <button class="btn-mini neutral" data-jukebox-stop type="button">Restaurar Áudio da Cena</button>
                      </div>
                      <div class="jukebox-list">
                        ${jukeboxTracks
                          .map(
                            (t) => `
                          <div class="jukebox-row">
                            <div class="jukebox-info">
                              <span class="jukebox-title">${escapeHtml(t.title)}</span>
                              <span class="jukebox-sub">${escapeHtml(t.subtitle)}</span>
                            </div>
                            <button
                              class="btn-mini"
                              data-jukebox-play="${t.id}"
                              data-jukebox-env="${t.env}"
                              data-jukebox-atmo="${t.atmosphere}"
                              type="button"
                            >Tocar</button>
                          </div>`,
                          )
                          .join('')}
                      </div>
                    </div>`
                  : `<div class="gallery-grid" role="tabpanel">${renderCards(activeGalleryTab)}</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  if (activeModal === 'reflection' && gameState) {
    const currentNode = getNode(gameState.currentNodeId);

    if (currentNode.endingId) {
      const endingMeta = ENDING_META[currentNode.endingId];
      const recapItemsHtml = buildEndingRecapItems(gameState)
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('');

      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card ending-epilogue-card ${endingMeta.toneClass}" role="dialog" aria-modal="true" aria-label="${escapeHtml(endingMeta.title)}">
          <div class="modal-head">
            <div>
              <span class="ending-epilogue-kicker">FINAL DESBLOQUEADO · ATO V</span>
              <h2 class="modal-title">${escapeHtml(endingMeta.title)}</h2>
            </div>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">${escapeHtml(endingMeta.lead)}</p>
            <p class="ending-epilogue-summary">${escapeHtml(endingMeta.summary)}</p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${recapItemsHtml}</ul>
            <div class="reflection-actions">
              <button class="btn-primary" data-open-credits type="button">Ver Créditos Finais →</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    if (typeof currentNode.endOfChapter === 'number') {
      const capNum = currentNode.endOfChapter;
      const meta = CHAPTER_META[capNum];
      const nextCap = capNum + 1;
      const nextMeta = nextCap <= DEMO_MAX_CHAPTER ? CHAPTER_META[nextCap] : undefined;
      const genericProseItems = buildGenericChapterReflectionProse(gameState, capNum)
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('');

      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Capítulo ${capNum}">
          <div class="modal-head">
            <h2 class="modal-title">Capítulo ${capNum} concluído${meta ? ` — ${escapeHtml(meta.title)}` : ''}</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              ${escapeHtml(meta?.synopsis ?? `O Capítulo ${capNum} se encerra com as escolhas e silêncios que você sustentou até aqui.`)}
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${genericProseItems}</ul>
            ${meta ? `<p class="slot-meta">${escapeHtml(meta.actLabel)} · Capítulo ${capNum} concluído</p>` : ''}
            <div class="reflection-actions">
              ${
                nextMeta
                  ? `<button class="btn-primary" data-continue-chapter="${nextCap}" type="button">Continuar para o Capítulo ${nextCap} →</button>
              <button class="btn-secondary" data-open-credits type="button">Ver Créditos →</button>`
                  : `<button class="btn-primary" data-open-credits type="button">Ver Créditos →</button>`
              }
              <button class="btn-secondary" data-restart-chapter="${capNum}" type="button">Recomeçar Capítulo ${capNum}</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    const isAct7End = Boolean(currentNode.isEndOfAct7);
    const isAct6End = Boolean(currentNode.isEndOfAct6);
    const isAct5End = Boolean(currentNode.isEndOfAct5);
    const isAct4End = Boolean(currentNode.isEndOfAct4);
    const isAct3End = Boolean(currentNode.isEndOfAct3);
    const isAct2End = Boolean(currentNode.isEndOfAct2);
    const proseItems = (
      isAct7End
        ? buildAct7ReflectionProse(gameState)
        : isAct6End
          ? buildAct6ReflectionProse(gameState)
          : isAct5End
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

    if (isAct7End) {
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Capítulo 7">
          <div class="modal-head">
            <h2 class="modal-title">Fim do Capítulo 7 — O Outro Lado da Porta</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Entre a testemunha silenciosa dentro de casa, a encruzilhada à beira do rio e dois toques na madeira à meia-noite, o limite entre o que é medo seu e o que responde do lado de fora ficou fino demais.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <p class="slot-meta">${
              DEMO_MAX_CHAPTER >= 8
                ? 'Ato II · O Ruído Sob a Pele (Capítulo 7 concluído · Capítulo 8 disponível)'
                : 'Ato II · O Ruído Sob a Pele (Capítulo 7 concluído)'
            }</p>
            <div class="reflection-actions">
              ${
                DEMO_MAX_CHAPTER >= 8
                  ? `<button class="btn-primary" data-continue-chapter="8" type="button">Continuar para o Capítulo 8 →</button>
              <button class="btn-secondary" data-open-credits type="button">Ver Créditos →</button>`
                  : `<button class="btn-primary" data-open-credits type="button">Ver Créditos →</button>`
              }
              <button class="btn-secondary" data-restart-act7 type="button">Recomeçar Capítulo 7</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    if (isAct6End) {
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="Reflexão do Capítulo 6">
          <div class="modal-head">
            <h2 class="modal-title">Fim do Capítulo 6 — Conversa Pela Metade</h2>
            <button class="modal-close" data-close-modal type="button">Fechar</button>
          </div>
          <div class="modal-body">
            <p class="reflection-lead">
              Na abertura do Ato II, o ruído sob a pele deixou de ser apenas sussurro no quarto: atravessou a cozinha dos seus pais, o corredor do College e o vínculo que você tenta manter inteiro.
            </p>
            <div class="reflection-divider" aria-hidden="true"></div>
            <ul class="reflection-list">${proseItems}</ul>
            <p class="slot-meta">${
              DEMO_MAX_CHAPTER >= 7
                ? 'Ato II · O Ruído Sob a Pele (Capítulo 6 concluído · Capítulo 7 disponível)'
                : 'Ato II · O Ruído Sob a Pele (Capítulo 6 concluído)'
            }</p>
            <div class="reflection-actions">
              ${
                DEMO_MAX_CHAPTER >= 7
                  ? `<button class="btn-primary" data-continue-act7 type="button">Continuar para o Capítulo 7 →</button>
              <button class="btn-secondary" data-open-credits type="button">Ver Créditos →</button>`
                  : `<button class="btn-primary" data-open-credits type="button">Ver Créditos →</button>`
              }
              <button class="btn-secondary" data-restart-act6 type="button">Recomeçar Capítulo 6</button>
              <button class="btn-secondary" data-return-title type="button">Voltar ao Menu</button>
            </div>
          </div>
        </div>
      </div>
    `;
    }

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
            <p class="slot-meta">${
              DEMO_MAX_CHAPTER >= 6
                ? 'Fim do Ato I (Capítulos 1–5) · Ato II — O Ruído Sob a Pele disponível'
                : 'Fim do Ato I (Capítulos 1–5) · Ato II — O Ruído Sob a Pele em produção'
            }</p>
            <div class="reflection-actions">
              ${
                DEMO_MAX_CHAPTER >= 6
                  ? `<button class="btn-primary" data-continue-act6 type="button">Continuar para o Ato II (Capítulo 6) →</button>
              <button class="btn-secondary" data-open-credits type="button">Ver Créditos →</button>`
                  : `<button class="btn-primary" data-open-credits type="button">Ver Créditos →</button>`
              }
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
        <h1 class="intro-studio-title">MARGEM STUDIO</h1>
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
          <span class="demo-badge">${
            DEMO_MAX_CHAPTER >= 25
              ? 'COMPLETO · CAPS 1–25'
              : DEMO_MAX_CHAPTER >= 7
                ? 'ATO I–II · CAPS 1–7'
                : DEMO_MAX_CHAPTER >= 6
                  ? 'ATO I–II · CAPS 1–6'
                  : DEMO_MAX_CHAPTER <= 3
                    ? 'DEMO · PARTES 1–3'
                    : 'ATO I · CAPS 1–5'
          }</span>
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
      const isSabotageTarget = node.sabotagedChoice?.choiceId === choice.id;
      const isSabotageLocked =
        isSabotageTarget && !isSabotagedChoiceUnlocked(node.id, choice.id);
      const isSabotageRecovered =
        isSabotageTarget && isSabotagedChoiceUnlocked(node.id, choice.id);
      const choiceClass = [
        'choice-card',
        isBreatheInterference && !isSabotageTarget
          ? isNegative
            ? 'aura-pushed'
            : 'aura-obscured'
          : '',
        isWiresInterference && isNegative ? 'aura-pushed' : '',
        isSabotageLocked ? 'is-sabotaged-choice is-corrupted' : '',
        isSabotageRecovered ? 'is-sabotage-recovered' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const honestCopy = choice.text(gameState!.gender);
      const corruptedCopy = node.sabotagedChoice?.corruptedText ?? honestCopy;
      return `
      <button
        class="${choiceClass}"
        data-choice-id="${escapeHtml(choice.id)}"
        ${isSabotageLocked ? `data-sabotaged-choice="true" data-honest-text="${escapeHtml(honestCopy)}" data-corrupted-text="${escapeHtml(corruptedCopy)}" data-hold-ms="${node.sabotagedChoice?.holdMs ?? 1200}"` : ''}
        type="button"
      >
        ${isSabotageTarget ? '<span class="sabotaged-fill" aria-hidden="true"></span>' : ''}
        <span class="choice-key">${String(idx + 1).padStart(2, '0')}</span>
        <span class="choice-content">
          <span class="choice-copy">${escapeHtml(isSabotageLocked ? corruptedCopy : honestCopy)}</span>
          ${
            isSabotageLocked
              ? '<span class="sabotaged-hint">Segure para recuperar sua voz</span>'
              : isSabotageRecovered
                ? '<span class="sabotaged-hint is-recovered">Voz recuperada — clique para confirmar</span>'
                : ''
          }
        </span>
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
      node.isEndOfAct5 ||
      node.isEndOfAct6 ||
      node.isEndOfAct7 ||
      typeof node.endOfChapter === 'number' ||
      Boolean(node.endingId),
  );
  const showChevron =
    !exploring &&
    (isActEnd || (choices.length === 0 && Boolean(node.nextNodeId)));
  const advanceHintLabel = node.endingId
    ? 'Ver Desfecho Final'
    : typeof node.endOfChapter === 'number'
      ? `Ver Reflexão do Capítulo ${node.endOfChapter}`
      : node.isEndOfAct1
        ? 'Ver Reflexão da Parte 1'
        : node.isEndOfAct2
          ? 'Ver Reflexão da Parte 2'
          : node.isEndOfAct3
            ? 'Ver Reflexão da Parte 3'
            : node.isEndOfAct4
              ? 'Ver Reflexão do Capítulo 4'
              : node.isEndOfAct5
                ? 'Ver Reflexão — Fim do Ato I'
                : node.isEndOfAct6
                  ? 'Ver Reflexão do Capítulo 6'
                  : node.isEndOfAct7
                    ? 'Ver Reflexão do Capítulo 7'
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
          <button class="tool-btn ${autoPlayEnabled ? 'is-active' : ''}" data-toggle-autoplay type="button" aria-pressed="${autoPlayEnabled ? 'true' : 'false'}" aria-label="Avanço Automático"><span>${autoPlayEnabled ? 'Auto ●' : 'Auto'}</span></button>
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
      if (
        tab === 'backdrop' ||
        tab === 'portrait' ||
        tab === 'pixel' ||
        tab === 'achievements' ||
        tab === 'jukebox'
      ) {
        activeGalleryTab = tab;
        renderStageOnlyPreserveText();
      }
    });
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-jukebox-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUiClick();
      const env = btn.dataset.jukeboxEnv as WorldEnvironment | undefined;
      const atmo = btn.dataset.jukeboxAtmo as SceneAtmosphere | undefined;
      if (env && atmo) {
        audio.setSceneAudio(env, atmo);
      }
    });
  });

  uiLayerEl.querySelector('[data-jukebox-stop]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    syncWorldToCurrentState();
  });

  uiLayerEl.querySelector('[data-toggle-autoplay]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    toggleAutoPlay();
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

  uiLayerEl.querySelector('[data-toggle-high-contrast]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    gameSettings = { ...gameSettings, highContrast: !gameSettings.highContrast };
    saveGameSettings(gameSettings);
    applyGameSettingsLive();
    renderStageOnlyPreserveText();
  });

  uiLayerEl.querySelector('[data-toggle-dyslexia-font]')?.addEventListener('click', () => {
    audio.unlock();
    audio.playUiClick();
    gameSettings = { ...gameSettings, dyslexiaFont: !gameSettings.dyslexiaFont };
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
    unlockedSabotagedChoices.clear();
    clearSabotagedHoldTimer();
    clearSeenPhoneMsgIds();
    gameState = createInitialState(gender, 'a1_00_bedroom_wake');
    screen = 'game';
    activeModal = 'none';
    triggerAchievement('first_step');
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
    gameStateGuard.seal(loaded);
    selectedGender = loaded.gender;
    screen = 'game';
    activeModal = 'none';
    recordHighestChapter(loaded.chapter);
    setWorldChapter(loaded.chapter);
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

  // Dispatch-style choice cards + Sabotaged Choice hold-to-recover mechanic
  clearSabotagedHoldTimer();
  uiLayerEl.querySelectorAll<HTMLElement>('[data-choice-id]').forEach((btn) => {
    const isSabotaged = btn.dataset.sabotagedChoice === 'true';
    if (isSabotaged && gameState) {
      const choiceId = btn.dataset.choiceId ?? '';
      const node = getNode(gameState.currentNodeId);
      const choice = getVisibleChoices(node, gameState).find((c) => c.id === choiceId);
      const copyEl = btn.querySelector<HTMLElement>('.choice-copy');
      const fillEl = btn.querySelector<HTMLElement>('.sabotaged-fill');
      const hintEl = btn.querySelector<HTMLElement>('.sabotaged-hint');
      const honestText = btn.dataset.honestText ?? '';
      const corruptedText = btn.dataset.corruptedText ?? honestText;
      const holdMs = Math.max(400, Number(btn.dataset.holdMs ?? '1200'));
      let completedDuringThisHold = false;
      let suppressNextClick = false;
      let justUnlockedAt = 0;

      const showCorrupted = () => {
        if (!gameState || isSabotagedChoiceUnlocked(node.id, choiceId)) return;
        btn.classList.add('is-corrupted');
        if (copyEl) copyEl.textContent = corruptedText;
      };

      const cancelHold = () => {
        clearSabotagedHoldTimer();
        completedDuringThisHold = false;
        suppressNextClick = false;
        btn.classList.remove('is-holding');
        if (fillEl && (!gameState || !isSabotagedChoiceUnlocked(node.id, choiceId))) {
          fillEl.style.width = '0%';
        }
      };

      btn.addEventListener('pointerenter', showCorrupted);
      btn.addEventListener('focus', showCorrupted);

      btn.addEventListener('pointerdown', (e) => {
        if (!isTrustedInput(e)) return;
        if (!gameState || !choice) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (isSabotagedChoiceUnlocked(node.id, choiceId)) return;

        audio.unlock();
        showCorrupted();
        (audio as unknown as ExtraAudioMethods).playMemoryGlitch?.();
        clearSabotagedHoldTimer();
        completedDuringThisHold = false;
        suppressNextClick = false;
        btn.classList.add('is-holding');
        const startAt = secureNow();

        const tick = () => {
          if (!btn.isConnected || !gameState) {
            clearSabotagedHoldTimer();
            return;
          }
          const progress = Math.min(1, (secureNow() - startAt) / holdMs);
          if (fillEl) {
            fillEl.style.width = `${(progress * 100).toFixed(1)}%`;
          }
          if (progress >= 1) {
            clearSabotagedHoldTimer();
            completedDuringThisHold = true;
            unlockedSabotagedChoices.add(getSabotagedKey(node.id, choiceId));
            clearedAuraNodes.add(node.id);
            triggerAchievement('voice_reclaimed');
            btn.classList.remove('is-holding', 'is-corrupted', 'is-sabotaged-choice');
            btn.classList.add('is-sabotage-recovered');
            btn.removeAttribute('data-sabotaged-choice');
            if (copyEl) copyEl.textContent = honestText;
            if (hintEl) {
              hintEl.textContent = 'Voz recuperada — clique para confirmar';
              hintEl.classList.add('is-recovered');
            }
            (audio as unknown as ExtraAudioMethods).playRomanceWarmth?.();
            return;
          }
          sabotagedHoldRaf = window.requestAnimationFrame(tick);
        };

        sabotagedHoldRaf = window.requestAnimationFrame(tick);
      });

      btn.addEventListener('pointerup', (e) => {
        if (!isTrustedInput(e)) return;
        if (completedDuringThisHold && choice) {
          completedDuringThisHold = false;
          suppressNextClick = true;
          justUnlockedAt = secureNow();
          return;
        }
        cancelHold();
      });
      btn.addEventListener('pointerleave', cancelHold);
      btn.addEventListener('pointercancel', cancelHold);

      btn.addEventListener('click', (e) => {
        if (!isTrustedInput(e)) return;
        if (!gameState || !choice) return;
        audio.unlock();
        if (suppressNextClick) {
          suppressNextClick = false;
          if (secureNow() - justUnlockedAt < 400) {
            e.preventDefault();
            return;
          }
        }
        if (!isSabotagedChoiceUnlocked(node.id, choiceId)) {
          e.preventDefault();
          showCorrupted();
          (audio as unknown as ExtraAudioMethods).playMemoryGlitch?.();
          btn.classList.remove('is-hold-nudge');
          void btn.offsetWidth;
          btn.classList.add('is-hold-nudge');
          return;
        }
        attemptChoiceSelection(choice);
      });
      return;
    }

    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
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
      if (!verifyGameStateIntegrity()) return;
      audio.playUiClick();
      const slotKey = btn.dataset.saveSlot;
      if (!slotKey) return;
      const node = getNode(gameState.currentNodeId);
      saveToSlot(slotKey, gameState, `${node.locationLabel} · ${node.timeLabel}`);
      triggerAchievement('keeper_of_records');
      hapticPulse('success', gameSettings.reducedMotion);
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
      unlockedSabotagedChoices.clear();
      clearSabotagedHoldTimer();
      gameState = loaded;
      gameStateGuard.seal(loaded);
      selectedGender = loaded.gender;
      activeModal = 'none';
      activeHotspotNote = null;
      recordHighestChapter(loaded.chapter);
      setWorldChapter(loaded.chapter);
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

  const importInput = uiLayerEl.querySelector<HTMLInputElement>('[data-import-json-input]');
  uiLayerEl.querySelector('[data-import-json]')?.addEventListener('click', () => {
    audio.playUiClick();
    importInput?.click();
  });
  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importSaveJson(text);
      if (!res.ok) {
        hapticPulse('error', gameSettings.reducedMotion);
        triggerAuraToast(res.error);
        return;
      }
      clearedAuraNodes.clear();
      exitNudgedNodes.clear();
      unlockedSabotagedChoices.clear();
      clearSabotagedHoldTimer();
      gameState = res.state;
      gameStateGuard.seal(res.state);
      selectedGender = res.state.gender;
      activeModal = 'none';
      activeHotspotNote = null;
      recordHighestChapter(res.state.chapter);
      setWorldChapter(res.state.chapter);
      const node = getNode(res.state.currentNodeId);
      autosaveGameState(res.state, `${node.locationLabel} · ${node.timeLabel}`);
      syncWorldToCurrentState();
      audio.stopVoiceLine();
      triggerVoiceForNode(node);
      render();
      startTypewriter(node.text(res.state.gender, res.state), node.speaker);
      hapticPulse('success', gameSettings.reducedMotion);
      triggerActivityToast('Registro importado e verificado com sucesso.');
    } catch {
      hapticPulse('error', gameSettings.reducedMotion);
      triggerAuraToast('Erro ao ler o arquivo de registro.');
    }
  });

  // Start new game at Act 2 directly (testing / quick jump)
  const startFreshAct2 = (gender: Gender) => {
    if (!isChapterUnlocked(2)) {
      triggerAuraToast('Conclua a Parte 1 para desbloquear a Parte 2.');
      return;
    }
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
    recordHighestChapter(2);
    setWorldChapter(2);
    playCutscene(CUTSCENES.cs_a2_week2_morning, () => {
      commitEnterNode(ACT2_START_NODE_ID, true);
      showChapterTitleCard('ATO I · CAPÍTULO 02', 'Segunda Semana', 'Dias 9–12 · Rotina & High Street');
    });
  };

  uiLayerEl.querySelectorAll('[data-start-act2]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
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
    if (!isChapterUnlocked(3)) {
      triggerAuraToast('Conclua a Parte 2 para desbloquear a Parte 3.');
      return;
    }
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
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
      startFreshAct3(selectedGender);
    });
  });

  uiLayerEl.querySelectorAll('[data-start-dream]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
      if (!isDreamUnlocked()) {
        triggerAuraToast('Conclua a Parte 3 para desbloquear o Sonho.');
        return;
      }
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
    if (!isChapterUnlocked(4)) {
      triggerAuraToast('Conclua a Parte 3 para desbloquear o Capítulo 4.');
      return;
    }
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
    markSequencePlayed('__seq_cs_a4_notebook_morning');
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    recordHighestChapter(4);
    setWorldChapter(4);
    playCutscene(CUTSCENES.cs_a4_notebook_morning, () => {
      commitEnterNode(ACT4_START_NODE_ID, true);
      showChapterTitleCard('ATO I · CAPÍTULO 04', 'O Eco no Vidro', 'Sábado · Pós-Sonho');
    });
  };

  uiLayerEl.querySelectorAll('[data-start-act4]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
      startFreshAct4(selectedGender);
    });
  });

  const startFreshAct5 = (gender: Gender) => {
    if (!isChapterUnlocked(5)) {
      triggerAuraToast('Conclua o Capítulo 4 para desbloquear o Capítulo 5.');
      return;
    }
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
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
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

  const startFreshAct6 = (gender: Gender) => {
    if (!isChapterUnlocked(6)) {
      triggerAuraToast('Conclua o Capítulo 5 para desbloquear o Capítulo 6.');
      return;
    }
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
      chapter: 6,
      day: 30,
      currentNodeId: ACT6_START_NODE_ID,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT6_START_NODE_ID, true);
    showChapterTitleCard('ATO II · CAPÍTULO 06', 'Conversa Pela Metade', 'O Ruído Sob a Pele');
  };

  uiLayerEl.querySelectorAll('[data-start-act6]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
      startFreshAct6(selectedGender);
    });
  });

  // Continue from End-of-Act-5 Reflection directly into Act 6 preserving all state
  uiLayerEl.querySelector('[data-continue-act6]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    gameState = {
      ...gameState,
      chapter: 6,
      day: Math.max(30, gameState.day),
    };
    activeModal = 'none';
    lastSyncedScreen = 'game';
    enterNode(ACT6_START_NODE_ID, false);
    showChapterTitleCard('ATO II · CAPÍTULO 06', 'Conversa Pela Metade', 'O Ruído Sob a Pele');
  });

  uiLayerEl.querySelector('[data-restart-act6]')?.addEventListener('click', () => {
    if (!gameState) {
      startFreshAct6(selectedGender);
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
        key.startsWith('a6_') ||
        key.startsWith('__seq_a6_') ||
        key.startsWith('__visited_a6_') ||
        key === 'inspected_mural_cap6' ||
        key === 'inspected_janela_corredor_cap6'
      ) {
        continue;
      }
      preservedFlags[key] = value;
    }

    const preservedHotspots = { ...gameState.inspectedHotspots };
    delete preservedHotspots.mural_cap6;
    delete preservedHotspots.janela_corredor_cap6;

    gameState = {
      ...gameState,
      chapter: 6,
      day: Math.max(30, gameState.day),
      flags: preservedFlags,
      inspectedHotspots: preservedHotspots,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT6_START_NODE_ID, false);
    showChapterTitleCard('ATO II · CAPÍTULO 06', 'Conversa Pela Metade', 'O Ruído Sob a Pele');
  });

  const startFreshAct7 = (gender: Gender) => {
    if (!isChapterUnlocked(7)) {
      triggerAuraToast('Conclua o Capítulo 6 para desbloquear o Capítulo 7.');
      return;
    }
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
      chapter: 7,
      day: 31,
      currentNodeId: ACT7_START_NODE_ID,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT7_START_NODE_ID, true);
    showChapterTitleCard('ATO II · CAPÍTULO 07', 'O Outro Lado da Porta', 'O Ruído Sob a Pele');
  };

  uiLayerEl.querySelectorAll('[data-start-act7]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
      startFreshAct7(selectedGender);
    });
  });

  // Continue from End-of-Act-6 Reflection directly into Act 7 preserving all state
  uiLayerEl.querySelector('[data-continue-act7]')?.addEventListener('click', () => {
    if (!gameState) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    gameState = {
      ...gameState,
      chapter: 7,
      day: Math.max(31, gameState.day),
    };
    activeModal = 'none';
    lastSyncedScreen = 'game';
    enterNode(ACT7_START_NODE_ID, false);
    showChapterTitleCard('ATO II · CAPÍTULO 07', 'O Outro Lado da Porta', 'O Ruído Sob a Pele');
  });

  uiLayerEl.querySelector('[data-restart-act7]')?.addEventListener('click', () => {
    if (!gameState) {
      startFreshAct7(selectedGender);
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
        key.startsWith('a7_') ||
        key.startsWith('__seq_a7_') ||
        key.startsWith('__visited_a7_') ||
        key === 'inspected_banco_cap7' ||
        key === 'inspected_agua_cap7'
      ) {
        continue;
      }
      preservedFlags[key] = value;
    }

    const preservedHotspots = { ...gameState.inspectedHotspots };
    delete preservedHotspots.banco_cap7;
    delete preservedHotspots.agua_cap7;

    gameState = {
      ...gameState,
      chapter: 7,
      day: Math.max(31, gameState.day),
      flags: preservedFlags,
      inspectedHotspots: preservedHotspots,
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    commitEnterNode(ACT7_START_NODE_ID, false);
    showChapterTitleCard('ATO II · CAPÍTULO 07', 'O Outro Lado da Porta', 'O Ruído Sob a Pele');
  });

  // Generic Chapters 8-25 jump, continue, and restart handlers
  const startFreshChapter = (chapterNum: number, gender: Gender) => {
    if (!isChapterUnlocked(chapterNum)) {
      triggerAuraToast(
        `Conclua o Capítulo ${chapterNum - 1} para desbloquear o Capítulo ${chapterNum}.`,
      );
      return;
    }
    const meta = CHAPTER_META[chapterNum];
    if (!meta) return;
    audio.unlock();
    audio.playUiClick();
    audioMixerOpen = false;
    cleanupMiniGame();
    clearActivityToast();
    clearChapterTitleCard();
    clearedAuraNodes.clear();
    exitNudgedNodes.clear();
    unlockedSabotagedChoices.clear();
    clearSabotagedHoldTimer();
    clearSeenPhoneMsgIds();
    lastDreamDissolveNode = null;
    const baseState = createAct3State(gender);
    const partner = resolveAct4Partner(baseState);
    const baseRomance = baseState.romance ?? createInitialRomanceState();
    gameState = {
      ...baseState,
      chapter: chapterNum,
      day: meta.day,
      currentNodeId: meta.startNodeId,
      flags: {
        ...baseState.flags,
        romance_namorando: true,
      },
      romance: {
        ...baseRomance,
        activePartner: partner,
        routes: {
          ...baseRomance.routes,
          [partner]: {
            ...baseRomance.routes[partner],
            stage: 'dating',
            moments: Math.max(1, baseRomance.routes[partner]?.moments ?? 0),
          },
        },
      },
    };
    screen = 'game';
    activeModal = 'none';
    lastSyncedScreen = null;
    recordHighestChapter(chapterNum);
    setWorldChapter(chapterNum);
    enterNode(meta.startNodeId, true, () => {
      showChapterTitleCard(
        `CAPÍTULO ${String(chapterNum).padStart(2, '0')}`,
        meta.title,
        meta.actLabel,
      );
    });
  };

  uiLayerEl.querySelectorAll<HTMLElement>('[data-start-chapter]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (!isTrustedInput(e)) return;
      const capNum = Number(btn.dataset.startChapter);
      if (Number.isFinite(capNum)) {
        startFreshChapter(capNum, selectedGender);
      }
    });
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-continue-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!gameState) return;
      const nextCap = Number(btn.dataset.continueChapter);
      const meta = CHAPTER_META[nextCap];
      if (!meta) return;
      audio.unlock();
      audio.playUiClick();
      audioMixerOpen = false;
      cleanupMiniGame();
      clearActivityToast();
      unlockedSabotagedChoices.clear();
      clearSabotagedHoldTimer();
      gameState = {
        ...gameState,
        chapter: nextCap,
        day: Math.max(meta.day, gameState.day),
      };
      activeModal = 'none';
      lastSyncedScreen = 'game';
      recordHighestChapter(nextCap);
      setWorldChapter(nextCap);
      enterNode(meta.startNodeId, false, () => {
        showChapterTitleCard(
          `CAPÍTULO ${String(nextCap).padStart(2, '0')}`,
          meta.title,
          meta.actLabel,
        );
      });
    });
  });

  uiLayerEl.querySelectorAll<HTMLElement>('[data-restart-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const capNum = Number(btn.dataset.restartChapter);
      const meta = CHAPTER_META[capNum];
      if (!meta) return;
      if (!gameState) {
        startFreshChapter(capNum, selectedGender);
        return;
      }
      audio.unlock();
      audio.playUiClick();
      audioMixerOpen = false;
      cleanupMiniGame();
      clearActivityToast();
      clearedAuraNodes.clear();
      exitNudgedNodes.clear();
      unlockedSabotagedChoices.clear();
      clearSabotagedHoldTimer();

      const prefix = `a${capNum}_`;
      const preservedFlags: Record<string, boolean> = {};
      for (const [key, value] of Object.entries(gameState.flags)) {
        if (
          key.startsWith(prefix) ||
          key.startsWith(`__seq_${prefix}`) ||
          key.startsWith(`__visited_${prefix}`)
        ) {
          continue;
        }
        preservedFlags[key] = value;
      }

      gameState = {
        ...gameState,
        chapter: capNum,
        day: Math.max(meta.day, gameState.day),
        flags: preservedFlags,
      };
      screen = 'game';
      activeModal = 'none';
      lastSyncedScreen = null;
      commitEnterNode(meta.startNodeId, false);
      showChapterTitleCard(
        `CAPÍTULO ${String(capNum).padStart(2, '0')}`,
        meta.title,
        meta.actLabel,
      );
    });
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
    recordHighestChapter(4);
    setWorldChapter(4);
    if (!gameState.flags['__seq_cs_a4_notebook_morning']) {
      markSequencePlayed('__seq_cs_a4_notebook_morning');
      playCutscene(CUTSCENES.cs_a4_notebook_morning, () => {
        commitEnterNode(ACT4_START_NODE_ID, false);
        showChapterTitleCard('ATO I · CAPÍTULO 04', 'O Eco no Vidro', 'Sábado · Pós-Sonho');
      });
    } else {
      enterNode(ACT4_START_NODE_ID, false);
      showChapterTitleCard('ATO I · CAPÍTULO 04', 'O Eco no Vidro', 'Sábado · Pós-Sonho');
    }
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
    recordHighestChapter(3);
    setWorldChapter(3);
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
    recordHighestChapter(2);
    setWorldChapter(2);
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
    recordHighestChapter(2);
    setWorldChapter(2);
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

  if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    e.preventDefault();
    audio.unlock();
    audio.playUiClick();
    toggleAutoPlay();
    return;
  }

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
    if (!isTrustedInput(e)) return;
    const inRangePrompt = latestPrompts.find((p) => p.inRange);
    if (inRangePrompt) {
      e.preventDefault();
      handleWorldInteract(inRangePrompt.id);
    }
    return;
  }

  if (e.key === ' ' || e.key === 'Enter') {
    if (!isTrustedInput(e)) return;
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
    if (!isTrustedInput(e)) return;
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
    if (!isTrustedInput(e)) return;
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

const disposeGamepad = startGamepadBridge({
  onConfirm: () => {
    const active = document.activeElement as HTMLElement | null;
    if (active && active.tagName === 'BUTTON' && active.offsetParent !== null) {
      active.click();
      return;
    }
    if (screen === 'game' && activeModal === 'none') {
      handleAdvance();
    }
  },
  onCancel: () => {
    if (activeModal !== 'none') {
      activeModal = 'none';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    } else if (phoneWidget.handleEscape()) {
      return;
    } else if (activeHotspotNote) {
      activeHotspotNote = null;
      renderStageOnlyPreserveText();
    }
  },
  onInteract: () => {
    if (screen === 'game' && activeModal === 'none') {
      const inRange = latestPrompts.find((p) => p.inRange);
      if (inRange) handleWorldInteract(inRange.id);
    }
  },
  onPhone: () => {
    if (screen === 'game' && activeModal === 'none') {
      audio.unlock();
      audio.playUiClick();
      phoneWidget.toggle();
    }
  },
  onToggleAutoPlay: () => {
    if (screen === 'game' && activeModal === 'none') {
      toggleAutoPlay();
    }
  },
  onOpenHistory: () => {
    if (screen === 'game' && activeModal === 'none') {
      activeModal = 'history';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    }
  },
  onOpenSettings: () => {
    if (activeModal === 'none') {
      activeModal = 'settings';
      syncWorldToCurrentState();
      renderStageOnlyPreserveText();
    }
  },
  onNavigate: (dir) => {
    const container =
      activeModal !== 'none'
        ? uiLayerEl?.querySelector<HTMLElement>('.modal-card')
        : uiLayerEl?.querySelector<HTMLElement>('[data-choices-container]');
    if (!container) return;
    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    );
    if (buttons.length === 0) return;
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const nextIdx =
      idx === -1 ? 0 : (idx + dir + buttons.length) % buttons.length;
    buttons[nextIdx]?.focus();
  },
});

if ((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

// Cleanup on hot reload / unload
window.addEventListener('beforeunload', () => {
  clearIntroTimers();
  clearCutsceneTimers();
  clearChapterTitleCard();
  clearAutosaveIndicator();
  clearAutoPlayTimer();
  cleanupMiniGame();
  clearActivityToast();
  disposeGamepad();
  world2d.dispose();
  audio.dispose();
});

// Initialize live 2D living room behind Title Screen
applyGameSettingsLive();
syncWorldToCurrentState();
render();
