// STEMCYCLE G2B REGEN — Real Firebase Auth (Google Sign-In) & dedicated Firestore backup
// Database: stemcycle-regen-city-db (100% isolated from PEACEVERSE's peaceverse-tree-db)
// Uses official Firebase 11.6.0 ESM via gstatic CDN (no bundler needed).

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

export const COORDINATOR_EMAIL = 'sevgibayram84@gmail.com';

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

const VALID_COUNTRIES = new Set(['TR', 'RO', 'UA', 'INT']);
const VALID_ROLES = new Set(['detective', 'engineer', 'designer', 'architect']);
const VALID_AVATARS = new Set(['drop', 'sprout', 'sensor', 'cycle', 'rain', 'builder', 'scientist', 'guardian']);
const VALID_LANGS = new Set(['en', 'tr', 'ro', 'uk']);
const SCHOOL_TO_COUNTRY = new Map([
  ['İstanbul TOKİ Kayaşehir Mesleki ve Teknik Anadolu Lisesi', 'TR'],
  ['İstanbul Silivri Yusuf Sarıbekir Mesleki ve Teknik Anadolu Lisesi', 'TR'],
  ['Samsun Canik Borsa İstanbul Anadolu Lisesi', 'TR'],
  ['Türkiye STEMCYCLE Partner Vocational / High School', 'TR'],
  ['Liceul Teoretic “Aurel Vlaicu”', 'RO'],
  ['Romania STEMCYCLE Partner School', 'RO'],
  ['Ripky Lyceum of the Ripky Settlement Council', 'UA'],
  ['Guest / International Partner School', 'INT']
]);
const VALID_SCHOOLS = new Set(SCHOOL_TO_COUNTRY.keys());
const DEFAULT_SCHOOL_BY_COUNTRY = {
  TR: 'İstanbul TOKİ Kayaşehir Mesleki ve Teknik Anadolu Lisesi',
  RO: 'Liceul Teoretic “Aurel Vlaicu”',
  UA: 'Ripky Lyceum of the Ripky Settlement Council',
  INT: 'Guest / International Partner School'
};
const DEFAULT_SCHOOL = DEFAULT_SCHOOL_BY_COUNTRY.TR;
const VALID_CHECKLIST = new Set([
  '0:0', '0:1', '0:2', '1:0', '1:1', '1:2', '2:0', '2:1', '2:2',
  '3:0', '3:1', '3:2', '4:0', '4:1', '4:2', '5:0', '5:1', '5:2',
  '6:0', '6:1', '6:2'
]);
const CODE_RE = /^REGEN-(TR|RO|UA|INT)-[0-9]{4}$/;
const PADLET_URL_RE = /^https:\/\/padlet[.]com\/[a-zA-Z0-9][a-zA-Z0-9_./?=&%#-]*$/;
const PADLET_EMBED_RE = /^https:\/\/padlet[.]com\/embed\/[a-zA-Z0-9_-]+$/;

function stripPii(val, maxLen) {
  return String(val || '')
    .replace(/[\u00A0\u200B\u202E\uFEFF]/g, '')
    .replace(/[\r\n<>]+/g, ' ')
    .replace(/[@\uFF20]/g, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/www\.\S+/gi, '')
    .replace(/mailto:\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
    .trim();
}

function toFirstNameInitial(val, fallback = 'Explorer') {
  const cleaned = stripPii(val, 30);
  return cleaned || fallback;
}

function toUsername(val, fallback = 'RegenExplorer') {
  const cleaned = stripPii(val, 24)
    .replace(/[\s@/:?#\r\n<>"'`\u00A0\u200B\u202E\uFEFF\uFF20]+/g, '')
    .replace(/[^\p{L}\p{N}._-]/gu, '');
  if (cleaned.length >= 2) return cleaned.slice(0, 24);
  return fallback.slice(0, 24);
}

let app = null;
let auth = null;
let db = null;
let initPromise = null;

async function ensureFirebase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const res = await fetch('./firebase-applet-config.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('firebase_config_unavailable');
    const config = await res.json();
    app = initializeApp(config);
    auth = getAuth(app);
    db = getFirestore(app, config.firestoreDatabaseId);
    return { app, auth, db, config };
  })();
  return initPromise;
}

export function handleFirestoreError(error, operationType, path) {
  const u = auth?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: Boolean(u?.emailVerified),
      isAnonymous: Boolean(u?.isAnonymous),
      tenantId: u?.tenantId || null,
      providerInfo: (u?.providerData || []).map((p) => ({
        providerId: p.providerId,
        email: p.email
      }))
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isCoordinatorUser(user) {
  return Boolean(user && user.email === COORDINATOR_EMAIL && user.emailVerified);
}

export function getStandaloneUrl() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
  return u.toString();
}

export function generateExplorerCode(country = 'TR') {
  const cc = VALID_COUNTRIES.has(country) ? country : 'INT';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `REGEN-${cc}-${num}`;
}

export function checklistsMapToArray(checklists = {}) {
  const out = [];
  for (let z = 0; z < 7; z++) {
    const arr = checklists?.[z];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      const key = `${z}:${item}`;
      if (VALID_CHECKLIST.has(key) && !out.includes(key)) out.push(key);
    }
  }
  return out.slice(0, 21);
}

export function checklistArrayToMap(items = []) {
  const map = {};
  for (const key of items || []) {
    if (!VALID_CHECKLIST.has(key)) continue;
    const [zStr, iStr] = key.split(':');
    const z = Number(zStr);
    const idx = Number(iStr);
    if (!Array.isArray(map[z])) map[z] = [];
    if (!map[z].includes(idx)) map[z].push(idx);
  }
  for (const k of Object.keys(map)) map[k].sort();
  return map;
}

export async function signInWithGoogle() {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { redirected: true };
  }
  const { auth: fbAuth } = await ensureFirebase();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(fbAuth, provider);
  return { user: cred.user };
}

export async function signOutUser() {
  const { auth: fbAuth } = await ensureFirebase();
  await signOut(fbAuth);
}

export async function subscribeFirebaseState({ onAuth, onNotes, onSettings, onBoards, onDirectory, onError }) {
  const { auth: fbAuth, db: fbDb } = await ensureFirebase();
  let unsubNotes = null;
  let unsubSettings = null;
  let unsubBoards = null;
  let unsubDirectory = null;
  let authGen = 0;

  const clearListeners = () => {
    if (unsubNotes) { unsubNotes(); unsubNotes = null; }
    if (unsubSettings) { unsubSettings(); unsubSettings = null; }
    if (unsubBoards) { unsubBoards(); unsubBoards = null; }
    if (unsubDirectory) { unsubDirectory(); unsubDirectory = null; }
  };

  const unsubAuth = onAuthStateChanged(fbAuth, async (user) => {
    const myGen = ++authGen;
    clearListeners();
    if (!user) {
      onAuth?.({ user: null, profile: null });
      onNotes?.({});
      onSettings?.(null);
      onBoards?.([]);
      onDirectory?.([]);
      return;
    }

    const isVerified = Boolean(user.emailVerified && !user.isAnonymous);
    if (!isVerified) {
      onAuth?.({ user, profile: null });
      onNotes?.({});
      onSettings?.(null);
      onBoards?.([]);
      onDirectory?.([]);
      return;
    }

    let profile = null;
    try {
      const snap = await getDoc(doc(fbDb, 'regen_explorers', user.uid));
      if (snap.exists()) profile = snap.data();
    } catch (err) {
      try { handleFirestoreError(err, OperationType.GET, `regen_explorers/${user.uid}`); } catch (e) { onError?.(e); }
    }
    if (myGen !== authGen) return;
    onAuth?.({ user, profile });

    const notesQ = query(collection(fbDb, 'regen_zone_notes'), where('ownerId', '==', user.uid));
    unsubNotes = onSnapshot(
      notesQ,
      (snap) => {
        const notesMap = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          if (Number.isInteger(data.zoneIndex) && data.zoneIndex >= 0 && data.zoneIndex <= 6) {
            notesMap[data.zoneIndex] = String(data.note || '');
          }
        });
        onNotes?.(notesMap);
      },
      (err) => {
        try { handleFirestoreError(err, OperationType.LIST, 'regen_zone_notes'); } catch (e) { onError?.(e); }
      }
    );

    unsubSettings = onSnapshot(
      doc(fbDb, 'regen_settings', 'class_focus'),
      (snap) => {
        onSettings?.(snap.exists() ? snap.data() : null);
      },
      (err) => {
        try { handleFirestoreError(err, OperationType.GET, 'regen_settings/class_focus'); } catch (e) { onError?.(e); }
      }
    );

    const boardsQ = query(collection(fbDb, 'regen_padlet_boards'), orderBy('createdAt', 'desc'), limit(50));
    unsubBoards = onSnapshot(
      boardsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        onBoards?.(list);
      },
      (err) => {
        try { handleFirestoreError(err, OperationType.LIST, 'regen_padlet_boards'); } catch (e) { onError?.(e); }
      }
    );

    const directoryQ = query(collection(fbDb, 'regen_explorers'), orderBy('lastSeenAt', 'desc'), limit(100));
    unsubDirectory = onSnapshot(
      directoryQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data());
        onDirectory?.(list);
      },
      (err) => {
        try { handleFirestoreError(err, OperationType.LIST, 'regen_explorers'); } catch (e) { onError?.(e); }
      }
    );
  });

  return () => {
    clearListeners();
    unsubAuth();
  };
}

function cleanZoneList(arr) {
  return Array.from(new Set((arr || []).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))).slice(0, 7);
}

export async function saveExplorerBackup(user, profile, progress, existingCode = '', capturedStepsCount = 0, incrementVisit = false) {
  if (!user) return null;
  const { db: fbDb } = await ensureFirebase();
  const ref = doc(fbDb, 'regen_explorers', user.uid);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `regen_explorers/${user.uid}`);
  }

  const prev = snap.exists() ? snap.data() : null;
  let country;
  let school;
  if (prev) {
    country = VALID_COUNTRIES.has(prev.country)
      ? prev.country
      : (SCHOOL_TO_COUNTRY.get(prev.school) || 'TR');
    school = SCHOOL_TO_COUNTRY.get(profile?.school) === country
      ? profile.school
      : SCHOOL_TO_COUNTRY.get(prev.school) === country
        ? prev.school
        : (DEFAULT_SCHOOL_BY_COUNTRY[country] || DEFAULT_SCHOOL);
  } else {
    school = VALID_SCHOOLS.has(profile?.school) ? profile.school : DEFAULT_SCHOOL;
    country = SCHOOL_TO_COUNTRY.get(school) || 'TR';
  }
  const expectedPrefix = `REGEN-${country}-`;
  const candidateCode = prev?.explorerCode || (
    CODE_RE.test(existingCode) && existingCode.startsWith(expectedPrefix)
      ? existingCode
      : generateExplorerCode(country)
  );
  const readZones = cleanZoneList(progress?.readZones);
  const solvedZones = cleanZoneList(progress?.solvedZones);
  const visitedZones = cleanZoneList(progress?.visitedZones);
  const checklistItems = checklistsMapToArray(progress?.checklists);
  let checklistDoneCount = 0;
  for (let z = 0; z < 7; z++) {
    if (checklistItems.includes(`${z}:0`) && checklistItems.includes(`${z}:1`) && checklistItems.includes(`${z}:2`)) {
      checklistDoneCount++;
    }
  }
  const score = Math.max(0, Math.min(280, readZones.length * 10 + solvedZones.length * 20 + checklistDoneCount * 10));
  const firstNameInitial = toFirstNameInitial(
    profile?.firstNameInitial || profile?.nickname || prev?.firstNameInitial || 'Explorer',
    'Explorer'
  );
  const username = toUsername(
    profile?.username || prev?.username || firstNameInitial,
    `REGEN${candidateCode.slice(-4)}`
  );
  const safeNickname = stripPii(profile?.nickname || firstNameInitial, 40) || 'Explorer';
  const hasPrevVisits = Boolean(prev && Number.isInteger(prev.visits) && prev.visits >= 1);
  const prevLastSeenMs = prev?.lastSeenAt?.toMillis ? prev.lastSeenAt.toMillis() : 0;
  const canIncrementVisit = Boolean(incrementVisit && hasPrevVisits && (!prevLastSeenMs || (Date.now() - prevLastSeenMs) >= 65000));
  const visits = prev
    ? (hasPrevVisits ? Math.min(10000, prev.visits + (canIncrementVisit ? 1 : 0)) : 1)
    : 1;

  const baseFields = {
    uid: user.uid,
    explorerCode: candidateCode,
    nickname: safeNickname,
    firstNameInitial,
    username,
    school,
    country,
    role: VALID_ROLES.has(profile?.role) ? profile.role : 'detective',
    avatarId: VALID_AVATARS.has(profile?.avatarId) ? profile.avatarId : 'drop',
    language: VALID_LANGS.has(profile?.language) ? profile.language : 'en',
    readZones,
    solvedZones,
    visitedZones,
    checklistItems,
    capturedStepsCount: Math.max(0, Math.min(9, Math.floor(Number(capturedStepsCount) || 0))),
    score,
    visits,
    lastSeenAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    if (prev) {
      try {
        await updateDoc(ref, baseFields);
      } catch (err) {
        if (canIncrementVisit && err?.code === 'permission-denied') {
          const fallbackFields = { ...baseFields, visits: prev.visits };
          await updateDoc(ref, fallbackFields);
          return { ...fallbackFields, explorerCode: candidateCode };
        }
        throw err;
      }
    } else {
      await setDoc(ref, { ...baseFields, createdAt: serverTimestamp() });
    }
    return { ...baseFields, explorerCode: candidateCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `regen_explorers/${user.uid}`);
  }
}

export async function touchExplorerPresence(user) {
  if (!user || !user.emailVerified || user.isAnonymous) return;
  const { db: fbDb } = await ensureFirebase();
  const ref = doc(fbDb, 'regen_explorers', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data();
    if (
      data?.uid !== user.uid ||
      !data?.explorerCode ||
      !data?.createdAt ||
      !data?.school ||
      !data?.country ||
      !data?.username ||
      !data?.firstNameInitial ||
      !Number.isInteger(data?.visits) ||
      data.visits < 1 ||
      !Number.isInteger(data?.score)
    ) {
      return;
    }
    await updateDoc(ref, {
      visits: data.visits,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch {
    // Non-fatal background presence ping
  }
}

export async function saveZoneNoteBackup(user, zoneIndex, noteText) {
  if (!user) return;
  const idx = Number(zoneIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx > 6) return;
  const { db: fbDb } = await ensureFirebase();
  const docId = `${user.uid}_z${idx}`;
  const ref = doc(fbDb, 'regen_zone_notes', docId);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `regen_zone_notes/${docId}`);
  }
  const cleanNote = String(noteText || '').slice(0, 800);
  try {
    if (snap.exists()) {
      await updateDoc(ref, {
        note: cleanNote,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        zoneIndex: idx,
        note: cleanNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `regen_zone_notes/${docId}`);
  }
}

export async function deleteExplorerBackup(user) {
  if (!user) return;
  const { db: fbDb } = await ensureFirebase();
  try {
    const notesSnap = await getDocs(query(collection(fbDb, 'regen_zone_notes'), where('ownerId', '==', user.uid)));
    await Promise.all(notesSnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(fbDb, 'regen_explorers', user.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `regen_explorers/${user.uid}`);
  }
}

// Classroom directory read (verified signed-in explorers) & coordinator-only writes (enforced by firestore.rules)
export async function listAllExplorers(user) {
  const { auth: fbAuth, db: fbDb } = await ensureFirebase();
  const u = user || fbAuth?.currentUser;
  if (!u || !u.emailVerified || u.isAnonymous) return [];
  try {
    const q = query(collection(fbDb, 'regen_explorers'), orderBy('lastSeenAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data())
      .sort((a, b) => (b.score || 0) - (a.score || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'regen_explorers');
  }
}

export async function saveClassFocus(user, activeZoneIndex, classNotice) {
  if (!user || !isCoordinatorUser(user)) throw new Error('coordinator_required');
  const { db: fbDb } = await ensureFirebase();
  const safeZone = Number.isInteger(activeZoneIndex) && activeZoneIndex >= 0 && activeZoneIndex <= 6 ? activeZoneIndex : -1;
  const ref = doc(fbDb, 'regen_settings', 'class_focus');
  try {
    await setDoc(ref, {
      settingId: 'class_focus',
      activeZoneIndex: safeZone,
      classNotice: String(classNotice || '').trim().slice(0, 180),
      updatedByUid: user.uid,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'regen_settings/class_focus');
  }
}

export function extractPadletEmbedUrl(boardUrl) {
  const raw = String(boardUrl || '').trim();
  if (!PADLET_URL_RE.test(raw) || raw.includes('..')) return '';
  try {
    const u = new URL(raw);
    if (u.hostname !== 'padlet.com') return '';
    if (u.pathname.startsWith('/embed/')) {
      const id = u.pathname.split('/')[2] || '';
      const candidate = `https://padlet.com/embed/${id}`;
      return candidate.length <= 120 && PADLET_EMBED_RE.test(candidate) ? candidate : '';
    }
    const cleanPath = u.pathname.replace(/\/+$/, '');
    const slug = cleanPath.split('/').pop() || '';
    const suffix = slug.split('-').pop() || '';
    if (/^[a-z0-9]{10,32}$/i.test(suffix)) {
      const candidate = `https://padlet.com/embed/${suffix}`;
      return candidate.length <= 120 && PADLET_EMBED_RE.test(candidate) ? candidate : '';
    }
  } catch {
    return '';
  }
  return '';
}

export async function addPadletBoard(user, { title, description, boardUrl, monthTag }) {
  if (!user || !isCoordinatorUser(user)) throw new Error('coordinator_required');
  const cleanUrl = String(boardUrl || '').trim().slice(0, 300);
  const embedUrl = extractPadletEmbedUrl(cleanUrl);
  if (!PADLET_URL_RE.test(cleanUrl) || cleanUrl.includes('..') || !embedUrl) {
    throw new Error('invalid_padlet_url');
  }
  const cleanTitle = String(title || '').trim().slice(0, 120);
  const cleanMonth = String(monthTag || '').trim().slice(0, 40) || new Date().toISOString().slice(0, 7);
  if (!cleanTitle) throw new Error('missing_title');

  const { db: fbDb } = await ensureFirebase();
  try {
    const docRef = await addDoc(collection(fbDb, 'regen_padlet_boards'), {
      title: cleanTitle,
      description: String(description || '').trim().slice(0, 300),
      boardUrl: cleanUrl,
      embedUrl,
      monthTag: cleanMonth,
      addedByUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { id: docRef.id, title: cleanTitle, embedUrl };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'regen_padlet_boards');
  }
}

export async function deletePadletBoard(user, boardId) {
  if (!user || !isCoordinatorUser(user)) throw new Error('coordinator_required');
  if (!boardId) return;
  const { db: fbDb } = await ensureFirebase();
  try {
    await deleteDoc(doc(fbDb, 'regen_padlet_boards', boardId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `regen_padlet_boards/${boardId}`);
  }
}
