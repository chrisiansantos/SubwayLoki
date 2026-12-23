export type MissionType =
  | 'run_coins'
  | 'run_jumps'
  | 'run_clean_dist'
  | 'run_nearmiss'
  | 'run_powerups'
  | 'run_bones'
  | 'run_dist'
  | 'run_combo';

export interface MissionDefinition {
  id: string;
  type: MissionType;
  label: string;
  target: number;
  rewardCoins: number;
}

export interface ActiveMissionState extends MissionDefinition {
  progress: number;
  completed: boolean;
}

/**
 * Sets rotativos de 3 misiones estilo Subway Surfers.
 * Al completar las 3 misiones de un set, sube +1 el multiplicador permanente (hasta x30) y rota al siguiente set.
 */
export const MISSION_SETS: MissionDefinition[][] = [
  [
    { id: 'm1_coins', type: 'run_coins', label: 'Recoge 50 huellitas en una carrera', target: 50, rewardCoins: 65 },
    { id: 'm1_jumps', type: 'run_jumps', label: 'Salta 12 veces en una carrera', target: 12, rewardCoins: 55 },
    { id: 'm1_clean', type: 'run_clean_dist', label: 'Alcanza 350m sin tropezar', target: 350, rewardCoins: 90 },
  ],
  [
    { id: 'm2_nearmiss', type: 'run_nearmiss', label: 'Haz 5 ¡CASI! en una carrera', target: 5, rewardCoins: 80 },
    { id: 'm2_powerups', type: 'run_powerups', label: 'Recoge 3 power-ups en una carrera', target: 3, rewardCoins: 75 },
    { id: 'm2_dist', type: 'run_dist', label: 'Corre 650m en una carrera', target: 650, rewardCoins: 105 },
  ],
  [
    { id: 'm3_coins', type: 'run_coins', label: 'Recoge 90 huellitas en una carrera', target: 90, rewardCoins: 115 },
    { id: 'm3_bones', type: 'run_bones', label: 'Recoge 3 huesos para calmar a Loki', target: 3, rewardCoins: 90 },
    { id: 'm3_combo', type: 'run_combo', label: 'Alcanza racha COMBO x5', target: 5, rewardCoins: 130 },
  ],
  [
    { id: 'm4_clean', type: 'run_clean_dist', label: 'Alcanza 650m sin tropezar', target: 650, rewardCoins: 145 },
    { id: 'm4_jumps', type: 'run_jumps', label: 'Salta 24 veces en una carrera', target: 24, rewardCoins: 110 },
    { id: 'm4_nearmiss', type: 'run_nearmiss', label: 'Haz 9 ¡CASI! en una carrera', target: 9, rewardCoins: 155 },
  ],
];

export function createMissionSet(setIndex: number): ActiveMissionState[] {
  const safeIdx = setIndex % MISSION_SETS.length;
  const loopScale = Math.floor(setIndex / MISSION_SETS.length);
  return MISSION_SETS[safeIdx].map((m) => {
    const scaledTarget =
      m.type === 'run_combo' ? Math.min(5, m.target + loopScale) : Math.round(m.target * (1 + loopScale * 0.25));
    return {
      ...m,
      id: `${m.id}_s${setIndex}`,
      target: scaledTarget,
      label: m.label.replace(String(m.target), String(scaledTarget)),
      progress: 0,
      completed: false,
    };
  });
}
