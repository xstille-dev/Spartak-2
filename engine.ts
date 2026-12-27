import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildArena, type ArenaBuild, type WeaponRackSlot } from './arena';
import { SoundEngine, triggerHaptic } from './audio';
import { buildGladiatorRig, setRigWeapon, updateCharacterPose, type AnimActionType, type CharacterRig } from './character';
import { buildIntroWorld, buildEndingWorld, type IntroWorld, type EndingWorld } from './cinematics';
import { getLevelConfig } from './levels';
import { getTranslations } from './localization';
import { createDefaultCustomization } from './save';
import { createContactShadowTexture, createDustTexture, createFootprintTexture } from './textures';
import type {
  AchievementId,
  AIPersonality,
  AIState,
  BattleResult,
  ControlInputState,
  DefeatResult,
  FacialExpression,
  GamePhase,
  GameSettings,
  GameState,
  HitZone,
  HudSnapshot,
  LevelConfig,
  LoadingState,
  PlayerCustomization,
  RenderResolution,
  WeaponId,
} from './types';
import { WEAPON_STATS, buildArrowMesh, buildWeaponMesh } from './weapons';

// Module-level reusable math helpers (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const RESOLUTION_TARGETS: Record<RenderResolution, { w: number; h: number }> = {
  '720p': { w: 1280, h: 720 },
  '1080p': { w: 1920, h: 1080 },
  '1440p': { w: 2560, h: 1440 },
  '2160p': { w: 3840, h: 2160 },
};

const MAX_FOOTPRINTS = 64;
const INPUT_BUFFER_WINDOW = 0.16;
const REPLAY_INTERVAL = 1 / 15;
const REPLAY_MAX_FRAMES = 68; // ~4.5s at 15 Hz

interface ReplayFighterState {
  id: number;
  x: number;
  z: number;
  yaw: number;
  alive: boolean;
  action: AnimActionType;
  actionProgress: number;
  ragdollBlend: number;
  hitDirX: number;
  hitDirZ: number;
  hitZone: HitZone;
}

interface ReplayFrame {
  fighters: ReplayFighterState[];
}

interface SwingTrail {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface GladiatorEntity {
  id: number;
  name: string;
  isPlayer: boolean;
  personality: AIPersonality;
  rig: CharacterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  speed: number;
  attackPower: number;
  defense: number;
  reactionSpeed: number;
  proficiency: number;
  aggression: number;
  courage: number;
  weapon: WeaponId;
  secondaryWeapon: WeaponId | null;
  hasShield: boolean;
  ammo: number;
  alive: boolean;
  ragdollBlend: number;
  fallSeed: number;
  settled: boolean;
  exhausted: boolean;
  exhaustedTimer: number;
  // Combat / animation state
  action: AnimActionType;
  actionTimer: number;
  actionDuration: number;
  attackIsHeavy: boolean;
  attackVariant: number;
  comboCount: number;
  attackHitIds: Set<number>;
  attackDidSwingSound: boolean;
  blocking: boolean;
  wasBlocking: boolean;
  parryWindowTimer: number;
  counterWindowTimer: number;
  clashCooldown: number;
  disarmed: boolean;
  balanceWobble: number;
  aiming: boolean;
  aimCharge: number;
  dodgeDirX: number;
  dodgeDirZ: number;
  hitDirX: number;
  hitDirZ: number;
  hitZone: HitZone;
  invulnTimer: number;
  footstepTimer: number;
  footstepSide: number;
  breathTimer: number;
  animTime: number;
  stridePhase: number;
  prevYaw: number;
  turnVel: number;
  strafeVelX: number;
  wakeProgress: number;
  // AI fields
  aiState: AIState;
  aiTargetId: number | null;
  aiDecisionTimer: number;
  aiAttackCooldown: number;
  aiCloseCooldown: number;
  aiStrafeDir: number;
  aiRetreatTimer: number;
  pendingReaction: 'block' | 'dodge' | 'clash' | 'parry' | 'close' | null;
  pendingReactionTimer: number;
  lastAttackerId: number | null;
  lastAttackedTimer: number;
  kills: number;
  damageTaken: number;
  isBoss: boolean;
  bossPhase: number;
  bossSpecialCooldown: number;
  voicePitch: number;
  blinkTimer: number;
  expressionOverride: FacialExpression | null;
}

interface Projectile {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ownerId: number;
  damage: number;
  knockback: number;
  kind: 'arrow' | 'spear';
  stuck: boolean;
  life: number;
}

interface DroppedWeapon {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotVelX: number;
  rotVelZ: number;
  weapon: WeaponId;
  hasShield: boolean;
  ammo: number;
  settled: boolean;
  shimmerPhase: number;
}

interface ParticleBurst {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface FootprintDecal {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

export interface BattleTelemetryDelta {
  blocks: number;
  dodges: number;
  attacksAttempted: number;
  attacksLanded: number;
  weaponKills: Partial<Record<WeaponId, number>>;
}

export interface EngineCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onLoadingUpdate: (state: LoadingState) => void;
  onVictory: (result: BattleResult, delta: BattleTelemetryDelta) => void;
  onDefeat: (result: DefeatResult, delta: BattleTelemetryDelta) => void;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function phaseToGameState(phase: GamePhase, isFinalVictory = false): GameState {
  switch (phase) {
    case 'menu':
    case 'armory':
    case 'achievements':
    case 'stats':
    case 'settings':
    case 'credits':
      return 'MAIN_MENU';
    case 'level_select':
      return 'LEVEL_SELECT';
    case 'loading':
      return 'LOADING';
    case 'intro':
    case 'ending':
      return 'CINEMATIC';
    case 'playing':
      return 'PLAYING';
    case 'paused':
      return 'PAUSED';
    case 'photo':
      return 'PHOTO_MODE';
    case 'replay':
      return 'REPLAY';
    case 'player_defeated':
      return 'PLAYER_DEFEATED';
    case 'defeat':
      return 'GAME_OVER';
    case 'victory':
      return isFinalVictory ? 'CAMPAIGN_COMPLETED' : 'VICTORY';
  }
}

export class SpartakEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sound: SoundEngine;
  private isSoftwareGl: boolean;
  private shadowTex: THREE.CanvasTexture;
  private dustTex: THREE.CanvasTexture;
  private footprintTex: THREE.CanvasTexture;
  private footprintGeo = new THREE.PlaneGeometry(0.24, 0.42);
  private arena: ArenaBuild | null = null;
  private fighters: GladiatorEntity[] = [];
  private projectiles: Projectile[] = [];
  private droppedWeapons: DroppedWeapon[] = [];
  private particles: ParticleBurst[] = [];
  private footprints: FootprintDecal[] = [];
  private swingTrails: SwingTrail[] = [];
  private footprintCursor = 0;
  private particleGeo = new THREE.SphereGeometry(0.08, 6, 5);
  private sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  private dustPuffMat = new THREE.MeshBasicMaterial({ color: 0xc2a173, transparent: true, opacity: 0.58 });
  private hitMat = new THREE.MeshBasicMaterial({ color: 0xc42f26, transparent: true, opacity: 0.8 });
  private hitMatMild = new THREE.MeshBasicMaterial({ color: 0xe3cfac, transparent: true, opacity: 0.72 });
  private lockRing: THREE.Mesh;

  private phase: GamePhase = 'menu';
  private gameState: GameState = 'INITIALIZING';
  private settings: GameSettings;
  private customization: PlayerCustomization = createDefaultCustomization();
  private highestUnlockedLevel = 1;
  private currentLevel: LevelConfig = getLevelConfig(1);
  private nextEntityId = 1;
  private elapsedTime = 0;
  private battleElapsed = 0;
  private frameId = 0;
  private clock = new THREE.Clock();
  private hudSyncTimer = 0;
  private destroyed = false;
  private loadToken = 0;

  // Frame pacing & dynamic resolution scaling
  private lastRenderMs = 0;
  private fpsAccumTime = 0;
  private fpsAccumFrames = 0;
  private measuredFps = 60;
  private dynResScale = 1.0;
  private dynAdjustTimer = 0;

  // Camera state
  private camYaw = 0;
  private camPitch = 0.28;
  private camPos = new THREE.Vector3(0, 4, 9);
  private camTarget = new THREE.Vector3(0, 1.4, 0);
  private camShake = 0;
  private lockedTargetId: number | null = null;
  private hitStopTimer = 0;
  private hitFlash = 0;

  // Photo mode state
  private photoYaw = 0;
  private photoPitch = 0.25;
  private photoDist = 6.2;

  // Slow motion & Instant replay state
  private slowMoTimer = 0;
  private slowMoScale = 0.34;
  private replayFrames: ReplayFrame[] = [];
  private replayRecordAccum = 0;
  private replayPlayTime = 0;
  private replayDuration = 0;

  // Intro / Ending cinematic state
  private introTimer = 0;
  private introSceneIdx = -1;
  private introLineIdx = -1;
  private introFade = 0;
  private wakeBlur = 0;
  private waterDripTimer = 0;
  private crowdChantTimer = 14;
  private endingTimer = 0;
  private endingLineIdx = -1;
  private awakeningDone = false;
  private bannerTitle: string | null = null;
  private bannerSubtitle: string | null = null;
  private bannerTimer = 0;
  private killFeedText: string | null = null;
  private killFeedTimer = 0;
  private hitZoneText: string | null = null;
  private hitZoneTimer = 0;
  private combatEventText: string | null = null;
  private combatEventTimer = 0;
  private achievementToast: AchievementId | null = null;
  private achievementToastTimer = 0;
  private subtitleText: string | null = null;
  private subtitleSpeaker: string | null = null;
  private introWorld: IntroWorld | null = null;
  private endingWorld: EndingWorld | null = null;
  private endingStage = 0;
  private endingCardVisible = false;
  private endingAnnounced = false;

  // Defeat / Victory lifecycle guards & per-battle telemetry
  private battleEnded = false;
  private victoryTriggered = false;
  private defeatDelayTimer = 0;
  private victoryDelayTimer = 0;
  private defeatFade = 0;
  private lastKilledBy = 'Unknown';
  private finalDuelTriggered = false;
  private defeatOrbitAngle = 0;
  private battleBlocks = 0;
  private battleDodges = 0;
  private battleAttacksAttempted = 0;
  private battleAttacksLanded = 0;
  private battleWeaponKills: Partial<Record<WeaponId, number>> = {};

  // Input buffer for responsive combat feel
  private bufferedAction: 'attack' | 'heavy' | 'dodge' | 'closeCombat' | null = null;
  private bufferedActionTimer = 0;

  // Input state
  private input: ControlInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    attackPressed: false,
    heavyPressed: false,
    closeCombatPressed: false,
    blockHeld: false,
    dodgePressed: false,
    switchPressed: false,
    pickupPressed: false,
    lockPressed: false,
    aimHeld: false,
    aimReleased: false,
    camDeltaX: 0,
    camDeltaY: 0,
  };
  private keys = new Set<string>();
  private mouseDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  constructor(container: HTMLElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = settings;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();
    this.sound.updateSettings(settings.audio);

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // Calibrated exposure to eliminate white blowout while preserving sunlit warmth
    this.renderer.toneMappingExposure = 0.78;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphics.shadowQuality !== 'off';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // Critical fix: default 1.0 RoomEnvironment washed sand/stone completely white
    this.scene.environmentIntensity = 0.24;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(1, h), 0.12, 340);

    this.shadowTex = createContactShadowTexture();
    this.dustTex = createDustTexture();
    this.footprintTex = createFootprintTexture();

    this.applyGraphicsResolution();
    this.setupPostProcessing();

    // Target lock ground ring
    this.lockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0xe0b05e, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this.lockRing.rotation.x = -Math.PI / 2;
    this.lockRing.position.y = 0.05;
    this.lockRing.visible = false;
    this.scene.add(this.lockRing);

    this.bindEvents();
    this.setupMenuShowcase();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.clock.start();
    this.lastRenderMs = performance.now();
    this.tick();
  }

  private getTextureSize(): number {
    if (this.isSoftwareGl) {
      return this.settings.graphics.preset === 'low' ? 256 : 512;
    }
    switch (this.settings.graphics.preset) {
      case 'low':
        return 256;
      case 'medium':
        return 512;
      case 'high':
        return 1024;
      case 'ultra':
        return 2048;
    }
  }

  private applyGraphicsResolution(): void {
    const cssW = Math.max(1, this.container.clientWidth || window.innerWidth);
    const cssH = Math.max(1, this.container.clientHeight || window.innerHeight);

    let targetPixelRatio = 1;
    if (!this.isSoftwareGl) {
      const modeTarget = RESOLUTION_TARGETS[this.settings.graphics.resolutionMode] || RESOLUTION_TARGETS['1080p'];
      const targetFromMode = Math.min(modeTarget.w / cssW, modeTarget.h / cssH);
      const maxHardwareRatio = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 3.0);
      const desiredRatio = THREE.MathUtils.clamp(
        targetFromMode * this.settings.graphics.resolutionScale * this.dynResScale,
        0.55,
        maxHardwareRatio
      );
      // Cap total canvas dimensions to 3840x2160 max
      const maxCapW = 3840 / cssW;
      const maxCapH = 2160 / cssH;
      targetPixelRatio = Math.min(desiredRatio, maxCapW, maxCapH);
    }

    this.renderer.setPixelRatio(targetPixelRatio);
    this.renderer.setSize(cssW, cssH, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    if (this.composer) {
      this.composer.setPixelRatio(targetPixelRatio);
      this.composer.setSize(cssW, cssH);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(Math.max(1, Math.floor(cssW * 0.5)), Math.max(1, Math.floor(cssH * 0.5)));
    }
  }

  private setupPostProcessing(): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
    }
    if (this.isSoftwareGl || !this.settings.graphics.postProcessing) {
      return;
    }
    try {
      const cssW = Math.max(1, this.container.clientWidth || window.innerWidth);
      const cssH = Math.max(1, this.container.clientHeight || window.innerHeight);
      const composer = new EffectComposer(this.renderer);
      composer.setSize(cssW, cssH);
      composer.setPixelRatio(this.renderer.getPixelRatio());
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(cssW * 0.5)), Math.max(1, Math.floor(cssH * 0.5))),
        0.08,
        0.35,
        0.96
      );
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch {
      this.composer = null;
      this.bloomPass = null;
    }
  }

  private transitionPhase(phase: GamePhase, isFinalVictory = false): void {
    this.phase = phase;
    this.gameState = phaseToGameState(phase, isFinalVictory);
    if (phase !== 'playing') {
      this.clearAllInputs();
    }
    this.callbacks.onPhaseChange(phase);
  }

  public getGameState(): GameState {
    return this.gameState;
  }

  private clearAllInputs(): void {
    this.keys.clear();
    this.mouseDragging = false;
    this.bufferedAction = null;
    this.bufferedActionTimer = 0;
    this.input.moveX = 0;
    this.input.moveY = 0;
    this.input.sprint = false;
    this.input.attackPressed = false;
    this.input.heavyPressed = false;
    this.input.closeCombatPressed = false;
    this.input.blockHeld = false;
    this.input.dodgePressed = false;
    this.input.switchPressed = false;
    this.input.pickupPressed = false;
    this.input.lockPressed = false;
    this.input.aimHeld = false;
    this.input.aimReleased = false;
    this.input.camDeltaX = 0;
    this.input.camDeltaY = 0;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleContextRestored = (): void => {
    this.rebuildCurrentArenaOnly();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('contextmenu', this.preventCtx);
  }

  private preventCtx = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.applyGraphicsResolution();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.sound.unlock();
    const code = e.code;
    if (this.phase === 'playing' && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (this.phase !== 'playing') {
      if (code === 'Escape' && this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }
    this.keys.add(code);
    if (code === 'KeyF') this.queueBufferedAction('heavy');
    if (code === 'KeyC' || code === 'KeyR') this.queueBufferedAction('closeCombat');
    if (code === 'Space') this.queueBufferedAction('dodge');
    if (code === 'KeyQ') this.input.switchPressed = true;
    if (code === 'KeyE') this.input.pickupPressed = true;
    if (code === 'Tab') this.input.lockPressed = true;
    if (code === 'Escape' || code === 'KeyP') this.pauseGame();
    if (code === 'KeyJ') this.queueBufferedAction('attack');
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (e.pointerType === 'mouse') {
      if (e.button === 0) {
        const player = this.getPlayer();
        if (player && (WEAPON_STATS[player.weapon].ranged || (player.weapon === 'spear' && e.shiftKey))) {
          this.input.aimHeld = true;
        } else {
          this.queueBufferedAction('attack');
        }
        this.mouseDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else if (e.button === 2) {
        this.input.blockHeld = true;
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.pointerType === 'mouse' && (this.mouseDragging || document.pointerLockElement === this.renderer.domElement)) {
      const dx = document.pointerLockElement ? e.movementX : e.clientX - this.lastMouseX;
      const dy = document.pointerLockElement ? e.movementY : e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.input.camDeltaX += dx;
      this.input.camDeltaY += dy;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) {
        this.mouseDragging = false;
        if (this.input.aimHeld) {
          this.input.aimHeld = false;
          this.input.aimReleased = true;
        }
      } else if (e.button === 2) {
        this.input.blockHeld = false;
      }
    }
  };

  private queueBufferedAction(action: 'attack' | 'heavy' | 'dodge' | 'closeCombat'): void {
    if (action === 'attack') this.input.attackPressed = true;
    if (action === 'heavy') this.input.heavyPressed = true;
    if (action === 'dodge') this.input.dodgePressed = true;
    if (action === 'closeCombat') this.input.closeCombatPressed = true;
    this.bufferedAction = action;
    this.bufferedActionTimer = INPUT_BUFFER_WINDOW;
  }

  // External touch control bridge
  setTouchMove(x: number, y: number): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.input.moveX = x;
    this.input.moveY = y;
    this.input.sprint = Math.hypot(x, y) > 0.88;
  }

  addTouchCameraDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    this.input.camDeltaX += dx;
    this.input.camDeltaY += dy;
  }

  triggerAction(action: 'attack' | 'heavy' | 'dodge' | 'closeCombat' | 'switch' | 'pickup' | 'lock'): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (action === 'attack' || action === 'heavy' || action === 'dodge' || action === 'closeCombat') {
      this.queueBufferedAction(action);
    }
    if (action === 'switch') this.input.switchPressed = true;
    if (action === 'pickup') this.input.pickupPressed = true;
    if (action === 'lock') this.input.lockPressed = true;
  }

  setBlockHeld(held: boolean): void {
    if (this.phase !== 'playing') {
      this.input.blockHeld = false;
      return;
    }
    this.sound.unlock();
    this.input.blockHeld = held;
  }

  setAimHeld(held: boolean): void {
    if (this.phase !== 'playing') {
      this.input.aimHeld = false;
      return;
    }
    this.sound.unlock();
    if (this.input.aimHeld && !held) {
      this.input.aimReleased = true;
    }
    this.input.aimHeld = held;
  }

  unlockAudio(): void {
    this.sound.unlock();
  }

  setHighestUnlocked(levelId: number): void {
    this.highestUnlockedLevel = Math.max(1, Math.min(13, levelId));
  }

  setCustomization(custom: PlayerCustomization): void {
    this.customization = custom;
    if (this.phase === 'menu' || this.phase === 'armory') {
      const hero = this.fighters[0];
      if (hero) {
        this.scene.remove(hero.rig.root);
        const rebuilt = buildGladiatorRig(
          {
            isSpartak: true,
            accentColor: 0x861b17,
            crestStyle: 'plume',
            weapon: hero.weapon,
            hasShield: hero.hasShield,
            outfit: 'gladiator',
            customization: this.customization,
          },
          this.shadowTex
        );
        rebuilt.root.position.set(0, 0, 0);
        this.scene.add(rebuilt.root);
        hero.rig = rebuilt;
      }
    }
  }

  showAchievementToast(id: AchievementId): void {
    this.achievementToast = id;
    this.achievementToastTimer = 3.2;
    this.sound.playCrowdCheer(0.35);
    this.pushHud();
  }

  enterPhotoMode(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    const p = this.getPlayer();
    if (p) {
      this.photoYaw = this.camYaw;
      this.photoPitch = this.camPitch;
      this.photoDist = this.settings.controls.cameraDistance;
    }
    this.transitionPhase('photo');
    this.pushHud();
  }

  exitPhotoMode(): void {
    if (this.phase !== 'photo') return;
    this.transitionPhase('paused');
    this.pushHud();
  }

  orbitPhotoCamera(dx: number, dy: number, distDelta = 0): void {
    if (this.phase !== 'photo') return;
    this.photoYaw -= dx * 0.008;
    this.photoPitch = THREE.MathUtils.clamp(this.photoPitch + dy * 0.006, 0.05, 1.15);
    this.photoDist = THREE.MathUtils.clamp(this.photoDist + distDelta, 2.8, 16.0);
  }

  startInstantReplay(): void {
    if (this.replayFrames.length < 4) return;
    this.replayPlayTime = 0;
    this.replayDuration = Math.max(1.5, this.replayFrames.length * REPLAY_INTERVAL);
    this.transitionPhase('replay');
    this.pushHud();
  }

  exitReplay(): void {
    if (this.phase !== 'replay') return;
    this.transitionPhase('victory', this.currentLevel.id === 13);
    this.pushHud();
  }

  /** Renders a single crisp high-resolution frame up to 3840x2160 and downloads it as a PNG. */
  capture4KScreenshot(): void {
    const prevPr = this.renderer.getPixelRatio();
    const cssW = Math.max(1, this.container.clientWidth || window.innerWidth);
    const cssH = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = cssW / cssH;
    const targetW = aspect >= 1 ? 3840 : Math.round(2160 * aspect);
    const targetH = aspect >= 1 ? Math.round(3840 / aspect) : 2160;
    const pr = Math.min(targetW / cssW, targetH / cssH);

    try {
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(cssW, cssH, false);
      if (this.composer) {
        this.composer.setPixelRatio(pr);
        this.composer.setSize(cssW, cssH);
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      const dataUrl = this.renderer.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `spartak-stickman-${this.renderer.domElement.width}x${this.renderer.domElement.height}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      this.renderer.setPixelRatio(prevPr);
      this.applyGraphicsResolution();
    }
  }

  updateSettings(settings: GameSettings): void {
    const prevG = this.settings.graphics;
    this.settings = settings;
    this.sound.updateSettings(settings.audio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphics.shadowQuality !== 'off';
    if (prevG.resolutionMode !== settings.graphics.resolutionMode || prevG.resolutionScale !== settings.graphics.resolutionScale) {
      this.dynResScale = 1.0;
    }
    this.applyGraphicsResolution();
    if (prevG.postProcessing !== settings.graphics.postProcessing) {
      this.setupPostProcessing();
    }
    if (
      prevG.shadowQuality !== settings.graphics.shadowQuality ||
      prevG.crowdDensity !== settings.graphics.crowdDensity ||
      prevG.particleQuality !== settings.graphics.particleQuality ||
      prevG.preset !== settings.graphics.preset
    ) {
      this.rebuildCurrentArenaOnly();
    }
  }

  private rebuildCurrentArenaOnly(): void {
    if (!this.arena) return;
    const theme = this.phase === 'menu' ? 'colosseum' : this.currentLevel.theme;
    const radius = this.phase === 'menu' ? 28 : this.currentLevel.arenaRadius;
    const pillars = this.phase === 'menu' ? 0 : this.currentLevel.pillarCount;
    this.arena.dispose();
    const shadowEnabled = !this.isSoftwareGl && this.settings.graphics.shadowQuality !== 'off';
    const shadowSize = this.settings.graphics.shadowQuality === 'high' ? 1024 : 512;
    this.arena = buildArena(
      this.scene,
      theme,
      radius,
      pillars,
      this.settings.graphics.crowdDensity,
      this.settings.graphics.particleQuality,
      this.getTextureSize(),
      this.renderer.capabilities.getMaxAnisotropy(),
      shadowEnabled,
      shadowSize
    );
  }

  private clearWorld(): void {
    if (this.arena) {
      this.arena.dispose();
      this.arena = null;
    }
    if (this.introWorld) {
      this.introWorld.dispose();
      this.introWorld = null;
    }
    if (this.endingWorld) {
      this.endingWorld.dispose();
      this.endingWorld = null;
    }
    this.fighters.forEach((f) => this.scene.remove(f.rig.root));
    this.fighters = [];
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.droppedWeapons.forEach((d) => this.scene.remove(d.mesh));
    this.droppedWeapons = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.swingTrails.forEach((t) => {
      this.scene.remove(t.mesh);
      t.mat.dispose();
    });
    this.swingTrails = [];
    this.footprints.forEach((fp) => {
      this.scene.remove(fp.mesh);
      fp.mat.dispose();
    });
    this.footprints = [];
    this.footprintCursor = 0;
    this.lockRing.visible = false;
    this.lockedTargetId = null;
  }

  setupMenuShowcase(): void {
    this.loadToken++;
    this.clearWorld();
    this.sound.restoreVolumes();
    this.sound.stopSpeech();
    this.battleEnded = false;
    this.victoryTriggered = false;
    this.defeatDelayTimer = 0;
    this.victoryDelayTimer = 0;
    this.defeatFade = 0;
    this.hitFlash = 0;
    this.bannerTitle = null;
    this.bannerSubtitle = null;
    this.subtitleText = null;
    this.subtitleSpeaker = null;
    this.killFeedText = null;
    this.sound.setMood('menu');

    const shadowEnabled = !this.isSoftwareGl && this.settings.graphics.shadowQuality !== 'off';
    const shadowSize = this.settings.graphics.shadowQuality === 'high' ? 1024 : 512;
    this.arena = buildArena(
      this.scene,
      'colosseum',
      28,
      0,
      this.settings.graphics.crowdDensity,
      this.settings.graphics.particleQuality,
      this.getTextureSize(),
      this.renderer.capabilities.getMaxAnisotropy(),
      shadowEnabled,
      shadowSize
    );
    const heroRig = buildGladiatorRig(
      {
        isSpartak: true,
        accentColor: 0x861b17,
        crestStyle: 'plume',
        weapon: 'gladius',
        hasShield: true,
        outfit: 'gladiator',
        customization: this.customization,
      },
      this.shadowTex
    );
    heroRig.root.position.set(0, 0, 0);
    this.scene.add(heroRig.root);
    this.fighters.push(this.createEntityFromRig(heroRig, 'Spartak', true, 'gladius', 'spear', true, 120, 100, 6.2, 1, 0.12, 1, 1, 1, 1, 'strategic'));
    this.introFade = 0;
    this.wakeBlur = 0;
    this.endingCardVisible = false;
    this.transitionPhase('menu');
    this.pushHud();
  }

  startNewGameWithIntro(): void {
    this.loadToken++;
    this.sound.unlock();
    this.sound.restoreVolumes();
    this.clearWorld();
    this.currentLevel = getLevelConfig(1);
    this.introTimer = 0;
    this.introSceneIdx = -1;
    this.introLineIdx = -1;
    this.introFade = 0.85;
    this.wakeBlur = 0;
    this.waterDripTimer = 0.8;
    this.awakeningDone = false;
    this.defeatFade = 0;
    this.subtitleText = null;
    this.subtitleSpeaker = null;
    this.sound.setMood('intro');
    this.introWorld = buildIntroWorld(this.scene, this.shadowTex);
    this.transitionPhase('intro');
    this.pushHud();
  }

  skipIntro(): void {
    if (this.phase !== 'intro') return;
    this.sound.stopSpeech();
    void this.startLevel(1, true);
  }

  async startLevel(levelId: number, showWakeCinematic = false): Promise<void> {
    // Strict campaign progression guard: never launch locked levels
    if (levelId > this.highestUnlockedLevel) {
      return;
    }
    const token = ++this.loadToken;
    this.sound.unlock();
    this.sound.restoreVolumes();
    this.sound.stopSpeech();

    const lvl = getLevelConfig(levelId);
    this.currentLevel = lvl;
    const tr = getTranslations(this.settings.language);
    const lvlTitle = tr.levels[lvl.id].title;
    const tip = tr.loadingTips[Math.floor(Math.random() * tr.loadingTips.length)] || '';

    this.transitionPhase('loading');
    this.callbacks.onLoadingUpdate({
      levelId: lvl.id,
      levelTitle: lvlTitle,
      progress: 0.12,
      stage: 'Preparing the arena...',
      tip,
    });
    await nextFrame();
    if (this.destroyed || token !== this.loadToken) return;

    this.clearWorld();
    this.battleElapsed = 0;
    this.battleEnded = false;
    this.victoryTriggered = false;
    this.defeatDelayTimer = 0;
    this.victoryDelayTimer = 0;
    this.defeatFade = 0;
    this.lastKilledBy = 'Unknown';
    this.finalDuelTriggered = false;
    this.hitFlash = 0;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.camShake = 0;
    this.introFade = showWakeCinematic ? 0.95 : 0;
    this.wakeBlur = showWakeCinematic ? 1.0 : 0;
    this.hitZoneText = null;
    this.hitZoneTimer = 0;
    this.combatEventText = null;
    this.combatEventTimer = 0;
    this.crowdChantTimer = 12 + Math.random() * 6;
    this.battleBlocks = 0;
    this.battleDodges = 0;
    this.battleAttacksAttempted = 0;
    this.battleAttacksLanded = 0;
    this.battleWeaponKills = {};
    this.replayFrames = [];
    this.replayRecordAccum = 0;
    this.subtitleText = null;
    this.subtitleSpeaker = null;
    this.killFeedText = null;
    this.killFeedTimer = 0;
    this.awakeningDone = !showWakeCinematic;

    this.callbacks.onLoadingUpdate({
      levelId: lvl.id,
      levelTitle: lvlTitle,
      progress: 0.38,
      stage: `Building ${tr.arenas[lvl.theme]}...`,
      tip,
    });
    await nextFrame();
    if (this.destroyed || token !== this.loadToken) return;

    const shadowEnabled = !this.isSoftwareGl && this.settings.graphics.shadowQuality !== 'off';
    const shadowSize = this.settings.graphics.shadowQuality === 'high' ? 1024 : 512;
    this.arena = buildArena(
      this.scene,
      lvl.theme,
      lvl.arenaRadius,
      lvl.pillarCount,
      this.settings.graphics.crowdDensity,
      this.settings.graphics.particleQuality,
      this.getTextureSize(),
      this.renderer.capabilities.getMaxAnisotropy(),
      shadowEnabled,
      shadowSize
    );

    this.callbacks.onLoadingUpdate({
      levelId: lvl.id,
      levelTitle: lvlTitle,
      progress: 0.68,
      stage: 'Spawning gladiators and weapons...',
      tip,
    });
    await nextFrame();
    if (this.destroyed || token !== this.loadToken) return;

    const r = lvl.arenaRadius;
    const total = lvl.totalGladiators;

    // Spawn Spartak
    const playerSpawnAngle = 0;
    const pDist = r * 0.62;
    const px = Math.sin(playerSpawnAngle) * pDist;
    const pz = Math.cos(playerSpawnAngle) * pDist;
    const pRig = buildGladiatorRig(
      {
        isSpartak: true,
        accentColor: 0x861b17,
        crestStyle: 'plume',
        weapon: lvl.playerWeapon,
        hasShield: lvl.playerHasShield,
        outfit: 'gladiator',
        customization: this.customization,
      },
      this.shadowTex
    );
    pRig.root.position.set(px, 0, pz);
    this.scene.add(pRig.root);
    const player = this.createEntityFromRig(
      pRig,
      'Spartak',
      true,
      lvl.playerWeapon,
      lvl.playerSecondaryWeapon,
      lvl.playerHasShield,
      125,
      115,
      6.45,
      1.05,
      0.12,
      1.0,
      1.0,
      1.0,
      1.0,
      'strategic'
    );
    player.ammo = lvl.playerAmmo;
    player.x = px;
    player.z = pz;
    player.yaw = Math.atan2(-px, -pz);
    pRig.root.rotation.y = player.yaw;
    if (showWakeCinematic) {
      player.action = 'wake';
      player.actionTimer = 0;
      player.actionDuration = 2.6;
      player.wakeProgress = 0;
    }
    this.fighters.push(player);

    // Spawn NPC Gladiators evenly around the arena ring
    lvl.enemies.forEach((spec, idx) => {
      const a = ((idx + 1) / total) * Math.PI * 2;
      const dist = r * (0.58 + (idx % 2) * 0.14);
      const ex = Math.sin(a) * dist;
      const ez = Math.cos(a) * dist;
      const rig = buildGladiatorRig(
        {
          isSpartak: false,
          accentColor: spec.accentColor,
          crestStyle: spec.crestStyle,
          weapon: spec.weapon,
          hasShield: spec.hasShield,
          scale: spec.scale,
          buildScale: spec.buildScale,
          isBoss: spec.isBoss,
          skinTone: spec.skinTone,
          hairStyle: spec.hairStyle,
          hairColor: spec.hairColor,
          beardStyle: spec.beardStyle,
          armorTier: spec.armorTier,
        },
        this.shadowTex
      );
      rig.root.position.set(ex, 0, ez);
      this.scene.add(rig.root);
      const npc = this.createEntityFromRig(
        rig,
        spec.name,
        false,
        spec.weapon,
        null,
        spec.hasShield,
        spec.health,
        spec.stamina,
        spec.speed,
        spec.attackPower,
        spec.defense,
        spec.reactionSpeed,
        spec.proficiency,
        spec.aggression,
        spec.courage,
        spec.personality
      );
      npc.ammo = WEAPON_STATS[spec.weapon].ammoStart;
      npc.x = ex;
      npc.z = ez;
      npc.yaw = Math.atan2(-ex, -ez);
      npc.aiDecisionTimer = 0.2 + Math.random() * 0.8;
      npc.isBoss = Boolean(spec.isBoss);
      npc.bossPhase = 1;
      npc.bossSpecialCooldown = 4.5;
      npc.voicePitch = spec.voicePitch ?? 1.0;
      rig.root.rotation.y = npc.yaw;
      this.fighters.push(npc);
    });

    // Spawn extra arena weapons on the sand
    lvl.extraGroundWeapons.forEach((ew, idx) => {
      const a = (idx / Math.max(1, lvl.extraGroundWeapons.length)) * Math.PI * 2 + 0.6;
      const dist = r * 0.26;
      this.spawnDroppedWeapon(Math.sin(a) * dist, 0.35, Math.cos(a) * dist, ew.weapon, Boolean(ew.hasShield), WEAPON_STATS[ew.weapon].ammoStart);
    });

    this.camYaw = player.yaw;
    this.camPitch = 0.24;
    this.camPos.set(
      player.x - Math.sin(this.camYaw) * this.settings.controls.cameraDistance,
      3.5,
      player.z - Math.cos(this.camYaw) * this.settings.controls.cameraDistance
    );
    this.camTarget.set(player.x, 1.5, player.z);

    this.callbacks.onLoadingUpdate({
      levelId: lvl.id,
      levelTitle: lvlTitle,
      progress: 0.9,
      stage: 'Compiling shaders...',
      tip,
    });
    await nextFrame();
    if (this.destroyed || token !== this.loadToken) return;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.callbacks.onLoadingUpdate({
      levelId: lvl.id,
      levelTitle: lvlTitle,
      progress: 1.0,
      stage: 'Entering arena...',
      tip,
    });

    this.bannerTitle = `${tr.levelLabel} ${lvl.id} — ${lvlTitle.toUpperCase()}`;
    this.bannerSubtitle = `${total} ${tr.gladiatorsAlive} · ${tr.arenas[lvl.theme]}`;
    this.bannerTimer = 3.2;

    if (showWakeCinematic) {
      this.subtitleSpeaker = tr.announcerName;
      this.subtitleText = tr.announcerLine;
      this.sound.speak(tr.announcerLine, this.settings.language);
    }

    this.sound.setMood('combat');
    this.sound.playCrowdCheer(0.65);
    this.clock.getDelta();
    this.transitionPhase('playing');
    this.pushHud();
  }

  startFinalEnding(): void {
    this.loadToken++;
    this.sound.unlock();
    this.sound.restoreVolumes();
    this.clearWorld();
    this.endingTimer = 0;
    this.endingLineIdx = -1;
    this.endingStage = 0;
    this.endingCardVisible = false;
    this.endingAnnounced = false;
    this.introFade = 0;
    this.defeatFade = 0;
    this.subtitleText = null;
    this.subtitleSpeaker = null;
    this.sound.playSilenceDuck(1.4);
    const shadowEnabled = !this.isSoftwareGl && this.settings.graphics.shadowQuality !== 'off';
    const shadowSize = this.settings.graphics.shadowQuality === 'high' ? 1024 : 512;
    this.arena = buildArena(
      this.scene,
      'colosseum',
      34,
      0,
      this.settings.graphics.crowdDensity,
      this.settings.graphics.particleQuality,
      this.getTextureSize(),
      this.renderer.capabilities.getMaxAnisotropy(),
      shadowEnabled,
      shadowSize
    );
    const heroRig = buildGladiatorRig(
      {
        isSpartak: true,
        accentColor: 0x861b17,
        crestStyle: 'plume',
        weapon: 'gladius',
        hasShield: false,
        outfit: 'gladiator',
        customization: this.customization,
      },
      this.shadowTex
    );
    heroRig.root.position.set(0, 0, -4);
    heroRig.root.rotation.y = Math.PI;
    this.scene.add(heroRig.root);
    const hero = this.createEntityFromRig(heroRig, 'Spartak', true, 'gladius', null, false, 120, 100, 3.2, 1, 0, 1, 1, 1, 1, 'strategic');
    hero.yaw = Math.PI;
    hero.z = -4;
    this.fighters.push(hero);
    this.transitionPhase('ending');
    this.pushHud();
  }

  pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.clearAllInputs();
    this.sound.suspend();
    this.transitionPhase('paused');
  }

  resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.clock.getDelta();
    this.sound.resume();
    this.transitionPhase('playing');
  }

  suspendAudio(): void {
    this.clearAllInputs();
    this.sound.suspend();
  }

  resumeAudio(): void {
    if (this.phase !== 'paused') {
      this.sound.resume();
    }
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  setMenuOverlayPhase(phase: GamePhase): void {
    this.transitionPhase(phase);
  }

  private createEntityFromRig(
    rig: CharacterRig,
    name: string,
    isPlayer: boolean,
    weapon: WeaponId,
    secondaryWeapon: WeaponId | null,
    hasShield: boolean,
    health: number,
    stamina: number,
    speed: number,
    attackPower: number,
    defense: number,
    reactionSpeed: number,
    proficiency: number,
    aggression: number,
    courage: number,
    personality: AIPersonality
  ): GladiatorEntity {
    return {
      id: this.nextEntityId++,
      name,
      isPlayer,
      personality,
      rig,
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      yaw: 0,
      health,
      maxHealth: health,
      stamina,
      maxStamina: stamina,
      speed,
      attackPower,
      defense,
      reactionSpeed,
      proficiency,
      aggression,
      courage,
      weapon,
      secondaryWeapon,
      hasShield,
      ammo: WEAPON_STATS[weapon].ammoStart,
      alive: true,
      ragdollBlend: 0,
      fallSeed: Math.random() * 1.4,
      settled: false,
      exhausted: false,
      exhaustedTimer: 0,
      action: 'none',
      actionTimer: 0,
      actionDuration: 0.4,
      attackIsHeavy: false,
      attackVariant: 0,
      comboCount: 0,
      attackHitIds: new Set(),
      attackDidSwingSound: false,
      blocking: false,
      wasBlocking: false,
      parryWindowTimer: 0,
      counterWindowTimer: 0,
      clashCooldown: 0,
      disarmed: false,
      balanceWobble: 0,
      aiming: false,
      aimCharge: 0,
      dodgeDirX: 0,
      dodgeDirZ: 1,
      hitDirX: 0,
      hitDirZ: 1,
      hitZone: 'torso',
      invulnTimer: 0,
      footstepTimer: 0,
      footstepSide: 1,
      breathTimer: 0,
      animTime: Math.random() * 10,
      stridePhase: 0,
      prevYaw: 0,
      turnVel: 0,
      strafeVelX: 0,
      wakeProgress: 1,
      aiState: 'search',
      aiTargetId: null,
      aiDecisionTimer: 0,
      aiAttackCooldown: 0.4,
      aiCloseCooldown: 1.2 + Math.random() * 1.4,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiRetreatTimer: 0,
      pendingReaction: null,
      pendingReactionTimer: 0,
      lastAttackerId: null,
      lastAttackedTimer: 0,
      kills: 0,
      damageTaken: 0,
      isBoss: false,
      bossPhase: 1,
      bossSpecialCooldown: 5,
      voicePitch: 1.0,
      blinkTimer: 1.5 + Math.random() * 3.5,
      expressionOverride: null,
    };
  }

  private getPlayer(): GladiatorEntity | undefined {
    return this.fighters.find((f) => f.isPlayer);
  }

  private computePan(x: number, z: number): number {
    this.camera.getWorldDirection(_camForward);
    _camRight.crossVectors(_camForward, this.camera.up).normalize();
    _v1.set(x - this.camera.position.x, 0, z - this.camera.position.z);
    const len = _v1.length();
    if (len < 0.01) return 0;
    return THREE.MathUtils.clamp(_v1.dot(_camRight) / Math.max(4, len), -0.95, 0.95);
  }

  private tick = (): void => {
    if (this.destroyed) return;

    const nowMs = performance.now();
    const minFrameMs = this.isSoftwareGl ? 0 : 1000 / Math.max(30, this.settings.graphics.targetFps) - 1.5;
    if (!this.isSoftwareGl && minFrameMs > 0 && nowMs - this.lastRenderMs < minFrameMs) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    this.lastRenderMs = nowMs;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsedTime += dt;

    // Measure rolling FPS for honest display & optional dynamic resolution scaling
    this.fpsAccumTime += rawDt;
    this.fpsAccumFrames++;
    if (this.fpsAccumTime >= 0.65) {
      this.measuredFps = Math.max(1, Math.round(this.fpsAccumFrames / this.fpsAccumTime));
      this.fpsAccumTime = 0;
      this.fpsAccumFrames = 0;
    }

    if (
      !this.isSoftwareGl &&
      this.settings.graphics.dynamicResolution &&
      this.phase === 'playing'
    ) {
      this.dynAdjustTimer += dt;
      if (this.dynAdjustTimer >= 1.5) {
        this.dynAdjustTimer = 0;
        const target = this.settings.graphics.targetFps;
        if (this.measuredFps < target * 0.82 && this.dynResScale > 0.68) {
          this.dynResScale = Math.max(0.68, this.dynResScale - 0.06);
          this.applyGraphicsResolution();
        } else if (this.measuredFps >= target * 0.96 && this.dynResScale < 1.0) {
          this.dynResScale = Math.min(1.0, this.dynResScale + 0.04);
          this.applyGraphicsResolution();
        }
      }
    }

    if (
      this.phase === 'menu' ||
      this.phase === 'level_select' ||
      this.phase === 'armory' ||
      this.phase === 'achievements' ||
      this.phase === 'stats' ||
      this.phase === 'settings' ||
      this.phase === 'credits'
    ) {
      this.updateMenuShowcase(dt);
    } else if (this.phase === 'intro') {
      this.updateIntro(dt);
    } else if (this.phase === 'ending') {
      this.updateEnding(dt);
    } else if (this.phase === 'photo') {
      this.updatePhotoCamera();
    } else if (this.phase === 'replay') {
      this.updateInstantReplay(dt);
    } else if (this.phase === 'playing' || this.phase === 'player_defeated') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
      } else {
        let simDt = dt;
        if (this.slowMoTimer > 0) {
          this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
          simDt = dt * this.slowMoScale;
        }
        this.updateGameplay(simDt);
      }
    }

    this.updateArenaAmbient(dt);
    if (this.composer && !this.isSoftwareGl && this.settings.graphics.postProcessing) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateMenuShowcase(dt: number): void {
    const hero = this.fighters[0];
    if (hero) {
      hero.animTime += dt;
      updateCharacterPose(hero.rig, {
        time: hero.animTime,
        speedNorm: 0,
        strafeX: 0,
        blocking: false,
        aiming: false,
        exhausted: false,
        weapon: 'gladius',
        hasShield: true,
        action: 'none',
        actionProgress: 0,
        hitDirX: 0,
        hitDirZ: 1,
        ragdollBlend: 0,
        fallSeed: 0,
        wakeProgress: 1,
        dt,
      });
    }
    const ang = this.elapsedTime * 0.16;
    this.camera.position.set(Math.sin(ang) * 7.2, 2.55 + Math.sin(ang * 1.4) * 0.35, Math.cos(ang) * 7.2);
    this.camera.lookAt(0, 1.35, 0);
  }

  private updatePhotoCamera(): void {
    const p = this.getPlayer();
    const cx = p ? p.x : 0;
    const cz = p ? p.z : 0;
    const h = Math.sin(this.photoPitch) * this.photoDist + 1.3;
    const horiz = Math.cos(this.photoPitch) * this.photoDist;
    this.camera.position.set(cx - Math.sin(this.photoYaw) * horiz, Math.max(0.8, h), cz - Math.cos(this.photoYaw) * horiz);
    this.camera.lookAt(cx, 1.35, cz);
  }

  private updateInstantReplay(dt: number): void {
    if (this.replayFrames.length === 0) return;
    this.replayPlayTime += dt * 0.72; // cinematic slow pace
    if (this.replayPlayTime >= this.replayDuration) {
      this.replayPlayTime = 0;
    }
    const fIdx = Math.min(this.replayFrames.length - 1, Math.floor((this.replayPlayTime / Math.max(0.01, this.replayDuration)) * this.replayFrames.length));
    const snap = this.replayFrames[fIdx];
    for (const st of snap.fighters) {
      const f = this.fighters.find((x) => x.id === st.id);
      if (!f) continue;
      f.rig.root.position.set(st.x, 0, st.z);
      f.rig.root.rotation.y = st.yaw;
      f.rig.hpBarGroup.visible = false;
      updateCharacterPose(f.rig, {
        time: this.elapsedTime,
        speedNorm: st.alive && st.action === 'none' ? 0.55 : 0,
        strafeX: 0,
        blocking: false,
        aiming: false,
        exhausted: false,
        weapon: f.weapon,
        hasShield: f.hasShield,
        action: st.action,
        actionProgress: st.actionProgress,
        hitDirX: st.hitDirX,
        hitDirZ: st.hitDirZ,
        hitZone: st.hitZone,
        ragdollBlend: st.ragdollBlend,
        fallSeed: f.fallSeed,
        wakeProgress: 1,
        dt,
      });
    }
    const p = this.getPlayer();
    const tx = p ? p.x : 0;
    const tz = p ? p.z : 0;
    const orb = this.replayPlayTime * 0.55;
    this.camera.position.set(tx + Math.sin(orb) * 6.5, 2.5 + Math.sin(orb * 0.8) * 0.8, tz + Math.cos(orb) * 6.5);
    this.camera.lookAt(tx, 1.35, tz);
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }
  }

  private updateIntro(dt: number): void {
    this.introTimer += dt;
    const tr = getTranslations(this.settings.language);
    const totalDur = 21.5;
    const lineStep = 2.1;
    const lineIdx = Math.min(tr.introLines.length - 1, Math.floor(this.introTimer / lineStep));
    if (lineIdx !== this.introLineIdx) {
      this.introLineIdx = lineIdx;
      this.subtitleSpeaker = tr.spartakName;
      this.subtitleText = tr.introLines[lineIdx];
      this.sound.speak(this.subtitleText, this.settings.language);
    }

    const sceneIdx =
      this.introTimer < 5.2
        ? 0 // Scene I — Sunrise Thracian Village
        : this.introTimer < 10.2
        ? 1 // Scene II — Arrival of Rome
        : this.introTimer < 15.2
        ? 2 // Scene III — Slavery Quarry Camp
        : this.introTimer < 20.0
        ? 3 // Scene IV — Underground Prison
        : 4; // Fade to black -> Scene V Awakening in Colosseum

    if (sceneIdx !== this.introSceneIdx) {
      this.introSceneIdx = sceneIdx;
      this.bannerTitle = tr.sceneLabels[sceneIdx] || null;
      this.bannerSubtitle = null;
      if (sceneIdx === 1 || sceneIdx === 2 || sceneIdx === 3) {
        this.sound.playChainClink();
      }
    }

    // Smooth black eyelid / scene crossfade transitions
    const boundaries = [0, 5.2, 10.2, 15.2, 20.0];
    let fade = 0;
    for (const b of boundaries) {
      const dist = Math.abs(this.introTimer - b);
      if (dist < 0.55) fade = Math.max(fade, 1 - dist / 0.55);
    }
    if (sceneIdx === 4) fade = Math.min(1, 0.3 + (this.introTimer - 20.0) * 0.65);
    this.introFade = fade;

    // Subtle prison water drip SFX in Scene IV
    if (sceneIdx === 3) {
      this.waterDripTimer -= dt;
      if (this.waterDripTimer <= 0) {
        this.waterDripTimer = 1.1 + Math.random() * 0.9;
        this.sound.playWaterDrip();
      }
    }

    if (this.introWorld) {
      this.introWorld.update(this.introTimer, dt, sceneIdx);
    }

    if (sceneIdx === 0) {
      // Scene I — warm golden dawn village sweep
      this.scene.background = new THREE.Color(0x6d7f91);
      this.scene.fog = new THREE.FogExp2(0x7c7262, 0.011);
      const t = this.introTimer * 0.14;
      this.camera.position.set(Math.sin(t) * 14.5, 4.6, 11.5 - Math.cos(t) * 3.0);
      this.camera.lookAt(0, 1.5, -2.5);
    } else if (sceneIdx === 1) {
      // Scene II — ominous Roman legion arrival
      this.scene.background = new THREE.Color(0x52362a);
      this.scene.fog = new THREE.FogExp2(0x52362a, 0.015);
      const p = (this.introTimer - 5.2) / 5.0;
      this.camera.position.set(THREE.MathUtils.lerp(4.5, -2.5, p), 2.8, THREE.MathUtils.lerp(8.5, 11.2, p));
      this.camera.lookAt(-6.5, 1.4, 4.0);
    } else if (sceneIdx === 2) {
      // Scene III — dusty ochre quarry camp
      this.scene.background = new THREE.Color(0x5b4a38);
      this.scene.fog = new THREE.FogExp2(0x5b4a38, 0.018);
      const p = (this.introTimer - 10.2) / 5.0;
      this.camera.position.set(120 + Math.sin(p * 1.1) * 9.5, 3.2, 10.2 - p * 2.2);
      this.camera.lookAt(120, 1.4, 0);
    } else if (sceneIdx >= 3) {
      // Scene IV — dark vaulted prison cell
      this.scene.background = new THREE.Color(0x0b0807);
      this.scene.fog = new THREE.FogExp2(0x0b0807, 0.055);
      const p = Math.min(1, (this.introTimer - 15.2) / 4.8);
      this.camera.position.set(240 + Math.sin(p * 0.9) * 1.6, 2.05, -5.6 + p * 1.8);
      this.camera.lookAt(240, 1.25, 1.8);
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }

    if (this.introTimer >= totalDur) {
      void this.startLevel(1, true);
    }
  }

  private updateEnding(dt: number): void {
    this.endingTimer += dt;
    const tr = getTranslations(this.settings.language);

    // Stage 0 (0..11s): Post-boss silence -> exhausted close-up -> crowd chants -> announcer -> gates open -> walk out
    if (this.endingStage === 0) {
      if (this.endingTimer >= 1.5 && !this.endingAnnounced) {
        this.endingAnnounced = true;
        this.sound.setMood('ending');
        this.sound.playCrowdCheer(1.0);
        this.sound.playCrowdApplause();
        this.sound.playCrowdWhistle();
        this.sound.playCrowdChant();
        this.subtitleSpeaker = tr.announcerName;
        this.subtitleText = tr.championLine;
        this.sound.speak(tr.championLine, this.settings.language);
      }
      if (this.endingTimer >= 5.2 && this.endingLineIdx < 0) {
        this.endingLineIdx = 0;
        this.subtitleSpeaker = tr.spartakName;
        this.subtitleText = tr.endingLines[4];
        this.sound.speak(tr.endingLines[4], this.settings.language);
      }
      if (this.endingTimer >= 8.0 && this.endingLineIdx < 1) {
        this.endingLineIdx = 1;
        this.subtitleSpeaker = tr.spartakName;
        this.subtitleText = tr.endingLines[5];
      }

      if (this.arena) {
        this.arena.crowdExcitement = this.endingTimer < 1.5 ? 0.08 : 1.0;
        const gateT = Math.max(0, Math.min(1, (this.endingTimer - 3.0) / 4.8));
        this.arena.mainGateLeft.position.x = -1.18 - gateT * 2.6;
        this.arena.mainGateRight.position.x = 1.18 + gateT * 2.6;
      }

      const hero = this.fighters[0];
      if (hero) {
        hero.animTime += dt;
        const walking = this.endingTimer > 5.0;
        if (walking) {
          hero.z -= dt * 2.8;
          hero.rig.root.position.set(0, 0, Math.max(-33, hero.z));
        }
        updateCharacterPose(hero.rig, {
          time: hero.animTime,
          speedNorm: walking ? 0.52 : 0,
          strafeX: 0,
          stridePhase: hero.animTime * (walking ? 6.4 : 0),
          blocking: false,
          aiming: false,
          exhausted: !walking,
          weapon: 'gladius',
          hasShield: false,
          action: 'none',
          actionProgress: 0,
          hitDirX: 0,
          hitDirZ: 1,
          ragdollBlend: 0,
          fallSeed: 0,
          wakeProgress: 1,
          expression: walking ? 'determined' : 'exhausted',
          blinkWeight: Math.sin(this.endingTimer * 1.4) > 0.97 ? 1 : 0,
          dt,
        });
        if (this.endingTimer < 3.6) {
          // Close-up of Spartak's face breathing heavily then cheering crowd behind
          const closeT = Math.min(1, this.endingTimer / 3.2);
          this.camera.position.set(Math.sin(closeT * 1.1) * 1.8, 1.72, hero.z - 2.35 - closeT * 1.2);
          this.camera.lookAt(0, 1.62, hero.z);
        } else {
          this.camera.position.set(Math.sin(this.endingTimer * 0.16) * 4.8, 2.3, hero.z + 8.0);
          this.camera.lookAt(0, 1.6, hero.z - 8);
        }
      }

      // Smooth fade into Return Home world at 10.2s..11.2s
      this.introFade = this.endingTimer > 10.0 ? Math.min(1, (this.endingTimer - 10.0) / 1.0) : 0;
      if (this.endingTimer >= 11.2) {
        this.endingStage = 1;
        this.endingTimer = 0;
        this.clearWorld();
        this.scene.background = new THREE.Color(0xc47e45);
        this.scene.fog = new THREE.FogExp2(0xc47e45, 0.0085);
        this.endingWorld = buildEndingWorld(this.scene, this.shadowTex);
        this.subtitleSpeaker = tr.spartakName;
        this.subtitleText = tr.returnHomeNarration;
        this.sound.speak(tr.returnHomeNarration, this.settings.language);
      }
    } else {
      // Stage 1: Return Home golden sunset journey
      this.introFade = this.endingTimer < 1.0 ? 1 - this.endingTimer : 0;
      const walkProg = Math.min(1, this.endingTimer / 14.0);
      if (this.endingWorld) {
        this.endingWorld.update(this.endingTimer, dt, walkProg);
        const sp = this.endingWorld.spartak.root.position;
        const shot = this.endingTimer / 14.0;
        this.camera.position.set(
          sp.x + Math.sin(shot * Math.PI * 1.2) * 5.2,
          2.6 + shot * 3.4,
          sp.z + 7.5 + shot * 3.2
        );
        this.camera.lookAt(sp.x, 1.5, sp.z - 12);
      }
      if (this.endingTimer >= 9.5 && !this.endingCardVisible) {
        this.endingCardVisible = true;
        this.subtitleText = null;
        this.subtitleSpeaker = null;
      }
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }
  }

  private updateArenaAmbient(dt: number): void {
    if (!this.arena) return;
    this.arena.crowdExcitement = Math.max(0.16, this.arena.crowdExcitement - dt * 0.14);
    this.arena.crowdReactionTimer = Math.max(0, this.arena.crowdReactionTimer - dt);

    // Animate three-part living spectators (body + varied head + raised cheering arms)
    const bodyMesh = this.arena.crowdMeshBody;
    const headMesh = this.arena.crowdMeshHead;
    const armsMesh = this.arena.crowdMeshArms;
    if (bodyMesh && headMesh) {
      const ex = this.arena.crowdExcitement;
      const t = this.elapsedTime;
      const base = this.arena.crowdBaseTransforms;
      for (let i = 0; i < base.length; i++) {
        const b = base[i];
        const stand = ex > 0.45 ? 0.18 * (ex - 0.4) : 0;
        const hop = Math.max(0, Math.sin(t * (3.2 + ex * 6.4) + b.phase)) * (0.04 + ex * 0.46) + stand;
        _dummy.position.set(b.pos.x, b.pos.y + hop, b.pos.z);
        _dummy.rotation.set(0, b.rotY, 0);
        _dummy.scale.copy(b.scale);
        _dummy.updateMatrix();
        bodyMesh.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(b.pos.x, b.pos.y + hop + 0.58 * b.scale.y, b.pos.z);
        _dummy.scale.setScalar(b.scale.x);
        _dummy.updateMatrix();
        headMesh.setMatrixAt(i, _dummy.matrix);

        if (armsMesh) {
          const raise = 0.24 + (ex > 0.35 ? 0.28 + Math.abs(Math.sin(t * 7.5 + b.phase)) * 0.22 * ex : 0.05 * Math.sin(t * 2 + b.phase));
          _dummy.position.set(b.pos.x, b.pos.y + hop + raise * b.scale.y, b.pos.z);
          _dummy.rotation.set(0, b.rotY, Math.sin(t * 6 + b.phase) * 0.25 * ex);
          _dummy.scale.set(b.scale.x * (0.85 + ex * 0.22), b.scale.y * (0.85 + ex * 0.3), b.scale.z);
          _dummy.updateMatrix();
          armsMesh.setMatrixAt(i, _dummy.matrix);
        }
      }
      bodyMesh.instanceMatrix.needsUpdate = true;
      headMesh.instanceMatrix.needsUpdate = true;
      if (armsMesh) armsMesh.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < this.arena.banners.length; i++) {
      this.arena.banners[i].rotation.x = Math.sin(this.elapsedTime * 1.9 + i) * 0.09;
    }

    for (let i = 0; i < this.arena.torchFlames.length; i++) {
      const f = this.arena.torchFlames[i];
      const s = 0.85 + Math.sin(this.elapsedTime * 11 + i * 2.1) * 0.22;
      f.scale.set(1, s, 1);
    }
    for (let i = 0; i < this.arena.torchLights.length; i++) {
      const pl = this.arena.torchLights[i];
      const baseI = this.currentLevel.theme === 'underground' ? 14 : 6;
      pl.intensity = baseI + Math.sin(this.elapsedTime * 9.5 + i * 1.7) * 1.6;
    }

    const posAttr = this.arena.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i) + dt * 0.35;
      let y = posAttr.getY(i) + Math.sin(this.elapsedTime * 0.8 + i) * dt * 0.14;
      if (x > this.arena.radius) x = -this.arena.radius;
      if (y < 0.3) y = 12;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  }

  private updateGameplay(dt: number): void {
    this.battleElapsed += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 2.8);
    this.camShake = Math.max(0, this.camShake - dt * 2.4);

    if (this.bufferedActionTimer > 0) {
      this.bufferedActionTimer -= dt;
      if (this.bufferedActionTimer <= 0) this.bufferedAction = null;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerTitle = null;
        this.bannerSubtitle = null;
        if (!this.awakeningDone) {
          this.awakeningDone = true;
          this.subtitleText = null;
          this.subtitleSpeaker = null;
        }
      }
    }
    if (this.killFeedTimer > 0) {
      this.killFeedTimer -= dt;
      if (this.killFeedTimer <= 0) this.killFeedText = null;
    }
    if (this.hitZoneTimer > 0) {
      this.hitZoneTimer -= dt;
      if (this.hitZoneTimer <= 0) this.hitZoneText = null;
    }
    if (this.combatEventTimer > 0) {
      this.combatEventTimer -= dt;
      if (this.combatEventTimer <= 0) this.combatEventText = null;
    }
    if (this.achievementToastTimer > 0) {
      this.achievementToastTimer -= dt;
      if (this.achievementToastTimer <= 0) this.achievementToast = null;
    }

    // Dynamic stadium chants ("SPARTAK! SPARTAK!") during intense combat
    if (this.phase === 'playing' && !this.victoryTriggered) {
      this.crowdChantTimer -= dt;
      if (this.crowdChantTimer <= 0) {
        this.crowdChantTimer = 18 + Math.random() * 14;
        this.sound.playCrowdChant();
        if (this.arena) this.arena.crowdExcitement = Math.min(1, this.arena.crowdExcitement + 0.35);
      }
    }

    // Update swing arc trails
    for (let i = this.swingTrails.length - 1; i >= 0; i--) {
      const tr = this.swingTrails[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.mesh);
        tr.mat.dispose();
        this.swingTrails.splice(i, 1);
      } else {
        tr.mat.opacity = 0.42 * (tr.life / tr.maxLife);
      }
    }

    // Record Instant Replay ring buffer
    if (this.phase === 'playing') {
      this.replayRecordAccum += dt;
      if (this.replayRecordAccum >= REPLAY_INTERVAL) {
        this.replayRecordAccum = 0;
        const frame: ReplayFrame = {
          fighters: this.fighters.map((f) => ({
            id: f.id,
            x: f.x,
            z: f.z,
            yaw: f.yaw,
            alive: f.alive,
            action: f.action,
            actionProgress: f.action !== 'none' && f.action !== 'victory' ? Math.min(1, f.actionTimer / Math.max(0.01, f.actionDuration)) : 0,
            ragdollBlend: f.ragdollBlend,
            hitDirX: f.hitDirX,
            hitDirZ: f.hitDirZ,
            hitZone: f.hitZone,
          })),
        };
        this.replayFrames.push(frame);
        if (this.replayFrames.length > REPLAY_MAX_FRAMES) {
          this.replayFrames.shift();
        }
      }
    }

    const player = this.getPlayer();

    // Update fighters
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      f.animTime += dt;
      f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      f.parryWindowTimer = Math.max(0, f.parryWindowTimer - dt);
      f.counterWindowTimer = Math.max(0, f.counterWindowTimer - dt);
      f.clashCooldown = Math.max(0, f.clashCooldown - dt);
      f.balanceWobble = Math.max(0, f.balanceWobble - dt * 1.6);
      f.lastAttackedTimer = Math.max(0, f.lastAttackedTimer - dt);
      if (f.lastAttackedTimer <= 0) f.lastAttackerId = null;

      if (!f.alive) {
        if (!f.settled) {
          f.ragdollBlend = Math.min(1, f.ragdollBlend + dt * 1.9);
          f.vx *= Math.exp(-6.5 * dt);
          f.vz *= Math.exp(-6.5 * dt);
          f.x += f.vx * dt;
          f.z += f.vz * dt;
          this.resolveArenaBounds(f);
          f.rig.root.position.set(f.x, 0, f.z);
          updateCharacterPose(f.rig, {
            time: f.animTime,
            speedNorm: 0,
            strafeX: 0,
            blocking: false,
            aiming: false,
            exhausted: false,
            weapon: f.weapon,
            hasShield: f.hasShield,
            action: 'none',
            actionProgress: 0,
            hitDirX: f.hitDirX,
            hitDirZ: f.hitDirZ,
            ragdollBlend: f.ragdollBlend,
            fallSeed: f.fallSeed,
            wakeProgress: 1,
            dt,
          });
          if (f.ragdollBlend >= 1 && Math.hypot(f.vx, f.vz) < 0.08) {
            f.settled = true;
          }
        }
        continue;
      }

      if (f.isPlayer) {
        if (this.victoryTriggered) {
          f.vx *= Math.exp(-8 * dt);
          f.vz *= Math.exp(-8 * dt);
          f.blocking = false;
          f.aiming = false;
          f.action = 'victory';
        } else if (this.phase === 'playing') {
          this.updatePlayerFighter(f, dt);
        } else {
          f.vx *= Math.exp(-8 * dt);
          f.vz *= Math.exp(-8 * dt);
        }
      } else if (!this.victoryTriggered && this.phase === 'playing') {
        this.updateAIFighter(f, dt);
      } else {
        // After player defeat, stop aggressive pursuit and slow gracefully
        f.vx *= Math.exp(-5 * dt);
        f.vz *= Math.exp(-5 * dt);
        f.blocking = false;
      }

      // Apply velocity & collision
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      this.resolveArenaBounds(f);
      f.rig.root.position.set(f.x, 0, f.z);
      f.rig.root.rotation.y = f.yaw;

      // Stamina recovery
      const exhaustingAction =
        f.blocking ||
        f.action === 'light' ||
        f.action === 'heavy' ||
        f.action === 'dodge' ||
        f.action === 'punch' ||
        f.action === 'kick' ||
        f.action === 'bash' ||
        f.action === 'push';
      const horizSpeed = Math.hypot(f.vx, f.vz);
      const isSprinting = horizSpeed > f.speed * 0.86;
      // Track distance-driven stride phase, lateral strafe lean, and yaw turn velocity
      f.stridePhase += horizSpeed * dt * 2.15;
      const rightX = -Math.cos(f.yaw);
      const rightZ = Math.sin(f.yaw);
      f.strafeVelX = THREE.MathUtils.clamp((f.vx * rightX + f.vz * rightZ) / Math.max(1, f.speed), -1, 1);
      let dYaw = ((f.yaw - f.prevYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      f.turnVel = THREE.MathUtils.lerp(f.turnVel, dYaw / Math.max(0.008, dt), 1 - Math.exp(-12 * dt));
      f.prevYaw = f.yaw;

      if (f.exhausted) {
        f.exhaustedTimer -= dt;
        f.stamina = Math.min(f.maxStamina, f.stamina + 20 * dt);
        if (f.exhaustedTimer <= 0 && f.stamina >= f.maxStamina * 0.35) {
          f.exhausted = false;
        }
      } else if (!exhaustingAction && !isSprinting) {
        f.stamina = Math.min(f.maxStamina, f.stamina + (f.blocking ? 5 : 23) * dt);
      }

      // Footsteps, sand dust puffs, footprints & exhausted breathing
      if (horizSpeed > 1.25 && f.action === 'none' && this.phase === 'playing') {
        f.footstepTimer -= dt * (isSprinting ? 1.5 : 1.0);
        if (f.footstepTimer <= 0) {
          f.footstepTimer = 0.38;
          f.footstepSide *= -1;
          if (f.isBoss) {
            this.sound.playHeavyFootstep(this.computePan(f.x, f.z));
            if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
              const p = this.getPlayer();
              if (p && Math.hypot(p.x - f.x, p.z - f.z) < 12) {
                this.camShake = Math.min(0.32, this.camShake + 0.08);
              }
            }
          } else if (f.isPlayer) {
            this.sound.playFootstep(this.currentLevel.theme === 'stone');
            if (Math.random() < 0.28) this.sound.playArmorClink(0);
          }
          if (this.currentLevel.theme !== 'stone') {
            this.spawnFootprint(f.x, f.z, f.yaw, f.footstepSide);
            if (isSprinting || f.isPlayer || f.isBoss) {
              this.spawnBurst(f.x, 0.08, f.z, 'dust', f.isBoss ? 2 : 1);
            }
          }
        }
      }
      if (f.isPlayer && f.exhausted && this.phase === 'playing') {
        f.breathTimer -= dt;
        if (f.breathTimer <= 0) {
          f.breathTimer = 1.15;
          this.sound.playBreath(true);
        }
      }

      // Update floating HP bar for non-player damaged fighters
      if (!f.isPlayer && f.health < f.maxHealth && f.alive && this.phase === 'playing') {
        f.rig.hpBarGroup.visible = true;
        f.rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
        f.rig.hpBarFill.scale.x = Math.max(0.001, f.health / f.maxHealth);
      } else {
        f.rig.hpBarGroup.visible = false;
      }

      // Update action timer & hit windows
      if (f.action !== 'none' && f.action !== 'victory') {
        f.actionTimer += dt;
        const ap = Math.min(1, f.actionTimer / Math.max(0.01, f.actionDuration));
        if (f.action === 'wake') {
          f.wakeProgress = ap;
          // Scene V progressive eye-opening blur & dark blink fade clearing smoothly
          this.wakeBlur = Math.max(0, 1 - ap * 1.18);
          this.introFade = Math.max(0, (1 - ap * 2.2) * 0.9);
          if (ap >= 1) {
            f.action = 'none';
            this.wakeBlur = 0;
            this.introFade = 0;
            this.subtitleText = null;
            this.subtitleSpeaker = null;
          }
        } else if (f.action === 'light' || f.action === 'heavy') {
          const wStats = WEAPON_STATS[f.weapon];
          const windEnd = wStats.windup / Math.max(0.01, f.actionDuration);
          const activeEnd = (wStats.windup + wStats.activeWindow) / Math.max(0.01, f.actionDuration);
          if (ap >= windEnd && !f.attackDidSwingSound) {
            f.attackDidSwingSound = true;
            const pan = f.isPlayer ? 0 : this.computePan(f.x, f.z);
            this.sound.playSwing(0.35 + wStats.weight * 2.5, pan);
            if (f.isPlayer || f.attackIsHeavy) {
              this.spawnSwingTrail(f, wStats.range, wStats.sweepAngle);
            }
            if (f.attackIsHeavy || Math.random() < 0.25) {
              this.sound.playBattleGrunt(f.attackIsHeavy, f.isPlayer ? 0.65 : f.isBoss ? 0.72 : 0.35, pan, f.voicePitch);
            }
          }
          if (!wStats.ranged && ap >= windEnd && ap <= activeEnd && !this.victoryTriggered) {
            this.checkMeleeHits(f);
          }
          if (ap >= 1) {
            f.action = 'none';
          }
        } else if (f.action === 'punch' || f.action === 'kick' || f.action === 'bash' || f.action === 'push') {
          if (ap >= 0.28 && ap <= 0.62 && !this.victoryTriggered) {
            this.checkCloseCombatHit(f, f.action);
          }
          if (ap >= 1) {
            f.action = 'none';
          }
        } else if (f.action === 'grab') {
          if (ap >= 0.35 && ap <= 0.62 && !f.attackDidSwingSound && !this.victoryTriggered) {
            f.attackDidSwingSound = true;
            const p = this.getPlayer();
            if (p && p.alive && p.invulnTimer <= 0 && Math.hypot(p.x - f.x, p.z - f.z) < 3.4) {
              const nx = (p.x - f.x) / (Math.hypot(p.x - f.x, p.z - f.z) || 1);
              const nz = (p.z - f.z) / (Math.hypot(p.x - f.x, p.z - f.z) || 1);
              this.sound.playGrabImpact(this.computePan(f.x, f.z));
              this.showCombatEvent(getTranslations(this.settings.language).eventGrab);
              this.applyDamage(f, p, 24, 12.5, nx, nz, true, 'torso');
            }
          }
          if (ap >= 1) f.action = 'none';
        } else if (f.action === 'stomp') {
          if (ap >= 0.48 && !f.attackDidSwingSound && !this.victoryTriggered) {
            f.attackDidSwingSound = true;
            this.sound.playHeavyFootstep(this.computePan(f.x, f.z));
            this.spawnBurst(f.x, 0.15, f.z, 'dust', 10);
            if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
              this.camShake = Math.min(0.65, this.camShake + 0.36);
            }
            const p = this.getPlayer();
            if (p && p.alive && p.invulnTimer <= 0 && Math.hypot(p.x - f.x, p.z - f.z) < 6.4) {
              const d = Math.hypot(p.x - f.x, p.z - f.z) || 1;
              this.showCombatEvent(getTranslations(this.settings.language).eventStomp);
              this.applyDamage(f, p, 22, 11.0, (p.x - f.x) / d, (p.z - f.z) / d, true, 'legs');
            }
          }
          if (ap >= 1) {
            f.action = 'none';
            // Brief readable punish window after big boss stomp
            f.exhausted = true;
            f.exhaustedTimer = 1.5;
          }
        } else if (f.action === 'roar') {
          if (!f.attackDidSwingSound) {
            f.attackDidSwingSound = true;
            this.sound.playBossRoar(this.computePan(f.x, f.z));
            if (this.arena) this.arena.crowdExcitement = 0.95;
            this.spawnBurst(f.x, 1.8, f.z, 'dust', 8);
            if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
              this.camShake = Math.min(0.55, this.camShake + 0.28);
            }
          }
          if (ap >= 1) f.action = 'none';
        } else if (f.action === 'dodge') {
          const burst = (1 - ap) * 10.5 + 3.2;
          f.vx = f.dodgeDirX * burst;
          f.vz = f.dodgeDirZ * burst;
          if (ap >= 1) f.action = 'none';
        } else if (f.action === 'clash') {
          f.vx *= Math.exp(-5 * dt);
          f.vz *= Math.exp(-5 * dt);
          if (ap >= 1) f.action = 'none';
        } else if (ap >= 1) {
          f.action = 'none';
        }
      }

      // Compute facial expression & natural blinking
      f.blinkTimer -= dt;
      let blinkWeight = 0;
      if (f.blinkTimer <= 0) {
        blinkWeight = 1;
        if (f.blinkTimer <= -0.14) f.blinkTimer = 2.0 + Math.random() * 3.8;
      }
      let expr: FacialExpression = 'focused';
      if (f.expressionOverride) expr = f.expressionOverride;
      else if (f.action === 'victory') expr = 'victory';
      else if (f.action === 'hit' || f.action === 'disarm') expr = 'pain';
      else if (f.action === 'roar' || f.action === 'heavy' || f.action === 'grab' || f.action === 'stomp') expr = 'anger';
      else if (f.exhausted) expr = 'exhausted';
      else if (f.health < f.maxHealth * 0.28 && !f.isBoss) expr = 'fear';
      else if (f.isPlayer) expr = 'determined';
      else if (f.isBoss && f.bossPhase >= 2) expr = 'anger';

      const speedNorm = Math.min(1, horizSpeed / Math.max(1, f.speed));
      updateCharacterPose(f.rig, {
        time: f.animTime,
        speedNorm,
        strafeX: f.strafeVelX,
        turnVel: f.turnVel,
        stridePhase: f.stridePhase,
        attackVariant: f.attackVariant,
        disarmed: f.disarmed,
        balanceWobble: f.balanceWobble,
        blocking: f.blocking,
        aiming: f.aiming,
        exhausted: f.exhausted,
        weapon: f.weapon,
        hasShield: f.hasShield,
        action: f.action,
        actionProgress: f.action !== 'none' && f.action !== 'victory' ? Math.min(1, f.actionTimer / Math.max(0.01, f.actionDuration)) : 0,
        hitDirX: f.hitDirX,
        hitDirZ: f.hitDirZ,
        hitZone: f.hitZone,
        ragdollBlend: 0,
        fallSeed: f.fallSeed,
        wakeProgress: f.wakeProgress,
        expression: expr,
        blinkWeight,
        mouthOpen: f.action === 'roar' ? 1.0 : f.action === 'heavy' ? 0.5 : 0,
        lookX: THREE.MathUtils.clamp(f.turnVel * 0.004, -0.01, 0.01),
        dt,
      });
    }

    this.resolveFighterCollisions();
    this.updateProjectiles(dt);
    this.updateDroppedWeapons(dt);
    this.updateParticles(dt);
    this.updateFootprints(dt);

    // Check Free-For-All Final Duel / Victory / Defeat conditions
    const alive = this.fighters.filter((f) => f.alive);
    if (alive.length === 2 && player?.alive && !this.finalDuelTriggered && this.phase === 'playing') {
      this.finalDuelTriggered = true;
      this.sound.setMood('duel');
      this.sound.playCrowdCheer(0.9);
      this.bannerTitle = getTranslations(this.settings.language).finalDuel;
      this.bannerSubtitle = alive.find((a) => !a.isPlayer)?.name ?? null;
      this.bannerTimer = 2.6;
    }

    if (!this.battleEnded) {
      // Defeat ALWAYS takes precedence if player dies on the same tick as the last enemy
      if (player && !player.alive) {
        if (this.phase !== 'player_defeated') {
          this.defeatDelayTimer = 0;
          this.defeatFade = 0;
          this.defeatOrbitAngle = this.camYaw;
          this.sound.fadeDownForDefeat();
          this.transitionPhase('player_defeated');
        }
        this.defeatDelayTimer += dt;
        this.defeatFade = Math.min(1, this.defeatDelayTimer / 2.0);
        if (this.defeatDelayTimer >= 2.0) {
          this.battleEnded = true;
          this.sound.setMood('defeat');
          const tr = getTranslations(this.settings.language);
          const rating = this.computeRating(this.battleElapsed, player.damageTaken, player.kills);
          this.transitionPhase('defeat');
          this.callbacks.onDefeat(
            {
              levelId: this.currentLevel.id,
              levelTitle: tr.levels[this.currentLevel.id].title,
              defeatedBy: this.lastKilledBy,
              duration: this.battleElapsed,
              kills: player.kills,
              totalEnemies: this.currentLevel.totalGladiators - 1,
              rating,
            },
            {
              blocks: this.battleBlocks,
              dodges: this.battleDodges,
              attacksAttempted: this.battleAttacksAttempted,
              attacksLanded: this.battleAttacksLanded,
              weaponKills: { ...this.battleWeaponKills },
            }
          );
        }
      } else if (player && player.alive && alive.length === 1) {
        if (!this.victoryTriggered) {
          this.victoryTriggered = true;
          this.victoryDelayTimer = 0;
          this.clearAllInputs();
          player.blocking = false;
          player.aiming = false;
          player.action = 'victory';
          if (this.currentLevel.id === 13) {
            this.sound.playSilenceDuck(1.2);
            window.setTimeout(() => {
              if (this.destroyed) return;
              if (this.arena) this.arena.crowdExcitement = 1.0;
              this.sound.playCrowdCheer(1.0);
              this.sound.playCrowdApplause();
              this.sound.playCrowdWhistle();
              this.sound.playCrowdChant();
              this.sound.setMood('victory');
              const tr = getTranslations(this.settings.language);
              this.bannerTitle = tr.championLine;
              this.bannerSubtitle = tr.legendBorn;
              this.bannerTimer = 3.0;
            }, 900);
          } else {
            if (this.arena) this.arena.crowdExcitement = 1.0;
            this.sound.playCrowdCheer(1.0);
            this.sound.playCrowdApplause();
            this.sound.playCrowdChant();
            this.sound.setMood('victory');
          }
        }
        this.victoryDelayTimer += dt;
        const waitSec = this.currentLevel.id === 13 ? 2.8 : 1.6;
        if (this.victoryDelayTimer >= waitSec) {
          this.battleEnded = true;
          const tr = getTranslations(this.settings.language);
          const rating = this.computeRating(this.battleElapsed, player.damageTaken, player.kills);
          const isFinal = this.currentLevel.id === 13;
          const accuracy =
            this.battleAttacksAttempted > 0
              ? Math.min(100, Math.round((this.battleAttacksLanded / this.battleAttacksAttempted) * 100))
              : 100;
          this.transitionPhase('victory', isFinal);
          this.callbacks.onVictory(
            {
              levelId: this.currentLevel.id,
              levelTitle: tr.levels[this.currentLevel.id].title,
              duration: this.battleElapsed,
              kills: player.kills,
              damageTaken: Math.round(player.damageTaken),
              remainingHealth: Math.max(1, Math.ceil(player.health)),
              maxHealth: player.maxHealth,
              blocks: this.battleBlocks,
              dodges: this.battleDodges,
              accuracy,
              totalEnemies: this.currentLevel.totalGladiators - 1,
              rating,
              isFinalLevel: isFinal,
              newAchievements: [],
              hasReplay: this.replayFrames.length >= 4,
            },
            {
              blocks: this.battleBlocks,
              dodges: this.battleDodges,
              attacksAttempted: this.battleAttacksAttempted,
              attacksLanded: this.battleAttacksLanded,
              weaponKills: { ...this.battleWeaponKills },
            }
          );
        }
      }
    }

    // Update camera (cinematic orbit on defeat or victory, normal 3rd-person in play)
    if (player) {
      if (this.phase === 'player_defeated') {
        this.defeatOrbitAngle += dt * 0.42;
        const p = Math.min(1, this.defeatDelayTimer / 2.0);
        const dist = 4.6 + p * 3.8;
        const height = 2.0 + p * 2.8;
        _v3.set(
          player.x - Math.sin(this.defeatOrbitAngle) * dist,
          height,
          player.z - Math.cos(this.defeatOrbitAngle) * dist
        );
        this.camPos.lerp(_v3, 1 - Math.exp(-5 * dt));
        _v2.set(player.x, 0.45, player.z);
        this.camTarget.lerp(_v2, 1 - Math.exp(-6 * dt));
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camTarget);
      } else if (this.victoryTriggered && this.phase === 'playing') {
        this.camYaw += dt * 0.65;
        const dist = 4.8;
        _v3.set(player.x - Math.sin(this.camYaw) * dist, 2.25, player.z - Math.cos(this.camYaw) * dist);
        this.camPos.lerp(_v3, 1 - Math.exp(-4.5 * dt));
        _v2.set(player.x, 1.45, player.z);
        this.camTarget.lerp(_v2, 1 - Math.exp(-6 * dt));
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camTarget);
      } else {
        this.updateThirdPersonCamera(player, dt);
      }
    }

    // Reset edge-triggered inputs
    this.input.attackPressed = false;
    this.input.heavyPressed = false;
    this.input.closeCombatPressed = false;
    this.input.dodgePressed = false;
    this.input.switchPressed = false;
    this.input.pickupPressed = false;
    this.input.lockPressed = false;
    this.input.aimReleased = false;
    this.input.camDeltaX = 0;
    this.input.camDeltaY = 0;

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.06) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }
  }

  private computeRating(duration: number, damageTaken: number, kills: number): 'S' | 'A' | 'B' | 'C' {
    let score = 0;
    if (duration <= this.currentLevel.recommendedRatingSeconds * 0.85) score += 2;
    else if (duration <= this.currentLevel.recommendedRatingSeconds * 1.25) score += 1;
    if (damageTaken <= 35) score += 2;
    else if (damageTaken <= 80) score += 1;
    if (kills >= Math.max(1, Math.floor((this.currentLevel.totalGladiators - 1) * 0.45))) score += 1;
    if (score >= 4) return 'S';
    if (score >= 3) return 'A';
    if (score >= 2) return 'B';
    return 'C';
  }

  private updatePlayerFighter(p: GladiatorEntity, dt: number): void {
    if (p.action === 'wake') {
      p.vx = 0;
      p.vz = 0;
      return;
    }

    const sens = this.settings.controls.cameraSensitivity * 0.0052;
    this.camYaw -= this.input.camDeltaX * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + this.input.camDeltaY * sens * 0.75, 0.08, 0.78);

    // Target lock toggle
    if (this.input.lockPressed) {
      if (this.lockedTargetId !== null) {
        this.lockedTargetId = null;
      } else {
        let best: GladiatorEntity | null = null;
        let bestDist = 20;
        for (const f of this.fighters) {
          if (!f.alive || f.isPlayer) continue;
          const d = Math.hypot(f.x - p.x, f.z - p.z);
          if (d < bestDist) {
            bestDist = d;
            best = f;
          }
        }
        this.lockedTargetId = best ? best.id : null;
      }
    }

    const lockedTarget = this.lockedTargetId !== null ? this.fighters.find((f) => f.id === this.lockedTargetId && f.alive) ?? null : null;
    if (!lockedTarget) {
      this.lockedTargetId = null;
      this.lockRing.visible = false;
    } else {
      this.lockRing.visible = true;
      this.lockRing.position.set(lockedTarget.x, 0.06, lockedTarget.z);
      const desiredYaw = Math.atan2(lockedTarget.x - p.x, lockedTarget.z - p.z);
      this.camYaw = this.dampAngle(this.camYaw, desiredYaw, 6, dt);
    }

    // Gather movement from keyboard + virtual joystick
    let mx = this.input.moveX;
    let my = this.input.moveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    const mLen = Math.hypot(mx, my);
    if (mLen > 1) {
      mx /= mLen;
      my /= mLen;
    }
    const wantSprint = this.input.sprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Switch weapon (restores held weapon if disarmed)
    if (this.input.switchPressed && p.action === 'none' && p.secondaryWeapon) {
      if (p.disarmed) {
        p.weapon = p.secondaryWeapon;
        p.secondaryWeapon = null;
        p.disarmed = false;
      } else {
        const tmp = p.weapon;
        p.weapon = p.secondaryWeapon;
        p.secondaryWeapon = tmp;
      }
      if (WEAPON_STATS[p.weapon].ranged && p.ammo <= 0) {
        p.ammo = 0;
      }
      setRigWeapon(p.rig, p.weapon, p.hasShield);
      this.sound.playPickup();
    }

    // Pickup nearby dropped weapon OR collect from arena weapon rack
    if (this.input.pickupPressed && p.action === 'none') {
      const nearestDrop = this.findNearestDroppedWeapon(p.x, p.z, 2.5);
      const nearestRack = this.findNearestRackSlot(p.x, p.z, 2.75);
      if (nearestDrop && (!nearestRack || Math.hypot(nearestDrop.x - p.x, nearestDrop.z - p.z) <= Math.hypot(nearestRack.x - p.x, nearestRack.z - p.z))) {
        this.performPickup(p, nearestDrop);
      } else if (nearestRack) {
        this.performRackPickup(p, nearestRack);
      }
    }

    // Blocking & Timed Parry Window (press block right before an attack hits)
    const kbBlock = this.keys.has('KeyB') || this.keys.has('ControlLeft');
    const wantBlock = (this.input.blockHeld || kbBlock) && !p.exhausted && !p.aiming;
    const attackCancelable =
      (p.action === 'light' || p.action === 'heavy') &&
      (p.actionTimer / Math.max(0.01, p.actionDuration) > 0.68 || p.actionTimer / Math.max(0.01, p.actionDuration) < 0.22);
    const canDefend = p.action === 'none' || p.action === 'clash' || attackCancelable;

    if (wantBlock && canDefend) {
      if (p.action !== 'none') p.action = 'none';
      if (!p.wasBlocking) {
        p.parryWindowTimer = 0.22;
      }
      p.blocking = true;
    } else {
      p.blocking = false;
    }
    p.wasBlocking = wantBlock;

    // Aiming bow or spear throw
    const stats = WEAPON_STATS[p.weapon];
    if (!p.disarmed && (stats.ranged || stats.throwable) && this.input.aimHeld && p.action === 'none' && p.ammo > 0) {
      if (!p.aiming && stats.ranged) this.sound.playBowDraw();
      p.aiming = true;
      p.aimCharge = Math.min(1, p.aimCharge + dt * 1.35);
      p.yaw = this.dampAngle(p.yaw, this.camYaw, 14, dt);
    } else if (this.input.aimReleased && p.aiming) {
      this.fireProjectileFrom(p, p.aimCharge);
      p.aiming = false;
      p.aimCharge = 0;
    } else if (!this.input.aimHeld) {
      p.aiming = false;
      p.aimCharge = 0;
    }

    // Consume buffered Dodge / Close Combat / Light / Heavy with smooth attack-cancel recovery
    const wantDodge = this.input.dodgePressed || this.bufferedAction === 'dodge';
    const wantClose = this.input.closeCombatPressed || this.bufferedAction === 'closeCombat';
    const wantAttack = this.input.attackPressed || this.bufferedAction === 'attack';
    const wantHeavy = this.input.heavyPressed || this.bufferedAction === 'heavy';
    const canAct = p.action === 'none' || p.action === 'clash' || attackCancelable;

    if (wantDodge && canAct && !p.exhausted && p.stamina >= 18) {
      this.bufferedAction = null;
      this.consumeStamina(p, 20);
      p.action = 'dodge';
      p.actionTimer = 0;
      p.actionDuration = 0.34;
      p.invulnTimer = 0.28;
      p.blocking = false;
      if (mLen > 0.1) {
        const fwdX = Math.sin(this.camYaw);
        const fwdZ = Math.cos(this.camYaw);
        const rightX = -Math.cos(this.camYaw);
        const rightZ = Math.sin(this.camYaw);
        p.dodgeDirX = fwdX * my + rightX * mx;
        p.dodgeDirZ = fwdZ * my + rightZ * mx;
        const dl = Math.hypot(p.dodgeDirX, p.dodgeDirZ) || 1;
        p.dodgeDirX /= dl;
        p.dodgeDirZ /= dl;
      } else {
        p.dodgeDirX = -Math.sin(p.yaw);
        p.dodgeDirZ = -Math.cos(p.yaw);
      }
      this.sound.playDodge();
      triggerHaptic(18, this.settings.controls.haptics);
      this.spawnBurst(p.x, 0.15, p.z, 'dust', 3);
      const nearThreat = this.fighters.some(
        (f) => !f.isPlayer && f.alive && (f.action === 'light' || f.action === 'heavy') && Math.hypot(f.x - p.x, f.z - p.z) < WEAPON_STATS[f.weapon].range + 1.0
      );
      if (nearThreat) {
        this.battleDodges++;
        this.triggerSlowMo(0.42);
      }
    } else if (wantClose && canAct && !p.exhausted && !p.aiming) {
      this.bufferedAction = null;
      p.blocking = false;
      this.triggerCloseCombat(p);
    } else if ((wantAttack || wantHeavy) && (p.action === 'none' || p.action === 'clash') && !p.exhausted && !p.aiming) {
      this.bufferedAction = null;
      if (p.disarmed) {
        this.triggerCloseCombat(p);
      } else if (stats.ranged) {
        if (p.ammo > 0) {
          this.fireProjectileFrom(p, 0.72);
        } else {
          this.triggerCloseCombat(p);
        }
      } else if (wantHeavy && stats.throwable && p.ammo > 0) {
        this.fireProjectileFrom(p, 0.9);
      } else {
        this.startMeleeAttack(p, wantHeavy);
      }
    }

    // World-space movement relative to camera
    if (p.action !== 'dodge') {
      const fwdX = Math.sin(this.camYaw);
      const fwdZ = Math.cos(this.camYaw);
      const rightX = -Math.cos(this.camYaw);
      const rightZ = Math.sin(this.camYaw);
      let wx = fwdX * my + rightX * mx;
      let wz = fwdZ * my + rightZ * mx;
      const wLen = Math.hypot(wx, wz);
      if (wLen > 0.001) {
        wx /= wLen;
        wz /= wLen;
      }

      const weightMult = Math.max(0.76, 1 - stats.weight);
      let moveSpd = p.speed * weightMult * (p.exhausted ? 0.62 : 1);
      if (p.blocking || p.aiming) moveSpd *= 0.48;
      else if (p.action === 'light' || p.action === 'heavy') moveSpd *= 0.3;
      else if (wantSprint && !p.exhausted && wLen > 0.2) {
        moveSpd *= 1.24;
        p.stamina = Math.max(0, p.stamina - 8 * dt);
        if (p.stamina <= 1) {
          p.exhausted = true;
          p.exhaustedTimer = 1.6;
        }
      }

      const targetVx = wx * moveSpd * Math.min(1, mLen);
      const targetVz = wz * moveSpd * Math.min(1, mLen);
      p.vx = THREE.MathUtils.lerp(p.vx, targetVx, 1 - Math.exp(-13 * dt));
      p.vz = THREE.MathUtils.lerp(p.vz, targetVz, 1 - Math.exp(-13 * dt));

      if (lockedTarget) {
        p.yaw = this.dampAngle(p.yaw, Math.atan2(lockedTarget.x - p.x, lockedTarget.z - p.z), 14, dt);
      } else if (wLen > 0.15 && !p.aiming) {
        p.yaw = this.dampAngle(p.yaw, Math.atan2(wx, wz), 12, dt);
      }
    }
  }

  /**
   * Independent Free-For-All Gladiator AI with human-like reflex delays, awareness cones,
   * weapon-rack recovery, sword-clash/parry decisions, close combat, and occasional mistakes.
   */
  private updateAIFighter(f: GladiatorEntity, dt: number): void {
    f.aiDecisionTimer -= dt;
    f.aiAttackCooldown = Math.max(0, f.aiAttackCooldown - dt);
    f.aiCloseCooldown = Math.max(0, f.aiCloseCooldown - dt);
    f.aiRetreatTimer = Math.max(0, f.aiRetreatTimer - dt);

    if (f.action === 'dodge' || f.action === 'hit' || f.action === 'pickup' || f.action === 'disarm' || f.action === 'roar' || f.action === 'grab' || f.action === 'stomp') {
      f.blocking = false;
      f.pendingReaction = null;
      return;
    }

    // TITAN OF ROME 3-Phase Boss Transitions & Special Attacks
    if (f.isBoss) {
      f.bossSpecialCooldown = Math.max(0, f.bossSpecialCooldown - dt);
      const hpPct = f.health / Math.max(1, f.maxHealth);
      const tr = getTranslations(this.settings.language);
      if (f.bossPhase === 1 && hpPct <= 0.66 && f.action === 'none') {
        f.bossPhase = 2;
        f.speed = 5.0;
        f.aggression = 0.92;
        f.action = 'roar';
        f.actionTimer = 0;
        f.actionDuration = 1.05;
        f.attackDidSwingSound = false;
        this.bannerTitle = tr.bossPhase2;
        this.bannerSubtitle = tr.bossName;
        this.bannerTimer = 2.4;
        return;
      } else if (f.bossPhase === 2 && hpPct <= 0.33 && f.action === 'none') {
        f.bossPhase = 3;
        f.speed = 5.4;
        f.aggression = 0.98;
        f.attackPower = 1.38;
        f.action = 'roar';
        f.actionTimer = 0;
        f.actionDuration = 1.15;
        f.attackDidSwingSound = false;
        this.bannerTitle = tr.bossPhase3;
        this.bannerSubtitle = tr.bossName;
        this.bannerTimer = 2.4;
        return;
      }

      const tgt = this.getPlayer();
      if (tgt && tgt.alive && f.action === 'none' && !f.exhausted && f.bossSpecialCooldown <= 0) {
        const bd = Math.hypot(tgt.x - f.x, tgt.z - f.z);
        if (f.bossPhase >= 2 && bd < 3.6 && Math.random() < 0.48) {
          f.yaw = Math.atan2(tgt.x - f.x, tgt.z - f.z);
          f.action = 'grab';
          f.actionTimer = 0;
          f.actionDuration = 0.9;
          f.attackDidSwingSound = false;
          f.bossSpecialCooldown = 5.2;
          return;
        } else if (f.bossPhase === 3 && bd < 6.2 && Math.random() < 0.52) {
          f.yaw = Math.atan2(tgt.x - f.x, tgt.z - f.z);
          f.action = 'stomp';
          f.actionTimer = 0;
          f.actionDuration = 1.1;
          f.attackDidSwingSound = false;
          f.bossSpecialCooldown = 6.2;
          return;
        }
      }
    }

    const levelDiff = (this.currentLevel.id - 1) / 12; // 0..1 gentle ramp across Levels 1..13

    if (f.aiDecisionTimer <= 0 || !this.isValidLivingTarget(f.aiTargetId, f.id)) {
      f.aiDecisionTimer = (0.38 + Math.random() * 0.52) * (1.28 - f.reactionSpeed * 0.45);
      f.aiTargetId = this.selectBestTarget(f);
      if (Math.random() < 0.42) f.aiStrafeDir *= -1;
    }

    const stats = WEAPON_STATS[f.weapon];
    // Seek weapon rack or dropped weapon when disarmed or bow is out of arrows
    if (f.disarmed || (stats.ranged && f.ammo <= 0)) {
      const nearDrop = this.findNearestDroppedWeapon(f.x, f.z, 14);
      const nearRack = this.findNearestRackSlot(f.x, f.z, 26, true);
      if ((nearDrop && nearDrop.weapon !== 'bow') || nearRack) {
        f.aiState = 'seek_weapon';
      } else if (stats.ranged && f.ammo <= 0) {
        f.weapon = 'gladius';
        f.disarmed = false;
        setRigWeapon(f.rig, 'gladius', f.hasShield);
      }
    }

    if (f.aiState === 'seek_weapon') {
      const wp = this.findNearestDroppedWeapon(f.x, f.z, 14);
      const rk = this.findNearestRackSlot(f.x, f.z, 28, true);
      const dropD = wp && wp.weapon !== 'bow' ? Math.hypot(wp.x - f.x, wp.z - f.z) : Infinity;
      const rackD = rk ? Math.hypot(rk.x - f.x, rk.z - f.z) : Infinity;

      if (dropD < rackD && wp && dropD < Infinity) {
        if (dropD < 1.9) {
          this.performPickup(f, wp);
          f.aiState = 'search';
          return;
        }
        const dx = wp.x - f.x;
        const dz = wp.z - f.z;
        f.yaw = this.dampAngle(f.yaw, Math.atan2(dx, dz), 10, dt);
        this.steerAI(f, dx / dropD, dz / dropD, f.speed * 1.04, dt);
        return;
      } else if (rk && rackD < Infinity) {
        if (rackD < 2.15) {
          this.performRackPickup(f, rk);
          f.aiState = 'search';
          return;
        }
        const dx = rk.x - f.x;
        const dz = rk.z - f.z;
        f.yaw = this.dampAngle(f.yaw, Math.atan2(dx, dz), 10, dt);
        this.steerAI(f, dx / rackD, dz / rackD, f.speed * 1.04, dt);
        return;
      } else {
        f.aiState = 'search';
      }
    }

    const target = this.fighters.find((t) => t.id === f.aiTargetId && t.alive);
    if (!target) {
      // Never stand still — patrol actively toward arena center
      const toCenterD = Math.hypot(-f.x, -f.z) || 1;
      this.steerAI(f, -f.x / toCenterD, -f.z / toCenterD, f.speed * 0.45, dt);
      f.blocking = false;
      return;
    }

    const dx = target.x - f.x;
    const dz = target.z - f.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    // Awareness cone: reacts faster to threats inside forward field of vision
    const fwdX = Math.sin(f.yaw);
    const fwdZ = Math.cos(f.yaw);
    const targetDot = dirX * fwdX + dirZ * fwdZ;
    const canSeeTarget = targetDot > 0.25 || dist < 3.4;

    // Execute queued human-like delayed reflex reaction when timer matures
    if (f.pendingReaction) {
      f.pendingReactionTimer -= dt;
      if (f.pendingReactionTimer <= 0) {
        const rAct = f.pendingReaction;
        f.pendingReaction = null;
        if ((f.action === 'none' || f.action === 'clash') && !f.exhausted) {
          if (rAct === 'parry' && f.stamina > 12) {
            f.blocking = true;
            f.parryWindowTimer = 0.2;
            f.aiRetreatTimer = 0.35;
          } else if (rAct === 'block' && f.stamina > 10) {
            f.blocking = true;
            f.aiState = 'defend';
            f.aiRetreatTimer = 0.45;
          } else if (rAct === 'dodge' && f.stamina > 20) {
            f.action = 'dodge';
            f.actionTimer = 0;
            f.actionDuration = 0.34;
            f.invulnTimer = 0.24;
            f.dodgeDirX = -dirZ * f.aiStrafeDir;
            f.dodgeDirZ = dirX * f.aiStrafeDir;
            this.consumeStamina(f, 20);
            this.sound.playDodge();
            return;
          } else if (rAct === 'close' && dist < 2.25 && f.aiCloseCooldown <= 0) {
            this.triggerCloseCombat(f);
            f.aiCloseCooldown = 1.6 + Math.random() * 1.4;
            return;
          }
        }
      }
    } else if (canSeeTarget && !f.exhausted && f.action === 'none') {
      // Dynamic threat detection across nearby swinging opponents (not just primary target)
      const threat = this.fighters.find(
        (t) =>
          t.alive &&
          t.id !== f.id &&
          (t.action === 'light' || t.action === 'heavy') &&
          Math.hypot(t.x - f.x, t.z - f.z) < WEAPON_STATS[t.weapon].range + 0.95
      );
      if (threat) {
        const mistChance = Math.max(0.08, 0.38 - levelDiff * 0.22 - f.reactionSpeed * 0.14);
        if (Math.random() > mistChance) {
          const delay = THREE.MathUtils.clamp((0.42 - f.reactionSpeed * 0.2 - levelDiff * 0.08) + Math.random() * 0.12, 0.14, 0.46);
          f.pendingReactionTimer = delay;
          const roll = Math.random();
          if (f.proficiency > 0.55 && roll < 0.2 + levelDiff * 0.16 && !f.disarmed) {
            f.pendingReaction = 'parry';
          } else if (roll < 0.62 && (f.hasShield || f.personality === 'defensive' || f.stamina < 40)) {
            f.pendingReaction = 'block';
          } else if (f.stamina > 24 && roll < 0.88) {
            f.pendingReaction = 'dodge';
          } else {
            f.pendingReaction = 'close';
          }
        }
      }
    }

    // State selection based on stamina, health, courage, weapon range, and enemy stance
    if (f.exhausted || (f.stamina < 18 && dist < 5.2)) {
      f.aiState = 'recover';
      f.blocking = f.hasShield && dist < 3.8;
    } else if (f.health < f.maxHealth * 0.28 && f.courage < 0.58 && dist < 5.5) {
      f.aiState = 'retreat';
      f.blocking = f.hasShield;
    } else if (stats.ranged && !f.disarmed) {
      f.blocking = false;
      if (dist < 6.8) f.aiState = 'retreat';
      else if (dist < stats.range * 0.9) f.aiState = 'attack';
      else f.aiState = 'approach';
    } else if (dist > (f.disarmed ? 1.85 : stats.range * 0.95)) {
      f.aiState = 'approach';
      f.blocking = f.aiRetreatTimer > 0 && f.hasShield;
    } else {
      f.aiState = f.aiAttackCooldown <= 0 ? 'attack' : 'reposition';
    }

    f.yaw = this.dampAngle(f.yaw, Math.atan2(dirX, dirZ), 10.5, dt);

    if (f.aiState === 'approach') {
      const flank = dist < 6.5 ? 0.38 * f.aiStrafeDir : 0;
      const sx = dirX - dirZ * flank;
      const sz = dirZ + dirX * flank;
      const sl = Math.hypot(sx, sz) || 1;
      const spd = f.speed * (f.aggression > 0.7 ? 1.0 : 0.88) * Math.max(0.76, 1 - stats.weight);
      this.steerAI(f, sx / sl, sz / sl, spd, dt);
      f.aiming = false;
    } else if (f.aiState === 'retreat' || f.aiState === 'recover') {
      const sx = -dirX - dirZ * 0.45 * f.aiStrafeDir;
      const sz = -dirZ + dirX * 0.45 * f.aiStrafeDir;
      const sl = Math.hypot(sx, sz) || 1;
      this.steerAI(f, sx / sl, sz / sl, f.speed * (f.exhausted ? 0.6 : 0.78), dt);
      f.aiming = false;
    } else if (f.aiState === 'reposition') {
      // Constant alert combat footwork — never frozen
      const perpX = -dirZ * f.aiStrafeDir;
      const perpZ = dirX * f.aiStrafeDir;
      const spacing = dist < 2.2 ? -0.28 : dist > 3.1 ? 0.25 : 0;
      this.steerAI(f, perpX + dirX * spacing, perpZ + dirZ * spacing, f.speed * 0.68, dt);
      if (f.personality === 'defensive' || f.hasShield) {
        f.blocking = !f.exhausted && f.aiRetreatTimer > 0;
      }
      // Opportunity close-combat push/bash/kick if opponent is turtling right in front
      if (f.aiCloseCooldown <= 0 && dist < 2.15 && target.blocking && !f.exhausted && Math.random() < 0.04) {
        this.triggerCloseCombat(f);
        f.aiCloseCooldown = 1.8 + Math.random() * 1.4;
      }
    } else if (f.aiState === 'attack' && (f.action === 'none' || f.action === 'clash') && f.aiAttackCooldown <= 0) {
      f.blocking = false;
      if (f.disarmed) {
        this.triggerCloseCombat(f);
        f.aiAttackCooldown = 0.72 + Math.random() * 0.35;
      } else if (stats.ranged) {
        f.aiming = true;
        this.steerAI(f, -dirZ * f.aiStrafeDir, dirX * f.aiStrafeDir, f.speed * 0.32, dt);
        f.aimCharge += dt * 1.15;
        if (f.aimCharge >= 0.75) {
          this.fireProjectileFrom(f, f.aimCharge);
          f.aiming = false;
          f.aimCharge = 0;
          f.aiAttackCooldown = 1.55 - f.proficiency * 0.45 + Math.random() * 0.55;
        }
      } else if (f.counterWindowTimer > 0 && dist < 2.8) {
        this.triggerCloseCombat(f);
        f.aiAttackCooldown = 0.85;
      } else if (dist < 2.1 && f.aiCloseCooldown <= 0 && (target.blocking || Math.random() < 0.22)) {
        this.triggerCloseCombat(f);
        f.aiCloseCooldown = 2.0 + Math.random() * 1.6;
        f.aiAttackCooldown = 0.7 + Math.random() * 0.4;
      } else if (stats.throwable && f.ammo > 0 && dist > 6.5 && dist < 15 && Math.random() < 0.03) {
        this.fireProjectileFrom(f, 0.82);
        f.aiAttackCooldown = 1.8;
      } else {
        const heavyChance = f.personality === 'aggressive' ? 0.34 : 0.22;
        const isHeavy = f.stamina > stats.staminaHeavy + 8 && Math.random() < heavyChance;
        this.startMeleeAttack(f, isHeavy);
        f.aiAttackCooldown = Math.max(0.42, 1.1 - f.aggression * 0.38 - f.proficiency * 0.2 - levelDiff * 0.1) + Math.random() * 0.42;
      }
    }
  }

  private selectBestTarget(f: GladiatorEntity): number | null {
    let bestId: number | null = null;
    let bestScore = -Infinity;

    for (const cand of this.fighters) {
      if (!cand.alive || cand.id === f.id) continue;
      const dist = Math.hypot(cand.x - f.x, cand.z - f.z);
      const hpRatio = cand.health / cand.maxHealth;

      let score = 40 - dist * 1.35;
      if (f.personality === 'strategic' || f.personality === 'experienced') {
        score += (1 - hpRatio) * 14;
      }
      if (f.lastAttackerId === cand.id) {
        score += 12;
      }
      if (f.personality === 'cautious' && cand.weapon === 'greatsword') {
        score -= 6;
      }
      score += Math.random() * 6;

      if (score > bestScore) {
        bestScore = score;
        bestId = cand.id;
      }
    }
    return bestId;
  }

  private isValidLivingTarget(id: number | null, selfId: number): boolean {
    if (id === null || id === selfId) return false;
    const t = this.fighters.find((f) => f.id === id);
    return Boolean(t && t.alive);
  }

  private steerAI(f: GladiatorEntity, dirX: number, dirZ: number, speed: number, dt: number): void {
    let sx = dirX;
    let sz = dirZ;

    if (this.arena) {
      for (const p of this.arena.pillars) {
        const ox = f.x - p.x;
        const oz = f.z - p.z;
        const od = Math.hypot(ox, oz) || 0.001;
        const avoidR = p.radius + 1.85;
        if (od < avoidR) {
          const push = (avoidR - od) / avoidR;
          sx += (ox / od) * push * 2.2;
          sz += (oz / od) * push * 2.2;
        }
      }
    }

    const len = Math.hypot(sx, sz) || 1;
    sx /= len;
    sz /= len;
    f.vx = THREE.MathUtils.lerp(f.vx, sx * speed, 1 - Math.exp(-9 * dt));
    f.vz = THREE.MathUtils.lerp(f.vz, sz * speed, 1 - Math.exp(-9 * dt));
  }

  private consumeStamina(f: GladiatorEntity, amount: number): void {
    f.stamina = Math.max(0, f.stamina - amount);
    if (f.stamina <= 0.5) {
      f.exhausted = true;
      f.exhaustedTimer = 1.65;
    }
  }

  private triggerSlowMo(duration: number): void {
    if (!this.settings.controls.slowMotionEnabled || this.slowMoTimer > 0.1) return;
    this.slowMoTimer = duration;
    this.sound.playSlowMoPulse();
  }

  private spawnSwingTrail(f: GladiatorEntity, range: number, sweepAngle: number): void {
    const innerR = Math.max(0.45, range * 0.45);
    const arcGeo = new THREE.RingGeometry(innerR, range * 0.92, 16, 1, -sweepAngle * 0.5, sweepAngle);
    const mat = new THREE.MeshBasicMaterial({
      color: f.isPlayer ? 0xf2d18c : 0xc9b59c,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(arcGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = f.yaw - Math.PI * 0.5;
    mesh.position.set(f.x, 1.18, f.z);
    this.scene.add(mesh);
    this.swingTrails.push({ mesh, mat, life: 0.18, maxLife: 0.18 });
  }

  private showCombatEvent(text: string, duration = 0.95): void {
    this.combatEventText = text;
    this.combatEventTimer = duration;
  }

  private startMeleeAttack(f: GladiatorEntity, isHeavy: boolean): void {
    const stats = WEAPON_STATS[f.weapon];
    const cost = isHeavy ? stats.staminaHeavy : stats.staminaLight;
    if (f.stamina < cost * 0.55) return;
    this.consumeStamina(f, cost);
    f.comboCount = (f.comboCount + 1) % 3;
    f.attackVariant = f.comboCount;
    f.action = isHeavy ? 'heavy' : 'light';
    f.attackIsHeavy = isHeavy;
    f.actionTimer = 0;
    f.actionDuration = ((stats.windup + stats.activeWindow + stats.recovery) * (isHeavy ? 1.24 : 1.0)) / stats.speed;
    f.attackHitIds.clear();
    f.attackDidSwingSound = false;
    if (f.isPlayer) this.battleAttacksAttempted++;
    f.vx += Math.sin(f.yaw) * (isHeavy ? 4.4 : 2.9);
    f.vz += Math.cos(f.yaw) * (isHeavy ? 4.4 : 2.9);
  }

  private triggerCloseCombat(f: GladiatorEntity): void {
    const tr = getTranslations(this.settings.language);
    // Locate nearest opponent directly in front
    let target: GladiatorEntity | null = null;
    let bestD = 2.6;
    const fwdX = Math.sin(f.yaw);
    const fwdZ = Math.cos(f.yaw);
    for (const c of this.fighters) {
      if (!c.alive || c.id === f.id) continue;
      const dx = c.x - f.x;
      const dz = c.z - f.z;
      const d = Math.hypot(dx, dz);
      if (d < bestD && (dx * fwdX + dz * fwdZ) / Math.max(0.01, d) > 0.15) {
        bestD = d;
        target = c;
      }
    }

    // Counterattack right after a successful parry
    if (f.counterWindowTimer > 0 && !f.disarmed && !WEAPON_STATS[f.weapon].ranged) {
      f.counterWindowTimer = 0;
      this.startMeleeAttack(f, true);
      f.actionDuration *= 0.72; // crisp fast riposte
      if (f.isPlayer) this.showCombatEvent(tr.eventCounter, 0.9);
      return;
    }

    let move: 'punch' | 'kick' | 'bash' | 'push' = 'punch';
    if (f.hasShield && !f.disarmed && bestD < 2.45) {
      move = 'bash';
    } else if (target?.blocking && bestD < 2.35) {
      move = 'push';
    } else {
      f.comboCount = (f.comboCount + 1) % 2;
      move = f.comboCount === 1 ? 'kick' : 'punch';
    }

    const stamCost = move === 'bash' ? 16 : move === 'kick' ? 14 : move === 'push' ? 12 : 9;
    if (f.stamina < stamCost * 0.5) return;
    this.consumeStamina(f, stamCost);
    f.action = move;
    f.attackVariant = f.comboCount;
    f.actionTimer = 0;
    f.actionDuration = move === 'bash' ? 0.36 : move === 'kick' ? 0.38 : move === 'push' ? 0.32 : 0.25;
    f.attackHitIds.clear();
    f.attackDidSwingSound = false;
    f.vx += fwdX * (move === 'bash' ? 4.2 : 2.6);
    f.vz += fwdZ * (move === 'bash' ? 4.2 : 2.6);
    const pan = f.isPlayer ? 0 : this.computePan(f.x, f.z);
    this.sound.playBattleGrunt(move === 'bash' || move === 'kick', f.isPlayer ? 0.6 : 0.32, pan);
  }

  private checkCloseCombatHit(attacker: GladiatorEntity, move: 'punch' | 'kick' | 'bash' | 'push'): void {
    const tr = getTranslations(this.settings.language);
    const fwdX = Math.sin(attacker.yaw);
    const fwdZ = Math.cos(attacker.yaw);
    const reach = move === 'kick' || move === 'bash' ? 2.35 : 1.95;

    for (const target of this.fighters) {
      if (!target.alive || target.id === attacker.id || attacker.attackHitIds.has(target.id)) continue;
      if (target.invulnTimer > 0) continue;
      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist > reach) continue;
      if ((dx * fwdX + dz * fwdZ) / dist < 0.22) continue;

      attacker.attackHitIds.add(target.id);
      const nx = dx / dist;
      const nz = dz / dist;
      const pan = target.isPlayer ? 0 : this.computePan(target.x, target.z);

      if (move === 'bash') {
        this.sound.playShieldBash(pan);
        if (attacker.isPlayer) this.showCombatEvent(tr.eventBash, 0.75);
      } else if (move === 'push') {
        this.sound.playPunchKick(false, pan);
        if (attacker.isPlayer) this.showCombatEvent(tr.eventPush, 0.7);
      } else {
        this.sound.playPunchKick(move === 'kick', pan);
        if (attacker.isPlayer) this.showCombatEvent(move === 'kick' ? tr.eventKick : tr.eventPunch, 0.65);
      }

      // Close combat breaks through guard and knocks fighters off balance
      target.blocking = false;
      target.aiming = false;
      target.balanceWobble = Math.min(1, target.balanceWobble + (move === 'bash' || move === 'push' ? 0.9 : 0.45));
      this.consumeStamina(target, move === 'bash' ? 26 : move === 'push' ? 22 : move === 'kick' ? 16 : 9);

      const dmg = move === 'bash' ? 14 : move === 'kick' ? 11 : move === 'push' ? 4 : 8;
      const kb = move === 'push' ? 7.8 : move === 'bash' ? 7.2 : move === 'kick' ? 6.2 : 3.4;
      target.vx += nx * kb;
      target.vz += nz * kb;
      target.health = Math.max(0, target.health - dmg);
      target.damageTaken += dmg;
      target.hitDirX = nx;
      target.hitDirZ = nz;
      target.hitZone = move === 'kick' ? 'legs' : move === 'bash' ? 'head' : 'torso';
      target.lastAttackerId = attacker.id;
      target.lastAttackedTimer = 5.5;
      this.spawnBurst(target.x, 1.25, target.z, 'dust', 4);
      if (attacker.isPlayer) {
        this.battleAttacksLanded++;
        triggerHaptic(move === 'bash' ? 35 : 18, this.settings.controls.haptics);
      }

      // High chance to disarm exhausted/staggered target with bash/kick/push
      const disarmChance =
        !target.disarmed && (move === 'bash' || move === 'kick' || move === 'push')
          ? target.exhausted
            ? 0.55
            : target.stamina < 25
            ? 0.28
            : 0.08
          : 0;
      if (target.health <= 0) {
        this.defeatFighter(target, attacker);
      } else if (Math.random() < disarmChance) {
        this.disarmFighter(target, nx, nz);
      } else {
        target.action = 'hit';
        target.actionTimer = 0;
        target.actionDuration = move === 'bash' || move === 'push' ? 0.42 : 0.26;
      }
    }
  }

  private resolveSwordClash(a: GladiatorEntity, b: GladiatorEntity): void {
    const tr = getTranslations(this.settings.language);
    a.attackHitIds.add(b.id);
    b.attackHitIds.add(a.id);
    a.clashCooldown = 0.45;
    b.clashCooldown = 0.45;

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz) || 1;
    const nx = dx / d;
    const nz = dz / d;

    // Physical separation & resistance so blades never clip through each other
    a.vx = -nx * 4.8;
    a.vz = -nz * 4.8;
    b.vx = nx * 4.8;
    b.vz = nz * 4.8;
    a.balanceWobble = 0.55;
    b.balanceWobble = 0.55;
    a.action = 'clash';
    a.actionTimer = 0;
    a.actionDuration = 0.28;
    b.action = 'clash';
    b.actionTimer = 0;
    b.actionDuration = 0.28;
    a.counterWindowTimer = 0.5;
    b.counterWindowTimer = 0.5;

    const mx = (a.x + b.x) * 0.5;
    const mz = (a.z + b.z) * 0.5;
    this.spawnBurst(mx, 1.38, mz, 'spark', 12);
    const pan = a.isPlayer || b.isPlayer ? 0 : this.computePan(mx, mz);
    this.sound.playSwordClash(pan);

    if (a.isPlayer || b.isPlayer) {
      this.hitStopTimer = 0.05;
      this.showCombatEvent(tr.eventClash, 0.9);
      triggerHaptic([24, 15, 24], this.settings.controls.haptics);
      if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
        this.camShake = Math.min(0.5, this.camShake + 0.2);
      }
    }
  }

  private resolveParry(attacker: GladiatorEntity | null, defender: GladiatorEntity, dirX: number, dirZ: number): void {
    const tr = getTranslations(this.settings.language);
    defender.parryWindowTimer = 0;
    defender.counterWindowTimer = 1.25;
    defender.action = 'parry';
    defender.actionTimer = 0;
    defender.actionDuration = 0.24;
    defender.stamina = Math.min(defender.maxStamina, defender.stamina + 18);

    const pan = defender.isPlayer ? 0 : this.computePan(defender.x, defender.z);
    this.sound.playParryRing(pan);
    this.spawnBurst(defender.x - dirX * 0.4, 1.4, defender.z - dirZ * 0.4, 'spark', 14);

    if (defender.isPlayer) {
      this.battleBlocks++;
      this.triggerSlowMo(0.42);
      this.showCombatEvent(tr.eventParry, 0.95);
      triggerHaptic([18, 12, 32], this.settings.controls.haptics);
      if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
        this.camShake = Math.min(0.45, this.camShake + 0.16);
      }
    }

    if (attacker) {
      attacker.vx -= dirX * 5.2;
      attacker.vz -= dirZ * 5.2;
      attacker.balanceWobble = 0.95;
      this.consumeStamina(attacker, 20);
      if (!attacker.disarmed && (attacker.exhausted || attacker.stamina < 20) && Math.random() < 0.45) {
        this.disarmFighter(attacker, -dirX, -dirZ);
      } else {
        attacker.action = 'hit';
        attacker.actionTimer = 0;
        attacker.actionDuration = 0.52;
      }
    }
  }

  private disarmFighter(target: GladiatorEntity, dirX: number, dirZ: number): void {
    if (target.disarmed) return;
    const tr = getTranslations(this.settings.language);
    target.disarmed = true;
    target.action = 'disarm';
    target.actionTimer = 0;
    target.actionDuration = 0.48;
    target.balanceWobble = 1.0;
    this.spawnDroppedWeapon(
      target.x + dirX * 0.8,
      1.35,
      target.z + dirZ * 0.8,
      target.weapon,
      false,
      Math.max(0, target.ammo)
    );
    const pan = target.isPlayer ? 0 : this.computePan(target.x, target.z);
    this.sound.playDisarmClatter(pan);
    this.showCombatEvent(`${target.name}: ${tr.eventDisarm}`, 1.15);
    if (target.isPlayer) {
      triggerHaptic([30, 20, 40], this.settings.controls.haptics);
    }
  }

  /** Closest distance between 3D line segment A->B and point P. */
  private segmentPointDistSq(ax: number, ay: number, az: number, bx: number, by: number, bz: number, px: number, py: number, pz: number): number {
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const apx = px - ax;
    const apy = py - ay;
    const apz = pz - az;
    const lenSq = abx * abx + aby * aby + abz * abz || 0.0001;
    const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / lenSq));
    const cx = ax + abx * t - px;
    const cy = ay + aby * t - py;
    const cz = az + abz * t - pz;
    return cx * cx + cy * cy + cz * cz;
  }

  /** Real world-space blade-segment collision detection against anatomical hit zones. */
  private checkMeleeHits(attacker: GladiatorEntity): void {
    const stats = WEAPON_STATS[attacker.weapon];
    let hasBladeSeg = false;
    let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;

    if (attacker.rig.weaponMesh && stats.bladeEndOffset > 0.05) {
      attacker.rig.root.updateMatrixWorld(true);
      _v1.set(0, 0, stats.bladeStartOffset);
      _v2.set(0, 0, stats.bladeEndOffset);
      attacker.rig.weaponMesh.localToWorld(_v1);
      attacker.rig.weaponMesh.localToWorld(_v2);
      ax = _v1.x; ay = _v1.y; az = _v1.z;
      bx = _v2.x; by = _v2.y; bz = _v2.z;
      hasBladeSeg = true;
    }

    const fwdX = Math.sin(attacker.yaw);
    const fwdZ = Math.cos(attacker.yaw);
    const range = stats.range * (attacker.attackIsHeavy ? 1.08 : 1.0);
    const cosLimit = Math.cos(stats.sweepAngle * 0.68);

    for (const target of this.fighters) {
      if (!target.alive || target.id === attacker.id || attacker.attackHitIds.has(target.id)) continue;
      if (target.invulnTimer > 0) continue;

      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + 0.85) continue;

      let hitZone: HitZone = 'torso';
      let hitConfirmed = false;

      if (hasBladeSeg) {
        // Check anatomical hit zones against physical blade segment
        const headSq = this.segmentPointDistSq(ax, ay, az, bx, by, bz, target.x, 1.72, target.z);
        const torsoSq = this.segmentPointDistSq(ax, ay, az, bx, by, bz, target.x, 1.22, target.z);
        const legSq = this.segmentPointDistSq(ax, ay, az, bx, by, bz, target.x, 0.52, target.z);
        if (headSq <= 0.42 * 0.42) {
          hitConfirmed = true;
          hitZone = 'head';
        } else if (torsoSq <= 0.52 * 0.52) {
          hitConfirmed = true;
          hitZone = Math.abs(bx - target.x) > 0.34 ? 'arms' : 'torso';
        } else if (legSq <= 0.46 * 0.46) {
          hitConfirmed = true;
          hitZone = 'legs';
        }
      }

      // Generous fallback arc check so fast frames never tunnel through a target
      if (!hitConfirmed && dist <= range + 0.38) {
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
        if (dot >= cosLimit || dist <= 1.15) {
          hitConfirmed = true;
          hitZone = attacker.attackIsHeavy && Math.random() < 0.32 ? 'head' : attacker.attackVariant === 1 ? 'arms' : 'torso';
        }
      }

      if (!hitConfirmed) continue;

      // Interactive Sword Clash when two opposing melee swings collide mid-air
      const targetSwinging =
        (target.action === 'light' || target.action === 'heavy') &&
        !target.disarmed &&
        !WEAPON_STATS[target.weapon].ranged &&
        attacker.clashCooldown <= 0 &&
        target.clashCooldown <= 0;
      if (targetSwinging) {
        const tFwdX = Math.sin(target.yaw);
        const tFwdZ = Math.cos(target.yaw);
        const facingEachOther = (-dx * tFwdX - dz * tFwdZ) / Math.max(0.001, dist) > 0.2;
        if (facingEachOther) {
          this.resolveSwordClash(attacker, target);
          continue;
        }
      }

      attacker.attackHitIds.add(target.id);
      if (attacker.isPlayer) this.battleAttacksLanded++;

      const zoneMult = hitZone === 'head' ? 1.32 : hitZone === 'legs' ? 0.92 : hitZone === 'arms' ? 0.86 : 1.0;
      const baseDmg = (attacker.attackIsHeavy ? stats.heavyDamage : stats.damage) * attacker.attackPower * zoneMult;
      this.applyDamage(
        attacker,
        target,
        baseDmg,
        stats.knockback * (attacker.attackIsHeavy ? 1.4 : 1.0),
        dx / Math.max(0.001, dist),
        dz / Math.max(0.001, dist),
        attacker.attackIsHeavy,
        hitZone
      );
    }
  }

  private applyDamage(
    attacker: GladiatorEntity | null,
    target: GladiatorEntity,
    rawDmg: number,
    knockback: number,
    dirX: number,
    dirZ: number,
    heavy: boolean,
    hitZone: HitZone = 'torso'
  ): void {
    if (!target.alive || this.victoryTriggered) return;

    const player = this.getPlayer();
    const distFromPlayer = player ? Math.hypot(target.x - player.x, target.z - player.z) : 12;
    const volScale = Math.max(0.22, Math.min(1, 1 - distFromPlayer / 32));
    const pan = target.isPlayer ? 0 : this.computePan(target.x, target.z);

    // Check timed Defensive Parry or frontal Block
    const tFwdX = Math.sin(target.yaw);
    const tFwdZ = Math.cos(target.yaw);
    const facingAttacker = -(dirX * tFwdX + dirZ * tFwdZ) > 0.25;
    if (target.parryWindowTimer > 0 && facingAttacker && !target.exhausted && attacker) {
      this.resolveParry(attacker, target, dirX, dirZ);
      return;
    }
    if (target.blocking && facingAttacker && !target.exhausted) {
      const wMit = WEAPON_STATS[target.weapon].blockMitigation;
      const mit = target.hasShield ? Math.max(0.84, wMit + 0.16) : wMit;
      const chip = rawDmg * (1 - mit);
      target.health = Math.max(1, target.health - chip);
      target.damageTaken += chip;
      this.consumeStamina(target, heavy ? 22 : 12);
      target.vx += dirX * knockback * 0.45;
      target.vz += dirZ * knockback * 0.45;
      this.sound.playBlock(target.hasShield, volScale, pan);
      this.spawnBurst(target.x, 1.35, target.z, 'spark', 6);
      if (target.isPlayer) {
        this.battleBlocks++;
        if (heavy) this.triggerSlowMo(0.36);
        triggerHaptic(24, this.settings.controls.haptics);
        if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
          this.camShake = Math.min(0.45, this.camShake + 0.16);
        }
      }
      return;
    }

    const finalDmg = rawDmg * (1 - target.defense);
    target.health = Math.max(0, target.health - finalDmg);
    target.damageTaken += finalDmg;
    target.hitDirX = dirX;
    target.hitDirZ = dirZ;
    target.hitZone = hitZone;
    target.vx += dirX * knockback;
    target.vz += dirZ * knockback;
    if (attacker) {
      target.lastAttackerId = attacker.id;
      target.lastAttackedTimer = 5.5;
    }

    if (target.isPlayer) {
      this.hitFlash = Math.min(0.88, this.hitFlash + (heavy ? 0.68 : 0.42));
      this.sound.playPainReaction(heavy, 0.72, 0, target.voicePitch);
      triggerHaptic(heavy ? [40, 20, 40] : 28, this.settings.controls.haptics);
      if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
        this.camShake = Math.min(0.7, this.camShake + (heavy ? 0.35 : 0.2));
      }
    } else if (attacker?.isPlayer) {
      const tr = getTranslations(this.settings.language);
      this.hitZoneText = tr.hitZones[hitZone];
      this.hitZoneTimer = 0.8;
      if (heavy) this.hitStopTimer = 0.045;
      this.sound.playPainReaction(heavy, target.isBoss ? 0.68 : 0.48, pan, target.voicePitch);
      if (this.arena && heavy && Math.random() < 0.35) this.sound.playCrowdApplause();
      triggerHaptic(heavy ? 32 : 14, this.settings.controls.haptics);
      if (this.settings.controls.cameraShake && !this.settings.controls.reducedMotion) {
        this.camShake = Math.min(0.55, this.camShake + (heavy ? 0.24 : 0.11));
      }
    }

    this.sound.playHit(heavy, volScale, pan);
    this.spawnBurst(
      target.x,
      hitZone === 'head' ? 1.72 : hitZone === 'legs' ? 0.56 : 1.32,
      target.z,
      this.settings.reducedViolence ? 'mild' : 'hit',
      heavy ? 8 : 5
    );
    this.spawnBurst(target.x, 0.25, target.z, 'dust', 4);

    if (target.health <= 0) {
      this.defeatFighter(target, attacker);
    } else if (target.action !== 'dodge') {
      target.action = 'hit';
      target.actionTimer = 0;
      target.actionDuration = heavy ? 0.34 : 0.22;
      target.aiming = false;
    }
  }

  private defeatFighter(target: GladiatorEntity, killer: GladiatorEntity | null): void {
    target.health = 0;
    target.alive = false;
    target.ragdollBlend = 0.05;
    target.action = 'none';
    target.blocking = false;
    target.aiming = false;
    target.rig.hpBarGroup.visible = false;

    const remainingAlive = this.fighters.filter((f) => f.alive).length;
    if (remainingAlive === 1 && !target.isPlayer) {
      this.triggerSlowMo(0.85);
    }

    const pan = target.isPlayer ? 0 : this.computePan(target.x, target.z);
    this.sound.playDefeatFall(pan);
    this.sound.playCrowdCheer(0.85);
    if (this.arena) {
      this.arena.crowdExcitement = Math.min(1.0, this.arena.crowdExcitement + 0.55);
    }
    if (killer) {
      killer.kills += 1;
      if (killer.isPlayer) {
        this.battleWeaponKills[killer.weapon] = (this.battleWeaponKills[killer.weapon] || 0) + 1;
        triggerHaptic([35, 30, 55], this.settings.controls.haptics);
      }
      this.killFeedText = `${killer.name} — ${target.name}`;
      this.killFeedTimer = 3.2;
    } else {
      this.killFeedText = target.name;
      this.killFeedTimer = 3.2;
    }

    if (target.isPlayer) {
      this.lastKilledBy = killer ? killer.name : 'The Arena';
      this.clearAllInputs();
      triggerHaptic([80, 40, 120], this.settings.controls.haptics);
    }

    // Physical weapon drop
    this.spawnDroppedWeapon(
      target.x + (Math.random() - 0.5) * 0.6,
      1.3,
      target.z + (Math.random() - 0.5) * 0.6,
      target.weapon,
      target.hasShield,
      Math.max(0, target.ammo)
    );
    if (target.rig.weaponMesh) target.rig.weaponMesh.visible = false;
    if (target.rig.shieldMesh) target.rig.shieldMesh.visible = false;
  }

  private fireProjectileFrom(f: GladiatorEntity, charge: number): void {
    const stats = WEAPON_STATS[f.weapon];
    if (f.ammo <= 0) return;
    f.ammo -= 1;
    f.action = f.weapon === 'spear' ? 'throw' : 'light';
    f.actionTimer = 0;
    f.actionDuration = 0.32;

    let dirX = Math.sin(f.yaw);
    let dirZ = Math.cos(f.yaw);
    let pitch = 0.08;

    const tgt = f.isPlayer
      ? this.fighters.find((t) => t.id === this.lockedTargetId && t.alive)
      : this.fighters.find((t) => t.id === f.aiTargetId && t.alive);

    if (tgt) {
      const dx = tgt.x - f.x;
      const dz = tgt.z - f.z;
      const d = Math.hypot(dx, dz) || 1;
      dirX = dx / d;
      dirZ = dz / d;
      if (!f.isPlayer) {
        const spread = (1 - f.proficiency) * 0.14;
        const a = Math.atan2(dirX, dirZ) + (Math.random() - 0.5) * spread;
        dirX = Math.sin(a);
        dirZ = Math.cos(a);
      }
      pitch = Math.min(0.28, d * 0.011);
    }

    const kind = f.weapon === 'spear' ? 'spear' : 'arrow';
    const spd = (kind === 'arrow' ? 24 : 18) + charge * (kind === 'arrow' ? 14 : 9);
    const mesh = kind === 'arrow' ? buildArrowMesh() : buildWeaponMesh('spear');
    mesh.position.set(f.x + dirX * 0.7, 1.48, f.z + dirZ * 0.7);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z,
      vx: dirX * spd,
      vy: spd * pitch,
      vz: dirZ * spd,
      ownerId: f.id,
      damage: stats.damage * (0.7 + charge * 0.65) * f.attackPower,
      knockback: kind === 'spear' ? 4.4 : 2.0,
      kind,
      stuck: false,
      life: 6.5,
    });

    if (f.isPlayer) this.battleAttacksAttempted++;
    const pan = f.isPlayer ? 0 : this.computePan(f.x, f.z);
    if (kind === 'arrow') this.sound.playBowRelease(pan);
    else this.sound.playSwing(0.6, pan);

    if (f.weapon === 'spear' && f.ammo <= 0 && f.isPlayer && f.secondaryWeapon) {
      f.weapon = f.secondaryWeapon;
      f.secondaryWeapon = null;
      setRigWeapon(f.rig, f.weapon, f.hasShield);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (pr.stuck) continue;

      pr.vy -= 14.5 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, pr.y, pr.z);
      _v1.set(pr.x + pr.vx, pr.y + pr.vy, pr.z + pr.vz);
      pr.mesh.lookAt(_v1);

      if (pr.y <= 0.12) {
        pr.y = 0.12;
        pr.stuck = true;
        pr.life = Math.min(pr.life, 4);
        this.spawnBurst(pr.x, 0.15, pr.z, 'dust', 3);
        continue;
      }

      if (this.arena) {
        if (Math.hypot(pr.x, pr.z) > this.arena.radius - 0.3) {
          pr.stuck = true;
          pr.life = Math.min(pr.life, 3);
          continue;
        }
        let hitPillar = false;
        for (const pil of this.arena.pillars) {
          if (Math.hypot(pr.x - pil.x, pr.z - pil.z) < pil.radius) {
            pr.stuck = true;
            pr.life = Math.min(pr.life, 3);
            this.spawnBurst(pr.x, pr.y, pr.z, 'dust', 4);
            hitPillar = true;
            break;
          }
        }
        if (hitPillar) continue;
      }

      const owner = this.fighters.find((f) => f.id === pr.ownerId) ?? null;
      for (const f of this.fighters) {
        if (!f.alive || f.id === pr.ownerId || f.invulnTimer > 0) continue;
        if (pr.y < 0.1 || pr.y > 2.2) continue;
        if (Math.hypot(f.x - pr.x, f.z - pr.z) < 0.65) {
          const vl = Math.hypot(pr.vx, pr.vz) || 1;
          const hz: HitZone = pr.y > 1.55 ? 'head' : pr.y < 0.78 ? 'legs' : 'torso';
          if (owner?.isPlayer) {
            this.battleAttacksLanded++;
            const shotDist = Math.hypot(f.x - owner.x, f.z - owner.z);
            if (shotDist >= 11) this.triggerSlowMo(0.45);
          }
          this.applyDamage(owner, f, pr.damage * (hz === 'head' ? 1.3 : 1.0), pr.knockback, pr.vx / vl, pr.vz / vl, pr.kind === 'spear', hz);
          this.scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          break;
        }
      }
    }
  }

  private spawnDroppedWeapon(x: number, y: number, z: number, weapon: WeaponId, hasShield: boolean, ammo: number): void {
    const mesh = buildWeaponMesh(weapon);
    mesh.rotation.set(Math.PI / 2, Math.random() * Math.PI * 2, 0);
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 18),
      new THREE.MeshBasicMaterial({ color: 0xe3b65c, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.05;
    const wrapper = new THREE.Group();
    wrapper.add(mesh, glow);
    wrapper.position.set(x, y, z);
    this.scene.add(wrapper);
    this.droppedWeapons.push({
      mesh: wrapper,
      x,
      y,
      z,
      vx: (Math.random() - 0.5) * 2.8,
      vy: 3.4,
      vz: (Math.random() - 0.5) * 2.8,
      rotVelX: (Math.random() - 0.5) * 6,
      rotVelZ: (Math.random() - 0.5) * 6,
      weapon,
      hasShield,
      ammo,
      settled: false,
      shimmerPhase: Math.random() * Math.PI * 2,
    });
  }

  private updateDroppedWeapons(dt: number): void {
    for (const d of this.droppedWeapons) {
      d.shimmerPhase += dt * 3;
      if (!d.settled) {
        d.vy -= 14 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.mesh.rotation.x += d.rotVelX * dt;
        d.mesh.rotation.z += d.rotVelZ * dt;
        if (d.y <= 0.14) {
          d.y = 0.14;
          if (Math.abs(d.vy) > 1.2) {
            d.vy = -d.vy * 0.35;
            d.vx *= 0.5;
            d.vz *= 0.5;
          } else {
            d.settled = true;
            d.mesh.rotation.x = Math.PI / 2;
            d.mesh.rotation.z = 0;
          }
        }
        d.mesh.position.set(d.x, d.y, d.z);
      } else {
        d.mesh.position.y = 0.14 + Math.sin(d.shimmerPhase) * 0.03;
      }
    }
  }

  private findNearestDroppedWeapon(x: number, z: number, maxDist: number): DroppedWeapon | null {
    let best: DroppedWeapon | null = null;
    let bestD = maxDist;
    for (const d of this.droppedWeapons) {
      const dist = Math.hypot(d.x - x, d.z - z);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  }

  private findNearestRackSlot(x: number, z: number, maxDist: number, requireMelee = false): WeaponRackSlot | null {
    if (!this.arena) return null;
    let best: WeaponRackSlot | null = null;
    let bestD = maxDist;
    for (const slot of this.arena.weaponRacks) {
      if (slot.taken) continue;
      if (requireMelee && slot.weapon === 'bow') continue;
      const dist = Math.hypot(slot.x - x, slot.z - z);
      if (dist < bestD) {
        bestD = dist;
        best = slot;
      }
    }
    return best;
  }

  private performRackPickup(f: GladiatorEntity, slot: WeaponRackSlot): void {
    if (slot.taken) return;
    slot.taken = true;
    slot.mesh.visible = false;
    if (slot.shieldMesh) slot.shieldMesh.visible = false;

    if (f.isPlayer && !f.disarmed) {
      if (!f.secondaryWeapon) {
        f.secondaryWeapon = f.weapon;
      } else {
        this.spawnDroppedWeapon(f.x, 0.7, f.z, f.weapon, false, 0);
      }
    }
    f.weapon = slot.weapon;
    f.disarmed = false;
    if (slot.hasShield) f.hasShield = true;
    if (slot.weapon === 'bow' || slot.weapon === 'spear') {
      f.ammo = Math.max(WEAPON_STATS[slot.weapon].ammoStart, slot.ammo);
    }
    setRigWeapon(f.rig, f.weapon, f.hasShield);
    f.action = 'pickup';
    f.actionTimer = 0;
    f.actionDuration = 0.32;
    this.sound.playPickup();
  }

  private performPickup(f: GladiatorEntity, dw: DroppedWeapon): void {
    const idx = this.droppedWeapons.indexOf(dw);
    if (idx === -1) return;
    this.scene.remove(dw.mesh);
    this.droppedWeapons.splice(idx, 1);

    if (f.isPlayer && !f.disarmed) {
      if (!f.secondaryWeapon) {
        f.secondaryWeapon = f.weapon;
      } else {
        this.spawnDroppedWeapon(f.x, 0.7, f.z, f.weapon, false, 0);
      }
    }
    f.weapon = dw.weapon;
    f.disarmed = false;
    if (dw.hasShield) f.hasShield = true;
    if (dw.weapon === 'bow' || dw.weapon === 'spear') {
      f.ammo = Math.max(WEAPON_STATS[dw.weapon].ammoStart, dw.ammo);
    }
    setRigWeapon(f.rig, f.weapon, f.hasShield);
    f.action = 'pickup';
    f.actionTimer = 0;
    f.actionDuration = 0.3;
    this.sound.playPickup();
  }

  private spawnFootprint(x: number, z: number, yaw: number, side: number): void {
    const offX = -Math.cos(yaw) * 0.16 * side;
    const offZ = Math.sin(yaw) * 0.16 * side;
    if (this.footprints.length >= MAX_FOOTPRINTS) {
      const reuse = this.footprints[this.footprintCursor];
      this.footprintCursor = (this.footprintCursor + 1) % MAX_FOOTPRINTS;
      reuse.mesh.position.set(x + offX, 0.02, z + offZ);
      reuse.mesh.rotation.set(-Math.PI / 2, 0, yaw);
      reuse.life = reuse.maxLife;
      reuse.mat.opacity = 0.55;
      reuse.mesh.visible = true;
      return;
    }
    const mat = new THREE.MeshBasicMaterial({
      map: this.footprintTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const mesh = new THREE.Mesh(this.footprintGeo, mat);
    mesh.position.set(x + offX, 0.02, z + offZ);
    mesh.rotation.set(-Math.PI / 2, 0, yaw);
    this.scene.add(mesh);
    this.footprints.push({ mesh, mat, life: 7.0, maxLife: 7.0 });
  }

  private updateFootprints(dt: number): void {
    for (let i = 0; i < this.footprints.length; i++) {
      const fp = this.footprints[i];
      if (!fp.mesh.visible) continue;
      fp.life -= dt;
      if (fp.life <= 0) {
        fp.mesh.visible = false;
      } else {
        fp.mat.opacity = 0.55 * (fp.life / fp.maxLife);
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, kind: 'spark' | 'dust' | 'hit' | 'mild', count: number): void {
    const n = Math.max(1, Math.round(count * this.settings.graphics.particleQuality));
    const mat = kind === 'spark' ? this.sparkMat : kind === 'dust' ? this.dustPuffMat : kind === 'mild' ? this.hitMatMild : this.hitMat;
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 96) break;
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * (kind === 'dust' ? 2.4 : 5.5),
        vy: (kind === 'dust' ? 0.6 : 1.4) + Math.random() * (kind === 'dust' ? 1.4 : 4.2),
        vz: (Math.random() - 0.5) * (kind === 'dust' ? 2.4 : 5.5),
        life: 0.36 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= 9.8 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.05, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      const s = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
    }
  }

  private resolveArenaBounds(f: GladiatorEntity): void {
    if (!this.arena) return;
    const maxR = this.arena.radius - 1.15;
    const d = Math.hypot(f.x, f.z);
    if (d > maxR) {
      f.x = (f.x / d) * maxR;
      f.z = (f.z / d) * maxR;
    }
    for (const p of this.arena.pillars) {
      const ox = f.x - p.x;
      const oz = f.z - p.z;
      const od = Math.hypot(ox, oz) || 0.001;
      const minD = p.radius + 0.52;
      if (od < minD) {
        f.x = p.x + (ox / od) * minD;
        f.z = p.z + (oz / od) * minD;
      }
    }
  }

  private resolveFighterCollisions(): void {
    const minDist = 0.92;
    for (let i = 0; i < this.fighters.length; i++) {
      const a = this.fighters[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.fighters.length; j++) {
        const b = this.fighters[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < minDist) {
          const overlap = (minDist - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;
        }
      }
    }
  }

  private updateThirdPersonCamera(player: GladiatorEntity, dt: number): void {
    if (player.action === 'wake') {
      const w = player.wakeProgress;
      const eyeY = THREE.MathUtils.lerp(0.35, 1.75, w);
      const fpX = player.x + Math.sin(player.yaw) * 0.25;
      const fpZ = player.z + Math.cos(player.yaw) * 0.25;
      this.camera.position.set(fpX, eyeY, fpZ);
      _v2.set(
        player.x + Math.sin(player.yaw + Math.sin(w * Math.PI * 2) * 0.35) * 12,
        THREE.MathUtils.lerp(0.8, 3.2, w),
        player.z + Math.cos(player.yaw) * 12
      );
      this.camera.lookAt(_v2);
      return;
    }

    const dist = this.settings.controls.cameraDistance * (player.aiming ? 0.72 : 1.0);
    const height = Math.sin(this.camPitch) * dist + 1.55;
    const horiz = Math.cos(this.camPitch) * dist;

    let desiredX = player.x - Math.sin(this.camYaw) * horiz;
    let desiredZ = player.z - Math.cos(this.camYaw) * horiz;
    if (this.arena) {
      const cr = Math.hypot(desiredX, desiredZ);
      const camMax = this.arena.radius - 0.85;
      if (cr > camMax) {
        desiredX = (desiredX / cr) * camMax;
        desiredZ = (desiredZ / cr) * camMax;
      }
    }

    _v3.set(desiredX, Math.max(1.2, height), desiredZ);
    this.camPos.lerp(_v3, 1 - Math.exp(-9.5 * dt));

    const targetY = player.aiming ? 1.62 : 1.48;
    _v2.set(
      player.x + Math.sin(this.camYaw) * (player.aiming ? 2.4 : 0.6),
      targetY,
      player.z + Math.cos(this.camYaw) * (player.aiming ? 2.4 : 0.6)
    );
    this.camTarget.lerp(_v2, 1 - Math.exp(-12 * dt));

    const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake * 0.55 : 0;
    const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake * 0.55 : 0;
    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camTarget);
  }

  private dampAngle(a: number, b: number, lambda: number, dt: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * (1 - Math.exp(-lambda * dt));
  }

  private pushHud(): void {
    const p = this.getPlayer();
    const tr = getTranslations(this.settings.language);
    const aliveCount = this.fighters.filter((f) => f.alive).length;
    const locked = this.lockedTargetId !== null ? this.fighters.find((f) => f.id === this.lockedTargetId && f.alive) ?? null : null;
    const nearDrop = p && p.alive ? this.findNearestDroppedWeapon(p.x, p.z, 2.5) : null;
    const nearRack = p && p.alive ? this.findNearestRackSlot(p.x, p.z, 2.75) : null;
    const enemyWarning = Boolean(
      p &&
        p.alive &&
        this.fighters.some(
          (f) => f.alive && !f.isPlayer && (f.action === 'light' || f.action === 'heavy') && Math.hypot(f.x - p.x, f.z - p.z) < 4.5
        )
    );
    let closeCombatHint: string | null = null;
    if (p && p.alive) {
      if (p.counterWindowTimer > 0) closeCombatHint = tr.eventCounter;
      else if (p.hasShield && !p.disarmed) closeCombatHint = tr.eventBash;
      else if (this.fighters.some((f) => f.alive && !f.isPlayer && f.blocking && Math.hypot(f.x - p.x, f.z - p.z) < 2.5)) {
        closeCombatHint = tr.eventPush;
      } else {
        closeCombatHint = p.comboCount % 2 === 1 ? tr.eventKick : tr.eventPunch;
      }
    }

    const boss = this.fighters.find((f) => f.isBoss && f.alive) ?? null;

    this.callbacks.onHudUpdate({
      health: p ? Math.ceil(p.health) : 0,
      maxHealth: p ? p.maxHealth : 125,
      stamina: p ? Math.round(p.stamina) : 0,
      maxStamina: p ? p.maxStamina : 115,
      weapon: p ? p.weapon : 'gladius',
      secondaryWeapon: p ? p.secondaryWeapon : null,
      hasShield: p ? p.hasShield : false,
      ammo: p ? p.ammo : 0,
      aliveCount,
      totalCount: this.currentLevel.totalGladiators,
      levelId: this.currentLevel.id,
      levelTitle: tr.levels[this.currentLevel.id].title,
      kills: p ? p.kills : 0,
      damageTaken: p ? Math.round(p.damageTaken) : 0,
      elapsed: this.battleElapsed,
      isBlocking: p ? p.blocking : false,
      isParrying: p ? p.parryWindowTimer > 0 : false,
      isAiming: p ? p.aiming : false,
      aimPower: p ? p.aimCharge : 0,
      isExhausted: p ? p.exhausted : false,
      playerDisarmed: p ? p.disarmed : false,
      lockedTargetName: locked ? locked.name : null,
      lockedTargetHealth: locked ? Math.ceil(locked.health) : 0,
      lockedTargetMaxHealth: locked ? locked.maxHealth : 100,
      nearbyPickupWeapon: nearDrop ? nearDrop.weapon : null,
      nearbyRackWeapon: !nearDrop && nearRack ? nearRack.weapon : null,
      closeCombatHint,
      combatEventText: this.combatEventText,
      bannerTitle: this.bannerTitle,
      bannerSubtitle: this.bannerSubtitle,
      subtitleText: this.subtitleText,
      subtitleSpeaker: this.subtitleSpeaker,
      introProgress: this.phase === 'intro' ? Math.min(1, this.introTimer / 21.5) : 0,
      introFade: this.introFade,
      wakeBlur: this.wakeBlur,
      hitFlash: this.hitFlash,
      defeatFade: this.defeatFade,
      slowMoActive: this.slowMoTimer > 0,
      hitZoneText: this.hitZoneText,
      achievementToast: this.achievementToast,
      killFeedText: this.killFeedText,
      enemyWarning,
      replayProgress: this.phase === 'replay' && this.replayDuration > 0 ? Math.min(1, this.replayPlayTime / this.replayDuration) : 0,
      bossName: boss ? tr.bossName : null,
      bossHealth: boss ? Math.ceil(boss.health) : 0,
      bossMaxHealth: boss ? boss.maxHealth : 440,
      bossPhase: boss ? boss.bossPhase : 1,
      endingCardVisible: this.endingCardVisible,
      measuredFps: this.measuredFps,
      actualRenderWidth: this.renderer.domElement.width,
      actualRenderHeight: this.renderer.domElement.height,
    });
  }

  dispose(): void {
    this.destroyed = true;
    this.loadToken++;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.handlePointerDown);
    el.removeEventListener('contextmenu', this.preventCtx);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    el.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.clearWorld();
    if (this.composer) this.composer.dispose();
    this.shadowTex.dispose();
    this.dustTex.dispose();
    this.footprintTex.dispose();
    this.footprintGeo.dispose();
    this.particleGeo.dispose();
    this.sparkMat.dispose();
    this.dustPuffMat.dispose();
    this.hitMat.dispose();
    this.hitMatMild.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (el.parentElement) el.parentElement.removeChild(el);
  }
}
