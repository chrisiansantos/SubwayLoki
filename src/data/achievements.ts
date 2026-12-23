import type { SaveDataV1 } from '../services/storage';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  unlocksLetterId?: string;
  getValue: (save: SaveDataV1) => number;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach_first_run',
    title: 'Calentando Motores',
    description: 'Completa tu primera carrera en Bucaramanga.',
    target: 1,
    rewardCoins: 50,
    getValue: (s) => s.totalRuns,
  },
  {
    id: 'ach_runs_10',
    title: 'Adicción Real',
    description: 'Juega 20 carreras escapando de Loki.',
    target: 20,
    rewardCoins: 160,
    getValue: (s) => s.totalRuns,
  },
  {
    id: 'ach_dist_500',
    title: 'Vuelta a la Manzana',
    description: 'Alcanza 750m en una sola carrera.',
    target: 750,
    rewardCoins: 140,
    getValue: (s) => s.bestDistance,
  },
  {
    id: 'ach_dist_1200',
    title: 'Maratón de Cabecera',
    description: 'Alcanza 1,800m en una sola carrera.',
    target: 1800,
    rewardCoins: 300,
    getValue: (s) => s.bestDistance,
  },
  {
    id: 'ach_total_dist_5000',
    title: 'Trotamundos Bonita',
    description: 'Acumula 5,000m corridos en total.',
    target: 5000,
    rewardCoins: 140,
    unlocksLetterId: 'letter_secreta_5',
    getValue: (s) => s.totalDistance,
  },
  {
    id: 'ach_coins_100',
    title: 'Caza Huellitas',
    description: 'Recoge 250 huellitas doradas acumuladas.',
    target: 250,
    rewardCoins: 90,
    getValue: (s) => s.totalCoinsCollected,
  },
  {
    id: 'ach_coins_500',
    title: 'Tesoro de Loki',
    description: 'Recoge 1,000 huellitas doradas acumuladas.',
    target: 1000,
    rewardCoins: 220,
    getValue: (s) => s.totalCoinsCollected,
  },
  {
    id: 'ach_coins_1500',
    title: 'Millonaria en Huellas',
    description: 'Recoge 3,000 huellitas doradas acumuladas.',
    target: 3000,
    rewardCoins: 400,
    getValue: (s) => s.totalCoinsCollected,
  },
  {
    id: 'ach_jumps_30',
    title: 'Canguro 16-bit',
    description: 'Realiza 60 saltos sobre obstáculos.',
    target: 60,
    rewardCoins: 110,
    getValue: (s) => s.totalJumps,
  },
  {
    id: 'ach_jumps_150',
    title: 'Acróbata Urbana',
    description: 'Realiza 300 saltos acumulados.',
    target: 300,
    rewardCoins: 240,
    getValue: (s) => s.totalJumps,
  },
  {
    id: 'ach_nearmiss_10',
    title: '¡Por un Pelito!',
    description: 'Logra 20 esquives cercanos (¡CASI!).',
    target: 20,
    rewardCoins: 160,
    getValue: (s) => s.totalNearMisses,
  },
  {
    id: 'ach_nearmiss_40',
    title: 'Reflejos de Ninja',
    description: 'Logra 80 esquives cercanos (¡CASI!).',
    target: 80,
    rewardCoins: 320,
    getValue: (s) => s.totalNearMisses,
  },
  {
    id: 'ach_clean_400',
    title: 'Intocable',
    description: 'Corre 650m seguidos sin tropezar ni una vez.',
    target: 650,
    rewardCoins: 240,
    getValue: (s) => s.cleanBestDistance,
  },
  {
    id: 'ach_powerups_15',
    title: 'Full Power',
    description: 'Recoge 30 power-ups en carrera.',
    target: 30,
    rewardCoins: 180,
    getValue: (s) => s.totalPowerUps,
  },
  {
    id: 'ach_fashion_5',
    title: 'Estilista 16-bit',
    description: 'Desbloquea 8 accesorios en el Armario.',
    target: 8,
    rewardCoins: 220,
    getValue: (s) => s.unlockedAccessories.length,
  },
  {
    id: 'ach_outfits_3',
    title: 'Closet Completo',
    description: 'Desbloquea los 4 outfits de Valentina.',
    target: 4,
    rewardCoins: 380,
    getValue: (s) => s.unlockedSkins.length,
  },
  {
    id: 'ach_trophies_450',
    title: 'Leyenda del Parque',
    description: 'Alcanza 750 copas en el Camino de Copas.',
    target: 750,
    rewardCoins: 280,
    getValue: (s) => s.trophies,
  },
];
