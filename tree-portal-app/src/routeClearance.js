// Pure 2D/3D sightline clearance helpers for the PEACEVERSE guided route.
// Zero Three.js dependency so unit tests can verify every station directly.

const COURTYARD_TREE_ANGLES_DEG = [-160, -120, -80, -40, 0, 40, 80, 120, 160];
const COURTYARD_TREE_RADIUS = 21.0;

export const COURTYARD_TREE_CENTERS = COURTYARD_TREE_ANGLES_DEG.map((deg) => {
  const rad = (deg * Math.PI) / 180;
  return {
    deg,
    x: Number((Math.sin(rad) * COURTYARD_TREE_RADIUS).toFixed(2)),
    z: Number((Math.cos(rad) * COURTYARD_TREE_RADIUS).toFixed(2))
  };
});

export function getStationCameraPos(st) {
  const [sx, sz] = st.at;
  const look = st.look || [0, 3, 0];
  let dx = look[0] - sx;
  let dz = look[2] - sz;
  const len = Math.hypot(dx, dz);
  if (len < 0.1) {
    dx = 0;
    dz = -1;
  } else {
    dx /= len;
    dz /= len;
  }
  const back = st.back ?? 2.2;
  return [sx - dx * back, sz - dz * back];
}

export function pointToSegmentDist2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 1e-9) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  return Math.hypot(px - (ax + t * abx), pz - (az + t * abz));
}

export function isPointNearStationSightline(
  x,
  z,
  stations = [],
  { spotRadius = 2.6, rayRadius = 2.5, lookMaxDist = 14 } = {}
) {
  for (const st of stations) {
    if (!st || !Array.isArray(st.at)) continue;
    const [camX, camZ] = getStationCameraPos(st);
    const [atX, atZ] = st.at;
    if (Math.hypot(x - camX, z - camZ) < spotRadius) return true;
    if (Math.hypot(x - atX, z - atZ) < spotRadius) return true;

    const look = st.look || [0, 3, 0];
    const lx = look[0] - camX;
    const lz = look[2] - camZ;
    const dist = Math.hypot(lx, lz);
    const segLen = Math.min(dist, lookMaxDist);
    if (dist > 1e-4) {
      const endX = camX + (lx / dist) * segLen;
      const endZ = camZ + (lz / dist) * segLen;
      if (pointToSegmentDist2D(x, z, camX, camZ, endX, endZ) < rayRadius) {
        return true;
      }
    }
  }
  return false;
}

export function isClearOfGuidedRoute(x, z, stations = [], opts = {}) {
  if (isPointNearStationSightline(x, z, stations, opts)) return false;

  // South welcome bridge exit corridor
  if (Math.abs(x) < 3.6 && z >= 14.5 && z <= 23.0) return false;
  // East / West bridge corridors
  if (Math.abs(z - 2.0) < 3.2 && Math.abs(x) >= 14.5 && Math.abs(x) <= 23.0) return false;

  return true;
}

export function getObstructingCourtyardTreeCenters(stations = [], clearRadius = 4.5) {
  return COURTYARD_TREE_CENTERS.filter(
    (c) => !isClearOfGuidedRoute(c.x, c.z, stations, {
      spotRadius: clearRadius,
      rayRadius: clearRadius,
      lookMaxDist: 16
    })
  );
}

export function computeFlyArcControlPoint(startPos, endPos, trunkRadius = 4.6) {
  if (!Array.isArray(startPos) || !Array.isArray(endPos)) return null;
  const [sx, sy, sz] = startPos;
  const [ex, ey, ez] = endPos;
  const startR = Math.hypot(sx, sz);
  const endR = Math.hypot(ex, ez);
  const segLen = Math.hypot(ex - sx, ez - sz);
  if (startR <= 2.2 || endR <= 2.2 || segLen <= 2.0) return null;

  const distToOrigin = pointToSegmentDist2D(0, 0, sx, sz, ex, ez);
  if (distToOrigin >= trunkRadius) return null;

  // Perpendicular unit vector in XZ plane
  let nx = -(ez - sz) / segLen;
  let nz = (ex - sx) / segLen;
  const midX = (sx + ex) * 0.5;
  const midZ = (sz + ez) * 0.5;
  const midLen = Math.hypot(midX, midZ);
  if (midLen > 0.05) {
    // Choose the side on which the segment midpoint already lies
    if (nx * midX + nz * midZ < 0) {
      nx = -nx;
      nz = -nz;
    }
  } else {
    // Segment passes directly through (0, 0): curve toward south (0, +1)
    if (nz < 0 || (Math.abs(nz) < 1e-4 && nx < 0)) {
      nx = -nx;
      nz = -nz;
    }
  }

  const arcRadius = trunkRadius + 3.9;
  return [
    Number((nx * arcRadius).toFixed(3)),
    Number((Math.max(sy, ey) + 0.5).toFixed(3)),
    Number((nz * arcRadius).toFixed(3))
  ];
}
