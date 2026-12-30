import { LIVE_UI } from './liveUi.js';

// Monthly progress poster: capture each step of the 3D route, compose one shareable A4 poster.
const monthKey = () => new Date().toISOString().slice(0, 7);
const storeKey = () => `regen-poster-${monthKey()}`;

function loadShots() {
  try { return JSON.parse(localStorage.getItem(storeKey()) || '[]'); } catch { return []; }
}
function saveShots(shots) {
  try { localStorage.setItem(storeKey(), JSON.stringify(shots)); } catch { /* storage full */ }
}
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

export function createPosterMaker(h) {
  const { state, esc } = h;
  const L = () => LIVE_UI[state.lang] || LIVE_UI.en;
  let posterUrl = '';

  function capture() {
    const url = h.scene()?.captureFrame?.(560);
    if (!url) { h.toast('⚠️'); return; }
    const shots = loadShots();
    shots.push({ url, label: h.stepLabel(), ts: Date.now() });
    while (shots.length > 9) shots.shift();
    saveShots(shots);
    posterUrl = '';
    h.toast(`${L().captured} (${shots.length}/9)`);
    if (document.getElementById('poster-modal')) render();
  }

  async function make() {
    const shots = loadShots();
    const W = 1240, H = 1754;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ecfdf5'); g.addColorStop(0.55, '#e0f2fe'); g.addColorStop(1, '#dcfce7');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#0284c7'; x.lineWidth = 10; x.strokeRect(24, 24, W - 48, H - 48);
    x.strokeStyle = '#10b981'; x.lineWidth = 4; x.strokeRect(38, 38, W - 76, H - 76);
    const logo = await loadImg('/media/regen-logo-v1.png');
    if (logo) x.drawImage(logo, 60, 56, 190, 190);
    x.fillStyle = '#064e3b'; x.textAlign = 'left';
    x.font = '800 62px system-ui, sans-serif'; x.fillText('STEMCYCLE-G2B REGEN', 274, 134);
    x.font = 'italic 32px Georgia, serif'; x.fillStyle = '#0369a1'; x.fillText('Green Acts to Blue Futures · Every Drop Counts', 278, 186);
    x.font = '600 28px system-ui, sans-serif'; x.fillStyle = '#047857'; x.fillText(`${L().posterTitle} · ${h.monthLabel()}`, 278, 232);
    x.fillStyle = '#0f172a'; x.font = '600 27px system-ui, sans-serif';
    const who = `${state.explorer.displayName || L().guest} · ${state.explorer.school} · ${state.explorer.score} ★`;
    x.fillText(who.slice(0, 82), 64, 300);
    const cols = 3, gap = 26, top = 330, cw = (W - 128 - gap * (cols - 1)) / cols, ch = cw * 0.66;
    for (let i = 0; i < 9; i++) {
      const cx = 64 + (i % cols) * (cw + gap);
      const cy = top + Math.floor(i / cols) * (ch + 84);
      x.fillStyle = '#ffffff'; x.fillRect(cx - 6, cy - 6, cw + 12, ch + 64);
      x.strokeStyle = '#38bdf8'; x.lineWidth = 2; x.strokeRect(cx - 6, cy - 6, cw + 12, ch + 64);
      const s = shots[i];
      if (s) {
        const img = await loadImg(s.url);
        if (img) {
          const r = Math.max(cw / img.width, ch / img.height);
          const iw = img.width * r, ih = img.height * r;
          x.save(); x.beginPath(); x.rect(cx, cy, cw, ch); x.clip();
          x.drawImage(img, cx + (cw - iw) / 2, cy + (ch - ih) / 2, iw, ih); x.restore();
        }
        x.fillStyle = '#064e3b'; x.font = '600 22px system-ui, sans-serif';
        x.fillText(`${i + 1}. ${String(s.label).slice(0, 34)}`, cx + 4, cy + ch + 34);
        x.fillStyle = '#475569'; x.font = '18px system-ui, sans-serif';
        x.fillText(new Date(s.ts).toLocaleDateString(state.lang), cx + 4, cy + ch + 54);
      } else {
        x.fillStyle = '#93c5fd'; x.font = '600 58px system-ui, sans-serif'; x.textAlign = 'center';
        x.fillText('💧', cx + cw / 2, cy + ch / 2 + 20); x.textAlign = 'left';
      }
    }
    x.textAlign = 'center'; x.fillStyle = '#0369a1'; x.font = 'italic 30px Georgia, serif';
    x.fillText('Every Drop Counts. Every Action Regenerates.', W / 2, H - 120);
    x.font = '600 24px system-ui, sans-serif'; x.fillStyle = '#064e3b';
    x.fillText('eTwinning · Türkiye · Romania · Ukraine · STEMCYCLE-G2B REGEN', W / 2, H - 76);
    posterUrl = c.toDataURL('image/jpeg', 0.9);
    h.toast(L().posterReady);
    render();
  }

  function render() {
    const root = document.getElementById('poster-root');
    if (!root) return;
    const T = L();
    const shots = loadShots();
    root.innerHTML = `<div class="demo-modal-backdrop" id="poster-modal">
      <div class="drawer demo-modal poster-modal" role="dialog" aria-modal="true" aria-label="${esc(T.posterTitle)}">
        <div class="drawer-head"><div><h2>${esc(T.posterTitle)} · ${esc(h.monthLabel())}</h2><p>${esc(T.posterHint)}</p></div>
          <button class="close-btn" id="poster-close" aria-label="${esc(T.close)}">×</button></div>
        <div class="btn-row" style="margin-bottom:12px">
          <button class="btn-primary" id="poster-capture">${esc(T.capture)}</button>
          <button class="btn-secondary" id="poster-make" ${shots.length ? '' : 'disabled'}>${esc(T.make)}</button>
          ${posterUrl ? `<a class="btn-primary" href="${posterUrl}" download="stemcycle-regen-progress-${monthKey()}.jpg">${esc(T.download)}</a>` : ''}
          <button class="btn-link" id="poster-clear">${esc(T.clear)}</button>
        </div>
        <p class="small-note">${shots.length}/9 ${esc(T.shots)}</p>
        ${posterUrl ? `<img class="canvas-preview poster-preview" src="${posterUrl}" alt="poster" />` : ''}
        <div class="poster-shots">${shots.map((s, i) => `<figure><img src="${s.url}" alt="" /><figcaption>${i + 1}. ${esc(s.label)}</figcaption></figure>`).join('') || `<p class="lv-empty">${esc(T.noShots)}</p>`}</div>
      </div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#poster-close').onclick = close;
    root.querySelector('#poster-modal').onclick = (e) => { if (e.target.id === 'poster-modal') close(); };
    root.querySelector('#poster-capture').onclick = () => { close(); setTimeout(capture, 120); };
    root.querySelector('#poster-make').onclick = make;
    root.querySelector('#poster-clear').onclick = () => { saveShots([]); posterUrl = ''; render(); };
  }

  return { open: render, capture, count: () => loadShots().length };
}
