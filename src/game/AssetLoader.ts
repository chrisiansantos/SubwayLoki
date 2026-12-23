import {
  LOKI_RUN_ACCESSORY_SHEETS,
  SPRITE_SHEETS,
  STATIC_ASSETS,
  VALENTINA_RUN_ACCESSORY_SPRITES,
} from '../data/spriteAtlas';

/** Helper para resolver rutas de assets de forma portable (GitHub Pages, Vercel, Netlify). */
export function resolveAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}

export type SpriteSheetKey = keyof typeof SPRITE_SHEETS;
export type StaticAssetKey = keyof typeof STATIC_ASSETS;
export type AssetKey = SpriteSheetKey | StaticAssetKey;

interface LoadEntry {
  cacheKey: string;
  path: string;
  /** Los assets secundarios (accesorios / outfits extra) usan fallback limpio si fallan y no bloquean la carga. */
  optional: boolean;
}

const CORE_SPRITE_KEYS = new Set<string>([
  'valentinaRunJump',
  'valentinaBase',
  'lokiRunJump',
  'lokiTurnaround',
  'obstacles',
  'obstaclesExtra',
  'lokiAccessories',
  'valentinaAccessories',
]);

const MAX_CONCURRENT_LOADS = 8;
const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 250;

function getAllLoadEntries(): LoadEntry[] {
  const entries: LoadEntry[] = [];
  for (const [key, cfg] of Object.entries(SPRITE_SHEETS)) {
    entries.push({
      cacheKey: key,
      path: cfg.path,
      optional: !CORE_SPRITE_KEYS.has(key),
    });
  }
  for (const [key, path] of Object.entries(STATIC_ASSETS)) {
    entries.push({
      cacheKey: key,
      path,
      optional: false,
    });
  }
  for (const [accId, cfg] of Object.entries(LOKI_RUN_ACCESSORY_SHEETS)) {
    entries.push({
      cacheKey: `loki_run:${accId}`,
      path: cfg.path,
      optional: true,
    });
  }
  for (const [skinId, accMap] of Object.entries(VALENTINA_RUN_ACCESSORY_SPRITES)) {
    for (const [accId, path] of Object.entries(accMap)) {
      entries.push({
        cacheKey: `val_run:${skinId}:${accId}`,
        path,
        optional: true,
      });
    }
  }
  return entries;
}

function loadSingleImage(url: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar el asset: ${url}`));
    img.src = url;
  });
}

async function loadImageWithRetry(relativePath: string): Promise<HTMLImageElement> {
  const baseUrl = resolveAssetUrl(relativePath);
  let lastErr: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const url = attempt === 0 ? baseUrl : `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}retry=${attempt}`;
      return await loadSingleImage(url);
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => window.setTimeout(r, RETRY_DELAY_MS));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`No se pudo cargar el asset: ${relativePath}`);
}

export class AssetLoader {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly failedPaths = new Set<string>();
  private loadedAll = false;

  async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    const entries = getAllLoadEntries();
    if (this.loadedAll) {
      onProgress?.(entries.length, entries.length);
      return;
    }

    let loaded = 0;
    let cursor = 0;
    const total = entries.length;
    const criticalFailures: string[] = [];

    const worker = async (): Promise<void> => {
      while (cursor < entries.length) {
        const idx = cursor++;
        const entry = entries[idx];

        if (this.images.has(entry.cacheKey)) {
          loaded += 1;
          onProgress?.(loaded, total);
          continue;
        }

        try {
          const img = await loadImageWithRetry(entry.path);
          this.images.set(entry.cacheKey, img);
          this.failedPaths.delete(entry.path);
        } catch {
          this.failedPaths.add(entry.path);
          if (entry.optional) {
            // Tolerante a fallos: los accesorios / skins extra usan fallback limpio al sprite base
            console.warn(`[AssetLoader] Asset secundario omitido (se usará fallback base): ${entry.path}`);
          } else {
            console.error(`[AssetLoader] Error cargando asset crítico: ${entry.path}`);
            criticalFailures.push(entry.path);
          }
        } finally {
          loaded += 1;
          onProgress?.(loaded, total);
        }
      }
    };

    const workerCount = Math.min(MAX_CONCURRENT_LOADS, entries.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    if (criticalFailures.length > 0) {
      throw new Error(`No se pudo cargar el asset: ${criticalFailures[0]}`);
    }

    this.loadedAll = true;
  }

  getFailedPaths(): string[] {
    return Array.from(this.failedPaths);
  }

  get(key: AssetKey): HTMLImageElement | undefined {
    return this.images.get(key);
  }

  /** Devuelve la hoja de animación completa (4 frames, 512x128) de Loki corriendo con ese accesorio. */
  getLokiRunAccessory(accessoryId: string): HTMLImageElement | undefined {
    return this.images.get(`loki_run:${accessoryId}`);
  }

  /** Devuelve el sprite individual (1 pose corriendo, 128x128) de Valentina para ese outfit + accesorio si existe. */
  getValentinaRunAccessory(skinId: string, accessoryId: string): HTMLImageElement | undefined {
    return this.images.get(`val_run:${skinId}:${accessoryId}`);
  }
}

export const assetLoader = new AssetLoader();
