// Strings for the live layer (presence, chat, Q&A, visitor log, map, poster maker, entry helpers)
export const FLAGS = { TR: '🇹🇷', RO: '🇷🇴', UA: '🇺🇦', INT: '🌍' };

export const LIVE_UI = {
  en: {
    motto: '🌿💧 Green Acts to Blue Futures · Every Drop Counts',
    online: 'online', onlineNow: (n) => `${n} explorer${n === 1 ? '' : 's'} online now`,
    people: '👥 Online', chat: '💬 Chat', qa: '❓ Q&A', send: 'Send', close: 'Close',
    chatPh: 'Write a green–blue idea… (first name only)', chatEmpty: 'No messages yet — say hello to our partner schools! 👋',
    safety: '🛡️ Use first name + initial only. No phone numbers, e-mails or links. Teachers moderate.',
    ask: 'Ask', askPh: 'Ask about circular water, Green/Blue Deal or the portal…', answerPh: 'Write an answer…', reply: 'Reply',
    qaEmpty: 'No questions yet. Ask the first one!', aiBtn: '💧 Ask Eco-Drop AI', aiThinking: 'Eco-Drop is thinking…',
    answers: (n) => `${n} answer${n === 1 ? '' : 's'}`, you: 'you', hide: 'Hide', guest: 'Guest',
    guestBtn: '👤 Continue as Guest', autoEnter: (s) => `Entering the eco-world automatically in ${s}s…`, autoPaused: 'Auto-enter paused — finish your passport and press Enter.',
    required: 'required', exitEntry: 'Close and explore',
    back: '◀ Back', next: 'Next ▶', step: 'Step',
    rankBtn: '🏆 Ranking', rankSchools: 'Schools', rankExplorers: 'Explorers', fullRank: 'Open full ranking',
    visitLog: '📊 Visitor log', visitLogTitle: 'Live visitor log', totalVisits: 'total visits', today: 'today', explorers: 'explorers',
    firstSeen: 'first visit', lastSeen: 'last seen', visits: 'visits', last14: 'Visits in the last 14 days',
    mapTitle: '🗺️ Live explorer map', mapOnline: 'online', mapVisitors: 'visitors',
    countries: { TR: 'Türkiye', RO: 'Romania', UA: 'Ukraine', INT: 'International' },
    tickerLive: 'LIVE', tickerEmpty: 'Plant in the Rain Garden or add an idea — it appears here live!',
    justNow: 'just now', minAgo: (m) => `${m} min ago`, hAgo: (h) => `${h} h ago`,
    demoMini: '▶ How to use the portal', unmute: '🔊 Sound', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Monthly Progress Poster', posterCardDesc: 'Every month: capture each step you complete and turn them into one A4 poster to share with partners.',
    posterBtn: '📸 Poster', posterTitle: 'My Monthly Progress Poster', posterHint: 'Go to each step, press “Capture this step”, then “Make my poster” and share it on the monthly Padlet / TwinSpace page.',
    capture: '📸 Capture this step', make: '🖼️ Make my poster', download: '⬇ Download poster', clear: 'Clear', shots: 'captured steps',
    noShots: 'No steps captured yet this month.', captured: '📸 Step captured!', posterReady: 'Poster ready — download and share it!',
    posterReminder: '📸 Monthly task: capture your steps and make your progress poster (📸 button).',
    museumDoor: 'Eco-Manifesto Museum', teamSoon: 'Team innovation lounge · coming soon'
  },
  tr: {
    motto: '🌿💧 Yeşil Eylemlerden Mavi Geleceğe · Her Damla Değerlidir',
    online: 'çevrimiçi', onlineNow: (n) => `Şu an ${n} kâşif çevrimiçi`,
    people: '👥 Çevrimiçi', chat: '💬 Sohbet', qa: '❓ Soru-Cevap', send: 'Gönder', close: 'Kapat',
    chatPh: 'Yeşil–mavi bir mesaj yaz… (yalnızca ad)', chatEmpty: 'Henüz mesaj yok — ortak okullara merhaba de! 👋',
    safety: '🛡️ Yalnızca ad + soyad baş harfi. Telefon, e-posta veya bağlantı yok. Öğretmenler denetler.',
    ask: 'Sor', askPh: 'Döngüsel su, Yeşil/Mavi Mutabakat ya da portal hakkında sor…', answerPh: 'Bir yanıt yaz…', reply: 'Yanıtla',
    qaEmpty: 'Henüz soru yok. İlk soruyu sen sor!', aiBtn: '💧 Eko-Damla YZ’ye sor', aiThinking: 'Eko-Damla düşünüyor…',
    answers: (n) => `${n} yanıt`, you: 'sen', hide: 'Gizle', guest: 'Misafir',
    guestBtn: '👤 Misafir olarak devam et', autoEnter: (s) => `${s} sn içinde eko-dünyaya otomatik giriliyor…`, autoPaused: 'Otomatik giriş durdu — pasaportunu tamamla ve Gir’e bas.',
    required: 'zorunlu', exitEntry: 'Kapat ve keşfet',
    back: '◀ Geri', next: 'İleri ▶', step: 'Adım',
    rankBtn: '🏆 Sıralama', rankSchools: 'Okullar', rankExplorers: 'Kâşifler', fullRank: 'Tüm sıralamayı aç',
    visitLog: '📊 Ziyaretçi kaydı', visitLogTitle: 'Canlı ziyaretçi kaydı', totalVisits: 'toplam ziyaret', today: 'bugün', explorers: 'kâşif',
    firstSeen: 'ilk ziyaret', lastSeen: 'son görülme', visits: 'ziyaret', last14: 'Son 14 gün ziyaretleri',
    mapTitle: '🗺️ Canlı kâşif haritası', mapOnline: 'çevrimiçi', mapVisitors: 'ziyaretçi',
    countries: { TR: 'Türkiye', RO: 'Romanya', UA: 'Ukrayna', INT: 'Uluslararası' },
    tickerLive: 'CANLI', tickerEmpty: 'Yağmur Bahçesi’ne bitki ek veya fikir yaz — burada herkese görünür!',
    justNow: 'az önce', minAgo: (m) => `${m} dk önce`, hAgo: (h) => `${h} sa önce`,
    demoMini: '▶ Portal nasıl kullanılır', unmute: '🔊 Ses', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Aylık İlerleme Posteri', posterCardDesc: 'Her ay: tamamladığın her adımın ekran görüntüsünü al, tek A4 posterde birleştir ve ortaklarla paylaş.',
    posterBtn: '📸 Poster', posterTitle: 'Aylık İlerleme Posterim', posterHint: 'Her adıma git, “Bu adımı yakala”ya bas, sonra “Posterimi oluştur” ve aylık Padlet / TwinSpace sayfasında paylaş.',
    capture: '📸 Bu adımı yakala', make: '🖼️ Posterimi oluştur', download: '⬇ Posteri indir', clear: 'Temizle', shots: 'yakalanan adım',
    noShots: 'Bu ay henüz adım yakalanmadı.', captured: '📸 Adım yakalandı!', posterReady: 'Poster hazır — indir ve paylaş!',
    posterReminder: '📸 Aylık görev: adımlarını yakala ve ilerleme posterini oluştur (📸 düğmesi).',
    museumDoor: 'Eko-Manifesto Müzesi', teamSoon: 'Takım inovasyon locası · yakında'
  },
  ro: {
    motto: '🌿💧 Acțiuni Verzi pentru Viitor Albastru · Fiecare Picătură Contează',
    online: 'online', onlineNow: (n) => `${n} exploratori online acum`,
    people: '👥 Online', chat: '💬 Chat', qa: '❓ Întrebări', send: 'Trimite', close: 'Închide',
    chatPh: 'Scrie o idee verde–albastră… (doar prenumele)', chatEmpty: 'Niciun mesaj încă — salută școlile partenere! 👋',
    safety: '🛡️ Doar prenume + inițială. Fără telefon, e-mail sau linkuri. Profesorii moderează.',
    ask: 'Întreabă', askPh: 'Întreabă despre apă circulară, Pactul Verde/Albastru sau portal…', answerPh: 'Scrie un răspuns…', reply: 'Răspunde',
    qaEmpty: 'Nicio întrebare încă. Pune-o pe prima!', aiBtn: '💧 Întreabă Eco-Drop AI', aiThinking: 'Eco-Drop se gândește…',
    answers: (n) => `${n} răspunsuri`, you: 'tu', hide: 'Ascunde', guest: 'Oaspete',
    guestBtn: '👤 Continuă ca oaspete', autoEnter: (s) => `Intrare automată în eco-lume în ${s}s…`, autoPaused: 'Intrarea automată e oprită — completează pașaportul și apasă Intră.',
    required: 'obligatoriu', exitEntry: 'Închide și explorează',
    back: '◀ Înapoi', next: 'Înainte ▶', step: 'Pas',
    rankBtn: '🏆 Clasament', rankSchools: 'Școli', rankExplorers: 'Exploratori', fullRank: 'Deschide clasamentul complet',
    visitLog: '📊 Jurnal vizitatori', visitLogTitle: 'Jurnal live al vizitatorilor', totalVisits: 'vizite totale', today: 'azi', explorers: 'exploratori',
    firstSeen: 'prima vizită', lastSeen: 'văzut ultima dată', visits: 'vizite', last14: 'Vizite în ultimele 14 zile',
    mapTitle: '🗺️ Harta live a exploratorilor', mapOnline: 'online', mapVisitors: 'vizitatori',
    countries: { TR: 'Turcia', RO: 'România', UA: 'Ucraina', INT: 'Internațional' },
    tickerLive: 'LIVE', tickerEmpty: 'Plantează în Grădina de ploaie sau adaugă o idee — apare live!',
    justNow: 'acum', minAgo: (m) => `acum ${m} min`, hAgo: (h) => `acum ${h} h`,
    demoMini: '▶ Cum se folosește portalul', unmute: '🔊 Sunet', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Posterul lunar de progres', posterCardDesc: 'Lunar: capturează fiecare pas și creează un poster A4 pentru parteneri.',
    posterBtn: '📸 Poster', posterTitle: 'Posterul meu lunar de progres', posterHint: 'Mergi la fiecare pas, apasă „Capturează pasul”, apoi „Creează posterul” și distribuie pe Padlet / TwinSpace.',
    capture: '📸 Capturează pasul', make: '🖼️ Creează posterul', download: '⬇ Descarcă posterul', clear: 'Șterge', shots: 'pași capturați',
    noShots: 'Niciun pas capturat luna aceasta.', captured: '📸 Pas capturat!', posterReady: 'Posterul e gata — descarcă și distribuie!',
    posterReminder: '📸 Sarcina lunii: capturează pașii și creează posterul (butonul 📸).',
    museumDoor: 'Muzeul Eco-Manifest', teamSoon: 'Lounge de inovare · în curând'
  },
  uk: {
    motto: '🌿💧 Зелені дії для блакитного майбутнього · Кожна крапля важлива',
    online: 'онлайн', onlineNow: (n) => `Зараз онлайн: ${n}`,
    people: '👥 Онлайн', chat: '💬 Чат', qa: '❓ Питання', send: 'Надіслати', close: 'Закрити',
    chatPh: 'Напиши зелено-блакитну ідею… (лише ім’я)', chatEmpty: 'Ще немає повідомлень — привітай школи-партнери! 👋',
    safety: '🛡️ Лише ім’я + ініціал. Без телефонів, e-mail чи посилань. Вчителі модерують.',
    ask: 'Запитати', askPh: 'Запитай про воду, Зелену/Блакитну угоду чи портал…', answerPh: 'Напиши відповідь…', reply: 'Відповісти',
    qaEmpty: 'Питань ще немає. Постав перше!', aiBtn: '💧 Запитати Еко-Краплю ШІ', aiThinking: 'Еко-Крапля думає…',
    answers: (n) => `${n} відповідей`, you: 'ти', hide: 'Сховати', guest: 'Гість',
    guestBtn: '👤 Продовжити як гість', autoEnter: (s) => `Автовхід в еко-світ через ${s} с…`, autoPaused: 'Автовхід призупинено — заповни паспорт і натисни Увійти.',
    required: 'обов’язково', exitEntry: 'Закрити й досліджувати',
    back: '◀ Назад', next: 'Далі ▶', step: 'Крок',
    rankBtn: '🏆 Рейтинг', rankSchools: 'Школи', rankExplorers: 'Дослідники', fullRank: 'Відкрити повний рейтинг',
    visitLog: '📊 Журнал відвідувачів', visitLogTitle: 'Живий журнал відвідувачів', totalVisits: 'усього візитів', today: 'сьогодні', explorers: 'дослідників',
    firstSeen: 'перший візит', lastSeen: 'востаннє', visits: 'візити', last14: 'Візити за 14 днів',
    mapTitle: '🗺️ Жива мапа дослідників', mapOnline: 'онлайн', mapVisitors: 'відвідувачів',
    countries: { TR: 'Туреччина', RO: 'Румунія', UA: 'Україна', INT: 'Міжнародні' },
    tickerLive: 'НАЖИВО', tickerEmpty: 'Посади рослину в Дощовому саду або додай ідею — її побачать усі!',
    justNow: 'щойно', minAgo: (m) => `${m} хв тому`, hAgo: (h) => `${h} год тому`,
    demoMini: '▶ Як користуватися порталом', unmute: '🔊 Звук', mute: '🔇', enlarge: '⛶',
    posterCardTitle: '📸 Щомісячний постер прогресу', posterCardDesc: 'Щомісяця фіксуй кроки та створюй постер A4 для партнерів.',
    posterBtn: '📸 Постер', posterTitle: 'Мій щомісячний постер прогресу', posterHint: 'Перейди до кроку, натисни «Зафіксувати крок», потім «Створити постер» і поділися на Padlet / TwinSpace.',
    capture: '📸 Зафіксувати крок', make: '🖼️ Створити постер', download: '⬇ Завантажити постер', clear: 'Очистити', shots: 'зафіксовано кроків',
    noShots: 'Цього місяця ще немає кроків.', captured: '📸 Крок зафіксовано!', posterReady: 'Постер готовий — завантаж і поділися!',
    posterReminder: '📸 Завдання місяця: фіксуй кроки та створи постер (кнопка 📸).',
    museumDoor: 'Музей Еко-Маніфесту', teamSoon: 'Командна лабораторія · незабаром'
  }
};

// Eco-Manifesto Museum texts: Water, Energy, Materials & Careers
export const MANIFESTO_TEXT = {
  en: {
    title: '🏛️ Eco-Manifesto Museum', sub: 'From linear waste to green–blue regeneration across four pillars',
    intro: 'Walk the 360° ring around the Eco-Cycle Hub. Each mural contrasts waste and pollution (left) with circular green–blue vocational solutions (right). Outer team innovation lounges are coming soon.',
    topics: {
      water: ['WATER', 'Leaking pipes and waste drain dry rivers. Circular rainwater canals and smart sensors protect every drop from mountains to seas.', 'Which school water leak or waste habit could you measure first?'],
      energy: ['ENERGY', 'Heavy smoke warms and pollutes our sky. Rooftop solar arrays and coastal wind turbines power clean vocational campuses.', 'Where could your school save electricity this week?'],
      materials: ['MATERIALS', 'Linear disposal piles plastics and e-waste. Circular repair labs and upcycling give materials a durable second life.', 'Which discarded item could become a useful classroom prototype?'],
      careers: ['CAREERS', 'Old industrial silos ignored nature. Future green–blue engineers, ocean scientists and rain-garden architects build together.', 'Which green–blue job role fits your curiosity best?']
    },
    soon: '🤝 Outer circle: team innovation lounges — coming soon for mixed TR·RO·UA teamwork.'
  },
  tr: {
    title: '🏛️ Eko-Manifesto Müzesi', sub: 'Doğrusal israftan dört sütunda yeşil–mavi yenilenmeye',
    intro: 'Eko-Döngü Merkezi’nin çevresindeki 360° halkada dolaş. Her duvar resminin solunda israf ve kirlilik, sağında döngüsel yeşil–mavi mesleki çözümler yer alır. En dış çemberde takım inovasyon locaları yakında açılacak.',
    topics: {
      water: ['SU', 'Sızdıran borular ve israf nehirleri kurutur. Döngüsel yağmur kanalları ve akıllı sensörler dağlardan denizlere her damlayı korur.', 'Okulunda ilk hangi su israfını ölçebilirsin?'],
      energy: ['ENERJİ', 'Yoğun duman gökyüzünü kirletir. Çatı güneş panelleri ve kıyı rüzgâr türbinleri temiz kampüsler kurar.', 'Bu hafta okulunda hangi elektrik tüketimini azaltabilirsin?'],
      materials: ['MALZEME', 'Tek kullanımlık tüketim plastik ve e-atık yığar. Tamir atölyeleri ve ileri dönüşüm malzemelere ikinci yaşam kazandırır.', 'Atık bir malzemeyi sınıfta hangi prototipe dönüştürürsün?'],
      careers: ['MESLEKLER', 'Eski sanayi doğayı görmezden geldi. Geleceğin yeşil–mavi mühendisleri ve okyanus bilimcileri birlikte üretir.', 'Hangi yeşil–mavi meslek ilgini en çok çekiyor?']
    },
    soon: '🤝 En dış çember: takım inovasyon locaları — yakında.'
  },
  ro: {
    title: '🏛️ Muzeul Eco-Manifest', sub: 'De la risipă la regenerare verde–albastră pe patru piloni',
    intro: 'Plimbă-te prin inelul de 360°. Fiecare mural arată risipa (stânga) și soluțiile circulare verzi–albastre (dreapta). Lounge-urile de inovare vin în curând.',
    topics: {
      water: ['APĂ', 'Conductele sparte secătuiesc râurile. Canalele circulare și senzorii protejează fiecare picătură.', 'Ce risipă de apă din școală ai măsura prima dată?'],
      energy: ['ENERGIE', 'Fumul poluează cerul. Panourile solare și turbinele eoliene alimentează campusuri curate.', 'Unde poate școala ta economisi electricitate?'],
      materials: ['MATERIALE', 'Aruncarea rapidă creează munți de deșeuri. Repararea și reciclarea creativă dau o a doua viață obiectelor.', 'Ce obiect aruncat poate deveni un prototip util?'],
      careers: ['CARIERE', 'Viitorii ingineri verzi–albaștri și cercetători marini construiesc împreună.', 'Ce carieră verde–albastră te atrage cel mai mult?']
    },
    soon: '🤝 Cercul exterior: lounge-uri de inovare — în curând.'
  },
  uk: {
    title: '🏛️ Музей Еко-Маніфесту', sub: 'Від марнотратства до зелено-блакитного відновлення',
    intro: 'Пройдися 360° кільцем навколо Еко-центру. Кожна панель показує марнотратство (ліворуч) і циркулярні рішення (праворуч).',
    topics: {
      water: ['ВОДА', 'Протікання виснажують річки. Циркулярні канали й сенсори бережуть кожну краплю.', 'Які втрати води у школі можна виміряти першими?'],
      energy: ['ЕНЕРГІЯ', 'Дим забруднює небо. Сонячні панелі й вітрові турбіни живлять чисті кампуси.', 'Де школа може заощадити електроенергію?'],
      materials: ['МАТЕРІАЛИ', 'Одноразовість накопичує сміття. Ремонт і апсайклінг дають речам друге життя.', 'Що можна перетворити на корисний прототип?'],
      careers: ['ПРОФЕСІЇ', 'Інженери зеленого й блакитного майбутнього працюють разом заради планети.', 'Яка професія майбутнього тебе надихає?']
    },
    soon: '🤝 Зовнішнє коло: командні лабораторії — незабаром.'
  }
};
