# CONTEXTO DEL PROYECTO — SubwayLoki

Documento maestro de referencia técnica, inventario de assets y reglas de arquitectura para **SubwayLoki** (PWA mobile-first 100% vertical en pixel art 16-bit).

---

## 1. Resumen del Inventario de Assets (`Sprites/`)

Se inspeccionaron los **14 archivos** presentes en `Sprites/` (carpeta de respaldo original sin modificar):

- **Formato actual:** **100% `.jpg`** (`Format24bppRgb`, **sin canal alfa / sin transparencia**).
- **Peso total crudo:** **17.37 MiB (17,790 KB)** — **demasiado pesado para 4G móvil**.
- **Fondo blanco sólido:** **11 de 14 imágenes** tienen fondo blanco sólido (`RGB ~255,255,255`) que debe removerse antes de usarlas en Canvas/UI.
- **Ilustraciones full-bleed:** **3 de 14 imágenes** ocupan todo el lienzo `9:16` (no requieren recorte de fondo, solo redimensionamiento y compresión WebP/JPEG optimizada).
- **Meta de build móvil 4G:** reducir el peso total de assets en `public/assets/` a **< 2.0 MB** (~88% de reducción).

### Tabla Maestra de Archivos en `Sprites/`

| # | Archivo original | Ext. | Peso | Dimensiones (px) | Relación | Cuadrícula / Uso | Fondo blanco | Prioridad optimización | Destino en `public/assets/` |
|---|---|---|---:|---:|---:|---|---|---|----|
| 1 | `Accesorios_Loki.jpg` | `.jpg` | 985.6 KB | `2720 × 1530` | 16:9 | Grid `4×3` (12 ítems) | **Sí** | Alta (quitar fondo + PNG/WebP) | `items/loki_accessories.png` |
| 2 | `Accesorios_Valentina.jpg` | `.jpg` | 757.7 KB | `2720 × 1530` | 16:9 | Grid `4×3` (12 ítems) | **Sí** | Alta (quitar fondo + PNG/WebP) | `items/valentina_accessories.png` |
| 3 | `Escenario_Principal.jpg` | `.jpg` | **2.41 MB** (2,472 KB) | `1530 × 2720` | 9:16 | Fondo vertical 3 carriles loop | No | **Crítica** (redimensionar + WebP) | `backgrounds/bucaramanga_road.webp` |
| 4 | `Loki_Personaje.jpg` | `.jpg` | 874.8 KB | `2720 × 1530` | 16:9 | Turnaround `2×2` | **Sí** | Alta (quitar fondo + PNG/WebP) | `sprites/loki_turnaround.png` |
| 5 | `Loki_Personaje_Corriendo_saltando.jpg` | `.jpg` | 956.3 KB | `2720 × 1530` | 16:9 | Spritesheet `1×4` espalda | **Sí** | Alta (quitar fondo + PNG/WebP) | `sprites/loki_run_jump.png` |
| 6 | `Valentina_Personaje.jpg` | `.jpg` | 745.1 KB | `2720 × 1530` | 16:9 | Turnaround `2×2` (outfit base) | **Sí** | Alta (quitar fondo + PNG/WebP) | `sprites/valentina_base.png` |
| 7 | `Valentina_Personaje_corriendo_saltando.jpg` | `.jpg` | 923.0 KB | `2720 × 1530` | 16:9 | Spritesheet `1×4` espalda | **Sí** | Alta (quitar fondo + PNG/WebP) | `sprites/valentina_run_jump.png` |
| 8 | `Valentina_Personaje_Jeans.jpg` | `.jpg` | 642.8 KB | `2720 × 1530` | 16:9 | Turnaround `2×2` (jeans) | **Sí** | Alta (quitar fondo + PNG/WebP) | `sprites/valentina_jeans.png` |
| 9 | `Valentina_Personaje_Psicologa.jpg` | `.jpg` | 687.6 KB | `2720 × 1530` | 16:9 | Turnaround `2×2` (uniforme UPB) | **Sí** | Alta (quitar fondo + PNG/WebP) | `sprites/valentina_psicologa.png` |
| 10 | `SubwayLoki_Obstaculos.jpg` | `.jpg` | 993.5 KB | `2720 × 1530` | 16:9 | Grid `4×2` (8 ítems) | **Sí** | Alta (quitar fondo + PNG/WebP) | `obstacles/obstacles_collectibles.png` |
| 11 | `Pantalla_Inicio.jpg` | `.jpg` | **2.65 MB** (2,715 KB) | `1530 × 2720` | 9:16 | Ilustración inicio 9:16 | No | **Crítica** (redimensionar + WebP) | `screens/home_bg.webp` |
| 12 | `SubwayLoki_GameOver.jpg` | `.jpg` | **2.06 MB** (2,110 KB) | `1530 × 2720` | 9:16 | Ilustración Game Over 9:16 | No | **Crítica** (redimensionar + WebP) | `screens/gameover_bg.webp` |
| 13 | `SubwayLoki_Logo.jpg` | `.jpg` | 1,009.9 KB | `2720 × 1530` | 16:9 | Logo pixel art "SubwayLoki" | **Sí** | Alta (quitar fondo + recorte ajustado) | `screens/logo.png` |
| 14 | `SubwayLoki_Icono_App.jpg` | `.jpg` | **1.57 MB** (1,607 KB) | `2048 × 2048` | 1:1 | Ícono cuadrado PWA | **Sí (marco blanco)** | **Ya generado en Fase 1** | `icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` |

> **Nota sobre carpetas de referencia en la raíz:** Las carpetas `Escenario/`, `Loki/` y `Valentina/` contienen fotografías de referencia personal usadas para generar el arte pixel art. No se cargan ni se empaquetan en el build web.

---

## 2. Mapa Exacto de Cuadrículas y Frames

### 2.1 `Accesorios_Loki.jpg` — Cuadrícula `4 × 3` (12 accesorios)
Celda nominal en original: `680 × 510 px` (requiere recorte/centrado por bounding box al normalizar).

| Fila \ Col | Col 0 | Col 1 | Col 2 | Col 3 |
|---|---|---|---|---|
| **Fila 0 (Pañoletas)** | Pañoleta roja con lunares blancos (`loki_bandana_red`, default) | Pañoleta amarilla/dorada con lunares (`loki_bandana_yellow`) | Pañoleta rosa con flores (`loki_bandana_pink`) | Pañoleta blanca confeti (`loki_bandana_confetti`) |
| **Fila 1 (Collares)** | Collar marrón con cascabel dorado (`loki_collar_bell`) | Collar azul con plaquita de hueso (`loki_collar_bone`) | Cadena dorada (`loki_chain_gold`) | Collar negro con corbatín (`loki_bowtie_black`) |
| **Fila 2 (Extras)** | Arnés rojo/negro (`loki_harness_red`) | Gorro de fiesta arcoíris (`loki_party_hat`) | Gafas de sol negras (`loki_shades`) | Corona dorada con gemas (`loki_crown`) |

### 2.2 `Accesorios_Valentina.jpg` — Cuadrícula `4 × 3` (12 accesorios)
Celda nominal en original: `680 × 510 px`.

| Fila \ Col | Col 0 | Col 1 | Col 2 | Col 3 |
|---|---|---|---|---|
| **Fila 0 (Cabeza)** | Corona dorada (`val_crown`) | Gorro de fiesta (`val_party_hat`) | Moño negro grande (`val_bow_black`) | Sombrero bucket beige (`val_bucket_hat`) |
| **Fila 1 (Lentes / Collar)** | Gafas clásicas marco negro (`val_glasses_classic`) | Gafas corazón rosas (`val_glasses_heart`) | Gafas aviador oscuras (`val_glasses_aviator`) | Collar plateado dije corazón (`val_necklace_heart`) |
| **Fila 2 (Extras)** | Audífonos diadema rosas (`val_headphones_pink`) | Bolso cruzado negro (`val_bag_black`) | Aretes mariposa rosas (`val_earrings_butterfly`) | Pulsera/brazalete plateado (`val_bracelet_silver`) |

### 2.3 `SubwayLoki_Obstaculos.jpg` — Cuadrícula `4 × 2` (8 elementos)
Celda nominal en original: `680 × 765 px`.

| Fila \ Col | Col 0 | Col 1 | Col 2 | Col 3 |
|---|---|---|---|---|
| **Fila 0 (Obstáculos)** | Cono de tráfico naranja (saltable) | Banca de parque de madera (bloquea carril / saltable alto o esquivable) | Charco de agua (ralentiza o tropiezo leve / saltable) | Valla de obra amarillo-negro (saltable o esquivable) |
| **Fila 1 (Coleccionables / Power-ups)** | Moneda huellita dorada (`+1 moneda`) | Hueso (`coleccionable especial / distractor`) | Imán rojo/azul (`atrae monedas`) | Globos rojo y amarillo/azul (`power-up impulso / escudo`) |

### 2.4 Personajes — Turnarounds `2 × 2` y Animaciones `1 × 4`

- **`Loki_Personaje.jpg` (`2×2`):**
  - `(0,0)` Frente | `(1,0)` Espalda
  - `(0,1)` Perfil izquierdo | `(1,1)` Perfil derecho
- **`Loki_Personaje_Corriendo_saltando.jpg` (`1×4` horizontal, de espalda):**
  - `Frame 0`: Carrera paso izquierdo
  - `Frame 1`: Carrera paso intermedio / impulso
  - `Frame 2`: Carrera paso derecho
  - `Frame 3`: Salto (orejas levantadas, patas extendidas)
- **`Valentina_Personaje.jpg` (`2×2` — outfit base: suéter oscuro, shorts denim, botas negras):**
  - `(0,0)` Frente | `(1,0)` Espalda | `(0,1)` Perfil izq. | `(1,1)` Perfil der.
- **`Valentina_Personaje_corriendo_saltando.jpg` (`1×4` horizontal, de espalda, outfit base):**
  - `Frames 0–2`: Ciclo de carrera de espalda
  - `Frame 3`: Salto (brazos abiertos, pies elevados)
- **`Valentina_Personaje_Jeans.jpg` (`2×2` — top gris oscuro, jeans azules, tenis):**
  - Solo turnaround `2×2`.
- **`Valentina_Personaje_Psicologa.jpg` (`2×2` — uniforme negro con vivos rojos y sigla `UPB`, cabello recogido):**
  - Solo turnaround `2×2`.

---

## 3. Hallazgos Clave y Notas para Fase 2

1. **Remoción de fondo blanco con cuidado (Flood-Fill desde bordes):**
   - **NO usar reemplazo global de color blanco**, porque Loki tiene pelaje blanco, el hueso es blanco, los lentes/brillos tienen blanco y la pañoleta confeti tiene fondo blanco.
   - Al procesar los `.jpg` a `.png`/`.webp` transparentes, usar **flood-fill desde los bordes exteriores** con tolerancia moderada (por artefactos de compresión JPEG alrededor de los contornos oscuros) y limpieza de halos.
2. **Outfits sin spritesheet `1×4` todavía:**
   - `Valentina_Personaje_Jeans` y `Valentina_Personaje_Psicologa` solo tienen turnaround `2×2`. Para Fase 2 hay dos opciones:
     - *(a)* Generar sus spritesheets `1×4` de espalda corriendo/saltando, o
     - *(b)* Usar la vista de espalda `(1,0)` con animación procedural en Canvas (rebote vertical + ligera inclinación por zancada) hasta tener los 4 frames.
3. **Texto y botones integrados en `Pantalla_Inicio.jpg`:**
   - La ilustración original ya trae dibujados `"Bucaramanga SubwayLoki"`, `"TAP TO PLAY"` y una barra inferior de 4 íconos (`pausa`, `sonido`, `ajustes`, `podio`).
   - En Fase 2 se recomienda recortar la zona inferior o superponer botones táctiles reales alineados y accesibles, dejando `"SubwayLoki_Logo"` transparente para pantallas secundarias o animaciones.
4. **Íconos PWA ya generados:**
   - A partir de `SubwayLoki_Icono_App.jpg` (que tenía marco blanco redondeado), se recortó un 6% de margen y se generaron `icon-192.png`, `icon-512.png` y `apple-touch-icon.png` (180×180) en `public/assets/icons/` usando escalado `NearestNeighbor` para mantener el pixel art nítido y full-bleed (`maskable`).

---

## 4. Reglas Técnicas y de Arquitectura

1. **Cero rutas absolutas / locales:**
   - Prohibido referenciar `C:\...` o rutas fijas `/assets/...` sin `BASE_URL`.
   - Usar siempre `resolveAssetUrl('assets/...')` (basado en `import.meta.env.BASE_URL`) junto con `base: './'` en `vite.config.ts`.
2. **PWA instalable y auto-actualizable:**
   - `vite-plugin-pwa` con `registerType: 'autoUpdate'`, `display: 'standalone'`, `orientation: 'portrait'`, `start_url: '.'`, `scope: '.'`.
   - Meta tags iOS Safari en `index.html` (`apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`).
3. **Blindaje de pantalla móvil (`src/index.css` + `index.html`):**
   - Viewport bloqueado sin zoom accidental (`maximum-scale=1.0, user-scalable=no, viewport-fit=cover`).
   - `height: 100dvh`, `touch-action: none`, `overscroll-behavior: none`, `user-select: none` y padding con `env(safe-area-inset-*)`.
4. **Rendimiento en Canvas 2D:**
   - `ctx.imageSmoothingEnabled = false` en cada preparación de contexto y clase `.pixelated` en imágenes HTML.
   - Precarga obligatoria mediante `AssetLoader` antes de iniciar la partida.
   - Presupuesto total de assets en `public/assets/`: **< 2.0 MB**.
5. **Persistencia 100% local y segura:**
   - Clave versionada `subwayloki_save_v1` en `localStorage` gestionada en `src/services/storage.ts`.
   - Funciones listas para exportar e importar respaldo en JSON (`exportSaveJson` / `importSaveJson`).
