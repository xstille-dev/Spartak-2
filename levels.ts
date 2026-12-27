import type { AIPersonality, FighterSpec, LevelConfig, WeaponId } from './types';

const GLADIATOR_NAMES = [
  'Brutus', 'Crixus', 'Vorenus', 'Titus', 'Drusus', 'Marcus', 'Cassius',
  'Oenomaus', 'Aurelius', 'Sextus', 'Nero', 'Gannicus', 'Varro', 'Lucius',
  'Decimus', 'Maximus', 'Flavius', 'Antonius', 'Severus', 'Corvus', 'Valerius',
  'Fabius', 'Rufus', 'Scipio', 'Tiberius', 'Sulla', 'Tarquin', 'Gaius',
];

const ACCENTS = [
  0x2b4d6e, 0x735b2a, 0x4b5c34, 0x5c364c, 0x6e4228,
  0x3d4854, 0x876230, 0x4c3f59, 0x664030, 0x3b5949,
];

const SKIN_TONES = [0xd4a582, 0xc6906a, 0xa8724e, 0x8d5b3c, 0xdec0a4, 0x70452b, 0xbc865f];
const HAIR_COLORS = [0x1c1510, 0x3b2618, 0x573822, 0x26211e, 0x6b4b2d, 0x433b35];
const HAIR_STYLES: Array<NonNullable<FighterSpec['hairStyle']>> = ['short', 'bald', 'braids', 'curly', 'long'];
const BEARD_STYLES: Array<NonNullable<FighterSpec['beardStyle']>> = ['none', 'stubble', 'full', 'goatee'];

function makeEnemy(
  index: number,
  levelId: number,
  weapon: WeaponId,
  personality: AIPersonality,
  hasShield: boolean,
  tierBoost = 0
): FighterSpec {
  const diff = (levelId - 1) / 12; // 0..1 gentle progression
  const crestStyles: FighterSpec['crestStyle'][] = ['none', 'mohawk', 'plume', 'horns'];
  const baseHp = 82 + diff * 36 + tierBoost * 16;
  const baseStam = 90 + diff * 25 + tierBoost * 10;
  const hash = index * 17 + levelId * 31;
  const armorTier: 1 | 2 | 3 = levelId <= 4 ? 1 : levelId <= 9 ? 2 : 3;
  return {
    name: GLADIATOR_NAMES[(index * 5 + levelId * 3) % GLADIATOR_NAMES.length],
    weapon,
    hasShield,
    personality,
    health: Math.round(baseHp),
    stamina: Math.round(baseStam),
    speed: 5.0 + diff * 0.75 + (personality === 'aggressive' ? 0.25 : 0),
    attackPower: 0.74 + diff * 0.32 + tierBoost * 0.08,
    defense: 0.06 + diff * 0.16 + (personality === 'defensive' ? 0.08 : 0),
    reactionSpeed: Math.min(0.92, 0.34 + diff * 0.48 + tierBoost * 0.08),
    proficiency: Math.min(0.95, 0.35 + diff * 0.5 + tierBoost * 0.08),
    aggression:
      personality === 'aggressive'
        ? 0.88
        : personality === 'experienced'
        ? 0.72
        : personality === 'strategic'
        ? 0.62
        : personality === 'defensive'
        ? 0.42
        : 0.36,
    courage:
      personality === 'aggressive'
        ? 0.85
        : personality === 'cautious'
        ? 0.35
        : 0.62 + diff * 0.15,
    accentColor: ACCENTS[(index + levelId * 2) % ACCENTS.length],
    crestStyle: tierBoost > 0 ? 'plume' : crestStyles[(index + levelId) % crestStyles.length],
    scale: 0.94 + ((hash % 9) / 8) * 0.15,
    buildScale: 0.92 + (((hash >> 2) % 7) / 6) * 0.2,
    skinTone: SKIN_TONES[hash % SKIN_TONES.length],
    hairStyle: HAIR_STYLES[(hash + 3) % HAIR_STYLES.length],
    hairColor: HAIR_COLORS[(hash + 5) % HAIR_COLORS.length],
    beardStyle: BEARD_STYLES[(hash + 2) % BEARD_STYLES.length],
    voicePitch: 0.85 + ((hash % 7) / 6) * 0.3,
    armorTier,
  };
}

export const CAMPAIGN_LEVELS: LevelConfig[] = [
  // Level 1 — Awakening: 3 total
  {
    id: 1,
    titleKey: '1',
    subtitleKey: '1',
    theme: 'training',
    arenaRadius: 21,
    totalGladiators: 3,
    pillarCount: 0,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'spear',
    playerHasShield: false,
    playerAmmo: 3,
    extraGroundWeapons: [{ weapon: 'dagger' }, { weapon: 'gladius', hasShield: true }],
    enemies: [
      makeEnemy(0, 1, 'gladius', 'aggressive', false),
      makeEnemy(1, 1, 'dagger', 'cautious', false),
    ],
    recommendedRatingSeconds: 65,
  },
  // Level 2 — First Victory: 4 total
  {
    id: 2,
    titleKey: '2',
    subtitleKey: '2',
    theme: 'training',
    arenaRadius: 22,
    totalGladiators: 4,
    pillarCount: 2,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'spear',
    playerHasShield: true,
    playerAmmo: 3,
    extraGroundWeapons: [{ weapon: 'axe' }, { weapon: 'gladius' }],
    enemies: [
      makeEnemy(0, 2, 'gladius', 'defensive', true),
      makeEnemy(1, 2, 'gladius', 'aggressive', false),
      makeEnemy(2, 2, 'dagger', 'cautious', false),
    ],
    recommendedRatingSeconds: 80,
  },
  // Level 3 — Broken Chains: 5 total (spear combat)
  {
    id: 3,
    titleKey: '3',
    subtitleKey: '3',
    theme: 'stone',
    arenaRadius: 24,
    totalGladiators: 5,
    pillarCount: 2,
    playerWeapon: 'spear',
    playerSecondaryWeapon: 'gladius',
    playerHasShield: false,
    playerAmmo: 4,
    extraGroundWeapons: [{ weapon: 'spear' }, { weapon: 'trident' }],
    enemies: [
      makeEnemy(0, 3, 'spear', 'strategic', false),
      makeEnemy(1, 3, 'spear', 'aggressive', false),
      makeEnemy(2, 3, 'gladius', 'defensive', true),
      makeEnemy(3, 3, 'dagger', 'cautious', false),
    ],
    recommendedRatingSeconds: 95,
  },
  // Level 4 — Blood and Sand: 6 total (personalities)
  {
    id: 4,
    titleKey: '4',
    subtitleKey: '4',
    theme: 'desert',
    arenaRadius: 25,
    totalGladiators: 6,
    pillarCount: 3,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'axe',
    playerHasShield: true,
    playerAmmo: 3,
    extraGroundWeapons: [{ weapon: 'spear' }, { weapon: 'greatsword' }],
    enemies: [
      makeEnemy(0, 4, 'axe', 'aggressive', false),
      makeEnemy(1, 4, 'gladius', 'defensive', true),
      makeEnemy(2, 4, 'spear', 'strategic', false),
      makeEnemy(3, 4, 'dagger', 'cautious', false),
      makeEnemy(4, 4, 'trident', 'experienced', false),
    ],
    recommendedRatingSeconds: 110,
  },
  // Level 5 — Roman Steel: 7 total (shields & defensive)
  {
    id: 5,
    titleKey: '5',
    subtitleKey: '5',
    theme: 'stone',
    arenaRadius: 26,
    totalGladiators: 7,
    pillarCount: 4,
    playerWeapon: 'axe',
    playerSecondaryWeapon: 'gladius',
    playerHasShield: true,
    playerAmmo: 3,
    extraGroundWeapons: [{ weapon: 'greatsword' }, { weapon: 'trident' }],
    enemies: [
      makeEnemy(0, 5, 'gladius', 'defensive', true),
      makeEnemy(1, 5, 'spear', 'defensive', true),
      makeEnemy(2, 5, 'axe', 'aggressive', true),
      makeEnemy(3, 5, 'gladius', 'strategic', true),
      makeEnemy(4, 5, 'trident', 'defensive', false),
      makeEnemy(5, 5, 'dagger', 'cautious', false),
    ],
    recommendedRatingSeconds: 120,
  },
  // Level 6 — Trial of Courage: 8 total (ranged opponents)
  {
    id: 6,
    titleKey: '6',
    subtitleKey: '6',
    theme: 'sunset',
    arenaRadius: 28,
    totalGladiators: 8,
    pillarCount: 4,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'bow',
    playerHasShield: true,
    playerAmmo: 12,
    extraGroundWeapons: [{ weapon: 'bow' }, { weapon: 'spear' }],
    enemies: [
      makeEnemy(0, 6, 'bow', 'cautious', false),
      makeEnemy(1, 6, 'bow', 'strategic', false),
      makeEnemy(2, 6, 'spear', 'aggressive', false),
      makeEnemy(3, 6, 'gladius', 'defensive', true),
      makeEnemy(4, 6, 'axe', 'aggressive', false),
      makeEnemy(5, 6, 'trident', 'experienced', false),
      makeEnemy(6, 6, 'dagger', 'cautious', false),
    ],
    recommendedRatingSeconds: 130,
  },
  // Level 7 — Arena of Fear: 9 total (underground)
  {
    id: 7,
    titleKey: '7',
    subtitleKey: '7',
    theme: 'underground',
    arenaRadius: 27,
    totalGladiators: 9,
    pillarCount: 4,
    playerWeapon: 'trident',
    playerSecondaryWeapon: 'gladius',
    playerHasShield: true,
    playerAmmo: 4,
    extraGroundWeapons: [{ weapon: 'spear' }, { weapon: 'bow' }],
    enemies: [
      makeEnemy(0, 7, 'trident', 'strategic', false),
      makeEnemy(1, 7, 'greatsword', 'aggressive', false),
      makeEnemy(2, 7, 'bow', 'strategic', false),
      makeEnemy(3, 7, 'gladius', 'defensive', true),
      makeEnemy(4, 7, 'spear', 'strategic', true),
      makeEnemy(5, 7, 'dagger', 'aggressive', false),
      makeEnemy(6, 7, 'gladius', 'experienced', true),
      makeEnemy(7, 7, 'axe', 'cautious', false),
    ],
    recommendedRatingSeconds: 135,
  },
  // Level 8 — The Fallen: 10 total
  {
    id: 8,
    titleKey: '8',
    subtitleKey: '8',
    theme: 'desert',
    arenaRadius: 29,
    totalGladiators: 10,
    pillarCount: 4,
    playerWeapon: 'greatsword',
    playerSecondaryWeapon: 'bow',
    playerHasShield: false,
    playerAmmo: 12,
    extraGroundWeapons: [{ weapon: 'gladius', hasShield: true }, { weapon: 'spear' }],
    enemies: [
      makeEnemy(0, 8, 'greatsword', 'experienced', false),
      makeEnemy(1, 8, 'axe', 'aggressive', false),
      makeEnemy(2, 8, 'spear', 'experienced', true),
      makeEnemy(3, 8, 'bow', 'cautious', false),
      makeEnemy(4, 8, 'gladius', 'defensive', true),
      makeEnemy(5, 8, 'trident', 'strategic', false),
      makeEnemy(6, 8, 'dagger', 'aggressive', false),
      makeEnemy(7, 8, 'bow', 'strategic', false),
      makeEnemy(8, 8, 'gladius', 'experienced', true),
    ],
    recommendedRatingSeconds: 145,
  },
  // Level 9 — Wrath of Rome: 11 total
  {
    id: 9,
    titleKey: '9',
    subtitleKey: '9',
    theme: 'sunset',
    arenaRadius: 30,
    totalGladiators: 11,
    pillarCount: 4,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'spear',
    playerHasShield: true,
    playerAmmo: 5,
    extraGroundWeapons: [{ weapon: 'spear' }, { weapon: 'bow' }, { weapon: 'gladius', hasShield: true }],
    enemies: [
      makeEnemy(0, 9, 'greatsword', 'aggressive', false),
      makeEnemy(1, 9, 'gladius', 'defensive', true),
      makeEnemy(2, 9, 'gladius', 'experienced', true),
      makeEnemy(3, 9, 'spear', 'defensive', true),
      makeEnemy(4, 9, 'spear', 'strategic', false),
      makeEnemy(5, 9, 'bow', 'strategic', false),
      makeEnemy(6, 9, 'bow', 'cautious', false),
      makeEnemy(7, 9, 'axe', 'aggressive', true),
      makeEnemy(8, 9, 'dagger', 'strategic', false),
      makeEnemy(9, 9, 'spear', 'experienced', false),
    ],
    recommendedRatingSeconds: 155,
  },
  // Level 10 — Champions of Rome: 12 total
  {
    id: 10,
    titleKey: '10',
    subtitleKey: '10',
    theme: 'imperial',
    arenaRadius: 31,
    totalGladiators: 12,
    pillarCount: 4,
    playerWeapon: 'trident',
    playerSecondaryWeapon: 'bow',
    playerHasShield: true,
    playerAmmo: 14,
    extraGroundWeapons: [{ weapon: 'greatsword' }, { weapon: 'axe' }, { weapon: 'spear' }],
    enemies: [
      makeEnemy(0, 10, 'greatsword', 'experienced', false, 1),
      makeEnemy(1, 10, 'trident', 'experienced', false, 1),
      makeEnemy(2, 10, 'axe', 'aggressive', true),
      makeEnemy(3, 10, 'gladius', 'defensive', true),
      makeEnemy(4, 10, 'spear', 'strategic', true),
      makeEnemy(5, 10, 'bow', 'experienced', false),
      makeEnemy(6, 10, 'bow', 'cautious', false),
      makeEnemy(7, 10, 'dagger', 'aggressive', false),
      makeEnemy(8, 10, 'gladius', 'experienced', true),
      makeEnemy(9, 10, 'axe', 'strategic', false),
      makeEnemy(10, 10, 'spear', 'defensive', true),
    ],
    recommendedRatingSeconds: 165,
  },
  // Level 11 — The Emperor's Game: 13 total
  {
    id: 11,
    titleKey: '11',
    subtitleKey: '11',
    theme: 'imperial',
    arenaRadius: 32,
    totalGladiators: 13,
    pillarCount: 4,
    playerWeapon: 'greatsword',
    playerSecondaryWeapon: 'spear',
    playerHasShield: false,
    playerAmmo: 5,
    extraGroundWeapons: [{ weapon: 'gladius', hasShield: true }, { weapon: 'bow' }, { weapon: 'trident' }],
    enemies: [
      makeEnemy(0, 11, 'greatsword', 'experienced', false, 1),
      makeEnemy(1, 11, 'axe', 'aggressive', true, 1),
      makeEnemy(2, 11, 'trident', 'experienced', false, 1),
      makeEnemy(3, 11, 'gladius', 'defensive', true),
      makeEnemy(4, 11, 'gladius', 'strategic', true),
      makeEnemy(5, 11, 'spear', 'experienced', true),
      makeEnemy(6, 11, 'bow', 'strategic', false),
      makeEnemy(7, 11, 'bow', 'experienced', false),
      makeEnemy(8, 11, 'dagger', 'aggressive', false),
      makeEnemy(9, 11, 'axe', 'strategic', false),
      makeEnemy(10, 11, 'spear', 'defensive', false),
      makeEnemy(11, 11, 'trident', 'cautious', false),
    ],
    recommendedRatingSeconds: 175,
  },
  // Level 12 — Road to Freedom: 15 total
  {
    id: 12,
    titleKey: '12',
    subtitleKey: '12',
    theme: 'colosseum',
    arenaRadius: 34,
    totalGladiators: 15,
    pillarCount: 6,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'bow',
    playerHasShield: true,
    playerAmmo: 16,
    extraGroundWeapons: [{ weapon: 'greatsword' }, { weapon: 'spear' }, { weapon: 'axe' }, { weapon: 'trident' }],
    enemies: [
      makeEnemy(0, 12, 'greatsword', 'experienced', false, 1),
      makeEnemy(1, 12, 'trident', 'experienced', false, 1),
      makeEnemy(2, 12, 'axe', 'aggressive', true, 1),
      makeEnemy(3, 12, 'gladius', 'defensive', true),
      makeEnemy(4, 12, 'gladius', 'strategic', true),
      makeEnemy(5, 12, 'spear', 'experienced', true),
      makeEnemy(6, 12, 'spear', 'strategic', false),
      makeEnemy(7, 12, 'bow', 'experienced', false),
      makeEnemy(8, 12, 'bow', 'cautious', false),
      makeEnemy(9, 12, 'bow', 'strategic', false),
      makeEnemy(10, 12, 'dagger', 'aggressive', false),
      makeEnemy(11, 12, 'axe', 'defensive', true),
      makeEnemy(12, 12, 'trident', 'strategic', false),
      makeEnemy(13, 12, 'gladius', 'aggressive', true),
    ],
    recommendedRatingSeconds: 195,
  },
  // Level 13 — Legend of Spartak: 1v1 Final Boss Battle against TITAN OF ROME
  {
    id: 13,
    titleKey: '13',
    subtitleKey: '13',
    theme: 'colosseum',
    arenaRadius: 34,
    totalGladiators: 2,
    pillarCount: 4,
    playerWeapon: 'gladius',
    playerSecondaryWeapon: 'spear',
    playerHasShield: true,
    playerAmmo: 6,
    extraGroundWeapons: [
      { weapon: 'gladius', hasShield: true },
      { weapon: 'spear' },
      { weapon: 'bow' },
      { weapon: 'dagger' },
      { weapon: 'greatsword' },
    ],
    enemies: [
      {
        name: 'TITAN OF ROME',
        archetype: 'Final Boss',
        weapon: 'greatsword',
        hasShield: false,
        personality: 'experienced',
        health: 440,
        stamina: 165,
        speed: 4.55,
        attackPower: 1.24,
        defense: 0.24,
        reactionSpeed: 0.76,
        proficiency: 0.88,
        aggression: 0.86,
        courage: 1.0,
        accentColor: 0x3b1512,
        crestStyle: 'horns',
        scale: 1.92,
        buildScale: 1.24,
        isBoss: true,
        skinTone: 0x8f6244,
        hairStyle: 'bald',
        hairColor: 0x1b1411,
        beardStyle: 'full',
        voicePitch: 0.58,
        armorTier: 3,
      },
    ],
    recommendedRatingSeconds: 180,
  },
];

export function getLevelConfig(id: number): LevelConfig {
  return CAMPAIGN_LEVELS[Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, id - 1))];
}
