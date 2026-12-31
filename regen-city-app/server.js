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
  '.pdf': 'application/pdf'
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
const SID_RE = /^[a-zA-Z0-9_-]{8,48}$/;
const PRESENCE_TTL_MS = 90 * 1000;
const presence = new Map();
const recentVisitors = new Map();
const rateBuckets = new Map();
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
  return prev.n <= 60;
}

function cleanText(val, maxLen) {
  return String(val || '')
    .replace(/@/g, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b\d{6,}\b/g, '')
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

function prunePresence() {
  const cutoff = Date.now() - PRESENCE_TTL_MS;
  for (const [k, v] of presence.entries()) {
    if (v.lastSeen < cutoff) presence.delete(k);
  }
}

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

  if (pathname === '/api/live/stats' && method === 'GET') {
    sendJson(res, 200, buildServerStats());
    return;
  }

  if (pathname === '/api/live/heartbeat' && method === 'POST') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    if (!checkRate(ip)) {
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
      liveFootprint: stats.liveFootprint
    });
    return;
  }

  if (pathname === '/api/live/leave' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const sid = String(body?.sid || '');
      if (SID_RE.test(sid)) presence.delete(sid);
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
      : 'public, max-age=86400';

  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('Accept-Ranges', 'bytes');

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
