import * as THREE from 'three';

// ---------------------------------------------------------------------------
// PEACEVERSE TwinSpace Mission 6 (Jan–Feb) + Sep/Oct inspired atmosphere layer
//   - Golden-hour procedural equirectangular sunset sky & sunlit clouds
//   - Bioluminescent golden & turquoise roots + warm canopy aura
//   - Turquoise inner sanctuary canal & outer lagoon with scrolling ripples
//   - 5 accessible arched white-travertine & aqua-glass bridges
//   - Floating lotus water lanterns
//   - Futuristic terraced eco-city skyline (towers, bio-domes, wind turbines)
//   - Shimmering golden-white stardust trail behind the flying Peace Dove
// ---------------------------------------------------------------------------

export const INNER_CANAL = { innerR: 16.35, outerR: 17.85, y: -0.015 };
export const OUTER_LAGOON = { innerR: 37.3, outerR: 42.4, y: -0.035 };
export const ECO_CITY_RING = { minR: 59, maxR: 78 };

export const BRIDGE_DEFS = [
  { id: 'south', angle: 0, rStart: 15.7, rEnd: 18.6, halfWidth: 1.75, archHeight: 0.28 },
  { id: 'east', angle: Math.atan2(25, 2), rStart: 15.7, rEnd: 18.6, halfWidth: 1.75, archHeight: 0.28 },
  { id: 'west', angle: Math.atan2(-25, 2), rStart: 15.7, rEnd: 18.6, halfWidth: 1.75, archHeight: 0.28 },
  { id: 'north', angle: Math.PI, rStart: 15.7, rEnd: 18.6, halfWidth: 1.75, archHeight: 0.28 },
  { id: 'museum', angle: Math.PI / 2 + Math.PI / 8, rStart: 36.8, rEnd: 43.0, halfWidth: 2.4, archHeight: 0.35 }
];

function bridgeLocalCoords(x, z, b) {
  const sinA = Math.sin(b.angle);
  const cosA = Math.cos(b.angle);
  const along = x * sinA + z * cosA;
  const across = Math.abs(x * cosA - z * sinA);
  return { along, across };
}

export function getBridgeElevation(x, z) {
  for (const b of BRIDGE_DEFS) {
    const { along, across } = bridgeLocalCoords(x, z, b);
    if (along >= b.rStart && along <= b.rEnd && across <= b.halfWidth) {
      const u = (along - b.rStart) / (b.rEnd - b.rStart);
      return 0.04 + Math.sin(u * Math.PI) * b.archHeight;
    }
  }
  return null;
}

export function isInWaterBand(x, z) {
  if (getBridgeElevation(x, z) !== null) return false;
  const r = Math.hypot(x, z);
  const inInner = r >= 16.25 && r <= 17.95;
  const inOuter = r >= 37.1 && r <= 42.6;
  return inInner || inOuter;
}

export function buildEcoCitySpecs() {
  let seed = 202701;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 14 terraced vertical-garden eco-towers strictly outside Team Lounges (r > 59)
  const towers = [];
  const towerCount = 14;
  for (let i = 0; i < towerCount; i++) {
    // Shift slightly away from direct south axis (angle 0) so the entrance sky stays wide open
    const baseAngle = (i / towerCount) * Math.PI * 2 + 0.24;
    const jitterAngle = (rnd() - 0.5) * 0.1;
    const angle = baseAngle + jitterAngle;
    const radius = 61 + rnd() * 13;
    const height = 14 + rnd() * 14;
    const width = 4.2 + rnd() * 3.0;
    const depth = 3.8 + rnd() * 2.4;
    const tiers = 3 + Math.floor(rnd() * 3);
    towers.push({
      id: `tower-${i + 1}`,
      x: Number((Math.sin(angle) * radius).toFixed(2)),
      z: Number((Math.cos(angle) * radius).toFixed(2)),
      angle: Number(angle.toFixed(4)),
      radius: Number(radius.toFixed(2)),
      height: Number(height.toFixed(2)),
      width: Number(width.toFixed(2)),
      depth: Number(depth.toFixed(2)),
      tiers
    });
  }

  // 8 geodesic translucent glass bio-domes along the eco-city waterfront (r = 59.5..64)
  const biodomes = [];
  const domeCount = 8;
  for (let i = 0; i < domeCount; i++) {
    const angle = (i / domeCount) * Math.PI * 2 + Math.PI / domeCount;
    const radius = 59.5 + rnd() * 4.5;
    const domeRadius = 3.6 + rnd() * 1.9;
    biodomes.push({
      id: `biodome-${i + 1}`,
      x: Number((Math.sin(angle) * radius).toFixed(2)),
      z: Number((Math.cos(angle) * radius).toFixed(2)),
      angle: Number(angle.toFixed(4)),
      radius: Number(radius.toFixed(2)),
      domeRadius: Number(domeRadius.toFixed(2))
    });
  }

  // 10 sleek white 3-blade wind turbines rising above the outer eco-horizon (r = 68..78)
  const turbines = [];
  const turbineCount = 10;
  for (let i = 0; i < turbineCount; i++) {
    const angle = (i / turbineCount) * Math.PI * 2 + 0.14;
    const radius = 68 + rnd() * 10;
    const mastHeight = 22 + rnd() * 10;
    const bladeLength = 5.5 + rnd() * 2.2;
    const speed = 0.55 + rnd() * 0.45;
    turbines.push({
      id: `turbine-${i + 1}`,
      x: Number((Math.sin(angle) * radius).toFixed(2)),
      z: Number((Math.cos(angle) * radius).toFixed(2)),
      angle: Number(angle.toFixed(4)),
      radius: Number(radius.toFixed(2)),
      mastHeight: Number(mastHeight.toFixed(2)),
      bladeLength: Number(bladeLength.toFixed(2)),
      speed: Number(speed.toFixed(3)),
      phase: Number((rnd() * Math.PI * 2).toFixed(3))
    });
  }

  // 28 floating lotus water lanterns distributed across pool, inner canal & outer lagoon
  const lanterns = [];
  const addLantern = (x, y, z, color, phase) => {
    lanterns.push({
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(3)),
      z: Number(z.toFixed(2)),
      color,
      phase: Number(phase.toFixed(3))
    });
  };

  // 4 on the central reflecting pool
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    addLantern(Math.sin(a) * 2.85, 0.165, Math.cos(a) * 2.85, i % 2 === 0 ? '#ffe08a' : '#7ef5e2', i * 1.4);
  }
  // 10 on the inner canal (skipping bridges)
  let innerPlaced = 0;
  for (let i = 0; i < 24 && innerPlaced < 10; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.13;
    const r = 16.85 + (i % 3) * 0.25;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (getBridgeElevation(x, z) !== null) continue;
    addLantern(x, INNER_CANAL.y + 0.04, z, innerPlaced % 2 === 0 ? '#ffe08a' : '#9dffcb', innerPlaced * 0.9);
    innerPlaced++;
  }
  // 14 on the outer lagoon (skipping museum bridge)
  let outerPlaced = 0;
  for (let i = 0; i < 28 && outerPlaced < 14; i++) {
    const a = (i / 28) * Math.PI * 2 + 0.08;
    const r = 38.6 + (i % 3) * 1.25;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (getBridgeElevation(x, z) !== null) continue;
    addLantern(x, OUTER_LAGOON.y + 0.045, z, outerPlaced % 3 === 0 ? '#7ef5e2' : '#ffd87a', outerPlaced * 0.7);
    outerPlaced++;
  }

  return { towers, biodomes, turbines, lanterns };
}

export function createGoldenSkyTexture() {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Rich golden-hour zenith -> sky blue -> warm peach-lavender -> radiant amber horizon -> teal-gold reflection
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0.0, '#102446');
  grad.addColorStop(0.18, '#264d80');
  grad.addColorStop(0.32, '#5a8ab8');
  grad.addColorStop(0.43, '#b8a8b8');
  grad.addColorStop(0.485, '#f2be82');
  grad.addColorStop(0.515, '#ffe0a3');
  grad.addColorStop(0.56, '#b8a89a');
  grad.addColorStop(0.68, '#3f6e78');
  grad.addColorStop(1.0, '#16303d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Radiant golden sun glow behind the Tree / northeast-west golden hour
  const sunX = W * 0.64;
  const sunY = H * 0.475;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 210);
  sunGlow.addColorStop(0.0, 'rgba(255, 252, 232, 0.96)');
  sunGlow.addColorStop(0.14, 'rgba(255, 224, 148, 0.78)');
  sunGlow.addColorStop(0.42, 'rgba(246, 178, 108, 0.28)');
  sunGlow.addColorStop(1.0, 'rgba(246, 178, 108, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // Soft stars near upper twilight zenith
  let s = 4219;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    const sx = rand() * W;
    const sy = rand() * (H * 0.26);
    const r = 0.6 + rand() * 1.4;
    const alpha = (1 - sy / (H * 0.26)) * (0.3 + rand() * 0.55);
    ctx.fillStyle = `rgba(255, 248, 228, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painterly sunlit cumulus cloud bands hugging the lower sky
  const drawCloudPuff = (cx, cy, rx, ry, color) => {
    const g = ctx.createRadialGradient(cx, cy - ry * 0.2, rx * 0.08, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255, 220, 175, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let i = 0; i < 28; i++) {
    const cx = rand() * W;
    const cy = H * (0.31 + rand() * 0.16);
    const rx = 28 + rand() * 68;
    const ry = 10 + rand() * 20;
    const sunDist = Math.min(Math.abs(cx - sunX), W - Math.abs(cx - sunX)) / (W * 0.5);
    const warmth = Math.max(0, 1 - sunDist * 1.4);
    const r = Math.round(215 + warmth * 40);
    const g = Math.round(202 + warmth * 36);
    const b = Math.round(210 - warmth * 26);
    drawCloudPuff(cx, cy, rx, ry, `rgba(${r}, ${g}, ${b}, ${(0.18 + warmth * 0.26).toFixed(3)})`);
    drawCloudPuff(cx + W, cy, rx, ry, `rgba(${r}, ${g}, ${b}, ${(0.18 + warmth * 0.26).toFixed(3)})`);
    drawCloudPuff(cx - W, cy, rx, ry, `rgba(${r}, ${g}, ${b}, ${(0.18 + warmth * 0.26).toFixed(3)})`);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function createEcoCityAtmosphere({
  scene,
  marbleMat,
  bronzeMat,
  rippleNormalTex,
  addGlowSprite,
  isSoftwareGpu = false
}) {
  const root = new THREE.Group();
  root.name = 'PEACEVERSE_EcoCityAtmosphere';
  scene.add(root);

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // ----- A. Luminous Tree of Life Aura & Bioluminescent Roots (Sep/Oct/Jan-Feb) -----
  const canopyLight = new THREE.PointLight('#ffe094', isSoftwareGpu ? 2.6 : 3.4, 24, 1.35);
  canopyLight.position.set(0, 7.4, 0);
  root.add(canopyLight);

  if (addGlowSprite) {
    addGlowSprite(root, 0, 7.1, 0, '#ffe79f', 11.5, 0.22);
    addGlowSprite(root, 0, 6.0, 0.4, '#fff1c4', 6.8, 0.26);
  }

  const goldRootMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#ffe08a',
    emissive: '#f5be41',
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88
  }));
  const tealRootMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#7ef5e2',
    emissive: '#2ad6c4',
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85
  }));

  for (let i = 0; i < 8; i++) {
    const baseAngle = (i / 8) * Math.PI * 2 + 0.18;
    const pts = [];
    for (let s = 0; s <= 10; s++) {
      const u = s / 10;
      const r = 0.72 + u * 3.45;
      const wave = Math.sin(u * Math.PI * 2 + i * 0.8) * 0.26 * (1 - u * 0.35);
      const a = baseAngle + wave;
      const y = 0.175 + (1 - u) * (1 - u) * 0.24 + Math.sin(u * Math.PI) * 0.04;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const tubeGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.036, 6, false));
    const mesh = new THREE.Mesh(tubeGeo, i % 2 === 0 ? goldRootMat : tealRootMat);
    root.add(mesh);
    if (addGlowSprite) {
      const tip = pts[pts.length - 1];
      addGlowSprite(root, tip.x, tip.y + 0.08, tip.z, i % 2 === 0 ? '#ffd97a' : '#4de8d8', 0.9, 0.42);
    }
  }

  // ----- B. Turquoise Inner Canal & Outer Lagoon + Embankment Curbs -----
  const waterMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#22a4b8',
    emissive: '#0e4f62',
    emissiveIntensity: 0.46,
    roughness: 0.14,
    metalness: isSoftwareGpu ? 0.12 : 0.42,
    normalMap: rippleNormalTex || null,
    normalScale: new THREE.Vector2(0.28, 0.28),
    side: THREE.DoubleSide
  }));

  const makeWaterRing = (spec, segs) => {
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(spec.innerR, spec.outerR, segs)), waterMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = spec.y;
    root.add(ring);

    // Subtle travertine embankment curbs bordering each water channel
    for (const rEdge of [spec.innerR, spec.outerR]) {
      const curb = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rEdge, 0.11, 8, segs)), marbleMat);
      curb.rotation.x = Math.PI / 2;
      curb.position.y = spec.y + 0.055;
      root.add(curb);
    }
  };
  makeWaterRing(INNER_CANAL, 96);
  makeWaterRing(OUTER_LAGOON, 112);

  // ----- C. 5 Accessible Arched Bridges (travertine deck, aqua glass balustrades, bronze rails) -----
  const railGlassMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#88f0ea',
    emissive: '#227c85',
    emissiveIntensity: 0.28,
    roughness: 0.15,
    metalness: 0.05,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide
  }));
  const lanternGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffefc2' }));
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 8));
  const bollardGlobeGeo = trackGeo(new THREE.SphereGeometry(0.095, 8, 6));

  for (const b of BRIDGE_DEFS) {
    const bg = new THREE.Group();
    const span = b.rEnd - b.rStart;
    const width = b.halfWidth * 2;
    const segs = 12;

    // Arched deck slabs (smooth accessible gradient following getBridgeElevation)
    const deckSegLen = span / segs;
    const deckSegGeo = trackGeo(new THREE.BoxGeometry(width, 0.14, deckSegLen * 1.06));
    const railPostGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.78, deckSegLen * 1.02));
    for (let s = 0; s < segs; s++) {
      const u = (s + 0.5) / segs;
      const r = b.rStart + u * span;
      const y = 0.04 + Math.sin(u * Math.PI) * b.archHeight;
      const slope = Math.cos(u * Math.PI) * Math.PI * (b.archHeight / span);

      const deck = new THREE.Mesh(deckSegGeo, marbleMat);
      deck.position.set(0, y - 0.07, r);
      deck.rotation.x = -Math.atan(slope);
      deck.receiveShadow = true;
      bg.add(deck);

      for (const side of [-1, 1]) {
        const glass = new THREE.Mesh(railPostGeo, railGlassMat);
        glass.position.set(side * (b.halfWidth - 0.06), y + 0.4, r);
        glass.rotation.x = -Math.atan(slope);
        bg.add(glass);

        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.065, deckSegLen * 1.06)), bronzeMat);
        rail.position.set(side * (b.halfWidth - 0.06), y + 0.8, r);
        rail.rotation.x = -Math.atan(slope);
        bg.add(rail);
      }
    }

    // 4 warm glowing bridge entrance bollard lanterns
    for (const rEnd of [b.rStart + 0.25, b.rEnd - 0.25]) {
      const u = (rEnd - b.rStart) / span;
      const y = 0.04 + Math.sin(u * Math.PI) * b.archHeight;
      for (const side of [-1, 1]) {
        const lx = side * (b.halfWidth - 0.06);
        const post = new THREE.Mesh(bollardGeo, bronzeMat);
        post.position.set(lx, y + 0.36, rEnd);
        bg.add(post);

        const globe = new THREE.Mesh(bollardGlobeGeo, lanternGlowMat);
        globe.position.set(lx, y + 0.78, rEnd);
        bg.add(globe);
        if (addGlowSprite) {
          addGlowSprite(bg, lx, y + 0.8, rEnd, '#ffd97a', 0.72, 0.45);
        }
      }
    }

    bg.rotation.y = b.angle;
    root.add(bg);
  }

  // ----- D. Eco-City Horizon: Terraced Towers, Geodesic Bio-Domes, Wind Turbines -----
  const specs = buildEcoCitySpecs();

  const cityGlassMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#7abbd0',
    emissive: '#385f70',
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: isSoftwareGpu ? 0.15 : 0.65
  }));
  const warmWindowMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#ffdf9a',
    transparent: true,
    opacity: 0.76
  }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#3f8a52',
    emissive: '#163820',
    emissiveIntensity: 0.18,
    roughness: 0.88
  }));
  const domeGlassMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#a8eef5',
    emissive: '#2c7e8c',
    emissiveIntensity: 0.28,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42
  }));
  const domeFrameMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#e5c678',
    wireframe: true,
    transparent: true,
    opacity: 0.48
  }));
  const turbineWhiteMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#f2f5f7',
    roughness: 0.35,
    metalness: 0.12
  }));

  // Terraced eco-towers
  for (const tw of specs.towers) {
    const tg = new THREE.Group();
    tg.position.set(tw.x, -0.1, tw.z);
    tg.lookAt(0, -0.1, 0);

    const core = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tw.width * 0.86, tw.height, tw.depth * 0.86)),
      cityGlassMat
    );
    core.position.y = tw.height / 2;
    tg.add(core);

    for (let k = 0; k < tw.tiers; k++) {
      const frac = (k + 0.5) / tw.tiers;
      const tierY = frac * tw.height;
      const scale = 1.0 - frac * 0.22;

      const slab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tw.width * scale, 0.46, tw.depth * scale)),
        marbleMat
      );
      slab.position.y = tierY;
      tg.add(slab);

      const greenery = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tw.width * scale * 1.05, 0.38, tw.depth * scale * 1.05)),
        foliageMat
      );
      greenery.position.y = tierY + 0.34;
      tg.add(greenery);

      const winStrip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tw.width * scale * 0.88, 0.26, tw.depth * scale * 0.88)),
        warmWindowMat
      );
      winStrip.position.y = tierY - 0.55;
      tg.add(winStrip);
    }

    // Rooftop lush crown
    const roofCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(tw.width * 0.32, 8, 6)),
      foliageMat
    );
    roofCap.scale.set(1.2, 0.45, 0.9);
    roofCap.position.y = tw.height + 0.32;
    tg.add(roofCap);

    root.add(tg);
  }

  // Geodesic glass bio-domes
  for (const dm of specs.biodomes) {
    const dg = new THREE.Group();
    dg.position.set(dm.x, -0.1, dm.z);

    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(dm.domeRadius * 1.04, dm.domeRadius * 1.1, 0.55, 16)),
      marbleMat
    );
    base.position.y = 0.275;
    dg.add(base);

    const shellGeo = trackGeo(new THREE.SphereGeometry(dm.domeRadius, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2));
    const shell = new THREE.Mesh(shellGeo, domeGlassMat);
    shell.position.y = 0.5;
    dg.add(shell);

    const ribs = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(dm.domeRadius * 1.01, 1)),
      domeFrameMat
    );
    ribs.position.y = 0.5;
    ribs.scale.set(1, 0.96, 1);
    dg.add(ribs);

    const innerTree = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(dm.domeRadius * 0.42, dm.domeRadius * 0.85, 8)),
      foliageMat
    );
    innerTree.position.y = 0.5 + dm.domeRadius * 0.42;
    dg.add(innerTree);

    if (addGlowSprite) {
      addGlowSprite(dg, 0, dm.domeRadius * 0.55, 0, '#ffe8aa', dm.domeRadius * 1.7, 0.22);
    }
    root.add(dg);
  }

  // Sleek rotating wind turbines
  const turbineRotors = [];
  for (const tb of specs.turbines) {
    const tg = new THREE.Group();
    tg.position.set(tb.x, -0.1, tb.z);
    tg.lookAt(0, -0.1, 0);

    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.42, tb.mastHeight, 8)),
      turbineWhiteMat
    );
    mast.position.y = tb.mastHeight / 2;
    tg.add(mast);

    const nacelle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.65, 0.55, 1.35)),
      turbineWhiteMat
    );
    nacelle.position.set(0, tb.mastHeight + 0.1, 0.2);
    tg.add(nacelle);

    const rotor = new THREE.Group();
    rotor.position.set(0, tb.mastHeight + 0.1, 0.92);
    rotor.rotation.z = tb.phase;

    const hub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 6)), turbineWhiteMat);
    rotor.add(hub);

    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.28, tb.bladeLength, 0.08));
    for (let bi = 0; bi < 3; bi++) {
      const holder = new THREE.Group();
      holder.rotation.z = (bi / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, turbineWhiteMat);
      blade.position.y = tb.bladeLength / 2;
      holder.add(blade);
      rotor.add(holder);
    }

    tg.add(rotor);
    root.add(tg);
    turbineRotors.push({ rotor, speed: tb.speed });
  }

  // ----- E. Floating Lotus Water Lanterns -----
  const lotusBaseGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.14, 0.08, 8));
  const lotusBaseMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4c9e6c', roughness: 0.72 }));
  const lotusCandleGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));
  const lanternNodes = [];

  for (const ln of specs.lanterns) {
    const lg = new THREE.Group();
    lg.position.set(ln.x, ln.y, ln.z);
    lg.add(new THREE.Mesh(lotusBaseGeo, lotusBaseMat));
    const candle = new THREE.Mesh(
      lotusCandleGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: ln.color }))
    );
    candle.position.y = 0.09;
    lg.add(candle);
    if (addGlowSprite) {
      addGlowSprite(lg, 0, 0.14, 0, ln.color, 0.92, 0.45);
    }
    root.add(lg);
    lanternNodes.push({ group: lg, baseY: ln.y, phase: ln.phase });
  }

  // ----- F. Radiant White Peace Dove Stardust Trail (Oct / Jan-Feb) -----
  const TRAIL_LEN = 36;
  const trailPositions = new Float32Array(TRAIL_LEN * 3);
  const trailColors = new Float32Array(TRAIL_LEN * 3);
  for (let i = 0; i < TRAIL_LEN; i++) {
    trailPositions[i * 3 + 1] = -99; // hidden until dove starts gliding
    const fade = 1 - i / TRAIL_LEN;
    trailColors[i * 3] = 1.0 * fade;
    trailColors[i * 3 + 1] = (0.94 - i * 0.004) * fade;
    trailColors[i * 3 + 2] = (0.76 - i * 0.008) * fade;
  }
  const trailGeo = trackGeo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  const trailPoints = new THREE.Points(
    trailGeo,
    trackMat(new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }))
  );
  root.add(trailPoints);

  let trailAccum = 0;
  let trailPrimed = false;

  function update(t, dt, dovePos) {
    if (rippleNormalTex) {
      rippleNormalTex.offset.x = (rippleNormalTex.offset.x + dt * 0.018) % 1;
      rippleNormalTex.offset.y = (rippleNormalTex.offset.y + dt * 0.012) % 1;
    }

    goldRootMat.emissiveIntensity = 1.35 + Math.sin(t * 2.1) * 0.28;
    tealRootMat.emissiveIntensity = 1.2 + Math.cos(t * 1.8) * 0.25;
    canopyLight.intensity = (isSoftwareGpu ? 2.5 : 3.2) + Math.sin(t * 1.4) * 0.35;

    for (let i = 0; i < turbineRotors.length; i++) {
      turbineRotors[i].rotor.rotation.z += dt * turbineRotors[i].speed;
    }

    for (let i = 0; i < lanternNodes.length; i++) {
      const n = lanternNodes[i];
      n.group.position.y = n.baseY + Math.sin(t * 1.6 + n.phase) * 0.025;
      n.group.rotation.y = t * 0.25 + n.phase;
    }

    if (dovePos) {
      trailAccum += dt;
      if (!trailPrimed || trailAccum >= 0.045) {
        trailAccum = 0;
        const arr = trailGeo.attributes.position.array;
        if (!trailPrimed) {
          for (let i = 0; i < TRAIL_LEN; i++) {
            arr[i * 3] = dovePos.x;
            arr[i * 3 + 1] = dovePos.y;
            arr[i * 3 + 2] = dovePos.z;
          }
          trailPrimed = true;
        } else {
          for (let i = TRAIL_LEN - 1; i > 0; i--) {
            arr[i * 3] = arr[(i - 1) * 3];
            arr[i * 3 + 1] = arr[(i - 1) * 3 + 1] + dt * 0.04;
            arr[i * 3 + 2] = arr[(i - 1) * 3 + 2];
          }
          arr[0] = dovePos.x + Math.sin(t * 5.2) * 0.08;
          arr[1] = dovePos.y + Math.cos(t * 4.1) * 0.05;
          arr[2] = dovePos.z;
        }
        trailGeo.attributes.position.needsUpdate = true;
      }
    }
  }

  function dispose() {
    scene.remove(root);
    disposables.forEach((d) => {
      try { d.dispose?.(); } catch { /* ignore */ }
    });
  }

  return { root, update, dispose, specs };
}
