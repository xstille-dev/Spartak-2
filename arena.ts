import * as THREE from 'three';
import type { ArenaTheme, WeaponId } from './types';
import {
  createDustTexture,
  createSandPBR,
  createSkyDomeTexture,
  createTravertinePBR,
} from './textures';
import { WEAPON_STATS, buildShieldMesh, buildWeaponMesh } from './weapons';

export interface ArenaPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunHex: string;
  cloudTint: string;
  fogColor: number;
  fogDensity: number;
  sandBase: string;
  sandDark: string;
  stoneBase: string;
  stoneMortar: string;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  bannerColor: number;
  hasTorches: boolean;
}

export const ARENA_PALETTES: Record<ArenaTheme, ArenaPalette> = {
  training: {
    skyTop: '#1d3c61',
    skyMid: '#557fa8',
    skyHorizon: '#c2ab84',
    sunHex: '#ffe9b8',
    cloudTint: 'rgba(255,240,210,0.22)',
    fogColor: 0x9e8b6d,
    fogDensity: 0.0048,
    sandBase: '#9e774c',
    sandDark: '#694a28',
    stoneBase: '#8e7f69',
    stoneMortar: '#4d4131',
    sunColor: 0xffd599,
    sunIntensity: 1.72,
    sunPos: [34, 34, -24],
    hemiSky: 0x76a2cc,
    hemiGround: 0x5c4227,
    hemiIntensity: 0.38,
    bannerColor: 0x7a1a14,
    hasTorches: false,
  },
  stone: {
    skyTop: '#1a3454',
    skyMid: '#4c6d8e',
    skyHorizon: '#b5a387',
    sunHex: '#ffe6b3',
    cloudTint: 'rgba(240,226,204,0.2)',
    fogColor: 0x91816a,
    fogDensity: 0.0052,
    sandBase: '#96724b',
    sandDark: '#5e4326',
    stoneBase: '#827664',
    stoneMortar: '#42392c',
    sunColor: 0xffd294,
    sunIntensity: 1.65,
    sunPos: [-32, 30, -22],
    hemiSky: 0x6f96bc,
    hemiGround: 0x523c24,
    hemiIntensity: 0.36,
    bannerColor: 0x741712,
    hasTorches: false,
  },
  desert: {
    skyTop: '#24486e',
    skyMid: '#96744e',
    skyHorizon: '#c49a64',
    sunHex: '#ffe2a6',
    cloudTint: 'rgba(255,214,164,0.2)',
    fogColor: 0xa67f4d,
    fogDensity: 0.006,
    sandBase: '#a87d4b',
    sandDark: '#6e4921',
    stoneBase: '#947752',
    stoneMortar: '#4f3a22',
    sunColor: 0xffc675,
    sunIntensity: 1.82,
    sunPos: [38, 26, -18],
    hemiSky: 0xc2a178,
    hemiGround: 0x664320,
    hemiIntensity: 0.38,
    bannerColor: 0x7d1e14,
    hasTorches: false,
  },
  sunset: {
    skyTop: '#14172e',
    skyMid: '#6e3229',
    skyHorizon: '#bf6c34',
    sunHex: '#ffc070',
    cloudTint: 'rgba(255,152,92,0.24)',
    fogColor: 0x874c2c,
    fogDensity: 0.0056,
    sandBase: '#94653c',
    sandDark: '#59361b',
    stoneBase: '#7a604b',
    stoneMortar: '#38271c',
    sunColor: 0xff9347,
    sunIntensity: 1.75,
    sunPos: [40, 17, -28],
    hemiSky: 0xb8663e,
    hemiGround: 0x3f2818,
    hemiIntensity: 0.34,
    bannerColor: 0x6e1412,
    hasTorches: true,
  },
  underground: {
    skyTop: '#090c17',
    skyMid: '#181929',
    skyHorizon: '#3b261f',
    sunHex: '#e0a268',
    cloudTint: 'rgba(110,78,68,0.16)',
    fogColor: 0x241914,
    fogDensity: 0.0085,
    sandBase: '#6e543a',
    sandDark: '#3b2919',
    stoneBase: '#5e5247',
    stoneMortar: '#29211b',
    sunColor: 0xffb36c,
    sunIntensity: 1.25,
    sunPos: [18, 28, -16],
    hemiSky: 0x524c66,
    hemiGround: 0x2e1f14,
    hemiIntensity: 0.34,
    bannerColor: 0x661310,
    hasTorches: true,
  },
  imperial: {
    skyTop: '#162945',
    skyMid: '#6b524c',
    skyHorizon: '#bf9562',
    sunHex: '#ffe6b0',
    cloudTint: 'rgba(245,208,166,0.22)',
    fogColor: 0x9c764e,
    fogDensity: 0.0048,
    sandBase: '#a17c50',
    sandDark: '#694926',
    stoneBase: '#9c8d77',
    stoneMortar: '#524534',
    sunColor: 0xffcb82,
    sunIntensity: 1.75,
    sunPos: [34, 24, -22],
    hemiSky: 0xc29e74,
    hemiGround: 0x593f24,
    hemiIntensity: 0.38,
    bannerColor: 0x7a1410,
    hasTorches: true,
  },
  colosseum: {
    skyTop: '#131d33',
    skyMid: '#6b3b2d',
    skyHorizon: '#c48345',
    sunHex: '#ffd18a',
    cloudTint: 'rgba(240,178,118,0.24)',
    fogColor: 0x91603a,
    fogDensity: 0.0046,
    sandBase: '#9c7143',
    sandDark: '#614120',
    stoneBase: '#948369',
    stoneMortar: '#473a2a',
    sunColor: 0xffb361,
    sunIntensity: 1.85,
    sunPos: [40, 22, -28],
    hemiSky: 0xb87e52,
    hemiGround: 0x4d321c,
    hemiIntensity: 0.4,
    bannerColor: 0x7f1310,
    hasTorches: true,
  },
};

export interface WeaponRackSlot {
  id: number;
  x: number;
  z: number;
  weapon: WeaponId;
  hasShield: boolean;
  ammo: number;
  taken: boolean;
  mesh: THREE.Object3D;
  shieldMesh: THREE.Object3D | null;
}

export interface ArenaBuild {
  group: THREE.Group;
  pillars: Array<{ x: number; z: number; radius: number }>;
  weaponRacks: WeaponRackSlot[];
  crowdMeshBody: THREE.InstancedMesh | null;
  crowdMeshHead: THREE.InstancedMesh | null;
  crowdMeshArms: THREE.InstancedMesh | null;
  crowdBaseTransforms: Array<{ pos: THREE.Vector3; rotY: number; scale: THREE.Vector3; phase: number }>;
  crowdExcitement: number;
  crowdReactionTimer: number;
  banners: THREE.Mesh[];
  torchLights: THREE.PointLight[];
  torchFlames: THREE.Mesh[];
  mainGateLeft: THREE.Mesh;
  mainGateRight: THREE.Mesh;
  dustPoints: THREE.Points;
  radius: number;
  dispose: () => void;
}

/**
 * Builds a monumental open-air Roman Colosseum with multi-tier arcades, arches,
 * engaged columns, carved stairways, stone debris, subtle sunbeams, and animated instanced spectators.
 */
export function buildArena(
  scene: THREE.Scene,
  theme: ArenaTheme,
  radius: number,
  pillarCount: number,
  crowdDensity: number,
  particleQuality: number,
  textureSize: number,
  anisotropy: number,
  shadowEnabled: boolean,
  shadowSize: number
): ArenaBuild {
  const palette = ARENA_PALETTES[theme];
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Open-air atmospheric sky dome + crisp horizon fog
  scene.background = new THREE.Color(palette.fogColor);
  scene.fog = new THREE.FogExp2(palette.fogColor, palette.fogDensity);

  const skyTex = createSkyDomeTexture(
    palette.skyTop,
    palette.skyMid,
    palette.skyHorizon,
    palette.sunHex,
    palette.cloudTint
  );
  disposables.push(skyTex);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 18), skyMat);
  group.add(skyDome);
  disposables.push(skyDome.geometry, skyMat);

  // Balanced physically-inspired sunlight + hemisphere fill + subtle rim light
  const keyLight = new THREE.DirectionalLight(palette.sunColor, palette.sunIntensity);
  keyLight.position.set(...palette.sunPos);
  keyLight.castShadow = shadowEnabled;
  if (shadowEnabled) {
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    const d = radius + 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 120;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
  }
  group.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(
    palette.hemiSky,
    palette.hemiGround,
    palette.hemiIntensity
  );
  group.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0xdca878, 0.28);
  rimLight.position.set(-palette.sunPos[0] * 0.75, 18, -palette.sunPos[2] * 0.75);
  group.add(rimLight);

  // Procedural PBR texture sets (albedo + bump + roughness)
  const sandPBR = createSandPBR(palette.sandBase, palette.sandDark, textureSize, anisotropy);
  const stonePBR = createTravertinePBR(palette.stoneBase, palette.stoneMortar, textureSize, anisotropy, 6, 2);
  disposables.push(sandPBR, stonePBR);

  // Detailed battlefield sand floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: sandPBR.map,
    bumpMap: sandPBR.bumpMap,
    bumpScale: 0.09,
    roughnessMap: sandPBR.roughnessMap,
    roughness: 0.96,
    metalness: 0.02,
  });
  const arenaFloor = new THREE.Mesh(new THREE.CircleGeometry(radius + 2.8, 64), floorMat);
  arenaFloor.rotation.x = -Math.PI / 2;
  arenaFloor.receiveShadow = true;
  group.add(arenaFloor);
  disposables.push(arenaFloor.geometry, floorMat);

  // Exterior landscape skirt so world extends naturally to horizon mountains
  const outerMat = new THREE.MeshStandardMaterial({
    color: palette.stoneMortar,
    roughness: 0.98,
    metalness: 0,
  });
  const outerGround = new THREE.Mesh(new THREE.RingGeometry(radius + 2.8, 225, 42), outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.1;
  group.add(outerGround);
  disposables.push(outerGround.geometry, outerMat);

  // Faint Roman chalk/dug sand combat rings (avoid z-fighting with polygonOffset)
  const ringMat = new THREE.MeshStandardMaterial({
    color: palette.sandDark,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    transparent: true,
    opacity: 0.42,
  });
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(5.1, 5.55, 56), ringMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.015;
  group.add(centerRing);
  const midRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.56, radius * 0.56 + 0.36, 64), ringMat);
  midRing.rotation.x = -Math.PI / 2;
  midRing.position.y = 0.015;
  group.add(midRing);
  disposables.push(centerRing.geometry, midRing.geometry, ringMat);

  // Scatter small pebbles & sand rocks around edge for grounded realism (instanced!)
  const stoneCount = 68;
  const pebbleGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: palette.stoneBase,
    roughness: 0.92,
    metalness: 0.02,
  });
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, stoneCount);
  const pDummy = new THREE.Object3D();
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const rr = radius * (0.28 + Math.pow(Math.random(), 0.7) * 0.69);
    const sc = 0.5 + Math.random() * 1.15;
    pDummy.position.set(Math.sin(a) * rr, 0.05 * sc, Math.cos(a) * rr);
    pDummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    pDummy.scale.set(sc * 1.2, sc * 0.55, sc);
    pDummy.updateMatrix();
    pebbleInst.setMatrixAt(i, pDummy.matrix);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  pebbleInst.receiveShadow = true;
  pebbleInst.computeBoundingSphere();
  group.add(pebbleInst);
  disposables.push(pebbleGeo, pebbleMat);

  // Primary Architectural Materials
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stonePBR.map,
    bumpMap: stonePBR.bumpMap,
    bumpScale: 0.14,
    roughnessMap: stonePBR.roughnessMap,
    roughness: 0.88,
    metalness: 0.03,
  });
  const stoneDoubleMat = stoneMat.clone();
  stoneDoubleMat.side = THREE.DoubleSide;

  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: palette.stoneBase,
    bumpMap: stonePBR.bumpMap,
    bumpScale: 0.07,
    roughness: 0.78,
    metalness: 0.04,
  });
  const darkArchMat = new THREE.MeshStandardMaterial({
    color: 0x1e1611,
    roughness: 0.96,
    metalness: 0.02,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4f321c,
    roughness: 0.86,
    metalness: 0.02,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a2726,
    metalness: 0.84,
    roughness: 0.36,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xdab059,
    metalness: 0.88,
    roughness: 0.24,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: palette.bannerColor,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xdccbb0,
    roughness: 0.92,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.86,
  });
  disposables.push(stoneMat, stoneDoubleMat, trimStoneMat, darkArchMat, woodMat, ironMat, goldMat, bannerMat, sailMat);

  // Monumental Podium Wall (open-ended cylinder + carved coping cornice)
  const wallHeight = theme === 'training' ? 3.5 : 4.4;
  const podiumWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.55, radius + 0.35, wallHeight, 60, 1, true),
    stoneDoubleMat
  );
  podiumWall.position.y = wallHeight * 0.5;
  podiumWall.receiveShadow = true;
  group.add(podiumWall);
  disposables.push(podiumWall.geometry);

  const podiumLedge = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.65, 0.38, 10, 60),
    trimStoneMat
  );
  podiumLedge.rotation.x = Math.PI / 2;
  podiumLedge.position.y = wallHeight;
  group.add(podiumLedge);
  disposables.push(podiumLedge.geometry);

  // Subtle base sand-to-wall plinth ring
  const basePlinth = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.25, 0.26, 6, 60),
    trimStoneMat
  );
  basePlinth.rotation.x = Math.PI / 2;
  basePlinth.position.y = 0.2;
  group.add(basePlinth);
  disposables.push(basePlinth.geometry);

  // Open-air stepped amphitheater tiers (openEnded = true fixes the old flat ceiling bug!)
  const tierCount = theme === 'colosseum' ? 5 : theme === 'imperial' ? 4 : theme === 'training' ? 2 : 3;
  const crowdBaseTransforms: ArenaBuild['crowdBaseTransforms'] = [];

  for (let t = 0; t < tierCount; t++) {
    const innerR = radius + 1.2 + t * 3.2;
    const tierY = wallHeight + t * 2.1;

    // Riser wall (OPEN-ENDED so the sky above is completely open!)
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR, innerR, 2.1, 56, 1, true),
      stoneDoubleMat
    );
    riser.position.y = tierY + 1.05;
    group.add(riser);
    disposables.push(riser.geometry);

    // Seat bench step ring
    const seatRing = new THREE.Mesh(
      new THREE.RingGeometry(innerR - 0.12, innerR + 3.3, 56),
      trimStoneMat
    );
    seatRing.rotation.x = -Math.PI / 2;
    seatRing.position.y = tierY + 0.08;
    seatRing.receiveShadow = true;
    group.add(seatRing);
    disposables.push(seatRing.geometry);

    // Radial stone stairways dividing the seating cavea
    if (t === 0) {
      const stairCount = 8;
      for (let s = 0; s < stairCount; s++) {
        const sa = (s / stairCount) * Math.PI * 2 + Math.PI / 8;
        const stairLen = tierCount * 3.3;
        const stair = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, stairLen), trimStoneMat);
        const midR = radius + 1.2 + stairLen * 0.48;
        stair.position.set(Math.sin(sa) * midR, wallHeight + tierCount * 0.95, Math.cos(sa) * midR);
        stair.rotation.y = sa;
        stair.rotation.x = -0.56;
        group.add(stair);
      }
    }

    // Crowd positions around each open-air tier
    const densityStep = Math.round(Math.max(28, (radius * 2.5 + t * 10) * crowdDensity));
    for (let i = 0; i < densityStep; i++) {
      const ang = (i / densityStep) * Math.PI * 2 + t * 0.15;
      if (t === 0 && Math.abs(Math.sin(ang)) < 0.2 && Math.cos(ang) < -0.5) continue;
      if (t === 0 && Math.abs(Math.sin(ang)) < 0.28 && Math.cos(ang) > 0.5) continue;
      if (Math.random() > 0.9) continue;
      const r = innerR + 1.4 + (Math.random() - 0.5) * 1.1;
      crowdBaseTransforms.push({
        pos: new THREE.Vector3(Math.sin(ang) * r, tierY + 0.65, Math.cos(ang) * r),
        rotY: ang + Math.PI,
        scale: new THREE.Vector3(
          0.9 + Math.random() * 0.22,
          0.86 + Math.random() * 0.28,
          0.9 + Math.random() * 0.2
        ),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // Three-part Instanced Spectators (tunic body + varied skin-tone head + animated cheering arms)
  let crowdMeshBody: THREE.InstancedMesh | null = null;
  let crowdMeshHead: THREE.InstancedMesh | null = null;
  let crowdMeshArms: THREE.InstancedMesh | null = null;
  if (crowdBaseTransforms.length > 0) {
    const bodyGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.85, 6);
    const headGeo = new THREE.SphereGeometry(0.19, 7, 6);
    const armGeo = new THREE.BoxGeometry(0.76, 0.14, 0.14);
    const specMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
    const headMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0 });
    const armMat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0 });

    crowdMeshBody = new THREE.InstancedMesh(bodyGeo, specMat, crowdBaseTransforms.length);
    crowdMeshHead = new THREE.InstancedMesh(headGeo, headMat, crowdBaseTransforms.length);
    crowdMeshArms = new THREE.InstancedMesh(armGeo, armMat, crowdBaseTransforms.length);
    const dummy = new THREE.Object3D();
    const tunicPalette = [0xd4c3a4, 0x912c24, 0x45586e, 0xb08446, 0x6c513c, 0xded2b8, 0x5c424b, 0x73634a, 0x3b5949, 0x875c42];
    const headPalette = [0xc99672, 0xa87450, 0x86563a, 0xd8b190, 0x6e462d];
    const tmpColor = new THREE.Color();

    crowdBaseTransforms.forEach((c, idx) => {
      dummy.position.copy(c.pos);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.copy(c.scale);
      dummy.updateMatrix();
      crowdMeshBody!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(c.pos.x, c.pos.y + 0.58 * c.scale.y, c.pos.z);
      dummy.scale.setScalar(c.scale.x);
      dummy.updateMatrix();
      crowdMeshHead!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(c.pos.x, c.pos.y + 0.25 * c.scale.y, c.pos.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.copy(c.scale);
      dummy.updateMatrix();
      crowdMeshArms!.setMatrixAt(idx, dummy.matrix);

      tmpColor.setHex(tunicPalette[idx % tunicPalette.length]);
      tmpColor.offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
      crowdMeshBody!.setColorAt(idx, tmpColor);
      crowdMeshArms!.setColorAt(idx, tmpColor);

      tmpColor.setHex(headPalette[idx % headPalette.length]);
      crowdMeshHead!.setColorAt(idx, tmpColor);
    });

    crowdMeshBody.instanceMatrix.needsUpdate = true;
    crowdMeshHead.instanceMatrix.needsUpdate = true;
    crowdMeshArms.instanceMatrix.needsUpdate = true;
    if (crowdMeshBody.instanceColor) crowdMeshBody.instanceColor.needsUpdate = true;
    if (crowdMeshHead.instanceColor) crowdMeshHead.instanceColor.needsUpdate = true;
    if (crowdMeshArms.instanceColor) crowdMeshArms.instanceColor.needsUpdate = true;
    crowdMeshBody.computeBoundingSphere();
    crowdMeshHead.computeBoundingSphere();
    crowdMeshArms.computeBoundingSphere();
    group.add(crowdMeshBody, crowdMeshHead, crowdMeshArms);
    disposables.push(bodyGeo, headGeo, armGeo, specMat, headMat, armMat);
  }

  // Monumental Multi-Story Roman Colosseum Arcade (Arches + Engaged Columns + Cornices)
  const outerColR = radius + 1.2 + tierCount * 3.2 + 0.6;
  const arcadeStories = theme === 'colosseum' ? 3 : theme === 'imperial' ? 2 : 1;
  const storyH = theme === 'colosseum' ? 5.6 : 5.0;
  const baseArcadeY = wallHeight + tierCount * 2.1;
  const bays = theme === 'colosseum' ? 28 : 22;

  const colGeo = new THREE.CylinderGeometry(0.46, 0.58, storyH, 10);
  const archVoidGeo = new THREE.BoxGeometry(2.8, storyH * 0.68, 0.9);
  const totalCols = bays * arcadeStories;
  const colInst = new THREE.InstancedMesh(colGeo, trimStoneMat, totalCols);
  const archInst = new THREE.InstancedMesh(archVoidGeo, darkArchMat, totalCols);
  const colDummy = new THREE.Object3D();
  const voidDummy = new THREE.Object3D();

  let ci = 0;
  for (let st = 0; st < arcadeStories; st++) {
    const sy = baseArcadeY + st * storyH;
    // Solid travertine entablature cornice belt per story (open-ended!)
    const wallBand = new THREE.Mesh(
      new THREE.CylinderGeometry(outerColR + 0.55, outerColR + 0.55, storyH, 56, 1, true),
      stoneDoubleMat
    );
    wallBand.position.y = sy + storyH * 0.5;
    group.add(wallBand);
    disposables.push(wallBand.geometry);

    const cornice = new THREE.Mesh(
      new THREE.TorusGeometry(outerColR + 0.2, 0.48, 8, 56),
      trimStoneMat
    );
    cornice.rotation.x = Math.PI / 2;
    cornice.position.y = sy + storyH;
    group.add(cornice);
    disposables.push(cornice.geometry);

    for (let i = 0; i < bays; i++) {
      const a = (i / bays) * Math.PI * 2;
      colDummy.position.set(
        Math.sin(a) * (outerColR - 0.15),
        sy + storyH * 0.5,
        Math.cos(a) * (outerColR - 0.15)
      );
      colDummy.rotation.set(0, a, 0);
      colDummy.updateMatrix();
      colInst.setMatrixAt(ci, colDummy.matrix);

      // Dark recessed archway between engaged columns
      const midA = a + Math.PI / bays;
      voidDummy.position.set(
        Math.sin(midA) * (outerColR + 0.25),
        sy + storyH * 0.36,
        Math.cos(midA) * (outerColR + 0.25)
      );
      voidDummy.rotation.set(0, midA, 0);
      voidDummy.updateMatrix();
      archInst.setMatrixAt(ci, voidDummy.matrix);
      ci++;
    }
  }
  colInst.instanceMatrix.needsUpdate = true;
  archInst.instanceMatrix.needsUpdate = true;
  colInst.computeBoundingSphere();
  archInst.computeBoundingSphere();
  group.add(colInst, archInst);
  disposables.push(colGeo, archVoidGeo);

  // Velarium Roman sun-awning sails strictly around the outer upper rim (huge open sky center!)
  if (theme === 'colosseum' || theme === 'imperial' || theme === 'sunset') {
    const sailTopY = baseArcadeY + arcadeStories * storyH + 1.8;
    const sailCount = 14;
    for (let i = 0; i < sailCount; i++) {
      const a = (i / sailCount) * Math.PI * 2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.8, 6), woodMat);
      pole.position.set(Math.sin(a) * (outerColR + 0.4), sailTopY + 1.2, Math.cos(a) * (outerColR + 0.4));
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.2), sailMat);
      sail.position.set(
        Math.sin(a) * (outerColR - 2.3),
        sailTopY + 1.8,
        Math.cos(a) * (outerColR - 2.3)
      );
      sail.lookAt(0, sailTopY - 6, 0);
      group.add(pole, sail);
    }
  }

  // Monumental Studded Wooden & Iron Gladiator Gate (at -Z)
  const gateFrame = new THREE.Group();
  gateFrame.position.set(0, 0, -(radius + 0.15));
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 5.4, 1.6), trimStoneMat);
  frameL.position.set(-2.9, 2.7, 0);
  const frameR = frameL.clone();
  frameR.position.x = 2.9;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.35, 1.9), trimStoneMat);
  lintel.position.set(0, 5.4, 0);
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(4.3, 1.8, 4), trimStoneMat);
  pediment.rotation.y = Math.PI / 4;
  pediment.scale.set(1.2, 1, 0.45);
  pediment.position.set(0, 6.9, 0.1);
  const goldEagle = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), goldMat);
  goldEagle.position.set(0, 6.35, 1.0);

  const mainGateLeft = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.7, 0.24), woodMat);
  mainGateLeft.position.set(-1.18, 2.35, 0.2);
  const mainGateRight = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.7, 0.24), woodMat);
  mainGateRight.position.set(1.18, 2.35, 0.2);
  // Iron cross-straps on gates
  for (let b = 0; b < 3; b++) {
    const bandL = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.18, 0.3), ironMat);
    bandL.position.set(0, -1.2 + b * 1.2, 0);
    mainGateLeft.add(bandL);
    mainGateRight.add(bandL.clone());
  }
  const tunnelGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({ color: theme === 'underground' ? 0x160f0a : 0x5c4228 })
  );
  tunnelGlow.position.set(0, 2.35, -0.55);
  gateFrame.add(frameL, frameR, lintel, pediment, goldEagle, mainGateLeft, mainGateRight, tunnelGlow);
  group.add(gateFrame);

  // Emperor's Ornate Viewing Balcony (Pulvinar) at +Z
  const boxGroup = new THREE.Group();
  boxGroup.position.set(0, wallHeight + 0.35, radius + 2.5);
  const dais = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.4, 4.8), trimStoneMat);
  const balustrade = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 0.45), goldMat);
  balustrade.position.set(0, 1.4, -2.2);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.42, 5.4), bannerMat);
  canopy.position.y = 5.1;
  [-4.4, -2.2, 2.2, 4.4].forEach((cx) => {
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 5.0, 10), goldMat);
    cp.position.set(cx, 2.55, -2.0);
    boxGroup.add(cp);
  });
  const drapeL = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.6), bannerMat);
  drapeL.position.set(-4.6, 3.2, -2.18);
  const drapeR = drapeL.clone();
  drapeR.position.x = 4.6;
  const emperorSilhouette = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.95, 6, 8), bannerMat);
  emperorSilhouette.position.set(0, 2.05, -0.85);
  const empHead = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), goldMat);
  empHead.position.set(0, 2.82, -0.85);
  boxGroup.add(dais, balustrade, canopy, drapeL, drapeR, emperorSilhouette, empHead);
  group.add(boxGroup);

  // Swaying Imperial Crimson Banners around the podium
  const banners: THREE.Mesh[] = [];
  const bannerCount = 10;
  for (let i = 0; i < bannerCount; i++) {
    const a = (i / bannerCount) * Math.PI * 2 + Math.PI / 10;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 6.4, 8), goldMat);
    pole.position.set(Math.sin(a) * (radius + 0.9), wallHeight + 3.2, Math.cos(a) * (radius + 0.9));
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), goldMat);
    finial.position.set(pole.position.x, wallHeight + 6.5, pole.position.z);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 3.4), bannerMat);
    cloth.geometry.translate(0, -1.7, 0);
    cloth.position.set(Math.sin(a) * (radius + 0.38), wallHeight + 5.6, Math.cos(a) * (radius + 0.38));
    cloth.lookAt(0, wallHeight + 5.6, 0);
    group.add(pole, finial, cloth);
    banners.push(cloth);
  }

  // Subtle volumetric-style slanted sunbeams inside the Colosseum
  if (theme !== 'underground') {
    const beamMat = new THREE.MeshBasicMaterial({
      color: palette.sunColor,
      transparent: true,
      opacity: 0.018,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beamGeo = new THREE.CylinderGeometry(2.8, 7.6, 38, 12, 1, true);
    for (let i = 0; i < 3; i++) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(-8 + i * 9, 15, -6 + i * 4);
      beam.rotation.z = -0.46;
      beam.rotation.x = 0.25;
      group.add(beam);
    }
    disposables.push(beamGeo, beamMat);
  }

  // Flickering fire braziers (max 3 real PointLights for smooth mobile FPS)
  const torchLights: THREE.PointLight[] = [];
  const torchFlames: THREE.Mesh[] = [];
  const brazierCount = palette.hasTorches ? 6 : 0;
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xe68d30 });
  for (let i = 0; i < brazierCount; i++) {
    const a = (i / brazierCount) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.sin(a) * (radius - 0.9);
    const bz = Math.cos(a) * (radius - 0.9);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.45, 8), ironMat);
    stand.position.set(bx, 0.72, bz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.32, 10), ironMat);
    bowl.position.set(bx, 1.48, bz);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.76, 7), flameMat);
    flame.position.set(bx, 1.9, bz);
    group.add(stand, bowl, flame);
    torchFlames.push(flame);

    if (i < 3) {
      const pl = new THREE.PointLight(0xff842b, theme === 'underground' ? 14 : 6, 22, 1.8);
      pl.position.set(bx, 2.45, bz);
      group.add(pl);
      torchLights.push(pl);
    }
  }
  disposables.push(flameMat);

  // Carved Roman obstacle pillars (safe spacing so AI steers cleanly)
  const pillars: Array<{ x: number; z: number; radius: number }> = [];
  if (pillarCount > 0) {
    const ringR = radius * 0.48;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i / pillarCount) * Math.PI * 2 + Math.PI / 4;
      const px = Math.sin(a) * ringR;
      const pz = Math.cos(a) * ringR;
      const pRad = 1.05;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.7, 2.35), trimStoneMat);
      base.position.set(px, 0.35, pz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.96, 4.6, 16), stoneMat);
      shaft.position.set(px, 2.95, pz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.58, 2.3), trimStoneMat);
      cap.position.set(px, 5.4, pz);
      shaft.castShadow = shadowEnabled;
      shaft.receiveShadow = true;
      base.castShadow = shadowEnabled;
      base.receiveShadow = true;
      group.add(base, shaft, cap);
      pillars.push({ x: px, z: pz, radius: pRad + 0.16 });
    }
  }

  // Training arena props around outer perimeter for environmental storytelling
  if (theme === 'training') {
    for (let i = 0; i < 4; i++) {
      const a = 0.7 + i * 1.45;
      const px = Math.sin(a) * (radius - 1.6);
      const pz = Math.cos(a) * (radius - 1.6);
      const dummyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.0, 8), woodMat);
      dummyPost.position.set(px, 1.0, pz);
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.14), woodMat);
      crossArm.position.set(px, 1.45, pz);
      crossArm.rotation.y = a;
      dummyPost.castShadow = shadowEnabled;
      group.add(dummyPost, crossArm);
    }
  }

  // Physical Roman Weapon Racks mounted along the podium wall (swords, spears, shields, bows — no scythes)
  const weaponRacks: WeaponRackSlot[] = [];
  const rackAngles = [0.58, 1.57, 2.52, -0.58, -1.57, -2.52];
  const rackLoadouts: Array<Array<{ weapon: WeaponId; hasShield: boolean }>> = [
    [
      { weapon: 'gladius', hasShield: true },
      { weapon: 'spear', hasShield: false },
    ],
    [
      { weapon: 'greatsword', hasShield: false },
      { weapon: 'gladius', hasShield: true },
    ],
    [
      { weapon: 'spear', hasShield: false },
      { weapon: 'bow', hasShield: false },
    ],
    [
      { weapon: 'gladius', hasShield: true },
      { weapon: 'spear', hasShield: false },
    ],
    [
      { weapon: 'spear', hasShield: false },
      { weapon: 'greatsword', hasShield: false },
    ],
    [
      { weapon: 'bow', hasShield: false },
      { weapon: 'gladius', hasShield: true },
    ],
  ];
  let rackSlotId = 1;
  rackAngles.forEach((ang, rIdx) => {
    const rx = Math.sin(ang) * (radius - 1.05);
    const rz = Math.cos(ang) * (radius - 1.05);
    const rackGroup = new THREE.Group();
    rackGroup.position.set(rx, 0, rz);
    rackGroup.lookAt(0, 0, 0);

    // Sturdy Roman A-frame wooden rack
    const postGeo = new THREE.BoxGeometry(0.14, 1.75, 0.14);
    const footGeo = new THREE.BoxGeometry(0.16, 0.1, 0.72);
    const railGeo = new THREE.BoxGeometry(2.05, 0.1, 0.12);
    const postL = new THREE.Mesh(postGeo, woodMat);
    postL.position.set(-0.92, 0.875, 0);
    const postR = new THREE.Mesh(postGeo, woodMat);
    postR.position.set(0.92, 0.875, 0);
    const footL = new THREE.Mesh(footGeo, woodMat);
    footL.position.set(-0.92, 0.05, 0);
    const footR = new THREE.Mesh(footGeo, woodMat);
    footR.position.set(0.92, 0.05, 0);
    const railLow = new THREE.Mesh(railGeo, woodMat);
    railLow.position.set(0, 0.52, 0);
    const railHigh = new THREE.Mesh(railGeo, woodMat);
    railHigh.position.set(0, 1.42, 0);
    const bracketL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), ironMat);
    bracketL.position.set(-0.92, 1.42, 0);
    const bracketR = bracketL.clone();
    bracketR.position.x = 0.92;
    rackGroup.add(postL, postR, footL, footR, railLow, railHigh, bracketL, bracketR);
    disposables.push(postGeo, footGeo, railGeo);

    const loadout = rackLoadouts[rIdx % rackLoadouts.length];
    loadout.forEach((slotSpec, sIdx) => {
      const localX = sIdx === 0 ? -0.44 : 0.44;
      const wMesh = buildWeaponMesh(slotSpec.weapon);
      wMesh.position.set(localX, slotSpec.weapon === 'spear' || slotSpec.weapon === 'greatsword' ? 0.35 : 0.95, 0.14);
      if (slotSpec.weapon === 'bow') {
        wMesh.rotation.set(0, Math.PI * 0.5, 0.12);
      } else {
        wMesh.rotation.set(-0.18, 0, 0);
      }
      rackGroup.add(wMesh);

      let sMesh: THREE.Object3D | null = null;
      if (slotSpec.hasShield) {
        sMesh = buildShieldMesh(palette.bannerColor, rIdx % 2 === 0);
        sMesh.position.set(localX, 0.58, 0.28);
        sMesh.rotation.set(-0.16, 0, 0);
        rackGroup.add(sMesh);
      }

      const worldX = rx + Math.cos(ang) * localX;
      const worldZ = rz - Math.sin(ang) * localX;
      weaponRacks.push({
        id: rackSlotId++,
        x: worldX,
        z: worldZ,
        weapon: slotSpec.weapon,
        hasShield: slotSpec.hasShield,
        ammo: WEAPON_STATS[slotSpec.weapon].ammoStart,
        taken: false,
        mesh: wMesh,
        shieldMesh: sMesh,
      });
    });

    rackGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = shadowEnabled;
        o.receiveShadow = true;
      }
    });
    group.add(rackGroup);
  });

  // Distant Roman hills / skyline beyond the monumental Colosseum
  const mtnMat = new THREE.MeshStandardMaterial({
    color: theme === 'sunset' || theme === 'colosseum' ? 0x4b3329 : palette.stoneMortar,
    roughness: 1,
    metalness: 0,
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const h = 28 + (i % 4) * 14;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(34 + (i % 3) * 10, h, 7), mtnMat);
    peak.position.set(Math.sin(a) * 165, h * 0.42, Math.cos(a) * 165);
    peak.rotation.y = i;
    group.add(peak);
  }
  disposables.push(mtnMat);

  // Subtle natural sunlit dust motes (toned down so no excessive glowing blobs)
  const dustTex = createDustTexture();
  disposables.push(dustTex);
  const dustCount = Math.round(92 * particleQuality);
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const rr = Math.sqrt(Math.random()) * (radius + 2);
    const aa = Math.random() * Math.PI * 2;
    dustPos[i * 3] = Math.sin(aa) * rr;
    dustPos[i * 3 + 1] = 0.25 + Math.random() * 6.5;
    dustPos[i * 3 + 2] = Math.cos(aa) * rr;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: dustTex,
    size: 0.26,
    color: theme === 'sunset' || theme === 'colosseum' ? 0xe0b47c : 0xdccaa8,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);
  disposables.push(dustGeo, dustMat);

  scene.add(group);

  return {
    group,
    pillars,
    weaponRacks,
    crowdMeshBody,
    crowdMeshHead,
    crowdMeshArms,
    crowdBaseTransforms,
    crowdExcitement: 0.18,
    crowdReactionTimer: 0,
    banners,
    torchLights,
    torchFlames,
    mainGateLeft,
    mainGateRight,
    dustPoints,
    radius,
    dispose: () => {
      scene.remove(group);
      disposables.forEach((d) => d.dispose());
    },
  };
}
