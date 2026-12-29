import type { CharacterId, Gender } from './types';

export type CharacterEra = 1 | 2 | 3;

export const EVOLVING_CHARACTERS = new Set<string>([
  'protagonist',
  'sister',
  'olivia',
  'lucas',
  'maya',
  'ethan',
]);

export function getCharacterEra(chapter: number): CharacterEra {
  if (chapter <= 10) return 1;
  if (chapter <= 18) return 2;
  return 3;
}

export function getEraLabel(era: CharacterEra): string {
  if (era === 1) return 'Outono · Chegada (16–17 anos)';
  if (era === 2) return 'Inverno · Meses Depois (17–18 anos)';
  return 'Primavera · 1 Ano Depois (18–19 anos)';
}

export function resolveCharacterSprite(
  charId: Exclude<CharacterId, 'narrator' | 'aura'>,
  gender: Gender,
  chapter: number,
): string {
  const era = getCharacterEra(chapter);
  const baseKey = charId === 'protagonist' ? `protagonist_${gender}` : charId;

  if (era === 1 || !EVOLVING_CHARACTERS.has(charId)) {
    return `./art/pixel_${baseKey}.png`;
  }

  return `./art/pixel_${baseKey}_era${era}.png`;
}

export function getEraHeightBonusPct(charId: string, era: CharacterEra): number {
  if (era === 1 || !EVOLVING_CHARACTERS.has(charId)) return 0;
  if (charId === 'sister') {
    return era === 2 ? 1.5 : 3.0;
  }
  return era === 2 ? 1.0 : 1.8;
}
