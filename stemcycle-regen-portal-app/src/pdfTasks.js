import { pickText } from './i18n.js';

// Mission sheet canvas (A4 portrait @150dpi) + dependency-free PDF writer (JPEG pages).

const A4_W = 1240;
const A4_H = 1754;

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

const LABELS = {
  en: { head: 'STEMCYCLE-G2B REGEN · MISSION SHEET', sub: 'Green Acts to Blue Futures · eTwinning 2026–2027', explorer: 'Explorer', school: 'School', score: 'Score', seeds: 'Eco-Drops', fruits: 'Fruits', route: 'GUIDED ROUTE STATIONS', collab: 'JANUARY–JUNE 2027 · COLLABORATIVE COMMON PRODUCTS', teacher: 'Teacher check / signature', footer: 'Privacy: first name + initial only. No personal contact details. Generated in the STEMCYCLE-G2B REGEN 3D Portal.', active: 'NOW', upcoming: 'COMING' },
  tr: { head: 'STEMCYCLE-G2B REGEN · GÖREV FÖYÜ', sub: 'Yeşil Eylemlerden Mavi Geleceğe · eTwinning 2026–2027', explorer: 'Kaşif', school: 'Okul', score: 'Puan', seeds: 'Eko-Damla', fruits: 'Meyve', route: 'REHBERLİ ROTA DURAKLARI', collab: 'OCAK–HAZİRAN 2027 · ORTAK İŞBİRLİĞİ ÜRÜNLERİ', teacher: 'Öğretmen kontrolü / imza', footer: 'Gizlilik: yalnızca ad + soyad baş harfi. Kişisel iletişim bilgisi yok. STEMCYCLE-G2B REGEN 3B Portalında oluşturuldu.', active: 'ŞİMDİ', upcoming: 'YAKINDA' },
  ro: { head: 'STEMCYCLE-G2B REGEN · FIȘA MISIUNII', sub: 'Acțiuni Verzi pentru Viitor Albastru · eTwinning 2026–2027', explorer: 'Explorator', school: 'Școala', score: 'Scor', seeds: 'Semințe', fruits: 'Fructe', route: 'STAȚIILE TRASEULUI GHIDAT', collab: 'IANUARIE–IUNIE 2027 · PRODUSE COMUNE DE COLABORARE', teacher: 'Verificare / semnătura profesorului', footer: 'Confidențialitate: doar prenume + inițială. Fără date de contact. Generat în Portalul STEMCYCLE-G2B REGEN.', active: 'ACUM', upcoming: 'ÎN CURÂND' },
  uk: { head: 'STEMCYCLE-G2B REGEN · АРКУШ МІСІЙ', sub: 'Зелені дії для блакитного майбутнього · eTwinning 2026–2027', explorer: 'Дослідник', school: 'Школа', score: 'Бали', seeds: 'Насіння', fruits: 'Плоди', route: 'ЗУПИНКИ МАРШРУТУ', collab: 'СІЧЕНЬ–ЧЕРВЕНЬ 2027 · СПІЛЬНІ ПРОДУКТИ СПІВПРАЦІ', teacher: 'Перевірка / підпис учителя', footer: 'Конфіденційність: лише ім’я + ініціал. Без контактних даних. Створено в Порталі STEMCYCLE-G2B REGEN.', active: 'ЗАРАЗ', upcoming: 'СКОРО' }
};

export async function buildMissionSheetCanvas({ lang, explorer, stations, completedStations, missions, missionSteps, seedsCount, seedsTotal }) {
  const L = LABELS[lang] || LABELS.en;
  const c = document.createElement('canvas');
  c.width = A4_W;
  c.height = A4_H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fbf7ec';
  ctx.fillRect(0, 0, A4_W, A4_H);

  // Header band
  const hg = ctx.createLinearGradient(0, 0, A4_W, 0);
  hg.addColorStop(0, '#042b3a');
  hg.addColorStop(1, '#0b5e54');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, A4_W, 190);
  const logo = await loadImage('/media/regen-logo-v1.png');
  if (logo) ctx.drawImage(logo, 50, 35, 120, 120);
  ctx.fillStyle = '#5eead4';
  ctx.font = '800 46px Georgia, serif';
  ctx.fillText(L.head, 200, 95);
  ctx.fillStyle = '#d7ecf0';
  ctx.font = '500 24px system-ui, sans-serif';
  ctx.fillText(L.sub, 200, 138);

  // Explorer box
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d9b86a';
  ctx.lineWidth = 3;
  ctx.fillRect(50, 220, A4_W - 100, 130);
  ctx.strokeRect(50, 220, A4_W - 100, 130);
  ctx.fillStyle = '#16313b';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(`${L.explorer}: ${explorer.displayName || '__________'}`, 75, 265);
  ctx.font = '500 22px system-ui, sans-serif';
  wrap(ctx, `${L.school}: ${explorer.school || ''}`, A4_W - 160).slice(0, 1).forEach((ln) => ctx.fillText(ln, 75, 302));
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#9a6b12';
  ctx.fillText(`★ ${L.score}: ${explorer.score}   ·   💧 ${L.seeds}: ${seedsCount}/${seedsTotal}   ·   💧 ${L.fruits}: ${explorer.fruits}/12`, 75, 336);

  // Route stations (2 columns)
  let y = 400;
  ctx.fillStyle = '#042b3a';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(L.route, 50, y);
  y += 20;
  const colW = (A4_W - 120) / 2;
  stations.forEach((st, i) => {
    const col = i < Math.ceil(stations.length / 2) ? 0 : 1;
    const row = col === 0 ? i : i - Math.ceil(stations.length / 2);
    const x = 50 + col * (colW + 20);
    const yy = y + 18 + row * 50;
    const done = completedStations.has(i);
    ctx.strokeStyle = '#7a8b90';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, yy, 30, 30);
    if (done) {
      ctx.fillStyle = '#2e9b62';
      ctx.font = '800 28px system-ui, sans-serif';
      ctx.fillText('✓', x + 4, yy + 26);
    }
    ctx.fillStyle = '#16313b';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${pickText(st.title, lang)}`.slice(0, 46), x + 44, yy + 23);
  });
  y += 30 + Math.ceil(stations.length / 2) * 50 + 20;

  // Collaborative missions
  ctx.fillStyle = '#042b3a';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(L.collab, 50, y);
  y += 16;
  missions.forEach((m) => {
    if (y > A4_H - 260) return;
    const stepDone = missionSteps[m.id] || [];
    y += 22;
    ctx.fillStyle = m.status === 'active' ? '#e5f7ec' : '#eef4f7';
    const blockH = 58 + m.steps.length * 34;
    ctx.fillRect(50, y, A4_W - 100, blockH);
    ctx.fillStyle = m.color || '#58e8a2';
    ctx.fillRect(50, y, 10, blockH);
    ctx.fillStyle = '#16313b';
    ctx.font = '800 23px system-ui, sans-serif';
    ctx.fillText(`${pickText(m.month, lang)} — ${m.status === 'active' ? L.active : L.upcoming}`, 76, y + 32);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = '#35545e';
    ctx.fillText(wrap(ctx, pickText(m.product, lang), A4_W - 180)[0] || '', 76, y + 56);
    m.steps.forEach((s, si) => {
      const sy = y + 72 + si * 34;
      ctx.strokeStyle = '#7a8b90';
      ctx.strokeRect(80, sy, 22, 22);
      if (stepDone[si]) {
        ctx.fillStyle = '#2e9b62';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.fillText('✓', 82, sy + 19);
      }
      ctx.fillStyle = '#16313b';
      ctx.font = '500 19px system-ui, sans-serif';
      ctx.fillText((wrap(ctx, pickText(s, lang), A4_W - 220)[0] || ''), 114, sy + 18);
    });
    y += blockH;
  });

  // Teacher signature + footer
  ctx.strokeStyle = '#9aa7ab';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(A4_W - 520, A4_H - 150);
  ctx.lineTo(A4_W - 60, A4_H - 150);
  ctx.stroke();
  ctx.fillStyle = '#35545e';
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText(L.teacher, A4_W - 520, A4_H - 122);
  ctx.fillText(new Date().toISOString().slice(0, 10), 60, A4_H - 122);
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillStyle = '#6a7b80';
  wrap(ctx, L.footer, A4_W - 120).forEach((ln, i) => ctx.fillText(ln, 60, A4_H - 70 + i * 22));
  return c;
}

function dataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Minimal PDF 1.4 writer: one full-page JPEG image per page (A4 = 595 x 842 pt).
export function canvasesToPdfBlob(canvases) {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (data) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const startObj = (n) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const pageCount = canvases.length;
  const kids = [];
  for (let i = 0; i < pageCount; i++) kids.push(`${3 + i * 3} 0 R`);

  startObj(1);
  push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2);
  push(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pageCount} >>\nendobj\n`);

  canvases.forEach((cv, i) => {
    const pageN = 3 + i * 3;
    const imgN = pageN + 1;
    const contN = pageN + 2;
    const jpg = dataUrlToBytes(cv.toDataURL('image/jpeg', 0.9));
    startObj(pageN);
    push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im${i} ${imgN} 0 R >> >> /Contents ${contN} 0 R >>\nendobj\n`);
    startObj(imgN);
    push(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
    push(jpg);
    push('\nendstream\nendobj\n');
    const content = `q 595 0 0 842 0 0 cm /Im${i} Do Q`;
    startObj(contN);
    push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
  });

  const total = 3 + pageCount * 3;
  const xrefStart = length;
  let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let n = 1; n < total; n++) xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);
  return new Blob(chunks, { type: 'application/pdf' });
}
