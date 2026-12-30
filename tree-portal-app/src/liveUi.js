// Strings for the live layer (presence, chat, Q&A, visitor log, map, poster maker, entry helpers)
export const FLAGS = { TR: '🇹🇷', RO: '🇷🇴', UA: '🇺🇦', INT: '🌍' };

export const LIVE_UI = {
  en: {
    motto: '🕊️ A Journey in Peace',
    online: 'online', onlineNow: (n) => `${n} explorer${n === 1 ? '' : 's'} online now`,
    people: '👥 Online', chat: '💬 Chat', qa: '❓ Q&A', send: 'Send', close: 'Close',
    chatPh: 'Write a kind message… (first name only)', chatEmpty: 'No messages yet — say hello to the partner schools! 👋',
    safety: '🛡️ Use first name + initial only. No phone numbers, e-mails or links. Be kind — teachers moderate.',
    ask: 'Ask', askPh: 'Ask a question about the project or the portal…', answerPh: 'Write an answer…', reply: 'Reply',
    qaEmpty: 'No questions yet. Ask the first one!', aiBtn: '🕊️ Ask Peace Dove AI', aiThinking: 'Peace Dove is thinking…',
    answers: (n) => `${n} answer${n === 1 ? '' : 's'}`, you: 'you', hide: 'Hide', guest: 'Guest',
    guestBtn: '👤 Continue as Guest', autoEnter: (s) => `Entering the universe automatically in ${s}s…`, autoPaused: 'Auto-enter paused — finish your passport and press Enter.',
    required: 'required', exitEntry: 'Close and explore',
    back: '◀ Back', next: 'Next ▶', step: 'Step',
    rankBtn: '🏆 Ranking', rankSchools: 'Schools', rankExplorers: 'Explorers', fullRank: 'Open full ranking',
    visitLog: '📊 Visitor log', visitLogTitle: 'Live visitor log', totalVisits: 'total visits', today: 'today', explorers: 'explorers',
    firstSeen: 'first visit', lastSeen: 'last seen', visits: 'visits', last14: 'Visits in the last 14 days',
    mapTitle: '🗺️ Live explorer map', mapOnline: 'online', mapVisitors: 'visitors',
    countries: { TR: 'Türkiye', RO: 'Romania', UA: 'Ukraine', INT: 'International' },
    tickerLive: 'LIVE', tickerEmpty: 'Add a flower, an idea or a leaf — it appears here for everyone!',
    justNow: 'just now', minAgo: (m) => `${m} min ago`, hAgo: (h) => `${h} h ago`,
    demoMini: '▶ How to use the portal', unmute: '🔊 Sound', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Monthly Progress Poster', posterCardDesc: 'Every month: capture each step you complete and turn them into one poster to share with partners.',
    posterBtn: '📸 Poster', posterTitle: 'My Monthly Progress Poster', posterHint: 'Go to each step, press “Capture this step”, then “Make my poster” and share it on the monthly Padlet / TwinSpace page.',
    capture: '📸 Capture this step', make: '🖼️ Make my poster', download: '⬇ Download poster', clear: 'Clear', shots: 'captured steps',
    noShots: 'No steps captured yet this month.', captured: '📸 Step captured!', posterReady: 'Poster ready — download and share it!',
    posterReminder: '📸 Monthly task: capture your steps and make your progress poster (📸 button).',
    museumDoor: 'Manifesto Museum', teamSoon: 'Team lounge · coming soon'
  },
  tr: {
    motto: '🕊️ Barış İçinde Yolculuk',
    online: 'çevrimiçi', onlineNow: (n) => `Şu an ${n} kâşif çevrimiçi`,
    people: '👥 Çevrimiçi', chat: '💬 Sohbet', qa: '❓ Soru-Cevap', send: 'Gönder', close: 'Kapat',
    chatPh: 'Nazik bir mesaj yaz… (yalnızca ad)', chatEmpty: 'Henüz mesaj yok — ortak okullara merhaba de! 👋',
    safety: '🛡️ Yalnızca ad + soyadın baş harfi. Telefon, e-posta veya bağlantı yok. Nazik ol — öğretmenler denetler.',
    ask: 'Sor', askPh: 'Proje ya da portal hakkında bir soru sor…', answerPh: 'Bir yanıt yaz…', reply: 'Yanıtla',
    qaEmpty: 'Henüz soru yok. İlk soruyu sen sor!', aiBtn: '🕊️ Barış Güvercini YZ’ye sor', aiThinking: 'Barış Güvercini düşünüyor…',
    answers: (n) => `${n} yanıt`, you: 'sen', hide: 'Gizle', guest: 'Misafir',
    guestBtn: '👤 Misafir olarak devam et', autoEnter: (s) => `${s} sn içinde evrene otomatik giriliyor…`, autoPaused: 'Otomatik giriş durdu — pasaportunu tamamla ve Gir’e bas.',
    required: 'zorunlu', exitEntry: 'Kapat ve keşfet',
    back: '◀ Geri', next: 'İleri ▶', step: 'Adım',
    rankBtn: '🏆 Sıralama', rankSchools: 'Okullar', rankExplorers: 'Kâşifler', fullRank: 'Tüm sıralamayı aç',
    visitLog: '📊 Ziyaretçi kaydı', visitLogTitle: 'Canlı ziyaretçi kaydı', totalVisits: 'toplam ziyaret', today: 'bugün', explorers: 'kâşif',
    firstSeen: 'ilk ziyaret', lastSeen: 'son görülme', visits: 'ziyaret', last14: 'Son 14 gün ziyaretleri',
    mapTitle: '🗺️ Canlı kâşif haritası', mapOnline: 'çevrimiçi', mapVisitors: 'ziyaretçi',
    countries: { TR: 'Türkiye', RO: 'Romanya', UA: 'Ukrayna', INT: 'Uluslararası' },
    tickerLive: 'CANLI', tickerEmpty: 'Bir çiçek, fikir ya da yaprak ekle — burada herkese görünür!',
    justNow: 'az önce', minAgo: (m) => `${m} dk önce`, hAgo: (h) => `${h} sa önce`,
    demoMini: '▶ Portal nasıl kullanılır', unmute: '🔊 Ses', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Aylık İlerleme Posteri', posterCardDesc: 'Her ay: tamamladığın her adımın ekran görüntüsünü al, tek posterde birleştir ve ortaklarla paylaş.',
    posterBtn: '📸 Poster', posterTitle: 'Aylık İlerleme Posterim', posterHint: 'Her adıma git, “Bu adımı yakala”ya bas, sonra “Posterimi oluştur” ve aylık Padlet / TwinSpace sayfasında paylaş.',
    capture: '📸 Bu adımı yakala', make: '🖼️ Posterimi oluştur', download: '⬇ Posteri indir', clear: 'Temizle', shots: 'yakalanan adım',
    noShots: 'Bu ay henüz adım yakalanmadı.', captured: '📸 Adım yakalandı!', posterReady: 'Poster hazır — indir ve paylaş!',
    posterReminder: '📸 Aylık görev: adımlarını yakala ve ilerleme posterini oluştur (📸 düğmesi).',
    museumDoor: 'Manifesto Müzesi', teamSoon: 'Takım locası · yakında'
  },
  ro: {
    motto: '🕊️ O Călătorie în Pace',
    online: 'online', onlineNow: (n) => `${n} exploratori online acum`,
    people: '👥 Online', chat: '💬 Chat', qa: '❓ Întrebări', send: 'Trimite', close: 'Închide',
    chatPh: 'Scrie un mesaj frumos… (doar prenumele)', chatEmpty: 'Niciun mesaj încă — salută școlile partenere! 👋',
    safety: '🛡️ Doar prenume + inițială. Fără telefon, e-mail sau linkuri. Fii amabil — profesorii moderează.',
    ask: 'Întreabă', askPh: 'Pune o întrebare despre proiect sau portal…', answerPh: 'Scrie un răspuns…', reply: 'Răspunde',
    qaEmpty: 'Nicio întrebare încă. Pune-o pe prima!', aiBtn: '🕊️ Întreabă Porumbelul AI', aiThinking: 'Porumbelul se gândește…',
    answers: (n) => `${n} răspunsuri`, you: 'tu', hide: 'Ascunde', guest: 'Oaspete',
    guestBtn: '👤 Continuă ca oaspete', autoEnter: (s) => `Intrare automată în univers în ${s}s…`, autoPaused: 'Intrarea automată e oprită — completează pașaportul și apasă Intră.',
    required: 'obligatoriu', exitEntry: 'Închide și explorează',
    back: '◀ Înapoi', next: 'Înainte ▶', step: 'Pas',
    rankBtn: '🏆 Clasament', rankSchools: 'Școli', rankExplorers: 'Exploratori', fullRank: 'Deschide clasamentul complet',
    visitLog: '📊 Jurnal vizitatori', visitLogTitle: 'Jurnal live al vizitatorilor', totalVisits: 'vizite totale', today: 'azi', explorers: 'exploratori',
    firstSeen: 'prima vizită', lastSeen: 'văzut ultima dată', visits: 'vizite', last14: 'Vizite în ultimele 14 zile',
    mapTitle: '🗺️ Harta live a exploratorilor', mapOnline: 'online', mapVisitors: 'vizitatori',
    countries: { TR: 'Turcia', RO: 'România', UA: 'Ucraina', INT: 'Internațional' },
    tickerLive: 'LIVE', tickerEmpty: 'Adaugă o floare, o idee sau o frunză — apare aici pentru toți!',
    justNow: 'acum', minAgo: (m) => `acum ${m} min`, hAgo: (h) => `acum ${h} h`,
    demoMini: '▶ Cum se folosește portalul', unmute: '🔊 Sunet', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Posterul lunar de progres', posterCardDesc: 'Lunar: capturează fiecare pas finalizat și transformă-le într-un poster pentru parteneri.',
    posterBtn: '📸 Poster', posterTitle: 'Posterul meu lunar de progres', posterHint: 'Mergi la fiecare pas, apasă „Capturează pasul”, apoi „Creează posterul” și distribuie-l pe Padlet / TwinSpace.',
    capture: '📸 Capturează pasul', make: '🖼️ Creează posterul', download: '⬇ Descarcă posterul', clear: 'Șterge', shots: 'pași capturați',
    noShots: 'Niciun pas capturat luna aceasta.', captured: '📸 Pas capturat!', posterReady: 'Posterul e gata — descarcă și distribuie!',
    posterReminder: '📸 Sarcina lunii: capturează pașii și creează posterul de progres (butonul 📸).',
    museumDoor: 'Muzeul Manifest', teamSoon: 'Lounge de echipă · în curând'
  },
  uk: {
    motto: '🕊️ Подорож у мирі',
    online: 'онлайн', onlineNow: (n) => `Зараз онлайн: ${n}`,
    people: '👥 Онлайн', chat: '💬 Чат', qa: '❓ Питання', send: 'Надіслати', close: 'Закрити',
    chatPh: 'Напиши добре повідомлення… (лише ім’я)', chatEmpty: 'Ще немає повідомлень — привітай школи-партнери! 👋',
    safety: '🛡️ Лише ім’я + ініціал. Без телефонів, e-mail чи посилань. Будь добрим — вчителі модерують.',
    ask: 'Запитати', askPh: 'Постав питання про проєкт чи портал…', answerPh: 'Напиши відповідь…', reply: 'Відповісти',
    qaEmpty: 'Питань ще немає. Постав перше!', aiBtn: '🕊️ Запитати Голуба ШІ', aiThinking: 'Голуб миру думає…',
    answers: (n) => `${n} відповідей`, you: 'ти', hide: 'Сховати', guest: 'Гість',
    guestBtn: '👤 Продовжити як гість', autoEnter: (s) => `Автоматичний вхід у всесвіт через ${s} с…`, autoPaused: 'Автовхід призупинено — заповни паспорт і натисни Увійти.',
    required: 'обов’язково', exitEntry: 'Закрити й досліджувати',
    back: '◀ Назад', next: 'Далі ▶', step: 'Крок',
    rankBtn: '🏆 Рейтинг', rankSchools: 'Школи', rankExplorers: 'Дослідники', fullRank: 'Відкрити повний рейтинг',
    visitLog: '📊 Журнал відвідувачів', visitLogTitle: 'Живий журнал відвідувачів', totalVisits: 'усього візитів', today: 'сьогодні', explorers: 'дослідників',
    firstSeen: 'перший візит', lastSeen: 'востаннє', visits: 'візити', last14: 'Візити за 14 днів',
    mapTitle: '🗺️ Жива мапа дослідників', mapOnline: 'онлайн', mapVisitors: 'відвідувачів',
    countries: { TR: 'Туреччина', RO: 'Румунія', UA: 'Україна', INT: 'Міжнародні' },
    tickerLive: 'НАЖИВО', tickerEmpty: 'Додай квітку, ідею чи листок — їх побачать усі!',
    justNow: 'щойно', minAgo: (m) => `${m} хв тому`, hAgo: (h) => `${h} год тому`,
    demoMini: '▶ Як користуватися порталом', unmute: '🔊 Звук', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Щомісячний постер прогресу', posterCardDesc: 'Щомісяця фіксуй кожен виконаний крок і створюй один постер для партнерів.',
    posterBtn: '📸 Постер', posterTitle: 'Мій щомісячний постер прогресу', posterHint: 'Перейди до кожного кроку, натисни «Зафіксувати крок», потім «Створити постер» і поділися ним на Padlet / TwinSpace.',
    capture: '📸 Зафіксувати крок', make: '🖼️ Створити постер', download: '⬇ Завантажити постер', clear: 'Очистити', shots: 'зафіксовано кроків',
    noShots: 'Цього місяця ще немає кроків.', captured: '📸 Крок зафіксовано!', posterReady: 'Постер готовий — завантаж і поділися!',
    posterReminder: '📸 Завдання місяця: фіксуй кроки та створи постер прогресу (кнопка 📸).',
    museumDoor: 'Музей Маніфесту', teamSoon: 'Командна зона · незабаром'
  }
};

// Manifesto Museum texts: how war wounds and peace rebuilds art, science, architecture and language
export const MANIFESTO_TEXT = {
  en: {
    title: '🏛️ Manifesto Museum', sub: 'How war wounds — and peace rebuilds — what humanity creates',
    intro: 'Walk the 360° ring around the Tree of Life. Each panel shows a wound of war on the left and a peaceful rebuilding on the right. Soon, the outer circle will host team lounges for joint work.',
    topics: {
      art: ['ART', 'War burns galleries and silences music. Peace gives back colour, songs and shared murals.', 'What artwork would you create to heal a city?'],
      science: ['SCIENCE', 'War breaks laboratories and scatters researchers. Peace lets young scientists work together for the planet.', 'Which discovery could we make together across borders?'],
      architecture: ['ARCHITECTURE', 'War ruins bridges, homes and heritage. Peace rebuilds them — greener and for everyone.', 'Which bridge (real or symbolic) should our schools build?'],
      language: ['LANGUAGE', 'War divides voices and burns libraries. Peace shares stories, translations and friendship.', 'Teach a partner one peaceful word in your language.']
    },
    soon: '🤝 Outer circle: team lounges — coming soon for collaborative teamwork.'
  },
  tr: {
    title: '🏛️ Manifesto Müzesi', sub: 'Savaş insanlığın ürettiklerini nasıl yaralar — barış nasıl yeniden kurar',
    intro: 'Hayat Ağacı’nın çevresindeki 360° halkada dolaş. Her panelin solunda savaşın yarası, sağında barışla yeniden doğuş var. Yakında en dış çemberde takım çalışması locaları açılacak.',
    topics: {
      art: ['SANAT', 'Savaş galerileri yakar, müziği susturur. Barış renkleri, şarkıları ve ortak duvar resimlerini geri getirir.', 'Bir şehri iyileştirmek için hangi eseri yapardın?'],
      science: ['BİLİM', 'Savaş laboratuvarları yıkar, bilim insanlarını dağıtır. Barış, genç bilim insanlarının gezegen için birlikte çalışmasını sağlar.', 'Sınırların ötesinde birlikte hangi keşfi yapabiliriz?'],
      architecture: ['MİMARİ', 'Savaş köprüleri, evleri ve mirası yıkar. Barış onları daha yeşil ve herkes için yeniden kurar.', 'Okullarımız hangi köprüyü (gerçek ya da sembolik) kurmalı?'],
      language: ['DİL', 'Savaş sesleri böler, kütüphaneleri yakar. Barış hikâyeleri, çevirileri ve dostluğu paylaştırır.', 'Bir ortağına kendi dilinde barışçıl bir kelime öğret.']
    },
    soon: '🤝 En dış çember: takım çalışması locaları — yakında.'
  },
  ro: {
    title: '🏛️ Muzeul Manifest', sub: 'Cum rănește războiul — și cum reconstruiește pacea — ce creează omenirea',
    intro: 'Plimbă-te prin inelul de 360° din jurul Copacului Vieții. Fiecare panou arată rana războiului (stânga) și reconstrucția prin pace (dreapta). În curând, cercul exterior va găzdui lounge-uri de echipă.',
    topics: {
      art: ['ARTĂ', 'Războiul arde galerii și redă tăcerea. Pacea aduce înapoi culori, cântece și picturi murale comune.', 'Ce operă ai crea pentru a vindeca un oraș?'],
      science: ['ȘTIINȚĂ', 'Războiul distruge laboratoare. Pacea îi lasă pe tinerii cercetători să lucreze împreună pentru planetă.', 'Ce descoperire am putea face împreună?'],
      architecture: ['ARHITECTURĂ', 'Războiul ruinează poduri și case. Pacea le reconstruiește — mai verzi și pentru toți.', 'Ce pod ar trebui să construiască școlile noastre?'],
      language: ['LIMBĂ', 'Războiul desparte voci și arde biblioteci. Pacea împarte povești și prietenie.', 'Învață un partener un cuvânt de pace în limba ta.']
    },
    soon: '🤝 Cercul exterior: lounge-uri de echipă — în curând.'
  },
  uk: {
    title: '🏛️ Музей Маніфесту', sub: 'Як війна ранить — і як мир відбудовує — те, що створює людство',
    intro: 'Пройдися 360° кільцем навколо Дерева життя. Кожна панель показує рану війни (ліворуч) і мирну відбудову (праворуч). Незабаром у зовнішньому колі з’являться командні зони.',
    topics: {
      art: ['МИСТЕЦТВО', 'Війна палить галереї та глушить музику. Мир повертає кольори, пісні та спільні мурали.', 'Який твір ти створив би, щоб зцілити місто?'],
      science: ['НАУКА', 'Війна руйнує лабораторії. Мир дозволяє молодим науковцям працювати разом заради планети.', 'Яке відкриття ми можемо зробити разом?'],
      architecture: ['АРХІТЕКТУРА', 'Війна руйнує мости й домівки. Мир відбудовує їх — зеленішими й для всіх.', 'Який міст мають збудувати наші школи?'],
      language: ['МОВА', 'Війна розділяє голоси й палить бібліотеки. Мир ділиться історіями та дружбою.', 'Навчи партнера мирного слова своєю мовою.']
    },
    soon: '🤝 Зовнішнє коло: командні зони — незабаром.'
  }
};
