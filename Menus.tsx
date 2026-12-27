import React, { useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Camera,
  Check,
  Eye,
  EyeOff,
  Film,
  Lock,
  Play,
  RotateCcw,
  Settings as SettingsIcon,
  Share2,
  Shield,
  Trophy,
  X,
} from 'lucide-react';
import { CAMPAIGN_LEVELS } from '../game/levels';
import type { Translations } from '../game/localization';
import { getFavoriteWeapon, isCosmeticUnlocked, PRESET_CONFIG } from '../game/save';
import type {
  AchievementId,
  ArmorFinish,
  BattleResult,
  CloakStyle,
  DefeatResult,
  FrameRateTarget,
  GameSettings,
  GraphicsPreset,
  HelmetStyle,
  Language,
  LoadingState,
  PlayerCustomization,
  RenderResolution,
  SaveData,
  ShieldStyle,
} from '../game/types';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

const ALL_ACHIEVEMENTS: AchievementId[] = [
  'first_blood',
  'unbreakable',
  'spear_master',
  'master_archer',
  'scythe_reaper',
  'iron_wall',
  'last_gladiator',
  'legend_of_rome',
];

export const MainMenu: React.FC<{
  tr: Translations;
  save: SaveData;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLevels: () => void;
  onOpenArmory: () => void;
  onOpenAchievements: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
}> = ({
  tr,
  save,
  onNewGame,
  onContinue,
  onOpenLevels,
  onOpenArmory,
  onOpenAchievements,
  onOpenStats,
  onOpenSettings,
  onOpenCredits,
}) => {
  const hasProgress = save.highestUnlocked > 1 || Object.keys(save.records).length > 0;
  const completedCount = Object.values(save.records).filter((r) => r.completed).length;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      <div
        className="fixed inset-0 pointer-events-none -z-10"
        style={{
          background:
            'linear-gradient(95deg, rgba(12,8,6,0.9) 0%, rgba(12,8,6,0.5) 45%, rgba(12,8,6,0.12) 100%)',
        }}
      />

      <div className="max-w-lg pointer-events-auto my-auto">
        <div className="font-display text-xs tracking-[0.26em] text-[#e0b05e] mb-2">
          {tr.gameSubtitle}
        </div>
        <h1
          className="font-display text-4xl sm:text-6xl font-bold leading-[1.04] tracking-[0.08em] text-[#fdf4e3]"
          style={{ textWrap: 'balance' }}
        >
          {tr.gameTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#d9c8ae] mt-3 max-w-md">
          {tr.gameSlogan}
        </p>

        <div className="mt-7 flex flex-col gap-2 w-64 sm:w-72">
          <button
            type="button"
            onClick={onNewGame}
            className="roman-btn-primary h-11 px-5 flex items-center justify-between text-xs font-bold tracking-[0.18em] rounded-sm whitespace-nowrap"
          >
            <span>{tr.menuNewGame}</span>
            <Play className="h-4 w-4 text-[#f5d690]" />
          </button>

          {hasProgress && (
            <button
              type="button"
              onClick={onContinue}
              className="roman-btn-secondary h-10 px-5 flex items-center justify-between text-xs font-semibold tracking-[0.16em] rounded-sm whitespace-nowrap"
            >
              <span>{tr.menuContinue}</span>
              <span className="tabular-nums text-[#e0b05e]">
                {tr.levelLabel} {save.highestUnlocked}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLevels}
            className="roman-btn-secondary h-10 px-5 flex items-center justify-between text-xs font-semibold tracking-[0.16em] rounded-sm whitespace-nowrap"
          >
            <span>{tr.menuLevelSelect}</span>
            <span className="tabular-nums text-[#cbbca4]">{completedCount}/13</span>
          </button>

          <button
            type="button"
            onClick={onOpenArmory}
            className="roman-btn-secondary h-10 px-5 flex items-center justify-between text-xs font-semibold tracking-[0.16em] rounded-sm whitespace-nowrap"
          >
            <span>{tr.menuArmory}</span>
            <Shield className="h-3.5 w-3.5 text-[#e0b05e]" />
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenAchievements}
              className="roman-btn-secondary h-9 px-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] rounded-sm whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-[#e0b05e]" />
              <span>{save.achievements.length}/{ALL_ACHIEVEMENTS.length}</span>
            </button>
            <button
              type="button"
              onClick={onOpenStats}
              className="roman-btn-secondary h-9 px-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] rounded-sm whitespace-nowrap"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#cbbca4]" />
              <span>{tr.menuStats}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="roman-btn-secondary h-9 px-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] rounded-sm whitespace-nowrap"
            >
              <SettingsIcon className="h-3.5 w-3.5 text-[#cbbca4]" />
              <span>{tr.menuSettings}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="roman-btn-secondary h-9 px-3 flex items-center justify-center text-[11px] font-medium tracking-[0.12em] rounded-sm whitespace-nowrap"
            >
              {tr.menuCredits}
            </button>
          </div>
        </div>
      </div>

      <div className="text-[11px] text-[#cbbca4]/75">
        {tr.gameTitle} · 13 Campaign Levels · Single-Player Offline
      </div>
    </div>
  );
};

export const ArmoryOverlay: React.FC<{
  tr: Translations;
  save: SaveData;
  onUpdate: (next: PlayerCustomization) => void;
  onBack: () => void;
}> = ({ tr, save, onUpdate, onBack }) => {
  const [cat, setCat] = useState<keyof PlayerCustomization>('helmet');
  const options: Record<keyof PlayerCustomization, string[]> = {
    helmet: ['thracian', 'murmillo', 'gallic', 'horned', 'imperial'] as HelmetStyle[],
    cloak: ['crimson', 'ochre', 'obsidian', 'gold', 'none'] as CloakStyle[],
    armorFinish: ['bronze', 'iron', 'obsidian', 'gold'] as ArmorFinish[],
    shield: ['crimson', 'dark', 'bronze', 'eagle'] as ShieldStyle[],
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-end p-4 sm:p-8 pointer-events-none">
      <div className="roman-panel pointer-events-auto w-full max-w-sm max-h-[88vh] flex flex-col rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e0b05e]/20">
          <h2 className="font-display text-lg tracking-[0.14em] text-[#f5e4c3]">
            {tr.menuArmory}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="roman-btn-secondary h-8 px-3 text-xs rounded-sm flex items-center gap-1"
          >
            <X className="h-3.5 w-3.5" />
            <span>{tr.back}</span>
          </button>
        </div>

        <div className="grid grid-cols-4 border-b border-[#e0b05e]/15 px-3 pt-2 gap-1">
          {(['helmet', 'cloak', 'armorFinish', 'shield'] as Array<keyof PlayerCustomization>).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`py-2 text-[11px] font-semibold border-b-2 transition-colors truncate ${
                cat === c ? 'border-[#e0b05e] text-[#fdf4e3]' : 'border-transparent text-[#a89a85]'
              }`}
            >
              {tr.armoryCategories[c]}
            </button>
          ))}
        </div>

        <div className="roman-scroll overflow-y-auto p-4 space-y-2">
          {options[cat].map((itemId) => {
            const unlocked = isCosmeticUnlocked(cat, itemId, save);
            const selected = save.customization[cat] === itemId;
            return (
              <button
                key={itemId}
                type="button"
                disabled={!unlocked}
                onClick={() => onUpdate({ ...save.customization, [cat]: itemId })}
                className={`w-full text-left px-4 py-3 border rounded-sm flex items-center justify-between transition-colors ${
                  selected
                    ? 'bg-[#8f2420]/75 border-[#e0b05e] text-[#fff6e8]'
                    : unlocked
                    ? 'bg-[#1a130f]/90 border-[#e0b05e]/25 hover:border-[#e0b05e]/65 text-[#e6d5b8]'
                    : 'bg-[#110c09]/65 border-white/10 opacity-50 cursor-not-allowed text-[#a89a85]'
                }`}
              >
                <span className="text-xs font-medium">{tr.armoryItems[itemId] || itemId}</span>
                {selected ? (
                  <Check className="h-4 w-4 text-[#f5d690]" />
                ) : !unlocked ? (
                  <Lock className="h-3.5 w-3.5 text-[#a89a85]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AchievementsOverlay: React.FC<{
  tr: Translations;
  save: SaveData;
  onBack: () => void;
}> = ({ tr, save, onBack }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 bg-[#0b0806]/82">
    <div className="roman-panel w-full max-w-2xl max-h-[86vh] flex flex-col rounded-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#e0b05e]/20">
        <div className="flex items-center gap-2.5">
          <Trophy className="h-5 w-5 text-[#e0b05e]" />
          <h2 className="font-display text-xl tracking-[0.14em] text-[#f5e4c3]">
            {tr.menuAchievements}
          </h2>
          <span className="text-xs text-[#cbbca4] tabular-nums">
            {save.achievements.length}/{ALL_ACHIEVEMENTS.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="roman-btn-secondary h-9 px-4 text-xs rounded-sm flex items-center gap-1.5"
        >
          <X className="h-3.5 w-3.5" />
          <span>{tr.back}</span>
        </button>
      </div>
      <div className="roman-scroll overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ALL_ACHIEVEMENTS.map((id) => {
          const unlocked = save.achievements.includes(id);
          const info = tr.achievements[id];
          return (
            <div
              key={id}
              className={`p-4 border rounded-sm flex items-start gap-3 ${
                unlocked
                  ? 'bg-[#221710]/90 border-[#e0b05e]/55'
                  : 'bg-[#120d0a]/65 border-white/10 opacity-55'
              }`}
            >
              <Award className={`h-5 w-5 shrink-0 mt-0.5 ${unlocked ? 'text-[#e0b05e]' : 'text-[#6e6456]'}`} />
              <div>
                <div className="font-display text-xs tracking-[0.12em] text-[#fdf4e3]">
                  {info.title}
                </div>
                <div className="text-[11px] text-[#cbbca4] mt-1">{info.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

export const StatsOverlay: React.FC<{
  tr: Translations;
  save: SaveData;
  onBack: () => void;
}> = ({ tr, save, onBack }) => {
  const s = save.stats;
  const accuracy = s.attacksAttempted > 0 ? Math.min(100, Math.round((s.attacksLanded / s.attacksAttempted) * 100)) : 0;
  const favWeapon = getFavoriteWeapon(s);
  const rows = [
    { label: tr.statBattles, value: String(s.battlesCompleted) },
    { label: tr.statVictories, value: String(s.victories) },
    { label: tr.statDefeats, value: String(s.defeats) },
    { label: tr.statDefeated, value: String(s.opponentsDefeated) },
    { label: tr.statBlocks, value: String(s.successfulBlocks) },
    { label: tr.statDodges, value: String(s.successfulDodges) },
    { label: tr.statAccuracy, value: `${accuracy}%` },
    { label: tr.statTotalTime, value: formatTime(s.totalSurvivalSeconds) },
    { label: tr.statFavWeapon, value: tr.weapons[favWeapon] },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0806]/84">
      <div className="roman-panel w-full max-w-lg rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e0b05e]/20">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#e0b05e]" />
            <h2 className="font-display text-xl tracking-[0.14em] text-[#f5e4c3]">
              {tr.menuStats}
            </h2>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="roman-btn-secondary h-9 px-4 text-xs rounded-sm flex items-center gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            <span>{tr.back}</span>
          </button>
        </div>
        <div className="p-6 divide-y divide-[#e0b05e]/12">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-[#cbbca4]">{r.label}</span>
              <span className="font-semibold text-[#fdf4e3] tabular-nums">{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const LevelSelectOverlay: React.FC<{
  tr: Translations;
  save: SaveData;
  onSelect: (levelId: number) => void;
  onBack: () => void;
}> = ({ tr, save, onSelect, onBack }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 bg-[#0b0806]/82">
      <div className="roman-panel w-full max-w-4xl max-h-[88vh] flex flex-col rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e0b05e]/20">
          <h2 className="font-display text-xl tracking-[0.14em] text-[#f5e4c3]">
            {tr.menuLevelSelect}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="roman-btn-secondary h-9 px-4 text-xs tracking-wider rounded-sm whitespace-nowrap flex items-center gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            <span>{tr.back}</span>
          </button>
        </div>

        <div className="roman-scroll overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CAMPAIGN_LEVELS.map((lvl) => {
            const unlocked = lvl.id <= save.highestUnlocked;
            const rec = save.records[lvl.id];
            const info = tr.levels[lvl.id];
            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelect(lvl.id)}
                className={`text-left p-4 border rounded-sm transition-colors ${
                  unlocked
                    ? 'bg-[#1a130f]/90 border-[#e0b05e]/28 hover:border-[#e0b05e]/75 hover:bg-[#261b14]'
                    : 'bg-[#120d0a]/60 border-white/10 opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-[#e0b05e] font-semibold">
                  <span>
                    {tr.levelLabel} {lvl.id}
                  </span>
                  {!unlocked ? (
                    <Lock className="h-3.5 w-3.5 text-[#a89a85]" aria-label={tr.locked} />
                  ) : rec?.completed ? (
                    <span className="flex items-center gap-1 text-[#f2cb7a] tabular-nums">
                      <Check className="h-3.5 w-3.5" />
                      {rec.rating}
                    </span>
                  ) : (
                    <span className="tabular-nums text-[#cbbca4]">
                      {lvl.totalGladiators} {tr.fightersLabel}
                    </span>
                  )}
                </div>
                <div className="font-display text-sm tracking-[0.06em] text-[#fdf4e3] mt-1.5">
                  {info.title}
                </div>
                <div className="text-[11px] text-[#cbbca4] mt-1">
                  {tr.arenas[lvl.theme]} · {lvl.totalGladiators}
                </div>
                {!unlocked && (
                  <div className="text-[10px] text-[#a89a85] mt-1">{tr.locked}</div>
                )}
                {rec?.completed && (
                  <div className="text-[11px] text-[#d9c59d] mt-1.5 tabular-nums">
                    {tr.bestTime}: {formatTime(rec.bestTime)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const PhotoModeOverlay: React.FC<{
  tr: Translations;
  onOrbit: (dx: number, dy: number, distDelta: number) => void;
  onCapture: () => void;
  onExit: () => void;
}> = ({ tr, onOrbit, onCapture, onExit }) => {
  const [hudVisible, setHudVisible] = useState(true);
  const draggingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-5 select-none"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        draggingRef.current = true;
        lastRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        onOrbit(e.clientX - lastRef.current.x, e.clientY - lastRef.current.y, 0);
        lastRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
    >
      <div className="flex items-start justify-between">
        {hudVisible ? (
          <div className="bg-[#0e0a07]/78 border border-[#e0b05e]/35 px-4 py-2 rounded-sm">
            <div className="font-display text-xs tracking-[0.18em] text-[#e0b05e]">
              {tr.photoMode}
            </div>
            <div className="text-[11px] text-[#cbbca4] mt-0.5">{tr.photoHint}</div>
          </div>
        ) : (
          <div />
        )}
        <button
          type="button"
          onClick={() => setHudVisible((v) => !v)}
          className="roman-btn-secondary h-9 px-3 text-xs rounded-sm flex items-center gap-1.5"
        >
          {hudVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{hudVisible ? tr.photoHideHud : tr.photoShowHud}</span>
        </button>
      </div>

      {hudVisible && (
        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onOrbit(0, 0, -1.0)}
            className="roman-btn-secondary h-9 px-3.5 text-xs rounded-sm"
          >
            + Zoom
          </button>
          <button
            type="button"
            onClick={() => onOrbit(0, 0, 1.0)}
            className="roman-btn-secondary h-9 px-3.5 text-xs rounded-sm"
          >
            − Zoom
          </button>
          <button
            type="button"
            onClick={onCapture}
            className="roman-btn-primary h-10 px-5 text-xs font-bold tracking-[0.14em] rounded-sm flex items-center gap-1.5"
          >
            <Camera className="h-4 w-4" />
            <span>{tr.photoCapture}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="roman-btn-secondary h-10 px-5 text-xs font-semibold tracking-[0.14em] rounded-sm"
          >
            {tr.photoExit}
          </button>
        </div>
      )}
    </div>
  );
};

export const ReplayOverlay: React.FC<{
  tr: Translations;
  progress: number;
  onExit: () => void;
}> = ({ tr, progress, onExit }) => (
  <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 pointer-events-none">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 bg-[#0e0a07]/82 border border-[#e0b05e]/40 px-4 py-2 rounded-sm">
        <Film className="h-4 w-4 text-[#e0b05e]" />
        <span className="font-display text-xs tracking-[0.2em] text-[#fdf4e3]">
          {tr.replayTitle}
        </span>
      </div>
      <button
        type="button"
        onClick={onExit}
        className="pointer-events-auto roman-btn-secondary h-9 px-4 text-xs font-semibold tracking-[0.14em] rounded-sm"
      >
        {tr.replayExit}
      </button>
    </div>
    <div className="mx-auto w-72 h-1 bg-white/20 overflow-hidden">
      <div className="h-full bg-[#e0b05e]" style={{ width: `${Math.round(progress * 100)}%` }} />
    </div>
  </div>
);

export const SettingsOverlay: React.FC<{
  tr: Translations;
  settings: GameSettings;
  actualWidth: number;
  actualHeight: number;
  measuredFps: number;
  onCaptureScreenshot: () => void;
  onChange: (next: GameSettings) => void;
  onResetProgress: () => void;
  onBack: () => void;
}> = ({ tr, settings, actualWidth, actualHeight, measuredFps, onCaptureScreenshot, onChange, onResetProgress, onBack }) => {
  const [tab, setTab] = useState<'graphics' | 'audio' | 'controls' | 'general'>('graphics');
  const [confirmReset, setConfirmReset] = useState(false);

  const setPreset = (preset: GraphicsPreset) => {
    const cfg = PRESET_CONFIG[preset];
    onChange({
      ...settings,
      graphics: { ...settings.graphics, preset, ...cfg },
    });
  };

  const tabs: Array<{ id: typeof tab; label: string }> = [
    { id: 'graphics', label: tr.settingsGraphics },
    { id: 'audio', label: tr.settingsAudio },
    { id: 'controls', label: tr.settingsControls },
    { id: 'general', label: tr.settingsGeneral },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 bg-[#0b0806]/84">
      <div className="roman-panel w-full max-w-2xl max-h-[88vh] flex flex-col rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e0b05e]/20">
          <h2 className="font-display text-xl tracking-[0.14em] text-[#f5e4c3]">
            {tr.menuSettings}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="roman-btn-secondary h-9 px-4 text-xs tracking-wider rounded-sm whitespace-nowrap flex items-center gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            <span>{tr.back}</span>
          </button>
        </div>

        <div className="flex gap-1 px-6 pt-3 border-b border-[#e0b05e]/15">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-semibold tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'border-[#e0b05e] text-[#fdf4e3]'
                  : 'border-transparent text-[#a89a85] hover:text-[#e6d5b8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="roman-scroll overflow-y-auto p-6 space-y-5 text-sm">
          {tab === 'graphics' && (
            <>
              <div>
                <div className="text-xs text-[#cbbca4] mb-2">{tr.presetLabel}</div>
                <div className="grid grid-cols-4 gap-2">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsPreset[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPreset(p)}
                      className={`h-9 text-xs font-semibold tracking-wider border rounded-sm ${
                        settings.graphics.preset === p
                          ? 'bg-[#8f2420] border-[#e0b05e] text-white'
                          : 'roman-btn-secondary'
                      }`}
                    >
                      {p === 'low' ? tr.presetLow : p === 'medium' ? tr.presetMedium : p === 'high' ? tr.presetHigh : tr.presetUltra}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-[#cbbca4] mb-2">{tr.resolutionMode}</div>
                <div className="grid grid-cols-4 gap-2">
                  {(['720p', '1080p', '1440p', '2160p'] as RenderResolution[]).map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => onChange({ ...settings, graphics: { ...settings.graphics, resolutionMode: res } })}
                      className={`h-8 text-xs font-semibold tabular-nums border rounded-sm ${
                        settings.graphics.resolutionMode === res
                          ? 'bg-[#8f2420] border-[#e0b05e] text-white'
                          : 'roman-btn-secondary'
                      }`}
                    >
                      {res === '2160p' ? '4K' : res.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[#e6d8c3]">{tr.fpsTarget}</span>
                <div className="flex gap-1.5">
                  {([30, 60, 90, 120] as FrameRateTarget[]).map((fps) => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() => onChange({ ...settings, graphics: { ...settings.graphics, targetFps: fps } })}
                      className={`px-2.5 h-8 text-xs tabular-nums border rounded-sm ${
                        settings.graphics.targetFps === fps ? 'bg-[#8f2420] border-[#e0b05e]' : 'roman-btn-secondary'
                      }`}
                    >
                      {fps}
                    </button>
                  ))}
                </div>
              </div>

              <SliderRow
                label={tr.resolutionScale}
                value={settings.graphics.resolutionScale}
                min={0.6}
                max={1.0}
                step={0.05}
                display={`${Math.round(settings.graphics.resolutionScale * 100)}%`}
                onChange={(v) => onChange({ ...settings, graphics: { ...settings.graphics, resolutionScale: v } })}
              />

              <ToggleRow
                label={tr.dynamicResolution}
                checked={settings.graphics.dynamicResolution}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, graphics: { ...settings.graphics, dynamicResolution: v } })}
              />

              <ToggleRow
                label={tr.postProcessing}
                checked={settings.graphics.postProcessing}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, graphics: { ...settings.graphics, postProcessing: v } })}
              />

              <div className="flex items-center justify-between">
                <span className="text-[#e6d8c3]">{tr.shadowQuality}</span>
                <div className="flex gap-2">
                  {(['off', 'low', 'high'] as const).map((sq) => (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => onChange({ ...settings, graphics: { ...settings.graphics, shadowQuality: sq } })}
                      className={`px-3 h-8 text-xs uppercase border rounded-sm ${
                        settings.graphics.shadowQuality === sq ? 'bg-[#8f2420] border-[#e0b05e]' : 'roman-btn-secondary'
                      }`}
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>

              <SliderRow
                label={tr.crowdDensity}
                value={settings.graphics.crowdDensity}
                min={0.25}
                max={1.0}
                step={0.05}
                display={`${Math.round(settings.graphics.crowdDensity * 100)}%`}
                onChange={(v) => onChange({ ...settings, graphics: { ...settings.graphics, crowdDensity: v } })}
              />

              <SliderRow
                label={tr.particleQuality}
                value={settings.graphics.particleQuality}
                min={0.25}
                max={1.0}
                step={0.05}
                display={`${Math.round(settings.graphics.particleQuality * 100)}%`}
                onChange={(v) => onChange({ ...settings, graphics: { ...settings.graphics, particleQuality: v } })}
              />

              <div className="pt-3 border-t border-[#e0b05e]/15 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-[#cbbca4]">
                  {tr.actualResolution}:{' '}
                  <span className="tabular-nums text-[#f5e4c3] font-semibold">
                    {actualWidth}×{actualHeight}
                  </span>
                  {measuredFps > 0 && (
                    <span className="tabular-nums text-[#e0b05e]"> · {measuredFps} FPS</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onCaptureScreenshot}
                  className="roman-btn-secondary h-9 px-3.5 text-xs font-semibold tracking-wider rounded-sm flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-[#e0b05e]" />
                  <span>{tr.screenshot4k}</span>
                </button>
              </div>
            </>
          )}

          {tab === 'audio' && (
            <>
              <SliderRow
                label={tr.musicVolume}
                value={settings.audio.music}
                min={0}
                max={1}
                step={0.05}
                display={`${Math.round(settings.audio.music * 100)}%`}
                onChange={(v) => onChange({ ...settings, audio: { ...settings.audio, music: v } })}
              />
              <SliderRow
                label={tr.sfxVolume}
                value={settings.audio.sfx}
                min={0}
                max={1}
                step={0.05}
                display={`${Math.round(settings.audio.sfx * 100)}%`}
                onChange={(v) => onChange({ ...settings, audio: { ...settings.audio, sfx: v } })}
              />
              <SliderRow
                label={tr.voiceVolume}
                value={settings.audio.voice}
                min={0}
                max={1}
                step={0.05}
                display={`${Math.round(settings.audio.voice * 100)}%`}
                onChange={(v) => onChange({ ...settings, audio: { ...settings.audio, voice: v } })}
              />
              <SliderRow
                label={tr.ambienceVolume}
                value={settings.audio.ambience}
                min={0}
                max={1}
                step={0.05}
                display={`${Math.round(settings.audio.ambience * 100)}%`}
                onChange={(v) => onChange({ ...settings, audio: { ...settings.audio, ambience: v } })}
              />
            </>
          )}

          {tab === 'controls' && (
            <>
              <SliderRow
                label={tr.cameraSensitivity}
                value={settings.controls.cameraSensitivity}
                min={0.4}
                max={2.0}
                step={0.1}
                display={settings.controls.cameraSensitivity.toFixed(1)}
                onChange={(v) => onChange({ ...settings, controls: { ...settings.controls, cameraSensitivity: v } })}
              />
              <SliderRow
                label={tr.cameraDistance}
                value={settings.controls.cameraDistance}
                min={4.5}
                max={9.5}
                step={0.25}
                display={`${settings.controls.cameraDistance.toFixed(1)}m`}
                onChange={(v) => onChange({ ...settings, controls: { ...settings.controls, cameraDistance: v } })}
              />
              <SliderRow
                label={tr.buttonSize}
                value={settings.controls.buttonScale}
                min={0.75}
                max={1.35}
                step={0.05}
                display={`${Math.round(settings.controls.buttonScale * 100)}%`}
                onChange={(v) => onChange({ ...settings, controls: { ...settings.controls, buttonScale: v } })}
              />
              <SliderRow
                label={tr.buttonOpacity}
                value={settings.controls.buttonOpacity}
                min={0.45}
                max={1.0}
                step={0.05}
                display={`${Math.round(settings.controls.buttonOpacity * 100)}%`}
                onChange={(v) => onChange({ ...settings, controls: { ...settings.controls, buttonOpacity: v } })}
              />
              <ToggleRow
                label={tr.slowMotion}
                checked={settings.controls.slowMotionEnabled}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, controls: { ...settings.controls, slowMotionEnabled: v } })}
              />
              <ToggleRow
                label={tr.cameraShake}
                checked={settings.controls.cameraShake}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, controls: { ...settings.controls, cameraShake: v } })}
              />
              <ToggleRow
                label={tr.reducedMotion}
                checked={settings.controls.reducedMotion}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, controls: { ...settings.controls, reducedMotion: v } })}
              />
              <ToggleRow
                label={tr.haptics}
                checked={settings.controls.haptics}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, controls: { ...settings.controls, haptics: v } })}
              />
              <div className="flex items-center justify-between">
                <span className="text-[#e6d8c3]">{tr.touchControls}</span>
                <div className="flex gap-1.5">
                  {(['auto', 'on', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChange({ ...settings, showTouchControls: mode })}
                      className={`px-3 h-8 text-xs uppercase border rounded-sm ${
                        settings.showTouchControls === mode ? 'bg-[#8f2420] border-[#e0b05e]' : 'roman-btn-secondary'
                      }`}
                    >
                      {mode === 'auto' ? tr.auto : mode === 'on' ? tr.on : tr.off}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'general' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[#e6d8c3]">{tr.language}</span>
                <div className="flex gap-2">
                  {([
                    { id: 'en', label: 'English' },
                    { id: 'ru', label: 'Русский' },
                    { id: 'tg', label: 'Тоҷикӣ' },
                  ] as Array<{ id: Language; label: string }>).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onChange({ ...settings, language: l.id })}
                      className={`px-3 h-8 text-xs border rounded-sm whitespace-nowrap ${
                        settings.language === l.id ? 'bg-[#8f2420] border-[#e0b05e]' : 'roman-btn-secondary'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <ToggleRow
                label={tr.reducedViolence}
                checked={settings.reducedViolence}
                onLabel={tr.on}
                offLabel={tr.off}
                onToggle={(v) => onChange({ ...settings, reducedViolence: v })}
              />
              <div className="pt-4 border-t border-[#e0b05e]/15">
                <button
                  type="button"
                  onClick={() => {
                    if (confirmReset) {
                      onResetProgress();
                      setConfirmReset(false);
                    } else {
                      setConfirmReset(true);
                    }
                  }}
                  className="roman-btn-secondary h-10 px-4 text-xs tracking-wider text-[#f2b3a8] border-[#c9332b]/50 rounded-sm"
                >
                  {confirmReset ? tr.resetConfirm : tr.resetProgress}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, display, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs text-[#e6d8c3]">
      <span>{label}</span>
      <span className="tabular-nums text-[#e0b05e]">{display}</span>
    </div>
    <input
      type="range"
      className="roman-range w-full"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
    />
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onLabel: string;
  offLabel: string;
  onToggle: (val: boolean) => void;
}> = ({ label, checked, onLabel, offLabel, onToggle }) => (
  <div className="flex items-center justify-between">
    <span className="text-[#e6d8c3]">{label}</span>
    <button
      type="button"
      onClick={() => onToggle(!checked)}
      className={`px-4 h-8 text-xs font-semibold tracking-wider border rounded-sm ${
        checked ? 'bg-[#8f2420] border-[#e0b05e] text-white' : 'roman-btn-secondary'
      }`}
    >
      {checked ? onLabel : offLabel}
    </button>
  </div>
);

export const CreditsOverlay: React.FC<{ tr: Translations; onBack: () => void }> = ({ tr, onBack }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0806]/85">
    <div className="roman-panel w-full max-w-lg p-7 rounded-sm text-center space-y-4">
      <h2 className="font-display text-2xl tracking-[0.14em] text-[#f5e4c3]">{tr.menuCredits}</h2>
      <div className="space-y-2.5 text-sm text-[#d9c8ae] leading-relaxed">
        {tr.creditsBody.map((line, i) => (
          <p key={i} className={i === 0 ? 'font-display text-[#e0b05e] text-base' : ''}>
            {line}
          </p>
        ))}
      </div>
      <button
        type="button"
        onClick={onBack}
        className="roman-btn-secondary h-10 px-8 text-xs font-semibold tracking-[0.16em] rounded-sm mt-2"
      >
        {tr.back}
      </button>
    </div>
  </div>
);

export const PauseOverlay: React.FC<{
  tr: Translations;
  onResume: () => void;
  onPhotoMode: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}> = ({ tr, onResume, onPhotoMode, onRestart, onSettings, onMainMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0806]/75">
    <div className="roman-panel w-full max-w-xs p-6 rounded-sm text-center space-y-2.5">
      <h2 className="font-display text-2xl tracking-[0.18em] text-[#f5e4c3] mb-3">{tr.pause}</h2>
      <button type="button" onClick={onResume} className="roman-btn-primary w-full h-11 text-xs font-bold tracking-[0.16em] rounded-sm">
        {tr.resume}
      </button>
      <button type="button" onClick={onPhotoMode} className="roman-btn-secondary w-full h-10 text-xs font-semibold tracking-[0.14em] rounded-sm flex items-center justify-center gap-1.5">
        <Camera className="h-3.5 w-3.5 text-[#e0b05e]" />
        <span>{tr.photoMode}</span>
      </button>
      <button type="button" onClick={onRestart} className="roman-btn-secondary w-full h-10 text-xs font-semibold tracking-[0.14em] rounded-sm">
        {tr.restart}
      </button>
      <button type="button" onClick={onSettings} className="roman-btn-secondary w-full h-10 text-xs font-semibold tracking-[0.14em] rounded-sm">
        {tr.menuSettings}
      </button>
      <button type="button" onClick={onMainMenu} className="roman-btn-secondary w-full h-10 text-xs font-semibold tracking-[0.14em] rounded-sm">
        {tr.mainMenu}
      </button>
    </div>
  </div>
);

export const LoadingOverlay: React.FC<{
  tr: Translations;
  loading: LoadingState;
}> = ({ tr, loading }) => (
  <div className="fixed inset-0 z-40 flex flex-col items-center justify-center p-6 bg-[#0b0806]">
    <div className="w-full max-w-md text-center space-y-5">
      <div>
        <div className="font-display text-xs tracking-[0.26em] text-[#e0b05e]">
          {tr.levelLabel} {loading.levelId} · {loading.levelTitle}
        </div>
        <h2 className="font-display text-3xl sm:text-4xl tracking-[0.14em] text-[#fdf4e3] mt-1">
          {tr.gameTitle}
        </h2>
      </div>

      <div className="space-y-2">
        <div className="h-1.5 w-full bg-white/10 overflow-hidden">
          <div
            className="h-full transition-[width] duration-150"
            style={{
              width: `${Math.round(Math.max(0.05, Math.min(1, loading.progress)) * 100)}%`,
              background: 'linear-gradient(90deg, #8f2420 0%, #e0b05e 100%)',
            }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-[#cbbca4]">
          <span>{loading.stage}</span>
          <span className="tabular-nums text-[#e0b05e]">{Math.round(loading.progress * 100)}%</span>
        </div>
      </div>

      {loading.tip && (
        <p className="text-xs text-[#a89a85] border-t border-[#e0b05e]/15 pt-4 leading-relaxed">
          {loading.tip}
        </p>
      )}
    </div>
  </div>
);

export const VictoryOverlay: React.FC<{
  tr: Translations;
  result: BattleResult;
  onNext: () => void;
  onInstantReplay: () => void;
  onShare: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}> = ({ tr, result, onNext, onInstantReplay, onShare, onReplay, onMainMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0806]/80">
    <div className="roman-panel w-full max-w-md p-6 sm:p-7 rounded-sm text-center space-y-4">
      <div>
        <div className="font-display text-xs tracking-[0.22em] text-[#e0b05e]">
          {tr.levelLabel} {result.levelId} · {result.levelTitle}
        </div>
        <h2 className="font-display text-3xl sm:text-4xl tracking-[0.16em] text-[#fdf4e3] mt-1">
          {tr.victoryTitle}
        </h2>
        <p className="text-xs text-[#cbbca4] mt-1">{tr.victorySubtitle}</p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-left border-y border-[#e0b05e]/20 py-3.5 text-xs">
        <div>
          <div className="text-[#a89a85]">{tr.statDuration}</div>
          <div className="text-sm font-semibold text-[#f5efe6] tabular-nums">{formatTime(result.duration)}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statDefeated}</div>
          <div className="text-sm font-semibold text-[#f5efe6] tabular-nums">{result.kills}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statRating}</div>
          <div className="text-base font-display font-bold text-[#e0b05e] flex items-center gap-1">
            <Award className="h-4 w-4" />
            {result.rating}
          </div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statBlocks}</div>
          <div className="text-sm font-semibold text-[#f5efe6] tabular-nums">{result.blocks}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statDodges}</div>
          <div className="text-sm font-semibold text-[#f5efe6] tabular-nums">{result.dodges}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statAccuracy}</div>
          <div className="text-sm font-semibold text-[#f5efe6] tabular-nums">{result.accuracy}%</div>
        </div>
      </div>

      {result.newAchievements.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {result.newAchievements.map((id) => (
            <div key={id} className="flex items-center gap-1.5 bg-[#2a1c12] border border-[#e0b05e]/45 px-2.5 py-1 text-[11px] text-[#f5d58e]">
              <Trophy className="h-3.5 w-3.5" />
              <span>{tr.achievements[id].title}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <button type="button" onClick={onNext} className="roman-btn-primary h-11 text-xs font-bold tracking-[0.16em] rounded-sm">
          {result.isFinalLevel ? tr.campaignCompleted : tr.nextLevel}
        </button>
        <div className="grid grid-cols-2 gap-2">
          {result.hasReplay && (
            <button type="button" onClick={onInstantReplay} className="roman-btn-secondary h-9 text-xs font-semibold tracking-[0.1em] rounded-sm flex items-center justify-center gap-1.5">
              <Film className="h-3.5 w-3.5 text-[#e0b05e]" />
              <span>{tr.instantReplay}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onShare}
            className={`roman-btn-secondary h-9 text-xs font-semibold tracking-[0.1em] rounded-sm flex items-center justify-center gap-1.5 ${
              !result.hasReplay ? 'col-span-2' : ''
            }`}
          >
            <Share2 className="h-3.5 w-3.5 text-[#e0b05e]" />
            <span>{tr.shareVictory}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onReplay} className="roman-btn-secondary h-9 text-xs font-semibold tracking-[0.12em] rounded-sm">
            {tr.replay}
          </button>
          <button type="button" onClick={onMainMenu} className="roman-btn-secondary h-9 text-xs font-semibold tracking-[0.12em] rounded-sm">
            {tr.mainMenu}
          </button>
        </div>
      </div>
    </div>
  </div>
);

export const DefeatOverlay: React.FC<{
  tr: Translations;
  result: DefeatResult;
  onRetry: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}> = ({ tr, result, onRetry, onLevelSelect, onMainMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#090504]/86">
    <div className="roman-panel w-full max-w-md p-7 rounded-sm text-center space-y-5 border-[#c9332b]/40">
      <div>
        <div className="font-display text-xs tracking-[0.22em] text-[#b89f82]">
          {tr.levelLabel} {result.levelId} · {result.levelTitle}
        </div>
        <h2 className="font-display text-3xl sm:text-4xl tracking-[0.14em] text-[#df5349] mt-1">
          {tr.defeatTitle}
        </h2>
        <p className="text-xs text-[#cbbca4] mt-1">{tr.defeatSubtitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-left border-y border-[#c9332b]/25 py-4 text-xs">
        <div>
          <div className="text-[#a89a85]">{tr.statDefeatedBy}</div>
          <div className="text-base font-semibold text-[#f5efe6]">{result.defeatedBy}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statDuration}</div>
          <div className="text-base font-semibold text-[#f5efe6] tabular-nums">{formatTime(result.duration)}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statDefeated}</div>
          <div className="text-base font-semibold text-[#f5efe6] tabular-nums">{result.kills}</div>
        </div>
        <div>
          <div className="text-[#a89a85]">{tr.statRating}</div>
          <div className="text-lg font-display font-bold text-[#d9a858] flex items-center gap-1">
            <Award className="h-4 w-4" />
            {result.rating}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={onRetry} className="roman-btn-primary h-11 text-xs font-bold tracking-[0.16em] rounded-sm flex items-center justify-center gap-2">
          <RotateCcw className="h-4 w-4" />
          <span>{tr.tryAgain}</span>
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onLevelSelect} className="roman-btn-secondary h-10 text-xs font-semibold tracking-[0.12em] rounded-sm">
            {tr.menuLevelSelect}
          </button>
          <button type="button" onClick={onMainMenu} className="roman-btn-secondary h-10 text-xs font-semibold tracking-[0.12em] rounded-sm">
            {tr.mainMenu}
          </button>
        </div>
      </div>
    </div>
  </div>
);

export const CinematicOverlay: React.FC<{
  tr: Translations;
  title: string | null;
  speaker: string | null;
  subtitle: string | null;
  progress: number;
  fade: number;
  isEnding: boolean;
  endingCardVisible?: boolean;
  onSkipOrFinish: () => void;
}> = ({ tr, title, speaker, subtitle, progress, fade, isEnding, endingCardVisible = false, onSkipOrFinish }) => (
  <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
    {/* Scene transition / eyelid fade curtain */}
    {fade > 0.01 && (
      <div
        className="fixed inset-0 pointer-events-none -z-10"
        style={{ backgroundColor: `rgba(6, 4, 3, ${Math.min(1, fade)})` }}
      />
    )}

    <div className="flex items-start justify-between">
      {title && !isEnding ? (
        <div className="font-display text-xs sm:text-sm tracking-[0.2em] text-[#e0b05e] bg-[#0e0a07]/75 px-4 py-1.5 border border-[#e0b05e]/28">
          {title}
        </div>
      ) : (
        <div />
      )}
      <button
        type="button"
        onClick={onSkipOrFinish}
        className="pointer-events-auto roman-btn-secondary h-9 px-5 text-xs font-semibold tracking-[0.16em] rounded-sm whitespace-nowrap"
      >
        {isEnding ? tr.mainMenu : tr.skip}
      </button>
    </div>

    {/* Centered Final Ending Card */}
    {isEnding && endingCardVisible && (
      <div className="mx-auto my-auto text-center bg-[#0c0805]/82 border border-[#e0b05e]/45 px-8 sm:px-14 py-8 sm:py-10 rounded-sm shadow-2xl space-y-3">
        <div className="font-display text-3xl sm:text-5xl font-bold tracking-[0.16em] text-[#fdf4e3]">
          {tr.gameTitle}
        </div>
        <div className="font-display text-sm sm:text-base tracking-[0.28em] text-[#e0b05e]">
          {tr.freedomEarned}
        </div>
        <div className="h-px w-32 mx-auto bg-[#e0b05e]/45 my-2" />
        <div className="text-xs sm:text-sm tracking-[0.18em] text-[#d9c8ae]">
          {tr.campaignProgressEnd}
        </div>
        <div className="font-display text-xs tracking-[0.34em] text-[#cbbca4] pt-2">
          {tr.theEnd}
        </div>
      </div>
    )}

    <div className="flex flex-col items-center gap-3">
      {subtitle && !(isEnding && endingCardVisible) && (
        <div className="max-w-2xl text-center bg-[#0e0a07]/85 border border-[#e0b05e]/30 px-6 py-3">
          {speaker && (
            <div className="font-display text-[11px] tracking-[0.18em] text-[#e0b05e] mb-1">
              {speaker}
            </div>
          )}
          <div className="text-base sm:text-lg text-[#fdf4e3] leading-snug">{subtitle}</div>
        </div>
      )}
      {!isEnding && (
        <div className="w-64 h-1 bg-white/15 overflow-hidden">
          <div className="h-full bg-[#e0b05e]" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </div>
  </div>
);
