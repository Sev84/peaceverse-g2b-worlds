export const AVATARS = [
  { id: 'drop', emoji: '💧', bg: ['#0e4b66', '#062436'], ring: '#38bdf8', label: { tr: 'Mavi Damla', en: 'Blue Drop', ro: 'Picătura albastră', uk: 'Блакитна крапля' } },
  { id: 'leaf', emoji: '🌿', bg: ['#0f4f3c', '#07271f'], ring: '#34d399', label: { tr: 'Yeşil Yaprak', en: 'Green Leaf', ro: 'Frunza verde', uk: 'Зелений листок' } },
  { id: 'globe', emoji: '🌍', bg: ['#104868', '#072338'], ring: '#38bdf8', label: { tr: 'Ortak Dünya', en: 'Shared Earth', ro: 'Pământul comun', uk: 'Спільна Земля' } },
  { id: 'wind', emoji: '🌬️', bg: ['#154a5c', '#0a2630'], ring: '#7dd3fc', label: { tr: 'Temiz Rüzgâr', en: 'Clean Wind', ro: 'Vânt curat', uk: 'Чистий вітер' } },
  { id: 'sun', emoji: '☀️', bg: ['#4d3d14', '#261d08'], ring: '#fbbf24', label: { tr: 'Güneş Enerjisi', en: 'Solar Spark', ro: 'Energie solară', uk: 'Сонячна енергія' } },
  { id: 'wave', emoji: '🌊', bg: ['#0b4668', '#052236'], ring: '#22d3ee', label: { tr: 'Mavi Dalga', en: 'Ocean Wave', ro: 'Val albastru', uk: 'Морська хвиля' } },
  { id: 'seed', emoji: '🌱', bg: ['#155238', '#09291c'], ring: '#4ade80', label: { tr: 'Yeni Fidan', en: 'Eco Sprout', ro: 'Vlăstar verde', uk: 'Паросток' } },
  { id: 'recycle', emoji: '♻️', bg: ['#0f4f4a', '#062624'], ring: '#2dd4bf', label: { tr: 'Döngüsel Tasarım', en: 'Circular Cycle', ro: 'Ciclu circular', uk: 'Циркулярний цикл' } },
  { id: 'turtle', emoji: '🐢', bg: ['#124a42', '#072622'], ring: '#34d399', label: { tr: 'Deniz Koruyucu', en: 'Sea Guardian', ro: 'Păzitor marin', uk: 'Морський охоронець' } },
  { id: 'lab', emoji: '🔬', bg: ['#16405f', '#0a1f30'], ring: '#60a5fa', label: { tr: 'İnovasyon Lab', en: 'Innovation Lab', ro: 'Laborator', uk: 'Лабораторія' } },
  { id: 'spark', emoji: '✨', bg: ['#3f3a18', '#1e1c0a'], ring: '#fde047', label: { tr: 'Mavi Fikir', en: 'Bright Idea', ro: 'Idee strălucitoare', uk: 'Яскрава ідея' } },
  { id: 'book', emoji: '📘', bg: ['#14385c', '#081b30'], ring: '#93c5fd', label: { tr: 'Bilim Kaynağı', en: 'Science Log', ro: 'Jurnal științific', uk: 'Журнал науки' } }
];

export function getAvatar(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

export function renderAvatarSvg(id, size = 40) {
  const av = getAvatar(id);
  const gradId = `av-${av.id}-${Math.floor(size)}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="display:block;flex-shrink:0">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${av.bg[0]}"/>
        <stop offset="100%" stop-color="${av.bg[1]}"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="29" fill="url(#${gradId})" stroke="${av.ring}" stroke-width="3.2"/>
    <text x="32" y="42" text-anchor="middle" font-size="29">${av.emoji}</text>
  </svg>`;
}

export function drawAvatarOnCanvas(ctx, id, cx, cy, r) {
  const av = getAvatar(id);
  ctx.save();
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, av.bg[0]);
  grad.addColorStop(1, av.bg[1]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.08);
  ctx.strokeStyle = av.ring;
  ctx.stroke();
  ctx.font = `${Math.round(r * 1.05)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(av.emoji, cx, cy + r * 0.06);
  ctx.restore();
}
