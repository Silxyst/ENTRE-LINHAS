export type GraphicsPreset = 'high' | 'medium' | 'low';
export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant';
export type FontScale = 'normal' | 'large' | 'xlarge';

export interface GameSettings {
  graphicsPreset: GraphicsPreset;
  particlesEnabled: boolean;
  reducedMotion: boolean;
  textSpeed: TextSpeed;
  fontScale: FontScale;
  highContrast: boolean;
  dyslexiaFont: boolean;
}

const SETTINGS_STORAGE_KEY = 'entre_linhas_settings_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  graphicsPreset: 'high',
  particlesEnabled: true,
  reducedMotion: false,
  textSpeed: 'normal',
  fontScale: 'normal',
  highContrast: false,
  dyslexiaFont: false,
};

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      graphicsPreset:
        parsed.graphicsPreset === 'low' || parsed.graphicsPreset === 'medium' || parsed.graphicsPreset === 'high'
          ? parsed.graphicsPreset
          : DEFAULT_GAME_SETTINGS.graphicsPreset,
      particlesEnabled:
        typeof parsed.particlesEnabled === 'boolean'
          ? parsed.particlesEnabled
          : DEFAULT_GAME_SETTINGS.particlesEnabled,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_GAME_SETTINGS.reducedMotion,
      textSpeed:
        parsed.textSpeed === 'slow' ||
        parsed.textSpeed === 'normal' ||
        parsed.textSpeed === 'fast' ||
        parsed.textSpeed === 'instant'
          ? parsed.textSpeed
          : DEFAULT_GAME_SETTINGS.textSpeed,
      fontScale:
        parsed.fontScale === 'normal' || parsed.fontScale === 'large' || parsed.fontScale === 'xlarge'
          ? parsed.fontScale
          : DEFAULT_GAME_SETTINGS.fontScale,
      highContrast:
        typeof parsed.highContrast === 'boolean'
          ? parsed.highContrast
          : DEFAULT_GAME_SETTINGS.highContrast,
      dyslexiaFont:
        typeof parsed.dyslexiaFont === 'boolean'
          ? parsed.dyslexiaFont
          : DEFAULT_GAME_SETTINGS.dyslexiaFont,
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore restricted storage
  }
}

export function applyPresetToSettings(current: GameSettings, preset: GraphicsPreset): GameSettings {
  if (preset === 'low') {
    return {
      ...current,
      graphicsPreset: 'low',
      particlesEnabled: false,
      reducedMotion: true,
    };
  }
  if (preset === 'medium') {
    return {
      ...current,
      graphicsPreset: 'medium',
      particlesEnabled: true,
      reducedMotion: false,
    };
  }
  return {
    ...current,
    graphicsPreset: 'high',
    particlesEnabled: true,
    reducedMotion: false,
  };
}

export function getTypewriterMsPerChar(speed: TextSpeed): number {
  if (speed === 'instant') return 0;
  if (speed === 'fast') return 11;
  if (speed === 'slow') return 38;
  return 24;
}

export function getFontScaleMultiplier(scale: FontScale): number {
  if (scale === 'xlarge') return 1.18;
  if (scale === 'large') return 1.09;
  return 1.0;
}
