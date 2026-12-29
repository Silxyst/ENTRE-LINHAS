import type {
  AuraInternalState,
  CharacterId,
  ChoiceOption,
  DecisionRecord,
  GameState,
  Gender,
  HotspotItem,
  RelationshipState,
  RomancePartnerId,
  RomanceStage,
  RomanceState,
} from './types';
import {
  readSecureStorage,
  removeSecureStorage,
  sanitizeGameState,
  signExportPayload,
  verifyExportPayload,
  writeSecureStorage,
} from './security';

export const SCHEMA_VERSION = '1.0.0';

export const SAVE_SLOTS = Object.freeze([
  'entre_linhas_slot_1',
  'entre_linhas_slot_2',
  'entre_linhas_slot_3',
] as const);
export const AUTOSAVE_SLOT = 'entre_linhas_autosave';

let validNodeIds: ReadonlySet<string> | undefined;

export function setValidNodeIds(ids: ReadonlySet<string>): void {
  validNodeIds = new Set(ids);
}

export interface SaveSlotSummary {
  slotKey: string;
  gender: Gender;
  locationLabel: string;
  savedAt: string;
  decisionsCount: number;
}

const SAVE_META_PREFIX = 'meta:';

function clampAura(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function createDefaultRelationship(from: CharacterId, to: CharacterId): RelationshipState {
  const family: CharacterId[] = ['protagonist', 'mother', 'father', 'sister'];
  const bothFamily = family.includes(from) && family.includes(to);
  if (bothFamily) {
    return {
      knowledge: [],
      proximity: 'familiar',
      trust: 'familiar',
    };
  }
  return {
    knowledge: [],
    proximity: 'distant',
    trust: 'guarded',
  };
}

export const CHARACTER_IDS: readonly CharacterId[] = Object.freeze([
  'protagonist',
  'mother',
  'father',
  'sister',
  'olivia',
  'ethan',
  'maya',
  'noah',
  'lucas',
  'chloe',
  'leo',
  'clara',
  'arthur',
]);

function createInitialRelationships(): Record<string, Record<string, RelationshipState>> {
  const table: Record<string, Record<string, RelationshipState>> = {};

  for (const from of CHARACTER_IDS) {
    table[from] = {};
    for (const to of CHARACTER_IDS) {
      if (from !== to) {
        table[from][to] = createDefaultRelationship(from, to);
      }
    }
  }

  return table;
}

function mergeRelationships(
  saved?: Record<string, Record<string, RelationshipState>>,
): Record<string, Record<string, RelationshipState>> {
  const merged = createInitialRelationships();
  if (!saved) return merged;

  for (const [from, targets] of Object.entries(saved)) {
    if (!targets || typeof targets !== 'object') continue;
    if (!merged[from]) {
      merged[from] = {};
    }
    for (const [to, rel] of Object.entries(targets)) {
      if (from === to || !rel || typeof rel !== 'object') continue;
      const base = merged[from][to];
      merged[from][to] = {
        knowledge: Array.isArray(rel.knowledge) ? [...rel.knowledge] : [...(base?.knowledge ?? [])],
        proximity: rel.proximity ?? base?.proximity ?? 'distant',
        trust: rel.trust ?? base?.trust ?? 'guarded',
      };
    }
  }

  return merged;
}

function cloneRelationships(
  relationships: Record<string, Record<string, RelationshipState>>,
): Record<string, Record<string, RelationshipState>> {
  const copy: Record<string, Record<string, RelationshipState>> = {};
  for (const [from, targets] of Object.entries(relationships)) {
    copy[from] = {};
    for (const [to, rel] of Object.entries(targets)) {
      copy[from][to] = {
        knowledge: [...rel.knowledge],
        proximity: rel.proximity,
        trust: rel.trust,
      };
    }
  }
  return copy;
}

function mergeAura(current: AuraInternalState, delta?: Partial<AuraInternalState>): AuraInternalState {
  if (!delta) return { ...current };
  return {
    isolation: clampAura(current.isolation + (delta.isolation ?? 0)),
    resentment: clampAura(current.resentment + (delta.resentment ?? 0)),
    selfNegation: clampAura(current.selfNegation + (delta.selfNegation ?? 0)),
    disconnection: clampAura(current.disconnection + (delta.disconnection ?? 0)),
  };
}

const ROMANCE_PARTNERS: readonly RomancePartnerId[] = ['olivia', 'maya', 'ethan', 'lucas'];

const ROMANCE_STAGE_RANK: Record<RomanceStage, number> = {
  none: 0,
  spark: 1,
  close: 2,
  dating: 3,
  broken: 4,
};

export function createInitialRomanceState(): RomanceState {
  return {
    activePartner: null,
    brokenWith: null,
    affairPartner: null,
    betrayed: false,
    affairExposed: false,
    forgivenAfterBetrayal: false,
    routes: {
      olivia: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
      maya: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
      ethan: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
      lucas: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
    },
  };
}

function mergeRomanceState(saved?: RomanceState): RomanceState {
  const base = createInitialRomanceState();
  if (!saved || typeof saved !== 'object') return base;
  for (const id of ROMANCE_PARTNERS) {
    const r = saved.routes?.[id];
    if (r && typeof r === 'object') {
      base.routes[id] = {
        stage: r.stage ?? 'none',
        moments: typeof r.moments === 'number' ? r.moments : 0,
        jealousy: typeof r.jealousy === 'number' ? clampAura(r.jealousy) : 0,
        trustScore: typeof r.trustScore === 'number' ? clampAura(r.trustScore) : 50,
        lastBeat: typeof r.lastBeat === 'string' ? r.lastBeat : undefined,
      };
    }
  }
  base.activePartner =
    saved.activePartner && ROMANCE_PARTNERS.includes(saved.activePartner) ? saved.activePartner : null;
  base.brokenWith =
    saved.brokenWith && ROMANCE_PARTNERS.includes(saved.brokenWith) ? saved.brokenWith : null;
  base.affairPartner =
    saved.affairPartner && ROMANCE_PARTNERS.includes(saved.affairPartner) ? saved.affairPartner : null;
  base.betrayed = Boolean(saved.betrayed);
  base.affairExposed = Boolean(saved.affairExposed);
  base.forgivenAfterBetrayal = Boolean(saved.forgivenAfterBetrayal);
  return base;
}

export function createInitialState(gender: Gender, startNodeId: string): GameState {
  return {
    schemaVersion: SCHEMA_VERSION,
    gender,
    chapter: 1,
    day: 1,
    period: 'morning',
    currentSceneId: 'opening',
    currentNodeId: startNodeId,
    flags: {},
    inspectedHotspots: {},
    relationships: createInitialRelationships(),
    romance: createInitialRomanceState(),
    aura: {
      isolation: 0,
      resentment: 0,
      selfNegation: 0,
      disconnection: 0,
    },
    decisions: [],
    history: [],
  };
}

export function saveToSlot(slotKey: string, state: GameState, locationLabel?: string): void {
  try {
    const payload: GameState = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
    };
    writeSecureStorage(slotKey, payload);
    const meta: SaveSlotSummary = {
      slotKey,
      gender: state.gender,
      locationLabel: locationLabel ?? state.currentSceneId,
      savedAt: new Date().toISOString(),
      decisionsCount: state.decisions.length,
    };
    writeSecureStorage(`${SAVE_META_PREFIX}${slotKey}`, meta);
  } catch {
    // Storage quota or restricted browser context
  }
}

export function loadFromSlot(slotKey: string): GameState | null {
  try {
    const rawState = readSecureStorage<unknown>(slotKey);
    if (!rawState) return null;
    const sanitized = sanitizeGameState(rawState, validNodeIds);
    if (!sanitized) return null;
    return {
      ...sanitized,
      relationships: mergeRelationships(sanitized.relationships),
      romance: mergeRomanceState(sanitized.romance),
    };
  } catch {
    return null;
  }
}

export function hasSave(slotKey: string): boolean {
  try {
    return loadFromSlot(slotKey) !== null;
  } catch {
    return false;
  }
}

export function getSaveSummary(slotKey: string): SaveSlotSummary | null {
  try {
    const rawMeta = readSecureStorage<unknown>(`${SAVE_META_PREFIX}${slotKey}`, {
      suppressTamperReport: true,
    });
    if (rawMeta && typeof rawMeta === 'object' && !Array.isArray(rawMeta)) {
      const m = rawMeta as Record<string, unknown>;
      if (
        typeof m.slotKey === 'string' &&
        (m.gender === 'fem' || m.gender === 'masc') &&
        typeof m.locationLabel === 'string' &&
        typeof m.savedAt === 'string' &&
        typeof m.decisionsCount === 'number'
      ) {
        return {
          slotKey: m.slotKey,
          gender: m.gender,
          locationLabel: m.locationLabel.slice(0, 140),
          savedAt: m.savedAt.slice(0, 64),
          decisionsCount: Math.max(0, Math.floor(m.decisionsCount)),
        };
      }
    }
    const state = loadFromSlot(slotKey);
    if (!state) return null;
    return {
      slotKey,
      gender: state.gender,
      locationLabel: state.currentSceneId,
      savedAt: '',
      decisionsCount: state.decisions.length,
    };
  } catch {
    return null;
  }
}

export function clearSlot(slotKey: string): void {
  try {
    removeSecureStorage(slotKey);
    removeSecureStorage(`${SAVE_META_PREFIX}${slotKey}`);
  } catch {
    // Ignore storage errors
  }
}

export function exportSaveJson(state: GameState): void {
  const exportedAt = new Date().toISOString();
  const game = `ENTRE LINHAS — Parte ${state.chapter}`;
  const signature = signExportPayload(state);
  const payload = {
    exportedAt,
    game,
    integrity: {
      version: 2,
      signature,
    },
    state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  link.href = url;
  link.download = `entre-linhas-save-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function importSaveJson(
  rawText: string,
): { ok: true; state: GameState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as {
      integrity?: { version?: number; signature?: string };
      state?: unknown;
    };
    if (!parsed || typeof parsed !== 'object' || !parsed.state) {
      return { ok: false, error: 'Arquivo de registro inválido.' };
    }
    const sig = parsed.integrity?.signature;
    if (typeof sig !== 'string' || !verifyExportPayload(parsed.state, sig)) {
      return {
        ok: false,
        error: 'Assinatura de segurança inválida ou arquivo adulterado.',
      };
    }
    const sanitized = sanitizeGameState(parsed.state, validNodeIds);
    if (!sanitized) {
      return {
        ok: false,
        error: 'Registro incompatível com a versão atual do jogo.',
      };
    }
    return {
      ok: true,
      state: {
        ...sanitized,
        relationships: mergeRelationships(sanitized.relationships),
        romance: mergeRomanceState(sanitized.romance),
      },
    };
  } catch {
    return { ok: false, error: 'Não foi possível ler o arquivo JSON.' };
  }
}

export function applyChoiceEffects(state: GameState, choice: ChoiceOption, sceneId: string): GameState {
  const nextFlags = { ...state.flags };
  if (choice.flagToSet) {
    nextFlags[choice.flagToSet] = true;
  }

  const nextRelationships = cloneRelationships(state.relationships);

  if (choice.knowledgePair) {
    const { from, to, fact } = choice.knowledgePair;
    if (!nextRelationships[from]) nextRelationships[from] = {};
    if (!nextRelationships[from][to]) {
      nextRelationships[from][to] = createDefaultRelationship(from, to);
    }
    if (!nextRelationships[from][to].knowledge.includes(fact)) {
      nextRelationships[from][to].knowledge.push(fact);
    }
  }

  if (choice.relationShift) {
    const { from, to, proximity, trust } = choice.relationShift;
    if (!nextRelationships[from]) nextRelationships[from] = {};
    if (!nextRelationships[from][to]) {
      nextRelationships[from][to] = createDefaultRelationship(from, to);
    }
    if (proximity) nextRelationships[from][to].proximity = proximity;
    if (trust) nextRelationships[from][to].trust = trust;
  }

  const nextRomance = mergeRomanceState(state.romance);
  if (choice.romanceShift) {
    const { partner, stage, beat } = choice.romanceShift;
    const prev = nextRomance.routes[partner];
    const shouldAdvance =
      stage === 'broken' || ROMANCE_STAGE_RANK[stage] >= ROMANCE_STAGE_RANK[prev.stage];
    nextRomance.routes[partner] = {
      ...prev,
      stage: shouldAdvance ? stage : prev.stage,
      moments: prev.moments + 1,
      lastBeat: beat ?? prev.lastBeat,
    };
    if (stage === 'dating') {
      nextRomance.activePartner = partner;
      if (nextRomance.brokenWith === partner) nextRomance.brokenWith = null;
    } else if (stage === 'broken') {
      if (nextRomance.activePartner === partner) nextRomance.activePartner = null;
      nextRomance.brokenWith = partner;
    }
  }

  if (choice.jealousyDelta) {
    const { partner, delta } = choice.jealousyDelta;
    const prev = nextRomance.routes[partner];
    const nextJealousy = clampAura((prev.jealousy ?? 0) + delta);
    nextRomance.routes[partner] = {
      ...prev,
      jealousy: nextJealousy,
    };
    nextFlags.romance_ciumes_ativo = nextJealousy >= 35;
  }

  if (choice.trustDelta) {
    const { partner, delta } = choice.trustDelta;
    const prev = nextRomance.routes[partner];
    nextRomance.routes[partner] = {
      ...prev,
      trustScore: clampAura((prev.trustScore ?? 50) + delta),
    };
  }

  if (choice.betrayalEvent) {
    const { type, withPartner } = choice.betrayalEvent;
    if (type === 'cheat') {
      nextRomance.betrayed = true;
      nextFlags.romance_traiu = true;
      if (withPartner && withPartner !== nextRomance.activePartner) {
        nextRomance.affairPartner = withPartner;
      }
      if (nextRomance.activePartner) {
        const cur = nextRomance.routes[nextRomance.activePartner];
        nextRomance.routes[nextRomance.activePartner] = {
          ...cur,
          jealousy: clampAura((cur.jealousy ?? 0) + 45),
          trustScore: clampAura((cur.trustScore ?? 50) - 40),
        };
      }
    } else if (type === 'expose') {
      nextRomance.affairExposed = true;
      nextFlags.romance_traicao_descoberta = true;
    } else if (type === 'forgive') {
      nextRomance.forgivenAfterBetrayal = true;
      nextFlags.romance_perdoado = true;
    } else if (type === 'breakup') {
      if (nextRomance.activePartner) {
        const ex = nextRomance.activePartner;
        nextRomance.routes[ex] = { ...nextRomance.routes[ex], stage: 'broken' };
        nextRomance.brokenWith = ex;
        nextRomance.activePartner = null;
      }
      nextFlags.romance_namorando = false;
      nextFlags.romance_terminou = true;
    }
  }

  const nextAura = mergeAura(state.aura, choice.auraDelta);

  const nextDecisions: DecisionRecord[] = [...state.decisions];
  if (choice.decisionId || choice.auditNote) {
    nextDecisions.push({
      id: choice.decisionId ?? choice.id,
      sceneId,
      choiceId: choice.id,
      label: choice.text(state.gender),
      timestamp: new Date().toISOString(),
      auditNote: choice.auditNote ?? '',
    });
  }

  return {
    ...state,
    flags: nextFlags,
    relationships: nextRelationships,
    romance: nextRomance,
    aura: nextAura,
    decisions: nextDecisions,
  };
}

export function applyHotspotEffects(state: GameState, hotspot: HotspotItem): GameState {
  const nextFlags = { ...state.flags };
  if (hotspot.flagToSet) {
    nextFlags[hotspot.flagToSet] = true;
  }

  return {
    ...state,
    flags: nextFlags,
    inspectedHotspots: {
      ...state.inspectedHotspots,
      [hotspot.id]: true,
    },
    aura: mergeAura(state.aura, hotspot.auraDelta),
  };
}
