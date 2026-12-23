import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { initPwaInstallListener } from './services/pwaInstall';
import './index.css';

// Captura temprana del evento beforeinstallprompt de Android Chrome
initPwaInstallListener();

// Auto-actualizacion silenciosa del Service Worker cuando se publica una nueva version
registerSW({
  immediate: true,
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
