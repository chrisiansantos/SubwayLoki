import { useEffect, useRef } from 'react';
import type { AccessoryOwner } from '../data/accessories';
import { getSkinById } from '../data/skins';
import { SPRITE_SHEETS } from '../data/spriteAtlas';
import { assetLoader } from '../game/AssetLoader';
import { drawEquippedAccessories } from '../game/Renderer';
import type { EquippedSlots } from '../services/storage';

interface CharacterPreviewProps {
  owner: AccessoryOwner;
  skinId: string;
  slots: EquippedSlots;
  mode: 'front' | 'run';
}

/**
 * Escenario mini animado 16-bit para el Armario con relacion 1:1 cuadrada exacta (sin estiramiento horizontal).
 * Muestra en vivo el outfit + accesorios equipados usando la misma capa de render del juego.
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

      // Fondo calle Bucaramanga 1:1 proporcional
      const road = assetLoader.get('roadBg');
      if (road) {
        const scale = W / road.width;
        const tileH = Math.round(road.height * scale);
        const scrollY = mode === 'run' ? Math.floor((t * 140) % tileH) : 0;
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
      const baseY = Math.round(H * 0.86);

      if (mode === 'front') {
        ctx.fillStyle = '#24192e';
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, 54, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffca3a';
        ctx.beginPath();
        ctx.ellipse(cx, baseY, 48, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff6e0';
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 2, 34, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(27, 22, 48, 0.42)';
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, 32, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawSize = owner === 'loki' ? 116 : 124;
      const idleBob = mode === 'front' ? Math.round(Math.sin(t * 4.2) * 3) : 0;

      if (owner === 'valentina') {
        const skin = getSkinById(skinId);
        if (mode === 'front') {
          const img = assetLoader.get(skin.turnaroundKey);
          if (img) {
            const cSize = SPRITE_SHEETS[skin.turnaroundKey].cellSize;
            const topY = Math.round(baseY - drawSize + 10 + idleBob);
            ctx.drawImage(img, 0, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            drawEquippedAccessories(ctx, assetLoader, 'valentina', slots, 'front', cx, topY, drawSize, drawSize, 0);
          }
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
            );
          }
        }
      } else {
        if (mode === 'front') {
          const img = assetLoader.get('lokiTurnaround');
          if (img) {
            const cSize = SPRITE_SHEETS.lokiTurnaround.cellSize;
            const topY = Math.round(baseY - drawSize + 12 + idleBob);
            ctx.drawImage(img, 0, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            drawEquippedAccessories(ctx, assetLoader, 'loki', slots, 'front', cx, topY, drawSize, drawSize, 0);
          }
        } else {
          const img = assetLoader.get('lokiRunJump');
          if (img) {
            const cSize = SPRITE_SHEETS.lokiRunJump.cellSize;
            const f = Math.floor(t * 9) % 4;
            const topY = Math.round(baseY - drawSize + 12);
            ctx.drawImage(img, f * cSize, 0, cSize, cSize, Math.round(cx - drawSize / 2), topY, drawSize, drawSize);
            const bob = f === 3 ? -Math.round(drawSize * 0.12) : f === 1 ? 1 : -1;
            drawEquippedAccessories(ctx, assetLoader, 'loki', slots, 'back', cx, topY, drawSize, drawSize, bob);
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
      className="pixelated h-[180px] w-full border-[3px] border-[#24192e] bg-[#1b1630]"
    />
  );
}
