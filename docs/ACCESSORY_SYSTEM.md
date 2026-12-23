# Sistema de Equipamiento Exclusivo y Arquitectura Futura — SubwayLoki

## 1. Regla Centralizada (`src/data/equipment.ts`)

Toda la lógica de equipamiento está centralizada en un único módulo (`src/data/equipment.ts`) controlado por una sola constante:

```ts
export const ALLOW_MULTIPLE_ACCESSORIES = false;
```

Ningún componente ni pantalla duplica esta regla: `storage.ts`, `App.tsx`, `ClosetScreen.tsx`, `CharacterPreview.tsx` y `Renderer.ts` consumen las funciones puras exportadas por `src/data/equipment.ts`.

---

## 2. Comportamiento Actual (`ALLOW_MULTIPLE_ACCESSORIES = false`)

- **Máximo 1 accesorio activo por personaje:** Valentina puede equipar máximo 1 accesorio y Loki máximo 1 accesorio, sin importar su categoría (`head`, `eyes`, `neck`, `extra`).
- **Reemplazo automático:** Al llamar `toggleEquipAccessory(currentSlots, acc)`:
  - Si `acc` ya estaba equipado → se retira y devuelve `createEmptySlots()` (`Ninguno / Base`).
  - Si había otro accesorio equipado (incluso en otra categoría, p. ej. `head` → `extra`) → se limpian todos los slots y se equipa únicamente `acc`.
- **Opción `Ninguno / Base` en Armario:** Invoca `clearEquippedAccessories()` (`{ head: null, eyes: null, neck: null, extra: null }`), restaurando los sprites originales de 4 frames del outfit de Valentina o los sprites originales de Loki sin dibujar ningún accesorio encima.
- **Cero superposición en renderizado:** Mientras `ALLOW_MULTIPLE_ACCESSORIES === false`, ni `Renderer.ts` ni `CharacterPreview.tsx` dibujan capas de accesorios superpuestas; únicamente seleccionan el sprite oficial correspondiente a `personaje + outfit + accesorio activo + estado`.

---

## 3. Selección de Sprites en Runtime

| Personaje | Estado | Vista Frontal (Armario) | Vista Espalda (Carrera / Ver Corriendo) |
|---|---|---|---|
| **Loki** | `Ninguno / Base` | `loki_turnaround.png` | `loki_run_jump.png` (4 frames) / `loki_actions.png` al saltar |
| **Loki** | Cualquiera de los 12 accesorios | `loki_wearing.png` (celda 4×3) | `assets/sprites/loki/<id>.png` (**4 frames reales** `[0..3]`, frame `3` en salto) |
| **Valentina** | `Ninguno / Base` | `skin.turnaroundKey` | `skin.runJumpKey` (**4 frames originales** del outfit) |
| **Valentina** | Accesorio con sprite en hoja nueva (28 variantes) | `skin.wearingFrontKey` (celda 4×3) | `assets/sprites/valentina/outfit_1..4/<id>.png` (1 pose corriendo + movimiento rítmico) |
| **Valentina** | Accesorio sin sprite exclusivo en hoja nueva (20 variantes) | `skin.wearingFrontKey` (celda 4×3) | Fallback automático a `skin.wearingBackKey` (celda 4×3) + movimiento rítmico |

---

## 4. Migración Segura de Guardado (`subwayloki_save_v1`)

En `src/services/storage.ts`, `normalizeSave()` se ejecuta tanto al leer `localStorage` (`loadSave`) como al importar respaldos JSON (`importSaveJson`):

1. **Conserva todo el progreso previo:** `unlockedSkins`, `unlockedAccessories` (todos los accesorios comprados), `coins`, `trophies`, `highScore`, `unlockedAchievements`, `claimedAchievements`, `claimedTrophies`, `unlockedLetters`, `openedLetters`, `activeMissions` y `settings`.
2. **Migración controlada de slots:** Aplica `enforceEquipmentRules(rawSlots, owner)`.
   - Si un guardado antiguo tenía 2–4 accesorios activos a la vez, conserva **1 solo accesorio equipado** según orden de prioridad determinista:
     - Valentina: `head > extra > eyes > neck`
     - Loki: `extra > neck > head > eyes`
   - Todos los demás accesorios permanecen desbloqueados en `unlockedAccessories` para equiparlos cuando el jugador quiera.

---

## 5. Cómo Activar Accesorios Combinables en el Futuro

La estructura de datos (`EquippedSlots = Record<'head' | 'eyes' | 'neck' | 'extra', string | null>`) ya está lista para combinaciones por categorías:

1. Cambiar en `src/data/equipment.ts`:
   ```ts
   export const ALLOW_MULTIPLE_ACCESSORIES = true;
   ```
2. `toggleEquipAccessory` y `enforceEquipmentRules` permitirán automáticamente 1 accesorio simultáneo por cada slot compatible (`head`, `eyes`, `neck`, `extra`) sin modificar `storage.ts` ni el formato de `subwayloki_save_v1`.
3. `Renderer.ts` y `CharacterPreview.tsx` ya tienen el bloque protegido `if (ALLOW_MULTIPLE_ACCESSORIES)` preparado para activar la composición visual multicapa (o sprites combinados dedicados) cuando se desee habilitar esa función.
