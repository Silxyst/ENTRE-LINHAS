import type { CharacterId } from './types';
import type { WorldEnvironment } from './world2d';

export type AudioBusName = 'master' | 'music' | 'ambience' | 'sfx' | 'voices';
export type MusicPreset = 'autumn' | 'rain-only' | 'headphones' | 'quiet';
export type FootstepSurface = 'wood' | 'street' | 'stone';
export type SceneAtmosphere =
  | 'warm-morning'
  | 'overcast-street'
  | 'autumn-college'
  | 'quiet-offscreen'
  | 'subtle-aura'
  | 'dream-night';
export type MiniGameActionKind =
  | 'cardboard'
  | 'pour'
  | 'paper'
  | 'pin'
  | 'pencil'
  | 'erase'
  | 'ceramic'
  | 'breath_in'
  | 'breath_out'
  | 'water'
  | 'click';

export interface AudioSettings {
  master: number;
  music: number;
  ambience: number;
  sfx: number;
  voices: number;
  voicesEnabled: boolean;
  muted: boolean;
}

const STORAGE_KEY = 'entre_linhas_audio_v1';

const DEFAULT_SETTINGS: AudioSettings = {
  master: 0.85,
  music: 0.72,
  ambience: 0.68,
  sfx: 0.82,
  voices: 0.92,
  voicesEnabled: false,
  muted: false,
};

interface ChordVoicing {
  bass: number;
  pad: number[];
  bloom: number[];
}

// British-autumn progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj7 (with gentle alternating voicings)
const AUTUMN_PROGRESSION: ChordVoicing[] = [
  // Fmaj7 (F2, A3, C4, E4, G4)
  { bass: 87.31, pad: [220.0, 261.63, 329.63], bloom: [392.0, 440.0, 329.63] },
  // Em7 (E2, G3, B3, D4, G4)
  { bass: 82.41, pad: [196.0, 246.94, 293.66], bloom: [392.0, 329.63, 293.66] },
  // Dm9 (D2, F3, A3, C4, E4)
  { bass: 73.42, pad: [174.61, 220.0, 261.63], bloom: [329.63, 349.23, 261.63] },
  // Cmaj7 (C2, G3, B3, E4, D4)
  { bass: 65.41, pad: [196.0, 246.94, 329.63], bloom: [293.66, 329.63, 392.0] },
];

// Subtle alternate 2nd-pass voicings so long sessions feel organic
const AUTUMN_PROGRESSION_ALT: ChordVoicing[] = [
  // Fmaj9 (F2, A3, C4, E4, G4)
  { bass: 87.31, pad: [220.0, 261.63, 392.0], bloom: [329.63, 440.0, 523.25] },
  // Am7/E (E2, G3, C4, E4)
  { bass: 82.41, pad: [196.0, 261.63, 329.63], bloom: [392.0, 440.0, 329.63] },
  // Bbmaj7 (Bb2, F3, A3, D4)
  { bass: 116.54, pad: [174.61, 220.0, 293.66], bloom: [349.23, 329.63, 293.66] },
  // C6/9 (C2, E3, A3, D4, G4)
  { bass: 65.41, pad: [164.81, 220.0, 293.66], bloom: [392.0, 329.63, 261.63] },
];

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function perceptualGain(slider01: number): number {
  const v = clamp01(slider01);
  return v === 0 ? 0 : Math.pow(v, 2.2);
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number, mode: 'pink' | 'brown'): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    if (mode === 'pink') {
      // Paul Kellet's refined pink noise filter
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.4;
      }
    }

    // Seamless crossfade loop edges (120 ms) to prevent any boundary click
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.12), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const head = data[i];
      const tail = data[length - fadeSamples + i];
      data[i] = head * t + tail * (1 - t);
      data[length - fadeSamples + i] = tail * t + head * (1 - t);
    }
  }

  return buffer;
}

function createRoomImpulseBuffer(ctx: AudioContext, durationSec = 1.4): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const preDelaySamples = Math.floor(sampleRate * 0.014);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const norm = (i - preDelaySamples) / Math.max(1, length - preDelaySamples);
      const decay = Math.exp(-4.1 * norm) * (1 - norm * 0.25);
      // Warm one-pole lowpass on stereo noise so tail sounds like a quiet wooden room
      const white = (Math.random() * 2 - 1) * decay;
      lp = lp + 0.22 * (white - lp);
      data[i] = lp * 0.45;
    }

    // Subtle early reflections in first ~65 ms for intimate acoustic depth
    const earlyOffsets = ch === 0 ? [0.019, 0.033, 0.051] : [0.023, 0.039, 0.058];
    for (let e = 0; e < earlyOffsets.length; e++) {
      const idx = Math.floor(sampleRate * earlyOffsets[e]);
      if (idx < length) {
        data[idx] += (0.28 - e * 0.06) * (e % 2 === 0 ? 1 : -1);
      }
    }
  }

  return buffer;
}

export class AudioEngine {
  private static activeInstance: AudioEngine | null = null;
  private ctx: AudioContext | null = null;
  private settings: AudioSettings;

  // Mixing graph
  private limiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDryGain: GainNode | null = null;
  private musicWetGain: GainNode | null = null;
  private musicReverb: ConvolverNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicAtmoGain: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxReverb: ConvolverNode | null = null;
  private sfxReverbWetGain: GainNode | null = null;
  private voicesBus: GainNode | null = null;
  private voicesAuraIn: GainNode | null = null;

  // Voice dubbing state & cache
  private voiceBufferCache = new Map<string, AudioBuffer>();
  private missingVoices = new Set<string>();
  private voicePendingLoads = new Map<string, Promise<AudioBuffer | null>>();
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceGain: GainNode | null = null;
  private voiceSeq = 0;
  private voiceLoadSeq = 0;
  private isVoiceDucking = false;
  private stingDuckLevel = 1.0;

  // Continuous ambience sources
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainToneFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windBandFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private windLfoGain: GainNode | null = null;

  // Scene & generative music state
  private currentEnv: WorldEnvironment = 'living_room';
  private currentAtmosphere: SceneAtmosphere = 'warm-morning';
  private musicPreset: MusicPreset = 'autumn';
  private musicTimerId: number | null = null;
  private nextBarAudioTime = 0;
  private barIndex = 0;
  private duckTimerId: number | null = null;

  // Throttles
  private lastTypeTickMs = 0;
  private lastHoverMs = 0;
  private disposed = false;

  constructor() {
    this.settings = this.loadSettings();
    AudioEngine.activeInstance = this;
  }

  public static dispatchCue(fn: (engine: AudioEngine) => void): void {
    if (AudioEngine.activeInstance) {
      fn(AudioEngine.activeInstance);
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public isUnlocked(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  public unlock(): void {
    if (this.disposed) return;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.setupGraph(this.ctx);
        this.startContinuousAmbience(this.ctx);
        this.applySceneMix(true);
        this.startMusicLoop();
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore autoplay rejection until next gesture
      });
    }
  }

  public setVolume(bus: AudioBusName, value: number): void {
    this.settings = {
      ...this.settings,
      [bus]: clamp01(value),
    };
    this.saveSettings();
    this.applyBusVolumes();
  }

  public getVoicesEnabled(): boolean {
    return this.settings.voicesEnabled;
  }

  public getMusicPreset(): MusicPreset {
    return this.musicPreset;
  }

  public setMusicPreset(preset: MusicPreset): void {
    if (this.musicPreset === preset) return;
    this.musicPreset = preset;
    if (this.ctx) {
      this.applyBusVolumes(0.4);
      this.applySceneMix(false);
    }
  }

  public setVoicesEnabled(enabled: boolean): void {
    const next = Boolean(enabled);
    this.settings = {
      ...this.settings,
      voicesEnabled: next,
    };
    this.saveSettings();
    if (!next) {
      this.stopVoiceLine();
    }
    this.applyBusVolumes();
  }

  public async playVoiceLine(nodeId: string, speaker: CharacterId): Promise<boolean> {
    // Demo build: dublagem em produção (mude para true quando as gravações reais ficarem prontas)
    const demoVoiceActingEnabled = false;
    if (!demoVoiceActingEnabled || this.disposed || !nodeId || !this.settings.voicesEnabled) {
      return false;
    }

    const ctx = this.getReadyContext();
    if (!ctx || !this.voicesBus) return false;

    const myLoadSeq = ++this.voiceLoadSeq;
    const stopSeqBeforeLoad = this.voiceSeq;

    const buffer = await this.loadVoiceBuffer(nodeId, ctx);
    if (
      !buffer ||
      this.disposed ||
      myLoadSeq !== this.voiceLoadSeq ||
      stopSeqBeforeLoad !== this.voiceSeq ||
      !this.settings.voicesEnabled
    ) {
      return false;
    }

    const readyCtx = this.getReadyContext();
    if (!readyCtx || !this.voicesBus) return false;

    // Stop any previous voice only right before starting the newly loaded buffer
    const myPlaySeq = ++this.voiceSeq;
    this.stopActiveVoiceNodes();
    if (myPlaySeq !== this.voiceSeq) return false;

    const now = readyCtx.currentTime;
    const source = readyCtx.createBufferSource();
    source.buffer = buffer;

    const voiceGain = readyCtx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(1.0, now + 0.008);

    source.connect(voiceGain);
    if (speaker === 'aura' && this.voicesAuraIn) {
      voiceGain.connect(this.voicesAuraIn);
    } else {
      voiceGain.connect(this.voicesBus);
    }

    this.activeVoiceSource = source;
    this.activeVoiceGain = voiceGain;
    this.setVoiceDuck(true);

    source.onended = () => {
      if (this.activeVoiceSource === source) {
        this.activeVoiceSource = null;
        this.activeVoiceGain = null;
        this.setVoiceDuck(false);
      }
      try {
        source.disconnect();
        voiceGain.disconnect();
      } catch {
        // Ignore already-disconnected nodes
      }
    };

    try {
      source.start(now);
      return true;
    } catch {
      if (this.activeVoiceSource === source) {
        this.activeVoiceSource = null;
        this.activeVoiceGain = null;
      }
      this.setVoiceDuck(false);
      return false;
    }
  }

  public stopVoiceLine(): void {
    this.voiceLoadSeq++;
    this.voiceSeq++;
    this.stopActiveVoiceNodes();
    this.setVoiceDuck(false);
  }

  public setMuted(muted: boolean): void {
    this.settings = {
      ...this.settings,
      muted: Boolean(muted),
    };
    this.saveSettings();
    this.applyBusVolumes();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.settings.muted);
    return this.settings.muted;
  }

  public setSceneAudio(env: WorldEnvironment, atmosphere: SceneAtmosphere = 'warm-morning'): void {
    const changed = this.currentEnv !== env || this.currentAtmosphere !== atmosphere;
    this.currentEnv = env;
    this.currentAtmosphere = atmosphere;
    if (changed && this.ctx) {
      this.applySceneMix(false);
    }
  }

  public playFootstep(surface: FootstepSurface): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.92, 1.08);
    const gainMul = randRange(0.84, 1.14);

    // Body thud oscillator
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = surface === 'wood' ? 'triangle' : 'sine';

    const startFreq =
      surface === 'wood' ? 118 * pitchMul : surface === 'street' ? 148 * pitchMul : 196 * pitchMul;
    const endFreq =
      surface === 'wood' ? 54 * pitchMul : surface === 'street' ? 68 * pitchMul : 88 * pitchMul;
    const dur = surface === 'wood' ? 0.085 : surface === 'street' ? 0.07 : 0.062;
    const baseAmp = (surface === 'wood' ? 0.14 : surface === 'street' ? 0.11 : 0.12) * gainMul;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + dur);

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(baseAmp, now + 0.006);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(oscGain);
    oscGain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Surface texture transient (filtered noise)
    if (this.pinkNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.pinkNoiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(
        (surface === 'wood' ? 620 : surface === 'street' ? 1450 : 2150) * pitchMul,
        now,
      );
      filter.Q.setValueAtTime(surface === 'stone' ? 2.4 : 1.4, now);

      const nGain = ctx.createGain();
      const nAmp = (surface === 'wood' ? 0.055 : surface === 'street' ? 0.08 : 0.068) * gainMul;
      const nDur = surface === 'street' ? 0.065 : 0.048;

      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(nAmp, now + 0.005);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + nDur);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxBus);
      noise.start(now, randRange(0, 2.5), nDur + 0.02);
    }
  }

  public playTypeTick(speaker: CharacterId): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const nowMs = performance.now();
    if (nowMs - this.lastTypeTickMs < 42) return;
    this.lastTypeTickMs = nowMs;

    const baseFreqBySpeaker: Record<CharacterId, number> = {
      protagonist: 480,
      mother: 390,
      father: 330,
      sister: 575,
      olivia: 530,
      ethan: 365,
      maya: 510,
      noah: 340,
      lucas: 430,
      chloe: 460,
      leo: 405,
      clara: 455,
      arthur: 315,
      aura: 235,
      narrator: 430,
    };

    const now = ctx.currentTime;
    const pitchMul = randRange(0.94, 1.06);
    const gainMul = randRange(0.84, 1.12);
    const freq = (baseFreqBySpeaker[speaker] ?? 440) * pitchMul;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.024);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.028 * gainMul, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playUiHover(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 55) return;
    this.lastHoverMs = nowMs;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.94, 1.07);
    const gainMul = randRange(0.86, 1.14);

    // Subtle book-page / paper tap
    this.playPaperTap(now, 0.026 * gainMul, 1850 * pitchMul, 0.026);
    this.playWoodThud(now, 210 * pitchMul, 132 * pitchMul, 0.014 * gainMul, 0.02);
  }

  public playUiClick(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.94, 1.07);
    const gainMul = randRange(0.88, 1.12);

    // Crisp wooden click + tactile paper snap
    this.playPaperTap(now, 0.062 * gainMul, 1450 * pitchMul, 0.022);
    this.playWoodThud(now, 218 * pitchMul, 92 * pitchMul, 0.072 * gainMul, 0.038);
  }

  public playChoiceSelect(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.985, 1.015);

    // Tactile page/wood click followed by a soft muted acoustic dyad
    this.playPaperTap(now, 0.054, 1520 * pitchMul, 0.024);
    this.playWoodThud(now, 196 * pitchMul, 88 * pitchMul, 0.055, 0.036);

    const notes = [293.66 * pitchMul, 440.0 * pitchMul]; // Warm D4 -> A4
    notes.forEach((freq, idx) => {
      const start = now + 0.018 + idx * 0.055;
      this.playPaperTap(start, 0.018, Math.min(1800, freq * 2.5), 0.018);

      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      sub.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      sub.frequency.setValueAtTime(freq * 2, start);
      osc.detune.setValueAtTime(randRange(-2.5, 2.5), start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, start);
      filter.frequency.exponentialRampToValueAtTime(640, start + 0.34);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.068 : 0.076, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.18, start);

      osc.connect(filter);
      sub.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus!);

      osc.start(start);
      sub.start(start);
      osc.stop(start + 0.38);
      sub.stop(start + 0.38);
    });
  }

  public playConsequenceSting(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    this.duckMusic(0.708, 1.2); // ~ -3 dB duck for 1.2s

    const now = ctx.currentTime;
    const pitchMul = randRange(0.99, 1.01);
    const freqs = [146.83 * pitchMul, 220.0 * pitchMul, 329.63 * pitchMul]; // D3 - A3 - E4

    // Soft muted acoustic chord on consequence
    this.playWoodThud(now, 148 * pitchMul, 72 * pitchMul, 0.048, 0.046);

    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.042;
      this.playPaperTap(start, 0.016, Math.min(1400, freq * 2.4), 0.018);

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      overtone.frequency.setValueAtTime(freq * 2, start);
      osc.detune.setValueAtTime(randRange(-2.5, 2.5), start);
      overtoneGain.gain.setValueAtTime(0.2, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1320, start);
      filter.frequency.exponentialRampToValueAtTime(540, start + 1.15);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075 - idx * 0.014, start + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.25);

      osc.connect(filter);
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus!);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 1.32);
      overtone.stop(start + 1.32);
    });
  }

  public playInspect(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.95, 1.05);

    // Subtle book/paper brush + crisp wooden tap + soft muted pluck
    this.playPaperTap(now, 0.036, 1380 * pitchMul, 0.028);
    this.playWoodThud(now, 255 * pitchMul, 142 * pitchMul, 0.034, 0.026);

    const notes = [329.63 * pitchMul, 493.88 * pitchMul]; // E4 -> B4
    notes.forEach((freq, idx) => {
      const start = now + 0.014 + idx * 0.048;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime(randRange(-2.5, 2.5), start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.052, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus!);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  public playWireSnap(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.95, 1.06);

    // Sharp metallic/string snap
    const twang = ctx.createOscillator();
    const twangOver = ctx.createOscillator();
    const twangFilter = ctx.createBiquadFilter();
    const twangGain = ctx.createGain();

    twang.type = 'triangle';
    twangOver.type = 'sine';
    twang.frequency.setValueAtTime(920 * pitchMul, now);
    twang.frequency.exponentialRampToValueAtTime(250 * pitchMul, now + 0.085);
    twangOver.frequency.setValueAtTime(1640 * pitchMul, now);
    twangOver.frequency.exponentialRampToValueAtTime(610 * pitchMul, now + 0.065);

    twangFilter.type = 'bandpass';
    twangFilter.frequency.setValueAtTime(1450 * pitchMul, now);
    twangFilter.Q.setValueAtTime(1.4, now);

    twangGain.gain.setValueAtTime(0.0001, now);
    twangGain.gain.linearRampToValueAtTime(0.18, now + 0.004);
    twangGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.45, now);

    twang.connect(twangFilter);
    twangOver.connect(overGain);
    overGain.connect(twangFilter);
    twangFilter.connect(twangGain);
    twangGain.connect(this.sfxBus);

    twang.start(now);
    twangOver.start(now);
    twang.stop(now + 0.11);
    twangOver.stop(now + 0.11);

    // Transient snap click + airy relief exhale
    this.playPaperTap(now, 0.115, 2600 * pitchMul, 0.032);

    if (this.pinkNoiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.pinkNoiseBuffer;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(920 * pitchMul, now + 0.03);
      airFilter.frequency.exponentialRampToValueAtTime(380 * pitchMul, now + 0.28);
      airFilter.Q.setValueAtTime(0.95, now + 0.03);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0001, now + 0.03);
      airGain.gain.linearRampToValueAtTime(0.095, now + 0.075);
      airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);

      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(this.sfxBus);
      air.start(now + 0.03, randRange(0, 2.2), 0.3);
    }
  }

  public playWireTighten(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.93, 1.07);

    // Muffled thud
    this.playWoodThud(now, 128 * pitchMul, 46 * pitchMul, 0.135, 0.085);

    // Tense low metallic scrape
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const scrapeFilter = ctx.createBiquadFilter();
    const scrapeGain = ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(106 * pitchMul, now);
    oscA.frequency.linearRampToValueAtTime(118 * pitchMul, now + 0.13);
    oscB.frequency.setValueAtTime(113 * pitchMul, now);
    oscB.frequency.linearRampToValueAtTime(127 * pitchMul, now + 0.13);

    scrapeFilter.type = 'lowpass';
    scrapeFilter.frequency.setValueAtTime(420, now);

    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.28, now);

    scrapeGain.gain.setValueAtTime(0.0001, now);
    scrapeGain.gain.linearRampToValueAtTime(0.078, now + 0.018);
    scrapeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);

    oscA.connect(scrapeFilter);
    oscB.connect(bGain);
    bGain.connect(scrapeFilter);
    scrapeFilter.connect(scrapeGain);
    scrapeGain.connect(this.sfxBus);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.16);
    oscB.stop(now + 0.16);

    if (this.pinkNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.pinkNoiseBuffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(440 * pitchMul, now);
      band.frequency.linearRampToValueAtTime(710 * pitchMul, now + 0.13);
      band.Q.setValueAtTime(4.2, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.068, now + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      noise.connect(band);
      band.connect(nGain);
      nGain.connect(this.sfxBus);
      noise.start(now, randRange(0, 2.2), 0.16);
    }
  }

  public playMiniGameStart(id?: string): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const isAura = id === 'aura';
    const pitchMul = randRange(0.97, 1.03);

    // Warm tactile wooden tap opening the minigame surface
    this.playWoodThud(
      now,
      (isAura ? 172 : 224) * pitchMul,
      (isAura ? 76 : 98) * pitchMul,
      0.18,
      0.052,
    );
    this.playPaperTap(now, 0.12, (isAura ? 1180 : 1560) * pitchMul, 0.032);

    // Gentle acoustic chime (intimate minor for aura, warm major/ninth for everyday activities)
    const notes = isAura
      ? [293.66 * pitchMul, 349.23 * pitchMul]
      : [329.63 * pitchMul, 493.88 * pitchMul];

    notes.forEach((freq, idx) => {
      this.triggerAcousticTone(
        now + 0.026 + idx * 0.068,
        freq,
        idx === 0 ? 0.18 : 0.16,
        0.34,
        1650,
      );
    });
  }

  public playMiniGameAction(kind: MiniGameActionKind): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.94, 1.06);

    switch (kind) {
      case 'cardboard': {
        this.playWoodThud(now, 142 * pitchMul, 58 * pitchMul, 0.24, 0.072);
        this.playFilteredNoiseSweep(now, 820 * pitchMul, 390 * pitchMul, 1.1, 0.19, 0.11);
        break;
      }
      case 'pour': {
        this.playFilteredNoiseSweep(now, 880 * pitchMul, 1680 * pitchMul, 1.35, 0.20, 0.24);
        this.triggerCeramicPing(now + 0.04, 1460 * pitchMul, 0.12, 0.075);
        break;
      }
      case 'ceramic': {
        this.triggerCeramicPing(now, 1540 * pitchMul, 0.21, 0.095);
        this.triggerCeramicPing(now + 0.012, 2340 * pitchMul, 0.14, 0.075);
        this.playWoodThud(now, 240 * pitchMul, 128 * pitchMul, 0.10, 0.025);
        break;
      }
      case 'paper': {
        this.playFilteredNoiseSweep(now, 1620 * pitchMul, 2450 * pitchMul, 1.2, 0.20, 0.075);
        this.playPaperTap(now + 0.028, 0.16, 1850 * pitchMul, 0.042);
        this.playWoodThud(now, 186 * pitchMul, 92 * pitchMul, 0.09, 0.026);
        break;
      }
      case 'pin': {
        this.playWoodThud(now, 265 * pitchMul, 114 * pitchMul, 0.22, 0.036);
        this.playPaperTap(now, 0.17, 2150 * pitchMul, 0.024);
        this.triggerAcousticTone(now + 0.014, 659.25 * pitchMul, 0.17, 0.18, 1900);
        break;
      }
      case 'pencil': {
        this.playFilteredNoiseSweep(now, 2150 * pitchMul, 2850 * pitchMul, 2.2, 0.18, 0.055);
        this.playFilteredNoiseSweep(now + 0.036, 2450 * pitchMul, 1950 * pitchMul, 2.0, 0.15, 0.048);
        break;
      }
      case 'erase': {
        this.playFilteredNoiseSweep(now, 960 * pitchMul, 580 * pitchMul, 1.15, 0.20, 0.095);
        this.playWoodThud(now, 122 * pitchMul, 64 * pitchMul, 0.10, 0.04);
        break;
      }
      case 'breath_in': {
        this.playFilteredNoiseSweep(now, 330 * pitchMul, 1080 * pitchMul, 1.35, 0.22, 1.1, 0.28);
        this.triggerBreathSwell(now, 196 * pitchMul, 246.94 * pitchMul, 0.15, 1.1);
        break;
      }
      case 'breath_out': {
        this.playFilteredNoiseSweep(now, 940 * pitchMul, 265 * pitchMul, 1.2, 0.22, 1.3, 0.18);
        this.triggerBreathSwell(now, 293.66 * pitchMul, 196 * pitchMul, 0.15, 1.3);
        this.triggerAcousticTone(now + 0.06, 146.83 * pitchMul, 0.11, 1.15, 760);
        break;
      }
      case 'water': {
        // Soft water droplet pitch bloom + warm ripple chime
        const drop = ctx.createOscillator();
        const dropFilter = ctx.createBiquadFilter();
        const dropGain = ctx.createGain();
        drop.type = 'sine';
        drop.frequency.setValueAtTime(510 * pitchMul, now);
        drop.frequency.exponentialRampToValueAtTime(920 * pitchMul, now + 0.065);
        dropFilter.type = 'lowpass';
        dropFilter.frequency.setValueAtTime(1850, now);
        dropGain.gain.setValueAtTime(0.0001, now);
        dropGain.gain.linearRampToValueAtTime(0.19, now + 0.008);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        drop.connect(dropFilter);
        dropFilter.connect(dropGain);
        dropGain.connect(this.sfxBus);
        drop.start(now);
        drop.stop(now + 0.11);

        this.triggerAcousticTone(now + 0.025, 587.33 * pitchMul, 0.17, 0.34, 1700);
        this.triggerAcousticTone(now + 0.075, 880.0 * pitchMul, 0.13, 0.36, 1850);
        break;
      }
      case 'click': {
        this.playPaperTap(now, 0.18, 1650 * pitchMul, 0.028);
        this.playWoodThud(now, 236 * pitchMul, 98 * pitchMul, 0.21, 0.042);
        break;
      }
    }
  }

  public playMiniGameStepSuccess(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.985, 1.015);
    this.playPaperTap(now, 0.08, 1600 * pitchMul, 0.024);

    // Clear, warm 2-note acoustic confirmation chime (D4 -> A4)
    const notes = [293.66 * pitchMul, 440.0 * pitchMul];
    notes.forEach((freq, idx) => {
      this.triggerAcousticTone(
        now + idx * 0.075,
        freq,
        idx === 0 ? 0.20 : 0.22,
        0.34,
        1850,
      );
    });
  }

  public playMiniGameComplete(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.99, 1.01);
    this.playWoodThud(now, 196 * pitchMul, 92 * pitchMul, 0.14, 0.044);

    // Warm 3-note acoustic resolution chord (D4 - F#4 - A4)
    const chord = [293.66 * pitchMul, 369.99 * pitchMul, 440.0 * pitchMul];
    chord.forEach((freq, idx) => {
      this.triggerAcousticTone(
        now + idx * 0.068,
        freq,
        0.22 - idx * 0.015,
        0.72,
        1950,
      );
    });
  }

  public playMiniGameError(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.95, 1.05);

    // Soft low muted wooden double-thud / tension cue
    this.playWoodThud(now, 134 * pitchMul, 58 * pitchMul, 0.24, 0.068);
    this.playPaperTap(now, 0.10, 680 * pitchMul, 0.035);
    this.playWoodThud(now + 0.082, 112 * pitchMul, 48 * pitchMul, 0.21, 0.078);
  }

  public playDreamDissolve(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;

    // Distant low tone gently extinguishing (~1.8s, zero jumpscare)
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const harmonicGain = ctx.createGain();
    const toneFilter = ctx.createBiquadFilter();
    const toneGain = ctx.createGain();

    osc.type = 'sine';
    harmonic.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 1.75);
    harmonic.frequency.setValueAtTime(165, now);
    harmonic.frequency.exponentialRampToValueAtTime(87, now + 1.75);
    harmonicGain.gain.setValueAtTime(0.18, now);

    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(320, now);
    toneFilter.frequency.exponentialRampToValueAtTime(95, now + 1.75);

    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime(0.095, now + 0.14);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.82);

    osc.connect(toneFilter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(toneFilter);
    toneFilter.connect(toneGain);
    toneGain.connect(this.sfxBus);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 1.88);
    harmonic.stop(now + 1.88);

    // Light filtered breath/air dissipation
    if (this.pinkNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.pinkNoiseBuffer;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(520, now);
      airFilter.frequency.exponentialRampToValueAtTime(180, now + 1.6);
      airFilter.Q.setValueAtTime(0.85, now);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0001, now);
      airGain.gain.linearRampToValueAtTime(0.042, now + 0.22);
      airGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

      noise.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(this.sfxBus);
      noise.start(now, randRange(0, 2.0), 1.7);
    }
  }

  public playPsychologicalDread(intensity = 0.65): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const level = Math.max(0.3, Math.min(1.0, Number.isFinite(intensity) ? intensity : 0.65));
    const now = ctx.currentTime;

    // Brief sudden music drop to isolate the room (no harsh jumpscare transient)
    this.duckMusic(0.22, 2.2);

    // 1. Dissonant sub-bass drone (55 Hz + 58.5 Hz -> ~3.5 Hz slow beating)
    const subA = ctx.createOscillator();
    const subB = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();

    subA.type = 'sine';
    subB.type = 'sine';
    subA.frequency.setValueAtTime(55.0, now);
    subB.frequency.setValueAtTime(58.5, now);

    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(165, now);
    subFilter.Q.setValueAtTime(0.7, now);

    const subPeak = 0.088 * level;
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(subPeak, now + 0.24);
    subGain.gain.exponentialRampToValueAtTime(subPeak * 0.52, now + 1.55);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.75);

    subA.connect(subFilter);
    subB.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.sfxBus);

    subA.start(now);
    subB.start(now);
    subA.stop(now + 2.8);
    subB.stop(now + 2.8);

    // 2. Faint distant metallic / fluorescent lamp hum filtered around ~1850 Hz
    const humOsc = ctx.createOscillator();
    const humShimmer = ctx.createOscillator();
    const humBand = ctx.createBiquadFilter();
    const humGain = ctx.createGain();

    humOsc.type = 'triangle';
    humShimmer.type = 'sine';
    humOsc.frequency.setValueAtTime(1850, now);
    humShimmer.frequency.setValueAtTime(1852.6, now);

    humBand.type = 'bandpass';
    humBand.frequency.setValueAtTime(1850, now);
    humBand.Q.setValueAtTime(7.5, now);

    humGain.gain.setValueAtTime(0.0001, now);
    humGain.gain.linearRampToValueAtTime(0.011 * level, now + 0.42);
    humGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);

    humOsc.connect(humBand);
    humShimmer.connect(humBand);
    humBand.connect(humGain);
    humGain.connect(this.sfxBus);

    humOsc.start(now);
    humShimmer.start(now);
    humOsc.stop(now + 2.4);
    humShimmer.stop(now + 2.4);

    // 3. Cold close-mic breath near the ear
    if (this.pinkNoiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.pinkNoiseBuffer;

      const breathBand = ctx.createBiquadFilter();
      breathBand.type = 'bandpass';
      breathBand.frequency.setValueAtTime(920, now);
      breathBand.frequency.exponentialRampToValueAtTime(440, now + 1.95);
      breathBand.Q.setValueAtTime(0.95, now);

      const breathSmooth = ctx.createBiquadFilter();
      breathSmooth.type = 'lowpass';
      breathSmooth.frequency.setValueAtTime(1750, now);

      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.0001, now);
      breathGain.gain.linearRampToValueAtTime(0.038 * level, now + 0.28);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.05);

      breath.connect(breathBand);
      breathBand.connect(breathSmooth);
      breathSmooth.connect(breathGain);
      breathGain.connect(this.sfxBus);
      breath.start(now, randRange(0, 2.0), 2.1);
    }
  }

  public playMemoryGlitch(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.995, 1.005);
    const freq = 293.66 * pitchMul; // Intimate D4 felt note

    // Muffled dry click ("something out of place")
    this.playWoodThud(now, 138 * pitchMul, 54 * pitchMul, 0.045, 0.032);
    this.playPaperTap(now + 0.004, 0.032, 860 * pitchMul, 0.02);

    // Short felt-piano note gently sagging down -35 cents (~0.45s total)
    const start = now + 0.012;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    overtone.frequency.setValueAtTime(freq * 2, start);

    osc.detune.setValueAtTime(0, start);
    osc.detune.setValueAtTime(0, start + 0.055);
    osc.detune.linearRampToValueAtTime(-35, start + 0.39);

    overtone.detune.setValueAtTime(0, start);
    overtone.detune.setValueAtTime(0, start + 0.055);
    overtone.detune.linearRampToValueAtTime(-35, start + 0.39);

    overtoneGain.gain.setValueAtTime(0.2, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1550, start);
    filter.frequency.exponentialRampToValueAtTime(460, start + 0.43);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.068, start + 0.024);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.435);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    if (this.sfxReverb) {
      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.18, start);
      gain.connect(wetSend);
      wetSend.connect(this.sfxReverb);
    }

    if (this.pinkNoiseBuffer) {
      const puff = ctx.createBufferSource();
      puff.buffer = this.pinkNoiseBuffer;
      const puffFilter = ctx.createBiquadFilter();
      puffFilter.type = 'bandpass';
      puffFilter.frequency.setValueAtTime(980, start);
      puffFilter.Q.setValueAtTime(1.1, start);

      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0001, start);
      puffGain.gain.linearRampToValueAtTime(0.016, start + 0.003);
      puffGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.018);

      puff.connect(puffFilter);
      puffFilter.connect(puffGain);
      puffGain.connect(this.sfxBus);
      puff.start(start, randRange(0, 2.5), 0.028);
    }

    osc.start(start);
    overtone.start(start);
    osc.stop(start + 0.45);
    overtone.stop(start + 0.45);
  }

  public playRomanceWarmth(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.996, 1.004);
    // Warm intimate voicing: alternating between Fmaj7(9) and Dm9 (Fmaj7 upper structure)
    const baseChord =
      Math.random() < 0.5
        ? [174.61, 220.0, 261.63, 329.63, 392.0] // Fmaj9: F3 - A3 - C4 - E4 - G4
        : [146.83, 174.61, 220.0, 261.63, 329.63]; // Dm9: D3 - F3 - A3 - C4 - E4

    baseChord.forEach((rawFreq, idx) => {
      const freq = rawFreq * pitchMul;
      const start = now + idx * 0.078 + randRange(-0.006, 0.008);
      const dur = 2.65 - idx * 0.08;
      const peak = Math.max(0.028, 0.056 - idx * 0.0055);

      const fundamental = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      fundamental.type = 'sine';
      overtone.type = 'triangle';
      fundamental.frequency.setValueAtTime(freq, start);
      overtone.frequency.setValueAtTime(freq * 2, start);

      const detune = randRange(-2.2, 2.2);
      fundamental.detune.setValueAtTime(detune, start);
      overtone.detune.setValueAtTime(detune, start);
      overtoneGain.gain.setValueAtTime(0.18, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2100, freq * 4.8), start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.85), start + dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.048); // Soft intimate felt hammer
      gain.gain.exponentialRampToValueAtTime(peak * 0.44, start + dur * 0.36);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      fundamental.connect(filter);
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus!);

      if (this.sfxReverb) {
        const wetSend = ctx.createGain();
        wetSend.gain.setValueAtTime(0.38, start);
        gain.connect(wetSend);
        wetSend.connect(this.sfxReverb);
      }

      if (this.pinkNoiseBuffer) {
        const puff = ctx.createBufferSource();
        puff.buffer = this.pinkNoiseBuffer;
        const puffFilter = ctx.createBiquadFilter();
        puffFilter.type = 'bandpass';
        puffFilter.frequency.setValueAtTime(Math.min(1500, Math.max(420, freq * 2.4)), start);
        puffFilter.Q.setValueAtTime(1.05, start);

        const puffGain = ctx.createGain();
        puffGain.gain.setValueAtTime(0.0001, start);
        puffGain.gain.linearRampToValueAtTime(peak * 0.22, start + 0.004);
        puffGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.018);

        puff.connect(puffFilter);
        puffFilter.connect(puffGain);
        puffGain.connect(this.sfxBus!);
        puff.start(start, randRange(0, 2.5), 0.026);
      }

      fundamental.start(start);
      overtone.start(start);
      fundamental.stop(start + dur + 0.05);
      overtone.stop(start + dur + 0.05);
    });
  }

  public playDoorKnock(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const knockOffsets = [0, 0.36];

    knockOffsets.forEach((offset, idx) => {
      const t = now + offset + (idx === 1 ? randRange(-0.008, 0.01) : 0);
      const pitchMul = randRange(0.96, 1.04) * (idx === 1 ? 0.985 : 1.0);
      const gainMul = (idx === 0 ? 1.0 : 0.88) * randRange(0.94, 1.06);

      // Hollow closed-door wooden resonance (~125Hz -> 70Hz)
      const bodyOsc = ctx.createOscillator();
      const bodySub = ctx.createOscillator();
      const bodySubGain = ctx.createGain();
      const bodyFilter = ctx.createBiquadFilter();
      const bodyGain = ctx.createGain();

      bodyOsc.type = 'sine';
      bodySub.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(125 * pitchMul, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(70 * pitchMul, t + 0.095);
      bodySub.frequency.setValueAtTime(188 * pitchMul, t);
      bodySub.frequency.exponentialRampToValueAtTime(98 * pitchMul, t + 0.07);
      bodySubGain.gain.setValueAtTime(0.24, t);

      bodyFilter.type = 'lowpass';
      bodyFilter.frequency.setValueAtTime(340, t);
      bodyFilter.Q.setValueAtTime(0.85, t);

      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.linearRampToValueAtTime(0.16 * gainMul, t + 0.004);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.115);

      bodyOsc.connect(bodyFilter);
      bodySub.connect(bodySubGain);
      bodySubGain.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(this.sfxBus!);

      if (this.sfxReverb) {
        const wetSend = ctx.createGain();
        wetSend.gain.setValueAtTime(0.26, t);
        bodyGain.connect(wetSend);
        wetSend.connect(this.sfxReverb);
      }

      bodyOsc.start(t);
      bodySub.start(t);
      bodyOsc.stop(t + 0.13);
      bodySub.stop(t + 0.13);

      // Short wooden knuckle-impact transient (bandpass ~520Hz)
      if (this.pinkNoiseBuffer) {
        const tap = ctx.createBufferSource();
        tap.buffer = this.pinkNoiseBuffer;

        const tapFilter = ctx.createBiquadFilter();
        tapFilter.type = 'bandpass';
        tapFilter.frequency.setValueAtTime(520 * pitchMul, t);
        tapFilter.Q.setValueAtTime(2.4, t);

        const tapGain = ctx.createGain();
        tapGain.gain.setValueAtTime(0.0001, t);
        tapGain.gain.linearRampToValueAtTime(0.11 * gainMul, t + 0.002);
        tapGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);

        tap.connect(tapFilter);
        tapFilter.connect(tapGain);
        tapGain.connect(this.sfxBus!);

        if (this.sfxReverb) {
          const wetTapSend = ctx.createGain();
          wetTapSend.gain.setValueAtTime(0.22, t);
          tapGain.connect(wetTapSend);
          wetTapSend.connect(this.sfxReverb);
        }

        tap.start(t, randRange(0, 2.5), 0.05);
      }
    });
  }

  public playCutsceneSwell(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const dur = 1.8;
    const attackSec = 0.45;
    const pitchMul = randRange(0.996, 1.004);
    // Warm, melancholic open Dm9 voicing aligned with the autumn palette
    const chord = [146.83, 220.0, 261.63, 329.63];

    const swellFilter = ctx.createBiquadFilter();
    swellFilter.type = 'lowpass';
    swellFilter.frequency.setValueAtTime(420, now);
    swellFilter.Q.setValueAtTime(0.65, now);

    const masterSwellGain = ctx.createGain();
    masterSwellGain.gain.setValueAtTime(0.0001, now);
    masterSwellGain.gain.linearRampToValueAtTime(1.0, now + attackSec);
    masterSwellGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    swellFilter.connect(masterSwellGain);
    masterSwellGain.connect(this.sfxBus);

    if (this.sfxReverb) {
      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.28, now);
      masterSwellGain.connect(wetSend);
      wetSend.connect(this.sfxReverb);
    }

    chord.forEach((rawFreq, idx) => {
      const freq = rawFreq * pitchMul;
      const sineOsc = ctx.createOscillator();
      const triOsc = ctx.createOscillator();
      const sineGain = ctx.createGain();
      const triGain = ctx.createGain();

      sineOsc.type = 'sine';
      triOsc.type = 'triangle';
      sineOsc.frequency.setValueAtTime(freq, now);
      triOsc.frequency.setValueAtTime(freq, now);

      const detune = randRange(-2.5, 2.5);
      sineOsc.detune.setValueAtTime(detune, now);
      triOsc.detune.setValueAtTime(detune + randRange(-1.5, 1.5), now);

      const voiceAmp = Math.max(0.016, 0.026 - idx * 0.0025);
      sineGain.gain.setValueAtTime(voiceAmp, now);
      triGain.gain.setValueAtTime(voiceAmp * 0.32, now);

      sineOsc.connect(sineGain);
      triOsc.connect(triGain);
      sineGain.connect(swellFilter);
      triGain.connect(swellFilter);

      sineOsc.start(now);
      triOsc.start(now);
      sineOsc.stop(now + dur + 0.05);
      triOsc.stop(now + dur + 0.05);
    });
  }

  /**
   * Slow, warm, intimate felt-piano arpeggio (~2.8s) for emotional breakthroughs.
   */
  public playEmotionalCatharsis(): void {
    if (this.settings.muted) return;
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.997, 1.003);
    // Tender open Fmaj9 -> A4 felt-piano arpeggio
    const notes = [174.61, 220.0, 261.63, 329.63, 392.0, 440.0];

    notes.forEach((rawFreq, idx) => {
      const freq = rawFreq * pitchMul;
      const start = now + idx * 0.165 + randRange(-0.006, 0.008);
      const dur = Math.max(1.8, 2.8 - idx * 0.15);
      const peak = Math.max(0.024, 0.048 - idx * 0.004);

      this.triggerFeltSfxNote(ctx, freq, start, dur, peak, {
        attackSec: 0.058,
        cutoffMul: 4.1,
        reverbSend: 0.42,
      });
    });
  }

  /**
   * Subtle, tight low-mid dissonant pulse + muted metallic tick (~1.1s) for jealousy / caught lies.
   */
  public playJealousyTension(): void {
    if (this.settings.muted) return;
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.992, 1.008);

    // 1. Tight low-mid minor-2nd beating pulse (D3 + Eb3 through tight low-mid filter)
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const pulseFilter = ctx.createBiquadFilter();
    const pulseGain = ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(146.83 * pitchMul, now);
    oscB.frequency.setValueAtTime(155.56 * pitchMul, now);

    pulseFilter.type = 'lowpass';
    pulseFilter.frequency.setValueAtTime(420, now);
    pulseFilter.frequency.exponentialRampToValueAtTime(210, now + 1.06);
    pulseFilter.Q.setValueAtTime(1.35, now);

    pulseGain.gain.setValueAtTime(0.0001, now);
    pulseGain.gain.linearRampToValueAtTime(0.052, now + 0.038);
    pulseGain.gain.exponentialRampToValueAtTime(0.022, now + 0.34);
    pulseGain.gain.linearRampToValueAtTime(0.042, now + 0.44);
    pulseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.08);

    oscA.connect(pulseFilter);
    oscB.connect(pulseFilter);
    pulseFilter.connect(pulseGain);
    pulseGain.connect(this.sfxBus);

    if (this.sfxReverb) {
      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.18, now);
      pulseGain.connect(wetSend);
      wetSend.connect(this.sfxReverb);
    }

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 1.12);
    oscB.stop(now + 1.12);

    // 2. Muted metallic tick (inharmonic damped partials + tight noise click)
    const tickStart = now + 0.014;
    const tickA = ctx.createOscillator();
    const tickB = ctx.createOscillator();
    const tickBand = ctx.createBiquadFilter();
    const tickGain = ctx.createGain();

    tickA.type = 'sine';
    tickB.type = 'triangle';
    tickA.frequency.setValueAtTime(2180 * pitchMul, tickStart);
    tickB.frequency.setValueAtTime(3340 * pitchMul, tickStart);

    tickBand.type = 'bandpass';
    tickBand.frequency.setValueAtTime(2420 * pitchMul, tickStart);
    tickBand.Q.setValueAtTime(4.2, tickStart);

    tickGain.gain.setValueAtTime(0.0001, tickStart);
    tickGain.gain.linearRampToValueAtTime(0.026, tickStart + 0.002);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, tickStart + 0.058);

    tickA.connect(tickBand);
    tickB.connect(tickBand);
    tickBand.connect(tickGain);
    tickGain.connect(this.sfxBus);

    if (this.sfxReverb) {
      const tickWet = ctx.createGain();
      tickWet.gain.setValueAtTime(0.15, tickStart);
      tickGain.connect(tickWet);
      tickWet.connect(this.sfxReverb);
    }

    tickA.start(tickStart);
    tickB.start(tickStart);
    tickA.stop(tickStart + 0.075);
    tickB.stop(tickStart + 0.075);

    this.playPaperTap(tickStart, 0.02, 2750 * pitchMul, 0.014);
  }

  /**
   * Sparse minor-9th suspended piano chord with soft downward pitch bend (~2.4s) for heartbreak reveals.
   */
  public playHeartbreakChord(): void {
    if (this.settings.muted) return;
    const ctx = this.getReadyContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;
    const pitchMul = randRange(0.996, 1.004);
    // Sparse Dm9sus4 voicing: D3 - G3 - C4 - E4
    const chord = [146.83, 196.0, 261.63, 329.63];

    chord.forEach((rawFreq, idx) => {
      const freq = rawFreq * pitchMul;
      const start = now + idx * 0.068 + randRange(-0.005, 0.006);
      const dur = Math.max(1.9, 2.4 - idx * 0.08);
      const peak = Math.max(0.026, 0.05 - idx * 0.0055);

      this.triggerFeltSfxNote(ctx, freq, start, dur, peak, {
        attackSec: 0.046,
        cutoffMul: 3.9,
        reverbSend: 0.36,
        pitchBendCents: -34 - idx * 2,
        pitchBendDelaySec: 0.18,
      });
    });
  }

  public dispose(): void {
    if (this.disposed) return;
    this.stopVoiceLine();
    this.disposed = true;
    if (AudioEngine.activeInstance === this) {
      AudioEngine.activeInstance = null;
    }

    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (this.duckTimerId !== null) {
      window.clearTimeout(this.duckTimerId);
      this.duckTimerId = null;
    }

    try {
      this.rainSource?.stop();
      this.windSource?.stop();
      this.windLfo?.stop();
    } catch {
      // Ignore already-stopped nodes
    }

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private triggerFeltSfxNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
    opts?: {
      attackSec?: number;
      cutoffMul?: number;
      reverbSend?: number;
      pitchBendCents?: number;
      pitchBendDelaySec?: number;
    },
  ): void {
    if (!this.sfxBus) return;
    const start = Math.max(ctx.currentTime + 0.004, startTime);
    const attackSec = opts?.attackSec ?? 0.045;
    const cutoffMul = opts?.cutoffMul ?? 4.4;
    const reverbSend = opts?.reverbSend ?? 0.34;

    const fundamental = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    fundamental.type = 'sine';
    overtone.type = 'triangle';
    fundamental.frequency.setValueAtTime(freq, start);
    overtone.frequency.setValueAtTime(freq * 2, start);

    const detune = randRange(-2.2, 2.2);
    fundamental.detune.setValueAtTime(detune, start);
    overtone.detune.setValueAtTime(detune, start);

    if (typeof opts?.pitchBendCents === 'number' && opts.pitchBendCents !== 0) {
      const bendStart = start + Math.min(durationSec * 0.4, opts.pitchBendDelaySec ?? 0.16);
      const bendEnd = start + Math.max(bendStart - start + 0.1, durationSec * 0.92);
      fundamental.detune.setValueAtTime(detune, bendStart);
      fundamental.detune.linearRampToValueAtTime(detune + opts.pitchBendCents, bendEnd);
      overtone.detune.setValueAtTime(detune, bendStart);
      overtone.detune.linearRampToValueAtTime(detune + opts.pitchBendCents, bendEnd);
    }

    overtoneGain.gain.setValueAtTime(0.18, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2000, freq * cutoffMul), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.7), start + durationSec);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + attackSec);
    gain.gain.exponentialRampToValueAtTime(peakGain * 0.42, start + durationSec * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    fundamental.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    if (this.sfxReverb && reverbSend > 0) {
      const wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(reverbSend, start);
      gain.connect(wetSend);
      wetSend.connect(this.sfxReverb);
    }

    if (this.pinkNoiseBuffer) {
      const puff = ctx.createBufferSource();
      puff.buffer = this.pinkNoiseBuffer;
      const puffFilter = ctx.createBiquadFilter();
      puffFilter.type = 'bandpass';
      puffFilter.frequency.setValueAtTime(Math.min(1450, Math.max(380, freq * 2.2)), start);
      puffFilter.Q.setValueAtTime(1.05, start);

      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0001, start);
      puffGain.gain.linearRampToValueAtTime(peakGain * 0.18, start + 0.004);
      puffGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.02);

      puff.connect(puffFilter);
      puffFilter.connect(puffGain);
      puffGain.connect(this.sfxBus);
      puff.start(start, randRange(0, 2.5), 0.028);
    }

    fundamental.start(start);
    overtone.start(start);
    fundamental.stop(start + durationSec + 0.05);
    overtone.stop(start + durationSec + 0.05);
  }

  private playPaperTap(startTime: number, gainPeak: number, centerFreq: number, durSec: number): void {
    if (!this.ctx || !this.sfxBus || !this.pinkNoiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, startTime);
    filter.Q.setValueAtTime(1.25, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    noise.start(startTime, randRange(0, 2.5), durSec + 0.015);
  }

  private playWoodThud(
    startTime: number,
    startFreq: number,
    endFreq: number,
    gainPeak: number,
    durSec: number,
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startTime + durSec);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(startTime);
    osc.stop(startTime + durSec + 0.015);
  }

  private playFilteredNoiseSweep(
    startTime: number,
    startFreq: number,
    endFreq: number,
    q: number,
    gainPeak: number,
    durSec: number,
    attackFrac = 0.18,
  ): void {
    if (!this.ctx || !this.sfxBus || !this.pinkNoiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), startTime + durSec);
    filter.Q.setValueAtTime(q, startTime);

    const gain = this.ctx.createGain();
    const attackDur = Math.max(0.008, Math.min(durSec * 0.65, durSec * attackFrac));
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + attackDur);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    noise.start(startTime, randRange(0, 2.2), durSec + 0.02);
  }

  private triggerAcousticTone(
    startTime: number,
    freq: number,
    gainPeak: number,
    durSec: number,
    cutoffFreq: number,
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const overGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    over.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    over.frequency.setValueAtTime(freq * 2, startTime);
    osc.detune.setValueAtTime(randRange(-2.5, 2.5), startTime);
    overGain.gain.setValueAtTime(0.22, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, cutoffFreq * 0.45), startTime + durSec);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    osc.connect(filter);
    over.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);

    osc.start(startTime);
    over.start(startTime);
    osc.stop(startTime + durSec + 0.03);
    over.stop(startTime + durSec + 0.03);
  }

  private triggerCeramicPing(
    startTime: number,
    freq: number,
    gainPeak: number,
    durSec: number,
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(2.6, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(startTime);
    osc.stop(startTime + durSec + 0.02);
  }

  private triggerBreathSwell(
    startTime: number,
    startFreq: number,
    endFreq: number,
    gainPeak: number,
    durSec: number,
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), startTime + durSec);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + durSec * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(startTime);
    osc.stop(startTime + durSec + 0.03);
  }

  private getReadyContext(): AudioContext | null {
    if (this.disposed || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private setupGraph(ctx: AudioContext): void {
    // Safety limiter before DAC destination so summed transients never clip
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.setValueAtTime(-3.0, ctx.currentTime);
    this.limiter.knee.setValueAtTime(6.0, ctx.currentTime);
    this.limiter.ratio.setValueAtTime(12.0, ctx.currentTime);
    this.limiter.attack.setValueAtTime(0.003, ctx.currentTime);
    this.limiter.release.setValueAtTime(0.15, ctx.currentTime);
    this.limiter.connect(ctx.destination);

    this.masterGain = ctx.createGain();
    this.masterGain.connect(this.limiter);

    // Music bus -> dry/wet room reverb (~28% wet) -> lowpass filter -> duck gain -> master
    this.musicBus = ctx.createGain();
    this.musicDryGain = ctx.createGain();
    this.musicDryGain.gain.setValueAtTime(0.72, ctx.currentTime);

    this.musicReverb = ctx.createConvolver();
    this.musicReverb.normalize = true;
    this.musicReverb.buffer = createRoomImpulseBuffer(ctx, 1.4);

    this.musicWetGain = ctx.createGain();
    this.musicWetGain.gain.setValueAtTime(0.28, ctx.currentTime);

    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.setValueAtTime(3000, ctx.currentTime);
    this.musicFilter.Q.setValueAtTime(0.65, ctx.currentTime);

    this.musicDuckGain = ctx.createGain();
    this.musicDuckGain.gain.setValueAtTime(1, ctx.currentTime);

    this.musicAtmoGain = ctx.createGain();
    this.musicAtmoGain.gain.setValueAtTime(1, ctx.currentTime);

    this.musicBus.connect(this.musicDryGain);
    this.musicDryGain.connect(this.musicFilter);

    this.musicBus.connect(this.musicReverb);
    this.musicReverb.connect(this.musicWetGain);
    this.musicWetGain.connect(this.musicFilter);

    this.musicFilter.connect(this.musicDuckGain);
    this.musicDuckGain.connect(this.musicAtmoGain);
    this.musicAtmoGain.connect(this.masterGain);

    // Ambience bus -> lowpass filter -> master
    this.ambienceBus = ctx.createGain();
    this.ambienceFilter = ctx.createBiquadFilter();
    this.ambienceFilter.type = 'lowpass';
    this.ambienceFilter.frequency.setValueAtTime(1400, ctx.currentTime);
    this.ambienceFilter.Q.setValueAtTime(0.55, ctx.currentTime);

    this.ambienceBus.connect(this.ambienceFilter);
    this.ambienceFilter.connect(this.masterGain);

    // SFX bus -> master (plus cached subtle room reverb send for acoustic stings)
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.masterGain);

    this.sfxReverb = ctx.createConvolver();
    this.sfxReverb.normalize = true;
    this.sfxReverb.buffer = this.musicReverb.buffer ?? createRoomImpulseBuffer(ctx, 1.4);

    this.sfxReverbWetGain = ctx.createGain();
    this.sfxReverbWetGain.gain.setValueAtTime(0.32, ctx.currentTime);
    this.sfxReverb.connect(this.sfxReverbWetGain);
    this.sfxReverbWetGain.connect(this.sfxBus);

    // Voices bus -> master
    this.voicesBus = ctx.createGain();
    this.voicesBus.connect(this.masterGain);

    // Intimate in-head voice chain for 'aura':
    // 320Hz-2800Hz passband + 55ms delay (0.18 feedback) -> voicesBus
    this.voicesAuraIn = ctx.createGain();

    const auraHighpass = ctx.createBiquadFilter();
    auraHighpass.type = 'highpass';
    auraHighpass.frequency.setValueAtTime(320, ctx.currentTime);
    auraHighpass.Q.setValueAtTime(0.707, ctx.currentTime);

    const auraLowpass = ctx.createBiquadFilter();
    auraLowpass.type = 'lowpass';
    auraLowpass.frequency.setValueAtTime(2800, ctx.currentTime);
    auraLowpass.Q.setValueAtTime(0.707, ctx.currentTime);

    const auraDry = ctx.createGain();
    auraDry.gain.setValueAtTime(0.88, ctx.currentTime);

    const auraDelay = ctx.createDelay(0.2);
    auraDelay.delayTime.setValueAtTime(0.055, ctx.currentTime);

    const auraFeedback = ctx.createGain();
    auraFeedback.gain.setValueAtTime(0.18, ctx.currentTime);

    const auraWet = ctx.createGain();
    auraWet.gain.setValueAtTime(0.24, ctx.currentTime);

    this.voicesAuraIn.connect(auraHighpass);
    auraHighpass.connect(auraLowpass);

    auraLowpass.connect(auraDry);
    auraDry.connect(this.voicesBus);

    auraLowpass.connect(auraDelay);
    auraDelay.connect(auraFeedback);
    auraFeedback.connect(auraDelay);
    auraDelay.connect(auraWet);
    auraWet.connect(this.voicesBus);

    this.applyBusVolumes();
  }

  private applyBusVolumes(tau = 0.02): void {
    if (
      !this.ctx ||
      !this.masterGain ||
      !this.musicBus ||
      !this.ambienceBus ||
      !this.sfxBus ||
      !this.voicesBus
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : perceptualGain(this.settings.master);
    const musicPresetMul =
      this.musicPreset === 'rain-only' || this.musicPreset === 'quiet' ? 0 : 1;
    const voicesGain = this.settings.voicesEnabled ? perceptualGain(this.settings.voices) : 0;

    this.masterGain.gain.setTargetAtTime(master, now, 0.02);
    this.musicBus.gain.setTargetAtTime(
      perceptualGain(this.settings.music) * musicPresetMul,
      now,
      tau,
    );
    this.ambienceBus.gain.setTargetAtTime(perceptualGain(this.settings.ambience), now, 0.02);
    this.sfxBus.gain.setTargetAtTime(perceptualGain(this.settings.sfx), now, 0.02);
    this.voicesBus.gain.setTargetAtTime(voicesGain, now, 0.02);
  }

  private startContinuousAmbience(ctx: AudioContext): void {
    if (!this.ambienceBus || !this.musicBus) return;

    this.pinkNoiseBuffer = createNoiseBuffer(ctx, 4.5, 'pink');
    this.brownNoiseBuffer = createNoiseBuffer(ctx, 5.0, 'brown');

    // 1. Soft Rain Layer
    this.rainSource = ctx.createBufferSource();
    this.rainSource.buffer = this.pinkNoiseBuffer;
    this.rainSource.loop = true;

    this.rainToneFilter = ctx.createBiquadFilter();
    this.rainToneFilter.type = 'bandpass';
    this.rainToneFilter.frequency.setValueAtTime(1150, ctx.currentTime);
    this.rainToneFilter.Q.setValueAtTime(0.45, ctx.currentTime);

    this.rainGain = ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.0, ctx.currentTime);

    this.rainSource.connect(this.rainToneFilter);
    this.rainToneFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambienceBus);
    this.rainSource.start(ctx.currentTime);

    // 2. Modulated Autumn Wind Layer
    this.windSource = ctx.createBufferSource();
    this.windSource.buffer = this.brownNoiseBuffer;
    this.windSource.loop = true;

    this.windBandFilter = ctx.createBiquadFilter();
    this.windBandFilter.type = 'bandpass';
    this.windBandFilter.frequency.setValueAtTime(320, ctx.currentTime);
    this.windBandFilter.Q.setValueAtTime(1.15, ctx.currentTime);

    this.windLfo = ctx.createOscillator();
    this.windLfo.type = 'sine';
    this.windLfo.frequency.setValueAtTime(0.11, ctx.currentTime);
    this.windLfoGain = ctx.createGain();
    this.windLfoGain.gain.setValueAtTime(110, ctx.currentTime);
    this.windLfo.connect(this.windLfoGain);
    this.windLfoGain.connect(this.windBandFilter.frequency);

    this.windGain = ctx.createGain();
    this.windGain.gain.setValueAtTime(0.0, ctx.currentTime);

    this.windSource.connect(this.windBandFilter);
    this.windBandFilter.connect(this.windGain);
    this.windGain.connect(this.ambienceBus);

    this.windSource.start(ctx.currentTime);
    this.windLfo.start(ctx.currentTime);
  }

  private applySceneMix(immediate: boolean): void {
    if (!this.ctx || !this.musicFilter || !this.ambienceFilter || !this.rainGain || !this.rainToneFilter || !this.windGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const tau = immediate ? 0.08 : 0.75;

    let musicCutoff = 3100;
    let musicAtmoLevel = 1.0;
    let ambCutoff = 1400;
    let rainLevel = 0.14;
    let rainCenter = 1100;
    let windLevel = 0.06;

    if (this.currentAtmosphere === 'dream-night') {
      // Near-silent hollow dream mix: only faint ~65Hz low-pass drone, minimal muffled rain/air
      musicCutoff = 185;
      musicAtmoLevel = 0.36;
      ambCutoff = 460;
      rainLevel =
        this.currentEnv === 'westbridge_street' || this.currentEnv === 'westbridge_street_night'
          ? 0.08
          : 0.014;
      rainCenter = 420;
      windLevel = 0.022;
    } else if (this.currentAtmosphere === 'quiet-offscreen') {
      musicCutoff = 850;
      ambCutoff = 680;
      rainLevel = 0.075;
      rainCenter = 760;
      windLevel = 0.04;
    } else if (this.currentAtmosphere === 'subtle-aura') {
      // Muffled music low-pass & eerie hushed distant rain whisper (no sci-fi drone)
      musicCutoff = 440;
      ambCutoff = 650;
      rainLevel = 0.18;
      rainCenter = 540;
      windLevel = 0.04;
    } else if (this.currentEnv === 'bedroom') {
      // Cozy quiet indoor rain on roof, warm 2800Hz music
      musicCutoff = 2800;
      ambCutoff = 1200;
      rainLevel = 0.11;
      rainCenter = 880;
      windLevel = 0.04;
    } else if (this.currentEnv === 'bedroom_night' || this.currentEnv === 'kitchen_grief_night') {
      // Muffled rain on window, hushed nocturnal silence
      musicCutoff = 1650;
      ambCutoff = 820;
      rainLevel = 0.095;
      rainCenter = 660;
      windLevel = 0.024;
    } else if (this.currentEnv === 'corner_coffee_interior') {
      // Soft rain on cafe glass + warm cozy interior, no strong street wind
      musicCutoff = 3000;
      ambCutoff = 1300;
      rainLevel = 0.125;
      rainCenter = 920;
      windLevel = 0.032;
    } else if (this.currentEnv === 'college_corridor') {
      // Muffled distant hall, faint rain
      musicCutoff = 2400;
      ambCutoff = 1500;
      rainLevel = 0.07;
      rainCenter = 900;
      windLevel = 0.05;
    } else if (this.currentEnv === 'riverside_park' || this.currentEnv === 'riverside_park_dusk') {
      // Gentle outdoor river breeze/wind, light drizzle
      musicCutoff = 3400;
      ambCutoff = 3400;
      rainLevel = 0.12;
      rainCenter = 1600;
      windLevel = 0.18;
    } else if (
      this.currentAtmosphere === 'overcast-street' ||
      this.currentEnv === 'westbridge_street' ||
      this.currentEnv === 'westbridge_street_night' ||
      this.currentEnv === 'corner_coffee_mourning'
    ) {
      musicCutoff = 2250;
      ambCutoff = 3800;
      rainLevel = 0.24;
      rainCenter = 1750;
      windLevel = 0.14;
    } else if (this.currentAtmosphere === 'autumn-college' || this.currentEnv === 'college') {
      musicCutoff = 3500;
      ambCutoff = 3100;
      rainLevel = 0.08;
      rainCenter = 1550;
      windLevel = 0.16;
    } else if (
      this.currentEnv === 'living_room' ||
      this.currentEnv === 'living_room_settled' ||
      this.currentEnv === 'living_room_night'
    ) {
      // warm-morning / indoor living room (same mix for settled living room)
      musicCutoff = 3100;
      ambCutoff = 1350;
      rainLevel = 0.14;
      rainCenter = 980;
      windLevel = 0.05;
    } else {
      musicCutoff = 3100;
      ambCutoff = 1350;
      rainLevel = 0.14;
      rainCenter = 980;
      windLevel = 0.05;
    }

    if (this.musicPreset === 'headphones') {
      musicCutoff = Math.min(musicCutoff, 950);
      ambCutoff = Math.min(ambCutoff, 1200);
      rainLevel = 0.11;
      rainCenter = Math.min(rainCenter, 960);
      windLevel = Math.min(windLevel, 0.04);
    } else if (this.musicPreset === 'quiet') {
      ambCutoff = Math.min(ambCutoff, 750);
      rainLevel = 0.03;
      windLevel = 0.012;
    }

    this.musicFilter.frequency.setTargetAtTime(musicCutoff, now, tau);
    this.musicAtmoGain?.gain.setTargetAtTime(musicAtmoLevel, now, tau);
    this.ambienceFilter.frequency.setTargetAtTime(ambCutoff, now, tau);
    this.rainGain.gain.setTargetAtTime(rainLevel, now, tau);
    this.rainToneFilter.frequency.setTargetAtTime(rainCenter, now, tau);
    this.windGain.gain.setTargetAtTime(windLevel, now, tau);
  }

  private async loadVoiceBuffer(nodeId: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    if (this.missingVoices.has(nodeId)) return null;

    const cached = this.voiceBufferCache.get(nodeId);
    if (cached) return cached;

    const pending = this.voicePendingLoads.get(nodeId);
    if (pending) return pending;

    const loadPromise = (async (): Promise<AudioBuffer | null> => {
      try {
        const safeId = encodeURIComponent(nodeId);
        // Prefer .ogg (manual recordings), then .mp3, then .wav (Gemini 2.5 Flash TTS direct output)
        const candidates = [
          `./audio/voices/${safeId}.ogg`,
          `./audio/voices/${safeId}.mp3`,
          `./audio/voices/${safeId}.wav`,
        ];
        for (const url of candidates) {
          const response = await fetch(url);
          if (!response.ok) continue;

          const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
          if (
            contentType.includes('text/html') ||
            contentType.includes('application/json') ||
            contentType.includes('text/plain')
          ) {
            continue;
          }

          const arrayBuffer = await response.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arrayBuffer);
          this.voiceBufferCache.set(nodeId, decoded);
          return decoded;
        }

        this.missingVoices.add(nodeId);
        return null;
      } catch {
        this.missingVoices.add(nodeId);
        return null;
      } finally {
        this.voicePendingLoads.delete(nodeId);
      }
    })();

    this.voicePendingLoads.set(nodeId, loadPromise);
    return loadPromise;
  }

  private stopActiveVoiceNodes(): void {
    const source = this.activeVoiceSource;
    const gain = this.activeVoiceGain;
    this.activeVoiceSource = null;
    this.activeVoiceGain = null;

    if (!source) return;
    source.onended = null;

    if (this.ctx && gain) {
      const now = this.ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        source.stop(now + 0.024);
      } catch {
        try {
          source.stop();
        } catch {
          // Ignore already-stopped source
        }
      }
    } else {
      try {
        source.stop();
      } catch {
        // Ignore already-stopped source
      }
    }
  }

  private setVoiceDuck(active: boolean): void {
    if (this.isVoiceDucking === active) return;
    this.isVoiceDucking = active;
    this.updateMusicDuckGain();
  }

  private updateMusicDuckGain(): void {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const voiceLevel = this.isVoiceDucking ? 0.631 : 1.0; // -4 dB while voice line plays
    const target = Math.min(voiceLevel, this.stingDuckLevel);
    const tau = target < 1.0 ? 0.045 : 0.22;

    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.musicDuckGain.gain.setTargetAtTime(target, now, tau);
  }

  private duckMusic(targetGain: number, holdSec: number): void {
    if (!this.ctx || !this.musicDuckGain) return;
    this.stingDuckLevel = clamp01(targetGain);
    this.updateMusicDuckGain();

    if (this.duckTimerId !== null) {
      window.clearTimeout(this.duckTimerId);
    }
    this.duckTimerId = window.setTimeout(() => {
      this.duckTimerId = null;
      this.stingDuckLevel = 1.0;
      if (this.disposed || !this.ctx || !this.musicDuckGain) return;
      this.updateMusicDuckGain();
    }, Math.round(holdSec * 1000));
  }

  private startMusicLoop(): void {
    if (this.musicTimerId !== null || !this.ctx) return;

    this.nextBarAudioTime = this.ctx.currentTime + 0.32;

    const lookaheadTick = () => {
      if (this.disposed || !this.ctx) return;
      if (this.ctx.state !== 'running') return;

      // Catch up cleanly if audio context was suspended
      if (this.nextBarAudioTime < this.ctx.currentTime - 0.5) {
        this.nextBarAudioTime = this.ctx.currentTime + 0.12;
      }

      while (this.nextBarAudioTime < this.ctx.currentTime + 0.65) {
        this.scheduleChordBar(this.barIndex, this.nextBarAudioTime);
        this.barIndex = (this.barIndex + 1) % 8;
        // Slow, unhurried British-autumn phrasing with gentle rubato
        this.nextBarAudioTime += 4.55 + randRange(-0.14, 0.16);
      }
    };

    this.musicTimerId = window.setInterval(lookaheadTick, 180);
  }

  private scheduleChordBar(stepIdx: number, barStartTime: number): void {
    if (!this.ctx || !this.musicBus) return;

    const atmo = this.currentAtmosphere;
    if (atmo === 'dream-night') {
      // Empty sub-bass drone (~65Hz low-pass), zero melody
      const start = Math.max(this.ctx.currentTime + 0.01, barStartTime);
      const osc = ctxOsc(this.ctx, 'sine', 65.41);
      const subFilter = this.ctx.createBiquadFilter();
      subFilter.type = 'lowpass';
      subFilter.frequency.setValueAtTime(140, start);

      const env = this.ctx.createGain();
      const dur = 5.1;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.11, start + 1.15);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(subFilter);
      subFilter.connect(env);
      env.connect(this.musicBus);
      osc.start(start);
      osc.stop(start + dur + 0.05);
      return;
    }

    const useAlt = stepIdx >= 4;
    const prog = useAlt ? AUTUMN_PROGRESSION_ALT : AUTUMN_PROGRESSION;
    const voicing = prog[stepIdx % prog.length];

    const isStripped = atmo === 'subtle-aura';
    const isSparse = atmo === 'overcast-street' || atmo === 'quiet-offscreen';

    // Warm bass root note
    const bassVel = (isStripped ? 0.072 : 0.095) * randRange(0.9, 1.08);
    const bassDetune = isStripped && Math.random() < 0.35 ? -randRange(6, 11) : undefined;
    this.triggerFeltNote(voicing.bass, barStartTime + 0.02, 4.1, bassVel, bassDetune);

    // Rolled inner chord voices (felt-piano warmth)
    const padNotes = isStripped ? [voicing.pad[0]] : voicing.pad;
    padNotes.forEach((freq, idx) => {
      const strumOffset = 0.055 + idx * 0.088 + randRange(-0.014, 0.018);
      const velocity = (isStripped ? 0.034 : isSparse ? 0.046 : 0.056) * randRange(0.84, 1.12);
      const noteDetune = isStripped && Math.random() < 0.6 ? -randRange(6, 14) : undefined;
      this.triggerFeltNote(freq, barStartTime + strumOffset, 3.6, velocity, noteDetune);
    });

    // Varied bar rhythms: upper bloom notes & occasional gentle arpeggiated single notes between chords
    if (isStripped) {
      // Sparse upper felt notes subtly micro-detuned (-6 to -14 cents) for subconscious unease
      if (stepIdx % 2 === 0 || Math.random() < 0.45) {
        const sparseFreq = voicing.bloom[stepIdx % voicing.bloom.length];
        const sparseOffset = randRange(1.75, 2.95);
        const sparseVel = 0.028 * randRange(0.82, 1.08);
        this.triggerFeltNote(sparseFreq, barStartTime + sparseOffset, 2.8, sparseVel, -randRange(6, 14));
      }
    } else {
      const useArpPass = !isSparse && (stepIdx % 2 === 1 || Math.random() < 0.45);
      if (useArpPass) {
        const arpOffsets = [1.38, 2.24, 3.22];
        const arpPool = [voicing.pad[voicing.pad.length - 1], ...voicing.bloom];
        arpOffsets.forEach((offset, idx) => {
          const noteFreq = arpPool[(stepIdx + idx) % arpPool.length];
          const time = barStartTime + offset + randRange(-0.035, 0.045);
          const vel = (atmo === 'autumn-college' ? 0.044 : 0.036) * randRange(0.76, 1.1);
          this.triggerFeltNote(noteFreq, time, 2.45, vel);
        });
      } else {
        const bloomCount = isSparse ? 1 : 2;
        for (let i = 0; i < bloomCount; i++) {
          const noteFreq = voicing.bloom[(stepIdx + i) % voicing.bloom.length];
          const offsetSec = (i === 0 ? 1.55 : 2.95) + randRange(-0.06, 0.09);
          const vel = (atmo === 'autumn-college' ? 0.046 : 0.038) * randRange(0.8, 1.12);
          this.triggerFeltNote(noteFreq, barStartTime + offsetSec, 2.75, vel);
        }
      }
    }
  }

  private triggerFeltNote(
    freq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
    detuneCents?: number,
  ): void {
    if (!this.ctx || !this.musicBus) return;
    const start = Math.max(this.ctx.currentTime + 0.005, startTime);

    const fundamental = ctxOsc(this.ctx, 'sine', freq);
    const harmonic = ctxOsc(this.ctx, 'triangle', freq * 2);
    const detune = detuneCents ?? randRange(-2.5, 2.5);
    fundamental.detune.setValueAtTime(detune, start);
    harmonic.detune.setValueAtTime(detune, start);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.22, start);

    const voiceFilter = this.ctx.createBiquadFilter();
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.setValueAtTime(Math.min(2600, freq * 5.2), start);
    voiceFilter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 2.1), start + durationSec);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peakGain, start + 0.042); // Soft felt hammer attack
    env.gain.exponentialRampToValueAtTime(peakGain * 0.42, start + durationSec * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    fundamental.connect(voiceFilter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(voiceFilter);
    voiceFilter.connect(env);
    env.connect(this.musicBus);

    // Very soft filtered noise hammer-felt transient (18 ms bandpass puff)
    if (this.pinkNoiseBuffer) {
      const puff = this.ctx.createBufferSource();
      puff.buffer = this.pinkNoiseBuffer;
      const puffFilter = this.ctx.createBiquadFilter();
      puffFilter.type = 'bandpass';
      puffFilter.frequency.setValueAtTime(Math.min(1800, Math.max(420, freq * 2.6)), start);
      puffFilter.Q.setValueAtTime(1.1, start);

      const puffGain = this.ctx.createGain();
      puffGain.gain.setValueAtTime(0.0001, start);
      puffGain.gain.linearRampToValueAtTime(peakGain * 0.24, start + 0.003);
      puffGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.018);

      puff.connect(puffFilter);
      puffFilter.connect(puffGain);
      puffGain.connect(this.musicBus);
      puff.start(start, randRange(0, 2.5), 0.028);
    }

    fundamental.start(start);
    harmonic.start(start);
    fundamental.stop(start + durationSec + 0.05);
    harmonic.stop(start + durationSec + 0.05);
  }

  private loadSettings(): AudioSettings {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      return {
        master: typeof parsed.master === 'number' ? clamp01(parsed.master) : DEFAULT_SETTINGS.master,
        music: typeof parsed.music === 'number' ? clamp01(parsed.music) : DEFAULT_SETTINGS.music,
        ambience: typeof parsed.ambience === 'number' ? clamp01(parsed.ambience) : DEFAULT_SETTINGS.ambience,
        sfx: typeof parsed.sfx === 'number' ? clamp01(parsed.sfx) : DEFAULT_SETTINGS.sfx,
        voices: typeof parsed.voices === 'number' ? clamp01(parsed.voices) : DEFAULT_SETTINGS.voices,
        voicesEnabled:
          typeof parsed.voicesEnabled === 'boolean'
            ? parsed.voicesEnabled
            : DEFAULT_SETTINGS.voicesEnabled,
        muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private saveSettings(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}

export function playEmotionalCatharsis(): void {
  AudioEngine.dispatchCue((engine) => engine.playEmotionalCatharsis());
}

export function playJealousyTension(): void {
  AudioEngine.dispatchCue((engine) => engine.playJealousyTension());
}

export function playHeartbreakChord(): void {
  AudioEngine.dispatchCue((engine) => engine.playHeartbreakChord());
}

function ctxOsc(ctx: AudioContext, type: OscillatorType, freq: number): OscillatorNode {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  return osc;
}
