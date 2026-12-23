import { PixelButton } from '../components/PixelButton';
import {
  BackPixelIcon,
  CheckPixelIcon,
  EnvelopePixelIcon,
  LockPixelIcon,
  TrophyPixelIcon,
} from '../components/PixelIcons';
import { SpriteCell } from '../components/SpriteCell';
import { getAccessoryById } from '../data/accessories';
import { OBSTACLE_CELLS } from '../data/spriteAtlas';
import {
  getLeagueForTrophies,
  getNextLeague,
  LEAGUES,
  TROPHY_MILESTONES,
  type TrophyMilestone,
} from '../data/trophies';
import type { SaveDataV1 } from '../services/storage';

interface TrophyRoadScreenProps {
  save: SaveDataV1;
  onBack: () => void;
  onClaimMilestone: (milestone: TrophyMilestone) => void;
}

export function TrophyRoadScreen({ save, onBack, onClaimMilestone }: TrophyRoadScreenProps) {
  const currentLeague = getLeagueForTrophies(save.trophies);
  const nextLeague = getNextLeague(save.trophies);
  const span = nextLeague ? nextLeague.minTrophies - currentLeague.minTrophies : 1;
  const pct = nextLeague
    ? Math.min(100, Math.round(((save.trophies - currentLeague.minTrophies) / span) * 100))
    : 100;

  return (
    <section className="flex h-full w-full flex-col bg-[#1b1630]">
      {/* Encabezado */}
      <header className="safe-top flex items-center justify-between gap-1 border-b-[3px] border-[#24192e] bg-[#2a2042] px-3 pb-2.5">
        <PixelButton variant="cream" onClick={onBack} className="shrink-0 px-2.5 py-1.5 text-[10px]">
          <BackPixelIcon size={14} />
          <span>VOLVER</span>
        </PixelButton>
        <h1 className="font-pixel-title text-center text-[10px] leading-tight text-[#ffca3a]">
          CAMINO DE COPAS
        </h1>
        <div className="pixel-pill flex shrink-0 items-center gap-1.5 px-2.5 py-1">
          <TrophyPixelIcon size={16} />
          <span className="text-xs font-bold text-[#ffca3a]">{save.trophies}</span>
        </div>
      </header>

      {/* Banner de Liga Actual estilo Brawl Stars */}
      <div className="border-b-[3px] border-[#24192e] bg-[#24192e] p-3">
        <div className="pixel-panel p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className="pixel-icon-silver flex h-11 w-11 shrink-0 items-center justify-center font-pixel-title text-xs text-[#24192e]"
                style={{ backgroundColor: currentLeague.color }}
              >
                {currentLeague.badgeText}
              </div>
              <div>
                <p className="text-[9px] uppercase text-[#5c476b]">LIGA ACTUAL</p>
                <p className="text-xs font-bold leading-tight text-[#24192e]">{currentLeague.name}</p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] font-bold text-[#c85600]">{save.trophies} COPAS</p>
              {nextLeague ? (
                <p className="text-[9px] text-[#5c476b]">Sig: {nextLeague.minTrophies}</p>
              ) : (
                <p className="text-[9px] font-bold text-[#2d7a22]">¡RANGO MÁXIMO!</p>
              )}
            </div>
          </div>

          <div className="mt-2.5 h-3.5 w-full border-2 border-[#24192e] bg-[#2a2042]">
            <div
              className="pixel-bar-fill h-full bg-[#f472b6] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Mini indicadores de las 6 ligas */}
          <div className="mt-2 flex items-center justify-between gap-1">
            {LEAGUES.map((l) => {
              const reached = save.trophies >= l.minTrophies;
              return (
                <div
                  key={l.id}
                  className={`flex-1 border border-[#24192e] py-0.5 text-center text-[8px] font-bold ${
                    reached ? 'text-[#24192e]' : 'bg-[#2a2042] text-[#fff6e0]/55'
                  }`}
                  style={reached ? { backgroundColor: l.color } : undefined}
                >
                  {l.minTrophies}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lista de Hitos Reclamables (sin truncado de títulos) */}
      <div className="pixel-scroll safe-bottom flex-1 space-y-2.5 p-3">
        {TROPHY_MILESTONES.map((m) => {
          const reached = save.trophies >= m.requiredTrophies;
          const claimed = save.claimedTrophies.includes(m.id);
          const canClaim = reached && !claimed;
          const acc = m.rewardType === 'accessory' && m.rewardItemId ? getAccessoryById(m.rewardItemId) : undefined;

          return (
            <div
              key={m.id}
              className={`flex items-center justify-between gap-2 p-2 ${
                canClaim
                  ? 'pixel-card-rose'
                  : claimed
                    ? 'border-[3px] border-[#24192e] bg-[#2a2042] text-[#e2e8f0] shadow-[inset_0_2px_0_#94a3b8,0_4px_0_#24192e]'
                    : 'pixel-card-silver'
              }`}
            >
              {/* Meta de copas */}
              <div className="pixel-icon-silver flex w-12 shrink-0 flex-col items-center bg-[#24192e] py-1.5 text-[#ffca3a]">
                <TrophyPixelIcon size={15} />
                <span className="mt-0.5 text-[9px] font-bold">{m.requiredTrophies}</span>
              </div>

              {/* Icono real de la recompensa + texto completo en 2 líneas limpias */}
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <div className="pixel-icon-silver flex h-10 w-10 shrink-0 items-center justify-center bg-[#f2dfb8]">
                  {m.rewardType === 'coins' ? (
                    <SpriteCell
                      sheet="obstacles"
                      col={OBSTACLE_CELLS.coin.col}
                      row={OBSTACLE_CELLS.coin.row}
                      size={28}
                    />
                  ) : m.rewardType === 'letter' ? (
                    <EnvelopePixelIcon size={24} open={claimed} />
                  ) : acc ? (
                    <SpriteCell
                      sheet={acc.owner === 'valentina' ? 'valentinaAccessories' : 'lokiAccessories'}
                      col={acc.gridCol}
                      row={acc.gridRow}
                      size={32}
                    />
                  ) : null}
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase leading-tight">{m.title}</p>
                  <p className="mt-0.5 text-[9px] leading-tight opacity-85">{m.rewardLabel}</p>
                </div>
              </div>

              {/* Acción */}
              <div className="shrink-0">
                {claimed ? (
                  <div className="flex min-h-[36px] items-center gap-1 border-2 border-[#24192e] bg-[#58b847] px-2 py-1 text-[9px] font-bold text-[#24192e]">
                    <CheckPixelIcon size={12} fillColor="#24192e" />
                    <span>LISTO</span>
                  </div>
                ) : canClaim ? (
                  <PixelButton
                    label="RECLAMAR"
                    variant="green"
                    className="animate-pixel-cta min-h-[38px] px-2.5 py-1.5 text-[9px]"
                    onClick={() => onClaimMilestone(m)}
                  />
                ) : (
                  <div className="flex items-center gap-1 border-2 border-[#24192e] bg-[#2a2042] px-2 py-1 text-[9px] text-[#d9cef2]">
                    <LockPixelIcon size={11} />
                    <span>FALTA</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
