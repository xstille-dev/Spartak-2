export type WeaponId =
  | 'gladius'
  | 'spear'
  | 'bow'
  | 'dagger'
  | 'axe'
  | 'scythe'
  | 'trident'
  | 'greatsword';

export type ArenaTheme =
  | 'training'
  | 'stone'
  | 'desert'
  | 'sunset'
  | 'underground'
  | 'imperial'
  | 'colosseum';

export type AIPersonality =
  | 'aggressive'
  | 'defensive'
  | 'strategic'
  | 'cautious'
  | 'experienced';

export type AIState =
  | 'idle'
  | 'observe'
  | 'search'
  | 'approach'
  | 'attack'
  | 'defend'
  | 'dodge'
  | 'retreat'
  | 'recover'
  | 'seek_weapon'
  | 'reposition'
  | 'defeated';

export type HitZone = 'head' | 'torso' | 'arms' | 'legs';

export type FacialExpression =
  | 'calm'
  | 'focused'
  | 'anger'
  | 'fear'
  | 'exhausted'
  | 'pain'
  | 'determined'
  | 'victory';

export type HairStyle = 'short' | 'bald' | 'braids' | 'curly' | 'long';
export type BeardStyle = 'none' | 'stubble' | 'full' | 'goatee';

export type GameState =
  | 'INITIALIZING'
  | 'MAIN_MENU'
  | 'LEVEL_SELECT'
  | 'LOADING'
  | 'CINEMATIC'
  | 'PLAYING'
  | 'PAUSED'
  | 'PHOTO_MODE'
  | 'REPLAY'
  | 'PLAYER_DEFEATED'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'CAMPAIGN_COMPLETED';

export type GamePhase =
  | 'menu'
  | 'loading'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'photo'
  | 'replay'
  | 'player_defeated'
  | 'victory'
  | 'defeat'
  | 'ending'
  | 'level_select'
  | 'armory'
  | 'achievements'
  | 'stats'
  | 'settings'
  | 'credits';

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';
export type RenderResolution = '720p' | '1080p' | '1440p' | '2160p';
export type FrameRateTarget = 30 | 60 | 90 | 120;
export type Language = 'en' | 'ru' | 'tg';

export type HelmetStyle = 'thracian' | 'murmillo' | 'gallic' | 'imperial' | 'horned';
export type CloakStyle = 'crimson' | 'gold' | 'obsidian' | 'ochre' | 'none';
export type ArmorFinish = 'bronze' | 'gold' | 'iron' | 'obsidian';
export type ShieldStyle = 'crimson' | 'eagle' | 'bronze' | 'dark';

export interface PlayerCustomization {
  helmet: HelmetStyle;
  cloak: CloakStyle;
  armorFinish: ArmorFinish;
  shield: ShieldStyle;
}

export type AchievementId =
  | 'first_blood'
  | 'unbreakable'
  | 'spear_master'
  | 'master_archer'
  | 'scythe_reaper'
  | 'iron_wall'
  | 'last_gladiator'
  | 'legend_of_rome';

export interface CareerStats {
  battlesCompleted: number;
  victories: number;
  defeats: number;
  opponentsDefeated: number;
  successfulBlocks: number;
  successfulDodges: number;
  attacksAttempted: number;
  attacksLanded: number;
  totalSurvivalSeconds: number;
  weaponKills: Record<WeaponId, number>;
}

export interface WeaponStats {
  id: WeaponId;
  damage: number;
  heavyDamage: number;
  range: number;
  bladeStartOffset: number;
  bladeEndOffset: number;
  speed: number;
  weight: number;
  staminaLight: number;
  staminaHeavy: number;
  windup: number;
  activeWindow: number;
  recovery: number;
  blockMitigation: number;
  ranged: boolean;
  throwable: boolean;
  oneHanded: boolean;
  ammoStart: number;
  knockback: number;
  sweepAngle: number;
}

export interface FighterSpec {
  name: string;
  archetype?: string;
  weapon: WeaponId;
  hasShield: boolean;
  personality: AIPersonality;
  health: number;
  stamina: number;
  speed: number;
  attackPower: number;
  defense: number;
  reactionSpeed: number;
  proficiency: number;
  aggression: number;
  courage: number;
  accentColor: number;
  crestStyle: 'none' | 'mohawk' | 'plume' | 'horns';
  scale?: number;
  isBoss?: boolean;
  skinTone?: number;
  hairStyle?: HairStyle;
  hairColor?: number;
  beardStyle?: BeardStyle;
  buildScale?: number;
  voicePitch?: number;
  armorTier?: 1 | 2 | 3;
}

export interface LevelConfig {
  id: number; // 1..13
  titleKey: string;
  subtitleKey: string;
  theme: ArenaTheme;
  arenaRadius: number;
  totalGladiators: number; // includes Spartak
  pillarCount: number;
  playerWeapon: WeaponId;
  playerSecondaryWeapon: WeaponId;
  playerHasShield: boolean;
  playerAmmo: number;
  extraGroundWeapons: Array<{ weapon: WeaponId; hasShield?: boolean }>;
  enemies: FighterSpec[];
  recommendedRatingSeconds: number;
}

export interface GraphicsSettings {
  preset: GraphicsPreset;
  targetFps: FrameRateTarget;
  resolutionMode: RenderResolution;
  resolutionScale: number; // 0.6..1.0
  dynamicResolution: boolean;
  shadowQuality: 'off' | 'low' | 'high';
  crowdDensity: number; // 0.25..1.0
  particleQuality: number; // 0.25..1.0
  postProcessing: boolean;
}

export interface AudioSettings {
  music: number;
  sfx: number;
  voice: number;
  ambience: number;
}

export interface ControlSettings {
  buttonScale: number;
  buttonOpacity: number;
  joystickOffsetY: number;
  actionOffsetY: number;
  cameraSensitivity: number;
  cameraDistance: number;
  cameraShake: boolean;
  reducedMotion: boolean;
  slowMotionEnabled: boolean;
  haptics: boolean;
}

export interface GameSettings {
  graphics: GraphicsSettings;
  audio: AudioSettings;
  controls: ControlSettings;
  language: Language;
  reducedViolence: boolean;
  showTouchControls: 'auto' | 'on' | 'off';
}

export interface LevelRecord {
  completed: boolean;
  bestTime: number;
  bestKills: number;
  bestDamageTaken: number;
  rating: 'S' | 'A' | 'B' | 'C';
}

export interface SaveData {
  highestUnlocked: number;
  campaignCompleted: boolean;
  records: Record<number, LevelRecord>;
  achievements: AchievementId[];
  customization: PlayerCustomization;
  stats: CareerStats;
  settings: GameSettings;
}

export interface BattleResult {
  levelId: number;
  levelTitle: string;
  duration: number;
  kills: number;
  damageTaken: number;
  remainingHealth: number;
  maxHealth: number;
  blocks: number;
  dodges: number;
  accuracy: number;
  totalEnemies: number;
  rating: 'S' | 'A' | 'B' | 'C';
  isFinalLevel: boolean;
  newAchievements: AchievementId[];
  hasReplay: boolean;
}

export interface DefeatResult {
  levelId: number;
  levelTitle: string;
  defeatedBy: string;
  duration: number;
  kills: number;
  totalEnemies: number;
  rating: 'S' | 'A' | 'B' | 'C';
}

export interface LoadingState {
  levelId: number;
  levelTitle: string;
  progress: number; // 0..1 actual step progress
  stage: string;
  tip: string;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  weapon: WeaponId;
  secondaryWeapon: WeaponId | null;
  hasShield: boolean;
  ammo: number;
  aliveCount: number;
  totalCount: number;
  levelId: number;
  levelTitle: string;
  kills: number;
  damageTaken: number;
  elapsed: number;
  isBlocking: boolean;
  isParrying: boolean;
  isAiming: boolean;
  aimPower: number;
  isExhausted: boolean;
  playerDisarmed: boolean;
  lockedTargetName: string | null;
  lockedTargetHealth: number;
  lockedTargetMaxHealth: number;
  nearbyPickupWeapon: WeaponId | null;
  nearbyRackWeapon: WeaponId | null;
  closeCombatHint: string | null;
  combatEventText: string | null;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  subtitleText: string | null;
  subtitleSpeaker: string | null;
  introProgress: number;
  introFade: number; // 0..1 black eyelid / scene transition curtain
  wakeBlur: number; // 0..1 optical blur while opening eyes
  hitFlash: number;
  defeatFade: number; // 0..1 darkening/desaturation during PLAYER_DEFEATED
  slowMoActive: boolean;
  hitZoneText: string | null;
  achievementToast: AchievementId | null;
  killFeedText: string | null;
  enemyWarning: boolean;
  replayProgress: number; // 0..1 during instant replay
  bossName: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  bossPhase: number;
  endingCardVisible: boolean;
  measuredFps: number;
  actualRenderWidth: number;
  actualRenderHeight: number;
}

export interface ControlInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  attackPressed: boolean;
  heavyPressed: boolean;
  closeCombatPressed: boolean;
  blockHeld: boolean;
  dodgePressed: boolean;
  switchPressed: boolean;
  pickupPressed: boolean;
  lockPressed: boolean;
  aimHeld: boolean;
  aimReleased: boolean;
  camDeltaX: number;
  camDeltaY: number;
}
