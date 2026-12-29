import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { pickText } from './i18n.js';

const PILLAR_COLORS = {
  peace_education: '#ffd36e',
  nature_peace: '#58e8a2',
  icebreaker: '#63d8ff',
  wish_leaf: '#ff9bb4'
};

export function createTreeScene(container, callbacks) {
  let disposed = false;
  let webglAvailable = true;
  let renderer;
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) webglAvailable = false;
  } catch {
    webglAvailable = false;
  }

  if (!webglAvailable) {
    return createFallback25DScene(container, callbacks);
  }

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return createFallback25DScene(container, callbacks);
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#06151f');
  scene.fog = new THREE.FogExp2('#071a26', 0.011);

  const camera = new THREE.PerspectiveCamera(
    58,
    (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
    0.1,
    220
  );
  camera.position.set(0.6, 4.8, 17.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.0;
  controls.maxDistance = 32;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 4.0, 0);
  controls.update();

  // Texture loader helper
  const texLoader = new THREE.TextureLoader();
  function loadTiled(url, rx, ry) {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  }

  // 360° Panoramic Environment Sky Sphere using mystical PEACEVERSE artwork
  const skyTex = texLoader.load('/media/covers/mystical-sky-360.jpg');
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(72, 48, 28),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, color: '#8ea8bd' })
  );
  scene.add(skyDome);

  // Subtle starfield layer inside dome
  const starPositions = new Float32Array(750 * 3);
  for (let i = 0; i < 750; i++) {
    const r = 42 + Math.random() * 24;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1) * 0.56;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 4;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff3d4', size: 0.24, transparent: true, opacity: 0.8 })));

  // Lighting
  scene.add(new THREE.HemisphereLight('#a6d8f0', '#233c30', 1.35));
  const keyLight = new THREE.DirectionalLight('#ffe6ae', 2.05);
  keyLight.position.set(12, 20, 14);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight('#6bc2f2', 0.9);
  rimLight.position.set(-14, 12, -12);
  scene.add(rimLight);
  const coreLight = new THREE.PointLight('#ffd87a', 5.8, 26, 1.4);
  coreLight.position.set(0, 4.9, 0.5);
  scene.add(coreLight);

  // Realistic tiled architectural materials from world.glb
  const travertineMap = loadTiled('/media/covers/tex-travertine.jpg', 6, 6);
  const pathStoneMap = loadTiled('/media/covers/tex-path-stone.jpg', 10, 10);
  const oakWoodMap = loadTiled('/media/covers/tex-oak-wood.jpg', 2, 2);
  const oakBarkMap = loadTiled('/media/covers/tex-oak-bark.jpg', 2, 6);

  // Outer 360° Promenade Ring & Central Travertine Plaza
  const outerGround = new THREE.Mesh(
    new THREE.CylinderGeometry(17.5, 19.5, 1.6, 56),
    new THREE.MeshStandardMaterial({ map: pathStoneMap, color: '#a8b8b2', roughness: 0.82, metalness: 0.08 })
  );
  outerGround.position.y = -0.84;
  scene.add(outerGround);

  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(7.6, 8.0, 0.22, 48),
    new THREE.MeshStandardMaterial({ map: travertineMap, color: '#d7cdb8', roughness: 0.65, metalness: 0.14 })
  );
  plaza.position.y = 0.04;
  scene.add(plaza);

  const promenadeRing = new THREE.Mesh(
    new THREE.RingGeometry(10.0, 13.8, 64),
    new THREE.MeshStandardMaterial({ map: pathStoneMap, color: '#b4c2bc', roughness: 0.78, side: THREE.DoubleSide })
  );
  promenadeRing.rotation.x = -Math.PI / 2;
  promenadeRing.position.y = 0.02;
  scene.add(promenadeRing);

  const goldBorderRing = new THREE.Mesh(
    new THREE.TorusGeometry(7.75, 0.09, 12, 72),
    new THREE.MeshBasicMaterial({ color: '#e8c46e', transparent: true, opacity: 0.72 })
  );
  goldBorderRing.rotation.x = Math.PI / 2;
  goldBorderRing.position.y = 0.16;
  scene.add(goldBorderRing);

  // Luminous Central Tree Portal Gate ring at Tree roots
  const centerPortalRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.1, 16, 64),
    new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.88 })
  );
  centerPortalRing.rotation.x = Math.PI / 2;
  centerPortalRing.position.y = 0.19;
  scene.add(centerPortalRing);

  const centerPortalInner = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 48),
    new THREE.MeshBasicMaterial({ color: '#39bfa8', transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  centerPortalInner.rotation.x = -Math.PI / 2;
  centerPortalInner.position.y = 0.17;
  scene.add(centerPortalInner);

  // Realistic Oak Bark Tree of Life Trunk & Glowing Golden Veins
  const barkMat = new THREE.MeshStandardMaterial({
    map: oakBarkMap,
    bumpMap: oakBarkMap,
    bumpScale: 0.09,
    color: '#9c7c63',
    roughness: 0.88,
    metalness: 0.08
  });
  const oakFrameMat = new THREE.MeshStandardMaterial({
    map: oakWoodMap,
    color: '#9d764e',
    roughness: 0.62,
    metalness: 0.16
  });
  const veinMat = new THREE.MeshBasicMaterial({ color: '#f5ce70', transparent: true, opacity: 0.82 });

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.22, 2.2, 0.16),
    new THREE.Vector3(0.18, 4.7, -0.12),
    new THREE.Vector3(-0.08, 7.2, 0.05)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 28, 0.74, 14, false), barkMat));

  for (let v = 0; v < 4; v++) {
    const pts = [];
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const a = t * Math.PI * 3.1 + (v * Math.PI) / 2;
      const r = 0.79 - t * 0.24;
      pts.push(new THREE.Vector3(Math.cos(a) * r, t * 7.1, Math.sin(a) * r));
    }
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.045, 6, false), veinMat));
  }

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.45, 1.0, Math.sin(a) * 0.45),
      new THREE.Vector3(Math.cos(a) * 2.2, 0.3, Math.sin(a) * 2.2),
      new THREE.Vector3(Math.cos(a) * 4.7, 0.08, Math.sin(a) * 4.7)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 16, 0.18, 8, false), barkMat));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 16, 0.045, 6, false), veinMat));
  }

  // Rich emerald & gold canopy clusters
  const foliageGroup = new THREE.Group();
  const leafPalette = ['#1f604d', '#2b7a5e', '#389668', '#c7a04a'];
  const canopyCenters = [
    [0, 8.2, 0, 2.75], [-2.6, 6.9, 1.4, 2.05], [2.6, 6.8, 1.2, 2.1],
    [-2.9, 5.2, -1.3, 1.9], [2.9, 5.5, -1.2, 1.95], [0.2, 6.3, -2.5, 2.1],
    [-1.4, 7.6, -1.0, 1.75], [1.5, 7.7, -0.9, 1.75], [0, 5.2, 2.6, 1.65]
  ];
  canopyCenters.forEach(([x, y, z, r], i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: leafPalette[i % leafPalette.length],
      emissive: i % 3 === 0 ? '#695017' : '#0b2c25',
      emissiveIntensity: 0.42,
      roughness: 0.62,
      flatShading: true
    });
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(x, y, z);
    puff.scale.set(1.12, 0.72, 1.05);
    foliageGroup.add(puff);
  });
  scene.add(foliageGroup);

  // Floating golden fireflies
  const fireflyCount = 140;
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.6 + Math.random() * 11.5;
    fireflyPositions[i * 3] = Math.cos(a) * r;
    fireflyPositions[i * 3 + 1] = 1.0 + Math.random() * 9.5;
    fireflyPositions[i * 3 + 2] = Math.sin(a) * r;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  const fireflies = new THREE.Points(
    fireflyGeo,
    new THREE.PointsMaterial({ color: '#ffe082', size: 0.16, transparent: true, opacity: 0.9 })
  );
  scene.add(fireflies);

  // Interactive containers & maps
  const targets = [];
  const branchOrbs = new Map();
  const pavilionGroup = new THREE.Group();
  scene.add(pavilionGroup);
  const fruitMeshes = new Map();
  const leavesGroup = new THREE.Group();
  scene.add(leavesGroup);
  const particlesGroup = new THREE.Group();
  scene.add(particlesGroup);
  const activeBursts = [];

  // 3D eTwinning TwinSpace Portal Archway crowned with the official Results banner
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0.08, -14.2);
  gateGroup.lookAt(0, 0.08, 0);
  const gateArch = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.16, 14, 48, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#2b6cb0', emissive: '#1e5a9e', emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.65 })
  );
  gateArch.position.y = 1.7;
  gateGroup.add(gateArch);
  const gateGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.06, 12, 48),
    new THREE.MeshBasicMaterial({ color: '#ffd966' })
  );
  gateGoldRing.position.y = 1.95;
  gateGroup.add(gateGoldRing);
  const gateCore = new THREE.Mesh(
    new THREE.CircleGeometry(1.68, 36),
    new THREE.MeshBasicMaterial({ color: '#3ea4ff', transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  gateCore.position.y = 1.95;
  gateCore.userData = { kind: 'etwinning-gate', label: 'eTwinning 3D Star Gate' };
  gateGroup.add(gateCore);
  targets.push(gateCore);

  // Crown banner with real TwinSpace cover-results.jpg
  const gateBannerTex = texLoader.load('/media/covers/cover-results.jpg');
  gateBannerTex.colorSpace = THREE.SRGBColorSpace;
  const gateBannerMat = new THREE.MeshBasicMaterial({ map: gateBannerTex, side: THREE.FrontSide });
  const gateBannerFront = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.55), gateBannerMat);
  gateBannerFront.position.set(0, 4.7, 0.05);
  gateBannerFront.userData = { kind: 'etwinning-gate', label: 'eTwinning 3D Star Gate' };
  gateGroup.add(gateBannerFront);
  targets.push(gateBannerFront);
  const gateBannerBack = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.55), gateBannerMat);
  gateBannerBack.position.set(0, 4.7, -0.05);
  gateBannerBack.rotation.y = Math.PI;
  gateBannerBack.userData = { kind: 'etwinning-gate', label: 'eTwinning 3D Star Gate' };
  gateGroup.add(gateBannerBack);
  targets.push(gateBannerBack);

  for (const sx of [-2.1, 2.1]) {
    const pil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 1.9, 12),
      new THREE.MeshStandardMaterial({ color: '#1b3f63', metalness: 0.5, roughness: 0.35 })
    );
    pil.position.set(sx, 0.95, 0);
    gateGroup.add(pil);
  }
  const gateStars = new THREE.Group();
  gateStars.position.y = 1.95;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: '#ffe484' }));
    star.position.set(Math.cos(a) * 1.76, Math.sin(a) * 1.76, 0.08);
    gateStars.add(star);
  }
  gateGroup.add(gateStars);
  scene.add(gateGroup);

  // 4 Sanctuary Totems around the inner plaza
  const totemDefs = [
    { id: 'ebulletins', pos: [-6.6, 0.08, -2.5], color: '#ffd166', label: 'E-Bulletins & Padlet' },
    { id: 'teams', pos: [-5.6, 0.08, 4.8], color: '#63d8ff', label: 'All Teams · activities-all-teams' },
    { id: 'studio', pos: [5.6, 0.08, 4.8], color: '#58e8a2', label: 'Peace · Nature · Postcard' },
    { id: 'card', pos: [6.6, 0.08, -2.5], color: '#ff9bb4', label: 'January 2027 Score Card' }
  ];
  totemDefs.forEach((td) => {
    const g = new THREE.Group();
    g.position.set(...td.pos);
    g.lookAt(0, 0.08, 0);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.55, 1.35, 8),
      new THREE.MeshStandardMaterial({ map: travertineMap, color: '#a5b5b5', roughness: 0.5, metalness: 0.2 })
    );
    pedestal.position.y = 0.68;
    g.add(pedestal);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: td.color, emissive: td.color, emissiveIntensity: 0.78, roughness: 0.2, metalness: 0.4 })
    );
    crystal.position.y = 1.82;
    crystal.userData = { kind: 'totem', id: td.id, label: td.label };
    g.add(crystal);
    targets.push(crystal);
    scene.add(g);
  });

  // Companion 3D White Peace Dove with Animated Wings & Olive Branch
  const doveGroup = new THREE.Group();
  const doveBodyMat = new THREE.MeshStandardMaterial({ color: '#f9f6ee', emissive: '#6e654e', emissiveIntensity: 0.35, roughness: 0.38 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), doveBodyMat);
  body.scale.set(1.0, 0.82, 1.65);
  doveGroup.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), doveBodyMat);
  head.position.set(0, 0.16, 0.35);
  doveGroup.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), new THREE.MeshBasicMaterial({ color: '#f4b95c' }));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.14, 0.52);
  doveGroup.add(beak);
  const olive = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.28), new THREE.MeshBasicMaterial({ color: '#58e8a2' }));
  olive.rotation.y = 0.55;
  olive.position.set(0.08, 0.11, 0.56);
  doveGroup.add(olive);

  const wingGeo = new THREE.ConeGeometry(0.32, 0.85, 4);
  const leftWing = new THREE.Mesh(wingGeo, doveBodyMat);
  leftWing.rotation.z = Math.PI / 2;
  leftWing.scale.set(0.22, 1, 0.8);
  leftWing.position.set(-0.42, 0.08, 0);
  doveGroup.add(leftWing);
  const rightWing = new THREE.Mesh(wingGeo, doveBodyMat);
  rightWing.rotation.z = -Math.PI / 2;
  rightWing.scale.set(0.22, 1, 0.8);
  rightWing.position.set(0.42, 0.08, 0);
  doveGroup.add(rightWing);

  const doveHit = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }));
  doveHit.userData = { kind: 'dove', label: 'Peace Dove · Audio Clue' };
  doveGroup.add(doveHit);
  targets.push(doveHit);
  doveGroup.position.set(2.4, 5.4, 8.2);
  scene.add(doveGroup);

  // Build crisp readable label plaque texture for each 360° TwinSpace pavilion
  function createPlaqueTexture(title, accent) {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 140;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#09202a';
    ctx.fillRect(0, 0, 768, 140);
    ctx.strokeStyle = accent || '#f0cf7b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 760, 132);
    ctx.fillStyle = '#fff5da';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(title).slice(0, 38), 384, 70, 710);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  let harvestedSet = new Set();

  function setBranches(branches, lang) {
    branchOrbs.forEach((m) => {
      scene.remove(m);
      const idx = targets.indexOf(m);
      if (idx >= 0) targets.splice(idx, 1);
    });
    branchOrbs.clear();

    while (pavilionGroup.children.length) {
      const ch = pavilionGroup.children.pop();
      ch.traverse?.((obj) => {
        const idx = targets.indexOf(obj);
        if (idx >= 0) targets.splice(idx, 1);
      });
    }

    const total = Math.max(1, branches.length);
    branches.forEach((b, i) => {
      const p = b.position || { x: 0, y: 4, z: 0 };
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, Math.max(1.0, p.y - 1.1), 0),
        new THREE.Vector3(p.x * 0.55, p.y - 0.15, p.z * 0.55),
        new THREE.Vector3(p.x, p.y, p.z)
      ]);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.13, 8, false), barkMat));

      const labelText = pickText(b.title, lang);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 20, 16),
        new THREE.MeshStandardMaterial({
          color: b.color || '#f0c46c',
          emissive: b.color || '#f0c46c',
          emissiveIntensity: 0.72,
          roughness: 0.18,
          metalness: 0.35
        })
      );
      orb.position.set(p.x, p.y, p.z);
      orb.userData = { kind: 'branch', id: b.id, label: labelText, baseY: p.y };
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.5, 0.66, 28),
        new THREE.MeshBasicMaterial({ color: b.color || '#f0c46c', transparent: true, opacity: 0.58, side: THREE.DoubleSide })
      );
      halo.rotation.x = Math.PI / 2;
      orb.add(halo);
      scene.add(orb);
      targets.push(orb);
      branchOrbs.set(b.id, orb);

      // 360° Ring of Oak-Framed Double-Sided TwinSpace Cover Pavilions
      const angle = (i / total) * Math.PI * 2 + 0.35; // Offset from eTwinning gate at -Z
      const radius = 11.4;
      const px = Math.sin(angle) * radius;
      const pz = Math.cos(angle) * radius;

      const pav = new THREE.Group();
      pav.position.set(px, 0.02, pz);
      pav.lookAt(0, 0.02, 0);

      // Oak pergola posts & frame
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.18), oakFrameMat);
      postL.position.set(-1.75, 1.8, 0);
      pav.add(postL);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.18), oakFrameMat);
      postR.position.set(1.75, 1.8, 0);
      pav.add(postR);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.2, 0.26), oakFrameMat);
      topBeam.position.set(0, 3.6, 0);
      pav.add(topBeam);
      const frameBox = new THREE.Mesh(new THREE.BoxGeometry(3.38, 1.86, 0.14), oakFrameMat);
      frameBox.position.set(0, 2.05, 0);
      pav.add(frameBox);

      // Double-sided unmirrored authentic TwinSpace cover artwork
      const coverTex = texLoader.load(b.coverImage || '/media/covers/cover-oct.jpg');
      coverTex.colorSpace = THREE.SRGBColorSpace;
      const coverMat = new THREE.MeshBasicMaterial({ map: coverTex, side: THREE.FrontSide });
      const frontImg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.65), coverMat);
      frontImg.position.set(0, 2.05, 0.082);
      frontImg.userData = { kind: 'branch', id: b.id, label: labelText };
      pav.add(frontImg);
      targets.push(frontImg);

      const backImg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.65), coverMat);
      backImg.position.set(0, 2.05, -0.082);
      backImg.rotation.y = Math.PI;
      backImg.userData = { kind: 'branch', id: b.id, label: labelText };
      pav.add(backImg);
      targets.push(backImg);

      // Double-sided readable title plaque
      const plaqueTex = createPlaqueTexture(labelText, b.color);
      const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.FrontSide });
      const pFront = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.6), plaqueMat);
      pFront.position.set(0, 3.25, 0.09);
      pav.add(pFront);
      const pBack = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.6), plaqueMat);
      pBack.position.set(0, 3.25, -0.09);
      pBack.rotation.y = Math.PI;
      pav.add(pBack);

      // Warm accent strip
      const glowStrip = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.06, 0.2),
        new THREE.MeshBasicMaterial({ color: b.color || '#f0cf7b' })
      );
      glowStrip.position.set(0, 1.06, 0);
      pav.add(glowStrip);

      pavilionGroup.add(pav);
    });
  }

  function setFruits(fruits, harvestedIds, lang) {
    harvestedSet = new Set(harvestedIds || []);
    fruitMeshes.forEach((m) => {
      scene.remove(m);
      const idx = targets.indexOf(m);
      if (idx >= 0) targets.splice(idx, 1);
    });
    fruitMeshes.clear();

    fruits.forEach((f) => {
      const done = harvestedSet.has(f.id);
      const geo = done ? new THREE.OctahedronGeometry(0.28, 0) : new THREE.SphereGeometry(0.27, 18, 14);
      const mat = new THREE.MeshStandardMaterial({
        color: done ? '#fff4be' : f.color || '#ffd166',
        emissive: done ? '#ffe082' : f.color || '#ffd166',
        emissiveIntensity: done ? 1.15 : 0.85,
        roughness: 0.15,
        metalness: 0.45
      });
      const mesh = new THREE.Mesh(geo, mat);
      const p = f.position || { x: 0, y: 5, z: 2 };
      mesh.position.set(p.x, p.y, p.z);
      mesh.userData = { kind: 'fruit', id: f.id, label: `${pickText(f.title, lang)} (+${f.points})`, baseY: p.y };
      if (!done) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.37, 0.032, 8, 24),
          new THREE.MeshBasicMaterial({ color: '#ffe696', transparent: true, opacity: 0.82 })
        );
        mesh.add(ring);
      }
      scene.add(mesh);
      targets.push(mesh);
      fruitMeshes.set(f.id, mesh);
    });
  }

  function setResponses(responses) {
    while (leavesGroup.children.length) {
      const ch = leavesGroup.children.pop();
      const idx = targets.indexOf(ch);
      if (idx >= 0) targets.splice(idx, 1);
    }
    responses.forEach((r) => {
      const p = r.position || { x: 0, y: 5.5, z: 2 };
      const col = PILLAR_COLORS[r.pillar] || '#ffe082';
      const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), new THREE.MeshBasicMaterial({ color: col }));
      leaf.scale.set(0.75, 1.35, 0.35);
      leaf.position.set(p.x, p.y, p.z);
      leaf.userData = { kind: 'leaf', id: r.id, label: `${r.alias || 'Anonymous'} (${r.country})`, baseY: p.y };
      leavesGroup.add(leaf);
      targets.push(leaf);
    });
  }

  function triggerFruitBurst(fruitId) {
    const mesh = fruitMeshes.get(fruitId);
    if (!mesh) return;
    const origin = mesh.position.clone();
    const count = 26;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;
      velocities.push(new THREE.Vector3((Math.random() - 0.5) * 4.2, Math.random() * 3.6 + 0.9, (Math.random() - 0.5) * 4.2));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffe57f', size: 0.22, transparent: true, opacity: 1 }));
    particlesGroup.add(pts);
    activeBursts.push({ pts, velocities, age: 0 });
  }

  let mode = 'orbit';
  let flyAnim = null;
  let tourAngle = 0;
  const keys = {};

  function flyTo(pos, target) {
    mode = 'orbit';
    controls.enabled = true;
    flyAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...pos),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...target),
      t: 0
    };
  }

  function teleportTo(dest, branches = []) {
    if (dest === 'center-tree') {
      flyTo([0.4, 4.6, 15.2], [0, 4.3, 0]);
    } else if (dest === 'etwinning-gate') {
      flyTo([0, 3.0, -7.8], [0, 2.7, -14.2]);
    } else if (dest === 'ebulletins') {
      flyTo([-3.4, 2.4, -1.2], [-6.6, 1.8, -2.5]);
    } else if (dest === 'teams') {
      flyTo([-2.8, 2.4, 2.4], [-5.6, 1.8, 4.8]);
    } else if (dest === 'studio') {
      flyTo([2.8, 2.4, 2.4], [5.6, 1.8, 4.8]);
    } else if (dest === 'card') {
      flyTo([3.4, 2.4, -1.2], [6.6, 1.8, -2.5]);
    } else {
      const b = branches.find((x) => x.id === dest);
      if (b && b.position) {
        const { x, y, z } = b.position;
        const dir = new THREE.Vector3(x, 0, z).normalize();
        flyTo([x + dir.x * 5.0, y + 1.0, z + dir.z * 5.0], [x, y, z]);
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

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (hit) callbacks.onSelect?.(hit.object.userData);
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

  function animate() {
    if (disposed) return;
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();

    centerPortalRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.035);
    gateStars.rotation.z = t * 0.45;
    gateGoldRing.rotation.z = -t * 0.25;
    fireflies.rotation.y = t * 0.035;
    skyDome.rotation.y = t * 0.004;

    branchOrbs.forEach((orb, idx) => {
      orb.position.y = orb.userData.baseY + Math.sin(t * 1.9 + idx.length) * 0.1;
    });
    fruitMeshes.forEach((fm, idx) => {
      fm.position.y = fm.userData.baseY + Math.sin(t * 2.6 + idx.charCodeAt(idx.length - 1)) * 0.09;
      fm.rotation.y = t * 1.1;
    });
    leavesGroup.children.forEach((lf, i) => {
      lf.rotation.y = t * 0.9 + i;
      lf.position.y = lf.userData.baseY + Math.sin(t * 1.6 + i) * 0.07;
    });

    // Accompanying 3D Peace Dove
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
    desiredDovePos
      .copy(camera.position)
      .addScaledVector(fwd, 5.2)
      .addScaledVector(right, 2.0 + Math.sin(t * 0.9) * 0.45)
      .add(new THREE.Vector3(0, 1.1 + Math.sin(t * 2.4) * 0.22, 0));
    doveGroup.position.lerp(desiredDovePos, Math.min(1, dt * 2.8));
    doveGroup.lookAt(camera.position.x + Math.sin(t) * 0.35, camera.position.y + 0.55, camera.position.z);
    const flap = Math.sin(t * 8.2) * 0.55;
    leftWing.rotation.z = Math.PI / 2 + flap;
    rightWing.rotation.z = -Math.PI / 2 - flap;

    // Harvest sparkle bursts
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
      b.pts.material.opacity = Math.max(0, 1 - b.age / 1.2);
      if (b.age > 1.25) {
        particlesGroup.remove(b.pts);
        b.pts.geometry.dispose();
        b.pts.material.dispose();
        activeBursts.splice(i, 1);
      }
    }

    if (flyAnim) {
      flyAnim.t = Math.min(1, flyAnim.t + dt * 1.45);
      const ease = 1 - Math.pow(1 - flyAnim.t, 3);
      camera.position.lerpVectors(flyAnim.startPos, flyAnim.endPos, ease);
      controls.target.lerpVectors(flyAnim.startTarget, flyAnim.endTarget, ease);
      if (flyAnim.t >= 1) flyAnim = null;
    } else if (mode === 'tour') {
      // Smooth 360° circular promenade around the Tree & all 9 TwinSpace cover pavilions
      tourAngle += dt * 0.19;
      camera.position.set(Math.sin(tourAngle) * 14.2, 3.2 + Math.sin(tourAngle * 1.5) * 0.85, Math.cos(tourAngle) * 14.2);
      camera.lookAt(0, 3.2, 0);
    } else if (mode === 'walk') {
      const f = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
      const s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (f || s) {
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        dir.y = 0;
        dir.normalize();
        const side = new THREE.Vector3(-dir.z, 0, dir.x);
        const step = dir.multiplyScalar(f).addScaledVector(side, s).normalize().multiplyScalar(dt * 6.5);
        camera.position.add(step);
        controls.target.add(step);
      }
    }

    controls.update();
    renderer.render(scene, camera);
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
    dispose: () => {
      disposed = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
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
  let langRef = 'tr';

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
    dispose: () => {}
  };
}
