import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import {
  PARTNER_SCHOOLS,
  PORTAL_LINKS,
  TREE_BRANCHES,
  PEACE_FRUITS,
  PORTAL_PRODUCTS,
  EBULLETINS,
  TEAM_ACTIVITIES,
  REFLECTION_QUESTIONS,
  STARTER_RESPONSES,
  JANUARY_TASKS,
  AVATAR_IDS,
  STARTER_LEADERBOARD,
  COLLAB_MISSIONS
} from './seed-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const COORDINATOR_EMAIL = 'sevgibayram84@gmail.com';
const ALLOWED_PILLARS = new Set(['circular_water', 'smart_tech', 'green_careers', 'eco_action']);
const ALLOWED_COUNTRIES = new Set(['TR', 'RO', 'UA', 'INT']);
const ALLOWED_LANGUAGES = new Set(['tr', 'en', 'ro', 'uk']);
const ALLOWED_AVATARS = new Set(AVATAR_IDS);
const VALID_BRANCH_IDS = new Set(TREE_BRANCHES.map((b) => b.id));
const VALID_QUESTION_IDS = new Set(REFLECTION_QUESTIONS.map((q) => q.id));
const QUESTION_MAP = new Map(REFLECTION_QUESTIONS.map((q) => [q.id, q]));
const VALID_SCHOOL_NAMES = new Set(PARTNER_SCHOOLS.map((s) => s.name));
const BRANCH_MAP = new Map(TREE_BRANCHES.map((b) => [b.id, b]));

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({ projectId: firebaseConfig.projectId });
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const adminAuth = getAuth(adminApp);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// Allow embedding inside TwinSpace & GitHub Pages
app.use((_req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "frame-ancestors 'self' https://school-education.ec.europa.eu https://sev84.github.io https://*.github.io"
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const postBuckets = new Map();
const likeBuckets = new Map();
const rankBuckets = new Map();

function checkRateLimit(bucketMap, key, limit, windowMs) {
  const now = Date.now();
  const prev = bucketMap.get(key) || [];
  const active = prev.filter((ts) => now - ts < windowMs);
  if (active.length >= limit) {
    bucketMap.set(key, active);
    return false;
  }
  active.push(now);
  bucketMap.set(key, active);
  if (bucketMap.size > 5000) {
    const cutoff = now - windowMs;
    for (const [k, arr] of bucketMap.entries()) {
      if (!arr.length || arr[arr.length - 1] < cutoff) bucketMap.delete(k);
    }
  }
  return true;
}

const EMAIL_RE = /\S+@\S+\.\S+/i;
const PHONE_RE = /(?:\+?\d[\s().-]*){7,}/;
const URL_RE = /(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|org|net|edu|tr|ro|ua|io|me)\b)/i;
const BLOCKED_WORDS_RE = /\b(?:fuck|shit|bitch|asshole|idiots?|amk|siktir|orospu|piç)\b/i;

function sanitizeText(raw, maxLen) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function validateSafeUrl(url) {
  const clean = sanitizeText(url, 500);
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return '';
  } catch {
    return '';
  }
}

function computeBadgeLevel(score) {
  if (score >= 300) return 'eco-pioneer';
  if (score >= 180) return 'blue-guardian';
  if (score >= 90) return 'regen-builder';
  if (score >= 30) return 'water-keeper';
  return 'new-explorer';
}

function serializeDoc(doc) {
  const data = doc.data();
  const out = { id: doc.id, ...data };
  if (data.createdAt && typeof data.createdAt.toDate === 'function') {
    out.createdAt = data.createdAt.toDate().toISOString();
  }
  if (data.updatedAt && typeof data.updatedAt.toDate === 'function') {
    out.updatedAt = data.updatedAt.toDate().toISOString();
  }
  return out;
}

function sanitizeLeaderboardDoc(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    alias: d.alias || 'Explorer',
    avatarId: ALLOWED_AVATARS.has(d.avatarId) ? d.avatarId : 'drop',
    school: d.school || 'Guest / International Partner School',
    country: ALLOWED_COUNTRIES.has(d.country) ? d.country : 'INT',
    score: Number(d.score) || 0,
    fruitsCount: Number(d.fruitsCount) || 0,
    branchesCount: Number(d.branchesCount) || 0,
    badgeLevel: d.badgeLevel || computeBadgeLevel(Number(d.score) || 0),
    isStarterExample: Boolean(d.isStarterExample),
    updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : ''
  };
}

function aggregateSchoolTotals(entries) {
  const totals = new Map();
  for (const s of PARTNER_SCHOOLS) {
    if (s.id === 'guest-school') continue;
    totals.set(s.name, {
      school: s.name,
      country: s.country,
      city: s.city,
      totalScore: 0,
      explorers: 0,
      totalFruits: 0
    });
  }
  for (const e of entries) {
    if (e.isStarterExample) continue;
    const prev = totals.get(e.school) || {
      school: e.school,
      country: e.country,
      city: '',
      totalScore: 0,
      explorers: 0,
      totalFruits: 0
    };
    prev.totalScore += Number(e.score) || 0;
    prev.explorers += 1;
    prev.totalFruits += Number(e.fruitsCount) || 0;
    totals.set(e.school, prev);
  }
  return Array.from(totals.values()).sort((a, b) => b.totalScore - a.totalScore || b.totalFruits - a.totalFruits);
}

function computeLeafPosition(branchId, seedOffset) {
  const branch = BRANCH_MAP.get(branchId) || TREE_BRANCHES[0];
  const base = branch.position;
  const angle = ((seedOffset % 360) * Math.PI) / 180;
  const radius = 0.78 + ((seedOffset % 7) * 0.18);
  const yLift = 0.28 + ((seedOffset % 5) * 0.22);
  return {
    x: Number((base.x + Math.cos(angle) * radius).toFixed(2)),
    y: Number((base.y + yLift).toFixed(2)),
    z: Number((base.z + Math.sin(angle) * radius).toFixed(2))
  };
}

let seedPromise = null;

async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [branchProbe, rankProbe] = await Promise.all([
        db.collection('regen_tree_branches').limit(1).get(),
        db.collection('regen_leaderboard_entries').limit(1).get()
      ]);

      const batch = db.batch();
      let writes = 0;

      if (branchProbe.empty) {
        for (const b of TREE_BRANCHES) { batch.set(db.collection('regen_tree_branches').doc(b.id), b, { merge: true }); writes++; }
        for (const f of PEACE_FRUITS) { batch.set(db.collection('regen_peace_fruits').doc(f.id), f, { merge: true }); writes++; }
        for (const p of PORTAL_PRODUCTS) { batch.set(db.collection('regen_portal_products').doc(p.id), p, { merge: true }); writes++; }
        for (const eb of EBULLETINS) { batch.set(db.collection('regen_ebulletins').doc(eb.id), eb, { merge: true }); writes++; }
        for (const t of TEAM_ACTIVITIES) { batch.set(db.collection('regen_team_activities').doc(t.id), t, { merge: true }); writes++; }
        for (const q of REFLECTION_QUESTIONS) { batch.set(db.collection('regen_reflection_questions').doc(q.id), q, { merge: true }); writes++; }
        for (const r of STARTER_RESPONSES) {
          const { id, ...rest } = r;
          batch.set(db.collection('regen_anonymous_responses').doc(id), { ...rest, createdAt: FieldValue.serverTimestamp() }, { merge: true });
          writes++;
        }
      }
      if (rankProbe.empty) {
        for (const e of STARTER_LEADERBOARD) {
          const { id, ...rest } = e;
          batch.set(db.collection('regen_leaderboard_entries').doc(id), { ...rest, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
          writes++;
        }
      }
      if (writes > 0) await batch.commit();
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function requireCoordinator(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'auth_required' });
  const token = header.slice(7).trim();
  if (!token) return res.status(401).json({ error: 'auth_required' });
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded.email !== COORDINATOR_EMAIL || decoded.email_verified !== true) {
      return res.status(403).json({ error: 'coordinator_only' });
    }
    req.coordinator = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'invalid_token' });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'stemcycle-regen-portal', time: new Date().toISOString() });
});

app.get('/api/apk-info', (_req, res) => {
  const infoPath = path.join(__dirname, 'public', 'downloads', 'apk-info.json');
  if (!fs.existsSync(infoPath)) {
    return res.json({ available: false, permissions: ['INTERNET'] });
  }
  try {
    const data = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
    return res.json({ available: true, ...data, downloadUrl: `/downloads/${data.filename}` });
  } catch {
    return res.json({ available: false, permissions: ['INTERNET'] });
  }
});

let staticCatalogCache = null;
let portalDataCache = null;
async function withRetry(fn) {
  try {
    return await fn();
  } catch (err) {
    await new Promise((r) => setTimeout(r, 300));
    return fn();
  }
}

app.get('/api/portal-data', async (_req, res) => {
  try {
    if (portalDataCache && Date.now() - portalDataCache.at < 20000) {
      return res.json(portalDataCache.data);
    }
    try {
      await withRetry(() => ensureSeeded());
    } catch (seedErr) {
      console.error('portal-data seed warning:', seedErr?.message || seedErr);
    }
    if (!staticCatalogCache) {
      try {
        const [branchesSnap, fruitsSnap, productsSnap, bulletinsSnap, teamsSnap, questionsSnap] =
          await withRetry(() => Promise.all([
            db.collection('regen_tree_branches').orderBy('order').get(),
            db.collection('regen_peace_fruits').get(),
            db.collection('regen_portal_products').get(),
            db.collection('regen_ebulletins').orderBy('order').get(),
            db.collection('regen_team_activities').orderBy('order').get(),
            db.collection('regen_reflection_questions').get()
          ]));
        staticCatalogCache = {
          branches: branchesSnap.empty ? TREE_BRANCHES : branchesSnap.docs.map(serializeDoc),
          fruits: fruitsSnap.empty ? PEACE_FRUITS : fruitsSnap.docs.map(serializeDoc),
          products: productsSnap.empty ? PORTAL_PRODUCTS : productsSnap.docs.map(serializeDoc),
          ebulletins: bulletinsSnap.empty ? EBULLETINS : bulletinsSnap.docs.map(serializeDoc),
          teams: teamsSnap.empty ? TEAM_ACTIVITIES : teamsSnap.docs.map(serializeDoc),
          questions: questionsSnap.empty ? REFLECTION_QUESTIONS : questionsSnap.docs.map(serializeDoc)
        };
      } catch (catErr) {
        console.error('portal-data catalog fallback:', catErr?.message || catErr);
        staticCatalogCache = null;
      }
    }
    const catalog = staticCatalogCache || {
      branches: TREE_BRANCHES,
      fruits: PEACE_FRUITS,
      products: PORTAL_PRODUCTS,
      ebulletins: EBULLETINS,
      teams: TEAM_ACTIVITIES,
      questions: REFLECTION_QUESTIONS
    };

    let responses;
    let leaderboard;
    try {
      const [responsesSnap, rankSnap] = await withRetry(() => Promise.all([
        db.collection('regen_anonymous_responses').where('status', '==', 'published').limit(200).get(),
        db.collection('regen_leaderboard_entries').orderBy('score', 'desc').limit(50).get()
      ]));
      responses = responsesSnap.docs
        .map(serializeDoc)
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      leaderboard = rankSnap.docs.map(sanitizeLeaderboardDoc);
    } catch (dynErr) {
      console.error('portal-data dynamic fallback:', dynErr?.message || dynErr);
      responses = portalDataCache?.data?.responses || STARTER_RESPONSES;
      leaderboard = portalDataCache?.data?.leaderboard || STARTER_LEADERBOARD.map((e) => ({
        id: e.id,
        alias: e.alias,
        school: e.school,
        country: e.country,
        avatarId: e.avatarId,
        score: e.score,
        fruitsCount: e.fruitsCount,
        branchesCount: e.branchesCount,
        leavesCount: e.leavesCount,
        isStarterExample: Boolean(e.isStarterExample)
      }));
    }

    const data = {
      schools: PARTNER_SCHOOLS,
      avatars: AVATAR_IDS,
      links: PORTAL_LINKS,
      januaryTasks: JANUARY_TASKS,
      missions: COLLAB_MISSIONS,
      ...catalog,
      responses,
      leaderboard,
      schoolTotals: aggregateSchoolTotals(leaderboard)
    };
    portalDataCache = { at: Date.now(), data };
    res.json(data);
  } catch (err) {
    console.error('portal-data error:', err);
    res.status(500).json({ error: 'portal_load_failed' });
  }
});

app.get('/api/leaderboard', async (_req, res) => {
  try {
    await ensureSeeded();
    const snap = await db.collection('regen_leaderboard_entries').orderBy('score', 'desc').limit(50).get();
    const leaderboard = snap.docs.map(sanitizeLeaderboardDoc);
    res.json({ leaderboard, schoolTotals: aggregateSchoolTotals(leaderboard) });
  } catch (err) {
    console.error('leaderboard GET error:', err);
    res.status(500).json({ error: 'leaderboard_load_failed' });
  }
});

app.post('/api/leaderboard', async (req, res) => {
  try {
    await ensureSeeded();
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(rankBuckets, ip, 30, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'rate_limited' });
    }

    let rawKey = '';
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.slice(7).trim());
        rawKey = `uid:${decoded.uid}`;
      } catch {
        return res.status(401).json({ error: 'invalid_token' });
      }
    } else {
      const candidate = sanitizeText(req.body?.entryKey, 96);
      if (candidate.length < 12 || !candidate.startsWith('rg-')) {
        return res.status(400).json({ error: 'validation_error' });
      }
      rawKey = `guest:${candidate}`;
    }

    const rawAlias = sanitizeText(req.body?.alias, 36);
    if (EMAIL_RE.test(rawAlias) || PHONE_RE.test(rawAlias) || URL_RE.test(rawAlias) || BLOCKED_WORDS_RE.test(rawAlias)) {
      return res.status(400).json({ error: 'pii_blocked' });
    }

    const avatarId = sanitizeText(req.body?.avatarId, 32);
    const school = sanitizeText(req.body?.school, 140);
    const country = sanitizeText(req.body?.country, 8).toUpperCase();
    const score = Math.max(0, Math.min(1500, Math.floor(Number(req.body?.score) || 0)));
    const fruitsCount = Math.max(0, Math.min(PEACE_FRUITS.length, Math.floor(Number(req.body?.fruitsCount) || 0)));
    const branchesCount = Math.max(0, Math.min(TREE_BRANCHES.length, Math.floor(Number(req.body?.branchesCount) || 0)));

    const safeSchool = VALID_SCHOOL_NAMES.has(school) ? school : PARTNER_SCHOOLS[PARTNER_SCHOOLS.length - 1].name;
    const safeCountry = ALLOWED_COUNTRIES.has(country) ? country : 'INT';
    const safeAvatar = ALLOWED_AVATARS.has(avatarId) ? avatarId : 'drop';
    const entryKeyHash = crypto.createHash('sha256').update(rawKey).digest('hex').slice(0, 40);
    const docId = `rank-${entryKeyHash.slice(0, 24)}`;

    const payload = {
      entryKeyHash,
      alias: rawAlias || 'Explorer',
      avatarId: safeAvatar,
      school: safeSchool,
      country: safeCountry,
      score,
      fruitsCount,
      branchesCount,
      badgeLevel: computeBadgeLevel(score),
      isStarterExample: false,
      updatedAt: FieldValue.serverTimestamp()
    };

    await db.collection('regen_leaderboard_entries').doc(docId).set(payload, { merge: true });
    portalDataCache = null;
    pushActivity({ kind: 'rank', icon: '🏆', alias: payload.alias, country: safeCountry, text: `${safeSchool} · ${score} ★` });

    const snap = await db.collection('regen_leaderboard_entries').orderBy('score', 'desc').limit(50).get();
    const leaderboard = snap.docs.map(sanitizeLeaderboardDoc);
    res.status(200).json({ leaderboard, schoolTotals: aggregateSchoolTotals(leaderboard), myEntryId: docId });
  } catch (err) {
    console.error('leaderboard POST error:', err);
    res.status(500).json({ error: 'leaderboard_save_failed' });
  }
});

app.get('/api/responses', async (req, res) => {
  try {
    await ensureSeeded();
    const snap = await db.collection('regen_anonymous_responses').where('status', '==', 'published').limit(200).get();
    let list = snap.docs.map(serializeDoc);
    const { pillar, country, branchId } = req.query;
    if (pillar && ALLOWED_PILLARS.has(String(pillar))) list = list.filter((r) => r.pillar === String(pillar));
    if (country && ALLOWED_COUNTRIES.has(String(country))) list = list.filter((r) => r.country === String(country));
    if (branchId && VALID_BRANCH_IDS.has(String(branchId))) list = list.filter((r) => r.branchId === String(branchId));
    list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    res.json({ responses: list });
  } catch (err) {
    console.error('responses GET error:', err);
    res.status(500).json({ error: 'responses_load_failed' });
  }
});

app.post('/api/responses', async (req, res) => {
  try {
    await ensureSeeded();
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(postBuckets, ip, 12, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'rate_limited' });
    }

    const questionId = sanitizeText(req.body?.questionId, 40);
    const questionObj = QUESTION_MAP.get(questionId);
    const country = sanitizeText(req.body?.country, 8).toUpperCase();
    const language = sanitizeText(req.body?.language, 8).toLowerCase();
    const rawAlias = sanitizeText(req.body?.alias, 28);
    const answer = sanitizeText(req.body?.answer, 360);

    if (!questionObj || !VALID_QUESTION_IDS.has(questionId)) {
      return res.status(400).json({ error: 'validation_error' });
    }
    const pillar = questionObj.pillar;
    const branchId = questionObj.branchId;
    if (!ALLOWED_COUNTRIES.has(country) || answer.length < 5 || answer.length > 360) {
      return res.status(400).json({ error: 'validation_error' });
    }
    if (
      EMAIL_RE.test(answer) || PHONE_RE.test(answer) || URL_RE.test(answer) ||
      EMAIL_RE.test(rawAlias) || PHONE_RE.test(rawAlias) || URL_RE.test(rawAlias)
    ) {
      return res.status(400).json({ error: 'pii_blocked' });
    }
    if (BLOCKED_WORDS_RE.test(answer) || BLOCKED_WORDS_RE.test(rawAlias)) {
      return res.status(400).json({ error: 'unsafe_text' });
    }

    const payload = {
      questionId,
      pillar,
      branchId,
      country,
      alias: rawAlias || 'Anonymous',
      answer,
      language: ALLOWED_LANGUAGES.has(language) ? language : 'en',
      status: 'published',
      isStarterExample: false,
      appreciationCount: 0,
      position: computeLeafPosition(branchId, Math.floor(Math.random() * 3600) + (Date.now() % 360)),
      createdAt: FieldValue.serverTimestamp()
    };

    const ref = await db.collection('regen_anonymous_responses').add(payload);
    portalDataCache = null;
    pushActivity({ kind: 'leaf', icon: '🍃', alias: payload.alias, country: payload.country, text: answer });
    res.status(201).json({
      response: { id: ref.id, ...payload, createdAt: new Date().toISOString() }
    });
  } catch (err) {
    console.error('responses POST error:', err);
    res.status(500).json({ error: 'save_failed' });
  }
});

app.post('/api/responses/:id/appreciate', async (req, res) => {
  try {
    const id = sanitizeText(req.params.id, 128);
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    const key = `${req.ip || 'unknown'}:${id}`;
    if (!checkRateLimit(likeBuckets, key, 1, 60 * 60 * 1000)) {
      return res.status(429).json({ error: 'already_appreciated' });
    }
    const ref = db.collection('regen_anonymous_responses').doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data().status !== 'published') return res.status(404).json({ error: 'not_found' });
    await ref.update({ appreciationCount: FieldValue.increment(1) });
    portalDataCache = null;
    const updated = await ref.get();
    res.json({ appreciationCount: updated.data().appreciationCount || 0 });
  } catch (err) {
    console.error('appreciate error:', err);
    res.status(500).json({ error: 'appreciate_failed' });
  }
});

app.get('/api/admin/responses', requireCoordinator, async (_req, res) => {
  try {
    await ensureSeeded();
    const snap = await db.collection('regen_anonymous_responses').limit(300).get();
    const responses = snap.docs
      .map(serializeDoc)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    res.json({ responses });
  } catch (err) {
    console.error('admin GET error:', err);
    res.status(500).json({ error: 'admin_load_failed' });
  }
});

app.patch('/api/admin/responses/:id', requireCoordinator, async (req, res) => {
  try {
    const id = sanitizeText(req.params.id, 128);
    const status = sanitizeText(req.body?.status, 20);
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id) || (status !== 'published' && status !== 'hidden')) {
      return res.status(400).json({ error: 'validation_error' });
    }
    const ref = db.collection('regen_anonymous_responses').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'not_found' });
    await ref.update({ status });
    portalDataCache = null;
    res.json({ id, status });
  } catch (err) {
    console.error('admin PATCH error:', err);
    res.status(500).json({ error: 'admin_update_failed' });
  }
});

app.delete('/api/admin/responses/:id', requireCoordinator, async (req, res) => {
  try {
    const id = sanitizeText(req.params.id, 128);
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    await db.collection('regen_anonymous_responses').doc(id).delete();
    portalDataCache = null;
    res.json({ deleted: id });
  } catch (err) {
    console.error('admin DELETE error:', err);
    res.status(500).json({ error: 'admin_delete_failed' });
  }
});

app.post('/api/admin/products', requireCoordinator, async (req, res) => {
  try {
    const branchId = sanitizeText(req.body?.branchId, 40);
    const category = sanitizeText(req.body?.category, 32) || 'art';
    const title = sanitizeText(req.body?.title, 160);
    const description = sanitizeText(req.body?.description, 1200);
    const school = sanitizeText(req.body?.school, 160);
    const credit = sanitizeText(req.body?.credit, 160);
    const sourceUrl = validateSafeUrl(req.body?.sourceUrl);
    const image = validateSafeUrl(req.body?.image);
    const status = req.body?.status === 'upcoming' ? 'upcoming' : 'approved';

    if (!VALID_BRANCH_IDS.has(branchId) || title.length < 3 || description.length < 8 || !school) {
      return res.status(400).json({ error: 'validation_error' });
    }
    const docData = {
      branchId, category, status,
      title: { tr: title, en: title, ro: title, uk: title },
      description: { tr: description, en: description, ro: description, uk: description },
      evidenceNote: { tr: 'Koordinatör tarafından eklendi.', en: 'Added by project coordinator.', ro: 'Adăugat de coordonator.', uk: 'Додано координатором.' },
      school, credit: credit || school,
      date: new Date().toISOString().slice(0, 10),
      image, sourceUrl, extraUrl: '',
      audioSrc: BRANCH_MAP.get(branchId)?.audioSrc || ''
    };
    const ref = await db.collection('regen_portal_products').add(docData);
    res.status(201).json({ product: { id: ref.id, ...docData } });
  } catch (err) {
    console.error('admin product POST error:', err);
    res.status(500).json({ error: 'admin_product_failed' });
  }
});

const FLOWER_TYPES = new Set(['reed', 'waterlily', 'lavender', 'cypress', 'sunflower', 'mint']);
const MISSION_IDS = new Set(COLLAB_MISSIONS.map((m) => m.id));
const gardenBuckets = new Map();
const ideaBuckets = new Map();

function isUnsafeText(...texts) {
  return texts.some((s) => s && (EMAIL_RE.test(s) || PHONE_RE.test(s) || URL_RE.test(s) || BLOCKED_WORDS_RE.test(s)));
}

function serializeGardenDoc(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    type: d.type,
    x: d.x,
    y: d.y,
    message: d.message || '',
    alias: d.alias || 'Anonymous',
    country: d.country || 'INT',
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : ''
  };
}

function serializeIdeaDoc(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    missionId: d.missionId,
    text: d.text,
    alias: d.alias || 'Anonymous',
    country: d.country || 'INT',
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : ''
  };
}

async function loadGardenState() {
  const [fSnap, iSnap] = await Promise.all([
    db.collection('regen_garden_flowers').where('status', '==', 'published').limit(400).get(),
    db.collection('regen_collab_ideas').where('status', '==', 'published').limit(300).get()
  ]);
  const byNewest = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
  return {
    flowers: fSnap.docs.map(serializeGardenDoc).sort(byNewest).slice(0, 220),
    ideas: iSnap.docs.map(serializeIdeaDoc).sort(byNewest).slice(0, 150)
  };
}

app.get('/api/garden', async (_req, res) => {
  try {
    res.json(await loadGardenState());
  } catch (err) {
    console.error('garden GET error:', err);
    res.status(500).json({ error: 'garden_load_failed' });
  }
});

app.post('/api/garden/flower', async (req, res) => {
  try {
    if (!checkRateLimit(gardenBuckets, req.ip || 'unknown', 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'rate_limited' });
    }
    const type = sanitizeText(req.body?.type, 16);
    const x = Number(req.body?.x);
    const y = Number(req.body?.y);
    const message = sanitizeText(req.body?.message, 80);
    const alias = sanitizeText(req.body?.alias, 28);
    const country = sanitizeText(req.body?.country, 8).toUpperCase();
    if (!FLOWER_TYPES.has(type) || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
      return res.status(400).json({ error: 'validation_error' });
    }
    if (isUnsafeText(message, alias)) return res.status(400).json({ error: 'pii_blocked' });
    const payload = {
      type,
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      message,
      alias: alias || 'Anonymous',
      country: ALLOWED_COUNTRIES.has(country) ? country : 'INT',
      status: 'published',
      createdAt: FieldValue.serverTimestamp()
    };
    const ref = await db.collection('regen_garden_flowers').add(payload);
    pushActivity({ kind: 'flower', icon: '💧', alias: payload.alias, country: payload.country, text: message || type });
    res.status(201).json({ flower: { id: ref.id, ...payload, createdAt: new Date().toISOString() } });
  } catch (err) {
    console.error('garden POST error:', err);
    res.status(500).json({ error: 'save_failed' });
  }
});

app.post('/api/garden/idea', async (req, res) => {
  try {
    if (!checkRateLimit(ideaBuckets, req.ip || 'unknown', 8, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'rate_limited' });
    }
    const missionId = sanitizeText(req.body?.missionId, 32);
    const text = sanitizeText(req.body?.text, 140);
    const alias = sanitizeText(req.body?.alias, 28);
    const country = sanitizeText(req.body?.country, 8).toUpperCase();
    if (!MISSION_IDS.has(missionId) || text.length < 4) return res.status(400).json({ error: 'validation_error' });
    if (isUnsafeText(text, alias)) return res.status(400).json({ error: 'pii_blocked' });
    const payload = {
      missionId,
      text,
      alias: alias || 'Anonymous',
      country: ALLOWED_COUNTRIES.has(country) ? country : 'INT',
      status: 'published',
      createdAt: FieldValue.serverTimestamp()
    };
    const ref = await db.collection('regen_collab_ideas').add(payload);
    pushActivity({ kind: 'idea', icon: '💡', alias: payload.alias, country: payload.country, text });
    res.status(201).json({ idea: { id: ref.id, ...payload, createdAt: new Date().toISOString() } });
  } catch (err) {
    console.error('idea POST error:', err);
    res.status(500).json({ error: 'save_failed' });
  }
});

app.get('/api/admin/garden', requireCoordinator, async (_req, res) => {
  try {
    res.json(await loadGardenState());
  } catch (err) {
    console.error('admin garden GET error:', err);
    res.status(500).json({ error: 'admin_load_failed' });
  }
});

app.delete('/api/admin/garden/:kind/:id', requireCoordinator, async (req, res) => {
  try {
    const kind = req.params.kind === 'idea' ? 'regen_collab_ideas' : req.params.kind === 'flower' ? 'regen_garden_flowers' : '';
    const id = sanitizeText(req.params.id, 128);
    if (!kind || !id || !/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    await db.collection(kind).doc(id).update({ status: 'hidden' });
    res.json({ hidden: id });
  } catch (err) {
    console.error('admin garden DELETE error:', err);
    res.status(500).json({ error: 'admin_delete_failed' });
  }
});

// ---------------- Live layer: presence, chat, Q&A (child-safe, moderated) ----------------
const SID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const PRESENCE_TTL_MS = 25000;
const presence = new Map(); // sid -> peer
const liveBuckets = new Map();
const chatBuckets = new Map();
const qaBuckets = new Map();
let chatCache = null; // newest last
let qaCache = null;
let qaVersion = 1;
const hiddenChatIds = [];
const activityFeed = []; // newest first, in-memory ticker of public student contributions
let activitySeeded = false;
function pushActivity({ kind, icon, alias, country, text, ts }) {
  activityFeed.unshift({ kind, icon, alias: String(alias || 'Explorer').slice(0, 28), country: country || 'INT', text: String(text || '').slice(0, 70), ts: ts == null ? Date.now() : Number(ts) || 0 });
  activityFeed.sort((a, b) => b.ts - a.ts);
  if (activityFeed.length > 30) activityFeed.length = 30;
}
async function seedActivity() {
  if (activitySeeded) return;
  activitySeeded = true;
  try {
    const { flowers, ideas } = await loadGardenState();
    flowers.slice(0, 6).forEach((f) => pushActivity({ kind: 'flower', icon: '💧', alias: f.alias, country: f.country, text: f.message || f.type, ts: Date.parse(f.createdAt) || 0 }));
    ideas.slice(0, 6).forEach((i) => pushActivity({ kind: 'idea', icon: '💡', alias: i.alias, country: i.country, text: i.text, ts: Date.parse(i.createdAt) || 0 }));
    const snap = await db.collection('regen_leaderboard_entries').orderBy('score', 'desc').limit(5).get();
    snap.docs.forEach((doc) => {
      const raw = doc.data();
      const r = sanitizeLeaderboardDoc(doc);
      const ts = raw.updatedAt?.toMillis?.() || Date.parse(raw.updatedAt || raw.createdAt || '') || 0;
      pushActivity({ kind: 'rank', icon: '🏆', alias: r.alias, country: r.country, text: `${r.school} · ${r.score} ★`, ts });
    });
  } catch (err) {
    console.error('activity seed error:', err);
  }
}

const publicId = (sid) => crypto.createHash('sha256').update(`rg-peer:${sid}`).digest('hex').slice(0, 12);

function safeAlias(raw) {
  const a = sanitizeText(raw, 28);
  if (!a || isUnsafeText(a)) return 'Explorer';
  return a;
}
function clampCoord(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(-60, Math.min(60, Number(n.toFixed(2)))) : 0;
}
function prunePresence() {
  const now = Date.now();
  for (const [sid, p] of presence) if (now - p.lastSeen > PRESENCE_TTL_MS) presence.delete(sid);
}
function serializeChat(doc) {
  const d = doc.data();
  return { id: doc.id, text: d.text, alias: d.alias, avatarId: d.avatarId, country: d.country, peer: d.peer || '', ts: d.ts || 0 };
}
function serializeQa(doc) {
  const d = doc.data();
  return {
    id: doc.id, text: d.text, alias: d.alias, avatarId: d.avatarId, country: d.country, ts: d.ts || 0,
    answers: (d.answers || []).filter((a) => a.status !== 'hidden').map((a) => ({ id: a.id, text: a.text, alias: a.alias, avatarId: a.avatarId, country: a.country, ts: a.ts, ai: Boolean(a.ai) }))
  };
}
async function ensureChatCache() {
  if (chatCache) return chatCache;
  const snap = await db.collection('regen_chat_messages').where('status', '==', 'published').limit(400).get();
  chatCache = snap.docs.map(serializeChat).sort((a, b) => a.ts - b.ts).slice(-120);
  return chatCache;
}
async function ensureQaCache() {
  if (qaCache) return qaCache;
  const snap = await db.collection('regen_qa_items').where('status', '==', 'published').limit(200).get();
  qaCache = snap.docs.map(serializeQa).sort((a, b) => b.ts - a.ts).slice(0, 80);
  return qaCache;
}
function authorFrom(body) {
  const country = sanitizeText(body?.country, 8).toUpperCase();
  return {
    alias: safeAlias(body?.alias),
    avatarId: ALLOWED_AVATARS.has(body?.avatarId) ? body.avatarId : 'drop',
    country: ALLOWED_COUNTRIES.has(country) ? country : 'INT'
  };
}

app.post('/api/live/heartbeat', async (req, res) => {
  try {
    if (!checkRateLimit(liveBuckets, req.ip || 'unknown', 60, 60 * 1000)) return res.status(429).json({ error: 'rate_limited' });
    const sid = String(req.body?.sid || '');
    if (!SID_RE.test(sid)) return res.status(400).json({ error: 'invalid_sid' });
    prunePresence();
    if (presence.has(sid) || presence.size < 300) {
      const prev = presence.get(sid);
      const rawSchool = sanitizeText(req.body?.school, 140);
      const peer = {
        id: publicId(sid),
        ...authorFrom(req.body),
        school: VALID_SCHOOL_NAMES.has(rawSchool) ? rawSchool : '',
        score: Math.max(0, Math.min(1500, Math.floor(Number(req.body?.score) || 0))),
        guest: Boolean(req.body?.guest),
        x: clampCoord(req.body?.x),
        z: clampCoord(req.body?.z),
        since: prev?.since || Date.now(),
        lastSeen: Date.now()
      };
      presence.set(sid, peer);
      recordVisit(peer, !prev).catch((err) => console.error('visit record error:', err));
    }
    const since = Number(req.body?.since) || 0;
    await seedActivity();
    const chat = await ensureChatCache().catch(() => []);
    res.json({
      you: publicId(sid),
      count: presence.size,
      online: Array.from(presence.values()).slice(0, 60).map(({ lastSeen, ...p }) => p),
      visitsTotal: statsCache?.data?.total || 0,
      messages: chat.filter((m) => m.ts > since).slice(-60),
      qaStamp: qaVersion,
      hiddenChat: hiddenChatIds,
      activity: activityFeed.slice(0, 14),
      now: Date.now()
    });
  } catch (err) {
    console.error('heartbeat error:', err);
    res.status(500).json({ error: 'live_failed' });
  }
});

// Visitor log (alias + avatar + country + school only, never contact data)
const visitWriteAt = new Map();
let statsCache = null;
const dayKey = () => new Date().toISOString().slice(0, 10);
async function recordVisit(peer, isNew) {
  const now = Date.now();
  if (!isNew && now - (visitWriteAt.get(peer.id) || 0) < 120000) return;
  visitWriteAt.set(peer.id, now);
  if (visitWriteAt.size > 5000) visitWriteAt.clear();
  const ref = db.collection('regen_visitors').doc(`v-${peer.id}`);
  const data = { alias: peer.alias, avatarId: peer.avatarId, country: peer.country, school: peer.school, score: peer.score, guest: peer.guest, lastSeen: now };
  if (isNew) {
    const snap = await ref.get();
    if (!snap.exists) data.firstSeen = now;
    data.visits = FieldValue.increment(1);
    await db.collection('regen_live_stats').doc('totals').set({ total: FieldValue.increment(1), days: { [dayKey()]: FieldValue.increment(1) }, updatedAt: now }, { merge: true });
    if (statsCache?.data) statsCache.data.total = (statsCache.data.total || 0) + 1;
  }
  await ref.set(data, { merge: true });
}

app.get('/api/live/stats', async (_req, res) => {
  try {
    if (!statsCache || Date.now() - statsCache.at > 15000) {
      const [tSnap, vSnap] = await Promise.all([
        db.collection('regen_live_stats').doc('totals').get(),
        db.collection('regen_visitors').orderBy('lastSeen', 'desc').limit(300).get()
      ]);
      const t = tSnap.exists ? tSnap.data() : {};
      const dayMap = { ...(t.days || {}) };
      Object.keys(t).forEach((k) => { if (k.startsWith('days.')) { const d = k.slice(5); dayMap[d] = (dayMap[d] || 0) + (Number(t[k]) || 0); } });
      const visitors = vSnap.docs.map((d) => d.data());
      const byCountry = { TR: 0, RO: 0, UA: 0, INT: 0 };
      visitors.forEach((v) => { byCountry[ALLOWED_COUNTRIES.has(v.country) ? v.country : 'INT'] += 1; });
      statsCache = {
        at: Date.now(),
        data: {
          total: t.total || 0,
          today: dayMap[dayKey()] || 0,
          days: Object.entries(dayMap).sort((a, b) => a[0].localeCompare(b[0])).slice(-14).map(([day, n]) => ({ day, n })),
          explorers: visitors.length,
          byCountry,
          recent: visitors.slice(0, 40).map((v) => ({
            alias: v.alias || 'Explorer', avatarId: ALLOWED_AVATARS.has(v.avatarId) ? v.avatarId : 'drop', country: v.country || 'INT',
            school: v.school || '', score: Number(v.score) || 0, guest: Boolean(v.guest), visits: Number(v.visits) || 1,
            firstSeen: v.firstSeen || v.lastSeen || 0, lastSeen: v.lastSeen || 0
          }))
        }
      };
    }
    const online = Array.from(presence.values());
    const onlineByCountry = { TR: 0, RO: 0, UA: 0, INT: 0 };
    online.forEach((p) => { onlineByCountry[p.country] = (onlineByCountry[p.country] || 0) + 1; });
    res.json({ ...statsCache.data, online: online.length, onlineByCountry });
  } catch (err) {
    console.error('stats error:', err);
    res.status(500).json({ error: 'stats_failed' });
  }
});

app.post('/api/live/leave', (req, res) => {
  const sid = String(req.body?.sid || '');
  if (SID_RE.test(sid)) presence.delete(sid);
  res.json({ ok: true });
});

app.post('/api/chat', async (req, res) => {
  try {
    if (!checkRateLimit(chatBuckets, req.ip || 'unknown', 8, 60 * 1000)) return res.status(429).json({ error: 'rate_limited' });
    const sid = String(req.body?.sid || '');
    const text = sanitizeText(req.body?.text, 200);
    if (!SID_RE.test(sid) || text.length < 1) return res.status(400).json({ error: 'validation_error' });
    if (isUnsafeText(text, req.body?.alias)) return res.status(400).json({ error: 'pii_blocked' });
    const msg = { text, ...authorFrom(req.body), peer: publicId(sid), ts: Date.now() };
    const ref = await db.collection('regen_chat_messages').add({ ...msg, status: 'published', createdAt: FieldValue.serverTimestamp() });
    const cache = await ensureChatCache();
    cache.push({ id: ref.id, ...msg });
    if (cache.length > 120) cache.splice(0, cache.length - 120);
    res.status(201).json({ message: { id: ref.id, ...msg } });
  } catch (err) {
    console.error('chat POST error:', err);
    res.status(500).json({ error: 'save_failed' });
  }
});

app.get('/api/qa', async (_req, res) => {
  try {
    res.json({ items: await ensureQaCache() });
  } catch (err) {
    console.error('qa GET error:', err);
    res.status(500).json({ error: 'qa_load_failed' });
  }
});

app.post('/api/qa', async (req, res) => {
  try {
    if (!checkRateLimit(qaBuckets, req.ip || 'unknown', 6, 10 * 60 * 1000)) return res.status(429).json({ error: 'rate_limited' });
    const text = sanitizeText(req.body?.text, 240);
    if (text.length < 5) return res.status(400).json({ error: 'too_short' });
    if (isUnsafeText(text, req.body?.alias)) return res.status(400).json({ error: 'pii_blocked' });
    const item = { text, ...authorFrom(req.body), ts: Date.now(), answers: [] };
    const ref = await db.collection('regen_qa_items').add({ ...item, status: 'published', createdAt: FieldValue.serverTimestamp() });
    const cache = await ensureQaCache();
    cache.unshift({ id: ref.id, ...item });
    pushActivity({ kind: 'qa', icon: '❓', alias: item.alias, country: item.country, text });
    qaVersion += 1;
    res.status(201).json({ item: { id: ref.id, ...item } });
  } catch (err) {
    console.error('qa POST error:', err);
    res.status(500).json({ error: 'save_failed' });
  }
});

app.post('/api/qa/:id/answer', async (req, res) => {
  try {
    if (!checkRateLimit(qaBuckets, req.ip || 'unknown', 12, 10 * 60 * 1000)) return res.status(429).json({ error: 'rate_limited' });
    const id = sanitizeText(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    const text = sanitizeText(req.body?.text, 240);
    if (text.length < 2) return res.status(400).json({ error: 'too_short' });
    if (isUnsafeText(text, req.body?.alias)) return res.status(400).json({ error: 'pii_blocked' });
    const answer = { id: crypto.randomBytes(6).toString('hex'), text, ...authorFrom(req.body), ts: Date.now(), status: 'published' };
    const ref = db.collection('regen_qa_items').doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data().status !== 'published') return res.status(404).json({ error: 'not_found' });
    if ((snap.data().answers || []).length >= 40) return res.status(400).json({ error: 'thread_full' });
    await ref.update({ answers: FieldValue.arrayUnion(answer) });
    const cache = await ensureQaCache();
    const item = cache.find((q) => q.id === id);
    const { status, ...pub } = answer;
    if (item) item.answers.push(pub);
    pushActivity({ kind: 'answer', icon: '💬', alias: pub.alias, country: pub.country, text });
    qaVersion += 1;
    res.status(201).json({ answer: pub });
  } catch (err) {
    console.error('qa answer error:', err);
    res.status(500).json({ error: 'save_failed' });
  }
});

app.delete('/api/admin/live/:kind/:id', requireCoordinator, async (req, res) => {
  try {
    const id = sanitizeText(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    if (req.params.kind === 'chat') {
      await db.collection('regen_chat_messages').doc(id).update({ status: 'hidden' });
      if (chatCache) chatCache = chatCache.filter((m) => m.id !== id);
      hiddenChatIds.push(id);
      if (hiddenChatIds.length > 60) hiddenChatIds.shift();
    } else if (req.params.kind === 'qa') {
      await db.collection('regen_qa_items').doc(id).update({ status: 'hidden' });
      if (qaCache) qaCache = qaCache.filter((q) => q.id !== id);
    } else if (req.params.kind === 'answer') {
      const [qid, aid] = id.split('_');
      const ref = db.collection('regen_qa_items').doc(qid || 'x');
      const snap = await ref.get();
      if (snap.exists) {
        const answers = (snap.data().answers || []).map((a) => (a.id === aid ? { ...a, status: 'hidden' } : a));
        await ref.update({ answers });
        const item = qaCache?.find((q) => q.id === qid);
        if (item) item.answers = item.answers.filter((a) => a.id !== aid);
      }
    } else return res.status(400).json({ error: 'invalid_kind' });
    qaVersion += 1;
    res.json({ hidden: id });
  } catch (err) {
    console.error('admin live DELETE error:', err);
    res.status(500).json({ error: 'admin_delete_failed' });
  }
});

// ---------------- AI helper for Q&A (child-safe; activates automatically when the AI API is available) ----------------
const AI_PROJECT = process.env.GOOGLE_CLOUD_PROJECT || firebaseConfig.projectId;
const AI_MODEL = process.env.AI_MODEL || 'gemini-2.5-flash';
const aiBuckets = new Map();
let aiDisabledUntil = 0;
const AI_SYSTEM = `You are "Eco-Drop", the friendly guide of STEMCYCLE-G2B REGEN (Green Acts to Blue Futures · Sustainable Vocational Education), an eTwinning project across Türkiye, Romania and Ukraine (students aged 12-18).
Answer in the same language as the question, in at most 90 words, warmly and clearly. Topics: circular water, smart water labs & sensors (IF–THEN logic), European Green Deal & Blue Deal, European Blue Schools, Ocean Literacy & SDGs, green–blue careers, circular materials & upcycling, smart irrigation, rain gardens, School Tree Lab, regenerative buildings, monthly progress posters, Padlet/TwinSpace sharing, and how to use this 3D portal.
Never ask for or reveal personal data. Never invent measurements or student results — remind learners to label sample vs. measured data clearly. Refuse unsafe topics politely and redirect to sustainability and learning.`;
const FAQ = [
  [/(rota|route|traseu|маршрут|nasıl|how|start|başla)/i, { en: 'Press “Next ▶” at the top: the glowing route line and voiced cards guide you station by station. Tap the ground or use ↑ ↓ ↶ ↷ to move.', tr: 'Üstteki “İleri ▶” düğmesine bas: parlayan rota çizgisi ve sesli kartlar seni durak durak götürür. Yürümek için zemine dokun veya ↑ ↓ ↶ ↷ kullan.', ro: 'Apasă „Înainte ▶” sus: linia luminoasă te ghidează stație cu stație.', uk: 'Натисни «Далі ▶» угорі: світна лінія веде тебе зупинка за зупинкою.' }],
  [/(poster|afiş|afis|screenshot|ekran)/i, { en: 'Every month, capture each step with 📸 and press “Make my poster” to download one shareable A4 progress poster for Padlet / TwinSpace.', tr: 'Her ay adımlarını 📸 ile yakala, “Posterimi oluştur” ile Padlet ve TwinSpace’te paylaşılabilir A4 ilerleme posterini indir.', ro: 'Lunar, capturează pașii cu 📸 și apasă „Creează posterul” pentru posterul A4.', uk: 'Щомісяця фіксуй кроки 📸 і створюй постер A4 для Padlet / TwinSpace.' }],
  [/(water|su|apă|вод|sensor|sensör|smart|akıllı|if.?then)/i, { en: 'In circular & smart water design, always separate clean and used water routes, and label sample data separately from real measurements. Try LTAV’s REGEN Smart Water Guardian in the November branch!', tr: 'Döngüsel ve akıllı suda temiz/atık hatlarını ayır, örnek veriyle gerçek ölçümü ayrı etiketle. Kasım dalındaki REGEN Smart Water Guardian uygulamasını dene!', ro: 'Separă traseele apei curate și uzate și încearcă aplicația REGEN Smart Water Guardian din noiembrie!', uk: 'Розділяй чисту й використану воду та спробуй симулятор REGEN Smart Water Guardian у гілці листопада!' }],
  [/(green deal|blue deal|ocean|okyanus|sdg|ska|yeşil mutabakat|mavi mutabakat)/i, { en: 'December’s Green–Blue Foundations link the EU Green Deal, Blue Deal, European Blue Schools, Ocean Literacy and SDGs. Use at least 2 reliable sources (1 official/scientific).', tr: 'Aralık Yeşil–Mavi Temeller görevi AB Yeşil & Mavi Mutabakat, Mavi Okullar, Okyanus Okuryazarlığı ve SKA’ları bağlar. Biri resmî/bilimsel olmak üzere en az 2 güvenilir kaynak kullan.', ro: 'Sarcina din decembrie leagă Pactul Verde & Albastru, Școlile Albastre și ODD-urile folosind cel puțin 2 surse sigure.', uk: 'Завдання грудня поєднує Зелену та Блакитну угоди ЄС, Блакитні школи та ЦСР із 2 надійними джерелами.' }],
  [/(rain|yağmur|garden|bahçe|grădin|сад|tree|ağaç)/i, { en: 'Visit the Rain Garden to plant water-wise species and add an eco pledge live for partner schools. In School Tree Lab, always use independent stakes — never nail plaques into trunks!', tr: 'Yağmur Bahçesi’nde suya duyarlı bitkiler ekerek ortaklara mesaj bırakabilirsin. Okul Ağaç Lab’da tabelalar gövdeye değil bağımsız kazığa takılır!', ro: 'Vizitează Grădina de ploaie și plantează specii rezistente. Etichetele arborilor se pun pe țăruși independenți!', uk: 'Завітай до Дощового саду й посади рослину. Таблички став лише на окремих кілочках!' }],
  [/(puan|score|point|sıralama|rank|clasament|рейтинг)/i, { en: 'Earn ★ by solving Eco-Drop quizzes, collecting floating blue water drops, visiting stations, and adding ideas. Publish your score in Ranking to lift your school!', tr: 'Eko-Damla soruları, mavi su damlaları, duraklar ve fikirlerle ★ kazan. Okulun için puanını Sıralama’da yayınla!', ro: 'Câștigă ★ rezolvând teste Eco-Drop și colectând picături albastre.', uk: 'Отримуй ★ за вікторини Eco-Drop, збір крапель та ідеї.' }]
];
function faqAnswer(text, lang) {
  const hit = FAQ.find(([re]) => re.test(text));
  const pick = (o) => o[lang] || o.en;
  if (hit) return pick(hit[1]);
  return pick({ en: 'Great question! Partners and teachers can reply below. Tip: follow the glowing route line and cite 2 reliable sources in your monthly research.', tr: 'Harika soru! Ortaklar ve öğretmenler aşağıdan yanıtlayabilir. İpucu: parlayan rotayı izle ve aylık araştırmanda en az 2 güvenilir kaynak göster.', ro: 'Întrebare excelentă! Colegii și profesorii pot răspunde mai jos.', uk: 'Чудове питання! Друзі та вчителі можуть відповісти нижче.' });
}
async function getGoogleToken() {
  if (!process.env.K_SERVICE) return null;
  const r = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' } });
  if (!r.ok) return null;
  return (await r.json()).access_token;
}
async function askAi(question) {
  if (Date.now() < aiDisabledUntil) return null;
  try {
    const token = await getGoogleToken();
    if (!token) return null;
    const url = `https://aiplatform.googleapis.com/v1/projects/${AI_PROJECT}/locations/global/publishers/google/models/${AI_MODEL}:generateContent`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Goog-User-Project': AI_PROJECT },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: AI_SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: question }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.5, thinkingConfig: { thinkingBudget: 0 } }
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) {
      if (r.status === 403 || r.status === 404) aiDisabledUntil = Date.now() + 10 * 60 * 1000;
      return null;
    }
    const data = await r.json();
    const out = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    return out ? out.slice(0, 600) : null;
  } catch {
    return null;
  }
}

app.post('/api/qa/:id/ai', async (req, res) => {
  try {
    if (!checkRateLimit(aiBuckets, req.ip || 'unknown', 10, 10 * 60 * 1000)) return res.status(429).json({ error: 'rate_limited' });
    const id = sanitizeText(req.params.id, 128);
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    const lang = ['en', 'tr', 'ro', 'uk'].includes(req.body?.lang) ? req.body.lang : 'en';
    const ref = db.collection('regen_qa_items').doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data().status !== 'published') return res.status(404).json({ error: 'not_found' });
    const q = snap.data();
    if ((q.answers || []).some((a) => a.ai && a.status !== 'hidden')) return res.status(409).json({ error: 'already_answered' });
    const aiText = await askAi(q.text);
    const text = sanitizeText(aiText || faqAnswer(q.text, lang), 600);
    if (isUnsafeText(text)) return res.status(400).json({ error: 'pii_blocked' });
    const answer = { id: crypto.randomBytes(6).toString('hex'), text, alias: aiText ? '💧 Eco-Drop AI' : '💧 Eco-Drop', avatarId: 'drop', country: 'INT', ai: true, ts: Date.now(), status: 'published' };
    await ref.update({ answers: FieldValue.arrayUnion(answer) });
    const cache = await ensureQaCache();
    const item = cache.find((x) => x.id === id);
    const { status, ...pub } = answer;
    if (item) item.answers.push(pub);
    qaVersion += 1;
    res.status(201).json({ answer: pub, ai: Boolean(aiText) });
  } catch (err) {
    console.error('qa ai error:', err);
    res.status(500).json({ error: 'ai_failed' });
  }
});

const distDir = path.join(__dirname, 'dist');
const publicDir = path.join(__dirname, 'public');
app.use('/media', express.static(path.join(publicDir, 'media'), {
  maxAge: '1h',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.hdr')) res.setHeader('Content-Type', 'application/octet-stream');
    else if (filePath.endsWith('.glb')) res.setHeader('Content-Type', 'model/gltf-binary');
    else if (filePath.endsWith('.gltf')) res.setHeader('Content-Type', 'model/gltf+json');
    else if (filePath.endsWith('.mp4')) res.setHeader('Content-Type', 'video/mp4');
  }
}));
app.use('/downloads', express.static(path.join(publicDir, 'downloads'), {
  maxAge: '1h',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.apk')) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
    }
  }
}));
app.use(express.static(distDir, {
  maxAge: '7d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html') || filePath.endsWith('sw.js') || filePath.endsWith('manifest.webmanifest')) {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    }
  }
}));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'not_found' });
  const indexHtml = path.join(distDir, 'index.html');
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  if (fs.existsSync(indexHtml)) return res.sendFile(indexHtml);
  return res.status(503).send('Portal build missing.');
});

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`STEMCYCLE-G2B REGEN 3D Portal running at http://localhost:${PORT}`);
});
