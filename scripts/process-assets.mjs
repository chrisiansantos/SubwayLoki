import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'Sprites');
const OUT_DIR = path.join(ROOT, 'public', 'assets');

/**
 * Determina si un pixel corresponde al fondo blanco solido (con margen por compresion JPEG).
 */
function isExteriorWhite(r, g, b) {
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return min >= 224 && max - min <= 24;
}

/**
 * Determina si un pixel corresponde a un hueco interior puramente blanco (solo para celdas con huecos).
 */
function isStrictHoleWhite(r, g, b) {
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return min >= 242 && max - min <= 10;
}

/**
 * Flood-fill BFS desde los bordes exteriores para quitar fondo blanco sin tocar blancos internos
 * (pelaje blanco de Loki, hueso, brillo de lentes, panoleta confeti, etc.).
 */
/**
 * Elimina pequenos artefactos desconectados (ruido JPEG suelto de pocos pixeles) en hojas de personajes.
 */
function removeTinySpecks(rgba, width, height, maxSpeckPixels = 28) {
  const total = width * height;
  const visited = new Uint8Array(total);
  const comp = new Int32Array(total);
  for (let start = 0; start < total; start++) {
    if (visited[start] || rgba[start * 4 + 3] === 0) continue;
    let h = 0;
    let t = 0;
    visited[start] = 1;
    comp[t++] = start;
    while (h < t) {
      const p = comp[h++];
      const x = p % width;
      const y = (p - x) / width;
      const ns = [
        x > 0 ? p - 1 : -1,
        x + 1 < width ? p + 1 : -1,
        y > 0 ? p - width : -1,
        y + 1 < height ? p + width : -1,
      ];
      for (const n of ns) {
        if (n >= 0 && !visited[n] && rgba[n * 4 + 3] > 0) {
          visited[n] = 1;
          comp[t++] = n;
        }
      }
    }
    if (t <= maxSpeckPixels) {
      for (let k = 0; k < t; k++) {
        rgba[comp[k] * 4 + 3] = 0;
      }
    }
  }
}

function removeBackgroundFloodFill(rgba, width, height, options = {}) {
  const {
    peelPasses = 3,
    removeInteriorHoles = false,
    minHolePixels = 120,
    holeMaxY = height,
    logoPaleHoles = false,
  } = options;
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x, y) => {
    const p = y * width + x;
    if (visited[p]) return;
    const i = p * 4;
    if (isExteriorWhite(rgba[i], rgba[i + 1], rgba[i + 2])) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushIfBg(0, y);
    pushIfBg(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    rgba[p * 4 + 3] = 0;
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) pushIfBg(x - 1, y);
    if (x + 1 < width) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y + 1 < height) pushIfBg(x, y + 1);
  }

  // Opcional: remover huecos cerrados puramente blancos (ej. centro de collares, asa de bolso, banca, logo)
  const isHoleCandidate = (r, g, b) => {
    if (logoPaleHoles) {
      // El logo no tiene relleno blanco puro (solo amarillo/naranja/morado/rojo/cian vivo)
      const min = Math.min(r, g, b);
      return min >= 216 && r >= 214 && g >= 224;
    }
    return isStrictHoleWhite(r, g, b);
  };

  if (removeInteriorHoles) {
    const holeVis = new Uint8Array(total);
    const comp = new Int32Array(total);
    for (let start = 0; start < total; start++) {
      if (holeVis[start] || rgba[start * 4 + 3] === 0) continue;
      const i0 = start * 4;
      if (!isHoleCandidate(rgba[i0], rgba[i0 + 1], rgba[i0 + 2])) continue;

      let ch = 0;
      let ct = 0;
      holeVis[start] = 1;
      comp[ct++] = start;
      let brightSum = 0;
      while (ch < ct) {
        const p = comp[ch++];
        const i = p * 4;
        brightSum += (rgba[i] + rgba[i + 1] + rgba[i + 2]) / 3;
        const x = p % width;
        const y = (p - x) / width;
        const neighbors = [
          x > 0 ? p - 1 : -1,
          x + 1 < width ? p + 1 : -1,
          y > 0 ? p - width : -1,
          y + 1 < height ? p + width : -1,
        ];
        for (const n of neighbors) {
          if (n < 0 || holeVis[n] || rgba[n * 4 + 3] === 0) continue;
          const ni = n * 4;
          if (isHoleCandidate(rgba[ni], rgba[ni + 1], rgba[ni + 2])) {
            holeVis[n] = 1;
            comp[ct++] = n;
          }
        }
      }
      // Solo borrar si es una region blanca pura real dentro de holeMaxY
      let maxCompY = 0;
      for (let k = 0; k < ct; k++) {
        const py = Math.floor(comp[k] / width);
        if (py > maxCompY) maxCompY = py;
      }
      const minAvg = logoPaleHoles ? 228 : 246;
      if (ct >= minHolePixels && brightSum / ct >= minAvg && maxCompY <= holeMaxY) {
        for (let k = 0; k < ct; k++) {
          rgba[comp[k] * 4 + 3] = 0;
        }
      }
    }
  }

  // Anti-halo: pelar anillos de ringing JPEG claros/desaturados adyacentes a transparente
  for (let pass = 0; pass < peelPasses; pass++) {
    const toClear = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        const i = p * 4;
        if (rgba[i + 3] === 0) continue;
        const touchesZero =
          rgba[(p - 1) * 4 + 3] === 0 ||
          rgba[(p + 1) * 4 + 3] === 0 ||
          rgba[(p - width) * 4 + 3] === 0 ||
          rgba[(p + width) * 4 + 3] === 0;
        if (!touchesZero) continue;

        const r = rgba[i];
        const g = rgba[i + 1];
        const b = rgba[i + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if ((lum >= 185 && sat <= 30) || (lum >= 150 && sat <= 18)) {
          toClear.push(p);
        }
      }
    }
    for (const p of toClear) {
      rgba[p * 4 + 3] = 0;
    }
  }
}

function findBands(profile, minGap = 20) {
  const bands = [];
  let inBand = false;
  let start = 0;
  let gap = 0;
  for (let i = 0; i < profile.length; i++) {
    if (profile[i] > 0) {
      if (!inBand) {
        start = i;
        inBand = true;
      }
      gap = 0;
    } else if (inBand) {
      gap++;
      if (gap >= minGap) {
        bands.push([start, i - gap]);
        inBand = false;
      }
    }
  }
  if (inBand) bands.push([start, profile.length - 1 - gap]);
  return bands;
}

/**
 * Detecta bounding boxes reales por proyeccion de pixeles visibles (sin depender de cortes rigidos).
 */
function detectGridBoxes(rgba, width, height, expectedCols, expectedRows, rowGap = 20, colGap = 50) {
  const rowProf = new Int32Array(height);
  for (let y = 0; y < height; y++) {
    let cnt = 0;
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] > 0) cnt++;
    }
    rowProf[y] = cnt;
  }
  const rowBands = findBands(rowProf, rowGap);
  if (rowBands.length !== expectedRows) {
    throw new Error(`Esperadas ${expectedRows} filas, detectadas ${rowBands.length}`);
  }

  const boxes = [];
  for (let r = 0; r < rowBands.length; r++) {
    const [y0, y1] = rowBands[r];
    const colProf = new Int32Array(width);
    for (let x = 0; x < width; x++) {
      let cnt = 0;
      for (let y = y0; y <= y1; y++) {
        if (rgba[(y * width + x) * 4 + 3] > 0) cnt++;
      }
      colProf[x] = cnt;
    }
    const colBands = findBands(colProf, colGap);
    if (colBands.length !== expectedCols) {
      throw new Error(`Fila ${r}: esperadas ${expectedCols} columnas, detectadas ${colBands.length}`);
    }
    for (let c = 0; c < colBands.length; c++) {
      const [x0, x1] = colBands[c];
      let ty0 = y1;
      let ty1 = y0;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (rgba[(y * width + x) * 4 + 3] > 0) {
            if (y < ty0) ty0 = y;
            if (y > ty1) ty1 = y;
          }
        }
      }
      boxes.push({ col: c, row: r, x: x0, y: ty0, w: x1 - x0 + 1, h: ty1 - ty0 + 1 });
    }
  }
  return boxes;
}

function cropRgba(rgba, srcW, box) {
  const out = Buffer.alloc(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    const srcStart = ((box.y + y) * srcW + box.x) * 4;
    const dstStart = y * box.w * 4;
    rgba.copy(out, dstStart, srcStart, srcStart + box.w * 4);
  }
  return out;
}

/**
 * Redimensiona un sprite RGBA y aplica alpha binario duro para nitidez 16-bit sin halo gris.
 */
async function resizeHardAlpha(buf, w, h, targetW, targetH, useNearest = false) {
  const { data, info } = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .resize(targetW, targetH, {
      kernel: useNearest ? sharp.kernel.nearest : sharp.kernel.lanczos3,
      fit: 'fill',
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 135) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    } else {
      data[i + 3] = 255;
    }
  }
  return { data, width: info.width, height: info.height };
}

function blitIntoSheet(sheet, sheetW, sprite, spW, spH, dstX, dstY) {
  for (let y = 0; y < spH; y++) {
    const sy = dstY + y;
    if (sy < 0) continue;
    for (let x = 0; x < spW; x++) {
      const sx = dstX + x;
      if (sx < 0 || sx >= sheetW) continue;
      const si = (y * spW + x) * 4;
      if (sprite[si + 3] === 0) continue;
      const di = (sy * sheetW + sx) * 4;
      sheet[di] = sprite[si];
      sheet[di + 1] = sprite[si + 1];
      sheet[di + 2] = sprite[si + 2];
      sheet[di + 3] = sprite[si + 3];
    }
  }
}

/**
 * Procesa una hoja de sprites: quita fondo, detecta cada celda real, normaliza escala/alineacion
 * y empaqueta una hoja uniforme 100% limpia y ligera.
 */
async function processSpriteSheet(config) {
  const {
    srcFile,
    outRelPath,
    cols,
    rows,
    cellSize,
    padding = 6,
    rowGap = 20,
    colGap = 50,
    align = 'center', // 'center' | 'bottom' | 'bottom-per-row0'
    uniformScale = false,
    preserveJumpOffset = false,
    interiorHoleCells = [], // array de "col,row" o 'all'
    stripSpecks = false,
    minHolePixels = 120,
  } = config;

  const { data, info } = await sharp(path.join(SRC_DIR, srcFile))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  removeBackgroundFloodFill(data, width, height, {
    peelPasses: 3,
    removeInteriorHoles: interiorHoleCells === 'all',
    minHolePixels,
  });

  if (stripSpecks) {
    removeTinySpecks(data, width, height, 45);
  }

  const boxes = detectGridBoxes(data, width, height, cols, rows, rowGap, colGap);

  // Limpieza selectiva de huecos interiores por celda especifica
  if (Array.isArray(interiorHoleCells) && interiorHoleCells.length > 0) {
    const holeMap = new Map();
    for (const entry of interiorHoleCells) {
      if (typeof entry === 'string') holeMap.set(entry, {});
      else holeMap.set(entry.key, entry);
    }
    for (const box of boxes) {
      const cfg = holeMap.get(`${box.col},${box.row}`);
      if (!cfg) continue;
      const cellBuf = cropRgba(data, width, box);
      removeBackgroundFloodFill(cellBuf, box.w, box.h, {
        peelPasses: 2,
        removeInteriorHoles: true,
        minHolePixels: cfg.minHolePixels ?? 120,
        holeMaxY: cfg.maxYRatio ? Math.round(box.h * cfg.maxYRatio) : box.h,
      });
      // Copiar de vuelta
      for (let y = 0; y < box.h; y++) {
        const dstStart = ((box.y + y) * width + box.x) * 4;
        const srcStart = y * box.w * 4;
        cellBuf.copy(data, dstStart, srcStart, srcStart + box.w * 4);
      }
    }
  }

  const maxBoxDim = Math.max(...boxes.map((b) => Math.max(b.w, b.h)));
  const maxGroundY = Math.max(...boxes.slice(0, 3).map((b) => b.y + b.h));
  const usable = cellSize - padding * 2;
  const sharedScale = usable / maxBoxDim;

  const sheetW = cols * cellSize;
  const sheetH = rows * cellSize;
  const sheet = Buffer.alloc(sheetW * sheetH * 4);
  const cellMeta = [];

  for (const box of boxes) {
    const cellBuf = cropRgba(data, width, box);
    const scale = uniformScale ? sharedScale : usable / Math.max(box.w, box.h);
    const tw = Math.max(1, Math.round(box.w * scale));
    const th = Math.max(1, Math.round(box.h * scale));
    const resized = await resizeHardAlpha(cellBuf, box.w, box.h, tw, th, false);

    const cellOriginX = box.col * cellSize;
    const cellOriginY = box.row * cellSize;
    const dstX = cellOriginX + Math.round((cellSize - tw) / 2);

    let dstY;
    const useBottom = align === 'bottom' || (align === 'bottom-per-row0' && box.row === 0);
    if (useBottom) {
      let lift = 0;
      if (preserveJumpOffset && box.col === 3) {
        const diffPx = Math.max(0, maxGroundY - (box.y + box.h));
        lift = Math.min(Math.round(diffPx * scale), Math.round(cellSize * 0.14));
      }
      dstY = cellOriginY + cellSize - padding - th - lift;
    } else {
      dstY = cellOriginY + Math.round((cellSize - th) / 2);
    }

    blitIntoSheet(sheet, sheetW, resized.data, tw, th, dstX, dstY);
    cellMeta.push({
      col: box.col,
      row: box.row,
      w: tw,
      h: th,
      offsetX: dstX - cellOriginX,
      offsetY: dstY - cellOriginY,
    });
  }

  const outPath = path.join(OUT_DIR, outRelPath);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await sharp(sheet, { raw: { width: sheetW, height: sheetH, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(outPath);

  const stat = await fs.stat(outPath);
  console.log(
    `[OK] ${outRelPath.padEnd(40)} ${sheetW}x${sheetH} (${cols}x${rows} @ ${cellSize}px) -> ${(stat.size / 1024).toFixed(1)} KB`
  );
  return { cols, rows, cellSize, width: sheetW, height: sheetH, cells: cellMeta };
}

/**
 * Genera spritesheet 1x4 de carrera/salto a partir de la vista de espalda (col 1, row 0)
 * de los outfits turnaround (Jeans y Psicologa) para que corran y salten con animacion viva 16-bit.
 */
async function synthesizeOutfitRunSheet(turnaroundRelPath, outRelPath, cellSize = 128) {
  const { data, info } = await sharp(path.join(OUT_DIR, turnaroundRelPath))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width } = info;
  // Vista de espalda es celda (1,0)
  const backBox = { x: cellSize, y: 0, w: cellSize, h: cellSize };
  const back = cropRgba(data, width, backBox);

  // Detectar limite superior e inferior del personaje dentro de la celda 128x128
  let minY = cellSize;
  let maxY = 0;
  let minX = cellSize;
  let maxX = 0;
  for (let y = 0; y < cellSize; y++) {
    for (let x = 0; x < cellSize; x++) {
      if (back[(y * cellSize + x) * 4 + 3] > 0) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  const spriteH = maxY - minY + 1;
  const midX = Math.round((minX + maxX) / 2);
  const legSplitY = minY + Math.round(spriteH * 0.72);
  // Mantener armSplitY estrictamente debajo del cabello para que nunca se cizallen puntas del pelo
  const armSplitY = minY + Math.round(spriteH * 0.64);

  const sheetW = cellSize * 4;
  const sheetH = cellSize;
  const sheet = Buffer.alloc(sheetW * sheetH * 4);

  // 4 frames: 0=paso izq, 1=paso medio, 2=paso der, 3=salto
  // Nunca separar piernas hacia abajo ni brazos hacia afuera dejando huecos transparentes
  const frames = [
    { bodyDy: -2, leftLegDy: -7, rightLegDy: -1, leftArmDy: -4, rightArmDy: -1, jump: false },
    { bodyDy: 0, leftLegDy: 0, rightLegDy: 0, leftArmDy: 0, rightArmDy: 0, jump: false },
    { bodyDy: -2, leftLegDy: -1, rightLegDy: -7, leftArmDy: -1, rightArmDy: -4, jump: false },
    { bodyDy: -9, leftLegDy: -13, rightLegDy: -11, leftArmDy: -12, rightArmDy: -12, jump: true },
  ];

  const legOverlap = 6; // solape interno hacia arriba para que nunca exista costura en la cadera

  for (let f = 0; f < 4; f++) {
    const cfg = frames[f];
    const frameBuf = Buffer.alloc(cellSize * cellSize * 4);

    // 1. Pintar piernas (con solape hacia la cadera para 0 huecos)
    for (let y = legSplitY - legOverlap; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const si = (y * cellSize + x) * 4;
        if (back[si + 3] === 0) continue;
        const isLeft = x < midX;
        const dy = isLeft ? cfg.leftLegDy : cfg.rightLegDy;
        const ty = y + dy;
        const tx = x;
        if (tx >= 0 && tx < cellSize && ty >= 0 && ty < cellSize) {
          const di = (ty * cellSize + tx) * 4;
          frameBuf[di] = back[si];
          frameBuf[di + 1] = back[si + 1];
          frameBuf[di + 2] = back[si + 2];
          frameBuf[di + 3] = back[si + 3];
        }
      }
    }

    // 2. Pintar torso, cabeza y brazos encima (sin separar brazos en X)
    const armOuterL = minX + Math.round((maxX - minX) * 0.24);
    const armOuterR = maxX - Math.round((maxX - minX) * 0.24);
    for (let y = minY; y < legSplitY + 2; y++) {
      for (let x = minX; x <= maxX; x++) {
        const si = (y * cellSize + x) * 4;
        if (back[si + 3] === 0) continue;
        let dy = cfg.bodyDy;
        if (y >= armSplitY) {
          if (x <= armOuterL) {
            dy = cfg.leftArmDy;
          } else if (x >= armOuterR) {
            dy = cfg.rightArmDy;
          }
        }
        const ty = y + dy;
        const tx = x;
        if (tx >= 0 && tx < cellSize && ty >= 0 && ty < cellSize) {
          const di = (ty * cellSize + tx) * 4;
          frameBuf[di] = back[si];
          frameBuf[di + 1] = back[si + 1];
          frameBuf[di + 2] = back[si + 2];
          frameBuf[di + 3] = back[si + 3];
        }
      }
    }

    // En frame de salto (3), ensanchar ligeramente las manos 2px con relleno continuo (sin hueco)
    if (cfg.jump) {
      for (let y = armSplitY + 2; y < legSplitY; y++) {
        const ty = y + cfg.leftArmDy;
        if (ty < 0 || ty >= cellSize) continue;
        // Duplicar borde externo izquierdo/derecho 2px hacia afuera
        for (let x = minX; x <= armOuterL; x++) {
          const si = (y * cellSize + x) * 4;
          if (back[si + 3] > 0) {
            for (let shift = 1; shift <= 2; shift++) {
              const tx = x - shift;
              if (tx >= 0) {
                const di = (ty * cellSize + tx) * 4;
                frameBuf[di] = back[si];
                frameBuf[di + 1] = back[si + 1];
                frameBuf[di + 2] = back[si + 2];
                frameBuf[di + 3] = 255;
              }
            }
            break;
          }
        }
        for (let x = maxX; x >= armOuterR; x--) {
          const si = (y * cellSize + x) * 4;
          if (back[si + 3] > 0) {
            for (let shift = 1; shift <= 2; shift++) {
              const tx = x + shift;
              if (tx < cellSize) {
                const di = (ty * cellSize + tx) * 4;
                frameBuf[di] = back[si];
                frameBuf[di + 1] = back[si + 1];
                frameBuf[di + 2] = back[si + 2];
                frameBuf[di + 3] = 255;
              }
            }
            break;
          }
        }
      }
    }

    blitIntoSheet(sheet, sheetW, frameBuf, cellSize, cellSize, f * cellSize, 0);
  }

  const outPath = path.join(OUT_DIR, outRelPath);
  await sharp(sheet, { raw: { width: sheetW, height: sheetH, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(outPath);
  const stat = await fs.stat(outPath);
  console.log(`[OK] ${outRelPath.padEnd(40)} ${sheetW}x${sheetH} (synthesized 1x4) -> ${(stat.size / 1024).toFixed(1)} KB`);
}

async function processLogo() {
  const { data, info } = await sharp(path.join(SRC_DIR, 'SubwayLoki_Logo.jpg'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  removeBackgroundFloodFill(data, width, height, {
    peelPasses: 3,
    removeInteriorHoles: true,
    minHolePixels: 10,
    logoPaleHoles: true,
  });

  // Limpiar cualquier residuo de dither palido blanco/cian-hielo atrapado bajo las letras (el logo no usa blanco)
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r >= 185 && g >= 215 && b >= 225) {
      data[i + 3] = 0;
    }
  }

  // Bounding box ajustado
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const box = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  const cropped = cropRgba(data, width, box);
  const targetW = 640;
  const targetH = Math.round((box.h / box.w) * targetW);
  const resized = await resizeHardAlpha(cropped, box.w, box.h, targetW, targetH, false);

  const outPath = path.join(OUT_DIR, 'screens', 'logo.png');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await sharp(resized.data, { raw: { width: targetW, height: targetH, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(outPath);
  const stat = await fs.stat(outPath);
  console.log(`[OK] ${'screens/logo.png'.padEnd(40)} ${targetW}x${targetH} -> ${(stat.size / 1024).toFixed(1)} KB`);
}

async function processRoadBackground() {
  // Recortar en el periodo exacto de repeticion vertical (dy=1383) y suavizar 16px de costura
  const tileH = 1383;
  const { data, info } = await sharp(path.join(SRC_DIR, 'Escenario_Principal.jpg'))
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width } = info;
  const outBuf = Buffer.alloc(width * tileH * 3);
  data.copy(outBuf, 0, 0, width * tileH * 3);

  // Mezcla sutil de 16 filas en el empalme inferior con las filas posteriores a tileH para costura 100% invisible
  const blendRows = 16;
  for (let r = 0; r < blendRows; r++) {
    const t = r / blendRows; // 0 -> 1 al llegar al borde inferior
    const yDst = tileH - blendRows + r;
    const ySrcWrap = r; // fila superior que vendra despues
    for (let x = 0; x < width; x++) {
      const iDst = (yDst * width + x) * 3;
      const iWrap = (ySrcWrap * width + x) * 3;
      outBuf[iDst] = Math.round(outBuf[iDst] * (1 - t) + data[iWrap] * t);
      outBuf[iDst + 1] = Math.round(outBuf[iDst + 1] * (1 - t) + data[iWrap + 1] * t);
      outBuf[iDst + 2] = Math.round(outBuf[iDst + 2] * (1 - t) + data[iWrap + 2] * t);
    }
  }

  const targetW = 540;
  const targetH = Math.round((tileH / width) * targetW);
  const outPath = path.join(OUT_DIR, 'backgrounds', 'bucaramanga_road.webp');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await sharp(outBuf, { raw: { width, height: tileH, channels: 3 } })
    .resize(targetW, targetH, { kernel: sharp.kernel.lanczos3 })
    .webp({ quality: 86, effort: 6 })
    .toFile(outPath);
  const stat = await fs.stat(outPath);
  console.log(`[OK] ${'backgrounds/bucaramanga_road.webp'.padEnd(40)} ${targetW}x${targetH} -> ${(stat.size / 1024).toFixed(1)} KB`);
}

async function processHomeAndGameOverScreens() {
  // 1. Pantalla_Inicio -> limpiar logo superior "Bucaramanga SubwayLoki" + gotas cian
  //    usando una mascara dilatada exclusiva de hojas de palmera (conserva palmeras + contornos oscuros,
  //    pero NUNCA protege las esquinas naranja/morado/cian del viejo logo!)
  const home = await sharp(path.join(SRC_DIR, 'Pantalla_Inicio.jpg'))
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: hw, height: hh } = home.info;
  const cleanHome = Buffer.from(home.data);

  // Construir mascara de palmeras: pixeles verdes en los costados abajo de y=560
  const palmSeed = new Uint8Array(hw * hh);
  for (let y = 560; y < 1160; y++) {
    for (let x = 0; x < hw; x++) {
      if (x >= 350 && x < hw - 350) continue;
      const i = (y * hw + x) * 3;
      const r = home.data[i];
      const g = home.data[i + 1];
      const b = home.data[i + 2];
      // Hojas verdes/oliva de las palmeras (nunca cian ni naranja del logo)
      if (g >= r - 10 && g > b + 18 && g > 65 && r < 190 && b < 130) {
        palmSeed[y * hw + x] = 1;
      }
    }
  }

  // Dilatar 14px para incluir el contorno #24192e de las palmeras, rechazando pixeles del viejo logo
  const isForbiddenLogoColor = (r, g, b) => {
    // Cian vivo del splash
    if (b > 152 && g > 135 && r < 135) return true;
    // Amarillo / naranja / rojo brillante de las letras S / i
    if (r > 175 && b < 95 && r > g + 8) return true;
    if (r > 210 && g > 150 && b < 95) return true;
    // Extrusion morada saturada del logo
    if (r >= 62 && r <= 145 && g <= 68 && b >= 98) return true;
    return false;
  };

  const palmKeepMask = new Uint8Array(palmSeed);
  const dilateRadius = 14;
  for (let y = 545; y < 1160; y++) {
    for (let x = 0; x < hw; x++) {
      if (x >= 365 && x < hw - 365) continue;
      if (!palmSeed[y * hw + x]) continue;
      const y0 = Math.max(545, y - dilateRadius);
      const y1 = Math.min(1159, y + dilateRadius);
      const x0 = Math.max(0, x - dilateRadius);
      const x1 = Math.min(hw - 1, x + dilateRadius);
      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          const ni = (ny * hw + nx) * 3;
          if (!isForbiddenLogoColor(home.data[ni], home.data[ni + 1], home.data[ni + 2])) {
            palmKeepMask[ny * hw + nx] = 1;
          }
        }
      }
    }
  }

  // Muestrear cielo limpio desde los bordes intactos (x=4..18, limpio hasta y=600) y degradar suavemente a y=725
  const edgeSky = new Array(920);
  const topSunsetColor = [196, 114, 141];
  for (let y = 0; y < 920; y++) {
    const sy = Math.min(y, 595);
    let rS = 0, gS = 0, bS = 0, n = 0;
    for (let sx = 4; sx <= 18; sx += 2) {
      for (const x of [sx, hw - 1 - sx]) {
        const i = (sy * hw + x) * 3;
        rS += home.data[i];
        gS += home.data[i + 1];
        bS += home.data[i + 2];
        n++;
      }
    }
    let sr = Math.round(rS / n);
    let sg = Math.round(gS / n);
    let sb = Math.round(bS / n);
    if (y > 595) {
      const t = Math.min(1, (y - 595) / 140);
      sr = Math.round(sr + (topSunsetColor[0] - sr) * t);
      sg = Math.round(sg + (topSunsetColor[1] - sg) * t);
      sb = Math.round(sb + (topSunsetColor[2] - sb) * t);
    }
    edgeSky[y] = [sr, sg, sb];
  }

  // Paso A: y=0..695 cielo limpio en TODO el ancho x=0..hw (protegiendo exclusivamente palmKeepMask)
  for (let y = 0; y < 695; y++) {
    const [sr, sg, sb] = edgeSky[y];
    for (let x = 0; x < hw; x++) {
      if (palmKeepMask[y * hw + x]) continue;
      const i = (y * hw + x) * 3;
      cleanHome[i] = sr;
      cleanHome[i + 1] = sg;
      cleanHome[i + 2] = sb;
    }
  }

  // Paso B: y=695..895 limpiar gotas cian y restos oscuros del logo en TODO el ancho fuera de palmKeepMask
  for (let y = 695; y < 895; y++) {
    const mask = new Uint8Array(hw);
    for (let x = 0; x < hw; x++) {
      if (palmKeepMask[y * hw + x]) continue;
      const i = (y * hw + x) * 3;
      const r = cleanHome[i];
      const g = cleanHome[i + 1];
      const b = cleanHome[i + 2];
      // Nubes/cielo calido intacto del atardecer
      const isCleanWarm = r >= 152 && r > b + 6 && !(b > 150 && g > 135 && r < 145);
      if (!isCleanWarm) {
        mask[x] = 1;
      }
    }
    const dilated = new Uint8Array(mask);
    for (let x = 0; x < hw; x++) {
      if (!mask[x]) continue;
      for (let d = -8; d <= 8; d++) {
        const nx = x + d;
        if (nx >= 0 && nx < hw && !palmKeepMask[y * hw + nx]) {
          dilated[nx] = 1;
        }
      }
    }

    const [fbR, fbG, fbB] = edgeSky[y];
    let x = 0;
    while (x < hw) {
      if (!dilated[x]) {
        x++;
        continue;
      }
      const s = x;
      while (x < hw && dilated[x]) x++;
      const e = x - 1;
      const hasL = s > 0 && !palmKeepMask[y * hw + (s - 1)];
      const hasR = e + 1 < hw && !palmKeepMask[y * hw + (e + 1)];
      const li = (y * hw + Math.max(0, s - 1)) * 3;
      const ri = (y * hw + Math.min(hw - 1, e + 1)) * 3;
      const lr = hasL ? cleanHome[li] : fbR;
      const lg = hasL ? cleanHome[li + 1] : fbG;
      const lb = hasL ? cleanHome[li + 2] : fbB;
      const rr = hasR ? cleanHome[ri] : fbR;
      const rg = hasR ? cleanHome[ri + 1] : fbG;
      const rb = hasR ? cleanHome[ri + 2] : fbB;
      const span = Math.max(1, e - s + 1);
      for (let k = s; k <= e; k++) {
        const t = (k - s) / span;
        const ki = (y * hw + k) * 3;
        cleanHome[ki] = Math.round(lr * (1 - t) + rr * t);
        cleanHome[ki + 1] = Math.round(lg * (1 - t) + rg * t);
        cleanHome[ki + 2] = Math.round(lb * (1 - t) + rb * t);
      }
    }
  }

  // Blend vertical suave en y=682..706 entre cielo limpio y nubes del atardecer
  for (let y = 682; y < 706; y++) {
    const t = (y - 682) / 24;
    const [sr, sg, sb] = edgeSky[y];
    for (let x = 0; x < hw; x++) {
      if (palmKeepMask[y * hw + x]) continue;
      const i = (y * hw + x) * 3;
      cleanHome[i] = Math.round(sr * (1 - t) + cleanHome[i] * t);
      cleanHome[i + 1] = Math.round(sg * (1 - t) + cleanHome[i + 1] * t);
      cleanHome[i + 2] = Math.round(sb * (1 - t) + cleanHome[i + 2] * t);
    }
  }

  // En el borde inferior (y=2210..2720) donde estan "TAP TO PLAY" y la barra gris dibujada,
  // fundir suavemente a #1b1630 desde y=2210 para 0 texto fantasma bajo el boton real
  for (let y = 2210; y < hh; y++) {
    const t = Math.min(1, Math.max(0, (y - 2210) / 145));
    const smooth = t * t * (3 - 2 * t);
    for (let x = 0; x < hw; x++) {
      const i = (y * hw + x) * 3;
      cleanHome[i] = Math.round(cleanHome[i] * (1 - smooth) + 27 * smooth);
      cleanHome[i + 1] = Math.round(cleanHome[i + 1] * (1 - smooth) + 22 * smooth);
      cleanHome[i + 2] = Math.round(cleanHome[i + 2] * (1 - smooth) + 48 * smooth);
    }
  }

  const homeOut = path.join(OUT_DIR, 'screens', 'home_bg.webp');
  await fs.mkdir(path.dirname(homeOut), { recursive: true });
  await sharp(cleanHome, { raw: { width: hw, height: hh, channels: 3 } })
    .resize(540, 960, { kernel: sharp.kernel.lanczos3 })
    .webp({ quality: 86, effort: 6 })
    .toFile(homeOut);
  const homeStat = await fs.stat(homeOut);
  console.log(`[OK] ${'screens/home_bg.webp'.padEnd(40)} 540x960 -> ${(homeStat.size / 1024).toFixed(1)} KB`);

  // 2. SubwayLoki_GameOver -> 540x960 WebP nitido
  const goOut = path.join(OUT_DIR, 'screens', 'gameover_bg.webp');
  await sharp(path.join(SRC_DIR, 'SubwayLoki_GameOver.jpg'))
    .resize(540, 960, { kernel: sharp.kernel.lanczos3 })
    .webp({ quality: 86, effort: 6 })
    .toFile(goOut);
  const goStat = await fs.stat(goOut);
  console.log(`[OK] ${'screens/gameover_bg.webp'.padEnd(40)} 540x960 -> ${(goStat.size / 1024).toFixed(1)} KB`);
}

async function optimizePwaIcons() {
  const srcPath = path.join(SRC_DIR, 'SubwayLoki_Icono_App.jpg');
  const meta = await sharp(srcPath).metadata();
  // Margen 6.5% conserva cielo azul limpio alrededor de la huellita dorada
  const margin = Math.round(meta.width * 0.065);
  const cropSize = meta.width - margin * 2;

  // Extraer cuadrado base y rellenar SOLO los 4 micro-triangulos blancos de esquinas redondeadas
  // con el color de cielo/pasto adyacente para 0 esquinas blancas y 0 recorte de huellita
  const { data: baseRaw } = await sharp(srcPath)
    .extract({ left: margin, top: margin, width: cropSize, height: cropSize })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cornerVis = new Uint8Array(cropSize * cropSize);
  const q = new Int32Array(cropSize * cropSize);
  let qh = 0;
  let qt = 0;
  const trySeed = (x, y) => {
    const p = y * cropSize + x;
    if (cornerVis[p]) return;
    const i = p * 3;
    if (isExteriorWhite(baseRaw[i], baseRaw[i + 1], baseRaw[i + 2])) {
      cornerVis[p] = 1;
      q[qt++] = p;
    }
  };
  // Sembrar desde las 4 esquinas exteriores (hasta 14% de cada borde)
  const cornerSpan = Math.round(cropSize * 0.14);
  for (let k = 0; k < cornerSpan; k++) {
    trySeed(k, 0);
    trySeed(cropSize - 1 - k, 0);
    trySeed(0, k);
    trySeed(cropSize - 1, k);
    trySeed(k, cropSize - 1);
    trySeed(cropSize - 1 - k, cropSize - 1);
    trySeed(0, cropSize - 1 - k);
    trySeed(cropSize - 1, cropSize - 1 - k);
  }
  while (qh < qt) {
    const p = q[qh++];
    const x = p % cropSize;
    const y = (p - x) / cropSize;
    // Limitar flood-fill a las 4 zonas de esquina para nunca tocar el pecho blanco de Loki
    const inCornerZone =
      (x < cornerSpan || x >= cropSize - cornerSpan) &&
      (y < cornerSpan || y >= cropSize - cornerSpan);
    if (!inCornerZone) continue;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < cropSize) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < cropSize) trySeed(x, y + 1);
  }
  // Rellenar cada pixel blanco de esquina con el primer pixel sano hacia el interior en su misma fila
  for (let y = 0; y < cropSize; y++) {
    for (let x = 0; x < cropSize; x++) {
      const p = y * cropSize + x;
      if (!cornerVis[p]) continue;
      const dir = x < cropSize / 2 ? 1 : -1;
      let sx = x + dir;
      while (sx >= 0 && sx < cropSize && cornerVis[y * cropSize + sx]) {
        sx += dir;
      }
      // Evitar borde gris JPEG avanzando 6px mas hacia el cielo/fondo limpio
      sx = Math.max(0, Math.min(cropSize - 1, sx + dir * 6));
      const si = (y * cropSize + sx) * 3;
      const di = p * 3;
      baseRaw[di] = baseRaw[si];
      baseRaw[di + 1] = baseRaw[si + 1];
      baseRaw[di + 2] = baseRaw[si + 2];
    }
  }

  const targets = [
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
  ];

  const iconsDir = path.join(OUT_DIR, 'icons');
  await fs.mkdir(iconsDir, { recursive: true });
  for (const t of targets) {
    const outPath = path.join(iconsDir, t.name);
    await sharp(baseRaw, { raw: { width: cropSize, height: cropSize, channels: 3 } })
      .resize(t.size, t.size, { kernel: sharp.kernel.nearest })
      .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
      .toFile(outPath);
    const stat = await fs.stat(outPath);
    console.log(`[OK] ${('icons/' + t.name).padEnd(40)} ${t.size}x${t.size} -> ${(stat.size / 1024).toFixed(1)} KB`);
  }

  // Icono dedicado 512x512 maskable con zona segura W3C (78% centrado + bleed simetrico sin laser de huellita ni bandana!)
  const innerSize = 396;
  const pad = Math.round((512 - innerSize) / 2);
  const { data: innerRaw } = await sharp(baseRaw, {
    raw: { width: cropSize, height: cropSize, channels: 3 },
  })
    .resize(innerSize, innerSize, { kernel: sharp.kernel.nearest })
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Color cielo limpio superior (x=40, y=6) y suelo morado/oscuro limpio inferior (x=6, y=innerSize-2)
  const topSkyIdx = (6 * innerSize + 40) * 3;
  const topSky = [innerRaw[topSkyIdx], innerRaw[topSkyIdx + 1], innerRaw[topSkyIdx + 2]];
  const botGndIdx = ((innerSize - 2) * innerSize + 6) * 3;
  const botGnd = [innerRaw[botGndIdx], innerRaw[botGndIdx + 1], innerRaw[botGndIdx + 2]];

  const outBuf = Buffer.alloc(512 * 512 * 3);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const di = (y * 512 + x) * 3;
      const inX = x >= pad && x < pad + innerSize;
      const inY = y >= pad && y < pad + innerSize;
      if (inX && inY) {
        const si = ((y - pad) * innerSize + (x - pad)) * 3;
        outBuf[di] = innerRaw[si];
        outBuf[di + 1] = innerRaw[si + 1];
        outBuf[di + 2] = innerRaw[si + 2];
      } else if (y < pad) {
        // Cielo azul limpio arriba (nunca estira la huellita)
        outBuf[di] = topSky[0];
        outBuf[di + 1] = topSky[1];
        outBuf[di + 2] = topSky[2];
      } else if (y >= pad + innerSize) {
        // Borde inferior limpio (nunca estira la panoleta roja ni el pecho blanco)
        outBuf[di] = botGnd[0];
        outBuf[di + 1] = botGnd[1];
        outBuf[di + 2] = botGnd[2];
      } else {
        // Costados izquierdo y derecho: muestrear el borde izquierdo sano (x=4) simetrico en cada fila
        const sy = y - pad;
        const si = (sy * innerSize + 4) * 3;
        outBuf[di] = innerRaw[si];
        outBuf[di + 1] = innerRaw[si + 1];
        outBuf[di + 2] = innerRaw[si + 2];
      }
    }
  }

  const maskablePath = path.join(iconsDir, 'icon-512-maskable.png');
  await sharp(outBuf, { raw: { width: 512, height: 512, channels: 3 } })
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(maskablePath);
  const mStat = await fs.stat(maskablePath);
  console.log(`[OK] ${'icons/icon-512-maskable.png'.padEnd(40)} 512x512 (clean safe-zone) -> ${(mStat.size / 1024).toFixed(1)} KB`);

  const maskable192Path = path.join(iconsDir, 'icon-192-maskable.png');
  await sharp(outBuf, { raw: { width: 512, height: 512, channels: 3 } })
    .resize(192, 192, { kernel: sharp.kernel.nearest })
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(maskable192Path);
  const m192Stat = await fs.stat(maskable192Path);
  console.log(`[OK] ${'icons/icon-192-maskable.png'.padEnd(40)} 192x192 (clean safe-zone) -> ${(m192Stat.size / 1024).toFixed(1)} KB`);
}

/**
 * Construye una hoja 1x4 limpia para Psicologa UPB combinando su pose real corriendo de espalda
 * (Valentina_Personaje_Psicologa_corriendo.jpg celda 1,0), pose neutra (Valentina_Personaje_Psicologa.jpg celda 1,0),
 * zancada reflejada horizontalmente y salto elevado.
 */
async function buildPsicologaRunSheet(cellSize = 128) {
  const { data: runRaw, info: runInfo } = await sharp(
    path.join(SRC_DIR, 'Valentina_Personaje_Psicologa_corriendo.jpg'),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  removeBackgroundFloodFill(runRaw, runInfo.width, runInfo.height, { peelPasses: 3 });
  removeTinySpecks(runRaw, runInfo.width, runInfo.height, 45);
  const runBoxes = detectGridBoxes(runRaw, runInfo.width, runInfo.height, 2, 2, 10, 60);
  const runBackBox = runBoxes.find((b) => b.col === 1 && b.row === 0);

  const { data: idleRaw, info: idleInfo } = await sharp(
    path.join(SRC_DIR, 'Valentina_Personaje_Psicologa.jpg'),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  removeBackgroundFloodFill(idleRaw, idleInfo.width, idleInfo.height, { peelPasses: 3 });
  removeTinySpecks(idleRaw, idleInfo.width, idleInfo.height, 45);
  const idleBoxes = detectGridBoxes(idleRaw, idleInfo.width, idleInfo.height, 2, 2, 10, 60);
  const idleBackBox = idleBoxes.find((b) => b.col === 1 && b.row === 0);

  const padding = 6;
  const usable = cellSize - padding * 2;
  const maxDim = Math.max(runBackBox.w, runBackBox.h, idleBackBox.w, idleBackBox.h);
  const scale = usable / maxDim;

  const runCrop = cropRgba(runRaw, runInfo.width, runBackBox);
  const idleCrop = cropRgba(idleRaw, idleInfo.width, idleBackBox);

  const runResized = await resizeHardAlpha(
    runCrop,
    runBackBox.w,
    runBackBox.h,
    Math.round(runBackBox.w * scale),
    Math.round(runBackBox.h * scale),
  );
  const idleResized = await resizeHardAlpha(
    idleCrop,
    idleBackBox.w,
    idleBackBox.h,
    Math.round(idleBackBox.w * scale),
    Math.round(idleBackBox.h * scale),
  );

  // Espejar horizontalmente runResized para el paso opuesto (pierna contraria!)
  const flipped = Buffer.alloc(runResized.data.length);
  for (let y = 0; y < runResized.height; y++) {
    for (let x = 0; x < runResized.width; x++) {
      const si = (y * runResized.width + x) * 4;
      const di = (y * runResized.width + (runResized.width - 1 - x)) * 4;
      flipped[di] = runResized.data[si];
      flipped[di + 1] = runResized.data[si + 1];
      flipped[di + 2] = runResized.data[si + 2];
      flipped[di + 3] = runResized.data[si + 3];
    }
  }

  const sheetW = cellSize * 4;
  const sheetH = cellSize;
  const sheet = Buffer.alloc(sheetW * sheetH * 4);

  const place = (frameIdx, buf, w, h, liftY = 0) => {
    const dx = frameIdx * cellSize + Math.round((cellSize - w) / 2);
    const dy = cellSize - padding - h - liftY;
    blitIntoSheet(sheet, sheetW, buf, w, h, dx, dy);
  };

  place(0, runResized.data, runResized.width, runResized.height, 1);
  place(1, idleResized.data, idleResized.width, idleResized.height, 0);
  place(2, flipped, runResized.width, runResized.height, 1);
  place(3, runResized.data, runResized.width, runResized.height, 10);

  const outPath = path.join(OUT_DIR, 'sprites', 'valentina_psicologa_run_jump.png');
  await sharp(sheet, { raw: { width: sheetW, height: sheetH, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
    .toFile(outPath);
  const stat = await fs.stat(outPath);
  console.log(
    `[OK] ${'sprites/valentina_psicologa_run_jump.png'.padEnd(40)} ${sheetW}x${sheetH} (real back run 1x4) -> ${(stat.size / 1024).toFixed(1)} KB`,
  );
}

async function main() {
  console.log('=== SubwayLoki Pixel-Perfect Asset Pipeline v2 ===\n');

  const atlas = {};

  atlas.valentinaRunJump = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_corriendo_saltando.jpg',
    outRelPath: 'sprites/valentina_run_jump.png',
    cols: 4,
    rows: 1,
    cellSize: 128,
    padding: 4,
    rowGap: 30,
    colGap: 40,
    align: 'bottom',
    uniformScale: true,
    preserveJumpOffset: true,
    interiorHoleCells: 'all',
    minHolePixels: 16,
    stripSpecks: true,
  });

  atlas.valentinaJeansRunJump = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Jeans_Corriendo.jpg',
    outRelPath: 'sprites/valentina_jeans_run_jump.png',
    cols: 4,
    rows: 1,
    cellSize: 128,
    padding: 4,
    rowGap: 25,
    colGap: 40,
    align: 'bottom',
    uniformScale: true,
    preserveJumpOffset: true,
    stripSpecks: true,
  });

  atlas.valentinaCumpleRunJump = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Cumpleañera_Saltando.jpg',
    outRelPath: 'sprites/valentina_cumple_run_jump.png',
    cols: 4,
    rows: 1,
    cellSize: 128,
    padding: 4,
    rowGap: 25,
    colGap: 40,
    align: 'bottom',
    uniformScale: true,
    preserveJumpOffset: true,
    stripSpecks: true,
  });

  await buildPsicologaRunSheet(128);

  atlas.lokiRunJump = await processSpriteSheet({
    srcFile: 'Loki_Personaje_Corriendo_saltando.jpg',
    outRelPath: 'sprites/loki_run_jump.png',
    cols: 4,
    rows: 1,
    cellSize: 128,
    padding: 6,
    rowGap: 25,
    colGap: 35,
    align: 'bottom',
    uniformScale: true,
    preserveJumpOffset: true,
  });

  atlas.lokiActions = await processSpriteSheet({
    srcFile: 'Loki_Personaje_Corriendo_saltandoV2.jpg',
    outRelPath: 'sprites/loki_actions.png',
    cols: 4,
    rows: 1,
    cellSize: 128,
    padding: 6,
    rowGap: 25,
    colGap: 35,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaBase = await processSpriteSheet({
    srcFile: 'Valentina_Personaje.jpg',
    outRelPath: 'sprites/valentina_base.png',
    cols: 2,
    rows: 2,
    cellSize: 128,
    padding: 6,
    rowGap: 10,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
  });

  atlas.valentinaJeans = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Jeans.jpg',
    outRelPath: 'sprites/valentina_jeans.png',
    cols: 2,
    rows: 2,
    cellSize: 128,
    padding: 6,
    rowGap: 10,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
  });

  atlas.valentinaPsicologa = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Psicologa.jpg',
    outRelPath: 'sprites/valentina_psicologa.png',
    cols: 2,
    rows: 2,
    cellSize: 128,
    padding: 6,
    rowGap: 10,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaCumple = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Cumpleañerajpg.jpg',
    outRelPath: 'sprites/valentina_cumple.png',
    cols: 2,
    rows: 2,
    cellSize: 128,
    padding: 6,
    rowGap: 10,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.lokiTurnaround = await processSpriteSheet({
    srcFile: 'Loki_Personaje.jpg',
    outRelPath: 'sprites/loki_turnaround.png',
    cols: 2,
    rows: 2,
    cellSize: 128,
    padding: 8,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
  });

  // Hojas reales de Loki y Valentina (4 outfits x frente y espalda) vistiendo cada accesorio (4x3, escala uniforme y pies alineados!)
  atlas.lokiWearing = await processSpriteSheet({
    srcFile: 'Loki_Con_accesorios.jpg',
    outRelPath: 'sprites/loki_wearing.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 6,
    rowGap: 20,
    colGap: 50,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.lokiWearingBack = await processSpriteSheet({
    srcFile: 'Loki_Con_accesorios_espalda.jpg',
    outRelPath: 'sprites/loki_wearing_back.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 6,
    rowGap: 20,
    colGap: 50,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaWearing = await processSpriteSheet({
    srcFile: 'Valentina_Con_accesorios.jpg',
    outRelPath: 'sprites/valentina_wearing.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaWearingBack = await processSpriteSheet({
    srcFile: 'Valentina_Con_accesorios_espalda.jpg',
    outRelPath: 'sprites/valentina_wearing_back.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaJeansWearing = await processSpriteSheet({
    srcFile: 'Valentina_Con_accesorios_jean.jpg',
    outRelPath: 'sprites/valentina_jeans_wearing.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaJeansWearingBack = await processSpriteSheet({
    srcFile: 'Valentina_Con_accesorios_jean_espalda.jpg',
    outRelPath: 'sprites/valentina_jeans_wearing_back.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaPsicologaWearing = await processSpriteSheet({
    srcFile: 'Valentina_Con_accesorios_psicologa.jpg',
    outRelPath: 'sprites/valentina_psicologa_wearing.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
    interiorHoleCells: 'all',
    minHolePixels: 8,
  });

  atlas.valentinaPsicologaWearingBack = await processSpriteSheet({
    srcFile: 'Valentina_Con_accesorios_psicologa_espalda.jpg',
    outRelPath: 'sprites/valentina_psicologa_wearing_back.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaCumpleWearing = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Cumpleañera_con_accesorios.jpg',
    outRelPath: 'sprites/valentina_cumple_wearing.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  atlas.valentinaCumpleWearingBack = await processSpriteSheet({
    srcFile: 'Valentina_Personaje_Cumpleañera_con_accesorios_espalda.jpg',
    outRelPath: 'sprites/valentina_cumple_wearing_back.png',
    cols: 4,
    rows: 3,
    cellSize: 128,
    padding: 4,
    rowGap: 20,
    colGap: 60,
    align: 'bottom',
    uniformScale: true,
    stripSpecks: true,
  });

  // Obstaculos y coleccionables originales (4x2)
  atlas.obstacles = await processSpriteSheet({
    srcFile: 'SubwayLoki_Obstaculos.jpg',
    outRelPath: 'obstacles/obstacles_collectibles.png',
    cols: 4,
    rows: 2,
    cellSize: 128,
    padding: 6,
    rowGap: 30,
    colGap: 60,
    align: 'bottom-per-row0',
    uniformScale: false,
    interiorHoleCells: ['1,0', '3,0', { key: '3,1', minHolePixels: 80 }],
  });

  // Nuevos obstaculos y potenciadores (4x2): caneca, valla low-bit, jardinera, bolardo / cupcake, estrella, tenis alados, escudo burbuja
  atlas.obstaclesExtra = await processSpriteSheet({
    srcFile: 'Obstaculos_Potenciadores.jpg',
    outRelPath: 'obstacles/obstacles_extra.png',
    cols: 4,
    rows: 2,
    cellSize: 128,
    padding: 6,
    rowGap: 25,
    colGap: 50,
    align: 'bottom-per-row0',
    uniformScale: false,
    interiorHoleCells: ['1,0'],
  });

  // Nuevos accesorios de Loki (bajos bits, escala UNIFORME para proporcion pixel-perfect!)
  // Hueco en cuello de 4 panoletas (fila 0) y 4 collares (fila 1; en 1,1 proteger huesito blanco con maxYRatio 0.56)
  atlas.lokiAccessories = await processSpriteSheet({
    srcFile: 'Accesorios_Loki.jpg',
    outRelPath: 'items/loki_accessories.png',
    cols: 4,
    rows: 3,
    cellSize: 96,
    padding: 6,
    rowGap: 25,
    colGap: 50,
    align: 'center',
    uniformScale: true,
    interiorHoleCells: [
      { key: '0,0', maxYRatio: 0.46 },
      { key: '1,0', maxYRatio: 0.46 },
      { key: '2,0', maxYRatio: 0.46 },
      { key: '3,0', maxYRatio: 0.46 },
      { key: '0,1', maxYRatio: 0.62 },
      { key: '1,1', maxYRatio: 0.55 },
      '2,1',
      { key: '3,1', maxYRatio: 0.78, minHolePixels: 12 },
    ],
  });

  // Nuevos accesorios de Valentina (bajos bits, escala UNIFORME para proporcion pixel-perfect!)
  atlas.valentinaAccessories = await processSpriteSheet({
    srcFile: 'Accesorios_Valentina.jpg',
    outRelPath: 'items/valentina_accessories.png',
    cols: 4,
    rows: 3,
    cellSize: 96,
    padding: 6,
    rowGap: 25,
    colGap: 60,
    align: 'center',
    uniformScale: true,
    interiorHoleCells: [],
  });

  await processLogo();
  await processRoadBackground();
  await processHomeAndGameOverScreens();
  await optimizePwaIcons();

  // Escribir src/data/spriteAtlas.ts con las metricas exactas de todas las hojas
  const atlasTs = `/**
 * Metadatos generados automaticamente por scripts/process-assets.mjs.
 * Contiene las dimensiones reales de cada spritesheet y los centros exactos de carril del escenario.
 */

export const ROAD_LANE_CENTERS = [0.356, 0.5, 0.642] as const;

export const SPRITE_SHEETS = {
  valentinaRunJump: { path: 'assets/sprites/valentina_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaJeansRunJump: { path: 'assets/sprites/valentina_jeans_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaPsicologaRunJump: { path: 'assets/sprites/valentina_psicologa_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaCumpleRunJump: { path: 'assets/sprites/valentina_cumple_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  lokiRunJump: { path: 'assets/sprites/loki_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  lokiActions: { path: 'assets/sprites/loki_actions.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaBase: { path: 'assets/sprites/valentina_base.png', cols: 2, rows: 2, cellSize: 128 },
  valentinaJeans: { path: 'assets/sprites/valentina_jeans.png', cols: 2, rows: 2, cellSize: 128 },
  valentinaPsicologa: { path: 'assets/sprites/valentina_psicologa.png', cols: 2, rows: 2, cellSize: 128 },
  valentinaCumple: { path: 'assets/sprites/valentina_cumple.png', cols: 2, rows: 2, cellSize: 128 },
  lokiTurnaround: { path: 'assets/sprites/loki_turnaround.png', cols: 2, rows: 2, cellSize: 128 },
  lokiWearing: { path: 'assets/sprites/loki_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  lokiWearingBack: { path: 'assets/sprites/loki_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaWearing: { path: 'assets/sprites/valentina_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaWearingBack: { path: 'assets/sprites/valentina_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaJeansWearing: { path: 'assets/sprites/valentina_jeans_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaJeansWearingBack: { path: 'assets/sprites/valentina_jeans_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaPsicologaWearing: { path: 'assets/sprites/valentina_psicologa_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaPsicologaWearingBack: { path: 'assets/sprites/valentina_psicologa_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaCumpleWearing: { path: 'assets/sprites/valentina_cumple_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaCumpleWearingBack: { path: 'assets/sprites/valentina_cumple_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  obstacles: { path: 'assets/obstacles/obstacles_collectibles.png', cols: 4, rows: 2, cellSize: 128 },
  obstaclesExtra: { path: 'assets/obstacles/obstacles_extra.png', cols: 4, rows: 2, cellSize: 128 },
  lokiAccessories: { path: 'assets/items/loki_accessories.png', cols: 4, rows: 3, cellSize: 96 },
  valentinaAccessories: { path: 'assets/items/valentina_accessories.png', cols: 4, rows: 3, cellSize: 96 },
} as const;

export const STATIC_ASSETS = {
  roadBg: 'assets/backgrounds/bucaramanga_road.webp',
  homeBg: 'assets/screens/home_bg.webp',
  gameoverBg: 'assets/screens/gameover_bg.webp',
  logo: 'assets/screens/logo.png',
} as const;

export const LOKI_RUN_ACCESSORY_SHEETS: Record<
  string,
  { path: string; cols: 4; rows: 1; cellSize: 128 }
> = {
  loki_bandana_red: { path: 'assets/sprites/loki/loki_bandana_red.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bandana_yellow: { path: 'assets/sprites/loki/loki_bandana_yellow.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bandana_pink: { path: 'assets/sprites/loki/loki_bandana_pink.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bandana_confetti: { path: 'assets/sprites/loki/loki_bandana_confetti.png', cols: 4, rows: 1, cellSize: 128 },
  loki_collar_bell: { path: 'assets/sprites/loki/loki_collar_bell.png', cols: 4, rows: 1, cellSize: 128 },
  loki_collar_bone: { path: 'assets/sprites/loki/loki_collar_bone.png', cols: 4, rows: 1, cellSize: 128 },
  loki_chain_gold: { path: 'assets/sprites/loki/loki_chain_gold.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bowtie_black: { path: 'assets/sprites/loki/loki_bowtie_black.png', cols: 4, rows: 1, cellSize: 128 },
  loki_crown: { path: 'assets/sprites/loki/loki_crown.png', cols: 4, rows: 1, cellSize: 128 },
  loki_party_hat: { path: 'assets/sprites/loki/loki_party_hat.png', cols: 4, rows: 1, cellSize: 128 },
  loki_shades: { path: 'assets/sprites/loki/loki_shades.png', cols: 4, rows: 1, cellSize: 128 },
  loki_harness_red: { path: 'assets/sprites/loki/loki_harness_red.png', cols: 4, rows: 1, cellSize: 128 },
};

export const VALENTINA_RUN_ACCESSORY_SPRITES: Record<string, Record<string, string>> = {
  valentina_base: {
    val_crown: 'assets/sprites/valentina/outfit_1/val_crown.png',
    val_bow_black: 'assets/sprites/valentina/outfit_1/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_1/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_1/val_glasses_classic.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_1/val_bracelet_silver.png',
  },
  valentina_psicologa: {
    val_crown: 'assets/sprites/valentina/outfit_2/val_crown.png',
    val_party_hat: 'assets/sprites/valentina/outfit_2/val_party_hat.png',
    val_bow_black: 'assets/sprites/valentina/outfit_2/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_2/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_2/val_glasses_classic.png',
    val_earrings_butterfly: 'assets/sprites/valentina/outfit_2/val_earrings_butterfly.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_2/val_bracelet_silver.png',
  },
  valentina_jeans: {
    val_crown: 'assets/sprites/valentina/outfit_3/val_crown.png',
    val_party_hat: 'assets/sprites/valentina/outfit_3/val_party_hat.png',
    val_bow_black: 'assets/sprites/valentina/outfit_3/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_3/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_3/val_glasses_classic.png',
    val_bag_black: 'assets/sprites/valentina/outfit_3/val_bag_black.png',
    val_earrings_butterfly: 'assets/sprites/valentina/outfit_3/val_earrings_butterfly.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_3/val_bracelet_silver.png',
  },
  valentina_cumple: {
    val_crown: 'assets/sprites/valentina/outfit_4/val_crown.png',
    val_party_hat: 'assets/sprites/valentina/outfit_4/val_party_hat.png',
    val_bow_black: 'assets/sprites/valentina/outfit_4/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_4/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_4/val_glasses_classic.png',
    val_headphones_pink: 'assets/sprites/valentina/outfit_4/val_headphones_pink.png',
    val_earrings_butterfly: 'assets/sprites/valentina/outfit_4/val_earrings_butterfly.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_4/val_bracelet_silver.png',
  },
};

export const OBSTACLE_CELLS = {
  cone: { sheet: 'obstacles' as const, col: 0, row: 0 },
  bench: { sheet: 'obstacles' as const, col: 1, row: 0 },
  puddle: { sheet: 'obstacles' as const, col: 2, row: 0 },
  barrier: { sheet: 'obstaclesExtra' as const, col: 1, row: 0 },
  trashcan: { sheet: 'obstaclesExtra' as const, col: 0, row: 0 },
  planter: { sheet: 'obstaclesExtra' as const, col: 2, row: 0 },
  bollard: { sheet: 'obstaclesExtra' as const, col: 3, row: 0 },
  coin: { sheet: 'obstacles' as const, col: 0, row: 1 },
  bone: { sheet: 'obstacles' as const, col: 1, row: 1 },
  magnet: { sheet: 'obstacles' as const, col: 2, row: 1 },
  balloon: { sheet: 'obstacles' as const, col: 3, row: 1 },
  cupcake: { sheet: 'obstaclesExtra' as const, col: 0, row: 1 },
  star: { sheet: 'obstaclesExtra' as const, col: 1, row: 1 },
  wings: { sheet: 'obstaclesExtra' as const, col: 2, row: 1 },
  shield: { sheet: 'obstaclesExtra' as const, col: 3, row: 1 },
} as const;
`;
  await fs.writeFile(path.join(ROOT, 'src', 'data', 'spriteAtlas.ts'), atlasTs, 'utf8');

  // Resumen total de peso de public/assets/
  let totalBytes = 0;
  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (!e.name.startsWith('.')) {
        const s = await fs.stat(full);
        totalBytes += s.size;
      }
    }
  }
  await walk(OUT_DIR);
  console.log(`\n=== TOTAL public/assets/: ${(totalBytes / 1024).toFixed(1)} KB (${(totalBytes / (1024 * 1024)).toFixed(2)} MB) ===`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
