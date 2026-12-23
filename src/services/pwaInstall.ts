import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

type Listener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
let initialized = false;
const listeners = new Set<Listener>();

function notify(): void {
  for (const fn of listeners) fn();
}

function checkStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  );
}

/**
 * Inicializa la captura temprana de `beforeinstallprompt` y `appinstalled` en Android Chrome.
 * Debe llamarse una vez en main.tsx antes del primer render para no perder el evento.
 */
export function initPwaInstallListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  installed = checkStandaloneMode();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    notify();
  });
}

export async function triggerPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  notify();

  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  if (choice.outcome === 'accepted') {
    installed = true;
    notify();
  }
  return choice.outcome;
}

export function usePwaInstall(): {
  canInstall: boolean;
  isInstalled: boolean;
  isSecureContext: boolean;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    initPwaInstallListener();
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  return {
    canInstall: Boolean(deferredPrompt) && !installed,
    isInstalled: installed,
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : true,
    triggerInstall: triggerPwaInstall,
  };
}
