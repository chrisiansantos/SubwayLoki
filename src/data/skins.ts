import type { SpriteSheetKey } from '../game/AssetLoader';

export interface SkinDefinition {
  id: string;
  name: string;
  subtitle: string;
  turnaroundKey: SpriteSheetKey;
  runJumpKey: SpriteSheetKey;
  unlockCostCoins: number;
  requiredTrophies?: number;
  accentColor: string;
  isDefault?: boolean;
}

/**
 * Catálogo modular de outfits de Valentina.
 * Para añadir nuevos outfits (ej. Cumple, Deportiva, Hoodie):
 * 1. Coloca los originales en Sprites/ y ejecútalos con scripts/process-assets.mjs.
 * 2. Registra sus hojas en src/data/spriteAtlas.ts (SPRITE_SHEETS).
 * 3. Agrega la entrada aquí (el cargador AssetLoader y el Armario los detectan automáticamente).
 */
export const SKINS: SkinDefinition[] = [
  {
    id: 'valentina_base',
    name: 'Base Clásica',
    subtitle: 'Suéter oscuro, shorts y botas clásicas.',
    turnaroundKey: 'valentinaBase',
    runJumpKey: 'valentinaRunJump',
    unlockCostCoins: 0,
    accentColor: '#ff8c24',
    isDefault: true,
  },
  {
    id: 'valentina_jeans',
    name: 'Look Jeans',
    subtitle: 'Top gris, jeans relajados y tenis rápidos.',
    turnaroundKey: 'valentinaJeans',
    runJumpKey: 'valentinaJeansRunJump',
    unlockCostCoins: 180,
    accentColor: '#19c3fb',
  },
  {
    id: 'valentina_psicologa',
    name: 'Psicóloga UPB',
    subtitle: 'Uniforme oficial UPB: analiza cada salto.',
    turnaroundKey: 'valentinaPsicologa',
    runJumpKey: 'valentinaPsicologaRunJump',
    unlockCostCoins: 350,
    requiredTrophies: 250,
    accentColor: '#ff595e',
  },
  // TODO: Próximos outfits listos para registrar cuando lleguen sus sprites:
  // - valentina_cumple
  // - valentina_deportiva
  // - valentina_hoodie
];

export function getSkinById(id: string): SkinDefinition {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
