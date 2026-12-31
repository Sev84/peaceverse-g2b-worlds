import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt; charset=utf-8',
  '.pdf': 'application/pdf',
  '.apk': 'application/vnd.android.package-archive'
};

const NO_CACHE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.webmanifest']);

const REDIRECTS = new Map([
  ['/experience.html', 'https://sev84.github.io/peaceverse-g2b-worlds/experience.html'],
  ['/tree-lab/regen.html', 'https://sev84.github.io/peaceverse-g2b-worlds/tree-lab/regen.html'],
  ['/resources.html', 'https://sev84.github.io/peaceverse-g2b-worlds/resources.html']
]);

// Lightweight live presence, visitor log & ranking (in-memory companion to Firestore directory)
const VALID_SCHOOLS = new Set([
  'İstanbul TOKİ Kayaşehir Mesleki ve Teknik Anadolu Lisesi',
  'İstanbul Silivri Yusuf Sarıbekir Mesleki ve Teknik Anadolu Lisesi',
  'Samsun Canik Borsa İstanbul Anadolu Lisesi',
  'Türkiye STEMCYCLE Partner Vocational / High School',
  'Liceul Teoretic “Aurel Vlaicu”',
  'Romania STEMCYCLE Partner School',
  'Ripky Lyceum of the Ripky Settlement Council',
  'Guest / International Partner School'
]);
const VALID_COUNTRIES = new Set(['TR', 'RO', 'UA', 'INT']);
const VALID_AVATARS = new Set(['drop', 'sprout', 'sensor', 'cycle', 'rain', 'builder', 'scientist', 'guardian']);
const VALID_ROLES = new Set(['detective', 'engineer', 'designer', 'architect']);
const VALID_MODELS = new Set([
  'solar_tree', 'rain_collector', 'wind_turbine', 'green_bench',
  'water_sensor', 'eco_gazebo', 'recycle_hub', 'idea_board'
]);
const VALID_ACTIVITY_TYPES = new Set(['water_lab', 'rain_garden', 'solar_hub', 'eco_expo', 'team_workshop']);
// Dedicated open Rear Eco-Build Park plots behind the city (clear of all buildings maxZ=34.0)
const ACTIVITY_PLOTS = [
  { id: 'P1', x: -24, z: 42, r: 4.2, zoneIndex: 0, rentCost: 20, label: { en: 'Circular Water Workspace', tr: 'Döngüsel Su Çalışma Alanı', ro: 'Parcelă Apă Circulară', uk: 'Ділянка кругової води' } },
  { id: 'P2', x: -12, z: 42, r: 4.2, zoneIndex: 1, rentCost: 20, label: { en: 'Smart Lab Workspace', tr: 'Akıllı Su Lab Alanı', ro: 'Parcelă Lab Inteligent', uk: 'Ділянка розумної лаб.' } },
  { id: 'P3', x: 0, z: 42, r: 4.2, zoneIndex: 2, rentCost: 30, label: { en: 'Central Eco-Studio Plot', tr: 'Merkez Eko-Atölye Alanı', ro: 'Parcelă Studio Central', uk: 'Центральна еко-студія' } },
  { id: 'P4', x: 12, z: 42, r: 4.2, zoneIndex: 3, rentCost: 20, label: { en: 'Circular Materials Plot', tr: 'Döngüsel Malzeme Alanı', ro: 'Parcelă Materiale', uk: 'Ділянка матеріалів' } },
  { id: 'P5', x: 24, z: 42, r: 4.2, zoneIndex: 4, rentCost: 25, label: { en: 'Smart Irrigation Plot', tr: 'Akıllı Sulama Alanı', ro: 'Parcelă Irigare', uk: 'Ділянка зрошення' } },
  { id: 'P6', x: -12, z: 50.5, r: 4.2, zoneIndex: 5, rentCost: 25, label: { en: 'Rain Garden Workspace', tr: 'Yağmur Bahçesi Alanı', ro: 'Parcelă Grădină Ploaie', uk: 'Дощовий сад' } },
  { id: 'P7', x: 12, z: 50.5, r: 4.2, zoneIndex: 6, rentCost: 20, label: { en: 'Regenerative Park Plot', tr: 'Yenileyici Park Alanı', ro: 'Parcelă Regenerativă', uk: 'Відновлювальний парк' } }
];
const PLOT_BY_ID = new Map(ACTIVITY_PLOTS.map((p) => [p.id, p]));
const PLOT_LEASE_MS = 30 * 60 * 1000;
const COLLAB_PEER_TTL_MS = 90 * 1000;
const SID_RE = /^[a-zA-Z0-9_-]{8,48}$/;
const PRESENCE_TTL_MS = 90 * 1000;
const presence = new Map();
const recentVisitors = new Map();
const rateBuckets = new Map();
const collabPeers = new Map();
const rentedPlots = new Map();
const placedObjects = [];
const suggestions = [];
const chatMessages = [];
const chatCooldowns = new Map();
const sseClients = new Set();
let lastPeersBroadcastAt = 0;
let pendingPeersTimer = null;
let collabSeq = 1;
let totalVisits = 0;
let todayKeyStr = new Date().toISOString().slice(0, 10);
let todayVisits = 0;

function checkRate(ip) {
  const now = Date.now();
  if (rateBuckets.size > 200) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now - v.start > 60000) rateBuckets.delete(k);
    }
  }
  const prev = rateBuckets.get(ip);
  if (!prev || now - prev.start > 60000) {
    rateBuckets.set(ip, { start: now, n: 1 });
    return true;
  }
  prev.n += 1;
  return prev.n <= 180;
}

function cleanText(val, maxLen) {
  return String(val || '')
    .replace(/@/g, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b\d{6,}\b/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
    .trim();
}

function publicPeerId(sid) {
  let h = 2166136261;
  for (let i = 0; i < sid.length; i++) {
    h ^= sid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'p' + (h >>> 0).toString(36);
}

function hubKeyForSchool(country, school) {
  const s = String(school || '');
  if (s.includes('Kayaşehir') || s.includes('Silivri')) return 'istanbul';
  if (s.includes('Canik')) return 'samsun';
  if (s.includes('Aurel Vlaicu') || s.includes('Romania')) return 'ro_breaza';
  if (s.includes('Ripky')) return 'ua_ripky';
  if (country === 'TR') return 'tr_other';
  if (country === 'RO') return 'ro_breaza';
  if (country === 'UA') return 'ua_ripky';
  return 'intl';
}

function prunePresence() {
  const cutoff = Date.now() - PRESENCE_TTL_MS;
  for (const [k, v] of presence.entries()) {
    if (v.lastSeen < cutoff) presence.delete(k);
  }
  const peerCutoff = Date.now() - COLLAB_PEER_TTL_MS;
  for (const [k, v] of collabPeers.entries()) {
    if (v.lastSeen < peerCutoff) collabPeers.delete(k);
  }
  const now = Date.now();
  for (const [plotId, lease] of rentedPlots.entries()) {
    if (lease.expiresAt <= now) rentedPlots.delete(plotId);
  }
}

function buildWorldMapSummary() {
  prunePresence();
  const out = {
    istanbul: { online: 0, visitors: 0 },
    samsun: { online: 0, visitors: 0 },
    tr_other: { online: 0, visitors: 0 },
    ro_breaza: { online: 0, visitors: 0 },
    ua_ripky: { online: 0, visitors: 0 },
    intl: { online: 0, visitors: 0 }
  };
  for (const u of presence.values()) {
    const k = hubKeyForSchool(u.country, u.school);
    out[k].online += 1;
  }
  for (const v of recentVisitors.values()) {
    const k = hubKeyForSchool(v.country, v.school);
    out[k].visitors += 1;
  }
  return out;
}

function publicPlots() {
  prunePresence();
  return ACTIVITY_PLOTS.map((p) => {
    const lease = rentedPlots.get(p.id) || null;
    if (!lease) return { ...p, rented: false, lease: null };
    const { ownerSidHash, ...pubLease } = lease;
    return { ...p, rented: true, lease: pubLease };
  });
}

function publicPeers() {
  prunePresence();
  return Array.from(collabPeers.values()).map(({ sid, ...pub }) => pub);
}

function publicObjects() {
  return placedObjects.map(({ ownerSidHash, ...pub }) => pub);
}

function buildCollabSnapshot() {
  return {
    peers: publicPeers(),
    plots: publicPlots(),
    objects: publicObjects(),
    suggestions: suggestions.slice(-80),
    chat: chatMessages.slice(-60),
    worldMap: buildWorldMapSummary(),
    ts: Date.now()
  };
}

function broadcastCollab(event, data) {
  if (!sseClients.size) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function schedulePeersBroadcast() {
  const now = Date.now();
  const delta = now - lastPeersBroadcastAt;
  if (delta >= 240) {
    lastPeersBroadcastAt = now;
    broadcastCollab('peers', { peers: publicPeers(), worldMap: buildWorldMapSummary(), ts: now });
  } else if (!pendingPeersTimer) {
    pendingPeersTimer = setTimeout(() => {
      pendingPeersTimer = null;
      lastPeersBroadcastAt = Date.now();
      broadcastCollab('peers', { peers: publicPeers(), worldMap: buildWorldMapSummary(), ts: lastPeersBroadcastAt });
    }, 250 - delta);
  }
}

setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': ping\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 20000).unref();

function readJsonBody(req, maxBytes = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('body_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('invalid_json'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

// Standardized educational regenerative impact factors per learning zone (01-07)
// Model estimate derived deterministically from validated explorer progress (never raw client claims)
const ZONE_IMPACT = [
  { id: 'circular_water', waterL: 420, carbonKg: 0.35 },
  { id: 'smart_water', waterL: 310, carbonKg: 0.28 },
  { id: 'water_careers', waterL: 140, carbonKg: 0.22 },
  { id: 'circular_materials', waterL: 260, carbonKg: 1.15 },
  { id: 'smart_irrigation', waterL: 540, carbonKg: 0.45 },
  { id: 'rain_garden', waterL: 680, carbonKg: 0.62 },
  { id: 'regenerative_building', waterL: 390, carbonKg: 1.43 }
];

function computeImpactForMaskOrCount(zoneMask, zonesDone) {
  let mask = 0;
  if (Number.isInteger(zoneMask) && zoneMask >= 0 && zoneMask <= 127) {
    mask = zoneMask;
  } else {
    const n = Math.max(0, Math.min(7, Math.floor(Number(zonesDone) || 0)));
    for (let i = 0; i < n; i++) mask |= (1 << i);
  }
  let waterL = 0;
  let carbonKg = 0;
  for (let i = 0; i < ZONE_IMPACT.length; i++) {
    if (mask & (1 << i)) {
      waterL += ZONE_IMPACT[i].waterL;
      carbonKg += ZONE_IMPACT[i].carbonKg;
    }
  }
  return { waterL, carbonKg: Number(carbonKg.toFixed(2)), mask };
}

function buildServerStats() {
  prunePresence();
  const onlineList = Array.from(presence.values())
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 80)
    .map(({ sid, ...pub }) => pub);
  const visitors = Array.from(recentVisitors.values())
    .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))
    .slice(0, 100);
  const leaderboard = Array.from(recentVisitors.values())
    .sort((a, b) => (b.score || 0) - (a.score || 0) || (b.zonesDone || 0) - (a.zonesDone || 0))
    .slice(0, 50);

  const zoneCounts = [0, 0, 0, 0, 0, 0, 0];
  let onlineWaterL = 0;
  let onlineCarbonKg = 0;
  for (const u of onlineList) {
    if (Number.isInteger(u.zoneIndex) && u.zoneIndex >= 0 && u.zoneIndex <= 6) {
      zoneCounts[u.zoneIndex] += 1;
    }
    const imp = computeImpactForMaskOrCount(u.zoneMask, u.zonesDone);
    onlineWaterL += imp.waterL;
    onlineCarbonKg += imp.carbonKg;
  }

  let totalWaterL = 0;
  let totalCarbonKg = 0;
  const schoolMap = new Map();
  for (const v of recentVisitors.values()) {
    const imp = computeImpactForMaskOrCount(v.zoneMask, v.zonesDone);
    totalWaterL += imp.waterL;
    totalCarbonKg += imp.carbonKg;
    const key = v.school || 'Guest / International Partner School';
    const cur = schoolMap.get(key) || { school: key, country: v.country || 'INT', totalScore: 0, explorers: 0, zonesDone: 0, waterSavedL: 0, carbonSavedKg: 0 };
    cur.totalScore += Number(v.score) || 0;
    cur.explorers += 1;
    cur.zonesDone += Number(v.zonesDone) || 0;
    cur.waterSavedL += imp.waterL;
    cur.carbonSavedKg = Number((cur.carbonSavedKg + imp.carbonKg).toFixed(2));
    schoolMap.set(key, cur);
  }
  const schoolTotals = Array.from(schoolMap.values()).sort((a, b) => b.totalScore - a.totalScore || b.explorers - a.explorers);
  const perExplorerWaterL = recentVisitors.size ? Math.round(totalWaterL / recentVisitors.size) : 0;
  const perExplorerCarbonKg = recentVisitors.size ? Number((totalCarbonKg / recentVisitors.size).toFixed(2)) : 0;

  return {
    onlineCount: onlineList.length,
    online: onlineList,
    zoneCounts,
    totalVisits,
    todayVisits: todayKeyStr === new Date().toISOString().slice(0, 10) ? todayVisits : 0,
    explorersCount: recentVisitors.size,
    recent: visitors,
    leaderboard,
    schoolTotals,
    worldMap: buildWorldMapSummary(),
    liveFootprint: {
      waterSavedL: totalWaterL,
      carbonSavedKg: Number(totalCarbonKg.toFixed(2)),
      onlineWaterL,
      onlineCarbonKg: Number(onlineCarbonKg.toFixed(2)),
      perExplorerWaterL,
      perExplorerCarbonKg,
      activeRateWaterLPerMin: Number((onlineList.length * 4.6 + zoneCounts[5] * 2.4 + zoneCounts[4] * 1.9 + zoneCounts[0] * 1.5).toFixed(1)),
      activeRateCarbonKgPerHr: Number((onlineList.length * 0.14 + zoneCounts[6] * 0.18 + zoneCounts[3] * 0.15 + zoneCounts[5] * 0.08).toFixed(2)),
      modelTick: Date.now(),
      zoneImpact: ZONE_IMPACT
    }
  };
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const method = req.method || 'GET';
  let pathname = '/';
  try {
    const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();

  // ---- Real-Time Collaborative 3D Hub (SSE + REST) ----
  if (pathname === '/api/collab/stream' && method === 'GET') {
    if (sseClients.size >= 250) {
      sendJson(res, 503, { error: 'too_many_clients' });
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(`event: snapshot\ndata: ${JSON.stringify(buildCollabSnapshot())}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    req.on('error', () => sseClients.delete(res));
    return;
  }

  if (pathname === '/api/collab/state' && method === 'GET') {
    sendJson(res, 200, buildCollabSnapshot());
    return;
  }

  if (pathname === '/api/collab/pose' && method === 'POST') {
    if (!checkRate(clientIp)) {
      sendJson(res, 429, { error: 'rate_limited' });
      return;
    }
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    if (!SID_RE.test(sid)) { sendJson(res, 400, { error: 'invalid_sid' }); return; }
    const now = Date.now();
    const id = publicPeerId(sid);
    const username = cleanText(body?.username, 24) || 'Guest';
    const firstNameInitial = cleanText(body?.firstNameInitial, 30) || username;
    const country = VALID_COUNTRIES.has(body?.country) ? body.country : 'INT';
    const avatarId = VALID_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop';
    const role = VALID_ROLES.has(body?.role) ? body.role : 'detective';
    const school = VALID_SCHOOLS.has(body?.school) ? body.school : 'Guest / International Partner School';
    const x = Math.max(-38, Math.min(38, Number(body?.x) || 0));
    const y = Math.max(0, Math.min(40, Number(body?.y) || 2.12));
    const z = Math.max(-35, Math.min(56, Number(body?.z) || -30));
    const yaw = Number.isFinite(Number(body?.yaw)) ? Number(body.yaw) : 0;
    const score = Math.max(0, Math.min(280, Math.floor(Number(body?.score) || 0)));
    const bonusScore = Math.max(0, Math.min(5000, Math.floor(Number(body?.bonusScore) || 0)));
    const zonesDone = Math.max(0, Math.min(7, Math.floor(Number(body?.zonesDone) || 0)));
    const zoneIndex = Number.isInteger(body?.zoneIndex) && body.zoneIndex >= -1 && body.zoneIndex <= 6 ? body.zoneIndex : -1;
    const rentedPlotId = PLOT_BY_ID.has(body?.rentedPlotId) ? body.rentedPlotId : '';
    const guest = Boolean(body?.guest);

    if (collabPeers.has(sid) || collabPeers.size < 120) {
      collabPeers.set(sid, {
        sid, id, username, firstNameInitial, country, school, avatarId, role,
        x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(2)),
        zoneIndex, score, bonusScore, rentedPlotId, guest, lastSeen: now
      });
    }
    if (presence.has(sid) || presence.size < 300) {
      const prev = presence.get(sid);
      presence.set(sid, {
        sid, id, username, firstNameInitial, avatarId, country, school,
        score: Math.max(prev?.score || 0, score),
        zonesDone: Math.max(prev?.zonesDone || 0, zonesDone),
        zoneIndex,
        zoneMask: prev?.zoneMask ?? 0,
        waterSavedL: prev?.waterSavedL ?? 0,
        carbonSavedKg: prev?.carbonSavedKg ?? 0,
        guest,
        lastSeen: now
      });
    }
    schedulePeersBroadcast();
    sendJson(res, 200, { ok: true, you: id, peerCount: collabPeers.size });
    return;
  }

  if (pathname === '/api/collab/plot/rent' && method === 'POST') {
    if (!checkRate(clientIp)) { sendJson(res, 429, { error: 'rate_limited' }); return; }
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const plotId = String(body?.plotId || '');
    const plot = PLOT_BY_ID.get(plotId);
    if (!SID_RE.test(sid) || !plot) { sendJson(res, 400, { error: 'invalid_plot_or_sid' }); return; }
    prunePresence();
    const ownerHash = publicPeerId(sid);
    const existing = rentedPlots.get(plotId);
    if (existing && existing.ownerSidHash !== ownerHash) {
      sendJson(res, 409, { error: 'plot_already_rented', lease: existing.activityTitle });
      return;
    }
    const availablePoints = Math.max(0, Math.floor(Number(body?.availablePoints) || 0));
    if (!existing && availablePoints < plot.rentCost) {
      sendJson(res, 400, { error: 'insufficient_points', required: plot.rentCost });
      return;
    }
    const username = cleanText(body?.username, 24) || 'Guest';
    const country = VALID_COUNTRIES.has(body?.country) ? body.country : 'INT';
    const school = VALID_SCHOOLS.has(body?.school) ? body.school : 'Guest / International Partner School';
    const avatarId = VALID_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop';
    const activityTitle = cleanText(body?.activityTitle, 60) || plot.label.en;
    const activityType = VALID_ACTIVITY_TYPES.has(body?.activityType) ? body.activityType : 'water_lab';
    const note = cleanText(body?.note, 140);
    const now = Date.now();
    rentedPlots.set(plotId, {
      ownerId: ownerHash,
      ownerSidHash: ownerHash,
      username,
      country,
      school,
      avatarId,
      activityTitle,
      activityType,
      note,
      doubleMultiplier: 2,
      rentedAt: now,
      expiresAt: now + PLOT_LEASE_MS
    });
    const sysMsg = {
      id: `m${collabSeq++}`,
      ownerId: 'system',
      username: 'REGEN',
      country,
      school: '',
      avatarId: 'cycle',
      text: `🏷️ @${username} → ${plotId} (${activityTitle}) · 2× PUAN AKTİF!`,
      system: true,
      ts: now
    };
    chatMessages.push(sysMsg);
    while (chatMessages.length > 60) chatMessages.shift();
    broadcastCollab('plots', { plots: publicPlots(), ts: now });
    broadcastCollab('chat', { messages: chatMessages.slice(-60), latest: sysMsg, ts: now });
    sendJson(res, 200, {
      ok: true,
      plotId,
      cost: existing ? 0 : plot.rentCost,
      alreadyOwned: Boolean(existing),
      doubleMultiplier: 2,
      plots: publicPlots()
    });
    return;
  }

  if (pathname === '/api/collab/plot/release' && method === 'POST') {
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const plotId = String(body?.plotId || '');
    if (!SID_RE.test(sid) || !PLOT_BY_ID.has(plotId)) { sendJson(res, 400, { error: 'invalid_request' }); return; }
    const lease = rentedPlots.get(plotId);
    if (lease && lease.ownerSidHash === publicPeerId(sid)) {
      rentedPlots.delete(plotId);
      broadcastCollab('plots', { plots: publicPlots(), ts: Date.now() });
    }
    sendJson(res, 200, { ok: true, plots: publicPlots() });
    return;
  }

  if (pathname === '/api/collab/build' && method === 'POST') {
    if (!checkRate(clientIp)) { sendJson(res, 429, { error: 'rate_limited' }); return; }
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const modelType = String(body?.modelType || '');
    if (!SID_RE.test(sid) || !VALID_MODELS.has(modelType)) { sendJson(res, 400, { error: 'invalid_model_or_sid' }); return; }
    prunePresence();
    const ownerHash = publicPeerId(sid);
    const plotId = PLOT_BY_ID.has(body?.plotId) ? body.plotId : '';
    const plot = plotId ? PLOT_BY_ID.get(plotId) : null;
    const activeLease = plotId ? rentedPlots.get(plotId) : null;
    const isDouble = Boolean(activeLease);
    let x = Math.max(-36, Math.min(36, Number(body?.x) || 0));
    let z = Math.max(-33, Math.min(55, Number(body?.z) || 42));
    if (plot) {
      const countInPlot = placedObjects.filter((o) => o.plotId === plotId).length;
      const angle = (countInPlot * 1.25) % (Math.PI * 2);
      const radius = countInPlot === 0 ? 0.55 : Math.min(plot.r - 0.85, 2.15 + (countInPlot % 2) * 0.85);
      x = plot.x + Math.cos(angle) * radius;
      z = plot.z + Math.sin(angle) * radius;
    }
    const username = cleanText(body?.username, 24) || 'Guest';
    const country = VALID_COUNTRIES.has(body?.country) ? body.country : 'INT';
    const school = VALID_SCHOOLS.has(body?.school) ? body.school : 'Guest / International Partner School';
    const avatarId = VALID_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop';
    const suggestion = cleanText(body?.suggestion, 140);
    const now = Date.now();
    const obj = {
      id: `o${collabSeq++}`,
      ownerId: ownerHash,
      ownerSidHash: ownerHash,
      username,
      country,
      school,
      avatarId,
      modelType,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rotationY: Number(((Number(body?.rotationY) || 0) % (Math.PI * 2)).toFixed(2)),
      plotId,
      suggestion,
      doubleAwarded: isDouble,
      ts: now
    };
    placedObjects.push(obj);
    while (placedObjects.length > 120) placedObjects.shift();

    if (suggestion.length >= 2) {
      suggestions.push({
        id: `s${collabSeq++}`,
        ownerId: ownerHash,
        username,
        country,
        school,
        avatarId,
        text: suggestion,
        plotId,
        zoneIndex: plot ? plot.zoneIndex : -1,
        doubleAwarded: isDouble,
        ts: now
      });
      while (suggestions.length > 80) suggestions.shift();
      broadcastCollab('suggestions', { suggestions: suggestions.slice(-80), ts: now });
    }
    const { ownerSidHash, ...pubObj } = obj;
    const pointsAwarded = isDouble ? 30 : 15;
    broadcastCollab('objects', { objects: publicObjects(), latest: pubObj, ts: now });
    sendJson(res, 200, { ok: true, object: pubObj, pointsAwarded, doubleAwarded: isDouble });
    return;
  }

  if (pathname === '/api/collab/build/move' && method === 'POST') {
    if (!checkRate(clientIp)) { sendJson(res, 429, { error: 'rate_limited' }); return; }
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const id = String(body?.id || '');
    if (!SID_RE.test(sid) || !id) { sendJson(res, 400, { error: 'invalid_request' }); return; }
    const ownerHash = publicPeerId(sid);
    const obj = placedObjects.find((o) => o.id === id);
    if (!obj) { sendJson(res, 404, { error: 'not_found' }); return; }
    const plot = obj.plotId ? PLOT_BY_ID.get(obj.plotId) : null;
    const lease = obj.plotId ? rentedPlots.get(obj.plotId) : null;
    const canMove = obj.ownerSidHash === ownerHash || (lease && lease.ownerSidHash === ownerHash);
    if (!canMove) { sendJson(res, 403, { error: 'not_owner' }); return; }
    let nx = Number(body?.x);
    let nz = Number(body?.z);
    if (!Number.isFinite(nx) || !Number.isFinite(nz)) { sendJson(res, 400, { error: 'invalid_coords' }); return; }
    if (plot) {
      const dx = nx - plot.x;
      const dz = nz - plot.z;
      const maxR = Math.max(0.8, plot.r - 0.55);
      const dist = Math.hypot(dx, dz);
      if (dist > maxR && dist > 1e-5) {
        nx = plot.x + (dx / dist) * maxR;
        nz = plot.z + (dz / dist) * maxR;
      }
    } else {
      nx = Math.max(-36, Math.min(36, nx));
      nz = Math.max(-33, Math.min(55, nz));
    }
    obj.x = Number(nx.toFixed(2));
    obj.z = Number(nz.toFixed(2));
    obj.updatedAt = Date.now();
    const { ownerSidHash, ...pubObj } = obj;
    broadcastCollab('object_moved', { object: pubObj, objects: publicObjects(), ts: obj.updatedAt });
    sendJson(res, 200, { ok: true, object: pubObj });
    return;
  }

  if (pathname === '/api/collab/build/delete' && method === 'POST') {
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const id = String(body?.id || '');
    if (!SID_RE.test(sid) || !id) { sendJson(res, 400, { error: 'invalid_request' }); return; }
    const ownerHash = publicPeerId(sid);
    const idx = placedObjects.findIndex((o) => o.id === id && o.ownerSidHash === ownerHash);
    if (idx >= 0) {
      placedObjects.splice(idx, 1);
      broadcastCollab('objects', { objects: publicObjects(), ts: Date.now() });
    }
    sendJson(res, 200, { ok: true, objects: publicObjects() });
    return;
  }

  if (pathname === '/api/collab/suggest' && method === 'POST') {
    if (!checkRate(clientIp)) { sendJson(res, 429, { error: 'rate_limited' }); return; }
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const text = cleanText(body?.text, 160);
    if (!SID_RE.test(sid) || text.length < 2) { sendJson(res, 400, { error: 'invalid_suggestion' }); return; }
    prunePresence();
    const plotId = PLOT_BY_ID.has(body?.plotId) ? body.plotId : '';
    const isDouble = Boolean(plotId && rentedPlots.get(plotId));
    const zoneIndex = Number.isInteger(body?.zoneIndex) && body.zoneIndex >= -1 && body.zoneIndex <= 6 ? body.zoneIndex : -1;
    const now = Date.now();
    const item = {
      id: `s${collabSeq++}`,
      ownerId: publicPeerId(sid),
      username: cleanText(body?.username, 24) || 'Guest',
      country: VALID_COUNTRIES.has(body?.country) ? body.country : 'INT',
      school: VALID_SCHOOLS.has(body?.school) ? body.school : 'Guest / International Partner School',
      avatarId: VALID_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop',
      text,
      plotId,
      zoneIndex,
      doubleAwarded: isDouble,
      ts: now
    };
    suggestions.push(item);
    while (suggestions.length > 80) suggestions.shift();
    broadcastCollab('suggestions', { suggestions: suggestions.slice(-80), latest: item, ts: now });
    sendJson(res, 200, { ok: true, item, pointsAwarded: isDouble ? 20 : 10, doubleAwarded: isDouble });
    return;
  }

  if (pathname === '/api/collab/chat' && method === 'POST') {
    if (!checkRate(clientIp)) { sendJson(res, 429, { error: 'rate_limited' }); return; }
    let body;
    try { body = await readJsonBody(req); } catch { sendJson(res, 400, { error: 'bad_request' }); return; }
    const sid = String(body?.sid || '');
    const text = cleanText(body?.text, 160);
    if (!SID_RE.test(sid) || text.length < 1) { sendJson(res, 400, { error: 'invalid_message' }); return; }
    const now = Date.now();
    const lastChat = chatCooldowns.get(sid) || 0;
    if (now - lastChat < 900) { sendJson(res, 429, { error: 'chat_cooldown' }); return; }
    chatCooldowns.set(sid, now);
    if (chatCooldowns.size > 300) {
      for (const [k, t] of chatCooldowns.entries()) {
        if (now - t > 60000) chatCooldowns.delete(k);
      }
    }
    const message = {
      id: `m${collabSeq++}`,
      ownerId: publicPeerId(sid),
      username: cleanText(body?.username, 24) || 'Guest',
      country: VALID_COUNTRIES.has(body?.country) ? body.country : 'INT',
      school: VALID_SCHOOLS.has(body?.school) ? body.school : 'Guest / International Partner School',
      avatarId: VALID_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop',
      text,
      system: false,
      ts: now
    };
    chatMessages.push(message);
    while (chatMessages.length > 60) chatMessages.shift();
    broadcastCollab('chat', { messages: chatMessages.slice(-60), latest: message, ts: now });
    sendJson(res, 200, { ok: true, message });
    return;
  }

  if (pathname === '/api/live/stats' && method === 'GET') {
    sendJson(res, 200, buildServerStats());
    return;
  }

  if (pathname === '/api/live/heartbeat' && method === 'POST') {
    if (!checkRate(clientIp)) {
      sendJson(res, 429, { error: 'rate_limited' });
      return;
    }
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      sendJson(res, 400, { error: 'bad_request' });
      return;
    }
    const sid = String(body?.sid || '');
    if (!SID_RE.test(sid)) {
      sendJson(res, 400, { error: 'invalid_sid' });
      return;
    }
    prunePresence();
    const now = Date.now();
    const todayNow = new Date(now).toISOString().slice(0, 10);
    if (todayNow !== todayKeyStr) {
      todayKeyStr = todayNow;
      todayVisits = 0;
    }
    const id = publicPeerId(sid);
    const username = cleanText(body?.username, 24) || 'Guest';
    const firstNameInitial = cleanText(body?.firstNameInitial, 30) || username;
    const country = VALID_COUNTRIES.has(body?.country) ? body.country : 'INT';
    const avatarId = VALID_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop';
    const school = VALID_SCHOOLS.has(body?.school) ? body.school : 'Guest / International Partner School';
    const score = Math.max(0, Math.min(280, Math.floor(Number(body?.score) || 0)));
    const zonesDone = Math.max(0, Math.min(7, Math.floor(Number(body?.zonesDone) || 0)));
    const rawZoneIndex = body?.zoneIndex;
    const zoneIndex = Number.isInteger(rawZoneIndex) && rawZoneIndex >= -1 && rawZoneIndex <= 6 ? rawZoneIndex : -1;
    const rawMask = body?.zoneMask;
    const zoneMask = Number.isInteger(rawMask) && rawMask >= 0 && rawMask <= 127 ? rawMask : null;
    const computedImpact = computeImpactForMaskOrCount(zoneMask, zonesDone);
    const guest = Boolean(body?.guest);

    const prevOnline = presence.get(sid);
    if (prevOnline || presence.size < 300) {
      presence.set(sid, {
        sid,
        id,
        username,
        firstNameInitial,
        avatarId,
        country,
        school,
        score,
        zonesDone,
        zoneIndex,
        zoneMask: computedImpact.mask,
        waterSavedL: computedImpact.waterL,
        carbonSavedKg: computedImpact.carbonKg,
        guest,
        lastSeen: now
      });
    }

    const visitorKey = `${username.toLowerCase()}|${school}`;
    const prevVisitor = recentVisitors.get(visitorKey);
    if (!prevOnline) {
      totalVisits += 1;
      todayVisits += 1;
    }
    const mergedMask = (prevVisitor?.zoneMask || 0) | computedImpact.mask;
    const mergedImpact = computeImpactForMaskOrCount(mergedMask, Math.max(prevVisitor?.zonesDone || 0, zonesDone));
    if (prevVisitor || recentVisitors.size < 200) {
      recentVisitors.set(visitorKey, {
        id,
        username,
        firstNameInitial,
        avatarId,
        country,
        school,
        score: Math.max(prevVisitor?.score || 0, score),
        zonesDone: Math.max(prevVisitor?.zonesDone || 0, zonesDone),
        lastZone: zoneIndex >= 0 ? zoneIndex : (prevVisitor?.lastZone ?? -1),
        zoneMask: mergedImpact.mask,
        waterSavedL: mergedImpact.waterL,
        carbonSavedKg: mergedImpact.carbonKg,
        guest,
        visits: prevVisitor ? prevVisitor.visits + (prevOnline ? 0 : 1) : 1,
        firstSeen: prevVisitor?.firstSeen || now,
        lastSeen: now
      });
    }
    const stats = buildServerStats();
    sendJson(res, 200, {
      ok: true,
      you: id,
      count: stats.onlineCount,
      online: stats.online,
      zoneCounts: stats.zoneCounts,
      totalVisits: stats.totalVisits,
      todayVisits: stats.todayVisits,
      worldMap: stats.worldMap,
      liveFootprint: stats.liveFootprint
    });
    return;
  }

  if (pathname === '/api/live/leave' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const sid = String(body?.sid || '');
      if (SID_RE.test(sid)) {
        presence.delete(sid);
        if (collabPeers.delete(sid)) schedulePeersBroadcast();
      }
    } catch {
      // Ignore malformed beacon
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  if (pathname === '/healthz') {
    const body = JSON.stringify({ ok: true, app: 'stemcycle-regen-city' });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(body)
    });
    res.end(method === 'HEAD' ? undefined : body);
    return;
  }

  if (pathname === '/api/apk-info') {
    const infoPath = path.join(PUBLIC_DIR, 'downloads', 'apk-info.json');
    try {
      const data = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
      const payload = { available: true, ...data, downloadUrl: `/downloads/${data.filename}` };
      if (method === 'HEAD') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end();
      } else {
        sendJson(res, 200, payload);
      }
    } catch {
      sendJson(res, 200, { available: false, permissions: ['INTERNET'] });
    }
    return;
  }

  if (pathname === '/firebase-applet-config.json') {
    const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
    try {
      const cfg = fs.readFileSync(cfgPath);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Content-Length': cfg.byteLength
      });
      res.end(method === 'HEAD' ? undefined : cfg);
    } catch {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'config_missing' }));
    }
    return;
  }

  if (REDIRECTS.has(pathname)) {
    res.writeHead(302, { Location: REDIRECTS.get(pathname) });
    res.end();
    return;
  }

  const targetRel =
    pathname === '/' || pathname === '/index.html'
      ? 'regen.html'
      : pathname === '/favicon.ico'
        ? 'assets/regen-logo-192-v12.png'
        : pathname.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, targetRel);
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let stat;
  try {
    stat = fs.statSync(resolved);
    if (!stat.isFile()) throw new Error('not a file');
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  const base = path.basename(resolved).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const cacheControl =
    base === 'sw.js' || NO_CACHE_EXTS.has(ext)
      ? 'no-cache'
      : ext === '.apk'
        ? 'public, max-age=3600'
        : 'public, max-age=86400';

  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('Accept-Ranges', 'bytes');
  if (ext === '.apk') {
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(resolved)}"`);
  }

  const rangeHeader = req.headers.range;
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    const [, startStr, endStr] = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    let start = startStr === '' ? 0 : Number(startStr);
    let end = endStr === '' ? stat.size - 1 : Number(endStr);
    if (startStr === '' && endStr !== '') {
      start = Math.max(0, stat.size - Number(endStr));
      end = stat.size - 1;
    }
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }
    end = Math.min(end, stat.size - 1);
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': end - start + 1
    });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Length': stat.size });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(resolved).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`stemcycle-regen-city listening on :${PORT}`);
});
