import type { SpriteSheetKey } from '../game/AssetLoader';

export interface SkinDefinition {
  id: string;
  name: string;
  subtitle: string;
  turnaroundKey: SpriteSheetKey;
  runJumpKey: SpriteSheetKey;
  /** Hoja oficial 4x3 frente vistiendo cada accesorio de Valentina */
  wearingFrontKey: SpriteSheetKey;
  /** Hoja oficial 4x3 espalda vistiendo cada accesorio de Valentina */
  wearingBackKey: SpriteSheetKey;
  unlockCostCoins: number;
  requiredTrophies?: number;
  accentColor: string;
  /** Ajuste fino vertical para accesorios de cabeza segun peinado/moño del outfit */
  headOffsetDy?: number;
  /** Si el outfit ya trae una corona integrada en su sprite base */
  hasBuiltInCrown?: boolean;
  isDefault?: boolean;
}

/**
 * Catálogo modular de outfits de Valentina (los 4 con spritesheets 1x4 + hojas 4x3 frente/espalda con accesorios).
 */
export const SKINS: SkinDefinition[] = [
  {
    id: 'valentina_base',
    name: 'Base Clásica',
    subtitle: 'Suéter oscuro, shorts y botas clásicas.',
    turnaroundKey: 'valentinaBase',
    runJumpKey: 'valentinaRunJump',
    wearingFrontKey: 'valentinaWearing',
    wearingBackKey: 'valentinaWearingBack',
    unlockCostCoins: 0,
    accentColor: '#ff8c24',
    headOffsetDy: 0,
    isDefault: true,
  },
  {
    id: 'valentina_jeans',
    name: 'Look Jeans',
    subtitle: 'Top gris, jeans relajados y tenis rápidos.',
    turnaroundKey: 'valentinaJeans',
    runJumpKey: 'valentinaJeansRunJump',
    wearingFrontKey: 'valentinaJeansWearing',
    wearingBackKey: 'valentinaJeansWearingBack',
    unlockCostCoins: 180,
    accentColor: '#19c3fb',
    headOffsetDy: 0.015,
  },
  {
    id: 'valentina_psicologa',
    name: 'Psicóloga UPB',
    subtitle: 'Uniforme oficial UPB: analiza cada salto.',
    turnaroundKey: 'valentinaPsicologa',
    runJumpKey: 'valentinaPsicologaRunJump',
    wearingFrontKey: 'valentinaPsicologaWearing',
    wearingBackKey: 'valentinaPsicologaWearingBack',
    unlockCostCoins: 350,
    requiredTrophies: 250,
    accentColor: '#ff595e',
    headOffsetDy: -0.025,
  },
  {
    id: 'valentina_cumple',
    name: 'Cumpleañera',
    subtitle: 'Vestido rosa y coronita dorada de celebración.',
    turnaroundKey: 'valentinaCumple',
    runJumpKey: 'valentinaCumpleRunJump',
    wearingFrontKey: 'valentinaCumpleWearing',
    wearingBackKey: 'valentinaCumpleWearingBack',
    unlockCostCoins: 240,
    accentColor: '#f472b6',
    headOffsetDy: -0.01,
    hasBuiltInCrown: true,
  },
];

export function getSkinById(id: string): SkinDefinition {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
