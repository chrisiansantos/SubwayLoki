import {
  ACCESSORIES,
  type AccessoryDefinition,
  type AccessoryOwner,
  type AccessorySlot,
} from './accessories';

/**
 * Regla centralizada de equipamiento de accesorios.
 * - false: modo exclusivo (máximo 1 accesorio activo por personaje; equipar uno nuevo reemplaza al anterior).
 * - true: futuro modo combinable por categorías/slots compatibles (head, eyes, neck, extra).
 */
export const ALLOW_MULTIPLE_ACCESSORIES = false;

export type EquippedSlots = Record<AccessorySlot, string | null>;

const ALL_SLOTS: readonly AccessorySlot[] = ['head', 'eyes', 'neck', 'extra'];

/** Orden determinista para elegir el accesorio principal al migrar guardados antiguos con múltiples slots. */
const MIGRATION_PRIORITY: Record<AccessoryOwner, readonly AccessorySlot[]> = {
  valentina: ['head', 'extra', 'eyes', 'neck'],
  loki: ['extra', 'neck', 'head', 'eyes'],
};

export function createEmptySlots(): EquippedSlots {
  return {
    head: null,
    eyes: null,
    neck: null,
    extra: null,
  };
}

/** Devuelve el ID del único accesorio activo (o el principal según prioridad si hubiese varios en un guardado antiguo). */
export function getActiveAccessoryId(
  slots: Partial<EquippedSlots> | undefined,
  owner: AccessoryOwner,
): string | null {
  if (!slots) return null;
  for (const slot of MIGRATION_PRIORITY[owner]) {
    const id = slots[slot];
    if (!id) continue;
    const exists = ACCESSORIES.some((a) => a.id === id && a.owner === owner);
    if (exists) return id;
  }
  return null;
}

/** Devuelve la definición completa del accesorio activo principal para un personaje. */
export function getActiveAccessory(
  slots: Partial<EquippedSlots> | undefined,
  owner: AccessoryOwner,
): AccessoryDefinition | null {
  const id = getActiveAccessoryId(slots, owner);
  if (!id) return null;
  return ACCESSORIES.find((a) => a.id === id && a.owner === owner) ?? null;
}

/**
 * Normaliza y aplica la regla central ALLOW_MULTIPLE_ACCESSORIES sobre un objeto de slots.
 * - Valida que cada ID pertenezca al personaje y lo coloca en su slot actual oficial.
 * - Si ALLOW_MULTIPLE_ACCESSORIES es false, garantiza como máximo 1 accesorio equipado
 *   conservando el de mayor prioridad (migración controlada sin pérdida de inventario).
 */
export function enforceEquipmentRules(
  rawSlots: Partial<EquippedSlots> | undefined,
  owner: AccessoryOwner,
): EquippedSlots {
  const normalized = createEmptySlots();
  if (!rawSlots) return normalized;

  if (!ALLOW_MULTIPLE_ACCESSORIES) {
    const chosen = getActiveAccessory(rawSlots, owner);
    if (chosen) {
      normalized[chosen.slot] = chosen.id;
    }
    return normalized;
  }

  for (const slot of ALL_SLOTS) {
    const id = rawSlots[slot];
    if (!id) continue;
    const acc = ACCESSORIES.find((a) => a.id === id && a.owner === owner);
    if (acc) {
      normalized[acc.slot] = acc.id;
    }
  }
  return normalized;
}

/**
 * Equipa o quita un accesorio respetando ALLOW_MULTIPLE_ACCESSORIES.
 * - Si el accesorio ya estaba equipado y `allowUnequip` es true, lo retira (vuelve a Ninguno/Base en modo exclusivo).
 * - Si `ALLOW_MULTIPLE_ACCESSORIES` es false, retira automáticamente cualquier otro accesorio equipado.
 */
export function toggleEquipAccessory(
  currentSlots: EquippedSlots,
  acc: AccessoryDefinition,
  allowUnequip = true,
): EquippedSlots {
  const isCurrentlyEquipped = currentSlots[acc.slot] === acc.id;

  if (!ALLOW_MULTIPLE_ACCESSORIES) {
    if (isCurrentlyEquipped && allowUnequip) {
      return createEmptySlots();
    }
    const next = createEmptySlots();
    next[acc.slot] = acc.id;
    return next;
  }

  return {
    ...currentSlots,
    [acc.slot]: isCurrentlyEquipped && allowUnequip ? null : acc.id,
  };
}

/** Quita todos los accesorios equipados (vuelve a estado Ninguno / Base). */
export function clearEquippedAccessories(): EquippedSlots {
  return createEmptySlots();
}

/** Comprueba si no hay ningún accesorio equipado (estado Ninguno / Base). */
export function hasNoAccessoryEquipped(
  slots: Partial<EquippedSlots> | undefined,
  owner: AccessoryOwner,
): boolean {
  return getActiveAccessoryId(slots, owner) === null;
}
