import { useEffect, useRef, useState } from 'react';
import { EnvelopePixelIcon, StarPixelIcon, TrophyPixelIcon } from './PixelIcons';

export interface ToastMessage {
  id: string;
  title: string;
  subtitle: string;
  kind: 'achievement' | 'mission' | 'letter' | 'trophy';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setClosing(false);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [toast?.id]);

  if (!toast) return null;

  const accent =
    toast.kind === 'letter'
      ? 'bg-[#ff6996] text-[#fff6e0]'
      : toast.kind === 'mission'
        ? 'bg-[#58b847] text-[#fff6e0]'
        : toast.kind === 'trophy'
          ? 'bg-[#19c3fb] text-[#24192e]'
          : 'bg-[#ffca3a] text-[#24192e]';

  const handleDismiss = () => {
    if (closing) return;
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onDismiss();
    }, 160);
  };

  return (
    <div
      className="fixed left-1/2 z-50 w-[92%] max-w-[430px] -translate-x-1/2"
      style={{ top: 'max(12px, calc(var(--safe-top) + 8px))' }}
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Cerrar notificación"
        className={`pointer-events-auto flex w-full cursor-pointer items-center gap-3 border-[3px] border-[#24192e] px-3 py-2 text-left shadow-[0_4px_0_#24192e] active:translate-y-0.5 ${
          closing ? 'animate-toast-out' : 'animate-toast-in'
        } ${accent}`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#24192e] bg-[#fff6e0]">
          {toast.kind === 'letter' ? (
            <EnvelopePixelIcon size={22} open />
          ) : toast.kind === 'trophy' ? (
            <TrophyPixelIcon size={20} />
          ) : (
            <StarPixelIcon size={20} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider">{toast.title}</p>
          <p className="truncate text-[10px] opacity-95">{toast.subtitle}</p>
        </div>
      </button>
    </div>
  );
}
