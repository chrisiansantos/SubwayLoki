import { SPRITE_SHEETS, STATIC_ASSETS } from '../data/spriteAtlas';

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

export interface AssetManifestEntry {
  key: AssetKey;
  path: string;
}

export function getAllAssetEntries(): AssetManifestEntry[] {
  const entries: AssetManifestEntry[] = [];
  for (const [key, cfg] of Object.entries(SPRITE_SHEETS)) {
    entries.push({ key: key as SpriteSheetKey, path: cfg.path });
  }
  for (const [key, path] of Object.entries(STATIC_ASSETS)) {
    entries.push({ key: key as StaticAssetKey, path });
  }
  return entries;
}

export class AssetLoader {
  private readonly images = new Map<AssetKey, HTMLImageElement>();
  private loadedAll = false;

  async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    if (this.loadedAll) {
      const total = getAllAssetEntries().length;
      onProgress?.(total, total);
      return;
    }

    const entries = getAllAssetEntries();
    let loaded = 0;
    const total = entries.length;

    await Promise.all(
      entries.map(
        (entry) =>
          new Promise<void>((resolve, reject) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
              this.images.set(entry.key, img);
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
}

export const assetLoader = new AssetLoader();
