export const AVATARS = [
  { id: 'dove', emoji: '🕊️', bg: ['#194e63', '#0e2d3b'], ring: '#f0cf7b', label: { tr: 'Barış Güvercini', en: 'Peace Dove', ro: 'Porumbelul Păcii', uk: 'Голуб миру' } },
  { id: 'olive', emoji: '🌿', bg: ['#1a4d3a', '#0f2d22'], ring: '#7ee3a2', label: { tr: 'Zeytin Dalı', en: 'Olive Branch', ro: 'Ramură de măslin', uk: 'Оливкова гілка' } },
  { id: 'star', emoji: '🌟', bg: ['#3f3369', '#1e1936'], ring: '#ffd978', label: { tr: 'Umut Yıldızı', en: 'Hope Star', ro: 'Steaua Speranței', uk: 'Зірка надії' } },
  { id: 'leaf', emoji: '🍃', bg: ['#1b4d3e', '#0c2620'], ring: '#63e3be', label: { tr: 'Işıklı Yaprak', en: 'Glowing Leaf', ro: 'Frunză luminoasă', uk: 'Сяючий листок' } },
  { id: 'globe', emoji: '🌍', bg: ['#164468', '#0a2238'], ring: '#69caff', label: { tr: 'Ortak Dünya', en: 'Shared Earth', ro: 'Pământul comun', uk: 'Спільна Земля' } },
  { id: 'book', emoji: '📖', bg: ['#4d3826', '#261a11'], ring: '#e8b976', label: { tr: 'Miras Defteri', en: 'Story Book', ro: 'Cartea poveștilor', uk: 'Книга історій' } },
  { id: 'drop', emoji: '💧', bg: ['#124663', '#082334'], ring: '#64d8ff', label: { tr: 'Mavi Damla', en: 'Blue Drop', ro: 'Picătura albastră', uk: 'Блакитна крапля' } },
  { id: 'music', emoji: '🎵', bg: ['#452c59', '#21132c'], ring: '#d89eff', label: { tr: 'Barış Ezgisi', en: 'Peace Melody', ro: 'Melodia păcii', uk: 'Мелодія миру' } },
  { id: 'crane', emoji: '🦢', bg: ['#244a5c', '#10242e'], ring: '#d4e8f7', label: { tr: 'Kâğıt Kuğu', en: 'Paper Crane', ro: 'Cocor de hârtie', uk: 'Паперовий журавлик' } },
  { id: 'spark', emoji: '✨', bg: ['#4f3d1c', '#261c0b'], ring: '#ffe484', label: { tr: 'İyilik Işığı', en: 'Kindness Spark', ro: 'Scânteia bunătății', uk: 'Іскра доброти' } },
  { id: 'bridge', emoji: '🌉', bg: ['#1c3e5e', '#0d1f33'], ring: '#91c2ff', label: { tr: 'Dostluk Köprüsü', en: 'Friendship Bridge', ro: 'Podul prieteniei', uk: 'Міст дружби' } },
  { id: 'lantern', emoji: '🏮', bg: ['#542a3a', '#28111a'], ring: '#ff9bb4', label: { tr: 'Işık Feneri', en: 'Light Lantern', ro: 'Felinarul luminii', uk: 'Ліхтарик світла' } }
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
