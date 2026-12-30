import { drawAvatarOnCanvas } from './avatars.js';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 8) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let lines = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      y += lineH;
      line = w;
      lines += 1;
      if (lines >= maxLines) return y;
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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateJanuaryScoreCard({
  displayName,
  avatarId,
  school,
  country,
  contactEmail,
  includeEmail,
  score,
  badgeLabel,
  fruitsCount,
  totalFruits,
  branchesCount,
  totalBranches,
  cluesCount,
  leavesCount,
  tasks,
  completedTaskIds,
  lang
}) {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 1000;
  const ctx = c.getContext('2d');

  // Twilight background
  const bg = ctx.createLinearGradient(0, 0, 1600, 1000);
  bg.addColorStop(0, '#071b24');
  bg.addColorStop(0.55, '#0c2f3b');
  bg.addColorStop(1, '#081b22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1600, 1000);

  const treeImg = await loadImage('/media/collaborative-peace-tree.jpg');
  if (treeImg) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const scale = Math.max(1600 / treeImg.width, 1000 / treeImg.height);
    ctx.drawImage(treeImg, (1600 - treeImg.width * scale) / 2, (1000 - treeImg.height * scale) / 2, treeImg.width * scale, treeImg.height * scale);
    ctx.restore();
  }

  // Soft gold frame
  ctx.strokeStyle = 'rgba(232, 198, 118, 0.72)';
  ctx.lineWidth = 4;
  roundRect(ctx, 36, 36, 1528, 928, 28);
  ctx.stroke();

  const logoImg = await loadImage('/media/project-logo.jpg?v=53');
  if (logoImg) {
    ctx.save();
    roundRect(ctx, 76, 70, 126, 126, 22);
    ctx.clip();
    ctx.drawImage(logoImg, 76, 70, 126, 126);
    ctx.restore();
  }

  ctx.fillStyle = '#efd082';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('PEACEVERSE · eTWINNING 2026–2027 · JANUARY ACTIVITY & SCORE CARD', 228, 108);
  ctx.fillStyle = '#f8f2e4';
  ctx.font = '700 50px Georgia, serif';
  ctx.fillText(lang === 'tr' ? 'Barış Ağacı Puan & Etkinlik Kartı' : 'Peace Tree Score & Activity Card', 228, 166);

  // Left Explorer Panel
  ctx.fillStyle = 'rgba(9, 32, 42, 0.86)';
  ctx.strokeStyle = 'rgba(232, 198, 118, 0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, 76, 232, 620, 620, 24);
  ctx.fill();
  ctx.stroke();

  drawAvatarOnCanvas(ctx, avatarId, 186, 344, 72);

  ctx.fillStyle = '#efd082';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(badgeLabel.toUpperCase(), 286, 314);
  ctx.fillStyle = '#f8f2e4';
  ctx.font = '700 38px system-ui, sans-serif';
  wrapText(ctx, displayName || 'Peace Explorer', 286, 360, 380, 44, 2);
  ctx.fillStyle = '#b9d8dc';
  ctx.font = '500 20px system-ui, sans-serif';
  wrapText(ctx, `${school} · ${country}`, 108, 456, 550, 28, 2);
  if (includeEmail && contactEmail) {
    ctx.fillStyle = '#8ec2c9';
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText(contactEmail, 108, 520);
  }

  // Stats grid
  const stats = [
    { label: lang === 'tr' ? 'TOPLAM PUAN' : 'PEACE POINTS', val: `${score} ★`, color: '#ffd977' },
    { label: lang === 'tr' ? 'TOPLANAN MEYVE' : 'FRUITS', val: `${fruitsCount}/${totalFruits}`, color: '#7de8ac' },
    { label: lang === 'tr' ? 'KEŞFEDİLEN DAL' : 'BRANCHES', val: `${branchesCount}/${totalBranches}`, color: '#7ccaff' },
    { label: lang === 'tr' ? 'İPUCU & YAPRAK' : 'CLUES & LEAVES', val: `${cluesCount} · ${leavesCount}`, color: '#ff9bb4' }
  ];
  stats.forEach((st, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = 108 + col * 282;
    const sy = 558 + row * 128;
    ctx.fillStyle = 'rgba(20, 62, 76, 0.72)';
    roundRect(ctx, sx, sy, 266, 110, 18);
    ctx.fill();
    ctx.fillStyle = '#b8d1d4';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(st.label, sx + 22, sy + 36);
    ctx.fillStyle = st.color;
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText(st.val, sx + 22, sy + 84);
  });

  // Right Checklist Panel
  ctx.fillStyle = 'rgba(9, 32, 42, 0.86)';
  ctx.strokeStyle = 'rgba(232, 198, 118, 0.45)';
  roundRect(ctx, 730, 232, 794, 620, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#efd082';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(lang === 'tr' ? 'OCAK 2027 ETKİNLİK KONTROL LİSTESİ' : 'JANUARY 2027 ACTIVITY CHECKLIST', 770, 290);

  let cy = 342;
  for (const t of tasks) {
    const done = completedTaskIds.has(t.id);
    ctx.fillStyle = done ? 'rgba(65, 179, 126, 0.22)' : 'rgba(255, 255, 255, 0.04)';
    ctx.strokeStyle = done ? '#74e6a7' : 'rgba(180, 210, 215, 0.28)';
    ctx.lineWidth = 2;
    roundRect(ctx, 768, cy, 718, 84, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = done ? '#74e6a7' : '#8eaeb5';
    ctx.font = '700 32px system-ui, sans-serif';
    ctx.fillText(done ? '✓' : '○', 794, cy + 52);

    ctx.fillStyle = done ? '#f8f5eb' : '#b7cdd1';
    ctx.font = '500 22px system-ui, sans-serif';
    const text = t.label[lang] || t.label.en || t.label.tr;
    wrapText(ctx, text, 846, cy + 38, 610, 28, 2);
    cy += 98;
  }

  // Footer
  ctx.fillStyle = '#cfdce0';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText(`PEACEVERSE · Rebuilding the Tree of Life Together  ·  ${new Date().toISOString().slice(0, 10)}`, 76, 916);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#efd082';
  ctx.fillText('BE KIND  •  BUILD PEACE  •  LET HOPE GROW', 1524, 916);

  return c.toDataURL('image/png');
}

export async function generateKindnessPostcard({
  displayName,
  avatarId,
  school,
  country,
  message,
  lang
}) {
  const c = document.createElement('canvas');
  c.width = 1440;
  c.height = 860;
  const ctx = c.getContext('2d');

  const bg = await loadImage('/media/kindness-postcard-preview.jpg');
  if (bg) {
    ctx.drawImage(bg, 0, 0, 1440, 860);
    ctx.fillStyle = 'rgba(5, 22, 30, 0.62)';
    ctx.fillRect(0, 0, 1440, 860);
  } else {
    ctx.fillStyle = '#071d26';
    ctx.fillRect(0, 0, 1440, 860);
  }

  ctx.strokeStyle = 'rgba(235, 198, 118, 0.8)';
  ctx.lineWidth = 4;
  roundRect(ctx, 40, 40, 1360, 780, 28);
  ctx.stroke();

  const logo = await loadImage('/media/project-logo.jpg?v=53');
  if (logo) {
    ctx.save();
    roundRect(ctx, 78, 74, 112, 112, 20);
    ctx.clip();
    ctx.drawImage(logo, 78, 74, 112, 112);
    ctx.restore();
  }

  ctx.fillStyle = '#f0d082';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('PEACEVERSE · KINDNESS & ICEBREAKER POSTCARD', 216, 116);
  ctx.fillStyle = '#f8f2e3';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(lang === 'tr' ? 'Bir İyilik ve Barış Mesajı' : 'A Message of Kindness & Peace', 216, 168);

  // Center card
  ctx.fillStyle = 'rgba(9, 36, 46, 0.86)';
  ctx.strokeStyle = 'rgba(235, 198, 118, 0.48)';
  ctx.lineWidth = 2;
  roundRect(ctx, 90, 232, 1260, 430, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f7f1e1';
  ctx.font = 'italic 42px Georgia, serif';
  wrapText(ctx, `“${message || 'May peace, kindness, and friendship grow on every branch.'}”`, 150, 340, 1140, 58, 5);

  // Sender badge
  drawAvatarOnCanvas(ctx, avatarId, 160, 742, 48);
  ctx.fillStyle = '#f0d082';
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillText(displayName || 'Anonymous Explorer', 230, 734);
  ctx.fillStyle = '#c0dbde';
  ctx.font = '500 20px system-ui, sans-serif';
  ctx.fillText(`${school} · ${country} · ${new Date().toISOString().slice(0, 10)}`, 230, 768);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#efd082';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Tool: PEACEVERSE 3D Tree Portal', 1354, 754);

  return c.toDataURL('image/png');
}
