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
}

function getAllLoadEntries(): LoadEntry[] {
  const entries: LoadEntry[] = [];
  for (const [key, cfg] of Object.entries(SPRITE_SHEETS)) {
    entries.push({ cacheKey: key, path: cfg.path });
  }
  for (const [key, path] of Object.entries(STATIC_ASSETS)) {
    entries.push({ cacheKey: key, path });
  }
  for (const [accId, cfg] of Object.entries(LOKI_RUN_ACCESSORY_SHEETS)) {
    entries.push({ cacheKey: `loki_run:${accId}`, path: cfg.path });
  }
  for (const [skinId, accMap] of Object.entries(VALENTINA_RUN_ACCESSORY_SPRITES)) {
    for (const [accId, path] of Object.entries(accMap)) {
      entries.push({ cacheKey: `val_run:${skinId}:${accId}`, path });
    }
  }
  return entries;
}

export class AssetLoader {
  private readonly images = new Map<string, HTMLImageElement>();
  private loadedAll = false;

  async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    const entries = getAllLoadEntries();
    if (this.loadedAll) {
      onProgress?.(entries.length, entries.length);
      return;
    }

    let loaded = 0;
    const total = entries.length;

    await Promise.all(
      entries.map(
        (entry) =>
          new Promise<void>((resolve, reject) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
              this.images.set(entry.cacheKey, img);
              loaded += 1;
              onProgress?.(loaded, total);
              resolve();
            };
            img.onerror = () =>
              reject(new Error(`No se pudo cargar el asset: ${entry.path}`));
            img.src = resolveAssetUrl(entry.path);
          }),
      ),
    );
    this.loadedAll = true;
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
