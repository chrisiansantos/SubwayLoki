# Resultados de Pruebas — Integración de Sprites y Equipamiento Exclusivo

- **Fecha de ejecución:** 2026-12-23
- **Entorno:** Build de producción (`npm run build` — TypeScript `tsc -b` + Vite 6.4.6 + `vite-plugin-pwa`) ejecutado en Edge/Chromium móvil emulado (`390×844 @ 2x`) vía CDP contra `vite preview`.
- **Regla activa verificada:** `ALLOW_MULTIPLE_ACCESSORIES = false` (`src/data/equipment.ts`).

---

## 1. Compilación y Empaquetado PWA

| Prueba | Resultado | Detalle |
|---|---|---|
| `tsc -b && vite build` | ✅ PASS | 0 errores de TypeScript ni Vite (`59 modules`, `1.60s`) |
| Precache PWA (`dist/sw.js`) | ✅ PASS | 80 entradas precacheadas (`1,934.69 KiB`), todas las rutas relativas compatibles con `import.meta.env.BASE_URL` |
| Carga de red (HTTP status) | ✅ PASS | **0 recursos 404 / fallidos** |
| Consola del navegador | ✅ PASS | **0 errores / 0 excepciones** |

---

## 2. Matriz Funcional Automatizada (28/28 PASS)

### Valentina (4 Outfits + Exclusivo + Fallback + Ninguno/Base)

| Escenario | Resultado | Verificación |
|---|---|---|
| Migración legacy (4 accesorios activos a la vez) | ✅ PASS | Conservó 1 solo accesorio activo (`val_crown`) y los 24 accesorios desbloqueados intactos |
| Cambio dentro de misma categoría (`Corona Reina` → `Audífonos`) | ✅ PASS | `Corona Reina` retirada automáticamente; `activeCount === 1` |
| Cambio entre categorías distintas (`Audífonos [head]` → `Bolso Cruzado [extra]`) | ✅ PASS | `head === null`, `extra === 'val_bag_black'`, `activeCount === 1` |
| Outfit 3 (`Look Jeans`) + `Bolso Cruzado` corriendo | ✅ PASS | Renderiza sprite dedicado `outfit_3/val_bag_black.png` (inspeccionado visualmente) |
| Outfit 4 (`Cumpleañera`) + `Audífonos` corriendo | ✅ PASS | Renderiza sprite dedicado `outfit_4/val_headphones_pink.png` (inspeccionado visualmente) |
| Outfit 2 (`Psicóloga UPB`) + `Corona Reina` corriendo | ✅ PASS | Renderiza sprite dedicado `outfit_2/val_crown.png` (inspeccionado visualmente) |
| Outfit 4 (`Cumpleañera`) + `Corazón` (fallback documentado) | ✅ PASS | Usa fallback limpio `valentina_cumple_wearing_back.png` sin deformación ni superposición |
| Opción `Ninguno / Base` en Valentina | ✅ PASS | `activeCount === 0`, restaura animación original 1×4 sin accesorios encima |

### Loki (12 Accesorios Animados + Exclusivo + Ninguno/Base)

| Escenario | Resultado | Verificación |
|---|---|---|
| Equipar los 12 accesorios en secuencia (`Roja Clásica` hasta `Hoodie Rojo`) | ✅ PASS (12/12) | Cada cambio reemplazó automáticamente el anterior (`activeCount === 1`) y cargó su animación real de 4 frames `assets/sprites/loki/<id>.png` |
| Verificación visual de filas de 4 frames (`Gorro Fiesta`, `Gafas Cool`, `Hoodie Rojo`) | ✅ PASS | Sin mezcla de filas, sin saltos entre frames, sin halos blancos |
| Opción `Ninguno / Base` en Loki | ✅ PASS | `activeCount === 0`, restaura `loki_run_jump.png` / `loki_turnaround.png` limpio |

### Persistencia, Respaldos y Gameplay

| Escenario | Resultado | Verificación |
|---|---|---|
| Persistencia tras recargar página (`Page.reload`) | ✅ PASS | Valentina conservó `val_crown` (exclusivo) y Loki conservó `loki_party_hat` (exclusivo) |
| Importar respaldo JSON antiguo con múltiples accesorios simultáneos | ✅ PASS | Migró ambos personajes a exactamente 1 accesorio cada uno manteniendo `trophies: 1200`, `coins: 550` e inventario intactos |
| Gameplay en vivo con sprites nuevos (Valentina `outfit_1/val_crown.png` + Loki `loki/loki_harness_red.png`) | ✅ PASS | Sin parpadeos, sin desplazamientos entre frames, proporciones naturales, sin halos y 0 errores de consola |
