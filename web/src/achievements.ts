import { readSecureStorage, writeSecureStorage } from './security';

export type AchievementId =
  | 'first_step'
  | 'curious_eye'
  | 'deep_observer'
  | 'steady_hands'
  | 'flawless_focus'
  | 'voice_reclaimed'
  | 'steady_breath'
  | 'keeper_of_records'
  | 'first_ending'
  | 'all_endings';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  icon: string;
}

const ACHIEVEMENTS_STORAGE_KEY = 'entre_linhas_achievements_v1';

export const ACHIEVEMENTS: readonly AchievementDef[] = Object.freeze([
  {
    id: 'first_step',
    title: 'Primeiro Passo em Westbridge',
    description: 'Iniciou sua jornada em ENTRE LINHAS.',
    icon: '🌧️',
  },
  {
    id: 'curious_eye',
    title: 'Olhar Atento',
    description: 'Examinou 5 objetos ou detalhes pelos cenários.',
    icon: '🔍',
  },
  {
    id: 'deep_observer',
    title: 'Nas Entrelinhas',
    description: 'Examinou 15 objetos ou detalhes pelos cenários.',
    icon: '🕯️',
  },
  {
    id: 'steady_hands',
    title: 'Mãos Firmes',
    description: 'Concluiu um minigame interativo sem pular.',
    icon: '🎯',
  },
  {
    id: 'flawless_focus',
    title: 'Precisão Silenciosa',
    description: 'Completou um minigame com desempenho perfeito.',
    icon: '✨',
  },
  {
    id: 'voice_reclaimed',
    title: 'Voz Recuperada',
    description: 'Resistiu a uma escolha sabotada e recuperou a própria fala.',
    icon: '🗣️',
  },
  {
    id: 'steady_breath',
    title: 'Contra a Maré',
    description: 'Superou um desafio de respiração ou arames da Voz Interior.',
    icon: '🫁',
  },
  {
    id: 'keeper_of_records',
    title: 'Guardião da Memória',
    description: 'Salvou seu progresso em um registro manual.',
    icon: '📓',
  },
  {
    id: 'first_ending',
    title: 'Fim da Linha',
    description: 'Alcançou um dos finais de ENTRE LINHAS.',
    icon: '🏁',
  },
  {
    id: 'all_endings',
    title: 'Todas as Margens',
    description: 'Desbloqueou todos os 6 finais da história.',
    icon: '🏆',
  },
]);

const VALID_ACHIEVEMENT_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

export function loadUnlockedAchievements(): AchievementId[] {
  try {
    const parsed = readSecureStorage<unknown>(ACHIEVEMENTS_STORAGE_KEY, {
      suppressTamperReport: true,
    });
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (id): id is AchievementId =>
            typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id),
        ),
      ),
    );
  } catch {
    return [];
  }
}

export function unlockAchievement(id: AchievementId): {
  newlyUnlocked: boolean;
  achievement: AchievementDef;
} {
  const achievement = ACHIEVEMENTS.find((a) => a.id === id) ?? ACHIEVEMENTS[0];
  const unlocked = loadUnlockedAchievements();
  if (unlocked.includes(id)) {
    return { newlyUnlocked: false, achievement };
  }
  unlocked.push(id);
  writeSecureStorage(ACHIEVEMENTS_STORAGE_KEY, unlocked);
  return { newlyUnlocked: true, achievement };
}
