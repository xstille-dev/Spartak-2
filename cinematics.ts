import * as THREE from 'three';
import { buildGladiatorRig, updateCharacterPose, type CharacterRig } from './character';
import { createClothWeaveMap, createTravertinePBR } from './textures';

export interface IntroWorld {
  group: THREE.Group;
  update: (time: number, dt: number, sceneIdx: number) => void;
  dispose: () => void;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
}

interface BirdActor {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  radius: number;
  height: number;
  speed: number;
  offset: number;
}

interface WaterDrop {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
  speed: number;
}

/**
 * Builds the 4 distinct, properly exposed 3D story zones for the opening cinematic:
 * - Zone 0 (0, 0, 0): Scene I — Sunrise Thracian Village (civilian Spartak, houses, mountains, trees, smoke, birds, sheep, wheat, well, villagers)
 * - Zone 1 (0, 0, 0): Scene II — Arrival of Rome (marching legionaries entering along the village road, dust puffs)
 * - Zone 2 (120, 0, 0): Scene III — Slavery Quarry Camp (cut stone blocks, crane, chained prisoners, tattered slave Spartak)
 * - Zone 3 (240, 0, 0): Scene IV — Dark Vaulted Underground Prison (iron bars, studded wooden door, hanging chains, torches, water drips, shackled Spartak)
 */
export function buildIntroWorld(scene: THREE.Scene, shadowTex: THREE.CanvasTexture): IntroWorld {
  const group = new THREE.Group();
  const stonePBR = createTravertinePBR('#8f7f69', '#52463a', 512, 2, 2, 2);
  const clothBump = createClothWeaveMap(128);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3421, roughness: 0.9, metalness: 0.04 });
  const timberDarkMat = new THREE.MeshStandardMaterial({ color: 0x322216, roughness: 0.92, metalness: 0.04 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0x9b896e, roughness: 0.92, map: stonePBR.map, bumpMap: stonePBR.bumpMap, bumpScale: 0.04 });
  const stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x6c6154, roughness: 0.94, map: stonePBR.map, bumpMap: stonePBR.bumpMap, bumpScale: 0.05 });
  const roofTileMat = new THREE.MeshStandardMaterial({ color: 0x7b472d, roughness: 0.88, bumpMap: clothBump, bumpScale: 0.04 });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc97a });
  const foliageOliveMat = new THREE.MeshStandardMaterial({ color: 0x445334, roughness: 0.9 });
  const foliageCypressMat = new THREE.MeshStandardMaterial({ color: 0x2f3d28, roughness: 0.92 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4e5932, roughness: 0.96 });
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x7a6346, roughness: 0.98 });
  const wheatMat = new THREE.MeshStandardMaterial({ color: 0xa68941, roughness: 0.92 });
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.96 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x292a2e, metalness: 0.85, roughness: 0.44 });
  const wetStoneMat = new THREE.MeshStandardMaterial({ color: 0x2d2824, roughness: 0.62, metalness: 0.12, bumpMap: stonePBR.bumpMap, bumpScale: 0.06 });

  const smokePuffs: SmokePuff[] = [];
  const birds: BirdActor[] = [];
  const legionaries: CharacterRig[] = [];
  const villagers: CharacterRig[] = [];
  const slaves: CharacterRig[] = [];
  const sheep: THREE.Group[] = [];
  const waterDrops: WaterDrop[] = [];
  const torchLights: THREE.PointLight[] = [];
  const torchFlames: THREE.Mesh[] = [];
  const cropRows: THREE.Mesh[] = [];

  // Shared dawn directional & ambient lights (carefully calibrated so NO white overexposure!)
  const sun = new THREE.DirectionalLight(0xffcb8c, 1.48);
  sun.position.set(28, 19, -32);
  group.add(sun);

  const hemi = new THREE.HemisphereLight(0x88a4c2, 0x3b3022, 0.36);
  group.add(hemi);

  // ==================== ZONE 0 & 1: THRACIAN VILLAGE (0, 0, 0) ====================
  const villageGroup = new THREE.Group();
  group.add(villageGroup);

  const meadow = new THREE.Mesh(new THREE.CircleGeometry(78, 48), grassMat);
  meadow.rotation.x = -Math.PI / 2;
  villageGroup.add(meadow);

  // Winding village dirt road
  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-24, 0.03, 18),
    new THREE.Vector3(-8, 0.03, 7),
    new THREE.Vector3(2, 0.03, 0),
    new THREE.Vector3(12, 0.03, -8),
    new THREE.Vector3(28, 0.03, -22),
  ]);
  const roadGeo = new THREE.TubeGeometry(roadCurve, 28, 2.2, 6, false);
  roadGeo.scale(1, 0.02, 1);
  const road = new THREE.Mesh(roadGeo, pathMat);
  road.position.y = 0.02;
  villageGroup.add(road);

  // Layered multi-ridge mountains with varied heights & misty atmospheric tone
  const mtnNearMat = new THREE.MeshStandardMaterial({ color: 0x434d44, roughness: 0.96 });
  const mtnFarMat = new THREE.MeshStandardMaterial({ color: 0x4e5964, roughness: 0.97 });
  const mtnCapMat = new THREE.MeshStandardMaterial({ color: 0x8e969d, roughness: 0.9 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const isFar = i % 2 === 0;
    const rad = isFar ? 66 + (i % 3) * 5 : 48 + (i % 4) * 3;
    const h = isFar ? 28 + (i % 5) * 6 : 16 + (i % 4) * 4;
    const w = isFar ? 18 + (i % 3) * 6 : 13 + (i % 4) * 3;
    const ridge = new THREE.Mesh(
      new THREE.ConeGeometry(w, h, 7),
      isFar ? mtnFarMat : mtnNearMat
    );
    ridge.position.set(Math.sin(a) * rad, h * 0.42 - 1, Math.cos(a) * rad);
    ridge.rotation.y = i * 0.9;
    ridge.scale.set(1.4, 1, 0.95);
    villageGroup.add(ridge);
    if (isFar && h >= 34) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.34, h * 0.28, 7), mtnCapMat);
      cap.position.set(ridge.position.x, ridge.position.y + h * 0.36, ridge.position.z);
      cap.scale.set(1.38, 1, 0.94);
      villageGroup.add(cap);
    }
  }

  // Helper: detailed stone & timber cottage with overhanging gabled roof, porch beam, chimney, warm lit window
  const makeCottage = (x: number, z: number, rotY: number, scale = 1) => {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = rotY;
    house.scale.setScalar(scale);

    // Stone plinth foundation
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 3.8), stoneWallMat);
    plinth.position.y = 0.22;
    // Plaster upper walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.5, 3.5), plasterMat);
    walls.position.y = 1.68;
    // Exposed timber corner posts & eaves beam
    [[-2.22, -1.72], [2.22, -1.72], [-2.22, 1.72], [2.22, 1.72]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.18), timberDarkMat);
      post.position.set(px, 1.7, pz);
      house.add(post);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.18, 0.16), timberDarkMat);
    lintel.position.set(0, 2.45, 1.76);
    house.add(lintel);

    // Overhanging gabled terracotta roof (two pitched slabs + ridge beam)
    const slopeL = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.2, 2.45), roofTileMat);
    slopeL.position.set(0, 3.4, -0.92);
    slopeL.rotation.x = 0.48;
    const slopeR = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.2, 2.45), roofTileMat);
    slopeR.position.set(0, 3.4, 0.92);
    slopeR.rotation.x = -0.48;
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 0.24), timberDarkMat);
    ridgeBeam.position.set(0, 3.92, 0);

    // Gable wall ends
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.75, 0);
    gableShape.lineTo(1.75, 0);
    gableShape.lineTo(0, 1.0);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.16, bevelEnabled: false });
    const g1 = new THREE.Mesh(gableGeo, plasterMat);
    g1.rotation.y = Math.PI / 2;
    g1.position.set(-2.22, 2.9, 0);
    const g2 = g1.clone();
    g2.position.set(2.08, 2.9, 0);

    // Door & warm glowing windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.72, 0.14), woodMat);
    door.position.set(-0.6, 1.25, 1.74);
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.65, 0.08), windowGlowMat);
    win1.position.set(1.05, 1.72, 1.75);
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.05), timberDarkMat);
    winFrame.position.set(1.05, 1.72, 1.73);

    // Stone chimney + drifting smoke puffs
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.8, 0.68), stoneWallMat);
    chimney.position.set(-1.35, 3.85, -0.55);

    house.add(plinth, walls, slopeL, slopeR, ridgeBeam, g1, g2, door, winFrame, win1, chimney);
    villageGroup.add(house);

    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xbcb3a6, transparent: true, opacity: 0.32 });
    const worldChimney = new THREE.Vector3(-1.35 * scale, 4.9 * scale, -0.55 * scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    for (let s = 0; s < 5; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + s * 0.1, 7, 6), smokeMat);
      const bx = x + worldChimney.x;
      const by = worldChimney.y;
      const bz = z + worldChimney.z;
      puff.position.set(bx, by + s * 0.7, bz);
      villageGroup.add(puff);
      smokePuffs.push({ mesh: puff, baseX: bx, baseY: by, baseZ: bz, phase: s * 0.8 + x * 0.1 });
    }
  };

  makeCottage(-9.5, -7.2, 0.42, 1.05);
  makeCottage(7.8, -8.5, -0.52, 0.95);
  makeCottage(-14.2, 5.5, 1.15, 0.92);
  makeCottage(11.6, 5.8, -1.2, 1.0);
  makeCottage(-1.5, -16.8, 0.08, 1.1);
  makeCottage(16.5, -14.2, -0.82, 0.88);

  // Stone village well at (-4, 3.8)
  const well = new THREE.Group();
  well.position.set(-4.2, 0, 3.6);
  const wRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.85, 12, 1, true), stoneWallMat);
  wRing.position.y = 0.42;
  const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 6, 14), stoneWallMat);
  wRim.rotation.x = Math.PI / 2;
  wRim.position.y = 0.85;
  const wPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), woodMat);
  wPostL.position.set(-0.92, 1.45, 0);
  const wPostR = wPostL.clone();
  wPostR.position.x = 0.92;
  const wRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.8, 4), roofTileMat);
  wRoof.position.y = 2.8;
  wRoof.rotation.y = Math.PI / 4;
  well.add(wRing, wRim, wPostL, wPostR, wRoof);
  villageGroup.add(well);

  // Wooden split-rail fences
  const addFence = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const fg = new THREE.Group();
    fg.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    fg.rotation.y = ang;
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, len), woodMat);
    rail1.position.y = 0.72;
    const rail2 = rail1.clone();
    rail2.position.y = 0.38;
    fg.add(rail1, rail2);
    const postCount = Math.max(2, Math.floor(len / 2.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.12), timberDarkMat);
      p.position.set(0, 0.48, -len * 0.5 + (i / (postCount - 1)) * len);
      fg.add(p);
    }
    villageGroup.add(fg);
  };
  addFence(-15, -1, -7.5, -1.2);
  addFence(5.5, -2.5, 13.5, -1.8);
  addFence(-11, 10.5, -2, 11.2);
  addFence(4, 10.8, 13, 9.2);

  // Olive & Mediterranean cypress trees
  const makeTree = (x: number, z: number, cypress: boolean, s = 1) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    tg.scale.setScalar(s);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(cypress ? 0.14 : 0.22, cypress ? 0.22 : 0.34, cypress ? 2.4 : 2.1, 7),
      timberDarkMat
    );
    trunk.position.y = 1.05;
    tg.add(trunk);
    if (cypress) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.4, 8), foliageCypressMat);
      crown.position.y = 3.8;
      tg.add(crown);
    } else {
      for (let i = 0; i < 3; i++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 - i * 0.14, 0), foliageOliveMat);
        puff.position.set((i - 1) * 0.72, 2.75 + (i === 1 ? 0.55 : 0), (i % 2 - 0.5) * 0.4);
        tg.add(puff);
      }
    }
    villageGroup.add(tg);
  };
  [
    [-18, -11, true, 1.2], [-16, -9, false, 1.0], [-5.2, -11.5, true, 1.1],
    [13.5, -12, true, 1.25], [16.8, -6, false, 1.05], [18, 2.5, true, 1.0],
    [-19, 10, false, 1.12], [-13, 14, true, 0.95], [11.5, 14.5, false, 1.0],
    [2.5, -19, true, 1.15], [6, -15.5, false, 0.9], [-21, -2, true, 1.05],
  ].forEach(([tx, tz, c, s]) => makeTree(tx as number, tz as number, c as boolean, s as number));

  // Swaying wheat patch near right cottages
  for (let r = 0; r < 6; r++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.62, 0.35), wheatMat);
    strip.position.set(10.5, 0.31, 1.2 + r * 0.85);
    villageGroup.add(strip);
    cropRows.push(strip);
  }

  // Grazing sheep
  for (let i = 0; i < 5; i++) {
    const sg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), woolMat);
    body.scale.set(1.35, 0.9, 0.85);
    body.position.y = 0.52;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), timberDarkMat);
    head.position.set(0.45, 0.58, 0);
    sg.add(body, head);
    sg.position.set(-10 + i * 1.9, 0, 12.2 + (i % 2) * 1.5);
    sg.rotation.y = i * 1.2;
    villageGroup.add(sg);
    sheep.push(sg);
  }

  // Circling birds high over the sunrise valley
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x201c1a, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const bg = new THREE.Group();
    const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.24), birdMat);
    wingL.position.x = -0.36;
    const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.24), birdMat);
    wingR.position.x = 0.36;
    bg.add(wingL, wingR);
    villageGroup.add(bg);
    birds.push({
      group: bg,
      wingL,
      wingR,
      radius: 15 + (i % 3) * 7,
      height: 12.5 + (i % 4) * 2.2,
      speed: 0.22 + (i % 3) * 0.06,
      offset: (i / 7) * Math.PI * 2,
    });
  }

  // Civilian Spartak (NO armor, NO helmet, NO weapon!)
  const spartakCivilian = buildGladiatorRig(
    { isSpartak: true, accentColor: 0x861b17, crestStyle: 'none', weapon: 'gladius', hasShield: false, outfit: 'civilian' },
    shadowTex
  );
  spartakCivilian.root.position.set(0, 0, 0);
  villageGroup.add(spartakCivilian.root);

  // Peaceful village family / villagers in linen tunics
  [[-2.2, -1.6, 0.6], [2.4, -2.4, -0.8], [-6.8, 2.2, 1.3]].forEach(([vx, vz, ry]) => {
    const v = buildGladiatorRig(
      { isSpartak: false, accentColor: 0x7b6a56, crestStyle: 'none', weapon: 'gladius', hasShield: false, outfit: 'civilian', scale: 0.94 },
      shadowTex
    );
    v.root.position.set(vx, 0, vz);
    v.root.rotation.y = ry;
    villageGroup.add(v.root);
    villagers.push(v);
  });

  // Squad of Roman Legionaries (hidden until Scene II — Arrival of Rome)
  for (let i = 0; i < 6; i++) {
    const leg = buildGladiatorRig(
      { isSpartak: false, accentColor: 0x7b1815, crestStyle: 'plume', weapon: 'spear', hasShield: true, outfit: 'legionary' },
      shadowTex
    );
    const col = i % 3;
    const row = Math.floor(i / 3);
    leg.root.position.set(-16 - row * 2.2, 0, 12 + (col - 1) * 2.1);
    leg.root.rotation.y = Math.atan2(16, -12);
    leg.root.visible = false;
    villageGroup.add(leg.root);
    legionaries.push(leg);
  }

  // ==================== ZONE 2: SLAVERY QUARRY CAMP (120, 0, 0) ====================
  const quarryGroup = new THREE.Group();
  quarryGroup.position.set(120, 0, 0);
  group.add(quarryGroup);

  const quarryFloor = new THREE.Mesh(
    new THREE.CircleGeometry(42, 32),
    new THREE.MeshStandardMaterial({ color: 0x6f5a41, roughness: 0.97 })
  );
  quarryFloor.rotation.x = -Math.PI / 2;
  quarryGroup.add(quarryFloor);

  // Carved terraced ochre quarry cliffs
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x72543a, roughness: 0.96, map: stonePBR.map });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(16, 9 + (i % 3) * 4, 8), cliffMat);
    cliff.position.set(Math.sin(a) * 24, 4, Math.cos(a) * 24);
    cliff.rotation.y = a;
    quarryGroup.add(cliff);
  }

  // Cut stone blocks & wooden Roman lifting crane
  for (let i = 0; i < 8; i++) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 1.3), stoneWallMat);
    blk.position.set(-6 + (i % 4) * 3.8, 0.55 + Math.floor(i / 4) * 1.1, -6.5);
    quarryGroup.add(blk);
  }
  const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.2, 7), woodMat);
  cranePost.position.set(7.5, 4.1, -5.5);
  const craneArm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 0.24), woodMat);
  craneArm.position.set(5.4, 7.6, -5.5);
  craneArm.rotation.z = 0.25;
  const craneRope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 5), timberDarkMat);
  craneRope.position.set(3.4, 5.0, -5.5);
  quarryGroup.add(cranePost, craneArm, craneRope);

  // Slave Spartak (tattered tunic + shackles, NO armor)
  const spartakSlave = buildGladiatorRig(
    { isSpartak: true, accentColor: 0x5f5448, crestStyle: 'none', weapon: 'gladius', hasShield: false, outfit: 'slave' },
    shadowTex
  );
  spartakSlave.root.position.set(0, 0, 0);
  const stoneLoad = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.44), stoneWallMat);
  stoneLoad.position.set(0, 1.32, 0.52);
  spartakSlave.root.add(stoneLoad);
  quarryGroup.add(spartakSlave.root);

  for (let i = 0; i < 4; i++) {
    const sl = buildGladiatorRig(
      { isSpartak: false, accentColor: 0x5f5448, crestStyle: 'none', weapon: 'gladius', hasShield: false, outfit: 'slave' },
      shadowTex
    );
    sl.root.position.set(-4.5 + i * 3.1, 0, -2.5 + (i % 2) * 3.6);
    sl.root.rotation.y = Math.PI * 0.35;
    quarryGroup.add(sl.root);
    slaves.push(sl);
  }
  const overseer = buildGladiatorRig(
    { isSpartak: false, accentColor: 0x7b1815, crestStyle: 'plume', weapon: 'spear', hasShield: false, outfit: 'legionary' },
    shadowTex
  );
  overseer.root.position.set(4.8, 0, 3.8);
  overseer.root.rotation.y = -2.3;
  quarryGroup.add(overseer.root);

  // ==================== ZONE 3: DARK VAULTED PRISON (240, 0, 0) ====================
  const prisonGroup = new THREE.Group();
  prisonGroup.position.set(240, 0, 0);
  group.add(prisonGroup);

  const cellRoom = new THREE.Mesh(
    new THREE.BoxGeometry(11, 5.4, 11),
    new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.72, metalness: 0.1, bumpMap: stonePBR.bumpMap, bumpScale: 0.08, side: THREE.BackSide })
  );
  cellRoom.position.y = 2.7;
  prisonGroup.add(cellRoom);

  const floorPuddle = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 16),
    new THREE.MeshStandardMaterial({ color: 0x161c20, roughness: 0.12, metalness: 0.75 })
  );
  floorPuddle.rotation.x = -Math.PI / 2;
  floorPuddle.position.set(1.8, 0.02, -0.8);
  prisonGroup.add(floorPuddle);

  // Stone bench
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.56, 0.9), wetStoneMat);
  bench.position.set(0, 0.28, 2.2);
  prisonGroup.add(bench);

  // Iron bars across front of cell
  for (let i = -5; i <= 5; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.2, 6), ironMat);
    bar.position.set(i * 0.68, 2.6, -2.5);
    prisonGroup.add(bar);
  }
  const crossTop = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 0.14), ironMat);
  crossTop.position.set(0, 3.8, -2.5);
  const crossBot = crossTop.clone();
  crossBot.position.y = 1.25;
  prisonGroup.add(crossTop, crossBot);

  // Studded wooden dungeon door on right wall
  const dDoor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.1, 1.65), timberDarkMat);
  dDoor.position.set(5.32, 1.55, 0.4);
  const dStrap1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.66), ironMat);
  dStrap1.position.set(5.31, 2.25, 0.4);
  const dStrap2 = dStrap1.clone();
  dStrap2.position.y = 0.85;
  prisonGroup.add(dDoor, dStrap1, dStrap2);

  // Hanging chains from vaulted ceiling
  [-1.9, 1.9].forEach((cx) => {
    for (let l = 0; l < 6; l++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 5, 10), ironMat);
      link.position.set(cx, 5.0 - l * 0.18, 1.6);
      link.rotation.y = (l % 2) * (Math.PI / 2);
      prisonGroup.add(link);
    }
  });

  // Wall torches casting warm orange firelight pools
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa84b });
  [[-4.8, 3.0, -1.2], [4.6, 3.0, -2.8]].forEach(([tx, ty, tz]) => {
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.55, 6), ironMat);
    sconce.position.set(tx, ty - 0.3, tz);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 7), flameMat);
    flame.position.set(tx, ty + 0.15, tz);
    const pl = new THREE.PointLight(0xff8a38, 13, 14, 1.6);
    pl.position.set(tx + (tx < 0 ? 0.5 : -0.5), ty + 0.35, tz + 0.5);
    prisonGroup.add(sconce, flame, pl);
    torchFlames.push(flame);
    torchLights.push(pl);
  });

  // Dripping water drops falling into puddle
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x7ba0b8, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 3; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), dropMat);
    drop.position.set(1.8 + (i - 1) * 0.35, 4.8, -0.8);
    prisonGroup.add(drop);
    waterDrops.push({ mesh: drop, baseY: 4.8, phase: i * 1.1, speed: 3.4 + i * 0.4 });
  }

  // Shackled Spartak seated on the stone bench
  const spartakPrisoner = buildGladiatorRig(
    { isSpartak: true, accentColor: 0x5f5448, crestStyle: 'none', weapon: 'gladius', hasShield: false, outfit: 'slave' },
    shadowTex
  );
  spartakPrisoner.root.position.set(0, 0, 2.0);
  spartakPrisoner.root.rotation.y = Math.PI;
  prisonGroup.add(spartakPrisoner.root);

  scene.add(group);

  return {
    group,
    update(time: number, dt: number, sceneIdx: number) {
      // Chimney smoke rising & drifting
      for (const p of smokePuffs) {
        const cycle = (time * 0.65 + p.phase) % 4.0;
        p.mesh.position.set(
          p.baseX + Math.sin(time * 0.9 + p.phase) * 0.35 + cycle * 0.38,
          p.baseY + cycle * 1.25,
          p.baseZ + Math.cos(time * 0.7 + p.phase) * 0.25
        );
        const s = 0.7 + cycle * 0.36;
        p.mesh.scale.setScalar(s);
      }

      // Birds circling & flapping wings
      for (const b of birds) {
        const a = time * b.speed + b.offset;
        b.group.position.set(Math.sin(a) * b.radius, b.height + Math.sin(a * 2) * 0.5, Math.cos(a) * b.radius);
        b.group.rotation.y = a + Math.PI * 0.5;
        const flap = Math.sin(time * 6.5 + b.offset * 3) * 0.48;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = -flap;
      }

      // Gentle wheat breeze
      for (let i = 0; i < cropRows.length; i++) {
        cropRows[i].rotation.z = Math.sin(time * 1.6 + i * 0.5) * 0.04;
      }

      // Sheep subtle grazing bob
      for (let i = 0; i < sheep.length; i++) {
        sheep[i].rotation.z = Math.sin(time * 0.8 + i * 1.7) * 0.03;
      }

      // Civilian Spartak walking calmly in Scene I, turning alarmed in Scene II
      const showRoman = sceneIdx === 1;
      spartakCivilian.root.visible = sceneIdx <= 1;
      if (sceneIdx === 0) {
        const walkX = Math.sin(time * 0.28) * 3.0;
        spartakCivilian.root.position.set(walkX, 0, Math.cos(time * 0.2) * 1.4);
        spartakCivilian.root.rotation.y = Math.cos(time * 0.28) > 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
      } else if (sceneIdx === 1) {
        spartakCivilian.root.position.set(0.6, 0, 1.2);
        spartakCivilian.root.rotation.y = Math.atan2(-12, 8);
      }
      updateCharacterPose(spartakCivilian, {
        time,
        speedNorm: sceneIdx === 0 ? 0.45 : 0.05,
        strafeX: 0,
        blocking: false,
        aiming: false,
        exhausted: false,
        weapon: 'gladius',
        hasShield: false,
        action: 'none',
        actionProgress: 0,
        hitDirX: 0,
        hitDirZ: 1,
        ragdollBlend: 0,
        fallSeed: 0,
        wakeProgress: 1,
        dt,
      });

      villagers.forEach((v, i) => {
        if (showRoman) {
          v.root.position.x += dt * (i % 2 === 0 ? 1.1 : -0.9);
          v.root.rotation.y = i % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        }
        updateCharacterPose(v, {
          time: time + i,
          speedNorm: showRoman ? 0.8 : 0.08,
          strafeX: 0,
          blocking: false,
          aiming: false,
          exhausted: false,
          weapon: 'gladius',
          hasShield: false,
          action: 'none',
          actionProgress: 0,
          hitDirX: 0,
          hitDirZ: 1,
          ragdollBlend: 0,
          fallSeed: 0,
          wakeProgress: 1,
          dt,
        });
      });

      // Marching Roman Legionaries in Scene II
      legionaries.forEach((leg, i) => {
        leg.root.visible = showRoman;
        if (showRoman) {
          const march = Math.min(1, (time - 4.4) * 0.19);
          const col = i % 3;
          const row = Math.floor(i / 3);
          const sx = -15.5 - row * 2.1 + march * 11.5;
          const sz = 11.5 + (col - 1) * 2.1 - march * 8.2;
          leg.root.position.set(sx, 0, sz);
          updateCharacterPose(leg, {
            time: time + i * 0.25,
            speedNorm: 0.62,
            strafeX: 0,
            blocking: false,
            aiming: false,
            exhausted: false,
            weapon: 'spear',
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
      });

      // Quarry slaves carrying stones in Scene III
      if (sceneIdx === 2) {
        spartakSlave.root.position.x = Math.sin(time * 0.26) * 2.8;
        spartakSlave.root.rotation.y = Math.cos(time * 0.26) > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        updateCharacterPose(spartakSlave, {
          time,
          speedNorm: 0.38,
          strafeX: 0,
          blocking: false,
          aiming: false,
          exhausted: true,
          weapon: 'gladius',
          hasShield: false,
          action: 'carry',
          actionProgress: 0,
          hitDirX: 0,
          hitDirZ: 1,
          ragdollBlend: 0,
          fallSeed: 0,
          wakeProgress: 1,
          dt,
        });
        slaves.forEach((sl, i) => {
          updateCharacterPose(sl, {
            time: time + i * 0.6,
            speedNorm: 0.3,
            strafeX: 0,
            blocking: false,
            aiming: false,
            exhausted: true,
            weapon: 'gladius',
            hasShield: false,
            action: 'carry',
            actionProgress: 0,
            hitDirX: 0,
            hitDirZ: 1,
            ragdollBlend: 0,
            fallSeed: 0,
            wakeProgress: 1,
            dt,
          });
        });
      }

      // Prison torches, dripping water & seated shackled Spartak in Scene IV
      if (sceneIdx >= 3) {
        torchFlames.forEach((f, i) => {
          f.scale.set(1, 0.85 + Math.sin(time * 10 + i * 2) * 0.22, 1);
        });
        torchLights.forEach((pl, i) => {
          pl.intensity = 12.5 + Math.sin(time * 9 + i * 1.8) * 2.2;
        });
        for (const d of waterDrops) {
          const prog = (time * d.speed + d.phase) % 4.5;
          const y = d.baseY - prog * prog * 0.9;
          d.mesh.visible = y > 0.05;
          d.mesh.position.y = Math.max(0.05, y);
        }
        updateCharacterPose(spartakPrisoner, {
          time,
          speedNorm: 0,
          strafeX: 0,
          blocking: false,
          aiming: false,
          exhausted: true,
          weapon: 'gladius',
          hasShield: false,
          action: 'sit',
          actionProgress: 0,
          hitDirX: 0,
          hitDirZ: 1,
          ragdollBlend: 0,
          fallSeed: 0,
          wakeProgress: 1,
          dt,
        });
      }
    },
    dispose() {
      scene.remove(group);
      stonePBR.map.dispose();
      stonePBR.bumpMap.dispose();
      stonePBR.roughnessMap.dispose();
      clothBump.dispose();
    },
  };
}

export interface EndingWorld {
  group: THREE.Group;
  spartak: CharacterRig;
  update: (time: number, dt: number, walkProgress: number) => void;
  dispose: () => void;
}

/**
 * Builds the Return Home ending world: golden sunset sky, winding ancient Roman stone road,
 * lush green valley, shimmering river, cypress & olive forest, distant mountains, and Spartak's home village.
 */
export function buildEndingWorld(scene: THREE.Scene, shadowTex: THREE.CanvasTexture): EndingWorld {
  const group = new THREE.Group();
  const stonePBR = createTravertinePBR('#8f7f69', '#52463a', 256, 2, 2, 2);

  const valleyMat = new THREE.MeshStandardMaterial({ color: 0x455a2d, roughness: 0.96 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x8b7b63, roughness: 0.94, map: stonePBR.map, bumpMap: stonePBR.bumpMap, bumpScale: 0.05 });
  const riverMat = new THREE.MeshStandardMaterial({ color: 0x2c5f78, roughness: 0.14, metalness: 0.68 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.94 });
  const cypressMat = new THREE.MeshStandardMaterial({ color: 0x2c4223, roughness: 0.92 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4c6036, roughness: 0.9 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xa69174, roughness: 0.9, map: stonePBR.map });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x82482c, roughness: 0.88 });
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xffd284 });
  const mtnNearMat = new THREE.MeshStandardMaterial({ color: 0x4a433d, roughness: 0.96 });
  const mtnFarMat = new THREE.MeshStandardMaterial({ color: 0x6b5349, roughness: 0.98 });

  // Warm golden sunset lighting
  const sunsetSun = new THREE.DirectionalLight(0xffa759, 1.85);
  sunsetSun.position.set(16, 11, -48);
  group.add(sunsetSun);

  const hemi = new THREE.HemisphereLight(0xf2aa6f, 0x2f3b22, 0.44);
  group.add(hemi);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd896 })
  );
  sunDisc.position.set(12, 14, -96);
  group.add(sunDisc);

  // Rolling green valley meadow
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), valleyMat);
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);

  // Winding ancient Roman cobblestone road leading home (-Z)
  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 24),
    new THREE.Vector3(-1.4, 0.04, 8),
    new THREE.Vector3(1.1, 0.04, -10),
    new THREE.Vector3(0, 0.04, -28),
    new THREE.Vector3(-0.6, 0.04, -46),
  ]);
  const roadGeo = new THREE.TubeGeometry(roadCurve, 40, 2.35, 6, false);
  roadGeo.scale(1, 0.025, 1);
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.y = 0.03;
  group.add(road);

  // Shimmering river curving alongside the valley
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(18, 0.02, 22),
    new THREE.Vector3(14, 0.02, 4),
    new THREE.Vector3(19, 0.02, -16),
    new THREE.Vector3(15, 0.02, -38),
    new THREE.Vector3(24, 0.02, -62),
  ]);
  const riverGeo = new THREE.TubeGeometry(riverCurve, 32, 3.6, 6, false);
  riverGeo.scale(1, 0.02, 1);
  const river = new THREE.Mesh(riverGeo, riverMat);
  river.position.y = 0.025;
  group.add(river);

  // Forests of cypress and olive trees flanking the road
  const treeCoords: Array<[number, number, boolean, number]> = [
    [-6.5, 14, true, 1.2], [-9.2, 6, false, 1.1], [-7.0, -2, true, 1.3],
    [-10.5, -10, false, 1.05], [-6.8, -19, true, 1.25], [-11.5, -26, false, 1.15],
    [6.8, 12, false, 1.0], [8.5, 2, true, 1.2], [7.2, -7, false, 1.1],
    [9.4, -18, true, 1.3], [6.5, -28, false, 1.0], [-16, 12, true, 1.4],
    [-18, -5, false, 1.25], [-19, -22, true, 1.35], [27, -8, true, 1.3],
    [25, 10, false, 1.15], [26, -28, true, 1.4],
  ];
  treeCoords.forEach(([tx, tz, isCypress, sc]) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.3, 6), trunkMat);
    trunk.position.y = 1.15;
    tg.add(trunk);
    if (isCypress) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.5, 7), cypressMat);
      crown.position.y = 3.85;
      tg.add(crown);
    } else {
      for (let i = 0; i < 3; i++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 - i * 0.12, 0), oliveMat);
        puff.position.set((i - 1) * 0.72, 2.7 + (i === 1 ? 0.5 : 0), (i % 2 - 0.5) * 0.4);
        tg.add(puff);
      }
    }
    group.add(tg);
  });

  // Distant sunset mountain ranges
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 1.4 - Math.PI * 0.7;
    const isFar = i % 2 === 0;
    const rad = isFar ? 84 + (i % 3) * 8 : 62 + (i % 3) * 6;
    const h = isFar ? 34 + (i % 4) * 7 : 22 + (i % 3) * 5;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(isFar ? 24 : 16, h, 7), isFar ? mtnFarMat : mtnNearMat);
    peak.position.set(Math.sin(a) * rad, h * 0.42 - 1, -Math.cos(a) * rad - 8);
    peak.rotation.y = i * 0.8;
    group.add(peak);
  }

  // Home village waiting at the end of the road
  const smokePuffs: SmokePuff[] = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xddd2c2, transparent: true, opacity: 0.34 });
  [
    [-6.2, -38, 0.32, 1.05],
    [6.6, -40, -0.38, 0.96],
    [-1.4, -46, 0.08, 1.12],
    [11.8, -48, -0.6, 0.9],
  ].forEach(([hx, hz, ry, sc]) => {
    const house = new THREE.Group();
    house.position.set(hx, 0, hz);
    house.rotation.y = ry;
    house.scale.setScalar(sc);
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.7, 3.6), plasterMat);
    body.position.y = 1.35;
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 2.4), roofMat);
    roofL.position.set(0, 3.1, -0.9);
    roofL.rotation.x = 0.48;
    const roofR = roofL.clone();
    roofR.position.z = 0.9;
    roofR.rotation.x = -0.48;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.08), windowMat);
    win.position.set(0.9, 1.5, 1.82);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.75, 0.1), trunkMat);
    door.position.set(-0.7, 0.88, 1.82);
    house.add(body, roofL, roofR, win, door);
    group.add(house);

    for (let s = 0; s < 4; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + s * 0.08, 6, 5), smokeMat);
      puff.position.set(hx, 4.4 + s * 0.65, hz);
      group.add(puff);
      smokePuffs.push({ mesh: puff, baseX: hx, baseY: 4.4, baseZ: hz, phase: s * 0.85 + hx * 0.1 });
    }
  });

  // Free Spartak walking home in civilian tunic (consistent face/skin/hair!)
  const spartak = buildGladiatorRig(
    { isSpartak: true, accentColor: 0x861b17, crestStyle: 'none', weapon: 'gladius', hasShield: false, outfit: 'civilian' },
    shadowTex
  );
  spartak.root.position.set(0, 0, 14);
  spartak.root.rotation.y = Math.PI;
  group.add(spartak.root);

  scene.add(group);

  return {
    group,
    spartak,
    update(time: number, dt: number, walkProgress: number) {
      const t = Math.max(0, Math.min(1, walkProgress));
      const pos = roadCurve.getPoint(t * 0.78);
      const nextPos = roadCurve.getPoint(Math.min(1, t * 0.78 + 0.02));
      spartak.root.position.set(pos.x, 0, pos.z);
      spartak.root.rotation.y = Math.atan2(nextPos.x - pos.x, nextPos.z - pos.z);

      for (const p of smokePuffs) {
        const cyc = (time * 0.55 + p.phase) % 4.0;
        p.mesh.position.set(
          p.baseX + Math.sin(time * 0.8 + p.phase) * 0.35 + cyc * 0.32,
          p.baseY + cyc * 1.15,
          p.baseZ + Math.cos(time * 0.6 + p.phase) * 0.22
        );
        p.mesh.scale.setScalar(0.75 + cyc * 0.34);
      }

      updateCharacterPose(spartak, {
        time,
        speedNorm: 0.42,
        strafeX: 0,
        stridePhase: t * 44,
        blocking: false,
        aiming: false,
        exhausted: false,
        weapon: 'gladius',
        hasShield: false,
        action: 'none',
        actionProgress: 0,
        hitDirX: 0,
        hitDirZ: 1,
        ragdollBlend: 0,
        fallSeed: 0,
        wakeProgress: 1,
        expression: t > 0.65 ? 'victory' : 'calm',
        blinkWeight: Math.sin(time * 1.15) > 0.985 ? 1 : 0,
        mouthOpen: 0,
        dt,
      });
    },
    dispose() {
      scene.remove(group);
      stonePBR.map.dispose();
      stonePBR.bumpMap.dispose();
      stonePBR.roughnessMap.dispose();
    },
  };
}
