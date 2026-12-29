export type Gender = 'fem' | 'masc';

export type DayPeriod = 'morning' | 'school' | 'afternoon' | 'evening';

export type CharacterId =
  | 'protagonist'
  | 'mother'
  | 'father'
  | 'sister'
  | 'olivia'
  | 'ethan'
  | 'maya'
  | 'noah'
  | 'lucas'
  | 'chloe'
  | 'leo'
  | 'clara'
  | 'arthur'
  | 'aura'
  | 'narrator';

export type RelationBand = 'distant' | 'guarded' | 'familiar' | 'close';

export type RomancePartnerId = 'olivia' | 'maya' | 'ethan' | 'lucas';

export type RomanceStage = 'none' | 'spark' | 'close' | 'dating' | 'broken';

export type EndingId =
  | 'ancora'
  | 'eco_compartilhado'
  | 'cinzas_no_bolso'
  | 'vidro_fechado'
  | 'corredor_sem_fim'
  | 'mala_pronta';

export interface RomanceRouteState {
  stage: RomanceStage;
  moments: number;
  jealousy?: number;     // 0..100 — rises when player hides plans, flirts or cheats
  trustScore?: number;   // 0..100 — deepens on honest moments, drops on secrecy/betrayal
  lastBeat?: string;
}

export interface RomanceState {
  activePartner: RomancePartnerId | null;
  brokenWith: RomancePartnerId | null;
  affairPartner?: RomancePartnerId | null;
  betrayed?: boolean;
  affairExposed?: boolean;
  forgivenAfterBetrayal?: boolean;
  routes: Record<RomancePartnerId, RomanceRouteState>;
}

export interface RelationshipState {
  knowledge: string[];
  proximity: RelationBand;
  trust: RelationBand;
}

export interface AuraInternalState {
  isolation: number;      // 0..100 (invisible to player)
  resentment: number;     // 0..100 (invisible to player)
  selfNegation: number;   // 0..100 (invisible to player)
  disconnection: number;  // 0..100 (invisible to player)
}

export interface DecisionRecord {
  id: string;
  sceneId: string;
  choiceId: string;
  label: string;
  timestamp: string;
  auditNote: string;
}

export interface GameState {
  schemaVersion: string;
  gender: Gender;
  chapter: number;
  day: number;
  period: DayPeriod;
  currentSceneId: string;
  currentNodeId: string;
  flags: Record<string, boolean>;
  inspectedHotspots: Record<string, boolean>;
  relationships: Record<string, Record<string, RelationshipState>>;
  romance?: RomanceState;
  aura: AuraInternalState;
  decisions: DecisionRecord[];
  history: Array<{ speaker: string; text: string }>;
}

export interface HotspotItem {
  id: string;
  label: string;
  xPercent: number; // 0..100
  yPercent: number; // 0..100
  description: (gender: Gender, state: GameState) => string;
  flagToSet?: string;
  auraDelta?: Partial<AuraInternalState>;
}

export interface ChoiceOption {
  id: string;
  text: (gender: Gender) => string;
  nextNodeId: string;
  condition?: (state: GameState) => boolean;
  flagToSet?: string;
  knowledgePair?: { from: CharacterId; to: CharacterId; fact: string };
  relationShift?: {
    from: CharacterId;
    to: CharacterId;
    proximity?: RelationBand;
    trust?: RelationBand;
  };
  auraDelta?: Partial<AuraInternalState>;
  romanceShift?: {
    partner: RomancePartnerId;
    stage: RomanceStage;
    beat?: string;
  };
  jealousyDelta?: {
    partner: RomancePartnerId;
    delta: number;
  };
  trustDelta?: {
    partner: RomancePartnerId;
    delta: number;
  };
  betrayalEvent?: {
    type: 'cheat' | 'expose' | 'forgive' | 'breakup';
    withPartner?: RomancePartnerId;
  };
  decisionId?: string;
  auditNote?: string;
  isNegativeOption?: boolean;
}

export interface SabotagedChoiceConfig {
  choiceId: string;
  corruptedText: string;
  holdMs?: number;
}

export interface AuraInterferenceConfig {
  mode: 'breathe' | 'wires';
  forcedNegativeChoiceId: string;
  whisper: string;
}

export interface StoryNode {
  id: string;
  sceneId: string;
  background: string;
  locationLabel: string;
  timeLabel: string;
  period: DayPeriod;
  atmosphere?: 'warm-morning' | 'overcast-street' | 'autumn-college' | 'quiet-offscreen' | 'subtle-aura' | 'dream-night';
  isOffscreen?: boolean;
  offscreenTitle?: string;
  speaker: CharacterId;
  speakerDisplay?: (gender: Gender) => string;
  leftChar?: { id: CharacterId; active?: boolean };
  rightChar?: { id: CharacterId; active?: boolean };
  text: (gender: Gender, state: GameState) => string;
  hotspots?: HotspotItem[];
  choices?: ChoiceOption[];
  nextNodeId?: string;
  flagToSet?: string;
  auraInterference?: AuraInterferenceConfig;
  sabotagedChoice?: SabotagedChoiceConfig;
  audioCue?: 'catharsis' | 'jealousy' | 'heartbreak' | 'dread' | 'glitch' | 'warmth' | 'knock';
  isEndOfAct1?: boolean;
  isEndOfAct2?: boolean;
  isEndOfAct3?: boolean;
  isEndOfAct4?: boolean;
  isEndOfAct5?: boolean;
  isEndOfAct6?: boolean;
  isEndOfAct7?: boolean;
  endOfChapter?: number;
  endingId?: EndingId;
}
