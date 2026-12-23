import { useState } from 'react';
import { PixelButton } from '../components/PixelButton';
import {
  BackPixelIcon,
  CheckPixelIcon,
  EnvelopePixelIcon,
  LockPixelIcon,
  StarPixelIcon,
} from '../components/PixelIcons';
import { SpriteCell } from '../components/SpriteCell';
import { ACHIEVEMENTS, type AchievementDefinition } from '../data/achievements';
import { BIRTHDAY_LETTERS, BIRTHDAY_LETTERS_TITLE, type BirthdayLetter } from '../data/messages';
import { OBSTACLE_CELLS } from '../data/spriteAtlas';
import type { SaveDataV1 } from '../services/storage';

interface AchievementsScreenProps {
  save: SaveDataV1;
  initialTab?: 'achievements' | 'letters';
  onBack: () => void;
  onClaimAchievement: (ach: AchievementDefinition) => void;
  onOpenLetter: (letterId: string) => void;
}

export function AchievementsScreen({
  save,
  initialTab = 'achievements',
  onBack,
  onClaimAchievement,
  onOpenLetter,
}: AchievementsScreenProps) {
  const [tab, setTab] = useState<'achievements' | 'letters'>(initialTab);
  const [readingLetter, setReadingLetter] = useState<BirthdayLetter | null>(null);

  const unlockedAchCount = ACHIEVEMENTS.filter((a) => a.getValue(save) >= a.target).length;
  const isLetterUnlocked = (l: BirthdayLetter): boolean => {
    if (save.unlockedLetters.includes(l.id)) return true;
    if (l.unlockMethod === 'achievement' && l.requiredAchievementId) {
      return save.unlockedAchievements.includes(l.requiredAchievementId);
    }
    return false;
  };
  const unreadLetters = BIRTHDAY_LETTERS.filter(
    (l) => isLetterUnlocked(l) && !save.openedLetters.includes(l.id),
  ).length;

  return (
    <section className="flex h-full w-full flex-col bg-[#1b1630]">
      {/* Encabezado */}
      <header className="safe-top flex items-center justify-between gap-1 border-b-[3px] border-[#24192e] bg-[#2a2042] px-3 pb-2.5">
        <PixelButton variant="cream" onClick={onBack} className="shrink-0 px-2.5 py-1.5 text-[10px]">
          <BackPixelIcon size={14} />
          <span>VOLVER</span>
        </PixelButton>
        <h1 className="font-pixel-title text-center text-[10px] leading-tight text-[#19c3fb]">
          LOGROS Y CARTAS
        </h1>
        <div className="pixel-pill flex shrink-0 items-center gap-1 px-2 py-1 text-[11px] font-bold text-[#ffca3a]">
          <StarPixelIcon size={15} />
          <span>
            {unlockedAchCount}/{ACHIEVEMENTS.length}
          </span>
        </div>
      </header>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 border-b-[3px] border-[#24192e] bg-[#24192e] p-2.5">
        <PixelButton
          label={`LOGROS (${ACHIEVEMENTS.length})`}
          variant={tab === 'achievements' ? 'cyan' : 'dark'}
          className="py-2 text-[11px]"
          onClick={() => setTab('achievements')}
        />
        <PixelButton
          label="CARTAS CUMPLE"
          variant={tab === 'letters' ? 'pink' : 'dark'}
          badgeCount={unreadLetters}
          className="py-2 text-[11px]"
          onClick={() => setTab('letters')}
        />
      </div>

      {/* Contenido scrollable */}
      <div className="pixel-scroll safe-bottom flex-1 space-y-2.5 p-3">
        {tab === 'achievements' ? (
          ACHIEVEMENTS.map((ach) => {
            const val = Math.min(ach.target, ach.getValue(save));
            const pct = Math.min(100, Math.round((val / ach.target) * 100));
            const reached = val >= ach.target;
            const claimed = save.claimedAchievements.includes(ach.id);
            const canClaim = reached && !claimed;

            return (
              <div
                key={ach.id}
                className={`p-2.5 ${
                  canClaim
                    ? 'pixel-card-rose'
                    : claimed
                      ? 'border-[3px] border-[#24192e] bg-[#2a2042] text-[#d9cef2] shadow-[inset_0_2px_0_#94a3b8,0_4px_0_#24192e]'
                      : 'pixel-card-silver'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase leading-tight">{ach.title}</p>
                    <p className="mt-0.5 text-[10px] leading-snug opacity-85">{ach.description}</p>
                  </div>
                  <div className="shrink-0">
                    {claimed ? (
                      <div className="flex items-center gap-1 border-2 border-[#24192e] bg-[#58b847] px-2 py-1 text-[9px] font-bold text-[#24192e]">
                        <CheckPixelIcon size={11} fillColor="#24192e" />
                        <span>LISTO</span>
                      </div>
                    ) : canClaim ? (
                      <PixelButton
                        variant="green"
                        className="animate-pixel-cta px-2 py-1 text-[10px]"
                        onClick={() => onClaimAchievement(ach)}
                      >
                        <SpriteCell
                          sheet="obstacles"
                          col={OBSTACLE_CELLS.coin.col}
                          row={OBSTACLE_CELLS.coin.row}
                          size={14}
                        />
                        <span>+{ach.rewardCoins}</span>
                      </PixelButton>
                    ) : (
                      <div className="flex items-center gap-1 border-2 border-[#24192e] bg-[#24192e] px-2 py-1 text-[10px] font-bold text-[#ffca3a]">
                        <SpriteCell
                          sheet="obstacles"
                          col={OBSTACLE_CELLS.coin.col}
                          row={OBSTACLE_CELLS.coin.row}
                          size={14}
                        />
                        <span>+{ach.rewardCoins}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Barra de progreso con bisel 16-bit */}
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2.5 flex-1 border-2 border-[#24192e] bg-[#1b1630]">
                    <div
                      className={`pixel-bar-fill h-full ${reached ? 'bg-[#f472b6]' : 'bg-[#19c3fb]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-bold">
                    {val.toLocaleString()}/{ach.target.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="space-y-3">
            <div className="pixel-panel-dark p-3 text-center">
              <p className="font-pixel-title text-[11px] text-[#fda4af]">
                ♥ {BIRTHDAY_LETTERS_TITLE} ♥
              </p>
              <p className="mt-1.5 text-[10px] leading-snug text-[#e2e8f0]">
                Reclama tus premios en el Camino de Copas y cumple logros para abrir cada carta y vale especial.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {BIRTHDAY_LETTERS.map((letter) => {
                const unlocked = isLetterUnlocked(letter);
                const opened = save.openedLetters.includes(letter.id);

                return (
                  <button
                    key={letter.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      onOpenLetter(letter.id);
                      setReadingLetter(letter);
                    }}
                    className={`relative flex flex-col items-center p-3 text-center transition-transform active:translate-y-0.5 ${
                      unlocked
                        ? opened
                          ? 'pixel-card-silver'
                          : 'border-[3px] border-[#24192e] bg-[#f472b6] text-[#24192e] shadow-[inset_0_2px_0_#fce7f3,0_4px_0_#24192e]'
                        : 'border-[3px] border-[#24192e] bg-[#2a2042] text-[#e2e8f0] shadow-[inset_0_2px_0_#94a3b8,0_4px_0_#24192e]'
                    }`}
                  >
                    {unlocked && !opened && (
                      <span className="absolute -right-1 -top-1.5 border-2 border-[#24192e] bg-[#fce7f3] px-1.5 py-0.5 text-[8px] font-bold text-[#9d174d]">
                        ♥ ¡NUEVA!
                      </span>
                    )}
                    <span className="mb-1 text-[9px] font-bold uppercase tracking-wider">
                      {letter.numberLabel}
                    </span>
                    <div
                      className={`pixel-icon-silver my-1.5 flex h-12 w-12 items-center justify-center ${
                        unlocked ? 'bg-[#fce7f3]' : 'bg-[#362856]'
                      }`}
                    >
                      {unlocked ? <EnvelopePixelIcon size={32} open={opened} /> : <LockPixelIcon size={22} />}
                    </div>
                    <p className="text-[10px] font-bold leading-tight">
                      {unlocked ? letter.title : 'Sobre Sellado'}
                    </p>
                    <p
                      className={`mt-1 text-[8px] font-bold leading-snug ${
                        unlocked ? 'text-[#24192e]' : 'text-[#cbd5e1]'
                      }`}
                    >
                      {unlocked ? (opened ? 'Toca para releer' : '¡Toca para abrir!') : letter.unlockHint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modal de Carta de Cumpleaños abierta con marco pergamino 16-bit y scroll seguro */}
      {readingLetter && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#140e22]/85 p-4">
          <div className="pixel-panel pixel-scroll animate-envelope-pop relative max-h-[88dvh] w-full max-w-[380px] p-4">
            <div className="mb-3 flex items-center justify-between border-b-[3px] border-[#24192e] pb-2">
              <span className="border-2 border-[#24192e] bg-[#f472b6] px-2 py-0.5 text-[9px] font-bold text-[#24192e] shadow-[inset_0_1px_0_#fce7f3]">
                ♥ {readingLetter.voucherTag}
              </span>
              <span className="text-[10px] font-bold text-[#5c476b]">{readingLetter.numberLabel}</span>
            </div>

            <div className="mb-3 flex items-center gap-2.5">
              <EnvelopePixelIcon size={30} open />
              <h2 className="font-pixel-title text-xs leading-snug text-[#24192e]">{readingLetter.title}</h2>
            </div>

            <div className="pixel-letter-paper mb-4 p-3.5 text-[11px] leading-relaxed text-[#24192e]">
              {readingLetter.body}
              <p className="mt-3 text-right font-bold text-[#c83254]">{readingLetter.signature}</p>
            </div>

            <PixelButton
              label="GUARDAR EN EL CORAZÓN"
              variant="gold"
              className="w-full py-2.5 text-xs"
              onClick={() => setReadingLetter(null)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
