import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { initPwaInstallListener } from './services/pwaInstall';
import './index.css';

// Captura temprana del evento beforeinstallprompt de Android Chrome
initPwaInstallListener();

// Auto-actualizacion silenciosa del Service Worker cuando se publica una nueva version
// (nunca borra localStorage / subwayloki_save_v1).
const SW_UPDATE_INTERVAL_MS = 30 * 60 * 1000;

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    const checkForUpdate = () => {
      if (registration.installing) return;
      if ('onLine' in navigator && !navigator.onLine) return;
      void registration.update().catch(() => {});
    };

    // Comprobar actualizaciones al volver a primer plano en Android/iOS
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    });

    // Comprobacion periodica suave si la PWA permanece abierta
    window.setInterval(checkForUpdate, SW_UPDATE_INTERVAL_MS);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
