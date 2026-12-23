import {
  ACCESSORIES,
  type AccessoryDefinition,
  type AccessoryOwner,
  type AccessorySlot,
  type LokiBackOverlay,
} from '../data/accessories';

/**
 * Selecciona el accesorio principal para usar las hojas oficiales dibujadas por el artista
 * (wearingFront / wearingBack) sin deformar ni superponer recortes innecesarios.
 */
export function pickPrimaryWearingAccessory(
  owner: AccessoryOwner,
  slots: EquippedSlots,
  view: 'front' | 'back',
): AccessoryDefinition | null {
  const priority: AccessorySlot[] =
    owner === 'loki'
      ? view === 'back'
        ? ['extra', 'neck', 'head']
        : ['extra', 'neck', 'head', 'eyes']
      : view === 'back'
        ? ['head', 'extra', 'eyes', 'neck']
        : ['head', 'eyes', 'extra', 'neck'];

  for (const slot of priority) {
    const id = slots[slot];
    if (!id) continue;
    // En vista trasera de Loki: si SOLO lleva la pañoleta roja default (sin otros accesorios),
    // dejamos que use su spritesheet animado 1x4 loki_run_jump que ya la trae pintada!
    if (
      owner === 'loki' &&
      view === 'back' &&
      id === 'loki_bandana_red' &&
      !slots.head &&
      !slots.extra
    ) {
      continue;
    }
    const acc = ACCESSORIES.find((a) => a.id === id && a.owner === owner);
    if (acc) return acc;
  }
  return null;
}

/**
 * Calcula la simulación de ciclo de carrera fluida (bobbing, balanceo lateral alternado
 * y squash & stretch por pisada) para los sprites oficiales con accesorios en vista de espalda.
 */
export function computeSimulatedRunMotion(
  stridePhase: number,
  isAirborne: boolean,
  isRolling: boolean,
): { bounceY: number; swayTilt: number; stepScaleX: number; stepScaleY: number; shadowPulse: number } {
  if (isRolling && !isAirborne) {
    return { bounceY: 0, swayTilt: 0, stepScaleX: 1, stepScaleY: 1, shadowPulse: 1.08 };
  }
  if (isAirborne) {
    return { bounceY: 0, swayTilt: 0, stepScaleX: 0.91, stepScaleY: 1.11, shadowPulse: 1 };
  }
  const wave = Math.sin(stridePhase);
  const absWave = Math.abs(wave);
  const impact = Math.cos(stridePhase * 2); // +1 en pisada, -1 en impulso
  return {
    bounceY: absWave * 4.5,
    swayTilt: wave * 0.056,
    stepScaleX: 1 + impact * 0.042,
    stepScaleY: 1 - impact * 0.042,
    shadowPulse: 1 - absWave * 0.1,
  };
}
import { getSkinById, type SkinDefinition } from '../data/skins';
import { OBSTACLE_CELLS, ROAD_LANE_CENTERS, SPRITE_SHEETS } from '../data/spriteAtlas';
import type { EquippedSlots } from '../services/storage';
import type { AssetLoader } from './AssetLoader';
import type {
  CollectibleEntity,
  FloatingText,
  GameStateSnapshot,
  ObstacleEntity,
  Particle,
} from './GameEngine';

export const GAME_WIDTH = 360;
export const MAGNET_RADIUS = 250;

/**
 * Dibuja un overlay pixel-art 16-bit coherente en la espalda de Loki corriendo
 * (banda de collar/pañoleta exacta sobre el cuello o hoodie rojo sobre el lomo)
 * evitando pegar sprites frontales planos que deforman la vista trasera.
 */
function drawLokiBackOverlay(
  ctx: CanvasRenderingContext2D,
  overlay: LokiBackOverlay,
  centerX: number,
  topY: number,
  spriteW: number,
  spriteH: number,
  bobOffsetY: number,
): void {
  const unit = Math.max(2, Math.round(spriteW / 38));
  const cx = Math.round(centerX);

  if (overlay.kind === 'collar_band') {
    // Banda fina y ceñida exactamente en el cuello trasero de Loki (sin tapar cabeza ni lomo)
    const ny = Math.round(topY + spriteH * 0.415 + bobOffsetY);
    const bandW = unit * 9;
    const bandH = unit * 2;
    const x0 = Math.round(cx - bandW / 2);

    ctx.fillStyle = '#24192e';
    ctx.fillRect(x0, ny - unit, bandW, bandH + unit * 2);
    ctx.fillRect(x0 - unit, ny, bandW + unit * 2, bandH);

    ctx.fillStyle = overlay.primaryColor;
    ctx.fillRect(x0, ny, bandW, bandH);
    ctx.fillStyle = overlay.accentColor;
    ctx.fillRect(x0, ny + bandH - unit, bandW, unit);

    if (overlay.dotColor) {
      ctx.fillStyle = overlay.dotColor;
      ctx.fillRect(x0 + unit * 2, ny, unit, unit);
      ctx.fillRect(cx - Math.floor(unit / 2), ny + unit, unit, unit);
      ctx.fillRect(x0 + bandW - unit * 3, ny, unit, unit);
    }
    return;
  }

  // Hoodie Rojo estilizado y entallado al lomo de Loki (esquinas biseladas 16-bit + capucha doblada + espacio para cola/patitas)
  const hy = Math.round(topY + spriteH * 0.405 + bobOffsetY);
  const wHood = unit * 8;
  const wBody = unit * 10;
  const hHood = unit * 3;
  const hBody = unit * 6;
  const xHood = Math.round(cx - wHood / 2);
  const xBody = Math.round(cx - wBody / 2);

  // Silueta contorno #24192e con esquinas redondeadas pixel-art
  ctx.fillStyle = '#24192e';
  ctx.fillRect(xHood, hy - unit, wHood, hHood + unit);
  ctx.fillRect(xHood - unit, hy, wHood + unit * 2, hHood);
  ctx.fillRect(xBody, hy + hHood - unit, wBody, hBody + unit * 2);
  ctx.fillRect(xBody - unit, hy + hHood, wBody + unit * 2, hBody);

  // Cuerpo del hoodie sobre el lomo
  ctx.fillStyle = overlay.primaryColor;
  ctx.fillRect(xBody, hy + hHood, wBody, hBody);
  // Brillo sutil superior + dobladillo inferior oscuro
  ctx.fillStyle = overlay.dotColor ?? overlay.primaryColor;
  ctx.fillRect(xBody + unit, hy + hHood, wBody - unit * 2, unit);
  ctx.fillStyle = overlay.accentColor;
  ctx.fillRect(xBody, hy + hHood + hBody - unit, wBody, unit);
  ctx.fillRect(xBody, hy + hHood, unit, hBody);
  ctx.fillRect(xBody + wBody - unit, hy + hHood, unit, hBody);

  // Capucha plegada detrás del cuello
  ctx.fillStyle = overlay.dotColor ?? overlay.primaryColor;
  ctx.fillRect(xHood, hy, wHood, hHood);
  ctx.fillStyle = overlay.accentColor;
  ctx.fillRect(xHood + unit, hy + hHood - unit, wHood - unit * 2, unit);
}

/**
 * Dibuja los accesorios equipados de Valentina o Loki alineados 1:1 pixel-perfect sobre el sprite.
 * Respeta escala uniforme de los sprites de bajos bits y ajustes finos por outfit y estado de animación.
 */
export function drawEquippedAccessories(
  ctx: CanvasRenderingContext2D,
  assets: AssetLoader,
  owner: AccessoryOwner,
  slots: EquippedSlots,
  view: 'front' | 'back',
  centerX: number,
  topY: number,
  spriteW: number,
  spriteH: number,
  bobOffsetY = 0,
  options?: {
    skin?: SkinDefinition;
    skipSlot?: keyof EquippedSlots;
    usingWearingSheet?: boolean;
  },
): void {
  const sheetKey = owner === 'loki' ? 'lokiAccessories' : 'valentinaAccessories';
  const sheetImg = assets.get(sheetKey);
  if (!sheetImg) return;
  const cellSize = SPRITE_SHEETS[sheetKey].cellSize;

  const order: Array<keyof EquippedSlots> = ['extra', 'neck', 'eyes', 'head'];
  for (const slot of order) {
    if (options?.skipSlot === slot) continue;
    const accId = slots[slot];
    if (!accId) continue;

    // Loki ya trae la pañoleta roja en su sprite base trasero; si lleva hoodie, la capucha cubre la pañoleta trasera
    if (owner === 'loki' && view === 'back') {
      if (accId === 'loki_bandana_red') continue;
      if (slot === 'neck' && slots.extra === 'loki_harness_red') continue;
    }
    // Valentina Cumpleañera ya trae coronita dorada integrada en su sprite base (no en las hojas wearing)
    if (
      owner === 'valentina' &&
      !options?.usingWearingSheet &&
      options?.skin?.hasBuiltInCrown &&
      accId === 'val_crown'
    ) {
      continue;
    }

    const acc: AccessoryDefinition | undefined = ACCESSORIES.find((a) => a.id === accId);
    if (!acc) continue;

    // En vista trasera corriendo de Loki, si ya usa lokiWearingBack no necesitamos overlay de caja;
    // solo fallback de seguridad si el sprite wearingBack no estuviera cargado.
    if (owner === 'loki' && view === 'back' && acc.lokiBackOverlay && !options?.usingWearingSheet) {
      drawLokiBackOverlay(ctx, acc.lokiBackOverlay, centerX, topY, spriteW, spriteH, bobOffsetY);
      continue;
    }

    const anchor = view === 'front' ? acc.frontAnchor : acc.backAnchor;
    if (view === 'back' && anchor.hideOnBack) continue;
    // Si Loki ya usa su sprite oficial trasero con accesorio (ej. Hoodie Rojo), nunca pegar sprites frontales de cuello/cuerpo encima
    if (owner === 'loki' && view === 'back' && options?.usingWearingSheet && acc.lokiBackOverlay) continue;

    const headDyAdjust =
      owner === 'valentina' && (slot === 'head' || acc.id === 'val_earrings_butterfly')
        ? (options?.skin?.headOffsetDy ?? 0)
        : 0;

    const drawSize = Math.round(spriteW * anchor.scale);
    const x = Math.round(centerX + anchor.dx * spriteW - drawSize / 2);
    const y = Math.round(topY + (anchor.dy + headDyAdjust) * spriteH - drawSize / 2 + bobOffsetY);

    ctx.drawImage(
      sheetImg,
      acc.gridCol * cellSize,
      acc.gridRow * cellSize,
      cellSize,
      cellSize,
      x,
      y,
      drawSize,
      drawSize,
    );
  }
}

export class Renderer {
  prepareContext(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;
  }

  render(ctx: CanvasRenderingContext2D, assets: AssetLoader, state: GameStateSnapshot): void {
    this.prepareContext(ctx);

    const w = GAME_WIDTH;
    const h = state.viewHeight;

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.25);
      const sx = Math.round((Math.random() * 2 - 1) * mag);
      const sy = Math.round((Math.random() * 2 - 1) * mag);
      ctx.translate(sx, sy);
    }

    // 1. Escenario en loop vertical sin costuras (1:1 cuadrado)
    const tileH = this.drawScrollingRoad(ctx, assets, state.roadOffset, w, h);

    // 2. Transición sutil de atmósfera (Tarde -> Atardecer -> Noche con farolas)
    this.drawAtmosphereTint(ctx, state.distance, state.roadOffset, tileH, w, h);

    // 3. Líneas de velocidad en bordes al correr rápido o con Tenis Alados
    if (state.speedRatio > 0.35 || state.wingsTimer > 0) {
      this.drawSpeedLines(ctx, state.time, Math.max(state.speedRatio, state.wingsTimer > 0 ? 0.65 : 0), w, h);
    }

    // 4. Rayos de imán hacia monedas atraídas
    if (state.magnetTimer > 0) {
      this.drawMagnetBeams(ctx, state);
    }

    // 5. Charcos planos en el asfalto
    const puddles = state.obstacles.filter((o) => o.kind === 'puddle');
    for (const p of puddles) {
      this.drawObstacle(ctx, assets, p, state.time);
    }

    // 6. Ordenamiento Z (suelo vs aéreo + Valentina saltando por encima de obstáculos)
    const standing = state.obstacles.filter((o) => o.kind !== 'puddle');
    const groundItems = state.collectibles.filter((c) => c.z <= 10);
    const aerialItems = state.collectibles.filter((c) => c.z > 10);

    const isBehindPlayer = (y: number, isObstacle = false, ox = 0): boolean => {
      if (isObstacle && state.playerZ > 20 && Math.abs(ox - state.playerX) < 46 && y < state.playerY + 42) {
        return true;
      }
      return y <= state.playerY + 12;
    };

    type DrawableEntry =
      | { kind: 'obs'; y: number; entity: ObstacleEntity }
      | { kind: 'item'; y: number; entity: CollectibleEntity };

    const behindGround: DrawableEntry[] = [];
    const frontGround: DrawableEntry[] = [];

    for (const o of standing) {
      const target = isBehindPlayer(o.y, true, o.x) ? behindGround : frontGround;
      target.push({ kind: 'obs', y: o.y, entity: o });
    }
    for (const c of groundItems) {
      const target = isBehindPlayer(c.y) ? behindGround : frontGround;
      target.push({ kind: 'item', y: c.y, entity: c });
    }
    behindGround.sort((a, b) => a.y - b.y);
    frontGround.sort((a, b) => a.y - b.y);

    for (const d of behindGround) {
      if (d.kind === 'obs') this.drawObstacle(ctx, assets, d.entity, state.time);
      else this.drawCollectible(ctx, assets, d.entity, state.time, state.balloonTimer > 0);
    }
    for (const item of aerialItems) {
      if (item.y <= state.playerY + 12) {
        this.drawCollectible(ctx, assets, item, state.time, state.balloonTimer > 0);
      }
    }

    // 7. Valentina (outfit real, accesorios calibrados y efectos de Escudo/Alas/Estrella)
    this.drawValentina(ctx, assets, state);

    for (const d of frontGround) {
      if (d.kind === 'obs') this.drawObstacle(ctx, assets, d.entity, state.time);
      else this.drawCollectible(ctx, assets, d.entity, state.time, state.balloonTimer > 0);
    }
    for (const item of aerialItems) {
      if (item.y > state.playerY + 12) {
        this.drawCollectible(ctx, assets, item, state.time, state.balloonTimer > 0);
      }
    }

    // 8. Loki persiguiendo abajo (galope + salto expresivo V2 + accesorios coherentes)
    this.drawLoki(ctx, assets, state);

    // 9. Partículas pixel art
    this.drawParticles(ctx, state.particles);

    // 10. Textos flotantes pixel art
    this.drawFloatingTexts(ctx, state.floatingTexts);

    // 11. Viñeta roja pulsante en modo alerta
    if (state.alertTimer > 0 && !state.catching) {
      const pulse = 0.2 + 0.14 * Math.sin(state.time * 14);
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, h * 0.62);
      grad.addColorStop(0, 'rgba(255, 45, 70, 0)');
      grad.addColorStop(1, `rgba(255, 35, 65, ${pulse.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 12. Flash breve al recoger power-up o chocar
    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = state.flashColor.replace('ALPHA', state.flashAlpha.toFixed(3));
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawScrollingRoad(
    ctx: CanvasRenderingContext2D,
    assets: AssetLoader,
    roadOffset: number,
    w: number,
    h: number,
  ): number {
    const bg = assets.get('roadBg');
    if (!bg) {
      ctx.fillStyle = '#5a5048';
      ctx.fillRect(0, 0, w, h);
      return 325;
    }

    const scale = w / bg.width;
    const tileH = Math.round(bg.height * scale);
    const offset = ((Math.floor(roadOffset) % tileH) + tileH) % tileH;

    for (let y = offset - tileH; y < h + tileH; y += tileH) {
      ctx.drawImage(bg, 0, y, w, tileH);
    }
    return tileH;
  }

  private drawAtmosphereTint(
    ctx: CanvasRenderingContext2D,
    distance: number,
    roadOffset: number,
    tileH: number,
    w: number,
    h: number,
  ): void {
    const cycle = distance % 1200;
    let tint = '';
    let nightIntensity = 0;

    if (cycle >= 280 && cycle < 700) {
      const t = cycle < 450 ? (cycle - 280) / 170 : cycle > 600 ? 1 - (cycle - 600) / 100 : 1;
      tint = `rgba(255, 130, 52, ${(t * 0.16).toFixed(3)})`;
    } else if (cycle >= 700 && cycle < 1120) {
      const t = cycle < 820 ? (cycle - 700) / 120 : cycle > 1020 ? 1 - (cycle - 1020) / 100 : 1;
      nightIntensity = t;
      tint = `rgba(24, 18, 56, ${(t * 0.34).toFixed(3)})`;
    }

    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
    }

    if (nightIntensity > 0.08) {
      const lampOffsetY = Math.round(tileH * 0.465);
      const offset = ((Math.floor(roadOffset) % tileH) + tileH) % tileH;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let y = offset - tileH + lampOffsetY; y < h + 60; y += tileH) {
        for (const lx of [58, w - 58]) {
          const g = ctx.createRadialGradient(lx, y, 4, lx, y, 46);
          g.addColorStop(0, `rgba(255, 215, 120, ${(nightIntensity * 0.44).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 175, 70, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(lx - 46, y - 46, 92, 92);
        }
      }
      ctx.restore();
    }
  }

  private drawSpeedLines(
    ctx: CanvasRenderingContext2D,
    time: number,
    speedRatio: number,
    w: number,
    h: number,
  ): void {
    const alpha = Math.min(0.45, (speedRatio - 0.35) * 0.65);
    ctx.fillStyle = `rgba(255, 246, 224, ${alpha.toFixed(3)})`;
    for (let i = 0; i < 6; i++) {
      const isLeft = i % 2 === 0;
      const x = isLeft ? 8 + ((i * 5) % 18) : w - 12 - ((i * 5) % 18);
      const y = ((time * 900 + i * 137) % (h + 90)) - 90;
      const len = 32 + (i % 3) * 18;
      ctx.fillRect(Math.round(x), Math.round(y), 2, len);
    }
  }

  private drawMagnetBeams(ctx: CanvasRenderingContext2D, state: GameStateSnapshot): void {
    const px = state.playerX;
    const py = state.playerY - state.playerZ - 24;
    ctx.save();
    for (const c of state.collectibles) {
      if (c.kind !== 'coin') continue;
      const dx = px - c.x;
      const dy = py - c.y;
      if (dx * dx + dy * dy > MAGNET_RADIUS * MAGNET_RADIUS) continue;

      ctx.strokeStyle = 'rgba(25, 195, 251, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(Math.round(px), Math.round(py));
      ctx.lineTo(Math.round(c.x), Math.round(c.y));
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawObstacle(
    ctx: CanvasRenderingContext2D,
    assets: AssetLoader,
    o: ObstacleEntity,
    time: number,
  ): void {
    const cell = OBSTACLE_CELLS[o.kind];
    const sheet = assets.get(cell.sheet);
    if (!sheet) return;
    const cellSize = SPRITE_SHEETS[cell.sheet].cellSize;

    const sizes: Record<ObstacleEntity['kind'], number> = {
      cone: 40,
      bench: 54,
      puddle: 46,
      barrier: 52,
      trashcan: 48,
      planter: 48,
      bollard: 42,
    };
    const size = sizes[o.kind];
    const cx = Math.round(o.x);
    const cy = Math.round(o.y);

    if (o.kind !== 'puddle') {
      ctx.fillStyle = 'rgba(27, 22, 48, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 3, size * 0.38, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const shimmer = 0.25 + 0.15 * Math.sin(time * 5 + o.id);
      ctx.fillStyle = `rgba(255, 255, 255, ${shimmer.toFixed(2)})`;
      ctx.fillRect(cx - 8, cy - 8, 7, 2);
    }

    if (o.kind === 'barrier' && cy > 45 && cy < 310) {
      const pulse = 0.45 + 0.35 * Math.sin(time * 10);
      ctx.fillStyle = `rgba(255, 202, 58, ${pulse.toFixed(2)})`;
      const ay = cy + 12;
      ctx.fillRect(cx - 2, ay, 4, 2);
      ctx.fillRect(cx - 4, ay + 2, 2, 2);
      ctx.fillRect(cx + 2, ay + 2, 2, 2);
      ctx.fillRect(cx - 6, ay + 4, 2, 2);
      ctx.fillRect(cx + 4, ay + 4, 2, 2);
    }

    ctx.drawImage(
      sheet,
      cell.col * cellSize,
      cell.row * cellSize,
      cellSize,
      cellSize,
      Math.round(cx - size / 2),
      Math.round(cy - size + 8),
      size,
      size,
    );
  }

  private drawCollectible(
    ctx: CanvasRenderingContext2D,
    assets: AssetLoader,
    item: CollectibleEntity,
    time: number,
    isDoubleCoins: boolean,
  ): void {
    const cell = OBSTACLE_CELLS[item.kind];
    const sheet = assets.get(cell.sheet);
    if (!sheet) return;
    const cellSize = SPRITE_SHEETS[cell.sheet].cellSize;

    const bob = Math.round(Math.sin(time * 6.5 + item.phase) * 3.5);
    const isPower = item.kind !== 'coin';
    const size = isPower ? 38 : 26;
    const cx = Math.round(item.x);
    const cy = Math.round(item.y - item.z + bob);

    const shadowScale = Math.max(0.45, 1 - item.z / 140);
    ctx.fillStyle = 'rgba(27, 22, 48, 0.26)';
    ctx.beginPath();
    ctx.ellipse(cx, Math.round(item.y + 4), size * 0.28 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isPower || isDoubleCoins) {
      const auraColor =
        item.kind === 'bone'
          ? 'rgba(255, 246, 224, 0.36)'
          : item.kind === 'magnet' || item.kind === 'shield'
            ? 'rgba(25, 195, 251, 0.38)'
            : item.kind === 'balloon' || item.kind === 'cupcake'
              ? 'rgba(255, 105, 150, 0.38)'
              : item.kind === 'wings'
                ? 'rgba(64, 224, 208, 0.38)'
                : 'rgba(255, 202, 58, 0.35)';
      const r = size * 0.48 + Math.sin(time * 8 + item.phase) * 2;
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.35, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(
      sheet,
      cell.col * cellSize,
      cell.row * cellSize,
      cellSize,
      cellSize,
      Math.round(cx - size / 2),
      Math.round(cy - size + 6),
      size,
      size,
    );
  }

  private drawValentina(ctx: CanvasRenderingContext2D, assets: AssetLoader, state: GameStateSnapshot): void {
    const skin = getSkinById(state.equippedSkinId);
    const primaryWearing = pickPrimaryWearingAccessory('valentina', state.equippedValentinaSlots, 'back');
    const wearingSheet = primaryWearing ? assets.get(skin.wearingBackKey) : undefined;
    const runSheet = assets.get(skin.runJumpKey) ?? assets.get('valentinaRunJump');
    const useWearing = Boolean(primaryWearing && wearingSheet);
    if (!useWearing && !runSheet) return;

    if (state.invulnTimer > 0 && Math.floor(state.time * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    const baseSize = 72;
    const isAirborne = state.playerZ > 4;
    const isRolling = state.rollTimer > 0 && !isAirborne;
    const stridePhase = state.animCycle * 11.2;
    const sim = useWearing
      ? computeSimulatedRunMotion(stridePhase, isAirborne, isRolling)
      : { bounceY: 0, swayTilt: 0, stepScaleX: 1, stepScaleY: 1, shadowPulse: 1 };

    const groundX = Math.round(state.playerX);
    const groundY = Math.round(state.playerY);

    const jumpFactor = Math.max(0.35, 1 - state.playerZ / 155) * sim.shadowPulse;
    ctx.fillStyle = 'rgba(27, 22, 48, 0.42)';
    ctx.beginPath();
    ctx.ellipse(groundX, groundY + 4, 19 * jumpFactor, 5.5 * jumpFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    // Auras de poder activas (Imán, Globos, Estrella, Alas)
    if (state.magnetTimer > 0 || state.balloonTimer > 0 || state.starTimer > 0 || state.wingsTimer > 0) {
      const auraCol =
        state.starTimer > 0
          ? 'rgba(255, 202, 58, 0.4)'
          : state.wingsTimer > 0
            ? 'rgba(64, 224, 208, 0.38)'
            : state.magnetTimer > 0
              ? 'rgba(25, 195, 251, 0.32)'
              : 'rgba(244, 114, 182, 0.34)';
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(groundX, groundY - state.playerZ - 32, 28 + Math.sin(state.time * 12) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    let scaleX = state.squashX * sim.stepScaleX;
    let scaleY = state.squashY * sim.stepScaleY;
    let rollDrop = 0;
    if (isRolling) {
      scaleX = 1.18;
      scaleY = 0.68;
      rollDrop = 9;
    }

    const drawW = Math.round(baseSize * scaleX);
    const drawH = Math.round(baseSize * scaleY);
    const spriteTopY = Math.round(groundY - state.playerZ - sim.bounceY - drawH + 8 + rollDrop);

    if (isRolling) {
      ctx.fillStyle = 'rgba(255, 246, 224, 0.55)';
      ctx.fillRect(groundX - 24, groundY - 18, 2, 14);
      ctx.fillRect(groundX + 22, groundY - 14, 2, 14);
    }

    ctx.save();
    ctx.translate(groundX, groundY - state.playerZ - sim.bounceY + rollDrop);
    ctx.rotate(state.tiltAngle + sim.swayTilt);

    if (useWearing && primaryWearing && wearingSheet) {
      // Escala 1.14 exacta medida por pixel para igualar cuerpo de 59px -> 67px sin salto de tamaño
      const cSize = SPRITE_SHEETS[skin.wearingBackKey].cellSize;
      const wearW = Math.round(drawW * 1.14);
      const wearH = Math.round(drawH * 1.14);
      ctx.drawImage(
        wearingSheet,
        primaryWearing.gridCol * cSize,
        primaryWearing.gridRow * cSize,
        cSize,
        cSize,
        Math.round(-wearW / 2),
        Math.round(-wearH + 7),
        wearW,
        wearH,
      );

      // Superponer solo slots secundarios adicionales si equipó más de 1 accesorio
      drawEquippedAccessories(
        ctx,
        assets,
        'valentina',
        state.equippedValentinaSlots,
        'back',
        0,
        Math.round(-drawH + 8),
        drawW,
        drawH,
        0,
        { skin, skipSlot: primaryWearing.slot, usingWearingSheet: true },
      );
    } else if (runSheet) {
      const cellSize = SPRITE_SHEETS[skin.runJumpKey].cellSize;
      const runOrder = [0, 1, 2, 1];
      const frame = isAirborne ? 3 : runOrder[Math.floor(state.animCycle * 10) % 4];
      ctx.drawImage(
        runSheet,
        frame * cellSize,
        0,
        cellSize,
        cellSize,
        Math.round(-drawW / 2),
        Math.round(-drawH + 8),
        drawW,
        drawH,
      );

      const strideBob = isAirborne ? -Math.round(drawH * 0.07) : frame === 1 ? 1 : -1;
      drawEquippedAccessories(
        ctx,
        assets,
        'valentina',
        state.equippedValentinaSlots,
        'back',
        0,
        Math.round(-drawH + 8),
        drawW,
        drawH,
        strideBob,
        { skin },
      );
    }

    ctx.restore();
    ctx.globalAlpha = 1;

    // Burbuja de Escudo activa envolviendo a Valentina
    if (state.shieldActive) {
      const obsExtra = assets.get('obstaclesExtra');
      const pulse = 1 + Math.sin(state.time * 7) * 0.04;
      const bSize = Math.round(78 * pulse);
      ctx.save();
      ctx.globalAlpha = 0.52;
      if (obsExtra) {
        const sCell = OBSTACLE_CELLS.shield;
        const cSize = SPRITE_SHEETS.obstaclesExtra.cellSize;
        ctx.drawImage(
          obsExtra,
          sCell.col * cSize,
          sCell.row * cSize,
          cSize,
          cSize,
          Math.round(groundX - bSize / 2),
          Math.round(groundY - state.playerZ - 32 - bSize / 2),
          bSize,
          bSize,
        );
      }
      ctx.restore();
    }

    // Globos flotando junto a Valentina cuando power-up Globo x2 está activo
    if (state.balloonTimer > 0) {
      const obsSheet = assets.get('obstacles');
      if (obsSheet) {
        const bCell = OBSTACLE_CELLS.balloon;
        const cSize = SPRITE_SHEETS.obstacles.cellSize;
        const bx = groundX + 24 + Math.round(Math.sin(state.time * 6) * 3);
        const by = spriteTopY - 10 + Math.round(Math.cos(state.time * 5) * 4);
        ctx.drawImage(obsSheet, bCell.col * cSize, bCell.row * cSize, cSize, cSize, bx - 15, by - 15, 30, 30);
      }
    }
  }

  private drawLoki(ctx: CanvasRenderingContext2D, assets: AssetLoader, state: GameStateSnapshot): void {
    const runSheet = assets.get('lokiRunJump');
    const actionSheet = assets.get('lokiActions');
    const wearingBackSheet = assets.get('lokiWearingBack');
    const primaryWearing = pickPrimaryWearingAccessory('loki', state.equippedLokiSlots, 'back');
    if (!runSheet && !wearingBackSheet) return;

    const baseSize = 58;
    const gx = Math.round(state.lokiX);
    const gy = Math.round(state.lokiY);
    const lz = state.lokiZ;
    const isAirborne = lz > 10 || state.catching;

    // Mantener hoja oficial loki_wearing_back también al atrapar (evita fallback procedural)
    const useWearing = Boolean(primaryWearing && wearingBackSheet);
    const speedAnim = state.alertTimer > 0 || state.catching ? 13 : 10.5;
    const sim = useWearing
      ? computeSimulatedRunMotion(state.animCycle * speedAnim, isAirborne, false)
      : { bounceY: 0, swayTilt: 0, stepScaleX: 1, stepScaleY: 1, shadowPulse: 1 };

    const shadowScale = Math.max(0.45, 1 - lz / 110) * sim.shadowPulse;
    ctx.fillStyle = 'rgba(27, 22, 48, 0.38)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 4, 17 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(gx, gy - lz - sim.bounceY);
    const lokiTilt = Math.max(-0.18, Math.min(0.18, (state.playerX - state.lokiX) * 0.0025));
    ctx.rotate(lokiTilt + sim.swayTilt);

    if (useWearing && primaryWearing && wearingBackSheet) {
      const cSize = SPRITE_SHEETS.lokiWearingBack.cellSize;
      // Escala 1.02 sobre baseSize=58 para proporción natural Jack Russell vs Valentina (44px vs 59px)
      const drawW = Math.round(baseSize * 1.02 * sim.stepScaleX);
      const drawH = Math.round(baseSize * 1.02 * sim.stepScaleY);
      ctx.drawImage(
        wearingBackSheet,
        primaryWearing.gridCol * cSize,
        primaryWearing.gridRow * cSize,
        cSize,
        cSize,
        Math.round(-drawW / 2),
        Math.round(-drawH + 9),
        drawW,
        drawH,
      );

      // Si además lleva corona/gorro junto con hoodie/collar, superponer solo el slot secundario de cabeza
      drawEquippedAccessories(
        ctx,
        assets,
        'loki',
        state.equippedLokiSlots,
        'back',
        0,
        Math.round(-drawH + 9),
        drawW,
        drawH,
        Math.round(drawH * 0.02),
        { skipSlot: primaryWearing.slot, usingWearingSheet: true },
      );
    } else if (runSheet) {
      const useLeapSprite = Boolean(actionSheet && isAirborne);
      const sheet = useLeapSprite && actionSheet ? actionSheet : runSheet;
      const cellSize = useLeapSprite ? SPRITE_SHEETS.lokiActions.cellSize : SPRITE_SHEETS.lokiRunJump.cellSize;
      const gallopOrder = [0, 1, 2, 3];
      const frame = useLeapSprite ? 1 : gallopOrder[Math.floor(state.animCycle * speedAnim) % 4];

      ctx.drawImage(
        sheet,
        frame * cellSize,
        0,
        cellSize,
        cellSize,
        Math.round(-baseSize / 2),
        Math.round(-baseSize + 10),
        baseSize,
        baseSize,
      );

      const frameBob = useLeapSprite
        ? -Math.round(baseSize * 0.05)
        : frame === 1
          ? Math.round(baseSize * 0.09)
          : frame === 3
            ? -Math.round(baseSize * 0.04)
            : 0;

      drawEquippedAccessories(
        ctx,
        assets,
        'loki',
        state.equippedLokiSlots,
        'back',
        0,
        Math.round(-baseSize + 10),
        baseSize,
        baseSize,
        frameBob,
      );
    }

    if (state.alertTimer > 0 && !state.catching) {
      const pop = Math.round(Math.sin(state.time * 16) * 2);
      ctx.fillStyle = '#24192e';
      ctx.fillRect(-5, -baseSize - 6 + pop, 10, 18);
      ctx.fillStyle = '#ffca3a';
      ctx.fillRect(-3, -baseSize - 4 + pop, 6, 9);
      ctx.fillRect(-3, -baseSize + 7 + pop, 6, 3);
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const p of particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const s = Math.max(2, Math.round(p.size));
      if (p.shape === 'heart') {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        ctx.fillRect(x - 3, y - 2, 2, 2);
        ctx.fillRect(x + 1, y - 2, 2, 2);
        ctx.fillRect(x - 4, y, 8, 2);
        ctx.fillRect(x - 2, y + 2, 4, 2);
        ctx.fillRect(x - 1, y + 4, 2, 1);
      } else {
        ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of texts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${ft.size}px "Press Start 2P", "Silkscreen", monospace`;
      const x = Math.round(ft.x);
      const y = Math.round(ft.y);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#24192e';
      ctx.strokeText(ft.text, x, y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, x, y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

export function laneToX(lane: number): number {
  const clamped = Math.max(0, Math.min(2, lane));
  return Math.round(ROAD_LANE_CENTERS[clamped] * GAME_WIDTH);
}
