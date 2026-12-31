// STEMCYCLE G2B REGEN · SMART-DROP 3D Contour, Slope, A–B Cross-Section & Rain Flow Lab
// Pure vendored Three.js + real-time heightfield (96×96, 64×64 m) + GLSL fwidth contours + D8 runoff flow.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const GRID = 96;
const SIZE = 64;
const HALF = SIZE / 2;
const CELL = SIZE / (GRID - 1);
const MAX_H = 18.0;
const BASE_ELEV = 100.0; // Display hint only: relative 0–18 m kept exact for slope & Δh
const SAMPLE_AB = 84;
const RAIN_COUNT = 260;

const LANG_KEY = 'regen-language-v2';
const LANGS = [
  { code: 'en', flag: '🇬🇧', name: 'EN' },
  { code: 'tr', flag: '🇹🇷', name: 'TR' },
  { code: 'ro', flag: '🇷🇴', name: 'RO' },
  { code: 'uk', flag: '🇺🇦', name: 'UK' }
];

function detectLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.some((l) => l.code === q)) {
    try { localStorage.setItem(LANG_KEY, q); } catch {}
    return q;
  }
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.some((l) => l.code === saved)) return saved;
  } catch {}
  return 'en';
}

const lang = detectLang();
document.documentElement.lang = lang;

const T = {
  en: {
    back: '← 3D City',
    title: '3D Contour, Slope & Rain Flow Lab',
    sub: 'SMART-DROP · Geography & Construction Engineering Sandbox',
    map: '🗺 Map',
    exportPng: '⬇ PNG Report',
    presets: 'Terrain Preset',
    mode: 'Tool',
    tools: {
      probe: 'Measure', orbit: 'Orbit', raise: 'Raise', lower: 'Lower',
      terrace: 'Terrace', flatten: 'Flatten', smooth: 'Smooth', section: 'A–B Line'
    },
    radius: 'Radius', strength: 'Strength', undo: '↶ Undo', reset: '↺ Reset',
    layers: 'Layers & Contours',
    contours: 'Contour lines (isohypses)',
    hypso: 'Elevation color map',
    arrows: 'Runoff flow arrows',
    rain: 'Live rain & water flow',
    equi: 'Contour interval',
    water: 'Ponding / water level',
    tstep: 'Terrace step',
    legend: 'Elevation Scale (relative m)',
    probe: 'Point Measurement',
    elev: 'Elevation', slopePct: 'Slope %', slopeDeg: 'Angle °', aspect: 'Flow Dir',
    cutfill: 'Earthwork (Cut / Fill)',
    hint: 'Click/hover terrain to measure elevation & slope. Right-drag to orbit.',
    hintBrush: 'Left-drag on terrain to sculpt/terrace. Right-drag to orbit.',
    hintAB: 'Click two points on the terrain to place Pin A and Pin B.',
    profile: 'Live A–B Cross-Section',
    maxSlope: 'Max slope',
    avg: 'Avg',
    clsFlat: 'Flat / Ponding',
    clsGentle: 'Gentle (<5%)',
    clsMod: 'Moderate (5–15%)',
    clsSteep: 'Steep (>15%)',
    pinAPlaced: 'Pin A placed — now click Pin B on the terrain.',
    pinBPlaced: 'A–B Cross-section updated!',
    exported: 'PNG Topography Report downloaded!',
    presetNames: {
      schoolyard: 'Schoolyard Slope',
      terraced: 'Terraced Hillside',
      basin: 'Rain Garden Basin',
      twinhills: 'Twin Hills & Valley'
    }
  },
  tr: {
    back: '← 3B Şehir',
    title: '3B İzohips, Eğim ve Yağmur Suyu Labı',
    sub: 'SMART-DROP · Coğrafya ve İnşaat Ortak Arazi Stüdyosu',
    map: '🗺 Harita',
    exportPng: '⬇ PNG Rapor',
    presets: 'Arazi Şablonu',
    mode: 'Araç',
    tools: {
      probe: 'Ölçüm', orbit: 'Döndür', raise: 'Yükselt', lower: 'Alçalt',
      terrace: 'Terasla', flatten: 'Düzleştir', smooth: 'Yumuşat', section: 'A–B Kesit'
    },
    radius: 'Yarıçap', strength: 'Şiddet', undo: '↶ Geri Al', reset: '↺ Sıfırla',
    layers: 'Katmanlar ve İzohips',
    contours: 'İzohips eğrileri (aç/kapat)',
    hypso: 'Renkli kot haritası',
    arrows: 'Akış yönü okları',
    rain: 'Canlı yağmur ve akış',
    equi: 'Eküidistans (aralık)',
    water: 'Su birikim seviyesi',
    tstep: 'Teras kademesi',
    legend: 'Kot Skalası (bağıl m)',
    probe: 'Nokta Ölçümü',
    elev: 'Rakım / Kot', slopePct: 'Eğim %', slopeDeg: 'Açı °', aspect: 'Akış Yönü',
    cutfill: 'Kazı / Dolgu Hacmi',
    hint: 'Kot ve eğim ölçmek için zemine tıklayın/gezin. Döndürmek için sağ sürükleyin.',
    hintBrush: 'Araziyi şekillendirmek/teraslamak için sol sürükleyin. Döndürmek için sağ sürükleyin.',
    hintAB: 'A ve B noktalarını yerleştirmek için arazide iki noktaya tıklayın.',
    profile: 'Canlı A–B Yükselti Kesiti',
    maxSlope: 'Maks eğim',
    avg: 'Ort.',
    clsFlat: 'Düz / Göllenme',
    clsGentle: 'Hafif (<%5)',
    clsMod: 'Orta (%5–15)',
    clsSteep: 'Dik (>%15)',
    pinAPlaced: 'A noktası eklendi — şimdi B noktasını seçin.',
    pinBPlaced: 'A–B kesiti güncellendi!',
    exported: 'PNG Topoğrafya Raporu indirildi!',
    presetNames: {
      schoolyard: 'Okul Bahçesi Eğimi',
      terraced: 'Teraslı Yamaç',
      basin: 'Yağmur Bahçesi Havzası',
      twinhills: 'İkiz Tepe ve Vadi'
    }
  },
  ro: {
    back: '← Oraș 3D',
    title: 'Laborator 3D Izohipse, Pantă și Apă Pluvială',
    sub: 'SMART-DROP · Geografie și Construcții',
    map: '🗺 Hartă',
    exportPng: '⬇ Raport PNG',
    presets: 'Șablon Teren',
    mode: 'Instrument',
    tools: {
      probe: 'Măsoară', orbit: 'Rotește', raise: 'Ridică', lower: 'Coboară',
      terrace: 'Terasează', flatten: 'Nivelează', smooth: 'Netezește', section: 'Profil A–B'
    },
    radius: 'Rază', strength: 'Putere', undo: '↶ Anulează', reset: '↺ Reset',
    layers: 'Straturi și Izohipse',
    contours: 'Curbe de nivel (izohipse)',
    hypso: 'Hartă hipsometrică',
    arrows: 'Săgeți de scurgere',
    rain: 'Ploaie și scurgere live',
    equi: 'Echidistanță',
    water: 'Nivel acumulare apă',
    tstep: 'Pas terasă',
    legend: 'Scară Altitudine (m relativi)',
    probe: 'Măsurare Punct',
    elev: 'Altitudine', slopePct: 'Pantă %', slopeDeg: 'Unghi °', aspect: 'Direcție',
    cutfill: 'Săpătură / Umplutură',
    hint: 'Click/hover pe teren pentru altitudine și pantă. Click dreapta pentru rotire.',
    hintBrush: 'Trage stânga pentru a modela/terasa. Trage dreapta pentru rotire.',
    hintAB: 'Click în două puncte pentru a plasa A și B.',
    profile: 'Profil live A–B',
    maxSlope: 'Pantă max.',
    avg: 'Medie',
    clsFlat: 'Plat / Băltire',
    clsGentle: 'Ușor (<5%)',
    clsMod: 'Moderat (5–15%)',
    clsSteep: 'Abrupt (>15%)',
    pinAPlaced: 'Punctul A plasat — alege punctul B.',
    pinBPlaced: 'Profilul A–B actualizat!',
    exported: 'Raportul PNG a fost descărcat!',
    presetNames: {
      schoolyard: 'Panta curții școlii',
      terraced: 'Versant terasat',
      basin: 'Bazin grădină de ploaie',
      twinhills: 'Dealuri gemene și vale'
    }
  },
  uk: {
    back: '← 3D-місто',
    title: '3D-лабораторія ізогіпс, схилу та стоку води',
    sub: 'SMART-DROP · Географія та будівництво',
    map: '🗺 Карта',
    exportPng: '⬇ Звіт PNG',
    presets: 'Шаблон рельєфу',
    mode: 'Інструмент',
    tools: {
      probe: 'Вимір', orbit: 'Огляд', raise: 'Підняти', lower: 'Опустити',
      terrace: 'Тераси', flatten: 'Вирівняти', smooth: 'Згладити', section: 'Розріз A–B'
    },
    radius: 'Радіус', strength: 'Сила', undo: '↶ Назад', reset: '↺ Скинути',
    layers: 'Шари та ізогіпси',
    contours: 'Горизонталі (ізогіпси)',
    hypso: 'Кольорова карта висот',
    arrows: 'Стрілки стоку',
    rain: 'Дощ і стік наживо',
    equi: 'Крок горизонталей',
    water: 'Рівень підтоплення',
    tstep: 'Крок тераси',
    legend: 'Шкала висот (відносні м)',
    probe: 'Вимір точки',
    elev: 'Висота', slopePct: 'Ухил %', slopeDeg: 'Кут °', aspect: 'Напрям',
    cutfill: 'Виїмка / насип',
    hint: 'Наведіть/клікніть на рельєф для виміру висоти й ухилу. Права кнопка — обертання.',
    hintBrush: 'Тягніть лівою кнопкою для рельєфу/терас. Права кнопка — обертання.',
    hintAB: 'Клікніть у дві точки на рельєфі для A та B.',
    profile: 'Живий розріз A–B',
    maxSlope: 'Макс. ухил',
    avg: 'Сер.',
    clsFlat: 'Рівно / застій',
    clsGentle: 'Пологий (<5%)',
    clsMod: 'Середній (5–15%)',
    clsSteep: 'Крутий (>15%)',
    pinAPlaced: 'Точку A встановлено — оберіть B.',
    pinBPlaced: 'Розріз A–B оновлено!',
    exported: 'Звіт PNG завантажено!',
    presetNames: {
      schoolyard: 'Ухил шкільного двору',
      terraced: 'Терасований схил',
      basin: 'Дощовий сад',
      twinhills: 'Два пагорби та долина'
    }
  }
}[lang];

const $ = (id) => document.getElementById(id);
let toastTimer = null;
function toast(msg) {
  const el = $('tl-toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

// Localize static labels
$('back-link').textContent = T.back;
$('back-link').href = `./regen.html?lang=${lang}`;
$('tl-title').textContent = T.title;
$('tl-sub').textContent = T.sub;
$('btn-view-map').textContent = T.map;
$('btn-export-png').textContent = T.exportPng;
$('lbl-presets').textContent = T.presets;
$('lbl-mode').textContent = T.mode;
$('lbl-radius').textContent = T.radius;
$('lbl-strength').textContent = T.strength;
$('btn-undo').textContent = T.undo;
$('btn-reset').textContent = T.reset;
$('lbl-layers').textContent = T.layers;
$('lbl-contours').textContent = T.contours;
$('lbl-hypso').textContent = T.hypso;
$('lbl-arrows').textContent = T.arrows;
$('lbl-rain').textContent = T.rain;
$('lbl-equi').textContent = T.equi;
$('lbl-water').textContent = T.water;
$('lbl-tstep').textContent = T.tstep;
$('lbl-legend').textContent = T.legend;
$('lbl-probe').textContent = T.probe;
$('lbl-elev').textContent = T.elev;
$('lbl-slope-pct').textContent = T.slopePct;
$('lbl-slope-deg').textContent = T.slopeDeg;
$('lbl-aspect').textContent = T.aspect;
$('lbl-cutfill').textContent = T.cutfill;
$('tl-hint').textContent = T.hint;
$('lbl-profile').textContent = T.profile;

document.querySelectorAll('#tool-grid [data-tool]').forEach((btn) => {
  const span = btn.querySelector('span');
  if (span && T.tools[btn.dataset.tool]) span.textContent = T.tools[btn.dataset.tool];
});

$('tl-lang-pills').innerHTML = LANGS.map((l) =>
  `<button type="button" class="${l.code === lang ? 'active' : ''}" data-l="${l.code}">${l.flag} ${l.name}</button>`
).join('');
$('tl-lang-pills').querySelectorAll('[data-l]').forEach((b) => {
  b.onclick = () => {
    const next = b.dataset.l;
    try { localStorage.setItem(LANG_KEY, next); } catch {}
    const u = new URL(location.href);
    u.searchParams.set('lang', next);
    location.assign(u.href);
  };
});

const PRESET_IDS = ['schoolyard', 'terraced', 'basin', 'twinhills'];
$('preset-select').innerHTML = PRESET_IDS.map((id) =>
  `<option value="${id}">${T.presetNames[id]}</option>`
).join('');

// --- Heightfield Core ---
const heights = new Float32Array(GRID * GRID);
const baseHeights = new Float32Array(GRID * GRID);
const flowDirX = new Float32Array(GRID * GRID);
const flowDirZ = new Float32Array(GRID * GRID);
const flowAccum = new Float32Array(GRID * GRID);
const undoStack = [];

function idxOf(gx, gz) { return gz * GRID + gx; }
function worldToGrid(x, z) {
  return [
    THREE.MathUtils.clamp((x + HALF) / CELL, 0, GRID - 1),
    THREE.MathUtils.clamp((z + HALF) / CELL, 0, GRID - 1)
  ];
}
function gridToWorld(gx, gz) {
  return [-HALF + gx * CELL, -HALF + gz * CELL];
}

function sampleHeightWorld(x, z) {
  const [fx, fz] = worldToGrid(x, z);
  const x0 = Math.floor(fx), z0 = Math.floor(fz);
  const x1 = Math.min(GRID - 1, x0 + 1), z1 = Math.min(GRID - 1, z0 + 1);
  const tx = fx - x0, tz = fz - z0;
  const h00 = heights[idxOf(x0, z0)];
  const h10 = heights[idxOf(x1, z0)];
  const h01 = heights[idxOf(x0, z1)];
  const h11 = heights[idxOf(x1, z1)];
  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

function sampleSlopeWorld(x, z) {
  const eps = CELL;
  const hx1 = sampleHeightWorld(x + eps, z);
  const hx0 = sampleHeightWorld(x - eps, z);
  const hz1 = sampleHeightWorld(x, z + eps);
  const hz0 = sampleHeightWorld(x, z - eps);
  const dx = (hx1 - hx0) / (2 * eps);
  const dz = (hz1 - hz0) / (2 * eps);
  const grad = Math.hypot(dx, dz);
  const pct = grad * 100;
  const deg = (Math.atan(grad) * 180) / Math.PI;
  let dir = '—';
  if (grad > 0.008) {
    // Downhill direction (-dx, -dz)
    const ang = (Math.atan2(-dx, -dz) * 180) / Math.PI;
    const dirs = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];
    const i = ((Math.round(ang / 45) % 8) + 8) % 8;
    dir = dirs[i];
  }
  return { pct, deg, dx, dz, grad, dir };
}

function generatePreset(id) {
  for (let gz = 0; gz < GRID; gz++) {
    for (let gx = 0; gx < GRID; gx++) {
      const [x, z] = gridToWorld(gx, gz);
      const nx = x / HALF; // -1..1
      const nz = z / HALF; // -1..1
      let h = 2.0;
      if (id === 'schoolyard') {
        // Gentle schoolyard slope draining toward SE corner + flat building pad on NW
        const slope = 5.4 - nx * 2.5 - nz * 2.7;
        const padDist = Math.hypot((nx + 0.42) * 1.15, (nz + 0.42) * 1.3);
        const padBlend = THREE.MathUtils.smoothstep(padDist, 0.25, 0.62);
        const swale = -2.3 * Math.exp(-(((nx - 0.5) ** 2) / 0.14 + ((nz - 0.52) ** 2) / 0.16));
        const berm = 1.4 * Math.exp(-(((nx + 0.15) ** 2) / 0.2 + ((nz - 0.65) ** 2) / 0.1));
        h = THREE.MathUtils.lerp(7.2, slope, padBlend) + swale + berm;
      } else if (id === 'terraced') {
        // Classic terraced hillside (construction benches)
        const raw = 7.5 - nz * 5.2 + Math.sin(nx * 2.4) * 0.9;
        const step = 2.0;
        const bench = Math.floor(raw / step) * step;
        const frac = (raw - bench) / step;
        h = bench + THREE.MathUtils.smoothstep(frac, 0.72, 0.98) * step;
      } else if (id === 'basin') {
        // Concave rain garden catchment fed by surrounding slopes
        const r = Math.hypot(nx, nz * 1.05);
        const rim = 6.2 * Math.min(1, r ** 1.35);
        const ridge = 1.8 * Math.exp(-(((nx + 0.6) ** 2 + (nz + 0.5) ** 2) / 0.18));
        const basin = -1.6 * Math.exp(-((r ** 2) / 0.12));
        h = 2.4 + rim + ridge + basin;
      } else {
        // Twin Hills, Saddle & Valley (9th-grade geography classic)
        const h1 = 12.8 * Math.exp(-(((nx + 0.36) ** 2) / 0.16 + ((nz + 0.1) ** 2) / 0.22));
        const h2 = 10.6 * Math.exp(-(((nx - 0.42) ** 2) / 0.18 + ((nz + 0.05) ** 2) / 0.2));
        const valley = -1.8 * Math.exp(-(((nx - 0.04) ** 2) / 0.06)) * Math.max(0, nz + 0.3);
        h = 1.6 + h1 + h2 + valley;
      }
      heights[idxOf(gx, gz)] = THREE.MathUtils.clamp(h, 0, MAX_H);
      baseHeights[idxOf(gx, gz)] = heights[idxOf(gx, gz)];
    }
  }
  undoStack.length = 0;
  $('btn-undo').disabled = true;
}

// Compute D8 steepest-descent flow directions & accumulation
function computeFlow() {
  const dirs = [
    [-1, -1, Math.SQRT2], [0, -1, 1], [1, -1, Math.SQRT2],
    [-1, 0, 1], [1, 0, 1],
    [-1, 1, Math.SQRT2], [0, 1, 1], [1, 1, Math.SQRT2]
  ];
  const receiver = new Int32Array(GRID * GRID).fill(-1);
  for (let gz = 0; gz < GRID; gz++) {
    for (let gx = 0; gx < GRID; gx++) {
      const i = idxOf(gx, gz);
      const h0 = heights[i];
      let bestDrop = 0, bestJ = -1, bx = 0, bz = 0;
      for (const [dx, dz, distMul] of dirs) {
        const nx = gx + dx, nz = gz + dz;
        if (nx < 0 || nx >= GRID || nz < 0 || nz >= GRID) continue;
        const j = idxOf(nx, nz);
        const drop = (h0 - heights[j]) / distMul;
        if (drop > bestDrop) {
          bestDrop = drop;
          bestJ = j;
          bx = dx / distMul;
          bz = dz / distMul;
        }
      }
      receiver[i] = bestJ;
      flowDirX[i] = bx;
      flowDirZ[i] = bz;
      flowAccum[i] = 1;
    }
  }
  // Sort highest to lowest to accumulate runoff
  const order = Array.from({ length: GRID * GRID }, (_, i) => i).sort((a, b) => heights[b] - heights[a]);
  for (const i of order) {
    const r = receiver[i];
    if (r >= 0) flowAccum[r] += flowAccum[i];
  }
}

function computeEarthwork() {
  let cut = 0, fill = 0;
  const cellArea = CELL * CELL;
  for (let i = 0; i < heights.length; i++) {
    const diff = heights[i] - baseHeights[i];
    if (diff < -0.01) cut += -diff * cellArea;
    else if (diff > 0.01) fill += diff * cellArea;
  }
  $('val-cutfill').textContent = `${Math.round(cut)} m³ / ${Math.round(fill)} m³`;
}

// --- Three.js Scene ---
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('viewport').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c3dde8');
scene.fog = new THREE.Fog('#c3dde8', 110, 260);

const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.2, 420);
camera.position.set(42, 42, 52);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 16;
controls.maxDistance = 140;
controls.target.set(0, 3.2, 0);
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

// Ground base plinth (clean architectural cross-section block look)
const plinth = new THREE.Mesh(
  new THREE.BoxGeometry(SIZE, 2.0, SIZE),
  new THREE.MeshStandardMaterial({ color: '#473c32', roughness: 0.92 })
);
plinth.position.y = -1.02;
scene.add(plinth);
scene.add(new THREE.HemisphereLight('#e5f3f7', '#5f7150', 1.4));
const sunLight = new THREE.DirectionalLight('#fff2d4', 1.6);
sunLight.position.set(-40, 65, 30);
scene.add(sunLight);

// Dynamic Heightfield Mesh + Custom GLSL Contour / Hypsometric Shader
const terrainGeo = new THREE.PlaneGeometry(SIZE, SIZE, GRID - 1, GRID - 1);
terrainGeo.rotateX(-Math.PI / 2);

const uniforms = {
  uShowContours: { value: 1.0 },
  uShowHypso: { value: 1.0 },
  uInterval: { value: 1.0 },
  uWaterLevel: { value: 1.2 },
  uSunDir: { value: new THREE.Vector3(-0.55, 0.72, 0.42).normalize() },
  uBrushPos: { value: new THREE.Vector3(999, 0, 999) },
  uBrushRadius: { value: 6.0 },
  uShowBrush: { value: 0.0 }
};

const terrainMat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms,
  vertexShader: `
    out float vElev;
    out vec3 vNormalW;
    out vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      vElev = wp.y;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    precision highp float;
    uniform float uShowContours;
    uniform float uShowHypso;
    uniform float uInterval;
    uniform float uWaterLevel;
    uniform vec3 uSunDir;
    uniform vec3 uBrushPos;
    uniform float uBrushRadius;
    uniform float uShowBrush;
    in float vElev;
    in vec3 vNormalW;
    in vec3 vWorldPos;
    out vec4 fragColor;

    vec3 hypsoColor(float h) {
      float t = clamp(h / 16.0, 0.0, 1.0);
      vec3 c0 = vec3(0.11, 0.50, 0.29);
      vec3 c1 = vec3(0.37, 0.70, 0.30);
      vec3 c2 = vec3(0.71, 0.84, 0.35);
      vec3 c3 = vec3(0.91, 0.79, 0.35);
      vec3 c4 = vec3(0.83, 0.54, 0.26);
      vec3 c5 = vec3(0.62, 0.35, 0.22);
      vec3 c6 = vec3(0.94, 0.91, 0.88);
      if (t < 0.18) return mix(c0, c1, t / 0.18);
      if (t < 0.38) return mix(c1, c2, (t - 0.18) / 0.20);
      if (t < 0.56) return mix(c2, c3, (t - 0.38) / 0.18);
      if (t < 0.74) return mix(c3, c4, (t - 0.56) / 0.18);
      if (t < 0.90) return mix(c4, c5, (t - 0.74) / 0.16);
      return mix(c5, c6, (t - 0.90) / 0.10);
    }

    vec3 realisticColor(float h, float slope) {
      vec3 grassA = vec3(0.31, 0.56, 0.23);
      vec3 grassB = vec3(0.45, 0.67, 0.28);
      float patchVal = 0.5 + 0.5 * sin(vWorldPos.x * 0.28) * cos(vWorldPos.z * 0.25);
      vec3 grass = mix(grassA, grassB, patchVal);
      vec3 rock = vec3(0.64, 0.55, 0.43);
      vec3 wet = vec3(0.24, 0.36, 0.26);
      vec3 col = mix(grass, rock, smoothstep(0.28, 0.68, slope));
      col = mix(wet, col, smoothstep(uWaterLevel - 0.2, uWaterLevel + 0.9, h));
      return col;
    }

    void main() {
      vec3 n = normalize(vNormalW);
      float slope = 1.0 - clamp(n.y, 0.0, 1.0);
      float ndl = max(dot(n, normalize(uSunDir)), 0.0);
      float shade = 0.46 + 0.64 * ndl;

      vec3 col = mix(realisticColor(vElev, slope), hypsoColor(vElev), uShowHypso);
      col *= shade;

      if (uShowContours > 0.5) {
        float fw = max(fwidth(vElev), 0.002);
        float minorCoord = abs(fract(vElev / uInterval - 0.5) - 0.5) * uInterval / fw;
        float minorLine = 1.0 - smoothstep(0.65, 1.65, minorCoord);

        float majStep = uInterval * 5.0;
        float majorCoord = abs(fract(vElev / majStep - 0.5) - 0.5) * majStep / fw;
        float majorLine = 1.0 - smoothstep(0.9, 2.1, majorCoord);

        col = mix(col, vec3(0.08, 0.16, 0.13), minorLine * 0.55);
        col = mix(col, vec3(0.03, 0.09, 0.07), majorLine * 0.85);
      }

      if (vElev < uWaterLevel + 0.12 && vElev >= uWaterLevel - 0.05) {
        col = mix(col, vec3(0.18, 0.55, 0.72), 0.45);
      }

      if (uShowBrush > 0.5) {
        float d = length(vWorldPos.xz - uBrushPos.xz);
        float ring = smoothstep(uBrushRadius - 0.35, uBrushRadius - 0.12, d) * (1.0 - smoothstep(uBrushRadius, uBrushRadius + 0.25, d));
        col = mix(col, vec3(0.0, 0.96, 0.72), ring * 0.92);
      }

      fragColor = vec4(col, 1.0);
    }
  `
});

const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
scene.add(terrainMesh);

// Translucent Water / Ponding plane
const waterMat = new THREE.MeshStandardMaterial({
  color: '#1b8fb8',
  transparent: true,
  opacity: 0.56,
  roughness: 0.18,
  metalness: 0.25,
  side: THREE.DoubleSide
});
const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(SIZE - 0.2, SIZE - 0.2), waterMat);
waterPlane.rotation.x = -Math.PI / 2;
waterPlane.position.y = 1.2;
scene.add(waterPlane);

// Dynamic Runoff Flow Arrows (InstancedMesh on a 12×12 sample grid)
const ARROW_N = 11;
const arrowGeo = new THREE.ConeGeometry(0.32, 1.25, 6);
arrowGeo.rotateX(Math.PI / 2);
const arrowMat = new THREE.MeshBasicMaterial({ color: '#0077cc', transparent: true, opacity: 0.88 });
const arrowsInst = new THREE.InstancedMesh(arrowGeo, arrowMat, ARROW_N * ARROW_N);
scene.add(arrowsInst);

function updateArrows() {
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let az = 0; az < ARROW_N; az++) {
    for (let ax = 0; ax < ARROW_N; ax++) {
      const gx = Math.round(((ax + 0.5) / ARROW_N) * (GRID - 1));
      const gz = Math.round(((az + 0.5) / ARROW_N) * (GRID - 1));
      const i = idxOf(gx, gz);
      const dx = flowDirX[i], dz = flowDirZ[i];
      const [wx, wz] = gridToWorld(gx, gz);
      const wy = heights[i] + 0.48;
      if (Math.hypot(dx, dz) < 0.05) {
        dummy.position.set(wx, wy, wz);
        dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, Math.atan2(dx, dz), 0);
        const s = 0.72 + Math.min(0.65, Math.log10(1 + flowAccum[i]) * 0.28);
        dummy.scale.set(s, s, s * 1.15);
      }
      dummy.updateMatrix();
      arrowsInst.setMatrixAt(k++, dummy.matrix);
    }
  }
  arrowsInst.instanceMatrix.needsUpdate = true;
}

// Dynamic Animated Rain / Surface Runoff Particles
const rainPos = new Float32Array(RAIN_COUNT * 3);
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.PointsMaterial({ color: '#00b4ff', size: 0.78, transparent: true, opacity: 0.9 });
const rainPoints = new THREE.Points(rainGeo, rainMat);
scene.add(rainPoints);
const rainState = Array.from({ length: RAIN_COUNT }, () => ({ x: 0, z: 0, life: 0, falling: true, y: 0 }));

function respawnDrop(d) {
  d.x = (Math.random() - 0.5) * (SIZE - 2);
  d.z = (Math.random() - 0.5) * (SIZE - 2);
  d.y = sampleHeightWorld(d.x, d.z) + 4 + Math.random() * 11;
  d.falling = Math.random() < 0.35;
  d.life = 2.5 + Math.random() * 4.5;
}
rainState.forEach(respawnDrop);

// A–B Cross-Section Pins & Draped Line
let pinA = new THREE.Vector2(-18, -14);
let pinB = new THREE.Vector2(18, 14);
let awaitingPin = 'A';

function makePinMesh(hex) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 10), new THREE.MeshBasicMaterial({ color: hex }));
  pole.position.y = 1.8;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), new THREE.MeshBasicMaterial({ color: hex }));
  head.position.y = 3.85;
  g.add(head);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide }));
  ring.position.y = 0.14;
  g.add(ring);
  return g;
}
const pinAMesh = makePinMesh('#00f5b8');
const pinBMesh = makePinMesh('#ffd166');
scene.add(pinAMesh, pinBMesh);

const abLineGeo = new THREE.BufferGeometry();
const abLineMat = new THREE.LineBasicMaterial({ color: '#ffd166', linewidth: 2 });
const abLine = new THREE.Line(abLineGeo, abLineMat);
scene.add(abLine);

function syncTerrainGeometry() {
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heights[i]);
  }
  pos.needsUpdate = true;
  terrainGeo.computeVertexNormals();
  computeFlow();
  updateArrows();
  updateABProfile();
  computeEarthwork();
}

function updateABProfile() {
  const pts3 = [];
  const samples = [];
  const len = Math.hypot(pinB.x - pinA.x, pinB.y - pinA.y);
  let maxSlopePct = 0;
  for (let k = 0; k < SAMPLE_AB; k++) {
    const t = k / (SAMPLE_AB - 1);
    const x = THREE.MathUtils.lerp(pinA.x, pinB.x, t);
    const z = THREE.MathUtils.lerp(pinA.y, pinB.y, t);
    const h = sampleHeightWorld(x, z);
    samples.push({ d: t * len, h });
    pts3.push(new THREE.Vector3(x, h + 0.25, z));
    if (k > 0) {
      const dd = Math.max(0.01, samples[k].d - samples[k - 1].d);
      const sp = (Math.abs(samples[k].h - samples[k - 1].h) / dd) * 100;
      if (sp > maxSlopePct) maxSlopePct = sp;
    }
  }
  pinAMesh.position.set(pinA.x, sampleHeightWorld(pinA.x, pinA.y), pinA.y);
  pinBMesh.position.set(pinB.x, sampleHeightWorld(pinB.x, pinB.y), pinB.y);
  abLineGeo.setFromPoints(pts3);

  const hA = samples[0].h;
  const hB = samples[samples.length - 1].h;
  const dh = hB - hA;
  const avgPct = len > 0.01 ? (Math.abs(dh) / len) * 100 : 0;
  $('val-ab-stats').textContent = `L: ${len.toFixed(1)} m · Δh: ${dh >= 0 ? '+' : ''}${dh.toFixed(1)} m · ${T.avg}: ${avgPct.toFixed(1)}%`;
  $('val-ab-a').textContent = `A: ${hA.toFixed(1)} m`;
  $('val-ab-b').textContent = `B: ${hB.toFixed(1)} m`;
  $('val-ab-max').textContent = `${T.maxSlope}: ${maxSlopePct.toFixed(1)}%`;

  drawProfileCanvas($('profile-canvas'), samples, len, uniforms.uInterval.value, uniforms.uWaterLevel.value);
}

function drawProfileCanvas(canvas, samples, len, equi, waterLvl) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#09221e';
  ctx.fillRect(0, 0, W, H);
  const padL = 36, padR = 14, padT = 14, padB = 22;
  const pw = W - padL - padR, ph = H - padT - padB;
  const maxY = 16;

  // Contour grid ticks
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#a8cfc2';
  ctx.font = '10px system-ui,sans-serif';
  const tickStep = Math.max(2, Math.ceil(equi * 2));
  for (let yv = 0; yv <= maxY; yv += tickStep) {
    const py = padT + ph * (1 - yv / maxY);
    ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(padL + pw, py); ctx.stroke();
    ctx.fillText(`${yv}m`, 4, py + 3);
  }

  // Water line
  const wy = padT + ph * (1 - Math.min(maxY, waterLvl) / maxY);
  if (waterLvl > 0.05) {
    ctx.fillStyle = 'rgba(27, 143, 184, 0.28)';
    ctx.fillRect(padL, wy, pw, padT + ph - wy);
    ctx.strokeStyle = '#38c7f5';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(padL, wy); ctx.lineTo(padL + pw, wy); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Filled elevation profile
  ctx.beginPath();
  ctx.moveTo(padL, padT + ph);
  samples.forEach((s, idx) => {
    const px = padL + (idx / (samples.length - 1)) * pw;
    const py = padT + ph * (1 - Math.min(maxY, s.h) / maxY);
    ctx.lineTo(px, py);
  });
  ctx.lineTo(padL + pw, padT + ph);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, padT, 0, padT + ph);
  grad.addColorStop(0, 'rgba(230, 198, 120, 0.72)');
  grad.addColorStop(1, 'rgba(0, 185, 138, 0.35)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  samples.forEach((s, idx) => {
    const px = padL + (idx / (samples.length - 1)) * pw;
    const py = padT + ph * (1 - Math.min(maxY, s.h) / maxY);
    if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#00f5b8';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Endpoints A & B
  const y0 = padT + ph * (1 - Math.min(maxY, samples[0].h) / maxY);
  const y1 = padT + ph * (1 - Math.min(maxY, samples[samples.length - 1].h) / maxY);
  ctx.fillStyle = '#00f5b8'; ctx.beginPath(); ctx.arc(padL, y0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(padL + pw, y1, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d0e8de';
  ctx.fillText('A (0 m)', padL, H - 6);
  ctx.fillText(`B (${len.toFixed(0)} m)`, padL + pw - 52, H - 6);
}

// --- Brush & Interaction ---
let activeTool = 'probe';
let isSculpting = false;
let flattenTargetH = 4.0;
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function setTool(tool) {
  activeTool = tool;
  document.querySelectorAll('#tool-grid [data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === tool);
  });
  const isBrush = ['raise', 'lower', 'terrace', 'flatten', 'smooth'].includes(tool);
  controls.mouseButtons.LEFT = tool === 'orbit' ? THREE.MOUSE.ROTATE : null;
  controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  uniforms.uShowBrush.value = isBrush ? 1.0 : 0.0;
  $('tl-hint').textContent = isBrush ? T.hintBrush : tool === 'section' ? T.hintAB : T.hint;
}
document.querySelectorAll('#tool-grid [data-tool]').forEach((b) => {
  b.onclick = () => setTool(b.dataset.tool);
});

function pushUndo() {
  undoStack.push(new Float32Array(heights));
  if (undoStack.length > 25) undoStack.shift();
  $('btn-undo').disabled = false;
}

function applyBrush(wx, wz, dt) {
  const rad = Number($('rng-radius').value);
  const strength = Number($('rng-strength').value);
  const tStep = Number($('rng-tstep').value);
  const [cgx, cgz] = worldToGrid(wx, wz);
  const cellR = Math.ceil(rad / CELL);
  const xMin = Math.max(0, Math.floor(cgx - cellR));
  const xMax = Math.min(GRID - 1, Math.ceil(cgx + cellR));
  const zMin = Math.max(0, Math.floor(cgz - cellR));
  const zMax = Math.min(GRID - 1, Math.ceil(cgz + cellR));

  const tempCopy = activeTool === 'smooth' ? new Float32Array(heights) : null;
  for (let gz = zMin; gz <= zMax; gz++) {
    for (let gx = xMin; gx <= xMax; gx++) {
      const [px, pz] = gridToWorld(gx, gz);
      const d = Math.hypot(px - wx, pz - wz);
      if (d > rad) continue;
      const w = Math.cos((d / rad) * (Math.PI / 2)) ** 2;
      const i = idxOf(gx, gz);
      if (activeTool === 'raise') {
        heights[i] = Math.min(MAX_H, heights[i] + w * strength * dt * 4.8);
      } else if (activeTool === 'lower') {
        heights[i] = Math.max(0, heights[i] - w * strength * dt * 4.8);
      } else if (activeTool === 'flatten') {
        heights[i] = THREE.MathUtils.lerp(heights[i], flattenTargetH, Math.min(1, w * strength * dt * 5.0));
      } else if (activeTool === 'terrace') {
        const snapped = Math.round(heights[i] / tStep) * tStep;
        heights[i] = THREE.MathUtils.lerp(heights[i], snapped, Math.min(1, w * strength * dt * 6.5));
      } else if (activeTool === 'smooth') {
        let sum = 0, cnt = 0;
        for (let oz = -1; oz <= 1; oz++) {
          for (let ox = -1; ox <= 1; ox++) {
            const nx = gx + ox, nz = gz + oz;
            if (nx >= 0 && nx < GRID && nz >= 0 && nz < GRID) {
              sum += tempCopy[idxOf(nx, nz)]; cnt++;
            }
          }
        }
        heights[i] = THREE.MathUtils.lerp(tempCopy[i], sum / cnt, Math.min(1, w * strength * dt * 4.8));
      }
    }
  }
  syncTerrainGeometry();
}

function updateProbeAt(wx, wz) {
  const h = sampleHeightWorld(wx, wz);
  const sl = sampleSlopeWorld(wx, wz);
  $('val-elev').textContent = `${h.toFixed(1)} m`;
  $('val-slope-pct').textContent = `${sl.pct.toFixed(1)}%`;
  $('val-slope-deg').textContent = `${sl.deg.toFixed(1)}°`;
  $('val-aspect').textContent = sl.dir;
  const badge = $('probe-class');
  if (h <= uniforms.uWaterLevel.value + 0.1 || sl.pct < 1.5) {
    badge.textContent = T.clsFlat; badge.className = 'tl-badge flat';
  } else if (sl.pct < 5) {
    badge.textContent = T.clsGentle; badge.className = 'tl-badge gentle';
  } else if (sl.pct < 15) {
    badge.textContent = T.clsMod; badge.className = 'tl-badge mod';
  } else {
    badge.textContent = T.clsSteep; badge.className = 'tl-badge steep';
  }
}

function hitTerrain(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(terrainMesh, false);
  return hits.length ? hits[0].point : null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || activeTool === 'orbit') return;
  const pt = hitTerrain(e);
  if (!pt) return;
  if (activeTool === 'probe') {
    updateProbeAt(pt.x, pt.z);
    return;
  }
  if (activeTool === 'section') {
    if (awaitingPin === 'A') {
      pinA.set(pt.x, pt.z);
      awaitingPin = 'B';
      toast(T.pinAPlaced);
    } else {
      pinB.set(pt.x, pt.z);
      awaitingPin = 'A';
      toast(T.pinBPlaced);
    }
    updateABProfile();
    return;
  }
  pushUndo();
  flattenTargetH = sampleHeightWorld(pt.x, pt.z);
  isSculpting = true;
  applyBrush(pt.x, pt.z, 0.08);
  updateProbeAt(pt.x, pt.z);
});

renderer.domElement.addEventListener('pointermove', (e) => {
  const pt = hitTerrain(e);
  if (!pt) {
    uniforms.uBrushPos.value.set(999, 0, 999);
    return;
  }
  uniforms.uBrushPos.value.copy(pt);
  updateProbeAt(pt.x, pt.z);
  if (isSculpting) {
    applyBrush(pt.x, pt.z, 0.065);
  }
});
window.addEventListener('pointerup', () => { isSculpting = false; });

// UI Control Bindings
$('preset-select').onchange = (e) => {
  generatePreset(e.target.value);
  syncTerrainGeometry();
  updateProbeAt(0, 0);
};
$('btn-undo').onclick = () => {
  if (!undoStack.length) return;
  heights.set(undoStack.pop());
  $('btn-undo').disabled = undoStack.length === 0;
  syncTerrainGeometry();
};
$('btn-reset').onclick = () => {
  generatePreset($('preset-select').value);
  syncTerrainGeometry();
};
$('rng-radius').oninput = (e) => {
  const v = Number(e.target.value);
  uniforms.uBrushRadius.value = v;
  $('val-radius').textContent = `${v.toFixed(1)} m`;
};
$('rng-strength').oninput = (e) => { $('val-strength').textContent = Number(e.target.value).toFixed(1); };
$('rng-equi').oninput = (e) => {
  const v = Number(e.target.value);
  uniforms.uInterval.value = v;
  $('val-equi').textContent = `${v.toFixed(1)} m`;
  updateABProfile();
};
$('rng-water').oninput = (e) => {
  const v = Number(e.target.value);
  uniforms.uWaterLevel.value = v;
  waterPlane.position.y = v;
  waterPlane.visible = v > 0.05;
  $('val-water').textContent = `${v.toFixed(1)} m`;
  updateABProfile();
};
$('rng-tstep').oninput = (e) => { $('val-tstep').textContent = `${Number(e.target.value).toFixed(1)} m`; };
$('chk-contours').onchange = (e) => { uniforms.uShowContours.value = e.target.checked ? 1.0 : 0.0; };
$('chk-hypso').onchange = (e) => { uniforms.uShowHypso.value = e.target.checked ? 1.0 : 0.0; };
$('chk-arrows').onchange = (e) => { arrowsInst.visible = e.target.checked; };
$('chk-rain').onchange = (e) => { rainPoints.visible = e.target.checked; };

$('btn-view-3d').onclick = () => {
  camera.position.set(42, 42, 52);
  controls.target.set(0, 3.2, 0);
  controls.update();
  $('btn-view-3d').classList.add('active');
  $('btn-view-map').classList.remove('active');
};
$('btn-view-map').onclick = () => {
  camera.position.set(0, 88, 0.01);
  controls.target.set(0, 2, 0);
  controls.update();
  $('btn-view-map').classList.add('active');
  $('btn-view-3d').classList.remove('active');
};

// Export composite PNG Report Card (1200×720) for Padlet evidence
$('btn-export-png').onclick = () => {
  renderer.render(scene, camera);
  const out = document.createElement('canvas');
  out.width = 1200; out.height = 720;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#0f332c';
  ctx.fillRect(0, 0, 1200, 720);
  ctx.drawImage(renderer.domElement, 24, 82, 740, 445);
  ctx.strokeStyle = '#e6c678'; ctx.lineWidth = 3; ctx.strokeRect(24, 82, 740, 445);

  ctx.fillStyle = '#e6c678'; ctx.font = '800 24px system-ui,sans-serif';
  ctx.fillText('STEMCYCLE G2B REGEN · ' + T.title, 24, 46);
  ctx.fillStyle = '#c8e5d8'; ctx.font = '600 14px system-ui,sans-serif';
  const presetName = T.presetNames[$('preset-select').value];
  ctx.fillText(`${presetName} · ${T.equi}: ${uniforms.uInterval.value.toFixed(1)} m · ${T.cutfill}: ${$('val-cutfill').textContent}`, 24, 68);

  // Side metrics panel
  ctx.fillStyle = '#14443b'; ctx.fillRect(784, 82, 392, 445);
  ctx.strokeStyle = 'rgba(230,198,120,0.5)'; ctx.strokeRect(784, 82, 392, 445);
  ctx.fillStyle = '#e6c678'; ctx.font = '800 17px system-ui,sans-serif';
  ctx.fillText(T.profile, 804, 118);
  ctx.fillStyle = '#ffffff'; ctx.font = '600 15px system-ui,sans-serif';
  ctx.fillText($('val-ab-stats').textContent, 804, 148);
  ctx.fillText(`${$('val-ab-a').textContent}   |   ${$('val-ab-b').textContent}`, 804, 178);
  ctx.fillText($('val-ab-max').textContent, 804, 208);
  ctx.fillStyle = '#36f5bc'; ctx.font = '700 14px system-ui,sans-serif';
  ctx.fillText(`${T.cutfill}: ${$('val-cutfill').textContent}`, 804, 250);
  ctx.fillStyle = '#d8f1e6'; ctx.font = '500 13px system-ui,sans-serif';
  ctx.fillText(`${T.elev}: ${$('val-elev').textContent} · ${T.slopePct}: ${$('val-slope-pct').textContent} (${$('val-slope-deg').textContent})`, 804, 286);
  ctx.fillText(`${T.water}: ${uniforms.uWaterLevel.value.toFixed(1)} m · Relative scale 0–18 m (+${BASE_ELEV} m ref)`, 804, 316);

  // Embed live A-B cross section chart
  ctx.drawImage($('profile-canvas'), 24, 546, 1152, 152);
  ctx.strokeStyle = '#e6c678'; ctx.lineWidth = 2; ctx.strokeRect(24, 546, 1152, 152);

  const a = document.createElement('a');
  a.download = `smartdrop-topo-report-${$('preset-select').value}.png`;
  a.href = out.toDataURL('image/png');
  a.click();
  toast(T.exported);
};

// Initialize default schoolyard preset & probe
generatePreset('schoolyard');
syncTerrainGeometry();
updateProbeAt(0, 0);
setTool('probe');

// Animate loop (raindrops flowing downhill along D8 steepest descent)
let lastT = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  controls.update();

  if (rainPoints.visible) {
    for (let i = 0; i < RAIN_COUNT; i++) {
      const d = rainState[i];
      d.life -= dt;
      if (d.life <= 0 || Math.abs(d.x) > HALF - 0.5 || Math.abs(d.z) > HALF - 0.5) {
        respawnDrop(d);
      } else if (d.falling) {
        d.y -= dt * 13.5;
        const gh = sampleHeightWorld(d.x, d.z);
        if (d.y <= gh + 0.16) {
          d.y = gh + 0.22;
          d.falling = false;
        }
      } else {
        const [fx, fz] = worldToGrid(d.x, d.z);
        const gi = idxOf(Math.round(fx), Math.round(fz));
        const vx = flowDirX[gi], vz = flowDirZ[gi];
        const gh = sampleHeightWorld(d.x, d.z);
        if (Math.hypot(vx, vz) < 0.05 || gh <= uniforms.uWaterLevel.value) {
          respawnDrop(d);
        } else {
          d.x += vx * dt * 5.2;
          d.z += vz * dt * 5.2;
          d.y = sampleHeightWorld(d.x, d.z) + 0.28;
        }
      }
      rainPos[i * 3] = d.x;
      rainPos[i * 3 + 1] = d.y;
      rainPos[i * 3 + 2] = d.z;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  waterPlane.position.y = uniforms.uWaterLevel.value + Math.sin(now * 0.002) * 0.025;
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
