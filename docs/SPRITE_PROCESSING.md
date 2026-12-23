# Procesamiento de Sprites y Transparencia — SubwayLoki

## 1. Principios de Procesamiento

- **Backup intacto:** Los archivos originales en `Sprites/` nunca se sobrescriben ni modifican.
- **Script reproducible:** `scripts/process-accessory-sheets.mjs` (con integración al mapa de `scripts/process-assets.mjs`).
- **Fidelidad pixel art 16-bit:**
  - Escalado exclusivo con `sharp.kernel.nearest` (cero antialiasing ni interpolación suave).
  - Canal alfa binario duro (`alpha < 128 → 0`, `alpha >= 128 → 255`) para eliminar bordes semitransparentes borrosos.
  - En runtime: `ctx.imageSmoothingEnabled = false` y clase CSS `.pixelated` (`image-rendering: pixelated`).

---

## 2. Eliminación Segura de Fondo Blanco (Flood-Fill BFS)

Para eliminar el fondo blanco sólido sin destruir los blancos internos (pelaje blanco de Loki, gorro de fiesta blanco/rojo, piel clara, vestido rosa, diadema blanca, patillas blancas de lentes):

1. **Siembra perimetral:** Se inicializa una cola BFS desde los 4 bordes exteriores de la imagen evaluando `isExteriorWhite(r, g, b)` (`min(r,g,b) >= 224` y `max - min <= 24`).
2. **Propagación conectada:** Solo se vuelven transparentes (`alpha = 0`) los píxeles blancos conectados al borde exterior; cualquier región blanca encerrada dentro del contorno morado oscuro `#24192e` queda 100% intacta.
3. **Pelado controlado anti-halo:** Se ejecutan 2 pasadas (Loki PNG) o 3 pasadas (Valentina JPEG) que limpian únicamente píxeles grises/blanquecinos desaturados adyacentes a transparente (`lum >= 190 && sat <= 28` o `lum >= 158 && sat <= 16`), dejando el contorno `#24192e` limpio sin halos blancos sobre el asfalto gris.
4. **Limpieza de ruido aislado:** `removeTinySpecks` elimina artefactos JPEG desconectados (`<= 18–28 px`).

---

## 3. Detección de Celdas, Escala Uniforme y Alineación

### Loki (`Loki_Personaje_con_accesorios_Corriendo_saltando.jpg`)
- Detección por proyección de píxeles no transparentes: **12 bandas horizontales** (`minGap: 4, minSpan: 50`) × **4 bandas verticales** (`minGap: 25, minSpan: 40`) = 48 bounding boxes exactos.
- **Escala compartida uniforme** (`sharedScale = (128 - 12) / maxDim`) aplicada por igual a los 48 frames para garantizar tamaño idéntico entre accesorios y frames.
- **Alineación a pies (`align: bottom`, `padding: 6`):** patas alineadas a `y = 121` en todos los frames base, preservando la ligera elevación natural del frame 3 (`salto`).
- Salida: 12 spritesheets `512×128` PNG paletizados (`~22.7 KB` c/u, **272.7 KB total**).

### Valentina (`Valentinca_con_accesorios_corriendo_todas_las_ropas.jpg`)
- Detección por proyección ignorando las franjas de título `"FORMA X: ..."` (`minSpan: 160` descarta el texto de ~38 px y captura exactamente las 4 filas de sprites) × **12 columnas** (`minGap: 8, minSpan: 80`).
- **Escala compartida uniforme** (`sharedScale = (128 - 8) / maxDim`) entre los 4 outfits y alineación exacta de pies (`y = 123`, `padding: 4`), logrando el mismo ancho corporal (`59 px`) que `valentina_*_wearing_back.png` para **0 px de salto al cambiar de outfit o accesorio**.
- Salida: 28 sprites `128×128` PNG paletizados (`~4.6 KB` c/u, **130.9 KB total**) organizados en:
  - `public/assets/sprites/valentina/outfit_1/` (5 variantes)
  - `public/assets/sprites/valentina/outfit_2/` (7 variantes)
  - `public/assets/sprites/valentina/outfit_3/` (8 variantes)
  - `public/assets/sprites/valentina/outfit_4/` (8 variantes)

---

## 4. Verificación Visual Post-Proceso

Todos los 40 recursos generados (12 animaciones de Loki + 28 poses de Valentina) se compusieron en una hoja de contacto sobre fondo gris oscuro `#4b4656` y se inspeccionaron visualmente en alta resolución confirmando:
- 0 halos blancos.
- 0 píxeles blancos comidos en el pelaje de Loki, vestido rosa o diademas.
- Contornos `#24192e` continuos y proporciones originales intactas.
