import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS } from '../src/guide.js';
import { SEED_SPOTS, DISTRICTS, groundHeight } from '../src/worldExpansion.js';
import {
  INNER_CANAL,
  OUTER_LAGOON,
  ECO_CITY_RING,
  BRIDGE_DEFS,
  getBridgeElevation,
  isInWaterBand,
  buildEcoCitySpecs
} from '../src/ecoCityAtmosphere.js';

test('getBridgeElevation elevates all 5 bridges and returns null off-bridge', () => {
  assert.equal(BRIDGE_DEFS.length, 5);
  for (const b of BRIDGE_DEFS) {
    const midR = (b.rStart + b.rEnd) / 2;
    const x = Math.sin(b.angle) * midR;
    const z = Math.cos(b.angle) * midR;
    const elev = getBridgeElevation(x, z);
    assert.ok(elev !== null, `${b.id} bridge center should return elevation`);
    assert.ok(elev > 0.28, `${b.id} midpoint should be arched above water (${elev})`);
    assert.equal(groundHeight(x, z), elev, `groundHeight should match ${b.id} bridge deck`);
  }

  // Station 5 gate sits cleanly on the north bridge at [0, -17.6]
  const gateElev = getBridgeElevation(0, -17.6);
  assert.ok(gateElev !== null && gateElev > 0.15, `gate [0, -17.6] must be supported by north bridge (${gateElev})`);

  // Off-bridge water and dry center return null
  assert.equal(getBridgeElevation(0, 0), null);
  assert.equal(getBridgeElevation(12, 12), null);
});

test('isInWaterBand has ZERO overlap with all 11 STATIONS, 16 SEED_SPOTS, and district centers', () => {
  for (const st of STATIONS) {
    const [x, z] = st.at;
    assert.equal(isInWaterBand(x, z), false, `Station ${st.id} [${x}, ${z}] must not sit in water`);
  }

  for (const s of SEED_SPOTS) {
    assert.equal(isInWaterBand(s.x, s.z), false, `Seed ${s.id} [${s.x}, ${s.z}] must not sit in water`);
  }

  for (const [name, pos] of Object.entries(DISTRICTS)) {
    assert.equal(isInWaterBand(pos.x, pos.z), false, `District ${name} must not sit in water`);
  }

  // Verify canal & lagoon themselves are detected as water away from bridges
  const innerSampleX = Math.sin(0.6) * ((INNER_CANAL.innerR + INNER_CANAL.outerR) / 2);
  const innerSampleZ = Math.cos(0.6) * ((INNER_CANAL.innerR + INNER_CANAL.outerR) / 2);
  assert.equal(isInWaterBand(innerSampleX, innerSampleZ), true);

  const outerSampleX = Math.sin(0.6) * ((OUTER_LAGOON.innerR + OUTER_LAGOON.outerR) / 2);
  const outerSampleZ = Math.cos(0.6) * ((OUTER_LAGOON.innerR + OUTER_LAGOON.outerR) / 2);
  assert.equal(isInWaterBand(outerSampleX, outerSampleZ), true);

  // Confirm cinema pad (r <= 37.0) stays strictly inside OUTER_LAGOON (innerR = 37.3)
  assert.ok(OUTER_LAGOON.innerR > 37.0, 'OUTER_LAGOON must clear the cinema pad');
  // Confirm OUTER_LAGOON (outerR = 42.4) stays strictly inside Manifesto Museum (r = 44.0)
  assert.ok(OUTER_LAGOON.outerR < 44.0, 'OUTER_LAGOON must stay inside the Manifesto Museum ring');
});

test('buildEcoCitySpecs is deterministic and strictly outside Manifesto Museum and Team Lounges', () => {
  const a = buildEcoCitySpecs();
  const b = buildEcoCitySpecs();
  assert.deepEqual(a, b);

  assert.equal(a.towers.length, 14);
  assert.equal(a.biodomes.length, 8);
  assert.equal(a.turbines.length, 10);
  assert.equal(a.lanterns.length, 28);

  const teamLoungeOuterEdge = 53.5 + 3.4; // 56.9
  for (const tw of a.towers) {
    assert.ok(tw.radius >= ECO_CITY_RING.minR && tw.radius > teamLoungeOuterEdge, `${tw.id} too close: ${tw.radius}`);
    assert.ok(tw.height >= 14 && tw.height <= 28);
  }
  for (const dm of a.biodomes) {
    assert.ok(dm.radius >= ECO_CITY_RING.minR && dm.radius > teamLoungeOuterEdge, `${dm.id} too close: ${dm.radius}`);
    assert.ok(dm.domeRadius >= 3.5);
  }
  for (const tb of a.turbines) {
    assert.ok(tb.radius >= 68 && tb.radius <= ECO_CITY_RING.maxR, `${tb.id} out of range: ${tb.radius}`);
    assert.ok(tb.mastHeight >= 22);
  }
  for (const ln of a.lanterns) {
    assert.equal(getBridgeElevation(ln.x, ln.z), null, `Lantern [${ln.x}, ${ln.z}] must not sit on a bridge`);
  }
});
