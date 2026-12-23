export type AccessoryOwner = 'loki' | 'valentina';
export type AccessorySlot = 'head' | 'eyes' | 'neck' | 'extra';

export interface AnchorConfig {
  /** Posición normalizada X respecto al centro del sprite (-0.5..0.5) */
  dx: number;
  /** Posición normalizada Y desde el borde superior del sprite (0..1) */
  dy: number;
  /** Escala uniforme relativa al tamaño del sprite (conserva proporción exacta 1:1 del pixel art) */
  scale: number;
  /** Si se oculta en vista de espalda (ej. lentes o collar frontal) */
  hideOnBack?: boolean;
}

export interface LokiBackOverlay {
  kind: 'collar_band' | 'hoodie_back';
  primaryColor: string;
  accentColor: string;
  dotColor?: string;
}

export interface AccessoryDefinition {
  id: string;
  owner: AccessoryOwner;
  slot: AccessorySlot;
  categoryLabel: string;
  name: string;
  gridCol: number;
  gridRow: number;
  costCoins: number;
  unlockSource: 'default' | 'coins' | 'trophy';
  requiredTrophies?: number;
  frontAnchor: AnchorConfig;
  backAnchor: AnchorConfig;
  /** Overlay pixel-perfect de espalda para accesorios de cuello/cuerpo de Loki en carrera */
  lokiBackOverlay?: LokiBackOverlay;
}

/**
 * Mapa calibrado pixel-perfect para las nuevas hojas de bajos bits (Accesorios_Loki y Accesorios_Valentina)
 * con escala uniforme 1:1 y coordenadas verificadas contra Loki_Con_accesorios y Valentina_Con_accesorios.
 */
export const ACCESSORIES: AccessoryDefinition[] = [
  // ===================== LOKI (4x3 bajos bits) =====================
  {
    id: 'loki_bandana_red',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Pañoleta',
    name: 'Roja Clásica',
    gridCol: 0,
    gridRow: 0,
    costCoins: 0,
    unlockSource: 'default',
    frontAnchor: { dx: 0, dy: 0.72, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    // Ya viene pintada en el sprite base de espalda de Loki
  },
  {
    id: 'loki_bandana_yellow',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Pañoleta',
    name: 'Girasol',
    gridCol: 1,
    gridRow: 0,
    costCoins: 60,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.72, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#f5b82e', accentColor: '#c97b18', dotColor: '#593315' },
  },
  {
    id: 'loki_bandana_pink',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Pañoleta',
    name: 'Floral Rosa',
    gridCol: 2,
    gridRow: 0,
    costCoins: 80,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.72, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#f598b4', accentColor: '#d15a83', dotColor: '#fff6e0' },
  },
  {
    id: 'loki_bandana_confetti',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Pañoleta',
    name: 'Cumpleaños',
    gridCol: 3,
    gridRow: 0,
    costCoins: 0,
    unlockSource: 'trophy',
    requiredTrophies: 100,
    frontAnchor: { dx: 0, dy: 0.72, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#9b59d6', accentColor: '#6b32a8', dotColor: '#ffca3a' },
  },
  {
    id: 'loki_collar_bell',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Collar',
    name: 'Cascabel',
    gridCol: 0,
    gridRow: 1,
    costCoins: 110,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.71, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#8d5524', accentColor: '#5c3317', dotColor: '#ffca3a' },
  },
  {
    id: 'loki_collar_bone',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Collar',
    name: 'Huesito',
    gridCol: 1,
    gridRow: 1,
    costCoins: 130,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.71, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#2d74c4', accentColor: '#1b4985', dotColor: '#e6edf7' },
  },
  {
    id: 'loki_chain_gold',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Collar',
    name: 'Cadena Flow',
    gridCol: 2,
    gridRow: 1,
    costCoins: 180,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.71, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#ffca3a', accentColor: '#c97b18', dotColor: '#fff6e0' },
  },
  {
    id: 'loki_bowtie_black',
    owner: 'loki',
    slot: 'neck',
    categoryLabel: 'Collar',
    name: 'Corbatín',
    gridCol: 3,
    gridRow: 1,
    costCoins: 150,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.71, scale: 0.44 },
    backAnchor: { dx: 0, dy: 0.36, scale: 0.36 },
    lokiBackOverlay: { kind: 'collar_band', primaryColor: '#2e2a38', accentColor: '#191421', dotColor: '#d9d4e3' },
  },
  {
    id: 'loki_crown',
    owner: 'loki',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Corona Loki',
    gridCol: 0,
    gridRow: 2,
    costCoins: 0,
    unlockSource: 'trophy',
    requiredTrophies: 700,
    frontAnchor: { dx: 0, dy: 0.19, scale: 0.39 },
    backAnchor: { dx: 0, dy: 0.16, scale: 0.40 },
  },
  {
    id: 'loki_party_hat',
    owner: 'loki',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Gorro Fiesta',
    gridCol: 1,
    gridRow: 2,
    costCoins: 140,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.17, scale: 0.38 },
    backAnchor: { dx: 0, dy: 0.10, scale: 0.38 },
  },
  {
    id: 'loki_shades',
    owner: 'loki',
    slot: 'eyes',
    categoryLabel: 'Lentes',
    name: 'Gafas Cool',
    gridCol: 2,
    gridRow: 2,
    costCoins: 200,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.48, scale: 0.38 },
    backAnchor: { dx: 0, dy: 0.24, scale: 0.34, hideOnBack: true },
  },
  {
    id: 'loki_harness_red',
    owner: 'loki',
    slot: 'extra',
    categoryLabel: 'Ropa',
    name: 'Hoodie Rojo',
    gridCol: 3,
    gridRow: 2,
    costCoins: 160,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.79, scale: 0.56 },
    backAnchor: { dx: 0, dy: 0.52, scale: 0.48 },
    lokiBackOverlay: { kind: 'hoodie_back', primaryColor: '#c92a35', accentColor: '#8c1922', dotColor: '#ff595e' },
  },

  // ===================== VALENTINA (4x3 bajos bits) =====================
  {
    id: 'val_crown',
    owner: 'valentina',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Corona Reina',
    gridCol: 0,
    gridRow: 0,
    costCoins: 0,
    unlockSource: 'trophy',
    requiredTrophies: 1000,
    frontAnchor: { dx: 0, dy: 0.08, scale: 0.36 },
    backAnchor: { dx: 0, dy: 0.08, scale: 0.36 },
  },
  {
    id: 'val_party_hat',
    owner: 'valentina',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Gorro Cumple',
    gridCol: 1,
    gridRow: 0,
    costCoins: 100,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.04, scale: 0.38 },
    backAnchor: { dx: 0, dy: 0.04, scale: 0.38 },
  },
  {
    id: 'val_bow_black',
    owner: 'valentina',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Moño Coquette',
    gridCol: 2,
    gridRow: 0,
    costCoins: 90,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.12, scale: 0.38 },
    backAnchor: { dx: 0, dy: 0.15, scale: 0.38 },
  },
  {
    id: 'val_bucket_hat',
    owner: 'valentina',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Gorro Beanie',
    gridCol: 3,
    gridRow: 0,
    costCoins: 130,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.13, scale: 0.46 },
    backAnchor: { dx: 0, dy: 0.13, scale: 0.46 },
  },
  {
    id: 'val_glasses_classic',
    owner: 'valentina',
    slot: 'eyes',
    categoryLabel: 'Lentes',
    name: 'Clásicas',
    gridCol: 0,
    gridRow: 1,
    costCoins: 70,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.36, scale: 0.29 },
    backAnchor: { dx: 0, dy: 0.35, scale: 0.29, hideOnBack: true },
  },
  {
    id: 'val_glasses_heart',
    owner: 'valentina',
    slot: 'eyes',
    categoryLabel: 'Lentes',
    name: 'Corazón',
    gridCol: 1,
    gridRow: 1,
    costCoins: 140,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.36, scale: 0.29 },
    backAnchor: { dx: 0, dy: 0.35, scale: 0.29, hideOnBack: true },
  },
  {
    id: 'val_glasses_aviator',
    owner: 'valentina',
    slot: 'eyes',
    categoryLabel: 'Lentes',
    name: 'Aviador',
    gridCol: 2,
    gridRow: 1,
    costCoins: 160,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.36, scale: 0.30 },
    backAnchor: { dx: 0, dy: 0.35, scale: 0.30, hideOnBack: true },
  },
  {
    id: 'val_necklace_heart',
    owner: 'valentina',
    slot: 'neck',
    categoryLabel: 'Collar',
    name: 'Collar Gema',
    gridCol: 3,
    gridRow: 1,
    costCoins: 120,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.56, scale: 0.24 },
    backAnchor: { dx: 0, dy: 0.50, scale: 0.24, hideOnBack: true },
  },
  {
    id: 'val_headphones_pink',
    owner: 'valentina',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Audífonos',
    gridCol: 0,
    gridRow: 2,
    costCoins: 0,
    unlockSource: 'trophy',
    requiredTrophies: 450,
    frontAnchor: { dx: 0, dy: 0.25, scale: 0.52 },
    backAnchor: { dx: 0, dy: 0.24, scale: 0.52 },
  },
  {
    id: 'val_bag_black',
    owner: 'valentina',
    slot: 'extra',
    categoryLabel: 'Extra',
    name: 'Bolso Cruzado',
    gridCol: 1,
    gridRow: 2,
    costCoins: 170,
    unlockSource: 'coins',
    frontAnchor: { dx: 0.04, dy: 0.70, scale: 0.44 },
    backAnchor: { dx: 0.05, dy: 0.70, scale: 0.43 },
  },
  {
    id: 'val_earrings_butterfly',
    owner: 'valentina',
    slot: 'extra',
    categoryLabel: 'Extra',
    name: 'Hebillas Rosas',
    gridCol: 2,
    gridRow: 2,
    costCoins: 150,
    unlockSource: 'coins',
    frontAnchor: { dx: 0.14, dy: 0.21, scale: 0.24 },
    backAnchor: { dx: 0.14, dy: 0.21, scale: 0.24 },
  },
  {
    id: 'val_bracelet_silver',
    owner: 'valentina',
    slot: 'head',
    categoryLabel: 'Cabeza',
    name: 'Diadema Blanca',
    gridCol: 3,
    gridRow: 2,
    costCoins: 95,
    unlockSource: 'coins',
    frontAnchor: { dx: 0, dy: 0.16, scale: 0.42 },
    backAnchor: { dx: 0, dy: 0.16, scale: 0.42 },
  },
];

export function getAccessoryById(id: string): AccessoryDefinition | undefined {
  return ACCESSORIES.find((a) => a.id === id);
}
