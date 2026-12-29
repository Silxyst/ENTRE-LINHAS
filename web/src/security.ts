import type {
  AuraInternalState,
  CharacterId,
  DayPeriod,
  DecisionRecord,
  GameState,
  Gender,
  RelationBand,
  RelationshipState,
  RomancePartnerId,
  RomanceRouteState,
  RomanceStage,
  RomanceState,
} from './types';

export type TamperReason =
  | 'storage_tamper'
  | 'memory_tamper'
  | 'speedhack_detected'
  | 'synthetic_input'
  | 'clock_hook'
  | 'devtools_blocked'
  | 'iframe_embed';

export interface TamperEvent {
  reason: TamperReason;
  detail?: string;
  at: number;
}

type TamperListener = (event: TamperEvent) => void;

const SECRET_SEED_A = 0x9e3779b9;
const SECRET_SEED_B = 0x85ebca6b;
const SECRET_SEED_C = 0xc2b2ae35;
const SECRET_SEED_D = 0x27d4eb2f;
const SCHEMA_VERSION = '1.0.0';
const ENVELOPE_VERSION = 2;

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_PERIODS = new Set<DayPeriod>(['morning', 'school', 'afternoon', 'evening']);
const VALID_BANDS = new Set<RelationBand>(['distant', 'guarded', 'familiar', 'close']);
const VALID_PARTNERS = new Set<RomancePartnerId>(['olivia', 'maya', 'ethan', 'lucas']);
const VALID_STAGES = new Set<RomanceStage>(['none', 'spark', 'close', 'dating', 'broken']);
const VALID_CHARACTERS = new Set<CharacterId>([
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
  'aura',
  'narrator',
]);

// Capture native browser APIs at module load before any runtime script can monkey-patch them
const hasWindow = typeof window !== 'undefined';
const hasPerformance = typeof performance !== 'undefined' && typeof performance.now === 'function';
const nativePerfNow: () => number = hasPerformance
  ? performance.now.bind(performance)
  : () => Date.now();
const nativeDateNow: () => number = Date.now.bind(Date);
const nativeStorageGet: ((this: Storage, key: string) => string | null) | null =
  hasWindow && typeof Storage !== 'undefined' ? Storage.prototype.getItem : null;
const nativeStorageSet: ((this: Storage, key: string, value: string) => void) | null =
  hasWindow && typeof Storage !== 'undefined' ? Storage.prototype.setItem : null;
const nativeStorageRemove: ((this: Storage, key: string) => void) | null =
  hasWindow && typeof Storage !== 'undefined' ? Storage.prototype.removeItem : null;

const tamperListeners = new Set<TamperListener>();
let runtimeInitialized = false;
let clockMonitorTimer: number | null = null;

function isProductionEnv(): boolean {
  try {
    return Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);
  } catch {
    return false;
  }
}

export function secureNow(): number {
  return nativePerfNow();
}

export function clampFrameDt(dtSeconds: number, maxDt = 0.1): number {
  if (!Number.isFinite(dtSeconds) || dtSeconds < 0) return 0;
  return Math.min(dtSeconds, maxDt);
}

export function reportTamper(reason: TamperReason, detail?: string): void {
  const event: TamperEvent = {
    reason,
    detail,
    at: nativeDateNow(),
  };
  for (const listener of tamperListeners) {
    try {
      listener(event);
    } catch {
      // Never let a listener break execution
    }
  }
}

function fmix32(h: number): number {
  let x = h >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}

function fnv1a32(input: string, seed: number): number {
  let hash = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i) & 0xff;
    hash = Math.imul(hash, 0x01000193) >>> 0;
    const hi = input.charCodeAt(i) >>> 8;
    if (hi !== 0) {
      hash ^= hi;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return fmix32(hash);
}

function toHex32(n: number): string {
  return (n >>> 0).toString(16).padStart(8, '0');
}

function computeMac(domainKey: string, version: number, nonceHex: string, payloadB64: string): string {
  const input = `${version}|${domainKey}|${nonceHex}|${payloadB64}`;
  const h1 = fnv1a32(input, SECRET_SEED_A);
  const h2 = fnv1a32(`b:${input}`, SECRET_SEED_B ^ h1);
  const h3 = fnv1a32(`c:${input}`, SECRET_SEED_C ^ h2);
  const h4 = fnv1a32(`d:${input}`, SECRET_SEED_D ^ h3);
  return `${toHex32(h1)}${toHex32(h2)}${toHex32(h3)}${toHex32(h4)}`;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function randomNonceHex(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return toHex32(buf[0]);
  }
  const fallback = ((Math.random() * 0xffffffff) >>> 0) ^ (nativeDateNow() >>> 0);
  return toHex32(fallback);
}

function xorshift32(state: number): number {
  let x = state >>> 0;
  if (x === 0) x = 0x6d2b79f5;
  x ^= (x << 13) >>> 0;
  x ^= x >>> 17;
  x ^= (x << 5) >>> 0;
  return x >>> 0;
}

function encodeUtf8(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const encoded = unescape(encodeURIComponent(str));
  const out = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i++) {
    out[i] = encoded.charCodeAt(i);
  }
  return out;
}

function decodeUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  let raw = '';
  for (let i = 0; i < bytes.length; i++) {
    raw += String.fromCharCode(bytes[i]);
  }
  return decodeURIComponent(escape(raw));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function deriveStreamSeed(domainKey: string, nonceHex: string): number {
  return fnv1a32(`${domainKey}:${nonceHex}`, SECRET_SEED_A ^ SECRET_SEED_C) || 0x13572468;
}

function obfuscatePayload(plainJson: string, domainKey: string, nonceHex: string): string {
  const bytes = encodeUtf8(plainJson);
  let state = deriveStreamSeed(domainKey, nonceHex);
  const xored = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    state = xorshift32(state);
    xored[i] = bytes[i] ^ (state & 0xff);
  }
  return bytesToBase64(xored);
}

function deobfuscatePayload(payloadB64: string, domainKey: string, nonceHex: string): string {
  const bytes = base64ToBytes(payloadB64);
  let state = deriveStreamSeed(domainKey, nonceHex);
  const plain = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    state = xorshift32(state);
    plain[i] = bytes[i] ^ (state & 0xff);
  }
  return decodeUtf8(plain);
}

interface StorageEnvelope {
  v: number;
  n: string;
  p: string;
  s: string;
}

export function writeSecureStorage(key: string, value: unknown): boolean {
  if (!hasWindow || !nativeStorageSet) return false;
  try {
    const plainJson = JSON.stringify(value);
    const nonceHex = randomNonceHex();
    const payloadB64 = obfuscatePayload(plainJson, key, nonceHex);
    const sig = computeMac(key, ENVELOPE_VERSION, nonceHex, payloadB64);
    const envelope: StorageEnvelope = {
      v: ENVELOPE_VERSION,
      n: nonceHex,
      p: payloadB64,
      s: sig,
    };
    nativeStorageSet.call(window.localStorage, key, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function readSecureStorage<T>(
  key: string,
  options?: { suppressTamperReport?: boolean },
): T | null {
  if (!hasWindow || !nativeStorageGet) return null;
  let raw: string | null = null;
  try {
    raw = nativeStorageGet.call(window.localStorage, key);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<StorageEnvelope>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.v !== ENVELOPE_VERSION ||
      typeof parsed.n !== 'string' ||
      typeof parsed.p !== 'string' ||
      typeof parsed.s !== 'string'
    ) {
      if (!options?.suppressTamperReport) {
        reportTamper('storage_tamper', key);
      }
      return null;
    }

    const expectedSig = computeMac(key, parsed.v, parsed.n, parsed.p);
    if (!constantTimeEquals(parsed.s, expectedSig)) {
      if (!options?.suppressTamperReport) {
        reportTamper('storage_tamper', key);
      }
      return null;
    }

    const jsonStr = deobfuscatePayload(parsed.p, key, parsed.n);
    return JSON.parse(jsonStr) as T;
  } catch {
    if (!options?.suppressTamperReport) {
      reportTamper('storage_tamper', key);
    }
    return null;
  }
}

export function removeSecureStorage(key: string): void {
  if (!hasWindow || !nativeStorageRemove) return;
  try {
    nativeStorageRemove.call(window.localStorage, key);
  } catch {
    // Ignore restricted storage errors
  }
}

export function signExportPayload(payload: unknown): string {
  const canonical = JSON.stringify(payload);
  const b64 = bytesToBase64(encodeUtf8(canonical));
  return computeMac('entre_linhas_export', ENVELOPE_VERSION, 'export', b64);
}

export function verifyExportPayload(payload: unknown, sig: string): boolean {
  if (typeof sig !== 'string' || sig.length !== 32) return false;
  const expected = signExportPayload(payload);
  return constantTimeEquals(sig, expected);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeAura(raw: unknown): AuraInternalState {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    isolation: clampInt(obj.isolation, 0, 100, 0),
    resentment: clampInt(obj.resentment, 0, 100, 0),
    selfNegation: clampInt(obj.selfNegation, 0, 100, 0),
    disconnection: clampInt(obj.disconnection, 0, 100, 0),
  };
}

function sanitizeBooleanMap(raw: unknown, maxKeys = 500): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= maxKeys) break;
    if (DANGEROUS_KEYS.has(k) || k.length > 120) continue;
    if (typeof v === 'boolean') {
      out[k] = v;
      count++;
    }
  }
  return out;
}

function sanitizeRelationships(
  raw: unknown,
): Record<string, Record<string, RelationshipState>> {
  const out: Record<string, Record<string, RelationshipState>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;

  for (const [from, targets] of Object.entries(raw as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(from) || !VALID_CHARACTERS.has(from as CharacterId)) continue;
    if (!targets || typeof targets !== 'object' || Array.isArray(targets)) continue;
    out[from] = {};
    for (const [to, rel] of Object.entries(targets as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(to) || !VALID_CHARACTERS.has(to as CharacterId) || from === to) {
        continue;
      }
      if (!rel || typeof rel !== 'object' || Array.isArray(rel)) continue;
      const r = rel as Record<string, unknown>;
      const knowledge: string[] = [];
      if (Array.isArray(r.knowledge)) {
        for (const item of r.knowledge) {
          if (knowledge.length >= 200) break;
          if (typeof item === 'string' && item.length <= 200) {
            knowledge.push(item);
          }
        }
      }
      out[from][to] = {
        knowledge,
        proximity: VALID_BANDS.has(r.proximity as RelationBand)
          ? (r.proximity as RelationBand)
          : 'distant',
        trust: VALID_BANDS.has(r.trust as RelationBand)
          ? (r.trust as RelationBand)
          : 'guarded',
      };
    }
  }
  return out;
}

function sanitizeRomance(raw: unknown): RomanceState {
  const baseRoutes: Record<RomancePartnerId, RomanceRouteState> = {
    olivia: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
    maya: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
    ethan: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
    lucas: { stage: 'none', moments: 0, jealousy: 0, trustScore: 50 },
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      activePartner: null,
      brokenWith: null,
      affairPartner: null,
      betrayed: false,
      affairExposed: false,
      forgivenAfterBetrayal: false,
      routes: baseRoutes,
    };
  }

  const obj = raw as Record<string, unknown>;
  const rawRoutes =
    obj.routes && typeof obj.routes === 'object' && !Array.isArray(obj.routes)
      ? (obj.routes as Record<string, unknown>)
      : {};

  for (const partner of VALID_PARTNERS) {
    const r = rawRoutes[partner];
    if (r && typeof r === 'object' && !Array.isArray(r)) {
      const rr = r as Record<string, unknown>;
      baseRoutes[partner] = {
        stage: VALID_STAGES.has(rr.stage as RomanceStage)
          ? (rr.stage as RomanceStage)
          : 'none',
        moments: clampInt(rr.moments, 0, 999, 0),
        jealousy: clampInt(rr.jealousy, 0, 100, 0),
        trustScore: clampInt(rr.trustScore, 0, 100, 50),
        lastBeat:
          typeof rr.lastBeat === 'string' ? rr.lastBeat.slice(0, 200) : undefined,
      };
    }
  }

  const activePartner = VALID_PARTNERS.has(obj.activePartner as RomancePartnerId)
    ? (obj.activePartner as RomancePartnerId)
    : null;
  const brokenWith = VALID_PARTNERS.has(obj.brokenWith as RomancePartnerId)
    ? (obj.brokenWith as RomancePartnerId)
    : null;
  const affairPartner = VALID_PARTNERS.has(obj.affairPartner as RomancePartnerId)
    ? (obj.affairPartner as RomancePartnerId)
    : null;

  return {
    activePartner,
    brokenWith,
    affairPartner,
    betrayed: Boolean(obj.betrayed),
    affairExposed: Boolean(obj.affairExposed),
    forgivenAfterBetrayal: Boolean(obj.forgivenAfterBetrayal),
    routes: baseRoutes,
  };
}

function sanitizeDecisions(raw: unknown): DecisionRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: DecisionRecord[] = [];
  for (const item of raw) {
    if (out.length >= 2000) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || typeof rec.choiceId !== 'string') continue;
    out.push({
      id: rec.id.slice(0, 120),
      sceneId: typeof rec.sceneId === 'string' ? rec.sceneId.slice(0, 120) : '',
      choiceId: rec.choiceId.slice(0, 120),
      label: typeof rec.label === 'string' ? rec.label.slice(0, 300) : '',
      timestamp: typeof rec.timestamp === 'string' ? rec.timestamp.slice(0, 64) : '',
      auditNote: typeof rec.auditNote === 'string' ? rec.auditNote.slice(0, 300) : '',
    });
  }
  return out;
}

function sanitizeHistory(raw: unknown): Array<{ speaker: string; text: string }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ speaker: string; text: string }> = [];
  const start = Math.max(0, raw.length - 500);
  for (let i = start; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const h = item as Record<string, unknown>;
    if (typeof h.text !== 'string') continue;
    out.push({
      speaker: typeof h.speaker === 'string' ? h.speaker.slice(0, 80) : '',
      text: h.text.slice(0, 1000),
    });
  }
  return out;
}

export function sanitizeGameState(
  raw: unknown,
  validNodeIds?: ReadonlySet<string>,
): GameState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const parsed = raw as Record<string, unknown>;

  if (parsed.schemaVersion !== SCHEMA_VERSION) return null;
  if (typeof parsed.currentNodeId !== 'string' || parsed.currentNodeId.length === 0) {
    return null;
  }
  if (validNodeIds && validNodeIds.size > 0 && !validNodeIds.has(parsed.currentNodeId)) {
    return null;
  }

  const gender: Gender = parsed.gender === 'masc' ? 'masc' : 'fem';
  const period: DayPeriod = VALID_PERIODS.has(parsed.period as DayPeriod)
    ? (parsed.period as DayPeriod)
    : 'morning';
  const currentSceneId =
    typeof parsed.currentSceneId === 'string' && parsed.currentSceneId.length <= 120
      ? parsed.currentSceneId
      : 'opening';

  return {
    schemaVersion: SCHEMA_VERSION,
    gender,
    chapter: clampInt(parsed.chapter, 1, 25, 1),
    day: clampInt(parsed.day, 1, 365, 1),
    period,
    currentSceneId,
    currentNodeId: parsed.currentNodeId,
    flags: sanitizeBooleanMap(parsed.flags, 500),
    inspectedHotspots: sanitizeBooleanMap(parsed.inspectedHotspots, 500),
    relationships: sanitizeRelationships(parsed.relationships),
    romance: sanitizeRomance(parsed.romance),
    aura: sanitizeAura(parsed.aura),
    decisions: sanitizeDecisions(parsed.decisions),
    history: sanitizeHistory(parsed.history),
  };
}

export class StateGuard {
  #lastSeal: string | null = null;
  #lastCleanJson: string | null = null;

  public seal(state: GameState): void {
    try {
      const json = JSON.stringify(state);
      const b64 = bytesToBase64(encodeUtf8(json));
      this.#lastSeal = computeMac('entre_linhas_mem_guard', ENVELOPE_VERSION, 'mem', b64);
      this.#lastCleanJson = json;
    } catch {
      // Ignore serialization failure
    }
  }

  public verify(state: GameState): boolean {
    if (this.#lastSeal === null) return true;
    try {
      const json = JSON.stringify(state);
      const b64 = bytesToBase64(encodeUtf8(json));
      const sig = computeMac('entre_linhas_mem_guard', ENVELOPE_VERSION, 'mem', b64);
      if (constantTimeEquals(sig, this.#lastSeal)) {
        return true;
      }
      reportTamper('memory_tamper', 'gameState');
      return false;
    } catch {
      reportTamper('memory_tamper', 'gameState_serialize');
      return false;
    }
  }

  public restoreLastClean(): GameState | null {
    if (!this.#lastCleanJson) return null;
    try {
      const parsed = JSON.parse(this.#lastCleanJson) as GameState;
      this.seal(parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  public reset(): void {
    this.#lastSeal = null;
    this.#lastCleanJson = null;
  }
}

export const gameStateGuard = new StateGuard();

export function isTrustedInput(event: Event): boolean {
  if (!isProductionEnv()) return true;
  if (event.isTrusted === true) return true;
  reportTamper('synthetic_input', event.type);
  return false;
}

export function createActionRateLimiter(minIntervalMs = 55): { allow: () => boolean } {
  let lastActionAt = 0;
  return {
    allow(): boolean {
      const now = secureNow();
      if (lastActionAt > 0 && now - lastActionAt < minIntervalMs) {
        return false;
      }
      lastActionAt = now;
      return true;
    },
  };
}

export function safeEscapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function startClockGuard(): void {
  if (!hasWindow || clockMonitorTimer !== null) return;

  let prevPerf = nativePerfNow();
  let prevDate = nativeDateNow();
  let anomalyStreak = 0;
  let hookReported = false;

  clockMonitorTimer = window.setInterval(() => {
    // Detect monkey-patching of global timers
    if (!hookReported) {
      const perfTampered =
        hasPerformance && performance.now !== nativePerfNow && !performance.now.toString().includes('[native code]');
      const dateTampered =
        Date.now !== nativeDateNow && !Date.now.toString().includes('[native code]');
      if (perfTampered || dateTampered) {
        hookReported = true;
        reportTamper('clock_hook', perfTampered ? 'performance.now' : 'Date.now');
      }
    }

    const curPerf = nativePerfNow();
    const curDate = nativeDateNow();
    const dPerf = curPerf - prevPerf;
    const dDate = curDate - prevDate;
    prevPerf = curPerf;
    prevDate = curDate;

    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      anomalyStreak = 0;
      return;
    }

    // Ignore laptop sleep / tab suspension jumps
    if (dDate <= 250 || dDate > 5000) {
      anomalyStreak = 0;
      return;
    }

    const ratio = dPerf / dDate;
    if (ratio < 0.45 || ratio > 1.85) {
      anomalyStreak++;
      if (anomalyStreak >= 3) {
        anomalyStreak = 0;
        reportTamper('speedhack_detected', `ratio=${ratio.toFixed(2)}`);
      }
    } else {
      anomalyStreak = 0;
    }
  }, 2000);
}

function silenceProductionConsole(): void {
  if (typeof console === 'undefined') return;
  const noop = (): void => {};
  try {
    console.log = noop;
    console.debug = noop;
    console.info = noop;
    console.warn = noop;
    console.table = noop;
    console.dir = noop;
  } catch {
    // Ignore non-writable console properties
  }
}

function blockDevToolsShortcuts(e: KeyboardEvent): void {
  const key = e.key.toUpperCase();
  const ctrlOrShift = e.ctrlKey && e.shiftKey;
  const metaAlt = e.metaKey && e.altKey;

  const isDevShortcut =
    e.key === 'F12' ||
    (ctrlOrShift && (key === 'I' || key === 'J' || key === 'C')) ||
    (e.ctrlKey && !e.shiftKey && key === 'U') ||
    (metaAlt && (key === 'I' || key === 'J' || key === 'C' || key === 'U'));

  if (isDevShortcut) {
    e.preventDefault();
    e.stopImmediatePropagation();
    reportTamper('devtools_blocked', key);
  }
}

export function initRuntimeSecurity(options?: {
  onTamper?: (event: TamperEvent) => void;
}): () => void {
  const listener = options?.onTamper;
  if (listener) {
    tamperListeners.add(listener);
  }

  if (!runtimeInitialized && hasWindow) {
    runtimeInitialized = true;

    if (isProductionEnv()) {
      silenceProductionConsole();
      startClockGuard();
      window.addEventListener('keydown', blockDevToolsShortcuts, true);

      try {
        if (window.self !== window.top) {
          reportTamper('iframe_embed');
        }
      } catch {
        // Cross-origin frame access threw -> embedded in cross-origin iframe
        reportTamper('iframe_embed');
      }
    }
  }

  return () => {
    if (listener) {
      tamperListeners.delete(listener);
    }
  };
}
