import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'Sprites');
const OUT_SPRITES = path.join(ROOT, 'public', 'assets', 'sprites');

/**
 * Mapeo 100% verificado visualmente para Loki_Personaje_con_accesorios_Corriendo_saltando.jpg
 * (12 filas x 4 columnas = 48 frames completos corriendo/saltando).
 */
export const LOKI_RUN_ACCESSORY_ROWS = [
  { row: 0, id: 'loki_bandana_red', label: 'Pañoleta Roja' },
  { row: 1, id: 'loki_bandana_yellow', label: 'Pañoleta Girasol' },
  { row: 2, id: 'loki_bandana_pink', label: 'Pañoleta Floral Rosa' },
  { row: 3, id: 'loki_bandana_confetti', label: 'Pañoleta Cumpleaños' },
  { row: 4, id: 'loki_collar_bell', label: 'Collar Café' },
  { row: 5, id: 'loki_collar_bone', label: 'Collar Azul' },
  { row: 6, id: 'loki_chain_gold', label: 'Cadena Dorada' },
  { row: 7, id: 'loki_bowtie_black', label: 'Collar Negro' },
  { row: 8, id: 'loki_crown', label: 'Corona Dorada' },
  { row: 9, id: 'loki_party_hat', label: 'Gorro de Fiesta' },
  { row: 10, id: 'loki_shades', label: 'Gafas Oscuras' },
  { row: 11, id: 'loki_harness_red', label: 'Hoodie / Capa Roja' },
];

/**
 * Mapeo 100% verificado visualmente para Valentinca_con_accesorios_corriendo_todas_las_ropas.jpg
 * (4 secciones de outfits x 12 columnas, 1 pose corriendo por celda).
 * SOLO incluye celdas limpias de 1 solo accesorio (excluye duplicados, vacios y combinados).
 */
export const VALENTINA_RUN_ACCESSORY_MAP = [
  {
    sectionRow: 0,
    folder: 'outfit_1',
    skinId: 'valentina_base',
    label: 'FORMA 1: Chaqueta y Shorts',
    variants: [
      { col: 0, id: 'val_crown' },
      { col: 2, id: 'val_bow_black' },
      { col: 3, id: 'val_bucket_hat' },
      { col: 4, id: 'val_glasses_classic' },
      { col: 10, id: 'val_bracelet_silver' },
    ],
  },
  {
    sectionRow: 1,
    folder: 'outfit_2',
    skinId: 'valentina_psicologa',
    label: 'FORMA 2: Camiseta Negra (Psicóloga UPB)',
    variants: [
      { col: 0, id: 'val_crown' },
      { col: 1, id: 'val_party_hat' },
      { col: 2, id: 'val_bow_black' },
      { col: 3, id: 'val_bucket_hat' },
      { col: 5, id: 'val_glasses_classic' },
      { col: 9, id: 'val_earrings_butterfly' },
      { col: 11, id: 'val_bracelet_silver' },
    ],
  },
  {
    sectionRow: 2,
    folder: 'outfit_3',
    skinId: 'valentina_jeans',
    label: 'FORMA 3: Crop Top y Vaqueros',
    variants: [
      { col: 0, id: 'val_crown' },
      { col: 1, id: 'val_party_hat' },
      { col: 2, id: 'val_bow_black' },
      { col: 3, id: 'val_bucket_hat' },
      { col: 4, id: 'val_glasses_classic' },
      { col: 8, id: 'val_bag_black' },
      { col: 9, id: 'val_earrings_butterfly' },
      { col: 11, id: 'val_bracelet_silver' },
    ],
  },
  {
    sectionRow: 3,
    folder: 'outfit_4',
    skinId: 'valentina_cumple',
    label: 'FORMA 4: Vestido Rosa (Cumpleañera)',
    variants: [
      { col: 0, id: 'val_crown' },
      { col: 1, id: 'val_party_hat' },
      { col: 2, id: 'val_bow_black' },
      { col: 3, id: 'val_bucket_hat' },
      { col: 4, id: 'val_glasses_classic' },
      { col: 7, id: 'val_headphones_pink' },
      { col: 9, id: 'val_earrings_butterfly' },
      { col: 11, id: 'val_bracelet_silver' },
    ],
  },
];

function isExteriorWhite(r, g, b) {
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return min >= 224 && max - min <= 24;
}

/**
 * Flood-fill BFS conectado a los bordes del recorte para eliminar fondo blanco
 * preservando 100% el blanco interior de Loki, piel, vestido rosa, diadema y lentes.
 */
function floodFillRemoveBg(rgba, width, height, peelPasses = 3) {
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

  // Pelado controlado anti-halo JPEG adyacente al contorno oscuro #24192e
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
        if ((lum >= 190 && sat <= 28) || (lum >= 158 && sat <= 16)) {
          toClear.push(p);
        }
      }
    }
    for (const p of toClear) {
      rgba[p * 4 + 3] = 0;
    }
  }
}

function removeTinySpecks(rgba, width, height, maxSpeckPixels = 24) {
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
      for (let k = 0; k < t; k++) rgba[comp[k] * 4 + 3] = 0;
    }
  }
}

function findBands(profile, minGap, minSpan = 8) {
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
        const end = i - gap;
        if (end - start + 1 >= minSpan) bands.push([start, end]);
        inBand = false;
      }
    }
  }
  if (inBand) {
    const end = profile.length - 1 - gap;
    if (end - start + 1 >= minSpan) bands.push([start, end]);
  }
  return bands;
}

function cropRgba(rgba, srcW, box) {
  const out = Buffer.alloc(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    const srcStart = ((box.y + y) * srcW + box.x) * 4;
    rgba.copy(out, y * box.w * 4, srcStart, srcStart + box.w * 4);
  }
  return out;
}

function blitInto(dst, dstW, src, srcW, srcH, dx, dy) {
  for (let y = 0; y < srcH; y++) {
    const ty = dy + y;
    if (ty < 0) continue;
    for (let x = 0; x < srcW; x++) {
      const tx = dx + x;
      if (tx < 0 || tx >= dstW) continue;
      const si = (y * srcW + x) * 4;
      if (src[si + 3] === 0) continue;
      const di = (ty * dstW + tx) * 4;
      dst[di] = src[si];
      dst[di + 1] = src[si + 1];
      dst[di + 2] = src[si + 2];
      dst[di + 3] = src[si + 3];
    }
  }
}

async function resizeNearestHard(buf, w, h, targetW, targetH) {
  const { data } = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .resize(targetW, targetH, { kernel: sharp.kernel.nearest, fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    } else {
      data[i + 3] = 255;
    }
  }
  return data;
}

async function processLokiRunAccessories() {
  const srcPath = path.join(SRC_DIR, 'Loki_Personaje_con_accesorios_Corriendo_saltando.jpg');
  const { data, info } = await sharp(srcPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  floodFillRemoveBg(data, width, height, 2);
  removeTinySpecks(data, width, height, 18);

  // Detectar las 12 filas reales por proyeccion vertical
  const rowProf = new Int32Array(height);
  for (let y = 0; y < height; y++) {
    let cnt = 0;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) cnt++;
    }
    rowProf[y] = cnt;
  }
  const rowBands = findBands(rowProf, 4, 50);
  if (rowBands.length !== 12) {
    throw new Error(`[Loki] Esperadas 12 filas, detectadas ${rowBands.length}`);
  }

  // Extraer las 48 celdas (12x4)
  const allBoxes = [];
  for (let r = 0; r < 12; r++) {
    const [y0, y1] = rowBands[r];
    const colProf = new Int32Array(width);
    for (let x = 0; x < width; x++) {
      let cnt = 0;
      for (let y = y0; y <= y1; y++) {
        if (data[(y * width + x) * 4 + 3] > 0) cnt++;
      }
      colProf[x] = cnt;
    }
    const colBands = findBands(colProf, 25, 40);
    if (colBands.length !== 4) {
      throw new Error(`[Loki] Fila ${r}: esperadas 4 columnas, detectadas ${colBands.length}`);
    }
    for (let c = 0; c < 4; c++) {
      const [x0, x1] = colBands[c];
      let ty0 = y1;
      let ty1 = y0;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (data[(y * width + x) * 4 + 3] > 0) {
            if (y < ty0) ty0 = y;
            if (y > ty1) ty1 = y;
          }
        }
      }
      allBoxes.push({ row: r, col: c, x: x0, y: ty0, w: x1 - x0 + 1, h: ty1 - ty0 + 1 });
    }
  }

  // Escala uniforme compartida para TODAS las 12 variantes (cero saltos de tamaño al cambiar accesorio!)
  const cellSize = 128;
  const padding = 6;
  const usable = cellSize - padding * 2;
  const maxDim = Math.max(...allBoxes.map((b) => Math.max(b.w, b.h)));
  const sharedScale = usable / maxDim;

  const outDir = path.join(OUT_SPRITES, 'loki');
  await fs.mkdir(outDir, { recursive: true });

  const results = [];
  for (const rowDef of LOKI_RUN_ACCESSORY_ROWS) {
    const rowBoxes = allBoxes.filter((b) => b.row === rowDef.row).sort((a, b) => a.col - b.col);
    const sheetW = cellSize * 4;
    const sheetH = cellSize;
    const sheet = Buffer.alloc(sheetW * sheetH * 4);

    // Calcular nivel de piso comun de la fila (max bottom entre frames 0..2) para conservar ligera elevacion en frame 3 si existe
    const baseBottom = Math.max(
      rowBoxes[0].y + rowBoxes[0].h,
      rowBoxes[1].y + rowBoxes[1].h,
      rowBoxes[2].y + rowBoxes[2].h,
    );

    for (let c = 0; c < 4; c++) {
      const box = rowBoxes[c];
      const crop = cropRgba(data, width, box);
      const tw = Math.max(1, Math.round(box.w * sharedScale));
      const th = Math.max(1, Math.round(box.h * sharedScale));
      const resized = await resizeNearestHard(crop, box.w, box.h, tw, th);

      const dx = c * cellSize + Math.round((cellSize - tw) / 2);
      const lift = c === 3 ? Math.max(0, Math.min(10, Math.round((baseBottom - (box.y + box.h)) * sharedScale))) : 0;
      const dy = cellSize - padding - th - lift;
      blitInto(sheet, sheetW, resized, tw, th, dx, dy);
    }

    const outPath = path.join(outDir, `${rowDef.id}.png`);
    await sharp(sheet, { raw: { width: sheetW, height: sheetH, channels: 4 } })
      .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
      .toFile(outPath);
    const st = await fs.stat(outPath);
    results.push({ id: rowDef.id, path: `assets/sprites/loki/${rowDef.id}.png`, kb: +(st.size / 1024).toFixed(1) });
    console.log(`[OK] sprites/loki/${(rowDef.id + '.png').padEnd(28)} 512x128 (4 frames) -> ${(st.size / 1024).toFixed(1)} KB`);
  }
  return results;
}

async function processValentinaRunAccessories() {
  const srcPath = path.join(SRC_DIR, 'Valentinca_con_accesorios_corriendo_todas_las_ropas.jpg');
  const { data, info } = await sharp(srcPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  floodFillRemoveBg(data, width, height, 3);
  removeTinySpecks(data, width, height, 28);

  // Cada seccion ocupa exactamente ~1/4 de la altura; descartar el texto "FORMA X: ..." superior de cada seccion
  // buscando la banda vertical de texto (corta, <65px) y quedandonos con la banda real de sprites (>160px)
  const rowProf = new Int32Array(height);
  for (let y = 0; y < height; y++) {
    let cnt = 0;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) cnt++;
    }
    rowProf[y] = cnt;
  }
  const spriteRowBands = findBands(rowProf, 4, 160);
  if (spriteRowBands.length !== 4) {
    throw new Error(`[Valentina] Esperadas 4 filas de sprites, detectadas ${spriteRowBands.length}: ${JSON.stringify(spriteRowBands)}`);
  }

  // Extraer las 48 celdas (4x12)
  const allBoxes = [];
  for (let r = 0; r < 4; r++) {
    const [y0, y1] = spriteRowBands[r];
    const colProf = new Int32Array(width);
    for (let x = 0; x < width; x++) {
      let cnt = 0;
      for (let y = y0; y <= y1; y++) {
        if (data[(y * width + x) * 4 + 3] > 0) cnt++;
      }
      colProf[x] = cnt;
    }
    const colBands = findBands(colProf, 8, 80);
    if (colBands.length !== 12) {
      throw new Error(`[Valentina] Fila ${r}: esperadas 12 columnas, detectadas ${colBands.length}`);
    }
    for (let c = 0; c < 12; c++) {
      const [x0, x1] = colBands[c];
      let ty0 = y1;
      let ty1 = y0;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (data[(y * width + x) * 4 + 3] > 0) {
            if (y < ty0) ty0 = y;
            if (y > ty1) ty1 = y;
          }
        }
      }
      allBoxes.push({ row: r, col: c, x: x0, y: ty0, w: x1 - x0 + 1, h: ty1 - ty0 + 1 });
    }
  }

  // Escala uniforme compartida para los 4 outfits (calibrada al maximo alto incluyendo gorro de fiesta)
  const cellSize = 128;
  const padding = 4;
  const usable = cellSize - padding * 2;
  const maxDim = Math.max(...allBoxes.map((b) => Math.max(b.w, b.h)));
  const sharedScale = usable / maxDim;

  const results = [];
  for (const section of VALENTINA_RUN_ACCESSORY_MAP) {
    const outDir = path.join(OUT_SPRITES, 'valentina', section.folder);
    await fs.mkdir(outDir, { recursive: true });

    for (const v of section.variants) {
      const box = allBoxes.find((b) => b.row === section.sectionRow && b.col === v.col);
      if (!box) throw new Error(`No encontrada celda (${section.sectionRow}, ${v.col})`);

      const crop = cropRgba(data, width, box);
      const tw = Math.max(1, Math.round(box.w * sharedScale));
      const th = Math.max(1, Math.round(box.h * sharedScale));
      const resized = await resizeNearestHard(crop, box.w, box.h, tw, th);

      const cellBuf = Buffer.alloc(cellSize * cellSize * 4);
      const dx = Math.round((cellSize - tw) / 2);
      const dy = cellSize - padding - th;
      blitInto(cellBuf, cellSize, resized, tw, th, dx, dy);

      const outPath = path.join(outDir, `${v.id}.png`);
      await sharp(cellBuf, { raw: { width: cellSize, height: cellSize, channels: 4 } })
        .png({ compressionLevel: 9, palette: true, quality: 100, effort: 10 })
        .toFile(outPath);
      const st = await fs.stat(outPath);
      results.push({
        skinId: section.skinId,
        folder: section.folder,
        id: v.id,
        path: `assets/sprites/valentina/${section.folder}/${v.id}.png`,
        kb: +(st.size / 1024).toFixed(1),
      });
      console.log(`[OK] sprites/valentina/${section.folder}/${(v.id + '.png').padEnd(24)} 128x128 -> ${(st.size / 1024).toFixed(1)} KB`);
    }
  }
  return results;
}

async function generateAuditContactSheet(lokiRes, valRes) {
  // Generar hoja visual sobre fondo gris oscuro (#4b4656) para verificar 0 halos blancos!
  const outAudit = 'C:\\Users\\jamir\\.gemini\\antigravity-cli\\brain\\15b798fe-b5e6-4d06-93a6-cfc0550aae96\\scratch\\audit_processed_v4.png';
  const cell = 96;
  const cols = 8;
  const items = [
    ...lokiRes.map((r) => ({ abs: path.join(ROOT, 'public', r.path), isStrip: true })),
    ...valRes.map((r) => ({ abs: path.join(ROOT, 'public', r.path), isStrip: false })),
  ];
  const rows = Math.ceil(items.length / cols);
  const W = cols * cell;
  const H = rows * cell;
  const composites = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const r = Math.floor(i / cols);
    const c = i % cols;
    let buf;
    if (it.isStrip) {
      buf = await sharp(it.abs)
        .extract({ left: 0, top: 0, width: 128, height: 128 })
        .resize(cell, cell, { kernel: sharp.kernel.nearest })
        .png()
        .toBuffer();
    } else {
      buf = await sharp(it.abs)
        .resize(cell, cell, { kernel: sharp.kernel.nearest })
        .png()
        .toBuffer();
    }
    composites.push({ input: buf, left: c * cell, top: r * cell });
  }

  await sharp({
    create: { width: W, height: H, channels: 4, background: { r: 75, g: 70, b: 86, alpha: 1 } },
  })
    .composite(composites)
    .png()
    .toFile(outAudit);
  console.log(`[AUDIT] Contact sheet -> ${outAudit}`);
}

async function main() {
  console.log('=== Procesando nuevas hojas de accesorios corriendo (Loki 12x4 + Valentina 4x12) ===\n');
  const lokiRes = await processLokiRunAccessories();
  console.log('');
  const valRes = await processValentinaRunAccessories();
  await generateAuditContactSheet(lokiRes, valRes);

  const lokiKb = lokiRes.reduce((s, r) => s + r.kb, 0);
  const valKb = valRes.reduce((s, r) => s + r.kb, 0);
  console.log(`\n=== RESUMEN ===`);
  console.log(`Loki (12 animaciones x 4 frames): ${lokiKb.toFixed(1)} KB`);
  console.log(`Valentina (28 poses limpias en 4 outfits): ${valKb.toFixed(1)} KB`);
  console.log(`Total nuevo: ${(lokiKb + valKb).toFixed(1)} KB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
