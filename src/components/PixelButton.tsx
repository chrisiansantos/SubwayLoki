import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { audioManager } from '../game/AudioManager';

export type PixelButtonVariant = 'gold' | 'orange' | 'green' | 'cyan' | 'pink' | 'cream' | 'dark';

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  children?: ReactNode;
  variant?: PixelButtonVariant;
  badgeCount?: number;
  dot?: boolean;
  silent?: boolean;
}

const VARIANT_CLASSES: Record<PixelButtonVariant, string> = {
  gold: 'pixel-btn-gold',
  orange: 'pixel-btn-orange',
  green: 'pixel-btn-green',
  cyan: 'pixel-btn-cyan',
  pink: 'pixel-btn-pink',
  cream: 'pixel-btn-cream',
  dark: 'pixel-btn-dark',
};

export function PixelButton({
  label,
  children,
  variant = 'gold',
  badgeCount = 0,
  dot = false,
  silent = false,
  className = '',
  onClick,
  ...props
}: PixelButtonProps) {
  return (
    <button
      type="button"
      className={`pixel-btn ${VARIANT_CLASSES[variant]} ${className}`}
      onClick={(e) => {
        audioManager.unlock();
        if (!silent) {
          audioManager.playClick();
        }
        onClick?.(e);
      }}
      {...props}
    >
      {children ?? label}
      {badgeCount > 0 ? (
        <span className="absolute -right-1 -top-1.5 flex h-5 min-w-5 items-center justify-center border-2 border-[#24192e] bg-[#ff595e] px-1 text-[10px] leading-none text-[#fff8e7]">
          {badgeCount}
        </span>
      ) : dot ? (
        <span className="absolute -right-1 -top-1 h-3 w-3 border-2 border-[#24192e] bg-[#58b847]" />
      ) : null}
    </button>
  );
}
