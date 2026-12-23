/**
 * Sintetizador Chiptune 16-bit en Web Audio API puro (0 KB de MP3, carga instantanea offline).
 * Incluye ondas pulse 25%/12.5% reales (PeriodicWave), filtros calidos lowpass anti-fatiga,
 * envolventes ADSR, pausa atenuada estilo Nintendo, proteccion visibilitychange/pagehide/interrupted
 * para iOS Safari y Android Chrome, y limitador maestro anti-clipping.
 */

export type MusicTrack = 'none' | 'menu' | 'run' | 'gameover';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// =========================================================================
// TEMA MENU: 8 compases (64 corcheas, forma A-B) en Sol Mayor (registro calido G4-G5)
// Con pickup suave en el paso 63 para loop sin costuras
// =========================================================================
const MENU_LEAD = [
  // Seccion A (compases 1-4)
  67, 0, 71, 74, 0, 71, 67, 0,
  69, 0, 72, 76, 0, 74, 71, 0,
  67, 71, 74, 79, 0, 76, 74, 71,
  69, 0, 71, 69, 67, 0, 71, 74,
  // Seccion B (compases 5-8 — elevacion melodica luminosa + pickup al compas 1)
  76, 0, 74, 71, 0, 74, 79, 0,
  76, 0, 72, 69, 0, 72, 74, 0,
  71, 74, 79, 76, 0, 74, 71, 67,
  69, 0, 71, 74, 67, 0, 0, 62,
];

const MENU_BASS = [
  // G - D - Am - D - Em - C - D - G (registro calido C2-D3 sin chocar con el arp)
  43, 0, 50, 0, 43, 0, 50, 0,
  45, 0, 52, 0, 50, 0, 45, 0,
  40, 0, 47, 0, 48, 0, 43, 0,
  50, 0, 45, 0, 43, 0, 50, 0,
  // Seccion B: C - G - Am - D - Em - C - D7 - G
  48, 0, 43, 0, 43, 0, 50, 0,
  45, 0, 52, 0, 50, 0, 45, 0,
  40, 0, 47, 0, 48, 0, 52, 0,
  50, 0, 45, 50, 43, 0, 50, 47,
];

const MENU_ARP = [
  55, 59, 62, 59, 55, 59, 62, 59,
  57, 60, 64, 60, 54, 57, 62, 57,
  52, 55, 59, 55, 48, 52, 55, 52,
  54, 57, 62, 57, 55, 59, 62, 59,
  60, 64, 67, 64, 55, 59, 62, 59,
  57, 60, 64, 60, 54, 57, 62, 57,
  52, 55, 59, 55, 48, 52, 55, 52,
  54, 57, 60, 62, 55, 59, 62, 59,
];

// =========================================================================
// TEMA CARRERA: 8 compases (128 semicorcheas, forma A-B) energetico estilo Subway Surfers
// Registro medio-calido (E4-E5) + arpegio de acordes + bateria arcade
// =========================================================================
const RUN_LEAD = [
  // Seccion A (compases 1-4)
  64, 0, 67, 0, 72, 0, 71, 0, 67, 0, 69, 0, 67, 0, 0, 0,
  65, 0, 69, 0, 72, 0, 69, 0, 67, 0, 71, 0, 74, 0, 71, 0,
  72, 0, 76, 0, 74, 0, 69, 0, 67, 0, 72, 0, 71, 0, 67, 0,
  65, 0, 69, 0, 71, 0, 74, 0, 72, 0, 0, 72, 76, 0, 0, 0,
  // Seccion B (compases 5-8 — estribillo con energia!)
  76, 0, 74, 0, 72, 0, 69, 0, 72, 0, 74, 0, 76, 0, 0, 0,
  74, 0, 71, 0, 67, 0, 71, 0, 74, 0, 72, 0, 71, 0, 67, 0,
  69, 0, 72, 0, 76, 0, 74, 0, 72, 0, 69, 0, 67, 0, 72, 0,
  71, 0, 74, 0, 76, 0, 74, 0, 72, 0, 0, 67, 71, 0, 67, 0,
];

const RUN_BASS = [
  // C - Em - F - G - Am - Em - F - G/C (registro solido C2-G3)
  36, 0, 48, 0, 36, 0, 48, 0, 40, 0, 52, 0, 40, 0, 43, 0,
  41, 0, 53, 0, 41, 0, 53, 0, 43, 0, 55, 0, 43, 0, 47, 0,
  45, 0, 57, 0, 45, 0, 52, 0, 40, 0, 52, 0, 43, 0, 50, 0,
  41, 0, 53, 0, 43, 0, 55, 0, 36, 0, 48, 36, 43, 0, 48, 0,
  // Seccion B: F - G - Em - Am - Dm - G - C - G
  41, 0, 53, 0, 41, 0, 53, 0, 43, 0, 55, 0, 43, 0, 55, 0,
  40, 0, 52, 0, 40, 0, 52, 0, 45, 0, 57, 0, 45, 0, 52, 0,
  38, 0, 50, 0, 38, 0, 50, 0, 43, 0, 55, 0, 43, 0, 50, 0,
  43, 0, 55, 0, 43, 0, 55, 0, 36, 0, 48, 0, 43, 0, 47, 0,
];

const RUN_ARP = [
  60, 64, 67, 64, 60, 64, 67, 64, 59, 64, 67, 64, 59, 64, 67, 64,
  60, 65, 69, 65, 60, 65, 69, 65, 59, 62, 67, 62, 59, 62, 67, 62,
  57, 60, 64, 60, 57, 60, 64, 60, 59, 64, 67, 64, 59, 62, 67, 62,
  60, 65, 69, 65, 59, 62, 67, 62, 60, 64, 67, 72, 60, 64, 67, 64,
  60, 65, 69, 65, 60, 65, 69, 65, 59, 62, 67, 62, 59, 62, 67, 62,
  59, 64, 67, 64, 59, 64, 67, 64, 57, 60, 64, 60, 57, 60, 64, 60,
  57, 62, 65, 62, 57, 62, 65, 62, 59, 62, 67, 62, 59, 62, 67, 62,
  59, 62, 67, 62, 59, 62, 67, 62, 60, 64, 67, 64, 59, 62, 67, 62,
];

const RUN_DRUMS = [
  'K', '.', 'H', '.', 'S', '.', 'H', 'K', 'K', '.', 'H', '.', 'S', '.', 'H', '.',
  'K', '.', 'H', '.', 'S', '.', 'H', '.', 'K', 'K', 'H', '.', 'S', '.', 'H', 'S',
];

// Escala pentatonica calida para combos de huellitas (G4..C6, nunca estridente)
const COIN_PENTATONIC = [67, 69, 71, 74, 76, 79, 81, 83, 84];

interface ToneOptions {
  wave: OscillatorType | 'pulse25' | 'pulse12' | 'warmBass';
  freq: number;
  startTime: number;
  duration: number;
  peakGain: number;
  slideToFreq?: number;
  attack?: number;
  sustainRatio?: number;
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private trackLoopGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pulse25Wave: PeriodicWave | null = null;
  private pulse12Wave: PeriodicWave | null = null;
  private warmBassWave: PeriodicWave | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private silentPrimed = false;
  private backgroundPaused = false;
  private gamePaused = false;
  private lifecycleBound = false;

  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;
  private runSpeedFactor = 1;
  private lastCoinTime = -1;

  constructor() {
    this.bindLifecycle();
  }

  private restoreMasterGain(): void {
    if (!this.ctx || !this.masterGain || this.backgroundPaused) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.85, now, 0.025);
  }

  private bindLifecycle(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    const handleHide = () => {
      this.backgroundPaused = true;
      this.stopScheduler();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.015);
        void this.ctx.suspend().catch(() => {});
      }
    };

    const handleShow = () => {
      this.backgroundPaused = false;
      if (!this.ctx || !this.masterGain) return;
      void this.ctx
        .resume()
        .then(() => {
          if (!this.ctx || !this.masterGain || this.backgroundPaused) return;
          this.restoreMasterGain();
          this.nextNoteTime = this.ctx.currentTime + 0.06;
          if (this.musicEnabled && this.currentTrack !== 'none' && this.currentTrack !== 'gameover') {
            this.startScheduler();
          }
        })
        .catch(() => {});
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) handleHide();
      else handleShow();
    });
    window.addEventListener('pagehide', handleHide);
    window.addEventListener('pageshow', handleShow);
  }

  private createPulseWave(ctx: AudioContext, duty: number): PeriodicWave {
    const harmonics = 16;
    const real = new Float32Array(harmonics + 1);
    const imag = new Float32Array(harmonics + 1);
    for (let n = 1; n <= harmonics; n++) {
      imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    }
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  /** Bajo 16-bit calido con armonicos 2/3/4 presentes para que suene rico incluso en parlantes de celular. */
  private createWarmBassWave(ctx: AudioContext): PeriodicWave {
    const real = new Float32Array(5);
    const imag = new Float32Array([0, 1.0, 0.5, 0.28, 0.12]);
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 10;
    compressor.ratio.value = 10;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.14;

    const master = ctx.createGain();
    master.gain.value = 0.85;

    const musicGain = ctx.createGain();
    musicGain.gain.value = this.musicEnabled ? this.targetMusicGain() : 0;

    const trackLoopGain = ctx.createGain();
    trackLoopGain.gain.value = 1;

    // Filtro calido 16-bit (tambien usado para el efecto "pausa atenuada" estilo Nintendo)
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = this.gamePaused ? 720 : 3200;
    musicFilter.Q.value = 0.7;

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = this.sfxEnabled ? 0.62 : 0;

    const sfxFilter = ctx.createBiquadFilter();
    sfxFilter.type = 'lowpass';
    sfxFilter.frequency.value = 5000;
    sfxFilter.Q.value = 0.6;

    trackLoopGain.connect(musicGain);
    musicGain.connect(musicFilter);
    musicFilter.connect(compressor);

    sfxGain.connect(sfxFilter);
    sfxFilter.connect(compressor);

    compressor.connect(master);
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.musicGain = musicGain;
    this.trackLoopGain = trackLoopGain;
    this.musicFilter = musicFilter;
    this.sfxGain = sfxGain;
    this.noiseBuffer = this.createNoiseBuffer(ctx);
    this.pulse25Wave = this.createPulseWave(ctx, 0.25);
    this.pulse12Wave = this.createPulseWave(ctx, 0.125);
    this.warmBassWave = this.createWarmBassWave(ctx);

    ctx.onstatechange = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'running' && !this.backgroundPaused) {
        this.restoreMasterGain();
        this.nextNoteTime = this.ctx.currentTime + 0.06;
        if (this.musicEnabled && this.currentTrack !== 'none' && this.currentTrack !== 'gameover') {
          this.startScheduler();
        }
      }
    };
  }

  private targetMusicGain(): number {
    if (!this.musicEnabled) return 0;
    return this.gamePaused ? 0.14 : 0.36;
  }

  /**
   * Desbloquea AudioContext de forma segura tras gesto del usuario (iOS Safari suspended/interrupted + Android).
   */
  unlock(): void {
    this.ensureContext();
    if (!this.ctx) return;

    // Buffer silencioso sincronico dentro del gesto del usuario para despertar hardware de audio en iOS Safari
    if (!this.silentPrimed) {
      this.silentPrimed = true;
      const silent = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.onended = () => src.disconnect();
      try {
        src.start(0);
      } catch {
        this.silentPrimed = false;
      }
    }

    if (this.ctx.state !== 'running') {
      void this.ctx
        .resume()
        .then(() => {
          if (!this.ctx || this.ctx.state !== 'running' || this.backgroundPaused) return;
          this.restoreMasterGain();
          this.nextNoteTime = this.ctx.currentTime + 0.06;
          if (this.musicEnabled && this.currentTrack !== 'none' && this.currentTrack !== 'gameover') {
            this.startScheduler();
          }
        })
        .catch(() => {});
    } else if (!this.backgroundPaused) {
      this.restoreMasterGain();
    }
  }

  setSettings(musicEnabled: boolean, sfxEnabled: boolean): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    if (this.ctx && this.musicGain && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.targetMusicGain(), now, 0.025);
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.62 : 0, now, 0.015);
    }
    if (!musicEnabled) {
      this.stopScheduler();
    } else if (
      this.ctx?.state === 'running' &&
      !this.backgroundPaused &&
      this.currentTrack !== 'none' &&
      this.currentTrack !== 'gameover'
    ) {
      this.startScheduler();
    }
  }

  /** Atenua y filtra suavemente la musica al pausar (efecto consola 16-bit). */
  setPaused(paused: boolean): void {
    this.gamePaused = paused;
    if (!this.ctx || !this.musicGain || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(this.targetMusicGain(), now, 0.05);
    this.musicFilter.frequency.cancelScheduledValues(now);
    this.musicFilter.frequency.setTargetAtTime(paused ? 720 : 3200, now, 0.06);
  }

  setTrack(track: MusicTrack, forceRestart = false): void {
    if (!forceRestart && this.currentTrack === track && this.timerId !== null) return;

    // Cortar limpiamente las notas ya programadas del loop anterior sin sangrado
    this.stopScheduler();
    if (this.ctx && this.trackLoopGain && this.musicGain) {
      const now = this.ctx.currentTime;
      const oldLoopGain = this.trackLoopGain;
      oldLoopGain.gain.cancelScheduledValues(now);
      oldLoopGain.gain.setTargetAtTime(0.0001, now, 0.01);
      window.setTimeout(() => {
        try {
          oldLoopGain.disconnect();
        } catch {}
      }, 90);

      const fresh = this.ctx.createGain();
      fresh.gain.value = 1;
      fresh.connect(this.musicGain);
      this.trackLoopGain = fresh;
    }

    this.currentTrack = track;
    this.stepIndex = 0;

    if (track === 'gameover') {
      this.setPaused(false);
      this.playGameOverJingle();
      return;
    }

    if (track !== 'none' && this.ctx?.state === 'running' && !this.backgroundPaused && this.musicEnabled) {
      this.startScheduler();
    }
  }

  setRunSpeedFactor(factor: number): void {
    this.runSpeedFactor = Math.max(1, Math.min(1.24, factor));
  }

  private startScheduler(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.timerId !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.timerId = window.setInterval(() => this.scheduleSteps(), 25);
  }

  private stopScheduler(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleSteps(): void {
    if (
      !this.ctx ||
      !this.trackLoopGain ||
      !this.musicEnabled ||
      this.backgroundPaused ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    // Guardia anti-drift: nunca disparar rafaga acumulada al volver de segundo plano
    if (this.nextNoteTime < this.ctx.currentTime - 0.1) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }

    const lookAhead = 0.11;
    let scheduled = 0;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead && scheduled < 8) {
      scheduled++;
      if (this.currentTrack === 'menu') {
        const stepDur = 60 / 118 / 2;
        this.playMenuStep(this.stepIndex % MENU_LEAD.length, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex++;
      } else if (this.currentTrack === 'run') {
        const bpm = 134 * this.runSpeedFactor;
        const stepDur = 60 / bpm / 4;
        this.playRunStep(this.stepIndex % RUN_LEAD.length, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex++;
      } else {
        break;
      }
    }
  }

  private scheduleTone(dest: AudioNode, opts: ToneOptions): void {
    if (!this.ctx) return;
    const t0 = Math.max(this.ctx.currentTime, opts.startTime);
    const dur = Math.max(0.02, opts.duration);
    const attack = Math.min(opts.attack ?? 0.008, dur * 0.3);
    const sustain = Math.max(0.15, Math.min(0.95, opts.sustainRatio ?? 0.65));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (opts.wave === 'pulse25' && this.pulse25Wave) {
      osc.setPeriodicWave(this.pulse25Wave);
    } else if (opts.wave === 'pulse12' && this.pulse12Wave) {
      osc.setPeriodicWave(this.pulse12Wave);
    } else if (opts.wave === 'warmBass' && this.warmBassWave) {
      osc.setPeriodicWave(this.warmBassWave);
    } else {
      osc.type =
        opts.wave === 'pulse25' || opts.wave === 'pulse12'
          ? 'square'
          : opts.wave === 'warmBass'
            ? 'triangle'
            : opts.wave;
    }

    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.slideToFreq), t0 + dur);
    }

    // Envolvente ADSR limpia sin clics
    const decayEnd = t0 + Math.min(dur * 0.45, attack + 0.055);
    const releaseStart = Math.max(decayEnd, t0 + dur * 0.78);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(opts.peakGain, t0 + attack);
    gain.gain.linearRampToValueAtTime(opts.peakGain * sustain, decayEnd);
    gain.gain.setValueAtTime(opts.peakGain * sustain, releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(t0);
    osc.stop(t0 + dur + 0.015);
  }

  private scheduleNoise(
    dest: AudioNode,
    startTime: number,
    duration: number,
    peakGain: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    filterEndFreq?: number,
    q = 1.0,
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const t0 = Math.max(this.ctx.currentTime, startTime);
    const dur = Math.max(0.018, duration);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (filterEndFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterEndFreq), t0 + dur);
    }

    // Rampa de 2.5ms para cero clics de arranque
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(t0);
    src.stop(t0 + dur + 0.012);
  }

  private playMenuStep(step: number, time: number, dur: number): void {
    if (!this.trackLoopGain) return;
    const lead = MENU_LEAD[step];
    const nextLead = MENU_LEAD[(step + 1) % MENU_LEAD.length];
    const bass = MENU_BASS[step];
    const arp = MENU_ARP[step];

    if (lead > 0) {
      const gate = nextLead === 0 ? dur * 1.45 : dur * 0.85;
      this.scheduleTone(this.trackLoopGain, {
        wave: 'pulse25',
        freq: midiToFreq(lead),
        startTime: time,
        duration: gate,
        peakGain: 0.14,
        sustainRatio: 0.72,
      });
    }
    if (bass > 0) {
      this.scheduleTone(this.trackLoopGain, {
        wave: 'warmBass',
        freq: midiToFreq(bass),
        startTime: time,
        duration: dur * 1.3,
        peakGain: 0.24,
        sustainRatio: 0.78,
      });
    }
    if (arp > 0) {
      this.scheduleTone(this.trackLoopGain, {
        wave: 'pulse12',
        freq: midiToFreq(arp),
        startTime: time,
        duration: dur * 0.65,
        peakGain: 0.095,
        sustainRatio: 0.45,
      });
    }
    // Shaker suave veraniego en tiempos pares
    if (step % 2 === 1) {
      this.scheduleNoise(this.trackLoopGain, time, 0.025, 0.035, 'highpass', 7200);
    }
  }

  private playRunStep(step: number, time: number, dur: number): void {
    if (!this.trackLoopGain) return;
    const lead = RUN_LEAD[step];
    const nextLead = RUN_LEAD[(step + 1) % RUN_LEAD.length];
    const bass = RUN_BASS[step];
    const arp = RUN_ARP[step];
    const drum = RUN_DRUMS[step % RUN_DRUMS.length];

    if (lead > 0) {
      // Gate monofonico limpio: solo alarga si el siguiente paso es silencio
      const gate = nextLead === 0 ? dur * 1.65 : dur * 0.86;
      this.scheduleTone(this.trackLoopGain, {
        wave: 'pulse25',
        freq: midiToFreq(lead),
        startTime: time,
        duration: gate,
        peakGain: 0.15,
        sustainRatio: 0.72,
      });
    }
    if (bass > 0) {
      this.scheduleTone(this.trackLoopGain, {
        wave: 'warmBass',
        freq: midiToFreq(bass),
        startTime: time,
        duration: dur * 1.35,
        peakGain: 0.27,
        sustainRatio: 0.8,
      });
    }
    if (arp > 0) {
      this.scheduleTone(this.trackLoopGain, {
        wave: 'pulse12',
        freq: midiToFreq(arp),
        startTime: time,
        duration: dur * 0.72,
        peakGain: 0.072,
        sustainRatio: 0.42,
      });
    }

    if (drum === 'K') {
      this.scheduleTone(this.trackLoopGain, {
        wave: 'sine',
        freq: 150,
        slideToFreq: 44,
        startTime: time,
        duration: 0.09,
        peakGain: 0.34,
        attack: 0.003,
        sustainRatio: 0.35,
      });
    } else if (drum === 'S') {
      this.scheduleNoise(this.trackLoopGain, time, 0.075, 0.16, 'bandpass', 2200, undefined, 0.9);
      this.scheduleTone(this.trackLoopGain, {
        wave: 'triangle',
        freq: 210,
        slideToFreq: 110,
        startTime: time,
        duration: 0.05,
        peakGain: 0.11,
        attack: 0.003,
      });
    } else if (drum === 'H') {
      this.scheduleNoise(this.trackLoopGain, time, 0.028, 0.075, 'highpass', 7000);
    }
  }

  // ===================== SFX TACTILES Y EXPRESIVOS =====================

  private canSfx(): boolean {
    if (!this.sfxEnabled || this.backgroundPaused) return false;
    return Boolean(this.ctx && this.sfxGain && this.ctx.state === 'running');
  }

  playClick(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleTone(this.sfxGain, {
      wave: 'pulse25',
      freq: 660,
      slideToFreq: 880,
      startTime: now,
      duration: 0.042,
      peakGain: 0.15,
      attack: 0.003,
    });
  }

  playCountdownTick(step: number): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const isGo = step <= 0;
    this.scheduleTone(this.sfxGain, {
      wave: 'pulse25',
      freq: isGo ? 880 : 523,
      startTime: now,
      duration: isGo ? 0.18 : 0.085,
      peakGain: 0.2,
      sustainRatio: 0.7,
    });
  }

  playSwipe(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleTone(this.sfxGain, {
      wave: 'triangle',
      freq: 310,
      slideToFreq: 590,
      startTime: now,
      duration: 0.072,
      peakGain: 0.2,
      attack: 0.004,
    });
    this.scheduleNoise(this.sfxGain, now, 0.045, 0.07, 'bandpass', 2600, 4200, 1.1);
  }

  playJump(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleTone(this.sfxGain, {
      wave: 'pulse25',
      freq: 260,
      slideToFreq: 640,
      startTime: now,
      duration: 0.13,
      peakGain: 0.18,
      attack: 0.004,
    });
  }

  playRoll(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleTone(this.sfxGain, {
      wave: 'triangle',
      freq: 390,
      slideToFreq: 155,
      startTime: now,
      duration: 0.11,
      peakGain: 0.2,
      attack: 0.004,
    });
    this.scheduleNoise(this.sfxGain, now, 0.075, 0.08, 'lowpass', 1800, 500);
  }

  playLand(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleTone(this.sfxGain, {
      wave: 'sine',
      freq: 130,
      slideToFreq: 52,
      startTime: now,
      duration: 0.06,
      peakGain: 0.19,
      attack: 0.003,
    });
  }

  playCoin(chainIndex = 0): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Cooldown 45ms para evitar apilamiento de fase cuando el iman atrae varias monedas juntas
    if (now - this.lastCoinTime < 0.045) return;
    this.lastCoinTime = now;

    const note = COIN_PENTATONIC[Math.min(chainIndex, COIN_PENTATONIC.length - 1)];
    this.scheduleTone(this.sfxGain, {
      wave: 'pulse25',
      freq: midiToFreq(note),
      startTime: now,
      duration: 0.06,
      peakGain: 0.16,
      attack: 0.003,
    });
    this.scheduleTone(this.sfxGain, {
      wave: 'triangle',
      freq: midiToFreq(note + 5),
      startTime: now + 0.045,
      duration: 0.085,
      peakGain: 0.18,
      attack: 0.003,
    });
  }

  /** Ladrido retro de cachorrito moldeado con filtro bandpass resonante (suave y expresivo). */
  playBark(excited = false, startAt?: number): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const t0 = Math.max(this.ctx.currentTime, startAt ?? this.ctx.currentTime);

    const triggerYip = (when: number, baseFreq: number, peak: number) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, when);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.42, when + 0.035);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, when + 0.105);

      filter.type = 'bandpass';
      filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(1250, when);
      filter.frequency.exponentialRampToValueAtTime(880, when + 0.105);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(peak, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(when);
      osc.stop(when + 0.125);
    };

    const base = excited ? 430 : 370;
    triggerYip(t0, base, 0.22);
    if (excited) {
      triggerYip(t0 + 0.14, base * 1.08, 0.2);
    }
  }

  playStumble(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleNoise(this.sfxGain, now, 0.13, 0.18, 'lowpass', 1200, 260);
    this.scheduleTone(this.sfxGain, {
      wave: 'triangle',
      freq: 185,
      slideToFreq: 68,
      startTime: now,
      duration: 0.15,
      peakGain: 0.2,
      attack: 0.004,
    });
    this.playBark(false, now + 0.06);
  }

  playSplash(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleNoise(this.sfxGain, now, 0.16, 0.2, 'bandpass', 2400, 800, 1.2);
    this.scheduleTone(this.sfxGain, {
      wave: 'triangle',
      freq: 300,
      slideToFreq: 125,
      startTime: now,
      duration: 0.11,
      peakGain: 0.16,
      attack: 0.004,
    });
    this.playBark(false, now + 0.08);
  }

  playNearMiss(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.scheduleTone(this.sfxGain, {
      wave: 'triangle',
      freq: 784,
      startTime: now,
      duration: 0.06,
      peakGain: 0.18,
      attack: 0.003,
    });
    this.scheduleTone(this.sfxGain, {
      wave: 'pulse25',
      freq: 1046,
      startTime: now + 0.048,
      duration: 0.09,
      peakGain: 0.14,
      attack: 0.003,
    });
  }

  playPowerUp(kind: 'bone' | 'magnet' | 'balloon'): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes =
      kind === 'bone'
        ? [67, 71, 74, 79]
        : kind === 'magnet'
          ? [64, 68, 71, 76, 80]
          : [67, 72, 76, 79, 84];
    notes.forEach((m, idx) => {
      this.scheduleTone(this.sfxGain!, {
        wave: 'pulse25',
        freq: midiToFreq(m),
        startTime: now + idx * 0.046,
        duration: 0.1,
        peakGain: 0.16,
        attack: 0.004,
      });
    });
  }

  playUnlock(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [64, 67, 72, 76, 79].forEach((m, idx) => {
      this.scheduleTone(this.sfxGain!, {
        wave: 'pulse25',
        freq: midiToFreq(m),
        startTime: now + idx * 0.052,
        duration: 0.12,
        peakGain: 0.16,
        attack: 0.004,
      });
    });
  }

  playAchievement(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [67, 72, 76, 79, 76, 84].forEach((m, idx) => {
      const t = now + idx * 0.062;
      const dur = idx === 5 ? 0.26 : 0.095;
      this.scheduleTone(this.sfxGain!, {
        wave: 'pulse25',
        freq: midiToFreq(m),
        startTime: t,
        duration: dur,
        peakGain: 0.16,
        sustainRatio: 0.7,
      });
      this.scheduleTone(this.sfxGain!, {
        wave: 'triangle',
        freq: midiToFreq(m - 12),
        startTime: t,
        duration: dur,
        peakGain: 0.15,
        sustainRatio: 0.7,
      });
    });
  }

  playRankUp(): void {
    if (!this.canSfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [62, 67, 71, 74, 79, 83].forEach((m, idx) => {
      const t = now + idx * 0.062;
      this.scheduleTone(this.sfxGain!, {
        wave: 'pulse25',
        freq: midiToFreq(m),
        startTime: t,
        duration: idx === 5 ? 0.32 : 0.095,
        peakGain: 0.17,
        sustainRatio: 0.72,
      });
    });
  }

  /**
   * Game Over 100% independiente: melodia solo en musicGain (si musicEnabled)
   * y ladrido de Loki programado en Web Audio solo en sfxGain (si sfxEnabled).
   */
  playGameOverJingle(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.backgroundPaused) return;
    const now = this.ctx.currentTime;

    if (this.musicEnabled && this.musicGain) {
      const seq = [
        { m: 72, t: 0, d: 0.13 },
        { m: 69, t: 0.13, d: 0.13 },
        { m: 67, t: 0.26, d: 0.13 },
        { m: 64, t: 0.39, d: 0.2 },
        { m: 67, t: 0.61, d: 0.12 },
        { m: 72, t: 0.73, d: 0.3 },
      ];
      for (const n of seq) {
        this.scheduleTone(this.musicGain, {
          wave: 'triangle',
          freq: midiToFreq(n.m),
          startTime: now + n.t,
          duration: n.d,
          peakGain: 0.26,
          sustainRatio: 0.72,
        });
        this.scheduleTone(this.musicGain, {
          wave: 'pulse25',
          freq: midiToFreq(n.m),
          startTime: now + n.t,
          duration: n.d * 0.85,
          peakGain: 0.12,
          sustainRatio: 0.65,
        });
      }
    }

    if (this.sfxEnabled && this.sfxGain) {
      this.playBark(true, now + 0.2);
    }
  }
}

export const audioManager = new AudioManager();
