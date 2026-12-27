import React, { useRef, useState } from 'react';
import type { ControlSettings, WeaponId } from '../game/types';
import type { Translations } from '../game/localization';
import { WEAPON_STATS } from '../game/weapons';
import { Crosshair, RefreshCw, Shield, Swords, Target, Hand, Wind, Zap } from 'lucide-react';

interface TouchControlsProps {
  settings: ControlSettings;
  tr: Translations;
  weapon: WeaponId;
  ammo: number;
  hasPickup: boolean;
  isLocked: boolean;
  closeCombatHint?: string | null;
  onMove: (x: number, y: number) => void;
  onCameraDelta: (dx: number, dy: number) => void;
  onAction: (action: 'attack' | 'heavy' | 'dodge' | 'closeCombat' | 'switch' | 'pickup' | 'lock') => void;
  onBlockHeld: (held: boolean) => void;
  onAimHeld: (held: boolean) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  settings,
  tr,
  weapon,
  ammo,
  hasPickup,
  isLocked,
  closeCombatHint,
  onMove,
  onCameraDelta,
  onAction,
  onBlockHeld,
  onAimHeld,
}) => {
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const joyPointerId = useRef<number | null>(null);
  const camPointerId = useRef<number | null>(null);
  const lastCam = useRef({ x: 0, y: 0 });
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const canAim = (WEAPON_STATS[weapon].ranged || WEAPON_STATS[weapon].throwable) && ammo > 0;
  const scale = settings.buttonScale;
  const opacity = settings.buttonOpacity;

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, -dy / maxR);
  };

  const handleJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleCamDown = (e: React.PointerEvent) => {
    camPointerId.current = e.pointerId;
    lastCam.current = { x: e.clientX, y: e.clientY };
  };

  const handleCamMove = (e: React.PointerEvent) => {
    if (camPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastCam.current.x;
    const dy = e.clientY - lastCam.current.y;
    lastCam.current = { x: e.clientX, y: e.clientY };
    onCameraDelta(dx, dy);
  };

  const handleCamUp = (e: React.PointerEvent) => {
    if (camPointerId.current === e.pointerId) {
      camPointerId.current = null;
    }
  };

  const btnBase =
    'flex flex-col items-center justify-center rounded-full border text-[#f5efe6] font-semibold tracking-wider select-none active:scale-90 transition-transform';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Right half swipe zone for camera orbit */}
      <div
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[38%]"
        onPointerDown={handleCamDown}
        onPointerMove={handleCamMove}
        onPointerUp={handleCamUp}
        onPointerCancel={handleCamUp}
      />

      {/* Left Virtual Movement Joystick */}
      <div
        ref={joyBaseRef}
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        style={{
          opacity,
          transform: `translateY(${settings.joystickOffsetY}px) scale(${scale})`,
          transformOrigin: 'bottom left',
        }}
        className="pointer-events-auto absolute bottom-6 left-6 h-28 w-28 rounded-full border border-[#e0b05e]/45 bg-[#120d0a]/55 touch-none flex items-center justify-center"
      >
        <div className="h-16 w-16 rounded-full border border-[#e0b05e]/20" />
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
          className="absolute h-11 w-11 rounded-full bg-[#e0b05e]/75 border border-[#fff2d6]/70 shadow-md"
        />
      </div>

      {/* Right Action Cluster */}
      <div
        style={{
          opacity,
          transform: `translateY(${settings.actionOffsetY}px) scale(${scale})`,
          transformOrigin: 'bottom right',
        }}
        className="pointer-events-none absolute bottom-5 right-5 grid grid-cols-3 gap-2.5 items-end"
      >
        {/* Row 1: utility buttons */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAction('lock');
          }}
          className={`pointer-events-auto ${btnBase} h-12 w-12 text-[9px] ${
            isLocked ? 'bg-[#b8843f]/80 border-[#f7dfb0]' : 'bg-[#17110d]/75 border-[#e0b05e]/35'
          }`}
        >
          <Target className="h-4 w-4" />
          <span>{tr.btnLock}</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAction('switch');
          }}
          className={`pointer-events-auto ${btnBase} h-12 w-12 text-[9px] bg-[#17110d]/75 border-[#e0b05e]/35`}
        >
          <RefreshCw className="h-4 w-4" />
          <span>{tr.btnSwitch}</span>
        </button>

        {hasPickup ? (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAction('pickup');
            }}
            className={`pointer-events-auto ${btnBase} h-12 w-12 text-[9px] bg-[#b8843f]/85 border-[#ffe3a3]`}
          >
            <Hand className="h-4 w-4" />
            <span>{tr.btnPickup}</span>
          </button>
        ) : canAim ? (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAimHeld(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onAimHeld(false);
            }}
            onPointerCancel={(e) => {
              e.stopPropagation();
              onAimHeld(false);
            }}
            className={`pointer-events-auto ${btnBase} h-12 w-12 text-[9px] bg-[#8f2420]/85 border-[#e0b05e]/60`}
          >
            <Crosshair className="h-4 w-4" />
            <span>{tr.btnAim}</span>
          </button>
        ) : (
          <div className="h-12 w-12" />
        )}

        {/* Row 2: core combat buttons */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAction('dodge');
          }}
          className={`pointer-events-auto ${btnBase} h-14 w-14 text-[10px] bg-[#1c1510]/80 border-[#e0b05e]/45`}
        >
          <Wind className="h-5 w-5" />
          <span>{tr.btnDodge}</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAction('heavy');
          }}
          className={`pointer-events-auto ${btnBase} h-14 w-14 text-[10px] bg-[#6e1c18]/85 border-[#e0b05e]/55`}
        >
          <Swords className="h-5 w-5" />
          <span>{tr.btnHeavy}</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onBlockHeld(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onBlockHeld(false);
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            onBlockHeld(false);
          }}
          className={`pointer-events-auto ${btnBase} h-14 w-14 text-[10px] bg-[#2a221a]/85 border-[#e0b05e]/55`}
        >
          <Shield className="h-5 w-5" />
          <span>{tr.btnBlock}</span>
        </button>

        {/* Primary Attack anchor + Contextual Close-Combat button */}
        <div />
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAction('closeCombat');
          }}
          className={`pointer-events-auto ${btnBase} h-14 w-14 text-[8px] leading-tight ${
            closeCombatHint === tr.eventCounter
              ? 'bg-[#b8843f]/92 border-[#ffe8a6]'
              : 'bg-[#4f2617]/85 border-[#e0b05e]/60'
          }`}
        >
          <Zap className="h-4 w-4 mb-0.5" />
          <span>{closeCombatHint ? closeCombatHint.slice(0, 6) : tr.btnClose}</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAction('attack');
          }}
          className={`pointer-events-auto ${btnBase} h-[68px] w-[68px] text-[11px] bg-[#a62620]/90 border-[#e8bc68]/80 shadow-lg`}
        >
          <Swords className="h-6 w-6" />
          <span>{tr.btnAttack}</span>
        </button>
      </div>
    </div>
  );
};
