import type { Gender, StoryNode } from './types';
import type { GraphicsPreset } from './settings';
import { buildPixelAnimFrames, type SpriteAnimFrames } from './pixelAnimator';
import {
  getCharacterEra,
  getEraHeightBonusPct,
  resolveCharacterSprite,
} from './characterEvolution';

export interface WorldGraphicsOptions {
  preset: GraphicsPreset;
  particlesEnabled: boolean;
  reducedMotion: boolean;
}

export type SceneAtmosphere = NonNullable<StoryNode['atmosphere']>;

export type WorldEnvironment =
  | 'living_room'
  | 'living_room_settled'
  | 'living_room_night'
  | 'bedroom'
  | 'bedroom_night'
  | 'corner_coffee_interior'
  | 'westbridge_street'
  | 'westbridge_street_night'
  | 'corner_coffee_mourning'
  | 'college'
  | 'college_corridor'
  | 'riverside_park'
  | 'riverside_park_dusk'
  | 'train_station_0402'
  | 'old_city_street'
  | 'library_westbridge'
  | 'kitchen_home'
  | 'kitchen_grief_night'
  | 'art_studio_maya'
  | 'rooftop_overlook';

export type NpcId =
  | 'mother'
  | 'sister'
  | 'olivia'
  | 'ethan'
  | 'maya'
  | 'father'
  | 'noah'
  | 'lucas'
  | 'chloe'
  | 'leo'
  | 'clara'
  | 'arthur';

export interface WorldNpcSpec {
  id: NpcId;
  x: number;
  z?: number;
  active?: boolean;
}

export interface WorldInteractableSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  kind: 'hotspot' | 'npc' | 'exit';
  inspected?: boolean;
}

export interface ProjectedInteractable {
  id: string;
  label: string;
  screenX: number;
  screenY: number;
  inRange: boolean;
  kind: 'hotspot' | 'npc' | 'exit';
  inspected?: boolean;
}

interface NpcRuntime {
  id: NpcId;
  el: HTMLDivElement;
  imgEl: HTMLImageElement;
  shadowEl: HTMLDivElement;
  auraEl: HTMLDivElement;
  x: number;
  z: number;
  active: boolean;
  heightPct: number;
  phaseOffset: number;
  frames: SpriteAnimFrames | null;
  frameToken: number;
  currentFrameUrl: string;
  visualScaleX: number;
  targetScaleX: 1 | -1;
  nextBlinkAt: number;
  blinkUntil: number;
  targetX: number | null;
  speedScale: number;
  walkPhase: number;
  lastStepCycle: number;
  momentumPx: number;
}

interface BeaconRuntime {
  id: string;
  el: HTMLDivElement;
  x: number;
  kind: 'hotspot' | 'npc' | 'exit';
  inspected: boolean;
}

interface RainStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface AutumnLeaf {
  x: number;
  y: number;
  size: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  rot: number;
  rotSpeed: number;
  phase: number;
  color: string;
  alpha: number;
}

interface FootstepDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export type DreamSilhouetteMode = 'off' | 'present' | 'fading';

interface DreamInkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  maxAge: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  color: string;
}

interface PlayerEchoSample {
  t: number;
  x: number;
  facing: 1 | -1;
  frameUrl: string;
}

interface CrowdWalkerRuntime {
  el: HTMLDivElement;
  xNorm: number;
  minXNorm: number;
  maxXNorm: number;
  speedNorm: number;
  dir: 1 | -1;
  phase: number;
  isChatting: boolean;
}

interface CrowdVehicleRuntime {
  el: HTMLDivElement;
  active: boolean;
  progress: number;
  duration: number;
  dir: 1 | -1;
  nextSpawnAt: number;
}

interface CrowdSteamWisp {
  el: HTMLDivElement;
  phase: number;
  baseLeftPct: number;
}

const PLAYER_MIN_X = -5.2;
const PLAYER_MAX_X = 5.2;
const PLAYER_WALK_SPEED = 2.0;
const PLAYER_RUN_SPEED = 2.9;
const INTERACT_RANGE_X = 1.35;
const AURA_ECHO_LAG_SEC = 0.4;

const STAGE_WIDTH_RATIO = 1.0; // 100% full-frame side-view stage (zero background zoom/crop)
const BG_WIDTH_RATIO = 1.0;
const CROWD_WIDTH_RATIO = 1.0;
const FG_WIDTH_RATIO = 1.08;
const STAGE_MARGIN_RATIO = 0.06;
const FLOOR_LINE_RATIO = 0.94; // Default fallback floor line
const PROTAGONIST_HEIGHT_PCT = 45; // Balanced HD pixel-art character height scaled per environment

interface EnvScaleProfile {
  charScaleMul: number;
  floorLineRatio: number;
  bgParallax: number;
  bgWidthRatio: number;
  walkMinX: number;
  walkMaxX: number;
}

// Per-environment calibration measured directly against all 20 bg_*.png artworks:
// - bgParallax = 1.0 & bgWidthRatio = STAGE_WIDTH_RATIO (1.0) lock feet 1:1 to the floor plane (zero sliding/floating)
// - charScaleMul scales characters to match real doors, sofas, benches, lockers & storefronts
// - floorLineRatio anchors feet onto the real floor/sidewalk/path of each background
// - walkMinX / walkMaxX keep characters on walkable ground (never on river water, beds, or inside lockers)
const ENV_SCALE_PROFILES: Record<WorldEnvironment, EnvScaleProfile> = {
  living_room: {
    charScaleMul: 1.12,
    floorLineRatio: 0.955,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  living_room_settled: {
    charScaleMul: 1.12,
    floorLineRatio: 0.95,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  living_room_night: {
    charScaleMul: 1.12,
    floorLineRatio: 0.95,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  bedroom: {
    charScaleMul: 1.08,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  bedroom_night: {
    charScaleMul: 1.10,
    floorLineRatio: 0.95,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  corner_coffee_interior: {
    charScaleMul: 1.10,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  college_corridor: {
    charScaleMul: 1.08,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.5,
    walkMaxX: 4.5,
  },
  westbridge_street: {
    charScaleMul: 0.88,
    floorLineRatio: 0.92,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.6,
    walkMaxX: 4.6,
  },
  westbridge_street_night: {
    charScaleMul: 0.90,
    floorLineRatio: 0.925,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.6,
    walkMaxX: 4.6,
  },
  corner_coffee_mourning: {
    charScaleMul: 0.90,
    floorLineRatio: 0.925,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.6,
    walkMaxX: 4.6,
  },
  college: {
    charScaleMul: 0.92,
    floorLineRatio: 0.935,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.6,
    walkMaxX: 4.6,
  },
  riverside_park: {
    charScaleMul: 0.96,
    floorLineRatio: 0.94,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.6,
    walkMaxX: 4.6,
  },
  riverside_park_dusk: {
    charScaleMul: 0.96,
    floorLineRatio: 0.94,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.6,
    walkMaxX: 4.6,
  },
  kitchen_home: {
    charScaleMul: 1.08,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  kitchen_grief_night: {
    charScaleMul: 1.08,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  library_westbridge: {
    charScaleMul: 1.08,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  art_studio_maya: {
    charScaleMul: 1.08,
    floorLineRatio: 0.945,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.4,
    walkMaxX: 4.4,
  },
  train_station_0402: {
    charScaleMul: 0.92,
    floorLineRatio: 0.93,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.5,
    walkMaxX: 4.5,
  },
  old_city_street: {
    charScaleMul: 0.92,
    floorLineRatio: 0.93,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.5,
    walkMaxX: 4.5,
  },
  rooftop_overlook: {
    charScaleMul: 0.92,
    floorLineRatio: 0.93,
    bgParallax: 1.0,
    bgWidthRatio: STAGE_WIDTH_RATIO,
    walkMinX: -4.5,
    walkMaxX: 4.5,
  },
};

const CROWD_PARALLAX_FACTOR = 0.62;
const ACTORS_PARALLAX_FACTOR = 1.0;
const FG_PARALLAX_FACTOR = 1.45;

const ENV_BG_PATHS: Record<WorldEnvironment, string> = {
  living_room: './art/bg_living_room.png',
  living_room_settled: './art/bg_living_room_settled.png',
  living_room_night: './art/bg_living_room_night.png',
  bedroom: './art/bg_bedroom.png',
  bedroom_night: './art/bg_bedroom_night.png',
  corner_coffee_interior: './art/bg_corner_coffee_interior.png',
  westbridge_street: './art/bg_westbridge_street.png',
  westbridge_street_night: './art/bg_westbridge_street_night.png',
  corner_coffee_mourning: './art/bg_corner_coffee_mourning.png',
  college: './art/bg_college.png',
  college_corridor: './art/bg_college_corridor.png',
  riverside_park: './art/bg_riverside_park.png',
  riverside_park_dusk: './art/bg_riverside_park_dusk.png',
  train_station_0402: './art/bg_train_station_0402.png',
  old_city_street: './art/bg_old_city_street.png',
  library_westbridge: './art/bg_library_westbridge.png',
  kitchen_home: './art/bg_kitchen_home.png',
  kitchen_grief_night: './art/bg_kitchen_grief_night.png',
  art_studio_maya: './art/bg_art_studio_maya.png',
  rooftop_overlook: './art/bg_rooftop_overlook.png',
};

const NPC_HEIGHT_PCTS: Record<NpcId, number> = {
  mother: 47,
  olivia: 47,
  sister: 43,
  ethan: 48,
  maya: 45,
  father: 49,
  noah: 47,
  lucas: 45,
  chloe: 47,
  leo: 46,
  clara: 48,
  arthur: 49,
};

function isOutdoorEnvironment(env: WorldEnvironment): boolean {
  return (
    env === 'westbridge_street' ||
    env === 'westbridge_street_night' ||
    env === 'corner_coffee_mourning' ||
    env === 'college' ||
    env === 'riverside_park' ||
    env === 'riverside_park_dusk' ||
    env === 'train_station_0402' ||
    env === 'old_city_street' ||
    env === 'rooftop_overlook'
  );
}

function getFootstepSurface(env: WorldEnvironment): 'wood' | 'street' | 'stone' {
  if (
    env === 'living_room' ||
    env === 'living_room_settled' ||
    env === 'living_room_night' ||
    env === 'bedroom' ||
    env === 'bedroom_night' ||
    env === 'corner_coffee_interior' ||
    env === 'kitchen_home' ||
    env === 'kitchen_grief_night' ||
    env === 'library_westbridge' ||
    env === 'art_studio_maya'
  ) {
    return 'wood';
  }
  if (
    env === 'westbridge_street' ||
    env === 'westbridge_street_night' ||
    env === 'corner_coffee_mourning' ||
    env === 'riverside_park' ||
    env === 'train_station_0402' ||
    env === 'old_city_street' ||
    env === 'rooftop_overlook'
  ) {
    return 'street';
  }
  return 'stone';
}

const W2D_STYLE_ID = 'w2d-stage-styles';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function ensureStageStyles(): void {
  if (document.getElementById(W2D_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = W2D_STYLE_ID;
  style.textContent = `
    .w2d-stage {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #0d1118;
      z-index: 1;
      user-select: none;
      touch-action: none;
    }

    .w2d-camera-rig {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transform-origin: 50% 50%;
      will-change: transform;
      transform: scale(1);
    }

    .w2d-bg-layer,
    .w2d-crowd-layer,
    .w2d-actors-layer,
    .w2d-fg-layer {
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      will-change: transform;
      transform: translate3d(0, 0, 0);
    }

    .w2d-bg-layer {
      z-index: 1;
      overflow: hidden;
      transition: filter 0.7s ease;
    }

    .w2d-crowd-layer {
      z-index: 2;
      overflow: hidden;
      pointer-events: none;
      transition: opacity 0.7s ease;
    }

    .w2d-stage[data-atmosphere="quiet-offscreen"] .w2d-crowd-layer,
    .w2d-stage[data-atmosphere="subtle-aura"] .w2d-crowd-layer {
      opacity: 0.44;
    }

    .w2d-crowd-walker {
      display: none;
    }

    .w2d-crowd-walker svg {
      display: block;
      height: 100%;
      width: auto;
    }

    .w2d-crowd-vehicle {
      display: none;
    }

    .w2d-crowd-vehicle svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .w2d-cafe-glow {
      position: absolute;
      bottom: 24%;
      left: 26%;
      width: 16%;
      height: 22%;
      border-radius: 50%;
      background: radial-gradient(
        ellipse at center,
        rgba(248, 192, 114, 0.24) 0%,
        rgba(244, 174, 92, 0.08) 54%,
        rgba(244, 174, 92, 0) 100%
      );
      pointer-events: none;
      will-change: opacity, transform;
    }

    .w2d-cafe-steam {
      position: absolute;
      bottom: 43%;
      width: 10px;
      height: 20px;
      border-radius: 50%;
      background: radial-gradient(
        circle at center,
        rgba(232, 224, 212, 0.26) 0%,
        rgba(232, 224, 212, 0) 76%
      );
      pointer-events: none;
      will-change: transform, opacity;
    }

    .w2d-lamp-glow {
      position: absolute;
      bottom: 26%;
      left: 73%;
      width: 22%;
      height: 36%;
      border-radius: 50%;
      background: radial-gradient(
        ellipse at center,
        rgba(255, 206, 134, 0.22) 0%,
        rgba(246, 178, 96, 0.08) 48%,
        rgba(246, 178, 96, 0) 100%
      );
      pointer-events: none;
      will-change: opacity, transform;
    }

    .w2d-bg-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center bottom;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      opacity: 0;
      transition: opacity 0.65s ease;
      pointer-events: none;
    }

    .w2d-bg-img.is-visible {
      opacity: 1;
    }

    .w2d-bg-grade {
      position: absolute;
      inset: 0;
      pointer-events: none;
      transition: background 0.7s ease, opacity 0.7s ease;
    }

    /* Atmospheric color grading per atmosphere */
    .w2d-stage[data-atmosphere="warm-morning"] .w2d-bg-layer {
      filter: brightness(1.02) contrast(1.02);
    }
    .w2d-stage[data-atmosphere="warm-morning"] .w2d-bg-grade {
      background: rgba(255, 224, 178, 0.06);
    }

    .w2d-stage[data-atmosphere="overcast-street"] .w2d-bg-layer {
      filter: saturate(0.95) brightness(1.01) contrast(1.02);
    }
    .w2d-stage[data-atmosphere="overcast-street"] .w2d-bg-grade {
      background: linear-gradient(180deg, rgba(124, 160, 198, 0.08) 0%, rgba(18, 24, 34, 0.1) 100%);
    }

    .w2d-stage[data-atmosphere="autumn-college"] .w2d-bg-layer {
      filter: saturate(1.04) brightness(1.01) contrast(1.02);
    }
    .w2d-stage[data-atmosphere="autumn-college"] .w2d-bg-grade {
      background: linear-gradient(180deg, rgba(235, 166, 98, 0.08) 0%, rgba(20, 22, 30, 0.08) 100%);
    }

    .w2d-stage[data-atmosphere="quiet-offscreen"] .w2d-bg-layer {
      filter: saturate(0.68) brightness(0.8) contrast(1.05);
    }
    .w2d-stage[data-atmosphere="quiet-offscreen"] .w2d-bg-grade {
      background: radial-gradient(circle at 50% 45%, rgba(24, 30, 44, 0.24), rgba(10, 12, 18, 0.54) 90%);
    }

    .w2d-stage[data-atmosphere="subtle-aura"] .w2d-bg-layer {
      filter: saturate(0.76) brightness(0.82) contrast(1.08);
    }
    .w2d-stage[data-atmosphere="subtle-aura"] .w2d-bg-grade {
      background: linear-gradient(180deg, rgba(64, 82, 118, 0.22) 0%, rgba(9, 12, 18, 0.52) 100%);
    }

    /* Dream-night deep cold palette (#08090D, #191B24, #788C9E) */
    .w2d-stage[data-atmosphere="dream-night"] .w2d-bg-layer {
      filter: saturate(0.32) brightness(0.42) contrast(1.18) hue-rotate(8deg);
    }
    .w2d-stage[data-atmosphere="dream-night"] .w2d-bg-grade {
      background:
        linear-gradient(180deg, rgba(8, 9, 13, 0.72) 0%, rgba(25, 27, 36, 0.48) 54%, rgba(8, 9, 13, 0.84) 100%),
        radial-gradient(ellipse at 50% 56%, rgba(120, 140, 158, 0.14) 0%, rgba(8, 9, 13, 0.58) 78%);
    }
    .w2d-stage[data-atmosphere="dream-night"] .w2d-crowd-layer {
      opacity: 0.18;
    }
    .w2d-stage[data-atmosphere="dream-night"] .w2d-cafe-glow,
    .w2d-stage[data-atmosphere="dream-night"] .w2d-cafe-steam,
    .w2d-stage[data-atmosphere="dream-night"] .w2d-lamp-glow {
      display: none;
    }
    .w2d-stage[data-atmosphere="dream-night"] .w2d-player .w2d-sprite {
      filter: saturate(0.62) brightness(0.76) contrast(1.08) drop-shadow(0 6px 14px rgba(8, 9, 13, 0.75));
    }

    .w2d-dream-pools {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.7s ease;
    }
    .w2d-stage[data-atmosphere="dream-night"] .w2d-dream-pools {
      opacity: 1;
    }
    .w2d-stage[data-atmosphere="dream-night"][data-env="westbridge_street"] .w2d-dream-pools,
    .w2d-stage[data-atmosphere="dream-night"][data-env="westbridge_street_night"] .w2d-dream-pools,
    .w2d-stage[data-atmosphere="dream-night"][data-env="corner_coffee_mourning"] .w2d-dream-pools {
      background:
        radial-gradient(ellipse 14% 48% at 22% 58%, rgba(120, 140, 158, 0.24) 0%, rgba(25, 27, 36, 0.08) 55%, rgba(8, 9, 13, 0) 100%),
        radial-gradient(ellipse 16% 52% at 54% 60%, rgba(120, 140, 158, 0.20) 0%, rgba(25, 27, 36, 0.06) 58%, rgba(8, 9, 13, 0) 100%),
        radial-gradient(ellipse 14% 44% at 83% 58%, rgba(120, 140, 158, 0.16) 0%, rgba(8, 9, 13, 0) 100%);
    }
    .w2d-stage[data-atmosphere="dream-night"][data-env="college_corridor"] .w2d-dream-pools {
      background:
        radial-gradient(ellipse 15% 58% at 26% 54%, rgba(120, 140, 158, 0.18) 0%, rgba(25, 27, 36, 0.06) 58%, rgba(8, 9, 13, 0) 100%),
        radial-gradient(ellipse 15% 58% at 56% 54%, rgba(120, 140, 158, 0.15) 0%, rgba(25, 27, 36, 0.05) 58%, rgba(8, 9, 13, 0) 100%),
        radial-gradient(ellipse 14% 52% at 84% 55%, rgba(120, 140, 158, 0.12) 0%, rgba(8, 9, 13, 0) 100%);
    }

    .w2d-dream-vignette {
      position: absolute;
      inset: 0;
      z-index: 6;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.7s ease;
      background:
        linear-gradient(90deg, rgba(8, 9, 13, 0.90) 0%, rgba(8, 9, 13, 0.34) 18%, rgba(8, 9, 13, 0.04) 50%, rgba(8, 9, 13, 0.34) 82%, rgba(8, 9, 13, 0.92) 100%),
        radial-gradient(ellipse at 50% 52%, rgba(25, 27, 36, 0) 36%, rgba(8, 9, 13, 0.82) 100%);
    }
    .w2d-stage[data-atmosphere="dream-night"] .w2d-dream-vignette {
      opacity: 1;
    }

    .w2d-dream-silhouette {
      position: absolute;
      bottom: var(--w2d-floor-bottom, 6%);
      left: 0;
      height: 58vh;
      width: auto;
      aspect-ratio: 240 / 440;
      z-index: 4;
      pointer-events: none;
      display: none;
      will-change: transform, opacity;
    }

    .w2d-actors-layer {
      z-index: 3;
      pointer-events: none;
    }

    .w2d-player {
      z-index: 12;
    }

    .w2d-ground-strip {
      display: none;
    }

    .w2d-actor {
      position: absolute;
      bottom: var(--w2d-floor-bottom, 6%);
      left: 0;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: none;
      will-change: transform;
    }

    .w2d-contact-shadow {
      position: absolute;
      bottom: -6px;
      left: 50%;
      width: 78%;
      height: 18px;
      transform: translate3d(-50%, 0, 0);
      border-radius: 50%;
      background: radial-gradient(
        ellipse at center,
        rgba(6, 8, 14, 0.72) 0%,
        rgba(6, 8, 14, 0.38) 54%,
        rgba(6, 8, 14, 0) 100%
      );
      pointer-events: none;
      will-change: transform, opacity;
    }

    .w2d-sprite {
      position: relative;
      height: 100%;
      width: auto;
      display: block;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      transform-origin: 50% 94%;
      will-change: transform, filter;
      filter: drop-shadow(0 6px 12px rgba(6, 8, 14, 0.40));
      transition: filter 0.35s ease;
    }

    /* Per-environment lighting integration so sprites belong in the room/street */
    .w2d-stage[data-env="living_room"] .w2d-sprite,
    .w2d-stage[data-env="bedroom"] .w2d-sprite,
    .w2d-stage[data-env="kitchen_home"] .w2d-sprite {
      filter: sepia(0.08) saturate(0.95) brightness(0.97) drop-shadow(0 7px 14px rgba(14, 10, 8, 0.44));
    }
    .w2d-stage[data-env="kitchen_grief_night"] .w2d-sprite {
      filter: brightness(0.84) contrast(1.06) saturate(0.85) drop-shadow(0 7px 14px rgba(4, 6, 12, 0.56));
    }
    .w2d-stage[data-env="living_room_settled"] .w2d-sprite,
    .w2d-stage[data-env="corner_coffee_interior"] .w2d-sprite,
    .w2d-stage[data-env="library_westbridge"] .w2d-sprite,
    .w2d-stage[data-env="art_studio_maya"] .w2d-sprite {
      filter: sepia(0.08) saturate(0.95) brightness(0.96) drop-shadow(0 7px 14px rgba(14, 10, 8, 0.44));
    }
    .w2d-stage[data-env="living_room_night"] .w2d-sprite {
      filter: sepia(0.08) saturate(0.92) brightness(0.92) drop-shadow(0 7px 14px rgba(10, 8, 8, 0.48));
    }
    .w2d-stage[data-env="bedroom_night"] .w2d-sprite {
      filter: saturate(0.74) brightness(0.84) contrast(1.06) drop-shadow(0 7px 14px rgba(6, 8, 16, 0.56));
    }
    .w2d-stage[data-env="college_corridor"] .w2d-sprite {
      filter: saturate(0.92) contrast(1.03) brightness(0.96) drop-shadow(0 7px 13px rgba(8, 10, 14, 0.42));
    }
    .w2d-stage[data-env="westbridge_street"] .w2d-sprite,
    .w2d-stage[data-env="college"] .w2d-sprite,
    .w2d-stage[data-env="riverside_park"] .w2d-sprite,
    .w2d-stage[data-env="old_city_street"] .w2d-sprite {
      filter: saturate(0.90) brightness(0.95) drop-shadow(0 6px 12px rgba(6, 9, 14, 0.40));
    }
    .w2d-stage[data-env="westbridge_street_night"] .w2d-sprite,
    .w2d-stage[data-env="corner_coffee_mourning"] .w2d-sprite,
    .w2d-stage[data-env="train_station_0402"] .w2d-sprite {
      filter: saturate(0.82) brightness(0.84) contrast(1.06) drop-shadow(0 7px 14px rgba(4, 6, 12, 0.56));
    }
    .w2d-stage[data-env="riverside_park_dusk"] .w2d-sprite,
    .w2d-stage[data-env="rooftop_overlook"] .w2d-sprite {
      filter: sepia(0.06) saturate(0.88) brightness(0.88) drop-shadow(0 6px 12px rgba(8, 8, 14, 0.46));
    }

    .w2d-npc.is-active .w2d-sprite {
      filter:
        drop-shadow(0 0 10px rgba(235, 196, 138, 0.42))
        drop-shadow(0 6px 14px rgba(6, 8, 14, 0.45));
    }

    .w2d-npc-aura-echo {
      position: absolute;
      inset: 0;
      left: 50%;
      height: 100%;
      width: 66%;
      transform: translate3d(-50%, 0, 0) scaleX(0.92);
      border-radius: 45% 45% 18% 18%;
      background: radial-gradient(
        ellipse at 50% 42%,
        rgba(8, 12, 20, 0.48) 0%,
        rgba(8, 12, 20, 0.18) 65%,
        rgba(8, 12, 20, 0) 100%
      );
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.6s ease;
    }

    .w2d-stage[data-atmosphere="subtle-aura"] .w2d-npc-aura-echo {
      opacity: 0.72;
    }

    .w2d-stage-aura-silhouette {
      position: absolute;
      bottom: 8%;
      left: 0;
      height: 47vh;
      width: auto;
      z-index: 4;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      transform-origin: 50% 94%;
      filter: saturate(0.14) brightness(0.18) contrast(1.4) drop-shadow(0 0 6px rgba(221, 234, 242, 0.35));
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.75s ease;
      will-change: opacity, transform;
    }

    .w2d-beacon {
      position: absolute;
      bottom: 7.5%;
      width: 34px;
      height: 11px;
      border-radius: 50%;
      transform: translate3d(-50%, 0, 0);
      border: 1.5px solid rgba(244, 200, 124, 0.65);
      background: radial-gradient(
        ellipse at center,
        rgba(244, 200, 124, 0.22) 0%,
        rgba(244, 200, 124, 0) 75%
      );
      pointer-events: none;
      will-change: transform, opacity;
    }

    .w2d-beacon.is-exit {
      border-color: rgba(158, 197, 232, 0.72);
      background: radial-gradient(
        ellipse at center,
        rgba(158, 197, 232, 0.26) 0%,
        rgba(158, 197, 232, 0) 75%
      );
    }

    .w2d-beacon.is-inspected {
      opacity: 0.28;
    }

    .w2d-particles {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 4;
      pointer-events: none;
    }

    .w2d-fg-layer {
      z-index: 5;
      pointer-events: none;
      overflow: hidden;
      transition: background 0.7s ease;
    }

    /* Atmospheric edge framing per palette — warm interior vs cool street/park (no SVG, no blur) */
    .w2d-stage[data-env="living_room"] .w2d-fg-layer,
    .w2d-stage[data-env="living_room_settled"] .w2d-fg-layer,
    .w2d-stage[data-env="bedroom"] .w2d-fg-layer,
    .w2d-stage[data-env="corner_coffee_interior"] .w2d-fg-layer,
    .w2d-stage[data-env="kitchen_home"] .w2d-fg-layer,
    .w2d-stage[data-env="library_westbridge"] .w2d-fg-layer,
    .w2d-stage[data-env="art_studio_maya"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(16, 11, 8, 0.56) 0%, rgba(22, 15, 11, 0.24) 16%, rgba(22, 15, 11, 0) 27%),
        linear-gradient(270deg, rgba(16, 11, 8, 0.56) 0%, rgba(22, 15, 11, 0.24) 16%, rgba(22, 15, 11, 0) 27%);
    }

    .w2d-stage[data-env="living_room_night"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(11, 8, 7, 0.66) 0%, rgba(16, 12, 9, 0.30) 17%, rgba(16, 12, 9, 0) 28%),
        linear-gradient(270deg, rgba(11, 8, 7, 0.66) 0%, rgba(16, 12, 9, 0.30) 17%, rgba(16, 12, 9, 0) 28%);
    }

    .w2d-stage[data-env="bedroom_night"] .w2d-fg-layer,
    .w2d-stage[data-env="kitchen_grief_night"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(6, 9, 17, 0.70) 0%, rgba(9, 13, 24, 0.34) 18%, rgba(9, 13, 24, 0) 30%),
        linear-gradient(270deg, rgba(6, 9, 17, 0.70) 0%, rgba(9, 13, 24, 0.34) 18%, rgba(9, 13, 24, 0) 30%);
    }

    .w2d-stage[data-env="college_corridor"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(13, 14, 20, 0.52) 0%, rgba(18, 20, 28, 0.22) 16%, rgba(18, 20, 28, 0) 26%),
        linear-gradient(270deg, rgba(13, 14, 20, 0.52) 0%, rgba(18, 20, 28, 0.22) 16%, rgba(18, 20, 28, 0) 26%);
    }

    .w2d-stage[data-env="westbridge_street"] .w2d-fg-layer,
    .w2d-stage[data-env="riverside_park"] .w2d-fg-layer,
    .w2d-stage[data-env="college"] .w2d-fg-layer,
    .w2d-stage[data-env="old_city_street"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(7, 11, 18, 0.58) 0%, rgba(11, 16, 26, 0.25) 16%, rgba(11, 16, 26, 0) 27%),
        linear-gradient(270deg, rgba(7, 11, 18, 0.58) 0%, rgba(11, 16, 26, 0.25) 16%, rgba(11, 16, 26, 0) 27%);
    }

    .w2d-stage[data-env="westbridge_street_night"] .w2d-fg-layer,
    .w2d-stage[data-env="corner_coffee_mourning"] .w2d-fg-layer,
    .w2d-stage[data-env="train_station_0402"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(5, 8, 15, 0.72) 0%, rgba(9, 13, 23, 0.34) 18%, rgba(9, 13, 23, 0) 29%),
        linear-gradient(270deg, rgba(5, 8, 15, 0.72) 0%, rgba(9, 13, 23, 0.34) 18%, rgba(9, 13, 23, 0) 29%);
    }

    .w2d-stage[data-env="riverside_park_dusk"] .w2d-fg-layer,
    .w2d-stage[data-env="rooftop_overlook"] .w2d-fg-layer {
      background:
        linear-gradient(90deg, rgba(13, 10, 18, 0.62) 0%, rgba(20, 15, 24, 0.28) 17%, rgba(20, 15, 24, 0) 28%),
        linear-gradient(270deg, rgba(13, 10, 18, 0.62) 0%, rgba(20, 15, 24, 0.28) 17%, rgba(20, 15, 24, 0) 28%);
    }

    /* Low-power PC mode overrides */
    .w2d-stage[data-gfx="low"] .w2d-crowd-layer {
      display: none;
    }
    .w2d-stage[data-gfx="low"] .w2d-sprite {
      filter: none !important;
    }
    .w2d-stage[data-gfx="low"] .w2d-fg-layer {
      display: none;
    }
  `;
  document.head.appendChild(style);
}

export class World2D {
  private readonly container: HTMLElement;
  private readonly stageEl: HTMLDivElement;
  private readonly cameraRigEl: HTMLDivElement;
  private readonly bgLayerEl: HTMLDivElement;
  private readonly bgImgA: HTMLImageElement;
  private readonly bgImgB: HTMLImageElement;
  private readonly bgGradeEl: HTMLDivElement;
  private readonly dreamPoolsEl: HTMLDivElement;
  private readonly dreamVignetteEl: HTMLDivElement;
  private readonly dreamCanvas: HTMLCanvasElement;
  private readonly dreamCtx: CanvasRenderingContext2D | null;
  private readonly crowdLayerEl: HTMLDivElement;
  private readonly actorsLayerEl: HTMLDivElement;
  private readonly groundStripEl: HTMLDivElement;
  private readonly auraSilhouetteEl: HTMLImageElement;
  private readonly fgLayerEl: HTMLDivElement;
  private readonly particleCanvas: HTMLCanvasElement;
  private readonly particleCtx: CanvasRenderingContext2D | null;

  private activeBgSlot: 'a' | 'b' = 'a';
  private currentBgPath = '';
  private currentEnv: WorldEnvironment = 'living_room';
  private currentAtmosphere: SceneAtmosphere = 'warm-morning';
  private crowdPopulatedEnv: WorldEnvironment | null = null;

  // Dream silhouette state
  private dreamMode: DreamSilhouetteMode = 'off';
  private dreamOpacity = 0;
  private dreamFadeElapsed = 0;
  private dreamInkParticles: DreamInkParticle[] = [];
  private dreamParticleSpawnAcc = 0;

  // Player DOM & state
  private readonly playerEl: HTMLDivElement;
  private readonly playerSpriteEl: HTMLImageElement;
  private readonly playerShadowEl: HTMLDivElement;
  private playerGender: Gender = 'fem';
  private currentChapter = 1;
  private playerFrames: SpriteAnimFrames | null = null;
  private playerFrameToken = 0;
  private playerCurrentFrameUrl = '';
  private playerX = 1.1;
  private playerFacing: 1 | -1 = 1;
  private playerTurnScaleX = 1;
  private playerMomentumPx = 0;
  private playerTargetX: number | null = null;
  private playerScriptedTargetX: number | null = null;
  private playerScriptedSpeedScale = 1;
  private walkPhase = 0;
  private playerContactShadowScale = 1;
  private playerContactShadowOpacity = 0.85;
  private playerNextBlinkAt = 3.6;
  private playerBlinkUntil = 0;
  private movementEnabled = true;
  private playerVisible = true;
  private readonly playerEchoBuffer: PlayerEchoSample[] = [];
  private auraCurrentFrameUrl = '';

  // Background crowd state
  private crowdWalkers: CrowdWalkerRuntime[] = [];
  private crowdVehicle: CrowdVehicleRuntime | null = null;
  private crowdCafeGlow: HTMLDivElement | null = null;
  private crowdSteamWisps: CrowdSteamWisp[] = [];
  private crowdLampGlow: HTMLDivElement | null = null;

  // Smooth camera pan & cutscene zoom/focus override
  private camShiftPx = 0;
  private camFocusX: number | null = null;
  private targetCamZoom = 1.0;
  private currentCamZoom = 1.0;
  private viewW = 1280;
  private viewH = 720;

  // NPCs & Interactables
  private npcRuntimes = new Map<NpcId, NpcRuntime>();
  private interactables: WorldInteractableSpec[] = [];
  private beacons = new Map<string, BeaconRuntime>();

  // Particles
  private rainStreaks: RainStreak[] = [];
  private autumnLeaves: AutumnLeaf[] = [];
  private footstepDust: FootstepDust[] = [];
  private wantsRain = false;
  private wantsLeaves = false;

  // Input & callbacks
  private readonly keysPressed = new Set<string>();
  private interactCallback: ((id: string) => void) | null = null;
  private hudUpdateCallback: ((items: ProjectedInteractable[]) => void) | null = null;
  private stepCallback: ((surface: 'wood' | 'street' | 'stone') => void) | null = null;
  private lastStepCycle = -1;
  private pointerDownPos: { x: number; y: number } | null = null;

  // Loop & lifecycle
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private elapsedTime = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private graphicsOptions: WorldGraphicsOptions = {
    preset: 'high',
    particlesEnabled: true,
    reducedMotion: false,
  };
  private lowPowerFrameAcc = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    ensureStageStyles();

    // Ensure container establishes positioning context without clobbering existing layout
    const computedPos = window.getComputedStyle(this.container).position;
    if (computedPos === 'static') {
      this.container.style.position = 'relative';
    }

    this.stageEl = document.createElement('div');
    this.stageEl.className = 'w2d-stage';
    this.stageEl.dataset.env = this.currentEnv;
    this.stageEl.dataset.atmosphere = this.currentAtmosphere;
    this.stageEl.dataset.gfx = this.graphicsOptions.preset;
    this.stageEl.dataset.reducedMotion = this.graphicsOptions.reducedMotion ? 'true' : 'false';

    this.cameraRigEl = document.createElement('div');
    this.cameraRigEl.className = 'w2d-camera-rig';

    // 1. Background Layer (0.38x pan)
    this.bgLayerEl = document.createElement('div');
    this.bgLayerEl.className = 'w2d-bg-layer';

    this.bgImgA = document.createElement('img');
    this.bgImgA.className = 'w2d-bg-img';
    this.bgImgA.alt = '';
    this.bgImgA.decoding = 'async';

    this.bgImgB = document.createElement('img');
    this.bgImgB.className = 'w2d-bg-img';
    this.bgImgB.alt = '';
    this.bgImgB.decoding = 'async';

    this.bgGradeEl = document.createElement('div');
    this.bgGradeEl.className = 'w2d-bg-grade';

    this.dreamPoolsEl = document.createElement('div');
    this.dreamPoolsEl.className = 'w2d-dream-pools';

    this.bgLayerEl.appendChild(this.bgImgA);
    this.bgLayerEl.appendChild(this.bgImgB);
    this.bgLayerEl.appendChild(this.bgGradeEl);
    this.bgLayerEl.appendChild(this.dreamPoolsEl);

    // 1.5. Distant Crowd / Environmental Life Layer (0.62x pan)
    this.crowdLayerEl = document.createElement('div');
    this.crowdLayerEl.className = 'w2d-crowd-layer';

    // 2. Midground Floor & Actors Layer (1.0x pan)
    this.actorsLayerEl = document.createElement('div');
    this.actorsLayerEl.className = 'w2d-actors-layer';

    this.groundStripEl = document.createElement('div');
    this.groundStripEl.className = 'w2d-ground-strip';
    this.actorsLayerEl.appendChild(this.groundStripEl);

    this.auraSilhouetteEl = document.createElement('img');
    this.auraSilhouetteEl.className = 'w2d-stage-aura-silhouette';
    this.auraSilhouetteEl.alt = '';
    this.auraSilhouetteEl.draggable = false;
    this.actorsLayerEl.appendChild(this.auraSilhouetteEl);

    this.dreamCanvas = document.createElement('canvas');
    this.dreamCanvas.className = 'w2d-dream-silhouette';
    this.dreamCanvas.width = 240;
    this.dreamCanvas.height = 440;
    this.dreamCtx = this.dreamCanvas.getContext('2d');
    this.actorsLayerEl.appendChild(this.dreamCanvas);

    // Player actor
    this.playerEl = document.createElement('div');
    this.playerEl.className = 'w2d-actor w2d-player';
    this.playerEl.style.height = `${PROTAGONIST_HEIGHT_PCT}vh`;

    this.playerShadowEl = document.createElement('div');
    this.playerShadowEl.className = 'w2d-contact-shadow';

    this.playerSpriteEl = document.createElement('img');
    this.playerSpriteEl.className = 'w2d-sprite';
    this.playerSpriteEl.alt = '';
    this.playerSpriteEl.draggable = false;

    this.playerEl.appendChild(this.playerShadowEl);
    this.playerEl.appendChild(this.playerSpriteEl);
    this.actorsLayerEl.appendChild(this.playerEl);

    // 3. Lightweight 2D Particle Canvas (DPR capped at 1.0)
    this.particleCanvas = document.createElement('canvas');
    this.particleCanvas.className = 'w2d-particles';
    this.particleCtx = this.particleCanvas.getContext('2d');

    // 4. Foreground Depth-of-Field Layer (1.45x pan)
    this.fgLayerEl = document.createElement('div');
    this.fgLayerEl.className = 'w2d-fg-layer';

    this.dreamVignetteEl = document.createElement('div');
    this.dreamVignetteEl.className = 'w2d-dream-vignette';

    this.cameraRigEl.appendChild(this.bgLayerEl);
    this.cameraRigEl.appendChild(this.crowdLayerEl);
    this.cameraRigEl.appendChild(this.actorsLayerEl);
    this.cameraRigEl.appendChild(this.particleCanvas);
    this.cameraRigEl.appendChild(this.fgLayerEl);
    this.stageEl.appendChild(this.cameraRigEl);
    this.stageEl.appendChild(this.dreamVignetteEl);

    this.container.appendChild(this.stageEl);

    // Initial sizing & state
    this.measureAndApplySizes();
    this.setGender('fem');
    this.setEnvironment('living_room', 'warm-morning');

    // Bind input & resize events
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    this.stageEl.addEventListener('pointerdown', this.handlePointerDown);
    this.stageEl.addEventListener('pointerup', this.handlePointerUp);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.lastFrameMs = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  public setGender(gender: Gender): void {
    const targetPath = resolveCharacterSprite('protagonist', gender, this.currentChapter);
    if (this.playerGender === gender && (this.playerFrames !== null || this.playerCurrentFrameUrl === targetPath)) {
      return;
    }

    this.playerGender = gender;
    this.refreshPlayerSprite();
  }

  public setChapter(chapter: number): void {
    const prevEra = getCharacterEra(this.currentChapter);
    const nextEra = getCharacterEra(chapter);
    this.currentChapter = chapter;

    if (prevEra === nextEra) {
      return;
    }

    this.refreshPlayerSprite();
    for (const runtime of this.npcRuntimes.values()) {
      this.refreshNpcSprite(runtime, nextEra);
    }
    this.applyEnvironmentScale();
  }

  private refreshPlayerSprite(): void {
    const targetPath = resolveCharacterSprite('protagonist', this.playerGender, this.currentChapter);
    this.playerFrames = null;
    const token = ++this.playerFrameToken;

    if (this.playerCurrentFrameUrl !== targetPath) {
      this.playerCurrentFrameUrl = targetPath;
      this.playerSpriteEl.src = targetPath;
    }

    void buildPixelAnimFrames(targetPath).then((frames) => {
      if (this.disposed || token !== this.playerFrameToken) return;
      this.playerFrames = frames;
      this.applyPlayerSpriteFrame(frames.idle0);
    });
  }

  private refreshNpcSprite(runtime: NpcRuntime, era = getCharacterEra(this.currentChapter)): void {
    runtime.heightPct = NPC_HEIGHT_PCTS[runtime.id] + getEraHeightBonusPct(runtime.id, era);
    const spritePath = resolveCharacterSprite(runtime.id, this.playerGender, this.currentChapter);
    const token = ++runtime.frameToken;
    runtime.frames = null;

    if (runtime.currentFrameUrl !== spritePath) {
      runtime.currentFrameUrl = spritePath;
      runtime.imgEl.src = spritePath;
    }

    void buildPixelAnimFrames(spritePath).then((frames) => {
      if (this.disposed || this.npcRuntimes.get(runtime.id) !== runtime || token !== runtime.frameToken) {
        return;
      }
      runtime.frames = frames;
    });
  }

  public getPlayerX(): number {
    return this.playerX;
  }

  public setPlayerPosition(x: number, facing?: 1 | -1): void {
    this.playerX = clamp(x, PLAYER_MIN_X, PLAYER_MAX_X);
    this.playerTargetX = null;
    this.playerScriptedTargetX = null;
    this.playerScriptedSpeedScale = 1;
    this.playerMomentumPx = 0;
    this.playerTurnScaleX = 1;
    this.walkPhase = 0;
    this.lastStepCycle = -1;
    if (facing !== undefined) {
      this.playerFacing = facing;
    }
    this.playerEchoBuffer.length = 0;
    this.playerEchoBuffer.push({
      t: this.elapsedTime,
      x: this.playerX,
      facing: this.playerFacing,
      frameUrl: this.playerCurrentFrameUrl,
    });
    this.camShiftPx = this.computeTargetCamShiftPx();
    this.applyParallaxTransforms();
    this.positionPlayerElement();
    this.updateAuraReflection();
  }

  public setPlayerVisible(visible: boolean): void {
    this.playerVisible = Boolean(visible);
    this.playerEl.style.display = this.playerVisible ? '' : 'none';
    this.playerShadowEl.style.display = this.playerVisible ? '' : 'none';
    if (!this.playerVisible) {
      this.auraSilhouetteEl.style.opacity = '0';
    }
  }

  public setCameraZoom(zoom: number): void {
    this.targetCamZoom = clamp(zoom, 0.85, 1.5);
  }

  public setCameraFocusX(x: number | null): void {
    this.camFocusX = x === null ? null : clamp(x, PLAYER_MIN_X, PLAYER_MAX_X);
  }

  public movePlayerTo(targetX: number, speedScale = 1): void {
    this.playerScriptedTargetX = clamp(targetX, PLAYER_MIN_X, PLAYER_MAX_X);
    this.playerScriptedSpeedScale = clamp(speedScale, 0.25, 2.5);
  }

  public setNpcPosition(id: NpcId, x: number): void {
    const runtime = this.npcRuntimes.get(id);
    if (!runtime) return;
    runtime.x = clamp(x, -6.2, 6.2);
    runtime.targetX = null;
    runtime.walkPhase = 0;
    runtime.lastStepCycle = -1;
    runtime.momentumPx = 0;
    this.positionNpcElement(runtime);
  }

  public moveNpcTo(id: NpcId, targetX: number, speedScale = 1): void {
    const runtime = this.npcRuntimes.get(id);
    if (!runtime) return;
    runtime.targetX = clamp(targetX, -6.2, 6.2);
    runtime.speedScale = clamp(speedScale, 0.25, 2.5);
  }

  public setGraphicsOptions(opts: WorldGraphicsOptions): void {
    this.graphicsOptions = { ...opts };
    this.lowPowerFrameAcc = 0;
    this.stageEl.dataset.gfx = opts.preset;
    this.stageEl.dataset.reducedMotion = opts.reducedMotion ? 'true' : 'false';
    this.configureParticles(this.currentEnv, this.currentAtmosphere);

    if (!opts.particlesEnabled || opts.preset === 'low') {
      this.rainStreaks = [];
      this.autumnLeaves = [];
      this.footstepDust = [];
      if (this.particleCtx) {
        this.particleCtx.clearRect(0, 0, this.particleCanvas.width, this.particleCanvas.height);
      }
    }
  }

  public setEnvironment(env: WorldEnvironment, atmosphere: SceneAtmosphere = 'warm-morning'): void {
    const envChanged = this.currentEnv !== env || !this.stageEl.dataset.env;
    const atmoChanged = this.currentAtmosphere !== atmosphere;

    this.currentEnv = env;
    this.currentAtmosphere = atmosphere;
    this.stageEl.dataset.env = env;
    this.stageEl.dataset.atmosphere = atmosphere;

    const bgPath = ENV_BG_PATHS[env];
    if (this.currentBgPath !== bgPath) {
      this.crossfadeBackground(bgPath);
    }

    if (this.crowdPopulatedEnv !== env) {
      this.populateCrowdLayer(env);
    }

    this.updateAuraReflection();
    this.applyEnvironmentScale();

    if (envChanged || atmoChanged || (this.rainStreaks.length === 0 && this.autumnLeaves.length === 0)) {
      this.configureParticles(env, atmosphere);
    }
  }

  private getCurrentScaleProfile(): EnvScaleProfile {
    return (
      ENV_SCALE_PROFILES[this.currentEnv] ?? {
        charScaleMul: 1,
        floorLineRatio: FLOOR_LINE_RATIO,
        bgParallax: 0.56,
        bgWidthRatio: BG_WIDTH_RATIO,
        walkMinX: PLAYER_MIN_X,
        walkMaxX: PLAYER_MAX_X,
      }
    );
  }

  private applyEnvironmentScale(): void {
    const profile = this.getCurrentScaleProfile();
    const bottomPct = (1 - profile.floorLineRatio) * 100;
    this.stageEl.style.setProperty('--w2d-floor-bottom', `${bottomPct.toFixed(2)}%`);

    const era = getCharacterEra(this.currentChapter);
    const playerHeightPct = PROTAGONIST_HEIGHT_PCT + getEraHeightBonusPct('protagonist', era);
    const playerHeightVh = (playerHeightPct * profile.charScaleMul).toFixed(2);
    this.playerEl.style.height = `${playerHeightVh}vh`;
    this.auraSilhouetteEl.style.height = `${playerHeightVh}vh`;

    // Clamp player inside this environment's walkable ground
    const clampedX = clamp(this.playerX, profile.walkMinX, profile.walkMaxX);
    if (clampedX !== this.playerX) {
      this.playerX = clampedX;
      this.positionPlayerElement();
    }

    for (const runtime of this.npcRuntimes.values()) {
      const npcHeightVh = (runtime.heightPct * profile.charScaleMul).toFixed(2);
      runtime.el.style.height = `${npcHeightVh}vh`;
    }

    if (this.viewW > 0) {
      this.bgLayerEl.style.width = `${Math.round(this.viewW * profile.bgWidthRatio)}px`;
      this.applyParallaxTransforms();
    }
  }

  public setDreamSilhouette(mode: DreamSilhouetteMode): void {
    if (mode === 'off') {
      this.dreamMode = 'off';
      this.dreamOpacity = 0;
      this.dreamFadeElapsed = 0;
      this.dreamInkParticles = [];
      this.dreamCanvas.style.display = 'none';
      if (this.dreamCtx) {
        this.dreamCtx.clearRect(0, 0, this.dreamCanvas.width, this.dreamCanvas.height);
      }
      return;
    }

    if (mode === 'present') {
      const wasOff = this.dreamMode === 'off';
      this.dreamMode = 'present';
      this.dreamFadeElapsed = 0;
      if (wasOff) {
        this.dreamOpacity = 0.04;
        this.dreamInkParticles = [];
        for (let i = 0; i < 14; i++) {
          this.spawnDreamInkParticle(false, Math.random() * 1.4);
        }
      }
      this.dreamCanvas.style.display = 'block';
      return;
    }

    // mode === 'fading'
    if (this.dreamMode !== 'fading') {
      this.dreamMode = 'fading';
      this.dreamFadeElapsed = 0;
      if (this.dreamOpacity <= 0.05) {
        this.dreamOpacity = 1;
      }
      this.dreamCanvas.style.display = 'block';
      for (let i = 0; i < 18; i++) {
        this.spawnDreamInkParticle(true, Math.random() * 0.25);
      }
    }
  }

  public getEnvironment(): WorldEnvironment {
    return this.currentEnv;
  }

  public setVisibleNpcs(npcs: WorldNpcSpec[]): void {
    const incomingIds = new Set<NpcId>(npcs.map((n) => n.id));
    const profile = this.getCurrentScaleProfile();

    for (const [id, runtime] of this.npcRuntimes.entries()) {
      if (!incomingIds.has(id)) {
        runtime.el.remove();
        this.npcRuntimes.delete(id);
      }
    }

    for (const spec of npcs) {
      const clampedNpcX = clamp(spec.x, profile.walkMinX, profile.walkMaxX);
      const targetZ = spec.z ?? -0.15;
      const isActive = Boolean(spec.active);
      let runtime = this.npcRuntimes.get(spec.id);

      if (!runtime) {
        const era = getCharacterEra(this.currentChapter);
        const el = document.createElement('div');
        el.className = 'w2d-actor w2d-npc';
        const heightPct = NPC_HEIGHT_PCTS[spec.id] + getEraHeightBonusPct(spec.id, era);
        el.style.height = `${(heightPct * profile.charScaleMul).toFixed(2)}vh`;

        const shadowEl = document.createElement('div');
        shadowEl.className = 'w2d-contact-shadow';

        const auraEl = document.createElement('div');
        auraEl.className = 'w2d-npc-aura-echo';

        const spritePath = resolveCharacterSprite(spec.id, this.playerGender, this.currentChapter);
        const imgEl = document.createElement('img');
        imgEl.className = 'w2d-sprite';
        imgEl.src = spritePath;
        imgEl.alt = '';
        imgEl.draggable = false;

        el.appendChild(shadowEl);
        el.appendChild(auraEl);
        el.appendChild(imgEl);
        this.actorsLayerEl.appendChild(el);

        // NPC pixel sprites natively face left (scaleX = 1)
        const initialScaleX: 1 | -1 = this.playerX < clampedNpcX ? 1 : -1;
        const phaseOffset = spec.id.length * 1.37;

        const createdRuntime: NpcRuntime = {
          id: spec.id,
          el,
          imgEl,
          shadowEl,
          auraEl,
          x: clampedNpcX,
          z: targetZ,
          active: isActive,
          heightPct,
          phaseOffset,
          frames: null,
          frameToken: 1,
          currentFrameUrl: spritePath,
          visualScaleX: initialScaleX,
          targetScaleX: initialScaleX,
          nextBlinkAt: this.elapsedTime + 2.4 + (phaseOffset % 2.2),
          blinkUntil: 0,
          targetX: null,
          speedScale: 1,
          walkPhase: 0,
          lastStepCycle: -1,
          momentumPx: 0,
        };
        runtime = createdRuntime;
        this.npcRuntimes.set(spec.id, createdRuntime);

        void buildPixelAnimFrames(spritePath).then((frames) => {
          if (
            this.disposed ||
            this.npcRuntimes.get(spec.id) !== createdRuntime ||
            createdRuntime.frameToken !== 1
          ) {
            return;
          }
          createdRuntime.frames = frames;
        });
      } else {
        if (runtime.targetX === null) {
          runtime.x = clampedNpcX;
        }
        runtime.z = targetZ;
        runtime.active = isActive;
      }

      runtime.el.classList.toggle('is-active', isActive);
      // Slight depth ordering based on z so foreground NPCs overlap cleanly
      runtime.el.style.zIndex = String(Math.round(10 + targetZ * 2));
      this.positionNpcElement(runtime);
    }
  }

  public setInteractables(items: WorldInteractableSpec[]): void {
    this.interactables = items.map((item) => ({ ...item }));

    for (const beacon of this.beacons.values()) {
      beacon.el.remove();
    }
    this.beacons.clear();

    for (const item of this.interactables) {
      if (item.kind === 'npc') continue;
      const el = document.createElement('div');
      el.className = [
        'w2d-beacon',
        item.kind === 'exit' ? 'is-exit' : '',
        item.inspected ? 'is-inspected' : '',
      ]
        .filter(Boolean)
        .join(' ');
      el.style.left = `${this.worldToStageX(item.x)}px`;
      this.actorsLayerEl.appendChild(el);

      this.beacons.set(item.id, {
        id: item.id,
        el,
        x: item.x,
        kind: item.kind,
        inspected: Boolean(item.inspected),
      });
    }
  }

  public setMovementEnabled(enabled: boolean): void {
    this.movementEnabled = enabled;
    if (!enabled) {
      this.keysPressed.clear();
      this.playerTargetX = null;
    }
  }

  public onInteract(cb: (id: string) => void): void {
    this.interactCallback = cb;
  }

  public onHudUpdate(cb: (items: ProjectedInteractable[]) => void): void {
    this.hudUpdateCallback = cb;
  }

  public onStep(cb: (surface: 'wood' | 'street' | 'stone') => void): void {
    this.stepCallback = cb;
  }

  public getProjectedInteractables(): ProjectedInteractable[] {
    const actorsTranslateX = this.getActorsTranslateX();
    const floorY = this.viewH * this.getCurrentScaleProfile().floorLineRatio;
    const pixelsPerWorldY = this.viewH * 0.205;
    const results: ProjectedInteractable[] = [];

    for (const item of this.interactables) {
      const stageX = this.worldToStageX(item.x);
      const screenX = clamp(actorsTranslateX + stageX, 36, Math.max(36, this.viewW - 36));
      const screenY = clamp(floorY - item.y * pixelsPerWorldY, this.viewH * 0.16, floorY - 18);
      const inRange = Math.abs(item.x - this.playerX) <= INTERACT_RANGE_X;

      results.push({
        id: item.id,
        label: item.label,
        screenX,
        screenY,
        inRange,
        kind: item.kind,
        inspected: item.inspected,
      });
    }

    return results;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.stageEl.removeEventListener('pointerdown', this.handlePointerDown);
    this.stageEl.removeEventListener('pointerup', this.handlePointerUp);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    this.npcRuntimes.clear();
    this.beacons.clear();
    this.crowdWalkers = [];
    this.crowdVehicle = null;
    this.crowdCafeGlow = null;
    this.crowdSteamWisps = [];
    this.crowdLampGlow = null;
    this.playerEchoBuffer.length = 0;
    this.dreamInkParticles = [];
    this.rainStreaks = [];
    this.autumnLeaves = [];
    this.footstepDust = [];
    this.stageEl.remove();
  }

  private crossfadeBackground(nextPath: string): void {
    this.currentBgPath = nextPath;
    const incoming = this.activeBgSlot === 'a' ? this.bgImgB : this.bgImgA;
    const outgoing = this.activeBgSlot === 'a' ? this.bgImgA : this.bgImgB;
    this.activeBgSlot = this.activeBgSlot === 'a' ? 'b' : 'a';

    const reveal = () => {
      if (this.disposed || this.currentBgPath !== nextPath) return;
      incoming.classList.add('is-visible');
      outgoing.classList.remove('is-visible');
    };

    incoming.onload = reveal;
    incoming.src = nextPath;
    if (incoming.complete && incoming.naturalWidth > 0) {
      reveal();
    }
  }

  private configureParticles(env: WorldEnvironment, atmosphere: SceneAtmosphere): void {
    // Rain and autumn leaves ONLY appear outdoors (westbridge_street, college, riverside_park),
    // never indoors (living_room, bedroom, college_corridor).
    const isOutdoor = isOutdoorEnvironment(env);
    const isDreamNight = atmosphere === 'dream-night';
    this.wantsRain =
      env === 'corner_coffee_mourning' ||
      (isOutdoor &&
        (atmosphere === 'warm-morning' ||
          atmosphere === 'overcast-street' ||
          atmosphere === 'subtle-aura' ||
          isDreamNight));
    this.wantsLeaves =
      env !== 'corner_coffee_mourning' &&
      !isDreamNight &&
      isOutdoor &&
      (atmosphere === 'autumn-college' || atmosphere === 'overcast-street');

    this.rainStreaks = [];
    this.autumnLeaves = [];

    if (!this.graphicsOptions.particlesEnabled || this.graphicsOptions.preset === 'low') {
      return;
    }

    const isMedium = this.graphicsOptions.preset === 'medium';

    if (this.wantsRain) {
      const baseCount = isDreamNight ? 44 : 78;
      const count = isMedium ? Math.round(baseCount * 0.5) : baseCount;
      for (let i = 0; i < count; i++) {
        this.rainStreaks.push({
          x: Math.random() * this.viewW,
          y: Math.random() * this.viewH,
          len: isDreamNight ? 11 + Math.random() * 14 : 14 + Math.random() * 18,
          speed: isDreamNight ? 310 + Math.random() * 160 : 360 + Math.random() * 210,
          alpha: isDreamNight ? 0.10 + Math.random() * 0.09 : 0.2 + Math.random() * 0.16,
        });
      }
    }

    if (this.wantsLeaves) {
      const baseLeafCount =
        env === 'college' || env === 'riverside_park' || env === 'riverside_park_dusk' ? 24 : 16;
      const leafCount = isMedium ? Math.round(baseLeafCount * 0.5) : baseLeafCount;
      const palette = ['#d67c2c', '#c25b24', '#e09f38', '#9e4222'];
      for (let i = 0; i < leafCount; i++) {
        this.autumnLeaves.push({
          x: Math.random() * this.viewW,
          y: Math.random() * this.viewH,
          size: 4 + (i % 4) * 1.4,
          speedY: 22 + (i % 5) * 6,
          swayAmp: 18 + (i % 4) * 7,
          swayFreq: 0.9 + (i % 3) * 0.35,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: 0.8 + (i % 4) * 0.35,
          phase: i * 0.93,
          color: palette[i % palette.length],
          alpha: 0.55 + (i % 3) * 0.12,
        });
      }
    }
  }

  private getStageWidth(): number {
    return this.viewW * STAGE_WIDTH_RATIO;
  }

  private worldToStageX(worldX: number): number {
    const stageW = this.getStageWidth();
    const margin = stageW * STAGE_MARGIN_RATIO;
    const usableHalf = stageW * 0.5 - margin;
    const norm = clamp(worldX / PLAYER_MAX_X, -1, 1);
    return stageW * 0.5 + norm * usableHalf;
  }

  private stageToWorldX(stageX: number): number {
    const stageW = this.getStageWidth();
    const margin = stageW * STAGE_MARGIN_RATIO;
    const usableHalf = Math.max(1, stageW * 0.5 - margin);
    const norm = (stageX - stageW * 0.5) / usableHalf;
    return clamp(norm * PLAYER_MAX_X, PLAYER_MIN_X, PLAYER_MAX_X);
  }

  private computeMaxCamShiftPx(): number {
    return (this.getStageWidth() - this.viewW) * 0.5;
  }

  private computeTargetCamShiftPx(): number {
    const maxShift = this.computeMaxCamShiftPx();
    const focusX = this.camFocusX !== null ? this.camFocusX : this.playerX;
    const norm = clamp(focusX / PLAYER_MAX_X, -1, 1);
    return norm * maxShift;
  }

  private getActorsTranslateX(): number {
    const stageW = this.getStageWidth();
    const baseOffset = -(stageW - this.viewW) * 0.5;
    return baseOffset - this.camShiftPx * ACTORS_PARALLAX_FACTOR;
  }

  private applyParallaxTransforms(): void {
    const profile = this.getCurrentScaleProfile();
    const bgW = this.viewW * profile.bgWidthRatio;
    const bgBase = -(bgW - this.viewW) * 0.5;
    const bgTx = bgBase - this.camShiftPx * profile.bgParallax;

    const crowdW = this.viewW * CROWD_WIDTH_RATIO;
    const crowdBase = -(crowdW - this.viewW) * 0.5;
    const crowdTx = crowdBase - this.camShiftPx * CROWD_PARALLAX_FACTOR;

    const actorsTx = this.getActorsTranslateX();

    const fgW = this.viewW * FG_WIDTH_RATIO;
    const fgBase = -(fgW - this.viewW) * 0.5;
    const fgTx = fgBase - this.camShiftPx * FG_PARALLAX_FACTOR;

    this.bgLayerEl.style.transform = `translate3d(${bgTx.toFixed(2)}px, 0, 0)`;
    this.crowdLayerEl.style.transform = `translate3d(${crowdTx.toFixed(2)}px, 0, 0)`;
    this.actorsLayerEl.style.transform = `translate3d(${actorsTx.toFixed(2)}px, 0, 0)`;
    this.fgLayerEl.style.transform = `translate3d(${fgTx.toFixed(2)}px, 0, 0)`;
  }

  private applyPlayerSpriteFrame(url: string): void {
    if (!url || this.playerCurrentFrameUrl === url) return;
    this.playerCurrentFrameUrl = url;
    this.playerSpriteEl.src = url;
  }

  private positionPlayerElement(): void {
    const stageX = this.worldToStageX(this.playerX);
    const combinedScaleX = this.playerFacing * this.playerTurnScaleX;
    this.playerEl.style.transform = `translate3d(${stageX.toFixed(2)}px, 0, 0) translate3d(-50%, 0, 0)`;
    this.playerSpriteEl.style.transform = `translate3d(${this.playerMomentumPx.toFixed(2)}px, 0, 0) scaleX(${combinedScaleX.toFixed(3)})`;

    this.playerShadowEl.style.transform = `translate3d(-50%, 0, 0) scale(${this.playerContactShadowScale.toFixed(3)}, 1)`;
    this.playerShadowEl.style.opacity = this.playerContactShadowOpacity.toFixed(3);
  }

  private positionNpcElement(runtime: NpcRuntime, shadowScale = 1): void {
    const stageX = this.worldToStageX(runtime.x);
    runtime.el.style.transform = `translate3d(${stageX.toFixed(2)}px, 0, 0) translate3d(-50%, 0, 0)`;
    runtime.imgEl.style.transform = `translate3d(${runtime.momentumPx.toFixed(2)}px, 0, 0) scaleX(${runtime.visualScaleX.toFixed(3)})`;
    runtime.shadowEl.style.transform = `translate3d(-50%, 0, 0) scale(${shadowScale.toFixed(3)}, 1)`;
  }

  private measureAndApplySizes(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.viewW = width;
    this.viewH = height;

    const profile = this.getCurrentScaleProfile();
    this.bgLayerEl.style.width = `${Math.round(width * profile.bgWidthRatio)}px`;
    this.crowdLayerEl.style.width = `${Math.round(width * CROWD_WIDTH_RATIO)}px`;
    this.actorsLayerEl.style.width = `${Math.round(width * STAGE_WIDTH_RATIO)}px`;
    this.fgLayerEl.style.width = `${Math.round(width * FG_WIDTH_RATIO)}px`;

    // DPR capped at 1.0 for maximum 60 FPS efficiency
    this.particleCanvas.width = width;
    this.particleCanvas.height = height;

    for (const runtime of this.npcRuntimes.values()) {
      this.positionNpcElement(runtime);
    }
    for (const beacon of this.beacons.values()) {
      beacon.el.style.left = `${this.worldToStageX(beacon.x)}px`;
    }

    this.camShiftPx = clamp(
      this.camShiftPx,
      -this.computeMaxCamShiftPx(),
      this.computeMaxCamShiftPx(),
    );
    this.applyParallaxTransforms();
    this.updateAuraReflection();
  }

  private readonly handleResize = (): void => {
    if (this.disposed) return;
    this.measureAndApplySizes();
  };

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (this.disposed) return;

    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    this.keysPressed.add(e.code);

    if (
      this.movementEnabled &&
      (e.code === 'KeyE' || e.code === 'Enter') &&
      !e.repeat
    ) {
      const closest = this.findClosestInRangeInteractable();
      if (closest && this.interactCallback) {
        e.preventDefault();
        this.interactCallback(closest.id);
      }
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private readonly handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || !this.movementEnabled) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (this.disposed || !this.movementEnabled || e.button !== 0 || !this.pointerDownPos) {
      this.pointerDownPos = null;
      return;
    }

    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    this.pointerDownPos = null;
    if (dx * dx + dy * dy > 64) return;

    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width <= 0) return;

    const localViewportX = e.clientX - rect.left;
    const stageX = localViewportX - this.getActorsTranslateX();
    this.playerTargetX = this.stageToWorldX(stageX);
  };

  private findClosestInRangeInteractable(): WorldInteractableSpec | null {
    let best: WorldInteractableSpec | null = null;
    let bestDist = Infinity;

    for (const item of this.interactables) {
      const dist = Math.abs(item.x - this.playerX);
      if (dist <= INTERACT_RANGE_X && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  private readonly tick = (nowMs: number): void => {
    if (this.disposed) return;

    const rawDt = Math.max(0.0001, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;

    let dt: number;
    if (this.graphicsOptions.preset === 'low') {
      this.lowPowerFrameAcc += rawDt;
      if (this.lowPowerFrameAcc < 1 / 32) {
        this.rafId = window.requestAnimationFrame(this.tick);
        return;
      }
      dt = Math.min(0.05, this.lowPowerFrameAcc);
      this.lowPowerFrameAcc = 0;
    } else {
      this.lowPowerFrameAcc = 0;
      dt = Math.min(0.05, rawDt);
    }

    this.elapsedTime += dt;

    this.updatePlayer(dt);
    this.updateAuraReflection();
    this.updateNpcs(dt);
    this.updateCrowd(dt);
    this.updateCamera(dt);
    this.updateDreamSilhouette(dt);
    this.updateBeacons();
    this.updateParticles(dt);

    if (this.hudUpdateCallback) {
      this.hudUpdateCallback(this.getProjectedInteractables());
    }

    this.rafId = window.requestAnimationFrame(this.tick);
  };

  private spawnFootstepDust(worldX: number, facing: 1 | -1, isRunning: boolean): void {
    if (!this.graphicsOptions.particlesEnabled || this.graphicsOptions.preset === 'low') {
      return;
    }
    const footScreenX = this.getActorsTranslateX() + this.worldToStageX(worldX) - facing * 5;
    const footScreenY = this.viewH * this.getCurrentScaleProfile().floorLineRatio - 2;
    const count = isRunning ? 3 : 2;
    const surface = getFootstepSurface(this.currentEnv);
    const color =
      surface === 'wood'
        ? 'rgba(226, 208, 184, 0.72)'
        : surface === 'street'
          ? 'rgba(196, 208, 222, 0.75)'
          : 'rgba(218, 198, 174, 0.75)';

    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 10;
      const speedMult = isRunning ? 1.35 : 0.9;
      this.footstepDust.push({
        x: footScreenX + spread,
        y: footScreenY + (Math.random() - 0.5) * 3,
        vx: -facing * (18 + Math.random() * 24) * speedMult + (Math.random() - 0.5) * 10,
        vy: -(12 + Math.random() * 18) * speedMult,
        size: isRunning && i === 0 ? 3 : 2,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.14,
        color,
      });
    }
  }

  private updatePlayer(dt: number): void {
    let moveDir = 0;
    let isScriptedMove = false;

    if (this.movementEnabled) {
      const left = this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft');
      const right = this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight');
      if (left) moveDir -= 1;
      if (right) moveDir += 1;

      if (moveDir !== 0) {
        this.playerTargetX = null;
        this.playerScriptedTargetX = null;
      } else if (this.playerTargetX !== null) {
        const diff = this.playerTargetX - this.playerX;
        if (Math.abs(diff) <= 0.05) {
          this.playerTargetX = null;
        } else {
          moveDir = Math.sign(diff);
        }
      }
    }

    if (moveDir === 0 && this.playerScriptedTargetX !== null) {
      const diff = this.playerScriptedTargetX - this.playerX;
      if (Math.abs(diff) <= 0.04) {
        this.playerX = this.playerScriptedTargetX;
        this.playerScriptedTargetX = null;
      } else {
        moveDir = Math.sign(diff);
        isScriptedMove = true;
      }
    }

    const isRunning =
      this.movementEnabled &&
      (this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight'));
    const speed = isScriptedMove
      ? PLAYER_WALK_SPEED * this.playerScriptedSpeedScale
      : isRunning
        ? PLAYER_RUN_SPEED
        : PLAYER_WALK_SPEED;

    const prevX = this.playerX;
    const scaleProfile = this.getCurrentScaleProfile();
    const isDreamTreadmill =
      this.dreamMode !== 'off' && moveDir > 0 && this.playerX >= 1.05;
    if (moveDir !== 0) {
      const nextFacing: 1 | -1 = moveDir < 0 ? -1 : 1;
      if (nextFacing !== this.playerFacing) {
        this.playerFacing = nextFacing;
        this.playerTurnScaleX = 0.72;
      }
      const effectiveMinX = scaleProfile.walkMinX;
      const effectiveMaxX =
        this.dreamMode !== 'off' ? Math.min(1.05, scaleProfile.walkMaxX) : scaleProfile.walkMaxX;
      if (this.playerTargetX !== null) {
        this.playerTargetX = clamp(this.playerTargetX, effectiveMinX, effectiveMaxX);
      }
      const nextX = clamp(this.playerX + moveDir * speed * dt, effectiveMinX, effectiveMaxX);
      if (this.playerTargetX !== null && Math.abs(this.playerTargetX - nextX) < 0.04) {
        this.playerX = this.playerTargetX;
        this.playerTargetX = null;
      } else if (
        this.playerScriptedTargetX !== null &&
        Math.sign(this.playerScriptedTargetX - nextX) !== moveDir
      ) {
        this.playerX = this.playerScriptedTargetX;
        this.playerScriptedTargetX = null;
      } else {
        this.playerX = nextX;
      }
    }

    const velocityX = (this.playerX - prevX) / dt;
    const isWalking = Math.abs(velocityX) > 0.08 || isDreamTreadmill;

    const turnRecover = 1 - Math.exp(-24 * dt);
    this.playerTurnScaleX = lerp(this.playerTurnScaleX, 1, turnRecover);
    if (Math.abs(1 - this.playerTurnScaleX) < 0.01) {
      this.playerTurnScaleX = 1;
    }

    let targetShadowScale = 1;
    let targetShadowOpacity = 0.85;

    if (isWalking) {
      const animRate = isScriptedMove
        ? 9.6 * clamp(this.playerScriptedSpeedScale, 0.55, 1.6)
        : isRunning
          ? 14.0
          : 9.6;
      this.walkPhase += dt * animRate;
      const targetMomentum = this.playerFacing * (isRunning ? 1.2 : 0.8);
      this.playerMomentumPx = lerp(this.playerMomentumPx, targetMomentum, 1 - Math.exp(-14 * dt));

      const tau = Math.PI * 2;
      const normPhase = ((this.walkPhase % tau) + tau) % tau;
      const frameIdx = Math.floor((normPhase / tau) * 4) % 4;

      if (this.playerFrames) {
        const walkFrames = [
          this.playerFrames.walk0,
          this.playerFrames.walk1,
          this.playerFrames.walk2,
          this.playerFrames.walk3,
        ];
        this.applyPlayerSpriteFrame(walkFrames[frameIdx]);
      }

      const isContactFrame = frameIdx === 0 || frameIdx === 2;
      targetShadowScale = isContactFrame ? 1.14 : 0.85;
      targetShadowOpacity = isContactFrame ? 0.94 : 0.72;

      const stepCycle = Math.floor(this.walkPhase / Math.PI);
      if (stepCycle !== this.lastStepCycle) {
        this.lastStepCycle = stepCycle;
        if (this.playerVisible) {
          this.spawnFootstepDust(this.playerX, this.playerFacing, isRunning);
          if (this.stepCallback && this.currentAtmosphere !== 'dream-night') {
            this.stepCallback(getFootstepSurface(this.currentEnv));
          }
        }
      }
    } else {
      this.walkPhase = 0;
      this.lastStepCycle = -1;
      this.playerMomentumPx = lerp(this.playerMomentumPx, 0, 1 - Math.exp(-12 * dt));

      if (this.elapsedTime >= this.playerNextBlinkAt) {
        this.playerBlinkUntil = this.elapsedTime + 0.11;
        this.playerNextBlinkAt = this.elapsedTime + 3.4 + ((this.elapsedTime * 1.73) % 2.1);
      }

      if (this.playerFrames) {
        const isBlinking = this.elapsedTime < this.playerBlinkUntil;
        const breathBeat = Math.sin((this.elapsedTime * Math.PI * 2) / 1.3) > 0;
        const idleFrame = isBlinking
          ? this.playerFrames.idleBlink
          : breathBeat
            ? this.playerFrames.idle1
            : this.playerFrames.idle0;
        this.applyPlayerSpriteFrame(idleFrame);
      }
    }

    const shadowLerp = 1 - Math.exp(-18 * dt);
    this.playerContactShadowScale = lerp(
      this.playerContactShadowScale,
      targetShadowScale,
      shadowLerp,
    );
    this.playerContactShadowOpacity = lerp(
      this.playerContactShadowOpacity,
      targetShadowOpacity,
      shadowLerp,
    );

    // Keep playerGender referenced cleanly in case portrait/sprite attributes are inspected
    this.playerEl.dataset.gender = this.playerGender;
    this.positionPlayerElement();
  }

  private updateNpcs(dt: number): void {
    const turnLerp = 1 - Math.exp(-14 * dt);

    for (const runtime of this.npcRuntimes.values()) {
      let isWalking = false;
      let moveDir = 0;

      if (runtime.targetX !== null) {
        const diff = runtime.targetX - runtime.x;
        if (Math.abs(diff) <= 0.04) {
          runtime.x = runtime.targetX;
          runtime.targetX = null;
        } else {
          isWalking = true;
          moveDir = Math.sign(diff);
          const stepSpeed = PLAYER_WALK_SPEED * 0.92 * runtime.speedScale;
          const stepDist = stepSpeed * dt;
          if (Math.abs(diff) <= stepDist) {
            runtime.x = runtime.targetX;
            runtime.targetX = null;
          } else {
            runtime.x = clamp(runtime.x + moveDir * stepDist, -6.2, 6.2);
          }
          // NPC sprites natively face left (scaleX = 1)
          runtime.targetScaleX = moveDir < 0 ? 1 : -1;
        }
      }

      if (!isWalking) {
        const dx = this.playerX - runtime.x;
        if (Math.abs(dx) <= 4.5 && Math.abs(dx) >= 0.18) {
          // NPC sprites natively face left (scaleX = 1)
          runtime.targetScaleX = dx < 0 ? 1 : -1;
        }
      }

      runtime.visualScaleX = lerp(runtime.visualScaleX, runtime.targetScaleX, turnLerp);
      if (Math.abs(runtime.targetScaleX - runtime.visualScaleX) < 0.02) {
        runtime.visualScaleX = runtime.targetScaleX;
      }

      let shadowScale = 1;

      if (isWalking) {
        runtime.walkPhase += dt * 9.2 * clamp(runtime.speedScale, 0.55, 1.6);
        runtime.momentumPx = lerp(runtime.momentumPx, moveDir * 0.75, 1 - Math.exp(-14 * dt));

        const tau = Math.PI * 2;
        const normPhase = ((runtime.walkPhase % tau) + tau) % tau;
        const frameIdx = Math.floor((normPhase / tau) * 4) % 4;

        if (runtime.frames) {
          const walkFrames = [
            runtime.frames.walk0,
            runtime.frames.walk1,
            runtime.frames.walk2,
            runtime.frames.walk3,
          ];
          const nextUrl = walkFrames[frameIdx];
          if (runtime.currentFrameUrl !== nextUrl) {
            runtime.currentFrameUrl = nextUrl;
            runtime.imgEl.src = nextUrl;
          }
        }

        const isContactFrame = frameIdx === 0 || frameIdx === 2;
        shadowScale = isContactFrame ? 1.14 : 0.85;

        const stepCycle = Math.floor(runtime.walkPhase / Math.PI);
        if (stepCycle !== runtime.lastStepCycle) {
          runtime.lastStepCycle = stepCycle;
          this.spawnFootstepDust(runtime.x, moveDir < 0 ? -1 : 1, false);
        }
      } else {
        runtime.walkPhase = 0;
        runtime.lastStepCycle = -1;
        runtime.momentumPx = lerp(runtime.momentumPx, 0, 1 - Math.exp(-12 * dt));

        const breathWave = Math.sin((this.elapsedTime * Math.PI * 2) / 1.3 + runtime.phaseOffset);
        if (this.elapsedTime >= runtime.nextBlinkAt) {
          runtime.blinkUntil = this.elapsedTime + 0.11;
          runtime.nextBlinkAt =
            this.elapsedTime + 3.6 + ((this.elapsedTime * 1.31 + runtime.phaseOffset) % 2.4);
        }

        if (runtime.frames) {
          const isBlinking = this.elapsedTime < runtime.blinkUntil;
          const nextUrl = isBlinking
            ? runtime.frames.idleBlink
            : breathWave > 0
              ? runtime.frames.idle1
              : runtime.frames.idle0;
          if (runtime.currentFrameUrl !== nextUrl) {
            runtime.currentFrameUrl = nextUrl;
            runtime.imgEl.src = nextUrl;
          }
        }

        shadowScale = breathWave > 0 ? 1.02 : 0.99;
      }

      this.positionNpcElement(runtime, shadowScale);
    }
  }

  private populateCrowdLayer(env: WorldEnvironment): void {
    this.crowdPopulatedEnv = env;
    this.crowdLayerEl.innerHTML = '';
    this.crowdWalkers = [];
    this.crowdVehicle = null;
    this.crowdCafeGlow = null;
    this.crowdSteamWisps = [];
    this.crowdLampGlow = null;

    if (env === 'westbridge_street') {
      // Corner Coffee warm window glow & rising steam wisps
      const cafeGlow = document.createElement('div');
      cafeGlow.className = 'w2d-cafe-glow';
      this.crowdLayerEl.appendChild(cafeGlow);
      this.crowdCafeGlow = cafeGlow;

      for (let i = 0; i < 3; i++) {
        const wisp = document.createElement('div');
        wisp.className = 'w2d-cafe-steam';
        const baseLeftPct = 31.5 + i * 2.1;
        wisp.style.left = `${baseLeftPct}%`;
        this.crowdLayerEl.appendChild(wisp);
        this.crowdSteamWisps.push({
          el: wisp,
          phase: i * 1.9,
          baseLeftPct,
        });
      }
      return;
    }

    if (
      env === 'college' ||
      env === 'college_corridor' ||
      env === 'riverside_park' ||
      env === 'riverside_park_dusk' ||
      env === 'westbridge_street_night' ||
      env === 'corner_coffee_mourning' ||
      env === 'bedroom_night' ||
      env === 'train_station_0402' ||
      env === 'old_city_street' ||
      env === 'library_westbridge' ||
      env === 'kitchen_home' ||
      env === 'kitchen_grief_night' ||
      env === 'art_studio_maya' ||
      env === 'rooftop_overlook'
    ) {
      return;
    }

    // living_room, living_room_settled, living_room_night, bedroom & corner_coffee_interior: subtle warm floor-lamp light flicker/breathe near the lamp
    const lampGlow = document.createElement('div');
    lampGlow.className = 'w2d-lamp-glow';
    this.crowdLayerEl.appendChild(lampGlow);
    this.crowdLampGlow = lampGlow;
  }

  private updateCrowd(dt: number): void {
    const crowdW = this.viewW * CROWD_WIDTH_RATIO;

    for (let i = 0; i < this.crowdWalkers.length; i++) {
      const w = this.crowdWalkers[i];
      let bobY = 0;
      if (w.speedNorm > 0 && !w.isChatting) {
        w.xNorm += w.dir * w.speedNorm * dt;
        if (w.xNorm >= w.maxXNorm) {
          w.xNorm = w.maxXNorm;
          w.dir = -1;
        } else if (w.xNorm <= w.minXNorm) {
          w.xNorm = w.minXNorm;
          w.dir = 1;
        }
        bobY = -Math.abs(Math.sin(this.elapsedTime * 6.2 + w.phase)) * 2.0;
      } else {
        bobY = Math.sin(this.elapsedTime * 1.7 + w.phase) * 0.8;
      }

      const px = w.xNorm * crowdW;
      w.el.style.transform = `translate3d(${px.toFixed(1)}px, ${bobY.toFixed(1)}px, 0) translate3d(-50%, 0, 0) scaleX(${w.dir})`;
    }

    if (this.crowdVehicle) {
      const v = this.crowdVehicle;
      if (!v.active) {
        if (this.elapsedTime >= v.nextSpawnAt) {
          v.active = true;
          v.progress = 0;
          v.dir = v.dir === 1 ? -1 : 1;
          v.el.style.opacity = '0.72';
        }
      } else {
        v.progress += dt / v.duration;
        if (v.progress >= 1) {
          v.active = false;
          v.el.style.opacity = '0';
          v.nextSpawnAt = this.elapsedTime + 11.8;
        } else {
          const startX = v.dir === 1 ? -180 : crowdW + 180;
          const endX = v.dir === 1 ? crowdW + 180 : -180;
          const px = lerp(startX, endX, v.progress);
          const rumbleY = Math.sin(this.elapsedTime * 24) * 0.6;
          v.el.style.transform = `translate3d(${px.toFixed(1)}px, ${rumbleY.toFixed(1)}px, 0) scaleX(${v.dir})`;
        }
      }
    }

    if (this.crowdCafeGlow) {
      const glowPulse = 0.72 + Math.sin(this.elapsedTime * 1.6) * 0.16;
      this.crowdCafeGlow.style.opacity = glowPulse.toFixed(3);
    }

    for (let i = 0; i < this.crowdSteamWisps.length; i++) {
      const wisp = this.crowdSteamWisps[i];
      const cycle = ((this.elapsedTime * 0.34 + wisp.phase) % 1 + 1) % 1;
      const riseY = -cycle * 22;
      const swayX = Math.sin(this.elapsedTime * 1.8 + wisp.phase) * 4;
      const alpha = Math.sin(cycle * Math.PI) * 0.52;
      wisp.el.style.transform = `translate3d(${swayX.toFixed(1)}px, ${riseY.toFixed(1)}px, 0)`;
      wisp.el.style.opacity = alpha.toFixed(3);
    }

    if (this.crowdLampGlow) {
      const breathe =
        0.78 +
        Math.sin(this.elapsedTime * 1.45) * 0.12 +
        Math.sin(this.elapsedTime * 7.3) * 0.03;
      this.crowdLampGlow.style.opacity = breathe.toFixed(3);
    }
  }

  private updateAuraReflection(): void {
    this.playerEchoBuffer.push({
      t: this.elapsedTime,
      x: this.playerX,
      facing: this.playerFacing,
      frameUrl: this.playerCurrentFrameUrl,
    });

    const cutoff = this.elapsedTime - 0.9;
    while (this.playerEchoBuffer.length > 2 && this.playerEchoBuffer[0].t < cutoff) {
      this.playerEchoBuffer.shift();
    }

    if (this.currentAtmosphere !== 'subtle-aura' || !this.playerVisible) {
      this.auraSilhouetteEl.style.opacity = '0';
      return;
    }

    const targetTime = this.elapsedTime - AURA_ECHO_LAG_SEC;
    let older = this.playerEchoBuffer[0];
    let newer = this.playerEchoBuffer[this.playerEchoBuffer.length - 1];

    for (let i = 0; i < this.playerEchoBuffer.length; i++) {
      const sample = this.playerEchoBuffer[i];
      if (sample.t <= targetTime) {
        older = sample;
      } else {
        newer = sample;
        break;
      }
    }

    let delayedX = older.x;
    if (newer.t > older.t && targetTime >= older.t) {
      const frac = clamp((targetTime - older.t) / (newer.t - older.t), 0, 1);
      delayedX = lerp(older.x, newer.x, frac);
    }

    const delayedFacing = older.facing;
    const delayedUrl = older.frameUrl || this.playerCurrentFrameUrl;
    if (delayedUrl && this.auraCurrentFrameUrl !== delayedUrl) {
      this.auraCurrentFrameUrl = delayedUrl;
      this.auraSilhouetteEl.src = delayedUrl;
    }

    // Offset slightly behind/beside the protagonist near the window so it remains perceptible at rest
    const echoWorldX = delayedX - delayedFacing * 0.24;
    const stageX = this.worldToStageX(echoWorldX);
    this.auraSilhouetteEl.style.transform = `translate3d(${stageX.toFixed(2)}px, -3px, 0) translate3d(-50%, 0, 0) scaleX(${delayedFacing})`;

    const pulse = 0.52 + Math.sin(this.elapsedTime * 1.4) * 0.08;
    this.auraSilhouetteEl.style.opacity = pulse.toFixed(3);
  }

  private updateCamera(dt: number): void {
    const damp = 1 - Math.exp(-6.2 * dt);
    const targetShift = this.computeTargetCamShiftPx();
    this.camShiftPx = lerp(this.camShiftPx, targetShift, damp);
    this.applyParallaxTransforms();

    const zoomDamp = 1 - Math.exp(-4.8 * dt);
    this.currentCamZoom = lerp(this.currentCamZoom, this.targetCamZoom, zoomDamp);
    if (Math.abs(this.currentCamZoom - this.targetCamZoom) < 0.0005) {
      this.currentCamZoom = this.targetCamZoom;
    }
    this.cameraRigEl.style.transform = `translate3d(0, 0, 0) scale(${this.currentCamZoom.toFixed(4)})`;
  }

  private spawnDreamInkParticle(dissolving: boolean, initialAge = 0): void {
    const spreadX = dissolving ? 42 : 34;
    const baseY = dissolving ? 80 + Math.random() * 290 : 95 + Math.random() * 260;
    const isEdgeMote = Math.random() < 0.22;
    const maxAge = dissolving ? 1.3 + Math.random() * 1.1 : 1.8 + Math.random() * 1.4;
    this.dreamInkParticles.push({
      x: 120 + (Math.random() - 0.5) * spreadX * 2,
      y: baseY,
      vx: (Math.random() - 0.5) * (dissolving ? 12 : 6),
      vy: -(13 + Math.random() * (dissolving ? 22 : 14)),
      radius: isEdgeMote ? 1.4 + Math.random() * 2.2 : 2.5 + Math.random() * 4.5,
      age: Math.min(initialAge, maxAge * 0.8),
      maxAge,
      swayFreq: 1.2 + Math.random() * 1.6,
      swayAmp: 4 + Math.random() * 9,
      phase: Math.random() * Math.PI * 2,
      color: isEdgeMote ? '#788C9E' : Math.random() < 0.55 ? '#08090D' : '#191B24',
    });
  }

  private updateDreamSilhouette(dt: number): void {
    if (this.dreamMode === 'off') return;
    const ctx = this.dreamCtx;
    if (!ctx) return;

    // Impossible-distance horizontal placement: subtly tracks player advance, capped to right viewport border
    const stageW = this.getStageWidth();
    const usableHalf = stageW * 0.5 - stageW * STAGE_MARGIN_RATIO;
    const desiredWorldX = Math.max(3.1, this.playerX + 4.3);
    const rawStageX = stageW * 0.5 + (desiredWorldX / PLAYER_MAX_X) * usableHalf;
    const actorsTx = this.getActorsTranslateX();
    const rightPadding = Math.min(86, Math.max(54, this.viewW * 0.065));
    const maxStageX = this.viewW - actorsTx - rightPadding;
    const clampedStageX = Math.min(rawStageX, maxStageX);
    this.dreamCanvas.style.transform = `translate3d(${clampedStageX.toFixed(2)}px, 0, 0) translate3d(-50%, 0, 0)`;

    const t = this.elapsedTime;
    let bodyAlpha = 1;
    let eyeAlpha = 1;
    let dissolveExpand = 0;

    if (this.dreamMode === 'present') {
      this.dreamOpacity = Math.min(1, this.dreamOpacity + dt * 1.15);
      bodyAlpha = this.dreamOpacity;
      eyeAlpha = this.dreamOpacity;
    } else {
      this.dreamFadeElapsed += dt;
      const progress = clamp(this.dreamFadeElapsed / 1.8, 0, 1);
      // Eyes extinguish smoothly first within ~1.35s, silhouette dissolves over ~1.8s
      eyeAlpha = this.dreamOpacity * Math.pow(1 - clamp(progress / 0.75, 0, 1), 1.6);
      bodyAlpha = this.dreamOpacity * (1 - Math.pow(progress, 1.35));
      dissolveExpand = progress * 14;
      if (progress >= 1 && this.dreamInkParticles.length === 0) {
        this.setDreamSilhouette('off');
        return;
      }
    }

    // Spawn rising ink-in-water particles
    const spawnRate = this.dreamMode === 'fading' && this.dreamFadeElapsed < 1.2 ? 32 : 12;
    const maxParticles = this.dreamMode === 'fading' ? 68 : 34;
    this.dreamParticleSpawnAcc += dt * spawnRate;
    while (this.dreamParticleSpawnAcc >= 1) {
      this.dreamParticleSpawnAcc -= 1;
      if (this.dreamInkParticles.length < maxParticles && bodyAlpha > 0.04) {
        this.spawnDreamInkParticle(this.dreamMode === 'fading');
      }
    }

    const w = this.dreamCanvas.width;
    const h = this.dreamCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Soft organic dark humanoid masses (#08090D / #191B24) — incomplete anatomy, no face, no clothes
    if (bodyAlpha > 0.005) {
      const cx = 120;
      const breath = Math.sin(t * 0.95) * 1.8;
      const swayA = Math.sin(t * 0.68) * 2.2;
      const swayB = Math.cos(t * 0.52 + 1.1) * 2.4;

      const drawInkBlob = (
        bx: number,
        by: number,
        rx: number,
        ry: number,
        coreAlpha: number,
        midAlpha: number,
      ) => {
        const rMax = Math.max(rx, ry) + dissolveExpand;
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale((rx + dissolveExpand) / rMax, (ry + dissolveExpand) / rMax);
        const grad = ctx.createRadialGradient(0, 0, rMax * 0.14, 0, 0, rMax);
        grad.addColorStop(0, `rgba(8, 9, 13, ${(coreAlpha * bodyAlpha).toFixed(3)})`);
        grad.addColorStop(0.58, `rgba(25, 27, 36, ${(midAlpha * bodyAlpha).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(25, 27, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rMax, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Outer ink mist aura (#191B24 / #788C9E subtle edge)
      drawInkBlob(cx + swayA * 0.5, 210, 62, 148, 0.28, 0.18);
      // Featureless organic head & crown
      drawInkBlob(cx - 1 + swayA * 0.4, 92 + breath * 0.4, 27, 35, 0.94, 0.56);
      drawInkBlob(cx + 3 + swayB * 0.3, 86, 22, 28, 0.88, 0.44);
      // Asymmetric neck & sloping shoulders
      drawInkBlob(cx + swayA * 0.35, 138 + breath * 0.3, 22, 26, 0.92, 0.55);
      drawInkBlob(cx - 21 + swayB * 0.5, 166 + breath * 0.5, 30, 34, 0.9, 0.52);
      drawInkBlob(cx + 23 + swayA * 0.5, 169 - breath * 0.4, 28, 32, 0.88, 0.5);
      // Core upper & mid torso
      drawInkBlob(cx + swayA * 0.3, 206 + breath * 0.6, 36, 62, 0.95, 0.58);
      drawInkBlob(cx - 4 + swayB * 0.4, 262, 30, 56, 0.84, 0.46);
      // Irregular tapering arms (incomplete, fading before hands)
      drawInkBlob(cx - 33 + swayB * 0.7, 228 + Math.sin(t * 1.1) * 2.5, 16, 46, 0.82, 0.44);
      drawInkBlob(cx - 36 + swayA * 0.8, 276, 12, 34, 0.58, 0.26);
      drawInkBlob(cx + 34 + swayA * 0.7, 224 + Math.cos(t * 0.9) * 2.5, 15, 44, 0.8, 0.42);
      drawInkBlob(cx + 37 + swayB * 0.8, 272, 11, 30, 0.54, 0.24);
      // Incomplete lower mass dissolving upward before reaching solid ground
      drawInkBlob(cx - 12 + swayA * 0.6, 322, 20, 48, 0.62, 0.28);
      drawInkBlob(cx + 13 + swayB * 0.6, 318, 19, 46, 0.6, 0.26);
      drawInkBlob(cx + swayB * 0.5, 366, 22, 36, 0.32, 0.12);
    }

    // 2. Rising dark ink particles
    for (let i = this.dreamInkParticles.length - 1; i >= 0; i--) {
      const p = this.dreamInkParticles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.dreamInkParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const lifeRatio = p.age / p.maxAge;
      const fadeEnvelope = Math.sin(lifeRatio * Math.PI);
      const drawX = p.x + Math.sin(p.age * p.swayFreq + p.phase) * p.swayAmp;

      ctx.save();
      ctx.globalAlpha = fadeEnvelope * 0.78 * (this.dreamMode === 'fading' ? 0.95 : this.dreamOpacity);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(drawX, p.y, p.radius * (1 - lifeRatio * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Two luminous almost-white eye points (#DDEAF2) with subtle #788C9E halo (slow irregular pulse)
    if (eyeAlpha > 0.01) {
      const pulse =
        0.72 +
        0.16 * Math.sin(t * 1.18) +
        0.09 * Math.sin(t * 2.65 + 1.2) +
        0.05 * Math.cos(t * 4.1);
      const finalEyeAlpha = clamp(eyeAlpha * pulse, 0, 1);
      const headOffset = Math.sin(t * 0.68) * 0.85;
      const eyeY = 90 + Math.sin(t * 0.95) * 0.7;
      const leftEyeX = 112 + headOffset;
      const rightEyeX = 128 + headOffset;

      const drawEye = (ex: number, ey: number) => {
        // Subtle #788C9E halo
        const halo = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, 11);
        halo.addColorStop(0, `rgba(221, 234, 242, ${(0.82 * finalEyeAlpha).toFixed(3)})`);
        halo.addColorStop(0.32, `rgba(120, 140, 158, ${(0.34 * finalEyeAlpha).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(120, 140, 158, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ex, ey, 11, 0, Math.PI * 2);
        ctx.fill();

        // Crisp #DDEAF2 eye point
        ctx.fillStyle = `rgba(221, 234, 242, ${(0.96 * finalEyeAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 1.9, 0, Math.PI * 2);
        ctx.fill();
      };

      drawEye(leftEyeX, eyeY);
      drawEye(rightEyeX, eyeY);
    }
  }

  private updateBeacons(): void {
    const pulse = 0.92 + Math.sin(this.elapsedTime * 3.2) * 0.1;
    for (const item of this.interactables) {
      const beacon = this.beacons.get(item.id);
      if (!beacon) continue;
      const inRange = Math.abs(item.x - this.playerX) <= INTERACT_RANGE_X;
      const scale = inRange ? pulse * 1.24 : pulse * 0.92;
      beacon.el.style.transform = `translate3d(-50%, 0, 0) scale(${scale.toFixed(3)})`;
      beacon.el.style.opacity = inRange ? '0.92' : beacon.inspected ? '0.26' : '0.56';
    }
  }

  private updateParticles(dt: number): void {
    const ctx = this.particleCtx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.viewW, this.viewH);

    if (this.wantsRain && this.rainStreaks.length > 0) {
      const isDreamRain = this.currentAtmosphere === 'dream-night';
      ctx.lineWidth = 1;
      for (let i = 0; i < this.rainStreaks.length; i++) {
        const drop = this.rainStreaks[i];
        drop.x -= 24 * dt;
        drop.y += drop.speed * dt;
        if (drop.y - drop.len > this.viewH) {
          drop.y = -drop.len;
          drop.x = Math.random() * (this.viewW + 40);
        }
        ctx.strokeStyle = isDreamRain
          ? `rgba(120, 140, 158, ${drop.alpha.toFixed(2)})`
          : `rgba(176, 202, 228, ${drop.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 2.4, drop.y + drop.len);
        ctx.stroke();
      }
    }

    if (this.wantsLeaves && this.autumnLeaves.length > 0) {
      for (let i = 0; i < this.autumnLeaves.length; i++) {
        const leaf = this.autumnLeaves[i];
        leaf.y += leaf.speedY * dt;
        leaf.rot += leaf.rotSpeed * dt;
        if (leaf.y > this.viewH + 16) {
          leaf.y = -14;
          leaf.x = Math.random() * this.viewW;
        }
        const drawX =
          leaf.x + Math.sin(this.elapsedTime * leaf.swayFreq + leaf.phase) * leaf.swayAmp;

        ctx.save();
        ctx.translate(drawX, leaf.y);
        ctx.rotate(leaf.rot);
        ctx.globalAlpha = leaf.alpha;
        ctx.fillStyle = leaf.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size, leaf.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (this.footstepDust.length > 0) {
      for (let i = this.footstepDust.length - 1; i >= 0; i--) {
        const p = this.footstepDust[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.footstepDust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - Math.min(0.9, 3.2 * dt);
        p.vy += 28 * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        ctx.restore();
      }
    }
  }
}
