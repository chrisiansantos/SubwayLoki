export interface SkinDefinition {
  id: 'valentina_base' | 'valentina_jeans' | 'valentina_psicologa';
  name: string;
  subtitle: string;
  turnaroundKey: 'valentinaBase' | 'valentinaJeans' | 'valentinaPsicologa';
  runJumpKey: 'valentinaRunJump' | 'valentinaJeansRunJump' | 'valentinaPsicologaRunJump';
  unlockCostCoins: number;
  requiredTrophies?: number;
  accentColor: string;
  isDefault?: boolean;
}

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
];

export function getSkinById(id: string): SkinDefinition {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
