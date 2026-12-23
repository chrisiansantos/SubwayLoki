import { PixelButton } from '../components/PixelButton';
import { CheckPixelIcon, PausePixelIcon, PlayPixelIcon } from '../components/PixelIcons';
import { SpriteCell } from '../components/SpriteCell';
import { OBSTACLE_CELLS } from '../data/spriteAtlas';
import { audioManager } from '../game/AudioManager';
import type { HudSnapshot } from '../game/GameEngine';

interface GameHUDProps {
  hud: HudSnapshot;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  onTogglePause: () => void;
  onRestart: () => void;
  onExitHome: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

export function GameHUD({
  hud,
  musicEnabled,
  sfxEnabled,
  onTogglePause,
  onRestart,
  onExitHome,
  onToggleMusic,
  onToggleSfx,
}: GameHUDProps) {
  const comboTierClass =
    hud.comboCount >= 5
      ? 'text-[#ff6996] animate-pulse'
      : hud.comboCount >= 4
        ? 'text-[#ffca3a]'
        : hud.comboCount >= 2
          ? 'text-[#19c3fb]'
          : 'text-[#fff6e0]';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Barra superior HUD */}
      <div className="safe-top flex items-start justify-between gap-2 px-3">
        {/* Izquierda: Pausa + Power-ups activos */}
        <div className="flex flex-col gap-2">
          <PixelButton
            variant="cream"
            onClick={onTogglePause}
            aria-label="Pausar"
            className="pointer-events-auto h-10 w-10 p-0"
          >
            <PausePixelIcon size={16} />
          </PixelButton>

          {/* Barras de Power-ups activos con sprite real */}
          {hud.magnetRatio > 0 && (
            <div className="pixel-pill flex items-center gap-1.5 px-2 py-1">
              <SpriteCell
                sheet="obstacles"
                col={OBSTACLE_CELLS.magnet.col}
                row={OBSTACLE_CELLS.magnet.row}
                size={20}
              />
              <div className="h-2.5 w-14 border-2 border-[#24192e] bg-[#1b1630]">
                <div
                  className="pixel-bar-fill h-full bg-[#19c3fb]"
                  style={{ width: `${Math.round(hud.magnetRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.balloonRatio > 0 && (
            <div className="pixel-pill flex items-center gap-1.5 px-2 py-1">
              <SpriteCell
                sheet="obstacles"
                col={OBSTACLE_CELLS.balloon.col}
                row={OBSTACLE_CELLS.balloon.row}
                size={20}
              />
              <div className="h-2.5 w-14 border-2 border-[#24192e] bg-[#1b1630]">
                <div
                  className="pixel-bar-fill h-full bg-[#ff6996]"
                  style={{ width: `${Math.round(hud.balloonRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.wingsRatio > 0 && (
            <div className="pixel-pill flex items-center gap-1.5 px-2 py-1">
              <SpriteCell
                sheet={OBSTACLE_CELLS.wings.sheet}
                col={OBSTACLE_CELLS.wings.col}
                row={OBSTACLE_CELLS.wings.row}
                size={20}
              />
              <div className="h-2.5 w-14 border-2 border-[#24192e] bg-[#1b1630]">
                <div
                  className="pixel-bar-fill h-full bg-[#40e0d0]"
                  style={{ width: `${Math.round(hud.wingsRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.starRatio > 0 && (
            <div className="pixel-pill flex items-center gap-1.5 px-2 py-1">
              <SpriteCell
                sheet={OBSTACLE_CELLS.star.sheet}
                col={OBSTACLE_CELLS.star.col}
                row={OBSTACLE_CELLS.star.row}
                size={20}
              />
              <div className="h-2.5 w-14 border-2 border-[#24192e] bg-[#1b1630]">
                <div
                  className="pixel-bar-fill h-full bg-[#ffca3a]"
                  style={{ width: `${Math.round(hud.starRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.shieldActive && (
            <div className="pixel-pill flex items-center gap-1.5 px-2 py-1">
              <SpriteCell
                sheet={OBSTACLE_CELLS.shield.sheet}
                col={OBSTACLE_CELLS.shield.col}
                row={OBSTACLE_CELLS.shield.row}
                size={20}
              />
              <span className="text-[9px] font-bold text-[#19c3fb]">ESCUDO</span>
            </div>
          )}
        </div>

        {/* Derecha: Multiplicador + Puntaje + Huellitas */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-stretch gap-1.5">
            {/* Multiplicador + racha combo con color por nivel */}
            <div className="pixel-pill flex h-[42px] flex-col items-center justify-center px-2">
              <div className="flex items-baseline gap-1 leading-none">
                <span className={`text-[11px] font-bold ${comboTierClass}`}>x{hud.multiplier}</span>
                {hud.comboCount > 1 && (
                  <span className="text-[8px] font-bold text-[#ffca3a]">C{hud.comboCount}</span>
                )}
              </div>
              <div className="mt-1 h-2 w-11 border-2 border-[#24192e] bg-[#1b1630]">
                <div
                  className={`pixel-bar-fill h-full ${hud.comboCount >= 5 ? 'bg-[#ff6996]' : 'bg-[#19c3fb]'}`}
                  style={{ width: `${Math.round(hud.comboProgress * 100)}%` }}
                />
              </div>
            </div>

            {/* Puntaje + distancia */}
            <div className="pixel-pill flex h-[42px] min-w-[96px] flex-col justify-center px-2.5 text-right">
              <p className="font-pixel-title text-[11px] leading-tight text-[#fff6e0]">
                {hud.score.toLocaleString()}
              </p>
              <p className="text-[9px] font-bold text-[#ffca3a]">{hud.distance}m</p>
            </div>
          </div>

          {/* Contador de huellitas */}
          <div className="pixel-pill flex items-center gap-1.5 px-2.5 py-1">
            <SpriteCell
              sheet="obstacles"
              col={OBSTACLE_CELLS.coin.col}
              row={OBSTACLE_CELLS.coin.row}
              size={18}
            />
            <span className="text-[12px] font-bold text-[#ffca3a]">{hud.coins}</span>
          </div>
        </div>
      </div>

      {/* Cuenta regresiva 3-2-1 al reanudar desde pausa */}
      {hud.resumeCountdown > 0 && !hud.paused && (
        <div className="flex flex-1 items-center justify-center">
          <div className="pixel-text-shadow font-pixel-title animate-bounce text-5xl text-[#ffca3a]">
            {hud.resumeCountdown}
          </div>
        </div>
      )}

      {/* Zona inferior: Alerta de Loki o guía inicial de gestos */}
      <div className="safe-bottom mb-2 flex flex-col items-center gap-2 px-3">
        {hud.alertActive && !hud.paused && (
          <div className="animate-bounce border-[3px] border-[#24192e] bg-[#ff595e] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#fff6e0] shadow-[0_3px_0_#24192e]">
            ¡LOKI CERCA — BUSCA UN HUESO!
          </div>
        )}

        {hud.showGestureHint && !hud.paused && !hud.alertActive && (
          <div className="pixel-pill px-3 py-1.5 text-center text-[9px] font-bold tracking-wide text-[#fff6e0]">
            <span className="text-[#ffca3a]">◀ ▶</span> CARRIL &nbsp;•&nbsp;{' '}
            <span className="text-[#19c3fb]">▲</span> SALTAR &nbsp;•&nbsp;{' '}
            <span className="text-[#ff6996]">▼</span> RODAR
          </div>
        )}
      </div>

      {/* Modal de Pausa */}
      {hud.paused && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#140e22]/80 p-4">
          <div className="pixel-panel pixel-scroll max-h-[88dvh] w-full max-w-[360px] p-4">
            <h2 className="font-pixel-title mb-3 text-center text-sm text-[#24192e]">PAUSA</h2>

            {/* Misiones activas */}
            <div className="mb-3 border-2 border-[#24192e] bg-[#f2dfb8] p-2.5">
              <p className="mb-1.5 text-[10px] font-bold uppercase text-[#24192e]">MISIONES ACTIVAS</p>
              <div className="space-y-2">
                {hud.missions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                  return (
                    <div key={m.id} className="text-[10px]">
                      <div className="mb-0.5 flex items-center justify-between gap-1.5">
                        <span className="flex min-w-0 items-center gap-1">
                          {m.completed && <CheckPixelIcon size={12} />}
                          <span className="leading-tight">{m.label}</span>
                        </span>
                        <span className="shrink-0 font-bold">
                          {m.progress}/{m.target}
                        </span>
                      </div>
                      <div className="h-2.5 w-full border border-[#24192e] bg-[#fff6e0]">
                        <div
                          className={`pixel-bar-fill h-full ${m.completed ? 'bg-[#58b847]' : 'bg-[#ff8c24]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Controles rápidos de audio */}
            <div className="mb-3 grid grid-cols-2 gap-2">
              <PixelButton
                label={`MÚSICA: ${musicEnabled ? 'ON' : 'OFF'}`}
                variant={musicEnabled ? 'cyan' : 'dark'}
                className="py-1.5 text-[10px]"
                onClick={onToggleMusic}
              />
              <PixelButton
                silent
                label={`SFX: ${sfxEnabled ? 'ON' : 'OFF'}`}
                variant={sfxEnabled ? 'cyan' : 'dark'}
                className="py-1.5 text-[10px]"
                onClick={() => {
                  const next = !sfxEnabled;
                  audioManager.setSettings(musicEnabled, next);
                  if (next) audioManager.playClick();
                  onToggleSfx();
                }}
              />
            </div>

            {/* Botones principales */}
            <div className="space-y-2">
              <PixelButton variant="green" className="w-full py-2.5 text-xs" onClick={onTogglePause}>
                <PlayPixelIcon size={16} />
                <span>CONTINUAR</span>
              </PixelButton>
              <div className="grid grid-cols-2 gap-2">
                <PixelButton label="REINICIAR" variant="gold" className="py-2 text-[11px]" onClick={onRestart} />
                <PixelButton label="INICIO" variant="pink" className="py-2 text-[11px]" onClick={onExitHome} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
