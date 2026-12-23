import { ACCESSORIES, type AccessoryDefinition, type AccessoryOwner } from '../data/accessories';
import { getSkinById } from '../data/skins';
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
 * Dibuja los accesorios equipados de Valentina o Loki alineados sobre un sprite.
 * Compartido entre el motor de juego en vivo (espalda) y el Armario interactivo (frente/espalda).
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
): void {
  const sheetKey = owner === 'loki' ? 'lokiAccessories' : 'valentinaAccessories';
  const sheetImg = assets.get(sheetKey);
  if (!sheetImg) return;
  const cellSize = SPRITE_SHEETS[sheetKey].cellSize;

  const order: Array<keyof EquippedSlots> = ['extra', 'neck', 'eyes', 'head'];
  for (const slot of order) {
    const accId = slots[slot];
    if (!accId) continue;
    // Loki ya tiene pañoleta roja pintada en su sprite base; en vista de espalda solo dibujamos si equipa otra
    if (owner === 'loki' && accId === 'loki_bandana_red' && view === 'back') continue;

    const acc: AccessoryDefinition | undefined = ACCESSORIES.find((a) => a.id === accId);
    if (!acc) continue;
    const anchor = view === 'front' ? acc.frontAnchor : acc.backAnchor;
    if (view === 'back' && anchor.hideOnBack) continue;

    const drawSize = spriteW * anchor.scale;
    const x = Math.round(centerX + anchor.dx * spriteW - drawSize / 2);
    const y = Math.round(topY + anchor.dy * spriteH - drawSize / 2 + bobOffsetY);

    ctx.drawImage(
      sheetImg,
      acc.gridCol * cellSize,
      acc.gridRow * cellSize,
      cellSize,
      cellSize,
      x,
      y,
      Math.round(drawSize),
      Math.round(drawSize),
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
    // Screen shake por impacto / tropiezo
    if (state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.25);
      const sx = Math.round((Math.random() * 2 - 1) * mag);
      const sy = Math.round((Math.random() * 2 - 1) * mag);
      ctx.translate(sx, sy);
    }

    // 1. Escenario Bucaramanga en loop vertical sin costuras (1:1 cuadrado!)
    const tileH = this.drawScrollingRoad(ctx, assets, state.roadOffset, w, h);

    // 2. Transicion sutil de atmosfera (Tarde -> Atardecer dorado -> Noche calida con farolas sincronizadas)
    this.drawAtmosphereTint(ctx, state.distance, state.roadOffset, tileH, w, h);

    // 3. Efecto de lineas de velocidad en los bordes al correr rapido
    if (state.speedRatio > 0.35) {
      this.drawSpeedLines(ctx, state.time, state.speedRatio, w, h);
    }

    // 4. Rayos de iman hacia monedas atraidas (radio sincronizado con GameEngine)
    if (state.magnetTimer > 0) {
      this.drawMagnetBeams(ctx, state);
    }

    // 5. Charcos planos en el asfalto (siempre debajo de todo)
    const puddles = state.obstacles.filter((o) => o.kind === 'puddle');
    for (const p of puddles) {
      this.drawObstacle(ctx, assets, p, state.time);
    }

    // 6. Separar coleccionables de suelo (z <= 10) vs aereos (z > 10) y obstaculos de pie
    //    para que las monedas de arco NUNCA queden tapadas por vallas o conos, y Valentina
    //    siempre vuele POR ENCIMA de obstaculos que esta saltando!
    const standing = state.obstacles.filter((o) => o.kind !== 'puddle');
    const groundItems = state.collectibles.filter((c) => c.z <= 10);
    const aerialItems = state.collectibles.filter((c) => c.z > 10);

    const isBehindPlayer = (y: number, isObstacle = false, ox = 0): boolean => {
      if (isObstacle && state.playerZ > 20 && Math.abs(ox - state.playerX) < 46 && y < state.playerY + 42) {
        return true; // Valentina salta visiblemente POR ENCIMA del obstaculo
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

    // Dibujar capa detras de Valentina
    for (const d of behindGround) {
      if (d.kind === 'obs') this.drawObstacle(ctx, assets, d.entity, state.time);
      else this.drawCollectible(ctx, assets, d.entity, state.time, state.balloonTimer > 0);
    }
    // Coleccionables aereos detras de Valentina (siempre encima de obstaculos!)
    for (const item of aerialItems) {
      if (item.y <= state.playerY + 12) {
        this.drawCollectible(ctx, assets, item, state.time, state.balloonTimer > 0);
      }
    }

    // 7. Valentina (con sombra, squash/stretch, outfit real y accesorios equipados)
    this.drawValentina(ctx, assets, state);

    // Dibujar capa por delante de Valentina
    for (const d of frontGround) {
      if (d.kind === 'obs') this.drawObstacle(ctx, assets, d.entity, state.time);
      else this.drawCollectible(ctx, assets, d.entity, state.time, state.balloonTimer > 0);
    }
    for (const item of aerialItems) {
      if (item.y > state.playerY + 12) {
        this.drawCollectible(ctx, assets, item, state.time, state.balloonTimer > 0);
      }
    }

    // 8. Loki persiguiendo abajo (salta obstaculos y se acerca dinamicamente en alerta)
    this.drawLoki(ctx, assets, state);

    // 9. Particulas pixel art (polvo, monedas, agua, confeti, corazones)
    this.drawParticles(ctx, state.particles);

    // 10. Textos flotantes pixel art (+2, ¡CASI!, COMBO x4!, FEVER!)
    this.drawFloatingTexts(ctx, state.floatingTexts);

    // 11. Viñeta roja pulsante en modo alerta (Loki muy cerca)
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

    // Halos calidos sincronizados con las farolas reales del tile de carretera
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
    const sheet = assets.get('obstacles');
    if (!sheet) return;
    const cell = OBSTACLE_CELLS[o.kind];
    const cellSize = SPRITE_SHEETS.obstacles.cellSize;

    // Proporciones ajustadas limpiamente al ancho de carril (~52px)
    const sizes: Record<ObstacleEntity['kind'], number> = {
      cone: 40,
      bench: 54,
      puddle: 46,
      barrier: 52,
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

    // Marca limpia pintada en el asfalto delante de la valla (flechita 16-bit saltable/deslizable)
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
    const sheet = assets.get('obstacles');
    if (!sheet) return;
    const cell = OBSTACLE_CELLS[item.kind];
    const cellSize = SPRITE_SHEETS.obstacles.cellSize;

    const bob = Math.round(Math.sin(time * 6.5 + item.phase) * 3.5);
    const isPower = item.kind !== 'coin';
    const size = isPower ? 38 : 26;
    const cx = Math.round(item.x);
    const cy = Math.round(item.y - item.z + bob);

    // Sombra debajo (se encoge si la moneda esta en arco aereo)
    const shadowScale = Math.max(0.45, 1 - item.z / 140);
    ctx.fillStyle = 'rgba(27, 22, 48, 0.26)';
    ctx.beginPath();
    ctx.ellipse(cx, Math.round(item.y + 4), size * 0.28 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isPower || isDoubleCoins) {
      const auraColor =
        item.kind === 'bone'
          ? 'rgba(255, 246, 224, 0.36)'
          : item.kind === 'magnet'
            ? 'rgba(25, 195, 251, 0.38)'
            : item.kind === 'balloon'
              ? 'rgba(255, 105, 150, 0.38)'
              : 'rgba(255, 202, 58, 0.28)';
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
    const sheet = assets.get(skin.runJumpKey) ?? assets.get('valentinaRunJump');
    if (!sheet) return;
    const cellSize = SPRITE_SHEETS.valentinaRunJump.cellSize;

    if (state.invulnTimer > 0 && Math.floor(state.time * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    const baseSize = 72;
    const groundX = Math.round(state.playerX);
    const groundY = Math.round(state.playerY);

    const jumpFactor = Math.max(0.35, 1 - state.playerZ / 135);
    ctx.fillStyle = 'rgba(27, 22, 48, 0.42)';
    ctx.beginPath();
    ctx.ellipse(groundX, groundY + 4, 19 * jumpFactor, 5.5 * jumpFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura de poder activa alrededor de Valentina
    if (state.magnetTimer > 0 || state.balloonTimer > 0) {
      const auraCol =
        state.magnetTimer > 0 ? 'rgba(25, 195, 251, 0.32)' : 'rgba(255, 202, 58, 0.3)';
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(groundX, groundY - state.playerZ - 32, 28 + Math.sin(state.time * 12) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    const runOrder = [0, 1, 2, 1];
    const isAirborne = state.playerZ > 4;
    const frame = isAirborne ? 3 : runOrder[Math.floor(state.animCycle * 10) % 4];

    let scaleX = state.squashX;
    let scaleY = state.squashY;
    let rollDrop = 0;
    if (state.rollTimer > 0 && !isAirborne) {
      scaleX = 1.18;
      scaleY = 0.68;
      rollDrop = 9;
    }

    const drawW = Math.round(baseSize * scaleX);
    const drawH = Math.round(baseSize * scaleY);
    const spriteTopY = Math.round(groundY - state.playerZ - drawH + 8 + rollDrop);

    // Lineas de velocidad alrededor al rodar/deslizar
    if (state.rollTimer > 0 && !isAirborne) {
      ctx.fillStyle = 'rgba(255, 246, 224, 0.55)';
      ctx.fillRect(groundX - 24, groundY - 18, 2, 14);
      ctx.fillRect(groundX + 22, groundY - 14, 2, 14);
    }

    ctx.save();
    ctx.translate(groundX, groundY - state.playerZ + rollDrop);
    ctx.rotate(state.tiltAngle);

    ctx.drawImage(
      sheet,
      frame * cellSize,
      0,
      cellSize,
      cellSize,
      Math.round(-drawW / 2),
      Math.round(-drawH + 8),
      drawW,
      drawH,
    );

    // Accesorios equipados de Valentina EN VIVO sincronizados con el offset del frame de salto
    const strideBob = isAirborne ? -Math.round(drawH * 0.09) : frame === 1 ? 1 : -1;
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
    );

    ctx.restore();
    ctx.globalAlpha = 1;

    // Globos flotando junto a Valentina cuando power-up Globo x2 esta activo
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
    const sheet = assets.get('lokiRunJump');
    if (!sheet) return;
    const cellSize = SPRITE_SHEETS.lokiRunJump.cellSize;

    const baseSize = 68;
    const gx = Math.round(state.lokiX);
    const gy = Math.round(state.lokiY);
    const lz = state.lokiZ;

    const shadowScale = Math.max(0.45, 1 - lz / 110);
    ctx.fillStyle = 'rgba(27, 22, 48, 0.38)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 4, 19 * shadowScale, 5.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const gallopOrder = [0, 1, 2, 3];
    const speedAnim = state.alertTimer > 0 || state.catching ? 13 : 9.5;
    const frame = lz > 8 || state.catching ? 3 : gallopOrder[Math.floor(state.animCycle * speedAnim) % 4];

    ctx.save();
    ctx.translate(gx, gy - lz);
    const lokiTilt = (state.playerX - state.lokiX) * 0.0025;
    ctx.rotate(Math.max(-0.18, Math.min(0.18, lokiTilt)));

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

    const bob = frame === 3 ? -Math.round(baseSize * 0.12) : frame === 1 ? 1 : -1;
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
      bob,
    );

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
