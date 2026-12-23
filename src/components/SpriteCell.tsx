import { useEffect, useRef } from 'react';
import { SPRITE_SHEETS } from '../data/spriteAtlas';
import { assetLoader, type SpriteSheetKey } from '../game/AssetLoader';

interface SpriteCellProps {
  sheet: SpriteSheetKey;
  col: number;
  row: number;
  size?: number;
  className?: string;
}

/**
 * Renderiza una celda exacta de cualquier spritesheet con Canvas 2D (imageSmoothingEnabled = false)
 * garantizando nitidez 16-bit pixel-perfect en todas las pantallas UI.
 */
export function SpriteCell({ sheet, col, row, size = 40, className = '' }: SpriteCellProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = SPRITE_SHEETS[sheet];
    const img = assetLoader.get(sheet);
    canvas.width = cfg.cellSize;
    canvas.height = cfg.cellSize;
    ctx.clearRect(0, 0, cfg.cellSize, cfg.cellSize);
    ctx.imageSmoothingEnabled = false;
    if (!img) return;

    ctx.drawImage(
      img,
      col * cfg.cellSize,
      row * cfg.cellSize,
      cfg.cellSize,
      cfg.cellSize,
      0,
      0,
      cfg.cellSize,
      cfg.cellSize,
    );
  }, [sheet, col, row]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}
