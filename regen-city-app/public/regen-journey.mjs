// STEMCYCLE G2B REGEN (Synthesis Cities) — isolated student journey data,
// localization (EN/TR/RO/UK), avatars, verified Padlet embeds & local-only progress.
// No server writes, no accounts, no credentials, no student data copied.

export const STORAGE_KEY = 'stemcycle-regen-journey-v1';

export const LANG_META = [
  { code: 'en', flag: '🇬🇧', name: 'English' },
  { code: 'tr', flag: '🇹🇷', name: 'Türkçe' },
  { code: 'ro', flag: '🇷🇴', name: 'Română' },
  { code: 'uk', flag: '🇺🇦', name: 'Українська' }
];

export const COUNTRIES = [
  { code: 'TR', flag: '🇹🇷', label: { en: 'Türkiye', tr: 'Türkiye', ro: 'Turcia', uk: 'Туреччина' } },
  { code: 'RO', flag: '🇷🇴', label: { en: 'Romania', tr: 'Romanya', ro: 'România', uk: 'Румунія' } },
  { code: 'UA', flag: '🇺🇦', label: { en: 'Ukraine', tr: 'Ukrayna', ro: 'Ucraina', uk: 'Україна' } },
  { code: 'INT', flag: '🌍', label: { en: 'International', tr: 'Uluslararası', ro: 'Internațional', uk: 'Міжнародний' } }
];

export const PARTNER_SCHOOLS = [
  { id: 'toki-kayasehir', country: 'TR', name: 'İstanbul TOKİ Kayaşehir Mesleki ve Teknik Anadolu Lisesi' },
  { id: 'silivri-yusuf-saribekir', country: 'TR', name: 'İstanbul Silivri Yusuf Sarıbekir Mesleki ve Teknik Anadolu Lisesi' },
  { id: 'canik-borsa-istanbul', country: 'TR', name: 'Samsun Canik Borsa İstanbul Anadolu Lisesi' },
  { id: 'partner-tr', country: 'TR', name: 'Türkiye STEMCYCLE Partner Vocational / High School' },
  { id: 'ltav-breaza', country: 'RO', name: 'Liceul Teoretic “Aurel Vlaicu”' },
  { id: 'partner-ro', country: 'RO', name: 'Romania STEMCYCLE Partner School' },
  { id: 'ripky-lyceum', country: 'UA', name: 'Ripky Lyceum of the Ripky Settlement Council' },
  { id: 'guest-school', country: 'INT', name: 'Guest / International Partner School' }
];

export function getSchool(nameOrId) {
  return PARTNER_SCHOOLS.find((s) => s.name === nameOrId || s.id === nameOrId) || PARTNER_SCHOOLS[0];
}

export const REGEN_AVATARS = [
  { id: 'drop', emoji: '💧', bg: ['#114b63', '#092634'], ring: '#67d8ff', label: { en: 'Blue Drop', tr: 'Mavi Damla', ro: 'Picătura Albastră', uk: 'Блакитна крапля' } },
  { id: 'sprout', emoji: '🌱', bg: ['#1a5136', '#0d2b1d'], ring: '#7ee6a6', label: { en: 'Green Sprout', tr: 'Yeşil Filiz', ro: 'Vlăstarul Verde', uk: 'Зелений паросток' } },
  { id: 'sensor', emoji: '📡', bg: ['#1b3f5e', '#0d2134'], ring: '#88c8ff', label: { en: 'Smart Sensor', tr: 'Akıllı Sensör', ro: 'Senzor Inteligent', uk: 'Розумний сенсор' } },
  { id: 'cycle', emoji: '♻️', bg: ['#164f47', '#0b2925'], ring: '#75e8cf', label: { en: 'Circular Gear', tr: 'Döngüsel Çark', ro: 'Roată Circulară', uk: 'Циркулярне коло' } },
  { id: 'rain', emoji: '🌧️', bg: ['#224561', '#102333'], ring: '#9ad5ff', label: { en: 'Rain Cloud', tr: 'Yağmur Bulutu', ro: 'Norul de Ploaie', uk: 'Дощова хмара' } },
  { id: 'builder', emoji: '🏛️', bg: ['#4a4224', '#262111'], ring: '#e8c97a', label: { en: 'Eco Architect', tr: 'Eko Mimar', ro: 'Arhitect Eco', uk: 'Екоархітектор' } },
  { id: 'scientist', emoji: '🔬', bg: ['#2f3863', '#161b33'], ring: '#a6baff', label: { en: 'Water Scientist', tr: 'Su Bilimci', ro: 'Cercetător al Apei', uk: 'Дослідник води' } },
  { id: 'guardian', emoji: '🌍', bg: ['#154b4d', '#092628'], ring: '#77ebd6', label: { en: 'Blue Guardian', tr: 'Mavi Koruyucu', ro: 'Gardianul Albastru', uk: 'Блакитний охоронець' } }
];

export const ROLES = [
  { id: 'detective', icon: '💧', label: { en: 'Water Detective', tr: 'Su Dedektifi', ro: 'Detectiv al Apei', uk: 'Детектив води' } },
  { id: 'engineer', icon: '📡', label: { en: 'Sensor Engineer', tr: 'Sensör Mühendisi', ro: 'Inginer Senzori', uk: 'Інженер сенсорів' } },
  { id: 'designer', icon: '♻️', label: { en: 'Circular Designer', tr: 'Döngüsel Tasarımcı', ro: 'Designer Circular', uk: 'Циркулярний дизайнер' } },
  { id: 'architect', icon: '🌿', label: { en: 'Nature Architect', tr: 'Doğa Mimarı', ro: 'Arhitect al Naturii', uk: 'Архітектор природи' } }
];

// Verified HTTP 200 /embed/ Padlet boards from existing REGEN sources.
// Padlet content is read-only embedded live; no student data is copied or stored here.
export const PADLET_BOARDS = [
  {
    key: 'hub',
    boardUrl: 'https://padlet.com/thegreenactstobluefuture/1-stemcycle-g2b-regen-the-green-acts-to-blue-futures-project-s023f3o6fjczs6nxhiqg',
    embedUrl: 'https://padlet.com/embed/s023f3o6fjczs6nxhiqg',
    label: {
      en: 'Project Hub',
      tr: 'Proje Merkezi',
      ro: 'Centrul Proiectului',
      uk: 'Центр проєкту'
    },
    desc: {
      en: 'Main STEMCYCLE-G2B REGEN project hub, overview, and partner guidance.',
      tr: 'Ana STEMCYCLE-G2B REGEN proje merkezi, genel bakış ve ortak yönergeleri.',
      ro: 'Centrul principal STEMCYCLE-G2B REGEN, prezentare și ghiduri pentru parteneri.',
      uk: 'Головний центр проєкту STEMCYCLE-G2B REGEN, огляд та рекомендації для партнерів.'
    }
  },
  {
    key: 'dec2026',
    boardUrl: 'https://padlet.com/thegreenactstobluefuture/7-december-2026-green-blue-foundations-regen-workline-activi-s023f22rrqg3o478izbi',
    embedUrl: 'https://padlet.com/embed/s023f22rrqg3o478izbi',
    label: {
      en: 'Dec 2026 · Foundations',
      tr: 'Aralık 2026 · Temeller',
      ro: 'Dec. 2026 · Fundamente',
      uk: 'Груд. 2026 · Основи'
    },
    desc: {
      en: 'December 2026 green-blue foundations and latest REGEN workline posts.',
      tr: 'Aralık 2026 yeşil-mavi temeller ve en güncel REGEN çalışma hattı paylaşımları.',
      ro: 'Fundamente verde-albastre din decembrie 2026 și cele mai noi postări REGEN.',
      uk: 'Зелено-блакитні основи грудня 2026 та найновіші публікації REGEN.'
    }
  },
  {
    key: 'nov2026',
    boardUrl: 'https://padlet.com/thegreenactstobluefuture/6-november-2026-project-launch-regen-workline-activities-s023f3xuawakad6clmmc',
    embedUrl: 'https://padlet.com/embed/s023f3xuawakad6clmmc',
    label: {
      en: 'Nov 2026 · Launch',
      tr: 'Kasım 2026 · Lansman',
      ro: 'Noi. 2026 · Lansare',
      uk: 'Лист. 2026 · Старт'
    },
    desc: {
      en: 'November 2026 project launch, logos, posters, career cards and Smart Water Guardian.',
      tr: 'Kasım 2026 proje lansmanı, logolar, afişler, meslek kartları ve Smart Water Guardian.',
      ro: 'Lansarea proiectului din noiembrie 2026, logo-uri, postere, fișe de carieră și aplicația Smart Water Guardian.',
      uk: 'Запуск проєкту у листопаді 2026, логотипи, постери, картки професій і Smart Water Guardian.'
    }
  },
  {
    key: 'oct2026',
    boardUrl: 'https://padlet.com/thegreenactstobluefuture/5-october-2026-partner-planning-regen-workline-activities-s023f3wgh20tqlbze3p7',
    embedUrl: 'https://padlet.com/embed/s023f3wgh20tqlbze3p7',
    label: {
      en: 'Oct 2026 · Planning',
      tr: 'Ekim 2026 · Planlama',
      ro: 'Oct. 2026 · Planificare',
      uk: 'Жовт. 2026 · Планування'
    },
    desc: {
      en: 'October 2026 partner planning and EU Code Week REGEN workline activities.',
      tr: 'Ekim 2026 ortak planlama ve EU Code Week REGEN çalışma hattı etkinlikleri.',
      ro: 'Planificarea partenerilor din octombrie 2026 și activitățile EU Code Week REGEN.',
      uk: 'Партнерське планування у жовтні 2026 та активності EU Code Week REGEN.'
    }
  },
  {
    key: 'sep2026',
    boardUrl: 'https://padlet.com/thegreenactstobluefuture/4-september-2026-preparation-quality-planning-regen-workline-s023f3ubm9pyrj1jy0ge',
    embedUrl: 'https://padlet.com/embed/s023f3ubm9pyrj1jy0ge',
    label: {
      en: 'Sep 2026 · Preparation',
      tr: 'Eylül 2026 · Hazırlık',
      ro: 'Sep. 2026 · Pregătire',
      uk: 'Вер. 2026 · Підготовка'
    },
    desc: {
      en: 'September 2026 preparation, quality planning, and initial partner alignment.',
      tr: 'Eylül 2026 hazırlık, kalite planlaması ve başlangıç ortak uyumu.',
      ro: 'Pregătirea și planificarea calității din septembrie 2026.',
      uk: 'Підготовка та планування якості у вересні 2026.'
    }
  }
];

// Coordinates mirrored directly from regen-metadata.json so the numbered map works
// immediately even before WebGL / GLB finishes loading.
export const FALLBACK_ZONES = [
  { index: 0, id: 'circular_water', hotspot: [-20, 1.85, 15] },
  { index: 1, id: 'smart_water', hotspot: [-22, 1.85, -26] },
  { index: 2, id: 'water_careers', hotspot: [0, 2.6, -9] },
  { index: 3, id: 'circular_materials', hotspot: [-15, 1.85, 25] },
  { index: 4, id: 'smart_irrigation', hotspot: [15, 1.85, 8] },
  { index: 5, id: 'rain_garden', hotspot: [30, 1.85, 20] },
  { index: 6, id: 'regenerative_building', hotspot: [23, 1.85, -27] }
];

export const ZONE_QUESTS = [
  {
    id: 'circular_water',
    index: 0,
    icon: '💧',
    padletKey: 'nov2026',
    relatedExhibitIds: ['stem-4142230302'],
    externalLinks: [
      {
        url: 'https://www.epa.gov/watersense/showerheads',
        label: { en: 'EPA WaterSense · Water efficiency', tr: 'EPA WaterSense · Su verimliliği', ro: 'EPA WaterSense · Eficiența apei', uk: 'EPA WaterSense · Ефективність води' }
      }
    ],
    waterFact: {
      en: 'Everyday habits matter: keeping clean drinking water separate from greywater and turning off a running tap cuts avoidable water waste.',
      tr: 'Günlük alışkanlıklar önemlidir: temiz içme suyunu gri sudan ayırmak ve akan musluğu kapatmak gereksiz su kaybını azaltır.',
      ro: 'Obiceiurile zilnice contează: separarea apei curate de apa gri și oprirea robinetului reduc risipa de apă.',
      uk: 'Щоденні звички важливі: розділення чистої та сірої води й вимкнення крана зменшують марні втрати води.'
    },
    activity: {
      isSimulation: true,
      prompt: {
        en: 'Quick water-flow decision: which action best follows circular water design?',
        tr: 'Hızlı su akışı kararı: hangi adım döngüsel su tasarımına en uygundur?',
        ro: 'Decizie rapidă privind fluxul apei: ce acțiune respectă cel mai bine designul circular?',
        uk: 'Швидке рішення щодо потоку води: яка дія найкраще відповідає циркулярному підходу?'
      },
      options: {
        en: [
          'Mix rainwater, tap water and dirty wastewater in one single pipe',
          'Separate clean water and greywater routes, and turn off the tap while brushing',
          'Keep the shower running while waiting without measuring flow'
        ],
        tr: [
          'Yağmur suyunu, musluk suyunu ve kirli atık suyu tek boruda birleştirmek',
          'Temiz su ile gri su yollarını ayırmak ve diş fırçalarken musluğu kapatmak',
          'Akış ölçmeden duşun boş yere akmasını beklemek'
        ],
        ro: [
          'Amestecarea apei de ploaie, de la robinet și uzate într-o singură țeavă',
          'Separarea traseelor de apă curată și gri și oprirea robinetului la periaj',
          'Lăsarea dușului deschis fără măsurarea consumului'
        ],
        uk: [
          'Змішати дощову, водопровідну та брудну воду в одній трубі',
          'Розділити шляхи чистої та сірої води й вимикати кран під час чищення зубів',
          'Залишати душ увімкненим без вимірювання витрат'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Think about separating clean and used water routes first, then reducing waste at the tap.',
        tr: 'Önce temiz ve kullanılmış su yollarını ayırmayı, sonra musluktaki israfı azaltmayı düşün.',
        ro: 'Gândește-te întâi la separarea traseelor de apă curată și uzată, apoi la reducerea risipei.',
        uk: 'Спочатку подумай про розділення чистої та використаної води, а потім — про зменшення втрат.'
      },
      success: {
        en: 'Correct! Clean and used water stay separate, and simple tap habits prevent daily waste.',
        tr: 'Doğru! Temiz ve kullanılmış su ayrı tutulur, basit musluk alışkanlıkları günlük israfı önler.',
        ro: 'Corect! Apa curată și cea uzată rămân separate, iar obiceiurile simple reduc risipa zilnică.',
        uk: 'Правильно! Чиста й використана вода залишаються розділеними, а прості звички зменшують втрати.'
      }
    },
    checklist: {
      en: ['Draw separate arrows for clean water and greywater', 'Mark one spot where water can be saved at school or home', 'Compare before/after estimates in a small table'],
      tr: ['Temiz su ve gri su için ayrı oklar çiz', 'Okulda veya evde su tasarrufu yapılabilecek bir noktayı işaretle', 'Öncesi/sonrası tahminlerini küçük bir tabloda karşılaştır'],
      ro: ['Desenează săgeți separate pentru apa curată și apa gri', 'Marchează un loc unde se poate economisi apă la școală sau acasă', 'Compară estimările înainte/după într-un tabel'],
      uk: ['Намалюй окремі стрілки для чистої та сірої води', 'Познач місце економії води у школі чи вдома', 'Порівняй оцінки до і після у невеликій таблиці']
    }
  },
  {
    id: 'smart_water',
    index: 1,
    icon: '📡',
    padletKey: 'oct2026',
    relatedExhibitIds: ['stem-4142230302'],
    externalLinks: [
      {
        url: 'https://www.unesco.org/en/days/science-peace-development',
        label: { en: 'UNESCO · World Science Day', tr: 'UNESCO · Dünya Bilim Günü', ro: 'UNESCO · Ziua Științei', uk: 'UNESCO · Всесвітній день науки' }
      },
      {
        url: 'https://script.google.com/macros/s/AKfycbzV4sq5ntz1lHqIALDSuvug6mAdY1JmdpNsXjAcUOgURFWgGCoWwSI8-cwB58HSMJm5Yw/exec',
        label: { en: 'REGEN Smart Water Guardian App', tr: 'REGEN Akıllı Su Koruyucusu Uygulaması', ro: 'Aplicația REGEN Smart Water Guardian', uk: 'Застосунок REGEN Smart Water Guardian' }
      }
    ],
    waterFact: {
      en: 'A trustworthy sensor dashboard always shows its unit, data source, timestamp, and whether values are SIMULATED or measured.',
      tr: 'Güvenilir bir sensör paneli her zaman birimini, veri kaynağını, zaman damgasını ve değerlerin BENZETİM mi yoksa gerçek ölçüm mü olduğunu gösterir.',
      ro: 'Un panou de senzori de încredere arată mereu unitatea, sursa datelor, ora și dacă valorile sunt SIMULATE sau măsurate real.',
      uk: 'Надійна панель сенсорів завжди показує одиниці, джерело даних, час і те, чи є значення ІМІТОВАНИМИ або реально виміряними.'
    },
    activity: {
      isSimulation: true,
      prompt: {
        en: 'SIMULATED tank sensor reads 28% (updated 09:15, demo dataset). What makes this dashboard honest and useful?',
        tr: 'BENZETİM depo sensörü %28 gösteriyor (güncelleme 09:15, örnek veri). Bu paneli dürüst ve yararlı yapan nedir?',
        ro: 'Senzorul SIMULAT arată 28% (actualizat 09:15, date demo). Ce face acest panou onest și util?',
        uk: 'ІМІТОВАНИЙ сенсор показує 28% (оновлено 09:15, демодані). Що робить цю панель чесною та корисною?'
      },
      options: {
        en: [
          'Hiding the timestamp and pretending simulated numbers are live lab results',
          'Labeling the data source, timestamp, unit, and clearly marking it as SIMULATED',
          'Showing only a green smiley face with no numbers or source'
        ],
        tr: [
          'Zaman bilgisini gizleyip benzetim sayılarını gerçek laboratuvar sonucu gibi göstermek',
          'Veri kaynağını, zamanını, birimini yazmak ve açıkça BENZETİM olarak etiketlemek',
          'Sayı veya kaynak olmadan yalnızca yeşil gülen yüz göstermek'
        ],
        ro: [
          'Ascunderea orei și prezentarea datelor simulate drept măsurători reale',
          'Afișarea sursei, orei, unității și marcarea clară ca date SIMULATE',
          'Afișarea doar a unei iconițe verzi fără numere sau sursă'
        ],
        uk: [
          'Приховати час і видавати імітовані числа за реальні лабораторні вимірювання',
          'Вказати джерело, час, одиниці та чітко позначити дані як ІМІТОВАНІ',
          'Показати лише зелений смайлик без чисел і джерела'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Look for transparency: source, timestamp, unit, and honest labeling of sample vs. real measurements.',
        tr: 'Şeffaflığa bak: kaynak, zaman, birim ve örnek ile gerçek ölçümün dürüstçe ayrılması.',
        ro: 'Caută transparența: sursa, ora, unitatea și diferența clară între date demo și reale.',
        uk: 'Зверни увагу на прозорість: джерело, час, одиниці та чесне розрізнення демо- і реальних даних.'
      },
      success: {
        en: 'Great! Honest labeling keeps digital twins scientific and prevents misleading claims.',
        tr: 'Harika! Dürüst etiketleme dijital ikizleri bilimsel kılar ve yanıltıcı iddiaları önler.',
        ro: 'Excelent! Etichetarea onestă păstrează modelele digitale riguroase și corecte.',
        uk: 'Чудово! Чесне маркування робить цифрові двійники науково надійними.'
      }
    },
    checklist: {
      en: ['Define what the water sensor measures and its unit', 'Add a clear alert rule (IF level < 30% THEN notify)', 'Label sample/simulated values separately from real tests'],
      tr: ['Su sensörünün neyi hangi birimde ölçtüğünü tanımla', 'Açık bir uyarı kuralı ekle (EĞER seviye < %30 İSE uyar)', 'Örnek/benzetim verilerini gerçek ölçümden ayrı etiketle'],
      ro: ['Definește ce măsoară senzorul și unitatea', 'Adaugă o regulă clară de alertă (DACĂ nivel < 30% ATUNCI notifică)', 'Etichetează datele simulate separat de testele reale'],
      uk: ['Визнач, що вимірює сенсор і в яких одиницях', 'Додай чітке правило сповіщення (ЯКЩО рівень < 30% ТО сповістити)', 'Відокрем імітовані дані від реальних випробувань']
    }
  },
  {
    id: 'water_careers',
    index: 2,
    icon: '👩‍🔧',
    padletKey: 'nov2026',
    relatedExhibitIds: ['stem-4141783933'],
    externalLinks: [],
    waterFact: {
      en: 'Engineers, designers, researchers and citizens each bring a different skill to protecting water in green-blue cities.',
      tr: 'Mühendisler, tasarımcılar, araştırmacılar ve yurttaşlar yeşil-mavi şehirlerde suyu korumak için farklı beceriler katar.',
      ro: 'Inginerii, designerii, cercetătorii și cetățenii aduc competențe diferite pentru protejarea apei în orașe.',
      uk: 'Інженери, дизайнери, дослідники та громадяни вносять різні навички у захист води в містах.'
    },
    activity: {
      isSimulation: false,
      prompt: {
        en: 'A school sink has a slow leak. Which team role sequence solves it most effectively?',
        tr: 'Okuldaki bir lavaboda yavaş bir sızıntı var. Hangi ekip adımı bunu en etkili çözer?',
        ro: 'O chiuvetă de la școală picură încet. Ce succesiune de roluri rezolvă problema cel mai eficient?',
        uk: 'У шкільній раковині є повільне протікання. Яка послідовність кроків команди найефективніша?'
      },
      options: {
        en: [
          'Ignore the leak until the tank is completely empty',
          'Identify & measure the leak, design a safe fix, and test the result as a team',
          'Post a poster without checking or repairing the faucet'
        ],
        tr: [
          'Depo tamamen boşalana kadar sızıntıyı görmezden gelmek',
          'Sızıntıyı tespit edip ölçmek, güvenli çözüm tasarlamak ve sonucu ekipçe test etmek',
          'Musluğu kontrol etmeden veya tamir etmeden yalnızca afiş asmak'
        ],
        ro: [
          'Ignorarea scurgerii până se golește complet rezervorul',
          'Identificarea și măsurarea scurgerii, proiectarea reparației și testarea în echipă',
          'Lipirea unui afiș fără verificarea robinetului'
        ],
        uk: [
          'Ігнорувати протікання, доки бак не спорожніє',
          'Виявити й виміряти втрату, розробити безпечне рішення та перевірити результат командою',
          'Повісити постер без перевірки чи ремонту крана'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Remember the engineering cycle: identify → measure → redesign → test impact.',
        tr: 'Mühendislik döngüsünü hatırla: tespit et → ölç → iyileştir → etkisini test et.',
        ro: 'Amintește-ți ciclul ingineresc: identifică → măsoară → îmbunătățește → testează.',
        uk: 'Пригадай інженерний цикл: виявити → виміряти → удосконалити → перевірити.'
      },
      success: {
        en: 'Spot on! Measurement, technical design and teamwork turn awareness into real solutions.',
        tr: 'Çok iyi! Ölçüm, teknik tasarım ve ekip çalışması farkındalığı gerçek çözümlere dönüştürür.',
        ro: 'Exact! Măsurarea, designul tehnic și munca în echipă transformă ideile în soluții reale.',
        uk: 'Точно! Вимірювання, технічний дизайн і командна робота перетворюють ідеї на реальні рішення.'
      }
    },
    checklist: {
      en: ['Pick one green-blue profession connected to water', 'List 2 skills it uses to solve a real school problem', 'Add a reliable source or teacher/career example credit'],
      tr: ['Suyla ilgili bir yeşil-mavi meslek seç', 'Gerçek bir okul sorununu çözmek için kullandığı 2 beceriyi yaz', 'Güvenilir bir kaynak veya öğretmen/meslek örneği belirt'],
      ro: ['Alege o profesie verde-albastră legată de apă', 'Scrie 2 abilități folosite pentru o problemă reală din școală', 'Adaugă o sursă de încredere sau creditul exemplului'],
      uk: ['Обери одну зелено-блакитну професію, пов’язану з водою', 'Запиши 2 навички для розв’язання шкільної проблеми', 'Додай надійне джерело або посилання на приклад']
    }
  },
  {
    id: 'circular_materials',
    index: 3,
    icon: '♻️',
    padletKey: 'hub',
    relatedExhibitIds: [],
    externalLinks: [],
    waterFact: {
      en: 'Every manufactured object carries "hidden water" used to produce it. Repairing and reusing saves both material and water.',
      tr: 'Üretilen her nesne üretiminde kullanılan "gizli suyu" taşır. Tamir ve yeniden kullanım hem malzemeyi hem suyu korur.',
      ro: 'Fiecare obiect poartă „apă ascunsă” din producție. Repararea și reutilizarea salvează atât materiale, cât și apă.',
      uk: 'Кожен виріб містить «приховану воду», витрачену на виробництво. Ремонт і повторне використання економлять і матеріали, і воду.'
    },
    activity: {
      isSimulation: false,
      prompt: {
        en: 'A plastic container in the school lab has a cracked lid. What is the most circular choice?',
        tr: 'Okul laboratuvarındaki bir plastik kabın kapağı çatlamış. En döngüsel seçim hangisidir?',
        ro: 'Un recipient din plastic are capacul crăpat. Care este cea mai circulară alegere?',
        uk: 'У шкільній лабораторії тріснула кришка пластикового контейнера. Яке рішення найбільш циркулярне?'
      },
      options: {
        en: [
          'Throw away the whole container and buy a brand-new set immediately',
          'Check durability & safety, repair the lid or reuse the container for a new safe task',
          'Burn the container outdoors after class'
        ],
        tr: [
          'Kabın tamamını çöpe atıp hemen yeni bir set almak',
          'Dayanıklılık ve güvenliği kontrol edip kapağı onarmak veya kabı güvenli yeni bir amaçla kullanmak',
          'Dersten sonra kabı dışarıda yakmak'
        ],
        ro: [
          'Aruncarea întregului recipient și cumpărarea unui set nou',
          'Verificarea siguranței, repararea capacului sau reutilizarea pentru un nou scop sigur',
          'Arderea recipientului în aer liber'
        ],
        uk: [
          'Викинути весь контейнер і одразу купити новий набір',
          'Перевірити безпеку, полагодити кришку або використати контейнер для нового безпечного завдання',
          'Спалити контейнер надворі після уроку'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Always try repair and safe reuse first before replacing an item.',
        tr: 'Bir ürünü değiştirmeden önce her zaman onarım ve güvenli yeniden kullanımı dene.',
        ro: 'Încearcă întotdeauna repararea și reutilizarea sigură înainte de înlocuire.',
        uk: 'Завжди спочатку пробуй ремонт і безпечне повторне використання перед заміною.'
      },
      success: {
        en: 'Nice! Extending a material’s life keeps resources in circulation and cuts hidden water waste.',
        tr: 'Güzel! Malzemenin ömrünü uzatmak kaynakları döngüde tutar ve gizli su israfını azaltır.',
        ro: 'Bravo! Prelungirea vieții materialelor menține resursele în circuit și economisește apă.',
        uk: 'Чудово! Подовження життя матеріалів зберігає ресурси в обігу та економить воду.'
      }
    },
    checklist: {
      en: ['List the original material and why it was discarded', 'Sketch a safe repair, reuse or upcycle redesign', 'Compare before vs. after durability and usefulness'],
      tr: ['Orijinal malzemeyi ve neden ayrıldığını yaz', 'Güvenli bir onarım, yeniden kullanım veya ileri dönüşüm taslağı çiz', 'Öncesi ve sonrası dayanıklılık/işlevselliği karşılaştır'],
      ro: ['Notează materialul original și motivul înlocuirii', 'Schițează o reparare, reutilizare sau transformare sigură', 'Compară durabilitatea înainte și după'],
      uk: ['Опиши початковий матеріал і причину списання', 'Накресли безпечний ремонт, повторне використання або апсайклінг', 'Порівняй міцність і користь до та після']
    }
  },
  {
    id: 'smart_irrigation',
    index: 4,
    icon: '🌱',
    padletKey: 'hub',
    relatedExhibitIds: [],
    externalLinks: [],
    waterFact: {
      en: 'Watering plants by fixed timer wastes water when soil is already moist or rain is coming; moisture-based checks need real measurements.',
      tr: 'Toprak zaten nemliyken veya yağmur beklenirken sabit zamanlayıcıyla sulamak suyu boşa harcar; nem odaklı karar ölçüm ister.',
      ro: 'Udarea după un program fix risipește apă când solul e deja umed sau urmează ploaia; verificarea reală este esențială.',
      uk: 'Полив за фіксованим таймером марнує воду, коли ґрунт уже вологий або очікується дощ; потрібні реальні вимірювання.'
    },
    activity: {
      isSimulation: true,
      prompt: {
        en: 'SIMULATED garden check: soil moisture is 72% (wet) and rain is forecast within 3 hours. What should smart irrigation do?',
        tr: 'BENZETİM bahçe kontrolü: toprak nemi %72 (nemli) ve 3 saat içinde yağmur bekleniyor. Akıllı sulama ne yapmalı?',
        ro: 'Verificare SIMULATĂ: umiditatea solului este 72% și se anunță ploaie în 3 ore. Ce trebuie să facă irigarea inteligentă?',
        uk: 'ІМІТОВАНА перевірка саду: вологість ґрунту 72% (вологий), за 3 години прогнозується дощ. Що має зробити розумне зрошення?'
      },
      options: {
        en: [
          'Run sprinklers on full power for 30 minutes anyway',
          'Pause irrigation now, re-check soil moisture after the rain, and log water saved',
          'Turn off sensors permanently and stop recording data'
        ],
        tr: [
          'Yine de fıskiyeleri 30 dakika tam güçte çalıştırmak',
          'Sulamayı durdurmak, yağmurdan sonra nemi yeniden ölçmek ve tasarruf edilen suyu kaydetmek',
          'Sensörleri kalıcı kapatıp veri kaydını bırakmak'
        ],
        ro: [
          'Pornirea aspersoarelor la capacitate maximă timp de 30 minute',
          'Oprirea udării acum, reverificarea solului după ploaie și notarea apei economisite',
          'Dezactivarea definitivă a senzorilor'
        ],
        uk: [
          'Все одно увімкнути розбризкувачі на повну потужність на 30 хвилин',
          'Призупинити полив, перевірити вологість після дощу та записати зекономлену воду',
          'Назавжди вимкнути сенсори й припинити записи'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Compare soil moisture + weather forecast before opening any valve.',
        tr: 'Vanayı açmadan önce toprak nemi ile hava tahminini birlikte değerlendir.',
        ro: 'Compară umiditatea solului cu prognoza meteo înainte de a deschide supapa.',
        uk: 'Порівняй вологість ґрунту та прогноз погоди перед відкриттям клапана.'
      },
      success: {
        en: 'Well done! Pausing during wet conditions and logging measurements avoids guesswork.',
        tr: 'Harika! Nemli koşullarda sulamayı bekletip ölçüm tutmak tahmine dayalı israfı önler.',
        ro: 'Foarte bine! Pauza când solul e umed și măsurarea exactă evită risipa.',
        uk: 'Чудово! Пауза у вологу погоду й облік вимірювань запобігають втратам води.'
      }
    },
    checklist: {
      en: ['Compare two watering settings (fixed timer vs. soil moisture)', 'Note which sensors/weather inputs your model needs', 'Report actual measured volume honestly (or label as demo)'],
      tr: ['İki sulama ayarını karşılaştır (sabit zamanlayıcı / toprak nemi)', 'Modelinin hangi sensör ve hava verilerine ihtiyaç duyduğunu yaz', 'Ölçülen gerçek su miktarını dürüstçe raporla (veya örnek olarak etiketle)'],
      ro: ['Compară două setări (temporizator fix vs. umiditatea solului)', 'Notează datele de senzori și meteo necesare', 'Raportează cinstit volumul măsurat (sau etichetează ca demo)'],
      uk: ['Порівняй два режими поливу (таймер / вологість ґрунту)', 'Вкажи потрібні дані сенсорів і погоди', 'Чесно занотуй виміряний об’єм води (або познач як демо)']
    }
  },
  {
    id: 'rain_garden',
    index: 5,
    icon: '🌧️',
    padletKey: 'hub',
    relatedExhibitIds: [],
    externalLinks: [],
    waterFact: {
      en: 'Permeable soil layers and native plants slow heavy rainwater runoff, reduce flooding, and help filter water into the ground.',
      tr: 'Geçirgen toprak katmanları ve yerel bitkiler yoğun yağmur akışını yavaşlatır, taşkın riskini azaltır ve suyun toprağa süzülmesine yardımcı olur.',
      ro: 'Straturile permeabile și plantele locale încetinesc scurgerea ploii, reduc inundațiile și ajută filtrarea apei în sol.',
      uk: 'Водопроникні шари ґрунту та місцеві рослини сповільнюють дощовий стік, зменшують підтоплення й очищують воду.'
    },
    activity: {
      isSimulation: false,
      prompt: {
        en: 'Heavy rain falls on a schoolyard. Which surface design manages stormwater best?',
        tr: 'Okul bahçesine yoğun yağmur yağıyor. Hangi yüzey tasarımı yağmur suyunu en iyi yönetir?',
        ro: 'Plouă torențial în curtea școlii. Ce suprafață gestionează cel mai bine apa de ploaie?',
        uk: 'На шкільне подвір’я ллє сильний дощ. Який дизайн поверхні найкраще керує дощовою водою?'
      },
      options: {
        en: [
          '100% sealed concrete with no green pockets or soil layers',
          'Permeable gravel/soil layers planted with local moisture-tolerant plants',
          'Covering every drain and soil bed with plastic sheeting'
        ],
        tr: [
          'Hiç yeşil alan veya toprak katmanı olmayan tamamen kapalı beton',
          'Neme dayanıklı yerel bitkilerle kaplı geçirgen çakıl ve toprak katmanları',
          'Tüm giderleri ve toprak yataklarını plastik örtüyle kapatmak'
        ],
        ro: [
          'Beton 100% impermeabil fără spații verzi',
          'Straturi permeabile de pietriș și sol cu plante locale tolerate la umiditate',
          'Acoperirea scurgerilor și a solului cu folie de plastic'
        ],
        uk: [
          '100% суцільний бетон без зелених зон і ґрунту',
          'Водопроникні шари гравію та ґрунту з місцевими вологолюбними рослинами',
          'Накриття всіх стоків і грядок пластиковою плівкою'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Let water soak in slowly through layered soil and plant roots rather than rushing off concrete.',
        tr: 'Suyun betondan hızla akması yerine toprak katmanları ve bitki köklerinden yavaşça süzülmesini sağla.',
        ro: 'Lasă apa să se infiltreze lent prin sol și rădăcini, nu să fugă pe beton.',
        uk: 'Дай воді повільно просочуватися крізь шари ґрунту та коріння, а не стікати з бетону.'
      },
      success: {
        en: 'Correct! Nature-based layers slow runoff, cool the yard and recharge groundwater safely.',
        tr: 'Doğru! Doğa temelli katmanlar akışı yavaşlatır, bahçeyi serinletir ve yeraltı suyunu destekler.',
        ro: 'Corect! Straturile naturale încetinesc scurgerea și ajută infiltrarea apei.',
        uk: 'Правильно! Природні шари сповільнюють стік і підтримують водний баланс.'
      }
    },
    checklist: {
      en: ['Label the soil, gravel and mulch layers in a section sketch', 'Name 1–2 suitable local plants for your climate', 'Record one test observation and one limitation of your model'],
      tr: ['Kesit çiziminde toprak, çakıl ve malç katmanlarını etiketle', 'İklimine uygun 1–2 yerel bitki adı yaz', 'Modelinin bir test gözlemini ve bir sınırlamasını kaydet'],
      ro: ['Etichetează straturile de sol, pietriș și mulci într-o secțiune', 'Numește 1–2 plante locale potrivite', 'Notează o observație și o limitare a machetei'],
      uk: ['Підпиши шари ґрунту, гравію та мульчі на схемі розрізу', 'Назви 1–2 місцеві рослини для свого клімату', 'Запиши одне спостереження та одне обмеження моделі']
    }
  },
  {
    id: 'regenerative_building',
    index: 6,
    icon: '🏛️',
    padletKey: 'nov2026',
    relatedExhibitIds: ['stem-4125926168', 'stem-4125927084'],
    externalLinks: [],
    waterFact: {
      en: 'A regenerative building connects all districts — rainwater, circular materials, habitats and sensors — and always passes safety and feasibility checks.',
      tr: 'Yenileyici bir bina tüm bölgeleri — yağmur suyu, döngüsel malzeme, habitat ve sensörleri — birleştirir ve güvenlik/uygulanabilirlik kontrolünden geçer.',
      ro: 'O clădire regenerativă conectează toate cartierele — apă de ploaie, materiale circulare, habitate și senzori — cu verificări de siguranță.',
      uk: 'Відновлювальна будівля поєднує всі райони — дощову воду, матеріали, біорізноманіття й сенсори — із перевіркою безпеки.'
    },
    activity: {
      isSimulation: false,
      prompt: {
        en: 'Your team proposes adding a green roof + rainwater tank to a school concept. What step must happen alongside the creative design?',
        tr: 'Ekibin bir okul konseptine yeşil çatı ve yağmur suyu deposu eklemeyi öneriyor. Yaratıcı tasarımla birlikte hangi adım mutlaka yapılmalı?',
        ro: 'Echipa ta propune un acoperiș verde și un rezervor de ploaie. Ce pas trebuie făcut obligatoriu alături de design?',
        uk: 'Команда пропонує зелений дах і бак для дощової води. Який крок обов’язковий поруч із творчим дизайном?'
      },
      options: {
        en: [
          'Skip structural safety checks because it is only an eco idea',
          'Check load safety, waterproofing, maintenance feasibility and label it as a design concept',
          'Claim exact energy and water savings before any real test exists'
        ],
        tr: [
          'Sadece çevre dostu bir fikir olduğu için güvenlik kontrollerini atlamak',
          'Taşıyıcı güvenliği, su yalıtımını, bakım uygulanabilirliğini kontrol etmek ve tasarım konsepti olarak etiketlemek',
          'Gerçek test olmadan kesin enerji ve su tasarrufu oranı iddia etmek'
        ],
        ro: [
          'Omiterea verificărilor de siguranță fiindcă este o idee ecologică',
          'Verificarea siguranței structurale, hidroizolației, întreținerii și marcarea ca prototip',
          'Declararea unor economii exacte înainte de orice test real'
        ],
        uk: [
          'Пропустити перевірку безпеки, бо це екологічна ідея',
          'Перевірити безпеку конструкції, гідроізоляцію, обслуговування та позначити як концепт',
          'Заявляти точні цифри економії без реальних випробувань'
        ]
      },
      correctIndex: 1,
      hint: {
        en: 'Honest concepts always verify safety/feasibility and never claim unmeasured performance.',
        tr: 'Dürüst tasarım konseptleri her zaman güvenlik/uygulanabilirliği kontrol eder ve ölçülmemiş sonuç iddia etmez.',
        ro: 'Conceptele oneste verifică mereu siguranța și nu pretind rezultate nemăsurate.',
        uk: 'Чесні концепти завжди перевіряють безпеку й не заявляють невиміряних результатів.'
      },
      success: {
        en: 'Excellent! Safe, feasible and honestly labeled designs unite all 7 REGEN districts.',
        tr: 'Mükemmel! Güvenli, uygulanabilir ve dürüstçe etiketlenmiş tasarımlar 7 REGEN bölgesini birleştirir.',
        ro: 'Excelent! Proiectele sigure și realist etichetate unesc toate cele 7 cartiere REGEN.',
        uk: 'Чудово! Безпечні, реалістичні й чесно позначені рішення об’єднують усі 7 районів REGEN.'
      }
    },
    checklist: {
      en: ['Connect at least 2 solutions from earlier zones (e.g. rainwater + sensors)', 'List 1 safety or maintenance check needed', 'Make each partner school’s contribution visible'],
      tr: ['Önceki bölgelerden en az 2 çözümü birleştir (örn. yağmur suyu + sensör)', 'Gerekli 1 güvenlik veya bakım kontrolünü yaz', 'Her ortak okulun katkısını görünür kıl'],
      ro: ['Conectează cel puțin 2 soluții din zonele anterioare', 'Notează 1 verificare de siguranță sau întreținere', 'Fă vizibilă contribuția fiecărei școli partenere'],
      uk: ['Поєднай щонайменше 2 рішення з попередніх зон', 'Запиши 1 перевірку безпеки чи обслуговування', 'Зроби внесок кожної школи-партнера видимим']
    }
  }
];

export const UI = {
  en: {
    entryBadge: 'STEMCYCLE G2B REGEN · 3D STUDENT JOURNEY',
    langHeading: 'Language / Dil',
    passportHeading: 'Student Passport (local browser only)',
    countryLabel: 'Country / Flag',
    nicknameLabel: 'Explorer nickname (first name + initial only)',
    nicknamePlaceholder: 'e.g. Ali K. or Maya P.',
    roleLabel: 'Team role',
    avatarLabel: 'Choose your character',
    enterBtn: 'Enter 3D City ↗',
    tourBtn: 'Guided Tour ▷',
    guestBtn: 'Continue as Guest',
    galleryBtn: 'Exhibition & Padlet ▣',
    privacyNote: 'Privacy-safe: nickname, role and progress stay only in this browser. No account, no email, no upload.',
    mapBtn: 'Numbered city map (01–07)',
    padletBtn: 'Padlet boards & posts (live)',
    exhibitionBtn: 'Saved exhibition highlights',
    audioBtn: 'Audio guide · EN / TR',
    xrBtn: 'VR / AR · Device support',
    progressLabel: 'Journey progress',
    zonesDone: 'zones',
    pointsLabel: 'pts',
    ranks: ['New Explorer', 'Water Observer', 'Circular Designer', 'Blue Future Ambassador'],
    step1: '1. Read & listen',
    step2: '2. Water activity',
    step3: '3. Team checklist & note',
    step4: '4. Padlet & 3D zone',
    markRead: 'I read / listened · +10 pts',
    readDone: '✓ Reading completed (+10)',
    simBadge: 'SIMULATED DATA · NOT A REAL MEASUREMENT',
    checkAnswer: 'Check answer · +20 pts',
    activityDone: '✓ Activity solved (+20)',
    tryAgain: 'Not quite — try again!',
    checklistBonus: 'Team checklist complete! +10 pts',
    checklistHint: 'Tick all 3 team planning steps to earn +10 bonus pts.',
    noteLabel: 'Local team draft note (saved only in this browser, never posted)',
    notePlaceholder: 'Write a quick idea for your team’s card or model…',
    saveNote: 'Save local draft',
    noteSaved: 'Local draft saved in this browser.',
    openBoardEmbed: 'Open live Padlet board here ▣',
    openBoardTab: 'Open board in new tab ↗',
    relatedWorks: 'Related saved highlights',
    externalRefs: 'Reference links (open in new tab)',
    go3D: 'Go to 3D zone ↗',
    nextZone: 'Next zone →',
    prevZone: '← Previous',
    backMap: 'Numbered map',
    nearestLabel: 'Nearest zone',
    distUnit: 'm',
    mapTitle: 'Numbered REGEN City Map',
    mapSubtitle: 'Follow route 01 → 07. Click any numbered zone to teleport in 3D or open its mission.',
    mapYou: 'You are here',
    mapLegendDone: 'Completed',
    mapLegendTodo: 'To explore',
    mapGo3D: 'Walk here in 3D',
    mapOpenTask: 'Open mission',
    padletTitle: 'REGEN Padlet Boards & Publications',
    padletNotice: 'Read-only live embed of verified project Padlet boards. Do not enter personal student details. If your browser blocks embedded content or requires sign-in, use the direct link below.',
    padletFallback: 'If the board looks blank or asks to sign in, open it in a new tab:',
    padletTabSaved: 'Saved exhibition ▣',
    padletFrameLoading: 'Loading live Padlet embed…',
    passportTitle: 'My REGEN Passport & Progress',
    passportEdit: 'Edit character & role',
    passportReset: 'Reset local progress',
    passportResetConfirm: 'Clear local nickname, score and drafts from this browser?',
    passportResetDone: 'Local progress reset.',
    passportStatsRead: 'Readings',
    passportStatsSolved: 'Activities',
    passportStatsChecks: 'Checklists',
    passportLocalOnly: 'All progress is stored locally in this browser (stemcycle-regen-journey-v1). It is not sent to any server or teacher.',
    openInPeaceverse: 'Go to PEACEVERSE ↗',
    treeLabLink: 'School Tree Lab ↗',
    docsLink: 'Documents & suggestion board ↗',
    controlsHint: 'WASD / arrows walk · Drag look · Click glowing signs or press E',
    welcomeTourToast: 'Guided tour started — press Walk anytime to explore freely.',
    vrNoteShort: 'VR / AR requires a compatible headset/phone and HTTPS. Not verified on physical headsets in automated checks.',
    googleBtn: 'Sign in with Google · Save Progress',
    googleBadge: 'Isolated preview',
    googleModalTitle: 'Google Sign-In (Isolated Preview)',
    googleModalNotice: 'This preview is NOT connected to a real Google account or Firebase project. No real email, token or password is sent. Live Google Sign-In requires authorizing sev84.github.io in Firebase Auth.',
    googleModalConfirm: 'Continue with demo Google profile',
    googleDemoName: 'Test Explorer G.',
    googleDemoEmail: 'test.student@example.invalid',
    authTabRegister: 'One-time register',
    authTabCode: 'Code & passcode',
    passcodeLabel: 'Passcode (4–16 chars, stored hashed locally)',
    passcodePlaceholder: 'e.g. 4821',
    codeInputLabel: 'Explorer code',
    codeInputPlaceholder: 'REGEN-TR-1234',
    registerBtn: 'Register & Enter 3D City ↗',
    codeLoginBtn: 'Sign In & Continue ↗',
    errShortName: 'Please enter at least 2 characters for your nickname.',
    errBadPasscode: 'Passcode must be between 4 and 16 characters.',
    errInvalidCreds: 'Explorer code or passcode did not match any local profile.',
    codeCreatedToast: 'Registered! Your Explorer Code:',
    returningTitle: 'Welcome back!',
    returningSub: 'Your saved character, role and progress were recognized in this browser.',
    returningContinue: 'Continue Where I Left Off ↗',
    returningEdit: 'Edit character / role',
    returningSwitch: 'Sign out / Switch user',
    signedOutToast: 'Signed out. Your profile stays saved locally for your next code login.',
    authModeGoogle: 'Google (Isolated preview)',
    authModeCode: 'Explorer Code',
    authModeGuest: 'Guest mode',
    explorerCodeLabel: 'Explorer Code',
    adminBtn: 'Admin',
    adminLoginTitle: 'Admin Login (Separate · Isolated)',
    adminLoginNotice: 'Admin mode is separated from student login and stored only in sessionStorage (clears when tab closes). No real credentials or server permissions exist in this preview.',
    adminGoogleBtn: 'Demo Coordinator Google Login (Isolated)',
    adminPinSetupHeading: 'Set temporary session PIN (no hardcoded password)',
    adminPinVerifyHeading: 'Enter session PIN',
    adminPinLabel: 'Temporary Admin PIN (4–16 chars)',
    adminPinBtn: 'Open Admin Panel',
    adminPinBad: 'PIN must be 4–16 characters.',
    adminPinWrong: 'Incorrect session PIN.',
    adminPanelTitle: 'REGEN Admin Panel (Isolated Preview)',
    adminPanelBanner: 'PREVIEW ONLY · All records shown below are mock/local browser data. No live server data, real student records or Firebase rules are modified.',
    adminExplorersHeading: 'Local / Test Explorers',
    adminNoExplorers: 'No registered local test explorers yet.',
    adminFocusHeading: 'Class Focus Zone (01–07)',
    adminFocusNone: 'No highlighted focus zone',
    adminFocusNoteLabel: 'Short local class note',
    adminFocusSave: 'Save focus setting',
    adminFocusSaved: 'Local class focus updated.',
    classFocusBadge: 'Focus',
    adminPadletHeading: 'Verified REGEN Padlet Boards (Read-only)',
    adminAccessHeading: 'New Access / Infrastructure Needed for Live Production',
    adminAccessItems: [
      'Authorize sev84.github.io (and preview domains) in Firebase Authentication Authorized Domains.',
      'Dedicated REGEN backend / Firestore database rules separated from PEACEVERSE student data.',
      'Server-verified Google ID tokens (Admin SDK) for cross-device Explorer Codes & teacher moderation.',
      'Real coordinator allowlist (verified email) instead of browser-only sessionStorage PIN.',
      'Privacy / KVKK-GDPR approval before storing any real student progress or nicknames online.'
    ],
    adminSignOut: 'Close Admin Session',
    adminClearTest: 'Clear Local Test Profiles',
    adminClearConfirm: 'Remove all isolated local test accounts and session from this browser?',
    adminClearedToast: 'Isolated local test profiles cleared.'
  },
  tr: {
    entryBadge: 'STEMCYCLE G2B REGEN · 3B ÖĞRENCİ YOLCULUĞU',
    langHeading: 'Dil / Language',
    passportHeading: 'Öğrenci Pasaportu (yalnız bu tarayıcıda)',
    countryLabel: 'Ülke / Bayrak',
    nicknameLabel: 'Keşif adı (yalnızca ad + soyad baş harfi)',
    nicknamePlaceholder: 'Örn. Deniz K. veya Ali T.',
    roleLabel: 'Takım rolü',
    avatarLabel: 'Karakterini seç',
    enterBtn: '3B Şehre Gir ↗',
    tourBtn: 'Rehberli Tur ▷',
    guestBtn: 'Misafir olarak devam et',
    galleryBtn: 'Sergi ve Padlet ▣',
    privacyNote: 'Gizlilik dostu: rumuz, rol ve ilerleme yalnızca bu tarayıcıda saklanır. Hesap, e-posta veya yükleme yok.',
    mapBtn: 'Numaralı şehir haritası (01–07)',
    padletBtn: 'Padlet panoları ve yayınlar (canlı)',
    exhibitionBtn: 'Kayıtlı sergi seçkisi',
    audioBtn: 'Sesli rehber · EN / TR',
    xrBtn: 'VR / AR · Cihaz desteği',
    progressLabel: 'Yolculuk ilerlemesi',
    zonesDone: 'bölge',
    pointsLabel: 'puan',
    ranks: ['Yeni Kâşif', 'Su Gözlemcisi', 'Döngüsel Tasarımcı', 'Mavi Gelecek Elçisi'],
    step1: '1. Oku ve dinle',
    step2: '2. Su etkinliği',
    step3: '3. Ekip kontrolü ve not',
    step4: '4. Padlet ve 3B bölge',
    markRead: 'Okudum / dinledim · +10 puan',
    readDone: '✓ Okuma tamamlandı (+10)',
    simBadge: 'BENZETİM VERİSİ · GERÇEK ÖLÇÜM DEĞİLDİR',
    checkAnswer: 'Yanıtı kontrol et · +20 puan',
    activityDone: '✓ Etkinlik tamamlandı (+20)',
    tryAgain: 'Henüz değil — ipucunu oku ve tekrar dene!',
    checklistBonus: 'Ekip kontrol listesi tamamlandı! +10 puan',
    checklistHint: 'Ek +10 puan için 3 ekip planlama adımını işaretle.',
    noteLabel: 'Yerel takım taslak notu (yalnız bu tarayıcıda tutulur, gönderilmez)',
    notePlaceholder: 'Takım kartınız veya modeliniz için kısa bir fikir yaz…',
    saveNote: 'Yerel taslağı kaydet',
    noteSaved: 'Yerel taslak bu tarayıcıda kaydedildi.',
    openBoardEmbed: 'Canlı Padlet panosunu burada aç ▣',
    openBoardTab: 'Panoyu yeni sekmede aç ↗',
    relatedWorks: 'İlgili kayıtlı eserler',
    externalRefs: 'Kaynak bağlantılar (yeni sekmede açılır)',
    go3D: '3B bölgeye git ↗',
    nextZone: 'Sonraki bölge →',
    prevZone: '← Önceki',
    backMap: 'Numaralı harita',
    nearestLabel: 'En yakın bölge',
    distUnit: 'm',
    mapTitle: 'Numaralı REGEN Şehir Haritası',
    mapSubtitle: '01 → 07 rotasını izle. 3B ışınlanmak veya görevi açmak için numaralı bir bölge seç.',
    mapYou: 'Buradasın',
    mapLegendDone: 'Tamamlandı',
    mapLegendTodo: 'Keşfedilecek',
    mapGo3D: '3B alanda git',
    mapOpenTask: 'Görevi aç',
    padletTitle: 'REGEN Padlet Panoları ve Yayınlar',
    padletNotice: 'Doğrulanmış proje Padlet panolarının salt okunur canlı gömülü görünümüdür. Öğrenci kişisel bilgisi girmeyin. Tarayıcınız gömülü içeriği engellerse veya oturum açma isterse aşağıdaki doğrudan bağlantıyı kullanın.',
    padletFallback: 'Pano boş görünürse veya giriş isterse yeni sekmede aç:',
    padletTabSaved: 'Kayıtlı sergi ▣',
    padletFrameLoading: 'Canlı Padlet gömülü görünümü yükleniyor…',
    passportTitle: 'REGEN Pasaportum ve İlerlemem',
    passportEdit: 'Karakter ve rolü düzenle',
    passportReset: 'Yerel ilerlemeyi sıfırla',
    passportResetConfirm: 'Bu tarayıcıdaki yerel rumuz, puan ve taslaklar temizlensin mi?',
    passportResetDone: 'Yerel ilerleme sıfırlandı.',
    passportStatsRead: 'Okuma',
    passportStatsSolved: 'Etkinlik',
    passportStatsChecks: 'Liste',
    passportLocalOnly: 'Tüm ilerleme yalnızca bu tarayıcıda (stemcycle-regen-journey-v1) tutulur. Hiçbir sunucuya veya öğretmene gönderilmez.',
    openInPeaceverse: 'PEACEVERSE’e geç ↗',
    treeLabLink: 'Okul Ağaç Laboratuvarı ↗',
    docsLink: 'Dokümanlar ve öneri panosu ↗',
    controlsHint: 'WASD / ok tuşları yürü · Sürükleyerek bak · Tabelaya tıkla veya E tuşuna bas',
    welcomeTourToast: 'Rehberli tur başladı — özgürce gezmek için istediğiniz an Yürü’ye basın.',
    vrNoteShort: 'VR / AR uyumlu gözlük/telefon ve HTTPS gerektirir. Otomatik testlerde fiziksel gözlükte doğrulanmadı.',
    googleBtn: 'Google ile Giriş Yap · İlerlemeyi Kaydet',
    googleBadge: 'İzole önizleme',
    googleModalTitle: 'Google ile Giriş (İzole Önizleme)',
    googleModalNotice: 'Bu önizleme gerçek bir Google hesabına veya Firebase projesine BAĞLI DEĞİLDİR. Gerçek e-posta, belirteç veya şifre gönderilmez. Canlı Google girişi için Firebase Auth’ta sev84.github.io alan adının yetkilendirilmesi gerekir.',
    googleModalConfirm: 'Örnek Google profiliyle devam et',
    googleDemoName: 'Test Kâşifi G.',
    googleDemoEmail: 'test.student@example.invalid',
    authTabRegister: 'Tek seferlik kayıt',
    authTabCode: 'Kod ve şifre',
    passcodeLabel: 'Şifre (4–16 karakter, yerel özetlenir)',
    passcodePlaceholder: 'Örn. 4821',
    codeInputLabel: 'Keşif kodu',
    codeInputPlaceholder: 'REGEN-TR-1234',
    registerBtn: 'Kaydol ve 3B Şehre Gir ↗',
    codeLoginBtn: 'Giriş Yap ve Devam Et ↗',
    errShortName: 'Lütfen en az 2 karakterlik bir keşif adı girin.',
    errBadPasscode: 'Şifre 4 ile 16 karakter arasında olmalıdır.',
    errInvalidCreds: 'Keşif kodu veya şifre bu tarayıcıdaki hiçbir profille eşleşmedi.',
    codeCreatedToast: 'Kayıt tamamlandı! Keşif kodun:',
    returningTitle: 'Tekrar hoş geldin!',
    returningSub: 'Kayıtlı karakterin, rolün ve ilerlemen bu tarayıcıda tanındı.',
    returningContinue: 'Kaldığım Yerden Devam Et ↗',
    returningEdit: 'Karakter / rol düzenle',
    returningSwitch: 'Çıkış yap / Kullanıcı değiştir',
    signedOutToast: 'Çıkış yapıldı. Profilin bir sonraki kodlu giriş için bu tarayıcıda saklanır.',
    authModeGoogle: 'Google (İzole önizleme)',
    authModeCode: 'Keşif Kodu',
    authModeGuest: 'Misafir modu',
    explorerCodeLabel: 'Keşif Kodu',
    adminBtn: 'Yönetici',
    adminLoginTitle: 'Yönetici Girişi (Ayrı · İzole)',
    adminLoginNotice: 'Yönetici modu öğrenci girişinden ayrıdır ve yalnızca sessionStorage’da tutulur (sekme kapanınca silinir). Bu önizlemede gerçek kimlik bilgisi veya sunucu yetkisi yoktur.',
    adminGoogleBtn: 'Örnek Koordinatör Google Girişi (İzole)',
    adminPinSetupHeading: 'Geçici oturum PIN’i belirle (sabit şifre yok)',
    adminPinVerifyHeading: 'Oturum PIN’ini gir',
    adminPinLabel: 'Geçici Yönetici PIN’i (4–16 karakter)',
    adminPinBtn: 'Yönetici Panelini Aç',
    adminPinBad: 'PIN 4–16 karakter arasında olmalıdır.',
    adminPinWrong: 'Oturum PIN’i hatalı.',
    adminPanelTitle: 'REGEN Yönetici Paneli (İzole Önizleme)',
    adminPanelBanner: 'YALNIZCA ÖNİZLEME · Aşağıdaki kayıtlar sahte/yerel tarayıcı verisidir. Canlı sunucu verisi, gerçek öğrenci kaydı veya Firebase kuralı değiştirilmez.',
    adminExplorersHeading: 'Yerel / Test Kâşifleri',
    adminNoExplorers: 'Henüz kayıtlı yerel test kâşifi yok.',
    adminFocusHeading: 'Sınıf Odak Bölgesi (01–07)',
    adminFocusNone: 'Vurgulu odak bölgesi yok',
    adminFocusNoteLabel: 'Kısa yerel sınıf notu',
    adminFocusSave: 'Odak ayarını kaydet',
    adminFocusSaved: 'Yerel sınıf odağı güncellendi.',
    classFocusBadge: 'Odak',
    adminPadletHeading: 'Doğrulanmış REGEN Padlet Panoları (Salt Okunur)',
    adminAccessHeading: 'Canlı Kullanım İçin Gereken Yeni Erişim / Altyapı',
    adminAccessItems: [
      'Firebase Authentication Authorized Domains listesine sev84.github.io (ve önizleme alan adlarının) eklenmesi.',
      'PEACEVERSE öğrenci verilerinden ayrılmış REGEN’e özel sunucu / Firestore güvenlik kuralları.',
      'Cihazlar arası Keşif Kodu ve öğretmen denetimi için sunucu tarafında doğrulanan Google ID token (Admin SDK).',
      'Tarayıcı içi sessionStorage PIN yerine doğrulanmış koordinatör e-posta izin listesi.',
      'Gerçek öğrenci adı/ilerlemesi saklamadan önce gizlilik ve KVKK/GDPR onayı.'
    ],
    adminSignOut: 'Yönetici Oturumunu Kapat',
    adminClearTest: 'Yerel Test Profillerini Temizle',
    adminClearConfirm: 'Bu tarayıcıdaki tüm izole test hesapları ve oturum temizlensin mi?',
    adminClearedToast: 'İzole yerel test profilleri temizlendi.'
  },
  ro: {
    entryBadge: 'STEMCYCLE G2B REGEN · CĂLĂTORIE 3D',
    langHeading: 'Limbă / Language',
    passportHeading: 'Pașaportul elevului (doar local)',
    countryLabel: 'Țară / Steag',
    nicknameLabel: 'Pseudonim (doar prenume + inițială)',
    nicknamePlaceholder: 'ex. Andrei M. sau Mara P.',
    roleLabel: 'Rol în echipă',
    avatarLabel: 'Alege personajul',
    enterBtn: 'Intră în orașul 3D ↗',
    tourBtn: 'Tur ghidat ▷',
    guestBtn: 'Continuă ca oaspete',
    galleryBtn: 'Expoziție și Padlet ▣',
    privacyNote: 'Confidențial: numele, rolul și progresul rămân doar în acest browser. Fără cont sau încărcare.',
    mapBtn: 'Harta numerotată a orașului (01–07)',
    padletBtn: 'Panouri Padlet și publicații (live)',
    exhibitionBtn: 'Selecția salvată',
    audioBtn: 'Ghid audio · EN / TR',
    xrBtn: 'VR / AR · Compatibilitate',
    progressLabel: 'Progresul călătoriei',
    zonesDone: 'zone',
    pointsLabel: 'pct',
    ranks: ['Explorator nou', 'Observator al apei', 'Designer circular', 'Ambasador albastru'],
    step1: '1. Citește și ascultă',
    step2: '2. Activitate despre apă',
    step3: '3. Listă și notă echipă',
    step4: '4. Padlet și zona 3D',
    markRead: 'Am citit / ascultat · +10 pct',
    readDone: '✓ Lectură finalizată (+10)',
    simBadge: 'DATE SIMULATE · NU SUNT MĂSURĂTORI REALE',
    checkAnswer: 'Verifică răspunsul · +20 pct',
    activityDone: '✓ Activitate rezolvată (+20)',
    tryAgain: 'Încă nu — citește indiciul și încearcă din nou!',
    checklistBonus: 'Lista echipei e completă! +10 pct',
    checklistHint: 'Bifează cele 3 etape pentru +10 puncte bonus.',
    noteLabel: 'Notă locală de echipă (salvată doar aici)',
    notePlaceholder: 'Scrie o idee pentru fișa sau macheta echipei…',
    saveNote: 'Salvează ciorna local',
    noteSaved: 'Ciorna locală a fost salvată.',
    openBoardEmbed: 'Deschide panoul Padlet aici ▣',
    openBoardTab: 'Deschide în filă nouă ↗',
    relatedWorks: 'Exponate salvate relevante',
    externalRefs: 'Surse de referință (filă nouă)',
    go3D: 'Mergi la zona 3D ↗',
    nextZone: 'Zona următoare →',
    prevZone: '← Anterioara',
    backMap: 'Harta numerotată',
    nearestLabel: 'Cea mai apropiată zonă',
    distUnit: 'm',
    mapTitle: 'Harta numerotată REGEN',
    mapSubtitle: 'Urmează ruta 01 → 07. Alege o zonă pentru teleportare 3D sau pentru a deschide misiunea.',
    mapYou: 'Ești aici',
    mapLegendDone: 'Finalizat',
    mapLegendTodo: 'De explorat',
    mapGo3D: 'Mergi în 3D',
    mapOpenTask: 'Deschide misiunea',
    padletTitle: 'Panouri Padlet și publicații REGEN',
    padletNotice: 'Vizualizare live doar în citire a panourilor Padlet verificate. Nu introduceți date personale ale elevilor. Dacă panoul nu se încarcă, folosiți linkul direct.',
    padletFallback: 'Dacă panoul este gol sau cere autentificare, deschide-l în filă nouă:',
    padletTabSaved: 'Expoziție salvată ▣',
    padletFrameLoading: 'Se încarcă panoul Padlet…',
    passportTitle: 'Pașaportul și progresul meu REGEN',
    passportEdit: 'Editează personajul și rolul',
    passportReset: 'Resetează progresul local',
    passportResetConfirm: 'Ștergi datele locale din acest browser?',
    passportResetDone: 'Progres local resetat.',
    passportStatsRead: 'Lecturi',
    passportStatsSolved: 'Activități',
    passportStatsChecks: 'Liste',
    passportLocalOnly: 'Tot progresul este păstrat doar local în acest browser.',
    openInPeaceverse: 'Mergi la PEACEVERSE ↗',
    treeLabLink: 'School Tree Lab ↗',
    docsLink: 'Documente și idei ↗',
    controlsHint: 'WASD / săgeți mergi · Trage pentru a privi · Apasă pe semne sau E',
    welcomeTourToast: 'Turul ghidat a început.',
    vrNoteShort: 'VR / AR necesită cască/telefon compatibil și HTTPS.',
    googleBtn: 'Conectare cu Google · Salvează progresul',
    googleBadge: 'Previzualizare izolată',
    googleModalTitle: 'Conectare Google (Previzualizare izolată)',
    googleModalNotice: 'Această previzualizare NU este conectată la un cont Google real sau Firebase. Nu se trimite nicio parolă sau e-mail real.',
    googleModalConfirm: 'Continuă cu profilul demo Google',
    googleDemoName: 'Explorator Test G.',
    googleDemoEmail: 'test.student@example.invalid',
    authTabRegister: 'Înregistrare unică',
    authTabCode: 'Cod și parolă',
    passcodeLabel: 'Parolă scurtă (4–16 caractere, hash local)',
    passcodePlaceholder: 'ex. 4821',
    codeInputLabel: 'Cod de explorator',
    codeInputPlaceholder: 'REGEN-RO-1234',
    registerBtn: 'Înregistrează-te și intră ↗',
    codeLoginBtn: 'Conectează-te și continuă ↗',
    errShortName: 'Introdu cel puțin 2 caractere pentru pseudonim.',
    errBadPasscode: 'Parola trebuie să aibă între 4 și 16 caractere.',
    errInvalidCreds: 'Codul sau parola nu corespund niciunui profil local.',
    codeCreatedToast: 'Înregistrare reușită! Codul tău:',
    returningTitle: 'Bine ai revenit!',
    returningSub: 'Personajul, rolul și progresul salvate au fost recunoscute în acest browser.',
    returningContinue: 'Continuă de unde ai rămas ↗',
    returningEdit: 'Editează personajul / rolul',
    returningSwitch: 'Deconectare / Schimbă utilizatorul',
    signedOutToast: 'Deconectat. Profilul rămâne salvat local pentru următoarea conectare.',
    authModeGoogle: 'Google (Previzualizare izolată)',
    authModeCode: 'Cod de explorator',
    authModeGuest: 'Mod oaspete',
    explorerCodeLabel: 'Cod de explorator',
    adminBtn: 'Admin',
    adminLoginTitle: 'Conectare Admin (Separată · Izolată)',
    adminLoginNotice: 'Modul admin este separat de elevi și stocat doar în sessionStorage. Fără credențiale reale în această previzualizare.',
    adminGoogleBtn: 'Conectare Google Coordonator Demo (Izolată)',
    adminPinSetupHeading: 'Setează PIN temporar de sesiune (fără parolă fixă)',
    adminPinVerifyHeading: 'Introdu PIN-ul de sesiune',
    adminPinLabel: 'PIN Admin temporar (4–16 caractere)',
    adminPinBtn: 'Deschide panoul Admin',
    adminPinBad: 'PIN-ul trebuie să aibă 4–16 caractere.',
    adminPinWrong: 'PIN de sesiune incorect.',
    adminPanelTitle: 'Panoul Admin REGEN (Previzualizare izolată)',
    adminPanelBanner: 'DOAR PREVIZUALIZARE · Datele afișate sunt locale/fictive. Nu se modifică date live.',
    adminExplorersHeading: 'Exploratori locali / test',
    adminNoExplorers: 'Niciun explorator local de test încă.',
    adminFocusHeading: 'Zona de focus a clasei (01–07)',
    adminFocusNone: 'Fără zonă evidențiată',
    adminFocusNoteLabel: 'Notă locală scurtă pentru clasă',
    adminFocusSave: 'Salvează setarea',
    adminFocusSaved: 'Focusul local al clasei a fost actualizat.',
    classFocusBadge: 'Focus',
    adminPadletHeading: 'Panouri Padlet REGEN verificate (doar citire)',
    adminAccessHeading: 'Acces / infrastructură necesară pentru producție live',
    adminAccessItems: [
      'Autorizarea sev84.github.io în Firebase Authentication Authorized Domains.',
      'Backend / reguli Firestore dedicate REGEN, separate de PEACEVERSE.',
      'Verificarea tokenurilor Google ID pe server (Admin SDK).',
      'Listă reală de coordonatori verificați în locul PIN-ului sessionStorage.',
      'Aprobare de confidențialitate GDPR înainte de stocarea datelor reale ale elevilor.'
    ],
    adminSignOut: 'Închide sesiunea Admin',
    adminClearTest: 'Șterge profilurile de test',
    adminClearConfirm: 'Ștergi toate conturile locale de test din acest browser?',
    adminClearedToast: 'Profilurile locale de test au fost șterse.'
  },
  uk: {
    entryBadge: 'STEMCYCLE G2B REGEN · 3D ПОДОРОЖ',
    langHeading: 'Мова / Language',
    passportHeading: 'Паспорт учня (лише локально)',
    countryLabel: 'Країна / Прапор',
    nicknameLabel: 'Псевдонім (лише ім’я + ініціал)',
    nicknamePlaceholder: 'напр. Олена К. або Макс П.',
    roleLabel: 'Роль у команді',
    avatarLabel: 'Обери персонажа',
    enterBtn: 'Увійти в 3D-місто ↗',
    tourBtn: 'Екскурсія ▷',
    guestBtn: 'Продовжити як гість',
    galleryBtn: 'Виставка і Padlet ▣',
    privacyNote: 'Конфіденційно: ім’я, роль і прогрес зберігаються лише в цьому браузері. Без акаунтів.',
    mapBtn: 'Пронумерована мапа міста (01–07)',
    padletBtn: 'Дошки Padlet і публікації (наживо)',
    exhibitionBtn: 'Збережена виставка',
    audioBtn: 'Аудіогід · EN / TR',
    xrBtn: 'VR / AR · Підтримка пристрою',
    progressLabel: 'Прогрес подорожі',
    zonesDone: 'зон',
    pointsLabel: 'балів',
    ranks: ['Новий дослідник', 'Спостерігач води', 'Циркулярний дизайнер', 'Блакитний амбасадор'],
    step1: '1. Читай і слухай',
    step2: '2. Водна активність',
    step3: '3. Список і нотатка команди',
    step4: '4. Padlet і 3D-зона',
    markRead: 'Прочитав / прослухав · +10 балів',
    readDone: '✓ Читання завершено (+10)',
    simBadge: 'ІМІТОВАНІ ДАНІ · НЕ РЕАЛЬНІ ВИМІРЮВАННЯ',
    checkAnswer: 'Перевірити відповідь · +20 балів',
    activityDone: '✓ Завдання виконано (+20)',
    tryAgain: 'Ще ні — переглянь підказку і спробуй знову!',
    checklistBonus: 'Список команди виконано! +10 балів',
    checklistHint: 'Познач усі 3 кроки планування, щоб отримати +10 балів.',
    noteLabel: 'Локальна чернетка команди (лише в цьому браузері)',
    notePlaceholder: 'Запиши ідею для картки або моделі команди…',
    saveNote: 'Зберегти чернетку локально',
    noteSaved: 'Локальну чернетку збережено.',
    openBoardEmbed: 'Відкрити Padlet тут ▣',
    openBoardTab: 'Відкрити в новій вкладці ↗',
    relatedWorks: 'Пов’язані збережені роботи',
    externalRefs: 'Корисні джерела (нова вкладка)',
    go3D: 'Перейти в 3D-зону ↗',
    nextZone: 'Наступна зона →',
    prevZone: '← Попередня',
    backMap: 'Пронумерована мапа',
    nearestLabel: 'Найближча зона',
    distUnit: 'м',
    mapTitle: 'Пронумерована мапа REGEN',
    mapSubtitle: 'Йди за маршрутом 01 → 07. Обери зону для переходу в 3D або відкриття завдання.',
    mapYou: 'Ти тут',
    mapLegendDone: 'Завершено',
    mapLegendTodo: 'Дослідити',
    mapGo3D: 'Перейти в 3D',
    mapOpenTask: 'Відкрити завдання',
    padletTitle: 'Дошки Padlet і публікації REGEN',
    padletNotice: 'Вбудований перегляд перевірених дощок Padlet лише для читання. Не вводьте особисті дані учнів. Якщо вміст заблоковано, скористайтеся прямим посиланням.',
    padletFallback: 'Якщо дошка порожня або просить увійти, відкрий її у новій вкладці:',
    padletTabSaved: 'Збережена виставка ▣',
    padletFrameLoading: 'Завантаження дошки Padlet…',
    passportTitle: 'Мій паспорт і прогрес REGEN',
    passportEdit: 'Змінити персонажа й роль',
    passportReset: 'Скинути локальний прогрес',
    passportResetConfirm: 'Очистити локальні дані з цього браузера?',
    passportResetDone: 'Локальний прогрес скинуто.',
    passportStatsRead: 'Читання',
    passportStatsSolved: 'Завдання',
    passportStatsChecks: 'Списки',
    passportLocalOnly: 'Увесь прогрес зберігається лише локально в цьому браузері.',
    openInPeaceverse: 'Перейти до PEACEVERSE ↗',
    treeLabLink: 'School Tree Lab ↗',
    docsLink: 'Документи й дошка ідей ↗',
    controlsHint: 'WASD / стрілки йти · Перетягуй для огляду · Натискай на знаки або E',
    welcomeTourToast: 'Екскурсію розпочато.',
    vrNoteShort: 'VR / AR потребує сумісного пристрою й HTTPS.',
    googleBtn: 'Увійти через Google · Зберегти прогрес',
    googleBadge: 'Ізольований огляд',
    googleModalTitle: 'Вхід через Google (Ізольований огляд)',
    googleModalNotice: 'Цей попередній перегляд НЕ підключений до реального облікового запису Google чи Firebase. Паролі чи електронні адреси не надсилаються.',
    googleModalConfirm: 'Продовжити з демопрофілем Google',
    googleDemoName: 'Тестовий дослідник G.',
    googleDemoEmail: 'test.student@example.invalid',
    authTabRegister: 'Одноразова реєстрація',
    authTabCode: 'Код і пароль',
    passcodeLabel: 'Пароль (4–16 символів, локальний хеш)',
    passcodePlaceholder: 'напр. 4821',
    codeInputLabel: 'Код дослідника',
    codeInputPlaceholder: 'REGEN-UA-1234',
    registerBtn: 'Зареєструватися й увійти ↗',
    codeLoginBtn: 'Увійти та продовжити ↗',
    errShortName: 'Введи щонайменше 2 символи для псевдоніма.',
    errBadPasscode: 'Пароль має містити від 4 до 16 символів.',
    errInvalidCreds: 'Код або пароль не збігаються з жодним локальним профілем.',
    codeCreatedToast: 'Зареєстровано! Твій код:',
    returningTitle: 'З поверненням!',
    returningSub: 'Твого персонажа, роль і прогрес розпізнано в цьому браузері.',
    returningContinue: 'Продовжити з того місця ↗',
    returningEdit: 'Змінити персонажа / роль',
    returningSwitch: 'Вийти / Змінити користувача',
    signedOutToast: 'Вихід виконано. Профіль збережено локально для наступного входу.',
    authModeGoogle: 'Google (Ізольований огляд)',
    authModeCode: 'Код дослідника',
    authModeGuest: 'Режим гостя',
    explorerCodeLabel: 'Код дослідника',
    adminBtn: 'Адмін',
    adminLoginTitle: 'Вхід адміністратора (Окремий · Ізольований)',
    adminLoginNotice: 'Режим адміністратора відокремлено від учнів і збережено лише в sessionStorage. Реальних облікових даних немає.',
    adminGoogleBtn: 'Демо-вхід координатора Google (Ізольовано)',
    adminPinSetupHeading: 'Встанови тимчасовий PIN сесії (без фіксованого пароля)',
    adminPinVerifyHeading: 'Введи PIN сесії',
    adminPinLabel: 'Тимчасовий PIN (4–16 символів)',
    adminPinBtn: 'Відкрити панель адміністратора',
    adminPinBad: 'PIN має містити 4–16 символів.',
    adminPinWrong: 'Невірний PIN сесії.',
    adminPanelTitle: 'Панель адміністратора REGEN (Ізольований огляд)',
    adminPanelBanner: 'ЛИШЕ ОГЛЯД · Показані дані є локальними/тестовими. Живі сервери не змінюються.',
    adminExplorersHeading: 'Локальні / тестові дослідники',
    adminNoExplorers: 'Поки немає локальних тестових профілів.',
    adminFocusHeading: 'Зона фокусу класу (01–07)',
    adminFocusNone: 'Немає виділеної зони',
    adminFocusNoteLabel: 'Коротка локальна нотатка класу',
    adminFocusSave: 'Зберегти налаштування',
    adminFocusSaved: 'Локальну зону фокусу оновлено.',
    classFocusBadge: 'Фокус',
    adminPadletHeading: 'Перевірені дошки Padlet REGEN (лише читання)',
    adminAccessHeading: 'Новий доступ / інфраструктура для живого запуску',
    adminAccessItems: [
      'Авторизувати sev84.github.io у Firebase Authentication Authorized Domains.',
      'Окремий бекенд / правила Firestore для REGEN, відокремлені від PEACEVERSE.',
      'Серверна перевірка Google ID-токенів (Admin SDK).',
      'Реальний список підтверджених координаторів замість sessionStorage PIN.',
      'Погодження конфіденційності (GDPR) перед збереженням реальних даних учнів.'
    ],
    adminSignOut: 'Закрити сесію адміністратора',
    adminClearTest: 'Очистити тестові профілі',
    adminClearConfirm: 'Видалити всі локальні тестові акаунти з цього браузера?',
    adminClearedToast: 'Тестові локальні профілі очищено.'
  }
};

export function pick(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.en || obj.tr || Object.values(obj)[0] || '';
}

export function getCountry(code) {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}

export function getAvatar(id) {
  return REGEN_AVATARS.find((a) => a.id === id) || REGEN_AVATARS[0];
}

export function getRole(id) {
  return ROLES.find((r) => r.id === id) || ROLES[0];
}

export function getPadletBoard(key) {
  return PADLET_BOARDS.find((b) => b.key === key) || PADLET_BOARDS[0];
}

export function renderAvatarSvg(id, size = 36) {
  const av = getAvatar(id);
  const gradId = `rg-av-${av.id}-${Math.floor(size)}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="display:block;flex-shrink:0">
    <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${av.bg[0]}"/><stop offset="100%" stop-color="${av.bg[1]}"/></linearGradient></defs>
    <circle cx="32" cy="32" r="29" fill="url(#${gradId})" stroke="${av.ring}" stroke-width="3.2"/>
    <text x="32" y="42" text-anchor="middle" font-size="29">${av.emoji}</text>
  </svg>`;
}

export function defaultState() {
  return {
    explorer: {
      nickname: '',
      firstNameInitial: '',
      username: '',
      school: PARTNER_SCHOOLS[0].name,
      country: 'TR',
      avatarId: 'drop',
      role: 'detective',
      guest: false,
      entered: false
    },
    readZones: [],
    solvedZones: [],
    checklists: {},
    notes: {},
    visitedZones: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      explorer: { ...base.explorer, ...(parsed.explorer || {}) },
      readZones: Array.isArray(parsed.readZones) ? parsed.readZones.filter((n) => Number.isInteger(n) && n >= 0 && n < 7) : [],
      solvedZones: Array.isArray(parsed.solvedZones) ? parsed.solvedZones.filter((n) => Number.isInteger(n) && n >= 0 && n < 7) : [],
      checklists: parsed.checklists && typeof parsed.checklists === 'object' ? parsed.checklists : {},
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      visitedZones: Array.isArray(parsed.visitedZones) ? parsed.visitedZones.filter((n) => Number.isInteger(n) && n >= 0 && n < 7) : []
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable (private browsing quota, etc.)
  }
}

export function resetState() {
  const fresh = defaultState();
  saveState(fresh);
  return fresh;
}

export function isChecklistDone(state, index) {
  const arr = state.checklists?.[index];
  return Array.isArray(arr) && [0, 1, 2].every((i) => arr.includes(i));
}

export function getCompletedZoneSet(state) {
  const set = new Set();
  for (let i = 0; i < 7; i++) {
    if (state.readZones.includes(i) && state.solvedZones.includes(i)) set.add(i);
  }
  return set;
}

export function computeProgress(state, lang = 'en') {
  const readCount = state.readZones.length;
  const solvedCount = state.solvedZones.length;
  let checklistCount = 0;
  for (let i = 0; i < 7; i++) if (isChecklistDone(state, i)) checklistCount++;
  const score = readCount * 10 + solvedCount * 20 + checklistCount * 10;
  const completedSet = getCompletedZoneSet(state);
  const completedZones = completedSet.size;
  const percent = Math.round((completedZones / 7) * 100);
  const ranks = (UI[lang] || UI.en).ranks;
  const rank = score >= 210 ? ranks[3] : score >= 120 ? ranks[2] : score >= 50 ? ranks[1] : ranks[0];
  return { score, readCount, solvedCount, checklistCount, completedZones, totalZones: 7, percent, rank, completedSet };
}
