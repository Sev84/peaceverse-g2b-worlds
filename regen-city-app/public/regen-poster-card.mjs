// STEMCYCLE G2B REGEN — PEACEVERSE-style Step Screenshot Capture,
// Progress Poster Maker (1240×1754 JPG) & Score/Activity Card Generator (1600×1000 PNG)

import { getAvatar, getCountry, getRole, pick } from './regen-journey.mjs';

const monthKey = () => new Date().toISOString().slice(0, 7);
const shotsKey = () => `stemcycle-regen-shots-${monthKey()}`;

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

export function captureStepFromViewer(viewer, label) {
  const url = viewer?.captureFrame?.(560);
  if (!url) return { ok: false, shots: loadCapturedShots() };
  const shots = loadCapturedShots();
  shots.push({ url, label: String(label || 'REGEN').slice(0, 48), ts: Date.now() });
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

export async function buildProgressPoster({ shots, explorer, explorerCode, score, rank, lang, monthLabel, missionTag }) {
  const W = 1240;
  const H = 1754;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');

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
    x.arc(154, 152, 86, 0, Math.PI * 2);
    x.closePath();
    x.fillStyle = '#0b2824';
    x.fill();
    x.clip();
    const s = Math.min(144 / logo.width, 144 / logo.height);
    const dw = logo.width * s;
    const dh = logo.height * s;
    x.drawImage(logo, 154 - dw / 2, 152 - dh / 2, dw, dh);
    x.restore();
    x.strokeStyle = '#d9b86c';
    x.lineWidth = 5;
    x.beginPath();
    x.arc(154, 152, 86, 0, Math.PI * 2);
    x.stroke();
  }

  x.fillStyle = '#0c2623';
  x.textAlign = 'left';
  x.font = '800 58px system-ui, sans-serif';
  x.fillText('STEMCYCLE G2B REGEN', 268, 128);
  x.fillStyle = '#1b6588';
  x.font = 'italic 30px Georgia, serif';
  x.fillText(missionTag || 'January 2027 · First Mission Evidence · 3D Synthesis Cities', 270, 176);
  x.fillStyle = '#8b5a0c';
  x.font = '700 26px system-ui, sans-serif';
  x.fillText(`${monthLabel || monthKey()} · ${rank || 'REGEN Explorer'}`, 270, 222);

  // Explorer banner strip
  x.fillStyle = '#0c2623';
  roundRect(x, 66, 266, W - 132, 74, 18);
  x.fill();
  drawAvatar(x, explorer?.avatarId, 110, 303, 26);
  const cn = getCountry(explorer?.country);
  const role = getRole(explorer?.role);
  const handle = explorer?.username ? `@${explorer.username}` : '';
  const nameDisp = explorer?.firstNameInitial || explorer?.nickname || 'Guest';
  const primaryLine = `${cn.flag} ${handle ? `${handle} (${nameDisp})` : nameDisp} · ${pick(role.label, lang)}`;
  x.fillStyle = '#f6f4ea';
  x.font = '700 22px system-ui, sans-serif';
  x.fillText(primaryLine.slice(0, 56), 152, 299);
  x.fillStyle = '#cfe4da';
  x.font = '500 17px system-ui, sans-serif';
  x.fillText(String(explorer?.school || '').slice(0, 62), 152, 325);
  x.textAlign = 'right';
  x.fillStyle = '#e5c67e';
  x.font = '700 24px ui-monospace, monospace';
  x.fillText(`${explorerCode ? explorerCode + ' · ' : ''}${score || 0}/280 ✦`, W - 92, 311);
  x.textAlign = 'left';

  // 3×3 framed step snapshots grid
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
      x.font = '700 21px system-ui, sans-serif';
      x.fillText(`${i + 1}. ${String(s.label).slice(0, 26)}`, cx + 6, cy + ch + 34);
      x.fillStyle = '#4e6c63';
      x.font = '500 17px system-ui, sans-serif';
      x.fillText(new Date(s.ts).toLocaleDateString(lang === 'uk' ? 'uk-UA' : lang), cx + 6, cy + ch + 56);
    } else {
      x.fillStyle = '#e7f0ec';
      roundRect(x, cx, cy, cw, ch, 10);
      x.fill();
      x.fillStyle = '#89a89d';
      x.font = '600 58px system-ui, sans-serif';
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
  x.font = 'italic 30px Georgia, serif';
  x.fillText('Every Drop Counts · Every Action Regenerates', W / 2, H - 118);
  x.fillStyle = '#0c2623';
  x.font = '700 23px system-ui, sans-serif';
  x.fillText('STEMCYCLE G2B REGEN · Türkiye · Romania · Ukraine · stemcycle-regen-city.cloud.run', W / 2, H - 72);

  return c.toDataURL('image/jpeg', 0.92);
}

export async function buildScoreCard({ explorer, explorerCode, progress, topics, completedSet, shotsCount, lang, missionTag }) {
  const W = 1600;
  const H = 1000;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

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
    ctx.globalAlpha = 0.16;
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
  roundRect(ctx, 36, 36, W - 72, H - 72, 28);
  ctx.stroke();

  const logo = await loadImg('./assets/regen-selected-logo.png');
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(136, 134, 62, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#0b2824';
    ctx.fill();
    ctx.clip();
    const s = Math.min(104 / logo.width, 104 / logo.height);
    const dw = logo.width * s;
    const dh = logo.height * s;
    ctx.drawImage(logo, 136 - dw / 2, 134 - dh / 2, dw, dh);
    ctx.restore();
  }

  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`STEMCYCLE G2B REGEN · ${(missionTag || 'JANUARY 2027 · FIRST MISSION EVIDENCE').toUpperCase()}`, 226, 112);
  ctx.fillStyle = '#f8f5ea';
  ctx.font = '700 50px Georgia, serif';
  const cardTitle = {
    tr: 'Su ve Döngüsel Şehir Puan Kartı',
    en: 'Eco-Cycle Score & Activity Card',
    ro: 'Fișa de Punctaj și Activitate REGEN',
    uk: 'Картка балів та активності REGEN'
  }[lang] || 'Eco-Cycle Score & Activity Card';
  ctx.fillText(cardTitle, 226, 168);

  // Left Explorer Panel
  ctx.fillStyle = 'rgba(9, 34, 33, 0.88)';
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, 74, 234, 622, 632, 24);
  ctx.fill();
  ctx.stroke();

  drawAvatar(ctx, explorer?.avatarId, 186, 346, 72);
  const cn = getCountry(explorer?.country);
  const role = getRole(explorer?.role);

  const handle = explorer?.username ? `@${explorer.username}` : '';
  const nameDisp = explorer?.firstNameInitial || explorer?.nickname || 'Guest';
  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(String(progress?.rank || 'REGEN Explorer').toUpperCase(), 284, 304);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px system-ui, sans-serif';
  wrapText(ctx, `${cn.flag} ${handle ? `${handle} (${nameDisp})` : nameDisp}`, 284, 344, 384, 38, 2);
  ctx.fillStyle = '#b9dcd0';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`${role.icon} ${pick(role.label, lang)}`, 284, 408);
  if (explorer?.school) {
    ctx.fillStyle = '#d3ece4';
    ctx.font = '500 16px system-ui, sans-serif';
    wrapText(ctx, `🏫 ${explorer.school}`, 108, 444, 560, 21, 1);
  }

  if (explorerCode) {
    ctx.fillStyle = '#174e47';
    roundRect(ctx, 108, 456, 310, 48, 12);
    ctx.fill();
    ctx.strokeStyle = '#75e8cf';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e6fff7';
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText(explorerCode, 128, 488);
  }

  const statLabels = {
    tr: ['TOPLAM PUAN', 'TAMAMLANAN BÖLGE', 'OKUMA / ETKİNLİK', 'YAKALANAN KARE'],
    en: ['TOTAL POINTS', 'ZONES COMPLETED', 'READ / ACTIVITIES', 'CAPTURED FRAMES'],
    ro: ['PUNCTE TOTALE', 'ZONE FINALIZATE', 'LECTURI / ACTIVITĂȚI', 'CADRE CAPTURATE'],
    uk: ['ВСЬОГО БАЛІВ', 'ЗАВЕРШЕНІ ЗОНИ', 'ЧИТАННЯ / ЗАВДАННЯ', 'ЗБЕРЕЖЕНІ КАДРИ']
  }[lang] || ['TOTAL POINTS', 'ZONES COMPLETED', 'READ / ACTIVITIES', 'CAPTURED FRAMES'];

  const stats = [
    { label: statLabels[0], val: `${progress.score}/280 ✦`, color: '#ffd977' },
    { label: statLabels[1], val: `${progress.completedZones}/7`, color: '#7de8ac' },
    { label: statLabels[2], val: `${progress.readCount}/7 · ${progress.solvedCount}/7`, color: '#74d0ff' },
    { label: statLabels[3], val: `${shotsCount || 0}/9 📸`, color: '#ffcf91' }
  ];

  stats.forEach((st, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = 108 + col * 282;
    const sy = 540 + row * 140;
    ctx.fillStyle = 'rgba(20, 68, 66, 0.78)';
    roundRect(ctx, sx, sy, 266, 118, 18);
    ctx.fill();
    ctx.fillStyle = '#b9d6cf';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(st.label, sx + 22, sy + 36);
    ctx.fillStyle = st.color;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(st.val, sx + 22, sy + 88);
  });

  // Right 7-District Checklist Panel
  ctx.fillStyle = 'rgba(9, 34, 33, 0.88)';
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.45)';
  roundRect(ctx, 728, 234, 798, 632, 24);
  ctx.fill();
  ctx.stroke();

  const heading = {
    tr: '7 Öğrenme Bölgesi İlerlemesi',
    en: '7 Learning Districts Checklist',
    ro: 'Lista celor 7 Cartiere de Învățare',
    uk: 'Список 7 навчальних районів'
  }[lang] || '7 Learning Districts Checklist';
  ctx.fillStyle = '#e5c67e';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(heading, 766, 290);

  (topics || []).slice(0, 7).forEach((t, i) => {
    const done = completedSet?.has(i);
    const ry = 326 + i * 74;
    ctx.fillStyle = done ? 'rgba(42, 143, 99, 0.28)' : 'rgba(255, 255, 255, 0.06)';
    roundRect(ctx, 764, ry, 726, 60, 14);
    ctx.fill();
    ctx.strokeStyle = done ? '#6ee7a8' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = done ? '#4fd18e' : '#e5c67e';
    ctx.beginPath();
    ctx.arc(802, ry + 30, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c2623';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : String(i + 1).padStart(2, '0'), 802, ry + 31);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(String(t.title || '').slice(0, 44), 838, ry + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = done ? '#8ef5bd' : '#a8c3bd';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(done ? '✓ +30–40 pts' : '○', 1466, ry + 32);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b9dcd0';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(
    `STEMCYCLE G2B REGEN · stemcycle-regen-city.cloud.run · ${new Date().toLocaleDateString(lang === 'uk' ? 'uk-UA' : lang)}`,
    W / 2,
    H - 68
  );

  return c.toDataURL('image/png');
}
