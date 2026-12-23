/**
 * Configuración centralizada de precios del Armario.
 * Escalada para progresión real (mantiene todos los precios centralizados en una sola línea).
 */
export const PRICE_MULTIPLIER = 2.5;

export function getScaledPrice(basePrice: number): number {
  if (basePrice <= 0) return 0;
  return Math.max(1, Math.round(basePrice * PRICE_MULTIPLIER));
}
