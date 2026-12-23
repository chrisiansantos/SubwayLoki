import { createMissionSet, type ActiveMissionState } from '../data/missions';
import {
  createEmptySlots,
  enforceEquipmentRules,
  type EquippedSlots,
} from '../data/equipment';

/**
 * Persistencia 100% local (sin backend) en localStorage con clave versionada subwayloki_save_v1
 * y soporte completo para exportar/importar respaldo JSON.
 */
export const STORAGE_KEY = 'subwayloki_save_v1';
export const SAVE_VERSION = 1;

export type { EquippedSlots };

export interface SaveDataV1 {
  version: number;
  highScore: number;
  bestDistance: number;
  cleanBestDistance: number;
  coins: number;
  trophies: number;
  totalRuns: number;
  totalDistance: number;
  totalCoinsCollected: number;
  totalJumps: number;
  totalNearMisses: number;
  totalPowerUps: number;
  totalBones: number;
  equippedSkinId: string;
  equippedValentinaSlots: EquippedSlots;
  equippedLokiSlots: EquippedSlots;
  unlockedSkins: string[];
  unlockedAccessories: string[];
  unlockedAchievements: string[];
  claimedAchievements: string[];
  claimedTrophies: string[];
  unlockedLetters: string[];
  openedLetters: string[];
  missionSetIndex: number;
  activeMissions: ActiveMissionState[];
  permanentMultiplier: number;
  settings: {
    musicEnabled: boolean;
    sfxEnabled: boolean;
  };
  updatedAt: string;
}

export function createDefaultSave(): SaveDataV1 {
  return {
    version: SAVE_VERSION,
    highScore: 0,
    bestDistance: 0,
    cleanBestDistance: 0,
    coins: 0,
    trophies: 0,
    totalRuns: 0,
    totalDistance: 0,
    totalCoinsCollected: 0,
    totalJumps: 0,
    totalNearMisses: 0,
    totalPowerUps: 0,
    totalBones: 0,
    equippedSkinId: 'valentina_base',
    equippedValentinaSlots: createEmptySlots(),
    equippedLokiSlots: {
      head: null,
      eyes: null,
      neck: 'loki_bandana_red',
      extra: null,
    },
    unlockedSkins: ['valentina_base'],
    unlockedAccessories: ['loki_bandana_red'],
    unlockedAchievements: [],
    claimedAchievements: [],
    claimedTrophies: [],
    unlockedLetters: [],
    openedLetters: [],
    missionSetIndex: 0,
    activeMissions: createMissionSet(0),
    permanentMultiplier: 1,
    settings: {
      musicEnabled: true,
      sfxEnabled: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

function normalizeSave(raw: Partial<SaveDataV1>): SaveDataV1 {
  const def = createDefaultSave();
  // Si el guardado antiguo ya trae equippedValentinaSlots / equippedLokiSlots (incluso con varios accesorios),
  // aplicar migracion controlada segun ALLOW_MULTIPLE_ACCESSORIES sin perder ningun accesorio comprado!
  const rawValSlots =
    raw.equippedValentinaSlots !== undefined ? raw.equippedValentinaSlots : def.equippedValentinaSlots;
  const rawLokiSlots =
    raw.equippedLokiSlots !== undefined ? raw.equippedLokiSlots : def.equippedLokiSlots;

  const unlockedAccessories = Array.from(
    new Set(['loki_bandana_red', ...(raw.unlockedAccessories ?? [])]),
  );

  const migratedValSlots = enforceEquipmentRules(rawValSlots, 'valentina');
  const migratedLokiSlots = enforceEquipmentRules(rawLokiSlots, 'loki');

  return {
    ...def,
    ...raw,
    version: SAVE_VERSION,
    equippedValentinaSlots: migratedValSlots,
    equippedLokiSlots: migratedLokiSlots,
    unlockedSkins: Array.from(new Set(['valentina_base', ...(raw.unlockedSkins ?? [])])),
    unlockedAccessories,
    unlockedAchievements: Array.from(new Set(raw.unlockedAchievements ?? [])),
    claimedAchievements: Array.from(new Set(raw.claimedAchievements ?? [])),
    claimedTrophies: Array.from(new Set(raw.claimedTrophies ?? [])),
    unlockedLetters: Array.from(new Set(raw.unlockedLetters ?? [])),
    openedLetters: Array.from(new Set(raw.openedLetters ?? [])),
    activeMissions:
      Array.isArray(raw.activeMissions) && raw.activeMissions.length === 3
        ? raw.activeMissions
        : createMissionSet(raw.missionSetIndex ?? 0),
    permanentMultiplier: Math.max(1, Math.min(30, raw.permanentMultiplier ?? 1)),
    settings: {
      ...def.settings,
      ...(raw.settings ?? {}),
    },
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

export function loadSave(): SaveDataV1 {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    return normalizeSave(parsed);
  } catch {
    return createDefaultSave();
  }
}

export function writeSave(data: SaveDataV1): void {
  try {
    const payload: SaveDataV1 = {
      ...data,
      version: SAVE_VERSION,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Fallback silencioso en modo privado sin cuota
  }
}

export function exportSaveJson(save?: SaveDataV1): string {
  return JSON.stringify(save ?? loadSave(), null, 2);
}

export function importSaveJson(jsonText: string): SaveDataV1 {
  const parsed = JSON.parse(jsonText) as Partial<SaveDataV1>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato de respaldo invalido.');
  }
  const merged = normalizeSave(parsed);
  writeSave(merged);
  return merged;
}
