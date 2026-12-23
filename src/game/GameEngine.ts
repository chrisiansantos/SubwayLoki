import { GAME_MESSAGES } from '../data/messages';
import { type ActiveMissionState } from '../data/missions';
import { ROAD_LANE_CENTERS } from '../data/spriteAtlas';
import type { EquippedSlots } from '../services/storage';
import type { AssetLoader } from './AssetLoader';
import type { AudioManager } from './AudioManager';
import { GAME_WIDTH, MAGNET_RADIUS, Renderer } from './Renderer';

export type ObstacleKind =
  | 'cone'
  | 'bench'
  | 'puddle'
  | 'barrier'
  | 'trashcan'
  | 'planter'
  | 'bollard';
export type CollectibleKind =
  | 'coin'
  | 'bone'
  | 'magnet'
  | 'balloon'
  | 'cupcake'
  | 'star'
  | 'wings'
  | 'shield';

export interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  lane: number;
  x: number;
  y: number;
  hit: boolean;
  cleared: boolean;
  nearMissed: boolean;
}

export interface CollectibleEntity {
  id: number;
  kind: CollectibleKind;
  lane: number;
  x: number;
  y: number;
  z: number;
  phase: number;
  collected: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  shape?: 'square' | 'heart';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface HudSnapshot {
  score: number;
  distance: number;
  coins: number;
  multiplier: number;
  comboCount: number;
  comboProgress: number;
  alertActive: boolean;
  magnetRatio: number;
  balloonRatio: number;
  wingsRatio: number;
  starRatio: number;
  shieldActive: boolean;
  speedRatio: number;
  paused: boolean;
  resumeCountdown: number;
  showGestureHint: boolean;
  missions: ActiveMissionState[];
}

export interface RunSummary {
  score: number;
  distance: number;
  cleanDistance: number;
  coins: number;
  trophiesEarned: number;
  jumps: number;
  nearMisses: number;
  powerUps: number;
  bones: number;
  maxCombo: number;
  completedMissionIds: string[];
  tagline: string;
}

export interface GameStateSnapshot {
  viewHeight: number;
  time: number;
  animCycle: number;
  roadOffset: number;
  distance: number;
  speedRatio: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  tiltAngle: number;
  squashX: number;
  squashY: number;
  rollTimer: number;
  invulnTimer: number;
  lokiX: number;
  lokiY: number;
  lokiZ: number;
  alertTimer: number;
  catching: boolean;
  magnetTimer: number;
  balloonTimer: number;
  wingsTimer: number;
  starTimer: number;
  shieldActive: boolean;
  shakeTimer: number;
  shakeIntensity: number;
  flashAlpha: number;
  flashColor: string;
  equippedSkinId: string;
  equippedValentinaSlots: EquippedSlots;
  equippedLokiSlots: EquippedSlots;
  obstacles: ObstacleEntity[];
  collectibles: CollectibleEntity[];
  particles: Particle[];
  floatingTexts: FloatingText[];
}

export interface GameEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMissionComplete: (mission: ActiveMissionState) => void;
  onGameOver: (summary: RunSummary) => void;
}

type SwipeDir = 'left' | 'right' | 'jump' | 'roll';

interface BufferedAction {
  type: SwipeDir;
  expiresAt: number;
}

const LANE_XS = ROAD_LANE_CENTERS.map((r) => Math.round(r * GAME_WIDTH));

const BASE_SPEED = 295;
// Tope máximo justo de velocidad (difícil pero siempre posible y esquivable)
const MAX_SPEED = 520;
// Distancia (m) a la que la velocidad y frecuencia alcanzan su tope fijo (no acelera infinito)
const DIFFICULTY_CAP_DISTANCE = 1100;
const GRAVITY = 1520;
const JUMP_VELOCITY = 545;
const WINGS_JUMP_VELOCITY = 675;
const MAGNET_DURATION = 9.0;
const BALLOON_DURATION = 10.0;
const WINGS_DURATION = 9.0;
const STAR_DURATION = 8.0;
const ALERT_DURATION = 7.5;

export class GameEngine {
  private readonly renderer = new Renderer();
  private readonly assets: AssetLoader;
  private readonly audio: AudioManager;
  private readonly callbacks: GameEngineCallbacks;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAcc = 0;

  // Dimension dinamica 1:1 cuadrada segun pantalla del telefono
  private viewHeight = 640;
  private playerY = 464;
  private lokiSafeY = 576;
  private lokiAlertY = 520;

  // Configuracion equipada de la partida
  private equippedSkinId = 'valentina_base';
  private equippedValentinaSlots: EquippedSlots = { head: null, eyes: null, neck: null, extra: null };
  private equippedLokiSlots: EquippedSlots = { head: null, eyes: null, neck: 'loki_bandana_red', extra: null };
  private permanentMultiplier = 1;
  private missions: ActiveMissionState[] = [];
  private completedMissionIds = new Set<string>();
  private showGestureHint = false;
  private gestureHintTimer = 0;

  // Estado del loop
  private running = false;
  private paused = false;
  private resumeCountdown = 0;
  private lastCountdownBeep = 0;
  private catching = false;
  private catchTimer = 0;
  private time = 0;
  private animCycle = 0;
  private hitStopTimer = 0;
  private roadOffset = 0;
  private speed = BASE_SPEED;
  private distance = 0;
  private currentCleanStreak = 0;
  private cleanDistance = 0;
  private score = 0;
  private coins = 0;
  private jumps = 0;
  private nearMisses = 0;
  private powerUps = 0;
  private bones = 0;
  private lastZoneIndex = 0;

  // Combos y multiplicador (x1..x5 con decay tenso + FEVER + bono permanente)
  private comboCharge = 0;
  private comboMultiplier = 1;
  private comboDecayDelay = 0;
  private maxCombo = 1;
  private coinChain = 0;
  private coinChainTimer = 0;

  // Jugadora Valentina
  private lane = 1;
  private prevLane = 1;
  private lastLaneChangeTime = -10;
  private dodgedFromLane = -1;
  private playerX = LANE_XS[1];
  private playerZ = 0;
  private vz = 0;
  private tiltAngle = 0;
  private squashX = 1;
  private squashY = 1;
  private rollTimer = 0;
  private pendingFastFallRoll = false;
  private invulnTimer = 0;
  private dustTimer = 0;
  private bufferedAction: BufferedAction | null = null;

  // Perseguidor Loki
  private lokiX = LANE_XS[1];
  private lokiY = 576;
  private lokiZ = 0;
  private lokiVz = 0;
  private alertTimer = 0;

  // Power-ups y Juice
  private magnetTimer = 0;
  private balloonTimer = 0;
  private wingsTimer = 0;
  private starTimer = 0;
  private shieldActive = false;
  private confettiTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = 'rgba(255, 255, 255, ALPHA)';

  // Entidades y spawner inteligente
  private nextEntityId = 1;
  private obstacles: ObstacleEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextPatternY = -80;
  private patternCount = 0;
  private lastOpenLane = 1;
  private patternsSinceBone = 0;

  // Touch state continuo (L-swipes y double-swipes sin levantar el dedo)
  private activeTouchId: number | null = null;
  private touchStartX = 0;
  private touchStartY = 0;
  private lastSwipeDir: SwipeDir | null = null;
  private lastSwipeAt = 0;

  constructor(assets: AssetLoader, audio: AudioManager, callbacks: GameEngineCallbacks) {
    this.assets = assets;
    this.audio = audio;
    this.callbacks = callbacks;
  }

  attach(
    canvas: HTMLCanvasElement,
    config: {
      equippedSkinId: string;
      equippedValentinaSlots: EquippedSlots;
      equippedLokiSlots: EquippedSlots;
      permanentMultiplier: number;
      missions: ActiveMissionState[];
      isFirstRuns: boolean;
    },
  ): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.equippedSkinId = config.equippedSkinId;
    this.equippedValentinaSlots = { ...config.equippedValentinaSlots };
    this.equippedLokiSlots = { ...config.equippedLokiSlots };
    this.permanentMultiplier = config.permanentMultiplier;
    this.missions = config.missions.map((m) => ({ ...m }));
    this.completedMissionIds = new Set(this.missions.filter((m) => m.completed).map((m) => m.id));
    this.showGestureHint = config.isFirstRuns;
    this.gestureHintTimer = config.isFirstRuns ? 6.5 : 0;

    this.resizeCanvas();
    this.resetRunState();
    this.bindInputs();

    this.running = true;
    this.paused = false;
    this.resumeCountdown = 0;
    this.audio.setPaused(false);
    this.lastTimestamp = performance.now();
    this.emitHud();
    this.rafId = requestAnimationFrame(this.loop);
  }

  detach(): void {
    this.running = false;
    this.audio.setPaused(false);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindInputs();
    this.canvas = null;
    this.ctx = null;
  }

  setPaused(paused: boolean): void {
    if (!this.running || this.catching) return;
    if (paused) {
      this.paused = true;
      this.resumeCountdown = 0;
      this.audio.setPaused(true);
    } else if (this.paused) {
      this.paused = false;
      this.resumeCountdown = 1.65; // Cuenta regresiva 3-2-1 estilo Subway Surfers
      this.lastCountdownBeep = 4;
      this.audio.setPaused(false);
      this.lastTimestamp = performance.now();
    }
    this.emitHud();
  }

  private resizeCanvas = (): void => {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const aspect = rect.width > 0 && rect.height > 0 ? rect.height / rect.width : 16 / 9;

    // Altura logica dinamica para garantizar pixeles 1:1 perfectamente cuadrados en cualquier celular
    this.viewHeight = Math.max(580, Math.min(840, Math.round(GAME_WIDTH * aspect)));
    this.playerY = Math.round(this.viewHeight * 0.72);
    this.lokiSafeY = Math.round(this.viewHeight * 0.895);
    this.lokiAlertY = Math.round(this.viewHeight * 0.815);

    this.canvas.width = Math.round(GAME_WIDTH * dpr);
    this.canvas.height = Math.round(this.viewHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  };

  private resetRunState(): void {
    this.catching = false;
    this.catchTimer = 0;
    this.time = 0;
    this.animCycle = 0;
    this.hitStopTimer = 0;
    this.roadOffset = 0;
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.currentCleanStreak = 0;
    this.cleanDistance = 0;
    this.score = 0;
    this.coins = 0;
    this.jumps = 0;
    this.nearMisses = 0;
    this.powerUps = 0;
    this.bones = 0;
    this.lastZoneIndex = 0;

    this.comboCharge = 0;
    this.comboMultiplier = 1;
    this.comboDecayDelay = 0;
    this.maxCombo = 1;
    this.coinChain = 0;
    this.coinChainTimer = 0;

    this.lane = 1;
    this.prevLane = 1;
    this.lastLaneChangeTime = -10;
    this.dodgedFromLane = -1;
    this.playerX = LANE_XS[1];
    this.playerZ = 0;
    this.vz = 0;
    this.tiltAngle = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.rollTimer = 0;
    this.pendingFastFallRoll = false;
    this.invulnTimer = 0;
    this.bufferedAction = null;

    this.lokiX = LANE_XS[1];
    this.lokiY = this.lokiSafeY;
    this.lokiZ = 0;
    this.lokiVz = 0;
    this.alertTimer = 0;

    this.magnetTimer = 0;
    this.balloonTimer = 0;
    this.wingsTimer = 0;
    this.starTimer = 0;
    this.shieldActive = false;
    this.shakeTimer = 0;
    this.flashAlpha = 0;

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.patternCount = 0;
    this.lastOpenLane = 1;
    this.patternsSinceBone = 0;

    // Linea amigable inicial de 5 huellitas doradas en el carril central
    const startCoinY = Math.round(this.playerY - 220);
    for (let i = 0; i < 5; i++) {
      this.spawnCollectible('coin', 1, startCoinY - i * 40, 0);
    }
    this.nextPatternY = startCoinY - 260;
    this.audio.setRunSpeedFactor(1);
    this.audio.playBark(false);
  }

  // ===================== CONTROLES TACTILES CONTINUOS (L-SWIPES) + BUFFERING =====================

  private bindInputs(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('resize', this.resizeCanvas);
    window.addEventListener('blur', this.handleAutoPause);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.canvas) {
      this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
      this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
      this.canvas.addEventListener('touchend', this.handleTouchEnd, { passive: false });
      this.canvas.addEventListener('touchcancel', this.handleTouchEnd, { passive: false });
    }
  }

  private unbindInputs(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('resize', this.resizeCanvas);
    window.removeEventListener('blur', this.handleAutoPause);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.canvas) {
      this.canvas.removeEventListener('touchstart', this.handleTouchStart);
      this.canvas.removeEventListener('touchmove', this.handleTouchMove);
      this.canvas.removeEventListener('touchend', this.handleTouchEnd);
      this.canvas.removeEventListener('touchcancel', this.handleTouchEnd);
    }
  }

  private handleAutoPause = (): void => {
    if (this.running && !this.catching && !this.paused) {
      this.setPaused(true);
    }
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handleAutoPause();
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    e.preventDefault();
    this.audio.unlock();
    if (this.activeTouchId !== null || e.changedTouches.length === 0) return;
    const t = e.changedTouches[0];
    this.activeTouchId = t.identifier;
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.lastSwipeDir = null;
    this.lastSwipeAt = 0;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    e.preventDefault();
    if (this.paused || this.catching || this.resumeCountdown > 0 || this.activeTouchId === null) return;

    let touch: Touch | undefined;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === this.activeTouchId) {
        touch = e.touches[i];
        break;
      }
    }
    if (!touch) return;

    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    const dir: SwipeDir = absX > absY ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'jump' : 'roll';
    const dist = Math.max(absX, absY);
    const now = performance.now();

    // L-swipes (ortogonal/opuesto) disparan al instante a 22px; repetir misma direccion requiere 46px + 120ms
    const isSameDir = this.lastSwipeDir === dir;
    const neededDist = isSameDir ? 46 : 22;
    if (dist < neededDist) return;
    if (isSameDir && now - this.lastSwipeAt < 120) return;

    this.queueAction(dir);
    // Re-anclar origen para encadenar swipes fluidos estilo Subway Surfers sin soltar el pulgar
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.lastSwipeDir = dir;
    this.lastSwipeAt = now;
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    e.preventDefault();
    if (this.activeTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.activeTouchId) {
        this.activeTouchId = null;
        this.lastSwipeDir = null;
        break;
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.audio.unlock();
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      this.setPaused(!this.paused);
      return;
    }
    if (this.paused || this.catching || this.resumeCountdown > 0) return;

    switch (e.key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        e.preventDefault();
        this.queueAction('left');
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        e.preventDefault();
        this.queueAction('right');
        break;
      case 'ArrowUp':
      case 'w':
      case 'W':
      case ' ':
        e.preventDefault();
        this.queueAction('jump');
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        e.preventDefault();
        this.queueAction('roll');
        break;
    }
  };

  private queueAction(type: SwipeDir): void {
    if (this.tryExecuteAction(type)) {
      this.bufferedAction = null;
    } else {
      this.bufferedAction = { type, expiresAt: this.time + 0.17 };
    }
  }

  private tryExecuteAction(type: SwipeDir): boolean {
    if (type === 'left') {
      if (this.lane > 0) {
        this.prevLane = this.lane;
        this.dodgedFromLane = this.lane;
        this.lastLaneChangeTime = this.time;
        this.lane -= 1;
        this.tiltAngle = -0.22;
        this.audio.playSwipe();
        this.spawnDust(this.playerX + 10, this.playerY, 4);
      } else {
        // Retroalimentacion sutil contra borde izquierdo
        this.tiltAngle = -0.1;
      }
      return true;
    }
    if (type === 'right') {
      if (this.lane < 2) {
        this.prevLane = this.lane;
        this.dodgedFromLane = this.lane;
        this.lastLaneChangeTime = this.time;
        this.lane += 1;
        this.tiltAngle = 0.22;
        this.audio.playSwipe();
        this.spawnDust(this.playerX - 10, this.playerY, 4);
      } else {
        this.tiltAngle = 0.1;
      }
      return true;
    }
    if (type === 'jump') {
      if (this.playerZ <= 2) {
        this.vz = this.wingsTimer > 0 ? WINGS_JUMP_VELOCITY : JUMP_VELOCITY;
        this.playerZ = 1;
        this.rollTimer = 0;
        this.pendingFastFallRoll = false;
        this.squashX = 0.82;
        this.squashY = 1.24;
        this.jumps += 1;
        this.audio.playJump();
        this.spawnDust(this.playerX, this.playerY + 2, this.wingsTimer > 0 ? 11 : 7);
        return true;
      }
      return false;
    }
    if (type === 'roll') {
      // Fast-fall slam desde el aire: baja disparada y al tocar suelo activa el giro completo!
      if (this.playerZ > 8) {
        this.vz = Math.min(this.vz, -880);
        this.pendingFastFallRoll = true;
        this.squashX = 0.84;
        this.squashY = 1.22;
        this.audio.playRoll();
        return true;
      }
      // Evitar spam infinito manteniendo roll eterno
      if (this.rollTimer > 0.22) return true;
      this.rollTimer = 0.56;
      this.squashX = 1.24;
      this.squashY = 0.68;
      this.audio.playRoll();
      this.spawnDust(this.playerX, this.playerY, 6);
      return true;
    }
    return false;
  }

  // ===================== LOOP PRINCIPAL 60 FPS =====================

  private loop = (now: number): void => {
    if (!this.running) return;
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!this.paused) {
      if (this.resumeCountdown > 0) {
        this.resumeCountdown = Math.max(0, this.resumeCountdown - dt);
        const step = Math.ceil(this.resumeCountdown / 0.55);
        if (step < this.lastCountdownBeep) {
          this.lastCountdownBeep = step;
          this.audio.playCountdownTick(step);
          this.emitHud();
        }
      } else {
        this.update(dt);
      }
    }

    if (this.ctx) {
      this.renderer.render(this.ctx, this.assets, this.buildRenderSnapshot());
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.time += dt;

    if (this.showGestureHint) {
      this.gestureHintTimer -= dt;
      if (this.gestureHintTimer <= 0) {
        this.showGestureHint = false;
        this.emitHud();
      }
    }

    // Breve hit-stop (40ms) en impactos fuertes
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.updateParticlesAndTexts(dt * 0.35);
      return;
    }

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.6);

    // Secuencia corta de Loki atrapando a Valentina
    if (this.catching) {
      this.catchTimer += dt;
      this.animCycle += dt * 1.4;
      this.lokiX += (this.playerX - this.lokiX) * Math.min(1, dt * 14);
      this.lokiY += (this.playerY + 22 - this.lokiY) * Math.min(1, dt * 10);
      this.lokiZ = Math.sin(Math.min(1, this.catchTimer / 0.45) * Math.PI) * 20;

      if (Math.random() < 0.35) {
        this.particles.push({
          x: this.playerX + (Math.random() * 44 - 22),
          y: this.playerY - 38 + (Math.random() * 16 - 8),
          vx: (Math.random() - 0.5) * 35,
          vy: -55 - Math.random() * 35,
          size: 5,
          color: '#ff6996',
          life: 0.65,
          maxLife: 0.65,
          gravity: -15,
          shape: 'heart',
        });
      }
      this.updateParticlesAndTexts(dt);

      if (this.catchTimer >= 0.72) {
        this.running = false;
        this.finishRun();
      }
      return;
    }

    // Curva de dificultad progresiva con tope fijo justo (se mantiene en MAX_SPEED sin acelerar infinito)
    const speedProgress = Math.min(1, this.distance / DIFFICULTY_CAP_DISTANCE);
    const targetSpeed = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * Math.pow(speedProgress, 0.85);
    this.speed = Math.min(MAX_SPEED, this.speed + (targetSpeed - this.speed) * Math.min(1, dt * 2.5));
    const speedRatio = Math.min(1, Math.max(0, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)));
    this.audio.setRunSpeedFactor(1 + speedRatio * 0.2);

    // Avance de pista, distancia, racha limpia y score
    const dy = this.speed * dt;
    this.roadOffset += dy;
    const deltaMeters = dy * 0.042;
    this.distance += deltaMeters;
    this.currentCleanStreak += deltaMeters;
    this.cleanDistance = Math.max(this.cleanDistance, this.currentCleanStreak);

    // Avisos atmosfericos de Bucaramanga al cambiar hora del dia
    const zoneIndex = Math.floor((this.distance % 1200) / 350);
    if (zoneIndex !== this.lastZoneIndex) {
      this.lastZoneIndex = zoneIndex;
      if (zoneIndex === 1) {
        this.spawnFloatingText(GAME_WIDTH / 2, 130, 'ATARDECER EN CABECERA', '#ffca3a', 9);
      } else if (zoneIndex === 2) {
        this.spawnFloatingText(GAME_WIDTH / 2, 130, 'NOCHE EN BUCARAMANGA', '#19c3fb', 9);
      }
    }

    const effectiveMult = this.getEffectiveMultiplier();
    this.score += deltaMeters * 10 * effectiveMult;
    this.animCycle += dt * (1 + speedRatio * 0.55);

    // Decay gradual del combo si pasa 3.8s sin monedas/esquives/powerups
    if (this.comboDecayDelay > 0) {
      this.comboDecayDelay = Math.max(0, this.comboDecayDelay - dt);
    } else if (this.comboMultiplier > 1 || this.comboCharge > 0) {
      this.comboCharge -= 0.72 * dt;
      if (this.comboCharge < 0) {
        if (this.comboMultiplier > 1) {
          this.comboMultiplier -= 1;
          this.comboCharge = 2.1;
        } else {
          this.comboCharge = 0;
        }
      }
    }

    // Timers de power-ups y alerta
    if (this.alertTimer > 0) this.alertTimer = Math.max(0, this.alertTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.rollTimer > 0) this.rollTimer = Math.max(0, this.rollTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.wingsTimer > 0) this.wingsTimer = Math.max(0, this.wingsTimer - dt);
    if (this.starTimer > 0) this.starTimer = Math.max(0, this.starTimer - dt);
    if (this.balloonTimer > 0) {
      this.balloonTimer = Math.max(0, this.balloonTimer - dt);
      this.confettiTimer -= dt;
      if (this.confettiTimer <= 0) {
        this.confettiTimer = 0.055;
        this.spawnConfetti(3);
      }
    }
    if (this.coinChainTimer > 0) {
      this.coinChainTimer -= dt;
      if (this.coinChainTimer <= 0) this.coinChain = 0;
    }

    // Movimiento elastico lateral de Valentina
    const targetX = LANE_XS[this.lane];
    const xDiff = targetX - this.playerX;
    this.playerX += xDiff * Math.min(1, dt * 19);
    if (Math.abs(xDiff) < 0.6) this.playerX = targetX;
    this.tiltAngle += (xDiff * 0.0032 - this.tiltAngle) * Math.min(1, dt * 16);

    // Fisica de salto + aterrizaje con fast-fall roll + consumo de input buffer
    if (this.playerZ > 0 || this.vz !== 0) {
      this.playerZ += this.vz * dt;
      this.vz -= GRAVITY * dt;
      if (this.playerZ <= 0) {
        this.playerZ = 0;
        this.vz = 0;
        if (this.pendingFastFallRoll) {
          this.pendingFastFallRoll = false;
          this.rollTimer = 0.56;
          this.squashX = 1.3;
          this.squashY = 0.65;
          this.audio.playLand();
          this.spawnDust(this.playerX, this.playerY + 3, 9);
        } else {
          this.squashX = 1.24;
          this.squashY = 0.78;
          this.audio.playLand();
          this.spawnDust(this.playerX, this.playerY + 3, 6);
        }

        if (this.bufferedAction && this.bufferedAction.expiresAt >= this.time) {
          const act = this.bufferedAction.type;
          this.bufferedAction = null;
          this.tryExecuteAction(act);
        }
      }
    } else if (this.bufferedAction && this.bufferedAction.expiresAt >= this.time) {
      const act = this.bufferedAction.type;
      this.bufferedAction = null;
      this.tryExecuteAction(act);
    }

    // Recuperacion elastica de squash & stretch
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    // Polvito ritmico al correr o rodar
    if (this.playerZ === 0) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = this.rollTimer > 0 ? 0.07 : 0.14 - speedRatio * 0.05;
        this.spawnDust(this.playerX + (Math.random() * 14 - 7), this.playerY + 4, this.rollTimer > 0 ? 3 : 2);
      }
    }

    // Persecucion viva de Loki: proximidad proporcional al alertTimer restante + salto sobre obstaculos
    const alertRatio = this.alertTimer / ALERT_DURATION;
    const targetLokiY =
      this.lokiSafeY - (this.lokiSafeY - this.lokiAlertY) * Math.min(1, alertRatio * 1.45);
    this.lokiY += (targetLokiY - this.lokiY) * Math.min(1, dt * 5.2);
    this.lokiX += (this.playerX - this.lokiX) * Math.min(1, dt * 8.2);

    // Loki salta limpiamente los obstaculos que pasan por su carril para no atravesarlos
    if (this.lokiZ <= 1) {
      const obsNearLoki = this.obstacles.some(
        (o) => o.kind !== 'puddle' && Math.abs(o.x - this.lokiX) < 28 && o.y > this.lokiY - 46 && o.y < this.lokiY + 8,
      );
      if (obsNearLoki) {
        this.lokiVz = 330;
        this.lokiZ = 2;
      }
    }
    if (this.lokiZ > 0 || this.lokiVz !== 0) {
      this.lokiZ += this.lokiVz * dt;
      this.lokiVz -= 1300 * dt;
      if (this.lokiZ <= 0) {
        this.lokiZ = 0;
        this.lokiVz = 0;
      }
    }

    // Generador procedural inteligente
    this.nextPatternY += dy;
    while (this.nextPatternY > -40) {
      this.spawnNextPattern();
    }

    this.updateObstacles(dy);
    this.updateCollectibles(dt, dy);
    this.updateParticlesAndTexts(dt);
    this.evaluateLiveMissions();

    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.05) {
      this.hudEmitAcc = 0;
      this.emitHud();
    }
  }

  // ===================== GENERADOR PROCEDURAL SIN SOLAPES =====================

  private spawnNextPattern(): void {
    this.patternCount += 1;
    this.patternsSinceBone += 1;
    const speedRatio = Math.min(1, Math.max(0, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)));
    // Frecuencia con tope justo: escala con velocidad pero garantiza siempre espacio de reacción y aterrizaje
    const baseGap = Math.round(Math.max(225, this.speed * 0.62 + 36));
    const baseY = this.nextPatternY - baseGap;

    // Seleccion de carril libre respetando fluidez con lastOpenLane a velocidades altas
    let candidates = [0, 1, 2];
    if (speedRatio > 0.45) {
      candidates = candidates.filter((l) => Math.abs(l - this.lastOpenLane) <= 1);
    }
    const openLane = candidates[Math.floor(Math.random() * candidates.length)];
    const otherLanes = [0, 1, 2].filter((l) => l !== openLane);

    let patternMinY = baseY;
    const trackMin = (y: number) => {
      if (y < patternMinY) patternMinY = y;
    };

    // Curva inicial organica: patron 1 enseña salto sobre cono, patron 2 enseña valla
    let patternType: number;
    if (this.patternCount === 1) {
      patternType = 0;
    } else if (this.patternCount === 2) {
      patternType = 3;
    } else {
      const maxTier = this.distance < 160 ? 4 : this.distance < 420 ? 6 : 7;
      patternType = Math.floor(Math.random() * maxTier);
    }

    switch (patternType) {
      case 0: {
        // Patron 0: Cono o Bolardo + arco parabolico de 5 huellitas guiando el salto exacto
        const lowKind: ObstacleKind = Math.random() < 0.55 ? 'cone' : 'bollard';
        this.spawnObstacle(lowKind, openLane, baseY);
        const arc = this.spawnCoinArc(openLane, baseY, 5, 84);
        trackMin(arc.minY);
        if (this.patternCount > 2) {
          this.spawnObstacle(Math.random() < 0.5 ? 'bench' : 'planter', otherLanes[0], baseY - 12);
          trackMin(baseY - 12);
        }
        break;
      }
      case 1: {
        // Patron 1: Dos obstaculos variados + linea rapida de huellitas por el carril abierto
        const tallKind: ObstacleKind = Math.random() < 0.5 ? 'trashcan' : 'bench';
        const sideKind: ObstacleKind =
          Math.random() < 0.34 ? 'cone' : Math.random() < 0.67 ? 'bollard' : 'barrier';
        this.spawnObstacle(tallKind, otherLanes[0], baseY);
        this.spawnObstacle(sideKind, otherLanes[1], baseY);
        trackMin(this.spawnCoinLine(openLane, baseY + 55, 5, 36));
        break;
      }
      case 2: {
        // Patron 2: Slalom escalonado con monedas serpenteantes (con jardineras y botes)
        const l1 = openLane;
        const l2 = (openLane + 1) % 3;
        const l3 = (openLane + 2) % 3;
        this.spawnObstacle(Math.random() < 0.5 ? 'cone' : 'bollard', l2, baseY + 40);
        this.spawnObstacle(Math.random() < 0.5 ? 'planter' : 'trashcan', l3, baseY - 15);
        this.spawnObstacle('barrier', l1, baseY - 80);
        trackMin(baseY - 80);
        trackMin(this.spawnCoinLine(l1, baseY + 75, 3, 34));
        trackMin(this.spawnCoinLine(l2, baseY - 35, 3, 34));
        break;
      }
      case 3: {
        // Patron 3: Charcos en 2 carriles + valla saltable/rodable con arco parabolico
        this.spawnObstacle('puddle', otherLanes[0], baseY + 12);
        this.spawnObstacle('puddle', otherLanes[1], baseY - 22);
        this.spawnObstacle('barrier', openLane, baseY);
        const arc = this.spawnCoinArc(openLane, baseY, 5, 82);
        trackMin(arc.minY);
        break;
      }
      case 4: {
        // Patron 4: Doble valla o jardinera/bote con premio en linea en el carril libre
        this.spawnObstacle(Math.random() < 0.55 ? 'barrier' : 'planter', otherLanes[0], baseY);
        this.spawnObstacle(Math.random() < 0.55 ? 'barrier' : 'trashcan', otherLanes[1], baseY);
        trackMin(this.spawnCoinLine(openLane, baseY + 55, 5, 36));
        break;
      }
      case 5: {
        // Patron 5: Tren de monedas zigzag
        trackMin(this.spawnCoinLine(0, baseY + 60, 3, 36));
        trackMin(this.spawnCoinLine(1, baseY - 48, 3, 36));
        trackMin(this.spawnCoinLine(2, baseY - 156, 3, 36));
        this.spawnObstacle(Math.random() < 0.5 ? 'cone' : 'bollard', 2, baseY + 40);
        this.spawnObstacle(Math.random() < 0.5 ? 'planter' : 'cone', 0, baseY - 120);
        trackMin(baseY - 156);
        break;
      }
      default: {
        // Patron 6: Gauntlet rapido (dos carriles escalonados + arco en valla)
        this.spawnObstacle(Math.random() < 0.5 ? 'trashcan' : 'bench', otherLanes[0], baseY + 24);
        this.spawnObstacle(Math.random() < 0.5 ? 'planter' : 'bollard', otherLanes[1], baseY - 14);
        this.spawnObstacle('barrier', openLane, baseY - 70);
        const arc = this.spawnCoinArc(openLane, baseY - 70, 5, 84);
        trackMin(arc.minY);
        break;
      }
    }

    // Power-Up en zona 100% despejada (despues de patternMinY) + garantia tactica de Hueso en alerta!
    const bonePity = this.alertTimer > 0 && this.patternsSinceBone >= 2;
    const shouldSpawnPower =
      bonePity || (this.patternCount >= 3 && this.patternCount % 4 === 0);

    if (shouldSpawnPower) {
      let kind: CollectibleKind;
      if (bonePity || (this.alertTimer > 0 && Math.random() < 0.55)) {
        kind = 'bone';
        this.patternsSinceBone = 0;
      } else {
        const pool: CollectibleKind[] = ['magnet', 'balloon', 'bone', 'cupcake', 'star', 'wings', 'shield'];
        // Evitar duplicar escudo si ya tiene uno activo
        const filteredPool = this.shieldActive ? pool.filter((k) => k !== 'shield') : pool;
        kind = filteredPool[Math.floor(Math.random() * filteredPool.length)];
        if (kind === 'bone') this.patternsSinceBone = 0;
      }
      const powerY = patternMinY - 82;
      this.spawnCollectible(kind, openLane, powerY, 12);
      patternMinY = powerY - 26;
    }

    this.lastOpenLane = openLane;
    this.nextPatternY = patternMinY - 24;
  }

  private spawnObstacle(kind: ObstacleKind, lane: number, y: number): void {
    this.obstacles.push({
      id: this.nextEntityId++,
      kind,
      lane,
      x: LANE_XS[lane],
      y,
      hit: false,
      cleared: false,
      nearMissed: false,
    });
  }

  private spawnCollectible(kind: CollectibleKind, lane: number, y: number, z: number): void {
    this.collectibles.push({
      id: this.nextEntityId++,
      kind,
      lane,
      x: LANE_XS[lane],
      y,
      z,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  private spawnCoinLine(lane: number, startY: number, count: number, spacing: number): number {
    let minY = startY;
    for (let i = 0; i < count; i++) {
      const y = startY - i * spacing;
      minY = Math.min(minY, y);
      this.spawnCollectible('coin', lane, y, 0);
    }
    return minY;
  }

  /** Arco parabolico calibrado a la fisica real de salto (apex 97.7px) y escalado con la velocidad actual. */
  private spawnCoinArc(
    lane: number,
    centerY: number,
    count: number,
    peakZ = 84,
  ): { minY: number; maxY: number } {
    const arcSpan = Math.min(260, Math.max(152, this.speed * 0.48));
    const spacing = arcSpan / Math.max(1, count - 1);
    const mid = (count - 1) / 2;
    let minY = centerY;
    let maxY = centerY;

    for (let i = 0; i < count; i++) {
      const norm = (i - mid) / Math.max(1, mid);
      const z = Math.max(0, Math.round((1 - norm * norm) * peakZ));
      const y = centerY + (mid - i) * spacing;
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      this.spawnCollectible('coin', lane, y, z);
    }
    return { minY, maxY };
  }

  // ===================== COLISIONES JUSTAS, NEAR-MISS REAL Y COMBOS =====================

  private updateObstacles(dy: number): void {
    for (const o of this.obstacles) {
      o.y += dy;
      if (o.hit || o.cleared) continue;

      const distY = Math.abs(o.y - this.playerY);
      const distX = Math.abs(o.x - this.playerX);

      const hitY = o.kind === 'puddle' ? 18 : 19;
      const hitX =
        o.kind === 'bench' ? 25 : o.kind === 'planter' ? 23 : o.kind === 'bollard' ? 20 : 22;

      if (distY < hitY && distX < hitX) {
        const clearedByJump =
          (o.kind === 'puddle' && this.playerZ > 12) ||
          (o.kind === 'cone' && this.playerZ > 22) ||
          (o.kind === 'bollard' && this.playerZ > 24) ||
          (o.kind === 'barrier' && this.playerZ > 24) ||
          (o.kind === 'planter' && this.playerZ > 28) ||
          (o.kind === 'bench' && this.playerZ > 36) ||
          (o.kind === 'trashcan' && this.playerZ > 44);

        const clearedByRoll =
          o.kind === 'barrier' &&
          (this.rollTimer > 0 || this.pendingFastFallRoll) &&
          this.playerZ < 16;

        if (clearedByJump || clearedByRoll) {
          if (clearedByRoll) {
            // Extender proteccion de desliz mientras termina de cruzar la valla (0 muertes injustas!)
            this.rollTimer = Math.max(this.rollTimer, 0.14);
            o.cleared = true;
          } else if (distY < 14 || this.playerZ > 42) {
            o.cleared = true;
          }

          if (o.cleared && !o.nearMissed && o.kind !== 'puddle') {
            o.nearMissed = true;
            this.triggerNearMiss(o.x, o.y - 34, clearedByRoll ? '¡DESLIZ!' : undefined);
          }
          continue;
        }

        if (this.invulnTimer > 0) continue;

        o.hit = true;

        // Burbuja de escudo: absorbe cualquier choque o charco sin perder racha!
        if (this.shieldActive) {
          this.shieldActive = false;
          this.invulnTimer = 1.35;
          this.hitStopTimer = 0.03;
          this.shakeTimer = 0.2;
          this.shakeIntensity = 5;
          this.flashColor = 'rgba(25, 195, 251, ALPHA)';
          this.flashAlpha = 0.42;
          this.audio.playPowerUp('bone');
          this.spawnGoldBurst(this.playerX, this.playerY - 30, 18, '#19c3fb');
          this.spawnFloatingText(this.playerX, this.playerY - 78, '¡ESCUDO SALVÓ!', '#19c3fb', 10);
          this.emitHud();
          continue;
        }

        if (o.kind === 'puddle') {
          this.spawnWaterSplash(o.x, o.y);
          if (this.alertTimer > 0) {
            this.triggerCatch();
          } else {
            this.triggerStumble('splash');
          }
          continue;
        }

        // Roce lateral durante cambio de carril: solo devuelve a prevLane si entraba al carril del obstaculo!
        const isMovingLaterally = Math.abs(LANE_XS[this.lane] - this.playerX) > 10;
        if (isMovingLaterally && distX > 12 && this.alertTimer <= 0) {
          if (this.lane === o.lane) {
            this.lane = this.prevLane;
          }
          this.triggerStumble('scrape');
          continue;
        }

        this.triggerCatch();
        return;
      }

      // Deteccion REAL de ¡CASI!: solo cuando esquiva de ultimo segundo saliendo del carril del obstaculo
      if (
        !o.nearMissed &&
        o.kind !== 'puddle' &&
        o.lane === this.dodgedFromLane &&
        this.lane !== o.lane &&
        this.time - this.lastLaneChangeTime <= 0.42 &&
        o.y > this.playerY - 48 &&
        o.y < this.playerY + 42
      ) {
        o.nearMissed = true;
        this.triggerNearMiss(this.playerX, this.playerY - 58);
      }
    }

    this.obstacles = this.obstacles.filter((o) => o.y < this.viewHeight + 90);
  }

  private updateCollectibles(dt: number, dy: number): void {
    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.y += dy;

      // Iman rapido que vence incluso a MAX_SPEED (595 px/s) en los 3 carriles
      if (this.magnetTimer > 0 && c.kind === 'coin') {
        const dx = this.playerX - c.x;
        const py = this.playerY - this.playerZ - 14;
        const ddy = py - c.y;
        const dist = Math.hypot(dx, ddy);
        if (dist < MAGNET_RADIUS && dist > 1) {
          const pull = Math.min(dist, Math.max(780, this.speed * 1.65) * dt);
          c.x += (dx / dist) * pull;
          c.y += (ddy / dist) * pull;
          c.z += (this.playerZ - c.z) * Math.min(1, dt * 14);
        }
      }

      const distX = Math.abs(c.x - this.playerX);
      const distY = Math.abs(c.y - this.playerY);
      // Rango vertical del cuerpo completo de Valentina: siempre agarra el apex del arco!
      const inVerticalRange = c.z >= this.playerZ - 26 && c.z <= this.playerZ + 58;

      if (distX < 31 && distY < 31 && inVerticalRange) {
        c.collected = true;
        this.handleCollect(c);
      }
    }

    this.collectibles = this.collectibles.filter((c) => !c.collected && c.y < this.viewHeight + 70);
  }

  private handleCollect(c: CollectibleEntity): void {
    if (c.kind === 'coin') {
      const value = this.balloonTimer > 0 ? 2 : 1;
      this.coins += value;
      this.score += 15 * value * this.getEffectiveMultiplier();
      this.coinChain = Math.min(9, this.coinChain + 1);
      this.coinChainTimer = 0.85;
      this.addComboCharge(0.24);
      this.audio.playCoin(this.coinChain - 1);
      this.spawnGoldBurst(c.x, c.y - c.z, value === 2 ? 10 : 6);
      if (value === 2 || this.coinChain % 5 === 0) {
        this.spawnFloatingText(
          c.x,
          c.y - c.z - 22,
          value === 2 ? '+2' : `+${value}`,
          value === 2 ? '#ff6996' : '#ffca3a',
          11,
        );
      }
      return;
    }

    this.powerUps += 1;
    this.score += 120 * this.getEffectiveMultiplier();
    this.addComboCharge(1.0);

    if (c.kind === 'bone') {
      this.bones += 1;
      this.alertTimer = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 1.2);
      this.audio.playPowerUp('bone');
      this.flashColor = 'rgba(255, 246, 224, ALPHA)';
      this.flashAlpha = 0.35;
      this.spawnGoldBurst(c.x, c.y - c.z, 14);
      this.spawnFloatingText(this.playerX, this.playerY - 72, '¡HUESO! LOKI CALMÓ', '#fff6e0', 9);
    } else if (c.kind === 'magnet') {
      this.magnetTimer = MAGNET_DURATION;
      this.audio.playPowerUp('magnet');
      this.flashColor = 'rgba(25, 195, 251, ALPHA)';
      this.flashAlpha = 0.32;
      this.spawnGoldBurst(c.x, c.y - c.z, 14, '#19c3fb');
      this.spawnFloatingText(this.playerX, this.playerY - 72, '¡IMÁN ACTIVO!', '#19c3fb', 10);
    } else if (c.kind === 'balloon') {
      this.balloonTimer = BALLOON_DURATION;
      this.audio.playPowerUp('balloon');
      this.flashColor = 'rgba(255, 105, 150, ALPHA)';
      this.flashAlpha = 0.32;
      this.spawnConfetti(22);
      this.spawnFloatingText(this.playerX, this.playerY - 72, '¡GLOBOS x2!', '#ffca3a', 11);
    } else if (c.kind === 'cupcake') {
      const bonusCoins = this.balloonTimer > 0 ? 10 : 5;
      this.coins += bonusCoins;
      this.score += 220 * this.getEffectiveMultiplier();
      this.audio.playPowerUp('balloon');
      this.flashColor = 'rgba(255, 130, 175, ALPHA)';
      this.flashAlpha = 0.32;
      this.spawnConfetti(18);
      this.spawnGoldBurst(c.x, c.y - c.z, 12, '#ff6996');
      this.spawnFloatingText(this.playerX, this.playerY - 74, `¡CUPCAKE +${bonusCoins}!`, '#ff6996', 10);
    } else if (c.kind === 'star') {
      this.starTimer = STAR_DURATION;
      this.addComboCharge(1.5);
      this.audio.playPowerUp('magnet');
      this.flashColor = 'rgba(255, 202, 58, ALPHA)';
      this.flashAlpha = 0.35;
      this.spawnGoldBurst(c.x, c.y - c.z, 16, '#ffca3a');
      this.spawnFloatingText(this.playerX, this.playerY - 74, '¡ESTRELLA x2 PTS!', '#ffca3a', 10);
    } else if (c.kind === 'wings') {
      this.wingsTimer = WINGS_DURATION;
      this.audio.playPowerUp('magnet');
      this.flashColor = 'rgba(64, 224, 208, ALPHA)';
      this.flashAlpha = 0.3;
      this.spawnGoldBurst(c.x, c.y - c.z, 14, '#40e0d0');
      this.spawnFloatingText(this.playerX, this.playerY - 74, '¡SUPER SALTO!', '#40e0d0', 10);
    } else if (c.kind === 'shield') {
      this.shieldActive = true;
      this.audio.playPowerUp('bone');
      this.flashColor = 'rgba(25, 195, 251, ALPHA)';
      this.flashAlpha = 0.35;
      this.spawnGoldBurst(c.x, c.y - c.z, 16, '#19c3fb');
      this.spawnFloatingText(this.playerX, this.playerY - 74, '¡ESCUDO ACTIVO!', '#19c3fb', 10);
    }
    this.emitHud();
  }

  private triggerNearMiss(x: number, y: number, customLabel?: string): void {
    this.nearMisses += 1;
    this.addComboCharge(0.85);
    const pts = 75 * this.getEffectiveMultiplier();
    this.score += pts;
    this.audio.playNearMiss();
    const word =
      customLabel ??
      GAME_MESSAGES.nearMissWords[Math.floor(Math.random() * GAME_MESSAGES.nearMissWords.length)];
    this.spawnFloatingText(x, y, `${word} +${pts}`, '#19c3fb', 10);
    this.spawnGoldBurst(x, y + 10, 7, '#19c3fb');
  }

  private addComboCharge(amount: number): void {
    this.comboDecayDelay = 3.8;
    this.comboCharge += amount;
    if (this.comboCharge >= 3) {
      this.comboCharge -= 3;
      if (this.comboMultiplier < 5) {
        this.comboMultiplier += 1;
        this.maxCombo = Math.max(this.maxCombo, this.comboMultiplier);
        this.spawnFloatingText(
          this.playerX,
          this.playerY - 88,
          `COMBO x${this.comboMultiplier}!`,
          '#ffca3a',
          12,
        );
      } else {
        // Recompensa FEVER al llenar la barra en x5!
        const bonus = 250 * this.permanentMultiplier;
        this.score += bonus;
        this.audio.playNearMiss();
        this.spawnGoldBurst(this.playerX, this.playerY - 36, 16, '#ffca3a');
        this.spawnFloatingText(this.playerX, this.playerY - 88, `¡FEVER +${bonus}!`, '#ff6996', 11);
      }
    }
  }

  private triggerStumble(kind: 'splash' | 'scrape'): void {
    this.currentCleanStreak = 0;
    this.alertTimer = ALERT_DURATION;
    this.invulnTimer = 1.05;
    this.comboMultiplier = 1;
    this.comboCharge = 0;
    this.comboDecayDelay = 0;
    this.hitStopTimer = 0.04;
    this.shakeTimer = 0.25;
    this.shakeIntensity = 6;
    this.flashColor = 'rgba(255, 65, 75, ALPHA)';
    this.flashAlpha = 0.4;
    this.speed = Math.max(BASE_SPEED, this.speed * 0.86);

    if (kind === 'splash') {
      this.audio.playSplash();
      this.spawnFloatingText(this.playerX, this.playerY - 76, '¡SPLASH! ¡CORRE!', '#19c3fb', 10);
    } else {
      this.audio.playStumble();
      this.spawnFloatingText(this.playerX, this.playerY - 76, '¡LOKI CERCA!', '#ff595e', 10);
    }
    this.emitHud();
  }

  private triggerCatch(): void {
    this.catching = true;
    this.catchTimer = 0;
    this.hitStopTimer = 0.045;
    this.shakeTimer = 0.28;
    this.shakeIntensity = 8;
    this.flashColor = 'rgba(255, 255, 255, ALPHA)';
    this.flashAlpha = 0.55;
    this.audio.setTrack('gameover');
    this.spawnFloatingText(this.playerX, this.playerY - 82, '¡ATRAPADA!', '#ffca3a', 12);
  }

  private getEffectiveMultiplier(): number {
    const base = this.comboMultiplier + (this.permanentMultiplier - 1);
    return this.starTimer > 0 ? base * 2 : base;
  }

  private evaluateLiveMissions(): void {
    for (const m of this.missions) {
      if (m.completed) continue;
      let val = 0;
      switch (m.type) {
        case 'run_coins':
          val = this.coins;
          break;
        case 'run_jumps':
          val = this.jumps;
          break;
        case 'run_clean_dist':
          val = Math.floor(this.cleanDistance);
          break;
        case 'run_nearmiss':
          val = this.nearMisses;
          break;
        case 'run_powerups':
          val = this.powerUps;
          break;
        case 'run_bones':
          val = this.bones;
          break;
        case 'run_dist':
          val = Math.floor(this.distance);
          break;
        case 'run_combo':
          val = this.maxCombo;
          break;
      }
      m.progress = Math.min(m.target, val);
      if (val >= m.target) {
        m.completed = true;
        this.completedMissionIds.add(m.id);
        this.audio.playAchievement();
        this.spawnConfetti(16);
        this.spawnFloatingText(GAME_WIDTH / 2, 165, '¡MISIÓN LISTA!', '#58b847', 11);
        this.callbacks.onMissionComplete({ ...m });
      }
    }
  }

  private finishRun(): void {
    const finalDist = Math.floor(this.distance);
    const finalScore = Math.floor(this.score);
    const trophiesEarned = Math.max(
      8,
      Math.round(finalDist / 15 + this.coins / 5 + this.nearMisses * 2 + (this.maxCombo - 1) * 5),
    );
    const tagline =
      GAME_MESSAGES.gameOverTaglines[Math.floor(Math.random() * GAME_MESSAGES.gameOverTaglines.length)];

    this.callbacks.onGameOver({
      score: finalScore,
      distance: finalDist,
      cleanDistance: Math.floor(this.cleanDistance),
      coins: this.coins,
      trophiesEarned,
      jumps: this.jumps,
      nearMisses: this.nearMisses,
      powerUps: this.powerUps,
      bones: this.bones,
      maxCombo: this.maxCombo,
      completedMissionIds: Array.from(this.completedMissionIds),
      tagline,
    });
  }

  // ===================== PARTICULAS Y TEXTOS =====================

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() * 14 - 7),
        y: y + (Math.random() * 6 - 3),
        vx: (Math.random() - 0.5) * 48,
        vy: 30 + Math.random() * 45,
        size: 3 + Math.random() * 3,
        color: Math.random() < 0.5 ? '#d9c6a5' : '#f4e8d1',
        life: 0.28 + Math.random() * 0.16,
        maxLife: 0.44,
        gravity: 0,
      });
    }
  }

  private spawnGoldBurst(x: number, y: number, count: number, overrideColor?: string): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 85;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3 + Math.random() * 3,
        color: overrideColor ?? (Math.random() < 0.65 ? '#ffca3a' : '#fff6e0'),
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        gravity: 220,
      });
    }
  }

  private spawnWaterSplash(x: number, y: number): void {
    for (let i = 0; i < 16; i++) {
      const ang = -Math.PI + Math.random() * Math.PI;
      const spd = 65 + Math.random() * 105;
      this.particles.push({
        x: x + (Math.random() * 20 - 10),
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 4 + Math.random() * 3,
        color: Math.random() < 0.6 ? '#5ec8ff' : '#d6f5ff',
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
        gravity: 340,
      });
    }
  }

  private spawnConfetti(count: number): void {
    const palette = ['#ff595e', '#ffca3a', '#58b847', '#19c3fb', '#ff6996', '#fff6e0'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * GAME_WIDTH,
        y: -10 + Math.random() * 140,
        vx: (Math.random() - 0.5) * 90,
        vy: 90 + Math.random() * 140,
        size: 4 + Math.random() * 3,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1.1 + Math.random() * 0.6,
        maxLife: 1.7,
        gravity: 60,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size: number): void {
    this.floatingTexts.push({
      x: Math.max(66, Math.min(GAME_WIDTH - 66, x)),
      y,
      vy: -52,
      text,
      color,
      size,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  private updateParticlesAndTexts(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private buildRenderSnapshot(): GameStateSnapshot {
    return {
      viewHeight: this.viewHeight,
      time: this.time,
      animCycle: this.animCycle,
      roadOffset: this.roadOffset,
      distance: this.distance,
      speedRatio: Math.max(0, Math.min(1, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED))),
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      tiltAngle: this.tiltAngle,
      squashX: this.squashX,
      squashY: this.squashY,
      rollTimer: this.rollTimer,
      invulnTimer: this.invulnTimer,
      lokiX: this.lokiX,
      lokiY: this.lokiY,
      lokiZ: this.lokiZ,
      alertTimer: this.alertTimer,
      catching: this.catching,
      magnetTimer: this.magnetTimer,
      balloonTimer: this.balloonTimer,
      wingsTimer: this.wingsTimer,
      starTimer: this.starTimer,
      shieldActive: this.shieldActive,
      shakeTimer: this.shakeTimer,
      shakeIntensity: this.shakeIntensity,
      flashAlpha: this.flashAlpha,
      flashColor: this.flashColor,
      equippedSkinId: this.equippedSkinId,
      equippedValentinaSlots: this.equippedValentinaSlots,
      equippedLokiSlots: this.equippedLokiSlots,
      obstacles: this.obstacles,
      collectibles: this.collectibles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.coins,
      multiplier: this.getEffectiveMultiplier(),
      comboCount: this.comboMultiplier,
      comboProgress: Math.min(1, this.comboCharge / 3),
      alertActive: this.alertTimer > 0,
      magnetRatio: Math.max(0, this.magnetTimer / MAGNET_DURATION),
      balloonRatio: Math.max(0, this.balloonTimer / BALLOON_DURATION),
      wingsRatio: Math.max(0, this.wingsTimer / WINGS_DURATION),
      starRatio: Math.max(0, this.starTimer / STAR_DURATION),
      shieldActive: this.shieldActive,
      speedRatio: Math.max(0, Math.min(1, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED))),
      paused: this.paused,
      resumeCountdown: this.resumeCountdown > 0 ? Math.ceil(this.resumeCountdown / 0.55) : 0,
      showGestureHint: this.showGestureHint,
      missions: this.missions.map((m) => ({ ...m })),
    });
  }
}
