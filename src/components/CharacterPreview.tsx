import { useEffect, useRef } from 'react';
import type { AccessoryOwner } from '../data/accessories';
import { ALLOW_MULTIPLE_ACCESSORIES } from '../data/equipment';
import { getSkinById } from '../data/skins';
import { SPRITE_SHEETS } from '../data/spriteAtlas';
import { assetLoader } from '../game/AssetLoader';
import {
  computeSimulatedRunMotion,
  drawEquippedAccessories,
  pickPrimaryWearingAccessory,
} from '../game/Renderer';
import type { EquippedSlots } from '../services/storage';

interface CharacterPreviewProps {
  owner: AccessoryOwner;
  skinId: string;
  slots: EquippedSlots;
  mode: 'front' | 'run';
}

/**
 * Escenario mini animado 16-bit para el Armario con relación 1:1 cuadrada exacta.
 * Respeta el equipamiento exclusivo (ALLOW_MULTIPLE_ACCESSORIES = false):
 * - Loki corriendo reproduce su animación real de 4 frames (assets/sprites/loki/<id>.png) para los 12 accesorios.
 * - Valentina corriendo usa su sprite dedicado por outfit + accesorio (assets/sprites/valentina/outfit_1..4/<id>.png)
 *   o fallback automático limpio a valentina_*_wearing_back.png.
 * - Sin accesorio (Ninguno / Base): muestra los sprites originales limpios sin ningún accesorio encima.
 */
export function CharacterPreview({ owner, skinId, slots, mode }: CharacterPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, Math.round(rect.width || 360));
      const h = Math.max(140, Math.round(rect.height || 180));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      const t = (now - start) / 1000;
      const W = canvas.width;
      const H = canvas.height;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      const road = assetLoader.get('roadBg');
      if (road) {
        const scale = W / road.width;
        const tileH = Math.round(road.height * scale);
        const scrollY = mode === 'run' ? Math.floor((t * 145) % tileH) : 0;
        for (let y = (scrollY % tileH) - tileH; y < H + tileH; y += tileH) {
          ctx.drawImage(road, 0, y, W, tileH);
        }
        ctx.fillStyle = 'rgba(27, 22, 48, 0.22)';
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = '#3c5eab';
        ctx.fillRect(0, 0, W, H);
      }

      const cx = Math.round(W / 2);
      const baseY = Math.round(H * 0.87);

      const drawSize = owner === 'loki' ? 114 : 118;
      const idleBob = mode === 'front' ? Math.round(Math.sin(t * 4.0) * 2.5) : 0;
      const activeAcc = pickPrimaryWearingAccessory(owner, slots);

      // Solo Valentina en modo carrera con accesorio (pose única) usa movimiento simulado; Loki usa 4 frames reales!
      const useValSim = owner === 'valentina' && mode === 'run' && Boolean(activeAcc);
      const sim = useValSim
        ? computeSimulatedRunMotion(t * 11.2, false, false)
        : { bounceY: 0, swayTilt: 0, stepScaleX: 1, stepScaleY: 1, shadowPulse: 1 };

      if (mode === 'front') {
        ctx.fillStyle = '#24192e';
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, 54, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(cx, baseY, 49, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 1, 41, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff6e0';
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 2, 31, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(27, 22, 48, 0.44)';
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, 32 * sim.shadowPulse, 8 * sim.shadowPulse, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (owner === 'valentina') {
        const skin = getSkinById(skinId);
        if (mode === 'front') {
          const topY = Math.round(baseY - drawSize + 10 + idleBob);
          const wearingImg = activeAcc ? assetLoader.get(skin.wearingFrontKey) : undefined;

          if (activeAcc && wearingImg) {
            const cSize = SPRITE_SHEETS[skin.wearingFrontKey].cellSize;
            const wearDraw = Math.round(drawSize * 1.14);
            const wearTopY = Math.round(baseY - wearDraw + 9 + idleBob);
            ctx.drawImage(
              wearingImg,
              activeAcc.gridCol * cSize,
              activeAcc.gridRow * cSize,
              cSize,
              cSize,
              Math.round(cx - wearDraw / 2),
              wearTopY,
              wearDraw,
              wearDraw,
            );
            if (ALLOW_MULTIPLE_ACCESSORIES) {
              drawEquippedAccessories(ctx, assetLoader, 'valentina', slots, 'front', cx, topY, drawSize, drawSize, 0, {
                skin,
                skipSlot: activeAcc.slot,
                usingWearingSheet: true,
              });
            }
          } else {
            const img = assetLoader.get(skin.turnaroundKey);
            if (img) {
              const cSize = SPRITE_SHEETS[skin.turnaroundKey].cellSize;
              ctx.drawImage(img, 0, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            }
          }
        } else {
          const runAccPose = activeAcc ? assetLoader.getValentinaRunAccessory(skin.id, activeAcc.id) : undefined;
          const wearingBackImg = activeAcc ? assetLoader.get(skin.wearingBackKey) : undefined;

          if (activeAcc && (runAccPose || wearingBackImg)) {
            const wearW = Math.round(drawSize * 1.14 * sim.stepScaleX);
            const wearH = Math.round(drawSize * 1.14 * sim.stepScaleY);
            const baseW = Math.round(drawSize * sim.stepScaleX);
            const baseH = Math.round(drawSize * sim.stepScaleY);
            ctx.save();
            ctx.translate(cx, baseY - sim.bounceY);
            ctx.rotate(sim.swayTilt);
            if (runAccPose) {
              ctx.drawImage(
                runAccPose,
                0,
                0,
                runAccPose.width,
                runAccPose.height,
                Math.round(-wearW / 2),
                Math.round(-wearH + 9),
                wearW,
                wearH,
              );
            } else if (wearingBackImg) {
              const cSize = SPRITE_SHEETS[skin.wearingBackKey].cellSize;
              ctx.drawImage(
                wearingBackImg,
                activeAcc.gridCol * cSize,
                activeAcc.gridRow * cSize,
                cSize,
                cSize,
                Math.round(-wearW / 2),
                Math.round(-wearH + 9),
                wearW,
                wearH,
              );
            }
            if (ALLOW_MULTIPLE_ACCESSORIES) {
              drawEquippedAccessories(
                ctx,
                assetLoader,
                'valentina',
                slots,
                'back',
                0,
                Math.round(-baseH + 10),
                baseW,
                baseH,
                0,
                { skin, skipSlot: activeAcc.slot, usingWearingSheet: true },
              );
            }
            ctx.restore();
          } else {
            const img = assetLoader.get(skin.runJumpKey);
            if (img) {
              const cSize = SPRITE_SHEETS[skin.runJumpKey].cellSize;
              const frames = [0, 1, 2, 1];
              const f = frames[Math.floor(t * 9) % 4];
              const topY = Math.round(baseY - drawSize + 10);
              ctx.drawImage(img, f * cSize, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            }
          }
        }
      } else {
        if (mode === 'front') {
          const wearingImg = activeAcc ? assetLoader.get('lokiWearing') : undefined;
          if (activeAcc && wearingImg) {
            const cSize = SPRITE_SHEETS.lokiWearing.cellSize;
            const wearDraw = Math.round(drawSize * 0.94);
            const wearTopY = Math.round(baseY - wearDraw + 10 + idleBob);
            ctx.drawImage(
              wearingImg,
              activeAcc.gridCol * cSize,
              activeAcc.gridRow * cSize,
              cSize,
              cSize,
              Math.round(cx - wearDraw / 2),
              wearTopY,
              wearDraw,
              wearDraw,
            );
            if (ALLOW_MULTIPLE_ACCESSORIES) {
              drawEquippedAccessories(
                ctx,
                assetLoader,
                'loki',
                slots,
                'front',
                cx,
                wearTopY,
                wearDraw,
                wearDraw,
                0,
                { skipSlot: activeAcc.slot, usingWearingSheet: true },
              );
            }
          } else {
            const img = assetLoader.get('lokiTurnaround');
            if (img) {
              const cSize = SPRITE_SHEETS.lokiTurnaround.cellSize;
              const topY = Math.round(baseY - drawSize + 12 + idleBob);
              ctx.drawImage(img, 0, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            }
          }
        } else {
          const accRunStrip = activeAcc ? assetLoader.getLokiRunAccessory(activeAcc.id) : undefined;
          if (activeAcc && accRunStrip) {
            // Animación real de 4 frames de Loki corriendo con el accesorio equipado!
            const cSize = 128;
            const f = Math.floor(t * 9) % 4;
            const runDraw = Math.round(drawSize * 1.02);
            const topY = Math.round(baseY - runDraw + 11);
            ctx.drawImage(
              accRunStrip,
              f * cSize,
              0,
              cSize,
              cSize,
              Math.round(cx - runDraw / 2),
              topY,
              runDraw,
              runDraw,
            );
          } else {
            const img = assetLoader.get('lokiRunJump');
            if (img) {
              const cSize = SPRITE_SHEETS.lokiRunJump.cellSize;
              const f = Math.floor(t * 9) % 4;
              const topY = Math.round(baseY - drawSize + 12);
              ctx.drawImage(img, f * cSize, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            }
          }
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [owner, skinId, slots, mode]);

  return (
    <canvas
      ref={canvasRef}
      className="pixelated h-[180px] w-full border-[3px] border-[#24192e] bg-[#1b1630] shadow-[inset_0_0_0_2px_#cbd5e1]"
    />
  );
}
