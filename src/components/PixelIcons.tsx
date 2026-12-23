/**
 * Iconos vectoriales 16-bit dibujados sobre grilla entera (16x16, shapeRendering="crispEdges")
 * con el contorno morado-oscuro exacto (#24192e) y alto contraste sobre cualquier fondo.
 */

interface IconProps {
  size?: number;
  className?: string;
}

export function TrophyPixelIcon({ size = 20, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M3 1h10v2h2v4h-1v1h-2v1h-1v2H9v1h3v3H4v-3h3v-1H5V9H4V8H2V7H1V3h2V1z" />
      <path fill="#ff8c24" d="M4 2h8v6h-1v1H5V8H4V2zm1 11h6v1H5v-1zm2-3h2v3H7v-3z" />
      <path fill="#ffca3a" d="M4 2h6v5H9v1H5V7H4V2zM2 4h2v3H3V6H2V4zm10 0h2v2h-1v1h-1V4z" />
      <path fill="#fff6e0" d="M5 3h2v3H5V3zm1 10h2v1H6v-1z" />
    </svg>
  );
}

export function ClosetPixelIcon({ size = 20, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M4 2h8v1h2v4h-2v7H4V7H2V3h2V2z" />
      <path fill="#fff6e0" d="M5 3h2v1h2V3h2v1h2v2h-2v7H5V6H3V4h2V3z" />
      <path fill="#e6cc9a" d="M10 4h1v9h-1V4zm-5 8h6v1H5v-1z" />
      <path fill="#ffca3a" d="M7 6h2v2H7V6z" />
      <path fill="#ff595e" d="M7 9h2v1H7V9z" />
    </svg>
  );
}

export function StarPixelIcon({ size = 20, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M7 1h2v3h1v1h5v2h-2v2h-1v1h1v4h-2v-1H9v-1H7v1H5v1H3v-4h1V9H3V7H1V5h5V4h1V1z" />
      <path fill="#ffca3a" d="M7 2h2v3h5v1h-2v2h-1v2h1v3h-1v-1H9v-1H7v1H5v1H4v-3h1V8H4V6H2V5h5V2z" />
      <path fill="#fff6e0" d="M7 4h1v2H6V5h1V4z" />
    </svg>
  );
}

export function GearPixelIcon({ size = 20, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M6 1h4v2h1l2-1 2 2-1 2v1h2v4h-2v1l1 2-2 2-2-1h-1v2H6v-2H5l-2 1-2-2 1-2v-1H0V7h2V6L1 4l2-2 2 1h1V1z" />
      <path fill="#19c3fb" d="M7 2h2v2h2l1-1 1 1-1 1v2h2v2h-2v2l1 1-1 1-1-1H9v2H7v-2H5l-1 1-1-1 1-1V9H2V7h2V5L3 4l1-1 1 1h2V2z" />
      <path fill="#24192e" d="M6 6h4v4H6V6z" />
      <path fill="#fff6e0" d="M7 7h2v2H7V7z" />
    </svg>
  );
}

export function EnvelopePixelIcon({ size = 22, open = false, className = '' }: IconProps & { open?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M1 3h14v10H1V3z" />
      <path fill={open ? '#ffca3a' : '#fff6e0'} d="M2 4h12v8H2V4z" />
      <path fill="#e6cc9a" d="M2 10h12v2H2v-2z" />
      <path fill="#24192e" d="M2 4h1v1h1v1h2v1h4V6h2V5h1V4h1v1h-1v1h-1v1h-2v1H6V7H4V6H3V5H2V4z" />
      <path fill="#ff595e" d="M7 7h2v2H7V7z" />
    </svg>
  );
}

export function PlayPixelIcon({ size = 20, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M3 1h3v1h2v1h2v1h2v1h1v6h-1v1h-2v1H8v1H6v1H3V1z" />
      <path fill="#fff6e0" d="M4 2h2v1h2v1h2v1h2v6h-2v1H8v1H6v1H4V2z" />
    </svg>
  );
}

export function PausePixelIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M2 2h5v12H2V2zm7 0h5v12H9V2z" />
      <path fill="#ff8c24" d="M3 3h3v10H3V3zm7 0h3v10h-3V3z" />
      <path fill="#ffca3a" d="M3 3h1v8H3V3zm7 0h1v8h-1V3z" />
    </svg>
  );
}

export function BackPixelIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M7 2h2v3h5v6H9v3H7v-2H5v-2H3V9H2V7h1V6h2V4h2V2z" />
      <path fill="#ff8c24" d="M7 4h1v2h5v4H8v2H7v-1H5V9H4V7h1V5h2V4z" />
    </svg>
  );
}

export function LockPixelIcon({ size = 16, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M5 2h6v4h2v8H3V6h2V2zm2 2v2h2V4H7z" />
      <path fill="#ffca3a" d="M4 7h8v6H4V7z" />
      <path fill="#24192e" d="M7 9h2v2H7V9z" />
    </svg>
  );
}

export function CheckPixelIcon({
  size = 16,
  fillColor = '#58b847',
  className = '',
}: IconProps & { fillColor?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <path fill="#24192e" d="M12 3h3v3h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H8v1H5v-1H4v-1H3v-1H2V9H1V6h3v1h1v1h2V7h1V6h1V5h1V4h2V3z" />
      <path fill={fillColor} d="M12 4h2v2h-1v1h-1v1h-1v1h-1v1H9v1H8v1H6v-1H5v-1H4V9H3V8H2V7h2v1h1v1h2V8h1V7h1V6h1V5h2V4z" />
    </svg>
  );
}
