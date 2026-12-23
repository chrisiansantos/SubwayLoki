import { useState } from 'react';
import { PixelButton } from '../components/PixelButton';
import {
  CheckPixelIcon,
  ClosetPixelIcon,
  GearPixelIcon,
  PlayPixelIcon,
  StarPixelIcon,
  TrophyPixelIcon,
} from '../components/PixelIcons';
import { SpriteCell } from '../components/SpriteCell';
import { OBSTACLE_CELLS, STATIC_ASSETS } from '../data/spriteAtlas';
import { getLeagueForTrophies } from '../data/trophies';
import { resolveAssetUrl } from '../game/AssetLoader';
import type { SaveDataV1 } from '../services/storage';

interface HomeScreenProps {
  save: SaveDataV1;
  claimableTrophiesCount: number;
  claimableAchievementsCount: number;
  unreadLettersCount: number;
  hasAffordableClosetItem: boolean;
  onPlay: () => void;
  onOpenCloset: () => void;
  onOpenTrophies: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  save,
  claimableTrophiesCount,
  claimableAchievementsCount,
  unreadLettersCount,
  hasAffordableClosetItem,
  onPlay,
  onOpenCloset,
  onOpenTrophies,
  onOpenAchievements,
  onOpenSettings,
}: HomeScreenProps) {
  const [showMissions, setShowMissions] = useState(false);
  const league = getLeagueForTrophies(save.trophies);
  const completedMissions = save.activeMissions.filter((m) => m.completed).length;

  return (
    <section className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#1b1630]">
      {/* Fondo ilustrado 9:16 con sutil paralaje/movimiento vivo */}
      <img
        src={resolveAssetUrl(STATIC_ASSETS.homeBg)}
        alt="Bucaramanga SubwayLoki"
        className="pixelated animate-pixel-sway pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Barra superior simétrica (Copas, Récord, Huellitas) */}
      <header className="safe-top relative z-10 px-3">
        <div className="flex items-center justify-between gap-1.5">
          {/* Copas + Liga */}
          <button
            type="button"
            onClick={onOpenTrophies}
            className="pixel-pill flex h-11 items-center gap-1.5 px-2.5 text-left active:translate-y-0.5"
          >
            <TrophyPixelIcon size={18} />
            <div className="leading-none">
              <p className="text-[12px] font-bold text-[#ffca3a]">{save.trophies}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[8px] uppercase text-[#fff6e0]/85">
                <span
                  className="inline-block h-1.5 w-1.5"
                  style={{ backgroundColor: league.color }}
                />
                <span>COPAS</span>
              </p>
            </div>
          </button>

          {/* Récord */}
          <div className="pixel-pill flex h-11 flex-col items-center justify-center px-3 leading-tight">
            <span className="text-[8px] uppercase tracking-wider text-[#19c3fb]">RÉCORD</span>
            <span className="text-[12px] font-bold text-[#fff6e0]">{save.highScore.toLocaleString()}</span>
          </div>

          {/* Huellitas */}
          <button
            type="button"
            onClick={onOpenCloset}
            className="pixel-pill flex h-11 items-center gap-1.5 px-2.5 active:translate-y-0.5"
          >
            <SpriteCell
              sheet="obstacles"
              col={OBSTACLE_CELLS.coin.col}
              row={OBSTACLE_CELLS.coin.row}
              size={20}
            />
            <span className="text-[12px] font-bold text-[#ffca3a]">{save.coins}</span>
          </button>
        </div>

        {/* Logo flotante animado en el cielo limpio de Bucaramanga */}
        <div className="mt-2 flex flex-col items-center">
          <span className="pixel-text-shadow mb-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffca3a]">
            BUCARAMANGA 16-BIT
          </span>
          <img
            src={resolveAssetUrl(STATIC_ASSETS.logo)}
            alt="SubwayLoki"
            className="pixelated animate-pixel-float w-[82%] max-w-[300px] drop-shadow-[0_6px_0_rgba(36,25,46,0.65)]"
          />
        </div>
      </header>

      {/* Zona inferior: Misiones rápidas + CTA gigante + Barra estilo Subway Surfers */}
      <footer className="safe-bottom relative z-10 flex flex-col gap-2.5 px-3">
        {/* Panel compacto de Misiones Activas */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShowMissions((v) => !v)}
            className="pixel-pill flex items-center gap-2 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#fff6e0]"
          >
            <span className="bg-[#ff8c24] px-1.5 py-0.5 text-[#24192e]">x{save.permanentMultiplier}</span>
            <span>
              MISIONES ({completedMissions}/3) {showMissions ? '▼' : '▲'}
            </span>
          </button>

          {showMissions && (
            <div className="pixel-panel mt-1.5 w-full space-y-1.5 p-2.5 text-[10px]">
              <div className="flex items-center justify-between border-b-2 border-[#24192e]/20 pb-1">
                <span className="font-bold text-[#24192e]">SET DE MISIONES #{save.missionSetIndex + 1}</span>
                <span className="font-bold text-[#2d7a22]">+1 MULT AL COMPLETAR</span>
              </div>
              {save.activeMissions.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {m.completed ? (
                      <CheckPixelIcon size={14} />
                    ) : (
                      <span className="inline-block h-3 w-3 shrink-0 border-2 border-[#24192e] bg-[#fff6e0]" />
                    )}
                    <span className={`leading-tight ${m.completed ? 'line-through opacity-60' : ''}`}>
                      {m.label}
                    </span>
                  </div>
                  <span className="shrink-0 font-bold text-[#c85600]">+{m.rewardCoins}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botón principal pulsante */}
        <PixelButton
          variant="orange"
          onClick={onPlay}
          className="animate-pixel-cta w-full py-3.5 text-base tracking-wider"
        >
          <PlayPixelIcon size={20} />
          <span className="font-pixel-title text-[13px] drop-shadow-[0_2px_0_#24192e]">
            ¡TOCA PARA JUGAR!
          </span>
        </PixelButton>

        {/* Barra inferior estilo Subway Surfers */}
        <nav className="grid grid-cols-4 gap-2">
          <PixelButton
            variant="pink"
            dot={hasAffordableClosetItem}
            onClick={onOpenCloset}
            className="flex-col gap-1 px-1 py-2 text-[9px]"
          >
            <ClosetPixelIcon size={20} />
            <span>ARMARIO</span>
          </PixelButton>

          <PixelButton
            variant="gold"
            badgeCount={claimableTrophiesCount}
            onClick={onOpenTrophies}
            className="flex-col gap-1 px-1 py-2 text-[9px]"
          >
            <TrophyPixelIcon size={20} />
            <span>COPAS</span>
          </PixelButton>

          <PixelButton
            variant="cyan"
            badgeCount={claimableAchievementsCount + unreadLettersCount}
            onClick={onOpenAchievements}
            className="flex-col gap-1 px-1 py-2 text-[9px]"
          >
            <StarPixelIcon size={20} />
            <span>LOGROS</span>
          </PixelButton>

          <PixelButton
            variant="cream"
            onClick={onOpenSettings}
            className="flex-col gap-1 px-1 py-2 text-[9px]"
          >
            <GearPixelIcon size={20} />
            <span>AJUSTES</span>
          </PixelButton>
        </nav>
      </footer>
    </section>
  );
}
