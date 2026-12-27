import React from 'react';
import { Award, Camera, Pause, Shield } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import type { Translations } from '../game/localization';
import { WEAPON_STATS } from '../game/weapons';

interface HudOverlayProps {
  hud: HudSnapshot;
  tr: Translations;
  onPause: () => void;
  onPhotoMode: () => void;
  showDesktopHint: boolean;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({ hud, tr, onPause, onPhotoMode, showDesktopHint }) => {
  const hpPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const hasAmmo = WEAPON_STATS[hud.weapon].ranged || WEAPON_STATS[hud.weapon].throwable;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Subtle hit directional vignette */}
      {hud.hitFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 52%, rgba(165, 28, 22, ${hud.hitFlash * 0.55}) 100%)`,
          }}
        />
      )}

      {/* Subtle golden slow-motion / active parry edge glow */}
      {(hud.slowMoActive || hud.isParrying) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: hud.isParrying
              ? 'radial-gradient(circle, transparent 64%, rgba(255, 224, 140, 0.28) 100%)'
              : 'radial-gradient(circle, transparent 58%, rgba(224, 176, 94, 0.22) 100%)',
          }}
        />
      )}

      {/* Subtle amber peripheral warning when a nearby enemy swings */}
      {hud.enemyWarning && hud.hitFlash <= 0.12 && !hud.slowMoActive && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle, transparent 66%, rgba(224, 152, 54, 0.24) 100%)',
          }}
        />
      )}

      {/* Top HUD Bar */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Health, Stamina, Weapon */}
        <div className="w-56 sm:w-72 space-y-2 bg-[#120d0a]/80 border border-[#e0b05e]/28 px-3.5 py-2.5 rounded-sm">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#f5efe6] mb-1">
              <span>SPARTAK</span>
              <span className="tabular-nums text-[#e6d5b8]">
                {hud.health}/{hud.maxHealth}
              </span>
            </div>
            <div className="h-2.5 w-full bg-black/55 overflow-hidden">
              <div
                className="h-full transition-[width] duration-100"
                style={{
                  width: `${hpPct}%`,
                  background: hpPct < 28 ? '#c9332b' : 'linear-gradient(90deg, #8a1d19 0%, #c9382e 100%)',
                }}
              />
            </div>
          </div>

          <div>
            <div className="h-1.5 w-full bg-black/55 overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${stamPct}%`,
                  background: hud.isExhausted
                    ? '#8a6b3d'
                    : 'linear-gradient(90deg, #a87a38 0%, #e6be6c 100%)',
                }}
              />
            </div>
            {hud.isExhausted && (
              <div className="text-[10px] font-semibold tracking-wider text-[#e0b05e] mt-0.5">
                {tr.exhausted}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-[#e6d8c3] pt-0.5">
            <span className="font-medium flex items-center gap-1.5">
              <span className={hud.playerDisarmed ? 'text-[#e07a5f] font-semibold' : ''}>
                {hud.playerDisarmed ? tr.disarmedText : tr.weapons[hud.weapon]}
              </span>
              {hud.hasShield && (
                <Shield className="h-3.5 w-3.5 text-[#e0b05e]" aria-label={tr.shieldEquipped} />
              )}
            </span>
            {hasAmmo && !hud.playerDisarmed && (
              <span className="tabular-nums font-semibold text-[#e0b05e]">
                {hud.ammo}
              </span>
            )}
          </div>
        </div>

        {/* Top-Center: Survivors + Level */}
        <div className="text-center bg-[#120d0a]/80 border border-[#e0b05e]/28 px-4 py-2 rounded-sm">
          <div className="font-display text-xs sm:text-sm tracking-[0.14em] text-[#e0b05e]">
            {tr.gladiatorsAlive}:{' '}
            <span className="tabular-nums text-[#fff6e8] font-bold">
              {hud.aliveCount}/{hud.totalCount}
            </span>
          </div>
          <div className="text-[11px] text-[#cbbca4] mt-0.5">
            {tr.levelLabel} {hud.levelId} · {hud.levelTitle}
          </div>
        </div>

        {/* Top-Right: Photo Mode + Pause Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPhotoMode}
            aria-label={tr.photoMode}
            title={tr.photoMode}
            className="pointer-events-auto flex items-center justify-center h-10 w-10 bg-[#120d0a]/82 border border-[#e0b05e]/35 hover:border-[#e0b05e]/80 text-[#e0b05e] rounded-sm transition-colors shrink-0"
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={tr.pause}
            className="pointer-events-auto flex items-center gap-1.5 h-10 px-3 bg-[#120d0a]/82 border border-[#e0b05e]/35 hover:border-[#e0b05e]/80 text-[#f5efe6] text-xs font-semibold tracking-wider rounded-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Pause className="h-4 w-4 text-[#e0b05e]" />
            <span className="hidden sm:inline">{tr.pause}</span>
          </button>
        </div>
      </div>

      {/* Top-Center Boss Health Bar (Level 13 — TITAN OF ROME) */}
      {hud.bossName && (
        <div className="mx-auto mt-2 w-full max-w-md sm:max-w-lg bg-[#120b09]/88 border border-[#d4a04e]/55 px-4 py-2 rounded-sm shadow-lg">
          <div className="flex items-center justify-between gap-3 mb-1.5">
            <div className="font-display text-xs sm:text-sm tracking-[0.2em] text-[#f5d58e] truncate">
              {hud.bossName}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {(['I', 'II', 'III'] as const).map((label, idx) => {
                const phaseNum = idx + 1;
                const active = hud.bossPhase >= phaseNum;
                return (
                  <span
                    key={label}
                    className={`inline-flex items-center justify-center w-5 h-5 text-[10px] font-display font-bold border rounded-sm ${
                      active
                        ? 'bg-[#8f2420] border-[#e8bc68] text-[#fff4d6]'
                        : 'bg-black/50 border-white/15 text-[#7d7060]'
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
              <span className="ml-1.5 text-[11px] tabular-nums text-[#e6d5b8]">
                {Math.max(0, Math.round(hud.bossHealth))}/{Math.max(1, Math.round(hud.bossMaxHealth))}
              </span>
            </div>
          </div>
          <div className="h-3 w-full bg-black/70 border border-[#e0b05e]/25 overflow-hidden">
            <div
              className="h-full transition-[width] duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, (hud.bossHealth / Math.max(1, hud.bossMaxHealth)) * 100))}%`,
                background: 'linear-gradient(90deg, #6e110e 0%, #c92d24 55%, #e6a948 100%)',
              }}
            />
          </div>
        </div>
      )}

      {/* Center Reticle + Locked Target + Hit Zone Callout + Banner */}
      <div className="flex flex-col items-center justify-center flex-1 relative">
        {hud.isAiming && (
          <div className="relative flex items-center justify-center">
            <div className="h-8 w-8 rounded-full border border-[#e0b05e]/80 flex items-center justify-center">
              <div className="h-1.5 w-1.5 rounded-full bg-[#fff3d6]" />
            </div>
            <div className="absolute top-10 w-16 h-1 bg-black/60 overflow-hidden">
              <div
                className="h-full bg-[#e0b05e]"
                style={{ width: `${Math.round(hud.aimPower * 100)}%` }}
              />
            </div>
          </div>
        )}

        {hud.combatEventText && (
          <div className="mt-2 font-display text-sm tracking-[0.22em] text-[#fff1c9] bg-[#2a180d]/88 border border-[#e8bc68]/65 px-3.5 py-1 shadow-md">
            {hud.combatEventText}
          </div>
        )}

        {hud.hitZoneText && !hud.combatEventText && (
          <div className="mt-2 font-display text-xs tracking-[0.2em] text-[#f5d58e] bg-[#120d0a]/72 border border-[#e0b05e]/35 px-2.5 py-0.5">
            {hud.hitZoneText}
          </div>
        )}

        {hud.lockedTargetName && (
          <div className="mt-4 w-48 bg-[#120d0a]/82 border border-[#e0b05e]/35 px-3 py-1.5 rounded-sm text-center">
            <div className="text-[11px] font-semibold text-[#f5efe6]">{hud.lockedTargetName}</div>
            <div className="h-1.5 w-full bg-black/60 mt-1 overflow-hidden">
              <div
                className="h-full bg-[#c9332b]"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.lockedTargetHealth / Math.max(1, hud.lockedTargetMaxHealth)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {hud.bannerTitle && (
          <div className="mt-6 text-center px-6 py-3 bg-[#0e0a07]/75 border-y border-[#e0b05e]/45">
            <div className="font-display text-xl sm:text-3xl tracking-[0.16em] text-[#f7e5c1]">
              {hud.bannerTitle}
            </div>
            {hud.bannerSubtitle && (
              <div className="text-xs sm:text-sm text-[#d4bfa0] mt-1">
                {hud.bannerSubtitle}
              </div>
            )}
          </div>
        )}

        {hud.nearbyPickupWeapon && (
          <div className="mt-4 text-xs text-[#ffe7b3] bg-[#120d0a]/82 border border-[#e0b05e]/45 px-3 py-1">
            [E] {tr.pickupPrompt}: {tr.weapons[hud.nearbyPickupWeapon]}
          </div>
        )}

        {!hud.nearbyPickupWeapon && hud.nearbyRackWeapon && (
          <div className="mt-4 text-xs text-[#ffe7b3] bg-[#120d0a]/82 border border-[#e0b05e]/45 px-3 py-1">
            [E] {tr.rackPrompt}: {tr.weapons[hud.nearbyRackWeapon]}
          </div>
        )}
      </div>

      {/* Achievement Toast (non-intrusive bottom-right banner) */}
      {hud.achievementToast && (
        <div className="fixed bottom-16 right-5 z-20 flex items-center gap-3 bg-[#140e0a]/92 border border-[#e0b05e]/60 px-4 py-2.5 rounded-sm">
          <Award className="h-5 w-5 text-[#e0b05e] shrink-0" />
          <div className="text-left">
            <div className="font-display text-[10px] tracking-[0.18em] text-[#e0b05e]">
              {tr.achievementUnlocked}
            </div>
            <div className="text-xs font-semibold text-[#fdf4e3]">
              {tr.achievements[hud.achievementToast].title}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Area: Subtitles, Kill feed, Desktop hint */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {hud.killFeedText && (
          <div className="text-xs font-medium text-[#f2e2c7] bg-[#120d0a]/78 border border-[#e0b05e]/25 px-3 py-1">
            {hud.killFeedText}
          </div>
        )}

        {hud.subtitleText && (
          <div className="max-w-xl text-center bg-[#0e0a07]/85 border border-[#e0b05e]/30 px-4 py-2">
            {hud.subtitleSpeaker && (
              <span className="font-display text-[11px] tracking-[0.14em] text-[#e0b05e] mr-2">
                {hud.subtitleSpeaker}:
              </span>
            )}
            <span className="text-sm text-[#f5efe6]">{hud.subtitleText}</span>
          </div>
        )}

        {showDesktopHint && (
          <div className="text-[11px] text-[#d6c7ae]/80 bg-[#0e0a07]/62 px-3 py-1">
            {tr.controlsHint}
          </div>
        )}
      </div>
    </div>
  );
};
