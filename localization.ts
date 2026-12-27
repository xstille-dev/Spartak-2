import type { AchievementId, Language, WeaponId } from './types';

export interface Translations {
  gameTitle: string;
  gameSubtitle: string;
  gameSlogan: string;
  menuNewGame: string;
  menuContinue: string;
  menuLevelSelect: string;
  menuArmory: string;
  menuAchievements: string;
  menuStats: string;
  menuSettings: string;
  menuCredits: string;
  back: string;
  resume: string;
  restart: string;
  retry: string;
  tryAgain: string;
  mainMenu: string;
  nextLevel: string;
  replay: string;
  instantReplay: string;
  photoMode: string;
  pause: string;
  skip: string;
  shareVictory: string;
  gladiatorsAlive: string;
  levelLabel: string;
  victoryTitle: string;
  victorySubtitle: string;
  defeatTitle: string;
  defeatSubtitle: string;
  legendBorn: string;
  campaignCompleted: string;
  statDuration: string;
  statDefeated: string;
  statDefeatedBy: string;
  statDamage: string;
  statRemainingHealth: string;
  statRating: string;
  statBlocks: string;
  statDodges: string;
  statAccuracy: string;
  statBattles: string;
  statVictories: string;
  statDefeats: string;
  statFavWeapon: string;
  statTotalTime: string;
  locked: string;
  completed: string;
  bestTime: string;
  fightersLabel: string;
  announcerName: string;
  spartakName: string;
  announcerLine: string;
  introLines: string[];
  endingLines: string[];
  sceneLabels: string[];
  pickupPrompt: string;
  controlsHint: string;
  settingsGraphics: string;
  settingsAudio: string;
  settingsControls: string;
  settingsGeneral: string;
  presetLabel: string;
  presetLow: string;
  presetMedium: string;
  presetHigh: string;
  presetUltra: string;
  fpsTarget: string;
  resolutionMode: string;
  resolutionScale: string;
  dynamicResolution: string;
  postProcessing: string;
  shadowQuality: string;
  crowdDensity: string;
  particleQuality: string;
  musicVolume: string;
  sfxVolume: string;
  voiceVolume: string;
  ambienceVolume: string;
  cameraSensitivity: string;
  cameraDistance: string;
  cameraShake: string;
  slowMotion: string;
  reducedMotion: string;
  haptics: string;
  buttonSize: string;
  buttonOpacity: string;
  touchControls: string;
  language: string;
  reducedViolence: string;
  resetProgress: string;
  resetConfirm: string;
  screenshot4k: string;
  actualResolution: string;
  loadingTips: string[];
  creditsBody: string[];
  weapons: Record<WeaponId, string>;
  hitZones: { head: string; torso: string; arms: string; legs: string };
  achievements: Record<AchievementId, { title: string; desc: string }>;
  armoryCategories: { helmet: string; cloak: string; armorFinish: string; shield: string };
  armoryItems: Record<string, string>;
  levels: Record<number, { title: string; subtitle: string }>;
  arenas: Record<string, string>;
  btnAttack: string;
  btnHeavy: string;
  btnClose: string;
  btnBlock: string;
  btnDodge: string;
  btnSwitch: string;
  btnPickup: string;
  btnLock: string;
  btnAim: string;
  eventClash: string;
  eventParry: string;
  eventDisarm: string;
  eventCounter: string;
  eventPunch: string;
  eventKick: string;
  eventBash: string;
  eventPush: string;
  eventGrab: string;
  eventStomp: string;
  bossName: string;
  bossPhase2: string;
  bossPhase3: string;
  championLine: string;
  returnHomeNarration: string;
  freedomEarned: string;
  campaignProgressEnd: string;
  theEnd: string;
  rackPrompt: string;
  disarmedText: string;
  exhausted: string;
  shieldEquipped: string;
  finalDuel: string;
  crowdChant: string;
  photoHint: string;
  photoHideHud: string;
  photoShowHud: string;
  photoCapture: string;
  photoExit: string;
  replayTitle: string;
  replayExit: string;
  achievementUnlocked: string;
  on: string;
  off: string;
  auto: string;
}

const EN: Translations = {
  gameTitle: 'SPARTAK STICKMAN',
  gameSubtitle: 'Rise of the Gladiator',
  gameSlogan: 'Born Free. Enslaved. Forced to Fight.',
  menuNewGame: 'NEW GAME',
  menuContinue: 'CONTINUE',
  menuLevelSelect: 'LEVEL SELECT',
  menuArmory: 'ARMORY',
  menuAchievements: 'ACHIEVEMENTS',
  menuStats: 'STATISTICS',
  menuSettings: 'SETTINGS',
  menuCredits: 'CREDITS',
  back: 'BACK',
  resume: 'RESUME',
  restart: 'RESTART LEVEL',
  retry: 'TRY AGAIN',
  tryAgain: 'TRY AGAIN',
  mainMenu: 'MAIN MENU',
  nextLevel: 'NEXT LEVEL',
  replay: 'REPLAY',
  instantReplay: 'INSTANT REPLAY',
  photoMode: 'PHOTO MODE',
  pause: 'PAUSE',
  skip: 'SKIP',
  shareVictory: 'SHARE VICTORY',
  gladiatorsAlive: 'GLADIATORS ALIVE',
  levelLabel: 'LEVEL',
  victoryTitle: 'VICTORY',
  victorySubtitle: 'The arena remembers your name.',
  defeatTitle: 'YOU HAVE FALLEN',
  defeatSubtitle: 'Rome has claimed another gladiator.',
  legendBorn: 'THE LEGEND IS BORN',
  campaignCompleted: 'CAMPAIGN COMPLETED',
  statDuration: 'Battle Duration',
  statDefeated: 'Opponents Defeated',
  statDefeatedBy: 'Defeated By',
  statDamage: 'Damage Received',
  statRemainingHealth: 'Remaining Health',
  statRating: 'Performance Rating',
  statBlocks: 'Successful Blocks',
  statDodges: 'Successful Dodges',
  statAccuracy: 'Attack Accuracy',
  statBattles: 'Battles Completed',
  statVictories: 'Victories',
  statDefeats: 'Defeats',
  statFavWeapon: 'Favorite Weapon',
  statTotalTime: 'Total Survival Time',
  locked: 'Locked',
  completed: 'Cleared',
  bestTime: 'Best',
  fightersLabel: 'fighters',
  announcerName: 'Roman Announcer',
  spartakName: 'Spartak',
  announcerLine: 'Gladiators! Let the games begin!',
  introLines: [
    'I remember the days when I was free.',
    'The mountains were my home. My family was my world.',
    'I believed those days would last forever.',
    'Then Rome came. In a single day, everything changed.',
    'They took my freedom. They took my home.',
    'They called me a slave. They believed I belonged to them.',
    'But my spirit was never theirs.',
    'They locked me in darkness.',
    'I did not know whether I would see the sun again.',
  ],
  endingLines: [
    'They took my freedom.',
    'They turned me into a slave.',
    'They forced me to fight.',
    'But they could never defeat my spirit.',
    'I entered this arena as a prisoner.',
    'I leave it as a free man.',
  ],
  sceneLabels: [
    'Scene I — Freedom',
    'Scene II — The Arrival of Rome',
    'Scene III — Slavery',
    'Scene IV — Rebellion and Prison',
    'Scene V — Opening His Eyes',
  ],
  pickupPrompt: 'Pick Up',
  controlsHint: 'WASD Move · Drag Look · LMB Attack · RMB Block/Parry · F Heavy · C Close · Space Dodge · Q Switch · E Pick Up · Tab Lock',
  settingsGraphics: 'Graphics',
  settingsAudio: 'Audio',
  settingsControls: 'Controls',
  settingsGeneral: 'General',
  presetLabel: 'Graphics Preset',
  presetLow: 'LOW',
  presetMedium: 'MEDIUM',
  presetHigh: 'HIGH',
  presetUltra: 'ULTRA',
  fpsTarget: 'Target Frame Rate',
  resolutionMode: 'Render Resolution',
  resolutionScale: 'Resolution Scale',
  dynamicResolution: 'Dynamic Resolution Scaling',
  postProcessing: 'Cinematic Bloom',
  shadowQuality: 'Shadow Quality',
  crowdDensity: 'Crowd Density',
  particleQuality: 'Particle Quality',
  musicVolume: 'Music Volume',
  sfxVolume: 'Effects Volume',
  voiceVolume: 'Voice Volume',
  ambienceVolume: 'Ambience Volume',
  cameraSensitivity: 'Camera Sensitivity',
  cameraDistance: 'Camera Distance',
  cameraShake: 'Camera Shake',
  slowMotion: 'Cinematic Slow Motion',
  reducedMotion: 'Reduced Motion',
  haptics: 'Haptic Feedback',
  buttonSize: 'Button Size',
  buttonOpacity: 'Button Opacity',
  touchControls: 'Touch Controls',
  language: 'Language',
  reducedViolence: 'Reduced Violence',
  resetProgress: 'Reset Campaign Progress',
  resetConfirm: 'Tap Again to Reset',
  screenshot4k: 'Save 4K Screenshot',
  actualResolution: 'Actual Render',
  loadingTips: [
    'Other gladiators fight each other — let them weaken rivals before striking.',
    'Hold Block against incoming strikes, then counter while enemies recover.',
    'Heavy attacks break through guard stances and knock opponents off balance.',
    'Dodge rolling grants brief invulnerability frames against swings and arrows.',
    'Fallen warriors drop their weapons on the sand — pick them up anytime.',
    'Manage your stamina: fighting while exhausted leaves you vulnerable.',
  ],
  creditsBody: [
    'SPARTAK STICKMAN: Rise of the Gladiator',
    'Version 1.0.0 — Offline Historical Action Survival',
    '3D Engine: Three.js WebGL with Procedural PBR Surface Maps',
    'Audio: Original Procedural Web Audio Spatial Synthesizer',
    'AI: Independent Free-For-All Utility Combat Architecture',
    'Android Package Target: com.spartakstudio.spartakstickman',
  ],
  weapons: {
    gladius: 'Gladius',
    spear: 'Long Spear',
    bow: 'War Bow',
    dagger: 'Dagger',
    axe: 'Battle Axe',
    scythe: 'War Scythe',
    trident: 'Trident',
    greatsword: 'Two-Handed Sword',
  },
  hitZones: { head: 'HEAD', torso: 'TORSO', arms: 'ARM', legs: 'LEG' },
  achievements: {
    first_blood: { title: 'FIRST BLOOD', desc: 'Win your first arena battle.' },
    unbreakable: { title: 'UNBREAKABLE', desc: 'Win a battle taking almost no damage.' },
    spear_master: { title: 'SPEAR MASTER', desc: 'Defeat 3 gladiators with the spear.' },
    master_archer: { title: 'MASTER ARCHER', desc: 'Defeat 3 gladiators with the bow.' },
    scythe_reaper: { title: 'SCYTHE REAPER', desc: 'Defeat 3 gladiators with the war scythe.' },
    iron_wall: { title: 'IRON WALL', desc: 'Block 10 incoming gladiator strikes.' },
    last_gladiator: { title: 'LAST GLADIATOR', desc: 'Survive Level 8 or higher.' },
    legend_of_rome: { title: 'LEGEND OF ROME', desc: 'Complete all 13 campaign levels.' },
  },
  armoryCategories: {
    helmet: 'Helmets',
    cloak: 'Cloaks',
    armorFinish: 'Armor Finish',
    shield: 'Shields',
  },
  armoryItems: {
    thracian: 'Thracian Plume',
    murmillo: 'Murmillo Crest (2 Wins)',
    gallic: 'Gallic Guard (5 Wins)',
    horned: 'Horned Champion (8 Wins)',
    imperial: 'Imperial Crown (Level 13)',
    crimson: 'Spartak Crimson',
    none: 'No Cloak',
    ochre: 'Desert Ochre (3 Wins)',
    obsidian: 'Obsidian (6 Wins)',
    gold: 'Royal Gold (10 Wins)',
    bronze: 'Burnished Bronze',
    iron: 'Forged Iron (3 Wins)',
    dark: 'Dark Legion (2 Wins)',
    eagle: 'Roman Eagle (9 Wins)',
  },
  levels: {
    1: { title: 'Awakening', subtitle: 'Your first stand on the sand' },
    2: { title: 'First Victory', subtitle: 'Steel meets steel in the pit' },
    3: { title: 'Broken Chains', subtitle: 'Spears strike from beyond reach' },
    4: { title: 'Blood and Sand', subtitle: 'Every warrior fights alone' },
    5: { title: 'Roman Steel', subtitle: 'Walls of iron and scutum shields' },
    6: { title: 'Trial of Courage', subtitle: 'Arrows darken the sunset sky' },
    7: { title: 'Arena of Fear', subtitle: 'Torchlight inside the ancient pit' },
    8: { title: 'The Fallen', subtitle: 'Veterans circle in the dust' },
    9: { title: 'Wrath of Rome', subtitle: 'Honor dies before dusk' },
    10: { title: 'Champions of Rome', subtitle: 'Masters of every ancient blade' },
    11: { title: "The Emperor's Game", subtitle: 'Royal blood demands a spectacle' },
    12: { title: 'Road to Freedom', subtitle: 'Fifteen enter, one endures' },
    13: { title: 'Legend of Spartak', subtitle: 'One-versus-one against the Titan of Rome' },
  },
  arenas: {
    training: 'Training Arena',
    stone: 'Ancient Stone Arena',
    desert: 'Desert Arena',
    sunset: 'Sunset Arena',
    underground: 'Torchlit Stone Pit',
    imperial: 'Imperial Arena',
    colosseum: 'Grand Colosseum',
  },
  btnAttack: 'ATK',
  btnHeavy: 'HVY',
  btnClose: 'CLS',
  btnBlock: 'BLK',
  btnDodge: 'DGE',
  btnSwitch: 'WPN',
  btnPickup: 'GET',
  btnLock: 'LCK',
  btnAim: 'AIM',
  eventClash: 'SWORD CLASH',
  eventParry: 'PARRY',
  eventDisarm: 'DISARMED',
  eventCounter: 'COUNTER',
  eventPunch: 'PUNCH',
  eventKick: 'KICK',
  eventBash: 'BASH',
  eventPush: 'PUSH',
  eventGrab: 'GRAB',
  eventStomp: 'QUAKE',
  bossName: 'TITAN OF ROME',
  bossPhase2: 'THE TITAN ENRAGES',
  bossPhase3: 'FINAL WRATH',
  championLine: 'SPARTAK! THE CHAMPION OF ROME!',
  returnHomeNarration: 'They took my freedom, but they could never take my spirit. I entered Rome as a slave. I leave as a free man.',
  freedomEarned: 'FREEDOM EARNED',
  campaignProgressEnd: 'CAMPAIGN COMPLETED — 13/13',
  theEnd: 'THE END',
  rackPrompt: 'Weapon Rack',
  disarmedText: 'UNARMED',
  exhausted: 'EXHAUSTED',
  shieldEquipped: 'Shield',
  finalDuel: 'FINAL DUEL',
  crowdChant: 'SPARTAK! SPARTAK!',
  photoHint: 'Drag to orbit · Adjust distance · Save high-resolution screenshot',
  photoHideHud: 'Hide Controls',
  photoShowHud: 'Show Controls',
  photoCapture: 'Capture PNG',
  photoExit: 'Exit Photo Mode',
  replayTitle: 'INSTANT REPLAY',
  replayExit: 'Skip Replay',
  achievementUnlocked: 'ACHIEVEMENT UNLOCKED',
  on: 'ON',
  off: 'OFF',
  auto: 'AUTO',
};

const RU: Translations = {
  gameTitle: 'SPARTAK STICKMAN',
  gameSubtitle: 'Восхождение Гладиатора',
  gameSlogan: 'Рождён свободным. Порабощён. Вынужден сражаться.',
  menuNewGame: 'НОВАЯ ИГРА',
  menuContinue: 'ПРОДОЛЖИТЬ',
  menuLevelSelect: 'ВЫБОР УРОВНЯ',
  menuArmory: 'ОРУЖЕЙНАЯ',
  menuAchievements: 'ДОСТИЖЕНИЯ',
  menuStats: 'СТАТИСТИКА',
  menuSettings: 'НАСТРОЙКИ',
  menuCredits: 'АВТОРЫ',
  back: 'НАЗАД',
  resume: 'ПРОДОЛЖИТЬ',
  restart: 'ЗАНОВО',
  retry: 'ПОПРОБОВАТЬ СНОВА',
  tryAgain: 'ПОПРОБОВАТЬ СНОВА',
  mainMenu: 'ГЛАВНОЕ МЕНЮ',
  nextLevel: 'СЛЕДУЮЩИЙ УРОВЕНЬ',
  replay: 'ПЕРЕИГРАТЬ',
  instantReplay: 'ПОВТОР БОЯ',
  photoMode: 'ФОТОРЕЖИМ',
  pause: 'ПАУЗА',
  skip: 'ПРОПУСТИТЬ',
  shareVictory: 'ПОДЕЛИТЬСЯ',
  gladiatorsAlive: 'ГЛАДИАТОРЫ В ЖИВЫХ',
  levelLabel: 'УРОВЕНЬ',
  victoryTitle: 'ПОБЕДА',
  victorySubtitle: 'Арена запомнит твоё имя.',
  defeatTitle: 'ВЫ ПАЛИ',
  defeatSubtitle: 'Рим забрал ещё одного гладиатора.',
  legendBorn: 'ЛЕГЕНДА РОДИЛАСЬ',
  campaignCompleted: 'КАМПАНИЯ ЗАВЕРШЕНА',
  statDuration: 'Время боя',
  statDefeated: 'Повержено противников',
  statDefeatedBy: 'Побеждён кем',
  statDamage: 'Полученный урон',
  statRemainingHealth: 'Оставшееся здоровье',
  statRating: 'Оценка боя',
  statBlocks: 'Успешные блоки',
  statDodges: 'Успешные уклонения',
  statAccuracy: 'Точность ударов',
  statBattles: 'Завершено боёв',
  statVictories: 'Победы',
  statDefeats: 'Поражения',
  statFavWeapon: 'Любимое оружие',
  statTotalTime: 'Общее время в боях',
  locked: 'Закрыто',
  completed: 'Пройдено',
  bestTime: 'Рекорд',
  fightersLabel: 'бойцов',
  announcerName: 'Римский глашатай',
  spartakName: 'Спартак',
  announcerLine: 'Гладиаторы! Да начнутся игры!',
  introLines: [
    'Я помню дни, когда был свободен.',
    'Горы были моим домом. Моя семья — моим миром.',
    'Я верил, что эти дни продлятся вечно.',
    'Но пришёл Рим. В один день всё изменилось.',
    'Они отняли мою свободу. Они отняли мой дом.',
    'Они называли меня рабом. Думали, я принадлежу им.',
    'Но мой дух никогда им не принадлежал.',
    'Они бросили меня во тьму.',
    'Я не знал, увижу ли я снова солнце.',
  ],
  endingLines: [
    'Они отняли мою свободу.',
    'Они превратили меня в раба.',
    'Они заставили меня сражаться.',
    'Но они так и не сломили мой дух.',
    'Я вошёл на эту арену пленником.',
    'Я покидаю её свободным человеком.',
  ],
  sceneLabels: [
    'Сцена I — Свобода',
    'Сцена II — Приход Рима',
    'Сцена III — Рабство',
    'Сцена IV — Бунт и темница',
    'Сцена V — Пробуждение',
  ],
  pickupPrompt: 'Подобрать',
  controlsHint: 'WASD Движение · Мышь Камера · ЛКМ Удар · ПКМ Блок/Парир · F Тяжёлый · C Ближний · Space Уклонение · Q Смена · E Взять · Tab Захват',
  settingsGraphics: 'Графика',
  settingsAudio: 'Звук',
  settingsControls: 'Управление',
  settingsGeneral: 'Общие',
  presetLabel: 'Качество графики',
  presetLow: 'НИЗКОЕ',
  presetMedium: 'СРЕДНЕЕ',
  presetHigh: 'ВЫСОКОЕ',
  presetUltra: 'УЛЬТРА',
  fpsTarget: 'Целевой FPS',
  resolutionMode: 'Разрешение рендера',
  resolutionScale: 'Масштаб разрешения',
  dynamicResolution: 'Динамическое разрешение',
  postProcessing: 'Кинематографичный bloom',
  shadowQuality: 'Качество теней',
  crowdDensity: 'Плотность толпы',
  particleQuality: 'Качество частиц',
  musicVolume: 'Музыка',
  sfxVolume: 'Эффекты',
  voiceVolume: 'Голос',
  ambienceVolume: 'Окружение',
  cameraSensitivity: 'Чувствительность камеры',
  cameraDistance: 'Дистанция камеры',
  cameraShake: 'Тряска камеры',
  slowMotion: 'Замедление времени',
  reducedMotion: 'Снижение движения',
  haptics: 'Виброотклик',
  buttonSize: 'Размер кнопок',
  buttonOpacity: 'Прозрачность кнопок',
  touchControls: 'Сенсорное управление',
  language: 'Язык',
  reducedViolence: 'Сниженное насилие',
  resetProgress: 'Сбросить прогресс кампании',
  resetConfirm: 'Нажмите снова для сброса',
  screenshot4k: 'Снимок 4K',
  actualResolution: 'Рендер',
  loadingTips: [
    'Другие гладиаторы сражаются друг с другом — дайте им ослабить соперников.',
    'Удерживайте блок против ударов и контратакуйте во время восстановления врага.',
    'Тяжёлые удары пробивают защиту и сбивают равновесие.',
    'Перекат даёт краткую неуязвимость против ударов и стрел.',
    'Павшие воины роняют оружие на песок — его можно подобрать.',
    'Следите за выносливостью: бой при истощении крайне опасен.',
  ],
  creditsBody: [
    'SPARTAK STICKMAN: Восхождение Гладиатора',
    'Версия 1.0.0 — Оффлайн исторический экшн на выживание',
    '3D-движок: Three.js WebGL с процедурными PBR-картами',
    'Аудио: Процедурный пространственный Web Audio синтезатор',
    'ИИ: Независимая боевая система «каждый сам за себя»',
    'Пакет Android: com.spartakstudio.spartakstickman',
  ],
  weapons: {
    gladius: 'Гладиус',
    spear: 'Длинное копьё',
    bow: 'Лук и стрелы',
    dagger: 'Кинжал',
    axe: 'Боевой топор',
    scythe: 'Боевая коса',
    trident: 'Трезубец',
    greatsword: 'Двуручный меч',
  },
  hitZones: { head: 'ГОЛОВА', torso: 'ТОРC', arms: 'РУКА', legs: 'НОГА' },
  achievements: {
    first_blood: { title: 'ПЕРВАЯ КРОВЬ', desc: 'Одержите первую победу на арене.' },
    unbreakable: { title: 'НЕСОКРУШИМЫЙ', desc: 'Победите почти без урона.' },
    spear_master: { title: 'МАСТЕР КОПЬЯ', desc: 'Победите 3 гладиаторов копьём.' },
    master_archer: { title: 'МЕТКИЙ ЛУЧНИК', desc: 'Победите 3 гладиаторов луком.' },
    scythe_reaper: { title: 'ЖНЕЦ АРЕНЫ', desc: 'Победите 3 гладиаторов косой.' },
    iron_wall: { title: 'ЖЕЛЕЗНАЯ СТЕНА', desc: 'Заблокируйте 10 ударов.' },
    last_gladiator: { title: 'ПОСЛЕДНИЙ ГЛАДИАТОР', desc: 'Пройдите уровень 8 или выше.' },
    legend_of_rome: { title: 'ЛЕГЕНДА РИМА', desc: 'Завершите все 13 уровней.' },
  },
  armoryCategories: {
    helmet: 'Шлемы',
    cloak: 'Плащи',
    armorFinish: 'Металл брони',
    shield: 'Щиты',
  },
  armoryItems: {
    thracian: 'Фракийский плюмаж',
    murmillo: 'Гребень мирмиллона (2 победы)',
    gallic: 'Галльский страж (5 побед)',
    horned: 'Рогатый чемпион (8 побед)',
    imperial: 'Имперская корона (Уровень 13)',
    crimson: 'Багряный Спартак',
    none: 'Без плаща',
    ochre: 'Охра пустыни (3 победы)',
    obsidian: 'Обсидиан (6 побед)',
    gold: 'Царское золото (10 побед)',
    bronze: 'Полированная бронза',
    iron: 'Кованое железо (3 победы)',
    dark: 'Тёмный легион (2 победы)',
    eagle: 'Римский орёл (9 побед)',
  },
  levels: {
    1: { title: 'Пробуждение', subtitle: 'Первый бой на песке' },
    2: { title: 'Первая победа', subtitle: 'Сталь встречает сталь' },
    3: { title: 'Сломанные цепи', subtitle: 'Копья бьют издалека' },
    4: { title: 'Кровь и песок', subtitle: 'Каждый сражается сам за себя' },
    5: { title: 'Римская сталь', subtitle: 'Стены из железа и щитов' },
    6: { title: 'Испытание мужества', subtitle: 'Стрелы в закатном небе' },
    7: { title: 'Арена страха', subtitle: 'В свете факелов под открытым небом' },
    8: { title: 'Падшие', subtitle: 'Ветераны в пыльной буре' },
    9: { title: 'Гнев Рима', subtitle: 'Честь перед закатом' },
    10: { title: 'Чемпионы Рима', subtitle: 'Мастера древних клинков' },
    11: { title: 'Игра императора', subtitle: 'Зрелище для престола' },
    12: { title: 'Дорога к свободе', subtitle: 'Пятнадцать выходят, один остаётся' },
    13: { title: 'Легенда о Спартаке', subtitle: 'Один на один с Титаном Рима' },
  },
  arenas: {
    training: 'Тренировочная арена',
    stone: 'Каменная арена',
    desert: 'Арена пустыни',
    sunset: 'Закатная арена',
    underground: 'Яма с факелами',
    imperial: 'Имперская арена',
    colosseum: 'Великий Колизей',
  },
  btnAttack: 'АТК',
  btnHeavy: 'ТЯЖ',
  btnClose: 'БЛЖ',
  btnBlock: 'БЛК',
  btnDodge: 'УКЛ',
  btnSwitch: 'ОРУ',
  btnPickup: 'ВЗЯ',
  btnLock: 'ЗАХ',
  btnAim: 'ПРИ',
  eventClash: 'СКРЕСТ МЕЧЕЙ',
  eventParry: 'ПАРИРОВАНИЕ',
  eventDisarm: 'ОБЕЗОРУЖЕН',
  eventCounter: 'КОНТРАТАКА',
  eventPunch: 'КУЛАК',
  eventKick: 'ПИНОК',
  eventBash: 'ЩИТОМ',
  eventPush: 'ТОЛЧОК',
  eventGrab: 'ЗАХВАТ',
  eventStomp: 'УДАР ЗЕМЛИ',
  bossName: 'ТИТАН РИМА',
  bossPhase2: 'ТИТАН В ЯРОСТИ',
  bossPhase3: 'ПОСЛЕДНИЙ ГНЕВ',
  championLine: 'СПАРТАК! ЧЕМПИОН РИМА!',
  returnHomeNarration: 'Они отняли мою свободу, но так и не смогли сломить мой дух. Я вошёл в Рим рабом. Я покидаю его свободным человеком.',
  freedomEarned: 'СВОБОДА ЗАВОЁВАНА',
  campaignProgressEnd: 'КАМПАНИЯ ЗАВЕРШЕНА — 13/13',
  theEnd: 'КОНЕЦ',
  rackPrompt: 'Стойка оружия',
  disarmedText: 'БЕЗ ОРУЖИЯ',
  exhausted: 'ИСТОЩЁН',
  shieldEquipped: 'Щит',
  finalDuel: 'ФИНАЛЬНАЯ ДУЭЛЬ',
  crowdChant: 'СПАРТАК! СПАРТАК!',
  photoHint: 'Тяните для вращения · Меняйте дистанцию · Сохраняйте снимок',
  photoHideHud: 'Скрыть панель',
  photoShowHud: 'Показать панель',
  photoCapture: 'Сохранить PNG',
  photoExit: 'Выйти',
  replayTitle: 'ПОВТОР БОЯ',
  replayExit: 'Пропустить',
  achievementUnlocked: 'ДОСТИЖЕНИЕ ОТКРЫТО',
  on: 'ВКЛ',
  off: 'ВЫКЛ',
  auto: 'АВТО',
};

const TG: Translations = {
  ...RU,
  gameSubtitle: 'Баромади Гладиатор',
  gameSlogan: 'Озод зода шуд. Ғулом гардид. Маҷбур ба ҷанг.',
  menuNewGame: 'БОЗИИ НАВ',
  menuContinue: 'ИДОМА ДОДАН',
  menuLevelSelect: 'ИНТИХОБИ МАРҲИЛА',
  menuArmory: 'АСЛИҲАХОНА',
  menuAchievements: 'ДАСТОВАРДҲО',
  menuStats: 'ОМОР',
  menuSettings: 'ТАНЗИМОТ',
  menuCredits: 'МУАЛЛИФОН',
  back: 'БОЗГАШТ',
  resume: 'ИДОМА',
  restart: 'АЗ НАВ',
  retry: 'ДУБОРА КӮШИШ КУНЕД',
  tryAgain: 'ДУБОРА КӮШИШ КУНЕД',
  mainMenu: 'МЕНЮИ АСОСӢ',
  nextLevel: 'МАРҲИЛАИ НАВБАТӢ',
  replay: 'ДУБОРА',
  instantReplay: 'ТАКРОРИ ҶАНГ',
  photoMode: 'РЕҶАИ АКC',
  pause: 'ТАВАҚҚУФ',
  skip: 'ГУЗАШТАН',
  shareVictory: 'МУБОДИЛА',
  gladiatorsAlive: 'ГЛАДИАТОРОНИ ЗИНДА',
  levelLabel: 'МАРҲИЛА',
  victoryTitle: 'ҒАЛАБА',
  victorySubtitle: 'Майдон номи туро дар ёд хоҳад дошт.',
  defeatTitle: 'ШУМО ШИКАСТ ХӮРДЕД',
  defeatSubtitle: 'Рум боз як гладиаторро бурд.',
  legendBorn: 'АФСОНА ЗОДА ШУД',
  campaignCompleted: 'МАЪРАКА АНҶОМ ЁФТ',
  statDuration: 'Давомнокии ҷанг',
  statDefeated: 'Мағлуби Спартак',
  statDefeatedBy: 'Шикаст аз дасти',
  statDamage: 'Зарари гирифта',
  statRemainingHealth: 'Саломатии боқимонда',
  statRating: 'Баҳои ҷанг',
  statBlocks: 'Сипарҳои муваффақ',
  statDodges: 'Ҷаҳишҳои муваффақ',
  statAccuracy: 'Дақиқии зарбаҳо',
  statBattles: 'Ҷангҳои анҷомёфта',
  statVictories: 'Ғалабаҳо',
  statDefeats: 'Шикастҳо',
  statFavWeapon: 'Аслиҳаи дӯстдошта',
  statTotalTime: 'Вақти умумӣ',
  locked: 'Баста',
  completed: 'Гузашта',
  bestTime: 'Беҳтарин',
  fightersLabel: 'ҷанговарон',
  announcerName: 'Мунадии Рум',
  spartakName: 'Спартак',
  announcerLine: 'Гладиаторон! Бигзор бозиҳо оғоз шаванд!',
  introLines: [
    'Рӯзҳоеро дар ёд дорам, ки озод будам.',
    'Кӯҳҳо хонаи ман буданд. Оилаам ҷаҳони ман буд.',
    'Бовар доштам, ки он рӯзҳо абадӣ мемонанд.',
    'Баъд Рум омад. Дар як рӯз ҳама чиз дигар шуд.',
    'Онҳо озодии маро гирифтанд. Хонаамро гирифтанд.',
    'Маро ғулом номиданд. Гуфтанд, ки моли онҳоям.',
    'Аммо рӯҳи ман ҳеҷ гоҳ аз они онҳо набуд.',
    'Маро дар торикӣ ҳабс карданд.',
    'Намедонистам, ки офтобро боз мебинам ё не.',
  ],
  endingLines: [
    'Онҳо озодии маро гирифтанд.',
    'Маро ғулом карданд.',
    'Маҷбур ба ҷанг карданд.',
    'Аммо рӯҳи маро шикаста натавонистанд.',
    'Ба ин майдон чун маҳбус даромадам.',
    'Чун инсони озод мебароям.',
  ],
  sceneLabels: [
    'Саҳнаи I — Озодӣ',
    'Саҳнаи II — Омадани Рум',
    'Саҳнаи III — Ғуломӣ',
    'Саҳнаи IV — Шӯриш ва зиндон',
    'Саҳнаи V — Бедоршавӣ',
  ],
  pickupPrompt: 'Гирифтан',
  settingsGraphics: 'Графика',
  settingsAudio: 'Садо',
  settingsControls: 'Идоракунӣ',
  settingsGeneral: 'Умумӣ',
  language: 'Забон',
  reducedViolence: 'Кам кардани хушунат',
  weapons: {
    gladius: 'Гладиус',
    spear: 'Найзаи дароз',
    bow: 'Камон ва тир',
    dagger: 'Ханҷар',
    axe: 'Табари ҷангӣ',
    scythe: 'Доси ҷангӣ',
    trident: 'Сешоха',
    greatsword: 'Шамшери дудаста',
  },
  eventClash: 'БАРХӮРДИ ШАМШЕР',
  eventParry: 'ГАРДОНДАН',
  eventDisarm: 'БЕАСЛИҲА',
  eventCounter: 'ҶАВОБӢ',
  eventPunch: 'МУШТ',
  eventKick: 'ЛАГАД',
  eventBash: 'СИПАР',
  eventPush: 'ТЕЛА',
  eventGrab: 'ҚАПИДАН',
  eventStomp: 'ЛАРЗИШ',
  bossName: 'ТИТАНИ РУМ',
  bossPhase2: 'ТИТАН ХАШМГИН ШУД',
  bossPhase3: 'ХАШМИ ОХИРИН',
  championLine: 'СПАРТАК! ҚАҲРАМОНИ РУМ!',
  returnHomeNarration: 'Онҳо озодии маро гирифтанд, аммо рӯҳи маро шикаста натавонистанд. Ба Рум чун ғулом даромадам. Чун инсони озод мебароям.',
  freedomEarned: 'ОЗОДӢ БА ДАСТ ОМАД',
  campaignProgressEnd: 'МАЪРАКА АНҶОМ ЁФТ — 13/13',
  theEnd: 'ПОЁН',
  rackPrompt: 'Рафи аслиҳа',
  disarmedText: 'БЕ АСЛИҲА',
  exhausted: 'ХАСТА',
  finalDuel: 'ҶАНГИ НИҲОӢ',
  crowdChant: 'СПАРТАК! СПАРТАК!',
};

const DICT: Record<Language, Translations> = {
  en: EN,
  ru: RU,
  tg: TG,
};

export function getTranslations(lang: Language): Translations {
  return DICT[lang] || EN;
}
