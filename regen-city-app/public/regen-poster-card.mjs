// STEMCYCLE G2B REGEN — PEACEVERSE-style Step Screenshot Capture,
// Dated Progress / Experience Poster Maker (1240×1754 JPG) & Dated Score Card Generator (1600×1080 PNG)

import { getAvatar, getCountry, getRole, pick } from './regen-journey.mjs';

const monthKey = () => new Date().toISOString().slice(0, 7);
const shotsKey = () => `stemcycle-regen-shots-${monthKey()}`;

export function formatDateTimeStamp(ts = Date.now(), lang = 'en') {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  const datePart = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const timePart = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${datePart} · ${timePart}`;
}

export function loadCapturedShots() {
  try {
    const arr = JSON.parse(localStorage.getItem(shotsKey()) || '[]');
    return Array.isArray(arr) ? arr.slice(-9) : [];
  } catch {
    return [];
  }
}

export function saveCapturedShots(shots) {
  try {
    localStorage.setItem(shotsKey(), JSON.stringify(shots.slice(-9)));
  } catch {
    // Storage full
  }
}

export function clearCapturedShots() {
  saveCapturedShots([]);
}

export function captureStepFromViewer(viewer, label, zoneIndex = -1) {
  const url = viewer?.captureFrame?.(560);
  if (!url) return { ok: false, shots: loadCapturedShots() };
  const shots = loadCapturedShots();
  const zIdx = Number.isInteger(zoneIndex) && zoneIndex >= 0 && zoneIndex <= 6 ? zoneIndex : -1;
  const entry = { url, label: String(label || 'REGEN').slice(0, 48), ts: Date.now(), zoneIndex: zIdx };
  // Replace previous shot of same specific zone so 01–07 evidence stays clean (keep general shots appended)
  if (zIdx >= 0) {
    const prevIdx = shots.findIndex((s) => s.zoneIndex === zIdx);
    if (prevIdx >= 0) shots.splice(prevIdx, 1, entry);
    else shots.push(entry);
  } else {
    shots.push(entry);
  }
  while (shots.length > 9) shots.shift();
  saveCapturedShots(shots);
  return { ok: true, shots };
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAvatar(ctx, avatarId, cx, cy, r) {
  const av = getAvatar(avatarId);
  ctx.save();
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, av.bg[0]);
  grad.addColorStop(1, av.bg[1]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.strokeStyle = av.ring;
  ctx.stroke();
  ctx.font = `${Math.round(r * 1.05)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(av.emoji, cx, cy + r * 0.06);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let lines = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      y += lineH;
      line = w;
      if (++lines >= maxLines) return y;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineH;
  }
  return y;
}

export async function buildProgressPoster({
  shots,
  explorer,
  explorerCode,
  score,
  bonusScore = 0,
  waterL = 0,
  carbonKg = 0,
  rank,
  lang = 'en',
  monthLabel,
  missionTag,
  createdAt = Date.now()
}) {
  const W = 1240;
  const H = 1754;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  const dateStamp = formatDateTimeStamp(createdAt, lang);
  const totalPts = (Number(score) || 0) + (Number(bonusScore) || 0);

  // Fresh green-to-blue gradient canvas
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#eef7f1');
  g.addColorStop(0.55, '#e8f4f8');
  g.addColorStop(1, '#dceee8');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  x.strokeStyle = '#154f47';
  x.lineWidth = 12;
  x.strokeRect(24, 24, W - 48, H - 48);
  x.strokeStyle = '#d9b86c';
  x.lineWidth = 4;
  x.strokeRect(42, 42, W - 84, H - 84);

  const logo = await loadImg('./assets/regen-selected-logo.png');
  if (logo) {
    x.save();
    x.beginPath();
    x.arc(150, 148, 82, 0, Math.PI * 2);
    x.closePath();
    x.fillStyle = '#0b2824';
    x.fill();
    x.clip();
    const s = Math.min(138 / logo.width, 138 / logo.height);
    const dw = logo.width * s;
    const dh = logo.height * s;
    x.drawImage(logo, 150 - dw / 2, 148 - dh / 2, dw, dh);
    x.restore();
    x.strokeStyle = '#d9b86c';
    x.lineWidth = 5;
    x.beginPath();
    x.arc(150, 148, 82, 0, Math.PI * 2);
    x.stroke();
  }

  x.fillStyle = '#0c2623';
  x.textAlign = 'left';
  x.font = '800 54px system-ui, sans-serif';
  x.fillText('STEMCYCLE G2B REGEN', 260, 118);
  x.fillStyle = '#1b6588';
  x.font = 'italic 28px Georgia, serif';
  const subTitle = {
    tr: 'Deneyim Posteri · Ocak Ayı Padlet Paylaşımı',
    en: 'Experience Poster · January Padlet Evidence',
    ro: 'Poster de Experiență · Padlet Ianuarie',
    uk: 'Постер досвіду · Січневий Padlet'
  }[lang] || (missionTag || 'Experience Poster · January Padlet Evidence');
  x.fillText(subTitle, 262, 162);

  // Prominent dated pill
  x.fillStyle = '#134e42';
  roundRect(x, 262, 184, 340, 44, 22);
  x.fill();
  x.strokeStyle = '#d9b86c';
  x.lineWidth = 2;
  x.stroke();
  x.fillStyle = '#ffe59c';
  x.font = '700 21px ui-monospace, monospace';
  x.fillText(`📅 ${dateStamp}`, 286, 213);

  x.fillStyle = '#8b5a0c';
  x.font = '700 22px system-ui, sans-serif';
  x.fillText(`${monthLabel || monthKey()} · ${rank || 'REGEN Explorer'}`, 622, 213);

  // Explorer banner strip
  x.fillStyle = '#0c2623';
  roundRect(x, 66, 258, W - 132, 84, 18);
  x.fill();
  drawAvatar(x, explorer?.avatarId, 110, 300, 26);
  const cn = getCountry(explorer?.country);
  const role = getRole(explorer?.role);
  const handle = explorer?.username ? `@${explorer.username}` : '';
  const nameDisp = explorer?.firstNameInitial || explorer?.nickname || 'Guest';
  const primaryLine = `${cn.flag} ${handle ? `${handle} (${nameDisp})` : nameDisp} · ${pick(role.label, lang)}`;
  x.fillStyle = '#f6f4ea';
  x.font = '700 22px system-ui, sans-serif';
  x.fillText(primaryLine.slice(0, 56), 152, 293);
  x.fillStyle = '#cfe4da';
  x.font = '500 17px system-ui, sans-serif';
  x.fillText(`${String(explorer?.school || '').slice(0, 48)} · 💧 ${waterL} L · 🌱 ${Number(carbonKg || 0).toFixed(2)} kg CO₂e`, 152, 322);
  x.textAlign = 'right';
  x.fillStyle = '#e5c67e';
  x.font = '800 25px ui-monospace, monospace';
  x.fillText(`${explorerCode ? explorerCode + ' · ' : ''}${totalPts} ✦`, W - 92, 299);
  if (bonusScore > 0) {
    x.fillStyle = '#75f2ba';
    x.font = '700 16px system-ui, sans-serif';
    x.fillText(`(${score}/280 + ${bonusScore} 2× Bonus)`, W - 92, 325);
  }
  x.textAlign = 'left';

  // 3×3 framed step snapshots grid with date stamps
  const cols = 3;
  const gap = 26;
  const top = 374;
  const cw = (W - 132 - gap * (cols - 1)) / cols;
  const ch = cw * 0.68;

  for (let i = 0; i < 9; i++) {
    const cx = 66 + (i % cols) * (cw + gap);
    const cy = top + Math.floor(i / cols) * (ch + 90);
    x.fillStyle = '#ffffff';
    roundRect(x, cx - 6, cy - 6, cw + 12, ch + 72, 14);
    x.fill();
    x.strokeStyle = '#b4c9be';
    x.lineWidth = 2;
    x.stroke();

    const s = shots[i];
    if (s) {
      const img = await loadImg(s.url);
      if (img) {
        const r = Math.max(cw / img.width, ch / img.height);
        const iw = img.width * r;
        const ih = img.height * r;
        x.save();
        roundRect(x, cx, cy, cw, ch, 10);
        x.clip();
        x.drawImage(img, cx + (cw - iw) / 2, cy + (ch - ih) / 2, iw, ih);
        x.restore();
      }
      x.fillStyle = '#0c2623';
      x.font = '700 20px system-ui, sans-serif';
      x.fillText(`${i + 1}. ${String(s.label).slice(0, 25)}`, cx + 6, cy + ch + 32);
      x.fillStyle = '#2d6356';
      x.font = '600 16px ui-monospace, monospace';
      x.fillText(`📅 ${formatDateTimeStamp(s.ts, lang)}`, cx + 6, cy + ch + 56);
    } else {
      x.fillStyle = '#e7f0ec';
      roundRect(x, cx, cy, cw, ch, 10);
      x.fill();
      x.fillStyle = '#89a89d';
      x.font = '600 56px system-ui, sans-serif';
      x.textAlign = 'center';
      x.fillText('💧', cx + cw / 2, cy + ch / 2 + 20);
      x.textAlign = 'left';
      x.fillStyle = '#7e978e';
      x.font = '600 19px system-ui, sans-serif';
      x.fillText(`${i + 1}. —`, cx + 6, cy + ch + 36);
    }
  }

  x.textAlign = 'center';
  x.fillStyle = '#154f47';
  x.font = 'italic 28px Georgia, serif';
  x.fillText('Every Drop Counts · Every Action Regenerates · Share on January Padlet', W / 2, H - 118);
  x.fillStyle = '#0c2623';
  x.font = '700 22px system-ui, sans-serif';
  x.fillText(`STEMCYCLE G2B REGEN · Türkiye · Romania · Ukraine · ${dateStamp} · stemcycle-regen-city.cloud.run`, W / 2, H - 72);

  return c.toDataURL('image/jpeg', 0.92);
}

export async function buildScoreCard({
  explorer,
  explorerCode,
  progress,
  topics,
  completedSet,
  shots = [],
  shotsCount,
  bonusScore = 0,
  rentedPlotLabel = '',
  waterL = 0,
  carbonKg = 0,
  lang = 'en',
  missionTag,
  createdAt = Date.now()
}) {
  const W = 1600;
  const H = 1080;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const dateStamp = formatDateTimeStamp(createdAt, lang);
  const totalWithBonus = (Number(progress?.score) || 0) + (Number(bonusScore) || 0);
  const frameCount = shotsCount ?? shots.length;

  // Deep eco-teal gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07201e');
  bg.addColorStop(0.55, '#0e3c3c');
  bg.addColorStop(1, '#0c2d44');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const previewImg = await loadImg('./assets/regen-preview.webp');
  if (previewImg) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    const scale = Math.max(W / previewImg.width, H / previewImg.height);
    ctx.drawImage(
      previewImg,
      (W - previewImg.width * scale) / 2,
      (H - previewImg.height * scale) / 2,
      previewImg.width * scale,
      previewImg.height * scale
    );
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(229, 198, 126, 0.78)';
  ctx.lineWidth = 4;
  roundRect(ctx, 32, 32, W - 64, H - 64, 28);
  ctx.stroke();

  const logo = await loadImg('./assets/regen-selected-logo.png');
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(132, 120, 56, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#0b2824';
    ctx.fill();
    ctx.clip();
    const s = Math.min(94 / logo.width, 94 / logo.height);
    const dw = logo.width * s;
    const dh = logo.height * s;
    ctx.drawImage(logo, 132 - dw / 2, 120 - dh / 2, dw, dh);
    ctx.restore();
  }

  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`STEMCYCLE G2B REGEN · ${(missionTag || 'JANUARY PADLET · DATED EVIDENCE CARD').toUpperCase()}`, 212, 98);
  ctx.fillStyle = '#f8f5ea';
  ctx.font = '700 44px Georgia, serif';
  const cardTitle = {
    tr: 'Su ve Döngüsel Şehir Puan Kartı',
    en: 'Eco-Cycle Score & Evidence Card',
    ro: 'Fișa de Punctaj și Dovezi REGEN',
    uk: 'Картка балів та доказів REGEN'
  }[lang] || 'Eco-Cycle Score & Evidence Card';
  ctx.fillText(cardTitle, 212, 150);

  // Dated stamp pill top-right
  ctx.fillStyle = 'rgba(13, 56, 48, 0.94)';
  roundRect(ctx, W - 384, 84, 314, 52, 26);
  ctx.fill();
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText(`📅 ${dateStamp}`, W - 227, 118);
  ctx.textAlign = 'left';

  // Left Explorer Panel
  ctx.fillStyle = 'rgba(9, 34, 33, 0.9)';
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, 68, 200, 622, 610, 22);
  ctx.fill();
  ctx.stroke();

  drawAvatar(ctx, explorer?.avatarId, 174, 304, 62);
  const cn = getCountry(explorer?.country);
  const role = getRole(explorer?.role);
  const handle = explorer?.username ? `@${explorer.username}` : '';
  const nameDisp = explorer?.firstNameInitial || explorer?.nickname || 'Guest';

  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(String(progress?.rank || 'REGEN Explorer').toUpperCase(), 260, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px system-ui, sans-serif';
  wrapText(ctx, `${cn.flag} ${handle ? `${handle} (${nameDisp})` : nameDisp}`, 260, 306, 400, 35, 2);
  ctx.fillStyle = '#b9dcd0';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(`${role.icon} ${pick(role.label, lang)}`, 260, 366);
  if (explorer?.school) {
    ctx.fillStyle = '#d3ece4';
    ctx.font = '500 15px system-ui, sans-serif';
    wrapText(ctx, `🏫 ${explorer.school}`, 98, 400, 560, 20, 1);
  }
  if (rentedPlotLabel) {
    ctx.fillStyle = '#75f2ba';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`🏷️ ${String(rentedPlotLabel).slice(0, 54)}`, 98, 428);
  }

  if (explorerCode) {
    ctx.fillStyle = '#174e47';
    roundRect(ctx, 98, 444, 290, 42, 10);
    ctx.fill();
    ctx.strokeStyle = '#75e8cf';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e6fff7';
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillText(explorerCode, 118, 472);
  }

  const statLabels = {
    tr: ['TOPLAM PUAN (2× DAHİL)', 'GÖREV / 2× BONUS', 'TAMAMLANAN / KARE', 'DÖNÜŞEN SU & CO₂e'],
    en: ['TOTAL SCORE (INCL. 2×)', 'MISSIONS / 2× BONUS', 'ZONES / FRAMES', 'WATER & CO₂e IMPACT'],
    ro: ['TOTAL (CU 2×)', 'MISIUNI / BONUS 2×', 'ZONE / CADRE', 'IMPACT APĂ & CO₂e'],
    uk: ['РАЗОМ (З 2×)', 'ЗАВДАННЯ / 2× БОНУС', 'ЗОНИ / КАДРИ', 'ВОДА І CO₂e']
  }[lang] || ['TOTAL SCORE', 'MISSIONS / 2× BONUS', 'ZONES / FRAMES', 'WATER & CO₂e'];

  const stats = [
    { label: statLabels[0], val: `${totalWithBonus} ✦`, color: '#ffd977' },
    { label: statLabels[1], val: `${progress.score} · +${bonusScore} 2×`, color: '#75f2ba' },
    { label: statLabels[2], val: `${progress.completedZones}/7 · ${frameCount}/9 📸`, color: '#74d0ff' },
    { label: statLabels[3], val: `${waterL} L · ${Number(carbonKg || 0).toFixed(1)}kg`, color: '#ffcf91' }
  ];

  stats.forEach((st, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = 98 + col * 288;
    const sy = 514 + row * 136;
    ctx.fillStyle = 'rgba(20, 68, 66, 0.8)';
    roundRect(ctx, sx, sy, 272, 116, 16);
    ctx.fill();
    ctx.fillStyle = '#b9d6cf';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(st.label, sx + 18, sy + 34);
    ctx.fillStyle = st.color;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(st.val, sx + 18, sy + 82);
  });

  // Right 7-District Checklist Panel
  ctx.fillStyle = 'rgba(9, 34, 33, 0.9)';
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.45)';
  roundRect(ctx, 720, 200, 812, 610, 22);
  ctx.fill();
  ctx.stroke();

  const heading = {
    tr: '7 Öğrenme Bölgesi İlerlemesi',
    en: '7 Learning Districts Checklist',
    ro: 'Lista celor 7 Cartiere de Învățare',
    uk: 'Список 7 навчальних районів'
  }[lang] || '7 Learning Districts Checklist';
  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(heading, 756, 252);

  (topics || []).slice(0, 7).forEach((t, i) => {
    const done = completedSet?.has(i);
    const ry = 282 + i * 71;
    ctx.fillStyle = done ? 'rgba(42, 143, 99, 0.28)' : 'rgba(255, 255, 255, 0.06)';
    roundRect(ctx, 754, ry, 744, 58, 13);
    ctx.fill();
    ctx.strokeStyle = done ? '#6ee7a8' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = done ? '#4fd18e' : '#e5c67e';
    ctx.beginPath();
    ctx.arc(790, ry + 29, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c2623';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : String(i + 1).padStart(2, '0'), 790, ry + 30);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(String(t.title || '').slice(0, 44), 824, ry + 31);

    const hasShot = shots.some((s) => s.zoneIndex === i);
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? '#8ef5bd' : '#a8c3bd';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`${hasShot ? '📸 · ' : ''}${done ? '✓ +30–40' : '○'}`, 1476, ry + 31);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  });

  // Bottom Strip: Captured Zone Screenshots embedded directly on Score Card!
  ctx.fillStyle = 'rgba(9, 34, 33, 0.9)';
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.45)';
  roundRect(ctx, 68, 834, W - 136, 174, 20);
  ctx.fill();
  ctx.stroke();

  const stripHeading = {
    tr: `📸 Yakalanan Ekran Görüntüleri (${Math.min(7, shots.length)}/7) — Ocak Ayı Padlet Kanıtları`,
    en: `📸 Captured District Screenshots (${Math.min(7, shots.length)}/7) — January Padlet Evidence`,
    ro: `📸 Capturi Zone (${Math.min(7, shots.length)}/7) — Dovezi Padlet Ianuarie`,
    uk: `📸 Скріншоти зон (${Math.min(7, shots.length)}/7) — Докази для січневого Padlet`
  }[lang] || `📸 Screenshots (${shots.length})`;
  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(stripHeading, 96, 868);

  const thumbW = 190;
  const thumbH = 104;
  const thumbGap = 14;
  for (let i = 0; i < 7; i++) {
    const tx = 96 + i * (thumbW + thumbGap);
    const ty = 884;
    const shot = shots[i];
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, tx, ty, thumbW, thumbH, 10);
    ctx.fill();
    if (shot) {
      const img = await loadImg(shot.url);
      if (img) {
        const r = Math.max(thumbW / img.width, thumbH / img.height);
        const iw = img.width * r;
        const ih = img.height * r;
        ctx.save();
        roundRect(ctx, tx, ty, thumbW, thumbH, 10);
        ctx.clip();
        ctx.drawImage(img, tx + (thumbW - iw) / 2, ty + (thumbH - ih) / 2, iw, ih);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(8,28,24,0.84)';
      ctx.fillRect(tx, ty + thumbH - 22, thumbW, 22);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText(`${String(i + 1).padStart(2, '0')} · ${String(shot.label).slice(0, 18)}`, tx + 6, ty + thumbH - 7);
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(185,220,208,0.5)';
      ctx.textAlign = 'center';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(`${String(i + 1).padStart(2, '0')} · —`, tx + thumbW / 2, ty + thumbH / 2 + 5);
      ctx.textAlign = 'left';
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b9dcd0';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(
    `STEMCYCLE G2B REGEN · stemcycle-regen-city.cloud.run · ${dateStamp}`,
    W / 2,
    H - 42
  );

  return c.toDataURL('image/png');
}
