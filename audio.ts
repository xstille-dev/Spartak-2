import type { AudioSettings, Language } from './types';

export type MusicMood = 'menu' | 'intro' | 'calm' | 'combat' | 'duel' | 'victory' | 'defeat' | 'ending';

/** Procedural Web Audio synthesizer with stereo panning, separate volume buses, and varied foley. */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private masterBus: GainNode | null = null;
  private ambienceNode: AudioBufferSourceNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private musicTimer: number | null = null;
  private mood: MusicMood = 'menu';
  private step = 0;
  private settings: AudioSettings = { music: 0.55, sfx: 0.8, voice: 0.85, ambience: 0.62 };
  private unlocked = false;

  unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterBus = this.ctx.createGain();
      this.masterBus.gain.value = 0.88;
      this.masterBus.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.ambienceBus = this.ctx.createGain();

      this.musicBus.connect(this.masterBus);
      this.sfxBus.connect(this.masterBus);
      this.ambienceBus.connect(this.masterBus);

      this.noiseBuffer = this.createNoiseBuffer(2.0);
      this.applyVolumes();
      this.startAmbienceLoop();
      this.startMusicSequencer();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(duration: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  updateSettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.musicBus || !this.sfxBus || !this.ambienceBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.settings.music * 0.45, now, 0.08);
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx * 0.85, now, 0.05);
    this.ambienceBus.gain.setTargetAtTime(this.settings.ambience * 0.36, now, 0.15);
  }

  fadeDownForDefeat(): void {
    if (!this.ctx || !this.sfxBus || !this.ambienceBus) return;
    const now = this.ctx.currentTime;
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx * 0.18, now, 0.35);
    this.ambienceBus.gain.setTargetAtTime(this.settings.ambience * 0.12, now, 0.5);
  }

  restoreVolumes(): void {
    this.applyVolumes();
  }

  setMood(mood: MusicMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.step = 0;
    if (this.ambienceFilter && this.ctx) {
      const freq = mood === 'intro' ? 210 : mood === 'combat' || mood === 'duel' ? 680 : 420;
      this.ambienceFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.4);
    }
    if (mood === 'victory') {
      this.playFanfare(true);
    } else if (mood === 'defeat') {
      this.playFanfare(false);
    }
  }

  private connectPanned(node: AudioNode, target: AudioNode, pan = 0): void {
    if (this.ctx && typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      panner.connect(target);
    } else {
      node.connect(target);
    }
  }

  private startAmbienceLoop(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambienceBus) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.34;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceBus);
    src.start();
    this.ambienceNode = src;
    this.ambienceFilter = filter;
  }

  private startMusicSequencer(): void {
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.music <= 0.01) return;
      this.tickMusic();
    }, 340);
  }

  private tickMusic(): void {
    const s = this.step++;
    const dBass = [73.42, 73.42, 87.31, 65.41];
    const motif = [146.83, 174.61, 164.81, 130.81, 146.83, 220.0, 196.0, 164.81];

    if (this.mood === 'menu' || this.mood === 'calm') {
      if (s % 8 === 0) this.playBrassDrone(dBass[(s >> 3) % dBass.length], 2.5, 0.24);
      if (s % 4 === 2 && this.mood !== 'calm') this.playBrassDrone(motif[(s >> 2) % motif.length], 1.2, 0.14);
    } else if (this.mood === 'ending') {
      // Emotional orchestral-inspired D major / B minor / G / A sustained chord progression
      const chords: number[][] = [
        [146.83, 220.0, 293.66, 369.99],
        [123.47, 185.0, 246.94, 293.66],
        [196.0, 246.94, 293.66, 392.0],
        [110.0, 164.81, 220.0, 277.18],
      ];
      if (s % 12 === 0) {
        const ch = chords[(Math.floor(s / 12)) % chords.length];
        ch.forEach((f, idx) => this.playBrassDrone(f, 4.1, idx === 0 ? 0.18 : 0.11));
      }
      if (s % 6 === 3) {
        const melody = [293.66, 329.63, 369.99, 440.0, 369.99, 329.63, 293.66, 220.0];
        this.playBrassDrone(melody[(Math.floor(s / 6)) % melody.length], 1.8, 0.13);
      }
    } else if (this.mood === 'intro') {
      if (s % 10 === 0) this.playBrassDrone(55.0, 3.0, 0.22);
      if (s % 6 === 3) this.playWarDrum(0.28, 70);
    } else if (this.mood === 'combat') {
      if (s % 2 === 0) this.playWarDrum(s % 4 === 0 ? 0.56 : 0.3, s % 4 === 0 ? 78 : 112);
      if (s % 8 === 3) this.playWarDrum(0.32, 135);
      if (s % 8 === 0) this.playBrassDrone(dBass[(s >> 3) % dBass.length], 2.3, 0.22);
      if (s % 4 === 1) this.playBrassDrone(motif[(s >> 2) % motif.length] * 1.5, 0.55, 0.08);
    } else if (this.mood === 'duel') {
      this.playWarDrum(s % 2 === 0 ? 0.7 : 0.44, s % 4 === 0 ? 72 : 122);
      if (s % 4 === 0) this.playBrassDrone(dBass[(s >> 2) % dBass.length], 1.4, 0.28);
      if (s % 2 === 1) this.playBrassDrone(motif[s % motif.length] * 2, 0.28, 0.08);
    }
  }

  private playBrassDrone(freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.005, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.1, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.35, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  private playWarDrum(vol: number, startFreq: number): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playFanfare(victory: boolean): void {
    if (!this.ctx || !this.musicBus) return;
    const notes = victory ? [146.83, 220, 293.66, 369.99] : [146.83, 130.81, 110, 82.41];
    notes.forEach((f, idx) => {
      window.setTimeout(() => {
        this.playBrassDrone(f, victory ? 1.6 : 1.9, victory ? 0.26 : 0.2);
      }, idx * (victory ? 220 : 320));
    });
  }

  playSwing(weight = 0.5, pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const base = 780 - weight * 380 + (Math.random() - 0.5) * 160;
    filter.frequency.setValueAtTime(base * 1.45, now);
    filter.frequency.exponentialRampToValueAtTime(base * 0.42, now + 0.16);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + weight * 0.06);
    src.connect(filter);
    filter.connect(gain);
    this.connectPanned(gain, this.sfxBus, pan);
    src.start(now, Math.random() * 0.8, 0.28);
  }

  playHit(heavy = false, volumeScale = 1, pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const pitchVar = 0.88 + Math.random() * 0.24;
    osc.frequency.setValueAtTime((heavy ? 155 : 210) * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + (heavy ? 0.21 : 0.12));
    g.gain.setValueAtTime((heavy ? 0.48 : 0.32) * volumeScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.23 : 0.14));
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.24);

    // Metallic/armor crunch layer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = (heavy ? 1050 : 1750) * pitchVar;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime((heavy ? 0.24 : 0.14) * volumeScale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(hp);
    hp.connect(ng);
    this.connectPanned(ng, this.sfxBus, pan);
    src.start(now, Math.random(), 0.13);
  }

  playBlock(shield = false, volumeScale = 1, pan = 0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const freqs = shield ? [168, 285] : [920, 1480, 2120];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = shield ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(f * (0.93 + Math.random() * 0.14), now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + (shield ? 0.15 : 0.24));
      g.gain.setValueAtTime(((shield ? 0.24 : 0.085) / (idx + 1)) * volumeScale, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (shield ? 0.16 : 0.28));
      osc.connect(g);
      this.connectPanned(g, this.sfxBus!, pan);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  playBattleGrunt(heavy = false, volumeScale = 0.7, pan = 0, voicePitch = 1.0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const base = (heavy ? 112 + Math.random() * 18 : 138 + Math.random() * 24) * voicePitch;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.68, now + 0.16);
    filter.type = 'bandpass';
    filter.frequency.value = (460 + Math.random() * 180) * Math.sqrt(voicePitch);
    filter.Q.value = 2.4;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 * volumeScale, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(filter);
    filter.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playBreath(exhausted = false): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = exhausted ? 520 : 380;
    filter.Q.value = 2.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(exhausted ? 0.09 : 0.04, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random(), 0.4);
  }

  playBowRelease(pan = 0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.15);
    this.playSwing(0.1, pan);
  }

  playFootstep(stone = false): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (stone ? 1100 : 480) + Math.random() * 190;
    filter.Q.value = stone ? 2.5 : 1.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(stone ? 0.065 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(now, Math.random(), 0.09);
  }

  playCrowdCheer(intensity = 0.7): void {
    if (!this.ctx || !this.ambienceBus || !this.noiseBuffer || this.settings.ambience <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(1020, now + 0.36);
    filter.frequency.linearRampToValueAtTime(600, now + 2.0);
    filter.Q.value = 0.85;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.58 * intensity, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ambienceBus);
    src.start(now, Math.random() * 0.5, 2.4);
  }

  playPickup(): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.09);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playDefeatFall(pan = 0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playCrowdChant(): void {
    if (!this.ctx || !this.ambienceBus || !this.noiseBuffer || this.settings.ambience <= 0.01) return;
    const now = this.ctx.currentTime;
    // Rhythmic two-syllable stadium chant ("SPAR-TAK! SPAR-TAK!")
    [0, 0.34, 0.95, 1.29].forEach((offset, idx) => {
      if (!this.ctx || !this.ambienceBus || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(idx % 2 === 0 ? 520 : 680, now + offset);
      f.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.42, now + offset + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
      src.connect(f);
      f.connect(g);
      g.connect(this.ambienceBus);
      src.start(now + offset, Math.random() * 0.5, 0.32);
    });
  }

  playSlowMoPulse(): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.45);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  playPainReaction(heavy = false, volumeScale = 0.6, pan = 0, voicePitch = 1.0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const base = (heavy ? 175 + Math.random() * 35 : 210 + Math.random() * 40) * voicePitch;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.58, now + 0.17);
    filter.type = 'bandpass';
    filter.frequency.value = (620 + Math.random() * 140) * Math.sqrt(voicePitch);
    filter.Q.value = 2.6;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 * volumeScale, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(filter);
    filter.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playWaterDrip(): void {
    if (!this.ctx || !this.ambienceBus || this.settings.ambience <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(820 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.06);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.ambienceBus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playSwordClash(pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const pitchVar = 0.92 + Math.random() * 0.16;
    // Layered inharmonic ring partials for steel-on-steel clash
    [1380, 2140, 3290].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = idx === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(f * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(f * pitchVar * 0.84, now + 0.34);
      g.gain.setValueAtTime((idx === 0 ? 0.17 : 0.065) / (idx + 0.5), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g);
      this.connectPanned(g, this.sfxBus!, pan);
      osc.start(now);
      osc.stop(now + 0.38);
    });
    // Metallic scrape burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3600 * pitchVar, now);
    bp.Q.value = 3.2;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp);
    bp.connect(ng);
    this.connectPanned(ng, this.sfxBus, pan);
    src.start(now, Math.random(), 0.16);
  }

  playParryRing(pan = 0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    [1860, 2790, 4120].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.52);
      g.gain.setValueAtTime(0.14 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g);
      this.connectPanned(g, this.sfxBus!, pan);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  playPunchKick(isKick = false, pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const startF = isKick ? 132 : 168;
    osc.frequency.setValueAtTime(startF + Math.random() * 22, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (isKick ? 0.18 : 0.11));
    g.gain.setValueAtTime(isKick ? 0.44 : 0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isKick ? 0.2 : 0.13));
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.22);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = isKick ? 680 : 920;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(isKick ? 0.2 : 0.14, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp);
    lp.connect(ng);
    this.connectPanned(ng, this.sfxBus, pan);
    src.start(now, Math.random(), 0.11);
  }

  playShieldBash(pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    g.gain.setValueAtTime(0.46, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.26);
    this.playBlock(true, 0.85, pan);
  }

  playDisarmClatter(pan = 0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    [0, 0.13, 0.24].forEach((offset, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      const f = (1280 + i * 240) * (0.92 + Math.random() * 0.16);
      osc.frequency.setValueAtTime(f, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + offset + 0.11);
      g.gain.setValueAtTime(0.08 * (1 - i * 0.24), now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(g);
      this.connectPanned(g, this.sfxBus!, pan);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  playBossRoar(pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.85);
    osc2.frequency.setValueAtTime(56, now);
    osc2.frequency.exponentialRampToValueAtTime(34, now + 0.85);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.linearRampToValueAtTime(580, now + 0.2);
    bp.frequency.exponentialRampToValueAtTime(190, now + 0.9);
    bp.Q.value = 1.9;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
    osc.connect(bp);
    osc2.connect(bp);
    bp.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.0);
    osc2.stop(now + 1.0);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 480;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.18, now + 0.12);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(lp);
    lp.connect(ng);
    this.connectPanned(ng, this.sfxBus, pan);
    src.start(now, Math.random(), 0.95);
  }

  playHeavyFootstep(pan = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(86, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    g.gain.setValueAtTime(0.34, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playGrabImpact(pan = 0): void {
    this.playPunchKick(true, pan);
    this.playArmorClink(pan);
  }

  playArmorClink(pan = 0): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const f = 1480 + Math.random() * 520;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.08);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    this.connectPanned(g, this.sfxBus, pan);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBowDraw(): void {
    if (!this.ctx || !this.sfxBus || this.settings.sfx <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.linearRampToValueAtTime(142, now + 0.24);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playCrowdWhistle(): void {
    if (!this.ctx || !this.ambienceBus || this.settings.ambience <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 1650 + Math.random() * 480;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 1.28, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.42);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(this.ambienceBus);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  playCrowdApplause(): void {
    if (!this.ctx || !this.ambienceBus || !this.noiseBuffer || this.settings.ambience <= 0.01) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const off = i * 0.09 + Math.random() * 0.04;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + Math.random() * 700;
      bp.Q.value = 1.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.11, now + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.ambienceBus);
      src.start(now + off, Math.random(), 0.12);
    }
  }

  playSilenceDuck(durationSec = 1.6): void {
    if (!this.ctx || !this.ambienceBus || !this.musicBus) return;
    const now = this.ctx.currentTime;
    this.ambienceBus.gain.setTargetAtTime(0.02, now, 0.12);
    this.musicBus.gain.setTargetAtTime(0.02, now, 0.12);
    window.setTimeout(() => {
      this.applyVolumes();
    }, Math.round(durationSec * 1000));
  }

  playChainClink(): void {
    this.playBlock(false, 0.55, 0);
  }

  playDodge(): void {
    this.playSwing(0.28, 0);
  }

  speak(text: string, lang: Language): void {
    if (this.settings.voice <= 0.05) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.volume = Math.min(1, this.settings.voice);
      utter.rate = 0.88;
      utter.pitch = 0.72;
      utter.lang = lang === 'ru' ? 'ru-RU' : lang === 'tg' ? 'ru-RU' : 'en-US';
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors
    }
  }

  stopSpeech(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopSpeech();
    if (this.ambienceNode) {
      try {
        this.ambienceNode.stop();
      } catch {
        // ignore
      }
      this.ambienceNode = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported vibration API
  }
}
