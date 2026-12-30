import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawAvatarOnCanvas } from './avatars.js';
import { getBridgeElevation, isInWaterBand } from './ecoCityAtmosphere.js';
import { isPointNearStationSightline } from './routeClearance.js';

// ---------------------------------------------------------------------------
// PEACEVERSE wide explorable world layer
//  - 3 outer districts beyond the promenade (Peace Garden · Collaboration Square · Open-Air Cinema)
//  - glowing animated route line on the ground + numbered task stations
//  - "Peace Seeds" collectible game scattered across the wide meadow
//  - common products hanging on the Tree of Life as golden medallion fruits
// ---------------------------------------------------------------------------

export const DISTRICTS = {
  garden: { x: 25, z: 2 },
  board: { x: -25, z: 2 },
  cinema: { x: 0, z: -29 }
};

export const SEED_SPOTS = [
  [0, 15.5], [8.6, 12.5], [14.5, 4.5], [20.5, 7.5], [29.5, -1.5], [27.5, 8.5],
  [12.5, -9.5], [5.5, -19.5], [-4.5, -24.5], [6.5, -31.5], [-12.5, -9.5],
  [-20.5, -3.5], [-29.5, 6.5], [-22.5, 9.5], [-10.8, 10.8], [3.5, 21.5]
].map(([x, z], i) => ({ id: `seed-${String(i + 1).padStart(2, '0')}`, x, z }));

export const FLOWER_TYPES = {
  tulip: { petal: '#e8384f', center: '#ffd34d', petals: 6, cup: true },
  peony: { petal: '#f28bb3', center: '#ffe08a', petals: 8, cup: false },
  sunflower: { petal: '#ffc928', center: '#6b3a12', petals: 12, cup: false },
  olive: { petal: '#9fbf7a', center: '#3d5a2a', petals: 6, cup: false },
  lavender: { petal: '#9b7be0', center: '#e9dcff', petals: 7, cup: true },
  daisy: { petal: '#ffffff', center: '#ffcf3a', petals: 10, cup: false }
};

export function groundHeight(x, z) {
  const bridgeY = getBridgeElevation(x, z);
  if (bridgeY !== null) return bridgeY;
  const r = Math.hypot(x, z);
  if (r < 8.1) return 0.16;
  if (r < 17.4) return 0.05;
  return -0.06;
}

function makeLabelTexture(title, sub = '', accent = '#f0cf7b', w = 1024, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0f2a38');
  g.addColorStop(1, '#061620');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = '#fff6dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(h * 0.27)}px Georgia, serif`;
  ctx.fillText(String(title).slice(0, 34), w / 2, sub ? h * 0.4 : h / 2, w - 60);
  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = `600 ${Math.round(h * 0.15)}px system-ui, sans-serif`;
    ctx.fillText(String(sub).slice(0, 60), w / 2, h * 0.72, w - 60);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNumberTexture(num, color) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6, 22, 30, 0.92)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.fillStyle = '#fff6dc';
  ctx.font = '800 62px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const col = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function buildFlowerGeometry(type, x, y, z, scale, rotY) {
  const def = FLOWER_TYPES[type] || FLOWER_TYPES.daisy;
  const parts = [];
  const m = new THREE.Matrix4();
  const stemH = 0.55 * scale;

  const stem = colored(new THREE.CylinderGeometry(0.018 * scale, 0.026 * scale, stemH, 5), '#3f7a35');
  stem.applyMatrix4(m.makeTranslation(0, stemH / 2, 0));
  parts.push(stem);

  const leaf = colored(new THREE.SphereGeometry(0.07 * scale, 6, 4), '#4f9440');
  leaf.applyMatrix4(new THREE.Matrix4().makeScale(1.9, 0.35, 0.8));
  leaf.applyMatrix4(new THREE.Matrix4().makeTranslation(0.09 * scale, stemH * 0.4, 0));
  parts.push(leaf);

  const head = colored(new THREE.SphereGeometry(0.06 * scale, 8, 6), def.center);
  head.applyMatrix4(m.makeTranslation(0, stemH + 0.02 * scale, 0));
  parts.push(head);

  for (let i = 0; i < def.petals; i++) {
    const a = (i / def.petals) * Math.PI * 2;
    const petal = colored(new THREE.SphereGeometry(0.065 * scale, 6, 4), def.petal);
    const pm = new THREE.Matrix4()
      .makeTranslation(Math.cos(a) * 0.085 * scale, stemH + (def.cup ? 0.05 * scale : 0.01 * scale), Math.sin(a) * 0.085 * scale)
      .multiply(new THREE.Matrix4().makeRotationY(-a))
      .multiply(new THREE.Matrix4().makeRotationZ(def.cup ? 0.9 : 0.2))
      .multiply(new THREE.Matrix4().makeScale(1.35, 0.42, 0.85));
    petal.applyMatrix4(pm);
    parts.push(petal);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.applyMatrix4(new THREE.Matrix4().makeRotationY(rotY));
  merged.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, z));
  return merged;
}

export function createWorldExpansion(ctx) {
  const { scene, targets, texLoader, marbleMat, bronzeMat, oakFrameMat, addGlowSprite, isSoftwareGpu, maxAniso, callbacks } = ctx;
  const root = new THREE.Group();
  root.name = 'PEACEVERSE_WideWorld';
  scene.add(root);

  // ---------------- District ground pads ----------------
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d9d2c4', roughness: 0.78, metalness: 0.04, map: marbleMat.map || null });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#5b3d26', roughness: 0.98 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: '#7fa65c', roughness: 0.95 });

  function pad(x, z, r, mat, y = -0.02) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.15, 0.16, 48), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  }

  function signpost(x, z, title, sub, accent, faceX = 0, faceZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.lookAt(faceX, 0, faceZ);
    for (const sx of [-1.05, 1.05]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), oakFrameMat);
      post.position.set(sx, 1.3, 0);
      g.add(post);
    }
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.58),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture(title, sub, accent), side: THREE.DoubleSide })
    );
    board.position.set(0, 2.25, 0.08);
    g.add(board);
    root.add(g);
    return g;
  }

  // ----- Peace Garden (east) -----
  const G = DISTRICTS.garden;
  pad(G.x, G.z, 7.2, lawnMat, -0.05);
  pad(G.x, G.z, 4.6, soilMat, 0.0);
  const gardenRim = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.16, 10, 72), stoneMat);
  gardenRim.rotation.x = Math.PI / 2;
  gardenRim.position.set(G.x, 0.1, G.z);
  root.add(gardenRim);
  const gardenHit = new THREE.Mesh(
    new THREE.CylinderGeometry(4.7, 4.7, 0.5, 24),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  gardenHit.position.set(G.x, 0.2, G.z);
  gardenHit.userData = { kind: 'garden', label: 'Peace Garden · plant a flower' };
  root.add(gardenHit);
  targets.push(gardenHit);
  signpost(G.x - 6.2, G.z, 'Peace Garden', 'Drag & plant a kindness flower', '#58e8a2', 0, 0);
  // Pergola arch
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.1, 10, 40, Math.PI), oakFrameMat);
  arch.position.set(G.x - 5.0, 0.0, G.z);
  arch.rotation.y = Math.PI / 2;
  root.add(arch);
  addGlowSprite(root, G.x, 1.4, G.z, '#9dffcb', 4.2, 0.18);

  const flowerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02 });
  let flowerMesh = null;

  function setGardenFlowers(items = []) {
    if (flowerMesh) {
      root.remove(flowerMesh);
      flowerMesh.geometry.dispose();
      flowerMesh = null;
    }
    const geos = [];
    items.slice(0, 220).forEach((it, i) => {
      let fx = (Number(it.x) - 0.5) * 2 * 4.2;
      let fz = (Number(it.y) - 0.5) * 2 * 4.2;
      const r = Math.hypot(fx, fz);
      if (r > 4.25) {
        fx *= 4.25 / r;
        fz *= 4.25 / r;
      }
      geos.push(buildFlowerGeometry(it.type, G.x + fx, 0.08, G.z + fz, 1.6 + ((i * 37) % 5) * 0.12, i * 1.7));
    });
    if (!geos.length) return;
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    flowerMesh = new THREE.Mesh(merged, flowerMat);
    flowerMesh.castShadow = false;
    root.add(flowerMesh);
  }

  // ----- Collaboration Square & Ideas Board (west) -----
  const B = DISTRICTS.board;
  pad(B.x, B.z, 7.0, stoneMat, -0.03);
  const boardGroup = new THREE.Group();
  boardGroup.position.set(B.x - 2.2, 0, B.z);
  boardGroup.lookAt(0, 0, B.z);
  for (const sx of [-4.3, 4.3]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.8, 0.26), oakFrameMat);
    post.position.set(sx, 2.4, 0);
    post.castShadow = true;
    boardGroup.add(post);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.0, 0.16), bronzeMat);
  boardFrame.position.set(0, 2.75, -0.02);
  boardGroup.add(boardFrame);
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 2048;
  boardCanvas.height = 1000;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = maxAniso;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.8), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardFace.position.set(0, 2.75, 0.07);
  boardFace.userData = { kind: 'board', label: 'Collaboration Board · Jan–Jun 2027' };
  boardGroup.add(boardFace);
  targets.push(boardFace);
  root.add(boardGroup);
  addGlowSprite(root, B.x - 1.5, 2.8, B.z, '#ffd98a', 5.5, 0.12);
  signpost(B.x + 5.6, B.z + 3.4, 'Collaboration Square', 'Jan–Jun 2027 common products', '#ffd166', 0, 0);

  const NOTE_COLORS = ['#ffe58a', '#a8f0c6', '#ffc2d4', '#b9e3ff', '#e2ccff'];
  function setBoard(missions = [], ideas = [], lang = 'en') {
    const c = boardCanvas.getContext('2d');
    const W = boardCanvas.width;
    const H = boardCanvas.height;
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#13394a');
    bg.addColorStop(1, '#0a2330');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#f0cf7b';
    c.font = '700 54px Georgia, serif';
    c.textAlign = 'center';
    c.fillText(lang === 'tr' ? 'ORTAK ÜRÜN İŞBİRLİĞİ PANOSU · OCAK–HAZİRAN 2027' : 'COLLABORATION BOARD · COMMON PRODUCTS · JAN–JUN 2027', W / 2, 70);
    const cols = missions.length ? missions : [{ id: 'x', month: { en: '2027' }, product: { en: '' } }];
    const colW = (W - 60) / cols.length;
    cols.forEach((m, ci) => {
      const x0 = 30 + ci * colW;
      c.fillStyle = 'rgba(255,255,255,0.06)';
      c.fillRect(x0 + 8, 100, colW - 16, H - 130);
      c.strokeStyle = m.status === 'active' ? '#58e8a2' : 'rgba(240,207,123,0.45)';
      c.lineWidth = m.status === 'active' ? 6 : 3;
      c.strokeRect(x0 + 8, 100, colW - 16, H - 130);
      c.fillStyle = m.status === 'active' ? '#58e8a2' : '#fff4d6';
      c.font = '800 38px system-ui, sans-serif';
      c.fillText(String(m.month?.[lang] || m.month?.en || '').slice(0, 22), x0 + colW / 2, 150);
      c.fillStyle = '#cfe6ec';
      c.font = '600 25px system-ui, sans-serif';
      wrapLines(c, m.product?.[lang] || m.product?.en || '', colW - 50, 3).forEach((ln, li) => c.fillText(ln, x0 + colW / 2, 190 + li * 30));
      const notes = ideas.filter((n) => n.missionId === m.id).slice(0, 5);
      notes.forEach((n, ni) => {
        const ny = 300 + ni * 128;
        const tilt = ((ni + ci) % 3 - 1) * 0.025;
        c.save();
        c.translate(x0 + colW / 2, ny + 55);
        c.rotate(tilt);
        c.fillStyle = NOTE_COLORS[(ni + ci) % NOTE_COLORS.length];
        c.shadowColor = 'rgba(0,0,0,0.35)';
        c.shadowBlur = 10;
        c.fillRect(-colW / 2 + 28, -52, colW - 56, 110);
        c.shadowBlur = 0;
        c.fillStyle = '#1b2a30';
        c.font = '600 22px system-ui, sans-serif';
        wrapLines(c, n.text, colW - 80, 3).forEach((ln, li) => c.fillText(ln, 0, -18 + li * 27));
        c.fillStyle = '#4a5a60';
        c.font = '600 17px system-ui, sans-serif';
        c.fillText(`${n.alias || 'Anonymous'} · ${n.country || ''}`, 0, 46);
        c.restore();
      });
      if (!notes.length) {
        c.fillStyle = 'rgba(207,230,236,0.55)';
        c.font = 'italic 24px system-ui, sans-serif';
        c.fillText(lang === 'tr' ? '+ ilk fikri sen ekle' : '+ add the first idea', x0 + colW / 2, 340);
      }
    });
    boardTex.needsUpdate = true;
  }
  setBoard();

  // ----- Open-Air Cinema (north, beyond the eTwinning Gate) -----
  const C = DISTRICTS.cinema;
  pad(C.x, C.z, 8.0, stoneMat, -0.03);
  const cinemaGroup = new THREE.Group();
  cinemaGroup.position.set(C.x, 0, C.z - 2.5);
  cinemaGroup.lookAt(0, 0, 0);
  for (const sx of [-4.4, 4.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.6, 0.3), bronzeMat);
    post.position.set(sx, 2.8, 0);
    cinemaGroup.add(post);
  }
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.9, 0.18), new THREE.MeshStandardMaterial({ color: '#141a1e', roughness: 0.6 }));
  screenFrame.position.set(0, 3.1, -0.05);
  cinemaGroup.add(screenFrame);
  const posterTex = texLoader.load('/media/covers/cover-results-v54.jpg');
  posterTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: posterTex, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.6), screenMat);
  screen.position.set(0, 3.1, 0.05);
  screen.userData = { kind: 'cinema', label: 'Open-Air Cinema · Watch the portal video' };
  cinemaGroup.add(screen);
  targets.push(screen);
  // Amphitheater benches
  for (let row = 0; row < 3; row++) {
    for (const side of [-1, 1]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.4 + row * 0.25, 0.7), stoneMat);
      bench.position.set(side * 2.1, 0.2 + row * 0.12, 6.5 + row * 1.6);
      bench.receiveShadow = true;
      cinemaGroup.add(bench);
    }
  }
  root.add(cinemaGroup);
  signpost(C.x + 6.4, C.z + 6.4, 'Open-Air Cinema', 'Click the screen to watch', '#63d8ff', 0, 0);
  let cinemaVideo = null;
  let cinemaVideoTex = null;
  function ensureCinemaVideo() {
    if (cinemaVideo || isSoftwareGpu) return;
    cinemaVideo = document.createElement('video');
    cinemaVideo.src = '/media/peaceverse-demo.mp4?v=52';
    cinemaVideo.muted = true;
    cinemaVideo.loop = true;
    cinemaVideo.playsInline = true;
    cinemaVideo.preload = 'auto';
    cinemaVideoTex = new THREE.VideoTexture(cinemaVideo);
    cinemaVideoTex.colorSpace = THREE.SRGBColorSpace;
  }

  // ---------------- Outer woodland (instanced, very light) ----------------
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 2.2, 6);
  trunkGeo.translate(0, 1.1, 0);
  const crownGeo = new THREE.IcosahedronGeometry(1.35, 1);
  crownGeo.translate(0, 3.1, 0);
  const cypressGeo = new THREE.ConeGeometry(0.9, 4.6, 8);
  cypressGeo.translate(0, 3.4, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4d36', roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: '#5f8f4a', roughness: 0.9, flatShading: true });
  const cypressMat = new THREE.MeshStandardMaterial({ color: '#3f6e3c', roughness: 0.9, flatShading: true });

  const treeSpots = [];
  const avoid = [[G.x, G.z, 8.5], [B.x, B.z, 8.5], [C.x, C.z, 9.5], [0, 0, 19.5]];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let guard = 0;
  while (treeSpots.length < 70 && guard++ < 2000) {
    const a = rnd() * Math.PI * 2;
    const r = 20 + rnd() * 24;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    if (isInWaterBand(x, z)) continue;
    // keep the corridors to districts open
    if (Math.abs(z - 2) < 3.2 && Math.abs(x) > 15) continue;
    if (Math.abs(x) < 3.5 && z < -14) continue;
    if (Math.abs(x) < 3.5 && z > 16) continue;
    treeSpots.push([x, z, 0.8 + rnd() * 0.6, rnd() > 0.55]);
  }
  const round = treeSpots.filter((s) => !s[3]);
  const cyp = treeSpots.filter((s) => s[3]);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, Math.max(1, round.length));
  const cypresses = new THREE.InstancedMesh(cypressGeo, cypressMat, Math.max(1, cyp.length));
  const tmp = new THREE.Object3D();
  treeSpots.forEach(([x, z, s], i) => {
    tmp.position.set(x, -0.05, z);
    tmp.scale.setScalar(s);
    tmp.rotation.y = i;
    tmp.updateMatrix();
    trunks.setMatrixAt(i, tmp.matrix);
  });
  round.forEach(([x, z, s], i) => {
    tmp.position.set(x, -0.05, z);
    tmp.scale.set(s, s * (0.9 + (i % 3) * 0.1), s);
    tmp.rotation.y = i * 0.7;
    tmp.updateMatrix();
    crowns.setMatrixAt(i, tmp.matrix);
    crowns.setColorAt(i, new THREE.Color().setHSL(0.27 + (i % 5) * 0.012, 0.42, 0.36 + (i % 4) * 0.03));
  });
  cyp.forEach(([x, z, s], i) => {
    tmp.position.set(x, -0.05, z);
    tmp.scale.set(s * 0.8, s, s * 0.8);
    tmp.rotation.y = 0;
    tmp.updateMatrix();
    cypresses.setMatrixAt(i, tmp.matrix);
  });
  [trunks, crowns, cypresses].forEach((im) => {
    im.castShadow = !isSoftwareGpu;
    im.receiveShadow = false;
    root.add(im);
  });

  // ---------------- Route line & stations ----------------
  const routeGroup = new THREE.Group();
  root.add(routeGroup);
  const stationGroup = new THREE.Group();
  root.add(stationGroup);
  const routeUniforms = { uTime: { value: 0 }, uProgress: { value: 0 }, uNextEnd: { value: 0 }, uLen: { value: 100 } };
  const routeMat = new THREE.ShaderMaterial({
    uniforms: routeUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uTime; uniform float uProgress; uniform float uNextEnd; uniform float uLen;
      varying vec2 vUv;
      void main(){
        float u = vUv.x;
        float wave = fract(u * uLen * 0.45 - uTime * 0.9);
        float dash = smoothstep(0.0, 0.25, wave) * (1.0 - smoothstep(0.45, 0.7, wave));
        vec3 done = vec3(1.0, 0.80, 0.34);
        vec3 next = vec3(0.55, 1.0, 0.85);
        vec3 later = vec3(0.35, 0.72, 1.0);
        vec3 col; float a;
        if (u <= uProgress) { col = done; a = 0.75; }
        else if (u <= uNextEnd) { col = next; a = 0.35 + 0.65 * dash; }
        else { col = later; a = 0.12 + 0.28 * dash; }
        gl_FragColor = vec4(col * (0.9 + dash * 0.9), a);
      }`
  });
  const routeGlowMat = new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending });
  let stationUs = [];
  let stationNodes = [];
  let activeStation = 0;
  let completedStations = new Set();

  function setRoute(stations = []) {
    while (routeGroup.children.length) {
      const ch = routeGroup.children.pop();
      ch.geometry?.dispose();
    }
    stationNodes.forEach((n) => {
      stationGroup.remove(n.group);
      const idx = targets.indexOf(n.hit);
      if (idx >= 0) targets.splice(idx, 1);
    });
    stationNodes = [];
    if (stations.length < 2) return;

    const pts = [];
    const stationPtIdx = [];
    stations.forEach((s) => {
      (s.via || []).forEach(([x, z]) => pts.push(new THREE.Vector3(x, groundHeight(x, z) + 0.06, z)));
      stationPtIdx.push(pts.length);
      pts.push(new THREE.Vector3(s.at[0], groundHeight(s.at[0], s.at[1]) + 0.06, s.at[1]));
    });
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const length = curve.getLength();
    routeUniforms.uLen.value = length;
    const segs = Math.min(900, Math.max(200, Math.round(length * 5)));
    routeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.07, 6, false), routeMat));
    routeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.round(segs / 2), 0.26, 6, false), routeGlowMat));

    const samples = curve.getSpacedPoints(1200);

    // Keep the walking corridor clear: hide woodland trees standing on the route
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    let ri = 0;
    let ci = 0;
    treeSpots.forEach(([x, z, , isCyp], ti) => {
      const myIdx = isCyp ? ci++ : ri++;
      let near = isPointNearStationSightline(x, z, stations, {
        spotRadius: 3.6,
        rayRadius: 3.4,
        lookMaxDist: 16
      });
      if (!near) {
        for (let k = 0; k < samples.length; k += 3) {
          if (Math.hypot(samples[k].x - x, samples[k].z - z) < 3.0) {
            near = true;
            break;
          }
        }
      }
      if (!near) return;
      trunks.setMatrixAt(ti, zero);
      if (isCyp) cypresses.setMatrixAt(myIdx, zero);
      else crowns.setMatrixAt(myIdx, zero);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    cypresses.instanceMatrix.needsUpdate = true;
    stationUs = stationPtIdx.map((pi) => {
      const p = pts[pi];
      let best = 0;
      let bestD = Infinity;
      samples.forEach((sp, si) => {
        const dd = sp.distanceToSquared(p);
        if (dd < bestD) {
          bestD = dd;
          best = si;
        }
      });
      return best / 1200;
    });

    stations.forEach((s, i) => {
      const color = s.color || '#63d8ff';
      const g = new THREE.Group();
      const gy = groundHeight(s.at[0], s.at[1]);
      g.position.set(s.at[0], gy + 0.04, s.at[1]);
      const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 40), ringMat);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.72, 32),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.005;
      g.add(disc);
      const beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 5.5, 20, 1, true), beamMat);
      beam.position.y = 2.75;
      g.add(beam);
      const numSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeNumberTexture(i + 1, color), depthWrite: false }));
      numSprite.position.y = 2.7;
      numSprite.scale.setScalar(0.62);
      g.add(numSprite);
      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.0, 3.2, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.y = 1.6;
      hit.userData = { kind: 'station', index: i, id: s.id, label: `${i + 1}. ${s.label || ''}` };
      g.add(hit);
      targets.push(hit);
      stationGroup.add(g);
      stationNodes.push({ group: g, ring, ringMat, beam, beamMat, numSprite, hit, color });
    });
    setStationProgress(activeStation, completedStations);
  }

  function setStationProgress(active, completed) {
    activeStation = Math.max(0, Math.min(active, stationNodes.length - 1));
    completedStations = new Set(completed || []);
    routeUniforms.uProgress.value = stationUs[activeStation] ?? 0;
    routeUniforms.uNextEnd.value = stationUs[Math.min(activeStation + 1, stationUs.length - 1)] ?? 1;
    stationNodes.forEach((n, i) => {
      const done = completedStations.has(i);
      n.ringMat.color.set(done ? '#ffd36b' : n.color);
      n.beamMat.opacity = i === activeStation || i === activeStation + 1 ? 0.24 : done ? 0.08 : 0.1;
    });
  }

  // ---------------- Click-to-move destination marker ----------------
  const moveMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  moveMarker.rotation.x = -Math.PI / 2;
  root.add(moveMarker);
  let markerAge = 9;
  function showMoveMarker(x, z) {
    moveMarker.position.set(x, groundHeight(x, z) + 0.05, z);
    markerAge = 0;
  }

  // ---------------- Peace Seeds collectible game ----------------
  const seedGroup = new THREE.Group();
  root.add(seedGroup);
  const seedMat = new THREE.MeshStandardMaterial({ color: '#c9ff9a', emissive: '#7dff7a', emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.2 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#58e8a2', emissive: '#2fbf7a', emissiveIntensity: 0.9, roughness: 0.4, side: THREE.DoubleSide });
  const seedNodes = new Map();
  SEED_SPOTS.forEach((s, i) => {
    const g = new THREE.Group();
    const gy = groundHeight(s.x, s.z);
    g.position.set(s.x, gy + 1.0, s.z);
    g.userData = { baseY: gy + 1.0, phase: i * 0.9 };
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), seedMat);
    core.scale.set(1, 1.35, 1);
    g.add(core);
    for (const side of [-1, 1]) {
      const lf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10), leafMat);
      lf.scale.set(1.8, 0.8, 1);
      lf.position.set(side * 0.2, 0.2, 0);
      lf.rotation.z = side * 0.6;
      g.add(lf);
    }
    addGlowSprite(g, 0, 0, 0, '#a6ff9a', 1.1, 0.5);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.userData = { kind: 'seed', id: s.id, label: 'Peace Seed · +5' };
    g.add(hit);
    targets.push(hit);
    seedGroup.add(g);
    seedNodes.set(s.id, { group: g, hit, collected: false, fade: 0 });
  });

  function setCollectedSeeds(ids = []) {
    const set = new Set(ids);
    seedNodes.forEach((n, id) => {
      const c = set.has(id);
      if (c && !n.collected) n.fade = 1;
      n.collected = c;
      if (c) {
        const idx = targets.indexOf(n.hit);
        if (idx >= 0) targets.splice(idx, 1);
      }
    });
  }

  // ---------------- Common products as golden medallion fruits ----------------
  const productGroup = new THREE.Group();
  root.add(productGroup);
  const medallionFrameMat = new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#f5b93a', emissiveIntensity: 1.2, metalness: 0.75, roughness: 0.22 });
  const productNodes = [];
  function setProducts(products = []) {
    productNodes.forEach((n) => {
      productGroup.remove(n.group);
      const idx = targets.indexOf(n.hit);
      if (idx >= 0) targets.splice(idx, 1);
    });
    productNodes.length = 0;
    const list = products.slice(0, 16);
    list.forEach((p, i) => {
      const a = i * 2.39996 + 0.4;
      const r = 4.9 + (i % 3) * 0.35;
      const y = 3.2 + ((i * 0.53) % 4.6);
      const g = new THREE.Group();
      g.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      g.userData = { baseY: y, phase: i * 1.37 };
      const upcoming = p.status !== 'approved';
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 10, 36), medallionFrameMat);
      g.add(frame);
      let faceMat;
      if (p.image && !upcoming) {
        const tex = texLoader.load(p.image);
        tex.colorSpace = THREE.SRGBColorSpace;
        faceMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      } else {
        faceMat = new THREE.MeshStandardMaterial({
          color: upcoming ? '#8fd8ff' : '#ffd36b',
          emissive: upcoming ? '#2a7fb0' : '#f0a830',
          emissiveIntensity: upcoming ? 0.6 : 1.0,
          transparent: upcoming,
          opacity: upcoming ? 0.55 : 1,
          side: THREE.DoubleSide
        });
      }
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.37, 32), faceMat);
      g.add(face);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), medallionFrameMat);
      stem.position.y = 0.65;
      g.add(stem);
      addGlowSprite(g, 0, 0, 0, upcoming ? '#8fd8ff' : '#ffd36b', 1.5, upcoming ? 0.22 : 0.4);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.userData = { kind: 'product', id: p.id, label: `${upcoming ? '⏳ ' : '🏅 '}${p.label || ''}` };
      g.add(hit);
      targets.push(hit);
      productGroup.add(g);
      productNodes.push({ group: g, hit, face });
    });
  }

  // ---------------- Manifesto 360 ring, Museum Door and outer Team Lounges ----------------
  // Concentric rings: the Tree core spreads outwards -> districts -> manifesto museum -> team lounges.
  [8.4, 17.6, 31, 44.6, 54].forEach((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.06, r + 0.06, 128),
      new THREE.MeshBasicMaterial({ color: i < 3 ? 0xf0cf7b : i === 3 ? 0xffe2a0 : 0x58e8a2, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = groundHeight(r, 0) + 0.03;
    root.add(ring);
  });
  const MANIFESTO = [
    { id: 'art', title: 'ART', sub: 'War silences art · Peace lets it bloom', color: '#e8a24a' },
    { id: 'science', title: 'SCIENCE', sub: 'War breaks laboratories · Peace grows discovery', color: '#58c6e8' },
    { id: 'architecture', title: 'ARCHITECTURE', sub: 'War ruins bridges · Peace rebuilds them', color: '#c9a27a' },
    { id: 'language', title: 'LANGUAGE', sub: 'War divides voices · Peace shares stories', color: '#8fd36a' }
  ];
  const MR = 44;
  const panelCount = 8;
  const span = (Math.PI * 2) / panelCount;
  const gapA = 0.16;
  const doorAngle = Math.PI / 2 + span / 2; // the museum door sits in a gap facing the starting view
  for (let i = 0; i < panelCount; i++) {
    const m = MANIFESTO[i % 4];
    const tex = texLoader.load(`/media/manifesto/${m.id}.jpg`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
    tex.anisotropy = Math.min(4, maxAniso || 1);
    const thetaStart = doorAngle + gapA / 2 + i * span;
    const geo = new THREE.CylinderGeometry(MR, MR, 9.4, 24, 1, true, thetaStart, span - gapA);
    const panel = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }));
    panel.position.y = 0.4 + 4.7;
    root.add(panel);
    const mid = thetaStart + (span - gapA) / 2;
    const px = Math.sin(mid) * (MR - 0.4);
    const pz = Math.cos(mid) * (MR - 0.4);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.25),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture(`${m.title} · MANIFESTO`, m.sub, m.color), side: THREE.DoubleSide, fog: false })
    );
    label.position.set(px, 11.2, pz);
    label.lookAt(0, 11.2, 0);
    root.add(label);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 0.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.set(px * 0.985, 5, pz * 0.985);
    hit.lookAt(0, 5, 0);
    hit.userData = { kind: 'museum', id: m.id, label: `🏛️ ${m.title} · Manifesto` };
    root.add(hit);
    targets.push(hit);
  }
  // Museum door (a grand portal in the manifesto ring)
  const door = new THREE.Group();
  const dx = Math.sin(doorAngle) * (MR - 0.2);
  const dz = Math.cos(doorAngle) * (MR - 0.2);
  door.position.set(dx, groundHeight(dx, dz), dz);
  door.lookAt(0, door.position.y, 0);
  for (const sx of [-2.6, 2.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 8.6, 18), marbleMat);
    col.position.set(sx, 4.3, 0);
    door.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 1.1), marbleMat);
  lintel.position.set(0, 9.0, 0);
  door.add(lintel);
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.6, 3, 1), marbleMat);
  pediment.rotation.z = Math.PI / 2;
  pediment.rotation.y = Math.PI / 2;
  pediment.scale.set(1, 1, 0.3);
  pediment.position.set(0, 10.3, 0);
  door.add(pediment);
  const doorSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 1.65),
    new THREE.MeshBasicMaterial({ map: makeLabelTexture('MANIFESTO MUSEUM', 'Art · Science · Architecture · Language', '#f0cf7b'), side: THREE.DoubleSide, fog: false })
  );
  doorSign.position.set(0, 9.0, 0.6);
  door.add(doorSign);
  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 7.6),
    new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, fog: false })
  );
  portal.position.set(0, 4.2, 0);
  door.add(portal);
  const doorHit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 8.4, 1.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  doorHit.position.set(0, 4.2, 0);
  doorHit.userData = { kind: 'museum', id: 'door', label: '🏛️ Manifesto Museum — enter' };
  door.add(doorHit);
  targets.push(doorHit);
  root.add(door);
  if (addGlowSprite) addGlowSprite(door, 0, 4.2, 0.3, 0xffe2a0, 9, 0.35);

  // Outer circle: team lounges (coming soon)
  const LOUNGE_COLORS = ['#c99a45', '#3f9d7a', '#3d7fc4', '#c95a6a', '#8a6ad1', '#4fb3a9'];
  const roofMat = new THREE.MeshStandardMaterial({ color: '#2f5a4a', roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const a = doorAngle + Math.PI / 6 + (i * Math.PI) / 3;
    const lx = Math.sin(a) * 53.5;
    const lz = Math.cos(a) * 53.5;
    const lg = new THREE.Group();
    lg.position.set(lx, groundHeight(lx, lz), lz);
    lg.lookAt(0, lg.position.y, 0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.3, 6), stoneMat);
    base.position.y = 0.15;
    lg.add(base);
    for (let k = 0; k < 6; k++) {
      const pa = (k / 6) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8), oakFrameMat);
      post.position.set(Math.cos(pa) * 2.8, 1.9, Math.sin(pa) * 2.8);
      lg.add(post);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.8, 6), new THREE.MeshStandardMaterial({ color: LOUNGE_COLORS[i], roughness: 0.6 }));
    roof.position.y = 4.4;
    lg.add(roof);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 20), roofMat);
    table.position.y = 1.0;
    lg.add(table);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.05),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture(`TEAM LOUNGE ${i + 1}`, 'Teamwork space · coming soon', LOUNGE_COLORS[i]), side: THREE.DoubleSide })
    );
    sign.position.set(0, 5.9, 0);
    lg.add(sign);
    const lh = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    lh.position.y = 2.5;
    lh.userData = { kind: 'lounge', id: `lounge-${i + 1}`, label: `🤝 Team lounge ${i + 1} · coming soon` };
    lg.add(lh);
    targets.push(lh);
    root.add(lg);
  }

  // ---------------- Live explorers (other visitors) ----------------
  const peerGroup = new THREE.Group();
  root.add(peerGroup);
  const peerNodes = new Map();
  function makePeerTexture(p) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 320;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(6,22,32,0.82)';
    x.beginPath(); if (x.roundRect) x.roundRect(8, 216, 240, 96, 26); else x.rect(8, 216, 240, 96); x.fill();
    x.strokeStyle = '#58e8a2'; x.lineWidth = 5; x.stroke();
    x.beginPath(); x.arc(128, 104, 98, 0, Math.PI * 2); x.fillStyle = '#58e8a2'; x.fill();
    drawAvatarOnCanvas(x, p.avatarId, 128, 104, 90);
    x.fillStyle = '#fff6dc'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 38px system-ui, sans-serif';
    x.fillText(String(p.alias || 'Explorer').slice(0, 14), 128, 248, 228);
    x.fillStyle = '#9dffcb'; x.font = '600 26px system-ui, sans-serif';
    x.fillText(p.country || 'INT', 128, 287);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function setPeers(list = []) {
    const seen = new Set();
    list.slice(0, 40).forEach((p) => {
      if (!p?.id) return;
      seen.add(p.id);
      const key = `${p.alias}|${p.avatarId}|${p.country}`;
      let n = peerNodes.get(p.id);
      if (!n) {
        const mat = new THREE.SpriteMaterial({ map: makePeerTexture(p), transparent: true, depthWrite: false });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(1.5, 1.875, 1);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 28), new THREE.MeshBasicMaterial({ color: 0x58e8a2, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2;
        const g = new THREE.Group();
        g.add(sprite); g.add(ring);
        g.position.set(p.x || 0, 0, p.z || 0);
        peerGroup.add(g);
        n = { group: g, sprite, ring, key, tx: p.x || 0, tz: p.z || 0, phase: Math.random() * 6 };
        peerNodes.set(p.id, n);
      } else if (n.key !== key) {
        n.sprite.material.map?.dispose();
        n.sprite.material.map = makePeerTexture(p);
        n.sprite.material.needsUpdate = true;
        n.key = key;
      }
      n.tx = Number(p.x) || 0;
      n.tz = Number(p.z) || 0;
    });
    peerNodes.forEach((n, id) => {
      if (seen.has(id)) return;
      peerGroup.remove(n.group);
      n.sprite.material.map?.dispose();
      n.sprite.material.dispose();
      n.ring.geometry.dispose();
      n.ring.material.dispose();
      peerNodes.delete(id);
    });
  }

  // ---------------- Per-frame update ----------------
  const camXZ = new THREE.Vector2();
  function update(t, dt, camera) {
    routeUniforms.uTime.value = t;
    peerNodes.forEach((n) => {
      const k = Math.min(1, dt * 2.5);
      const g = n.group;
      g.position.x += (n.tx - g.position.x) * k;
      g.position.z += (n.tz - g.position.z) * k;
      const gy = groundHeight(g.position.x, g.position.z);
      g.position.y = 0;
      n.ring.position.y = gy + 0.04;
      n.sprite.position.y = gy + 1.9 + Math.sin(t * 2 + n.phase) * 0.08;
    });
    stationNodes.forEach((n, i) => {
      const isActive = i === activeStation;
      const s = isActive ? 1 + Math.sin(t * 3.2) * 0.12 : 1;
      n.ring.scale.setScalar(s);
      n.numSprite.position.y = 2.7 + Math.sin(t * 1.8 + i) * 0.08;
    });
    camXZ.set(camera.position.x, camera.position.z);
    seedNodes.forEach((n, id) => {
      const g = n.group;
      if (n.collected) {
        if (n.fade > 0) {
          n.fade = Math.max(0, n.fade - dt * 1.6);
          g.position.y += dt * 3.2;
          g.scale.setScalar(Math.max(0.001, n.fade));
        } else {
          g.visible = false;
        }
        return;
      }
      g.position.y = g.userData.baseY + Math.sin(t * 2.0 + g.userData.phase) * 0.12;
      g.rotation.y = t * 1.4 + g.userData.phase;
      const d = Math.hypot(camXZ.x - g.position.x, camXZ.y - g.position.z);
      if (d < 2.3) callbacks.onSeedCollect?.(id);
    });
    productNodes.forEach((n) => {
      n.group.position.y = n.group.userData.baseY + Math.sin(t * 1.5 + n.group.userData.phase) * 0.07;
      n.group.lookAt(camera.position.x, n.group.position.y, camera.position.z);
    });
    if (markerAge < 1.2) {
      markerAge += dt;
      moveMarker.material.opacity = Math.max(0, 0.9 - markerAge * 0.75);
      moveMarker.scale.setScalar(1 + markerAge * 1.8);
    } else {
      moveMarker.material.opacity = 0;
    }
    // Cinema: play muted video texture only when explorers are nearby (saves battery)
    const dc = Math.hypot(camXZ.x - C.x, camXZ.y - C.z);
    if (dc < 20) {
      ensureCinemaVideo();
      if (cinemaVideo && cinemaVideo.paused) {
        cinemaVideo.play().then(() => {
          if (screenMat.map !== cinemaVideoTex) {
            screenMat.map = cinemaVideoTex;
            screenMat.needsUpdate = true;
          }
        }).catch(() => null);
      }
    } else if (cinemaVideo && !cinemaVideo.paused) {
      cinemaVideo.pause();
    }
  }

  return {
    setRoute,
    setStationProgress,
    setGardenFlowers,
    setBoard,
    setCollectedSeeds,
    setProducts,
    setPeers,
    showMoveMarker,
    update,
    dispose() {
      if (cinemaVideo) {
        cinemaVideo.pause();
        cinemaVideo.removeAttribute('src');
      }
    }
  };
}
