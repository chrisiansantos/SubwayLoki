/**
 * Metadatos generados automaticamente por scripts/process-assets.mjs.
 * Contiene las dimensiones reales de cada spritesheet y los centros exactos de carril del escenario.
 */

export const ROAD_LANE_CENTERS = [0.356, 0.5, 0.642] as const;

export const SPRITE_SHEETS = {
  valentinaRunJump: { path: 'assets/sprites/valentina_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaJeansRunJump: { path: 'assets/sprites/valentina_jeans_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaPsicologaRunJump: { path: 'assets/sprites/valentina_psicologa_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaCumpleRunJump: { path: 'assets/sprites/valentina_cumple_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  lokiRunJump: { path: 'assets/sprites/loki_run_jump.png', cols: 4, rows: 1, cellSize: 128 },
  lokiActions: { path: 'assets/sprites/loki_actions.png', cols: 4, rows: 1, cellSize: 128 },
  valentinaBase: { path: 'assets/sprites/valentina_base.png', cols: 2, rows: 2, cellSize: 128 },
  valentinaJeans: { path: 'assets/sprites/valentina_jeans.png', cols: 2, rows: 2, cellSize: 128 },
  valentinaPsicologa: { path: 'assets/sprites/valentina_psicologa.png', cols: 2, rows: 2, cellSize: 128 },
  valentinaCumple: { path: 'assets/sprites/valentina_cumple.png', cols: 2, rows: 2, cellSize: 128 },
  lokiTurnaround: { path: 'assets/sprites/loki_turnaround.png', cols: 2, rows: 2, cellSize: 128 },
  lokiWearing: { path: 'assets/sprites/loki_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  lokiWearingBack: { path: 'assets/sprites/loki_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaWearing: { path: 'assets/sprites/valentina_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaWearingBack: { path: 'assets/sprites/valentina_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaJeansWearing: { path: 'assets/sprites/valentina_jeans_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaJeansWearingBack: { path: 'assets/sprites/valentina_jeans_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaPsicologaWearing: { path: 'assets/sprites/valentina_psicologa_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaPsicologaWearingBack: { path: 'assets/sprites/valentina_psicologa_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaCumpleWearing: { path: 'assets/sprites/valentina_cumple_wearing.png', cols: 4, rows: 3, cellSize: 128 },
  valentinaCumpleWearingBack: { path: 'assets/sprites/valentina_cumple_wearing_back.png', cols: 4, rows: 3, cellSize: 128 },
  obstacles: { path: 'assets/obstacles/obstacles_collectibles.png', cols: 4, rows: 2, cellSize: 128 },
  obstaclesExtra: { path: 'assets/obstacles/obstacles_extra.png', cols: 4, rows: 2, cellSize: 128 },
  lokiAccessories: { path: 'assets/items/loki_accessories.png', cols: 4, rows: 3, cellSize: 96 },
  valentinaAccessories: { path: 'assets/items/valentina_accessories.png', cols: 4, rows: 3, cellSize: 96 },
} as const;

export const STATIC_ASSETS = {
  roadBg: 'assets/backgrounds/bucaramanga_road.webp',
  homeBg: 'assets/screens/home_bg.webp',
  gameoverBg: 'assets/screens/gameover_bg.webp',
  logo: 'assets/screens/logo.png',
} as const;

/**
 * Animaciones completas de 4 frames (512x128) para Loki corriendo/saltando con cada uno de sus 12 accesorios.
 * Extraidas y verificadas visualmente desde Sprites/Loki_Personaje_con_accesorios_Corriendo_saltando.jpg.
 */
export const LOKI_RUN_ACCESSORY_SHEETS: Record<
  string,
  { path: string; cols: 4; rows: 1; cellSize: 128 }
> = {
  loki_bandana_red: { path: 'assets/sprites/loki/loki_bandana_red.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bandana_yellow: { path: 'assets/sprites/loki/loki_bandana_yellow.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bandana_pink: { path: 'assets/sprites/loki/loki_bandana_pink.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bandana_confetti: { path: 'assets/sprites/loki/loki_bandana_confetti.png', cols: 4, rows: 1, cellSize: 128 },
  loki_collar_bell: { path: 'assets/sprites/loki/loki_collar_bell.png', cols: 4, rows: 1, cellSize: 128 },
  loki_collar_bone: { path: 'assets/sprites/loki/loki_collar_bone.png', cols: 4, rows: 1, cellSize: 128 },
  loki_chain_gold: { path: 'assets/sprites/loki/loki_chain_gold.png', cols: 4, rows: 1, cellSize: 128 },
  loki_bowtie_black: { path: 'assets/sprites/loki/loki_bowtie_black.png', cols: 4, rows: 1, cellSize: 128 },
  loki_crown: { path: 'assets/sprites/loki/loki_crown.png', cols: 4, rows: 1, cellSize: 128 },
  loki_party_hat: { path: 'assets/sprites/loki/loki_party_hat.png', cols: 4, rows: 1, cellSize: 128 },
  loki_shades: { path: 'assets/sprites/loki/loki_shades.png', cols: 4, rows: 1, cellSize: 128 },
  loki_harness_red: { path: 'assets/sprites/loki/loki_harness_red.png', cols: 4, rows: 1, cellSize: 128 },
};

/**
 * Variantes limpias (1 pose corriendo 128x128 por accesorio exclusivo) extraidas de
 * Sprites/Valentinca_con_accesorios_corriendo_todas_las_ropas.jpg, organizadas por outfit.
 * Las combinaciones ausentes o combinadas en esa hoja usan fallback automatico a valentina_*_wearing_back.png.
 */
export const VALENTINA_RUN_ACCESSORY_SPRITES: Record<string, Record<string, string>> = {
  valentina_base: {
    val_crown: 'assets/sprites/valentina/outfit_1/val_crown.png',
    val_bow_black: 'assets/sprites/valentina/outfit_1/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_1/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_1/val_glasses_classic.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_1/val_bracelet_silver.png',
  },
  valentina_psicologa: {
    val_crown: 'assets/sprites/valentina/outfit_2/val_crown.png',
    val_party_hat: 'assets/sprites/valentina/outfit_2/val_party_hat.png',
    val_bow_black: 'assets/sprites/valentina/outfit_2/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_2/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_2/val_glasses_classic.png',
    val_earrings_butterfly: 'assets/sprites/valentina/outfit_2/val_earrings_butterfly.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_2/val_bracelet_silver.png',
  },
  valentina_jeans: {
    val_crown: 'assets/sprites/valentina/outfit_3/val_crown.png',
    val_party_hat: 'assets/sprites/valentina/outfit_3/val_party_hat.png',
    val_bow_black: 'assets/sprites/valentina/outfit_3/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_3/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_3/val_glasses_classic.png',
    val_bag_black: 'assets/sprites/valentina/outfit_3/val_bag_black.png',
    val_earrings_butterfly: 'assets/sprites/valentina/outfit_3/val_earrings_butterfly.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_3/val_bracelet_silver.png',
  },
  valentina_cumple: {
    val_crown: 'assets/sprites/valentina/outfit_4/val_crown.png',
    val_party_hat: 'assets/sprites/valentina/outfit_4/val_party_hat.png',
    val_bow_black: 'assets/sprites/valentina/outfit_4/val_bow_black.png',
    val_bucket_hat: 'assets/sprites/valentina/outfit_4/val_bucket_hat.png',
    val_glasses_classic: 'assets/sprites/valentina/outfit_4/val_glasses_classic.png',
    val_headphones_pink: 'assets/sprites/valentina/outfit_4/val_headphones_pink.png',
    val_earrings_butterfly: 'assets/sprites/valentina/outfit_4/val_earrings_butterfly.png',
    val_bracelet_silver: 'assets/sprites/valentina/outfit_4/val_bracelet_silver.png',
  },
};

export const OBSTACLE_CELLS = {
  cone: { sheet: 'obstacles' as const, col: 0, row: 0 },
  bench: { sheet: 'obstacles' as const, col: 1, row: 0 },
  puddle: { sheet: 'obstacles' as const, col: 2, row: 0 },
  barrier: { sheet: 'obstaclesExtra' as const, col: 1, row: 0 },
  trashcan: { sheet: 'obstaclesExtra' as const, col: 0, row: 0 },
  planter: { sheet: 'obstaclesExtra' as const, col: 2, row: 0 },
  bollard: { sheet: 'obstaclesExtra' as const, col: 3, row: 0 },
  coin: { sheet: 'obstacles' as const, col: 0, row: 1 },
  bone: { sheet: 'obstacles' as const, col: 1, row: 1 },
  magnet: { sheet: 'obstacles' as const, col: 2, row: 1 },
  balloon: { sheet: 'obstacles' as const, col: 3, row: 1 },
  cupcake: { sheet: 'obstaclesExtra' as const, col: 0, row: 1 },
  star: { sheet: 'obstaclesExtra' as const, col: 1, row: 1 },
  wings: { sheet: 'obstaclesExtra' as const, col: 2, row: 1 },
  shield: { sheet: 'obstaclesExtra' as const, col: 3, row: 1 },
} as const;
