import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SettingsModal } from './components/SettingsModal';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import { ACCESSORIES, type AccessoryDefinition, type AccessoryOwner } from './data/accessories';
import { ACHIEVEMENTS, type AchievementDefinition } from './data/achievements';
import { clearEquippedAccessories, toggleEquipAccessory } from './data/equipment';
import { BIRTHDAY_LETTERS } from './data/messages';
import { createMissionSet, type ActiveMissionState } from './data/missions';
import { getScaledPrice } from './data/pricing';
import { SKINS, type SkinDefinition } from './data/skins';
import { getLeagueForTrophies, TROPHY_MILESTONES, type TrophyMilestone } from './data/trophies';
import { assetLoader, resolveAssetUrl } from './game/AssetLoader';
import { audioManager } from './game/AudioManager';
import { GameEngine, type HudSnapshot, type RunSummary } from './game/GameEngine';
import { AchievementsScreen } from './screens/AchievementsScreen';
import { ClosetScreen } from './screens/ClosetScreen';
import { GameHUD } from './screens/GameHUD';
import { GameOverScreen } from './screens/GameOverScreen';
import { HomeScreen } from './screens/HomeScreen';
import { TrophyRoadScreen } from './screens/TrophyRoadScreen';
import { loadSave, writeSave, type SaveDataV1 } from './services/storage';

type ScreenName = 'home' | 'playing' | 'closet' | 'trophies' | 'achievements' | 'gameover';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  distance: 0,
  coins: 0,
  multiplier: 1,
  comboCount: 1,
  comboProgress: 0,
  alertActive: false,
  magnetRatio: 0,
  balloonRatio: 0,
  wingsRatio: 0,
  starRatio: 0,
  shieldActive: false,
  speedRatio: 0,
  paused: false,
  resumeCountdown: 0,
  showGestureHint: false,
  missions: [],
};

export function App() {
  const [loadingPct, setLoadingPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [save, setSave] = useState<SaveDataV1>(() => loadSave());
  const [screen, setScreen] = useState<ScreenName>('home');
  const [achievementsTab, setAchievementsTab] = useState<'achievements' | 'letters'>('achievements');
  const [showSettings, setShowSettings] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runKey, setRunKey] = useState(0);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [lastMissionBonusCoins, setLastMissionBonusCoins] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [rankedUpLeagueName, setRankedUpLeagueName] = useState<string | null>(null);

  // Cola de toasts animados en vivo
  const [toastQueue, setToastQueue] = useState<ToastMessage[]>([]);
  const activeToast = toastQueue[0] ?? null;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const saveRef = useRef<SaveDataV1>(save);
  saveRef.current = save;

  const enqueueToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    setToastQueue((prev) => [...prev, { ...toast, id: `${Date.now()}_${Math.random()}` }]);
  }, []);

  const dismissToast = useCallback(() => {
    setToastQueue((prev) => prev.slice(1));
  }, []);

  useEffect(() => {
    if (toastQueue.length === 0) return;
    const t = window.setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 2800);
    return () => window.clearTimeout(t);
  }, [toastQueue]);

  const updateSave = useCallback((updater: (prev: SaveDataV1) => SaveDataV1) => {
    setSave((prev) => {
      const next = updater(prev);
      writeSave(next);
      return next;
    });
  }, []);

  useEffect(() => {
    audioManager.setSettings(save.settings.musicEnabled, save.settings.sfxEnabled);
  }, [save.settings.musicEnabled, save.settings.sfxEnabled]);

  // Precarga de todos los sprites optimizados (tolerante a fallos en accesorios secundarios)
  useEffect(() => {
    let mounted = true;
    setLoadError(null);
    assetLoader
      .loadAll((loaded, total) => {
        if (mounted) setLoadingPct(Math.round((loaded / Math.max(1, total)) * 100));
      })
      .then(() => {
        if (mounted) {
          setLoadingPct(100);
          window.setTimeout(() => setReady(true), 200);
        }
      })
      .catch((err: unknown) => {
        if (mounted) setLoadError(err instanceof Error ? err.message : 'Error cargando sprites.');
      });
    return () => {
      mounted = false;
    };
  }, [loadAttempt]);

  // Desbloqueo global robusto de AudioContext (incluye touchend & click para iOS Safari standalone PWA)
  useEffect(() => {
    const unlockHandler = () => {
      audioManager.unlock();
    };
    window.addEventListener('pointerdown', unlockHandler, { passive: true });
    window.addEventListener('touchstart', unlockHandler, { passive: true });
    window.addEventListener('touchend', unlockHandler, { passive: true });
    window.addEventListener('click', unlockHandler, { passive: true });
    window.addEventListener('keydown', unlockHandler);
    return () => {
      window.removeEventListener('pointerdown', unlockHandler);
      window.removeEventListener('touchstart', unlockHandler);
      window.removeEventListener('touchend', unlockHandler);
      window.removeEventListener('click', unlockHandler);
      window.removeEventListener('keydown', unlockHandler);
    };
  }, []);

  // Cambio de pista chiptune según pantalla
  useEffect(() => {
    if (!ready) return;
    if (screen === 'playing') {
      audioManager.setPaused(false);
      audioManager.setTrack('run', true);
    } else if (screen === 'gameover') {
      // El jingle de Game Over ya sonó al atraparla
    } else {
      audioManager.setPaused(false);
      audioManager.setTrack('menu');
    }
  }, [ready, screen, runKey]);

  const handleMissionComplete = useCallback(
    (mission: ActiveMissionState) => {
      enqueueToast({
        kind: 'mission',
        title: '¡MISIÓN COMPLETADA!',
        subtitle: `${mission.label} (+${mission.rewardCoins} huellitas)`,
      });
    },
    [enqueueToast],
  );

  // Procesar fin de partida: actualizar stats, copas, misiones y logros
  const handleGameOver = useCallback(
    (summary: RunSummary) => {
      const prev = saveRef.current;
      const oldLeague = getLeagueForTrophies(prev.trophies);
      const beatRecord = summary.score > prev.highScore && summary.score > 0;

      let missionBonusCoins = 0;
      let nextMissions = prev.activeMissions.map((m) => {
        if (m.completed) return m;
        if (summary.completedMissionIds.includes(m.id)) {
          missionBonusCoins += m.rewardCoins;
          return { ...m, progress: m.target, completed: true };
        }
        return m;
      });
      let nextSetIndex = prev.missionSetIndex;
      let nextPermMult = prev.permanentMultiplier;
      if (nextMissions.every((m) => m.completed)) {
        nextSetIndex += 1;
        nextPermMult = Math.min(30, nextPermMult + 1);
        nextMissions = createMissionSet(nextSetIndex);
        enqueueToast({
          kind: 'mission',
          title: `¡SET LISTO! MULT x${nextPermMult}`,
          subtitle: '¡3 nuevas misiones desbloqueadas!',
        });
      }

      const nextSaveDraft: SaveDataV1 = {
        ...prev,
        highScore: Math.max(prev.highScore, summary.score),
        bestDistance: Math.max(prev.bestDistance, summary.distance),
        cleanBestDistance: Math.max(prev.cleanBestDistance, summary.cleanDistance),
        coins: prev.coins + summary.coins + missionBonusCoins,
        trophies: prev.trophies + summary.trophiesEarned,
        totalRuns: prev.totalRuns + 1,
        totalDistance: prev.totalDistance + summary.distance,
        totalCoinsCollected: prev.totalCoinsCollected + summary.coins,
        totalJumps: prev.totalJumps + summary.jumps,
        totalNearMisses: prev.totalNearMisses + summary.nearMisses,
        totalPowerUps: prev.totalPowerUps + summary.powerUps,
        totalBones: prev.totalBones + summary.bones,
        missionSetIndex: nextSetIndex,
        activeMissions: nextMissions,
        permanentMultiplier: nextPermMult,
      };

      const newlyUnlockedAch: string[] = [];
      const newlyUnlockedLetters: string[] = [];
      for (const ach of ACHIEVEMENTS) {
        if (!nextSaveDraft.unlockedAchievements.includes(ach.id) && ach.getValue(nextSaveDraft) >= ach.target) {
          newlyUnlockedAch.push(ach.id);
          enqueueToast({
            kind: 'achievement',
            title: `LOGRO: ${ach.title}`,
            subtitle: `¡Reclama +${ach.rewardCoins} huellitas en Logros!`,
          });
          if (ach.unlocksLetterId && !nextSaveDraft.unlockedLetters.includes(ach.unlocksLetterId)) {
            newlyUnlockedLetters.push(ach.unlocksLetterId);
          }
        }
      }

      const newLeague = getLeagueForTrophies(nextSaveDraft.trophies);
      const didRankUp = newLeague.id !== oldLeague.id;
      if (didRankUp) {
        // Retrasar 520ms la fanfarria de rango para que NO choque con la melodía de Game Over
        window.setTimeout(() => audioManager.playRankUp(), 520);
        enqueueToast({
          kind: 'trophy',
          title: `¡NUEVA LIGA: ${newLeague.name}!`,
          subtitle: 'Reclama tus premios en el Camino de Copas',
        });
      }

      const finalSave: SaveDataV1 = {
        ...nextSaveDraft,
        unlockedAchievements: Array.from(new Set([...nextSaveDraft.unlockedAchievements, ...newlyUnlockedAch])),
        unlockedLetters: Array.from(new Set([...nextSaveDraft.unlockedLetters, ...newlyUnlockedLetters])),
      };

      writeSave(finalSave);
      setSave(finalSave);
      setLastSummary(summary);
      setLastMissionBonusCoins(missionBonusCoins);
      setIsNewRecord(beatRecord);
      setRankedUpLeagueName(didRankUp ? newLeague.name : null);
      setScreen('gameover');
    },
    [enqueueToast],
  );

  // Montar/desmontar GameEngine al entrar o reiniciar partida
  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;
    const engine = new GameEngine(assetLoader, audioManager, {
      onHudUpdate: setHud,
      onMissionComplete: handleMissionComplete,
      onGameOver: handleGameOver,
    });
    engineRef.current = engine;
    const cur = saveRef.current;
    engine.attach(canvasRef.current, {
      equippedSkinId: cur.equippedSkinId,
      equippedValentinaSlots: cur.equippedValentinaSlots,
      equippedLokiSlots: cur.equippedLokiSlots,
      permanentMultiplier: cur.permanentMultiplier,
      missions: cur.activeMissions,
      isFirstRuns: cur.totalRuns < 2,
    });

    return () => {
      engine.detach();
      engineRef.current = null;
    };
  }, [screen, runKey, handleMissionComplete, handleGameOver]);

  const startRun = useCallback(() => {
    audioManager.unlock();
    audioManager.setPaused(false);
    setRunKey((k) => k + 1);
    setScreen('playing');
  }, []);

  // Acciones de Armario (con validación estricta de copas y monedas)
  const handleSelectSkin = (skin: SkinDefinition) => {
    updateSave((prev) => ({ ...prev, equippedSkinId: skin.id }));
  };

  const handleBuySkin = (skin: SkinDefinition) => {
    const price = getScaledPrice(skin.unlockCostCoins);
    updateSave((prev) => {
      if (skin.requiredTrophies && prev.trophies < skin.requiredTrophies) return prev;
      if (prev.coins < price || prev.unlockedSkins.includes(skin.id)) return prev;
      audioManager.playUnlock();
      return {
        ...prev,
        coins: prev.coins - price,
        unlockedSkins: [...prev.unlockedSkins, skin.id],
        equippedSkinId: skin.id,
      };
    });
  };

  const handleToggleAccessory = (acc: AccessoryDefinition) => {
    updateSave((prev) => {
      if (acc.owner === 'valentina') {
        return {
          ...prev,
          equippedValentinaSlots: toggleEquipAccessory(prev.equippedValentinaSlots, acc, true),
        };
      }
      return {
        ...prev,
        equippedLokiSlots: toggleEquipAccessory(prev.equippedLokiSlots, acc, true),
      };
    });
  };

  const handleClearAccessories = (owner: AccessoryOwner) => {
    updateSave((prev) => {
      if (owner === 'valentina') {
        return { ...prev, equippedValentinaSlots: clearEquippedAccessories() };
      }
      return { ...prev, equippedLokiSlots: clearEquippedAccessories() };
    });
  };

  const handleBuyAccessory = (acc: AccessoryDefinition) => {
    const price = getScaledPrice(acc.costCoins);
    updateSave((prev) => {
      if (prev.coins < price || prev.unlockedAccessories.includes(acc.id)) return prev;
      audioManager.playUnlock();
      const nextAccs = [...prev.unlockedAccessories, acc.id];
      if (acc.owner === 'valentina') {
        return {
          ...prev,
          coins: prev.coins - price,
          unlockedAccessories: nextAccs,
          equippedValentinaSlots: toggleEquipAccessory(prev.equippedValentinaSlots, acc, false),
        };
      }
      return {
        ...prev,
        coins: prev.coins - price,
        unlockedAccessories: nextAccs,
        equippedLokiSlots: toggleEquipAccessory(prev.equippedLokiSlots, acc, false),
      };
    });
  };

  // Reclamar recompensa de Camino de Copas (desbloquea cartas sin doble badge!)
  const handleClaimMilestone = (m: TrophyMilestone) => {
    updateSave((prev) => {
      if (prev.trophies < m.requiredTrophies || prev.claimedTrophies.includes(m.id)) return prev;
      audioManager.playUnlock();
      let nextCoins = prev.coins;
      const nextAccs = [...prev.unlockedAccessories];
      const nextLetters = [...prev.unlockedLetters];

      if (m.rewardType === 'coins' && m.rewardAmount) {
        nextCoins += m.rewardAmount;
      } else if (m.rewardType === 'accessory' && m.rewardItemId && !nextAccs.includes(m.rewardItemId)) {
        nextAccs.push(m.rewardItemId);
      } else if (m.rewardType === 'letter' && m.rewardItemId && !nextLetters.includes(m.rewardItemId)) {
        nextLetters.push(m.rewardItemId);
      }

      return {
        ...prev,
        coins: nextCoins,
        unlockedAccessories: nextAccs,
        unlockedLetters: nextLetters,
        claimedTrophies: [...prev.claimedTrophies, m.id],
      };
    });
    enqueueToast({
      kind: m.rewardType === 'letter' ? 'letter' : 'trophy',
      title: m.rewardType === 'letter' ? '¡CARTA DESBLOQUEADA!' : '¡RECOMPENSA RECLAMADA!',
      subtitle:
        m.rewardType === 'letter'
          ? `${m.rewardLabel} — Ábrela en Logros y Cartas`
          : m.rewardLabel,
    });
  };

  const handleClaimAchievement = (ach: AchievementDefinition) => {
    updateSave((prev) => {
      if (prev.claimedAchievements.includes(ach.id) || ach.getValue(prev) < ach.target) return prev;
      audioManager.playAchievement();
      const nextLetters =
        ach.unlocksLetterId && !prev.unlockedLetters.includes(ach.unlocksLetterId)
          ? [...prev.unlockedLetters, ach.unlocksLetterId]
          : prev.unlockedLetters;
      return {
        ...prev,
        coins: prev.coins + ach.rewardCoins,
        unlockedAchievements: Array.from(new Set([...prev.unlockedAchievements, ach.id])),
        claimedAchievements: [...prev.claimedAchievements, ach.id],
        unlockedLetters: nextLetters,
      };
    });
  };

  const handleOpenLetter = (letterId: string) => {
    audioManager.playUnlock();
    updateSave((prev) => ({
      ...prev,
      openedLetters: Array.from(new Set([...prev.openedLetters, letterId])),
    }));
  };

  // Badges de notificaciones limpias (sin duplicar cartas no reclamadas en Copas)
  const badges = useMemo(() => {
    const claimableTrophies = TROPHY_MILESTONES.filter(
      (m) => save.trophies >= m.requiredTrophies && !save.claimedTrophies.includes(m.id),
    ).length;
    const claimableAchievements = ACHIEVEMENTS.filter(
      (a) => a.getValue(save) >= a.target && !save.claimedAchievements.includes(a.id),
    ).length;
    const unreadLetters = BIRTHDAY_LETTERS.filter(
      (l) => save.unlockedLetters.includes(l.id) && !save.openedLetters.includes(l.id),
    ).length;
    const hasAffordableClosetItem =
      SKINS.some(
        (s) =>
          !save.unlockedSkins.includes(s.id) &&
          (!s.requiredTrophies || save.trophies >= s.requiredTrophies) &&
          save.coins >= getScaledPrice(s.unlockCostCoins),
      ) ||
      ACCESSORIES.some(
        (a) =>
          a.unlockSource === 'coins' &&
          !save.unlockedAccessories.includes(a.id) &&
          save.coins >= getScaledPrice(a.costCoins),
      );
    return { claimableTrophies, claimableAchievements, unreadLetters, hasAffordableClosetItem };
  }, [save]);

  // Pantalla de precarga animada 16-bit
  if (!ready) {
    return (
      <main className="app-viewport flex flex-col items-center justify-center bg-[#1b1630] p-6 text-center">
        <img
          src={resolveAssetUrl('assets/icons/icon-192.png')}
          alt="Loki cargando"
          width={96}
          height={96}
          className="pixelated animate-pixel-float border-[3px] border-[#24192e] shadow-[0_6px_0_#24192e]"
        />
        <h1 className="font-pixel-title mt-5 text-sm text-[#ffca3a]">SUBWAYLOKI</h1>
        <p className="mt-1.5 text-[10px] text-[#19c3fb]">Cargando calles de Bucaramanga...</p>

        <div className="mt-4 h-5 w-60 border-[3px] border-[#24192e] bg-[#2a2042] p-0.5 shadow-[0_4px_0_#24192e]">
          <div
            className="pixel-bar-fill h-full bg-[#ff8c24] transition-all duration-150"
            style={{ width: `${loadingPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs font-bold text-[#fff6e0]">{loadingPct}%</p>
        {loadError && (
          <div className="mt-3 w-full max-w-full space-y-2.5 px-4">
            <p className="break-all text-center text-[10px] leading-relaxed text-[#ff595e]">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoadingPct(0);
                setLoadAttempt((n) => n + 1);
              }}
              className="pixel-btn pixel-btn-cyan px-4 py-2 text-[10px]"
            >
              REINTENTAR
            </button>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="app-viewport">
      <ToastBanner toast={activeToast} onDismiss={dismissToast} />

      {screen === 'home' && (
        <HomeScreen
          save={save}
          claimableTrophiesCount={badges.claimableTrophies}
          claimableAchievementsCount={badges.claimableAchievements}
          unreadLettersCount={badges.unreadLetters}
          hasAffordableClosetItem={badges.hasAffordableClosetItem}
          onPlay={startRun}
          onOpenCloset={() => setScreen('closet')}
          onOpenTrophies={() => setScreen('trophies')}
          onOpenAchievements={() => {
            setAchievementsTab(badges.unreadLetters > 0 && badges.claimableAchievements === 0 ? 'letters' : 'achievements');
            setScreen('achievements');
          }}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'playing' && (
        <div className="relative h-full w-full bg-[#1b1630]">
          <canvas ref={canvasRef} className="pixelated block h-full w-full" />
          <GameHUD
            hud={hud}
            musicEnabled={save.settings.musicEnabled}
            sfxEnabled={save.settings.sfxEnabled}
            onTogglePause={() => engineRef.current?.setPaused(!hud.paused)}
            onRestart={startRun}
            onExitHome={() => setScreen('home')}
            onToggleMusic={() =>
              updateSave((p) => ({
                ...p,
                settings: { ...p.settings, musicEnabled: !p.settings.musicEnabled },
              }))
            }
            onToggleSfx={() =>
              updateSave((p) => ({
                ...p,
                settings: { ...p.settings, sfxEnabled: !p.settings.sfxEnabled },
              }))
            }
          />
        </div>
      )}

      {screen === 'closet' && (
        <ClosetScreen
          save={save}
          onBack={() => setScreen('home')}
          onSelectSkin={handleSelectSkin}
          onBuySkin={handleBuySkin}
          onToggleAccessory={handleToggleAccessory}
          onClearAccessories={handleClearAccessories}
          onBuyAccessory={handleBuyAccessory}
        />
      )}

      {screen === 'trophies' && (
        <TrophyRoadScreen
          save={save}
          onBack={() => setScreen('home')}
          onClaimMilestone={handleClaimMilestone}
        />
      )}

      {screen === 'achievements' && (
        <AchievementsScreen
          save={save}
          initialTab={achievementsTab}
          onBack={() => setScreen('home')}
          onClaimAchievement={handleClaimAchievement}
          onOpenLetter={handleOpenLetter}
        />
      )}

      {screen === 'gameover' && lastSummary && (
        <GameOverScreen
          summary={lastSummary}
          save={save}
          isNewRecord={isNewRecord}
          rankedUpLeagueName={rankedUpLeagueName}
          missionBonusCoins={lastMissionBonusCoins}
          claimableTrophiesCount={badges.claimableTrophies}
          unreadLettersCount={badges.unreadLetters}
          onPlayAgain={startRun}
          onOpenCloset={() => setScreen('closet')}
          onOpenTrophies={() => setScreen('trophies')}
          onOpenLetters={() => {
            setAchievementsTab('letters');
            setScreen('achievements');
          }}
          onGoHome={() => setScreen('home')}
        />
      )}

      {showSettings && (
        <SettingsModal
          save={save}
          onClose={() => setShowSettings(false)}
          onUpdateSettings={(musicEnabled, sfxEnabled) =>
            updateSave((prev) => ({
              ...prev,
              settings: { musicEnabled, sfxEnabled },
            }))
          }
          onImportSave={(imported) => setSave(imported)}
        />
      )}
    </main>
  );
}

export default App;
