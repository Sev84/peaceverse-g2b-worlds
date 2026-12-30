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
const ALLOWED_PILLARS = new Set(['peace_education', 'nature_peace', 'icebreaker', 'wish_leaf']);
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
  if (score >= 300) return 'peace-ambassador';
  if (score >= 180) return 'tree-guardian';
  if (score >= 90) return 'kindness-builder';
  if (score >= 30) return 'peace-seeker';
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
    avatarId: ALLOWED_AVATARS.has(d.avatarId) ? d.avatarId : 'dove',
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
        db.collection('tree_branches').limit(1).get(),
        db.collection('leaderboard_entries').limit(1).get()
      ]);

      const batch = db.batch();
      let writes = 0;

      if (branchProbe.empty) {
        for (const b of TREE_BRANCHES) { batch.set(db.collection('tree_branches').doc(b.id), b, { merge: true }); writes++; }
        for (const f of PEACE_FRUITS) { batch.set(db.collection('peace_fruits').doc(f.id), f, { merge: true }); writes++; }
        for (const p of PORTAL_PRODUCTS) { batch.set(db.collection('portal_products').doc(p.id), p, { merge: true }); writes++; }
        for (const eb of EBULLETINS) { batch.set(db.collection('ebulletins').doc(eb.id), eb, { merge: true }); writes++; }
        for (const t of TEAM_ACTIVITIES) { batch.set(db.collection('team_activities').doc(t.id), t, { merge: true }); writes++; }
        for (const q of REFLECTION_QUESTIONS) { batch.set(db.collection('reflection_questions').doc(q.id), q, { merge: true }); writes++; }
        for (const r of STARTER_RESPONSES) {
          const { id, ...rest } = r;
          batch.set(db.collection('anonymous_responses').doc(id), { ...rest, createdAt: FieldValue.serverTimestamp() }, { merge: true });
          writes++;
        }
      }
      if (rankProbe.empty) {
        for (const e of STARTER_LEADERBOARD) {
          const { id, ...rest } = e;
          batch.set(db.collection('leaderboard_entries').doc(id), { ...rest, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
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
  res.json({ ok: true, service: 'peaceverse-tree-portal', time: new Date().toISOString() });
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

app.get('/api/portal-data', async (_req, res) => {
  try {
    await ensureSeeded();
    const [branchesSnap, fruitsSnap, productsSnap, bulletinsSnap, teamsSnap, questionsSnap, responsesSnap, rankSnap] =
      await Promise.all([
        db.collection('tree_branches').orderBy('order').get(),
        db.collection('peace_fruits').get(),
        db.collection('portal_products').get(),
        db.collection('ebulletins').orderBy('order').get(),
        db.collection('team_activities').orderBy('order').get(),
        db.collection('reflection_questions').get(),
        db.collection('anonymous_responses').where('status', '==', 'published').limit(200).get(),
        db.collection('leaderboard_entries').orderBy('score', 'desc').limit(50).get()
      ]);

    const responses = responsesSnap.docs
      .map(serializeDoc)
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const leaderboard = rankSnap.docs.map(sanitizeLeaderboardDoc);

    res.json({
      schools: PARTNER_SCHOOLS,
      avatars: AVATAR_IDS,
      links: PORTAL_LINKS,
      januaryTasks: JANUARY_TASKS,
      missions: COLLAB_MISSIONS,
      branches: branchesSnap.docs.map(serializeDoc),
      fruits: fruitsSnap.docs.map(serializeDoc),
      products: productsSnap.docs.map(serializeDoc),
      ebulletins: bulletinsSnap.docs.map(serializeDoc),
      teams: teamsSnap.docs.map(serializeDoc),
      questions: questionsSnap.docs.map(serializeDoc),
      responses,
      leaderboard,
      schoolTotals: aggregateSchoolTotals(leaderboard)
    });
  } catch (err) {
    console.error('portal-data error:', err);
    res.status(500).json({ error: 'portal_load_failed' });
  }
});

app.get('/api/leaderboard', async (_req, res) => {
  try {
    await ensureSeeded();
    const snap = await db.collection('leaderboard_entries').orderBy('score', 'desc').limit(50).get();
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
      if (candidate.length < 12 || !candidate.startsWith('pv-')) {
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
    const safeAvatar = ALLOWED_AVATARS.has(avatarId) ? avatarId : 'dove';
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

    await db.collection('leaderboard_entries').doc(docId).set(payload, { merge: true });

    const snap = await db.collection('leaderboard_entries').orderBy('score', 'desc').limit(50).get();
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
    const snap = await db.collection('anonymous_responses').where('status', '==', 'published').limit(200).get();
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

    const ref = await db.collection('anonymous_responses').add(payload);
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
    const ref = db.collection('anonymous_responses').doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data().status !== 'published') return res.status(404).json({ error: 'not_found' });
    await ref.update({ appreciationCount: FieldValue.increment(1) });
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
    const snap = await db.collection('anonymous_responses').limit(300).get();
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
    const ref = db.collection('anonymous_responses').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'not_found' });
    await ref.update({ status });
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
    await db.collection('anonymous_responses').doc(id).delete();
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
    const ref = await db.collection('portal_products').add(docData);
    res.status(201).json({ product: { id: ref.id, ...docData } });
  } catch (err) {
    console.error('admin product POST error:', err);
    res.status(500).json({ error: 'admin_product_failed' });
  }
});

const FLOWER_TYPES = new Set(['tulip', 'peony', 'sunflower', 'olive', 'lavender', 'daisy']);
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
    db.collection('garden_flowers').where('status', '==', 'published').limit(400).get(),
    db.collection('collab_ideas').where('status', '==', 'published').limit(300).get()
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
    const ref = await db.collection('garden_flowers').add(payload);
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
    const ref = await db.collection('collab_ideas').add(payload);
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
    const kind = req.params.kind === 'idea' ? 'collab_ideas' : req.params.kind === 'flower' ? 'garden_flowers' : '';
    const id = sanitizeText(req.params.id, 128);
    if (!kind || !id || !/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'invalid_id' });
    await db.collection(kind).doc(id).update({ status: 'hidden' });
    res.json({ hidden: id });
  } catch (err) {
    console.error('admin garden DELETE error:', err);
    res.status(500).json({ error: 'admin_delete_failed' });
  }
});

const distDir = path.join(__dirname, 'dist');
const publicDir = path.join(__dirname, 'public');
app.use('/media', express.static(path.join(publicDir, 'media'), {
  maxAge: '7d',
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
app.use(express.static(distDir, { maxAge: '1h' }));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'not_found' });
  const indexHtml = path.join(distDir, 'index.html');
  if (fs.existsSync(indexHtml)) return res.sendFile(indexHtml);
  return res.status(503).send('Portal build missing.');
});

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`PEACEVERSE Tree of Life Portal running at http://localhost:${PORT}`);
});
