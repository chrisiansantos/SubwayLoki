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
    { id: 'm1_coins', type: 'run_coins', label: 'Recoge 35 huellitas en una carrera', target: 35, rewardCoins: 45 },
    { id: 'm1_jumps', type: 'run_jumps', label: 'Salta 8 veces en una carrera', target: 8, rewardCoins: 40 },
    { id: 'm1_clean', type: 'run_clean_dist', label: 'Alcanza 250m sin tropezar', target: 250, rewardCoins: 60 },
  ],
  [
    { id: 'm2_nearmiss', type: 'run_nearmiss', label: 'Haz 3 ¡CASI! en una carrera', target: 3, rewardCoins: 55 },
    { id: 'm2_powerups', type: 'run_powerups', label: 'Recoge 2 power-ups en una carrera', target: 2, rewardCoins: 50 },
    { id: 'm2_dist', type: 'run_dist', label: 'Corre 450m en una carrera', target: 450, rewardCoins: 70 },
  ],
  [
    { id: 'm3_coins', type: 'run_coins', label: 'Recoge 65 huellitas en una carrera', target: 65, rewardCoins: 75 },
    { id: 'm3_bones', type: 'run_bones', label: 'Recoge 2 huesos para calmar a Loki', target: 2, rewardCoins: 60 },
    { id: 'm3_combo', type: 'run_combo', label: 'Alcanza racha COMBO x4', target: 4, rewardCoins: 85 },
  ],
  [
    { id: 'm4_clean', type: 'run_clean_dist', label: 'Alcanza 450m sin tropezar', target: 450, rewardCoins: 95 },
    { id: 'm4_jumps', type: 'run_jumps', label: 'Salta 16 veces en una carrera', target: 16, rewardCoins: 70 },
    { id: 'm4_nearmiss', type: 'run_nearmiss', label: 'Haz 6 ¡CASI! en una carrera', target: 6, rewardCoins: 100 },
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
