import { useEffect, useRef } from 'react';
import type { AccessoryOwner } from '../data/accessories';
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
 * Usa las hojas oficiales wearingFront / wearingBack para los 4 outfits de Valentina y Loki
 * con escalas calibradas al píxel (0 saltos de tamaño al cambiar accesorios) y simulación de carrera viva.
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
      const view = mode === 'front' ? 'front' : 'back';
      const primaryWearing = pickPrimaryWearingAccessory(owner, slots, view);

      const sim =
        mode === 'run' && primaryWearing
          ? computeSimulatedRunMotion(t * 11.2, false, false)
          : { bounceY: 0, swayTilt: 0, stepScaleX: 1, stepScaleY: 1, shadowPulse: 1 };

      if (mode === 'front') {
        // Pedestal 16-bit con aro plateado-rosado sutil y centro cálido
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
          const wearingImg = primaryWearing ? assetLoader.get(skin.wearingFrontKey) : undefined;

          if (primaryWearing && wearingImg) {
            // Escala 1.14 y offset +9 calibrados por pixel (0px de salto vertical en los pies!)
            const cSize = SPRITE_SHEETS[skin.wearingFrontKey].cellSize;
            const wearDraw = Math.round(drawSize * 1.14);
            const wearTopY = Math.round(baseY - wearDraw + 9 + idleBob);
            ctx.drawImage(
              wearingImg,
              primaryWearing.gridCol * cSize,
              primaryWearing.gridRow * cSize,
              cSize,
              cSize,
              Math.round(cx - wearDraw / 2),
              wearTopY,
              wearDraw,
              wearDraw,
            );
            drawEquippedAccessories(ctx, assetLoader, 'valentina', slots, 'front', cx, topY, drawSize, drawSize, 0, {
              skin,
              skipSlot: primaryWearing.slot,
              usingWearingSheet: true,
            });
          } else {
            const img = assetLoader.get(skin.turnaroundKey);
            if (img) {
              const cSize = SPRITE_SHEETS[skin.turnaroundKey].cellSize;
              ctx.drawImage(img, 0, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
              drawEquippedAccessories(ctx, assetLoader, 'valentina', slots, 'front', cx, topY, drawSize, drawSize, 0, {
                skin,
              });
            }
          }
        } else {
          const wearingBackImg = primaryWearing ? assetLoader.get(skin.wearingBackKey) : undefined;
          if (primaryWearing && wearingBackImg) {
            const cSize = SPRITE_SHEETS[skin.wearingBackKey].cellSize;
            const wearW = Math.round(drawSize * 1.14 * sim.stepScaleX);
            const wearH = Math.round(drawSize * 1.14 * sim.stepScaleY);
            const baseW = Math.round(drawSize * sim.stepScaleX);
            const baseH = Math.round(drawSize * sim.stepScaleY);
            ctx.save();
            ctx.translate(cx, baseY - sim.bounceY);
            ctx.rotate(sim.swayTilt);
            ctx.drawImage(
              wearingBackImg,
              primaryWearing.gridCol * cSize,
              primaryWearing.gridRow * cSize,
              cSize,
              cSize,
              Math.round(-wearW / 2),
              Math.round(-wearH + 9),
              wearW,
              wearH,
            );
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
              { skin, skipSlot: primaryWearing.slot, usingWearingSheet: true },
            );
            ctx.restore();
          } else {
            const img = assetLoader.get(skin.runJumpKey);
            if (img) {
              const cSize = SPRITE_SHEETS[skin.runJumpKey].cellSize;
              const frames = [0, 1, 2, 1];
              const f = frames[Math.floor(t * 9) % 4];
              const topY = Math.round(baseY - drawSize + 10);
              ctx.drawImage(img, f * cSize, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
              drawEquippedAccessories(
                ctx,
                assetLoader,
                'valentina',
                slots,
                'back',
                cx,
                topY,
                drawSize,
                drawSize,
                f === 1 ? 1 : -1,
                { skin },
              );
            }
          }
        }
      } else {
        if (mode === 'front') {
          const wearingImg = primaryWearing ? assetLoader.get('lokiWearing') : undefined;
          if (primaryWearing && wearingImg) {
            // Escala 0.94 y offset +10 calibrados por pixel para 0px de salto en las patas de Loki!
            const cSize = SPRITE_SHEETS.lokiWearing.cellSize;
            const wearDraw = Math.round(drawSize * 0.94);
            const wearTopY = Math.round(baseY - wearDraw + 10 + idleBob);
            ctx.drawImage(
              wearingImg,
              primaryWearing.gridCol * cSize,
              primaryWearing.gridRow * cSize,
              cSize,
              cSize,
              Math.round(cx - wearDraw / 2),
              wearTopY,
              wearDraw,
              wearDraw,
            );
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
              { skipSlot: primaryWearing.slot, usingWearingSheet: true },
            );
          } else {
            const img = assetLoader.get('lokiTurnaround');
            if (img) {
              const cSize = SPRITE_SHEETS.lokiTurnaround.cellSize;
              const topY = Math.round(baseY - drawSize + 12 + idleBob);
              ctx.drawImage(img, 0, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
              drawEquippedAccessories(ctx, assetLoader, 'loki', slots, 'front', cx, topY, drawSize, drawSize, 0);
            }
          }
        } else {
          const wearingBackImg = primaryWearing ? assetLoader.get('lokiWearingBack') : undefined;
          if (primaryWearing && wearingBackImg) {
            const cSize = SPRITE_SHEETS.lokiWearingBack.cellSize;
            const drawW = Math.round(drawSize * 0.96 * sim.stepScaleX);
            const drawH = Math.round(drawSize * 0.96 * sim.stepScaleY);
            ctx.save();
            ctx.translate(cx, baseY - sim.bounceY);
            ctx.rotate(sim.swayTilt);
            ctx.drawImage(
              wearingBackImg,
              primaryWearing.gridCol * cSize,
              primaryWearing.gridRow * cSize,
              cSize,
              cSize,
              Math.round(-drawW / 2),
              Math.round(-drawH + 12),
              drawW,
              drawH,
            );
            drawEquippedAccessories(
              ctx,
              assetLoader,
              'loki',
              slots,
              'back',
              0,
              Math.round(-drawH + 12),
              drawW,
              drawH,
              Math.round(drawH * 0.02),
              { skipSlot: primaryWearing.slot, usingWearingSheet: true },
            );
            ctx.restore();
          } else {
            const img = assetLoader.get('lokiRunJump');
            if (img) {
              const cSize = SPRITE_SHEETS.lokiRunJump.cellSize;
              const f = Math.floor(t * 9) % 4;
              const topY = Math.round(baseY - drawSize + 12);
              ctx.drawImage(img, f * cSize, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
              const bob =
                f === 1 ? Math.round(drawSize * 0.09) : f === 3 ? -Math.round(drawSize * 0.04) : 0;
              drawEquippedAccessories(ctx, assetLoader, 'loki', slots, 'back', cx, topY, drawSize, drawSize, bob);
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
