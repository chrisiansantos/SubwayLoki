import { useState } from 'react';
import { CharacterPreview } from '../components/CharacterPreview';
import { PixelButton } from '../components/PixelButton';
import { BackPixelIcon, CheckPixelIcon, LockPixelIcon, TrophyPixelIcon } from '../components/PixelIcons';
import { SpriteCell } from '../components/SpriteCell';
import { ACCESSORIES, type AccessoryDefinition, type AccessoryOwner } from '../data/accessories';
import { getActiveAccessory, hasNoAccessoryEquipped } from '../data/equipment';
import { getScaledPrice } from '../data/pricing';
import { getSkinById, SKINS, type SkinDefinition } from '../data/skins';
import { OBSTACLE_CELLS } from '../data/spriteAtlas';
import type { SaveDataV1 } from '../services/storage';

interface ClosetScreenProps {
  save: SaveDataV1;
  onBack: () => void;
  onSelectSkin: (skin: SkinDefinition) => void;
  onBuySkin: (skin: SkinDefinition) => void;
  onToggleAccessory: (acc: AccessoryDefinition) => void;
  onClearAccessories: (owner: AccessoryOwner) => void;
  onBuyAccessory: (acc: AccessoryDefinition) => void;
}

export function ClosetScreen({
  save,
  onBack,
  onSelectSkin,
  onBuySkin,
  onToggleAccessory,
  onClearAccessories,
  onBuyAccessory,
}: ClosetScreenProps) {
  const [owner, setOwner] = useState<AccessoryOwner>('valentina');
  const [previewMode, setPreviewMode] = useState<'front' | 'run'>('front');

  const ownerAccessories = ACCESSORIES.filter((a) => a.owner === owner);
  const currentSlots = owner === 'valentina' ? save.equippedValentinaSlots : save.equippedLokiSlots;
  const activeAccessory = getActiveAccessory(currentSlots, owner);
  const isBaseNone = hasNoAccessoryEquipped(currentSlots, owner);
  const activeSkin = getSkinById(save.equippedSkinId);

  return (
    <section className="flex h-full w-full flex-col bg-[#1b1630]">
      {/* Encabezado */}
      <header className="safe-top flex items-center justify-between border-b-[3px] border-[#24192e] bg-[#2a2042] px-3 pb-2.5">
        <PixelButton variant="cream" onClick={onBack} className="px-2.5 py-1.5 text-[11px]">
          <BackPixelIcon size={14} />
          <span>VOLVER</span>
        </PixelButton>
        <h1 className="font-pixel-title text-xs text-[#ffca3a]">ARMARIO</h1>
        <div className="pixel-pill flex items-center gap-1.5 px-2.5 py-1">
          <SpriteCell sheet="obstacles" col={OBSTACLE_CELLS.coin.col} row={OBSTACLE_CELLS.coin.row} size={18} />
          <span className="text-xs font-bold text-[#ffca3a]">{save.coins}</span>
        </div>
      </header>

      {/* Pestañas Valentina / Loki + Preview animado en vivo 1:1 */}
      <div className="space-y-2 border-b-[3px] border-[#24192e] bg-[#24192e] px-3 py-2.5">
        <div className="grid grid-cols-2 gap-2">
          <PixelButton
            label="VALENTINA"
            variant={owner === 'valentina' ? 'pink' : 'dark'}
            className="py-1.5 text-xs"
            onClick={() => setOwner('valentina')}
          />
          <PixelButton
            label="LOKI"
            variant={owner === 'loki' ? 'orange' : 'dark'}
            className="py-1.5 text-xs"
            onClick={() => setOwner('loki')}
          />
        </div>

        <div className="relative">
          <CharacterPreview
            owner={owner}
            skinId={save.equippedSkinId}
            slots={currentSlots}
            mode={previewMode}
          />
          <div className="absolute left-2 top-2 border-2 border-[#24192e] bg-[#24192e]/90 px-2 py-0.5 text-[9px] font-bold text-[#fda4af] shadow-[inset_0_1px_0_#cbd5e1]">
            ✦ EN VIVO
          </div>
          <div className="absolute right-2 top-2">
            <PixelButton
              label={previewMode === 'front' ? 'VER CORRIENDO' : 'VER DE FRENTE'}
              variant="cyan"
              className="min-h-[36px] px-2.5 py-1.5 text-[9px]"
              onClick={() => setPreviewMode((m) => (m === 'front' ? 'run' : 'front'))}
            />
          </div>
        </div>
      </div>

      {/* Lista scrollable de Outfits + Accesorios */}
      <div className="pixel-scroll safe-bottom flex-1 space-y-4 p-3">
        {/* Outfits de Valentina */}
        {owner === 'valentina' && (
          <div>
            <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#e2e8f0]">
              <span className="text-[#f472b6]">✦</span>
              <span>OUTFITS DE VALENTINA ({SKINS.length})</span>
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {SKINS.map((skin) => {
                const skinPrice = getScaledPrice(skin.unlockCostCoins);
                const unlocked = save.unlockedSkins.includes(skin.id);
                const equipped = save.equippedSkinId === skin.id;
                const needsTrophies = Boolean(skin.requiredTrophies && save.trophies < skin.requiredTrophies);
                const canAfford = save.coins >= skinPrice && !needsTrophies;

                return (
                  <div
                    key={skin.id}
                    className={`flex flex-col items-center p-2 text-center ${
                      equipped ? 'pixel-card-rose' : 'pixel-card-silver'
                    }`}
                  >
                    <SpriteCell sheet={skin.turnaroundKey} col={0} row={0} size={54} />
                    <p className="mt-1 flex min-h-[22px] items-center justify-center text-[8px] font-bold leading-[1.15]">
                      {skin.name}
                    </p>
                    <div className="mt-1.5 w-full">
                      {equipped ? (
                        <div className="flex min-h-[36px] items-center justify-center gap-1 border-2 border-[#24192e] bg-[#58b847] py-1 text-[9px] font-bold text-[#24192e]">
                          <CheckPixelIcon size={11} fillColor="#24192e" />
                          <span>USANDO</span>
                        </div>
                      ) : unlocked ? (
                        <PixelButton
                          label="EQUIPAR"
                          variant="cyan"
                          className="min-h-[36px] w-full py-1.5 text-[9px]"
                          onClick={() => onSelectSkin(skin)}
                        />
                      ) : needsTrophies ? (
                        <div className="flex min-h-[36px] flex-col items-center justify-center border-2 border-[#24192e] bg-[#2a2042] py-0.5 text-[8px] leading-tight text-[#ffca3a]">
                          <span className="flex items-center gap-0.5">
                            <TrophyPixelIcon size={10} />
                            <span>{skin.requiredTrophies}</span>
                          </span>
                          <span className="text-[#fff6e0]/75">+ {skinPrice}</span>
                        </div>
                      ) : (
                        <PixelButton
                          variant={canAfford ? 'orange' : 'dark'}
                          disabled={!canAfford}
                          className="min-h-[36px] w-full py-1.5 text-[9px]"
                          onClick={() => onBuySkin(skin)}
                        >
                          <SpriteCell
                            sheet="obstacles"
                            col={OBSTACLE_CELLS.coin.col}
                            row={OBSTACLE_CELLS.coin.row}
                            size={12}
                          />
                          <span>{skinPrice}</span>
                        </PixelButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Accesorios 4x3 reales + opción Ninguno / Base (equipamiento exclusivo) */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#fda4af]">
              <span className="text-[#cbd5e1]">✦</span>
              <span>
                ACCESORIOS DE {owner === 'valentina' ? 'VALENTINA' : 'LOKI'} ({ownerAccessories.length})
              </span>
            </h2>
            <span className="border border-[#94a3b8]/60 bg-[#2a2042] px-1.5 py-0.5 text-[8px] font-bold uppercase text-[#e2e8f0]">
              {activeAccessory ? activeAccessory.name : 'NINGUNO / BASE'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {/* Opción Ninguno / Base: quita el accesorio equipado y restaura sprites originales */}
            <div
              className={`relative flex flex-col items-center p-2 text-center ${
                isBaseNone ? 'pixel-card-rose' : 'pixel-card-silver'
              }`}
            >
              <span className="mb-1 border border-[#94a3b8] bg-[#e2e8f0]/80 px-1.5 text-[8px] uppercase text-[#24192e]">
                Base
              </span>
              <SpriteCell
                sheet={owner === 'valentina' ? activeSkin.turnaroundKey : 'lokiTurnaround'}
                col={0}
                row={0}
                size={48}
              />
              <p className="mt-1 flex min-h-[22px] items-center justify-center text-[8px] font-bold leading-[1.15]">
                Ninguno / Base
              </p>
              <div className="mt-1.5 w-full">
                {isBaseNone ? (
                  <div className="flex min-h-[36px] items-center justify-center gap-1 border-2 border-[#24192e] bg-[#58b847] py-1 text-[9px] font-bold text-[#24192e]">
                    <CheckPixelIcon size={11} fillColor="#24192e" />
                    <span>USANDO</span>
                  </div>
                ) : (
                  <PixelButton
                    label="USAR"
                    variant="cyan"
                    className="min-h-[36px] w-full py-1.5 text-[9px]"
                    onClick={() => onClearAccessories(owner)}
                  />
                )}
              </div>
            </div>

            {ownerAccessories.map((acc) => {
              const accPrice = getScaledPrice(acc.costCoins);
              const unlocked = save.unlockedAccessories.includes(acc.id);
              const equipped = currentSlots[acc.slot] === acc.id;
              const isTrophyExclusive = acc.unlockSource === 'trophy' && !unlocked;
              const canAfford = save.coins >= accPrice;

              return (
                <div
                  key={acc.id}
                  className={`relative flex flex-col items-center p-2 text-center ${
                    equipped ? 'pixel-card-rose' : 'pixel-card-silver'
                  }`}
                >
                  <span className="mb-1 border border-[#94a3b8] bg-[#e2e8f0]/80 px-1.5 text-[8px] uppercase text-[#24192e]">
                    {acc.categoryLabel}
                  </span>
                  <SpriteCell
                    sheet={owner === 'valentina' ? 'valentinaAccessories' : 'lokiAccessories'}
                    col={acc.gridCol}
                    row={acc.gridRow}
                    size={48}
                  />
                  <p className="mt-1 flex min-h-[22px] items-center justify-center text-[8px] font-bold leading-[1.15]">
                    {acc.name}
                  </p>

                  <div className="mt-1.5 w-full">
                    {unlocked ? (
                      <PixelButton
                        label={equipped ? 'QUITAR' : 'USAR'}
                        variant={equipped ? 'green' : 'cyan'}
                        className="min-h-[36px] w-full py-1.5 text-[9px]"
                        onClick={() => onToggleAccessory(acc)}
                      />
                    ) : isTrophyExclusive ? (
                      <div className="flex min-h-[36px] items-center justify-center gap-1 border-2 border-[#24192e] bg-[#2a2042] py-1 text-[9px] text-[#ffca3a]">
                        <LockPixelIcon size={11} />
                        <span>{acc.requiredTrophies}</span>
                      </div>
                    ) : (
                      <PixelButton
                        variant={canAfford ? 'orange' : 'dark'}
                        disabled={!canAfford}
                        className="min-h-[36px] w-full py-1.5 text-[9px]"
                        onClick={() => onBuyAccessory(acc)}
                      >
                        <SpriteCell
                          sheet="obstacles"
                          col={OBSTACLE_CELLS.coin.col}
                          row={OBSTACLE_CELLS.coin.row}
                          size={12}
                        />
                        <span>{accPrice}</span>
                      </PixelButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
