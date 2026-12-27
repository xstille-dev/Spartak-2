import * as THREE from 'three';
import type {
  ArmorFinish,
  BeardStyle,
  CloakStyle,
  FacialExpression,
  FighterSpec,
  HairStyle,
  HelmetStyle,
  HitZone,
  PlayerCustomization,
  ShieldStyle,
  WeaponId,
} from './types';
import { createClothWeaveMap, createLeatherBumpMap, createMetalWearMap } from './textures';
import { buildShieldMesh, buildWeaponMesh, getShieldColorFromStyle } from './weapons';

export type AnimActionType =
  | 'none'
  | 'light'
  | 'heavy'
  | 'dodge'
  | 'hit'
  | 'pickup'
  | 'throw'
  | 'wake'
  | 'victory'
  | 'carry'
  | 'sit'
  | 'clash'
  | 'punch'
  | 'kick'
  | 'bash'
  | 'push'
  | 'parry'
  | 'disarm'
  | 'grab'
  | 'roar'
  | 'stomp';

export type OutfitMode = 'civilian' | 'slave' | 'legionary' | 'gladiator';

export interface FaceParts {
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  pupilL: THREE.Mesh;
  pupilR: THREE.Mesh;
  mouth: THREE.Mesh;
  jaw: THREE.Group;
  teeth: THREE.Mesh;
}

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  face: FaceParts | null;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHandMount: THREE.Group;
  leftHandMount: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  capeSegments: THREE.Mesh[];
  quiver: THREE.Group;
  shadowPlane: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  weaponMesh: THREE.Group | null;
  shieldMesh: THREE.Group | null;
  isSpartak: boolean;
  isBoss: boolean;
  accentColor: number;
  shieldStyle?: ShieldStyle;
  bodyMat: THREE.MeshStandardMaterial;
  outfit: OutfitMode;
}

interface CharMatLib {
  charcoal: THREE.MeshStandardMaterial;
  charcoalLight: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  obsidian: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  spartakRed: THREE.MeshStandardMaterial;
  legionRed: THREE.MeshStandardMaterial;
  linen: THREE.MeshStandardMaterial;
  slaveCloth: THREE.MeshStandardMaterial;
  shackleIron: THREE.MeshStandardMaterial;
  eyeGlow: THREE.MeshBasicMaterial;
  metalWearBump: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
}

let matLib: CharMatLib | null = null;

function getMatLib(): CharMatLib {
  if (matLib) return matLib;
  const wear = createMetalWearMap(256);
  const leatherBump = createLeatherBumpMap(256);
  const clothBump = createClothWeaveMap(128);
  matLib = {
    // Deepened silhouettes so fighters read crisply against golden sand
    charcoal: new THREE.MeshStandardMaterial({
      color: 0x1b1817,
      metalness: 0.14,
      roughness: 0.5,
    }),
    charcoalLight: new THREE.MeshStandardMaterial({
      color: 0x272321,
      metalness: 0.12,
      roughness: 0.52,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x9f6e33,
      metalness: 0.84,
      roughness: 0.32,
      bumpMap: wear.bump,
      bumpScale: 0.025,
      roughnessMap: wear.roughness,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      metalness: 0.88,
      roughness: 0.25,
      bumpMap: wear.bump,
      bumpScale: 0.02,
      roughnessMap: wear.roughness,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x8f96a0,
      metalness: 0.86,
      roughness: 0.32,
      bumpMap: wear.bump,
      bumpScale: 0.025,
      roughnessMap: wear.roughness,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x565960,
      metalness: 0.82,
      roughness: 0.42,
      bumpMap: wear.bump,
      bumpScale: 0.03,
      roughnessMap: wear.roughness,
    }),
    obsidian: new THREE.MeshStandardMaterial({
      color: 0x201d22,
      metalness: 0.72,
      roughness: 0.28,
      bumpMap: wear.bump,
      bumpScale: 0.022,
      roughnessMap: wear.roughness,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x452817,
      metalness: 0.05,
      roughness: 0.84,
      bumpMap: leatherBump,
      bumpScale: 0.035,
    }),
    spartakRed: new THREE.MeshStandardMaterial({
      color: 0x861b17,
      metalness: 0.03,
      roughness: 0.86,
      bumpMap: clothBump,
      bumpScale: 0.028,
      side: THREE.DoubleSide,
    }),
    legionRed: new THREE.MeshStandardMaterial({
      color: 0x7b1815,
      metalness: 0.04,
      roughness: 0.86,
      bumpMap: clothBump,
      bumpScale: 0.024,
      side: THREE.DoubleSide,
    }),
    linen: new THREE.MeshStandardMaterial({
      color: 0xb7a98f,
      metalness: 0.0,
      roughness: 0.94,
      bumpMap: clothBump,
      bumpScale: 0.03,
      side: THREE.DoubleSide,
    }),
    slaveCloth: new THREE.MeshStandardMaterial({
      color: 0x5f5448,
      metalness: 0.0,
      roughness: 0.96,
      bumpMap: clothBump,
      bumpScale: 0.038,
      side: THREE.DoubleSide,
    }),
    shackleIron: new THREE.MeshStandardMaterial({
      color: 0x35373b,
      metalness: 0.85,
      roughness: 0.48,
    }),
    eyeGlow: new THREE.MeshBasicMaterial({
      color: 0xf0dcba,
    }),
    metalWearBump: wear.bump,
    clothBump,
  };
  return matLib;
}

function getArmorMat(finish: ArmorFinish | undefined, isSpartak: boolean, m: CharMatLib): THREE.MeshStandardMaterial {
  if (!finish) return isSpartak ? m.bronze : m.steel;
  switch (finish) {
    case 'bronze':
      return m.bronze;
    case 'gold':
      return m.gold;
    case 'iron':
      return m.iron;
    case 'obsidian':
      return m.obsidian;
  }
}

function getCloakColor(style: CloakStyle | undefined): number {
  switch (style) {
    case 'gold':
      return 0xb68a38;
    case 'obsidian':
      return 0x221e24;
    case 'ochre':
      return 0x9b6b33;
    case 'crimson':
    default:
      return 0x861b17;
  }
}

/** Sculpted anatomical limb profile using LatheGeometry for athletic stickman silhouette. */
function makeSculptedLimb(topR: number, midR: number, botR: number, len: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(topR * 0.9, -0.02),
    new THREE.Vector2(topR, -len * 0.14),
    new THREE.Vector2(midR, -len * 0.36),
    new THREE.Vector2(botR * 1.06, -len * 0.72),
    new THREE.Vector2(botR, -len * 0.94),
    new THREE.Vector2(0.001, -len),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

/** Sculpted athletic torso profile (broad shoulders, tapered waist). */
function makeSculptedTorso(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.15, 0.16),
    new THREE.Vector2(0.19, 0.32),
    new THREE.Vector2(0.225, 0.48),
    new THREE.Vector2(0.205, 0.56),
    new THREE.Vector2(0.08, 0.6),
    new THREE.Vector2(0.001, 0.61),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

/** Builds a Roman gladiator / human character rig with anatomical proportions, facial expression parts, hair/beard variety, tiered armor, and unique boss armor. */
export function buildGladiatorRig(
  spec: {
    isSpartak: boolean;
    accentColor: number;
    crestStyle: FighterSpec['crestStyle'];
    weapon: WeaponId;
    hasShield: boolean;
    scale?: number;
    buildScale?: number;
    isBoss?: boolean;
    skinTone?: number;
    hairStyle?: HairStyle;
    hairColor?: number;
    beardStyle?: BeardStyle;
    armorTier?: 1 | 2 | 3;
    outfit?: OutfitMode;
    customization?: PlayerCustomization;
  },
  shadowTex: THREE.CanvasTexture
): CharacterRig {
  const m = getMatLib();
  const root = new THREE.Group();
  const isSpartak = spec.isSpartak;
  const outfit: OutfitMode = spec.outfit ?? 'gladiator';
  const custom = isSpartak ? spec.customization : undefined;
  const isCivilian = outfit === 'civilian';
  const isSlave = outfit === 'slave';
  const isLegionary = outfit === 'legionary';

  const isBoss = Boolean(spec.isBoss);
  const armorTier: 1 | 2 | 3 = isBoss ? 3 : (spec.armorTier ?? (isSpartak ? 2 : 2));
  const buildScale = spec.buildScale ?? (isBoss ? 1.24 : 1.0);
  // Consistent recognizable face/skin/hair identity for Spartak across all outfits & levels
  const skinColor = isSpartak ? 0xc28f68 : (spec.skinTone ?? 0xb8845e);
  const hairColor = isSpartak ? 0x201712 : (spec.hairColor ?? 0x2b2019);
  const hairStyle: HairStyle = isSpartak ? 'short' : (spec.hairStyle ?? 'short');
  const beardStyle: BeardStyle = isSpartak ? 'stubble' : (spec.beardStyle ?? 'none');

  const bodyMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    metalness: 0.04,
    roughness: 0.62,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    metalness: 0.04,
    roughness: 0.88,
  });
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf2ece2 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xd67428 : 0x2d2118 });
  const lipMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.76), roughness: 0.72 });
  const teethMat = new THREE.MeshBasicMaterial({ color: 0xeae1d0 });

  const trimMat = isBoss
    ? m.gold
    : isLegionary
    ? m.bronze
    : custom
    ? getArmorMat(custom.armorFinish, isSpartak, m)
    : isSpartak
    ? m.gold
    : armorTier === 1
    ? m.leather
    : armorTier === 3
    ? m.gold
    : m.bronze;

  const helmetMat = isBoss
    ? m.obsidian
    : isLegionary
    ? m.iron
    : custom
    ? getArmorMat(custom.armorFinish, isSpartak, m)
    : isSpartak
    ? m.bronze
    : armorTier === 1
    ? m.iron
    : m.steel;

  const clothColor = isBoss ? 0x5c1110 : custom ? getCloakColor(custom.cloak) : spec.accentColor;
  const clothMat = isLegionary
    ? m.legionRed
    : isSpartak && (!custom || custom.cloak === 'crimson')
    ? m.spartakRed
    : new THREE.MeshStandardMaterial({
        color: clothColor,
        metalness: 0.04,
        roughness: 0.86,
        bumpMap: m.clothBump,
        bumpScale: 0.025,
        side: THREE.DoubleSide,
      });

  if (spec.scale && spec.scale !== 1) {
    root.scale.setScalar(spec.scale);
  }

  // Contact shadow grounded directly on sand/dirt
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 1.65),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // Hips root (feet sit cleanly on y = 0)
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), bodyMat);
  pelvis.scale.set(1.18, 0.82, 0.92);
  hips.add(pelvis);

  if (isCivilian || isSlave) {
    // Simple rope belt & wrapped cloth tunic skirt (no armor, no buckle)
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 6, 16), m.leather);
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.04;
    rope.scale.set(1.06, 0.9, 1);
    hips.add(rope);

    const tunicSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.255, isSlave ? 0.36 : 0.44, 14, 1, true),
      isSlave ? m.slaveCloth : m.linen
    );
    tunicSkirt.position.y = -0.14;
    tunicSkirt.scale.set(1.05, 1, 0.9);
    hips.add(tunicSkirt);
  } else {
    // Riveted Roman leather & bronze belt (balteus)
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.192, 0.12, 14), m.leather);
    belt.position.y = 0.06;
    belt.scale.set(1.06, 1, 0.88);
    hips.add(belt);
    const beltTrim = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.018, 6, 18), trimMat);
    beltTrim.rotation.x = Math.PI / 2;
    beltTrim.scale.set(1.06, 0.88, 1);
    beltTrim.position.y = 0.06;
    hips.add(beltTrim);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.095, 0.04), trimMat);
    buckle.position.set(0, 0.06, 0.175);
    hips.add(buckle);

    // Layered Roman pteruges skirt strips
    const skirtCount = 8;
    for (let i = 0; i < skirtCount; i++) {
      const angle = (i / skirtCount) * Math.PI * 2;
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 0.31, 0.022),
        i % 2 === 0 ? m.leather : clothMat
      );
      strip.position.set(Math.sin(angle) * 0.182, -0.1, Math.cos(angle) * 0.165);
      strip.rotation.y = angle;
      strip.rotation.x = 0.15;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 4), trimMat);
      stud.position.set(0, -0.11, 0.014);
      strip.add(stud);
      hips.add(strip);
    }
  }

  // Sculpted Torso Spine
  const spine = new THREE.Group();
  spine.position.y = 0.07;
  hips.add(spine);

  const torsoMesh = new THREE.Mesh(makeSculptedTorso(), bodyMat);
  torsoMesh.scale.set(1.06 * buildScale, 1, 0.84 * buildScale);
  spine.add(torsoMesh);

  if (isCivilian) {
    const tunicTop = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.172, 0.48, 14), m.linen);
    tunicTop.position.y = 0.32;
    tunicTop.scale.set(1.08 * buildScale, 1, 0.84 * buildScale);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.56, 0.35), m.spartakRed);
    sash.position.set(0, 0.32, 0);
    sash.rotation.z = 0.55;
    spine.add(tunicTop, sash);
  } else if (isSlave) {
    const ragged = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.168, 0.36, 12), m.slaveCloth);
    ragged.position.y = 0.25;
    ragged.scale.set(1.05 * buildScale, 1, 0.82 * buildScale);
    spine.add(ragged);
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.34), m.shackleIron);
    yoke.position.set(0, 0.34, 0);
    yoke.rotation.z = -0.5;
    spine.add(yoke);
  } else {
    // Tiered Roman cuirass (leather harness early, bronze/steel mid, full imperial plate late & boss)
    const cuirassMat = isBoss
      ? m.obsidian
      : isLegionary
      ? m.iron
      : custom
      ? getArmorMat(custom.armorFinish, isSpartak, m)
      : isSpartak
      ? m.leather
      : armorTier === 1
      ? m.leather
      : armorTier === 2
      ? m.bronze
      : m.steel;
    const cuirass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.228, 0.168, armorTier === 1 ? 0.26 : 0.4, 14),
      cuirassMat
    );
    cuirass.position.y = armorTier === 1 ? 0.27 : 0.34;
    cuirass.scale.set(1.08 * buildScale, 1, 0.82 * buildScale);
    spine.add(cuirass);

    if (isLegionary || armorTier === 3 || isBoss) {
      // Layered lorica segmentata / imperial armor bands
      const bandMat = isBoss ? m.gold : m.steel;
      for (let i = 0; i < (isBoss ? 4 : 3); i++) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.205 - i * 0.01, 0.016, 6, 16), bandMat);
        band.rotation.x = Math.PI / 2;
        band.scale.set(1.08 * buildScale, 0.82 * buildScale, 1);
        band.position.y = 0.22 + i * 0.1;
        spine.add(band);
      }
    }

    // Anatomical pectoral chest plate & diagonal baldric strap
    const chestPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.26 * buildScale, 0.22, 0.065),
      isBoss ? m.obsidian : isSpartak ? trimMat : armorTier === 1 ? m.leather : m.bronze
    );
    chestPlate.position.set(0, 0.36, 0.155 * buildScale);
    spine.add(chestPlate);

    if (isBoss) {
      // Imperial boss crest emblem on chest
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), m.gold);
      emblem.position.set(0, 0.38, 0.2 * buildScale);
      spine.add(emblem);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 8, 18), m.gold);
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(buildScale * 1.05, buildScale * 0.85, 1);
      collar.position.y = 0.54;
      spine.add(collar);
    }

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.5, 0.34 * buildScale), isLegionary ? m.leather : trimMat);
    strap.position.set(0, 0.34, 0);
    strap.rotation.z = 0.56;
    spine.add(strap);
  }

  // Archers quiver (gladiator mode only)
  const quiver = new THREE.Group();
  quiver.position.set(-0.1, 0.38, -0.2);
  quiver.rotation.z = -0.35;
  const qTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.48, 8), m.leather);
  quiver.add(qTube);
  for (let i = 0; i < 3; i++) {
    const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.15, 0.04), m.spartakRed);
    fletch.position.set((i - 1) * 0.025, 0.28, 0);
    quiver.add(fletch);
  }
  quiver.visible = false;
  spine.add(quiver);

  // Flowing cloth cape (hidden if civilian/slave or cloak === 'none')
  const capeSegments: THREE.Mesh[] = [];
  const wantsCape =
    !isCivilian &&
    !isSlave &&
    (isBoss || (isSpartak && (!custom || custom.cloak !== 'none')) || isLegionary);

  if (wantsCape) {
    let parent: THREE.Object3D = spine;
    const widths = isBoss ? [0.54, 0.68, 0.8, 0.92] : [0.36, 0.44, 0.52, 0.58];
    for (let i = 0; i < (isLegionary ? 3 : 4); i++) {
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(widths[i], isBoss ? 0.32 : 0.26), clothMat);
      seg.geometry.translate(0, isBoss ? -0.16 : -0.13, 0);
      if (i === 0) {
        seg.position.set(0, 0.53, -0.22 * buildScale);
        seg.rotation.x = 0.22;
      } else {
        seg.position.set(0, isBoss ? -0.29 : -0.24, 0);
        seg.rotation.x = 0.08;
      }
      parent.add(seg);
      capeSegments.push(seg);
      parent = seg;
    }
  } else if (!isCivilian && !isSlave && spec.crestStyle === 'plume') {
    const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.48), clothMat);
    scarf.geometry.translate(0, -0.24, 0);
    scarf.position.set(0, 0.52, -0.19);
    scarf.rotation.x = 0.26;
    spine.add(scarf);
    capeSegments.push(scarf);
  }

  // Head + Anatomically Proportioned Face Rig + Hair/Beard + Helmet
  const head = new THREE.Group();
  head.position.y = 0.62;
  spine.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * buildScale, 0.084 * buildScale, 0.14, 12), bodyMat);
  neck.position.y = -0.01;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.184, 18, 16), bodyMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.position.y = 0.16;
  head.add(skull);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const earL = new THREE.Mesh(earGeo, bodyMat);
  earL.scale.set(0.45, 1.1, 0.72);
  earL.position.set(-0.168, 0.155, -0.01);
  const earR = earL.clone();
  earR.position.x = 0.168;
  head.add(earL, earR);

  // Sculpted articulated jaw / chin
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.105, 0.02);
  const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), bodyMat);
  chinMesh.scale.set(1.04, 0.78, 1.18);
  chinMesh.position.set(0, -0.035, 0.032);
  jaw.add(chinMesh);
  head.add(jaw);

  // Sculpted nose bridge & tip
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.085, 6), bodyMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.145, 0.18);
  head.add(nose);

  // Eyes: sclera + movable pupil/iris + blinking upper eyelids
  const eyeScleraGeo = new THREE.SphereGeometry(0.026, 8, 6);
  const eyeL = new THREE.Mesh(eyeScleraGeo, scleraMat);
  eyeL.scale.set(1.15, 0.72, 0.5);
  eyeL.position.set(-0.06, 0.175, 0.158);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.06;

  const pupilGeo = new THREE.SphereGeometry(0.012, 6, 6);
  const pupilL = new THREE.Mesh(pupilGeo, pupilMat);
  pupilL.position.set(-0.06, 0.175, 0.171);
  const pupilR = pupilL.clone();
  pupilR.position.x = 0.06;

  const lidGeo = new THREE.BoxGeometry(0.064, 0.036, 0.03);
  const eyelidL = new THREE.Mesh(lidGeo, bodyMat);
  eyelidL.position.set(-0.06, 0.194, 0.163);
  eyelidL.scale.y = 0.22;
  const eyelidR = eyelidL.clone();
  eyelidR.position.x = 0.06;

  // Movable eyebrows
  const browGeo = new THREE.BoxGeometry(0.068, 0.018, 0.026);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.06, 0.214, 0.166);
  const browR = browL.clone();
  browR.position.x = 0.06;

  // Articulated mouth + teeth flash for anger/roar
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.022), lipMat);
  mouth.position.set(0, -0.018, 0.146);
  jaw.add(mouth);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.018, 0.014), teethMat);
  teeth.position.set(0, -0.016, 0.149);
  teeth.visible = false;
  jaw.add(teeth);

  head.add(eyeL, eyeR, pupilL, pupilR, eyelidL, eyelidR, browL, browR);

  // Beard styles (visible under open helmets & civilian/slave looks)
  if (beardStyle === 'full') {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 10), hairMat);
    beard.scale.set(1.06, 0.92, 1.05);
    beard.position.set(0, -0.048, 0.035);
    jaw.add(beard);
  } else if (beardStyle === 'goatee') {
    const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.1, 7), hairMat);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, -0.09, 0.095);
    jaw.add(goatee);
  } else if (beardStyle === 'stubble') {
    const stubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.95, transparent: true, opacity: 0.42 })
    );
    stubble.scale.set(1.05, 0.78, 1.18);
    stubble.position.set(0, -0.036, 0.036);
    jaw.add(stubble);
  }

  // Hair styles (shown clearly when bareheaded or peeking behind helmet)
  if (hairStyle !== 'bald') {
    if (isCivilian || isSlave) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      cap.scale.set(0.95, 1.05, 1.0);
      cap.position.y = 0.17;
      head.add(cap);
    }
    if (hairStyle === 'long' || hairStyle === 'braids') {
      const backHair = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.09, hairStyle === 'long' ? 0.28 : 0.34, 8),
        hairMat
      );
      backHair.position.set(0, 0.05, -0.14);
      backHair.rotation.x = 0.18;
      head.add(backHair);
    } else if (hairStyle === 'curly') {
      const curl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.145, 0), hairMat);
      curl.position.set(0, 0.25, -0.04);
      head.add(curl);
    }
  }

  const face: FaceParts = { browL, browR, eyelidL, eyelidR, pupilL, pupilR, mouth, jaw, teeth };

  if (isCivilian) {
    // Simple woven headband for free Thracian Spartak
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.016, 6, 18), m.spartakRed);
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.y = 0.24;
    head.add(band);
  } else if (isSlave) {
    // Rough iron collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 14), m.shackleIron);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.0;
    head.add(collar);
  } else {
    const helmDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.214, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
      helmetMat
    );
    helmDome.position.y = 0.16;
    head.add(helmDome);

    const neckGuard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.258, 0.12, 16, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      helmetMat
    );
    neckGuard.position.set(0, 0.08, -0.04);
    head.add(neckGuard);

    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.024, 6, 20), trimMat);
    brow.rotation.x = Math.PI / 2 - 0.14;
    brow.position.y = 0.195;
    head.add(brow);

    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.19, 0.15), helmetMat);
    cheekL.position.set(-0.175, 0.09, 0.055);
    cheekL.rotation.z = -0.18;
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.175;
    cheekR.rotation.z = 0.18;
    head.add(cheekL, cheekR);

    // Resolve helmet crest style from Armory customization or enemy spec
    const hStyle: HelmetStyle = custom
      ? custom.helmet
      : isLegionary
      ? 'imperial'
      : spec.crestStyle === 'horns'
      ? 'horned'
      : spec.crestStyle === 'plume' || spec.crestStyle === 'mohawk'
      ? 'thracian'
      : 'gallic';

    if (hStyle === 'thracian' || hStyle === 'murmillo') {
      const crestMount = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.34), trimMat);
      crestMount.position.set(0, 0.365, -0.01);
      head.add(crestMount);

      const crestShape = new THREE.Shape();
      crestShape.moveTo(-0.24, 0);
      crestShape.quadraticCurveTo(0, hStyle === 'murmillo' ? 0.34 : 0.28, 0.26, -0.02);
      crestShape.lineTo(0.2, -0.06);
      crestShape.quadraticCurveTo(0, 0.12, -0.2, -0.05);
      crestShape.closePath();
      const crestGeo = new THREE.ExtrudeGeometry(crestShape, {
        depth: 0.048,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      crestGeo.center();
      const crest = new THREE.Mesh(crestGeo, clothMat);
      crest.rotation.y = Math.PI / 2;
      crest.position.set(0, 0.41, -0.015);
      head.add(crest);
    } else if (hStyle === 'imperial') {
      // Transverse Roman centurion / imperial crest
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), trimMat);
      bar.position.set(0, 0.38, 0);
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.055, 16, 1, false, 0, Math.PI), clothMat);
      fan.rotation.z = Math.PI / 2;
      fan.rotation.y = Math.PI / 2;
      fan.position.set(0, 0.41, 0);
      head.add(bar, fan);
    } else if (hStyle === 'horned') {
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.28, 7), trimMat);
      hornL.position.set(-0.19, 0.31, 0.04);
      hornL.rotation.z = 0.65;
      hornL.rotation.x = 0.25;
      const hornR = hornL.clone();
      hornR.position.x = 0.19;
      hornR.rotation.z = -0.65;
      head.add(hornL, hornR);
    }
    // 'gallic' stays sleek rimmed dome with cheek guards
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.295 * buildScale, 0.5, 0);
    spine.add(shoulder);

    if (!isCivilian && !isSlave && (armorTier >= 2 || side === 1 || isBoss)) {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(isBoss ? 0.175 : 0.125, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
        isBoss ? m.obsidian : isSpartak ? trimMat : side === 1 ? m.bronze : m.leather
      );
      pauldron.rotation.z = -side * 0.48;
      pauldron.position.set(side * 0.025, 0.02, 0);
      shoulder.add(pauldron);
      if (isBoss) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.22, 6), m.gold);
        spike.position.set(side * 0.12, 0.11, 0);
        spike.rotation.z = -side * 0.72;
        shoulder.add(spike);
      }
    }

    const upperArm = new THREE.Mesh(makeSculptedLimb(0.068, 0.072, 0.056, 0.36), bodyMat);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.35;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 8, 6),
      isCivilian || isSlave ? bodyMat : side === 1 ? trimMat : bodyMat
    );
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(makeSculptedLimb(0.058, 0.056, 0.044, 0.33), bodyMat);
    elbow.add(forearm);

    if (isSlave) {
      // Heavy iron wrist shackles
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.06, 10), m.shackleIron);
      cuff.position.y = -0.26;
      elbow.add(cuff);
      if (side === 1) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 5, 10), m.shackleIron);
        link.position.set(-0.08, -0.27, 0.04);
        elbow.add(link);
      }
    } else if (!isCivilian) {
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.16, 10), m.leather);
      bracer.position.y = -0.19;
      elbow.add(bracer);
      const bracerBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 5, 12), trimMat);
      bracerBand.rotation.x = Math.PI / 2;
      bracerBand.position.y = -0.13;
      elbow.add(bracerBand);
    }

    const hand = new THREE.Group();
    hand.position.y = -0.32;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.056), isCivilian || isSlave ? bodyMat : m.leather);
    hand.add(palm);
    // Articulated finger & thumb silhouette
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.044, 0.026), bodyMat);
    fingers.position.set(0, -0.052, 0.016);
    fingers.rotation.x = 0.25;
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.024), bodyMat);
    thumb.position.set(-side * 0.04, -0.01, 0.022);
    thumb.rotation.z = side * 0.4;
    hand.add(fingers, thumb);
    if (!isCivilian && !isSlave) {
      const knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.032, 0.068), trimMat);
      knuckles.position.set(0, -0.018, 0.01);
      hand.add(knuckles);
    }
    elbow.add(hand);

    const handMount = new THREE.Group();
    handMount.position.set(0, -0.33, 0.025);
    elbow.add(handMount);

    return { shoulder, elbow, handMount };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.03, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(makeSculptedLimb(0.084, 0.088, 0.066, 0.47), bodyMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);

    const kneeGuard = new THREE.Mesh(
      new THREE.SphereGeometry(0.066, 10, 8),
      isCivilian || isSlave ? bodyMat : trimMat
    );
    kneeGuard.position.z = 0.02;
    knee.add(kneeGuard);

    const shin = new THREE.Mesh(makeSculptedLimb(0.068, 0.068, 0.048, 0.46), bodyMat);
    knee.add(shin);

    if (isSlave) {
      const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.055, 10), m.shackleIron);
      ankleCuff.position.y = -0.39;
      knee.add(ankleCuff);
    } else if (!isCivilian) {
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.058, 0.28, 12), trimMat);
      greave.position.set(0, -0.24, 0.018);
      knee.add(greave);
    }

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.036, 0.25), m.leather);
    sole.position.set(0, -0.47, 0.052);
    const heelCup = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.09), m.leather);
    heelCup.position.set(0, -0.44, -0.025);
    knee.add(sole, heelCup);
    if (!isCivilian && !isSlave) {
      const toeStrap = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.035, 0.045), trimMat);
      toeStrap.position.set(0, -0.445, 0.1);
      knee.add(toeStrap);
    }

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Subtle overhead HP bar for damaged NPCs
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 2.38, 0);
  const barBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.085),
    new THREE.MeshBasicMaterial({ color: 0x160f0b, side: THREE.DoubleSide })
  );
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.052),
    new THREE.MeshBasicMaterial({ color: 0xc9332b, side: THREE.DoubleSide })
  );
  hpBarFill.geometry.translate(0.43, 0, 0);
  hpBarFill.position.set(-0.43, 0, 0.005);
  hpBarGroup.add(barBg, hpBarFill);
  hpBarGroup.visible = false;
  root.add(hpBarGroup);

  root.traverse((obj) => {
    if (
      (obj as THREE.Mesh).isMesh &&
      obj !== shadowPlane &&
      obj !== barBg &&
      obj !== hpBarFill &&
      obj !== eyeL &&
      obj !== eyeR &&
      obj !== pupilL &&
      obj !== pupilR &&
      obj !== teeth
    ) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const rig: CharacterRig = {
    root,
    hips,
    spine,
    head,
    face,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightHandMount: rightArm.handMount,
    leftHandMount: leftArm.handMount,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    capeSegments,
    quiver,
    shadowPlane,
    hpBarGroup,
    hpBarFill,
    weaponMesh: null,
    shieldMesh: null,
    isSpartak,
    isBoss,
    accentColor: spec.accentColor,
    shieldStyle: custom?.shield,
    bodyMat,
    outfit,
  };

  if (!isCivilian && !isSlave) {
    setRigWeapon(rig, spec.weapon, spec.hasShield);
  }
  return rig;
}

export function setRigWeapon(rig: CharacterRig, weapon: WeaponId, hasShield: boolean): void {
  if (rig.weaponMesh) {
    rig.weaponMesh.parent?.remove(rig.weaponMesh);
    rig.weaponMesh = null;
  }
  if (rig.shieldMesh) {
    rig.shieldMesh.parent?.remove(rig.shieldMesh);
    rig.shieldMesh = null;
  }

  const wMesh = buildWeaponMesh(weapon);
  if (weapon === 'bow') {
    wMesh.rotation.set(0, 0, 0);
    rig.leftHandMount.add(wMesh);
    rig.quiver.visible = true;
  } else {
    wMesh.rotation.set(Math.PI * 0.42, 0, 0);
    rig.rightHandMount.add(wMesh);
    rig.quiver.visible = false;
  }
  rig.weaponMesh = wMesh;

  if (
    hasShield &&
    weapon !== 'bow' &&
    weapon !== 'greatsword' &&
    weapon !== 'trident' &&
    weapon !== 'scythe'
  ) {
    const style = rig.shieldStyle;
    const shieldColor = rig.isSpartak && style ? getShieldColorFromStyle(style) : rig.isSpartak ? 0x731915 : rig.accentColor;
    const isEagle = rig.outfit === 'legionary' || (rig.isSpartak && style === 'eagle');
    const sMesh = buildShieldMesh(shieldColor, isEagle);
    sMesh.position.set(-0.08, 0.02, 0.14);
    sMesh.rotation.set(0, -Math.PI * 0.42, 0);
    rig.leftHandMount.add(sMesh);
    rig.shieldMesh = sMesh;
  }
}

export interface PoseInput {
  time: number;
  speedNorm: number;
  strafeX: number;
  turnVel?: number;
  stridePhase?: number;
  attackVariant?: number;
  disarmed?: boolean;
  balanceWobble?: number;
  blocking: boolean;
  aiming: boolean;
  exhausted: boolean;
  weapon: WeaponId;
  hasShield: boolean;
  action: AnimActionType;
  actionProgress: number;
  hitDirX: number;
  hitDirZ: number;
  hitZone?: HitZone;
  ragdollBlend: number;
  fallSeed: number;
  wakeProgress: number;
  expression?: FacialExpression;
  blinkWeight?: number;
  mouthOpen?: number;
  lookX?: number;
  lookY?: number;
  dt: number;
}

function damp(curr: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(curr, target, 1 - Math.exp(-lambda * dt));
}

/** Smooth procedural skeletal pose controller with grounded stride, varied combos, close combat, clash recoil, hit-zone staggers, and ragdoll collapse. */
export function updateCharacterPose(rig: CharacterRig, p: PoseInput): void {
  const dt = Math.min(0.05, p.dt);
  if (rig.weaponMesh && p.ragdollBlend < 0.01) {
    rig.weaponMesh.visible = !p.disarmed;
  }

  if (p.ragdollBlend > 0.001) {
    const t = Math.min(1, p.ragdollBlend);
    const easeOut = 1 - Math.pow(1 - t, 3);
    const fallDir = p.hitDirZ >= 0 ? -1 : 1;
    const rollSide = (p.hitDirX >= 0 ? 1 : -1) * (0.35 + (p.fallSeed % 0.65));
    rig.hips.position.y = THREE.MathUtils.lerp(0.98, 0.17, easeOut);
    rig.hips.rotation.x = THREE.MathUtils.lerp(rig.hips.rotation.x, fallDir * (Math.PI * 0.49), 1 - Math.exp(-9 * dt));
    rig.hips.rotation.z = THREE.MathUtils.lerp(rig.hips.rotation.z, rollSide * 0.42, 1 - Math.exp(-7 * dt));
    rig.spine.rotation.x = damp(rig.spine.rotation.x, -fallDir * 0.2, 8, dt);
    rig.head.rotation.x = damp(rig.head.rotation.x, fallDir * 0.34, 8, dt);
    rig.head.rotation.y = damp(rig.head.rotation.y, (p.fallSeed - 0.7) * 0.5, 6, dt);
    rig.leftShoulder.rotation.set(
      damp(rig.leftShoulder.rotation.x, -0.75 + p.fallSeed * 0.55, 7, dt),
      0,
      damp(rig.leftShoulder.rotation.z, -1.15, 7, dt)
    );
    rig.rightShoulder.rotation.set(
      damp(rig.rightShoulder.rotation.x, -0.35 - p.fallSeed * 0.65, 7, dt),
      0,
      damp(rig.rightShoulder.rotation.z, 1.28, 7, dt)
    );
    rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, -0.45, 7, dt);
    rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, -0.3, 7, dt);
    rig.leftHip.rotation.set(damp(rig.leftHip.rotation.x, -0.22 + p.fallSeed * 0.28, 7, dt), 0, -0.2);
    rig.rightHip.rotation.set(damp(rig.rightHip.rotation.x, 0.14, 7, dt), 0, 0.24);
    rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, 0.42, 7, dt);
    rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, 0.18, 7, dt);
    rig.hpBarGroup.visible = false;
    return;
  }

  // Seated prison pose (Scene IV)
  if (p.action === 'sit') {
    const breath = Math.sin(p.time * 1.45);
    rig.hips.position.y = 0.54;
    rig.hips.rotation.set(0, 0, 0);
    rig.spine.rotation.set(0.32 + breath * 0.035, 0, 0);
    rig.head.rotation.set(0.42 + breath * 0.02, Math.sin(p.time * 0.4) * 0.08, 0);
    rig.leftHip.rotation.set(-1.35, 0, -0.14);
    rig.rightHip.rotation.set(-1.35, 0, 0.14);
    rig.leftKnee.rotation.set(1.42, 0, 0);
    rig.rightKnee.rotation.set(1.42, 0, 0);
    rig.leftShoulder.rotation.set(-0.78, 0.2, -0.2);
    rig.rightShoulder.rotation.set(-0.78, -0.2, 0.2);
    rig.leftElbow.rotation.set(-0.9, 0, 0);
    rig.rightElbow.rotation.set(-0.9, 0, 0);
    return;
  }

  // Slave carrying heavy stone block (Scene III)
  if (p.action === 'carry') {
    const phase = p.time * 4.2;
    rig.hips.position.y = 0.92 + Math.abs(Math.sin(phase)) * 0.035;
    rig.spine.rotation.set(0.45, Math.sin(phase) * 0.08, 0);
    rig.head.rotation.set(-0.24, 0, 0);
    rig.leftHip.rotation.x = Math.sin(phase) * 0.46;
    rig.rightHip.rotation.x = -Math.sin(phase) * 0.46;
    rig.leftKnee.rotation.x = Math.max(0, -Math.sin(phase - 0.5)) * 0.6;
    rig.rightKnee.rotation.x = Math.max(0, Math.sin(phase - 0.5)) * 0.6;
    rig.leftShoulder.rotation.set(-1.45, 0.2, -0.2);
    rig.rightShoulder.rotation.set(-1.45, -0.2, 0.2);
    rig.leftElbow.rotation.x = -0.65;
    rig.rightElbow.rotation.x = -0.65;
    return;
  }

  if (p.action === 'wake') {
    const w = p.wakeProgress;
    const smooth = w * w * (3 - 2 * w);
    rig.hips.position.y = THREE.MathUtils.lerp(0.24, 0.98, smooth);
    rig.hips.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.46, 0, smooth);
    rig.hips.rotation.z = THREE.MathUtils.lerp(0.16, 0, smooth);
    rig.spine.rotation.x = THREE.MathUtils.lerp(0.42, 0.04, smooth);
    rig.head.rotation.x = THREE.MathUtils.lerp(0.35, 0, smooth);
    rig.leftShoulder.rotation.set(THREE.MathUtils.lerp(-1.1, -0.2, smooth), 0, -0.35);
    rig.rightShoulder.rotation.set(THREE.MathUtils.lerp(-1.0, -0.25, smooth), 0, 0.35);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.05, 0.08, smooth);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(0.85, 0.08, smooth);
    return;
  }

  if (p.action === 'victory') {
    const breath = Math.sin(p.time * 2.5);
    rig.hips.position.y = damp(rig.hips.position.y, 0.98 + breath * 0.02, 8, dt);
    rig.hips.rotation.set(damp(rig.hips.rotation.x, 0, 8, dt), 0, 0);
    rig.spine.rotation.x = damp(rig.spine.rotation.x, -0.1, 8, dt);
    rig.spine.rotation.y = damp(rig.spine.rotation.y, 0.16, 8, dt);
    rig.head.rotation.x = damp(rig.head.rotation.x, -0.24, 8, dt);
    rig.rightShoulder.rotation.set(damp(rig.rightShoulder.rotation.x, -2.75, 7, dt), 0, damp(rig.rightShoulder.rotation.z, 0.35, 7, dt));
    rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, -0.18, 7, dt);
    rig.leftShoulder.rotation.set(damp(rig.leftShoulder.rotation.x, -0.3, 7, dt), 0, damp(rig.leftShoulder.rotation.z, -0.35, 7, dt));
    rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, 0.05, 8, dt);
    rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, 0.05, 8, dt);
    rig.capeSegments.forEach((seg, i) => {
      seg.rotation.x = damp(seg.rotation.x, 0.32 + Math.sin(p.time * 3.8 - i * 0.8) * 0.14, 8, dt);
    });
    return;
  }

  const speed = p.speedNorm;
  // Drive stride cycle from actual world-space distance traveled to eliminate foot sliding
  const phase = p.stridePhase !== undefined ? p.stridePhase : p.time * (speed > 0.65 ? 11.5 : 7.8);
  const breathe = Math.sin(p.time * (p.exhausted ? 5.6 : 2.3));
  const turnVel = THREE.MathUtils.clamp(p.turnVel ?? 0, -4, 4);
  const wobble = p.balanceWobble ?? 0;

  let hipsY = 0.98 + (speed > 0.05 ? Math.abs(Math.sin(phase)) * 0.072 * speed : breathe * 0.015) - wobble * 0.06;
  let hipsRotX = 0;
  let hipsRotZ = p.strafeX * -0.11 + (wobble > 0.01 ? Math.sin(p.time * 18) * 0.14 * wobble : 0);
  let spineRotX = (speed > 0.05 ? 0.16 * speed : 0.05) + (p.exhausted ? 0.24 : 0) + breathe * 0.025 + Math.abs(p.strafeX) * 0.04;
  let spineRotY = speed > 0.05 ? Math.sin(phase) * 0.12 * speed : Math.sin(p.time * 1.1) * 0.03;
  let headRotX = -spineRotX * 0.52;
  let headRotY = THREE.MathUtils.clamp(turnVel * 0.11, -0.35, 0.35);

  // Natural leg coordination with strafe step angle
  let lHipX = speed > 0.05 ? Math.sin(phase) * 0.72 * speed : -0.06;
  let rHipX = speed > 0.05 ? -Math.sin(phase) * 0.72 * speed : 0.08;
  let lHipZ = speed > 0.05 ? Math.max(-0.22, Math.min(0.22, p.strafeX * 0.16)) : -0.05;
  let rHipZ = speed > 0.05 ? Math.max(-0.22, Math.min(0.22, p.strafeX * 0.16)) : 0.05;
  let lKneeX = speed > 0.05 ? Math.max(0, -Math.sin(phase - 0.55)) * 0.92 * speed : 0.08;
  let rKneeX = speed > 0.05 ? Math.max(0, Math.sin(phase - 0.55)) * 0.92 * speed : 0.08;

  // Ready combat guard arms (unarmed brings fists up like a brawler)
  let rShX = p.disarmed ? -0.95 : -0.52 + (speed > 0.05 ? Math.sin(phase) * 0.32 * speed : breathe * 0.03);
  let rShY = p.disarmed ? -0.22 : -0.18;
  let rShZ = p.disarmed ? 0.18 : 0.28;
  let rElX = p.disarmed ? -1.45 : -0.82;

  let lShX = p.disarmed ? -0.98 : -0.45 - (speed > 0.05 ? Math.sin(phase) * 0.32 * speed : breathe * 0.02);
  let lShY = 0.2;
  let lShZ = -0.26;
  let lElX = p.hasShield ? -1.15 : p.disarmed ? -1.45 : -0.68;

  if (p.weapon === 'bow' && rig.outfit === 'gladiator' && !p.disarmed) {
    lShX = -1.42;
    lShY = 0.05;
    lShZ = -0.08;
    lElX = -0.15;
    rShX = -1.35;
    rShY = -0.35;
    rShZ = 0.25;
    rElX = -1.1;
    spineRotY = -0.35;
    headRotY = 0.32;
  }

  if (p.blocking) {
    spineRotX = 0.14;
    if (p.hasShield) {
      lShX = -1.32;
      lShY = 0.38;
      lShZ = 0.1;
      lElX = -1.1;
      rShX = -0.85;
      rElX = -0.9;
    } else {
      rShX = -1.38;
      rShY = 0.45;
      rShZ = -0.38;
      rElX = -1.18;
      lShX = -0.9;
      lElX = -1.0;
    }
  }

  if (p.aiming) {
    if (p.weapon === 'bow') {
      spineRotY = -0.58;
      headRotY = 0.52;
      lShX = -1.52;
      lShY = 0.12;
      lElX = -0.06;
      rShX = -1.48;
      rShY = -0.15;
      rElX = -1.75;
    } else if (p.weapon === 'spear') {
      spineRotY = -0.55;
      headRotY = 0.48;
      rShX = -2.45;
      rShZ = 0.38;
      rElX = -0.45;
      lShX = -1.05;
      lElX = -0.35;
    }
  }

  const ap = p.actionProgress;
  const variant = (p.attackVariant ?? 0) % 3;
  if (p.action === 'light') {
    const isThrust = p.weapon === 'spear' || p.weapon === 'trident' || (!p.disarmed && variant === 2);
    if (isThrust) {
      if (ap < 0.34) {
        const k = ap / 0.34;
        spineRotY = THREE.MathUtils.lerp(0, -0.46, k);
        rShX = THREE.MathUtils.lerp(rShX, -0.95, k);
        rShZ = THREE.MathUtils.lerp(rShZ, 0.12, k);
        rElX = THREE.MathUtils.lerp(rElX, -1.55, k);
        hipsY -= 0.04 * k;
      } else if (ap < 0.65) {
        const k = (ap - 0.34) / 0.31;
        spineRotY = THREE.MathUtils.lerp(-0.46, 0.38, k);
        spineRotX += 0.22 * k;
        rShX = THREE.MathUtils.lerp(-0.95, -1.62, k);
        rShY = 0;
        rShZ = THREE.MathUtils.lerp(0.12, -0.08, k);
        rElX = THREE.MathUtils.lerp(-1.55, -0.08, k);
        lHipX = Math.max(lHipX, 0.35 * k);
      } else {
        const k = (ap - 0.65) / 0.35;
        spineRotY = THREE.MathUtils.lerp(0.38, 0, k);
        rShX = THREE.MathUtils.lerp(-1.62, -0.52, k);
        rElX = THREE.MathUtils.lerp(-0.08, -0.82, k);
      }
    } else if (variant === 1) {
      // Backhand left-to-right cross slash
      if (ap < 0.35) {
        const k = ap / 0.35;
        spineRotY = THREE.MathUtils.lerp(0, 0.62, k);
        rShX = THREE.MathUtils.lerp(rShX, -1.35, k);
        rShY = THREE.MathUtils.lerp(rShY, -0.85, k);
        rShZ = THREE.MathUtils.lerp(rShZ, -0.45, k);
        rElX = -0.52;
      } else if (ap < 0.65) {
        const k = (ap - 0.35) / 0.3;
        spineRotY = THREE.MathUtils.lerp(0.62, -0.64, k);
        spineRotX += 0.16 * k;
        rShX = THREE.MathUtils.lerp(-1.35, -0.78, k);
        rShY = THREE.MathUtils.lerp(-0.85, 0.68, k);
        rShZ = THREE.MathUtils.lerp(-0.45, 0.78, k);
        rElX = -0.18;
      } else {
        const k = (ap - 0.65) / 0.35;
        spineRotY = THREE.MathUtils.lerp(-0.64, 0, k);
        rShX = THREE.MathUtils.lerp(-0.78, -0.52, k);
        rElX = THREE.MathUtils.lerp(-0.18, -0.82, k);
      }
    } else {
      // Classic diagonal forehand right-to-left slash
      if (ap < 0.35) {
        const k = ap / 0.35;
        spineRotY = THREE.MathUtils.lerp(0, -0.56, k);
        rShX = THREE.MathUtils.lerp(rShX, -2.02, k);
        rShZ = THREE.MathUtils.lerp(rShZ, 0.74, k);
        rElX = THREE.MathUtils.lerp(rElX, -0.52, k);
      } else if (ap < 0.65) {
        const k = (ap - 0.35) / 0.3;
        spineRotY = THREE.MathUtils.lerp(-0.56, 0.62, k);
        spineRotX += 0.2 * k;
        rShX = THREE.MathUtils.lerp(-2.02, -0.55, k);
        rShY = THREE.MathUtils.lerp(-0.18, -0.94, k);
        rShZ = THREE.MathUtils.lerp(0.74, -0.28, k);
        rElX = THREE.MathUtils.lerp(-0.52, -0.15, k);
      } else {
        const k = (ap - 0.65) / 0.35;
        spineRotY = THREE.MathUtils.lerp(0.62, 0, k);
        rShX = THREE.MathUtils.lerp(-0.55, -0.52, k);
        rElX = THREE.MathUtils.lerp(-0.15, -0.82, k);
      }
    }
  } else if (p.action === 'heavy') {
    if (ap < 0.42) {
      const k = ap / 0.42;
      spineRotX = THREE.MathUtils.lerp(spineRotX, -0.25, k);
      spineRotY = THREE.MathUtils.lerp(0, variant === 1 ? 0.8 : -0.74, k);
      rShX = THREE.MathUtils.lerp(rShX, -2.6, k);
      rShZ = THREE.MathUtils.lerp(rShZ, variant === 1 ? -0.35 : 0.62, k);
      rElX = THREE.MathUtils.lerp(rElX, -0.28, k);
      hipsY -= 0.06 * k;
    } else if (ap < 0.7) {
      const k = (ap - 0.42) / 0.28;
      spineRotX = THREE.MathUtils.lerp(-0.25, 0.44, k);
      spineRotY = THREE.MathUtils.lerp(variant === 1 ? 0.8 : -0.74, variant === 1 ? -0.76 : 0.82, k);
      rShX = THREE.MathUtils.lerp(-2.6, -0.3, k);
      rShY = THREE.MathUtils.lerp(0, variant === 1 ? 0.65 : -0.85, k);
      rShZ = THREE.MathUtils.lerp(variant === 1 ? -0.35 : 0.62, variant === 1 ? 0.45 : -0.35, k);
      rElX = -0.1;
      hipsY -= 0.09 * Math.sin(k * Math.PI);
    } else {
      const k = (ap - 0.7) / 0.3;
      spineRotX = THREE.MathUtils.lerp(0.44, 0.08, k);
      spineRotY = THREE.MathUtils.lerp(0.82, 0, k);
    }
  } else if (p.action === 'clash') {
    // Coordinated metallic clash recoil: crossed guard rebound pushing torso back
    const rebound = Math.sin(ap * Math.PI);
    spineRotX = -0.32 * rebound;
    spineRotY = -0.26 * rebound;
    headRotX = -0.18 * rebound;
    hipsY -= 0.08 * rebound;
    rShX = -1.65 + rebound * 0.4;
    rShY = 0.35;
    rShZ = 0.32 + rebound * 0.22;
    rElX = -0.88;
    lShX = -1.35 + rebound * 0.28;
    lShY = -0.25;
    lElX = -0.95;
  } else if (p.action === 'parry') {
    // Crisp upward/outward steel deflect
    const snap = Math.sin(ap * Math.PI);
    spineRotY = 0.55 * snap;
    spineRotX = 0.1 * snap;
    rShX = -1.55 - snap * 0.35;
    rShY = -0.58 * snap;
    rShZ = 0.42 * snap;
    rElX = -0.68;
    lShX = -1.15;
    lElX = -0.9;
  } else if (p.action === 'punch') {
    const ext = ap < 0.4 ? ap / 0.4 : 1 - (ap - 0.4) / 0.6;
    const isLeft = variant % 2 === 1;
    spineRotY = (isLeft ? -0.58 : 0.58) * ext;
    spineRotX = 0.16 * ext;
    if (isLeft) {
      lShX = THREE.MathUtils.lerp(-0.95, -1.66, ext);
      lElX = THREE.MathUtils.lerp(-1.4, -0.06, ext);
      rShX = -0.88;
      rElX = -1.45;
    } else {
      rShX = THREE.MathUtils.lerp(-0.95, -1.66, ext);
      rElX = THREE.MathUtils.lerp(-1.4, -0.06, ext);
      lShX = -0.88;
      lElX = -1.45;
    }
  } else if (p.action === 'kick') {
    const ext = ap < 0.42 ? ap / 0.42 : 1 - (ap - 0.42) / 0.58;
    spineRotX = -0.28 * ext;
    hipsRotX = -0.14 * ext;
    rHipX = -1.48 * ext;
    rKneeX = (1 - ext * 0.92) * 1.15;
    lHipX = 0.18 * ext;
    lKneeX = 0.12;
    rShX = -0.4 + ext * 0.4;
    lShX = -0.9;
  } else if (p.action === 'bash') {
    const ext = ap < 0.38 ? ap / 0.38 : 1 - (ap - 0.38) / 0.62;
    spineRotX = 0.28 * ext;
    spineRotY = -0.42 * ext;
    hipsY -= 0.09 * ext;
    lShX = THREE.MathUtils.lerp(-1.1, -1.55, ext);
    lShY = THREE.MathUtils.lerp(0.32, 0.02, ext);
    lElX = THREE.MathUtils.lerp(-1.2, -0.48, ext);
    rShX = -0.65;
    rElX = -0.95;
  } else if (p.action === 'push') {
    const ext = ap < 0.36 ? ap / 0.36 : 1 - (ap - 0.36) / 0.64;
    spineRotX = 0.34 * ext;
    rShX = THREE.MathUtils.lerp(-0.9, -1.62, ext);
    lShX = THREE.MathUtils.lerp(-0.9, -1.62, ext);
    rElX = THREE.MathUtils.lerp(-1.2, -0.12, ext);
    lElX = THREE.MathUtils.lerp(-1.2, -0.12, ext);
  } else if (p.action === 'disarm') {
    const jolt = Math.sin(ap * Math.PI);
    spineRotY = 0.68 * jolt;
    spineRotX = -0.22 * jolt;
    rShX = -0.8 + jolt * 0.9;
    rShZ = 0.85 * jolt;
    rElX = -0.25;
    lShX = -0.6;
  } else if (p.action === 'dodge') {
    const arc = Math.sin(ap * Math.PI);
    hipsY -= 0.26 * arc;
    hipsRotX = 0.44 * arc;
    hipsRotZ = p.strafeX * -0.48 * arc;
    lKneeX = 0.92 * arc;
    rKneeX = 0.86 * arc;
    lShX = -0.82 * arc;
    rShX = -0.82 * arc;
  } else if (p.action === 'hit') {
    const jolt = Math.sin(ap * Math.PI);
    const zone = p.hitZone ?? 'torso';
    if (zone === 'head') {
      headRotX = -0.72 * jolt;
      headRotY = 0.45 * jolt * p.hitDirX;
      spineRotX = -0.44 * jolt * (p.hitDirZ >= 0 ? -1 : 1);
      rShX += 0.52 * jolt;
      lShX += 0.52 * jolt;
    } else if (zone === 'legs') {
      hipsY -= 0.24 * jolt;
      lKneeX += 0.68 * jolt;
      rKneeX += 0.52 * jolt;
      spineRotX += 0.38 * jolt;
    } else if (zone === 'arms') {
      spineRotY = 0.5 * jolt * (p.hitDirX >= 0 ? 1 : -1);
      rShZ += 0.68 * jolt;
      lShZ -= 0.46 * jolt;
      headRotX = -0.22 * jolt;
    } else {
      spineRotX = -0.36 * jolt * (p.hitDirZ >= 0 ? -1 : 1);
      spineRotY = 0.34 * jolt * p.hitDirX;
      headRotX = -0.28 * jolt;
      rShX += 0.4 * jolt;
      lShX += 0.35 * jolt;
    }
  } else if (p.action === 'pickup') {
    const crouch = Math.sin(ap * Math.PI);
    hipsY -= 0.42 * crouch;
    spineRotX += 0.58 * crouch;
    lKneeX += 1.02 * crouch;
    rKneeX += 1.02 * crouch;
    rShX = -1.25 * crouch;
  } else if (p.action === 'throw') {
    if (ap < 0.45) {
      const k = ap / 0.45;
      spineRotY = -0.7 * k;
      rShX = THREE.MathUtils.lerp(rShX, -2.6, k);
      rElX = -0.35;
    } else {
      const k = (ap - 0.45) / 0.55;
      spineRotY = THREE.MathUtils.lerp(-0.7, 0.65, k);
      rShX = THREE.MathUtils.lerp(-2.6, -0.5, k);
      rElX = -0.1;
    }
  } else if (p.action === 'grab') {
    const ext = ap < 0.35 ? ap / 0.35 : ap < 0.7 ? 1 : 1 - (ap - 0.7) / 0.3;
    spineRotX = 0.28 * ext;
    hipsY -= 0.08 * ext;
    lShX = THREE.MathUtils.lerp(-0.85, -1.68, ext);
    lShY = 0.3 * ext;
    lElX = THREE.MathUtils.lerp(-1.1, -0.35, ext);
    rShX = THREE.MathUtils.lerp(-0.85, -1.68, ext);
    rShY = -0.3 * ext;
    rElX = THREE.MathUtils.lerp(-1.1, -0.35, ext);
  } else if (p.action === 'roar') {
    const pulse = Math.sin(ap * Math.PI);
    spineRotX = -0.32 * pulse;
    headRotX = -0.38 * pulse;
    hipsY -= 0.05 * pulse;
    lShX = -0.95;
    lShZ = -0.92 * pulse;
    lElX = -0.65;
    rShX = -0.95;
    rShZ = 0.92 * pulse;
    rElX = -0.65;
  } else if (p.action === 'stomp') {
    const lift = ap < 0.48 ? ap / 0.48 : Math.max(0, 1 - (ap - 0.48) / 0.16);
    const slam = ap >= 0.48 && ap < 0.7 ? 1 : 0;
    hipsY = ap < 0.48 ? 0.98 + lift * 0.12 : 0.98 - slam * 0.22;
    rHipX = -1.25 * lift;
    rKneeX = 1.2 * lift;
    spineRotX = slam ? 0.34 : -0.18 * lift;
    rShX = -1.2 * lift;
    lShX = -1.2 * lift;
  }

  const k = p.action !== 'none' ? 24 : 15;
  rig.hips.position.y = damp(rig.hips.position.y, hipsY, k, dt);
  rig.hips.rotation.x = damp(rig.hips.rotation.x, hipsRotX, k, dt);
  rig.hips.rotation.z = damp(rig.hips.rotation.z, hipsRotZ, k, dt);
  rig.spine.rotation.x = damp(rig.spine.rotation.x, spineRotX, k, dt);
  rig.spine.rotation.y = damp(rig.spine.rotation.y, spineRotY, k, dt);
  rig.head.rotation.x = damp(rig.head.rotation.x, headRotX, k, dt);
  rig.head.rotation.y = damp(rig.head.rotation.y, headRotY, k, dt);

  rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, lHipX, k, dt);
  rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, rHipX, k, dt);
  rig.leftHip.rotation.z = damp(rig.leftHip.rotation.z, lHipZ, k, dt);
  rig.rightHip.rotation.z = damp(rig.rightHip.rotation.z, rHipZ, k, dt);
  rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, lKneeX, k, dt);
  rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rKneeX, k, dt);

  rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, rShX, k, dt);
  rig.rightShoulder.rotation.y = damp(rig.rightShoulder.rotation.y, rShY, k, dt);
  rig.rightShoulder.rotation.z = damp(rig.rightShoulder.rotation.z, rShZ, k, dt);
  rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rElX, k, dt);

  rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, lShX, k, dt);
  rig.leftShoulder.rotation.y = damp(rig.leftShoulder.rotation.y, lShY, k, dt);
  rig.leftShoulder.rotation.z = damp(rig.leftShoulder.rotation.z, lShZ, k, dt);
  rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, lElX, k, dt);

  for (let i = 0; i < rig.capeSegments.length; i++) {
    const seg = rig.capeSegments[i];
    const billow =
      0.24 + speed * 0.56 + Math.sin(p.time * (3.6 + speed * 5.2) - i * 0.85) * (0.1 + speed * 0.14);
    seg.rotation.x = damp(seg.rotation.x, i === 0 ? billow : billow * 0.3, 10, dt);
  }

  // Facial expression, blinking, eye look, and mouth animation
  if (rig.face) {
    const expr: FacialExpression = p.expression ?? (p.exhausted ? 'exhausted' : 'focused');
    const f = rig.face;
    let browRot = 0;
    let browY = 0.214;
    let lidBase = 0.22;
    let jawDrop = p.mouthOpen ?? 0;

    switch (expr) {
      case 'calm':
        browRot = 0;
        browY = 0.216;
        lidBase = 0.25;
        break;
      case 'focused':
        browRot = 0.18;
        browY = 0.207;
        lidBase = 0.34;
        break;
      case 'anger':
        browRot = 0.42;
        browY = 0.198;
        lidBase = 0.38;
        jawDrop = Math.max(jawDrop, 0.58);
        break;
      case 'fear':
        browRot = -0.3;
        browY = 0.228;
        lidBase = 0.08;
        jawDrop = Math.max(jawDrop, 0.36);
        break;
      case 'exhausted':
        browRot = -0.22;
        browY = 0.206;
        lidBase = 0.56;
        jawDrop = Math.max(jawDrop, 0.28 + Math.max(0, breathe) * 0.34);
        break;
      case 'pain':
        browRot = -0.36;
        browY = 0.202;
        lidBase = 0.72;
        jawDrop = Math.max(jawDrop, 0.7);
        break;
      case 'determined':
        browRot = 0.28;
        browY = 0.204;
        lidBase = 0.32;
        break;
      case 'victory':
        browRot = -0.1;
        browY = 0.22;
        lidBase = 0.22;
        jawDrop = Math.max(jawDrop, 0.22);
        break;
    }

    if (p.action === 'roar') {
      jawDrop = Math.max(jawDrop, 0.92);
      browRot = 0.48;
    }

    const blink = THREE.MathUtils.clamp(p.blinkWeight ?? 0, 0, 1);
    const lidScaleY = THREE.MathUtils.lerp(lidBase, 1.08, blink);
    f.eyelidL.scale.y = damp(f.eyelidL.scale.y, lidScaleY, 22, dt);
    f.eyelidR.scale.y = damp(f.eyelidR.scale.y, lidScaleY, 22, dt);
    f.eyelidL.position.y = damp(f.eyelidL.position.y, THREE.MathUtils.lerp(0.194, 0.175, lidScaleY), 22, dt);
    f.eyelidR.position.y = f.eyelidL.position.y;

    f.browL.rotation.z = damp(f.browL.rotation.z, -browRot, 14, dt);
    f.browR.rotation.z = damp(f.browR.rotation.z, browRot, 14, dt);
    f.browL.position.y = damp(f.browL.position.y, browY, 14, dt);
    f.browR.position.y = f.browL.position.y;

    const lx = THREE.MathUtils.clamp(p.lookX ?? 0, -0.012, 0.012);
    const ly = THREE.MathUtils.clamp(p.lookY ?? 0, -0.006, 0.006);
    f.pupilL.position.x = -0.06 + lx;
    f.pupilR.position.x = 0.06 + lx;
    f.pupilL.position.y = 0.175 + ly;
    f.pupilR.position.y = 0.175 + ly;

    f.jaw.rotation.x = damp(f.jaw.rotation.x, jawDrop * 0.28, 16, dt);
    f.mouth.scale.y = damp(f.mouth.scale.y, 1 + jawDrop * 1.65, 16, dt);
    f.teeth.visible = jawDrop > 0.44;
  }
}
