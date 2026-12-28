import { PlaybackMode, SeasonType } from '../types/archive';

/**
 * Unified Vinyl & Soundscape Engine for 《深夜书店 · Vae Nook》
 * 1) 'simulated' (默认 · 黑胶原声): Full song-duration synced lyric timeline paired seamlessly with
 *    real track audio + optional Web Audio rain & midnight ambient chords.
 * 2) 'local' (本地无损): User-mounted local MP3/FLAC/WAV file with real Web Audio FFT spectrum.
 */
class MidnightSoundEngine {
  private ctx: AudioContext | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private lofiGain: GainNode | null = null;
  private lofiTimer: number | null = null;
  private chimeTimer: number | null = null;
  private chordIndex = 0;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  private activeMode: PlaybackMode = 'simulated';
  private activeUrl: string | null = null;
  private isPlaying = false;
  private rainEnabled = false;
  private lofiEnabled = false;
  private seasonAmbientEnabled = false;
  private activeSeason: SeasonType = 'autumn';
  private onEndedCallback: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAudioEl(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.addEventListener('ended', () => {
        if (this.activeMode === 'local') {
          this.onEndedCallback?.();
        }
      });
    }
    return this.audioEl;
  }

  setOnEnded(cb: (() => void) | null) {
    this.onEndedCallback = cb;
  }

  private bindAnalyserForLocal(el: HTMLAudioElement) {
    const ctx = this.ensureContext();
    if (!ctx || this.mediaSource) return;
    try {
      this.mediaSource = ctx.createMediaElementSource(el);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.mediaSource.connect(this.analyser);
      this.analyser.connect(ctx.destination);
    } catch {
      // Ignore if already connected or CORS-restricted
    }
  }

  private setupRainNode(ctx: AudioContext) {
    if (this.rainGain) return;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.55;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    this.rainFilter = filter;
    this.rainGain = gain;
  }

  setRainEnabled(enabled: boolean) {
    this.rainEnabled = enabled;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.setupRainNode(ctx);
    if (!this.rainGain) return;
    const now = ctx.currentTime;
    if (this.rainFilter) {
      this.rainFilter.frequency.setTargetAtTime(950, now, 0.25);
      this.rainFilter.Q.setTargetAtTime(0.55, now, 0.25);
    }
    this.rainGain.gain.cancelScheduledValues(now);
    this.rainGain.gain.setTargetAtTime(enabled ? 0.22 : 0.0001, now, 0.35);
  }

  private playSeasonalAccent() {
    if (!this.seasonAmbientEnabled) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (this.activeSeason === 'spring') {
      // Delicate glass wind-chime pentatonic shimmer!
      const chimeNotes = [1046.5, 1174.66, 1318.51, 1567.98, 1975.53];
      const f = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
    } else if (this.activeSeason === 'summer') {
      // Soft evening meadow cricket pulse
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3400, now);
      gain.gain.setValueAtTime(0.0001, now);
      for (let i = 0; i < 3; i++) {
        gain.gain.linearRampToValueAtTime(0.007, now + i * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.11);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    } else if (this.activeSeason === 'winter') {
      // Subtle cozy wooden hearth ember crackle pop
      const len = Math.floor(ctx.sampleRate * 0.06);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400 + Math.random() * 1200;
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }
  }

  /** One-click Season-Adaptive Healing Soundscape (Breeze/Chimes/Rain/Hearth + Soft Rhodes Chords!) */
  setSeasonAmbient(enabled: boolean, season: SeasonType) {
    this.seasonAmbientEnabled = enabled;
    this.activeSeason = season;

    if (!enabled) {
      if (this.chimeTimer !== null) {
        window.clearInterval(this.chimeTimer);
        this.chimeTimer = null;
      }
      this.setRainEnabled(false);
      this.setLofiEnabled(false);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.setupRainNode(ctx);
    const now = ctx.currentTime;

    if (this.rainFilter && this.rainGain) {
      const freq =
        season === 'autumn' ? 980 : season === 'winter' ? 420 : season === 'spring' ? 620 : 780;
      const q = season === 'autumn' ? 0.55 : 0.9;
      const vol = season === 'autumn' ? 0.22 : season === 'winter' ? 0.14 : 0.10;
      this.rainFilter.frequency.setTargetAtTime(freq, now, 0.35);
      this.rainFilter.Q.setTargetAtTime(q, now, 0.35);
      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setTargetAtTime(vol, now, 0.35);
    }

    this.rainEnabled = season === 'autumn';
    this.lofiEnabled = true;
    this.startLofiLoop();
    this.playWarmChord();

    if (this.chimeTimer === null) {
      this.chimeTimer = window.setInterval(() => {
        this.playSeasonalAccent();
      }, 2600);
    }
  }

  private playWarmChord() {
    if (!this.lofiEnabled) return;
    if (!this.isPlaying && !this.seasonAmbientEnabled) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (!this.lofiGain) {
      this.lofiGain = ctx.createGain();
      this.lofiGain.gain.value = 0.08;
      this.lofiGain.connect(ctx.destination);
    }

    const progressions = [
      [261.63, 329.63, 392.0, 493.88, 587.33],
      [220.0, 261.63, 329.63, 392.0, 493.88],
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 392.0, 440.0],
    ];
    const notes = progressions[this.chordIndex % progressions.length];
    this.chordIndex++;

    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      const delay = idx * 0.065;
      osc.frequency.setValueAtTime(freq, now + delay);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, now);
      env.gain.setValueAtTime(0.0001, now + delay);
      env.gain.linearRampToValueAtTime(0.20 / notes.length, now + delay + 0.14);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
      osc.connect(filter);
      filter.connect(env);
      env.connect(this.lofiGain!);
      osc.start(now + delay);
      osc.stop(now + 3.7);
    });
  }

  setLofiEnabled(enabled: boolean) {
    this.lofiEnabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.startLofiLoop();
    } else {
      this.stopLofiLoop();
    }
  }

  private startLofiLoop() {
    if (this.lofiTimer !== null) return;
    if (this.lofiEnabled && this.isPlaying) {
      this.playWarmChord();
    }
    this.lofiTimer = window.setInterval(() => {
      this.playWarmChord();
    }, 3500);
  }

  private stopLofiLoop() {
    if (this.lofiTimer !== null) {
      window.clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
  }

  loadSource(mode: PlaybackMode, url: string | null, startAt = 0, autoPlay = true) {
    this.activeMode = mode;
    this.activeUrl = url;
    this.isPlaying = autoPlay;

    const el = this.ensureAudioEl();
    if (autoPlay && this.lofiEnabled) {
      this.ensureContext();
      this.startLofiLoop();
    }

    if (!url) {
      el.pause();
      el.removeAttribute('src');
      return;
    }

    if (mode === 'local') {
      this.bindAnalyserForLocal(el);
    }

    if (el.src !== url) {
      el.src = url;
    }
    try {
      el.currentTime = mode === 'local' ? startAt : 0;
    } catch {
      // Wait for loadedmetadata if needed
    }
    if (autoPlay) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }

  setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (this.audioEl && this.activeUrl) {
      if (playing) {
        if (this.activeMode === 'local' || !this.audioEl.ended) {
          this.audioEl.play().catch(() => {});
        }
      } else {
        this.audioEl.pause();
      }
    }
    if (playing && this.lofiEnabled) {
      this.ensureContext();
      this.startLofiLoop();
    }
  }

  seek(seconds: number) {
    if (this.activeMode === 'local' && this.audioEl && this.activeUrl) {
      if (Number.isFinite(seconds)) {
        const maxDur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : seconds;
        this.audioEl.currentTime = Math.max(0, Math.min(seconds, maxDur));
      }
    }
  }

  getAudioTime(): { currentTime: number; duration: number } | null {
    if (this.activeMode !== 'local' || !this.audioEl || !this.activeUrl) return null;
    return {
      currentTime: this.audioEl.currentTime || 0,
      duration: Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 240,
    };
  }

  playCdClickSfx() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playCoffeeSteamSfx() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.12;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playGromitSfx(kind: 'pet' | 'treat' | 'play' | 'sing') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const note = (freqStart: number, freqEnd: number, delay: number, dur: number, type: OscillatorType, vol: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + dur);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    if (kind === 'pet') {
      // Happy puppy yip + warm bell chime
      note(520, 740, 0.0, 0.11, 'sine', 0.08);
      note(660, 880, 0.11, 0.14, 'triangle', 0.075);
    } else if (kind === 'treat') {
      // Cute triple biscuit crunch-chime
      note(380, 560, 0.0, 0.07, 'triangle', 0.08);
      note(440, 640, 0.09, 0.07, 'triangle', 0.08);
      note(587, 880, 0.18, 0.14, 'sine', 0.075);
    } else if (kind === 'play') {
      // Playful bouncy boing arpeggio
      note(340, 680, 0.0, 0.13, 'sine', 0.085);
      note(523.25, 784, 0.14, 0.14, 'triangle', 0.075);
      note(784, 1046.5, 0.27, 0.16, 'sine', 0.065);
    } else {
      // Warm music-box triad for 《有何不可》
      note(523.25, 523.25, 0.0, 0.26, 'sine', 0.065);
      note(659.25, 659.25, 0.09, 0.28, 'sine', 0.065);
      note(783.99, 783.99, 0.18, 0.34, 'triangle', 0.065);
    }
  }

  getSpectrumBars(elapsedTime: number, playing: boolean): number[] {
    if (!playing) return [0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08];
    if (this.activeMode === 'local' && this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      return Array.from({ length: 8 }, (_, i) => Math.max(0.08, Math.min(1, this.freqData![i * 2] / 255)));
    }
    return Array.from({ length: 8 }, (_, i) => {
      const wave =
        0.38 +
        0.28 * Math.sin(elapsedTime * (2.6 + i * 0.45) + i * 1.1) +
        0.2 * Math.cos(elapsedTime * (4.1 - i * 0.25) + i * 0.7);
      return Math.max(0.12, Math.min(0.95, wave));
    });
  }
}

export const soundEngine = new MidnightSoundEngine();
