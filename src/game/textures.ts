import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  grass: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  soil: THREE.CanvasTexture;
  awningPink: THREE.CanvasTexture;
  awningBlue: THREE.CanvasTexture;
  awningWarm: THREE.CanvasTexture;
  facadeTile: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  runway: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(anisotropy: number): ProceduralTexturePack {
  // 1. Grass with subtle blade variation
  const [gc, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#6da35b';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    gctx.fillStyle = i % 3 === 0 ? '#78b065' : i % 3 === 1 ? '#5f944e' : '#82b56e';
    gctx.fillRect(x, y, 3, 5);
  }
  const grass = finalizeTexture(gc, anisotropy, 18, 18);

  // 2. Asphalt road texture with fine aggregate
  const [ac, actx] = makeCanvas(256, 256);
  actx.fillStyle = '#404752';
  actx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 54 + Math.floor(Math.random() * 28);
    actx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    actx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphalt = finalizeTexture(ac, anisotropy, 6, 6);

  // 3. Sidewalk paver grid
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#d8d2c7';
  sctx.fillRect(0, 0, 256, 256);
  sctx.strokeStyle = '#b9b1a4';
  sctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    sctx.beginPath();
    sctx.moveTo(i, 0);
    sctx.lineTo(i, 256);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, i);
    sctx.lineTo(256, i);
    sctx.stroke();
  }
  for (let i = 0; i < 600; i++) {
    sctx.fillStyle = 'rgba(255,255,255,0.16)';
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sidewalk = finalizeTexture(sc, anisotropy, 8, 8);

  // 4. Beach sand
  const [sac, sactx] = makeCanvas(256, 256);
  sactx.fillStyle = '#e5cf9c';
  sactx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    sactx.fillStyle = i % 2 === 0 ? '#eddab0' : '#d6be89';
    sactx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const sand = finalizeTexture(sac, anisotropy, 6, 6);

  // 5. Wood planks
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#b88c5e';
  wctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wctx.fillStyle = (y / 32) % 2 === 0 ? '#be9364' : '#ab7e51';
    wctx.fillRect(0, y, 256, 30);
    wctx.fillStyle = '#805a36';
    wctx.fillRect(0, y + 30, 256, 2);
  }
  for (let i = 0; i < 240; i++) {
    wctx.fillStyle = 'rgba(92,62,36,0.12)';
    wctx.fillRect(Math.random() * 256, Math.random() * 256, 38, 1);
  }
  const wood = finalizeTexture(wc, anisotropy, 3, 3);

  // 6. Tilled farm soil
  const [soc, soctx] = makeCanvas(128, 128);
  soctx.fillStyle = '#735134';
  soctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    soctx.fillStyle = '#5e4027';
    soctx.fillRect(0, y, 128, 5);
    soctx.fillStyle = '#85603e';
    soctx.fillRect(0, y + 5, 128, 11);
  }
  const soil = finalizeTexture(soc, anisotropy, 2, 2);

  // 7. Striped awnings
  const makeAwning = (c1: string, c2: string) => {
    const [awc, awctx] = makeCanvas(256, 128);
    for (let x = 0; x < 256; x += 32) {
      awctx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      awctx.fillRect(x, 0, 32, 128);
    }
    return finalizeTexture(awc, anisotropy, 2, 1);
  };
  const awningPink = makeAwning('#c95f6b', '#fff5f0');
  const awningBlue = makeAwning('#2f7f9e', '#f2f8fa');
  const awningWarm = makeAwning('#c97a32', '#fff7eb');

  // 8. Facade subtle stucco
  const [fc, fctx] = makeCanvas(128, 128);
  fctx.fillStyle = '#ffffff';
  fctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    fctx.fillStyle = 'rgba(0,0,0,0.035)';
    fctx.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
  const facadeTile = finalizeTexture(fc, anisotropy, 2, 2);

  // 9. Soft radial contact shadow decal
  const [cc, cctx] = makeCanvas(128, 128);
  const grad = cctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(cc, anisotropy, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 10. Airport runway
  const [rc, rctx] = makeCanvas(512, 128);
  rctx.fillStyle = '#333b45';
  rctx.fillRect(0, 0, 512, 128);
  rctx.fillStyle = '#e2e8f0';
  for (let x = 32; x < 480; x += 64) {
    rctx.fillRect(x, 60, 36, 8);
  }
  // edge stripes
  rctx.fillRect(0, 8, 512, 4);
  rctx.fillRect(0, 116, 512, 4);
  // threshold bars
  for (let y = 20; y < 108; y += 16) {
    rctx.fillRect(8, y, 22, 8);
    rctx.fillRect(482, y, 22, 8);
  }
  const runway = finalizeTexture(rc, anisotropy, 1, 1);

  return {
    grass,
    asphalt,
    sidewalk,
    sand,
    wood,
    soil,
    awningPink,
    awningBlue,
    awningWarm,
    facadeTile,
    contactShadow,
    runway,
    dispose: () => {
      [grass, asphalt, sidewalk, sand, wood, soil, awningPink, awningBlue, awningWarm, facadeTile, contactShadow, runway].forEach(
        (t) => t.dispose()
      );
    },
  };
}
