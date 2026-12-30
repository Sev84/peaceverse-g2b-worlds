import { pickText } from './i18n.js';

export const DEFAULT_GUEST_SCHOOL = 'Guest / International Partner School';
export const SESSION_KEY_STORAGE = 'pv-session-entry-key';

const SESSION_KEY_RE = /^pv-[a-z0-9-]{9,80}$/i;
const EMAIL_RE = /\S+@\S+\.\S+/i;
const PHONE_RE = /(?:\+?\d[\s().-]*){7,}/;
const URL_RE = /(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|org|net|edu|tr|ro|ua|io|me)\b)/i;
const BLOCKED_WORDS_RE = /\b(?:fuck|shit|bitch|asshole|idiots?|amk|siktir|orospu|piç)\b/i;
const LANG_MAP = { tr: 'tr-TR', en: 'en-US', ro: 'ro-RO', uk: 'uk-UA' };

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function getOrCreateSessionEntryKey(storage) {
  if (storage && typeof storage.getItem === 'function') {
    try {
      const existing = storage.getItem(SESSION_KEY_STORAGE);
      if (typeof existing === 'string' && SESSION_KEY_RE.test(existing)) {
        return existing;
      }
    } catch {
      // Storage read unavailable; generate ephemeral key below.
    }
  }
  const generated = `pv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(SESSION_KEY_STORAGE, generated);
    } catch {
      // Storage write unavailable; return generated key for this session.
    }
  }
  return generated;
}

export function resolveSchoolCountry(school, schools = []) {
  const clean = String(school || '').trim();
  if (!clean) return 'INT';
  const found = (schools || []).find((s) => s && s.name === clean);
  return found?.country || 'INT';
}

export function getDisplaySchool(school) {
  return String(school || '').trim() || DEFAULT_GUEST_SCHOOL;
}

export function validateLeaderboardSubmission({
  alias,
  school,
  avatarId,
  schools = [],
  allowedAvatars = []
}) {
  const cleanAlias = String(alias ?? '').replace(/\s+/g, ' ').trim().slice(0, 36);
  const cleanSchool = String(school ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);

  if (!cleanSchool) {
    return { ok: false, error: 'school_required' };
  }
  if (Array.isArray(schools) && schools.length > 0 && !schools.some((s) => s && s.name === cleanSchool)) {
    return { ok: false, error: 'school_required' };
  }
  if (cleanAlias.length < 2) {
    return { ok: false, error: 'alias_required' };
  }
  if (
    EMAIL_RE.test(cleanAlias) ||
    PHONE_RE.test(cleanAlias) ||
    URL_RE.test(cleanAlias) ||
    BLOCKED_WORDS_RE.test(cleanAlias)
  ) {
    return { ok: false, error: 'pii_blocked' };
  }

  const country = resolveSchoolCountry(cleanSchool, schools);
  const safeAvatar =
    !Array.isArray(allowedAvatars) || allowedAvatars.length === 0 || allowedAvatars.includes(avatarId)
      ? (avatarId || 'dove')
      : 'dove';

  return {
    ok: true,
    payload: {
      alias: cleanAlias,
      school: cleanSchool,
      country,
      avatarId: safeAvatar
    }
  };
}

export function isJanuaryPadletTarget({ branchId = '', url = '', januaryPadletUrl = '' } = {}) {
  if (String(branchId || '').trim() === 'jan-2027') return true;
  const normUrl = normalizeUrl(url);
  const normJan = normalizeUrl(januaryPadletUrl);
  return Boolean(normUrl && normJan && normUrl === normJan);
}

export function resolveDoveBubbleText(source, branches = [], lang = 'en', welcomeText = '') {
  if (!source) return '';
  if (source.kind === 'branch') {
    const list = Array.isArray(branches) ? branches : [];
    const branch = list.find((b) => b && b.id === source.branchId) || list[0];
    return branch ? pickText(branch.doveClue, lang) : welcomeText;
  }
  if (source.kind === 'welcome') {
    return welcomeText;
  }
  return '';
}

export function selectSpeechVoice(voices = [], lang = 'en') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const safeLang = String(lang || 'en').toLowerCase();
  const target = (LANG_MAP[safeLang] || 'en-US').toLowerCase();
  const base = safeLang.split('-')[0];

  const normalized = voices
    .filter((v) => v && typeof v.lang === 'string')
    .map((v) => ({ voice: v, norm: v.lang.toLowerCase().replace(/_/g, '-') }));

  const exactMatches = normalized.filter((x) => x.norm === target);
  if (exactMatches.length > 0) {
    return (exactMatches.find((x) => x.voice.localService) || exactMatches[0]).voice;
  }

  const prefixMatches = normalized.filter((x) => x.norm === base || x.norm.startsWith(`${base}-`));
  if (prefixMatches.length > 0) {
    return (prefixMatches.find((x) => x.voice.localService) || prefixMatches[0]).voice;
  }

  return null;
}

export function formatAudioTranscript(rawTranscript, lang = 'en') {
  if (!rawTranscript) return '';
  if (typeof rawTranscript === 'object') {
    return pickText(rawTranscript, lang);
  }
  const text = String(rawTranscript).trim();
  const parts = text.split(/\s*\|\s*/);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return lang === 'tr' ? parts[1].trim() : parts[0].trim();
  }
  return text;
}

export function isEntryPassportComplete({ schoolChosen, school, displayName } = {}) {
  return Boolean(schoolChosen && String(school || '').trim() && String(displayName || '').trim());
}

export const EXPLORER_STORAGE_KEY = 'pv-explorer-v1';
export const EXPLORER_PROFILES_KEY = 'pv-local-profiles-v1';
const EXPLORER_CODE_RE = /^PV-[A-Z0-9]{2,6}-[A-Z0-9]{4}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DIACRITIC_MAP = {
  ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U',
  ă: 'a', Ă: 'A', â: 'a', Â: 'A', î: 'i', Î: 'I', ș: 's', Ș: 'S', ț: 't', Ț: 'T'
};
const VALID_LANG_SET = new Set(['en', 'tr', 'ro', 'uk']);
const VALID_COUNTRY_SET = new Set(['TR', 'RO', 'UA', 'INT']);

export function normalizeExplorerCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function isValidExplorerCode(code) {
  return EXPLORER_CODE_RE.test(normalizeExplorerCode(code));
}

export function generateExplorerCode(displayName, randomFn = Math.random) {
  const mapped = String(displayName || '')
    .split('')
    .map((ch) => DIACRITIC_MAP[ch] || ch)
    .join('')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const slug = mapped.length >= 2 ? mapped.slice(0, 5) : 'EXPL';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, Number(randomFn()) || 0)) * CODE_ALPHABET.length);
    suffix += CODE_ALPHABET[idx];
  }
  return `PV-${slug}-${suffix}`;
}

function toStringArray(val, maxLen = 40) {
  if (!val) return [];
  const arr = val instanceof Set ? Array.from(val) : Array.isArray(val) ? val : [];
  return Array.from(
    new Set(arr.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean))
  ).slice(0, maxLen);
}

function isRealSchool(school) {
  const clean = String(school || '').trim();
  return Boolean(clean && clean !== DEFAULT_GUEST_SCHOOL);
}

export function serializeExplorerSession({ lang, schoolChosen, avatarChosen, explorer } = {}) {
  const ex = explorer || {};
  const school = String(ex.school || '').trim().slice(0, 140);
  const realSchool = isRealSchool(school);
  const safeLang = VALID_LANG_SET.has(lang) ? lang : 'en';
  const safeCountry = VALID_COUNTRY_SET.has(ex.country) ? ex.country : 'INT';
  const score = Math.max(0, Math.min(1500, Math.floor(Number(ex.score) || 0)));
  const leavesPosted = Math.max(0, Math.min(200, Math.floor(Number(ex.leavesPosted) || 0)));
  const normCode = normalizeExplorerCode(ex.explorerCode);

  return {
    displayName: String(ex.displayName || '').trim().slice(0, 40),
    explorerCode: isValidExplorerCode(normCode) ? normCode : '',
    school: realSchool ? school : '',
    country: realSchool ? safeCountry : 'INT',
    avatarId: String(ex.avatarId || 'dove').trim().slice(0, 32) || 'dove',
    contactEmail: String(ex.contactEmail || '').trim().slice(0, 254),
    schoolChosen: Boolean(schoolChosen && realSchool),
    avatarChosen: Boolean(avatarChosen),
    lang: safeLang,
    score,
    harvestedFruits: toStringArray(ex.harvestedFruits, 24),
    visitedBranches: toStringArray(ex.visitedBranches, 24),
    cluesHeard: toStringArray(ex.cluesHeard, 24),
    leavesPosted,
    januaryTasks: toStringArray(ex.januaryTasks, 24)
  };
}

export function saveExplorerSession(storage, snapshot) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    storage.setItem(EXPLORER_STORAGE_KEY, JSON.stringify(serializeExplorerSession(snapshot)));
    return true;
  } catch {
    return false;
  }
}

export function loadExplorerSession(storage) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(EXPLORER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return serializeExplorerSession({
      lang: parsed.lang,
      schoolChosen: parsed.schoolChosen,
      avatarChosen: parsed.avatarChosen,
      explorer: parsed
    });
  } catch {
    return null;
  }
}

export function clearExplorerSession(storage) {
  if (!storage || typeof storage.removeItem !== 'function') return false;
  try {
    storage.removeItem(EXPLORER_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function saveLocalProfileByCode(storage, snapshot) {
  if (!storage || typeof storage.setItem !== 'function' || typeof storage.getItem !== 'function') return false;
  const data = serializeExplorerSession(snapshot);
  if (!isValidExplorerCode(data.explorerCode)) return false;
  try {
    let map = {};
    const raw = storage.getItem(EXPLORER_PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) map = parsed;
    }
    map[data.explorerCode] = { ...data, savedAt: Date.now() };
    const entries = Object.entries(map)
      .filter(([k]) => isValidExplorerCode(k))
      .sort((a, b) => (Number(b[1]?.savedAt) || 0) - (Number(a[1]?.savedAt) || 0))
      .slice(0, 12);
    storage.setItem(EXPLORER_PROFILES_KEY, JSON.stringify(Object.fromEntries(entries)));
    return true;
  } catch {
    return false;
  }
}

export function findLocalProfileByCode(storage, rawCode) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  const code = normalizeExplorerCode(rawCode);
  if (!isValidExplorerCode(code)) return null;
  try {
    const raw = storage.getItem(EXPLORER_PROFILES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    if (!map || typeof map !== 'object' || Array.isArray(map)) return null;
    const entry = map[code];
    if (!entry || typeof entry !== 'object') return null;
    return serializeExplorerSession({
      lang: entry.lang,
      schoolChosen: entry.schoolChosen,
      avatarChosen: entry.avatarChosen,
      explorer: { ...entry, explorerCode: code }
    });
  } catch {
    return null;
  }
}

export function mergeExplorerProfile(current, incoming, { preferIncomingIdentity = false } = {}) {
  const baseEx = current?.explorer || {};
  const inc = incoming && typeof incoming === 'object' ? incoming : {};

  let schoolChosen = Boolean(current?.schoolChosen && isRealSchool(baseEx.school));
  let school = schoolChosen ? String(baseEx.school).trim().slice(0, 140) : '';
  let country = VALID_COUNTRY_SET.has(baseEx.country) ? baseEx.country : 'INT';

  const incSchool = String(inc.school || '').trim().slice(0, 140);
  if (isRealSchool(incSchool) && (preferIncomingIdentity || !schoolChosen)) {
    school = incSchool;
    schoolChosen = true;
    if (VALID_COUNTRY_SET.has(inc.country)) country = inc.country;
  }

  let displayName = String(baseEx.displayName || '').trim().slice(0, 40);
  const incName = String(inc.displayName || '').trim().slice(0, 40);
  if (incName && (incName !== 'Explorer' || !displayName)) {
    if (preferIncomingIdentity || !displayName) displayName = incName;
  }

  const baseCode = normalizeExplorerCode(baseEx.explorerCode);
  const incCode = normalizeExplorerCode(inc.explorerCode);
  let explorerCode = isValidExplorerCode(baseCode) ? baseCode : '';
  if (isValidExplorerCode(incCode) && (preferIncomingIdentity || !explorerCode)) {
    explorerCode = incCode;
  }

  let avatarChosen = Boolean(current?.avatarChosen);
  let avatarId = String(baseEx.avatarId || 'dove').trim().slice(0, 32) || 'dove';
  const incAvatar = String(inc.avatarId || '').trim().slice(0, 32);
  const incHasAvatar = inc.avatarChosen !== false && Boolean(incAvatar);
  if (incHasAvatar && (preferIncomingIdentity || !avatarChosen)) {
    avatarId = incAvatar;
    avatarChosen = true;
  }

  let contactEmail = String(baseEx.contactEmail || '').trim().slice(0, 254);
  const incEmail = String(inc.contactEmail || '').trim().slice(0, 254);
  if (incEmail && (preferIncomingIdentity || !contactEmail)) contactEmail = incEmail;

  const unionSet = (a, b, maxLen = 24) => new Set([...toStringArray(a, maxLen), ...toStringArray(b, maxLen)]);

  const score = Math.max(
    Math.max(0, Math.min(1500, Math.floor(Number(baseEx.score) || 0))),
    Math.max(0, Math.min(1500, Math.floor(Number(inc.score) || 0)))
  );
  const leavesPosted = Math.max(
    Math.max(0, Math.min(200, Math.floor(Number(baseEx.leavesPosted) || 0))),
    Math.max(0, Math.min(200, Math.floor(Number(inc.leavesPosted) || 0)))
  );

  return {
    schoolChosen,
    avatarChosen,
    explorer: {
      ...baseEx,
      displayName,
      explorerCode,
      school,
      country,
      avatarId,
      contactEmail,
      score,
      leavesPosted,
      harvestedFruits: unionSet(baseEx.harvestedFruits, inc.harvestedFruits, 24),
      visitedBranches: unionSet(baseEx.visitedBranches, inc.visitedBranches, 24),
      cluesHeard: unionSet(baseEx.cluesHeard, inc.cluesHeard, 24),
      januaryTasks: unionSet(baseEx.januaryTasks, inc.januaryTasks, 24)
    }
  };
}



