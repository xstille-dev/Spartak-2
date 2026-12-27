import type {
  AchievementId,
  CareerStats,
  GameSettings,
  GraphicsPreset,
  LevelRecord,
  PlayerCustomization,
  RenderResolution,
  SaveData,
  WeaponId,
} from './types';

const SAVE_KEY = 'spartak_stickman_save_v2';
const LEGACY_SAVE_KEY = 'spartak_stickman_save_v1';

export const PRESET_CONFIG: Record<
  GraphicsPreset,
  {
    resolutionMode: RenderResolution;
    resolutionScale: number;
    shadowQuality: 'off' | 'low' | 'high';
    crowdDensity: number;
    particleQuality: number;
    postProcessing: boolean;
  }
> = {
  low: {
    resolutionMode: '720p',
    resolutionScale: 0.72,
    shadowQuality: 'off',
    crowdDensity: 0.35,
    particleQuality: 0.4,
    postProcessing: false,
  },
  medium: {
    resolutionMode: '1080p',
    resolutionScale: 0.86,
    shadowQuality: 'low',
    crowdDensity: 0.65,
    particleQuality: 0.7,
    postProcessing: false,
  },
  high: {
    resolutionMode: '1080p',
    resolutionScale: 1.0,
    shadowQuality: 'high',
    crowdDensity: 0.9,
    particleQuality: 0.9,
    postProcessing: true,
  },
  ultra: {
    resolutionMode: '2160p',
    resolutionScale: 1.0,
    shadowQuality: 'high',
    crowdDensity: 1.0,
    particleQuality: 1.0,
    postProcessing: true,
  },
};

export function createDefaultStats(): CareerStats {
  const weaponKills: Record<WeaponId, number> = {
    gladius: 0,
    spear: 0,
    bow: 0,
    dagger: 0,
    axe: 0,
    scythe: 0,
    trident: 0,
    greatsword: 0,
  };
  return {
    battlesCompleted: 0,
    victories: 0,
    defeats: 0,
    opponentsDefeated: 0,
    successfulBlocks: 0,
    successfulDodges: 0,
    attacksAttempted: 0,
    attacksLanded: 0,
    totalSurvivalSeconds: 0,
    weaponKills,
  };
}

export function createDefaultCustomization(): PlayerCustomization {
  return {
    helmet: 'thracian',
    cloak: 'crimson',
    armorFinish: 'bronze',
    shield: 'crimson',
  };
}

export function createDefaultSettings(): GameSettings {
  return {
    graphics: {
      preset: 'high',
      targetFps: 60,
      resolutionMode: '1080p',
      resolutionScale: 1.0,
      dynamicResolution: true,
      shadowQuality: 'high',
      crowdDensity: 0.9,
      particleQuality: 0.9,
      postProcessing: true,
    },
    audio: {
      music: 0.55,
      sfx: 0.82,
      voice: 0.85,
      ambience: 0.65,
    },
    controls: {
      buttonScale: 1.0,
      buttonOpacity: 0.84,
      joystickOffsetY: 0,
      actionOffsetY: 0,
      cameraSensitivity: 1.0,
      cameraDistance: 6.2,
      cameraShake: true,
      reducedMotion: false,
      slowMotionEnabled: true,
      haptics: true,
    },
    language: 'en',
    reducedViolence: false,
    showTouchControls: 'auto',
  };
}

export function createDefaultSave(): SaveData {
  return {
    highestUnlocked: 1,
    campaignCompleted: false,
    records: {},
    achievements: [],
    customization: createDefaultCustomization(),
    stats: createDefaultStats(),
    settings: createDefaultSettings(),
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY) || window.localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    const mergedStats = {
      ...defaults.stats,
      ...(parsed.stats ?? {}),
      weaponKills: {
        ...defaults.stats.weaponKills,
        ...(parsed.stats?.weaponKills ?? {}),
      },
    };
    // Enforce strict sequential unlock validity: highestUnlocked can never exceed (completed count + 1) unless sequential
    const records = parsed.records ?? {};
    let validUnlocked = 1;
    for (let i = 1; i <= 13; i++) {
      if (records[i]?.completed) {
        validUnlocked = Math.min(13, i + 1);
      } else {
        break;
      }
    }
    return {
      highestUnlocked: Math.max(1, Math.min(13, validUnlocked)),
      campaignCompleted: Boolean(records[13]?.completed),
      records,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      customization: { ...defaults.customization, ...(parsed.customization ?? {}) },
      stats: mergedStats,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
        graphics: { ...defaults.settings.graphics, ...(parsed.settings?.graphics ?? {}) },
        audio: { ...defaults.settings.audio, ...(parsed.settings?.audio ?? {}) },
        controls: { ...defaults.settings.controls, ...(parsed.settings?.controls ?? {}) },
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getFavoriteWeapon(stats: CareerStats): WeaponId {
  let best: WeaponId = 'gladius';
  let bestKills = -1;
  (Object.keys(stats.weaponKills) as WeaponId[]).forEach((w) => {
    const k = stats.weaponKills[w] || 0;
    if (k > bestKills) {
      bestKills = k;
      best = w;
    }
  });
  return best;
}

export function unlockAchievementList(
  data: SaveData,
  ids: AchievementId[]
): { save: SaveData; newlyUnlocked: AchievementId[] } {
  const existing = new Set(data.achievements);
  const newlyUnlocked: AchievementId[] = [];
  for (const id of ids) {
    if (!existing.has(id)) {
      existing.add(id);
      newlyUnlocked.push(id);
    }
  }
  if (newlyUnlocked.length === 0) {
    return { save: data, newlyUnlocked: [] };
  }
  const next: SaveData = { ...data, achievements: Array.from(existing) };
  persistSaveData(next);
  return { save: next, newlyUnlocked };
}

export interface BattleStatsDelta {
  won: boolean;
  levelId: number;
  duration: number;
  kills: number;
  damageTaken: number;
  blocks: number;
  dodges: number;
  attacksAttempted: number;
  attacksLanded: number;
  weaponKills: Partial<Record<WeaponId, number>>;
  rating?: 'S' | 'A' | 'B' | 'C';
}

export function recordBattleOutcome(
  data: SaveData,
  delta: BattleStatsDelta
): { save: SaveData; newlyUnlocked: AchievementId[] } {
  const nextWeaponKills = { ...data.stats.weaponKills };
  (Object.keys(delta.weaponKills) as WeaponId[]).forEach((w) => {
    nextWeaponKills[w] = (nextWeaponKills[w] || 0) + (delta.weaponKills[w] || 0);
  });

  const nextStats: CareerStats = {
    battlesCompleted: data.stats.battlesCompleted + 1,
    victories: data.stats.victories + (delta.won ? 1 : 0),
    defeats: data.stats.defeats + (delta.won ? 0 : 1),
    opponentsDefeated: data.stats.opponentsDefeated + delta.kills,
    successfulBlocks: data.stats.successfulBlocks + delta.blocks,
    successfulDodges: data.stats.successfulDodges + delta.dodges,
    attacksAttempted: data.stats.attacksAttempted + delta.attacksAttempted,
    attacksLanded: data.stats.attacksLanded + delta.attacksLanded,
    totalSurvivalSeconds: data.stats.totalSurvivalSeconds + delta.duration,
    weaponKills: nextWeaponKills,
  };

  let records = data.records;
  let highestUnlocked = data.highestUnlocked;
  let campaignCompleted = data.campaignCompleted;

  if (delta.won && delta.rating) {
    const rankOrder = { S: 4, A: 3, B: 2, C: 1 };
    const prev = data.records[delta.levelId];
    const updatedRecord: LevelRecord = prev
      ? {
          completed: true,
          bestTime: Math.min(prev.bestTime, delta.duration),
          bestKills: Math.max(prev.bestKills, delta.kills),
          bestDamageTaken: Math.min(prev.bestDamageTaken, delta.damageTaken),
          rating: rankOrder[delta.rating] >= rankOrder[prev.rating] ? delta.rating : prev.rating,
        }
      : {
          completed: true,
          bestTime: delta.duration,
          bestKills: delta.kills,
          bestDamageTaken: delta.damageTaken,
          rating: delta.rating,
        };
    records = { ...data.records, [delta.levelId]: updatedRecord };
    // Strictly unlock ONLY next level on victory
    if (delta.levelId >= highestUnlocked) {
      highestUnlocked = Math.max(highestUnlocked, Math.min(13, delta.levelId + 1));
    }
    campaignCompleted = campaignCompleted || delta.levelId === 13;
  }

  // Evaluate achievements
  const candidates: AchievementId[] = [];
  if (delta.won) candidates.push('first_blood');
  if (delta.won && delta.damageTaken <= 1) candidates.push('unbreakable');
  if (nextStats.weaponKills.spear >= 3) candidates.push('spear_master');
  if (nextStats.weaponKills.bow >= 3) candidates.push('master_archer');
  if (nextStats.weaponKills.scythe >= 3) candidates.push('scythe_reaper');
  if (nextStats.successfulBlocks >= 10) candidates.push('iron_wall');
  if (delta.won && delta.levelId >= 8) candidates.push('last_gladiator');
  if (campaignCompleted) candidates.push('legend_of_rome');

  const baseSave: SaveData = {
    ...data,
    highestUnlocked,
    campaignCompleted,
    records,
    stats: nextStats,
  };
  const { save, newlyUnlocked } = unlockAchievementList(baseSave, candidates);
  if (newlyUnlocked.length === 0) {
    persistSaveData(save);
  }
  return { save, newlyUnlocked };
}

export function isCosmeticUnlocked(
  category: keyof PlayerCustomization,
  id: string,
  save: SaveData
): boolean {
  const completedCount = Object.keys(save.records).filter((k) => save.records[Number(k)]?.completed).length;
  const hasAch = (a: AchievementId) => save.achievements.includes(a);

  if (category === 'helmet') {
    if (id === 'thracian') return true;
    if (id === 'murmillo') return completedCount >= 2;
    if (id === 'gallic') return completedCount >= 5;
    if (id === 'horned') return completedCount >= 8 || hasAch('last_gladiator');
    if (id === 'imperial') return save.campaignCompleted || hasAch('legend_of_rome');
  }
  if (category === 'cloak') {
    if (id === 'crimson' || id === 'none') return true;
    if (id === 'ochre') return completedCount >= 3;
    if (id === 'obsidian') return completedCount >= 6 || hasAch('iron_wall');
    if (id === 'gold') return completedCount >= 10 || save.campaignCompleted;
  }
  if (category === 'armorFinish') {
    if (id === 'bronze') return true;
    if (id === 'iron') return completedCount >= 3;
    if (id === 'obsidian') return completedCount >= 7 || hasAch('unbreakable');
    if (id === 'gold') return save.campaignCompleted || completedCount >= 12;
  }
  if (category === 'shield') {
    if (id === 'crimson') return true;
    if (id === 'dark') return completedCount >= 2;
    if (id === 'bronze') return completedCount >= 5 || hasAch('iron_wall');
    if (id === 'eagle') return completedCount >= 9 || save.campaignCompleted;
  }
  return false;
}
