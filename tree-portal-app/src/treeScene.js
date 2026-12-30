import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { pickText } from './i18n.js';
import { createWorldExpansion, groundHeight } from './worldExpansion.js';
import { createEcoCityAtmosphere, createGoldenSkyTexture } from './ecoCityAtmosphere.js';
import { STATIONS } from './guide.js';
import {
  isClearOfGuidedRoute,
  getObstructingCourtyardTreeCenters,
  computeFlyArcControlPoint
} from './routeClearance.js';

const PILLAR_COLORS = {
  peace_education: '#ffd36e',
  nature_peace: '#58e8a2',
  icebreaker: '#63d8ff',
  wish_leaf: '#ff9bb4'
};

function createRippleNormalTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx =
        Math.cos(u * 3 + v * 2) * 0.25 +
        Math.cos(u * 7 - v * 5) * 0.12 +
        Math.cos(u * 13 + v * 9) * 0.06;
      const dy =
        Math.sin(v * 4 - u * 2) * 0.25 +
        Math.sin(v * 6 + u * 5) * 0.12 +
        Math.sin(v * 11 - u * 8) * 0.06;
      const nx = dx;
      const ny = dy;
      const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createSoftBokehTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 248, 210, 1)');
  g.addColorStop(0.35, 'rgba(255, 224, 130, 0.72)');
  g.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunbeamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 230, 165, 0)');
  g.addColorStop(0.28, 'rgba(255, 224, 145, 0.22)');
  g.addColorStop(0.75, 'rgba(255, 215, 120, 0.08)');
  g.addColorStop(1, 'rgba(255, 215, 120, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaqueTexture(title, accent) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 140;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 140);
  bg.addColorStop(0, '#0d2633');
  bg.addColorStop(1, '#071822');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 140);
  ctx.strokeStyle = accent || '#e6c16c';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 758, 130);
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 744, 116);
  ctx.fillStyle = '#fff5da';
  ctx.font = '700 34px Georgia, system-ui, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(title).slice(0, 38), 384, 70, 700);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTreeScene(container, callbacks = {}) {
  let disposed = false;
  let webglAvailable = true;
  let isSoftwareGpu = false;
  let renderer;

  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      webglAvailable = false;
    } else {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rName = String(
        (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '') ||
        gl.getParameter(gl.RENDERER) ||
        ''
      );
      isSoftwareGpu = /swiftshader|llvmpipe|softpipe|mesa offscreen|basic render|software/i.test(rName);
    }
  } catch {
    webglAvailable = false;
  }

  if (!webglAvailable) {
    callbacks.onAssetsReady?.();
    return createFallback25DScene(container, callbacks);
  }

  try {
    renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGpu, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  } catch {
    callbacks.onAssetsReady?.();
    return createFallback25DScene(container, callbacks);
  }

  const initW = container.clientWidth || window.innerWidth;
  const initH = Math.max(1, container.clientHeight || window.innerHeight);

  renderer.setPixelRatio(isSoftwareGpu ? 0.85 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(initW, initH);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = !isSoftwareGpu;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#203542');
  scene.fog = new THREE.FogExp2('#c2b8a8', 0.0068);

  const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.1, 260);
  camera.position.set(0.8, 4.9, 17.8);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 2.5;
  controls.maxDistance = 58;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(0, 3.8, 0);
  controls.update();

  // Lightweight additive glow halo sprites (fast on mobile & software WebGL, zero half-float NaN issues)
  const glowSpriteTex = createSoftBokehTexture();
  function addGlowSprite(parent, x, y, z, color, scale = 1.6, opacity = 0.65) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale);
    parent.add(sp);
    return sp;
  }

  // Texture & PBR Helpers
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();

  function loadTiled(url, rx, ry, isColor = true) {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = maxAniso;
    return t;
  }

  function loadPbrSet(base, rx, ry, mode = 'arm') {
    const out = {
      map: loadTiled(`${base}/diff.jpg`, rx, ry, true),
      normalMap: loadTiled(`${base}/nor_gl.jpg`, rx, ry, false)
    };
    if (mode === 'arm') {
      const arm = loadTiled(`${base}/arm.jpg`, rx, ry, false);
      out.roughnessMap = arm;
    } else {
      out.roughnessMap = loadTiled(`${base}/rough.jpg`, rx, ry, false);
    }
    return out;
  }

  function enableShadowsAndAniso(root, cast = true, receive = true) {
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = cast;
      obj.receiveShadow = receive;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach((k) => {
          if (m[k]?.isTexture) m[k].anisotropy = maxAniso;
        });
      });
    });
  }

  function normalizeModel(obj, targetSize, alignBottom = true, castShadow = true) {
    const wrapper = new THREE.Group();
    const inner = new THREE.Group();
    inner.add(obj);
    wrapper.add(inner);
    wrapper.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = targetSize / maxDim;
    inner.scale.setScalar(scale);
    inner.position.set(
      -center.x * scale,
      alignBottom ? -box.min.y * scale : -center.y * scale,
      -center.z * scale
    );
    enableShadowsAndAniso(wrapper, castShadow, true);
    return wrapper;
  }

  // Procedural Golden-Hour Sunset Sky & Safe PMREM Reflections (Mission 6 / Oct inspired)
  const goldenSkyTex = createGoldenSkyTexture();
  scene.background = goldenSkyTex;
  if (!isSoftwareGpu) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envRT = pmrem.fromEquirectangular(goldenSkyTex);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.9;
      pmrem.dispose();
    } catch {
      // Direct lighting rig remains active if PMREM is unavailable
    }
  }

  // Golden-hour Lighting Rig
  scene.add(new THREE.HemisphereLight('#d4ebff', '#45593e', isSoftwareGpu ? 1.35 : 0.95));

  const sunLight = new THREE.DirectionalLight('#ffe2ad', isSoftwareGpu ? 3.0 : 2.85);
  sunLight.position.set(18, 26, 16);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunLight.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 2, far: 80 });
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.bias = -0.0002;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#7ec5f0', 0.72);
  rimLight.position.set(-18, 14, -14);
  scene.add(rimLight);

  const coreLight = new THREE.PointLight('#ffd77d', 4.8, 20, 1.35);
  coreLight.position.set(0, 4.8, 0.4);
  scene.add(coreLight);
  addGlowSprite(scene, 0, 4.9, 0.4, '#ffd97d', 3.4, 0.42);

  const gateLight = new THREE.PointLight('#73beff', 3.4, 14, 1.5);
  gateLight.position.set(0, 3.0, -12.8);
  scene.add(gateLight);

  // PBR Material Library
  const grassPbr = loadPbrSet('/media/pbr/grass', 28, 28, 'rough');
  const cobblePbr = loadPbrSet('/media/pbr/cobblestone', 9, 9, 'arm');
  const marblePbr = loadPbrSet('/media/pbr/marble', 5, 5, 'arm');
  const oakBarkPbr = loadPbrSet('/media/pbr/oak_bark', 3, 8, 'rough');
  const oakWoodMap = loadTiled('/media/covers/tex-oak-wood.jpg', 2, 2, true);
  const rippleNormalTex = createRippleNormalTexture();

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#d8b464',
    metalness: isSoftwareGpu ? 0.32 : 0.82,
    roughness: isSoftwareGpu ? 0.38 : 0.24,
    emissive: '#4f3812',
    emissiveIntensity: isSoftwareGpu ? 0.32 : 0.08
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: marblePbr.map,
    normalMap: marblePbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: marblePbr.roughnessMap,
    metalness: 0.05,
    roughness: 0.42,
    color: '#f0eadf'
  });
  const oakFrameMat = new THREE.MeshStandardMaterial({
    map: oakWoodMap,
    color: '#9b744c',
    roughness: 0.56,
    metalness: 0.08
  });

  // Vast botanical meadow seamlessly meeting the HDRI horizon
  const meadow = new THREE.Mesh(
    new THREE.CircleGeometry(110, 72),
    new THREE.MeshStandardMaterial({
      map: grassPbr.map,
      normalMap: grassPbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: grassPbr.roughnessMap,
      roughness: 0.96,
      metalness: 0.02,
      color: '#a3b38d'
    })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.08;
  meadow.receiveShadow = true;
  scene.add(meadow);

  // 360° Cobblestone Promenade Ring
  const promenade = new THREE.Mesh(
    new THREE.CylinderGeometry(16.2, 17.4, 0.24, 72),
    new THREE.MeshStandardMaterial({
      map: cobblePbr.map,
      normalMap: cobblePbr.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: cobblePbr.roughnessMap,
      roughness: 0.82,
      metalness: 0.06,
      color: '#c9c5bc'
    })
  );
  promenade.position.y = -0.10;
  promenade.receiveShadow = true;
  scene.add(promenade);

  // Honed Marble Central Sanctuary Plaza
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(7.9, 8.3, 0.22, 64),
    marbleMat
  );
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Satin-bronze architectural inlay rings
  const plazaBorder = new THREE.Mesh(new THREE.TorusGeometry(8.02, 0.085, 16, 84), bronzeMat);
  plazaBorder.rotation.x = Math.PI / 2;
  plazaBorder.position.y = 0.14;
  scene.add(plazaBorder);

  const promenadeCurb = new THREE.Mesh(new THREE.TorusGeometry(16.22, 0.14, 16, 96), marbleMat);
  promenadeCurb.rotation.x = Math.PI / 2;
  promenadeCurb.position.y = 0.03;
  scene.add(promenadeCurb);

  // Luminous Golden Portal Ring encircling the reflecting pool (r = 3.45m)
  const centerPortalRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.45, 0.075, 14, 80),
    new THREE.MeshStandardMaterial({
      color: '#f5d27a',
      emissive: '#f5c451',
      emissiveIntensity: 1.55,
      metalness: 0.65,
      roughness: 0.22
    })
  );
  centerPortalRing.rotation.x = Math.PI / 2;
  centerPortalRing.position.y = 0.15;
  scene.add(centerPortalRing);
  const waterPoolDisc = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 3.38, 64),
    new THREE.MeshStandardMaterial({
      color: '#2b8fa8',
      emissive: '#144c5f',
      emissiveIntensity: 0.4,
      roughness: 0.12,
      metalness: isSoftwareGpu ? 0.08 : 0.35,
      normalMap: rippleNormalTex,
      normalScale: new THREE.Vector2(0.24, 0.24),
      side: THREE.DoubleSide
    })
  );
  waterPoolDisc.rotation.x = -Math.PI / 2;
  waterPoolDisc.position.y = 0.155;
  scene.add(waterPoolDisc);

  // Instant minimal Tree placeholder shown briefly while hero tree-of-life.glb loads
  const tempTreeGroup = new THREE.Group();
  const tempBarkMat = new THREE.MeshStandardMaterial({
    map: oakBarkPbr.map,
    normalMap: oakBarkPbr.normalMap,
    roughnessMap: oakBarkPbr.roughnessMap,
    roughness: 0.88,
    color: '#9c7c63'
  });
  const tempTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 6.2, 16), tempBarkMat);
  tempTrunk.position.y = 3.1;
  tempTreeGroup.add(tempTrunk);
  const tempCrown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.2, 1),
    new THREE.MeshStandardMaterial({ color: '#2b6f4e', roughness: 0.72 })
  );
  tempCrown.position.y = 7.4;
  tempCrown.scale.set(1.25, 0.82, 1.2);
  tempTreeGroup.add(tempCrown);
  scene.add(tempTreeGroup);

  // Subtle Golden Sap-Vein Energy Ribbons wrapping lower trunk
  const veinMat = new THREE.MeshStandardMaterial({
    color: '#ffe296',
    emissive: '#f5c24c',
    emissiveIntensity: 1.65,
    roughness: 0.2,
    metalness: 0.4,
    transparent: true,
    opacity: 0.78
  });
  for (let v = 0; v < 4; v++) {
    const pts = [];
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const a = t * Math.PI * 2.8 + (v * Math.PI) / 2;
      const r = 0.86 - t * 0.28;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.35 + t * 4.85, Math.sin(a) * r));
    }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.032, 6, false), veinMat));
  }

  // Volumetric Golden Sunlight Cones descending through the canopy
  const beamTex = createSunbeamTexture();
  const beamGroup = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: '#ffdf9a',
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  [
    [1.6, 5.4, 1.2, 2.2, 0.22],
    [-1.9, 5.7, 0.6, 2.6, -0.2],
    [0.3, 5.9, -1.5, 2.4, 0.14],
    [2.5, 4.9, -1.1, 1.9, 0.28]
  ].forEach(([bx, by, bz, r, tilt]) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r, 11.2, 20, 1, true), beamMat);
    cone.position.set(bx, by, bz);
    cone.rotation.z = tilt;
    cone.rotation.x = 0.18;
    beamGroup.add(cone);
  });
  scene.add(beamGroup);

  // Floating Golden Pollen / Firefly Bokeh Sprites
  const fireflyCount = 180;
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.8 + Math.random() * 14.5;
    fireflyPositions[i * 3] = Math.cos(a) * r;
    fireflyPositions[i * 3 + 1] = 0.8 + Math.random() * 10.2;
    fireflyPositions[i * 3 + 2] = Math.sin(a) * r;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  const fireflies = new THREE.Points(
    fireflyGeo,
    new THREE.PointsMaterial({
      map: createSoftBokehTexture(),
      color: '#ffe8a8',
      size: 0.28,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(fireflies);

  // Interactive containers & maps
  const targets = [];
  const branchOrbs = new Map();
  const branchSpokesGroup = new THREE.Group();
  scene.add(branchSpokesGroup);
  const pavilionGroup = new THREE.Group();
  scene.add(pavilionGroup);
  const fruitGroup = new THREE.Group();
  scene.add(fruitGroup);
  const fruitMeshes = new Map();
  const leavesGroup = new THREE.Group();
  scene.add(leavesGroup);
  const particlesGroup = new THREE.Group();
  scene.add(particlesGroup);
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);
  const activeBursts = [];
  const flickeringFlames = [];

  // eTwinning 3D Star Gate (Museum Marble Pilasters + Bronze Arch + 12 Stars + Results Banner)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0.02, -14.2);
  gateGroup.lookAt(0, 0.02, 0);

  const gateBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 1.3), marbleMat);
  gateBase.position.y = 0.12;
  gateBase.receiveShadow = true;
  gateGroup.add(gateBase);

  for (const sx of [-2.15, 2.15]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.25, 0.58), marbleMat);
    pil.position.set(sx, 1.25, 0);
    pil.castShadow = true;
    pil.receiveShadow = true;
    gateGroup.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), bronzeMat);
    cap.position.set(sx, 2.4, 0);
    gateGroup.add(cap);
  }
  const gateArch = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 18, 64, Math.PI), bronzeMat);
  gateArch.position.y = 2.4;
  gateArch.castShadow = true;
  gateGroup.add(gateArch);

  const gateInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.76, 0.055, 14, 56),
    new THREE.MeshStandardMaterial({
      color: '#ffe185',
      emissive: '#f5c04a',
      emissiveIntensity: 1.45,
      metalness: 0.7,
      roughness: 0.2
    })
  );
  gateInnerRing.position.y = 2.15;
  gateGroup.add(gateInnerRing);

  const gateCore = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 42),
    new THREE.MeshBasicMaterial({ color: '#45a8ff', transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  gateCore.position.y = 2.15;
  gateCore.userData = { kind: 'etwinning-gate', label: 'eTwinning 3D Star Gate' };
  gateGroup.add(gateCore);
  targets.push(gateCore);
  addGlowSprite(gateGroup, 0, 2.15, 0.15, '#6ec5ff', 3.2, 0.35);

  const gateBannerTex = texLoader.load('/media/covers/cover-results-v54.jpg');
  gateBannerTex.colorSpace = THREE.SRGBColorSpace;
  gateBannerTex.anisotropy = maxAniso;
  const gateBannerFrame = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.72, 0.14), bronzeMat);
  gateBannerFrame.position.set(0, 5.45, 0);
  gateBannerFrame.castShadow = true;
  gateGroup.add(gateBannerFrame);
  const gateBannerMat = new THREE.MeshBasicMaterial({ map: gateBannerTex, side: THREE.FrontSide });
  const gateBannerFront = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.54), gateBannerMat);
  gateBannerFront.position.set(0, 5.45, 0.078);
  gateBannerFront.userData = { kind: 'etwinning-gate', label: 'eTwinning 3D Star Gate' };
  gateGroup.add(gateBannerFront);
  targets.push(gateBannerFront);
  const gateBannerBack = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.54), gateBannerMat);
  gateBannerBack.position.set(0, 5.45, -0.078);
  gateBannerBack.rotation.y = Math.PI;
  gateBannerBack.userData = { kind: 'etwinning-gate', label: 'eTwinning 3D Star Gate' };
  gateGroup.add(gateBannerBack);
  targets.push(gateBannerBack);

  const gateStars = new THREE.Group();
  gateStars.position.y = 2.15;
  const starMat = new THREE.MeshStandardMaterial({
    color: '#ffe894',
    emissive: '#f5be41',
    emissiveIntensity: 1.55,
    metalness: 0.65,
    roughness: 0.2
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    star.position.set(Math.cos(a) * 1.76, Math.sin(a) * 1.76, 0.09);
    gateStars.add(star);
  }
  gateGroup.add(gateStars);
  scene.add(gateGroup);

  // 4 Marble & Physical-Glass Sanctuary Totems
  const totemDefs = [
    { id: 'ebulletins', pos: [-6.4, 0.14, -2.5], color: '#ffd166', label: 'E-Bulletins & Padlet' },
    { id: 'teams', pos: [-5.5, 0.14, 4.4], color: '#63d8ff', label: 'All Teams · activities-all-teams' },
    { id: 'studio', pos: [5.5, 0.14, 4.4], color: '#58e8a2', label: 'Peace · Nature · Postcard' },
    { id: 'card', pos: [6.4, 0.14, -2.5], color: '#ff9bb4', label: 'January 2027 Score Card' }
  ];
  totemDefs.forEach((td) => {
    const g = new THREE.Group();
    g.position.set(...td.pos);
    g.lookAt(0, 0.14, 0);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.18, 16), bronzeMat);
    plinth.position.y = 0.09;
    g.add(plinth);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.28, 12), marbleMat);
    pedestal.position.y = 0.82;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    g.add(pedestal);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshPhysicalMaterial({
        color: td.color,
        emissive: td.color,
        emissiveIntensity: 1.05,
        roughness: 0.12,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08
      })
    );
    crystal.position.y = 1.92;
    crystal.castShadow = true;
    crystal.userData = { kind: 'totem', id: td.id, label: td.label };
    g.add(crystal);
    targets.push(crystal);
    scene.add(g);
  });

  // Companion Flying Peace Dove Holder (real animated GLB replaces placeholder)
  const doveGroup = new THREE.Group();
  doveGroup.position.set(2.4, 5.4, 8.2);
  scene.add(doveGroup);
  let doveMixer = null;

  const doveHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 12, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  doveHit.userData = { kind: 'dove', label: 'Peace Dove · Audio Clue' };
  doveGroup.add(doveHit);
  targets.push(doveHit);

  // Subtle temporary dove placeholder wings
  const tempDoveGroup = new THREE.Group();
  const tempDoveMat = new THREE.MeshPhysicalMaterial({ color: '#fbf8f0', roughness: 0.3, sheen: 0.8 });
  const tempBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), tempDoveMat);
  tempBody.scale.set(0.95, 0.78, 1.55);
  tempDoveGroup.add(tempBody);
  const tempLW = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 4), tempDoveMat);
  tempLW.rotation.z = Math.PI / 2;
  tempLW.position.set(-0.42, 0.06, 0);
  tempLW.scale.set(0.2, 1, 0.8);
  tempDoveGroup.add(tempLW);
  const tempRW = tempLW.clone();
  tempRW.rotation.z = -Math.PI / 2;
  tempRW.position.x = 0.42;
  tempDoveGroup.add(tempRW);
  doveGroup.add(tempDoveGroup);

  // Wide explorable world: districts, guided route, stations, seeds game, product medallions
  const world = createWorldExpansion({
    scene,
    targets,
    texLoader,
    marbleMat,
    bronzeMat,
    oakFrameMat,
    addGlowSprite,
    isSoftwareGpu,
    maxAniso,
    callbacks
  });

  // Mission 6 / Sep / Oct inspired eco-city skyline, canals, bridges, lanterns & dove trail
  const ecoCity = createEcoCityAtmosphere({
    scene,
    marbleMat,
    bronzeMat,
    rippleNormalTex,
    addGlowSprite,
    isSoftwareGpu
  });

  // State for dynamic data
  let latestBranches = [];
  let latestFruits = [];
  let harvestedSet = new Set();
  let latestLang = 'en';
  let fruitProtos = [null, null, null];

  const sconceGlassMat = new THREE.MeshStandardMaterial({
    color: '#ffe5a3',
    emissive: '#ffae33',
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88
  });

  function placePavilionLantern(pav) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.84, 10), marbleMat);
    ped.position.set(2.38, 0.42, 0.52);
    ped.receiveShadow = true;
    pav.add(ped);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), bronzeMat);
    collar.position.set(2.38, 0.88, 0.52);
    pav.add(collar);

    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 8), sconceGlassMat);
    globe.position.set(2.38, 1.09, 0.52);
    pav.add(globe);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.12, 8), bronzeMat);
    cap.position.set(2.38, 1.32, 0.52);
    pav.add(cap);

    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#fff0ad' })
    );
    flame.position.set(2.38, 1.08, 0.52);
    pav.add(flame);
    addGlowSprite(pav, 2.38, 1.1, 0.52, '#ffbe55', 0.62, 0.68);
    flickeringFlames.push(flame);
  }

  function setBranches(branches, lang) {
    latestBranches = branches || [];
    latestLang = lang || latestLang;

    branchOrbs.forEach((m) => {
      scene.remove(m);
      const idx = targets.indexOf(m);
      if (idx >= 0) targets.splice(idx, 1);
    });
    branchOrbs.clear();

    while (branchSpokesGroup.children.length) {
      branchSpokesGroup.remove(branchSpokesGroup.children.pop());
    }

    while (pavilionGroup.children.length) {
      const ch = pavilionGroup.children.pop();
      ch.traverse?.((obj) => {
        const idx = targets.indexOf(obj);
        if (idx >= 0) targets.splice(idx, 1);
      });
    }

    const total = Math.max(1, latestBranches.length);
    latestBranches.forEach((b, i) => {
      const p = b.position || { x: 0, y: 4, z: 0 };
      const labelText = pickText(b.title, latestLang);

      // Branch milestone crystal orb hovering gracefully on the sculpted tree canopy
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 1),
        new THREE.MeshPhysicalMaterial({
          color: b.color || '#f0c46c',
          emissive: b.color || '#f0c46c',
          emissiveIntensity: 1.15,
          roughness: 0.14,
          metalness: 0.35,
          clearcoat: 1.0
        })
      );
      orb.position.set(p.x, p.y, p.z);
      orb.userData = { kind: 'branch', id: b.id, label: labelText, baseY: p.y };
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.025, 10, 32),
        bronzeMat
      );
      halo.rotation.x = Math.PI / 2;
      orb.add(halo);
      scene.add(orb);
      targets.push(orb);
      branchOrbs.set(b.id, orb);

      // Subtle glowing guide ray to pavilion center
      const rayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, Math.max(1.2, p.y - 0.8), 0),
        new THREE.Vector3(p.x * 0.65, p.y - 0.1, p.z * 0.65),
        new THREE.Vector3(p.x, p.y, p.z)
      ]);
      branchSpokesGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(rayCurve, 12, 0.03, 6, false),
          new THREE.MeshBasicMaterial({ color: b.color || '#f0c46c', transparent: true, opacity: 0.36 })
        )
      );

      // 360° Ring of Museum-Grade Marble, Oak & Bronze TwinSpace Cover Pavilions
      const angle = (i / total) * Math.PI * 2 + 0.36;
      const radius = 11.4;
      const px = Math.sin(angle) * radius;
      const pz = Math.cos(angle) * radius;

      const pav = new THREE.Group();
      pav.position.set(px, 0.02, pz);
      pav.lookAt(0, 0.02, 0);

      // Honed marble plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.24, 0.92), marbleMat);
      plinth.position.y = 0.12;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      pav.add(plinth);

      // Oak pergola posts & header beam
      for (const sx of [-1.8, 1.8]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 0.2), oakFrameMat);
        post.position.set(sx, 1.92, 0);
        post.castShadow = true;
        post.receiveShadow = true;
        pav.add(post);
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.28), bronzeMat);
        shoe.position.set(sx, 0.32, 0);
        pav.add(shoe);
      }
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.32), oakFrameMat);
      topBeam.position.set(0, 3.74, 0);
      topBeam.castShadow = true;
      pav.add(topBeam);

      // Satin-bronze metallic picture frame
      const frameBox = new THREE.Mesh(new THREE.BoxGeometry(3.44, 1.9, 0.15), bronzeMat);
      frameBox.position.set(0, 2.08, 0);
      frameBox.castShadow = true;
      pav.add(frameBox);

      // Crisp double-sided unmirrored authentic TwinSpace cover
      const coverTex = texLoader.load(b.coverImage || '/media/covers/cover-oct.jpg');
      coverTex.colorSpace = THREE.SRGBColorSpace;
      coverTex.anisotropy = maxAniso;
      const coverMat = new THREE.MeshBasicMaterial({ map: coverTex, side: THREE.FrontSide });
      const frontImg = new THREE.Mesh(new THREE.PlaneGeometry(3.24, 1.68), coverMat);
      frontImg.position.set(0, 2.08, 0.082);
      frontImg.userData = { kind: 'branch', id: b.id, label: labelText };
      pav.add(frontImg);
      targets.push(frontImg);

      const backImg = new THREE.Mesh(new THREE.PlaneGeometry(3.24, 1.68), coverMat);
      backImg.position.set(0, 2.08, -0.082);
      backImg.rotation.y = Math.PI;
      backImg.userData = { kind: 'branch', id: b.id, label: labelText };
      pav.add(backImg);
      targets.push(backImg);

      // Readable double-sided title plaques
      const plaqueTex = createPlaqueTexture(labelText, b.color);
      const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.FrontSide });
      const pFront = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 0.6), plaqueMat);
      pFront.position.set(0, 3.32, 0.11);
      pav.add(pFront);
      const pBack = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 0.6), plaqueMat);
      pBack.position.set(0, 3.32, -0.11);
      pBack.rotation.y = Math.PI;
      pav.add(pBack);

      // Accent light strip
      const glowStrip = new THREE.Mesh(
        new THREE.BoxGeometry(3.24, 0.055, 0.2),
        new THREE.MeshStandardMaterial({
          color: b.color || '#f0cf7b',
          emissive: b.color || '#f0cf7b',
          emissiveIntensity: 1.35
        })
      );
      glowStrip.position.set(0, 1.07, 0);
      pav.add(glowStrip);

      // Antique brass lantern on marble pedestal if already loaded
      placePavilionLantern(pav);

      pavilionGroup.add(pav);
    });
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
  }

  function buildFruitNode(f, i, done) {
    const g = new THREE.Group();
    const p = f.position || { x: 0, y: 5, z: 2 };
    g.position.set(p.x, p.y, p.z);
    g.userData = { baseY: p.y, phase: i * 1.13 };

    const proto = fruitProtos[i % 3];
    if (proto) {
      const model = proto.clone(true);
      model.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mat = obj.material.clone();
          mat.emissive = new THREE.Color(done ? '#ffd966' : '#5e3c0e');
          mat.emissiveIntensity = done ? 1.15 : 0.22;
          mat.roughness = Math.min(mat.roughness ?? 0.45, 0.55);
          obj.material = mat;
          obj.castShadow = false;
        }
      });
      g.add(model);
    } else {
      const bud = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 14),
        new THREE.MeshStandardMaterial({
          color: done ? '#fff2b2' : f.color || '#e87a4a',
          emissive: done ? '#ffd966' : f.color || '#e87a4a',
          emissiveIntensity: done ? 1.2 : 0.5,
          roughness: 0.22,
          metalness: 0.35
        })
      );
      g.add(bud);
    }

    const ringMat = new THREE.MeshStandardMaterial({
      color: done ? '#fff0a6' : '#f5cb6e',
      emissive: done ? '#ffe073' : '#e0a938',
      emissiveIntensity: done ? 1.85 : 1.05,
      metalness: 0.7,
      roughness: 0.2
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, done ? 0.032 : 0.02, 10, 32), ringMat);
    g.add(ring);

    if (done) {
      const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), ringMat);
      crownStar.position.y = 0.45;
      g.add(crownStar);
    }

    // Generous invisible clickable hit sphere
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.userData = {
      kind: 'fruit',
      id: f.id,
      label: `${pickText(f.title, latestLang)} (+${f.points})`,
      baseY: p.y
    };
    g.add(hit);
    targets.push(hit);

    return g;
  }

  function setFruits(fruits, harvestedIds, lang) {
    latestFruits = fruits || [];
    harvestedSet = new Set(harvestedIds || []);
    latestLang = lang || latestLang;

    fruitMeshes.forEach((m) => {
      fruitGroup.remove(m);
      m.traverse((obj) => {
        const idx = targets.indexOf(obj);
        if (idx >= 0) targets.splice(idx, 1);
      });
    });
    fruitMeshes.clear();

    latestFruits.forEach((f, i) => {
      const done = harvestedSet.has(f.id);
      const node = buildFruitNode(f, i, done);
      fruitGroup.add(node);
      fruitMeshes.set(f.id, node);
    });
  }

  function setResponses(responses) {
    while (leavesGroup.children.length) {
      const ch = leavesGroup.children.pop();
      const idx = targets.indexOf(ch);
      if (idx >= 0) targets.splice(idx, 1);
    }
    (responses || []).forEach((r) => {
      const p = r.position || { x: 0, y: 5.5, z: 2 };
      const col = PILLAR_COLORS[r.pillar] || '#ffe082';
      const leaf = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.35,
          roughness: 0.2
        })
      );
      leaf.scale.set(0.75, 1.38, 0.35);
      leaf.position.set(p.x, p.y, p.z);
      leaf.userData = { kind: 'leaf', id: r.id, label: `${r.alias || 'Anonymous'} (${r.country})`, baseY: p.y };
      leavesGroup.add(leaf);
      targets.push(leaf);
    });
  }

  function triggerFruitBurst(fruitId) {
    const node = fruitMeshes.get(fruitId);
    if (!node) return;
    const origin = node.position.clone();
    const count = 30;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;
      velocities.push(
        new THREE.Vector3((Math.random() - 0.5) * 4.4, Math.random() * 3.8 + 0.9, (Math.random() - 0.5) * 4.4)
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: createSoftBokehTexture(),
        color: '#ffe57f',
        size: 0.34,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    particlesGroup.add(pts);
    activeBursts.push({ pts, velocities, age: 0 });
  }

  // Extract single named child variant cleanly from multi-variant Poly Haven glTF scenes
  function pickVariants(gltfScene, prefix, targetSize, castShadow = false) {
    const out = [];
    gltfScene.children.forEach((ch) => {
      if (!prefix || ch.name.startsWith(prefix)) {
        out.push(normalizeModel(ch.clone(true), targetSize, true, castShadow));
      }
    });
    if (!out.length) out.push(normalizeModel(gltfScene.clone(true), targetSize, true, castShadow));
    return out;
  }

  // Parallel Hyper-Realistic Asset Loading (non-blocking & fault-tolerant)
  const loadTasks = [
    // 1. Hero Sculpted Tree of Life + Reflecting Pool GLB
    gltfLoader.loadAsync('/media/models/tree-of-life.glb').then((gltf) => {
      if (disposed) return;
      const root = gltf.scene;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = obj.name !== 'PLAZA_Reflection' && obj.name !== 'PLAZA_Tree_Soil';
        obj.receiveShadow = true;
        if (obj.name === 'PLAZA_Reflection' || obj.parent?.name === 'PLAZA_Reflection') {
          obj.position.y += 0.135;
          obj.material = new THREE.MeshStandardMaterial({
            color: '#2e8da6',
            emissive: '#144c5e',
            emissiveIntensity: 0.42,
            roughness: 0.12,
            metalness: isSoftwareGpu ? 0.1 : 0.38,
            normalMap: rippleNormalTex,
            normalScale: new THREE.Vector2(0.22, 0.22),
            side: THREE.DoubleSide
          });
          return;
        }
        if (obj.name === 'PLAZA_Pool_Edge' || obj.parent?.name === 'PLAZA_Pool_Edge') {
          obj.position.y += 0.13;
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          if (/oak bark/i.test(m.name || '')) {
            m.map = oakBarkPbr.map;
            m.normalMap = oakBarkPbr.normalMap;
            m.normalScale = new THREE.Vector2(1.1, 1.1);
            m.roughnessMap = oakBarkPbr.roughnessMap;
            m.roughness = 0.92;
            m.needsUpdate = true;
          } else if (/travertine/i.test(m.name || '')) {
            m.map = marblePbr.map;
            m.normalMap = marblePbr.normalMap;
            m.normalScale = new THREE.Vector2(0.4, 0.4);
            m.roughness = 0.45;
            m.needsUpdate = true;
          }
          if (m.map) m.map.anisotropy = maxAniso;
        });
      });
      scene.remove(tempTreeGroup);
      scene.add(root);
    }),

    // 3. Surrounding 3D Botanical Garden Trees GLB (prune trees obstructing guided-route views)
    gltfLoader.loadAsync('/media/models/courtyard-trees.glb').then((gltf) => {
      if (disposed) return;
      const blockedCenters = getObstructingCourtyardTreeCenters(STATIONS);
      if (blockedCenters.length) {
        const pruneGeometryNearCenters = (geo, centers, radius = 5.6) => {
          const pos = geo?.attributes?.position;
          if (!pos || !centers.length) return;
          const isBlocked = (x, z) => {
            for (let c = 0; c < centers.length; c++) {
              if (Math.hypot(x - centers[c].x, z - centers[c].z) < radius) return true;
            }
            return false;
          };
          if (geo.index) {
            const idx = geo.index.array;
            const kept = [];
            for (let i = 0; i + 2 < idx.length; i += 3) {
              const a = idx[i];
              const b = idx[i + 1];
              const c = idx[i + 2];
              const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
              const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
              if (!isBlocked(cx, cz)) kept.push(a, b, c);
            }
            if (kept.length !== idx.length) {
              geo.setIndex(kept);
              geo.computeBoundingBox();
              geo.computeBoundingSphere();
            }
          } else {
            const count = pos.count;
            const keepVerts = [];
            for (let i = 0; i + 2 < count; i += 3) {
              const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
              const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
              if (!isBlocked(cx, cz)) keepVerts.push(i, i + 1, i + 2);
            }
            if (keepVerts.length !== count) {
              Object.keys(geo.attributes).forEach((name) => {
                const attr = geo.attributes[name];
                const itemSize = attr.itemSize;
                const TypedArray = attr.array.constructor;
                const next = new TypedArray(keepVerts.length * itemSize);
                for (let k = 0; k < keepVerts.length; k++) {
                  const srcBase = keepVerts[k] * itemSize;
                  const dstBase = k * itemSize;
                  for (let j = 0; j < itemSize; j++) {
                    next[dstBase + j] = attr.array[srcBase + j];
                  }
                }
                geo.setAttribute(name, new THREE.BufferAttribute(next, itemSize, attr.normalized));
              });
              geo.computeBoundingBox();
              geo.computeBoundingSphere();
            }
          }
        };
        gltf.scene.traverse((o) => {
          if (o.isMesh && o.geometry) pruneGeometryNearCenters(o.geometry, blockedCenters, 5.6);
        });
      }
      enableShadowsAndAniso(gltf.scene, false, true);
      scene.add(gltf.scene);
    }),

    // 4. Porcelain & Champagne-Gold PEACEVERSE Dove Monument
    gltfLoader.loadAsync('/media/models/dove-monument.glb').then((gltf) => {
      if (disposed) return;
      const mon = normalizeModel(gltf.scene, 3.2, true);
      mon.position.set(-4.6, 0.14, 6.1);
      mon.lookAt(0, 1.2, 13.5);
      const monHit = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 10, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      monHit.position.set(0, 1.5, 0);
      monHit.userData = { kind: 'dove', label: 'Peace Dove Monument · Audio Clue' };
      mon.add(monHit);
      targets.push(monHit);
      scene.add(mon);
    }),

    // 5. Real Animated Flying Companion Peace Dove (Stork.glb morph-target flight!)
    gltfLoader.loadAsync('/media/models/flying-dove.glb').then((gltf) => {
      if (disposed) return;
      const rawBird = gltf.scene;
      // Scale relative to raw wingspan (~196.8 units) -> 1.48m majestic wingspan
      const box = new THREE.Box3().setFromObject(rawBird);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 1);
      const sc = 1.48 / maxDim;
      rawBird.scale.setScalar(sc);
      const pearlMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.38,
        metalness: 0.0,
        emissive: '#fff6de',
        emissiveIntensity: 1.05,
        side: THREE.DoubleSide,
        vertexColors: false
      });
      rawBird.traverse((o) => {
        if (o.isMesh) {
          if (o.geometry) {
            o.geometry.deleteAttribute('color');
            if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
          }
          o.material = pearlMat;
          o.castShadow = false;
        }
      });
      doveGroup.remove(tempDoveGroup);
      doveGroup.add(rawBird);
      addGlowSprite(doveGroup, 0, 0.05, 0, '#fff6de', 1.65, 0.48);
      if (gltf.animations && gltf.animations.length) {
        doveMixer = new THREE.AnimationMixer(rawBird);
        const action = doveMixer.clipAction(gltf.animations[0]);
        action.timeScale = 0.92;
        action.play();
      }
    }),

    // 6. Photogrammetry Peace Fruits (Pomegranate, Apple, single Asian Pear)
    Promise.allSettled([
      gltfLoader.loadAsync('/media/models/fruit-pomegranate/food_pomegranate_01_1k.gltf'),
      gltfLoader.loadAsync('/media/models/fruit-apple/food_apple_01_1k.gltf'),
      gltfLoader.loadAsync('/media/models/fruit-pear/food_pears_asian_01_1k.gltf')
    ]).then((res) => {
      if (disposed) return;
      if (res[0].status === 'fulfilled') fruitProtos[0] = normalizeModel(res[0].value.scene, 0.54, false, false);
      if (res[1].status === 'fulfilled') fruitProtos[1] = normalizeModel(res[1].value.scene, 0.50, false, false);
      if (res[2].status === 'fulfilled') {
        const pears = pickVariants(res[2].value.scene, 'food_pears_asian_01_a', 0.54, false);
        fruitProtos[2] = pears[0];
      }
      if (latestFruits.length) setFruits(latestFruits, Array.from(harvestedSet), latestLang);
    }),

    // 7. Ferns encircling reflecting pool & pavilion edges (clear of guided-route sightlines)
    gltfLoader.loadAsync('/media/models/fern/fern_02_1k.gltf').then((gltf) => {
      if (disposed) return;
      const variants = [
        ...pickVariants(gltf.scene, 'fern_02_a', 0.65, false),
        ...pickVariants(gltf.scene, 'fern_02_d', 0.65, false)
      ];
      for (let i = 0; i < 12; i++) {
        const isInner = i < 8;
        const a = (i / (isInner ? 8 : 4)) * Math.PI * 2 + (isInner ? 0.25 : 0.62);
        const r = isInner ? 3.85 + (i % 2) * 0.25 : 13.8 + (i % 2) * 0.4;
        const fx = Math.cos(a) * r;
        const fz = Math.sin(a) * r;
        if (!isClearOfGuidedRoute(fx, fz, STATIONS, { spotRadius: 2.8, rayRadius: 2.5 })) continue;
        const fern = variants[i % variants.length].clone(true);
        fern.position.set(fx, isInner ? 0.14 : 0.02, fz);
        fern.rotation.y = a + Math.PI * 0.4;
        fern.scale.multiplyScalar(0.88 + (i % 3) * 0.16);
        propsGroup.add(fern);
      }
    }),

    // 8. Lush Botanical Shrubs framing outer pavilion promenade (clear of guided-route sightlines)
    gltfLoader.loadAsync('/media/models/shrub/shrub_03_1k.gltf').then((gltf) => {
      if (disposed) return;
      const variants = [
        ...pickVariants(gltf.scene, 'shrub_03_c', 1.15, false),
        ...pickVariants(gltf.scene, 'shrub_03_d', 1.15, false)
      ];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.22;
        const r = 15.1 + (i % 2) * 0.45;
        const sx = Math.cos(a) * r;
        const sz = Math.sin(a) * r;
        if (!isClearOfGuidedRoute(sx, sz, STATIONS, { spotRadius: 3.6, rayRadius: 3.4 })) continue;
        const sh = variants[i % variants.length].clone(true);
        sh.position.set(sx, 0.0, sz);
        sh.rotation.y = a * 2.1;
        propsGroup.add(sh);
      }
    }),

    // 9. Mossy Garden Rocks around reflecting pool & promenade borders
    gltfLoader.loadAsync('/media/models/moss-rocks/rock_moss_set_01_1k.gltf').then((gltf) => {
      if (disposed) return;
      const variants = pickVariants(gltf.scene, 'rock_moss_set_01_rock03', 1.15, false);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.52;
        const r = i % 2 === 0 ? 4.35 : 14.2;
        const rk = variants[0].clone(true);
        rk.position.set(Math.cos(a) * r, i % 2 === 0 ? 0.12 : 0.0, Math.sin(a) * r);
        rk.rotation.y = a * 1.7;
        rk.scale.multiplyScalar(0.85 + (i % 2) * 0.2);
        propsGroup.add(rk);
      }
    }),

    // 10. 4 Painted Wooden Sanctuary Benches facing the Tree of Life
    gltfLoader.loadAsync('/media/models/bench/painted_wooden_bench_1k.gltf').then((gltf) => {
      if (disposed) return;
      const benchProto = normalizeModel(gltf.scene, 1.95, true);
      [0.85, 2.32, 3.95, 5.42].forEach((a) => {
        const b = benchProto.clone(true);
        b.position.set(Math.cos(a) * 6.85, 0.14, Math.sin(a) * 6.85);
        b.lookAt(0, 0.14, 0);
        propsGroup.add(b);
      });
    }),

    // 11. 6 Heritage Wrought-Iron Street Lamps flanking the Gate & Promenade
    gltfLoader.loadAsync('/media/models/street-lamp/street_lamp_01_1k.gltf').then((gltf) => {
      if (disposed) return;
      gltf.scene.traverse((o) => {
        if (o.isMesh && o.material && /bulb/i.test(o.material.name || '')) {
          o.material = o.material.clone();
          o.material.emissive = new THREE.Color('#ffd37a');
          o.material.emissiveIntensity = 2.6;
        }
      });
      const lampProto = normalizeModel(gltf.scene, 4.3, true);
      const heroLampPositions = [
        [-3.45, 0.02, -12.9],
        [3.45, 0.02, -12.9]
      ];
      heroLampPositions.forEach(([x, y, z]) => {
        const lp = lampProto.clone(true);
        lp.position.set(x, y, z);
        lp.lookAt(0, y, 0);
        propsGroup.add(lp);
        addGlowSprite(propsGroup, x, y + 3.62, z, '#ffcf70', 1.55, 0.74);
      });
      const bollardPositions = [
        [-13.8, 0.02, 0.0],
        [13.8, 0.02, 0.0],
        [-9.6, 0.02, 10.4],
        [9.6, 0.02, 10.4]
      ];
      bollardPositions.forEach(([x, y, z]) => {
        const b = new THREE.Group();
        b.position.set(x, y, z);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.34, 10), marbleMat);
        base.position.y = 0.17;
        b.add(base);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 10), bronzeMat);
        post.position.y = 1.48;
        b.add(post);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), sconceGlassMat);
        globe.position.y = 2.75;
        b.add(globe);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 10), bronzeMat);
        cap.position.y = 2.98;
        b.add(cap);
        addGlowSprite(b, 0, 2.75, 0, '#ffcf70', 1.25, 0.68);
        propsGroup.add(b);
      });
    }),

    // 12. Antique Brass Diya Lanterns placed beside every pavilion
    gltfLoader.loadAsync('/media/models/brass-lantern/brass_diya_lantern_1k.gltf').then((gltf) => {
      if (disposed) return;
      gltf.scene.traverse((o) => {
        if (o.isMesh && o.material && /flame/i.test(o.material.name || '')) {
          o.material = o.material.clone();
          o.material.emissive = new THREE.Color('#ffaa28');
          o.material.emissiveIntensity = 2.6;
        }
      });
      const bodyNode = gltf.scene.getObjectByName('brass_diya_lantern') || gltf.scene;
      const warmBrassMat = new THREE.MeshStandardMaterial({
        color: '#e6c06a',
        emissive: '#8a5d18',
        emissiveIntensity: isSoftwareGpu ? 0.65 : 0.28,
        roughness: 0.34,
        metalness: isSoftwareGpu ? 0.22 : 0.62
      });
      const warmLanternGlassMat = new THREE.MeshStandardMaterial({
        color: '#ffebb0',
        emissive: '#ffaa2e',
        emissiveIntensity: isSoftwareGpu ? 1.55 : 1.35,
        roughness: 0.16,
        metalness: 0.05,
        transparent: true,
        opacity: 0.78
      });
      const warmFlameMat = new THREE.MeshBasicMaterial({ color: '#fff3b8' });

      bodyNode.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const swapMat = (m) => {
          const nm = m?.name || '';
          if (/flame/i.test(nm)) return warmFlameMat;
          if (/glass/i.test(nm)) return warmLanternGlassMat;
          return warmBrassMat;
        };
        o.material = Array.isArray(o.material) ? o.material.map(swapMat) : swapMat(o.material);
      });
      const heroLantern = normalizeModel(bodyNode.clone(true), 0.56, true, false);
      [[-2.2, 0.14, 7.8], [2.2, 0.14, 7.8]].forEach(([x, y, z]) => {
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.92, 12), marbleMat);
        ped.position.set(x, y + 0.46, z);
        ped.receiveShadow = true;
        propsGroup.add(ped);
        const lan = heroLantern.clone(true);
        lan.position.set(x, y + 0.92, z);
        propsGroup.add(lan);
        addGlowSprite(propsGroup, x, y + 1.22, z, '#ffbe55', 0.85, 0.72);
      });
    })
  ];

  Promise.allSettled(loadTasks).then(() => {
    if (!disposed) {
      if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      callbacks.onAssetsReady?.();
    }
  });

  // Camera & Movement
  let mode = 'orbit';
  let flyAnim = null;
  let tourAngle = 0;
  const keys = {};

  function flyTo(pos, target, minDur = 0.7) {
    if (mode === 'tour') mode = 'orbit';
    controls.enabled = true;
    const endPos = new THREE.Vector3(...pos);
    const dist = camera.position.distanceTo(endPos);
    const ctrl = computeFlyArcControlPoint(
      [camera.position.x, camera.position.y, camera.position.z],
      pos,
      4.6
    );
    flyAnim = {
      startPos: camera.position.clone(),
      midPos: ctrl ? new THREE.Vector3(...ctrl) : null,
      endPos,
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      t: 0,
      dur: Math.min(4.2, Math.max(minDur, dist / 8.5))
    };
  }

  // Click-to-walk: glide at eye height to a clicked ground point, looking in travel direction
  function walkTo(x, z) {
    let px = x;
    let pz = z;
    const r = Math.hypot(px, pz);
    if (r < 3.9) {
      const k = 3.9 / Math.max(r, 0.001);
      px *= k;
      pz *= k;
    }
    if (r > 56) {
      px *= 56 / r;
      pz *= 56 / r;
    }
    const dir = new THREE.Vector3(px - camera.position.x, 0, pz - camera.position.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
    dir.normalize();
    const gy = groundHeight(px, pz);
    world.showMoveMarker(x, z);
    flyTo([px, gy + 2.05, pz], [px + dir.x * 3.2, gy + 1.75, pz + dir.z * 3.2], 0.55);
  }

  function goToStation(st) {
    if (!st) return;
    const [sx, sz] = st.at;
    const look = st.look || [0, 3, 0];
    const dir = new THREE.Vector3(look[0] - sx, 0, look[2] - sz);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
    dir.normalize();
    const back = st.back ?? 2.2;
    const gy = groundHeight(sx, sz);
    flyTo([sx - dir.x * back, gy + (st.eye ?? 2.3), sz - dir.z * back], look, 0.8);
  }

  function projectToScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const rect = renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + ((v.x + 1) / 2) * rect.width,
      y: rect.top + ((1 - v.y) / 2) * rect.height,
      visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1
    };
  }

  function teleportTo(dest, branches = []) {
    if (dest === 'center-tree') {
      flyTo([0.6, 4.7, 15.6], [0, 4.1, 0]);
    } else if (dest === 'etwinning-gate') {
      flyTo([0, 3.1, -7.8], [0, 2.9, -14.2]);
    } else if (dest === 'ebulletins') {
      flyTo([-3.2, 2.4, -1.1], [-6.4, 1.9, -2.5]);
    } else if (dest === 'teams') {
      flyTo([-2.6, 2.4, 2.2], [-5.5, 1.9, 4.4]);
    } else if (dest === 'studio') {
      flyTo([2.6, 2.4, 2.2], [5.5, 1.9, 4.4]);
    } else if (dest === 'card') {
      flyTo([3.2, 2.4, -1.1], [6.4, 1.9, -2.5]);
    } else {
      const b = branches.find((x) => x.id === dest);
      if (b && b.position) {
        const { x, y, z } = b.position;
        const dir = new THREE.Vector3(x, 0, z).normalize();
        flyTo([x + dir.x * 5.2, y + 1.0, z + dir.z * 5.2], [x, y, z]);
      }
    }
  }

  function setMode(next) {
    mode = next;
    flyAnim = null;
    controls.enabled = next !== 'tour';
    if (next === 'walk') {
      flyTo([0.2, 2.0, 14.0], [0, 3.2, 0]);
      mode = 'walk';
    }
  }

  function setMoveKey(k, active) {
    keys[k] = active;
  }

  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  function applyMoveTurn(fwd, turn) {
    if (!fwd && !turn) return;
    flyAnim = null;
    if (mode === 'tour') {
      mode = 'orbit';
      controls.enabled = true;
    }
    if (turn) {
      const offset = controls.target.clone().sub(camera.position);
      if (offset.lengthSq() < 0.01) offset.set(0, 0, -5);
      offset.applyAxisAngle(UP_AXIS, turn);
      controls.target.copy(camera.position).add(offset);
    }
    if (fwd) {
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      dir.y = 0;
      if (dir.lengthSq() > 1e-6) {
        dir.normalize();
        const step = dir.multiplyScalar(fwd);
        const nextX = camera.position.x + step.x;
        const nextZ = camera.position.z + step.z;
        if (Math.hypot(nextX, nextZ) < 54) {
          camera.position.x = nextX;
          camera.position.z = nextZ;
          controls.target.x += step.x;
          controls.target.z += step.z;
          const minY = groundHeight(nextX, nextZ) + 1.4;
          if (camera.position.y < minY) {
            const dy = minY - camera.position.y;
            camera.position.y += dy;
            controls.target.y += dy;
          }
        }
      }
    }
    controls.update();
  }
  function nudgeMove(dir) {
    if (dir === 'forward') applyMoveTurn(1.8, 0);
    else if (dir === 'back') applyMoveTurn(-1.8, 0);
    else if (dir === 'left') applyMoveTurn(0, 0.28);
    else if (dir === 'right') applyMoveTurn(0, -0.28);
  }

  // Pointer Raycasting
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (hit) {
      renderer.domElement.style.cursor = 'pointer';
      callbacks.onHover?.(hit.object.userData.label || '', e.clientX, e.clientY);
    } else {
      renderer.domElement.style.cursor = 'grab';
      callbacks.onHover?.('', 0, 0);
    }
  });

  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundHitPoint = new THREE.Vector3();
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (hit) {
      const ud = hit.object.userData;
      if (ud.kind === 'seed') {
        const wp = new THREE.Vector3();
        hit.object.getWorldPosition(wp);
        walkTo(wp.x, wp.z);
      } else if (ud.kind === 'museum' || ud.kind === 'lounge') {
        const r = Math.hypot(hit.point.x, hit.point.z) || 1;
        const k = (ud.kind === 'museum' ? 38 : 48) / r;
        walkTo(hit.point.x * k, hit.point.z * k);
      }
      callbacks.onSelect?.(ud);
      return;
    }
    // Click on the ground = walk there (no keyboard needed)
    if (raycaster.ray.intersectPlane(groundPlane, groundHitPoint)) {
      if (groundHitPoint.distanceTo(camera.position) < 70) {
        walkTo(groundHitPoint.x, groundHitPoint.z);
        callbacks.onWalk?.(groundHitPoint.x, groundHitPoint.z);
      }
    }
  });

  const onKeyDown = (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.forward = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.back = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
  };
  const onKeyUp = (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.forward = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.back = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const onResize = () => {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();
  const desiredDovePos = new THREE.Vector3();
  let frameTimer = null;
  let lastFrameTime = performance.now();

  // Deterministic frame stepping for recording the portal video (?capture=1 only).
  const captureMode = new URLSearchParams(window.location.search).get('capture') === '1';
  let captureDt = 1 / 30;
  let captureT = 0;
  if (captureMode) {
    window.__pvStep = (stepDt = 1 / 30) => {
      captureDt = stepDt;
      captureT += stepDt;
      animate();
    };
    window.__pvFlyTo = (pos, target, minDur = 1.4) => { flyTo(pos, target, minDur); };
    window.__pvSetCamera = (pos, target) => {
      flyAnim = null;
      mode = 'orbit';
      camera.position.set(...pos);
      controls.target.set(...target);
      camera.lookAt(...target);
      controls.update();
    };
  }

  function scheduleNext() {
    if (disposed || captureMode) return;
    const now = performance.now();
    const gap = now - lastFrameTime;
    lastFrameTime = now;
    if (isSoftwareGpu) {
      frameTimer = setTimeout(() => {
        frameTimer = null;
        if (!disposed) requestAnimationFrame(animate);
      }, 240);
    } else if (gap > 140) {
      frameTimer = setTimeout(() => {
        frameTimer = null;
        if (!disposed) requestAnimationFrame(animate);
      }, 80);
    } else {
      requestAnimationFrame(animate);
    }
  }

  function animate() {
    if (disposed) return;
    const dt = captureMode ? captureDt : Math.min(clock.getDelta(), isSoftwareGpu ? 0.3 : 0.05);
    const t = captureMode ? captureT : clock.getElapsedTime();

    // Gentle living water ripple scroll
    rippleNormalTex.offset.x = t * 0.025;
    rippleNormalTex.offset.y = Math.sin(t * 0.35) * 0.04 + t * 0.015;

    centerPortalRing.scale.setScalar(1 + Math.sin(t * 2.0) * 0.018);
    gateStars.rotation.z = t * 0.38;
    gateInnerRing.rotation.z = -t * 0.22;
    fireflies.rotation.y = t * 0.028;
    beamGroup.rotation.y = Math.sin(t * 0.14) * 0.12;

    flickeringFlames.forEach((fl, i) => {
      const s = 0.88 + Math.sin(t * 9.5 + i * 1.9) * 0.16;
      fl.scale.setScalar(s);
    });

    branchOrbs.forEach((orb, idx) => {
      orb.position.y = orb.userData.baseY + Math.sin(t * 1.9 + idx.length) * 0.09;
      orb.rotation.y = t * 0.8;
    });

    fruitMeshes.forEach((fm) => {
      fm.position.y = fm.userData.baseY + Math.sin(t * 2.3 + fm.userData.phase) * 0.085;
      fm.rotation.y = t * 0.72 + fm.userData.phase;
    });

    leavesGroup.children.forEach((lf, i) => {
      lf.rotation.y = t * 0.9 + i;
      lf.position.y = lf.userData.baseY + Math.sin(t * 1.6 + i) * 0.07;
    });

    // Accompanying Animated 3D Peace Dove
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
    desiredDovePos
      .copy(camera.position)
      .addScaledVector(fwd, 5.4)
      .addScaledVector(right, 2.25 + Math.sin(t * 0.85) * 0.5)
      .add(new THREE.Vector3(0, 1.15 + Math.sin(t * 2.2) * 0.24, 0));
    doveGroup.position.lerp(desiredDovePos, Math.min(1, dt * 2.6));
    doveGroup.lookAt(camera.position.x + Math.sin(t * 0.7) * 0.8, camera.position.y + 0.65, camera.position.z);

    if (doveMixer) {
      doveMixer.update(dt);
    } else {
      const flap = Math.sin(t * 7.8) * 0.52;
      tempLW.rotation.z = Math.PI / 2 + flap;
      tempRW.rotation.z = -Math.PI / 2 - flap;
    }

    // Harvest Sparkle Bursts
    for (let i = activeBursts.length - 1; i >= 0; i--) {
      const b = activeBursts[i];
      b.age += dt;
      const arr = b.pts.geometry.attributes.position.array;
      for (let p = 0; p < b.velocities.length; p++) {
        arr[p * 3] += b.velocities[p].x * dt;
        arr[p * 3 + 1] += b.velocities[p].y * dt;
        arr[p * 3 + 2] += b.velocities[p].z * dt;
        b.velocities[p].y -= 4.2 * dt;
      }
      b.pts.geometry.attributes.position.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.age / 1.25);
      if (b.age > 1.3) {
        particlesGroup.remove(b.pts);
        b.pts.geometry.dispose();
        b.pts.material.dispose();
        activeBursts.splice(i, 1);
      }
    }

    if (xrActive) {
      // In VR the headset drives the camera; only animate the world
      world.update(t, dt, renderer.xr.getCamera());
      ecoCity.update(t, dt, doveGroup.position);
      renderer.render(scene, camera);
      return;
    }

    const mvFwd = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
    const mvTurn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    if (mvFwd || mvTurn) {
      applyMoveTurn(mvFwd * dt * 7.5, mvTurn * dt * 1.55);
    } else if (flyAnim) {
      flyAnim.t = Math.min(1, flyAnim.t + dt / (flyAnim.dur || 0.7));
      const ease = flyAnim.t < 0.5 ? 4 * flyAnim.t ** 3 : 1 - Math.pow(-2 * flyAnim.t + 2, 3) / 2;
      if (flyAnim.midPos) {
        const inv = 1 - ease;
        camera.position.set(
          inv * inv * flyAnim.startPos.x + 2 * inv * ease * flyAnim.midPos.x + ease * ease * flyAnim.endPos.x,
          inv * inv * flyAnim.startPos.y + 2 * inv * ease * flyAnim.midPos.y + ease * ease * flyAnim.endPos.y,
          inv * inv * flyAnim.startPos.z + 2 * inv * ease * flyAnim.midPos.z + ease * ease * flyAnim.endPos.z
        );
      } else {
        camera.position.lerpVectors(flyAnim.startPos, flyAnim.endPos, ease);
      }
      controls.target.lerpVectors(flyAnim.startTarget, flyAnim.endTarget, ease);
      if (flyAnim.t >= 1) {
        flyAnim = null;
        callbacks.onArrive?.();
      }
    } else if (mode === 'tour') {
      tourAngle += dt * 0.12;
      const tr = 19 + Math.sin(tourAngle * 2) * 4;
      camera.position.set(Math.sin(tourAngle) * tr, 5.2 + Math.sin(tourAngle * 1.5) * 1.1, Math.cos(tourAngle) * tr);
      camera.lookAt(0, 3.1, 0);
    }

    world.update(t, dt, camera);
    ecoCity.update(t, dt, doveGroup.position);
    controls.update();
    renderer.render(scene, camera);
    scheduleNext();
  }

  // ---------------- WebXR VR mode (headset / Cardboard-class browsers) ----------------
  let xrActive = false;
  let xrSession = null;
  const xrRig = new THREE.Group();
  const savedCam = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const xrRay = new THREE.Raycaster();
  const xrTmpMat = new THREE.Matrix4();
  const xrControllers = [];

  function isVRSupported() {
    if (!navigator.xr || !window.isSecureContext || isSoftwareGpu) return Promise.resolve(false);
    return navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
  }

  function onXRSelect(evt) {
    const ctrl = evt.target;
    xrTmpMat.identity().extractRotation(ctrl.matrixWorld);
    xrRay.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
    xrRay.ray.direction.set(0, 0, -1).applyMatrix4(xrTmpMat);
    const hit = xrRay.intersectObjects(targets, false)[0];
    if (hit) {
      callbacks.onSelect?.(hit.object.userData);
      return;
    }
    const p = new THREE.Vector3();
    if (xrRay.ray.intersectPlane(groundPlane, p) && Math.hypot(p.x, p.z) < 56) {
      xrRig.position.set(p.x, groundHeight(p.x, p.z), p.z);
      world.showMoveMarker(p.x, p.z);
    }
  }

  async function enterVR() {
    if (xrActive || !navigator.xr) return false;
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
      xrSession = session;
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType('local-floor');
      await renderer.xr.setSession(session);
      savedCam.pos.copy(camera.position);
      savedCam.target.copy(controls.target);
      xrRig.position.set(camera.position.x, groundHeight(camera.position.x, camera.position.z), camera.position.z);
      scene.add(xrRig);
      xrRig.add(camera);
      camera.position.set(0, 0, 0);
      controls.enabled = false;
      for (let i = 0; i < 2; i++) {
        const c = renderer.xr.getController(i);
        c.addEventListener('select', onXRSelect);
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -8)]),
          new THREE.LineBasicMaterial({ color: '#ffe08a' })
        );
        c.add(line);
        xrRig.add(c);
        xrControllers.push(c);
      }
      xrActive = true;
      if (frameTimer !== null) {
        clearTimeout(frameTimer);
        frameTimer = null;
      }
      renderer.setAnimationLoop(animate);
      session.addEventListener('end', () => {
        xrActive = false;
        renderer.setAnimationLoop(null);
        xrControllers.forEach((c) => {
          c.removeEventListener('select', onXRSelect);
          xrRig.remove(c);
        });
        xrControllers.length = 0;
        xrRig.remove(camera);
        scene.remove(xrRig);
        camera.position.copy(savedCam.pos);
        controls.target.copy(savedCam.target);
        controls.enabled = true;
        renderer.xr.enabled = false;
        xrSession = null;
        onResize();
        callbacks.onVRChange?.(false);
        scheduleNext();
      });
      callbacks.onVRChange?.(true);
      return true;
    } catch (err) {
      console.warn('VR session unavailable:', err?.message || err);
      return false;
    }
  }

  animate();

  return {
    isFallback: false,
    setBranches,
    setFruits,
    setResponses,
    triggerFruitBurst,
    teleportTo,
    setMode,
    setMoveKey,
    nudgeMove,
    walkTo,
    goToStation,
    projectToScreen,
    setRoute: (stations) => world.setRoute(stations),
    setStationProgress: (active, completed) => world.setStationProgress(active, completed),
    setGardenFlowers: (items) => world.setGardenFlowers(items),
    setBoard: (missions, ideas, lang) => world.setBoard(missions, ideas, lang),
    setCollectedSeeds: (ids) => world.setCollectedSeeds(ids),
    setProducts: (list) => world.setProducts(list),
    setPeers: (list) => world.setPeers(list),
    getCameraXZ: () => ({ x: camera.position.x, z: camera.position.z }),
    captureFrame: (maxW = 640) => {
      try {
        renderer.render(scene, camera);
        const src = renderer.domElement;
        const w = Math.min(maxW, src.width);
        const h = Math.round((src.height / src.width) * w);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(src, 0, 0, w, h);
        return c.toDataURL('image/jpeg', 0.82);
      } catch {
        return '';
      }
    },
    isVRSupported,
    enterVR,
    exitVR: () => xrSession?.end(),
    dispose: () => {
      disposed = true;
      if (frameTimer !== null) {
        clearTimeout(frameTimer);
        frameTimer = null;
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      world.dispose();
      ecoCity.dispose();
      goldenSkyTex.dispose();
      controls.dispose();
      renderer.dispose();
    }
  };
}

function createFallback25DScene(container, callbacks) {
  container.innerHTML = `
    <div class="fallback-scene">
      <img src="/media/covers/mystical-sky-360.jpg" alt="PEACEVERSE 360 Sky" class="fallback-bg" />
      <div class="fallback-overlay"></div>
      <div class="fallback-layer" id="fb-layer"></div>
    </div>
  `;
  const layer = container.querySelector('#fb-layer');
  let branchesData = [];
  let fruitsData = [];
  let harvestedSet = new Set();
  let langRef = 'en';

  function render() {
    if (!layer) return;
    const html = [];
    branchesData.forEach((b, i) => {
      const left = 18 + (i % 3) * 32;
      const top = 74 - Math.floor(i / 3) * 24;
      html.push(`<button class="fb-node fb-branch" style="left:${left}%;top:${top}%;border-color:${b.color};background-image:linear-gradient(rgba(6,22,30,.72),rgba(6,22,30,.88)),url('${b.coverImage || ''}');background-size:cover" data-kind="branch" data-id="${b.id}">🌿 ${pickText(b.title, langRef).split('·')[0]}</button>`);
    });
    fruitsData.forEach((f, i) => {
      const done = harvestedSet.has(f.id);
      const left = 14 + (i % 4) * 22;
      const top = 22 + Math.floor(i / 4) * 20;
      html.push(`<button class="fb-node fb-fruit ${done ? 'done' : ''}" style="left:${left}%;top:${top}%" data-kind="fruit" data-id="${f.id}">${done ? '⭐' : '🍎'} +${f.points}</button>`);
    });
    html.push(`<button class="fb-node fb-gate" style="left:82%;top:12%" data-kind="etwinning-gate" data-id="gate">🇪🇺 eTwinning</button>`);
    layer.innerHTML = html.join('');
    layer.querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => callbacks.onSelect?.({ kind: btn.dataset.kind, id: btn.dataset.id });
    });
  }

  return {
    isFallback: true,
    setBranches: (b, lang) => { branchesData = b; langRef = lang; render(); },
    setFruits: (f, h, lang) => { fruitsData = f; harvestedSet = new Set(h || []); langRef = lang; render(); },
    setResponses: () => {},
    triggerFruitBurst: () => {},
    teleportTo: (dest) => {
      if (dest === 'etwinning-gate') callbacks.onSelect?.({ kind: 'etwinning-gate' });
      else if (dest !== 'center-tree') callbacks.onSelect?.({ kind: 'branch', id: dest });
    },
    setMode: () => {},
    setMoveKey: () => {},
    nudgeMove: () => {},
    walkTo: () => {},
    goToStation: () => {},
    projectToScreen: () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2, visible: false }),
    setRoute: () => {},
    setStationProgress: () => {},
    setGardenFlowers: () => {},
    setBoard: () => {},
    setCollectedSeeds: () => {},
    setProducts: () => {},
    setPeers: () => {},
    getCameraXZ: () => ({ x: 0, z: 0 }),
    captureFrame: () => '',
    isVRSupported: () => Promise.resolve(false),
    enterVR: () => Promise.resolve(false),
    exitVR: () => {},
    dispose: () => {}
  };
}
