import * as THREE from 'three';

function pseudoRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/** Generates albedo + bump + roughness maps for sunlit Roman arena sand with ripples, grit, and scuff marks. */
export function createSandPBR(
  baseHex: string,
  darkHex: string,
  size: number,
  anisotropy = 4
): PBRTextureSet {
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;
  const rand = pseudoRand(1337);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#ebebeb';
  rCtx.fillRect(0, 0, size, size);

  // Wind-swept sand ridges
  const step = Math.max(4, Math.floor(size / 96));
  for (let y = 0; y < size; y += step) {
    const wave = Math.sin(y * 0.085) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(92, 56, 24, ${0.03 + wave * 0.06})`;
    ctx.fillRect(0, y, size, step * 0.65);
    const bVal = Math.round(112 + wave * 34);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, step * 0.7);
  }

  // Natural sand patch variation (broad tones)
  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = size * (0.04 + rand() * 0.11);
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? darkHex : 'rgba(255,244,216,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.globalAlpha = 1;

  // Fine sand grain & small pebbles
  const grains = Math.min(18000, size * 18);
  for (let i = 0; i < grains; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = (0.45 + rand() * 1.45) * (size / 512);
    const isLight = rand() > 0.5;
    ctx.fillStyle = isLight ? 'rgba(255,246,222,0.22)' : darkHex;
    ctx.globalAlpha = 0.16 + rand() * 0.28;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = isLight ? 175 : 85;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.globalAlpha = 0.3;
    bCtx.fillRect(x, y, r, r);

    const rv = isLight ? 210 : 248;
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.globalAlpha = 0.35;
    rCtx.fillRect(x, y, r * 1.5, r * 1.5);
  }
  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;
  rCtx.globalAlpha = 1;

  // Battle scuff arcs & dragged boot marks
  ctx.strokeStyle = darkHex;
  bCtx.strokeStyle = '#4f4f4f';
  for (let i = 0; i < 36; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = (14 + rand() * 58) * (size / 512);
    const a0 = rand() * Math.PI * 2;
    const a1 = a0 + 0.5 + rand() * 1.4;
    ctx.globalAlpha = 0.08 + rand() * 0.06;
    ctx.lineWidth = (2 + rand() * 5) * (size / 512);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, a0, a1);
    ctx.stroke();
    bCtx.globalAlpha = 0.22;
    bCtx.lineWidth = ctx.lineWidth;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, a0, a1);
    bCtx.stroke();
  }
  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  const roughnessMap = new THREE.CanvasTexture(cRough);
  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
    t.anisotropy = anisotropy;
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** Generates weathered travertine Roman ashlar block PBR maps. */
export function createTravertinePBR(
  baseHex: string,
  mortarHex: string,
  size: number,
  anisotropy = 4,
  repeatX = 4,
  repeatY = 2
): PBRTextureSet {
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;
  const rand = pseudoRand(4021);

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f5f5f5';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  const gap = Math.max(2, Math.floor(size * 0.006));

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const shade = (rand() - 0.5) * 32;
      const col = new THREE.Color(baseHex);
      col.offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.05, shade / 255);
      ctx.fillStyle = `#${col.getHexString()}`;
      ctx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      // Aged top-edge highlight + bottom weathering AO
      const aoGrad = ctx.createLinearGradient(0, y + gap, 0, y + rowH - gap);
      aoGrad.addColorStop(0, 'rgba(255,248,232,0.12)');
      aoGrad.addColorStop(0.18, 'rgba(255,248,232,0.0)');
      aoGrad.addColorStop(0.82, 'rgba(20,12,6,0.0)');
      aoGrad.addColorStop(1, 'rgba(20,12,6,0.22)');
      ctx.fillStyle = aoGrad;
      ctx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      // Bump block face
      const bv = Math.round(160 + (rand() - 0.5) * 44);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      // Roughness per block
      const rv = Math.round(188 + (rand() - 0.5) * 48);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      // Travertine pores / cracks
      const pores = Math.floor(24 * (size / 512));
      for (let p = 0; p < pores; p++) {
        const px = x + gap + rand() * (colW - gap * 2);
        const py = y + gap + rand() * (rowH - gap * 2);
        const pw = (4 + rand() * 14) * (size / 512);
        const ph = (1.5 + rand() * 3) * (size / 512);
        ctx.fillStyle = rand() > 0.35 ? 'rgba(30,20,10,0.18)' : 'rgba(255,248,225,0.1)';
        ctx.fillRect(px, py, pw, ph);
        bCtx.fillStyle = '#555555';
        bCtx.fillRect(px, py, pw, ph);
      }
    }
  }

  // Subtle vertical rain & dust streaks
  for (let i = 0; i < 24; i++) {
    const sx = rand() * size;
    const sw = (8 + rand() * 24) * (size / 512);
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, 'rgba(32, 22, 14, 0.22)');
    g.addColorStop(0.5, 'rgba(32, 22, 14, 0.04)');
    g.addColorStop(1, 'rgba(62, 42, 22, 0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, size);
  }

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  const roughnessMap = new THREE.CanvasTexture(cRough);
  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = anisotropy;
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/** Generates hammered / brushed metal bump & roughness map so armor/weapons never look plastic. */
export function createMetalWearMap(size = 256): { bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  const cB = document.createElement('canvas');
  const cR = document.createElement('canvas');
  cB.width = cR.width = size;
  cB.height = cR.height = size;
  const bCtx = cB.getContext('2d')!;
  const rCtx = cR.getContext('2d')!;
  const rand = pseudoRand(9012);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);

  // Brushed directional grain
  for (let i = 0; i < 420; i++) {
    const y = rand() * size;
    const shade = 95 + Math.floor(rand() * 65);
    bCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.22)`;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y + (rand() - 0.5) * 6);
    bCtx.stroke();

    const rShade = 70 + Math.floor(rand() * 110);
    rCtx.strokeStyle = `rgba(${rShade},${rShade},${rShade},0.25)`;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();
  }

  // Battle scratches
  for (let i = 0; i < 45; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 38;
    const ang = rand() * Math.PI * 2;
    bCtx.strokeStyle = '#333333';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
    rCtx.strokeStyle = '#d4d4d4';
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    rCtx.stroke();
  }

  const bump = new THREE.CanvasTexture(cB);
  const roughness = new THREE.CanvasTexture(cR);
  [bump, roughness].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  });
  return { bump, roughness };
}

/** Generates tooled leather texture for belts, straps, and cuirass. */
export function createLeatherBumpMap(size = 256): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = pseudoRand(7741);
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2400; i++) {
    const v = 90 + Math.floor(rand() * 80);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1.2 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Generates woven fabric bump map for Spartan/Roman crimson cape and banners. */
export function createClothWeaveMap(size = 128): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#9e9e9e' : '#646464';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(180,180,180,0.45)' : 'rgba(60,60,60,0.45)';
    ctx.fillRect(x, 0, 2, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 6, 2, 0.72)');
  grad.addColorStop(0.45, 'rgba(10, 6, 2, 0.36)');
  grad.addColorStop(1, 'rgba(10, 6, 2, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFootprintTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(62, 38, 18, 0.38)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.36, 16, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.74, 12, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDustTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 240, 210, 0.92)');
  grad.addColorStop(0.42, 'rgba(235, 198, 144, 0.42)');
  grad.addColorStop(1, 'rgba(235, 198, 144, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Open-air panoramic sky dome with Rayleigh gradient, drifting wispy clouds, and glowing sun disc. */
export function createSkyDomeTexture(
  topHex: string,
  midHex: string,
  horizonHex: string,
  sunHex = '#fff1cf',
  cloudTint = 'rgba(255, 232, 200, 0.28)'
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = pseudoRand(31415);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.36, midHex);
  grad.addColorStop(0.56, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft wispy Roman clouds above the horizon
  for (let i = 0; i < 42; i++) {
    const cx = rand() * w;
    const cy = h * (0.14 + rand() * 0.34);
    const rw = 65 + rand() * 145;
    const rh = 10 + rand() * 24;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rw);
    cg.addColorStop(0, cloudTint);
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, rh / rw);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rw, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Radiant solar disc glow
  const sx = w * 0.64;
  const sy = h * 0.38;
  const sunGlow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
  sunGlow.addColorStop(0, sunHex);
  sunGlow.addColorStop(0.18, 'rgba(255, 224, 160, 0.72)');
  sunGlow.addColorStop(0.5, 'rgba(255, 190, 110, 0.18)');
  sunGlow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sx - 130, sy - 130, 260, 260);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
