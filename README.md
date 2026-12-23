# SubwayLoki

Juego web móvil **PWA 100% vertical (portrait)** estilo *Subway Surfers* en pixel art 16-bit, ambientado en Bucaramanga, pensado para compartirse por un enlace en **Android y iOS**, instalarse en pantalla de inicio y funcionar sin backend.

> **Estado actual:** **Fase 2 completada y verificada (4/4 subagentes AAA aprobados)** — motor HTML5 Canvas 2D 60 FPS, pipeline pixel-perfect de assets (`0.59 MB`), sintetizador chiptune 16-bit, Armario en vivo, Camino de Copas, Logros + Cartas de Cumpleaños y PWA lista para producción (`0.99 MB` total en `dist/`).

---

## Comandos

```bash
# Instalar dependencias
npm install

# Reprocesar sprites originales (Sprites/ -> public/assets/) sin modificar Sprites/
node scripts/process-assets.mjs

# Probar en tu PC
npm run dev

# Probar en tu celular por Wi-Fi (abre la URL Network http://<TU-IP>:5173 en el celular)
npm run dev -- --host

# Verificar tipos y compilar PWA para producción (genera dist/ + manifest + sw.js)
npm run build

# Previsualizar el build de producción en red local
npm run preview -- --host
```

---

## Estructura del Proyecto

```text
SubwayLoki/
├── Sprites/                   # Originales sin modificar (backup)
├── public/
│   └── assets/
│       ├── sprites/           # Personajes y animaciones listas sin fondo (Fase 2)
│       ├── items/             # Accesorios de Loki y Valentina (Fase 2)
│       ├── obstacles/         # Obstáculos y coleccionables (Fase 2)
│       ├── backgrounds/       # Escenario principal optimizado (Fase 2)
│       ├── screens/           # Inicio, Game Over, Logo optimizados (Fase 2)
│       └── icons/             # Íconos PWA generados (180, 192, 512)
├── docs/
│   └── CONTEXTO_PROYECTO.md   # Inventario completo de sprites, grids y reglas técnicas
├── src/
│   ├── data/                  # Catálogos desacoplados (skins, accesorios, logros, trofeos, mensajes)
│   ├── game/                  # GameEngine, Renderer, AssetLoader, AudioManager
│   ├── services/              # storage.ts (localStorage versionado + exportar/importar JSON)
│   ├── components/            # Componentes UI retro reutilizables
│   ├── screens/               # Pantallas (Home, HUD, Closet, Logros, Trofeos, GameOver)
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css              # Blindaje móvil (100dvh, safe-area, touch-action, pixelated)
├── .github/workflows/
│   └── deploy.yml             # Despliegue automático a GitHub Pages al hacer push a main
├── index.html                 # Viewport móvil + meta tags iOS Safari PWA
├── vite.config.ts             # Base portable './' + configuración VitePWA
└── package.json
```

---

## Despliegue Estático y Actualización Automática en el Celular

El proyecto está configurado con `base: './'` (y variable opcional `VITE_BASE_PATH`) y `registerType: 'autoUpdate'`, por lo que funciona sin cambios en **GitHub Pages**, **Vercel** o **Netlify**:

1. **GitHub Pages:** Sube el repositorio a GitHub y activa *Settings → Pages → Source: GitHub Actions*. Cada `git push` a `main` compila y publica automáticamente usando `.github/workflows/deploy.yml`.
2. **Vercel / Netlify:** Conecta el repositorio; build command `npm run build`, output directory `dist`.
3. **Instalación en el celular:**
   - **Android (Chrome):** Abrir enlace → menú → *Instalar aplicación* / *Añadir a pantalla de inicio*.
   - **iOS (Safari):** Abrir enlace → botón *Compartir* → *Agregar a inicio*.
4. **Actualizaciones sin perder progreso:** Al publicar una nueva versión, el Service Worker descarga los archivos nuevos en segundo plano sin tocar `localStorage` (`subwayloki_save_v1`).

---

## Documentación Técnica

Consulta [`docs/CONTEXTO_PROYECTO.md`](docs/CONTEXTO_PROYECTO.md) para ver:
- Inventario completo de los 14 archivos en `Sprites/` (dimensiones, peso real, estado de fondo).
- Mapa celda por celda de cada cuadrícula (`4x3`, `4x2`, `2x2`, `1x4`).
- Plan de optimización de peso para redes móviles 4G y reglas de arquitectura para la Fase 2.
