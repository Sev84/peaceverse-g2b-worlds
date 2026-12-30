import { LIVE_UI, FLAGS } from './liveUi.js';
import { MAP_W, MAP_H, MAP_PATHS, MAP_PINS } from './mapData.js';

// ---------------------------------------------------------------------------
// STEMCYCLE-G2B REGEN live layer: presence (see each other in 3D), chat, Q&A (+AI helper),
// activity ticker, visitor log, live map and ranking popover helpers.
// h = { state, scene(), esc, avatar(id,size), toast(msg), isCoordinator(), idToken(), onChange(), openFullRank() }
// ---------------------------------------------------------------------------
export function createLive(h) {
  const { state, esc } = h;
  const L = () => LIVE_UI[state.lang] || LIVE_UI.en;
  const live = {
    you: '', count: 0, online: [], messages: [], since: 0, qa: [], qaStamp: -1, qaLoaded: false,
    activity: [], tab: 'qa', open: false, unread: 0, stats: null, visitsTotal: 0, aiBusy: new Set()
  };
  let timer = null;
  let started = false;
  let lastTickerKey = '';
  let qaDirty = false;

  const meAuthor = () => ({
    alias: (state.explorer.displayName || '').trim() || L().guest,
    avatarId: state.explorer.avatarId,
    country: state.explorer.country || 'INT'
  });

  function timeAgo(ts) {
    if (!ts || ts < 1e11) return '';
    const d = Math.max(0, Date.now() - ts);
    if (d < 60000) return L().justNow;
    if (d < 3600000) return L().minAgo(Math.round(d / 60000));
    if (d < 86400000) return L().hAgo(Math.round(d / 3600000));
    return new Date(ts).toLocaleDateString(state.lang);
  }
  const fmtDate = (ts) => (ts ? new Date(ts).toLocaleString(state.lang, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

  async function post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'request_failed');
    return data;
  }
  function errMsg(e) {
    const code = e?.message;
    if (code === 'pii_blocked') return '🛡️ ' + (state.lang === 'tr' ? 'Kişisel bilgi veya bağlantı paylaşma.' : 'Please do not share personal data or links.');
    if (code === 'rate_limited') return '⏳ ' + (state.lang === 'tr' ? 'Biraz bekle ve tekrar dene.' : 'Please wait a moment and try again.');
    if (code === 'too_short') return '✏️ ' + (state.lang === 'tr' ? 'Biraz daha yaz.' : 'Please write a little more.');
    return '⚠️ ' + (state.lang === 'tr' ? 'Gönderilemedi, tekrar dene.' : 'Could not send, try again.');
  }

  // ---------------- Heartbeat ----------------
  async function beat() {
    try {
      const pos = h.scene()?.getCameraXZ?.() || { x: 0, z: 0 };
      const data = await post('/api/live/heartbeat', {
        sid: state.sessionEntryKey, ...meAuthor(), school: state.explorer.school, score: state.explorer.score,
        guest: !!state.isGuest, x: pos.x, z: pos.z, since: live.since
      });
      live.you = data.you;
      live.count = data.count;
      live.online = data.online || [];
      live.visitsTotal = data.visitsTotal || live.visitsTotal;
      const hidden = new Set(data.hiddenChat || []);
      const known = new Set(live.messages.map((m) => m.id));
      const fresh = (data.messages || []).filter((m) => !known.has(m.id));
      if (fresh.length) {
        live.messages.push(...fresh);
        live.since = Math.max(live.since, ...fresh.map((m) => m.ts));
        const fromOthers = fresh.filter((m) => m.peer !== live.you).length;
        if (!(live.open && live.tab === 'chat') && live.since && known.size) live.unread += fromOthers;
      }
      if (!live.since && data.now) live.since = 1;
      live.messages = live.messages.filter((m) => !hidden.has(m.id)).slice(-150);
      live.activity = data.activity || [];
      h.scene()?.setPeers?.(live.online.filter((p) => p.id !== live.you));
      if (data.qaStamp !== live.qaStamp) {
        live.qaStamp = data.qaStamp;
        if (live.open && live.tab === 'qa') loadQa();
        else live.qaLoaded = false;
      }
      renderTicker();
      refreshDock();
      h.onChange?.();
    } catch {
      /* offline: keep last state */
    }
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(async () => { await beat(); schedule(); }, document.hidden ? 15000 : 5000);
  }
  function start() {
    if (started) { beat(); return; }
    started = true;
    beat().then(schedule);
    loadStats();
    setInterval(() => { if (state.showEntry || document.getElementById('stats-modal')) loadStats(); }, 30000);
    window.addEventListener('pagehide', () => {
      try { navigator.sendBeacon('/api/live/leave', new Blob([JSON.stringify({ sid: state.sessionEntryKey })], { type: 'application/json' })); } catch { /* ignore */ }
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { beat(); schedule(); } });
  }

  async function loadQa() {
    try {
      const r = await fetch('/api/qa');
      const data = await r.json();
      live.qa = data.items || [];
      live.qaLoaded = true;
      refreshDock();
    } catch { /* ignore */ }
  }
  async function loadStats() {
    try {
      const r = await fetch('/api/live/stats');
      if (!r.ok) return;
      live.stats = await r.json();
      h.onStats?.();
      const sm = document.getElementById('stats-modal');
      if (sm) renderStatsModal();
    } catch { /* ignore */ }
  }

  // ---------------- Ticker (top slider of student additions) ----------------
  function renderTicker() {
    const root = document.getElementById('ticker-root');
    if (!root) return;
    const items = live.activity || [];
    const key = state.lang + '|' + items.map((a) => a.ts + a.kind).join(',');
    if (key === lastTickerKey) return;
    lastTickerKey = key;
    const content = items.length
      ? items.map((a) => { const ago = timeAgo(a.ts); return `<span class="tk-item">${esc(a.icon)} <strong>${esc(a.alias)}</strong> ${FLAGS[a.country] || '🌍'} · ${esc(a.text)}${ago ? ` <em>${esc(ago)}</em>` : ''}</span>`; }).join('')
      : `<span class="tk-item">${esc(L().tickerEmpty)}</span>`;
    const dur = Math.max(28, items.length * 7);
    root.innerHTML = `<div class="ticker" role="marquee" aria-label="${esc(L().tickerLive)}">
      <span class="tk-live">● ${esc(L().tickerLive)}</span>
      <div class="tk-track"><div class="tk-move" style="animation-duration:${dur}s">${content}${content}</div></div>
    </div>`;
  }

  // ---------------- Dock (bottom-left Q&A / chat / online) ----------------
  function personRow(p) {
    const me = p.id === live.you;
    return `<div class="lv-person">${h.avatar(p.avatarId, 34)}
      <div class="lv-pmeta"><strong>${esc(p.alias)}${me ? ` <span class="lv-you">(${esc(L().you)})</span>` : ''}</strong>
      <small>${FLAGS[p.country] || '🌍'} ${esc(p.school || L().countries[p.country] || '')}</small></div>
      <span class="lv-score">${Number(p.score) || 0} ★</span></div>`;
  }
  function chatListHtml() {
    if (!live.messages.length) return `<p class="lv-empty">${esc(L().chatEmpty)}</p>`;
    const coord = h.isCoordinator();
    return live.messages.map((m) => `
      <div class="lv-msg ${m.peer === live.you ? 'mine' : ''}">
        ${h.avatar(m.avatarId, 28)}
        <div class="lv-bubble"><div class="lv-mhead"><strong>${esc(m.alias)}</strong> ${FLAGS[m.country] || '🌍'} <em>${esc(timeAgo(m.ts))}</em>
        ${coord ? `<button class="lv-hide" data-hide-chat="${esc(m.id)}">${esc(L().hide)}</button>` : ''}</div>${esc(m.text)}</div>
      </div>`).join('');
  }
  function qaListHtml() {
    if (!live.qaLoaded) return `<p class="lv-empty">…</p>`;
    if (!live.qa.length) return `<p class="lv-empty">${esc(L().qaEmpty)}</p>`;
    const coord = h.isCoordinator();
    return live.qa.map((q) => {
      const hasAi = q.answers.some((a) => a.ai);
      return `<div class="lv-q">
        <div class="lv-qhead">${h.avatar(q.avatarId, 26)} <strong>${esc(q.alias)}</strong> ${FLAGS[q.country] || '🌍'} <em>${esc(timeAgo(q.ts))}</em>
          ${coord ? `<button class="lv-hide" data-hide-qa="${esc(q.id)}">${esc(L().hide)}</button>` : ''}</div>
        <p class="lv-qtext">❓ ${esc(q.text)}</p>
        ${q.answers.map((a) => `<div class="lv-a ${a.ai ? 'ai' : ''}"><strong>${esc(a.alias)}</strong> ${a.ai ? '' : FLAGS[a.country] || ''}: ${esc(a.text)}
          ${coord ? `<button class="lv-hide" data-hide-ans="${esc(q.id)}_${esc(a.id)}">×</button>` : ''}</div>`).join('')}
        <form class="lv-reply" data-reply="${esc(q.id)}">
          <input maxlength="240" placeholder="${esc(L().answerPh)}" />
          <button class="lv-send" type="submit">${esc(L().reply)}</button>
          ${hasAi ? '' : `<button class="lv-ai" type="button" data-ai="${esc(q.id)}" ${live.aiBusy.has(q.id) ? 'disabled' : ''}>${esc(live.aiBusy.has(q.id) ? L().aiThinking : L().aiBtn)}</button>`}
        </form>
      </div>`;
    }).join('');
  }
  function listHtml() {
    if (live.tab === 'chat') return chatListHtml();
    if (live.tab === 'qa') return qaListHtml();
    const others = live.online.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
    return `${others.map(personRow).join('') || `<p class="lv-empty">…</p>`}
      <button class="lv-statsbtn" id="lv-stats">${esc(L().visitLog)}</button>`;
  }
  function renderDock() {
    const root = document.getElementById('live-dock-root');
    if (!root) return;
    if (state.showEntry || state.vrActive) { root.innerHTML = ''; return; }
    const T = L();
    if (!live.open) {
      root.innerHTML = `<div class="lv-fabs">
        <button class="lv-fab qa" data-open="qa">${esc(T.qa)}</button>
        <button class="lv-fab" data-open="chat">${esc(T.chat)}${live.unread ? ` <span class="lv-badge">${live.unread}</span>` : ''}</button>
        <button class="lv-fab on" data-open="online">🟢 ${live.count || 1}</button>
      </div>`;
      root.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => openDock(b.dataset.open); });
      return;
    }
    const tabs = [['qa', T.qa], ['chat', `${T.chat}${live.unread ? ` (${live.unread})` : ''}`], ['online', `${T.people} ${live.count || 1}`]];
    root.innerHTML = `<section class="lv-panel" role="dialog" aria-label="${esc(T.qa)}">
      <header class="lv-head">
        ${tabs.map(([id, lbl]) => `<button class="lv-tab ${live.tab === id ? 'active' : ''}" data-tab="${id}">${esc(lbl)}</button>`).join('')}
        <button class="lv-x" id="lv-close" aria-label="${esc(T.close)}">×</button>
      </header>
      ${live.tab === 'qa' ? `<form class="lv-form" id="lv-ask"><input id="lv-ask-in" maxlength="240" placeholder="${esc(T.askPh)}" /><button class="lv-send" type="submit">${esc(T.ask)}</button></form>` : ''}
      <div class="lv-list" id="lv-list">${listHtml()}</div>
      ${live.tab === 'chat' ? `<form class="lv-form" id="lv-chat"><input id="lv-chat-in" maxlength="200" placeholder="${esc(T.chatPh)}" autocomplete="off" /><button class="lv-send" type="submit">${esc(T.send)}</button></form>` : ''}
      ${live.tab !== 'online' ? `<p class="lv-safety">${esc(T.safety)}</p>` : ''}
    </section>`;
    root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => openDock(b.dataset.tab); });
    root.querySelector('#lv-close').onclick = () => { live.open = false; renderDock(); };
    root.querySelector('#lv-chat')?.addEventListener('submit', sendChat);
    root.querySelector('#lv-ask')?.addEventListener('submit', askQuestion);
    bindList(root);
    scrollChat();
  }
  function bindList(root) {
    root.querySelector('#lv-stats')?.addEventListener('click', openStatsModal);
    root.querySelectorAll('[data-reply]').forEach((f) => f.addEventListener('submit', sendAnswer));
    root.querySelectorAll('[data-ai]').forEach((b) => b.addEventListener('click', () => askAi(b.dataset.ai)));
    root.querySelectorAll('[data-hide-chat]').forEach((b) => b.addEventListener('click', () => modHide('chat', b.dataset.hideChat)));
    root.querySelectorAll('[data-hide-qa]').forEach((b) => b.addEventListener('click', () => modHide('qa', b.dataset.hideQa)));
    root.querySelectorAll('[data-hide-ans]').forEach((b) => b.addEventListener('click', () => modHide('answer', b.dataset.hideAns)));
    root.querySelectorAll('.lv-list input').forEach((inp) => inp.addEventListener('blur', () => setTimeout(() => { if (qaDirty) refreshDock(); }, 150)));
  }
  function scrollChat() {
    if (live.tab !== 'chat') return;
    const list = document.getElementById('lv-list');
    if (list) list.scrollTop = list.scrollHeight;
  }
  function refreshDock() {
    const root = document.getElementById('live-dock-root');
    if (!root) return;
    if (!live.open) { renderDock(); return; }
    const list = root.querySelector('#lv-list');
    if (!list) { renderDock(); return; }
    if (list.contains(document.activeElement)) { qaDirty = true; return; }
    qaDirty = false;
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    list.innerHTML = listHtml();
    bindList(root);
    root.querySelectorAll('[data-tab]').forEach((b) => {
      if (b.dataset.tab === 'chat') b.textContent = `${L().chat}${live.unread ? ` (${live.unread})` : ''}`;
      if (b.dataset.tab === 'online') b.textContent = `${L().people} ${live.count || 1}`;
    });
    if (live.tab === 'chat' && atBottom) scrollChat();
  }
  function openDock(tab = 'qa') {
    live.open = true;
    live.tab = tab;
    if (tab === 'chat') live.unread = 0;
    if (tab === 'qa' && !live.qaLoaded) loadQa();
    renderDock();
    h.onChange?.();
  }

  async function sendChat(e) {
    e.preventDefault();
    const inp = document.getElementById('lv-chat-in');
    const text = inp.value.trim();
    if (!text) return;
    inp.disabled = true;
    try {
      const { message } = await post('/api/chat', { sid: state.sessionEntryKey, text, ...meAuthor() });
      if (!live.messages.some((m) => m.id === message.id)) live.messages.push(message);
      inp.value = '';
      refreshDock();
      scrollChat();
    } catch (err) {
      h.toast(errMsg(err));
    } finally {
      inp.disabled = false;
      inp.focus();
    }
  }
  async function askQuestion(e) {
    e.preventDefault();
    const inp = document.getElementById('lv-ask-in');
    const text = inp.value.trim();
    if (text.length < 5) { h.toast(errMsg({ message: 'too_short' })); return; }
    try {
      const { item } = await post('/api/qa', { text, ...meAuthor() });
      live.qa.unshift(item);
      inp.value = '';
      inp.blur();
      refreshDock();
      askAi(item.id);
    } catch (err) {
      h.toast(errMsg(err));
    }
  }
  async function sendAnswer(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const inp = form.querySelector('input');
    const text = inp.value.trim();
    if (text.length < 2) return;
    try {
      const { answer } = await post(`/api/qa/${encodeURIComponent(form.dataset.reply)}/answer`, { text, ...meAuthor() });
      const q = live.qa.find((x) => x.id === form.dataset.reply);
      if (q && !q.answers.some((a) => a.id === answer.id)) q.answers.push(answer);
      inp.value = '';
      inp.blur();
      refreshDock();
    } catch (err) {
      h.toast(errMsg(err));
    }
  }
  async function askAi(id) {
    if (live.aiBusy.has(id)) return;
    live.aiBusy.add(id);
    refreshDock();
    try {
      const { answer } = await post(`/api/qa/${encodeURIComponent(id)}/ai`, { lang: state.lang });
      const q = live.qa.find((x) => x.id === id);
      if (q && !q.answers.some((a) => a.id === answer.id)) q.answers.push(answer);
    } catch (err) {
      if (err?.message !== 'already_answered') h.toast(errMsg(err));
    } finally {
      live.aiBusy.delete(id);
      refreshDock();
    }
  }
  async function modHide(kind, id) {
    try {
      const token = await h.idToken();
      const r = await fetch(`/api/admin/live/${kind}/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) throw new Error('mod_failed');
      if (kind === 'chat') live.messages = live.messages.filter((m) => m.id !== id);
      else if (kind === 'qa') live.qa = live.qa.filter((q) => q.id !== id);
      else {
        const [qid, aid] = id.split('_');
        const q = live.qa.find((x) => x.id === qid);
        if (q) q.answers = q.answers.filter((a) => a.id !== aid);
      }
      refreshDock();
    } catch (err) {
      h.toast(errMsg(err));
    }
  }

  // ---------------- Map + ranking + stats ----------------
  function mapSvg({ compact = false } = {}) {
    const T = L();
    const st = live.stats || {};
    const byOnline = { TR: [], RO: [], UA: [], INT: [] };
    live.online.forEach((p) => (byOnline[p.country] || byOnline.INT).push(p));
    const partner = { TR: '#c99a45', RO: '#3f9d7a', UA: '#3d7fc4' };
    const paths = Object.entries(MAP_PATHS).map(([iso, d]) => `<path d="${d}" class="mp-c ${partner[iso] ? 'mp-p' : ''}" ${partner[iso] ? `style="fill:${partner[iso]}"` : ''}/>`).join('');
    const pins = Object.entries(MAP_PINS).map(([c, [x, y]]) => {
      const on = byOnline[c] || [];
      const visitors = st.byCountry?.[c] || 0;
      const top = on.slice().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, compact ? 2 : 3);
      const icons = top.map((p, i) => h.avatar(p.avatarId, 30).replace('<svg ', `<svg x="${x - 46 + i * 31}" y="${y + 18}" `)).join('');
      const best = top[0] ? `${top[0].score || 0}★` : '';
      return `<g class="mp-pin ${on.length ? 'live' : ''}">
        ${on.length ? `<circle cx="${x}" cy="${y}" r="20" class="mp-pulse"/>` : ''}
        <circle cx="${x}" cy="${y}" r="13" class="mp-dot"/>
        <text x="${x}" y="${y + 5}" text-anchor="middle" class="mp-n">${on.length}</text>
        <text x="${x}" y="${y - 20}" text-anchor="middle" class="mp-l">${FLAGS[c]} ${esc(T.countries[c])}</text>
        <text x="${x}" y="${y - 6 - 30}" text-anchor="middle" class="mp-s">👥 ${visitors} ${best ? '· ' + best : ''}</text>
        ${icons}
      </g>`;
    }).join('');
    return `<svg class="live-map" viewBox="0 0 ${MAP_W} ${MAP_H}" role="img" aria-label="${esc(T.mapTitle)}">
      <rect width="${MAP_W}" height="${MAP_H}" class="mp-sea"/>${paths}${pins}</svg>`;
  }
  function rankingHtml(portalData, n = 5) {
    const T = L();
    const schools = (portalData?.schoolTotals || []).slice(0, n);
    const rows = (portalData?.leaderboard || []).slice(0, n);
    const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}.`;
    return `<div class="rk-mini">
      <div><h4>🏫 ${esc(T.rankSchools)}</h4>${schools.map((s, i) => `<div class="rk-r"><span>${medal(i)}</span><span class="rk-name">${FLAGS[s.country] || ''} ${esc(s.school)}</span><b>${s.totalScore}★</b></div>`).join('') || '<p class="lv-empty">—</p>'}</div>
      <div><h4>🧭 ${esc(T.rankExplorers)}</h4>${rows.map((r, i) => `<div class="rk-r"><span>${medal(i)}</span>${h.avatar(r.avatarId, 22)}<span class="rk-name">${esc(r.alias)} <small>${FLAGS[r.country] || ''} ${esc(r.school)}</small></span><b>${r.score}★</b></div>`).join('') || '<p class="lv-empty">—</p>'}</div>
    </div>`;
  }
  function openStatsModal() {
    if (document.getElementById('stats-modal')) return;
    const root = document.getElementById('stats-modal-root');
    if (!root) return;
    root.innerHTML = '<div class="demo-modal-backdrop" id="stats-modal"></div>';
    loadStats();
    renderStatsModal();
  }
  function renderStatsModal() {
    const wrap = document.getElementById('stats-modal');
    if (!wrap) return;
    const T = L();
    const st = live.stats || {};
    const days = st.days || [];
    const max = Math.max(1, ...days.map((d) => d.n));
    wrap.innerHTML = `<div class="drawer demo-modal stats-modal" role="dialog" aria-modal="true">
      <div class="drawer-head"><div><h2>${esc(T.visitLogTitle)}</h2><p>${esc(T.onlineNow(live.count || st.online || 1))}</p></div>
      <button class="close-btn" id="stats-close" aria-label="${esc(T.close)}">×</button></div>
      <div class="st-kpis">
        <div><b>${st.total || 0}</b><span>${esc(T.totalVisits)}</span></div>
        <div><b>${st.today || 0}</b><span>${esc(T.today)}</span></div>
        <div><b>${st.explorers || 0}</b><span>${esc(T.explorers)}</span></div>
        <div><b>🟢 ${live.count || st.online || 0}</b><span>${esc(T.online)}</span></div>
      </div>
      <div class="st-grid">
        <div><h4>${esc(T.mapTitle)}</h4>${mapSvg()}</div>
        <div><h4>${esc(T.last14)}</h4>
          <div class="st-bars">${days.map((d) => `<div class="st-bar" title="${esc(d.day)}: ${d.n}"><span style="height:${Math.round((d.n / max) * 100)}%"></span><small>${esc(d.day.slice(5))}</small></div>`).join('') || '<p class="lv-empty">—</p>'}</div>
        </div>
      </div>
      <table class="st-table"><thead><tr><th></th><th>${esc(T.explorers)}</th><th>🏫</th><th>★</th><th>${esc(T.visits)}</th><th>${esc(T.firstSeen)}</th><th>${esc(T.lastSeen)}</th></tr></thead>
      <tbody>${(st.recent || []).map((v) => {
        const isOn = live.online.some((p) => p.alias === v.alias && p.country === v.country && Date.now() - v.lastSeen < 180000);
        return `<tr><td>${h.avatar(v.avatarId, 26)}</td><td><strong>${esc(v.alias)}</strong> ${FLAGS[v.country] || '🌍'} ${isOn ? '<span class="st-on">● online</span>' : ''}${v.guest ? ` <small>(${esc(T.guest)})</small>` : ''}</td>
          <td><small>${esc(v.school || '—')}</small></td><td>${v.score}</td><td>${v.visits}</td><td><small>${esc(fmtDate(v.firstSeen))}</small></td><td><small>${esc(timeAgo(v.lastSeen))}</small></td></tr>`;
      }).join('')}</tbody></table>
    </div>`;
    wrap.querySelector('#stats-close').onclick = () => { document.getElementById('stats-modal-root').innerHTML = ''; };
    wrap.onclick = (e) => { if (e.target === wrap) document.getElementById('stats-modal-root').innerHTML = ''; };
  }

  return {
    start, beat, renderDock, renderTicker, openDock, openStatsModal, mapSvg, rankingHtml,
    get count() { return live.count; },
    get online() { return live.online; },
    get you() { return live.you; },
    get unread() { return live.unread; },
    get stats() { return live.stats; },
    refreshLang() { lastTickerKey = ''; renderTicker(); renderDock(); }
  };
}
