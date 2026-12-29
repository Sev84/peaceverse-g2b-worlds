import './style.css';
import { I18N, pickText } from './i18n.js';
import { AVATARS, renderAvatarSvg } from './avatars.js';
import { createTreeScene } from './treeScene.js';
import { createAmbientAudio } from './audioManager.js';
import { generateJanuaryScoreCard, generateKindnessPostcard } from './cardCanvas.js';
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
  sessionEntryKey: `pv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`,
  explorer: {
    displayName: params.get('name') || '',
    school: params.get('school') || 'İstanbul TOKİ Kayaşehir Mesleki ve Teknik Anadolu Lisesi',
    country: 'TR',
    avatarId: 'dove',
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
  postcardMessage: ''
};

let treeScene = null;
let toastTimer = null;
let activeAudio = null;
const ambientAudio = createAmbientAudio('/media/ambient.mp3');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function t() {
  return I18N[state.lang] || I18N.en;
}

function getBadgeKey(score) {
  if (score >= 300) return 'peace-ambassador';
  if (score >= 180) return 'tree-guardian';
  if (score >= 90) return 'kindness-builder';
  if (score >= 30) return 'peace-seeker';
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
    showToast(`🕊️ +10 ${t().scoreLabel}!`);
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
  const [pRes, apkRes] = await Promise.all([
    fetch('/api/portal-data'),
    fetch('/api/apk-info').catch(() => null)
  ]);
  if (!pRes.ok) throw new Error('portal_load_failed');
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
          <video id="entry-demo-video" controls autoplay playsinline preload="metadata" poster="/media/covers/cover-results.jpg" src="/media/peaceverse-demo.mp4"></video>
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
    } else {
      treeScene?.teleportTo('center-tree');
    }
    state.doveBubble = t().doveWelcome;
    renderChrome();
  }, 680);
}

function buildShell() {
  const app = document.getElementById('app');
  if (isEmbed) app.classList.add('portal-embed');
  app.innerHTML = `
    <div id="scene-host"></div>
    <header class="topbar" id="topbar"></header>
    <div id="scene-loading" class="scene-loader"><span class="scene-loader-spinner"></span><span id="scene-loading-text">${esc(t().sceneLoading)}</span></div>
    <div id="hover-tip" class="hover-tip" hidden></div>
    <div id="walk-pad" class="walk-pad" hidden>
      <div></div><button data-mv="forward">↑</button><div></div>
      <button data-mv="left">←</button><button data-mv="back">↓</button><button data-mv="right">→</button>
    </div>
    <div class="dove-widget" id="dove-widget"></div>
    <nav class="hud-bar" id="hud-bar"></nav>
    <div id="drawer-root"></div>
    <div id="entry-root"></div>
    <div id="demo-modal-root"></div>
    <div id="toast-root"></div>
  `;

  document.querySelectorAll('#walk-pad [data-mv]').forEach((btn) => {
    const dir = btn.dataset.mv;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); treeScene?.setMoveKey(dir, true); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => btn.addEventListener(ev, () => treeScene?.setMoveKey(dir, false)));
  });

  treeScene = createTreeScene(document.getElementById('scene-host'), {
    onSelect: handleSceneSelect,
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
}

function renderChrome() {
  const d = t();
  const loadingText = document.getElementById('scene-loading-text');
  if (loadingText) loadingText.textContent = d.sceneLoading;
  const topbar = document.getElementById('topbar');
  if (topbar) {
    const navItems = [
      ['tree', d.navTree],
      ['ebulletins', d.navBulletins],
      ['teams', d.navTeams],
      ['studio', d.navStudio],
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
    topbar.innerHTML = `
      <div class="brand">
        <img class="brand-logo" src="/media/project-logo.jpg" alt="PEACEVERSE" />
        <div class="brand-text">
          <strong>${esc(d.brandTitle)}</strong>
          <small>${esc(d.brandSub)}</small>
        </div>
      </div>
      <div class="nav-pills">
        ${navItems.map(([id, label]) => `<button class="nav-btn ${state.view === id && !state.modal ? 'active' : ''}" data-nav="${id}">${esc(label)}</button>`).join('')}
      </div>
      <div class="top-actions">
        <button class="score-pill" id="score-pill" title="${esc(d.navCard)}">
          ${renderAvatarSvg(state.explorer.avatarId, 24)}
          <span><strong>${state.explorer.score}</strong> ★ · <strong>${state.explorer.harvestedFruits.size}</strong>/12 🍎</span>
        </button>
        <button class="music-btn ${musicCls}" id="music-btn" title="${esc(musicLabel)}" aria-pressed="${ms.playing ? 'true' : 'false'}">${musicIcon} <span>${esc(musicLabel)}</span></button>
        <button class="nav-btn" id="notes-btn" title="${esc(d.notesTitle)}">${state.user ? '👤' : '🔐'}</button>
        <select class="lang-select" id="lang-select" aria-label="Language">
          <option value="en" ${state.lang === 'en' ? 'selected' : ''}>EN</option>
          <option value="tr" ${state.lang === 'tr' ? 'selected' : ''}>TR</option>
          <option value="ro" ${state.lang === 'ro' ? 'selected' : ''}>RO</option>
          <option value="uk" ${state.lang === 'uk' ? 'selected' : ''}>UK</option>
        </select>
      </div>
    `;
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
    topbar.querySelector('#lang-select').onchange = (e) => {
      state.lang = e.target.value;
      document.documentElement.lang = state.lang;
      syncSceneData();
      renderChrome();
      renderDrawer();
      if (state.showEntry) renderEntryOverlay();
    };
  }

  const hud = document.getElementById('hud-bar');
  if (hud) {
    hud.innerHTML = `
      <button class="hud-btn active" id="hud-center">🌳 ${esc(d.teleportCenter)}</button>
      <button class="hud-btn etw" id="hud-etw">🇪🇺 ${esc(d.teleportEtwinning)}</button>
      <button class="hud-btn ${state.sceneMode === 'orbit' ? 'active' : ''}" data-mode="orbit">${esc(d.modeOrbit)}</button>
      <button class="hud-btn ${state.sceneMode === 'walk' ? 'active' : ''}" data-mode="walk">${esc(d.modeWalk)}</button>
      <button class="hud-btn ${state.sceneMode === 'tour' ? 'active' : ''}" data-mode="tour">${esc(d.modeTour)}</button>
      <a class="hud-btn world-exit-link" href="${esc(state.portalData?.links?.experienceWorld || 'https://sev84.github.io/peaceverse-g2b-worlds/experience.html')}" target="_blank" rel="noopener noreferrer">↗ ${esc(d.worldLink)}</a>
    `;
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
        document.getElementById('walk-pad').hidden = state.sceneMode !== 'walk';
        renderChrome();
      };
    });
  }

  renderDoveWidget();

  const tr = document.getElementById('toast-root');
  if (tr) {
    tr.innerHTML = state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : '';
  }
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
      <img src="/media/dove.png" alt="Peace Dove" />
      <span>${esc(state.doveSpeaking ? d.doveSpeaking : d.doveBtn)}</span>
    </button>
  `;
  dw.querySelector('#dove-fab').onclick = () => speakDoveClue(state.activeBranchId);
  dw.querySelector('#dove-stop')?.addEventListener('click', stopVoice);
  dw.querySelector('#dove-dismiss')?.addEventListener('click', () => { stopVoice(); state.doveBubble = ''; renderDoveWidget(); });
}

function renderEntryOverlay() {
  const root = document.getElementById('entry-root');
  if (!root) return;
  if (!state.showEntry || !state.portalData) {
    root.innerHTML = '';
    return;
  }
  const d = t();
  const schools = state.portalData.schools || [];
  root.innerHTML = `
    <div class="entry-overlay" id="entry-overlay">
      <div class="entry-card">
        <div class="entry-visual-col">
          <div class="poster-portal" id="poster-zoom-trigger">
            <img class="poster-img" src="/media/gallery/peace-4125945016.jpg" alt="PEACEVERSE Poster" />
            <div class="poster-portal-shade">
              <img class="crest" src="/media/project-logo.jpg" alt="PEACEVERSE Selected Logo" />
              <p class="eyebrow">${esc(d.enterEyebrow)}</p>
              <h1>${esc(d.enterTitle)}</h1>
              <p class="lead">${esc(d.enterLead)}</p>
              <button class="btn-primary" id="poster-zoom-btn" type="button">${esc(d.zoomEnterBtn)}</button>
            </div>
          </div>
          <button type="button" class="demo-preview-card" id="entry-demo-card">
            <div class="demo-thumb-wrap">
              <img src="/media/covers/cover-results.jpg" alt="${esc(d.demoTitle)}" />
              <span class="demo-play-badge" aria-hidden="true">▶</span>
            </div>
            <div class="demo-card-copy">
              <strong>${esc(d.demoBtnLabel)}</strong>
              <small>${esc(d.demoCardHint)}</small>
            </div>
          </button>
        </div>
        <form class="passport-form" id="passport-form">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span class="badge">${esc(d.brandSub)}</span>
            <select class="lang-select" id="entry-lang">
              <option value="en" ${state.lang === 'en' ? 'selected' : ''}>English</option>
              <option value="tr" ${state.lang === 'tr' ? 'selected' : ''}>Türkçe</option>
              <option value="ro" ${state.lang === 'ro' ? 'selected' : ''}>Română</option>
              <option value="uk" ${state.lang === 'uk' ? 'selected' : ''}>Українська</option>
            </select>
          </div>
          <label class="field">
            <span>${esc(d.schoolLabel)}</span>
            <select id="entry-school">
              ${schools.map((s) => `<option value="${esc(s.name)}" data-country="${esc(s.country)}" ${state.explorer.school === s.name ? 'selected' : ''}>${esc(s.name)} (${esc(s.country)})</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>${esc(d.nameLabel)}</span>
            <input id="entry-name" maxlength="40" placeholder="${esc(d.namePlaceholder)}" value="${esc(state.explorer.displayName)}" />
          </label>
          <label class="field">
            <span>${esc(d.emailLabel)}</span>
            <input id="entry-email" type="email" maxlength="254" placeholder="${esc(d.emailPlaceholder)}" value="${esc(state.explorer.contactEmail)}" />
          </label>
          <div class="field">
            <span>${esc(d.avatarLabel)}</span>
            <div class="avatar-grid">
              ${AVATARS.map((av) => `<button type="button" class="avatar-opt ${state.explorer.avatarId === av.id ? 'selected' : ''}" data-av="${av.id}" title="${esc(pickText(av.label, state.lang))}">${renderAvatarSvg(av.id, 38)}</button>`).join('')}
            </div>
          </div>
          <div class="btn-row">
            <button type="submit" class="btn-primary">${esc(d.passportOpenBtn)}</button>
            <button type="button" class="btn-secondary" id="entry-google">${esc(d.googleSignInBtn)}</button>
            <button type="button" class="btn-link" id="entry-guest">${esc(d.quickGuest)}</button>
          </div>
          ${state.authError ? `<div class="notice-box" style="margin-top:8px">${esc(state.authError)} <a href="${esc(getStandaloneUrl())}" target="_blank" rel="noopener noreferrer">${esc(d.openInBrowser)} ↗</a></div>` : ''}
          <p class="small-note">🛡️ ${esc(d.privacyNotice)}</p>
        </form>
        ${renderHowStepsHtml(d)}
      </div>
    </div>
  `;

  root.querySelector('#entry-lang').onchange = (e) => { state.lang = e.target.value; renderEntryOverlay(); renderChrome(); };
  root.querySelectorAll('[data-av]').forEach((b) => {
    b.onclick = () => { state.explorer.avatarId = b.dataset.av; renderEntryOverlay(); };
  });
  root.querySelector('#poster-zoom-trigger').onclick = (e) => {
    if (e.target.closest('button')) return;
    triggerPosterZoomEnter(true);
  };
  root.querySelector('#poster-zoom-btn').onclick = () => triggerPosterZoomEnter(true);
  root.querySelector('#entry-demo-card')?.addEventListener('click', openEntryDemoModal);
  root.querySelector('#entry-guest').onclick = () => triggerPosterZoomEnter(false);
  root.querySelector('#entry-google').onclick = async () => {
    try {
      state.authError = '';
      await signInWithGoogle();
      triggerPosterZoomEnter(true);
    } catch {
      state.authError = d.popupBlockedHint;
      renderEntryOverlay();
    }
  };
  root.querySelector('#passport-form').onsubmit = (e) => {
    e.preventDefault();
    const sel = root.querySelector('#entry-school');
    state.explorer.school = sel.value;
    state.explorer.country = sel.options[sel.selectedIndex]?.dataset.country || 'INT';
    state.explorer.displayName = root.querySelector('#entry-name').value.trim();
    state.explorer.contactEmail = root.querySelector('#entry-email').value.trim();
    triggerPosterZoomEnter(true);
  };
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
        <button class="btn-secondary" id="modal-dove-clue">🕊️ ${esc(d.doveBtn)}</button>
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
      <h3 style="color:var(--gold)">🍎 ${esc(d.branchModalFruits)}</h3>
      <div class="grid-2" style="margin-bottom:16px">
        ${fruits.map((f) => {
          const done = state.explorer.harvestedFruits.has(f.id);
          return `<div class="card"><span class="badge ${done ? 'green' : ''}">${done ? d.fruitSolved : `+${f.points} ${d.scoreLabel}`}</span><h3>${esc(pickText(f.title, state.lang))}</h3><button class="btn-secondary" data-open-fruit="${esc(f.id)}">${done ? '⭐' : '🍎'} ${esc(d.fruitHarvestBtn)}</button></div>`;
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
    sub = 'PEACEVERSE · European School Education Platform';
    const links = state.portalData.links;
    body = `
      <img src="/media/covers/cover-results.jpg" alt="PEACEVERSE TwinSpace Banner" style="width:100%;max-height:220px;object-fit:cover;border-radius:16px;border:1px solid var(--border);margin-bottom:14px" />
      <p class="safety-box" style="margin-bottom:14px">🇪🇺 ${esc(d.etwinningGateBody)}</p>
      <div class="grid-2">
        <a class="card" href="${esc(links.twinspacePortal)}" target="_blank" rel="noopener noreferrer"><h3>🌳 ${esc(d.openPortalPage)}</h3><p>interactive-tree-life-portal ↗</p></a>
        <a class="card" href="${esc(links.twinspaceTeams)}" target="_blank" rel="noopener noreferrer"><h3>🤝 ${esc(d.openAllTeams)}</h3><p>activities-all-teams ↗</p></a>
        <a class="card" href="${esc(links.twinspaceCommonProducts)}" target="_blank" rel="noopener noreferrer"><h3>🏆 ${esc(d.openCommonProducts)}</h3><p>common-products ↗</p></a>
        <a class="card" href="${esc(links.twinspaceHome)}" target="_blank" rel="noopener noreferrer"><h3>🏠 ${esc(d.openTwinHome)}</h3><p>TwinSpace Home ↗</p></a>
        <a class="card" href="https://school-education.ec.europa.eu/en/pupil-login" target="_blank" rel="noopener noreferrer"><h3>🎓 ${esc(d.openPupilLogin)}</h3><p>EU Pupil Login ↗</p></a>
        <a class="card" href="${esc(links.canvaTreeView)}" target="_blank" rel="noopener noreferrer"><h3>🎨 Collaborative Peace Tree</h3><p>Canva Whiteboard ↗</p></a>
      </div>
    `;
  } else if (state.view === 'studio') {
    title = d.studioTitle;
    sub = d.studioSub;
    body = `
      <div class="grid-3" style="margin-bottom:16px">
        <div class="card"><span class="badge">${esc(d.pillarPeace)}</span><h3>🕊️ Listening & Dignity</h3><p>${esc(pickText(state.portalData.branches[3]?.summary, state.lang))}</p></div>
        <div class="card"><span class="badge green">${esc(d.pillarNature)}</span><h3>🌱 Evidence-First Tree Care</h3><p>${esc(pickText(state.portalData.branches[7]?.summary, state.lang))}</p><a href="${esc(state.lang === 'tr' ? state.portalData.links.treeLabTr : state.portalData.links.treeLabEn)}" target="_blank" rel="noopener noreferrer">${esc(d.treeLabLink)} ↗</a></div>
        <div class="card"><span class="badge blue">${esc(d.pillarIcebreaker)}</span><h3>🤝 January 2027 Meeting</h3><p>${esc(pickText(state.portalData.branches[4]?.summary, state.lang))}</p></div>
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
            ${state.postcardDataUrl ? `<img class="canvas-preview" src="${state.postcardDataUrl}" alt="Kindness Postcard" />` : `<img class="canvas-preview" src="/media/kindness-postcard-preview.jpg" alt="Postcard template" />`}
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
          <option value="peace_education" ${state.wallFilterPillar === 'peace_education' ? 'selected' : ''}>${esc(d.pillarPeace)}</option>
          <option value="nature_peace" ${state.wallFilterPillar === 'nature_peace' ? 'selected' : ''}>${esc(d.pillarNature)}</option>
          <option value="icebreaker" ${state.wallFilterPillar === 'icebreaker' ? 'selected' : ''}>${esc(d.pillarIcebreaker)}</option>
          <option value="wish_leaf" ${state.wallFilterPillar === 'wish_leaf' ? 'selected' : ''}>${esc(d.pillarWish)}</option>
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
              <span class="badge ${r.pillar === 'nature_peace' ? 'green' : r.pillar === 'icebreaker' ? 'blue' : r.pillar === 'wish_leaf' ? 'rose' : ''}">${esc(r.alias)} · ${esc(r.country)}</span>
              ${r.isStarterExample ? `<span class="small-note">${esc(d.wallStarterBadge)}</span>` : ''}
            </div>
            <p style="color:#fff6de;font-size:14px">${esc(r.answer)}</p>
            <button class="btn-secondary" data-like="${esc(r.id)}" style="align-self:flex-start">✨ ${esc(d.wallLightBtn)} (${r.appreciationCount || 0})</button>
          </div>
        `).join('')}
      </div>
    `;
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
              <div class="small-note" style="margin-top:2px">${esc(row.school)} · ${esc(d.badges[row.badgeLevel] || '')} · 🍎 ${row.fruitsCount}/12</div>
            </div>
            <div class="rank-score">${row.score} ★</div>
          </div>
        `).join('') : `<p>${esc(d.rankEmpty)}</p>`) : schools.map((s, idx) => `
          <div class="rank-row">
            <div class="rank-num">${idx + 1}</div>
            <div style="min-width:0">
              <strong style="color:#fff5dc">${esc(s.school)}</strong> <span class="badge">${esc(s.country)}</span>
              <div class="small-note">${s.explorers} · 🍎 ${s.totalFruits}</div>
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
        <video id="demo-video-player" controls autoplay playsinline preload="metadata" poster="/media/covers/cover-results.jpg" src="/media/peaceverse-demo.mp4"></video>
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
      ` : ''}
    `;
  } else {
    root.innerHTML = '';
    return;
  }

  root.innerHTML = `
    <div class="drawer-backdrop" id="drawer-bg">
      <div class="drawer" role="dialog" aria-modal="true" aria-label="${esc(title)}">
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
    displayName: state.explorer.displayName || 'Peace Explorer',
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
    downloadDataUrl(url, 'PEACEVERSE-Kindness-Postcard.png');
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
    downloadDataUrl(state.cardDataUrl, 'PEACEVERSE-January-2027-ScoreCard.png');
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
  void closeAll;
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
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => null);
  }
  ambientAudio.subscribe((ms) => {
    state.musicState = ms;
    renderChrome();
  });
  state.musicState = ambientAudio.getState();
  buildShell();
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
    renderEntryOverlay();
    renderChrome();
    if (treeScene?.isFallback) showToast(t().fallbackNote);
  } catch {
    showToast('Portal could not load. Please refresh.');
  }
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.showEntryDemo) closeEntryDemoModal();
});

boot();
