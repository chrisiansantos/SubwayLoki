import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Rutas portables: funciona en GitHub Pages (/SubwayLoki/), Vercel o Netlify (/)
// Se puede sobrescribir con VITE_BASE_PATH en CI/CD si se requiere.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  const base = env.VITE_BASE_PATH || './';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        // Evita entradas duplicadas en Workbox (globPatterns ya precachea todos los assets/icons con MD5)
        includeManifestIcons: false,
        manifest: {
          id: './',
          name: 'SubwayLoki',
          short_name: 'SubwayLoki',
          description:
            'Endless runner 16-bit mobile-first con Valentina y Loki.',
          theme_color: '#1b1630',
          background_color: '#1b1630',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'portrait',
          start_url: './',
          scope: './',
          lang: 'es-CO',
          categories: ['games', 'entertainment'],
          icons: [
            {
              src: './assets/icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './assets/icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './assets/icons/icon-192-maskable.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: './assets/icons/icon-512-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,webp,svg,woff2,json,webmanifest}'],
          globIgnores: ['**/.gitkeep'],
          navigateFallback: 'index.html',
          // Solo los chunks con hash de Vite van sin revision; los sprites/iconos obtienen revision MD5 para autoUpdate real
          dontCacheBustURLsMatching: /^assets\/[^/]+-[A-Za-z0-9_-]{8}\.(js|css)$/,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
  };
});
