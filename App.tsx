import React, { useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';
import { HudOverlay } from './components/HudOverlay';
import {
  AchievementsOverlay,
  ArmoryOverlay,
  CinematicOverlay,
  CreditsOverlay,
  DefeatOverlay,
  LevelSelectOverlay,
  LoadingOverlay,
  MainMenu,
  PauseOverlay,
  PhotoModeOverlay,
  ReplayOverlay,
  SettingsOverlay,
  StatsOverlay,
  VictoryOverlay,
} from './components/Menus';
import { TouchControls } from './components/TouchControls';
import { SpartakEngine } from './game/engine';
import { getTranslations } from './game/localization';
import {
  createDefaultSave,
  loadSaveData,
  persistSaveData,
  recordBattleOutcome,
} from './game/save';
import type {
  BattleResult,
  DefeatResult,
  GamePhase,
  GameSettings,
  HudSnapshot,
  LoadingState,
  PlayerCustomization,
  SaveData,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  health: 125,
  maxHealth: 125,
  stamina: 115,
  maxStamina: 115,
  weapon: 'gladius',
  secondaryWeapon: 'spear',
  hasShield: false,
  ammo: 3,
  aliveCount: 3,
  totalCount: 3,
  levelId: 1,
  levelTitle: 'Awakening',
  kills: 0,
  damageTaken: 0,
  elapsed: 0,
  isBlocking: false,
  isParrying: false,
  isAiming: false,
  aimPower: 0,
  isExhausted: false,
  playerDisarmed: false,
  lockedTargetName: null,
  lockedTargetHealth: 0,
  lockedTargetMaxHealth: 100,
  nearbyPickupWeapon: null,
  nearbyRackWeapon: null,
  closeCombatHint: null,
  combatEventText: null,
  bannerTitle: null,
  bannerSubtitle: null,
  subtitleText: null,
  subtitleSpeaker: null,
  introProgress: 0,
  introFade: 0,
  wakeBlur: 0,
  hitFlash: 0,
  defeatFade: 0,
  slowMoActive: false,
  hitZoneText: null,
  achievementToast: null,
  killFeedText: null,
  enemyWarning: false,
  replayProgress: 0,
  measuredFps: 60,
  actualRenderWidth: 1280,
  actualRenderHeight: 720,
  bossName: null,
  bossHealth: 0,
  bossMaxHealth: 440,
  bossPhase: 1,
  endingCardVisible: false,
};

const INITIAL_LOADING: LoadingState = {
  levelId: 1,
  levelTitle: 'Awakening',
  progress: 0.1,
  stage: 'Preparing the arena...',
  tip: '',
};

/** Generates a clean shareable Victory Card PNG on an offscreen canvas (explicit click only). */
async function shareVictoryCard(result: BattleResult, gameTitle: string, ratingLabel: string): Promise<void> {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 600;
  const ctx = c.getContext('2d');
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, 1080, 600);
  bg.addColorStop(0, '#140c08');
  bg.addColorStop(1, '#361f12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 600);

  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 1032, 552);

  ctx.fillStyle = '#e0b05e';
  ctx.font = 'bold 28px serif';
  ctx.textAlign = 'center';
  ctx.fillText(gameTitle, 540, 105);

  ctx.fillStyle = '#fdf4e3';
  ctx.font = 'bold 74px serif';
  ctx.fillText('VICTORY', 540, 200);

  ctx.fillStyle = '#d9c8ae';
  ctx.font = '28px sans-serif';
  ctx.fillText(`Level ${result.levelId} — ${result.levelTitle}`, 540, 255);

  const stats = [
    ['KILLS', String(result.kills)],
    ['BLOCKS', String(result.blocks)],
    ['ACCURACY', `${result.accuracy}%`],
    [ratingLabel.toUpperCase(), result.rating],
  ];
  stats.forEach(([k, v], i) => {
    const x = 185 + i * 236;
    ctx.fillStyle = '#a89a85';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(k, x, 360);
    ctx.fillStyle = '#f5d58e';
    ctx.font = 'bold 48px serif';
    ctx.fillText(v, x, 420);
  });

  ctx.fillStyle = '#cbbca4';
  ctx.font = '20px sans-serif';
  ctx.fillText('Born Free. Enslaved. Forced to Fight.', 540, 520);

  c.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], `spartak-victory-level-${result.levelId}.png`, { type: 'image/png' });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ title: gameTitle, files: [file] });
        return;
      } catch {
        // Fallback to direct download below
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/png');
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SpartakEngine | null>(null);
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef(save);
  saveRef.current = save;

  const [phase, setPhase] = useState<GamePhase>('menu');
  const phaseRef = useRef<GamePhase>('menu');
  phaseRef.current = phase;
  const [prevPhaseBeforeSettings, setPrevPhaseBeforeSettings] = useState<GamePhase>('menu');
  const prevPhaseRef = useRef<GamePhase>('menu');
  prevPhaseRef.current = prevPhaseBeforeSettings;
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [loadingState, setLoadingState] = useState<LoadingState>(INITIAL_LOADING);
  const [victoryResult, setVictoryResult] = useState<BattleResult | null>(null);
  const [defeatResult, setDefeatResult] = useState<DefeatResult | null>(null);
  const [lastPlayedLevel, setLastPlayedLevel] = useState(1);

  const isTouchDevice = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);

  const tr = getTranslations(save.settings.language);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new SpartakEngine(mountRef.current, saveRef.current.settings, {
      onPhaseChange: (p) => setPhase(p),
      onHudUpdate: (snapshot) => setHud(snapshot),
      onLoadingUpdate: (state) => setLoadingState(state),
      onVictory: (result, delta) => {
        const outcome = recordBattleOutcome(saveRef.current, {
          won: true,
          levelId: result.levelId,
          duration: result.duration,
          kills: result.kills,
          damageTaken: result.damageTaken,
          blocks: delta.blocks,
          dodges: delta.dodges,
          attacksAttempted: delta.attacksAttempted,
          attacksLanded: delta.attacksLanded,
          weaponKills: delta.weaponKills,
          rating: result.rating,
        });
        setSave(outcome.save);
        engine.setHighestUnlocked(outcome.save.highestUnlocked);
        if (outcome.newlyUnlocked.length > 0) {
          engine.showAchievementToast(outcome.newlyUnlocked[0]);
        }
        setVictoryResult({ ...result, newAchievements: outcome.newlyUnlocked });
        setDefeatResult(null);
        setPhase('victory');
      },
      onDefeat: (result, delta) => {
        const outcome = recordBattleOutcome(saveRef.current, {
          won: false,
          levelId: result.levelId,
          duration: result.duration,
          kills: result.kills,
          damageTaken: 0,
          blocks: delta.blocks,
          dodges: delta.dodges,
          attacksAttempted: delta.attacksAttempted,
          attacksLanded: delta.attacksLanded,
          weaponKills: delta.weaponKills,
        });
        setSave(outcome.save);
        setLastPlayedLevel(result.levelId);
        setDefeatResult(result);
        setVictoryResult(null);
        setPhase('defeat');
      },
    });
    engine.setHighestUnlocked(saveRef.current.highestUnlocked);
    engine.setCustomization(saveRef.current.customization);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        engineRef.current?.pauseGame();
        engineRef.current?.suspendAudio();
      } else {
        engineRef.current?.resumeAudio();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let cleanupNative: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void StatusBar.hide().catch(() => {});
      void SplashScreen.hide().catch(() => {});

      const stateListener = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          engineRef.current?.pauseGame();
          engineRef.current?.suspendAudio();
        } else {
          void StatusBar.hide().catch(() => {});
          engineRef.current?.resumeAudio();
        }
      });

      const backListener = CapacitorApp.addListener('backButton', () => {
        const current = phaseRef.current;
        const eng = engineRef.current;
        if (!eng) return;
        if (current === 'playing') {
          eng.pauseGame();
        } else if (current === 'paused') {
          eng.resumeGame();
        } else if (current === 'photo') {
          eng.exitPhotoMode();
        } else if (current === 'replay') {
          eng.exitReplay();
        } else if (current === 'settings') {
          eng.setMenuOverlayPhase(prevPhaseRef.current === 'paused' ? 'paused' : 'menu');
        } else if (
          current === 'level_select' ||
          current === 'armory' ||
          current === 'achievements' ||
          current === 'stats' ||
          current === 'credits'
        ) {
          eng.setMenuOverlayPhase('menu');
        } else if (current === 'intro') {
          eng.skipIntro();
        } else if (current === 'ending' || current === 'victory' || current === 'defeat') {
          eng.setupMenuShowcase();
        } else if (current === 'menu') {
          void CapacitorApp.exitApp().catch(() => {});
        }
      });

      cleanupNative = () => {
        void stateListener.then((l) => l.remove());
        void backListener.then((l) => l.remove());
      };
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      cleanupNative?.();
    };
  }, []);

  const handleSettingsChange = (nextSettings: GameSettings) => {
    setSave((prev) => {
      const updated = { ...prev, settings: nextSettings };
      persistSaveData(updated);
      return updated;
    });
    engineRef.current?.updateSettings(nextSettings);
  };

  const handleCustomizationChange = (next: PlayerCustomization) => {
    setSave((prev) => {
      const updated = { ...prev, customization: next };
      persistSaveData(updated);
      return updated;
    });
    engineRef.current?.setCustomization(next);
  };

  const handleResetProgress = () => {
    const fresh = createDefaultSave();
    fresh.settings = save.settings;
    persistSaveData(fresh);
    setSave(fresh);
    engineRef.current?.setHighestUnlocked(1);
    engineRef.current?.setCustomization(fresh.customization);
  };

  const startLevel = (levelId: number, wake = false) => {
    // Strict sequential locking enforced in UI layer as well as engine
    if (levelId > saveRef.current.highestUnlocked) return;
    setLastPlayedLevel(levelId);
    setVictoryResult(null);
    setDefeatResult(null);
    void engineRef.current?.startLevel(levelId, wake);
  };

  const openSettingsFrom = (origin: GamePhase) => {
    setPrevPhaseBeforeSettings(origin);
    engineRef.current?.setMenuOverlayPhase('settings');
  };

  const closeSettings = () => {
    if (prevPhaseBeforeSettings === 'paused') {
      engineRef.current?.setMenuOverlayPhase('paused');
    } else {
      engineRef.current?.setMenuOverlayPhase('menu');
    }
  };

  const showTouch =
    save.settings.showTouchControls === 'on' ||
    (save.settings.showTouchControls === 'auto' && isTouchDevice);

  const isDefeatTransition = phase === 'player_defeated';
  const canvasFilter = isDefeatTransition
    ? `saturate(${Math.max(0.18, 1 - hud.defeatFade * 0.85)}) brightness(${Math.max(0.45, 1 - hud.defeatFade * 0.45)})`
    : phase === 'playing' && hud.wakeBlur > 0.02
    ? `blur(${(hud.wakeBlur * 9).toFixed(1)}px) brightness(${Math.max(0.3, 1 - hud.wakeBlur * 0.5)})`
    : undefined;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e0a07]">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="fixed inset-0 w-full h-full"
        style={canvasFilter ? { filter: canvasFilter } : undefined}
      />

      {/* Scene V wake-up eyelid darkening curtain */}
      {phase === 'playing' && hud.introFade > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-20"
          style={{ backgroundColor: `rgba(5, 3, 2, ${Math.min(1, hud.introFade)})` }}
        />
      )}

      {/* Cinematic defeat darkening overlay during PLAYER_DEFEATED */}
      {isDefeatTransition && (
        <div
          className="pointer-events-none fixed inset-0 z-20"
          style={{
            background: `radial-gradient(circle, rgba(16,8,6,${hud.defeatFade * 0.45}) 25%, rgba(8,4,3,${hud.defeatFade * 0.88}) 100%)`,
          }}
        />
      )}

      {phase === 'loading' && <LoadingOverlay tr={tr} loading={loadingState} />}

      {phase === 'menu' && (
        <MainMenu
          tr={tr}
          save={save}
          onNewGame={() => {
            setLastPlayedLevel(1);
            engineRef.current?.startNewGameWithIntro();
          }}
          onContinue={() => startLevel(save.highestUnlocked, false)}
          onOpenLevels={() => engineRef.current?.setMenuOverlayPhase('level_select')}
          onOpenArmory={() => engineRef.current?.setMenuOverlayPhase('armory')}
          onOpenAchievements={() => engineRef.current?.setMenuOverlayPhase('achievements')}
          onOpenStats={() => engineRef.current?.setMenuOverlayPhase('stats')}
          onOpenSettings={() => openSettingsFrom('menu')}
          onOpenCredits={() => engineRef.current?.setMenuOverlayPhase('credits')}
        />
      )}

      {phase === 'armory' && (
        <ArmoryOverlay
          tr={tr}
          save={save}
          onUpdate={handleCustomizationChange}
          onBack={() => engineRef.current?.setMenuOverlayPhase('menu')}
        />
      )}

      {phase === 'achievements' && (
        <AchievementsOverlay
          tr={tr}
          save={save}
          onBack={() => engineRef.current?.setMenuOverlayPhase('menu')}
        />
      )}

      {phase === 'stats' && (
        <StatsOverlay
          tr={tr}
          save={save}
          onBack={() => engineRef.current?.setMenuOverlayPhase('menu')}
        />
      )}

      {phase === 'level_select' && (
        <LevelSelectOverlay
          tr={tr}
          save={save}
          onSelect={(lvlId) => startLevel(lvlId, false)}
          onBack={() => engineRef.current?.setMenuOverlayPhase('menu')}
        />
      )}

      {phase === 'settings' && (
        <SettingsOverlay
          tr={tr}
          settings={save.settings}
          actualWidth={hud.actualRenderWidth}
          actualHeight={hud.actualRenderHeight}
          measuredFps={hud.measuredFps}
          onCaptureScreenshot={() => engineRef.current?.capture4KScreenshot()}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onBack={closeSettings}
        />
      )}

      {phase === 'credits' && (
        <CreditsOverlay tr={tr} onBack={() => engineRef.current?.setMenuOverlayPhase('menu')} />
      )}

      {(phase === 'intro' || phase === 'ending') && (
        <CinematicOverlay
          tr={tr}
          title={hud.bannerTitle}
          speaker={hud.subtitleSpeaker}
          subtitle={hud.subtitleText}
          progress={hud.introProgress}
          fade={phase === 'intro' || phase === 'ending' ? hud.introFade : 0}
          isEnding={phase === 'ending'}
          endingCardVisible={hud.endingCardVisible}
          onSkipOrFinish={() => {
            if (phase === 'intro') {
              engineRef.current?.skipIntro();
            } else {
              engineRef.current?.setupMenuShowcase();
            }
          }}
        />
      )}

      {phase === 'playing' && (
        <>
          <HudOverlay
            hud={hud}
            tr={tr}
            onPause={() => engineRef.current?.pauseGame()}
            onPhotoMode={() => engineRef.current?.enterPhotoMode()}
            showDesktopHint={!showTouch}
          />
          {showTouch && (
            <TouchControls
              settings={save.settings.controls}
              tr={tr}
              weapon={hud.weapon}
              ammo={hud.ammo}
              hasPickup={Boolean(hud.nearbyPickupWeapon || hud.nearbyRackWeapon)}
              isLocked={Boolean(hud.lockedTargetName)}
              closeCombatHint={hud.closeCombatHint}
              onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
              onCameraDelta={(dx, dy) => engineRef.current?.addTouchCameraDelta(dx, dy)}
              onAction={(a) => engineRef.current?.triggerAction(a)}
              onBlockHeld={(h) => engineRef.current?.setBlockHeld(h)}
              onAimHeld={(h) => engineRef.current?.setAimHeld(h)}
            />
          )}
        </>
      )}

      {phase === 'photo' && (
        <PhotoModeOverlay
          tr={tr}
          onOrbit={(dx, dy, d) => engineRef.current?.orbitPhotoCamera(dx, dy, d)}
          onCapture={() => engineRef.current?.capture4KScreenshot()}
          onExit={() => engineRef.current?.exitPhotoMode()}
        />
      )}

      {phase === 'replay' && (
        <ReplayOverlay
          tr={tr}
          progress={hud.replayProgress}
          onExit={() => engineRef.current?.exitReplay()}
        />
      )}

      {phase === 'paused' && (
        <PauseOverlay
          tr={tr}
          onResume={() => engineRef.current?.resumeGame()}
          onPhotoMode={() => engineRef.current?.enterPhotoMode()}
          onRestart={() => startLevel(hud.levelId, false)}
          onSettings={() => openSettingsFrom('paused')}
          onMainMenu={() => engineRef.current?.setupMenuShowcase()}
        />
      )}

      {phase === 'victory' && victoryResult && (
        <VictoryOverlay
          tr={tr}
          result={victoryResult}
          onNext={() => {
            if (victoryResult.isFinalLevel) {
              engineRef.current?.startFinalEnding();
            } else {
              startLevel(victoryResult.levelId + 1, false);
            }
          }}
          onInstantReplay={() => engineRef.current?.startInstantReplay()}
          onShare={() => void shareVictoryCard(victoryResult, tr.gameTitle, tr.statRating)}
          onReplay={() => startLevel(victoryResult.levelId, false)}
          onMainMenu={() => engineRef.current?.setupMenuShowcase()}
        />
      )}

      {phase === 'defeat' && defeatResult && (
        <DefeatOverlay
          tr={tr}
          result={defeatResult}
          onRetry={() => startLevel(lastPlayedLevel, false)}
          onLevelSelect={() => engineRef.current?.setMenuOverlayPhase('level_select')}
          onMainMenu={() => engineRef.current?.setupMenuShowcase()}
        />
      )}
    </div>
  );
}
