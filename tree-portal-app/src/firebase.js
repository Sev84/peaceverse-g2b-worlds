import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const EMAIL_ASCII_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}$/;
const VALID_AVATAR_SET = new Set([
  'dove', 'olive', 'star', 'leaf', 'globe', 'book',
  'drop', 'music', 'crane', 'spark', 'bridge', 'lantern'
]);
const VALID_BRANCH_SET = new Set([
  'sep-2026', 'oct-2026', 'nov-2026', 'dec-2026', 'jan-2027',
  'feb-2027', 'mar-2027', 'apr-2027', 'may-jun-2027'
]);
const VALID_FRUIT_SET = new Set([
  'fruit-roots-1', 'fruit-roots-2', 'fruit-oct-1', 'fruit-oct-2',
  'fruit-nov-1', 'fruit-nov-2', 'fruit-dec-1', 'fruit-jan-1',
  'fruit-feb-1', 'fruit-mar-1', 'fruit-apr-1', 'fruit-may-1'
]);
const VALID_TASK_SET = new Set(['jan-passport', 'jan-dove', 'jan-fruit', 'jan-leaf', 'jan-padlet']);

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const COORDINATOR_EMAIL = 'sevgibayram84@gmail.com';

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified || false,
      isAnonymous: u?.isAnonymous || false,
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

export function getStandaloneUrl() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
  return u.toString();
}

export async function signInWithGoogle() {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { redirected: true };
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return { user: cred.user };
}

export async function signOutUser() {
  await signOut(auth);
}

export function isCoordinatorUser(user) {
  return Boolean(user && user.email === COORDINATOR_EMAIL && user.emailVerified);
}

export async function fetchExplorerProfile(user) {
  if (!user?.uid) return null;
  try {
    const snap = await getDoc(doc(db, 'explorer_profiles', user.uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.warn('Could not fetch explorer profile:', err?.message || err);
    return null;
  }
}

export function subscribeAuthAndUserData(onState) {
  let unsubNotes = null;
  const unsubAuth = onAuthStateChanged(auth, async (user) => {
    if (unsubNotes) {
      unsubNotes();
      unsubNotes = null;
    }
    if (!user) {
      onState({ user: null, profile: null, notes: [] });
      return;
    }

    const profile = await fetchExplorerProfile(user);

    onState({ user, profile, notes: [] });

    const q = query(collection(db, 'personal_reflections'), where('ownerId', '==', user.uid));
    unsubNotes = onSnapshot(
      q,
      (snap) => {
        const notes = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...data,
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || '',
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt || ''
            };
          })
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        onState({ user, profile, notes });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'personal_reflections');
        } catch {
          // Handled safely in console log without breaking UI
        }
      }
    );
  });

  return () => {
    if (unsubNotes) unsubNotes();
    unsubAuth();
  };
}

export async function saveExplorerProfile(user, state) {
  if (!user) return;
  const ref = doc(db, 'explorer_profiles', user.uid);
  let existing;
  try {
    existing = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `explorer_profiles/${user.uid}`);
  }

  const rawEmail = String(state.contactEmail || '').trim().slice(0, 254);
  const safeEmail = rawEmail && EMAIL_ASCII_RE.test(rawEmail) ? rawEmail : '';
  const safeAvatar = VALID_AVATAR_SET.has(state.avatarId) ? state.avatarId : 'dove';

  const baseFields = {
    uid: user.uid,
    displayName: String(state.displayName || user.displayName || 'Explorer').trim().slice(0, 60) || 'Explorer',
    avatarId: safeAvatar,
    school: String(state.school || 'Guest / International Partner School').trim().slice(0, 140) || 'Guest / International Partner School',
    country: ['TR', 'RO', 'UA', 'INT'].includes(state.country) ? state.country : 'INT',
    contactEmail: safeEmail,
    language: ['tr', 'en', 'ro', 'uk'].includes(state.language) ? state.language : 'tr',
    score: Math.max(0, Math.min(1500, Math.floor(Number(state.score) || 0))),
    harvestedFruits: Array.from(new Set(state.harvestedFruits || [])).filter((id) => VALID_FRUIT_SET.has(id)).slice(0, 12),
    visitedBranches: Array.from(new Set(state.visitedBranches || [])).filter((id) => VALID_BRANCH_SET.has(id)).slice(0, 9),
    cluesHeard: Array.from(new Set(state.cluesHeard || [])).filter((id) => VALID_BRANCH_SET.has(id)).slice(0, 9),
    leavesPosted: Math.max(0, Math.min(200, Math.floor(Number(state.leavesPosted) || 0))),
    januaryTasks: Array.from(new Set(state.januaryTasks || [])).filter((id) => VALID_TASK_SET.has(id)).slice(0, 5),
    updatedAt: serverTimestamp()
  };

  try {
    if (existing.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, { ...baseFields, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `explorer_profiles/${user.uid}`);
  }
}

export async function addPersonalReflection(user, { branchId, pillar, title, note }) {
  if (!user) throw new Error('auth_required');
  try {
    await addDoc(collection(db, 'personal_reflections'), {
      ownerId: user.uid,
      branchId: String(branchId || 'sep-2026').slice(0, 40),
      pillar: ['peace_education', 'nature_peace', 'icebreaker', 'wish_leaf'].includes(pillar)
        ? pillar
        : 'peace_education',
      title: String(title || '').trim().slice(0, 140),
      note: String(note || '').trim().slice(0, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'personal_reflections');
  }
}

export async function deletePersonalReflection(user, id) {
  if (!user) throw new Error('auth_required');
  try {
    await deleteDoc(doc(db, 'personal_reflections', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `personal_reflections/${id}`);
  }
}
