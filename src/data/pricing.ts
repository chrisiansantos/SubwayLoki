/**
 * Configuración centralizada de precios del Armario.
 * Mantiene precios bajos para pruebas y permite escalarlos todos desde una sola línea.
 */

// TODO: escalar precios para versión final
export const PRICE_MULTIPLIER = 1;

export function getScaledPrice(basePrice: number): number {
  if (basePrice <= 0) return 0;
  return Math.max(1, Math.round(basePrice * PRICE_MULTIPLIER));
}
