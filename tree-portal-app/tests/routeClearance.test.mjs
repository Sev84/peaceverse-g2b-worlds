import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS } from '../src/guide.js';
import { LIVE_UI } from '../src/liveUi.js';
import {
  COURTYARD_TREE_CENTERS,
  getStationCameraPos,
  isClearOfGuidedRoute,
  getObstructingCourtyardTreeCenters,
  computeFlyArcControlPoint
} from '../src/routeClearance.js';

test('getObstructingCourtyardTreeCenters flags -80, 0, +80 trees and keeps the other 6 oaks', () => {
  const blocked = getObstructingCourtyardTreeCenters(STATIONS);
  const blockedDegs = blocked.map((c) => c.deg).sort((a, b) => a - b);

  assert.deepEqual(blockedDegs, [-80, 0, 80]);
  assert.equal(COURTYARD_TREE_CENTERS.length - blocked.length, 6);
});

test('kept fern and shrub positions remain clear of all 11 guided-route stations', () => {
  const keptFerns = [];
  for (let i = 0; i < 12; i++) {
    const isInner = i < 8;
    const a = (i / (isInner ? 8 : 4)) * Math.PI * 2 + (isInner ? 0.25 : 0.62);
    const r = isInner ? 3.85 + (i % 2) * 0.25 : 13.8 + (i % 2) * 0.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (isClearOfGuidedRoute(x, z, STATIONS, { spotRadius: 2.8, rayRadius: 2.5 })) {
      keptFerns.push({ i, x, z });
    }
  }
  assert.ok(keptFerns.length > 0, 'Expected some decorative ferns to remain');
  for (const f of keptFerns) {
    assert.equal(
      isClearOfGuidedRoute(f.x, f.z, STATIONS, { spotRadius: 2.8, rayRadius: 2.5 }),
      true,
      `fern #${f.i} obstructs route`
    );
  }
  // Specifically ensure fern#4 near Station 8 (ebulletins) and fern#2 near Stations 1/2/11 are filtered out
  assert.ok(!keptFerns.some((f) => f.i === 4), 'fern #4 near ebulletins must be skipped');
  assert.ok(!keptFerns.some((f) => f.i === 2), 'fern #2 near welcome/tree/finish must be skipped');

  const keptShrubs = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.22;
    const r = 15.1 + (i % 2) * 0.45;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (isClearOfGuidedRoute(x, z, STATIONS, { spotRadius: 3.6, rayRadius: 3.4 })) {
      keptShrubs.push({ i, x, z });
    }
  }
  assert.ok(keptShrubs.length > 0, 'Expected some shrubs to remain');
  assert.ok(!keptShrubs.some((s) => s.i === 0), 'shrub #0 near garden corridor must be skipped');
});

test('computeFlyArcControlPoint curves Station 7 -> Station 8 around the central Tree of Life trunk', () => {
  const card = STATIONS.find((s) => s.id === 'card');
  const eb = STATIONS.find((s) => s.id === 'ebulletins');
  const welcome = STATIONS.find((s) => s.id === 'welcome');
  const tree = STATIONS.find((s) => s.id === 'tree');
  assert.ok(card && eb && welcome && tree);

  const [sx, sz] = getStationCameraPos(card);
  const [ex, ez] = getStationCameraPos(eb);
  const startPos = [sx, 2.3, sz];
  const endPos = [ex, 2.3, ez];

  const ctrl = computeFlyArcControlPoint(startPos, endPos, 4.6);
  assert.ok(Array.isArray(ctrl), 'Expected Bezier control point for card -> ebulletins');

  let minR = Infinity;
  for (let step = 0; step <= 40; step++) {
    const t = step / 40;
    const inv = 1 - t;
    const px = inv * inv * startPos[0] + 2 * inv * t * ctrl[0] + t * t * endPos[0];
    const pz = inv * inv * startPos[2] + 2 * inv * t * ctrl[2] + t * t * endPos[2];
    minR = Math.min(minR, Math.hypot(px, pz));
  }
  assert.ok(minR >= 3.2, `Expected arc to swing well clear of inner trunk/roots (2.58m), got minR=${minR.toFixed(2)}`);
  // Midpoint itself should be safely outside the trunk radius
  const midX = 0.25 * startPos[0] + 0.5 * ctrl[0] + 0.25 * endPos[0];
  const midZ = 0.25 * startPos[2] + 0.5 * ctrl[2] + 0.25 * endPos[2];
  assert.ok(Math.hypot(midX, midZ) >= 4.0, `Expected Bezier midpoint r >= 4.0, got ${Math.hypot(midX, midZ).toFixed(2)}`);

  // Straight clear transition welcome -> tree should return null
  const [wx, wz] = getStationCameraPos(welcome);
  const [tx, tz] = getStationCameraPos(tree);
  assert.equal(computeFlyArcControlPoint([wx, 2.3, wz], [tx, 2.3, tz], 4.6), null);
});

test('all 4 LIVE_UI locales provide a calm non-empty entryHint', () => {
  for (const lang of ['en', 'tr', 'ro', 'uk']) {
    const hint = LIVE_UI[lang]?.entryHint;
    assert.equal(typeof hint, 'string', `${lang}.entryHint must be string`);
    assert.ok(hint.trim().length > 15, `${lang}.entryHint must be informative`);
  }
});
