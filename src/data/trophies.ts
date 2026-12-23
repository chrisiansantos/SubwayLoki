export interface LeagueDefinition {
  id: string;
  name: string;
  minTrophies: number;
  color: string;
  badgeText: string;
}

export type TrophyRewardType = 'coins' | 'accessory' | 'letter';

export interface TrophyMilestone {
  id: string;
  requiredTrophies: number;
  title: string;
  rewardType: TrophyRewardType;
  rewardAmount?: number;
  rewardItemId?: string;
  rewardLabel: string;
}

export const LEAGUES: LeagueDefinition[] = [
  { id: 'novata', name: 'Novata', minTrophies: 0, color: '#9ca3af', badgeText: 'NV' },
  { id: 'paseadora', name: 'Paseadora', minTrophies: 100, color: '#58b847', badgeText: 'PS' },
  { id: 'cabecera', name: 'Sprinter de Cabecera', minTrophies: 250, color: '#19c3fb', badgeText: 'SC' },
  { id: 'parque', name: 'Reina del Parque', minTrophies: 450, color: '#ff8c24', badgeText: 'RP' },
  { id: 'bucaramanga', name: 'Leyenda de Bucaramanga', minTrophies: 700, color: '#ff6996', badgeText: 'LB' },
  { id: 'reina_loki', name: 'Reina de Loki', minTrophies: 1000, color: '#ffca3a', badgeText: 'RL' },
];

export const TROPHY_MILESTONES: TrophyMilestone[] = [
  {
    id: 'tr_25',
    requiredTrophies: 40,
    title: 'Primer Paseo',
    rewardType: 'coins',
    rewardAmount: 80,
    rewardLabel: '+80 Huellitas',
  },
  {
    id: 'tr_60',
    requiredTrophies: 60,
    title: 'Sobre Inicial',
    rewardType: 'letter',
    rewardItemId: 'letter_cumple_1',
    rewardLabel: 'Carta #1: Un juego para siempre',
  },
  {
    id: 'tr_100',
    requiredTrophies: 150,
    title: 'Liga Paseadora',
    rewardType: 'accessory',
    rewardItemId: 'loki_bandana_confetti',
    rewardLabel: 'Pañoleta Cumple (Loki)',
  },
  {
    id: 'tr_175',
    requiredTrophies: 200,
    title: 'Bono de Energía',
    rewardType: 'coins',
    rewardAmount: 150,
    rewardLabel: '+150 Huellitas',
  },
  {
    id: 'tr_250',
    requiredTrophies: 250,
    title: 'Sprinter Cabecera',
    rewardType: 'letter',
    rewardItemId: 'letter_cafe_2',
    rewardLabel: 'Vale #2: Tu postre favorito',
  },
  {
    id: 'tr_350',
    requiredTrophies: 380,
    title: 'Cofre Bonito',
    rewardType: 'coins',
    rewardAmount: 250,
    rewardLabel: '+250 Huellitas',
  },
  {
    id: 'tr_450',
    requiredTrophies: 500,
    title: 'Reina del Parque',
    rewardType: 'accessory',
    rewardItemId: 'val_headphones_pink',
    rewardLabel: 'Audífonos Azules (Val)',
  },
  {
    id: 'tr_575',
    requiredTrophies: 575,
    title: 'Sobre de Cine',
    rewardType: 'letter',
    rewardItemId: 'letter_pelis_3',
    rewardLabel: 'Vale #3: ¡Nos vamos al cine!',
  },
  {
    id: 'tr_700',
    requiredTrophies: 750,
    title: 'Leyenda Urbana',
    rewardType: 'accessory',
    rewardItemId: 'loki_crown',
    rewardLabel: 'Corona Real (Loki)',
  },
  {
    id: 'tr_850',
    requiredTrophies: 850,
    title: 'Sobre VIP Loki',
    rewardType: 'letter',
    rewardItemId: 'letter_paseo_4',
    rewardLabel: 'Vale #4: Regalito pelito',
  },
  {
    id: 'tr_1000',
    requiredTrophies: 1100,
    title: 'Reina de Loki',
    rewardType: 'accessory',
    rewardItemId: 'val_crown',
    rewardLabel: 'Corona Reina (Val)',
  },
  {
    id: 'tr_1250',
    requiredTrophies: 1250,
    title: 'Sobre Dorado',
    rewardType: 'letter',
    rewardItemId: 'letter_comodin_6',
    rewardLabel: 'Vale #6: Una cita sorpresa',
  },
  {
    id: 'tr_1600',
    requiredTrophies: 1600,
    title: 'Cofre Real',
    rewardType: 'coins',
    rewardAmount: 450,
    rewardLabel: '+450 Huellitas',
  },
  {
    id: 'tr_2000',
    requiredTrophies: 2000,
    title: 'Corona Eterna',
    rewardType: 'coins',
    rewardAmount: 700,
    rewardLabel: '+700 Huellitas',
  },
];

export function getLeagueForTrophies(trophies: number): LeagueDefinition {
  let current = LEAGUES[0];
  for (const league of LEAGUES) {
    if (trophies >= league.minTrophies) current = league;
  }
  return current;
}

export function getNextLeague(trophies: number): LeagueDefinition | null {
  for (const league of LEAGUES) {
    if (trophies < league.minTrophies) return league;
  }
  return null;
}

export function getNextUnclaimedMilestone(trophies: number, claimedIds: string[]): TrophyMilestone | null {
  for (const m of TROPHY_MILESTONES) {
    if (!claimedIds.includes(m.id) && trophies < m.requiredTrophies) {
      return m;
    }
  }
  return null;
}
