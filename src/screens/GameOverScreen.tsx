import { useEffect, useState } from 'react';
import { PixelButton } from '../components/PixelButton';
import {
  ClosetPixelIcon,
  EnvelopePixelIcon,
  PlayPixelIcon,
  TrophyPixelIcon,
} from '../components/PixelIcons';
import { SpriteCell } from '../components/SpriteCell';
import { OBSTACLE_CELLS, STATIC_ASSETS } from '../data/spriteAtlas';
import { getLeagueForTrophies, getNextLeague, getNextUnclaimedMilestone } from '../data/trophies';
import { resolveAssetUrl } from '../game/AssetLoader';
import type { RunSummary } from '../game/GameEngine';
import type { SaveDataV1 } from '../services/storage';

interface GameOverScreenProps {
  summary: RunSummary;
  save: SaveDataV1;
  isNewRecord: boolean;
  rankedUpLeagueName: string | null;
  missionBonusCoins: number;
  claimableTrophiesCount: number;
  unreadLettersCount: number;
  onPlayAgain: () => void;
  onOpenCloset: () => void;
  onOpenTrophies: () => void;
  onOpenLetters: () => void;
  onGoHome: () => void;
}

export function GameOverScreen({
  summary,
  save,
  isNewRecord,
  rankedUpLeagueName,
  missionBonusCoins,
  claimableTrophiesCount,
  unreadLettersCount,
  onPlayAgain,
  onOpenCloset,
  onOpenTrophies,
  onOpenLetters,
  onGoHome,
}: GameOverScreenProps) {
  const [animProgress, setAnimProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const duration = 850;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);
      if (t < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [summary]);

  // Reinicio inmediato con Espacio / Enter en PC (ignorando key-repeat por salto mantenido)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlayAgain();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPlayAgain]);

  const shownScore = Math.round(summary.score * animProgress);
  const shownDist = Math.round(summary.distance * animProgress);
  const shownCoins = Math.round((summary.coins + missionBonusCoins) * animProgress);
  const shownTrophies = Math.round(summary.trophiesEarned * animProgress);

  const league = getLeagueForTrophies(save.trophies);
  const nextLeague = getNextLeague(save.trophies);
  const nextMilestone = getNextUnclaimedMilestone(save.trophies, save.claimedTrophies);
  const span = nextLeague ? nextLeague.minTrophies - league.minTrophies : 1;
  const leaguePct = nextLeague
    ? Math.min(100, Math.round(((save.trophies - league.minTrophies) / span) * 100))
    : 100;

  return (
    <section className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#1b1630]">
      {/* Ilustracion 9:16 elevada para que Valentina y Loki queden 100% visibles sobre la tarjeta */}
      <img
        src={resolveAssetUrl(STATIC_ASSETS.gameoverBg)}
        alt="Loki atrapó a Valentina"
        className="pixelated pointer-events-none absolute inset-x-0 -top-24 h-[88%] w-full object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1b1630]/82 via-transparent via-45% to-[#1b1630] to-68%" />

      {/* Encabezado superior ubicado limpiamente bajo la zona de ToastBanner en el cielo abierto */}
      <header
        className="relative z-10 flex flex-col items-center px-4 text-center"
        style={{ paddingTop: 'calc(var(--safe-top) + 84px)' }}
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {isNewRecord && (
            <div className="animate-bounce border-[3px] border-[#24192e] bg-[#ffca3a] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#24192e] shadow-[0_3px_0_#24192e]">
              ★ ¡NUEVO RÉCORD! ★
            </div>
          )}
          {rankedUpLeagueName && (
            <div className="border-[3px] border-[#24192e] bg-[#58b847] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#fff6e0] shadow-[0_3px_0_#24192e]">
              ¡SUBISTE A {rankedUpLeagueName}!
            </div>
          )}
        </div>
        <h1 className="font-pixel-title pixel-text-shadow mt-1.5 text-base text-[#ffca3a]">
          ¡ATRAPADA!
        </h1>
        <p className="pixel-text-shadow mt-0.5 text-[10px] font-bold text-[#fff6e0]">
          {summary.tagline}
        </p>
      </header>

      {/* Tarjeta compacta de resumen + gancho de rejugabilidad + Acciones */}
      <footer className="safe-bottom relative z-10 space-y-2 px-3">
        <div className="pixel-panel p-2.5">
          {/* Puntaje principal + bono de misiones si hubo */}
          <div className="mb-2 flex items-baseline justify-between border-b-2 border-[#24192e]/20 pb-1.5">
            <span className="text-[10px] font-bold uppercase text-[#5c476b]">PUNTAJE</span>
            <div className="text-right">
              <span className="font-pixel-title text-base text-[#24192e]">
                {shownScore.toLocaleString()}
              </span>
              {missionBonusCoins > 0 && (
                <p className="text-[8px] font-bold text-[#2d7a22]">
                  +{missionBonusCoins} HUELLITAS POR MISIÓN
                </p>
              )}
            </div>
          </div>

          {/* 3 métricas clave con count-up */}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="border-2 border-[#24192e] bg-[#f2dfb8] p-1.5">
              <p className="text-[8px] uppercase text-[#5c476b]">DISTANCIA</p>
              <p className="mt-0.5 text-xs font-bold text-[#24192e]">{shownDist}m</p>
            </div>

            <div className="border-2 border-[#24192e] bg-[#f2dfb8] p-1.5">
              <p className="text-[8px] uppercase text-[#5c476b]">HUELLITAS</p>
              <div className="mt-0.5 flex items-center justify-center gap-1">
                <SpriteCell
                  sheet="obstacles"
                  col={OBSTACLE_CELLS.coin.col}
                  row={OBSTACLE_CELLS.coin.row}
                  size={15}
                />
                <span className="text-xs font-bold text-[#c85600]">+{shownCoins}</span>
              </div>
            </div>

            <div className="border-2 border-[#24192e] bg-[#f2dfb8] p-1.5">
              <p className="text-[8px] uppercase text-[#5c476b]">COPAS</p>
              <div className="mt-0.5 flex items-center justify-center gap-1">
                <TrophyPixelIcon size={14} />
                <span className="text-xs font-bold text-[#2d7a22]">+{shownTrophies}</span>
              </div>
            </div>
          </div>

          {/* Barra al siguiente rango + gancho de próxima recompensa */}
          <div className="mt-2 border-2 border-[#24192e] bg-[#2a2042] p-2 text-[#fff6e0]">
            <div className="mb-1 flex items-center justify-between text-[9px]">
              <span className="font-bold text-[#ffca3a]">{league.name}</span>
              <span>
                {save.trophies}
                {nextLeague ? ` / ${nextLeague.minTrophies}` : ' MÁX'}
              </span>
            </div>
            <div className="h-2.5 w-full border-2 border-[#24192e] bg-[#1b1630]">
              <div
                className="pixel-bar-fill h-full bg-[#ffca3a] transition-all duration-500"
                style={{ width: `${leaguePct}%` }}
              />
            </div>
            {nextMilestone && (
              <p className="mt-1 text-center text-[8px] text-[#19c3fb]">
                A solo {nextMilestone.requiredTrophies - save.trophies} copas de: {nextMilestone.rewardLabel}
              </p>
            )}
          </div>
        </div>

        {/* Acceso directo si acaba de desbloquear carta o recompensa de copas */}
        {unreadLettersCount > 0 ? (
          <PixelButton
            variant="pink"
            onClick={onOpenLetters}
            className="animate-pixel-cta w-full py-2 text-[11px]"
          >
            <EnvelopePixelIcon size={18} open />
            <span>¡ABRIR NUEVA CARTA DE CUMPLE!</span>
          </PixelButton>
        ) : claimableTrophiesCount > 0 ? (
          <PixelButton
            variant="gold"
            onClick={onOpenTrophies}
            className="animate-pixel-cta w-full py-2 text-[11px]"
          >
            <TrophyPixelIcon size={16} />
            <span>¡RECLAMAR PREMIO EN COPAS ({claimableTrophiesCount})!</span>
          </PixelButton>
        ) : null}

        {/* Botones inmediatos */}
        <PixelButton
          variant="green"
          onClick={onPlayAgain}
          className="animate-pixel-cta w-full py-3 text-sm"
        >
          <PlayPixelIcon size={18} />
          <span className="font-pixel-title text-xs">JUGAR DE NUEVO</span>
        </PixelButton>

        <div className="grid grid-cols-2 gap-2">
          <PixelButton variant="pink" onClick={onOpenCloset} className="py-2 text-xs">
            <ClosetPixelIcon size={16} />
            <span>ARMARIO</span>
          </PixelButton>
          <PixelButton label="INICIO" variant="cream" onClick={onGoHome} className="py-2 text-xs" />
        </div>
      </footer>
    </section>
  );
}
