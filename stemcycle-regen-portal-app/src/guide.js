// Guided route stations, flash-card texts (written + voiced) in 4 languages.
// at = standing point on the ground [x, z]; look = what the camera faces; via = route waypoints before the station.

export const STATIONS = [
  {
    id: 'welcome', icon: '🧭', color: '#38bdf8', at: [0, 14.2], look: [0, 3.6, 0], action: null,
    title: { en: 'Welcome, Eco-Explorer!', tr: 'Hoş geldin Eko-Kâşif!', ro: 'Bun venit, Eco-Explorator!', uk: 'Вітаємо, Еко-Досліднику!' },
    lines: {
      en: ['Tap the ground or use ↑ ↓ ↶ ↷ to move — no keyboard needed.', 'Drag to look around. Follow the glowing cyan line to each numbered station.', 'Collect floating Blue Water Drops along the way: each one is +5 points!'],
      tr: ['Gitmek için zemine dokun ya da ↑ ↓ ↶ ↷ tuşlarını kullan.', 'Etrafa bakmak için sürükle. Parlayan mavi çizgiyi izleyerek duraklara git.', 'Yoldaki Mavi Su Damlalarını topla: her biri +5 puan!'],
      ro: ['Atinge solul sau folosește ↑ ↓ ↶ ↷ ca să mergi.', 'Trage pentru a privi în jur. Urmează linia luminoasă.', 'Adună picăturile albastre: fiecare valorează +5 puncte!'],
      uk: ['Торкнись землі або скористайся ↑ ↓ ↶ ↷, щоб рухатися.', 'Перетягуй, щоб оглядатися. Йди за світною лінією.', 'Збирай блакитні краплі: кожна дає +5 балів!']
    }
  },
  {
    id: 'tree', icon: '💧', color: '#34d399', at: [0, 6.4], look: [0, 4.4, 0], back: 2.6, action: 'fruit',
    title: { en: 'Eco-Cycle Hub & Drop Quizzes', tr: 'Eko-Döngü Merkezi ve Damla Soruları', ro: 'Centrul Eco-Ciclu & Teste', uk: 'Еко-Центр і вікторини' },
    lines: {
      en: ['Each glowing orb hides a short green–blue quiz.', 'Answer correctly to collect points for your school.', 'Golden medallions display our verified partner outputs.'],
      tr: ['Her parlayan kürede kısa bir yeşil–mavi soru gizli.', 'Doğru yanıtla, okulun için puan kazan.', 'Altın madalyonlarda doğrulanmış ortak ürünlerimiz sergilenir.'],
      ro: ['Fiecare glob ascunde un scurt test verde–albastru.', 'Răspunde corect pentru a ajuta școala ta.', 'Medalioanele arată produsele verificate ale partenerilor.'],
      uk: ['Кожна сфера містить коротку вікторину.', 'Відповідай правильно та додавай бали школі.', 'Золоті медальйони показують перевірені продукти.']
    },
    actionLabel: { en: '💧 Open an Eco-Drop quiz', tr: '💧 Eko-Damla sorusu aç', ro: '💧 Deschide un test', uk: '💧 Відкрити вікторину' }
  },
  {
    id: 'studio', icon: '🌿', color: '#2dd4bf', at: [3.5, 6.0], look: [5.5, 1.9, 4.4], back: 1.8, action: 'studio',
    title: { en: 'Green–Blue Action Studio', tr: 'Yeşil–Mavi Eylem Stüdyosu', ro: 'Studioul Verde–Albastru', uk: 'Зелено-блакитна студія' },
    lines: {
      en: ['Write a short water-saving or eco-action promise.', 'Download your Action Card or hang it live as a leaf.', 'First name + initial only — never personal contact details.'],
      tr: ['Kısa bir su tasarrufu veya doğa sözü yaz.', 'Eylem Kartını indir ya da ağaca canlı yaprak olarak as.', 'Sadece ad + soyad baş harfi — kişisel iletişim bilgisi yok.'],
      ro: ['Scrie o scurtă promisiune pentru apă și natură.', 'Descarcă cardul sau agață-l ca frunză.', 'Doar prenume + inițială — fără date personale.'],
      uk: ['Напиши коротку обіцянку збереження води.', 'Завантаж картку або повісь її листком.', 'Лише ім’я + ініціал — без контактів.']
    },
    actionLabel: { en: '🌿 Open Action Studio', tr: '🌿 Stüdyoyu aç', ro: '🌿 Deschide studioul', uk: '🌿 Відкрити студію' }
  },
  {
    id: 'garden', icon: '🌧️', color: '#4ade80', at: [19.4, 2.0], look: [25, 0.6, 2], back: 2.4,
    via: [[8.8, 4.2], [13.6, 2.4]], action: 'garden',
    title: { en: 'Rain Garden · Water-Wise Plants', tr: 'Yağmur Bahçesi · Suya Duyarlı Bitkiler', ro: 'Grădina de ploaie', uk: 'Дощовий сад' },
    lines: {
      en: ['Drag a water-wise plant into the permeable rain garden bed.', 'Add a short eco pledge so every partner school can see it live.', 'Reed, water lily, lavender, cypress, sunflower or mint!'],
      tr: ['Geçirgen yağmur bahçesine suya duyarlı bir bitki sürükle.', 'Kısa bir çevre sözü ekle — tüm ortak okullar canlı görsün.', 'Saz, nilüfer, lavanta, servi, ayçiçeği veya nane!'],
      ro: ['Trage o plantă rezistentă în grădina de ploaie permeabilă.', 'Adaugă o promisiune eco vizibilă pentru toți.', 'Stuf, nufăr, lavandă, chiparos, floarea-soarelui sau mentă!'],
      uk: ['Перетягни рослину в проникний дощовий сад.', 'Додай еко-обіцянку для всіх шкіл-партнерів.', 'Очерет, латаття, лаванда, кипарис, соняшник чи м’ята!']
    },
    actionLabel: { en: '🌱 Plant in Rain Garden', tr: '🌱 Yağmur Bahçesi’ne ek', ro: '🌱 Plantează', uk: '🌱 Посадити' }
  },
  {
    id: 'cinema', icon: '🎬', color: '#38bdf8', at: [0, -21.4], look: [0, 3.1, -31.5], back: 1.5,
    via: [[20.5, -6.0], [14.0, -15.5], [5.0, -20.5]], action: 'cinema',
    title: { en: 'Eco-Lab Open-Air Cinema', tr: 'Eko-Lab Açık Hava Sineması', ro: 'Cinema în aer liber', uk: 'Еко-кінотеатр' },
    lines: {
      en: ['Watch our 3D portal tour video with sound.', 'See the turbines, rotating green–blue cycle halo, and museum ring.', 'Share the tour link with your class!'],
      tr: ['3B portal tanıtım videomuzu sesli izle.', 'Rüzgâr türbinlerini, yeşil–mavi halkaları ve müzeyi keşfet.', 'Videoyu sınıfınla paylaş!'],
      ro: ['Urmărește turul video 3D al portalului.', 'Descoperă turbinele și muzeul.', 'Distribuie cu clasa ta!'],
      uk: ['Переглянь 3D-відеотур порталом.', 'Подивись на турбіни й музей.', 'Поділися з класом!']
    },
    actionLabel: { en: '▶ Watch tour video', tr: '▶ Videoyu izle', ro: '▶ Vezi video', uk: '▶ Дивитися' }
  },
  {
    id: 'gate', icon: '🇪🇺', color: '#60a5fa', at: [0, -17.6], look: [0, 2.4, -14.2], back: 2.2, action: 'etwinning',
    title: { en: 'eTwinning G2B Portal Gate', tr: 'eTwinning G2B Yıldız Kapısı', ro: 'Poarta eTwinning G2B', uk: 'Брама eTwinning G2B' },
    lines: {
      en: ['Jump directly to our STEMCYCLE-G2B REGEN TwinSpace pages.', 'Access December Green–Blue Foundations, Task 1–2 TwinBoards and Timetables.', 'Use ESEP pupil login for student uploads.'],
      tr: ['STEMCYCLE-G2B REGEN TwinSpace sayfalarına doğrudan geç.', 'Aralık Yeşil–Mavi Temeller, Görev 1–2 TwinBoard ve Zaman Çizelgesi burada.', 'Öğrenci paylaşımları için ESEP girişi kullanılır.'],
      ro: ['Accesează paginile TwinSpace STEMCYCLE-G2B REGEN.', 'Găsești activitățile din decembrie și calendarul.', 'Folosește contul ESEP pentru încărcări.'],
      uk: ['Перейди на сторінки TwinSpace STEMCYCLE-G2B REGEN.', 'Тут завдання грудня й календар.', 'Використовуй вхід ESEP.']
    },
    actionLabel: { en: '🇪🇺 Open TwinSpace links', tr: '🇪🇺 TwinSpace bağlantıları', ro: '🇪🇺 Linkuri TwinSpace', uk: '🇪🇺 Посилання TwinSpace' }
  },
  {
    id: 'card', icon: '📄', color: '#fbbf24', at: [4.9, -1.4], look: [6.4, 1.9, -2.5], back: 1.8,
    via: [[4.4, -12.6], [7.6, -7.0]], action: 'missions',
    title: { en: 'Missions, Handbook & PDF Sheet', tr: 'Görevler, El Kitabı ve PDF Föy', ro: 'Misiuni, Ghid & PDF', uk: 'Місії, посібник і PDF' },
    lines: {
      en: ['Track Spring 2027 collaborative tasks: careers, materials, smart irrigation & rain gardens.', 'Tick each completed step and download your A4 PDF mission sheet.', 'Open the 4-language User Handbook anytime.'],
      tr: ['Bahar 2027 ortak görevlerini izle: meslekler, malzemeler, akıllı sulama ve yağmur bahçesi.', 'Tamamladığın adımları işaretle ve A4 PDF görev föyünü indir.', '4 dilli Kullanıcı El Kitabını dilediğin an aç.'],
      ro: ['Urmărește sarcinile primăverii 2027 și descarcă fișa PDF.', 'Deschide oricând Ghidul în 4 limbi.', 'Bifează pașii finalizați.'],
      uk: ['Стеж за завданнями весни 2027 і завантажуй PDF.', 'Відкривай посібник 4 мовами будь-коли.', 'Позначай виконані кроки.']
    },
    actionLabel: { en: '📋 Open missions & PDF', tr: '📋 Görevler ve PDF', ro: '📋 Misiuni & PDF', uk: '📋 Місії та PDF' }
  },
  {
    id: 'ebulletins', icon: '📰', color: '#38bdf8', at: [-4.9, -1.4], look: [-6.4, 1.9, -2.5], back: 1.8,
    via: [[0, -5.6]], action: 'ebulletins',
    title: { en: 'Monthly E-Bulletins (Sep–Dec 2026)', tr: 'Aylık E-Bültenler (Eyl–Ara 2026)', ro: 'E-Buletine lunare', uk: 'Щомісячні бюлетені' },
    lines: {
      en: ['Browse all 4 issues: Sep (8p), Oct (73p), Nov (37p) & Dec (23p).', 'Open the matching Padlet walls (#4–#7) directly.', 'Editors: Sevgi Bayram & Gizem Kolak.'],
      tr: ['4 sayının tümünü incele: Eylül (8s), Ekim (73s), Kasım (37s), Aralık (23s).', 'İlgili Padlet panolarına (#4–#7) doğrudan geç.', 'Editörler: Sevgi Bayram & Gizem Kolak.'],
      ro: ['Răsfoiește cele 4 numere (sep–dec 2026) și panourile Padlet.', 'Editori: Sevgi Bayram & Gizem Kolak.', 'Dovezi reale ale școlilor partenere.'],
      uk: ['Переглянь усі 4 випуски та дошки Padlet.', 'Редактори: Sevgi Bayram & Gizem Kolak.', 'Реальні внески партнерів.']
    },
    actionLabel: { en: '📰 Open E-Bulletins', tr: '📰 E-Bültenleri aç', ro: '📰 Deschide E-Buletinele', uk: '📰 Відкрити бюлетені' }
  },
  {
    id: 'board', icon: '🗂️', color: '#34d399', at: [-19.2, 2.0], look: [-27.2, 2.7, 2], back: 1.2,
    via: [[-8.8, 1.2], [-13.6, 2.4]], action: 'board',
    title: { en: 'Eco-Innovation Board · 2027', tr: 'Eko-İnovasyon Fikir Panosu · 2027', ro: 'Panoul de inovare · 2027', uk: 'Дошка інновацій · 2027' },
    lines: {
      en: ['Suggest a water, solar, circular-material or Tree Lab idea.', 'Drag your sticky note onto a month column.', 'Partner schools see your idea live!'],
      tr: ['Su, güneş, döngüsel malzeme veya Ağaç Lab fikri öner.', 'Yapışkan notunu ilgili aya sürükle.', 'Ortak okullar fikrini canlı görsün!'],
      ro: ['Propune o idee de apă, energie solară sau materiale circulare.', 'Trage bilețelul pe coloana lunii.', 'Ideile apar live pentru toți!'],
      uk: ['Запропонуй ідею для води, сонця чи матеріалів.', 'Перетягни стікер у стовпець місяця.', 'Ідеї видно наживо!']
    },
    actionLabel: { en: '🗂️ Add an idea', tr: '🗂️ Fikir ekle', ro: '🗂️ Adaugă o idee', uk: '🗂️ Додати ідею' }
  },
  {
    id: 'finish', icon: '🏆', color: '#fbbf24', at: [0.6, 9.4], look: [0, 4.2, 0], back: 2.4,
    via: [[-6.9, 7.6]], action: 'rank',
    title: { en: 'Finish · School Ranking & Poster', tr: 'Bitiş · Sıralama ve Aylık Poster', ro: 'Final · Clasament & Poster', uk: 'Фініш · Рейтинг і постер' },
    lines: {
      en: ['Publish your score with your alias & school (no personal contact data).', 'See which partner school is leading the Green-to-Blue journey.', 'Press 📸 Poster to build your monthly shareable progress poster!'],
      tr: ['Puanını rumuzun ve okulunla yayınla (kişisel iletişim bilgisi yok).', 'Yeşil–mavi yolculukta okulların puanını gör.', '📸 Poster düğmesiyle aylık ilerleme posterini oluştur!'],
      ro: ['Publică scorul pentru școala ta.', 'Apasă 📸 Poster pentru posterul lunar!', 'Revino în fiecare lună.'],
      uk: ['Опублікуй результат для школи.', 'Натисни 📸 для щомісячного постера!', 'Повертайся щомісяця.']
    },
    actionLabel: { en: '🏆 Open ranking', tr: '🏆 Sıralamayı aç', ro: '🏆 Deschide clasamentul', uk: '🏆 Відкрити рейтинг' }
  }
];

export const GUIDE_UI = {
  en: {
    navMissions: '🧭 Missions', routeBtn: '🧭 Guided Route', vrBtn: '🥽 VR', vrExit: 'Exit VR', next: 'Next ▶', prev: '◀', listen: '🔊 Listen',
    station: 'Station', seeds: 'Drops', seedToast: '💧 Eco-Drop +5!', seedAll: '🌊 All 16 Eco-Drops collected — Water Guardian badge!',
    walkHint: 'Tap the ground to walk · drag to look · follow the glowing cyan line',
    missionsTitle: 'Missions & Common Products', missionsSub: 'Guided route · Blue Water Drops · 2027 green–blue challenges',
    routeProgress: 'Route progress', go: 'Go', done: 'Done', active: 'Now', upcoming: 'Coming', starts: 'Starts',
    collabTitle: '2027 Collaborative Green–Blue Products', stepsHint: 'Tick the steps completed with your team (saved on this device).',
    pdfBtn: '📄 View mission sheet (PDF)', pdfTitle: 'Mission Sheet · PDF', pdfDownload: '⬇️ Download PDF', pdfNote: 'If the preview is blank on your phone, use Download.',
    gardenTitle: 'Rain Garden & Innovation Board', gardenSub: 'Plant water-wise species and share circular ideas',
    tabGarden: '🌧️ Rain Garden', tabBoard: '🗂️ Ideas Board', basket: 'Plant basket — drag one into the rain garden',
    dropHint: 'Drop here', phrase: 'Eco pledge (optional, 80 chars)', alias: 'First name + initial (optional)', plant: '🌱 Plant it', cancel: 'Cancel',
    planted: '💧 Your plant is growing in the Rain Garden!', flowersCount: 'plants added',
    noteLabel: 'Your innovation idea (140 chars)', noteDrag: 'Drag this note onto a month →', or: 'or choose', addIdea: 'Add idea', ideaAdded: '🗂️ Idea pinned to the board!',
    blocked: 'Please remove contact details or links.', saveErr: 'Could not save, please try again.',
    productTitle: 'Partner product', productUpcoming: 'Coming in 2027', productOpen: 'Open source ↗',
    flowers: { reed: 'Reed', waterlily: 'Water lily', lavender: 'Lavender', cypress: 'Cypress', sunflower: 'Sunflower', mint: 'Wild mint' }
  },
  tr: {
    navMissions: '🧭 Görevler', routeBtn: '🧭 Rehberli Rota', vrBtn: '🥽 VR', vrExit: 'VR’den çık', next: 'Sonraki ▶', prev: '◀', listen: '🔊 Dinle',
    station: 'Durak', seeds: 'Damla', seedToast: '💧 Eko-Damla +5!', seedAll: '🌊 16 Eko-Damlanın hepsi toplandı — Su Koruyucu rozeti!',
    walkHint: 'Yürümek için zemine dokun · bakmak için sürükle · mavi çizgiyi izle',
    missionsTitle: 'Görevler ve Ortak Ürünler', missionsSub: 'Rehberli rota · Su Damlaları · 2027 yeşil–mavi görevler',
    routeProgress: 'Rota ilerlemesi', go: 'Git', done: 'Tamam', active: 'Şimdi', upcoming: 'Yakında', starts: 'Başlangıç',
    collabTitle: '2027 Ortak Yeşil–Mavi Ürünler', stepsHint: 'Takımınla tamamladığın adımları işaretle (bu cihazda saklanır).',
    pdfBtn: '📄 Görev föyünü gör (PDF)', pdfTitle: 'Görev Föyü · PDF', pdfDownload: '⬇️ PDF indir', pdfNote: 'Telefonda önizleme boşsa İndir’i kullan.',
    gardenTitle: 'Yağmur Bahçesi ve Fikir Panosu', gardenSub: 'Suya duyarlı bitki dik ve döngüsel fikir paylaş',
    tabGarden: '🌧️ Yağmur Bahçesi', tabBoard: '🗂️ Fikir Panosu', basket: 'Bitki sepeti — birini yağmur bahçesine sürükle',
    dropHint: 'Buraya bırak', phrase: 'Çevre sözü (isteğe bağlı, 80 karakter)', alias: 'Ad + soyad baş harfi (isteğe bağlı)', plant: '🌱 Dik', cancel: 'Vazgeç',
    planted: '💧 Bitkin Yağmur Bahçesi’nde büyüyor!', flowersCount: 'bitki eklendi',
    noteLabel: 'İnovasyon fikrin (140 karakter)', noteDrag: 'Bu notu bir aya sürükle →', or: 'ya da seç', addIdea: 'Fikri ekle', ideaAdded: '🗂️ Fikrin panoya iğnelendi!',
    blocked: 'Lütfen iletişim bilgisi veya bağlantı yazma.', saveErr: 'Kaydedilemedi, tekrar dene.',
    productTitle: 'Ortak ürün', productUpcoming: '2027’de açılacak', productOpen: 'Kaynağı aç ↗',
    flowers: { reed: 'Saz', waterlily: 'Nilüfer', lavender: 'Lavanta', cypress: 'Servi', sunflower: 'Ayçiçeği', mint: 'Nane' }
  },
  ro: {
    navMissions: '🧭 Misiuni', routeBtn: '🧭 Traseu ghidat', vrBtn: '🥽 VR', vrExit: 'Ieși din VR', next: 'Înainte ▶', prev: '◀', listen: '🔊 Ascultă',
    station: 'Stația', seeds: 'Picături', seedToast: '💧 Eco-Picătură +5!', seedAll: '🌊 Toate cele 16 picături găsite!',
    walkHint: 'Atinge solul ca să mergi · trage ca să privești · urmează linia',
    missionsTitle: 'Misiuni & Produse comune', missionsSub: 'Traseu · Picături albastre · provocări 2027',
    routeProgress: 'Progresul traseului', go: 'Mergi', done: 'Gata', active: 'Acum', upcoming: 'În curând', starts: 'Începe',
    collabTitle: 'Produse comune verzi–albastre 2027', stepsHint: 'Bifează pașii finalizați.',
    pdfBtn: '📄 Vezi fișa misiunii (PDF)', pdfTitle: 'Fișa misiunii · PDF', pdfDownload: '⬇️ Descarcă PDF', pdfNote: 'Dacă previzualizarea e goală, folosește Descarcă.',
    gardenTitle: 'Grădina de ploaie & Panoul de idei', gardenSub: 'Plantează specii rezistente și propune idei',
    tabGarden: '🌧️ Grădina de ploaie', tabBoard: '🗂️ Panoul de idei', basket: 'Coș cu plante — trage în grădină',
    dropHint: 'Plasează aici', phrase: 'Promisiune eco (80 caractere)', alias: 'Prenume + inițială', plant: '🌱 Plantează', cancel: 'Anulează',
    planted: '💧 Planta ta crește în Grădina de ploaie!', flowersCount: 'plante',
    noteLabel: 'Ideea ta (140 caractere)', noteDrag: 'Trage pe o lună →', or: 'sau alege', addIdea: 'Adaugă', ideaAdded: '🗂️ Ideea a fost adăugată!',
    blocked: 'Elimină datele de contact sau linkurile.', saveErr: 'Nu s-a putut salva.',
    productTitle: 'Produs partener', productUpcoming: 'În curând 2027', productOpen: 'Deschide ↗',
    flowers: { reed: 'Stuf', waterlily: 'Nufăr', lavender: 'Lavandă', cypress: 'Chiparos', sunflower: 'Floarea-soarelui', mint: 'Mentă' }
  },
  uk: {
    navMissions: '🧭 Місії', routeBtn: '🧭 Маршрут', vrBtn: '🥽 VR', vrExit: 'Вийти з VR', next: 'Далі ▶', prev: '◀', listen: '🔊 Слухати',
    station: 'Зупинка', seeds: 'Краплі', seedToast: '💧 Еко-Крапля +5!', seedAll: '🌊 Усі 16 крапель зібрано!',
    walkHint: 'Торкнись землі · перетягуй · йди за лінією',
    missionsTitle: 'Місії та продукти', missionsSub: 'Маршрут · Блакитні краплі · завдання 2027',
    routeProgress: 'Прогрес маршруту', go: 'Іти', done: 'Готово', active: 'Зараз', upcoming: 'Скоро', starts: 'Початок',
    collabTitle: 'Спільні продукти 2027', stepsHint: 'Познач виконані кроки.',
    pdfBtn: '📄 Аркуш місій (PDF)', pdfTitle: 'Аркуш місій · PDF', pdfDownload: '⬇️ Завантажити PDF', pdfNote: 'Якщо перегляд порожній — натисни Завантажити.',
    gardenTitle: 'Дощовий сад і дошка ідей', gardenSub: 'Саджай рослини та ділися ідеями',
    tabGarden: '🌧️ Дощовий сад', tabBoard: '🗂️ Дошка ідей', basket: 'Кошик рослин — перетягни в сад',
    dropHint: 'Відпусти тут', phrase: 'Еко-обіцянка (80 символів)', alias: 'Ім’я + ініціал', plant: '🌱 Посадити', cancel: 'Скасувати',
    planted: '💧 Рослина росте в Дощовому саду!', flowersCount: 'рослин',
    noteLabel: 'Твоя ідея (140 символів)', noteDrag: 'Перетягни на місяць →', or: 'або обери', addIdea: 'Додати', ideaAdded: '🗂️ Ідею додано!',
    blocked: 'Прибери контакти чи посилання.', saveErr: 'Не вдалося зберегти.',
    productTitle: 'Продукт партнера', productUpcoming: 'Скоро 2027', productOpen: 'Відкрити ↗',
    flowers: { reed: 'Очерет', waterlily: 'Латаття', lavender: 'Лаванда', cypress: 'Кипарис', sunflower: 'Соняшник', mint: 'М’ята' }
  }
};

export const FLOWER_EMOJI = { reed: '🌾', waterlily: '🪷', lavender: '💜', cypress: '🌲', sunflower: '🌻', mint: '🌿' };

export const DECOR_FLOWERS = Array.from({ length: 26 }, (_, i) => {
  const a = i * 2.39996;
  const r = 0.12 + ((i * 37) % 100) / 100 * 0.36;
  return {
    type: ['reed', 'waterlily', 'lavender', 'cypress', 'sunflower', 'mint'][i % 6],
    x: 0.5 + Math.cos(a) * r,
    y: 0.5 + Math.sin(a) * r
  };
});
