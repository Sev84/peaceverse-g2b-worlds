import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TREE_BRANCHES,
  PARTNER_SCHOOLS,
  PORTAL_LINKS,
  AVATAR_IDS
} from '../seed-data.mjs';
import {
  DEFAULT_GUEST_SCHOOL,
  SESSION_KEY_STORAGE,
  getOrCreateSessionEntryKey,
  resolveSchoolCountry,
  getDisplaySchool,
  validateLeaderboardSubmission,
  isJanuaryPadletTarget,
  resolveDoveBubbleText,
  selectSpeechVoice,
  formatAudioTranscript,
  isEntryPassportComplete,
  EXPLORER_STORAGE_KEY,
  saveExplorerSession,
  loadExplorerSession,
  clearExplorerSession,
  mergeExplorerProfile,
  EXPLORER_PROFILES_KEY,
  normalizeExplorerCode,
  isValidExplorerCode,
  generateExplorerCode,
  saveLocalProfileByCode,
  findLocalProfileByCode
} from '../src/portalHelpers.js';
import { LIVE_UI } from '../src/liveUi.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    dump: () => Object.fromEntries(map.entries())
  };
}

test('resolveDoveBubbleText switches dynamically across tr, en, ro, uk for sep-2026 and welcome', () => {
  const sep = TREE_BRANCHES.find((b) => b.id === 'sep-2026');
  const source = { kind: 'branch', branchId: 'sep-2026' };

  const trText = resolveDoveBubbleText(source, TREE_BRANCHES, 'tr', 'Welcome TR');
  const enText = resolveDoveBubbleText(source, TREE_BRANCHES, 'en', 'Welcome EN');
  const roText = resolveDoveBubbleText(source, TREE_BRANCHES, 'ro', 'Welcome RO');
  const ukText = resolveDoveBubbleText(source, TREE_BRANCHES, 'uk', 'Welcome UK');

  assert.equal(trText, sep.doveClue.tr);
  assert.equal(enText, sep.doveClue.en);
  assert.equal(roText, sep.doveClue.ro);
  assert.equal(ukText, sep.doveClue.uk);
  assert.notEqual(trText, enText);
  assert.doesNotMatch(enText, /Eylül|Kökler/);

  assert.equal(resolveDoveBubbleText({ kind: 'welcome' }, TREE_BRANCHES, 'en', 'Hello!'), 'Hello!');
  assert.equal(resolveDoveBubbleText(null, TREE_BRANCHES, 'en', 'Hello!'), '');
});

test('selectSpeechVoice prefers matching locale/language voice over Turkish fallback', () => {
  const voices = [
    { name: 'TR Remote', lang: 'tr-TR', localService: false },
    { name: 'EN GB', lang: 'en-GB', localService: true },
    { name: 'EN US Remote', lang: 'en-US', localService: false },
    { name: 'EN US Local', lang: 'en-US', localService: true },
    { name: 'RO Voice', lang: 'ro_RO', localService: true }
  ];

  assert.equal(selectSpeechVoice(voices, 'en')?.name, 'EN US Local');
  assert.equal(selectSpeechVoice([{ name: 'EN GB', lang: 'en-GB', localService: true }, voices[0]], 'en')?.name, 'EN GB');
  assert.equal(selectSpeechVoice(voices, 'ro')?.name, 'RO Voice');
  assert.equal(selectSpeechVoice(voices, 'uk'), null);
  assert.equal(selectSpeechVoice([], 'en'), null);
});

test('formatAudioTranscript separates EN and TR parts for all 9 TREE_BRANCHES', () => {
  assert.equal(TREE_BRANCHES.length, 9);
  const trMonths = ['Eylül:', 'Ekim:', 'Kasım:', 'Aralık:', 'Ocak ve Şubat:', 'Ocak taslağını', 'Mart:', 'Nisan:', 'Mayıs:'];

  TREE_BRANCHES.forEach((branch, idx) => {
    const enOut = formatAudioTranscript(branch.audioTranscript, 'en');
    const trOut = formatAudioTranscript(branch.audioTranscript, 'tr');
    const roOut = formatAudioTranscript(branch.audioTranscript, 'ro');
    const ukOut = formatAudioTranscript(branch.audioTranscript, 'uk');

    assert.ok(enOut.length > 0, `${branch.id} EN transcript empty`);
    assert.ok(trOut.length > 0, `${branch.id} TR transcript empty`);
    assert.ok(!enOut.includes('|'), `${branch.id} EN should not contain raw delimiter`);
    assert.ok(!trOut.includes('|'), `${branch.id} TR should not contain raw delimiter`);
    assert.ok(!enOut.includes(trMonths[idx]), `${branch.id} EN should not contain Turkish segment`);
    assert.ok(trOut.includes(trMonths[idx]), `${branch.id} TR should contain Turkish segment`);
    assert.equal(roOut, enOut);
    assert.equal(ukOut, enOut);
  });

  assert.equal(formatAudioTranscript({ en: 'English', tr: 'Türkçe' }, 'tr'), 'Türkçe');
  assert.equal(formatAudioTranscript({ en: 'English', tr: 'Türkçe' }, 'en'), 'English');
  assert.equal(formatAudioTranscript('Single sentence transcript', 'en'), 'Single sentence transcript');
  assert.equal(formatAudioTranscript('', 'en'), '');
});

test('isJanuaryPadletTarget rejects Sep-Dec Padlets and PDFs, accepts only January 2027 targets', () => {
  const janBranch = TREE_BRANCHES.find((b) => b.id === 'jan-2027');
  assert.ok(janBranch);

  for (const id of ['sep-2026', 'oct-2026', 'nov-2026', 'dec-2026', 'feb-2027', 'mar-2027', 'apr-2027', 'may-jun-2027']) {
    const b = TREE_BRANCHES.find((x) => x.id === id);
    assert.equal(
      isJanuaryPadletTarget({ branchId: id, url: b.padletUrl, januaryPadletUrl: PORTAL_LINKS.januaryPadlet }),
      false,
      `${id} must not trigger jan-padlet`
    );
  }

  assert.equal(
    isJanuaryPadletTarget({ branchId: 'sep-2026', url: 'https://drive.google.com/file/d/18r3Mi2T21eLODQivjrKEH-w7RAtJdTg7/view', januaryPadletUrl: PORTAL_LINKS.januaryPadlet }),
    false
  );
  assert.equal(isJanuaryPadletTarget({}), false);

  assert.equal(isJanuaryPadletTarget({ branchId: 'jan-2027' }), true);
  assert.equal(
    isJanuaryPadletTarget({ url: `${PORTAL_LINKS.januaryPadlet}/`, januaryPadletUrl: PORTAL_LINKS.januaryPadlet }),
    true
  );
  assert.equal(
    isJanuaryPadletTarget({ url: janBranch.padletUrl, januaryPadletUrl: PORTAL_LINKS.januaryPadlet }),
    true
  );
});

test('getOrCreateSessionEntryKey persists valid key, regenerates corrupted key, and handles storage errors', () => {
  const storage = createMemoryStorage();
  const key1 = getOrCreateSessionEntryKey(storage);
  assert.match(key1, /^pv-[a-z0-9-]{9,80}$/i);
  assert.equal(storage.dump()[SESSION_KEY_STORAGE], key1);

  const key2 = getOrCreateSessionEntryKey(storage);
  assert.equal(key2, key1);

  const badStorage = createMemoryStorage({ [SESSION_KEY_STORAGE]: 'invalid' });
  const healed = getOrCreateSessionEntryKey(badStorage);
  assert.notEqual(healed, 'invalid');
  assert.match(healed, /^pv-[a-z0-9-]{9,80}$/i);

  const throwingStorage = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); }
  };
  const fallbackKey = getOrCreateSessionEntryKey(throwingStorage);
  assert.match(fallbackKey, /^pv-[a-z0-9-]{9,80}$/i);
});

test('validateLeaderboardSubmission blocks unselected school, short alias, and PII; resolves valid school country', () => {
  assert.equal(getDisplaySchool(''), DEFAULT_GUEST_SCHOOL);
  assert.equal(resolveSchoolCountry('Ankara Lisesi', PARTNER_SCHOOLS), 'TR');
  assert.equal(resolveSchoolCountry('Liceul Teoretic “Aurel Vlaicu”', PARTNER_SCHOOLS), 'RO');
  assert.equal(resolveSchoolCountry('', PARTNER_SCHOOLS), 'INT');

  // Empty school must never silently default to TOKİ Kayaşehir MTAL
  assert.deepEqual(
    validateLeaderboardSubmission({
      alias: 'Deniz K.',
      school: '',
      avatarId: 'dove',
      schools: PARTNER_SCHOOLS,
      allowedAvatars: AVATAR_IDS
    }),
    { ok: false, error: 'school_required' }
  );

  // Unknown school blocked
  assert.deepEqual(
    validateLeaderboardSubmission({
      alias: 'Deniz K.',
      school: 'Fake School',
      avatarId: 'dove',
      schools: PARTNER_SCHOOLS,
      allowedAvatars: AVATAR_IDS
    }),
    { ok: false, error: 'school_required' }
  );

  // Short alias blocked
  assert.deepEqual(
    validateLeaderboardSubmission({
      alias: 'A',
      school: 'Ankara Lisesi',
      avatarId: 'dove',
      schools: PARTNER_SCHOOLS,
      allowedAvatars: AVATAR_IDS
    }),
    { ok: false, error: 'alias_required' }
  );

  // PII blocked (email, phone, URL)
  for (const bad of ['test@example.com', '+90 555 123 4567', 'visit example.com']) {
    assert.deepEqual(
      validateLeaderboardSubmission({
        alias: bad,
        school: 'Ankara Lisesi',
        avatarId: 'dove',
        schools: PARTNER_SCHOOLS,
        allowedAvatars: AVATAR_IDS
      }),
      { ok: false, error: 'pii_blocked' }
    );
  }

  // Valid partner school submission
  assert.deepEqual(
    validateLeaderboardSubmission({
      alias: 'Deniz K.',
      school: 'Ankara Lisesi',
      avatarId: 'star',
      schools: PARTNER_SCHOOLS,
      allowedAvatars: AVATAR_IDS
    }),
    {
      ok: true,
      payload: {
        alias: 'Deniz K.',
        school: 'Ankara Lisesi',
        country: 'TR',
        avatarId: 'star'
      }
    }
  );

  // Valid explicit Guest school submission + fallback avatar check
  assert.deepEqual(
    validateLeaderboardSubmission({
      alias: 'Hope',
      school: DEFAULT_GUEST_SCHOOL,
      avatarId: 'not-an-avatar',
      schools: PARTNER_SCHOOLS,
      allowedAvatars: AVATAR_IDS
    }),
    {
      ok: true,
      payload: {
        alias: 'Hope',
        school: DEFAULT_GUEST_SCHOOL,
        country: 'INT',
        avatarId: 'dove'
      }
    }
  );
});

test('isEntryPassportComplete requires explicit school selection and non-empty display name', () => {
  assert.equal(isEntryPassportComplete({ schoolChosen: false, school: 'Ankara Lisesi', displayName: 'Deniz K.' }), false);
  assert.equal(isEntryPassportComplete({ schoolChosen: true, school: '', displayName: 'Deniz K.' }), false);
  assert.equal(isEntryPassportComplete({ schoolChosen: true, school: '   ', displayName: 'Deniz K.' }), false);
  assert.equal(isEntryPassportComplete({ schoolChosen: true, school: 'Ankara Lisesi', displayName: '' }), false);
  assert.equal(isEntryPassportComplete({ schoolChosen: true, school: 'Ankara Lisesi', displayName: '  ' }), false);
  assert.equal(isEntryPassportComplete({}), false);
  assert.equal(isEntryPassportComplete({ schoolChosen: true, school: 'Ankara Lisesi', displayName: 'Deniz K.' }), true);
});

test('saveExplorerSession, loadExplorerSession and clearExplorerSession round-trip cleanly without defaulting Guest school', () => {
  const storage = createMemoryStorage();
  assert.equal(loadExplorerSession(storage), null);

  const ok = saveExplorerSession(storage, {
    lang: 'tr',
    schoolChosen: true,
    avatarChosen: true,
    explorer: {
      displayName: 'Deniz K.',
      school: 'Ankara Lisesi',
      country: 'TR',
      avatarId: 'star',
      contactEmail: '',
      score: 45,
      leavesPosted: 2,
      harvestedFruits: new Set(['fruit-roots-1']),
      visitedBranches: new Set(['sep-2026']),
      cluesHeard: new Set(['sep-2026']),
      januaryTasks: new Set(['jan-passport'])
    }
  });
  assert.equal(ok, true);
  assert.ok(storage.dump()[EXPLORER_STORAGE_KEY]);

  const loaded = loadExplorerSession(storage);
  assert.deepEqual(loaded, {
    displayName: 'Deniz K.',
    explorerCode: '',
    school: 'Ankara Lisesi',
    country: 'TR',
    avatarId: 'star',
    contactEmail: '',
    schoolChosen: true,
    avatarChosen: true,
    lang: 'tr',
    score: 45,
    leavesPosted: 2,
    harvestedFruits: ['fruit-roots-1'],
    visitedBranches: ['sep-2026'],
    cluesHeard: ['sep-2026'],
    januaryTasks: ['jan-passport']
  });

  // Guest fallback school must never be persisted as a chosen real school
  saveExplorerSession(storage, {
    lang: 'en',
    schoolChosen: true,
    avatarChosen: false,
    explorer: { school: DEFAULT_GUEST_SCHOOL, displayName: 'Guest' }
  });
  const guestLoaded = loadExplorerSession(storage);
  assert.equal(guestLoaded.school, '');
  assert.equal(guestLoaded.schoolChosen, false);

  assert.equal(clearExplorerSession(storage), true);
  assert.equal(loadExplorerSession(storage), null);

  const badStorage = createMemoryStorage({ [EXPLORER_STORAGE_KEY]: '{not-json' });
  assert.equal(loadExplorerSession(badStorage), null);
});

test('mergeExplorerProfile restores cloud profile on blank form and merges progress monotonically without overwriting chosen school', () => {
  const blankCurrent = {
    schoolChosen: false,
    avatarChosen: false,
    explorer: {
      displayName: '',
      school: '',
      country: 'INT',
      avatarId: 'dove',
      contactEmail: '',
      score: 0,
      leavesPosted: 0,
      harvestedFruits: new Set(),
      visitedBranches: new Set(),
      cluesHeard: new Set(),
      januaryTasks: new Set()
    }
  };
  const cloud = {
    displayName: 'Deniz K.',
    school: 'Ankara Lisesi',
    country: 'TR',
    avatarId: 'crane',
    score: 80,
    leavesPosted: 1,
    harvestedFruits: ['fruit-roots-1', 'fruit-oct-1'],
    visitedBranches: ['sep-2026'],
    cluesHeard: ['sep-2026'],
    januaryTasks: ['jan-passport', 'jan-dove']
  };

  const restored = mergeExplorerProfile(blankCurrent, cloud, { preferIncomingIdentity: false });
  assert.equal(restored.schoolChosen, true);
  assert.equal(restored.avatarChosen, true);
  assert.equal(restored.explorer.school, 'Ankara Lisesi');
  assert.equal(restored.explorer.country, 'TR');
  assert.equal(restored.explorer.displayName, 'Deniz K.');
  assert.equal(restored.explorer.avatarId, 'crane');
  assert.equal(restored.explorer.score, 80);
  assert.deepEqual(Array.from(restored.explorer.harvestedFruits), ['fruit-roots-1', 'fruit-oct-1']);
  assert.deepEqual(Array.from(restored.explorer.januaryTasks), ['jan-passport', 'jan-dove']);

  // Existing explicit school must not be overwritten by Guest/empty or another school when preferIncomingIdentity=false
  const chosenCurrent = {
    schoolChosen: true,
    avatarChosen: true,
    explorer: {
      displayName: 'Ayşe Y.',
      school: 'Ankara Lisesi',
      country: 'TR',
      avatarId: 'olive',
      contactEmail: '',
      score: 110,
      leavesPosted: 3,
      harvestedFruits: new Set(['fruit-nov-1']),
      visitedBranches: new Set(['nov-2026']),
      cluesHeard: new Set(),
      januaryTasks: new Set(['jan-leaf'])
    }
  };
  const merged = mergeExplorerProfile(chosenCurrent, {
    ...cloud,
    school: DEFAULT_GUEST_SCHOOL,
    displayName: 'Explorer',
    score: 50
  });
  assert.equal(merged.schoolChosen, true);
  assert.equal(merged.explorer.school, 'Ankara Lisesi');
  assert.equal(merged.explorer.displayName, 'Ayşe Y.');
  assert.equal(merged.explorer.avatarId, 'olive');
  assert.equal(merged.explorer.score, 110);
  assert.equal(merged.explorer.leavesPosted, 3);
  assert.ok(merged.explorer.harvestedFruits.has('fruit-nov-1'));
  assert.ok(merged.explorer.harvestedFruits.has('fruit-roots-1'));
  assert.ok(merged.explorer.januaryTasks.has('jan-leaf'));
  assert.ok(merged.explorer.januaryTasks.has('jan-dove'));
});

test('all 4 LIVE_UI locales provide Google sign-in and session continuity strings', () => {
  const strKeys = ['welcomeBack', 'signedInAs', 'savedSession', 'switchAccount', 'clearSaved', 'orManual'];
  for (const lang of ['en', 'tr', 'ro', 'uk']) {
    const ui = LIVE_UI[lang];
    for (const k of strKeys) {
      assert.equal(typeof ui?.[k], 'string', `${lang}.${k} must be a string`);
      assert.ok(ui[k].trim().length > 0, `${lang}.${k} must be non-empty`);
    }
    assert.equal(typeof ui?.continueAsBtn, 'function', `${lang}.continueAsBtn must be a function`);
    assert.ok(ui.continueAsBtn('Deniz').includes('Deniz'), `${lang}.continueAsBtn must include name`);
  }
});

test('generateExplorerCode, normalizeExplorerCode and isValidExplorerCode handle Turkish/Romanian diacritics', () => {
  const fixedRng = () => 0; // selects 'A'
  const trCode = generateExplorerCode('Çağrı Ş.', fixedRng);
  assert.equal(trCode, 'PV-CAGRI-AAAA');
  assert.equal(isValidExplorerCode(trCode), true);

  const roCode = generateExplorerCode('Ștefan Ț.', () => 0.5);
  assert.match(roCode, /^PV-STEFA-[A-Z0-9]{4}$/);
  assert.equal(isValidExplorerCode(roCode), true);

  assert.equal(generateExplorerCode('A', fixedRng), 'PV-EXPL-AAAA');
  assert.equal(normalizeExplorerCode('  pv-deniz-4k7m! '), 'PV-DENIZ-4K7M');
  assert.equal(isValidExplorerCode('pv-deniz-4k7m'), true);
  assert.equal(isValidExplorerCode('bad-code'), false);
  assert.equal(isValidExplorerCode(''), false);
});

test('saveLocalProfileByCode and findLocalProfileByCode restore local profile even after active session is cleared', () => {
  const storage = createMemoryStorage();
  const code = generateExplorerCode('Deniz K.', () => 0.25);

  const saved = saveLocalProfileByCode(storage, {
    lang: 'tr',
    schoolChosen: true,
    avatarChosen: true,
    explorer: {
      displayName: 'Deniz K.',
      explorerCode: code,
      school: 'Ankara Lisesi',
      country: 'TR',
      avatarId: 'dove',
      score: 65,
      harvestedFruits: new Set(['fruit-roots-1']),
      januaryTasks: new Set(['jan-passport'])
    }
  });
  assert.equal(saved, true);
  assert.ok(storage.dump()[EXPLORER_PROFILES_KEY]);

  // Simulate "Use a different student" clearing active session
  saveExplorerSession(storage, { lang: 'en', schoolChosen: false, avatarChosen: false, explorer: {} });
  clearExplorerSession(storage);
  assert.equal(loadExplorerSession(storage), null);

  // Lookup by lowercase/spaced code still finds saved local profile
  const restored = findLocalProfileByCode(storage, `  ${code.toLowerCase()}  `);
  assert.ok(restored);
  assert.equal(restored.explorerCode, code);
  assert.equal(restored.displayName, 'Deniz K.');
  assert.equal(restored.school, 'Ankara Lisesi');
  assert.equal(restored.schoolChosen, true);
  assert.equal(restored.score, 65);
  assert.deepEqual(restored.harvestedFruits, ['fruit-roots-1']);

  // Unknown or invalid codes return null
  assert.equal(findLocalProfileByCode(storage, 'PV-XXXXX-9999'), null);
  assert.equal(findLocalProfileByCode(storage, 'not-a-code'), null);

  // mergeExplorerProfile preserves existing valid explorerCode across cloud profile merge
  const merged = mergeExplorerProfile(
    {
      schoolChosen: false,
      avatarChosen: false,
      explorer: { displayName: 'Deniz K.', explorerCode: code, score: 20, harvestedFruits: new Set(), visitedBranches: new Set(), cluesHeard: new Set(), januaryTasks: new Set() }
    },
    { displayName: 'Deniz K.', school: 'Ankara Lisesi', country: 'TR', score: 90 }
  );
  assert.equal(merged.explorer.explorerCode, code);
  assert.equal(merged.explorer.school, 'Ankara Lisesi');
  assert.equal(merged.explorer.score, 90);
});

test('all 4 LIVE_UI locales provide Explorer Code strings', () => {
  const keys = ['explorerCodeLabel', 'explorerCodeNote', 'codeResumeToggle', 'codeResumePh', 'codeResumeBtn', 'codeNotFound'];
  for (const lang of ['en', 'tr', 'ro', 'uk']) {
    for (const k of keys) {
      assert.equal(typeof LIVE_UI[lang]?.[k], 'string', `${lang}.${k} must be a string`);
      assert.ok(LIVE_UI[lang][k].trim().length > 0, `${lang}.${k} must be non-empty`);
    }
  }
});



