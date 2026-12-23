# Mapeo Verificado de Sprites con Accesorios — SubwayLoki

Este documento registra el resultado de la auditoría visual celda por celda realizada sobre las dos nuevas hojas de sprites en `Sprites/` (originales preservados sin modificar) y su correspondencia exacta con los archivos generados en `public/assets/sprites/`.

---

## 1. Loki — Animaciones Completas Corriendo/Saltando (4 Frames por Accesorio)

- **Origen:** `Sprites/Loki_Personaje_con_accesorios_Corriendo_saltando.jpg` (`1000×1530`, formato interno PNG).
- **Estructura verificada:** **12 filas × 4 columnas = 48 frames reales** (`[0]` zancada izq., `[1]` agrupado, `[2]` zancada extendida, `[3]` salto/impulso elevado).
- **Cobertura:** **12 / 12 accesorios completos** (0 pendientes).
- **Destino:** `public/assets/sprites/loki/<accessoryId>.png` (`512×128`, 4 celdas de `128×128`).

| Fila (0-11) | Contenido Visual Verificado | ID en `accessories.ts` | Slot | Frames | Archivo Generado | Peso |
|---|---|---|---|---|---|---|
| 0 | Pañoleta / moño rojo | `loki_bandana_red` | `neck` | 4 | `public/assets/sprites/loki/loki_bandana_red.png` | 22.8 KB |
| 1 | Pañoleta / moño amarillo | `loki_bandana_yellow` | `neck` | 4 | `public/assets/sprites/loki/loki_bandana_yellow.png` | 23.1 KB |
| 2 | Pañoleta / moño rosado | `loki_bandana_pink` | `neck` | 4 | `public/assets/sprites/loki/loki_bandana_pink.png` | 23.2 KB |
| 3 | Pañoleta / moño morado | `loki_bandana_confetti` | `neck` | 4 | `public/assets/sprites/loki/loki_bandana_confetti.png` | 23.0 KB |
| 4 | Collar café | `loki_collar_bell` | `neck` | 4 | `public/assets/sprites/loki/loki_collar_bell.png` | 22.6 KB |
| 5 | Collar azul | `loki_collar_bone` | `neck` | 4 | `public/assets/sprites/loki/loki_collar_bone.png` | 22.3 KB |
| 6 | Cadena dorada | `loki_chain_gold` | `neck` | 4 | `public/assets/sprites/loki/loki_chain_gold.png` | 22.8 KB |
| 7 | Collar negro | `loki_bowtie_black` | `neck` | 4 | `public/assets/sprites/loki/loki_bowtie_black.png` | 22.6 KB |
| 8 | Corona dorada | `loki_crown` | `head` | 4 | `public/assets/sprites/loki/loki_crown.png` | 22.6 KB |
| 9 | Gorro de fiesta rojo/blanco | `loki_party_hat` | `head` | 4 | `public/assets/sprites/loki/loki_party_hat.png` | 23.2 KB |
| 10 | Gafas oscuras (lateral derecho visible) | `loki_shades` | `eyes` | 4 | `public/assets/sprites/loki/loki_shades.png` | 22.4 KB |
| 11 | Hoodie / capa roja | `loki_harness_red` | `extra` | 4 | `public/assets/sprites/loki/loki_harness_red.png` | 22.1 KB |

- **Estado `Ninguno / Base`:** utiliza `public/assets/sprites/loki_run_jump.png` (carrera) y `public/assets/sprites/loki_turnaround.png` (Armario frente).
- **Vista frontal en Armario con accesorio:** utiliza la celda oficial 4×3 correspondiente de `public/assets/sprites/loki_wearing.png`.

---

## 2. Valentina — Variantes Corriendo por Outfit (1 Pose por Celda)

- **Origen:** `Sprites/Valentinca_con_accesorios_corriendo_todas_las_ropas.jpg` (`2720×1530`, JPEG).
- **Estructura verificada:** **4 secciones de outfit × 12 columnas = 48 celdas** con encabezado textual `"FORMA 1..4"` encima de cada fila.
- **Hallazgo clave de animación:** Cada celda contiene **una única pose corriendo (1 frame)**, no un ciclo de 4 frames. Por respeto a la fidelidad visual, **no se fabricaron frames artificiales**; se usa la pose real con movimiento rítmico sutil en carrera, y cuando no hay accesorio (`Ninguno / Base`) se conserva la animación original 1×4 de cada outfit.
- **Hallazgo clave de mapeo:** Las 12 columnas **NO son uniformes entre filas** (contienen duplicados, celdas vacías, mochilas extra y celdas con 2–3 accesorios combinados). Solo se vincularon las **28 variantes limpias de un solo accesorio**.

### Fila 0 — `FORMA 1: Chaqueta y Shorts` → `valentina_base` (`outfit_1`)

| Col (1-12) | Contenido Visual Real | Clasificación | Mapeo / Archivo Generado |
|---|---|---|---|
| 1 (`0`) | Corona dorada | Exclusivo ✅ | `outfit_1/val_crown.png` (4.6 KB) |
| 2 (`1`) | Corona dorada (pie opuesto) | Duplicado | No asignado (evita asociar corona a gorro fiesta) |
| 3 (`2`) | Moño negro | Exclusivo ✅ | `outfit_1/val_bow_black.png` (4.9 KB) |
| 4 (`3`) | Gorro beanie rojo | Exclusivo ✅ | `outfit_1/val_bucket_hat.png` (4.6 KB) |
| 5 (`4`) | Patillas blancas de lentes | Exclusivo ✅ | `outfit_1/val_glasses_classic.png` (4.6 KB) |
| 6 (`5`) | Patillas lentes + pañoleta roja | Combinado/extra | Excluido |
| 7 (`6`) | Dos moños rosas + pañoleta roja | Combinado/extra | Excluido |
| 8 (`7`) | Mochila negra | Extra no catalogado | Excluido (distinto a bolso cruzado) |
| 9 (`8`) | Audífonos azules + bolso cruzado | Combinado | Excluido |
| 10 (`9`) | Audífonos + hebillas rosas + bolso | Combinado (3 ítems) | Excluido |
| 11 (`10`) | Diadema blanca | Exclusivo ✅ | `outfit_1/val_bracelet_silver.png` (4.6 KB) |
| 12 (`11`) | Diadema blanca (pie opuesto) | Duplicado | No asignado |

### Fila 1 — `FORMA 2: Camiseta Negra` → `valentina_psicologa` (`outfit_2`)

| Col (1-12) | Contenido Visual Real | Clasificación | Mapeo / Archivo Generado |
|---|---|---|---|
| 1 (`0`) | Corona dorada | Exclusivo ✅ | `outfit_2/val_crown.png` (4.8 KB) |
| 2 (`1`) | Gorro de fiesta arcoíris | Exclusivo ✅ | `outfit_2/val_party_hat.png` (4.6 KB) |
| 3 (`2`) | Moño negro | Exclusivo ✅ | `outfit_2/val_bow_black.png` (4.9 KB) |
| 4 (`3`) | Gorro beanie rojo | Exclusivo ✅ | `outfit_2/val_bucket_hat.png` (4.7 KB) |
| 5 (`4`) | Sin accesorio | Base vacía | Excluido (usa animación 1×4 base) |
| 6 (`5`) | Patillas blancas de lentes | Exclusivo ✅ | `outfit_2/val_glasses_classic.png` (4.8 KB) |
| 7 (`6`) | Dos moños rosas + pañoleta roja | Combinado/extra | Excluido |
| 8 (`7`) | Sin accesorio | Base vacía (duplicado) | Excluido |
| 9 (`8`) | Audífonos azules + bolso cruzado | Combinado | Excluido |
| 10 (`9`) | Hebillas rosas | Exclusivo ✅ | `outfit_2/val_earrings_butterfly.png` (4.7 KB) |
| 11 (`10`) | Mochila negra | Extra no catalogado | Excluido |
| 12 (`11`) | Diadema blanca | Exclusivo ✅ | `outfit_2/val_bracelet_silver.png` (4.7 KB) |

### Fila 2 — `FORMA 3: Crop Top y Vaqueros` → `valentina_jeans` (`outfit_3`)

| Col (1-12) | Contenido Visual Real | Clasificación | Mapeo / Archivo Generado |
|---|---|---|---|
| 1 (`0`) | Corona dorada | Exclusivo ✅ | `outfit_3/val_crown.png` (4.7 KB) |
| 2 (`1`) | Gorro de fiesta arcoíris | Exclusivo ✅ | `outfit_3/val_party_hat.png` (4.5 KB) |
| 3 (`2`) | Moño negro | Exclusivo ✅ | `outfit_3/val_bow_black.png` (4.9 KB) |
| 4 (`3`) | Gorro beanie rojo | Exclusivo ✅ | `outfit_3/val_bucket_hat.png` (4.5 KB) |
| 5 (`4`) | Patillas blancas de lentes | Exclusivo ✅ | `outfit_3/val_glasses_classic.png` (4.6 KB) |
| 6 (`5`) | Patillas blancas de lentes (pie opuesto) | Duplicado | No asignado |
| 7 (`6`) | Dos moños rosas | Extra no catalogado | Excluido |
| 8 (`7`) | Sin accesorio | Base vacía | Excluido |
| 9 (`8`) | Bolso cruzado negro | Exclusivo ✅ | `outfit_3/val_bag_black.png` (4.9 KB) |
| 10 (`9`) | Hebillas rosas | Exclusivo ✅ | `outfit_3/val_earrings_butterfly.png` (4.6 KB) |
| 11 (`10`) | Mochila negra | Extra no catalogado | Excluido |
| 12 (`11`) | Diadema blanca | Exclusivo ✅ | `outfit_3/val_bracelet_silver.png` (4.7 KB) |

### Fila 3 — `FORMA 4: Vestido Rosa` → `valentina_cumple` (`outfit_4`)

| Col (1-12) | Contenido Visual Real | Clasificación | Mapeo / Archivo Generado |
|---|---|---|---|
| 1 (`0`) | Corona dorada | Exclusivo ✅ | `outfit_4/val_crown.png` (4.7 KB) |
| 2 (`1`) | Gorro de fiesta arcoíris | Exclusivo ✅ | `outfit_4/val_party_hat.png` (4.6 KB) |
| 3 (`2`) | Moño negro | Exclusivo ✅ | `outfit_4/val_bow_black.png` (4.8 KB) |
| 4 (`3`) | Gorro beanie rojo | Exclusivo ✅ | `outfit_4/val_bucket_hat.png` (4.6 KB) |
| 5 (`4`) | Patillas blancas de lentes | Exclusivo ✅ | `outfit_4/val_glasses_classic.png` (4.6 KB) |
| 6 (`5`) | Dos moños rosas | Extra no catalogado | Excluido |
| 7 (`6`) | Dos moños rosas + pañoleta roja | Combinado/extra | Excluido |
| 8 (`7`) | Audífonos azules | Exclusivo ✅ | `outfit_4/val_headphones_pink.png` (4.5 KB) |
| 9 (`8`) | Audífonos azules + bolso cruzado | Combinado | Excluido |
| 10 (`9`) | Hebillas rosas | Exclusivo ✅ | `outfit_4/val_earrings_butterfly.png` (4.6 KB) |
| 11 (`10`) | Sin accesorio | Base vacía | Excluido |
| 12 (`11`) | Diadema blanca | Exclusivo ✅ | `outfit_4/val_bracelet_silver.png` (4.6 KB) |

---

## 3. Combinaciones Pendientes (Fallback Documentado)

En las **20 combinaciones** de Valentina donde `Valentinca_con_accesorios_corriendo_todas_las_ropas.jpg` no trae un sprite exclusivo de un solo accesorio, el juego utiliza automáticamente el **fallback limpio** de la hoja oficial trasera 4×3 correspondiente (`valentina_*_wearing_back.png`), sin deformar ni superponer accesorios:

- **Outfit 1 (`valentina_base`):** `val_party_hat`, `val_glasses_heart`, `val_glasses_aviator`, `val_necklace_heart`, `val_headphones_pink`, `val_bag_black`, `val_earrings_butterfly` (7 pendientes de pose corriendo en hoja nueva → fallback `valentina_wearing_back.png`).
- **Outfit 2 (`valentina_psicologa`):** `val_glasses_heart`, `val_glasses_aviator`, `val_necklace_heart`, `val_headphones_pink`, `val_bag_black` (5 pendientes → fallback `valentina_psicologa_wearing_back.png`).
- **Outfit 3 (`valentina_jeans`):** `val_glasses_heart`, `val_glasses_aviator`, `val_necklace_heart`, `val_headphones_pink` (4 pendientes → fallback `valentina_jeans_wearing_back.png`).
- **Outfit 4 (`valentina_cumple`):** `val_glasses_heart`, `val_glasses_aviator`, `val_necklace_heart`, `val_bag_black` (4 pendientes → fallback `valentina_cumple_wearing_back.png`).
- **Animación de 4 frames para Valentina con accesorios:** todas las variantes de Valentina en esta hoja son de 1 pose; en cuanto existan hojas de 4 frames por accesorio, se pueden registrar de forma directa en `src/data/spriteAtlas.ts`.
