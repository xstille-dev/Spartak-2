import * as THREE from 'three';
import { createLeatherBumpMap, createMetalWearMap } from './textures';
import type { ShieldStyle, WeaponId, WeaponStats } from './types';

export const WEAPON_STATS: Record<WeaponId, WeaponStats> = {
  gladius: {
    id: 'gladius',
    damage: 22,
    heavyDamage: 38,
    range: 2.35,
    bladeStartOffset: 0.14,
    bladeEndOffset: 1.05,
    speed: 1.08,
    weight: 0.0,
    staminaLight: 14,
    staminaHeavy: 28,
    windup: 0.17,
    activeWindow: 0.2,
    recovery: 0.24,
    blockMitigation: 0.62,
    ranged: false,
    throwable: false,
    oneHanded: true,
    ammoStart: 0,
    knockback: 2.8,
    sweepAngle: Math.PI * 0.56,
  },
  dagger: {
    id: 'dagger',
    damage: 14,
    heavyDamage: 25,
    range: 1.85,
    bladeStartOffset: 0.09,
    bladeEndOffset: 0.66,
    speed: 1.48,
    weight: -0.05,
    staminaLight: 8,
    staminaHeavy: 18,
    windup: 0.1,
    activeWindow: 0.15,
    recovery: 0.15,
    blockMitigation: 0.42,
    ranged: false,
    throwable: false,
    oneHanded: true,
    ammoStart: 0,
    knockback: 1.6,
    sweepAngle: Math.PI * 0.42,
  },
  spear: {
    id: 'spear',
    damage: 24,
    heavyDamage: 40,
    range: 3.65,
    bladeStartOffset: 1.5,
    bladeEndOffset: 2.42,
    speed: 0.94,
    weight: 0.05,
    staminaLight: 16,
    staminaHeavy: 30,
    windup: 0.21,
    activeWindow: 0.2,
    recovery: 0.28,
    blockMitigation: 0.52,
    ranged: false,
    throwable: true,
    oneHanded: true,
    ammoStart: 3,
    knockback: 3.4,
    sweepAngle: Math.PI * 0.34,
  },
  trident: {
    id: 'trident',
    damage: 26,
    heavyDamage: 42,
    range: 3.4,
    bladeStartOffset: 1.4,
    bladeEndOffset: 2.32,
    speed: 0.98,
    weight: 0.06,
    staminaLight: 17,
    staminaHeavy: 32,
    windup: 0.22,
    activeWindow: 0.22,
    recovery: 0.27,
    blockMitigation: 0.58,
    ranged: false,
    throwable: false,
    oneHanded: false,
    ammoStart: 0,
    knockback: 3.8,
    sweepAngle: Math.PI * 0.48,
  },
  axe: {
    id: 'axe',
    damage: 30,
    heavyDamage: 50,
    range: 2.45,
    bladeStartOffset: 0.52,
    bladeEndOffset: 1.15,
    speed: 0.84,
    weight: 0.09,
    staminaLight: 21,
    staminaHeavy: 36,
    windup: 0.27,
    activeWindow: 0.22,
    recovery: 0.34,
    blockMitigation: 0.54,
    ranged: false,
    throwable: false,
    oneHanded: true,
    ammoStart: 0,
    knockback: 4.8,
    sweepAngle: Math.PI * 0.6,
  },
  scythe: {
    id: 'scythe',
    damage: 32,
    heavyDamage: 52,
    range: 3.25,
    bladeStartOffset: 1.05,
    bladeEndOffset: 2.15,
    speed: 0.82,
    weight: 0.1,
    staminaLight: 22,
    staminaHeavy: 38,
    windup: 0.28,
    activeWindow: 0.24,
    recovery: 0.36,
    blockMitigation: 0.48,
    ranged: false,
    throwable: false,
    oneHanded: false,
    ammoStart: 0,
    knockback: 4.5,
    sweepAngle: Math.PI * 0.72,
  },
  greatsword: {
    id: 'greatsword',
    damage: 36,
    heavyDamage: 58,
    range: 3.25,
    bladeStartOffset: 0.24,
    bladeEndOffset: 1.85,
    speed: 0.72,
    weight: 0.14,
    staminaLight: 24,
    staminaHeavy: 42,
    windup: 0.33,
    activeWindow: 0.25,
    recovery: 0.4,
    blockMitigation: 0.74,
    ranged: false,
    throwable: false,
    oneHanded: false,
    ammoStart: 0,
    knockback: 5.8,
    sweepAngle: Math.PI * 0.74,
  },
  bow: {
    id: 'bow',
    damage: 28,
    heavyDamage: 46,
    range: 36,
    bladeStartOffset: 0,
    bladeEndOffset: 0,
    speed: 0.9,
    weight: 0.02,
    staminaLight: 12,
    staminaHeavy: 22,
    windup: 0.3,
    activeWindow: 0.12,
    recovery: 0.34,
    blockMitigation: 0.25,
    ranged: true,
    throwable: false,
    oneHanded: false,
    ammoStart: 12,
    knockback: 2.2,
    sweepAngle: Math.PI * 0.18,
  },
};

export interface WeaponMaterials {
  steel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  stringMat: THREE.MeshStandardMaterial;
}

let cachedMats: WeaponMaterials | null = null;

function getWeaponMats(): WeaponMaterials {
  if (cachedMats) return cachedMats;
  const wear = createMetalWearMap(256);
  const leatherBump = createLeatherBumpMap(256);
  cachedMats = {
    steel: new THREE.MeshStandardMaterial({
      color: 0xaab0b8,
      metalness: 0.88,
      roughness: 0.28,
      bumpMap: wear.bump,
      bumpScale: 0.022,
      roughnessMap: wear.roughness,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x454a52,
      metalness: 0.84,
      roughness: 0.38,
      bumpMap: wear.bump,
      bumpScale: 0.022,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x9c6c31,
      metalness: 0.82,
      roughness: 0.34,
      bumpMap: wear.bump,
      bumpScale: 0.02,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xc29542,
      metalness: 0.88,
      roughness: 0.26,
      bumpMap: wear.bump,
      bumpScale: 0.018,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x4a2f1a,
      metalness: 0.02,
      roughness: 0.84,
      bumpMap: leatherBump,
      bumpScale: 0.015,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x2e1b10,
      metalness: 0.04,
      roughness: 0.88,
      bumpMap: leatherBump,
      bumpScale: 0.028,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0x731915,
      metalness: 0.06,
      roughness: 0.78,
    }),
    stringMat: new THREE.MeshStandardMaterial({
      color: 0xbcae98,
      metalness: 0,
      roughness: 0.92,
    }),
  };
  return cachedMats;
}

function makeBladeShape(length: number, baseWidth: number, tipOffset: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -baseWidth * 0.5);
  s.lineTo(length * 0.74, -baseWidth * 0.42);
  s.lineTo(length + tipOffset, 0);
  s.lineTo(length * 0.74, baseWidth * 0.42);
  s.lineTo(0, baseWidth * 0.5);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/** Builds a composite multi-part PBR weapon aligned along +Z (pointing forward from grip at 0,0,0). */
export function buildWeaponMesh(id: WeaponId): THREE.Group {
  const m = getWeaponMats();
  const group = new THREE.Group();
  group.name = `weapon_${id}`;

  if (id === 'gladius') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.24, 10), m.leather);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = 0.02;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), m.bronze);
    pommel.position.z = -0.12;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.055), m.bronze);
    guard.position.z = 0.14;
    const blade = new THREE.Mesh(makeBladeShape(0.86, 0.11, 0.12), m.steel);
    blade.rotation.y = -Math.PI / 2;
    blade.rotation.x = Math.PI / 2;
    blade.position.z = 0.62;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.034, 0.62), m.darkSteel);
    fuller.position.z = 0.52;
    group.add(grip, pommel, guard, blade, fuller);
  } else if (id === 'dagger') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.18, 8), m.leather);
    grip.rotation.x = Math.PI / 2;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), m.bronze);
    pommel.position.z = -0.1;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), m.bronze);
    guard.position.z = 0.09;
    const blade = new THREE.Mesh(makeBladeShape(0.46, 0.08, 0.08), m.steel);
    blade.rotation.y = -Math.PI / 2;
    blade.rotation.x = Math.PI / 2;
    blade.position.z = 0.36;
    group.add(grip, pommel, guard, blade);
  } else if (id === 'greatsword') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.035, 0.48, 10), m.leather);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = -0.06;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 1), m.gold);
    pommel.position.z = -0.32;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.065), m.bronze);
    guard.position.z = 0.18;
    const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 6), m.gold);
    tipL.rotation.z = Math.PI / 2;
    tipL.position.set(-0.24, 0, 0.18);
    const tipR = tipL.clone();
    tipR.rotation.z = -Math.PI / 2;
    tipR.position.x = 0.24;
    const blade = new THREE.Mesh(makeBladeShape(1.52, 0.15, 0.18), m.steel);
    blade.rotation.y = -Math.PI / 2;
    blade.rotation.x = Math.PI / 2;
    blade.position.z = 1.02;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 1.08), m.darkSteel);
    fuller.position.z = 0.86;
    group.add(grip, pommel, guard, tipL, tipR, blade, fuller);
  } else if (id === 'spear') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 2.5, 10), m.wood);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.65;
    const butt = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 8), m.bronze);
    butt.rotation.x = -Math.PI / 2;
    butt.position.z = -0.66;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.14, 8), m.bronze);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 1.88;
    const tip = new THREE.Mesh(makeBladeShape(0.42, 0.11, 0.08), m.steel);
    tip.rotation.y = -Math.PI / 2;
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 2.15;
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), m.leather);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.z = 0.02;
    group.add(shaft, butt, collar, tip, wrap);
  } else if (id === 'trident') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 2.35, 10), m.wood);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.55;
    const butt = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), m.bronze);
    butt.position.z = -0.62;
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.07), m.gold);
    crossbar.position.z = 1.72;
    const centerProng = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.55, 6), m.steel);
    centerProng.rotation.x = Math.PI / 2;
    centerProng.position.z = 2.02;
    const leftProng = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.45, 6), m.steel);
    leftProng.rotation.x = Math.PI / 2;
    leftProng.position.set(-0.18, 0, 1.97);
    const rightProng = leftProng.clone();
    rightProng.position.x = 0.18;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 8), m.leather);
    grip.rotation.x = Math.PI / 2;
    group.add(shaft, butt, crossbar, centerProng, leftProng, rightProng, grip);
  } else if (id === 'scythe') {
    // Ancient War Scythe: curved forged crescent blade on long ash pole with iron collar
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.25, 10), m.wood);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.62;
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.18, 8), m.darkSteel);
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.z = 1.72;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.38, 8), m.leather);
    grip.rotation.x = Math.PI / 2;
    grip.position.z = 0.05;
    const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.12, 8), m.bronze);
    butt.rotation.x = Math.PI / 2;
    butt.position.z = -0.5;

    const scytheShape = new THREE.Shape();
    scytheShape.moveTo(0, -0.04);
    scytheShape.quadraticCurveTo(0.45, -0.14, 0.92, -0.52);
    scytheShape.quadraticCurveTo(0.56, -0.02, 0, 0.09);
    scytheShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(scytheShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    const blade = new THREE.Mesh(bladeGeo, m.steel);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0.0, 0.015, 1.74);
    group.add(shaft, ferrule, grip, butt, blade);
  } else if (id === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.18, 10), m.wood);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.36;
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.1, 8), m.bronze);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.z = -0.24;
    const axeHeadShape = new THREE.Shape();
    axeHeadShape.moveTo(0, -0.06);
    axeHeadShape.lineTo(0.28, -0.22);
    axeHeadShape.quadraticCurveTo(0.36, 0, 0.28, 0.22);
    axeHeadShape.lineTo(0, 0.06);
    axeHeadShape.closePath();
    const headGeo = new THREE.ExtrudeGeometry(axeHeadShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.009,
      bevelSegments: 2,
    });
    headGeo.center();
    const blade = new THREE.Mesh(headGeo, m.steel);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0.16, 0, 0.84);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.16), m.darkSteel);
    collar.position.z = 0.84;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), m.darkSteel);
    spike.rotation.z = Math.PI / 2;
    spike.position.set(-0.12, 0, 0.84);
    group.add(shaft, pommel, blade, collar, spike);
  } else if (id === 'bow') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.78, -0.22),
      new THREE.Vector3(0, -0.45, 0.1),
      new THREE.Vector3(0, 0, 0.18),
      new THREE.Vector3(0, 0.45, 0.1),
      new THREE.Vector3(0, 0.78, -0.22),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.028, 8, false), m.wood);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 8), m.leather);
    grip.position.z = 0.18;
    const tipTop = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), m.bronze);
    tipTop.position.set(0, 0.78, -0.22);
    const tipBot = tipTop.clone();
    tipBot.position.y = -0.78;
    const bowstring = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.56, 5), m.stringMat);
    bowstring.position.set(0, 0, -0.22);
    bowstring.name = 'bowstring';
    const nockedArrow = new THREE.Group();
    nockedArrow.name = 'nockedArrow';
    const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), m.wood);
    ash.rotation.x = Math.PI / 2;
    ash.position.z = 0.22;
    const atip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 5), m.steel);
    atip.rotation.x = Math.PI / 2;
    atip.position.z = 0.68;
    nockedArrow.add(ash, atip);
    group.add(limb, grip, tipTop, tipBot, bowstring, nockedArrow);
  }

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;
    }
  });

  return group;
}

export function getShieldColorFromStyle(style: ShieldStyle): number {
  switch (style) {
    case 'crimson':
      return 0x731915;
    case 'eagle':
      return 0x7f1f18;
    case 'bronze':
      return 0x8a612c;
    case 'dark':
      return 0x262426;
  }
}

/** Builds a curved Roman scutum / gladiator shield. */
export function buildShieldMesh(accentColor: number, isEagle = false): THREE.Group {
  const m = getWeaponMats();
  const group = new THREE.Group();
  group.name = 'scutum_shield';

  const faceMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.16,
    roughness: 0.62,
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.92, 16, 1, true, -0.68, 1.36),
    faceMat
  );
  body.scale.set(1, 1, 0.58);
  body.position.z = -0.26;
  const backBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.61, 0.61, 0.9, 16, 1, true, -0.68, 1.36),
    m.wood
  );
  backBody.material = m.wood.clone();
  backBody.material.side = THREE.BackSide;
  backBody.scale.set(1, 1, 0.58);
  backBody.position.z = -0.265;

  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), isEagle ? m.gold : m.bronze);
  boss.rotation.x = Math.PI / 2;
  boss.position.z = 0.1;
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.06), isEagle ? m.gold : m.bronze);
  trimTop.position.set(0, 0.45, 0.01);
  const trimBot = trimTop.clone();
  trimBot.position.y = -0.45;
  const verticalRib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.04), isEagle ? m.gold : m.bronze);
  verticalRib.position.z = 0.09;

  group.add(body, backBody, boss, trimTop, trimBot, verticalRib);
  if (isEagle) {
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.03), m.gold);
    wingL.position.set(-0.2, 0.18, 0.08);
    wingL.rotation.z = 0.28;
    const wingR = wingL.clone();
    wingR.position.x = 0.2;
    wingR.rotation.z = -0.28;
    group.add(wingL, wingR);
  }
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function buildArrowMesh(): THREE.Group {
  const m = getWeaponMats();
  const group = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.98, 6), m.wood);
  shaft.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 5), m.steel);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.54;
  const fletchMat = new THREE.MeshStandardMaterial({ color: 0xcabfaf, roughness: 0.9, side: THREE.DoubleSide });
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.2), fletchMat);
  f1.rotation.x = Math.PI / 2;
  f1.position.z = -0.4;
  const f2 = f1.clone();
  f2.rotation.z = Math.PI / 2;
  group.add(shaft, tip, f1, f2);
  return group;
}
