import './style.css';
import { I18N, pickText } from './i18n.js';
import { AVATARS, renderAvatarSvg } from './avatars.js';
import { createTreeScene } from './treeScene.js';
import { createAmbientAudio } from './audioManager.js';
import { generateJanuaryScoreCard, generateKindnessPostcard } from './cardCanvas.js';
import { STATIONS, GUIDE_UI, FLOWER_EMOJI, DECOR_FLOWERS } from './guide.js';
import { buildMissionSheetCanvas, canvasesToPdfBlob } from './pdfTasks.js';
import { SEED_SPOTS } from './worldExpansion.js';
import { createLive } from './live.js';
import { createPosterMaker } from './posterMaker.js';
import { LIVE_UI, FLAGS, MANIFESTO_TEXT } from './liveUi.js';
import {
  subscribeAuthAndUserData,
  signInWithGoogle,
  signOutUser,
  saveExplorerProfile,
  addPersonalReflection,
  deletePersonalReflection,
  isCoordinatorUser,
  getStandaloneUrl
} from './firebase.js';

const params = new URLSearchParams(window.location.search);
const isEmbed = params.get('embed') === '1';
const initialLang = ['en', 'tr', 'ro', 'uk'].includes(params.get('lang')) ? params.get('lang') : 'en';

const state = {
  lang: initialLang,
  view: 'tree', // 'tree' | 'ebulletins' | 'teams' | 'studio' | 'wall' | 'rank' | 'card' | 'install' | 'notes' | 'etwinning'
  modal: null,  // { kind: 'branch'|'fruit'|'leaf', id }
  showEntry: true,
  showEntryDemo: false,
  zoomingIn: false,
  sceneMode: 'orbit',
  sceneReady: false,
  portalData: null,
  apkInfo: null,
  user: null,
  notes: [],
  authError: '',
  adminResponses: null,
  toast: '',
  doveBubble: '',
  doveSpeaking: false,
  musicState: { playing: false, muted: false, waitingForGesture: false },
  activeBranchId: 'sep-2026',
  rankTab: 'explorers',
  wallFilterPillar: 'all',
  wallFilterCountry: 'all',
  wallPreselectedQuestionId: null,
  sessionEntryKey: `rg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`,
  explorer: {
    displayName: params.get('name') || '',
    school: params.get('school') || 'İstanbul TOKİ Kayaşehir Mesleki ve Teknik Anadolu Lisesi',
    country: 'TR',
    avatarId: 'drop',
    contactEmail: '',
    score: 0,
    harvestedFruits: new Set(),
    visitedBranches: new Set(),
    cluesHeard: new Set(),
    leavesPosted: 0,
    januaryTasks: new Set()
  },
  cardIncludeEmail: false,
  cardDataUrl: '',
  postcardDataUrl: '',
  postcardMessage: '',
  guide: { active: 0, completed: new Set(), cardOpen: false, traveling: false },
  seedsCollected: new Set(),
  missionSteps: {},
  garden: { flowers: [], ideas: [], loaded: false },
  gardenTab: 'garden',
  adminGarden: null,
  vrSupported: false,
  vrActive: false,
  pdfUrl: '',
  pdfPreview: '',
  isGuest: false,
  avatarChosen: false,
  rankPopOpen: false,
  museumTopic: 'water'
};

let treeScene = null;
let live = null;
let poster = null;
let entryTimer = null;
let entryRemaining = 12;
let entryPaused = false;
const LU = () => LIVE_UI[state.lang] || LIVE_UI.en;
let toastTimer = null;
let activeAudio = null;
const ambientAudio = createAmbientAudio('/media/ambient.mp3');

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
state.seedsCollected = new Set(loadLocal('regen-seeds', []).filter((id) => SEED_SPOTS.some((s) => s.id === id)));
state.missionSteps = loadLocal('regen-mission-steps', {});
state.guide.completed = new Set(loadLocal('regen-route-done', []).filter((n) => Number.isInteger(n) && n >= 0 && n < STATIONS.length));

function g() {
  return GUIDE_UI[state.lang] || GUIDE_UI.en;
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function t() {
  return I18N[state.lang] || I18N.en;
}

function getBadgeKey(score) {
  if (score >= 300) return 'eco-pioneer';
  if (score >= 180) return 'blue-guardian';
  if (score >= 90) return 'regen-builder';
  if (score >= 30) return 'water-keeper';
  return 'new-explorer';
}

function showToast(msg) {
  state.toast = msg;
  renderChrome();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.toast = '';
    renderChrome();
  }, 4200);
}

function stopVoice() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // Ignore unsupported synthesis
  }
  state.doveSpeaking = false;
  ambientAudio.setDucked(false);
  renderDoveWidget();
}

function speakDoveClue(branchId = state.activeBranchId) {
  stopVoice();
  ambientAudio.unlock();
  const branches = state.portalData?.branches || [];
  const branch = branches.find((b) => b.id === branchId) || branches[0];
  const text = branch ? pickText(branch.doveClue, state.lang) : t().doveWelcome;
  state.doveBubble = text;
  state.doveSpeaking = true;
  ambientAudio.setDucked(true);

  if (branch && !state.explorer.cluesHeard.has(branch.id)) {
    state.explorer.cluesHeard.add(branch.id);
    state.explorer.score += 10;
    state.explorer.januaryTasks.add('jan-dove');
    syncProfileIfSignedIn();
    showToast(`💧 +10 ${t().scoreLabel}!`);
  }

  // Prefer native Web Speech API in active language (4 languages), fallback to MP3 narration for EN/TR
  let spokeViaSynth = false;
  if ('speechSynthesis' in window) {
    try {
      const utter = new SpeechSynthesisUtterance(text);
      const langMap = { tr: 'tr-TR', en: 'en-US', ro: 'ro-RO', uk: 'uk-UA' };
      utter.lang = langMap[state.lang] || 'en-US';
      utter.rate = 0.98;
      utter.onend = () => {
        state.doveSpeaking = false;
        ambientAudio.setDucked(false);
        renderDoveWidget();
      };
      utter.onerror = () => {
        state.doveSpeaking = false;
        ambientAudio.setDucked(false);
        renderDoveWidget();
      };
      window.speechSynthesis.speak(utter);
      spokeViaSynth = true;
    } catch {
      spokeViaSynth = false;
    }
  }
  if (!spokeViaSynth && branch?.audioSrc) {
    activeAudio = new Audio(branch.audioSrc);
    activeAudio.onended = () => {
      state.doveSpeaking = false;
      ambientAudio.setDucked(false);
      renderDoveWidget();
    };
    activeAudio.play().catch(() => {
      state.doveSpeaking = false;
      ambientAudio.setDucked(false);
      renderDoveWidget();
    });
  }
  renderChrome();
}

async function syncProfileIfSignedIn() {
  if (!state.user) return;
  try {
    await saveExplorerProfile(state.user, {
      displayName: state.explorer.displayName || state.user.displayName || 'Explorer',
      avatarId: state.explorer.avatarId,
      school: state.explorer.school,
      country: state.explorer.country,
      contactEmail: state.explorer.contactEmail || state.user.email || '',
      language: state.lang,
      score: state.explorer.score,
      harvestedFruits: Array.from(state.explorer.harvestedFruits),
      visitedBranches: Array.from(state.explorer.visitedBranches),
      cluesHeard: Array.from(state.explorer.cluesHeard),
      leavesPosted: state.explorer.leavesPosted,
      januaryTasks: Array.from(state.explorer.januaryTasks)
    });
  } catch (err) {
    console.warn('Explorer profile sync deferred:', err?.message || err);
  }
}

async function fetchPortalData() {
  let pRes = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    pRes = await fetch('/api/portal-data').catch(() => null);
    if (pRes && pRes.ok) break;
    if (attempt < 2) await new Promise((r) => setTimeout(r, 500));
  }
  const apkRes = await fetch('/api/apk-info').catch(() => null);
  if (!pRes || !pRes.ok) throw new Error('portal_load_failed');
  state.portalData = await pRes.json();
  if (apkRes && apkRes.ok) {
    state.apkInfo = await apkRes.json();
  }
  const schoolObj = state.portalData.schools?.find((s) => s.name === state.explorer.school);
  if (schoolObj) state.explorer.country = schoolObj.country;
}

function syncSceneData() {
  if (!treeScene || !state.portalData) return;
  treeScene.setBranches(state.portalData.branches || [], state.lang);
  treeScene.setFruits(state.portalData.fruits || [], Array.from(state.explorer.harvestedFruits), state.lang);
  treeScene.setResponses(state.portalData.responses || []);
}

// ---------------- Wide world: route, stations, seeds, garden, board, product fruits ----------------
function syncWorldData() {
  if (!treeScene || !state.portalData) return;
  treeScene.setRoute(STATIONS.map((s, i) => ({ ...s, index: i, label: `${i + 1}. ${pickText(s.title, state.lang)}` })));
  treeScene.setStationProgress(state.guide.active, Array.from(state.guide.completed));
  treeScene.setCollectedSeeds(Array.from(state.seedsCollected));
  treeScene.setProducts((state.portalData.products || []).map((p) => ({
    id: p.id,
    status: p.status,
    image: p.image,
    label: `🍏 ${pickText(p.title, state.lang)}`
  })));
  syncGardenScene();
}

function syncGardenScene() {
  if (!treeScene) return;
  treeScene.setGardenFlowers([...DECOR_FLOWERS, ...state.garden.flowers]);
  treeScene.setBoard(state.portalData?.missions || [], state.garden.ideas, state.lang);
}

async function fetchGarden() {
  try {
    const res = await fetch('/api/garden');
    if (!res.ok) return;
    const data = await res.json();
    state.garden.flowers = data.flowers || [];
    state.garden.ideas = data.ideas || [];
    state.garden.loaded = true;
    syncGardenScene();
    if (state.view === 'garden') renderDrawer();
  } catch {
    // garden is optional; keep decorative flowers
  }
}

function speakText(text) {
  stopVoice();
  ambientAudio.unlock();
  if (!('speechSynthesis' in window) || !text) return;
  try {
    const utter = new SpeechSynthesisUtterance(text);
    const langMap = { tr: 'tr-TR', en: 'en-US', ro: 'ro-RO', uk: 'uk-UA' };
    utter.lang = langMap[state.lang] || 'en-US';
    utter.rate = 0.97;
    const done = () => { ambientAudio.setDucked(false); };
    utter.onend = done;
    utter.onerror = done;
    ambientAudio.setDucked(true);
    window.speechSynthesis.speak(utter);
  } catch {
    ambientAudio.setDucked(false);
  }
}

function stationText(st) {
  return [pickText(st.title, state.lang), ...((st.lines?.[state.lang] || st.lines?.en) || [])].join('. ');
}

function goStation(index, { speak = false } = {}) {
  const i = Math.max(0, Math.min(STATIONS.length - 1, index));
  state.guide.active = i;
  state.guide.cardOpen = true;
  state.guide.traveling = true;
  state.guide.speakOnArrive = speak;
  if (state.sceneMode === 'tour') state.sceneMode = 'orbit';
  treeScene?.setStationProgress(i, Array.from(state.guide.completed));
  treeScene?.goToStation(STATIONS[i]);
  renderFlashCard();
  renderChrome();
}

function onStationArrive() {
  if (!state.guide.traveling) return;
  state.guide.traveling = false;
  const i = state.guide.active;
  if (!state.guide.completed.has(i)) {
    state.guide.completed.add(i);
    saveLocal('regen-route-done', Array.from(state.guide.completed));
    state.explorer.score += 2;
    if (state.guide.completed.size === STATIONS.length) {
      state.explorer.januaryTasks.add('jan-route');
      showToast('🧭 ' + g().routeProgress + ' 100% · +20 ★');
      state.explorer.score += 20;
    }
    syncProfileIfSignedIn();
  }
  treeScene?.setStationProgress(i, Array.from(state.guide.completed));
  if (state.guide.speakOnArrive) speakText(stationText(STATIONS[i]));
  renderFlashCard();
  renderChrome();
}

function collectSeed(id) {
  if (!id || state.seedsCollected.has(id)) return;
  state.seedsCollected.add(id);
  saveLocal('regen-seeds', Array.from(state.seedsCollected));
  treeScene?.setCollectedSeeds(Array.from(state.seedsCollected));
  state.explorer.score += 5;
  if (state.seedsCollected.size >= SEED_SPOTS.length) {
    state.explorer.januaryTasks.add('jan-seeds');
    state.explorer.score += 25;
    showToast(g().seedAll);
  } else {
    showToast(`${g().seedToast} (${state.seedsCollected.size}/${SEED_SPOTS.length})`);
  }
  syncProfileIfSignedIn();
  renderFlashCard();
}

function openView(view, extra = {}) {
  state.modal = null;
  state.view = view;
  Object.assign(state, extra);
  renderChrome();
  renderDrawer();
}

function runStationAction(action) {
  if (!action) return;
  if (action === 'fruit') {
    const fruits = state.portalData?.fruits || [];
    const next = fruits.find((f) => !state.explorer.harvestedFruits.has(f.id)) || fruits[0];
    if (next) { state.view = 'tree'; state.modal = { kind: 'fruit', id: next.id }; renderDrawer(); renderChrome(); }
  } else if (action === 'garden') openView('garden', { gardenTab: 'garden' });
  else if (action === 'board') openView('garden', { gardenTab: 'board' });
  else if (action === 'cinema') openEntryDemoModal();
  else if (action === 'etwinning') openView('etwinning');
  else if (action === 'missions') openView('missions');
  else {
    if (action === 'ebulletins') state.explorer.januaryTasks.add('jan-padlet');
    openView(action);
  }
}

function renderFlashCard() {
  const root = document.getElementById('flash-card-root');
  if (!root) return;
  const G = g();
  const seedsTxt = `🌱 ${state.seedsCollected.size}/${SEED_SPOTS.length}`;
  const routeTxt = `🧭 ${state.guide.completed.size}/${STATIONS.length}`;
  if (state.showEntry || state.vrActive) { root.innerHTML = ''; return; }
  if (!state.guide.cardOpen) {
    root.innerHTML = `
      <div class="mission-bar" role="status">
        <button class="mb-btn" id="mb-open" title="${esc(G.routeBtn)}">${routeTxt}</button>
        <span class="mb-seeds" title="${esc(G.seeds)}">${seedsTxt}</span>
      </div>`;
    root.querySelector('#mb-open').onclick = () => { state.guide.cardOpen = true; renderFlashCard(); };
    return;
  }
  const i = state.guide.active;
  const st = STATIONS[i];
  const lines = st.lines?.[state.lang] || st.lines?.en || [];
  const pct = Math.round((state.guide.completed.size / STATIONS.length) * 100);
  root.innerHTML = `
    <section class="flash-card" style="--fc:${esc(st.color)}" aria-live="polite">
      <header class="fc-head">
        <span class="fc-step">${esc(G.station)} ${i + 1}/${STATIONS.length}</span>
        <span class="fc-meta">${routeTxt} · ${seedsTxt}</span>
        <button class="fc-x" id="fc-close" aria-label="${esc(t().close)}">×</button>
      </header>
      <div class="fc-progress"><span style="width:${pct}%"></span></div>
      <div class="fc-body">
        <div class="fc-icon">${esc(st.icon)}</div>
        <div>
          <h3>${esc(pickText(st.title, state.lang))}${state.guide.traveling ? ' <span class="fc-walking">…</span>' : ''}</h3>
          <ol>${lines.map((ln) => `<li>${esc(ln)}</li>`).join('')}</ol>
        </div>
      </div>
      <div class="fc-actions">
        <button class="fc-btn" id="fc-listen">${esc(G.listen)}</button>
        ${st.action ? `<button class="fc-btn primary" id="fc-action">${esc(pickText(st.actionLabel, state.lang))}</button>` : ''}
        <button class="fc-btn" id="fc-capture" title="${esc(LU().posterCardTitle)}">${esc(LU().capture)}</button>
      </div>
    </section>`;
  root.querySelector('#fc-close').onclick = () => { state.guide.cardOpen = false; stopVoice(); renderFlashCard(); };
  root.querySelector('#fc-capture').onclick = () => poster?.capture();
  root.querySelector('#fc-listen').onclick = () => speakText(stationText(st));
  root.querySelector('#fc-action')?.addEventListener('click', () => runStationAction(st.action));
}

function renderStepper() {
  const root = document.getElementById('route-stepper-root');
  if (!root) return;
  if (state.showEntry || state.vrActive) { root.innerHTML = ''; return; }
  const T = LU();
  const i = state.guide.active;
  const st = STATIONS[i];
  root.innerHTML = `<nav class="route-stepper" aria-label="route">
    <button class="rs-btn" id="rs-prev" ${i === 0 ? 'disabled' : ''}>${esc(T.back)}</button>
    <button class="rs-mid" id="rs-mid" title="${esc(g().routeBtn)}">
      <span class="rs-icon">${esc(st.icon)}</span>
      <span class="rs-text"><small>${esc(T.step)} ${i + 1}/${STATIONS.length}</small><strong>${esc(pickText(st.title, state.lang))}</strong></span>
      <span class="rs-dots">${STATIONS.map((_, k) => `<i class="${k === i ? 'on' : state.guide.completed.has(k) ? 'done' : ''}"></i>`).join('')}</span>
    </button>
    <button class="rs-btn gold" id="rs-next" ${i >= STATIONS.length - 1 && state.guide.cardOpen ? 'disabled' : ''}>${esc(T.next)}</button>
  </nav>`;
  root.querySelector('#rs-prev').onclick = () => goStation(i - 1, { speak: true });
  root.querySelector('#rs-next').onclick = () => goStation(state.guide.cardOpen ? i + 1 : i, { speak: true });
  root.querySelector('#rs-mid').onclick = () => { state.guide.cardOpen = !state.guide.cardOpen; renderFlashCard(); renderStepper(); };
}

function markBranchVisited(branchId) {
  state.activeBranchId = branchId;
  if (!state.explorer.visitedBranches.has(branchId)) {
    state.explorer.visitedBranches.add(branchId);
    state.explorer.score += 5;
    syncProfileIfSignedIn();
  }
}

function handleSceneSelect(target) {
  if (!target) return;
  if (target.kind === 'station') {
    goStation(Number(target.index) || 0, { speak: true });
    return;
  }
  if (target.kind === 'seed') {
    state.guide.traveling = false;
    collectSeed(target.id);
    return;
  }
  if (target.kind === 'product') {
    state.view = 'tree';
    state.modal = { kind: 'product', id: target.id };
    renderDrawer();
    return;
  }
  if (target.kind === 'garden') { openView('garden', { gardenTab: 'garden' }); return; }
  if (target.kind === 'board') { openView('garden', { gardenTab: 'board' }); return; }
  if (target.kind === 'cinema') { openEntryDemoModal(); return; }
  if (target.kind === 'museum') { openView('museum', { museumTopic: target.id === 'door' ? 'art' : target.id }); return; }
  if (target.kind === 'lounge') { showToast('🤝 ' + LU().teamSoon); return; }
  if (target.kind === 'dove') {
    speakDoveClue(state.activeBranchId);
  } else if (target.kind === 'etwinning-gate') {
    state.view = 'etwinning';
    state.modal = null;
    renderDrawer();
  } else if (target.kind === 'totem') {
    state.view = target.id;
    state.modal = null;
    if (target.id === 'ebulletins') state.explorer.januaryTasks.add('jan-padlet');
    renderDrawer();
    renderChrome();
  } else if (target.kind === 'branch') {
    markBranchVisited(target.id);
    treeScene?.teleportTo(target.id, state.portalData?.branches || []);
    state.view = 'tree';
    state.modal = { kind: 'branch', id: target.id };
    renderDrawer();
    renderChrome();
  } else if (target.kind === 'fruit') {
    state.view = 'tree';
    state.modal = { kind: 'fruit', id: target.id };
    renderDrawer();
  } else if (target.kind === 'leaf') {
    state.view = 'tree';
    state.modal = { kind: 'leaf', id: target.id };
    renderDrawer();
  }
}

function closeEntryDemoModal() {
  state.showEntryDemo = false;
  const v = document.getElementById('entry-demo-video');
  if (v) v.pause();
  ambientAudio.setSuspended(false);
  const mr = document.getElementById('demo-modal-root');
  if (mr) mr.innerHTML = '';
}

function renderHowStepsHtml(d) {
  const steps = d.howSteps || [];
  return `<div class="how-strip">${steps.map((s) => `
    <div class="how-step">
      <span class="how-icon">${esc(s.icon)}</span>
      <div>
        <strong>${esc(s.title)}</strong>
        <small>${esc(s.desc)}</small>
      </div>
    </div>
  `).join('')}</div>`;
}

function bindVideoAudioSync(videoEl) {
  if (!videoEl) return;
  videoEl.addEventListener('play', () => ambientAudio.setSuspended(true));
  videoEl.addEventListener('pause', () => ambientAudio.setSuspended(false));
  videoEl.addEventListener('ended', () => ambientAudio.setSuspended(false));
}

function openEntryDemoModal() {
  state.showEntryDemo = true;
  const mr = document.getElementById('demo-modal-root');
  if (!mr) return;
  const d = t();
  mr.innerHTML = `
    <div class="demo-modal-backdrop" id="entry-demo-backdrop">
      <div class="drawer demo-modal" role="dialog" aria-modal="true" aria-label="${esc(d.demoTitle)}">
        <div class="drawer-head">
          <div>
            <h2>${esc(d.demoTitle)}</h2>
            <p>${esc(d.demoSub)}</p>
          </div>
          <button class="close-btn" id="entry-demo-close" aria-label="${esc(d.close)}">×</button>
        </div>
        <div class="demo-video-wrap">
          <video id="entry-demo-video" controls autoplay playsinline preload="metadata" poster="/media/covers/cover-results-v1.jpg" src="/media/stemcycle-demo.mp4?v=1"></video>
        </div>
        ${renderHowStepsHtml(d)}
        <div class="btn-row" style="justify-content:center;margin-top:14px">
          <button type="button" class="btn-primary" id="demo-enter-btn">${esc(d.demoStartBtn)}</button>
          <button type="button" class="btn-secondary" id="demo-tour-btn">${esc(d.demoTourBtn)}</button>
        </div>
      </div>
    </div>
  `;
  const vid = mr.querySelector('#entry-demo-video');
  bindVideoAudioSync(vid);
  vid?.play?.().catch(() => null);
  mr.querySelector('#entry-demo-close').onclick = closeEntryDemoModal;
  mr.querySelector('#entry-demo-backdrop').onclick = (e) => {
    if (e.target.id === 'entry-demo-backdrop') closeEntryDemoModal();
  };
  mr.querySelector('#demo-enter-btn').onclick = () => {
    closeEntryDemoModal();
    if (state.showEntry) triggerPosterZoomEnter(true);
    else { state.view = 'tree'; state.modal = null; treeScene?.teleportTo('center-tree'); renderDrawer(); renderChrome(); }
  };
  mr.querySelector('#demo-tour-btn').onclick = () => {
    closeEntryDemoModal();
    state.sceneMode = 'tour';
    if (state.showEntry) {
      triggerPosterZoomEnter(true, 'tour');
    } else {
      state.view = 'tree'; state.modal = null;
      treeScene?.setMode('tour');
      renderDrawer(); renderChrome();
    }
  };
}

function triggerPosterZoomEnter(savePassport = true, startMode = null) {
  closeEntryDemoModal();
  ambientAudio.unlock();
  stopEntryTimer();
  state.isGuest = !savePassport;
  if (!savePassport && !state.explorer.displayName) state.explorer.displayName = '';
  if (savePassport) {
    state.explorer.januaryTasks.add('jan-passport');
    if (state.explorer.score === 0) state.explorer.score += 10;
    syncProfileIfSignedIn();
  }
  state.zoomingIn = true;
  const ov = document.getElementById('entry-overlay');
  if (ov) ov.classList.add('zooming-in');
  setTimeout(() => {
    state.showEntry = false;
    state.zoomingIn = false;
    if (ov) ov.remove();
    if (startMode === 'tour') {
      state.sceneMode = 'tour';
      treeScene?.setMode('tour');
      state.guide.cardOpen = false;
    } else {
      state.sceneMode = 'orbit';
      treeScene?.setMode('orbit');
      const firstOpen = STATIONS.findIndex((_, i) => !state.guide.completed.has(i));
      goStation(firstOpen < 0 ? 0 : firstOpen);
      setTimeout(() => showToast(`👆 ${g().walkHint}`), 900);
    }
    setTimeout(() => showToast(LU().posterReminder), 6500);
    state.doveBubble = '';
    live?.beat();
    renderChrome();
    renderFlashCard();
  }, 680);
}

function buildShell() {
  const app = document.getElementById('app');
  if (isEmbed) app.classList.add('portal-embed');
  app.innerHTML = `
    <div id="scene-host"></div>
    <header class="topbar" id="topbar"></header>
    <div id="ticker-root"></div>
    <div id="route-stepper-root"></div>
    <div id="rank-pop-root"></div>
    <div id="scene-loading" class="scene-loader"><span class="scene-loader-spinner"></span><span id="scene-loading-text">${esc(t().sceneLoading)}</span></div>
    <div id="hover-tip" class="hover-tip" hidden></div>
    <div id="walk-pad" class="walk-pad" hidden aria-label="3D movement">
      <div></div><button type="button" data-mv="forward" title="Forward / İleri" aria-label="Forward">↑</button><div></div>
      <button type="button" data-mv="left" title="Turn Left / Sola Dön" aria-label="Turn Left">↶</button>
      <button type="button" data-mv="back" title="Back / Geri" aria-label="Back">↓</button>
      <button type="button" data-mv="right" title="Turn Right / Sağa Dön" aria-label="Turn Right">↷</button>
    </div>
    <div class="dove-widget" id="dove-widget"></div>
    <div id="flash-card-root"></div>
    <nav class="hud-bar" id="hud-bar"></nav>
    <div id="drawer-root"></div>
    <div id="entry-root"></div>
    <div id="live-dock-root"></div>
    <div id="demo-mini-root"></div>
    <div id="demo-modal-root"></div>
    <div id="stats-modal-root"></div>
    <div id="poster-root"></div>
    <div id="toast-root"></div>
  `;

  document.querySelectorAll('#walk-pad [data-mv]').forEach((btn) => {
    const dir = btn.dataset.mv;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture?.(e.pointerId); } catch {}
      treeScene?.nudgeMove?.(dir);
      treeScene?.setMoveKey(dir, true);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) =>
      btn.addEventListener(ev, () => treeScene?.setMoveKey(dir, false))
    );
  });

  treeScene = createTreeScene(document.getElementById('scene-host'), {
    onSelect: handleSceneSelect,
    onSeedCollect: collectSeed,
    onArrive: onStationArrive,
    onWalk: () => { state.guide.traveling = false; renderFlashCard(); },
    onVRChange: (active) => {
      state.vrActive = !!active;
      renderChrome();
      renderFlashCard();
    },
    onAssetsReady: () => {
      state.sceneReady = true;
      const el = document.getElementById('scene-loading');
      if (el) {
        el.classList.add('hidden');
        setTimeout(() => el.remove(), 550);
      }
    },
    onHover: (label, x, y) => {
      const tip = document.getElementById('hover-tip');
      if (!tip) return;
      if (!label) { tip.hidden = true; return; }
      tip.textContent = label;
      tip.style.left = `${x}px`;
      tip.style.top = `${y}px`;
      tip.hidden = false;
    }
  });

  live = createLive({
    state,
    scene: () => treeScene,
    esc,
    avatar: renderAvatarSvg,
    toast: showToast,
    isCoordinator: () => !!(state.user && isCoordinatorUser(state.user)),
    idToken: () => state.user?.getIdToken(),
    onChange: () => { updateOnlinePill(); },
    onStats: () => { if (state.showEntry) refreshEntryLive(); }
  });
  poster = createPosterMaker({
    state,
    scene: () => treeScene,
    esc,
    toast: showToast,
    stepLabel: () => pickText(STATIONS[state.guide.active]?.title, state.lang) || 'STEMCYCLE-G2B REGEN',
    monthLabel: () => new Date().toLocaleDateString(state.lang, { month: 'long', year: 'numeric' })
  });
}

function renderChrome() {
  const d = t();
  const loadingText = document.getElementById('scene-loading-text');
  if (loadingText) loadingText.textContent = d.sceneLoading;
  const topbar = document.getElementById('topbar');
  if (topbar) {
    const navItems = [
      ['missions', g().navMissions],
      ['ebulletins', d.navBulletins],
      ['teams', d.navTeams],
      ['garden', g().tabGarden],
      ['wall', d.navWall],
      ['rank', d.navRank],
      ['card', d.navCard],
      ['install', d.navInstall],
      ['demo', d.navDemo]
    ];
    const ms = state.musicState || { playing: false, muted: false, waitingForGesture: false };
    const musicCls = ms.playing ? 'active' : ms.waitingForGesture && !ms.muted ? 'waiting' : '';
    const musicLabel = ms.playing ? d.musicOn : ms.waitingForGesture && !ms.muted ? d.musicReady : d.musicOff;
    const musicIcon = ms.playing ? '<span class="music-dot"></span>🎵' : ms.waitingForGesture && !ms.muted ? '🎵' : '🔇';
    const LT = LU();
    const prevNavScroll = topbar.querySelector('#nav-pills')?.scrollLeft || 0;
    topbar.innerHTML = `
      <div class="brand">
        <img class="brand-logo" src="/media/regen-logo-v1.png" alt="STEMCYCLE-G2B REGEN" />
        <div class="brand-text">
          <strong>${esc(d.brandTitle)}</strong>
          <small>${esc(LT.motto)}</small>
        </div>
      </div>
      <div class="nav-wrap">
        <button class="nav-arrow" id="nav-left" aria-label="scroll left">‹</button>
        <div class="nav-pills" id="nav-pills">
          ${navItems.map(([id, label]) => `<button class="nav-btn ${state.view === id && !state.modal ? 'active' : ''}" data-nav="${id}">${esc(label)}</button>`).join('')}
          <button class="nav-btn ${state.view === 'museum' ? 'active' : ''}" data-nav="museum">🏛️ ${esc(LT.museumDoor)}</button>
        </div>
        <button class="nav-arrow" id="nav-right" aria-label="scroll right">›</button>
      </div>
      <div class="top-actions">
        <button class="online-pill" id="online-pill" title="${esc(LT.people)}"></button>
        <button class="nav-btn rank-btn ${state.rankPopOpen ? 'active' : ''}" id="rank-pop-btn" aria-expanded="${state.rankPopOpen}">${esc(LT.rankBtn)} ▾</button>
        <button class="nav-btn" id="poster-btn" title="${esc(LT.posterCardTitle)}">${esc(LT.posterBtn)}</button>
        <button class="score-pill" id="score-pill" title="${esc(d.navCard)}">
          ${renderAvatarSvg(state.explorer.avatarId, 24)}
          <span><strong>${state.explorer.score}</strong> ★ · <strong>${state.explorer.harvestedFruits.size}</strong>/12 💧</span>
        </button>
        <button class="music-btn ${musicCls}" id="music-btn" title="${esc(musicLabel)}" aria-pressed="${ms.playing ? 'true' : 'false'}">${musicIcon} <span>${esc(musicLabel)}</span></button>
        <button class="nav-btn" id="notes-btn" title="${esc(d.notesTitle)}">${state.user ? '👤' : '🔐'}</button>
      </div>
      <div class="lang-btns" role="group" aria-label="Language">
        ${[['en', 'EN'], ['tr', 'TR'], ['ro', 'RO'], ['uk', 'UK']].map(([code, lbl]) => `<button class="lang-btn ${state.lang === code ? 'active' : ''}" data-lang="${code}" aria-pressed="${state.lang === code}">${lbl}</button>`).join('')}
      </div>
    `;
    const pills = topbar.querySelector('#nav-pills');
    pills.scrollLeft = prevNavScroll;
    const syncArrows = () => {
      topbar.querySelector('#nav-left').classList.toggle('show', pills.scrollLeft > 4);
      topbar.querySelector('#nav-right').classList.toggle('show', pills.scrollLeft + pills.clientWidth < pills.scrollWidth - 4);
    };
    pills.addEventListener('scroll', syncArrows, { passive: true });
    topbar.querySelector('#nav-left').onclick = () => pills.scrollBy({ left: -220, behavior: 'smooth' });
    topbar.querySelector('#nav-right').onclick = () => pills.scrollBy({ left: 220, behavior: 'smooth' });
    requestAnimationFrame(() => {
      syncArrows();
      document.documentElement.style.setProperty('--top-h', `${topbar.offsetHeight}px`);
    });
    topbar.querySelector('#online-pill').onclick = () => live?.openDock('online');
    topbar.querySelector('#rank-pop-btn').onclick = () => { state.rankPopOpen = !state.rankPopOpen; renderRankPop(); renderChrome(); };
    topbar.querySelector('#poster-btn').onclick = () => poster?.open();
    topbar.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => setLang(b.dataset.lang); });
    updateOnlinePill();
    topbar.querySelectorAll('[data-nav]').forEach((b) => {
      b.onclick = () => {
        state.modal = null;
        state.view = b.dataset.nav;
        if (state.view === 'tree') treeScene?.teleportTo('center-tree');
        if (state.view === 'ebulletins') state.explorer.januaryTasks.add('jan-padlet');
        renderChrome();
        renderDrawer();
      };
    });
    topbar.querySelector('#score-pill').onclick = () => { state.modal = null; state.view = 'card'; renderChrome(); renderDrawer(); };
    topbar.querySelector('#music-btn').onclick = () => ambientAudio.toggle();
    topbar.querySelector('#notes-btn').onclick = () => { state.modal = null; state.view = 'notes'; renderChrome(); renderDrawer(); };
  }

  const hud = document.getElementById('hud-bar');
  if (hud) {
    const G = g();
    hud.innerHTML = `
      <button class="hud-btn route ${state.guide.cardOpen ? 'active' : ''}" id="hud-route">${esc(G.routeBtn)}</button>
      <button class="hud-btn" id="hud-center">🌳 ${esc(d.teleportCenter)}</button>
      <button class="hud-btn etw" id="hud-etw">🇪🇺 ${esc(d.teleportEtwinning)}</button>
      <button class="hud-btn ${state.sceneMode === 'orbit' ? 'active' : ''}" data-mode="orbit">${esc(d.modeOrbit)}</button>
      <button class="hud-btn ${state.sceneMode === 'walk' ? 'active' : ''}" data-mode="walk">${esc(d.modeWalk)}</button>
      <button class="hud-btn ${state.sceneMode === 'tour' ? 'active' : ''}" data-mode="tour">${esc(d.modeTour)}</button>
      ${state.vrSupported ? `<button class="hud-btn vr ${state.vrActive ? 'active' : ''}" id="hud-vr">${esc(state.vrActive ? G.vrExit : G.vrBtn)}</button>` : ''}
      <a class="hud-btn world-exit-link" href="${esc(state.portalData?.links?.experienceWorld || 'https://sev84.github.io/peaceverse-g2b-worlds/regen.html')}" target="_blank" rel="noopener noreferrer">↗ ${esc(d.worldLink)}</a>
    `;
    hud.querySelector('#hud-route').onclick = () => {
      if (state.guide.cardOpen && !state.guide.traveling) { state.guide.cardOpen = false; renderFlashCard(); renderChrome(); return; }
      goStation(state.guide.active, { speak: true });
    };
    hud.querySelector('#hud-vr')?.addEventListener('click', async () => {
      if (state.vrActive) { treeScene?.exitVR(); return; }
      ambientAudio.unlock();
      const ok = await treeScene?.enterVR();
      if (!ok) showToast('🥽 VR — ' + d.vrNote);
    });
    hud.querySelector('#hud-center').onclick = () => {
      state.view = 'tree'; state.modal = null; renderDrawer(); renderChrome();
      treeScene?.teleportTo('center-tree');
    };
    hud.querySelector('#hud-etw').onclick = () => {
      treeScene?.teleportTo('etwinning-gate');
      state.view = 'etwinning'; state.modal = null; renderDrawer(); renderChrome();
    };
    hud.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => {
        state.sceneMode = b.dataset.mode;
        treeScene?.setMode(state.sceneMode);
        const wp = document.getElementById('walk-pad');
        if (wp) wp.hidden = Boolean(state.showEntry || state.vrActive);
        document.body.classList.toggle('walk-mode', state.sceneMode === 'walk');
        renderChrome();
      };
    });
  }

  const wp = document.getElementById('walk-pad');
  if (wp) wp.hidden = Boolean(state.showEntry || state.vrActive);
  renderDoveWidget();
  renderStepper();
  live?.renderDock();

  const tr = document.getElementById('toast-root');
  if (tr) {
    tr.innerHTML = state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : '';
  }
}

function setLang(code) {
  if (!['en', 'tr', 'ro', 'uk'].includes(code)) return;
  state.lang = code;
  document.documentElement.lang = state.lang;
  syncSceneData();
  syncWorldData();
  renderChrome();
  renderDrawer();
  renderFlashCard();
  renderRankPop();
  live?.refreshLang();
  if (state.showEntry) renderEntryOverlay();
  renderDemoMini();
}

function updateOnlinePill() {
  const el = document.getElementById('online-pill');
  if (!el || !live) return;
  const others = live.online.slice(0, 3);
  el.innerHTML = `<span class="op-dot"></span><strong>${live.count || 1}</strong> <span class="op-lbl">${esc(LU().online)}</span>
    <span class="op-stack">${others.map((p) => renderAvatarSvg(p.avatarId, 20)).join('')}</span>${live.unread ? `<span class="lv-badge">${live.unread}</span>` : ''}`;
  const ec = document.getElementById('entry-online-count');
  if (ec) ec.textContent = LU().onlineNow(live.count || 1);
}

function renderRankPop() {
  const root = document.getElementById('rank-pop-root');
  if (!root) return;
  if (!state.rankPopOpen || !state.portalData) { root.innerHTML = ''; return; }
  const T = LU();
  root.innerHTML = `<div class="rank-pop" role="dialog" aria-label="${esc(T.rankBtn)}">
    <div class="rank-pop-head"><strong>${esc(T.rankBtn)}</strong><button class="lv-x" id="rank-pop-close" aria-label="${esc(T.close)}">×</button></div>
    ${live ? live.rankingHtml(state.portalData, 5) : ''}
    <div class="btn-row" style="margin-top:8px">
      <button class="btn-primary" id="rank-pop-full">${esc(T.fullRank)}</button>
      <button class="btn-secondary" id="rank-pop-stats">${esc(T.visitLog)}</button>
    </div>
  </div>`;
  const close = () => { state.rankPopOpen = false; renderRankPop(); renderChrome(); };
  root.querySelector('#rank-pop-close').onclick = close;
  root.querySelector('#rank-pop-full').onclick = () => { close(); openView('rank'); };
  root.querySelector('#rank-pop-stats').onclick = () => { close(); live?.openStatsModal(); };
}

function renderDemoMini() {
  const root = document.getElementById('demo-mini-root');
  if (!root) return;
  if (!state.showDemoMini || state.showEntryDemo) { root.innerHTML = ''; return; }
  const T = LU();
  const existing = root.querySelector('video');
  if (existing) { root.querySelector('.dm-title').textContent = T.demoMini; return; }
  root.innerHTML = `<div class="demo-mini" role="region" aria-label="${esc(T.demoMini)}">
    <div class="dm-head"><span class="dm-title">${esc(T.demoMini)}</span>
      <button id="dm-sound" class="dm-btn">${esc(T.unmute)}</button>
      <button id="dm-big" class="dm-btn" title="Fullscreen">${esc(T.enlarge)}</button>
      <button id="dm-close" class="dm-btn" aria-label="${esc(T.close)}">×</button></div>
    <video id="dm-video" muted autoplay playsinline preload="auto" src="/media/stemcycle-demo.mp4?v=1"></video>
  </div>`;
  const v = root.querySelector('#dm-video');
  v.play?.().catch(() => null);
  const close = () => { state.showDemoMini = false; saveLocal('regen-demo-mini-seen', true); try { v.pause(); } catch { /* */ } root.innerHTML = ''; ambientAudio.setSuspended(false); };
  v.addEventListener('ended', close);
  root.querySelector('#dm-close').onclick = close;
  root.querySelector('#dm-sound').onclick = (e) => {
    v.muted = !v.muted;
    e.currentTarget.textContent = v.muted ? LU().unmute : LU().mute;
    ambientAudio.setSuspended(!v.muted);
    if (!v.muted) v.play?.().catch(() => null);
  };
  root.querySelector('#dm-big').onclick = () => { close(); openEntryDemoModal(); };
}

function renderDoveWidget() {
  const d = t();
  const dw = document.getElementById('dove-widget');
  if (!dw) return;
  dw.innerHTML = `
    ${state.doveBubble ? `
      <div class="dove-bubble">
        <div>${esc(state.doveBubble)}</div>
        <div class="dove-bubble-actions">
          ${state.doveSpeaking ? `<button class="btn-secondary" id="dove-stop">■ ${esc(d.doveStop)}</button>` : ''}
          <button class="btn-link" id="dove-dismiss">${esc(d.close)}</button>
        </div>
      </div>
    ` : ''}
    <button class="dove-fab" id="dove-fab">
      <img src="/media/eco-drop.png" alt="Eco-Drop" />
      <span>${esc(state.doveSpeaking ? d.doveSpeaking : d.doveBtn)}</span>
    </button>
  `;
  dw.querySelector('#dove-fab').onclick = () => speakDoveClue(state.activeBranchId);
  dw.querySelector('#dove-stop')?.addEventListener('click', stopVoice);
  dw.querySelector('#dove-dismiss')?.addEventListener('click', () => { stopVoice(); state.doveBubble = ''; renderDoveWidget(); });
}

function stopEntryTimer() {
  clearInterval(entryTimer);
  entryTimer = null;
}

function pauseEntryAuto() {
  if (entryPaused) return;
  entryPaused = true;
  stopEntryTimer();
  const el = document.getElementById('entry-auto');
  if (el) { el.classList.add('paused'); el.querySelector('span').textContent = LU().autoPaused; }
}

function startEntryTimer() {
  if (new URLSearchParams(window.location.search).get('capture') === '1') return;
  if (entryPaused || entryTimer) return;
  entryTimer = setInterval(() => {
    entryRemaining -= 1;
    const el = document.getElementById('entry-auto');
    if (el) {
      el.querySelector('span').textContent = LU().autoEnter(Math.max(0, entryRemaining));
      el.querySelector('i').style.width = `${Math.max(0, (entryRemaining / 12) * 100)}%`;
    }
    if (entryRemaining <= 0) {
      stopEntryTimer();
      if (state.showEntry && !state.zoomingIn) readEntryForm(true);
    }
  }, 1000);
}

function readEntryForm(enter) {
  const root = document.getElementById('entry-root');
  const sel = root?.querySelector('#entry-school');
  if (sel) {
    state.explorer.school = sel.value;
    state.explorer.country = sel.options[sel.selectedIndex]?.dataset.country || 'INT';
  }
  const nm = root?.querySelector('#entry-name');
  if (nm) state.explorer.displayName = nm.value.trim();
  const em = root?.querySelector('#entry-email');
  if (em) state.explorer.contactEmail = em.value.trim();
  if (enter) triggerPosterZoomEnter(!!state.explorer.displayName);
}

function refreshEntryLive() {
  const box = document.getElementById('entry-live-box');
  if (!box || !live) return;
  box.querySelector('.entry-map').innerHTML = live.mapSvg({ compact: true });
  const st = live.stats || {};
  const kp = document.getElementById('entry-kpis');
  if (kp) kp.innerHTML = `<span>👥 <b>${st.total || 0}</b> ${esc(LU().totalVisits)}</span><span>📅 <b>${st.today || 0}</b> ${esc(LU().today)}</span><span>🧭 <b>${st.explorers || 0}</b> ${esc(LU().explorers)}</span>`;
  updateOnlinePill();
}

function renderEntryOverlay() {
  const root = document.getElementById('entry-root');
  if (!root) return;
  if (!state.showEntry || !state.portalData) {
    root.innerHTML = '';
    stopEntryTimer();
    return;
  }
  const d = t();
  const T = LU();
  const schools = state.portalData.schools || [];
  const needName = !state.explorer.displayName;
  const needAvatar = !state.avatarChosen;
  root.innerHTML = `
    <div class="entry-overlay" id="entry-overlay">
      <div class="entry-card">
        <button class="entry-x" id="entry-x" title="${esc(T.exitEntry)}" aria-label="${esc(T.exitEntry)}">×</button>
        <div class="entry-visual-col">
          <div class="poster-portal" id="poster-zoom-trigger">
            <img class="poster-img" src="/media/regen-poster-v1.jpg" alt="STEMCYCLE-G2B REGEN Every Drop Counts poster" />
          </div>
          <div class="entry-brand">
            <img class="crest" src="/media/regen-logo-v1.png" alt="STEMCYCLE-G2B REGEN logo" />
            <div>
              <p class="entry-motto">${esc(T.motto)}</p>
              <h1>${esc(d.enterTitle)}</h1>
            </div>
          </div>
          <button class="btn-primary entry-go" id="poster-zoom-btn" type="button">${esc(d.zoomEnterBtn)}</button>
          <div class="entry-auto" id="entry-auto"><span>${esc(entryPaused ? T.autoPaused : T.autoEnter(entryRemaining))}</span><b><i style="width:${(entryRemaining / 12) * 100}%"></i></b></div>
        </div>
        <form class="passport-form" id="passport-form" novalidate>
          <div class="entry-top">
            <span class="live-chip"><span class="op-dot"></span><span id="entry-online-count">${esc(T.onlineNow(live?.count || 1))}</span></span>
            <div class="lang-btns">
              ${[['en', 'EN'], ['tr', 'TR'], ['ro', 'RO'], ['uk', 'UK']].map(([code, lbl]) => `<button type="button" class="lang-btn ${state.lang === code ? 'active' : ''}" data-entry-lang="${code}">${lbl}</button>`).join('')}
            </div>
          </div>
          <label class="field need-ok">
            <span>${esc(d.schoolLabel)} <em class="req">* ${esc(T.required)}</em></span>
            <select id="entry-school">
              ${schools.map((s) => `<option value="${esc(s.name)}" data-country="${esc(s.country)}" ${state.explorer.school === s.name ? 'selected' : ''}>${FLAGS[s.country] || ''} ${esc(s.name)}</option>`).join('')}
            </select>
          </label>
          <label class="field ${needName ? 'need' : ''}" id="field-name">
            <span>${esc(d.nameLabel)} <em class="req">* ${esc(T.required)}</em></span>
            <input id="entry-name" maxlength="40" placeholder="${esc(d.namePlaceholder)}" value="${esc(state.explorer.displayName)}" />
          </label>
          <div class="field ${needAvatar ? 'need' : ''}" id="field-avatar">
            <span>${esc(d.avatarLabel)} <em class="req">* ${esc(T.required)}</em></span>
            <div class="avatar-grid">
              ${AVATARS.map((av) => `<button type="button" class="avatar-opt ${state.avatarChosen && state.explorer.avatarId === av.id ? 'selected' : ''}" data-av="${av.id}" title="${esc(pickText(av.label, state.lang))}">${renderAvatarSvg(av.id, 32)}</button>`).join('')}
            </div>
          </div>
          <details class="entry-more">
            <summary>${esc(d.emailLabel)}</summary>
            <input id="entry-email" type="email" maxlength="254" placeholder="${esc(d.emailPlaceholder)}" value="${esc(state.explorer.contactEmail)}" />
          </details>
          <div class="btn-row">
            <button type="submit" class="btn-primary">${esc(d.passportOpenBtn)}</button>
            <button type="button" class="btn-guest" id="entry-guest">${esc(T.guestBtn)}</button>
            <button type="button" class="btn-link" id="entry-google">${esc(d.googleSignInBtn)}</button>
          </div>
          ${state.authError ? `<div class="notice-box" style="margin-top:8px">${esc(state.authError)} <a href="${esc(getStandaloneUrl())}" target="_blank" rel="noopener noreferrer">${esc(d.openInBrowser)} ↗</a></div>` : ''}
          <p class="small-note">🛡️ ${esc(d.privacyNotice)}</p>
        </form>
        <div class="entry-live" id="entry-live-box">
          <div class="entry-map-col">
            <h4>${esc(T.mapTitle)}</h4>
            <div class="entry-map">${live ? live.mapSvg({ compact: true }) : ''}</div>
            <div class="entry-kpis" id="entry-kpis"></div>
          </div>
          <div class="entry-rank-col">
            <h4>${esc(T.rankBtn)}</h4>
            ${live ? live.rankingHtml(state.portalData, 4) : ''}
            <button type="button" class="poster-task-card" id="entry-poster-card">
              <strong>${esc(T.posterCardTitle)}</strong>
              <small>${esc(T.posterCardDesc)}</small>
            </button>
            <button type="button" class="demo-link" id="entry-demo-card">▶ ${esc(d.demoBtnLabel)}</button>
          </div>
        </div>
      </div>
    </div>
  `;
  refreshEntryLive();
  const form = root.querySelector('#passport-form');
  ['pointerdown', 'keydown', 'focusin'].forEach((ev) => form.addEventListener(ev, pauseEntryAuto));
  root.querySelectorAll('[data-entry-lang]').forEach((b) => { b.onclick = () => { readEntryForm(false); setLang(b.dataset.entryLang); }; });
  root.querySelectorAll('[data-av]').forEach((b) => {
    b.onclick = () => { readEntryForm(false); state.explorer.avatarId = b.dataset.av; state.avatarChosen = true; renderEntryOverlay(); };
  });
  root.querySelector('#entry-name').addEventListener('input', (e) => {
    root.querySelector('#field-name').classList.toggle('need', !e.target.value.trim());
  });
  root.querySelector('#poster-zoom-trigger').onclick = () => readEntryForm(true);
  root.querySelector('#poster-zoom-btn').onclick = () => readEntryForm(true);
  root.querySelector('#entry-x').onclick = () => { readEntryForm(false); triggerPosterZoomEnter(!!state.explorer.displayName); };
  root.querySelector('#entry-demo-card')?.addEventListener('click', () => { pauseEntryAuto(); openEntryDemoModal(); });
  root.querySelector('#entry-poster-card').onclick = () => { pauseEntryAuto(); poster?.open(); };
  root.querySelector('#entry-guest').onclick = () => { readEntryForm(false); triggerPosterZoomEnter(false); };
  root.querySelector('#entry-google').onclick = async () => {
    try {
      state.authError = '';
      readEntryForm(false);
      await signInWithGoogle();
      triggerPosterZoomEnter(true);
    } catch {
      state.authError = d.popupBlockedHint;
      renderEntryOverlay();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    readEntryForm(false);
    if (!state.explorer.displayName) {
      root.querySelector('#field-name').classList.add('need', 'shake');
      root.querySelector('#entry-name').focus();
      return;
    }
    triggerPosterZoomEnter(true);
  };
  startEntryTimer();
}

function renderDrawer() {
  const root = document.getElementById('drawer-root');
  if (!root || !state.portalData) return;

  let title = '';
  let sub = '';
  let body = '';
  const d = t();

  if (state.modal?.kind === 'branch') {
    const b = state.portalData.branches.find((x) => x.id === state.modal.id);
    if (!b) return;
    title = pickText(b.title, state.lang);
    sub = pickText(b.subtitle, state.lang);
    const prods = state.portalData.products.filter((p) => p.branchId === b.id);
    const fruits = state.portalData.fruits.filter((f) => f.branchId === b.id);
    const eb = state.portalData.ebulletins.find((e) => e.branchId === b.id);
    body = `
      ${b.coverImage ? `<img src="${esc(b.coverImage)}" alt="${esc(title)}" style="width:100%;max-height:240px;object-fit:cover;border-radius:16px;border:1px solid var(--border);margin-bottom:14px" />` : ''}
      <p style="font-size:14.5px;line-height:1.58;margin-top:0">${esc(pickText(b.summary, state.lang))}</p>
      <div class="btn-row" style="margin-bottom:14px">
        <button class="btn-primary" id="modal-hang-leaf">🍃 ${esc(d.branchModalHangLeaf)}</button>
        <a class="btn-secondary" href="${esc(b.padletUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.branchModalPadlet)} ↗</a>
        <a class="btn-secondary" href="${esc(b.twinspaceUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.branchModalTwinspace)} ↗</a>
        <button class="btn-secondary" id="modal-dove-clue">💧 ${esc(d.doveBtn)}</button>
      </div>
      ${b.audioSrc ? `
        <div class="card" style="margin-bottom:14px">
          <h3>♫ ${esc(d.branchModalAudio)}</h3>
          <audio class="audio-el" controls preload="none" src="${esc(b.audioSrc)}"></audio>
          <p class="small-note">${esc(b.audioTranscript)}</p>
        </div>
      ` : ''}
      ${eb ? `
        <div class="notice-box" style="margin-bottom:14px">
          <strong>📰 ${esc(pickText(eb.monthLabel, state.lang))} (${eb.pageCount} ${esc(d.pagesSuffix)})</strong> — ${esc(pickText(eb.highlights, state.lang))}
          <div class="btn-row"><a href="${esc(eb.drivePdfUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.openPdf)} ↗</a> · <a href="${esc(eb.padletUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.openPadlet)} ↗</a></div>
        </div>
      ` : ''}
      <h3 style="color:var(--gold)">💧 ${esc(d.branchModalFruits)}</h3>
      <div class="grid-2" style="margin-bottom:16px">
        ${fruits.map((f) => {
          const done = state.explorer.harvestedFruits.has(f.id);
          return `<div class="card"><span class="badge ${done ? 'green' : ''}">${done ? d.fruitSolved : `+${f.points} ${d.scoreLabel}`}</span><h3>${esc(pickText(f.title, state.lang))}</h3><button class="btn-secondary" data-open-fruit="${esc(f.id)}">${done ? '⭐' : '💧'} ${esc(d.fruitHarvestBtn)}</button></div>`;
        }).join('')}
      </div>
      <h3 style="color:var(--gold)">🖼️ ${esc(d.branchModalProducts)}</h3>
      <div class="grid-2">
        ${prods.map((p) => `
          <div class="card">
            ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="${esc(pickText(p.title, state.lang))}" loading="lazy" />` : ''}
            <span class="badge ${p.status === 'approved' ? 'green' : 'blue'}">${esc(p.status === 'approved' ? d.statusApproved : d.statusUpcoming)}</span>
            <h3>${esc(pickText(p.title, state.lang))}</h3>
            <p>${esc(pickText(p.description, state.lang))}</p>
            <p class="small-note"><strong>${esc(p.school)}</strong> · ${esc(p.credit)} (${esc(p.date)})<br/>${esc(pickText(p.evidenceNote, state.lang))}</p>
            <div class="btn-row">
              ${p.sourceUrl ? `<a class="btn-secondary" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener noreferrer">↗</a>` : ''}
              ${p.extraUrl ? `<a class="btn-secondary" href="${esc(p.extraUrl)}" target="_blank" rel="noopener noreferrer">Link ↗</a>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (state.modal?.kind === 'fruit') {
    const f = state.portalData.fruits.find((x) => x.id === state.modal.id);
    if (!f) return;
    const done = state.explorer.harvestedFruits.has(f.id);
    title = pickText(f.title, state.lang);
    sub = `+${f.points} ${d.scoreLabel}`;
    const opts = f.options[state.lang] || f.options.en || f.options.tr;
    body = `
      <p style="font-size:16px;line-height:1.5;margin-top:0">${esc(pickText(f.prompt, state.lang))}</p>
      <div id="quiz-list">
        ${opts.map((opt, idx) => `<button class="quiz-opt ${done && idx === f.correctIndex ? 'correct' : ''}" data-opt="${idx}" ${done ? 'disabled' : ''}>${esc(opt)}</button>`).join('')}
      </div>
      <div id="quiz-feedback" style="margin-top:10px">${done ? `<div class="safety-box">✓ ${esc(pickText(f.explanation, state.lang))}</div>` : ''}</div>
    `;
  } else if (state.modal?.kind === 'leaf') {
    const r = (state.portalData.responses || []).find((x) => x.id === state.modal.id);
    if (!r) return;
    title = `${r.alias} · ${r.country}`;
    sub = r.isStarterExample ? d.wallStarterBadge : '';
    body = `
      <div class="card">
        <p style="font-size:17px;color:#fff6de;line-height:1.55">“${esc(r.answer)}”</p>
        <div class="btn-row">
          <button class="btn-primary" id="leaf-like-btn">✨ ${esc(d.wallLightBtn)} (${r.appreciationCount || 0})</button>
          <button class="btn-secondary" id="leaf-go-wall">${esc(d.navWall)}</button>
        </div>
      </div>
    `;
  } else if (state.modal?.kind === 'product') {
    const p = (state.portalData.products || []).find((x) => x.id === state.modal.id);
    if (!p) return;
    const G = g();
    const approved = p.status === 'approved';
    title = pickText(p.title, state.lang);
    sub = `${G.productTitle} · ${approved ? d.statusApproved : G.productUpcoming}`;
    body = `
      ${p.image ? `<img src="${esc(p.image)}" alt="${esc(title)}" class="product-hero" />` : `<div class="product-hero placeholder">🍏</div>`}
      <span class="badge ${approved ? 'green' : 'blue'}">${esc(approved ? d.statusApproved : G.productUpcoming)}</span>
      <p style="font-size:14px;line-height:1.55">${esc(pickText(p.description, state.lang))}</p>
      <p class="small-note"><strong>${esc(p.school)}</strong> · ${esc(p.credit || '')} ${p.date ? `(${esc(p.date)})` : ''}<br/>${esc(pickText(p.evidenceNote, state.lang))}</p>
      <div class="btn-row">
        ${p.sourceUrl ? `<a class="btn-primary" href="${esc(p.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(G.productOpen)}</a>` : ''}
        ${p.extraUrl ? `<a class="btn-secondary" href="${esc(p.extraUrl)}" target="_blank" rel="noopener noreferrer">Link ↗</a>` : ''}
        ${p.branchId ? `<button class="btn-secondary" data-open-branch="${esc(p.branchId)}">🌿 ${esc(d.navTree)}</button>` : ''}
      </div>
    `;
  } else if (state.view === 'missions') {
    const G = g();
    title = G.missionsTitle;
    sub = G.missionsSub;
    const missions = state.portalData.missions || [];
    const pct = Math.round((state.guide.completed.size / STATIONS.length) * 100);
    body = `
      <div class="mission-stats">
        <div class="stat"><strong>${state.guide.completed.size}/${STATIONS.length}</strong><span>🧭 ${esc(G.routeProgress)}</span></div>
        <div class="stat"><strong>${state.seedsCollected.size}/${SEED_SPOTS.length}</strong><span>🌱 ${esc(G.seeds)}</span></div>
        <div class="stat"><strong>${state.explorer.score}</strong><span>★ ${esc(d.scoreLabel)}</span></div>
      </div>
      <div class="fc-progress big"><span style="width:${pct}%"></span></div>
      <ol class="route-list">
        ${STATIONS.map((st, i) => `
          <li class="${state.guide.completed.has(i) ? 'done' : ''} ${state.guide.active === i ? 'current' : ''}">
            <span class="rl-num" style="--fc:${esc(st.color)}">${state.guide.completed.has(i) ? '✓' : i + 1}</span>
            <span class="rl-title">${esc(st.icon)} ${esc(pickText(st.title, state.lang))}</span>
            <button class="btn-secondary sm" data-go-station="${i}">${esc(G.go)} ▶</button>
          </li>`).join('')}
      </ol>
      <h3 class="section-h">🤝 ${esc(G.collabTitle)}</h3>
      <p class="small-note" style="margin-top:0">${esc(G.stepsHint)}</p>
      <div class="mission-cards">
        ${missions.map((m) => {
          const steps = m.steps || [];
          const doneArr = state.missionSteps[m.id] || [];
          const doneCount = steps.filter((_, si) => doneArr[si]).length;
          return `
          <article class="mission-card ${m.status === 'active' ? 'active' : ''}" style="--mc:${esc(m.color || '#f0cf7b')}">
            <header>
              <span class="badge ${m.status === 'active' ? 'green' : 'blue'}">${esc(m.status === 'active' ? G.active : G.upcoming)} · ${esc(pickText(m.month, state.lang))}</span>
              <span class="small-note" style="margin:0">${doneCount}/${steps.length}</span>
            </header>
            <h4>${esc(pickText(m.product, state.lang))}</h4>
            <ul>
              ${steps.map((s, si) => `<li><label><input type="checkbox" data-mstep="${esc(m.id)}:${si}" ${doneArr[si] ? 'checked' : ''} /> <span>${esc(pickText(s, state.lang))}</span></label></li>`).join('')}
            </ul>
          </article>`;
        }).join('')}
      </div>
      <div class="btn-row" style="margin-top:14px">
        <button class="btn-primary" id="pdf-open">${esc(G.pdfBtn)}</button>
        <button class="btn-secondary" id="missions-board">${esc(G.tabBoard)}</button>
        <button class="btn-secondary" id="missions-card">${esc(d.navCard)}</button>
      </div>
    `;
  } else if (state.view === 'pdf') {
    const G = g();
    title = G.pdfTitle;
    sub = `${state.explorer.displayName || 'Eco Explorer'} · ${state.explorer.school}`;
    body = state.pdfUrl ? `
      <div class="btn-row" style="margin:0 0 10px">
        <a class="btn-primary" href="${esc(state.pdfUrl)}" download="STEMCYCLE-REGEN-Mission-Sheet.pdf">${esc(G.pdfDownload)}</a>
        <a class="btn-secondary" href="${esc(state.pdfUrl)}" target="_blank" rel="noopener">PDF ↗</a>
        <button class="btn-secondary" id="pdf-back">◀ ${esc(G.missionsTitle)}</button>
      </div>
      <object class="pdf-frame" data="${esc(state.pdfUrl)}" type="application/pdf" aria-label="${esc(G.pdfTitle)}">
        ${state.pdfPreview ? `<img class="canvas-preview" src="${state.pdfPreview}" alt="${esc(G.pdfTitle)}" />` : ''}
      </object>
      <p class="small-note">${esc(G.pdfNote)}</p>
    ` : `<div class="card"><p>${esc(d.loading)}</p></div>`;
  } else if (state.view === 'garden') {
    const G = g();
    title = G.gardenTitle;
    sub = G.gardenSub;
    const missions = state.portalData.missions || [];
    const tabs = `
      <div class="tab-row" role="tablist">
        <button role="tab" class="tab ${state.gardenTab === 'garden' ? 'active' : ''}" data-gtab="garden">${esc(G.tabGarden)}</button>
        <button role="tab" class="tab ${state.gardenTab === 'board' ? 'active' : ''}" data-gtab="board">${esc(G.tabBoard)}</button>
      </div>`;
    if (state.gardenTab === 'garden') {
      const pending = state.pendingFlower;
      const flowers = state.garden.flowers.slice(0, 160);
      body = `${tabs}
        <p class="small-note" style="margin-top:0">${esc(G.basket)}</p>
        <div class="flower-palette">
          ${Object.keys(FLOWER_EMOJI).map((k) => `<button type="button" class="flower-chip ${state.selectedFlower === k ? 'selected' : ''}" data-flower="${k}" title="${esc(G.flowers[k])}"><span>${FLOWER_EMOJI[k]}</span><small>${esc(G.flowers[k])}</small></button>`).join('')}
        </div>
        <div class="garden-bed-wrap">
          <div class="garden-bed" id="garden-bed" aria-label="${esc(G.tabGarden)}">
            ${DECOR_FLOWERS.map((f) => `<span class="gf decor" style="left:${(f.x * 100).toFixed(1)}%;top:${(f.y * 100).toFixed(1)}%">${FLOWER_EMOJI[f.type]}</span>`).join('')}
            ${flowers.map((f) => `<span class="gf" style="left:${(f.x * 100).toFixed(1)}%;top:${(f.y * 100).toFixed(1)}%" title="${esc(`${f.message ? `“${f.message}” — ` : ''}${f.alias} · ${f.country}`)}">${FLOWER_EMOJI[f.type] || '🌼'}</span>`).join('')}
            ${pending ? `<span class="gf pending" style="left:${(pending.x * 100).toFixed(1)}%;top:${(pending.y * 100).toFixed(1)}%">${FLOWER_EMOJI[pending.type]}</span>` : ''}
            <span class="bed-hint">${esc(G.dropHint)}</span>
          </div>
          <div class="garden-side">
            <div class="stat"><strong>${state.garden.flowers.length}</strong><span>${esc(G.flowersCount)}</span></div>
            ${pending ? `
              <form class="card" id="plant-form">
                <h3>${FLOWER_EMOJI[pending.type]} ${esc(G.flowers[pending.type])}</h3>
                <label class="field"><span>${esc(G.phrase)}</span><input id="pf-msg" maxlength="80" /></label>
                <label class="field"><span>${esc(G.alias)}</span><input id="pf-alias" maxlength="28" value="${esc(state.explorer.displayName)}" /></label>
                <div class="btn-row"><button class="btn-primary" type="submit">${esc(G.plant)}</button><button class="btn-link" type="button" id="pf-cancel">${esc(G.cancel)}</button></div>
                <p class="small-note">🛡️ ${esc(d.wallSafetyWarn)}</p>
              </form>` : `
              <div class="card recent-msgs">
                ${flowers.filter((f) => f.message).slice(0, 6).map((f) => `<p>${FLOWER_EMOJI[f.type] || '🌼'} “${esc(f.message)}” <small>— ${esc(f.alias)} · ${esc(f.country)}</small></p>`).join('') || `<p>${esc(G.basket)}</p>`}
              </div>`}
          </div>
        </div>
      `;
    } else {
      body = `${tabs}
        <div class="idea-composer">
          <div class="idea-note" id="idea-note" title="${esc(G.noteDrag)}">
            <textarea id="idea-text" maxlength="140" rows="3" placeholder="${esc(G.noteLabel)}"></textarea>
            <span class="drag-grip">✥ ${esc(G.noteDrag)}</span>
          </div>
          <div class="idea-alt">
            <label class="field"><span>${esc(G.alias)}</span><input id="idea-alias" maxlength="28" value="${esc(state.explorer.displayName)}" /></label>
            <label class="field"><span>${esc(G.or)}</span>
              <select id="idea-month">${missions.map((m) => `<option value="${esc(m.id)}">${esc(pickText(m.month, state.lang))}</option>`).join('')}</select>
            </label>
            <button class="btn-primary" id="idea-add">📌 ${esc(G.addIdea)}</button>
          </div>
        </div>
        <p class="small-note">🛡️ ${esc(d.wallSafetyWarn)}</p>
        <div class="board-cols">
          ${missions.map((m) => `
            <div class="board-col ${m.status === 'active' ? 'active' : ''}" data-col="${esc(m.id)}" style="--mc:${esc(m.color || '#f0cf7b')}">
              <header><strong>${esc(pickText(m.month, state.lang))}</strong><small>${esc(pickText(m.product, state.lang))}</small></header>
              <div class="col-notes">
                ${state.garden.ideas.filter((n) => n.missionId === m.id).slice(0, 12).map((n, ni) => `<div class="sticky s${ni % 4}"><p>${esc(n.text)}</p><small>${esc(n.alias)} · ${esc(n.country)}</small></div>`).join('')}
              </div>
              <span class="col-drop">${esc(G.dropHint)}</span>
            </div>`).join('')}
        </div>
      `;
    }
  } else if (state.view === 'ebulletins') {
    title = d.bulletinsTitle;
    sub = d.bulletinsSub;
    body = `
      <div class="notice-box" style="margin-bottom:14px">${esc(d.bulletinsAccessNote)}</div>
      <div class="grid-2" style="margin-bottom:18px">
        ${state.portalData.ebulletins.map((eb) => `
          <div class="card">
            <span class="badge">${eb.pageCount} ${esc(d.pagesSuffix)}</span>
            <h3>${esc(pickText(eb.monthLabel, state.lang))}</h3>
            <p><strong>${esc(pickText(eb.theme, state.lang))}</strong></p>
            <p>${esc(pickText(eb.highlights, state.lang))}</p>
            <p class="small-note">Editors: ${esc(eb.editors)}</p>
            <div class="btn-row">
              <a class="btn-primary" href="${esc(eb.padletUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.openPadlet)} ↗</a>
              <a class="btn-secondary" href="${esc(eb.drivePdfUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.openPdf)} ↗</a>
            </div>
          </div>
        `).join('')}
      </div>
      <h3 style="color:var(--gold)">2026–2027 Monthly Padlet Boards</h3>
      <div class="grid-3">
        ${state.portalData.branches.map((b) => `<a class="card" href="${esc(b.padletUrl)}" target="_blank" rel="noopener noreferrer"><strong>${esc(pickText(b.title, state.lang))}</strong><span class="small-note">${esc(d.openPadlet)} ↗</span></a>`).join('')}
      </div>
    `;
  } else if (state.view === 'teams') {
    title = d.teamsTitle;
    sub = d.teamsSub;
    const links = state.portalData.links;
    body = `
      <div class="btn-row" style="margin-bottom:16px">
        <a class="btn-primary" href="${esc(links.twinspaceTeams)}" target="_blank" rel="noopener noreferrer">${esc(d.openAllTeams)} ↗</a>
        <a class="btn-secondary" href="${esc(links.twinspaceCommonProducts)}" target="_blank" rel="noopener noreferrer">${esc(d.openCommonProducts)} ↗</a>
        <a class="btn-secondary" href="${esc(links.twinspacePortal)}" target="_blank" rel="noopener noreferrer">${esc(d.openPortalPage)} ↗</a>
        <a class="btn-secondary" href="${esc(links.canvaTimeline)}" target="_blank" rel="noopener noreferrer">${esc(d.openTimeline)} ↗</a>
      </div>
      <div class="grid-2">
        ${state.portalData.teams.map((tm) => `
          <div class="card">
            <span class="badge blue">${esc(tm.countryCode)} · ${esc(tm.city)}</span>
            <h3>${esc(tm.school)}</h3>
            <p><strong>${esc(pickText(tm.role, state.lang))}</strong></p>
            <p>${esc(pickText(tm.focus, state.lang))}</p>
            <div class="btn-row">
              <a class="btn-secondary" href="${esc(tm.padletUrl)}" target="_blank" rel="noopener noreferrer">Padlet ↗</a>
              <a class="btn-secondary" href="${esc(tm.twinspaceUrl)}" target="_blank" rel="noopener noreferrer">TwinSpace ↗</a>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (state.view === 'etwinning') {
    title = d.etwinningGateTitle;
    sub = 'STEMCYCLE-G2B REGEN · European School Education Platform';
    const links = state.portalData.links;
    body = `
      <img src="/media/covers/cover-results-v1.jpg" alt="STEMCYCLE-G2B REGEN Banner" style="width:100%;max-height:220px;object-fit:cover;border-radius:16px;border:1px solid var(--border);margin-bottom:14px" />
      <p class="safety-box" style="margin-bottom:14px">🇪🇺 ${esc(d.etwinningGateBody)}</p>
      <div class="grid-2">
        <a class="card" href="${esc(links.twinspacePortal)}" target="_blank" rel="noopener noreferrer"><h3>🌳 ${esc(d.openPortalPage)}</h3><p>TwinSpace Home ↗</p></a>
        <a class="card" href="${esc(links.twinspaceTeams)}" target="_blank" rel="noopener noreferrer"><h3>🤝 ${esc(d.openAllTeams)}</h3><p>Timetables & Tasks ↗</p></a>
        <a class="card" href="${esc(links.twinspaceCommonProducts)}" target="_blank" rel="noopener noreferrer"><h3>🏆 ${esc(d.openCommonProducts)}</h3><p>Logo, Poster & Slogan ↗</p></a>
        <a class="card" href="${esc(links.twinspaceHome)}" target="_blank" rel="noopener noreferrer"><h3>🏠 ${esc(d.openTwinHome)}</h3><p>TwinSpace Home ↗</p></a>
        <a class="card" href="https://school-education.ec.europa.eu/en/pupil-login" target="_blank" rel="noopener noreferrer"><h3>🎓 ${esc(d.openPupilLogin)}</h3><p>EU Pupil Login ↗</p></a>
        <a class="card" href="/media/STEMCYCLE_User_Handbook_EN_TR_RO_UK.pdf" target="_blank" rel="noopener noreferrer"><h3>📘 User Handbook (EN/TR/RO/UK)</h3><p>PDF Guide ↗</p></a>
        <a class="card" href="${esc(links.canvaTreeView)}" target="_blank" rel="noopener noreferrer"><h3>💧 December Green–Blue Padlet</h3><p>Padlet #7 ↗</p></a>
      </div>
    `;
  } else if (state.view === 'studio') {
    title = d.studioTitle;
    sub = d.studioSub;
    body = `
      <div class="grid-3" style="margin-bottom:16px">
        <div class="card"><span class="badge">${esc(d.pillarPeace)}</span><h3>💧 Green–Blue Foundations</h3><p>${esc(pickText(state.portalData.branches[3]?.summary, state.lang))}</p></div>
        <div class="card"><span class="badge green">${esc(d.pillarNature)}</span><h3>🌧️ Rain Garden & Tree Lab</h3><p>${esc(pickText(state.portalData.branches[7]?.summary, state.lang))}</p><a href="${esc(state.lang === 'tr' ? state.portalData.links.treeLabTr : state.portalData.links.treeLabEn)}" target="_blank" rel="noopener noreferrer">${esc(d.treeLabLink)} ↗</a></div>
        <div class="card"><span class="badge blue">${esc(d.pillarIcebreaker)}</span><h3>🔬 Green–Blue Careers & Meetup</h3><p>${esc(pickText(state.portalData.branches[4]?.summary, state.lang))}</p></div>
      </div>
      <div class="card">
        <h3>💌 ${esc(d.postcardStudioTitle)}</h3>
        <div class="grid-2">
          <div>
            <label class="field"><span>${esc(d.wallAnswerLabel)}</span><textarea id="pc-msg" rows="4" maxlength="240" placeholder="${esc(d.postcardMessagePlaceholder)}">${esc(state.postcardMessage)}</textarea></label>
            <div class="btn-row">
              <button class="btn-primary" id="pc-gen">✨ ${esc(d.postcardDownload)}</button>
              <button class="btn-secondary" id="pc-publish">🍃 ${esc(d.postcardPublishLeaf)}</button>
            </div>
            <p class="small-note">${esc(d.privacyNotice)}</p>
          </div>
          <div>
            ${state.postcardDataUrl ? `<img class="canvas-preview" src="${state.postcardDataUrl}" alt="Green-Blue Action Card" />` : `<img class="canvas-preview" src="/media/covers/cover-dec.jpg" alt="Action Card preview" />`}
          </div>
        </div>
      </div>
    `;
  } else if (state.view === 'wall') {
    title = d.wallTitle;
    sub = d.wallSub;
    const qs = state.portalData.questions || [];
    const activeQ = qs.find((q) => q.id === state.wallPreselectedQuestionId) || qs[0];
    const filtered = (state.portalData.responses || []).filter((r) => {
      if (state.wallFilterPillar !== 'all' && r.pillar !== state.wallFilterPillar) return false;
      if (state.wallFilterCountry !== 'all' && r.country !== state.wallFilterCountry) return false;
      return true;
    });
    body = `
      <form class="card" id="wall-form" style="margin-bottom:16px">
        <div class="grid-2">
          <label class="field"><span>${esc(d.wallQuestionLabel)}</span>
            <select id="wf-q">
              ${qs.map((q) => `<option value="${esc(q.id)}" data-pillar="${esc(q.pillar)}" data-branch="${esc(q.branchId)}" ${activeQ?.id === q.id ? 'selected' : ''}>${esc(pickText(q.question, state.lang))}</option>`).join('')}
            </select>
          </label>
          <div class="grid-2">
            <label class="field"><span>${esc(d.wallCountryLabel)}</span>
              <select id="wf-country">
                <option value="TR" ${state.explorer.country === 'TR' ? 'selected' : ''}>TR · Türkiye</option>
                <option value="RO" ${state.explorer.country === 'RO' ? 'selected' : ''}>RO · Romania</option>
                <option value="UA" ${state.explorer.country === 'UA' ? 'selected' : ''}>UA · Ukraine</option>
                <option value="INT" ${state.explorer.country === 'INT' ? 'selected' : ''}>INT</option>
              </select>
            </label>
            <label class="field"><span>${esc(d.wallAliasLabel)}</span><input id="wf-alias" maxlength="28" value="${esc(state.explorer.displayName)}" /></label>
          </div>
        </div>
        <label class="field"><span>${esc(d.wallAnswerLabel)}</span><textarea id="wf-answer" rows="3" maxlength="360" required></textarea></label>
        <p class="small-note">🛡️ ${esc(d.wallSafetyWarn)}</p>
        <div class="btn-row"><button class="btn-primary" type="submit">🍃 ${esc(d.wallSubmit)}</button><span id="wf-status" class="small-note"></span></div>
      </form>
      <div class="btn-row" style="margin-bottom:12px">
        <select class="lang-select" id="wall-f-pillar">
          <option value="all">${esc(d.wallFilterAll)}</option>
          <option value="circular_water" ${state.wallFilterPillar === 'circular_water' ? 'selected' : ''}>${esc(d.pillarPeace)}</option>
          <option value="smart_tech" ${state.wallFilterPillar === 'smart_tech' ? 'selected' : ''}>${esc(d.pillarNature)}</option>
          <option value="green_careers" ${state.wallFilterPillar === 'green_careers' ? 'selected' : ''}>${esc(d.pillarIcebreaker)}</option>
          <option value="eco_action" ${state.wallFilterPillar === 'eco_action' ? 'selected' : ''}>${esc(d.pillarWish)}</option>
        </select>
        <select class="lang-select" id="wall-f-country">
          <option value="all">${esc(d.wallFilterAll)}</option>
          <option value="TR" ${state.wallFilterCountry === 'TR' ? 'selected' : ''}>TR</option>
          <option value="RO" ${state.wallFilterCountry === 'RO' ? 'selected' : ''}>RO</option>
          <option value="UA" ${state.wallFilterCountry === 'UA' ? 'selected' : ''}>UA</option>
        </select>
      </div>
      <div class="grid-2">
        ${filtered.map((r) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
              <span class="badge ${r.pillar === 'smart_tech' ? 'green' : r.pillar === 'green_careers' ? 'blue' : r.pillar === 'eco_action' ? 'rose' : ''}">${esc(r.alias)} · ${esc(r.country)}</span>
              ${r.isStarterExample ? `<span class="small-note">${esc(d.wallStarterBadge)}</span>` : ''}
            </div>
            <p style="color:#fff6de;font-size:14px">${esc(r.answer)}</p>
            <button class="btn-secondary" data-like="${esc(r.id)}" style="align-self:flex-start">✨ ${esc(d.wallLightBtn)} (${r.appreciationCount || 0})</button>
          </div>
        `).join('')}
      </div>
    `;
  } else if (state.view === 'museum') {
    const M = MANIFESTO_TEXT[state.lang] || MANIFESTO_TEXT.en;
    title = M.title;
    sub = M.sub;
    const topics = ['water', 'energy', 'materials', 'careers'];
    const cur = topics.includes(state.museumTopic) ? state.museumTopic : 'water';
    const [tt, txt, q] = M.topics[cur];
    body = `
      <p style="margin-top:0;line-height:1.55">${esc(M.intro)}</p>
      <div class="btn-row museum-tabs">${topics.map((k) => `<button class="btn-secondary ${k === cur ? 'active' : ''}" data-museum="${k}">${esc(M.topics[k][0])}</button>`).join('')}</div>
      <figure class="museum-fig"><img src="/media/manifesto/${cur}.jpg" alt="${esc(tt)}" /><figcaption><strong>${esc(tt)}</strong> — ${esc(txt)}</figcaption></figure>
      <div class="notice-box">💭 ${esc(q)}</div>
      <div class="btn-row" style="margin-top:12px">
        <button class="btn-primary" id="museum-idea">${esc(g().tabBoard)}</button>
        <button class="btn-secondary" id="museum-ask">${esc(LU().qa)}</button>
        <button class="btn-secondary" id="museum-capture">${esc(LU().capture)}</button>
      </div>
      <p class="small-note" style="margin-top:12px">${esc(M.soon)}</p>`;
  } else if (state.view === 'rank') {
    title = d.rankTitle;
    sub = d.rankSub;
    const rows = state.portalData.leaderboard || [];
    const schools = state.portalData.schoolTotals || [];
    body = `
      <div class="btn-row" style="margin-bottom:14px">
        <button class="btn-primary" id="rank-publish">🏆 ${esc(d.rankPublishBtn)}</button>
        <button class="btn-secondary ${state.rankTab === 'explorers' ? 'active' : ''}" id="rank-tab-exp">${esc(d.rankExplorersTab)}</button>
        <button class="btn-secondary ${state.rankTab === 'schools' ? 'active' : ''}" id="rank-tab-sch">${esc(d.rankSchoolsTab)}</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${state.rankTab === 'explorers' ? (rows.length ? rows.map((row, idx) => `
          <div class="rank-row">
            <div class="rank-num">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</div>
            ${renderAvatarSvg(row.avatarId, 42)}
            <div style="min-width:0">
              <strong style="color:#fff5dc">${esc(row.alias)}</strong> <span class="badge blue">${esc(row.country)}</span>
              ${row.isStarterExample ? `<span class="small-note"> · ${esc(d.wallStarterBadge)}</span>` : ''}
              <div class="small-note" style="margin-top:2px">${esc(row.school)} · ${esc(d.badges[row.badgeLevel] || '')} · 💧 ${row.fruitsCount}/12</div>
            </div>
            <div class="rank-score">${row.score} ★</div>
          </div>
        `).join('') : `<p>${esc(d.rankEmpty)}</p>`) : schools.map((s, idx) => `
          <div class="rank-row">
            <div class="rank-num">${idx + 1}</div>
            <div style="min-width:0">
              <strong style="color:#fff5dc">${esc(s.school)}</strong> <span class="badge">${esc(s.country)}</span>
              <div class="small-note">${s.explorers} · 💧 ${s.totalFruits}</div>
            </div>
            <div class="rank-score">${s.totalScore} ★</div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (state.view === 'card') {
    title = d.cardTitle;
    sub = d.cardSub;
    const tasks = state.portalData.januaryTasks || [];
    const doneSet = new Set(state.explorer.januaryTasks);
    if (state.explorer.harvestedFruits.size >= 3) doneSet.add('jan-fruit');
    body = `
      <div class="grid-2">
        <div>
          <h3 style="margin-top:0;color:var(--gold)">${esc(d.cardChecklistTitle)}</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
            ${tasks.map((tk) => `<div class="checklist-item ${doneSet.has(tk.id) ? 'done' : ''}"><span>${doneSet.has(tk.id) ? '✓' : '○'}</span><span>${esc(pickText(tk.label, state.lang))}</span></div>`).join('')}
          </div>
          ${state.explorer.contactEmail ? `<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;margin-bottom:10px"><input type="checkbox" id="card-inc-email" ${state.cardIncludeEmail ? 'checked' : ''} /> ${esc(d.cardIncludeEmail)}</label>` : ''}
          <div class="btn-row">
            <button class="btn-primary" id="card-dl">⬇️ ${esc(d.cardDownloadBtn)}</button>
            <a class="btn-secondary" href="${esc(state.portalData.links.januaryPadlet)}" target="_blank" rel="noopener noreferrer">${esc(d.cardSharePadlet)} ↗</a>
          </div>
        </div>
        <div>
          ${state.cardDataUrl ? `<img class="canvas-preview" src="${state.cardDataUrl}" alt="January 2027 Score Card" />` : `<div class="card"><p>${esc(d.loading)}</p></div>`}
        </div>
      </div>
    `;
  } else if (state.view === 'demo') {
    title = d.demoTitle;
    sub = d.demoSub;
    body = `
      <div class="demo-video-wrap">
        <video id="demo-video-player" controls autoplay playsinline preload="metadata" poster="/media/covers/cover-results-v1.jpg" src="/media/stemcycle-demo.mp4?v=1"></video>
      </div>
      ${renderHowStepsHtml(d)}
      <div class="btn-row" style="justify-content:center;margin-top:14px">
        <button type="button" class="btn-primary" id="drawer-demo-enter">${esc(d.demoStartBtn)}</button>
        <button type="button" class="btn-secondary" id="drawer-demo-tour">${esc(d.demoTourBtn)}</button>
      </div>
    `;
  } else if (state.view === 'install') {
    title = d.installTitle;
    sub = d.installSub;
    const apk = state.apkInfo;
    body = `
      <div class="safety-box" style="margin-bottom:14px">
        <strong>🛡️ ${esc(d.installSafetyTitle)}</strong><br/>${esc(d.installSafetyBody)}
      </div>
      <div class="grid-2">
        <div class="card">
          <span class="badge green">Android .APK</span>
          <h3>${esc(d.installAndroidTitle)}</h3>
          <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:var(--muted)">
            ${d.installAndroidSteps.map((st) => `<li>${esc(st)}</li>`).join('')}
          </ol>
          ${apk?.available ? `
            <a class="btn-primary" style="text-align:center;margin-top:8px" href="${esc(apk.downloadUrl)}" download>⬇️ ${esc(d.installApkDownload)} (${(apk.sizeBytes / 1024).toFixed(0)} KB)</a>
            <div class="small-note"><strong>${esc(d.installChecksumLabel)}:</strong><code class="hash">${esc(apk.sha256)}</code></div>
          ` : `<p class="notice-box">${esc(d.installApkUnavailable)}</p>`}
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="card">
            <span class="badge blue">Android Chrome / Edge</span>
            <h3>${esc(d.installChromeTitle)}</h3>
            <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:var(--muted)">
              ${d.installChromeSteps.map((st) => `<li>${esc(st)}</li>`).join('')}
            </ol>
          </div>
          <div class="card">
            <span class="badge rose">iPhone / iPad · iOS Safari</span>
            <h3>${esc(d.installIosTitle)}</h3>
            <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:var(--muted)">
              ${d.installIosSteps.map((st) => `<li>${esc(st)}</li>`).join('')}
            </ol>
          </div>
        </div>
      </div>
      <p class="small-note" style="margin-top:12px">🥽 ${esc(d.vrNote)}</p>
    `;
  } else if (state.view === 'notes') {
    title = d.notesTitle;
    sub = state.user ? `${state.user.displayName || ''} (${state.user.email || ''})` : d.notesSignInHint;
    const isCoord = isCoordinatorUser(state.user);
    body = !state.user ? `
      <div class="card">
        <p>${esc(d.notesSignInHint)}</p>
        <div class="btn-row"><button class="btn-primary" id="notes-signin">${esc(d.googleSignInBtn)}</button></div>
        ${state.authError ? `<div class="notice-box" style="margin-top:8px">${esc(state.authError)} <a href="${esc(getStandaloneUrl())}" target="_blank" rel="noopener noreferrer">${esc(d.openInBrowser)} ↗</a></div>` : ''}
      </div>
    ` : `
      <div class="btn-row" style="margin-bottom:14px">
        <button class="btn-secondary" id="notes-signout">${esc(d.notesSignOut)}</button>
      </div>
      <form class="card" id="note-form" style="margin-bottom:14px">
        <h3>${esc(d.notesAddTitle)}</h3>
        <input id="nf-title" maxlength="140" required placeholder="${esc(d.notesAddTitle)}" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:rgba(5,20,28,.9)" />
        <textarea id="nf-body" rows="3" maxlength="1500" required style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:rgba(5,20,28,.9)"></textarea>
        <button class="btn-primary" type="submit" style="align-self:flex-start">${esc(d.notesSave)}</button>
      </form>
      <div class="grid-2" style="margin-bottom:18px">
        ${state.notes.map((n) => `<div class="card"><h3>${esc(n.title)}</h3><p>${esc(n.note)}</p><button class="btn-link" data-del-note="${esc(n.id)}" style="align-self:flex-start">${esc(d.modDelete)}</button></div>`).join('')}
      </div>
      ${isCoord ? `
        <h3 style="color:var(--gold)">🛡️ ${esc(d.modTitle)}</h3>
        <div class="grid-2" id="mod-list">
          ${(state.adminResponses || []).map((r) => `
            <div class="card">
              <span class="badge ${r.status === 'published' ? 'green' : 'rose'}">${esc(r.status)} · ${esc(r.country)}</span>
              <p>${esc(r.answer)}</p>
              <div class="btn-row">
                <button class="btn-secondary" data-mod-toggle="${esc(r.id)}" data-next="${r.status === 'published' ? 'hidden' : 'published'}">${esc(r.status === 'published' ? d.modHide : d.modPublish)}</button>
                <button class="btn-link" data-mod-del="${esc(r.id)}">${esc(d.modDelete)}</button>
              </div>
            </div>
          `).join('') || `<button class="btn-secondary" id="load-mod">${esc(d.modTitle)}</button>`}
        </div>
        <h3 style="color:var(--gold)">🌷 ${esc(g().gardenTitle)}</h3>
        <div class="grid-2" id="mod-garden">
          ${state.adminGarden ? [
            ...state.adminGarden.flowers.filter((f) => f.message).map((f) => `<div class="card"><span class="badge green">${FLOWER_EMOJI[f.type] || '🌼'} ${esc(f.country)}</span><p>“${esc(f.message)}” — ${esc(f.alias)}</p><button class="btn-link" data-gmod="flower:${esc(f.id)}">${esc(d.modHide)}</button></div>`),
            ...state.adminGarden.ideas.map((n) => `<div class="card"><span class="badge blue">🗂️ ${esc(n.missionId)} · ${esc(n.country)}</span><p>${esc(n.text)} — ${esc(n.alias)}</p><button class="btn-link" data-gmod="idea:${esc(n.id)}">${esc(d.modHide)}</button></div>`)
          ].join('') || '<p class="small-note">—</p>' : `<button class="btn-secondary" id="load-gmod">🌷 ${esc(d.modTitle)}</button>`}
        </div>
      ` : ''}
    `;
  } else {
    root.innerHTML = '';
    return;
  }

  const winKind = state.modal ? `modal-${state.modal.kind}` : `view-${state.view}`;
  const wide = ['garden', 'missions', 'pdf', 'wall', 'teams', 'ebulletins', 'install', 'studio', 'card', 'notes', 'rank', 'etwinning', 'demo', 'museum'].includes(state.view) && !state.modal;
  root.innerHTML = `
    <div class="drawer-backdrop" id="drawer-bg">
      <div class="drawer ${winKind} ${wide ? 'wide' : ''}" role="dialog" aria-modal="false" aria-label="${esc(title)}">
        <div class="drawer-head">
          <div>
            <h2>${esc(title)}</h2>
            ${sub ? `<p>${esc(sub)}</p>` : ''}
          </div>
          <button class="close-btn" id="drawer-close" aria-label="${esc(d.close)}">×</button>
        </div>
        ${body}
      </div>
    </div>
  `;

  const closeAll = () => {
    const dv = root.querySelector('#demo-video-player');
    if (dv) dv.pause();
    ambientAudio.setSuspended(false);
    state.modal = null;
    if (state.view !== 'tree') state.view = 'tree';
    renderDrawer();
    renderChrome();
  };
  root.querySelector('#drawer-close').onclick = closeAll;
  root.querySelector('#drawer-bg').onclick = (e) => { if (e.target.id === 'drawer-bg') closeAll(); };

  bindDrawerEvents(root, closeAll);

  // Bind demo drawer video & quick buttons
  if (state.view === 'demo' && !state.modal) {
    const dv = root.querySelector('#demo-video-player');
    bindVideoAudioSync(dv);
    dv?.play?.().catch(() => null);
    root.querySelector('#drawer-demo-enter')?.addEventListener('click', () => {
      closeAll();
      treeScene?.teleportTo('center-tree');
    });
    root.querySelector('#drawer-demo-tour')?.addEventListener('click', () => {
      closeAll();
      state.sceneMode = 'tour';
      treeScene?.setMode('tour');
      renderChrome();
    });
  }

  // Lazy-render canvas previews when those views open
  if (state.view === 'card' && !state.modal) refreshCardPreview();
}

async function refreshCardPreview() {
  const doneSet = new Set(state.explorer.januaryTasks);
  if (state.explorer.harvestedFruits.size >= 3) doneSet.add('jan-fruit');
  const url = await generateJanuaryScoreCard({
    displayName: state.explorer.displayName || 'Eco Explorer',
    avatarId: state.explorer.avatarId,
    school: state.explorer.school,
    country: state.explorer.country,
    contactEmail: state.explorer.contactEmail,
    includeEmail: state.cardIncludeEmail,
    score: state.explorer.score,
    badgeLabel: t().badges[getBadgeKey(state.explorer.score)],
    fruitsCount: state.explorer.harvestedFruits.size,
    totalFruits: state.portalData?.fruits?.length || 12,
    branchesCount: state.explorer.visitedBranches.size,
    totalBranches: state.portalData?.branches?.length || 9,
    cluesCount: state.explorer.cluesHeard.size,
    leavesCount: state.explorer.leavesPosted,
    tasks: state.portalData?.januaryTasks || [],
    completedTaskIds: doneSet,
    lang: state.lang
  });
  state.cardDataUrl = url;
  const img = document.querySelector('#drawer-root img.canvas-preview');
  if (img && state.view === 'card') img.src = url;
}

function downloadDataUrl(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function bindDrawerEvents(root, closeAll) {
  const d = t();

  // Branch modal events
  root.querySelector('#modal-hang-leaf')?.addEventListener('click', () => {
    const q = state.portalData.questions.find((x) => x.branchId === state.modal.id);
    state.wallPreselectedQuestionId = q?.id || null;
    state.modal = null; state.view = 'wall'; renderChrome(); renderDrawer();
  });
  root.querySelector('#modal-dove-clue')?.addEventListener('click', () => speakDoveClue(state.modal.id));
  root.querySelectorAll('audio.audio-el').forEach((el) => {
    el.addEventListener('play', () => ambientAudio.setDucked(true));
    el.addEventListener('pause', () => ambientAudio.setDucked(false));
    el.addEventListener('ended', () => ambientAudio.setDucked(false));
  });
  root.querySelectorAll('[data-open-fruit]').forEach((b) => {
    b.onclick = () => { state.modal = { kind: 'fruit', id: b.dataset.openFruit }; renderDrawer(); };
  });

  // Fruit quiz events
  root.querySelectorAll('[data-opt]').forEach((btn) => {
    btn.onclick = () => {
      const f = state.portalData.fruits.find((x) => x.id === state.modal.id);
      if (!f) return;
      const idx = Number(btn.dataset.opt);
      const fb = root.querySelector('#quiz-feedback');
      if (idx === f.correctIndex) {
        btn.classList.add('correct');
        if (!state.explorer.harvestedFruits.has(f.id)) {
          state.explorer.harvestedFruits.add(f.id);
          state.explorer.score += Number(f.points) || 20;
          if (state.explorer.harvestedFruits.size >= 3) state.explorer.januaryTasks.add('jan-fruit');
          syncProfileIfSignedIn();
          syncSceneData();
          treeScene?.triggerFruitBurst(f.id);
          showToast(d.fruitCorrect.replace('{pts}', String(f.points)));
        }
        fb.innerHTML = `<div class="safety-box">✓ ${esc(pickText(f.explanation, state.lang))}</div>`;
        root.querySelectorAll('[data-opt]').forEach((x) => { x.disabled = true; });
        renderChrome();
      } else {
        btn.classList.add('wrong');
        fb.innerHTML = `<div class="notice-box">${esc(d.fruitWrong)}</div>`;
      }
    };
  });

  // Leaf modal events
  root.querySelector('#leaf-like-btn')?.addEventListener('click', async () => {
    await sendLight(state.modal.id);
    renderDrawer();
  });
  root.querySelector('#leaf-go-wall')?.addEventListener('click', () => {
    state.modal = null; state.view = 'wall'; renderChrome(); renderDrawer();
  });

  // Postcard Studio events
  root.querySelector('#pc-msg')?.addEventListener('input', (e) => { state.postcardMessage = e.target.value; });
  root.querySelector('#pc-gen')?.addEventListener('click', async () => {
    const msg = root.querySelector('#pc-msg').value.trim();
    state.postcardMessage = msg;
    const url = await generateKindnessPostcard({
      displayName: state.explorer.displayName || 'Anonymous Explorer',
      avatarId: state.explorer.avatarId,
      school: state.explorer.school,
      country: state.explorer.country,
      message: msg,
      lang: state.lang
    });
    state.postcardDataUrl = url;
    renderDrawer();
    downloadDataUrl(url, 'STEMCYCLE-REGEN-Action-Card.png');
  });
  root.querySelector('#pc-publish')?.addEventListener('click', async () => {
    const msg = root.querySelector('#pc-msg').value.trim();
    if (msg.length < 5) { showToast(d.wallErrShort); return; }
    await submitAnonymousLeaf({
      questionId: 'q-wish-1',
      pillar: 'wish_leaf',
      branchId: 'oct-2026',
      country: state.explorer.country,
      alias: state.explorer.displayName || 'Anonymous',
      answer: msg
    });
  });

  // Anonymous Wall events
  root.querySelector('#wall-f-pillar')?.addEventListener('change', (e) => { state.wallFilterPillar = e.target.value; renderDrawer(); });
  root.querySelector('#wall-f-country')?.addEventListener('change', (e) => { state.wallFilterCountry = e.target.value; renderDrawer(); });
  root.querySelectorAll('[data-like]').forEach((b) => {
    b.onclick = async () => { await sendLight(b.dataset.like); renderDrawer(); };
  });
  root.querySelector('#wall-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const sel = root.querySelector('#wf-q');
    const opt = sel.options[sel.selectedIndex];
    const ok = await submitAnonymousLeaf({
      questionId: sel.value,
      pillar: opt.dataset.pillar,
      branchId: opt.dataset.branch,
      country: root.querySelector('#wf-country').value,
      alias: root.querySelector('#wf-alias').value.trim(),
      answer: root.querySelector('#wf-answer').value.trim()
    }, root.querySelector('#wf-status'));
    if (ok) renderDrawer();
  });

  // Leaderboard events
  root.querySelectorAll('[data-museum]').forEach((b) => b.addEventListener('click', () => { state.museumTopic = b.dataset.museum; renderDrawer(); }));
  root.querySelector('#museum-idea')?.addEventListener('click', () => openView('garden', { gardenTab: 'board' }));
  root.querySelector('#museum-ask')?.addEventListener('click', () => live?.openDock('qa'));
  root.querySelector('#museum-capture')?.addEventListener('click', () => { closeAll(); setTimeout(() => poster?.capture(), 150); });
  root.querySelector('#rank-tab-exp')?.addEventListener('click', () => { state.rankTab = 'explorers'; renderDrawer(); });
  root.querySelector('#rank-tab-sch')?.addEventListener('click', () => { state.rankTab = 'schools'; renderDrawer(); });
  root.querySelector('#rank-publish')?.addEventListener('click', async () => {
    const headers = { 'Content-Type': 'application/json' };
    if (state.user) {
      const token = await state.user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        entryKey: state.user ? undefined : state.sessionEntryKey,
        alias: state.explorer.displayName || 'Explorer',
        avatarId: state.explorer.avatarId,
        school: state.explorer.school,
        country: state.explorer.country,
        score: state.explorer.score,
        fruitsCount: state.explorer.harvestedFruits.size,
        branchesCount: state.explorer.visitedBranches.size
      })
    });
    const data = await res.json();
    if (!res.ok) { showToast(data.error === 'pii_blocked' ? d.wallErrPii : d.wallErrRate); return; }
    state.portalData.leaderboard = data.leaderboard;
    state.portalData.schoolTotals = data.schoolTotals;
    showToast(d.rankPublished);
    renderDrawer();
  });

  // January Score Card events
  root.querySelector('#card-inc-email')?.addEventListener('change', (e) => {
    state.cardIncludeEmail = e.target.checked;
    refreshCardPreview();
  });
  root.querySelector('#card-dl')?.addEventListener('click', async () => {
    if (!state.cardDataUrl) await refreshCardPreview();
    downloadDataUrl(state.cardDataUrl, 'STEMCYCLE-REGEN-ScoreCard.png');
  });

  // Notes & Coordinator events
  root.querySelector('#notes-signin')?.addEventListener('click', async () => {
    try { state.authError = ''; await signInWithGoogle(); } catch { state.authError = d.popupBlockedHint; renderDrawer(); }
  });
  root.querySelector('#notes-signout')?.addEventListener('click', async () => { await signOutUser(); state.adminResponses = null; renderDrawer(); });
  root.querySelector('#note-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const titleVal = root.querySelector('#nf-title').value.trim();
    const bodyVal = root.querySelector('#nf-body').value.trim();
    if (!titleVal || !bodyVal) { showToast(d.wallErrShort); return; }
    try {
      await addPersonalReflection(state.user, {
        branchId: state.activeBranchId,
        pillar: 'peace_education',
        title: titleVal,
        note: bodyVal
      });
      e.target.reset();
    } catch {
      showToast(d.wallErrShort);
    }
  });
  root.querySelectorAll('[data-del-note]').forEach((b) => {
    b.onclick = () => deletePersonalReflection(state.user, b.dataset.delNote);
  });
  root.querySelector('#load-mod')?.addEventListener('click', loadAdminResponses);
  root.querySelectorAll('[data-mod-toggle]').forEach((b) => {
    b.onclick = async () => {
      const token = await state.user.getIdToken();
      await fetch(`/api/admin/responses/${b.dataset.modToggle}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: b.dataset.next })
      });
      await loadAdminResponses();
    };
  });
  root.querySelectorAll('[data-mod-del]').forEach((b) => {
    b.onclick = async () => {
      const token = await state.user.getIdToken();
      await fetch(`/api/admin/responses/${b.dataset.modDel}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      await loadAdminResponses();
    };
  });
  bindExploreEvents(root);
  void closeAll;
}

function apiErrorMessage(err) {
  const G = g();
  if (err === 'pii_blocked') return G.blocked;
  if (err === 'rate_limited') return t().wallErrRate;
  return G.saveErr;
}

async function openMissionPdf() {
  state.modal = null;
  state.view = 'pdf';
  if (state.pdfUrl) { URL.revokeObjectURL(state.pdfUrl); state.pdfUrl = ''; }
  renderDrawer();
  try {
    const canvas = await buildMissionSheetCanvas({
      lang: state.lang,
      explorer: {
        displayName: state.explorer.displayName,
        school: state.explorer.school,
        score: state.explorer.score,
        fruits: state.explorer.harvestedFruits.size
      },
      stations: STATIONS,
      completedStations: state.guide.completed,
      missions: state.portalData?.missions || [],
      missionSteps: state.missionSteps,
      seedsCount: state.seedsCollected.size,
      seedsTotal: SEED_SPOTS.length
    });
    const blob = canvasesToPdfBlob([canvas]);
    state.pdfUrl = URL.createObjectURL(blob);
    state.pdfPreview = canvas.toDataURL('image/jpeg', 0.82);
    state.explorer.januaryTasks.add('jan-pdf');
  } catch (err) {
    console.warn('PDF build failed:', err);
    showToast(g().saveErr);
  }
  if (state.view === 'pdf') renderDrawer();
}

// Pointer-based drag (works with mouse, touch and pen). onDrop receives the element under the pointer.
function startDrag(e, ghostHtml, onDrop) {
  e.preventDefault();
  const ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.innerHTML = ghostHtml;
  document.body.appendChild(ghost);
  const move = (ev) => {
    ghost.style.left = `${ev.clientX}px`;
    ghost.style.top = `${ev.clientY}px`;
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    document.querySelectorAll('.drop-hover').forEach((n) => n.classList.remove('drop-hover'));
    under?.closest('#garden-bed, [data-col]')?.classList.add('drop-hover');
  };
  const up = (ev) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    ghost.remove();
    document.querySelectorAll('.drop-hover').forEach((n) => n.classList.remove('drop-hover'));
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    onDrop(under, ev);
  };
  move(e);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function placeFlowerAt(type, clientX, clientY) {
  const bed = document.getElementById('garden-bed');
  if (!bed || !type) return false;
  const r = bed.getBoundingClientRect();
  const x = (clientX - r.left) / r.width;
  const y = (clientY - r.top) / r.height;
  if (Math.hypot(x - 0.5, y - 0.5) > 0.49) return false;
  state.pendingFlower = { type, x: Math.min(0.98, Math.max(0.02, x)), y: Math.min(0.98, Math.max(0.02, y)) };
  state.selectedFlower = type;
  renderDrawer();
  document.getElementById('pf-msg')?.focus();
  return true;
}

async function postIdea(missionId, text, alias) {
  const G = g();
  if (!missionId || String(text || '').trim().length < 4) { showToast(t().wallErrShort); return false; }
  const res = await fetch('/api/garden/idea', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ missionId, text: text.trim(), alias: alias || state.explorer.displayName, country: state.explorer.country })
  }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  if (!res || !res.ok) { showToast(apiErrorMessage(data.error)); return false; }
  state.garden.ideas = [data.idea, ...state.garden.ideas];
  state.explorer.score += 10;
  state.explorer.januaryTasks.add('jan-idea');
  syncProfileIfSignedIn();
  syncGardenScene();
  showToast(`${G.ideaAdded} +10 ★`);
  renderDrawer();
  renderChrome();
  return true;
}

function bindExploreEvents(root) {
  const G = g();
  root.querySelectorAll('[data-go-station]').forEach((b) => {
    b.onclick = () => {
      state.modal = null; state.view = 'tree';
      renderDrawer();
      goStation(Number(b.dataset.goStation), { speak: true });
    };
  });
  root.querySelectorAll('[data-open-branch]').forEach((b) => {
    b.onclick = () => handleSceneSelect({ kind: 'branch', id: b.dataset.openBranch });
  });
  root.querySelectorAll('[data-mstep]').forEach((cb) => {
    cb.onchange = () => {
      const [mid, idx] = cb.dataset.mstep.split(':');
      const arr = state.missionSteps[mid] || [];
      arr[Number(idx)] = cb.checked;
      state.missionSteps[mid] = arr;
      saveLocal('regen-mission-steps', state.missionSteps);
      if (cb.checked) { state.explorer.score += 3; syncProfileIfSignedIn(); renderChrome(); }
      renderDrawer();
    };
  });
  root.querySelector('#pdf-open')?.addEventListener('click', openMissionPdf);
  root.querySelector('#pdf-back')?.addEventListener('click', () => openView('missions'));
  root.querySelector('#missions-board')?.addEventListener('click', () => openView('garden', { gardenTab: 'board' }));
  root.querySelector('#missions-card')?.addEventListener('click', () => openView('card'));

  // Garden tabs
  root.querySelectorAll('[data-gtab]').forEach((b) => {
    b.onclick = () => { state.gardenTab = b.dataset.gtab; renderDrawer(); };
  });

  // Flower palette: drag onto the bed, or tap a flower then tap the bed
  root.querySelectorAll('[data-flower]').forEach((chip) => {
    chip.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const type = chip.dataset.flower;
      const sx = e.clientX;
      const sy = e.clientY;
      startDrag(e, `<span>${FLOWER_EMOJI[type]}</span>`, (under, ev) => {
        const moved = Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8;
        if (under?.closest('#garden-bed') && moved) placeFlowerAt(type, ev.clientX, ev.clientY);
        else if (!moved) { state.selectedFlower = type; renderDrawer(); }
      });
    });
  });
  root.querySelector('#garden-bed')?.addEventListener('click', (e) => {
    if (state.selectedFlower) placeFlowerAt(state.selectedFlower, e.clientX, e.clientY);
  });
  root.querySelector('#pf-cancel')?.addEventListener('click', () => { state.pendingFlower = null; renderDrawer(); });
  root.querySelector('#plant-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p = state.pendingFlower;
    if (!p) return;
    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    const res = await fetch('/api/garden/flower', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: p.type, x: p.x, y: p.y,
        message: root.querySelector('#pf-msg').value.trim(),
        alias: root.querySelector('#pf-alias').value.trim(),
        country: state.explorer.country
      })
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      if (btn) btn.disabled = false;
      showToast(apiErrorMessage(data.error));
      return;
    }
    state.garden.flowers = [data.flower, ...state.garden.flowers];
    state.pendingFlower = null;
    state.explorer.score += 10;
    state.explorer.januaryTasks.add('jan-garden');
    syncProfileIfSignedIn();
    syncGardenScene();
    showToast(`${G.planted} +10 ★`);
    renderDrawer();
    renderChrome();
  });

  // Ideas board: drag the sticky note onto a month column, or use the select + Add button
  const note = root.querySelector('#idea-note');
  note?.querySelector('.drag-grip')?.addEventListener('pointerdown', (e) => {
    const text = root.querySelector('#idea-text').value;
    if (text.trim().length < 4) { root.querySelector('#idea-text').focus(); showToast(G.noteLabel); return; }
    startDrag(e, `<div class="sticky s0 ghost-note"><p>${esc(text.slice(0, 90))}</p></div>`, (under) => {
      const col = under?.closest('[data-col]');
      if (col) postIdea(col.dataset.col, text, root.querySelector('#idea-alias')?.value.trim());
    });
  });
  root.querySelector('#idea-add')?.addEventListener('click', () => {
    postIdea(root.querySelector('#idea-month').value, root.querySelector('#idea-text').value, root.querySelector('#idea-alias')?.value.trim());
  });

  // Coordinator garden moderation
  root.querySelector('#load-gmod')?.addEventListener('click', loadAdminGarden);
  root.querySelectorAll('[data-gmod]').forEach((b) => {
    b.onclick = async () => {
      const [kind, id] = b.dataset.gmod.split(':');
      const token = await state.user.getIdToken();
      await fetch(`/api/admin/garden/${kind}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      await loadAdminGarden();
      fetchGarden();
    };
  });
}

async function loadAdminGarden() {
  if (!state.user) return;
  const token = await state.user.getIdToken();
  const res = await fetch('/api/admin/garden', { headers: { Authorization: `Bearer ${token}` } });
  if (res.ok) {
    state.adminGarden = await res.json();
    renderDrawer();
  }
}

async function loadAdminResponses() {
  if (!state.user) return;
  const token = await state.user.getIdToken();
  const res = await fetch('/api/admin/responses', { headers: { Authorization: `Bearer ${token}` } });
  if (res.ok) {
    const data = await res.json();
    state.adminResponses = data.responses || [];
    renderDrawer();
  }
}

async function submitAnonymousLeaf(payload, statusEl) {
  const d = t();
  const res = await fetch('/api/responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, language: state.lang })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMap = { pii_blocked: d.wallErrPii, unsafe_text: d.wallErrUnsafe, rate_limited: d.wallErrRate };
    const msg = errMap[data.error] || d.wallErrShort;
    if (statusEl) statusEl.textContent = msg;
    showToast(msg);
    return false;
  }
  state.portalData.responses = [data.response, ...(state.portalData.responses || [])];
  state.explorer.leavesPosted += 1;
  state.explorer.score += 15;
  state.explorer.januaryTasks.add('jan-leaf');
  syncProfileIfSignedIn();
  syncSceneData();
  showToast(d.wallSaved);
  renderChrome();
  return true;
}

async function sendLight(id) {
  const res = await fetch(`/api/responses/${encodeURIComponent(id)}/appreciate`, { method: 'POST' });
  if (!res.ok) return;
  const data = await res.json();
  const item = (state.portalData.responses || []).find((r) => r.id === id);
  if (item) item.appreciationCount = data.appreciationCount;
}

async function boot() {
  document.documentElement.lang = state.lang;
  state.explorer.score += state.seedsCollected.size * 5 + state.guide.completed.size * 2;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => null);
  }
  ambientAudio.subscribe((ms) => {
    state.musicState = ms;
    renderChrome();
  });
  state.musicState = ambientAudio.getState();
  buildShell();
  treeScene?.setMode('tour');
  state.sceneMode = 'tour';
  state.showDemoMini = !loadLocal('regen-demo-mini-seen', false) && !params.get('capture');
  renderChrome();
  ambientAudio.startAuto();

  subscribeAuthAndUserData(({ user, profile, notes }) => {
    state.user = user;
    state.notes = notes || [];
    if (profile) {
      state.explorer.displayName = profile.displayName || state.explorer.displayName;
      state.explorer.avatarId = profile.avatarId || state.explorer.avatarId;
      state.explorer.school = profile.school || state.explorer.school;
      state.explorer.country = profile.country || state.explorer.country;
      state.explorer.contactEmail = profile.contactEmail || state.explorer.contactEmail;
      state.explorer.score = Math.max(state.explorer.score, Number(profile.score) || 0);
      (profile.harvestedFruits || []).forEach((id) => state.explorer.harvestedFruits.add(id));
      (profile.visitedBranches || []).forEach((id) => state.explorer.visitedBranches.add(id));
      (profile.cluesHeard || []).forEach((id) => state.explorer.cluesHeard.add(id));
      (profile.januaryTasks || []).forEach((id) => state.explorer.januaryTasks.add(id));
      state.explorer.leavesPosted = Math.max(state.explorer.leavesPosted, Number(profile.leavesPosted) || 0);
      syncSceneData();
    }
    if (user && isCoordinatorUser(user) && state.view === 'notes' && !state.adminResponses) {
      loadAdminResponses();
    }
    renderChrome();
    if (state.view === 'notes') renderDrawer();
  });

  try {
    await fetchPortalData();
    syncSceneData();
    syncWorldData();
    fetchGarden();
    live?.start();
    renderEntryOverlay();
    renderChrome();
    renderDemoMini();
    if (treeScene?.isFallback) showToast(t().fallbackNote);
  } catch {
    showToast('Portal could not load. Please refresh.');
  }
  treeScene?.isVRSupported?.().then((ok) => {
    state.vrSupported = !!ok;
    if (ok) renderChrome();
  }).catch(() => null);
}

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (state.showEntryDemo) { closeEntryDemoModal(); return; }
  if (state.rankPopOpen) { state.rankPopOpen = false; renderRankPop(); renderChrome(); return; }
  if (state.modal || (state.view !== 'tree' && document.querySelector('#drawer-root .drawer'))) {
    state.modal = null;
    state.view = 'tree';
    renderDrawer();
    renderChrome();
  }
});

boot();
