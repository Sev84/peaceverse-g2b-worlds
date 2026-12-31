import {createDigitalGallery} from './digital-gallery.mjs';
import {createAudioGuide} from './audio-guide.mjs';
import {L,language,translateStatic,mountLanguages} from './i18n.mjs';
import {content} from './regen-content.mjs';
import {
  LANG_META,
  COUNTRIES,
  PARTNER_SCHOOLS,
  REGEN_AVATARS,
  ROLES,
  PADLET_BOARDS,
  FALLBACK_ZONES,
  ZONE_QUESTS,
  UI,
  pick,
  getCountry,
  getSchool,
  getRole,
  renderAvatarSvg,
  loadState,
  saveState,
  resetState,
  isChecklistDone,
  computeProgress
} from './regen-journey.mjs';
import {
  COORDINATOR_EMAIL,
  isCoordinatorUser,
  getStandaloneUrl,
  signInWithGoogle,
  signOutUser,
  subscribeFirebaseState,
  saveExplorerBackup,
  touchExplorerPresence,
  saveZoneNoteBackup,
  checklistArrayToMap,
  generateExplorerCode,
  listAllExplorers,
  saveClassFocus,
  addPadletBoard,
  deletePadletBoard
} from './regen-firebase.mjs';
import {
  loadCapturedShots,
  clearCapturedShots,
  captureStepFromViewer,
  buildProgressPoster,
  buildScoreCard,
  formatDateTimeStamp
} from './regen-poster-card.mjs';
import {
  renderWorldMapSvg,
  hubKeyFor
} from './regen-world-map.mjs';

const c=content[language]||content.en;
const ui=UI[language]||UI.en;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));

const LIVE_LABELS={
  en:{
    googleBtn:'Sign in with Google · Back up to Firebase',
    cloudBadge:'☁ Firebase backup active',
    cloudSyncing:'Saving to Firebase…',
    cloudSaved:'☁ Backed up to Firebase!',
    guestBackupHint:'Guest mode stays in this browser. Sign in with Google anytime to back up to Firebase.',
    popupHint:'Sign-in popup blocked or unavailable in this preview frame.',
    openBrowser:'Open in browser to sign in ↗',
    studioBtn:'Poster & Score Card',
    captureBtn:'Capture Step',
    capturedToast:'Step captured!',
    captureNeed3D:'Enter the 3D city first to capture a screenshot.',
    studioTitle:'Progress Poster & Score Card Studio',
    tabPoster:'Progress Poster (3×3)',
    tabScore:'Score & Activity Card',
    makePoster:'Build Progress Poster',
    makeScore:'Build Score Card',
    downloadPoster:'⬇ Download Poster (JPG)',
    downloadScore:'⬇ Download Score Card (PNG)',
    clearShots:'Clear shots',
    shotsLabel:'captured frames',
    noShots:'No screenshots captured yet. Walk through the 7 zones and press “Capture Step”.',
    padletRefresh:'↻ Refresh',
    adminTitle:'REGEN Coordinator Admin Panel (Live Firebase)',
    adminLoginNote:'Real coordinator access requires signing in with the verified Google account authorized in Firestore security rules.',
    adminDenied:'You are signed in as a student/non-coordinator account. Sign in with the authorized coordinator Google account to open the Admin Panel.',
    adminAddBoard:'Add New Monthly Padlet Board (Live for All Students)',
    boardTitleLabel:'Board title',
    boardMonthLabel:'Month tag',
    boardUrlLabel:'Padlet share URL',
    boardDescLabel:'Short description',
    boardAddBtn:'Save Live Padlet Board',
    boardAdded:'Live Padlet board added to Firebase!',
    boardDeleted:'Board removed.',
    boardBadUrl:'Enter a valid https://padlet.com/... board link.',
    cmdMouseHint:'Click ground to walk · Drag to look · Q/R turn',
    cmdFwd:'Forward',cmdBack:'Back',cmdLeft:'Left',cmdRight:'Right',cmdTurnL:'Turn L',cmdTurnR:'Turn R',
    stepLabel:'Step',stepPrev:'◀ Prev',stepNext:'Next ▶',stepOpen:'Open Task',
    captureAndNext:'📸 Capture & Next Step →',
    buildJanPoster:'🏆 Build January Poster & Score Card',
    janMissionTag:'January 2027 · First Mission Evidence',
    janStudioBanner:'January First Mission: capture your 7 steps, build your Poster (JPG) & Score Card (PNG), and share on Padlet!',
    janSharePadlet:'Share on Padlet ↗',
    tutTitle:'Watch the 3D Guided Walkthrough',
    tutSub:'Narrated EN/TR gameplay demo recorded inside this city (optional)',
    tutExpand:'Expand',
    schoolLabel:'School',
    firstNameLabel:'First name + surname initial',
    firstNamePh:'e.g. Ali K. or Maya P.',
    usernameLabel:'Username (public handle)',
    usernamePh:'e.g. BlueDrop07',
    randomUserTip:'Suggest a username',
    passportMissingToast:'Please enter your first name + surname initial and choose a username (or tap Continue as Guest).',
    piiBlockedToast:'For safety, do not enter an email address or @ symbol.',
    rankBtn:'Ranking',
    communityTitle:'Live Explorers, Visitors & Ranking',
    tabOnline:'🟢 Online Now',
    tabVisitors:'📜 Past Visitors',
    tabRanking:'🏆 Ranking',
    onlineNowText:'online right now',
    kpiTotalVisits:'Total Visits',
    kpiToday:'Today',
    kpiExplorers:'Explorers',
    kpiOnline:'Online Now',
    colExplorer:'Explorer',
    colSchool:'School',
    colScore:'Points',
    colZones:'Zones',
    colVisits:'Visits',
    colFirstSeen:'First Visit',
    colLastSeen:'Last Seen',
    rankSchoolsTitle:'🏫 Schools Ranking',
    rankExplorersTitle:'🧭 Explorers Ranking',
    justNow:'just now',
    minAgo:'min ago',
    hAgo:'h ago',
    noVisitorsYet:'No visitors recorded yet — enter the 3D city to appear first!',
    onlineBadge:'● Online',
    guestTag:'Guest'
  },
  tr:{
    googleBtn:'Google ile Giriş Yap · Firebase’e Yedekle',
    cloudBadge:'☁ Firebase yedeği aktif',
    cloudSyncing:'Firebase’e yedekleniyor…',
    cloudSaved:'☁ Firebase’e yedeklendi!',
    guestBackupHint:'Misafir modu yalnız bu tarayıcıda kalır. İlerlemeyi Firebase’e yedeklemek için istediğiniz an Google ile giriş yapın.',
    popupHint:'Giriş penceresi engellendi veya bu gömülü önizlemede açılamadı.',
    openBrowser:'Tarayıcıda açıp giriş yap ↗',
    studioBtn:'Poster & Puan Kartı',
    captureBtn:'Kare Yakala',
    capturedToast:'Ekran karesi yakalandı!',
    captureNeed3D:'Kare yakalamak için önce 3B şehre girin.',
    studioTitle:'İlerleme Posteri ve Puan Kartı Stüdyosu',
    tabPoster:'İlerleme Posteri (3×3)',
    tabScore:'Puan ve Etkinlik Kartı',
    makePoster:'İlerleme Posterini Oluştur',
    makeScore:'Puan Kartını Oluştur',
    downloadPoster:'⬇ Posteri İndir (JPG)',
    downloadScore:'⬇ Puan Kartını İndir (PNG)',
    clearShots:'Kareleri temizle',
    shotsLabel:'yakalanan kare',
    noShots:'Henüz kare yakalanmadı. 7 bölgede gezip “Kare Yakala” düğmesine basın.',
    padletRefresh:'↻ Yenile',
    adminTitle:'REGEN Koordinatör Yönetici Paneli (Canlı Firebase)',
    adminLoginNote:'Gerçek yönetici erişimi, Firestore güvenlik kurallarında yetkili doğrulanmış Google hesabıyla giriş gerektirir.',
    adminDenied:'Şu an öğrenci/yetkisiz bir hesapla giriş yapılı. Yönetici Panelini açmak için yetkili koordinatör Google hesabıyla giriş yapın.',
    adminAddBoard:'Yeni Aylık Padlet Panosu Ekle (Tüm Öğrencilere Canlı)',
    boardTitleLabel:'Pano başlığı',
    boardMonthLabel:'Ay etiketi',
    boardUrlLabel:'Padlet paylaşım bağlantısı',
    boardDescLabel:'Kısa açıklama',
    boardAddBtn:'Canlı Padlet Panosunu Kaydet',
    boardAdded:'Canlı Padlet panosu Firebase’e eklendi!',
    boardDeleted:'Pano kaldırıldı.',
    boardBadUrl:'Geçerli bir https://padlet.com/... pano bağlantısı girin.',
    cmdMouseHint:'Zemine tıkla yürü · Sürükle bak · Q/R dön',
    cmdFwd:'İleri',cmdBack:'Geri',cmdLeft:'Sola',cmdRight:'Sağa',cmdTurnL:'Sol Dön',cmdTurnR:'Sağ Dön',
    stepLabel:'Adım',stepPrev:'◀ Geri',stepNext:'İleri ▶',stepOpen:'Görevi Aç',
    captureAndNext:'📸 Kare Al & Sonraki Adım →',
    buildJanPoster:'🏆 Ocak Poster & Puan Kartını Oluştur',
    janMissionTag:'Ocak 2027 · İlk Görev Paylaşımı',
    janStudioBanner:'Ocak İlk Görevi: 7 adımı yakala, İlerleme Posteri (JPG) ve Puan Kartını (PNG) oluşturup Padlet’te paylaş!',
    janSharePadlet:'Padlet’te Paylaş ↗',
    tutTitle:'Anlatımlı 3B Deneme Yönerge Videosu',
    tutSub:'Bu oyundan alınmış EN/TR anlatımlı örnek tur (isteyen izlesin)',
    tutExpand:'Büyüt',
    schoolLabel:'Okul',
    firstNameLabel:'Ad + soyad baş harfi',
    firstNamePh:'örn. Ali K. veya Ayşe Y.',
    usernameLabel:'Kullanıcı adı',
    usernamePh:'örn. MaviDamla07',
    randomUserTip:'Kullanıcı adı öner',
    passportMissingToast:'Lütfen ad + soyad baş harfini ve kullanıcı adını girin (veya Misafir olarak devam edin).',
    piiBlockedToast:'Güvenlik için e-posta adresi veya @ işareti girmeyin.',
    rankBtn:'Sıralama',
    communityTitle:'Aktif Kâşifler, Geçmiş Girişler ve Sıralama',
    tabOnline:'🟢 Şu An Aktif',
    tabVisitors:'📜 Geçmişte Girenler',
    tabRanking:'🏆 Sıralama',
    onlineNowText:'kişi şu an çevrimiçi',
    kpiTotalVisits:'Toplam Giriş',
    kpiToday:'Bugün',
    kpiExplorers:'Kâşif',
    kpiOnline:'Şu An Aktif',
    colExplorer:'Kâşif',
    colSchool:'Okul',
    colScore:'Puan',
    colZones:'Bölge',
    colVisits:'Giriş',
    colFirstSeen:'İlk Giriş',
    colLastSeen:'Son Görülme',
    rankSchoolsTitle:'🏫 Okul Sıralaması',
    rankExplorersTitle:'🧭 Kâşif Sıralaması',
    justNow:'az önce',
    minAgo:'dk önce',
    hAgo:'sa önce',
    noVisitorsYet:'Henüz kayıt yok — 3B şehre girip ilk görünen sen ol!',
    onlineBadge:'● Aktif',
    guestTag:'Misafir'
  },
  ro:{
    googleBtn:'Conectare Google · Backup în Firebase',
    cloudBadge:'☁ Backup Firebase activ',
    cloudSyncing:'Se salvează în Firebase…',
    cloudSaved:'☁ Salvat în Firebase!',
    guestBackupHint:'Modul oaspete rămâne local. Conectează-te cu Google pentru backup în Firebase.',
    popupHint:'Fereastra de conectare a fost blocată în această previzualizare.',
    openBrowser:'Deschide în browser pentru conectare ↗',
    studioBtn:'Poster & Fișă Punctaj',
    captureBtn:'Capturează pas',
    capturedToast:'Cadru capturat!',
    captureNeed3D:'Intră întâi în orașul 3D pentru a captura un cadru.',
    studioTitle:'Studio Poster de Progres și Fișă de Punctaj',
    tabPoster:'Poster Progres (3×3)',
    tabScore:'Fișă de Punctaj',
    makePoster:'Creează Posterul',
    makeScore:'Creează Fișa de Punctaj',
    downloadPoster:'⬇ Descarcă Posterul (JPG)',
    downloadScore:'⬇ Descarcă Fișa (PNG)',
    clearShots:'Șterge cadrele',
    shotsLabel:'cadre capturate',
    noShots:'Niciun cadru încă. Explorează cele 7 zone și apasă „Capturează pas”.',
    padletRefresh:'↻ Reîmprospătează',
    adminTitle:'Panoul Coordonator REGEN (Firebase Live)',
    adminLoginNote:'Accesul administratorului necesită contul Google verificat autorizat în Firestore.',
    adminDenied:'Contul curent nu este autorizat ca și coordonator.',
    adminAddBoard:'Adaugă un nou panou Padlet lunar (Live)',
    boardTitleLabel:'Titlul panoului',
    boardMonthLabel:'Etichetă lună',
    boardUrlLabel:'Link Padlet',
    boardDescLabel:'Descriere scurtă',
    boardAddBtn:'Salvează panoul Padlet',
    boardAdded:'Panoul Padlet a fost adăugat în Firebase!',
    boardDeleted:'Panou șters.',
    boardBadUrl:'Introdu un link valid https://padlet.com/...',
    cmdMouseHint:'Click pe sol pentru mers · Trage pentru privire · Q/R rotire',
    cmdFwd:'Înainte',cmdBack:'Înapoi',cmdLeft:'Stânga',cmdRight:'Dreapta',cmdTurnL:'Rot. S',cmdTurnR:'Rot. D',
    stepLabel:'Pas',stepPrev:'◀ Înapoi',stepNext:'Înainte ▶',stepOpen:'Deschide',
    captureAndNext:'📸 Capturează & Pasul următor →',
    buildJanPoster:'🏆 Creează Posterul și Fișa de Ianuarie',
    janMissionTag:'Ianuarie 2027 · Prima Misiune',
    janStudioBanner:'Prima misiune (Ianuarie): capturează cei 7 pași, creează Posterul și Fișa de punctaj și distribuie pe Padlet!',
    janSharePadlet:'Distribuie pe Padlet ↗',
    tutTitle:'Video ghidat 3D din aplicație',
    tutSub:'Demonstrație EN/TR cu narațiune din orașul 3D (opțional)',
    tutExpand:'Mărește',
    schoolLabel:'Școală',
    firstNameLabel:'Prenume + inițiala numelui',
    firstNamePh:'ex. Maya P.',
    usernameLabel:'Nume de utilizator',
    usernamePh:'ex. PicaturaAlbastra',
    randomUserTip:'Sugerează nume de utilizator',
    passportMissingToast:'Introdu prenumele + inițiala și numele de utilizator (sau continuă ca oaspete).',
    piiBlockedToast:'Pentru siguranță, nu introduce e-mail sau simbolul @.',
    rankBtn:'Clasament',
    communityTitle:'Exploratori activi, vizitatori și clasament',
    tabOnline:'🟢 Online acum',
    tabVisitors:'📜 Vizitatori anteriori',
    tabRanking:'🏆 Clasament',
    onlineNowText:'online acum',
    kpiTotalVisits:'Vizite totale',
    kpiToday:'Azi',
    kpiExplorers:'Exploratori',
    kpiOnline:'Online acum',
    colExplorer:'Explorator',
    colSchool:'Școală',
    colScore:'Puncte',
    colZones:'Zone',
    colVisits:'Vizite',
    colFirstSeen:'Prima vizită',
    colLastSeen:'Ultima dată',
    rankSchoolsTitle:'🏫 Clasamentul școlilor',
    rankExplorersTitle:'🧭 Clasamentul exploratorilor',
    justNow:'acum',
    minAgo:'min în urmă',
    hAgo:'h în urmă',
    noVisitorsYet:'Niciun vizitator încă — intră în orașul 3D!',
    onlineBadge:'● Online',
    guestTag:'Oaspete'
  },
  uk:{
    googleBtn:'Увійти через Google · Бекап у Firebase',
    cloudBadge:'☁ Бекап Firebase активний',
    cloudSyncing:'Збереження у Firebase…',
    cloudSaved:'☁ Збережено у Firebase!',
    guestBackupHint:'Режим гостя зберігається лише локально. Увійдіть через Google для бекапу у Firebase.',
    popupHint:'Вікно входу заблоковано або недоступне в цьому перегляді.',
    openBrowser:'Відкрити в браузері для входу ↗',
    studioBtn:'Постер і картка балів',
    captureBtn:'Зберегти кадр',
    capturedToast:'Кадр збережено!',
    captureNeed3D:'Спочатку увійдіть у 3D-місто, щоб зробити знімок.',
    studioTitle:'Студія постера прогресу та картки балів',
    tabPoster:'Постер прогресу (3×3)',
    tabScore:'Картка балів',
    makePoster:'Створити постер',
    makeScore:'Створити картку балів',
    downloadPoster:'⬇ Завантажити постер (JPG)',
    downloadScore:'⬇ Завантажити картку (PNG)',
    clearShots:'Очистити кадри',
    shotsLabel:'збережено кадрів',
    noShots:'Ще немає кадрів. Дослідіть 7 зон і натисніть «Зберегти кадр».',
    padletRefresh:'↻ Оновити',
    adminTitle:'Панель координатора REGEN (Firebase Live)',
    adminLoginNote:'Доступ адміністратора потребує підтвердженого акаунта Google, дозволеного у Firestore.',
    adminDenied:'Поточний акаунт не має прав координатора.',
    adminAddBoard:'Додати нову щомісячну дошку Padlet (Live)',
    boardTitleLabel:'Назва дошки',
    boardMonthLabel:'Мітка місяця',
    boardUrlLabel:'Посилання Padlet',
    boardDescLabel:'Короткий опис',
    boardAddBtn:'Зберегти дошку Padlet',
    boardAdded:'Дошку Padlet додано у Firebase!',
    boardDeleted:'Дошку видалено.',
    boardBadUrl:'Введіть коректне посилання https://padlet.com/...',
    cmdMouseHint:'Клік по землі — йти · Перетягни — огляд · Q/R поворот',
    cmdFwd:'Вперед',cmdBack:'Назад',cmdLeft:'Вліво',cmdRight:'Вправо',cmdTurnL:'Пов. Л',cmdTurnR:'Пов. П',
    stepLabel:'Крок',stepPrev:'◀ Назад',stepNext:'Далі ▶',stepOpen:'Відкрити',
    captureAndNext:'📸 Кадр і наступний крок →',
    buildJanPoster:'🏆 Створити постер і картку січня',
    janMissionTag:'Січень 2027 · Перше завдання',
    janStudioBanner:'Перше завдання (Січень): збережи 7 кроків, створи Постер (JPG) та Картку балів (PNG) і поділися на Padlet!',
    janSharePadlet:'Поділитися на Padlet ↗',
    tutTitle:'Озвучене відео-інструкція з гри',
    tutSub:'Демонстрація EN/TR безпосередньо з 3D-міста (за бажанням)',
    tutExpand:'Збільшити',
    schoolLabel:'Школа',
    firstNameLabel:'Ім’я + ініціал прізвища',
    firstNamePh:'напр. Олена К.',
    usernameLabel:'Ім’я користувача',
    usernamePh:'напр. СиняКрапля07',
    randomUserTip:'Запропонувати нік',
    passportMissingToast:'Введіть ім’я + ініціал і виберіть ім’я користувача (або увійдіть як гість).',
    piiBlockedToast:'Заради безпеки не вводьте e-mail або символ @.',
    rankBtn:'Рейтинг',
    communityTitle:'Активні дослідники, відвідувачі та рейтинг',
    tabOnline:'🟢 Зараз онлайн',
    tabVisitors:'📜 Минулі візити',
    tabRanking:'🏆 Рейтинг',
    onlineNowText:'онлайн зараз',
    kpiTotalVisits:'Усього візитів',
    kpiToday:'Сьогодні',
    kpiExplorers:'Дослідників',
    kpiOnline:'Онлайн зараз',
    colExplorer:'Дослідник',
    colSchool:'Школа',
    colScore:'Бали',
    colZones:'Зони',
    colVisits:'Візити',
    colFirstSeen:'Перший візит',
    colLastSeen:'Востаннє',
    rankSchoolsTitle:'🏫 Рейтинг шкіл',
    rankExplorersTitle:'🧭 Рейтинг дослідників',
    justNow:'щойно',
    minAgo:'хв тому',
    hAgo:'год тому',
    noVisitorsYet:'Ще немає відвідувачів — увійдіть у 3D-місто!',
    onlineBadge:'● Онлайн',
    guestTag:'Гість'
  }
}[language]||{};

translateStatic();
mountLanguages();

// Standardized educational regenerative impact factors per learning zone (01-07)
// Matches server.js exactly; shown transparently as model-based live impact tied to explorer progress
const PROJECT_SITE_URL='https://stemcycle-regen-portal-93802979559.europe-west2.run.app';
const PROJECT_PADLET_URL='https://padlet.com/thegreenactstobluefuture/1-stemcycle-g2b-regen-the-green-acts-to-blue-futures-project-s023f3o6fjczs6nxhiqg';
const PROJECT_RESOURCES_URL='https://sev84.github.io/peaceverse-g2b-worlds/resources.html';

const ZONE_IMPACT=[
  {id:'circular_water',waterL:420,carbonKg:0.35},
  {id:'smart_water',waterL:310,carbonKg:0.28},
  {id:'water_careers',waterL:140,carbonKg:0.22},
  {id:'circular_materials',waterL:260,carbonKg:1.15},
  {id:'smart_irrigation',waterL:540,carbonKg:0.45},
  {id:'rain_garden',waterL:680,carbonKg:0.62},
  {id:'regenerative_building',waterL:390,carbonKg:1.43}
];
const GOAL_WATER_PER_EXPLORER=ZONE_IMPACT.reduce((a,z)=>a+z.waterL,0); // 2740 L
const GOAL_CARBON_PER_EXPLORER=Number(ZONE_IMPACT.reduce((a,z)=>a+z.carbonKg,0).toFixed(2)); // 4.50 kg CO2e

const LIVE_MAP_LABELS={
  en:{
    cardTitle:'Interactive City Map & Live Monitor',
    liveBadge:'LIVE',
    fullMap:'Full Map',
    tapPinHint:'Click any numbered zone (01–07) to jump directly into 3D.',
    kpiZoneActive:'Active Zone',
    kpiProgress:'My Route',
    feedTitle:'Active Explorers Right Now',
    feedEmpty:'No other live explorers yet — enter the 3D city to appear on the map!',
    atPlaza:'Entry / Plaza',
    zoneShort:'Zone',
    waterFpTitle:'Transformed Water Footprint',
    carbonFpTitle:'Transformed Carbon Footprint',
    waterUnit:'L saved',
    carbonUnit:'kg CO₂e avoided',
    youShare:'You',
    rateLabel:'live rate',
    treeEq:'tree-days eq.',
    modelNote:'Model estimate combining live explorer zone completions with standardized per-zone benchmarks.',
    worldHudTitle:'LIVE IMPACT',
    waterShort:'Water',
    worldHudHide:'Hide',
    worldHudMap:'Map',
    zoneBreakdownTitle:'Per-Zone Transformed Water & Carbon Impact',
    schoolWaterCol:'Water / Carbon'
  },
  tr:{
    cardTitle:'Etkileşimli Şehir Haritası & Canlı İzlem',
    liveBadge:'CANLI',
    fullMap:'Tam Harita',
    tapPinHint:'Doğrudan 3B dünyaya gitmek için numaralı bölgelere (01–07) tıklayın.',
    kpiZoneActive:'Aktif Bölge',
    kpiProgress:'Rotam',
    feedTitle:'Şu An Aktif Kâşifler',
    feedEmpty:'Başka canlı kâşif henüz yok — haritada görünmek için 3B şehre girin!',
    atPlaza:'Giriş / Meydan',
    zoneShort:'Bölge',
    waterFpTitle:'Dönüştürülen Su Ayak İzi',
    carbonFpTitle:'Dönüştürülen Karbon Ayak İzi',
    waterUnit:'L tasarruf',
    carbonUnit:'kg CO₂e önlendi',
    youShare:'Sen',
    rateLabel:'canlı hız',
    treeEq:'ağaç-gün eşd.',
    modelNote:'Canlı kâşif bölge tamamlamalarıyla standart bölge ölçütlerini birleştiren model tahmini.',
    worldHudTitle:'CANLI ETKİ',
    waterShort:'Su Ayak İzi',
    worldHudHide:'Gizle',
    worldHudMap:'Harita',
    zoneBreakdownTitle:'Bölge Bazlı Dönüştürülen Su ve Karbon Etkisi',
    schoolWaterCol:'Su / Karbon'
  },
  ro:{
    cardTitle:'Harta Interactivă & Monitor Live',
    liveBadge:'LIVE',
    fullMap:'Hartă completă',
    tapPinHint:'Fă click pe o zonă numerotată (01–07) pentru a intra direct în 3D.',
    kpiZoneActive:'Zonă activă',
    kpiProgress:'Traseul meu',
    feedTitle:'Exploratori activi acum',
    feedEmpty:'Niciun alt explorator live încă — intră în orașul 3D pentru a apărea!',
    atPlaza:'Intrare / Piață',
    zoneShort:'Zona',
    waterFpTitle:'Amprenta de apă transformată',
    carbonFpTitle:'Amprenta de carbon transformată',
    waterUnit:'L economisiți',
    carbonUnit:'kg CO₂e evitați',
    youShare:'Tu',
    rateLabel:'ritm live',
    treeEq:'zile-copac echiv.',
    modelNote:'Estimare model bazată pe progresul live al exploratorilor și factori standard per zonă.',
    worldHudTitle:'IMPACT LIVE',
    waterShort:'Apă',
    worldHudHide:'Ascunde',
    worldHudMap:'Hartă',
    zoneBreakdownTitle:'Impact apă & carbon per zonă',
    schoolWaterCol:'Apă / Carbon'
  },
  uk:{
    cardTitle:'Інтерактивна карта & Моніторинг Live',
    liveBadge:'LIVE',
    fullMap:'Повна карта',
    tapPinHint:'Натисніть на зону (01–07), щоб перейти прямо у 3D-місто.',
    kpiZoneActive:'Активна зона',
    kpiProgress:'Мій маршрут',
    feedTitle:'Активні дослідники зараз',
    feedEmpty:'Поки немає інших онлайн — увійдіть у 3D-місто, щоб з’явитися на карті!',
    atPlaza:'Вхід / Площа',
    zoneShort:'Зона',
    waterFpTitle:'Трансформований водний слід',
    carbonFpTitle:'Трансформований вуглецевий слід',
    waterUnit:'л збережено',
    carbonUnit:'кг CO₂e зменшено',
    youShare:'Ви',
    rateLabel:'темп live',
    treeEq:'дерево-днів екв.',
    modelNote:'Модельна оцінка на основі живого прогресу дослідників і стандартних показників зон.',
    worldHudTitle:'ЖИВИЙ ВПЛИВ',
    waterShort:'Вода',
    worldHudHide:'Сховати',
    worldHudMap:'Карта',
    zoneBreakdownTitle:'Внесок кожної зони (вода та вуглець)',
    schoolWaterCol:'Вода / Вуглець'
  }
}[language]||{};

const PROJECT_GUIDE_LABELS={
  en:{
    title:'New here? Quick Guide & Official Project Links',
    s1:'1. Watch the intro clip',
    s2:'2. Pick school & enter 3D',
    s3:'3. Finish steps 01–07 & download Poster',
    portal:'🌐 Project Portal V5 ↗',
    padlet:'▣ Main Project Padlet ↗',
    docs:'📄 Project Docs ↗',
    autoTag:'AUTOPLAY · ENTRY ONLY',
    soundOn:'🔊 Unmute',
    soundOff:'🔇 Mute'
  },
  tr:{
    title:'İlk kez mi geliyorsun? Hızlı Rehber ve Proje Bağlantıları',
    s1:'1. Tanıtım videosunu izle',
    s2:'2. Okul seç & 3B’ye gir',
    s3:'3. 01–07 adımlarını bitir, Poster indir',
    portal:'🌐 Proje Sitesi / Portal V5 ↗',
    padlet:'▣ Ana Proje Padlet’i ↗',
    docs:'📄 Belgeler ve Rehber ↗',
    autoTag:'OTOMATİK · YALNIZ GİRİŞTE',
    soundOn:'🔊 Sesi Aç',
    soundOff:'🔇 Sessize Al'
  },
  ro:{
    title:'Ești nou aici? Ghid rapid și linkurile proiectului',
    s1:'1. Urmărește video intro',
    s2:'2. Alege școala & intră în 3D',
    s3:'3. Finalizează 01–07 & descarcă Poster',
    portal:'🌐 Site-ul Proiectului / Portal V5 ↗',
    padlet:'▣ Padlet-ul Principal ↗',
    docs:'📄 Documente & Ghid ↗',
    autoTag:'AUTO · DOAR LA INTRARE',
    soundOn:'🔊 Sunet',
    soundOff:'🔇 Mut'
  },
  uk:{
    title:'Вперше тут? Швидкий гід і посилання проєкту',
    s1:'1. Переглянь інтро-відео',
    s2:'2. Обери школу й увійди в 3D',
    s3:'3. Пройди 01–07 і завантаж Постер',
    portal:'🌐 Сайт проєкту / Portal V5 ↗',
    padlet:'▣ Головний Padlet ↗',
    docs:'📄 Документи та гід ↗',
    autoTag:'АВТО · ЛИШЕ НА ВХОДІ',
    soundOn:'🔊 Звук',
    soundOff:'🔇 Без звуку'
  }
}[language]||{};

const TUTORIAL_CUES={
  en:[
    [0,3.75,'Welcome to the STEM Cycle green-to-blue virtual exhibition.'],
    [3.75,8.9,'Explore each district, listen to its explanation, and read the design challenge.'],
    [8.9,14.85,'The Padlet button opens our project hub in another tab. Follow your team’s current instructions there.'],
    [14.85,99,'Prepare a card or model, include test evidence, and request teacher review before it is selected for the exhibition.']
  ],
  tr:[
    [0,3.75,'STEM Cycle yeşilden maviye sanal sergisine hoş geldiniz.'],
    [3.75,8.9,'Her bölgeyi keşfedin, açıklamasını dinleyin ve tasarım görevini okuyun.'],
    [8.9,14.85,'Padlet düğmesi proje merkezini açar. Orada takımınızın güncel yönergelerini izleyin.'],
    [14.85,99,'Kart veya modelinizi test kanıtlarıyla hazırlayın ve sergiye alınmadan önce öğretmen incelemesine sunun.']
  ],
  ro:[
    [0,3.75,'Bine ați venit la expoziția virtuală STEM Cycle de la verde la albastru.'],
    [3.75,8.9,'Explorați fiecare zonă, ascultați explicațiile și citiți provocarea de design.'],
    [8.9,14.85,'Butonul Padlet deschide centrul proiectului. Urmați acolo instrucțiunile actuale ale echipei.'],
    [14.85,99,'Pregătiți un card sau un model cu dovezi de testare și solicitați evaluarea profesorului pentru expoziție.']
  ],
  uk:[
    [0,3.75,'Ласкаво просимо до віртуальної виставки STEM Cycle від зеленого до блакитного.'],
    [3.75,8.9,'Досліджуйте кожен район, слухайте пояснення та читайте дизайнерське завдання.'],
    [8.9,14.85,'Кнопка Padlet відкриває центр проєкту. Виконуйте там актуальні інструкції вашої команди.'],
    [14.85,99,'Підготуйте картку або модель із доказами тестування та подайте на перевірку вчителю перед виставкою.']
  ]
};

let tutorialCaptionLang=language;
let worldTelemetryCollapsed=false;
let lastKnownLocalWaterL=0;
let lastKnownLocalCarbonKg=0;
let autoAdvanceTimer=null;
function clearAutoAdvanceTimer(){
  if(autoAdvanceTimer){
    clearInterval(autoAdvanceTimer);
    autoAdvanceTimer=null;
  }
}

const BRAND_FLOW_LABELS={
  en:{
    posterBadge:'Selected Project Poster & Logo',
    posterTitle:'STEMCYCLE-G2B REGEN',
    posterSlogan:'“Every Drop Counts. Every Action Regenerates.”',
    posterFullBtn:'🔍 Full Poster',
    posterGuestBtn:'🚀 Try as Guest',
    posterCredit:'Selected school poster & logo · TOKİ Kayaşehir MTAL · eTwinning · STEMCYCLE-G2B REGEN',
    quickGuestTitle:'🚀 Test as Guest (No Sign-In)',
    quickGuestSub:'No account needed — enter the 3D city & try everything in 1 click',
    musicOn:'🔊 Music On',
    musicOff:'🔇 Music Off',
    musicHint:'Background nature & water ambience (tap anytime to toggle)',
    formulaLine:'+10 Read · +20 Activity · +10 Team = 40 pts/zone (280 max)',
    scoreCardHeading:'Zone Points & Auto-Advance',
    scoreRuleText:'Complete the 3 numbered steps (+10 Read, +20 Activity, +10 Team = 40 ✦). Each completed step moves automatically to the next!',
    nextSub1:'Next: Step 1 (+10 ✦)',
    nextSub2:'Next: Step 2 (+20 ✦)',
    nextSub3:'Next: Step 3 (+10 ✦)',
    nextSub4:'✓ Complete (40/40 ✦)',
    awardRead:'+10 ✦ Reading completed! Moving to Step 2 →',
    awardQuiz:'+20 ✦ Activity solved! Moving to Step 3 →',
    awardTeam:'+10 ✦ Team checklist complete!',
    stepJumpTip:'Jump to this step',
    autoAdvTitle:'Zone {num} complete (40/40 ✦)!',
    autoAdvSub:'Moving automatically to {next} in {s}s…',
    autoAdvAllSub:'All 7 zones complete! Opening Poster & Score Card Studio in {s}s…',
    autoAdvPaused:'Paused while writing your team note.',
    autoAdvGoNow:'Go Now →',
    autoAdvStay:'Stay Here',
    step1Short:'Read & listen',
    step2Short:'Activity',
    step3Short:'Team',
    step4Short:'Share',
    entryHubKicker:'✨ Choose How to Enter · Click a Glowing Button',
    guestBtnTitle:'🚀 Guest Entry',
    guestBtnDesc:'No login · 1-click 3D test',
    userBtnTitle:'User Sign-In',
    userBtnDesc:'Google · Save score to Firebase'
  },
  tr:{
    posterBadge:'Seçilen Proje Posteri & Logosu',
    posterTitle:'STEMCYCLE-G2B REGEN',
    posterSlogan:'“Every Drop Counts. Every Action Regenerates.”',
    posterFullBtn:'🔍 Tam Poster',
    posterGuestBtn:'🚀 Girişsiz Dene',
    posterCredit:'Seçilen okul posteri ve logosu · TOKİ Kayaşehir MTAL · eTwinning · STEMCYCLE-G2B REGEN',
    quickGuestTitle:'🚀 Giriş Yapmadan Misafir Olarak Dene',
    quickGuestSub:'Kayıt gerekmez — tek tıkla 3B şehre gir ve tüm özellikleri test et',
    musicOn:'🔊 Müzik Açık',
    musicOff:'🔇 Müzik Kapalı',
    musicHint:'Arka plan doğa ve su müziği (istediğiniz an kapatıp açabilirsiniz)',
    formulaLine:'+10 Oku · +20 Etkinlik · +10 Ekip = 40 puan/bölge (toplam 280)',
    scoreCardHeading:'Bölge Puanları ve Otomatik İlerleme',
    scoreRuleText:'3 numaralı adımı tamamlayın (+10 Oku, +20 Etkinlik, +10 Ekip = 40 ✦). Her adım bitince sonraki adıma otomatik ilerlenir!',
    nextSub1:'Sıradaki: Adım 1 (+10 ✦)',
    nextSub2:'Sıradaki: Adım 2 (+20 ✦)',
    nextSub3:'Sıradaki: Adım 3 (+10 ✦)',
    nextSub4:'✓ Tamamlandı (40/40 ✦)',
    awardRead:'+10 ✦ Okuma tamamlandı! Adım 2’ye geçiliyor →',
    awardQuiz:'+20 ✦ Etkinlik doğru çözüldü! Adım 3’e geçiliyor →',
    awardTeam:'+10 ✦ Ekip kontrol listesi tamamlandı!',
    stepJumpTip:'Bu adıma atla',
    autoAdvTitle:'Bölge {num} tamamlandı (40/40 ✦)!',
    autoAdvSub:'{s} sn içinde otomatik olarak {next} bölgesine geçiliyor…',
    autoAdvAllSub:'7 bölge tamamlandı! {s} sn içinde Poster & Puan Kartı Stüdyosu açılıyor…',
    autoAdvPaused:'Ekip notu yazılırken otomatik geçiş duraklatıldı.',
    autoAdvGoNow:'Hemen Git →',
    autoAdvStay:'Burada Kal',
    step1Short:'Oku ve dinle',
    step2Short:'Etkinlik',
    step3Short:'Ekip',
    step4Short:'Paylaş',
    entryHubKicker:'✨ Girişini Seç · Parlayan Düğmeye Tıkla & Başla',
    guestBtnTitle:'🚀 Misafir Girişi',
    guestBtnDesc:'Kayıtsız · Tek tıkla 3B dene',
    userBtnTitle:'Kullanıcı Girişi',
    userBtnDesc:'Google · Puanın Firebase’e kaydolur'
  },
  ro:{
    posterBadge:'Posterul & Logo-ul Selectat',
    posterTitle:'STEMCYCLE-G2B REGEN',
    posterSlogan:'“Every Drop Counts. Every Action Regenerates.”',
    posterFullBtn:'🔍 Poster Complet',
    posterGuestBtn:'🚀 Încearcă Oaspete',
    posterCredit:'Poster și logo școală selectate · TOKİ Kayaşehir MTAL · eTwinning · STEMCYCLE-G2B REGEN',
    quickGuestTitle:'🚀 Testează ca Oaspete (Fără Conectare)',
    quickGuestSub:'Fără cont — intră în orașul 3D cu un singur click',
    musicOn:'🔊 Muzică Pornită',
    musicOff:'🔇 Muzică Oprită',
    musicHint:'Muzică ambientală de natură și apă (poate fi oprită oricând)',
    formulaLine:'+10 Citește · +20 Activitate · +10 Echipă = 40 pct/zonă (max 280)',
    scoreCardHeading:'Punctaj Zonă & Avans Automat',
    scoreRuleText:'Finalizează cei 3 pași numerotați (+10 Citește, +20 Activitate, +10 Echipă = 40 ✦). Fiecare pas avansează automat!',
    nextSub1:'Următorul: Pasul 1 (+10 ✦)',
    nextSub2:'Următorul: Pasul 2 (+20 ✦)',
    nextSub3:'Următorul: Pasul 3 (+10 ✦)',
    nextSub4:'✓ Complet (40/40 ✦)',
    awardRead:'+10 ✦ Lectură finalizată! Trecem la Pasul 2 →',
    awardQuiz:'+20 ✦ Activitate rezolvată! Trecem la Pasul 3 →',
    awardTeam:'+10 ✦ Lista echipei finalizată!',
    stepJumpTip:'Sari la acest pas',
    autoAdvTitle:'Zona {num} completă (40/40 ✦)!',
    autoAdvSub:'Trecere automată la {next} în {s}s…',
    autoAdvAllSub:'Toate cele 7 zone finalizate! Deschidem Studio-ul în {s}s…',
    autoAdvPaused:'Pauză în timp ce scrii notița echipei.',
    autoAdvGoNow:'Mergi Acum →',
    autoAdvStay:'Rămâi Aici',
    step1Short:'Citește',
    step2Short:'Activitate',
    step3Short:'Echipă',
    step4Short:'Distribuie',
    entryHubKicker:'✨ Alege Modul de Intrare · Apasă un Buton Luminos',
    guestBtnTitle:'🚀 Intrare Oaspete',
    guestBtnDesc:'Fără cont · Test 3D cu 1 click',
    userBtnTitle:'Conectare Utilizator',
    userBtnDesc:'Google · Salvează scorul în Firebase'
  },
  uk:{
    posterBadge:'Обраний постер і логотип проєкту',
    posterTitle:'STEMCYCLE-G2B REGEN',
    posterSlogan:'“Every Drop Counts. Every Action Regenerates.”',
    posterFullBtn:'🔍 Повний постер',
    posterGuestBtn:'🚀 Спробувати гостем',
    posterCredit:'Обраний шкільний постер і логотип · TOKİ Kayaşehir MTAL · eTwinning · STEMCYCLE-G2B REGEN',
    quickGuestTitle:'🚀 Тестувати як Гість (Без входу)',
    quickGuestSub:'Реєстрація не потрібна — увійдіть у 3D-місто в 1 клік',
    musicOn:'🔊 Музика увімк.',
    musicOff:'🔇 Музика вимк.',
    musicHint:'Фонова музика природи та води (можна вимкнути будь-коли)',
    formulaLine:'+10 Читання · +20 Активність · +10 Команда = 40 балів/зона (макс. 280)',
    scoreCardHeading:'Бали зони й автоперехід',
    scoreRuleText:'Виконайте 3 кроки (+10 Читання, +20 Активність, +10 Команда = 40 ✦). Після кожного кроку система переходить далі автоматично!',
    nextSub1:'Далі: Крок 1 (+10 ✦)',
    nextSub2:'Далі: Крок 2 (+20 ✦)',
    nextSub3:'Далі: Крок 3 (+10 ✦)',
    nextSub4:'✓ Завершено (40/40 ✦)',
    awardRead:'+10 ✦ Читання завершено! Переходимо до Кроку 2 →',
    awardQuiz:'+20 ✦ Активність виконано! Переходимо до Кроку 3 →',
    awardTeam:'+10 ✦ Список команди виконано!',
    stepJumpTip:'Перейти до цього кроку',
    autoAdvTitle:'Зону {num} завершено (40/40 ✦)!',
    autoAdvSub:'Автоматичний перехід до {next} через {s} с…',
    autoAdvAllSub:'Усі 7 зон завершено! Відкриваємо Студію через {s} с…',
    autoAdvPaused:'Пауза під час написання нотатки команди.',
    autoAdvGoNow:'Перейти →',
    autoAdvStay:'Залишитися',
    step1Short:'Читати',
    step2Short:'Активність',
    step3Short:'Команда',
    step4Short:'Поділитися',
    entryHubKicker:'✨ Оберіть Вхід · Натисніть підсвічену кнопку',
    guestBtnTitle:'🚀 Вхід Гостем',
    guestBtnDesc:'Без входу · 3D-тест в 1 клік',
    userBtnTitle:'Вхід Користувача',
    userBtnDesc:'Google · Зберегти бали у Firebase'
  }
}[language]||{};

function getZonePoints(st,i){
  const readDone=st.readZones.includes(i);
  const solved=st.solvedZones.includes(i);
  const listDone=isChecklistDone(st,i);
  const readPts=readDone?10:0;
  const quizPts=solved?20:0;
  const checkPts=listDone?10:0;
  const total=readPts+quizPts+checkPts;
  const nextSubStep=!readDone?1:!solved?2:!listDone?3:4;
  return {readDone,solved,listDone,readPts,quizPts,checkPts,total,max:40,nextSubStep,zoneDone:readDone&&solved,fullyDone:total===40};
}
document.title='STEMCYCLE G2B ReGen · 3D City';

const GOOGLE_G_SVG='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>';

let state=loadState();
let fbUser=null;
let hasCloudProfile=false;
let fbExplorerCode='';
let fbBoards=[];
let fbDirectory=[];
let serverStats=null;
let fbClassSettings=null;
let fbAuthError='';
let visitIncrementedForSession=false;
let editingProfile=false;
let studioTab='poster';
let posterPreviewUrl='';
let scorePreviewUrl='';
let saveTimer=null;
const sessionSid=(()=>{
  try{
    const existing=sessionStorage.getItem('regen-live-sid');
    if(existing&&/^[a-zA-Z0-9_-]{8,48}$/.test(existing))return existing;
    const rand='rs_'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
    sessionStorage.setItem('regen-live-sid',rand);
    return rand;
  }catch{
    return 'rs_'+Math.random().toString(36).slice(2,12)+Date.now().toString(36);
  }
})();

const defaultSchoolObj=getSchool(state.explorer.school||PARTNER_SCHOOLS[0].name);
let draftForm={
  country:state.explorer.country||defaultSchoolObj.country||'TR',
  school:state.explorer.school||defaultSchoolObj.name,
  role:state.explorer.role||'detective',
  firstNameInitial:state.explorer.firstNameInitial||state.explorer.nickname||'',
  username:state.explorer.username||'',
  nickname:state.explorer.nickname||'',
  avatarId:state.explorer.avatarId||'drop'
};

const ECO_ADJ=['Blue','Green','Eco','Aqua','Clean','Smart','Solar','Rain','River','Pure','Wave','Drop'];
const ECO_NOUN=['Drop','Leaf','Wave','Guard','Spark','Flow','Seed','Craft','Crew','Star','Lens','Gear'];
function suggestEcoUsername(){
  const a=ECO_ADJ[Math.floor(Math.random()*ECO_ADJ.length)];
  const n=ECO_NOUN[Math.floor(Math.random()*ECO_NOUN.length)];
  const d=String(Math.floor(10+Math.random()*89));
  return a+n+d;
}

function getExplorerDisplay(exp=state.explorer){
  const user=(exp?.username||'').trim();
  const fni=(exp?.firstNameInitial||exp?.nickname||'').trim();
  if(user&&fni&&user.toLowerCase()!==fni.toLowerCase())return '@'+user+' ('+fni+')';
  if(user)return '@'+user;
  return fni||LIVE_LABELS.guestTag;
}

function toMillis(ts){
  if(!ts)return 0;
  if(typeof ts==='number')return ts;
  if(typeof ts.toMillis==='function')return ts.toMillis();
  if(typeof ts.seconds==='number')return ts.seconds*1000;
  const parsed=Date.parse(ts);
  return Number.isNaN(parsed)?0:parsed;
}

function formatRelativeTime(ms){
  if(!ms)return '—';
  const diffSec=Math.max(0,Math.floor((Date.now()-ms)/1000));
  if(diffSec<90)return LIVE_LABELS.justNow;
  const diffMin=Math.floor(diffSec/60);
  if(diffMin<60)return diffMin+' '+LIVE_LABELS.minAgo;
  const diffH=Math.floor(diffMin/60);
  if(diffH<24)return diffH+' '+LIVE_LABELS.hAgo;
  return new Date(ms).toLocaleDateString(language==='uk'?'uk-UA':language==='ro'?'ro-RO':language==='tr'?'tr-TR':'en-GB',{month:'short',day:'numeric'});
}

function formatVisitDate(ms){
  if(!ms)return '—';
  return new Date(ms).toLocaleString(language==='uk'?'uk-UA':language==='ro'?'ro-RO':language==='tr'?'tr-TR':'en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
}

function getLocalZoneMask(){
  const p=computeProgress(state,language);
  let mask=0;
  for(const idx of p.completedSet||[]){
    if(Number.isInteger(idx)&&idx>=0&&idx<=6)mask|=(1<<idx);
  }
  return mask;
}

function computeImpactFromMaskOrCount(zoneMask,zonesDone){
  let mask=0;
  if(Number.isInteger(zoneMask)&&zoneMask>=0&&zoneMask<=127){
    mask=zoneMask;
  }else{
    const n=Math.max(0,Math.min(7,Math.floor(Number(zonesDone)||0)));
    for(let i=0;i<n;i++)mask|=(1<<i);
  }
  let waterL=0;
  let carbonKg=0;
  for(let i=0;i<ZONE_IMPACT.length;i++){
    if(mask&(1<<i)){
      waterL+=ZONE_IMPACT[i].waterL;
      carbonKg+=ZONE_IMPACT[i].carbonKg;
    }
  }
  return {waterL,carbonKg:Number(carbonKg.toFixed(2)),mask};
}

function fmtNum(val,decimals=0){
  const loc=language==='uk'?'uk-UA':language==='ro'?'ro-RO':language==='tr'?'tr-TR':'en-GB';
  return Number(val||0).toLocaleString(loc,{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
}

function zoneTagFor(zIdx){
  if(Number.isInteger(zIdx)&&zIdx>=0&&zIdx<=6){
    return LIVE_MAP_LABELS.zoneShort+' '+String(zIdx+1).padStart(2,'0');
  }
  return LIVE_MAP_LABELS.atPlaza;
}

function buildCommunitySnapshot(){
  const now=Date.now();
  const ONLINE_WINDOW=2*60*1000;
  const byKey=new Map();

  for(const d of fbDirectory||[]){
    const school=d.school||PARTNER_SCHOOLS[0].name;
    const username=String(d.username||d.nickname||'Explorer').trim();
    const key='fb:'+(d.uid||username.toLowerCase()+'|'+school);
    const lastMs=toMillis(d.lastSeenAt)||toMillis(d.updatedAt);
    const firstMs=toMillis(d.createdAt)||lastMs;
    const zoneSet=new Set([...(d.readZones||[]),...(d.solvedZones||[])].filter(n=>Number.isInteger(n)&&n>=0&&n<=6));
    let mask=0;for(const z of zoneSet)mask|=(1<<z);
    const imp=computeImpactFromMaskOrCount(mask,zoneSet.size);
    byKey.set(key,{
      key,
      source:'firebase',
      username,
      firstNameInitial:String(d.firstNameInitial||d.nickname||username).trim(),
      avatarId:d.avatarId||'drop',
      country:d.country||getSchool(school).country||'INT',
      school,
      score:Number(d.score)||0,
      zonesDone:Math.min(7,zoneSet.size),
      zoneMask:imp.mask,
      waterSavedL:imp.waterL,
      carbonSavedKg:imp.carbonKg,
      zoneIndex:-1,
      visits:Number(d.visits)||1,
      firstSeen:firstMs,
      lastSeen:lastMs,
      online:Boolean(lastMs&&now-lastMs<=ONLINE_WINDOW),
      guest:false
    });
  }

  const fbNameSet=new Set(Array.from(byKey.values()).map(x=>x.username.toLowerCase()+'|'+x.school));
  for(const v of serverStats?.recent||[]){
    const school=v.school||PARTNER_SCHOOLS[7].name;
    const username=String(v.username||'Guest').trim();
    const sig=username.toLowerCase()+'|'+school;
    const imp=computeImpactFromMaskOrCount(v.zoneMask,v.zonesDone);
    if(fbNameSet.has(sig)){
      for(const item of byKey.values()){
        if(item.username.toLowerCase()+'|'+item.school===sig){
          item.lastSeen=Math.max(item.lastSeen||0,v.lastSeen||0);
          if(v.lastSeen&&now-v.lastSeen<=ONLINE_WINDOW)item.online=true;
          item.visits=Math.max(item.visits||1,v.visits||1);
          if(Number.isInteger(v.lastZone)&&v.lastZone>=0&&v.lastZone<=6)item.zoneIndex=v.lastZone;
          const merged=computeImpactFromMaskOrCount((item.zoneMask||0)|imp.mask,Math.max(item.zonesDone||0,v.zonesDone||0));
          item.zoneMask=merged.mask;item.waterSavedL=merged.waterL;item.carbonSavedKg=merged.carbonKg;
        }
      }
      continue;
    }
    const key='srv:'+(v.id||sig);
    byKey.set(key,{
      key,
      source:'server',
      username,
      firstNameInitial:String(v.firstNameInitial||username).trim(),
      avatarId:v.avatarId||'drop',
      country:v.country||'INT',
      school,
      score:Number(v.score)||0,
      zonesDone:Math.min(7,Number(v.zonesDone)||0),
      zoneMask:imp.mask,
      waterSavedL:imp.waterL,
      carbonSavedKg:imp.carbonKg,
      zoneIndex:Number.isInteger(v.lastZone)?v.lastZone:-1,
      visits:Number(v.visits)||1,
      firstSeen:v.firstSeen||v.lastSeen||now,
      lastSeen:v.lastSeen||now,
      online:false,
      guest:Boolean(v.guest)
    });
  }

  const onlineMap=new Map();
  for(const o of serverStats?.online||[]){
    const school=o.school||PARTNER_SCHOOLS[7].name;
    const username=String(o.username||'Guest').trim();
    const sig=username.toLowerCase()+'|'+school;
    const imp=computeImpactFromMaskOrCount(o.zoneMask,o.zonesDone);
    onlineMap.set(sig,{
      username,
      firstNameInitial:String(o.firstNameInitial||username).trim(),
      avatarId:o.avatarId||'drop',
      country:o.country||'INT',
      school,
      score:Number(o.score)||0,
      zonesDone:Math.min(7,Number(o.zonesDone)||0),
      zoneMask:imp.mask,
      waterSavedL:imp.waterL,
      carbonSavedKg:imp.carbonKg,
      zoneIndex:Number.isInteger(o.zoneIndex)?o.zoneIndex:-1,
      lastSeen:o.lastSeen||now,
      guest:Boolean(o.guest)
    });
  }
  for(const item of byKey.values()){
    if(item.online){
      const sig=item.username.toLowerCase()+'|'+item.school;
      if(!onlineMap.has(sig))onlineMap.set(sig,item);
    }
  }

  const online=Array.from(onlineMap.values()).sort((a,b)=>(b.score||0)-(a.score||0)||(b.lastSeen||0)-(a.lastSeen||0));
  const visitors=Array.from(byKey.values()).sort((a,b)=>(b.lastSeen||0)-(a.lastSeen||0));
  const explorersRank=Array.from(byKey.values()).sort((a,b)=>(b.score||0)-(a.score||0)||(b.zonesDone||0)-(a.zonesDone||0)||(b.visits||1)-(a.visits||1));

  // Per-zone live explorer count (prefer live server counts, merged with any Firestore-only online users)
  const zoneCounts=Array.isArray(serverStats?.zoneCounts)&&serverStats.zoneCounts.length===7
    ?serverStats.zoneCounts.map(n=>Math.max(0,Number(n)||0))
    :[0,0,0,0,0,0,0];
  if(!serverStats?.zoneCounts){
    for(const u of online){
      if(Number.isInteger(u.zoneIndex)&&u.zoneIndex>=0&&u.zoneIndex<=6)zoneCounts[u.zoneIndex]+=1;
    }
  }

  // Own local transformed water & carbon impact
  const localImp=computeImpactFromMaskOrCount(getLocalZoneMask(),computeProgress(state,language).completedZones);

  const schoolMap=new Map();
  let sumWaterL=0;
  let sumCarbonKg=0;
  for(const item of visitors){
    const s=item.school||PARTNER_SCHOOLS[7].name;
    const cur=schoolMap.get(s)||{school:s,country:item.country||getSchool(s).country||'INT',totalScore:0,explorers:0,zonesDone:0,visits:0,waterSavedL:0,carbonSavedKg:0};
    cur.totalScore+=item.score||0;
    cur.explorers+=1;
    cur.zonesDone+=item.zonesDone||0;
    cur.visits+=item.visits||1;
    cur.waterSavedL+=item.waterSavedL||0;
    cur.carbonSavedKg=Number((cur.carbonSavedKg+(item.carbonSavedKg||0)).toFixed(2));
    sumWaterL+=item.waterSavedL||0;
    sumCarbonKg+=item.carbonSavedKg||0;
    schoolMap.set(s,cur);
  }
  const schoolRank=Array.from(schoolMap.values()).sort((a,b)=>b.totalScore-a.totalScore||b.explorers-a.explorers);
  const sumVisits=visitors.reduce((acc,v)=>acc+(v.visits||1),0);
  const totalVisits=Math.max(Number(serverStats?.totalVisits)||0,sumVisits);
  const todayStart=new Date();todayStart.setHours(0,0,0,0);
  const fbToday=visitors.filter(v=>(v.lastSeen||0)>=todayStart.getTime()).length;
  const todayVisits=Math.max(Number(serverStats?.todayVisits)||0,fbToday);

  const srvFp=serverStats?.liveFootprint;
  const totalWaterL=Math.max(Number(srvFp?.waterSavedL)||0,sumWaterL,localImp.waterL);
  const totalCarbonKg=Number(Math.max(Number(srvFp?.carbonSavedKg)||0,sumCarbonKg,localImp.carbonKg).toFixed(2));
  const activeCountForRate=Math.max(1,online.length);
  const rateWaterLPerMin=Number(srvFp?.activeRateWaterLPerMin??Number((activeCountForRate*4.6+zoneCounts[5]*2.4+zoneCounts[4]*1.9+zoneCounts[0]*1.5).toFixed(1)));
  const rateCarbonKgPerHr=Number(srvFp?.activeRateCarbonKgPerHr??Number((activeCountForRate*0.14+zoneCounts[6]*0.18+zoneCounts[3]*0.15+zoneCounts[5]*0.08).toFixed(2)));
  const treeDaysEq=Number((totalCarbonKg/0.06).toFixed(1)); // ~60 g CO2 absorbed per mature tree-day (~22 kg/yr)
  const goalWaterDenom=Math.max(GOAL_WATER_PER_EXPLORER,GOAL_WATER_PER_EXPLORER*Math.max(1,visitors.length));
  const goalCarbonDenom=Math.max(GOAL_CARBON_PER_EXPLORER,GOAL_CARBON_PER_EXPLORER*Math.max(1,visitors.length));

  return {
    online,
    onlineCount:online.length,
    zoneCounts,
    worldMap:serverStats?.worldMap||{},
    visitors,
    explorersRank,
    schoolRank,
    totalVisits,
    todayVisits,
    explorersCount:visitors.length,
    liveFootprint:{
      waterSavedL:totalWaterL,
      carbonSavedKg:totalCarbonKg,
      localWaterL:localImp.waterL,
      localCarbonKg:localImp.carbonKg,
      rateWaterLPerMin,
      rateCarbonKgPerHr,
      treeDaysEq,
      waterPct:Math.min(100,Math.round((totalWaterL/goalWaterDenom)*100)),
      carbonPct:Math.min(100,Math.round((totalCarbonKg/goalCarbonDenom)*100))
    }
  };
}

function updateOnlinePills(){
  const snap=buildCommunitySnapshot();
  const count=Math.max(1,snap.onlineCount||0);
  const pill=$('online-pill');
  if(pill){
    pill.innerHTML='<span class="rg-online-dot" aria-hidden="true"></span> '+count;
    pill.title=count+' '+LIVE_LABELS.onlineNowText;
  }
  const entryBadge=$('entry-online-badge');
  if(entryBadge){
    entryBadge.innerHTML='<span class="rg-online-dot" aria-hidden="true"></span> '+count+' '+esc(LIVE_LABELS.onlineNowText);
  }
  const rb=$('ranking-button');
  if(rb)rb.textContent='🏆 '+LIVE_LABELS.rankBtn;
  const scb=$('sidebar-community-button');
  if(scb)scb.textContent='🏆 '+LIVE_LABELS.rankBtn+' & '+LIVE_LABELS.colVisits;
  renderEntryLiveMap();
  renderEntryWorldMap();
  renderWorldLiveTelemetry(false);
  renderWorldLiveMinimap();
}

async function fetchLiveStats(){
  try{
    const res=await fetch('./api/live/stats',{cache:'no-store'});
    if(res.ok){
      serverStats=await res.json();
      updateOnlinePills();
    }
  }catch{}
}

async function sendLiveHeartbeat(){
  try{
    const p=computeProgress(state,language);
    const uname=(state.explorer.username||draftForm.username||'Guest').trim().slice(0,24)||'Guest';
    const fni=(state.explorer.firstNameInitial||draftForm.firstNameInitial||state.explorer.nickname||uname).trim().slice(0,30)||uname;
    const schoolObj=getSchool(state.explorer.school||draftForm.school||PARTNER_SCHOOLS[0].name);
    const currentZone=viewer?(Number.isInteger(playerPose.nearestIndex)?playerPose.nearestIndex:activeStepIndex):-1;
    const res=await fetch('./api/live/heartbeat',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        sid:sessionSid,
        username:uname,
        firstNameInitial:fni,
        avatarId:state.explorer.avatarId||'drop',
        country:state.explorer.country||schoolObj.country||'TR',
        school:schoolObj.name,
        score:p.score,
        zonesDone:p.completedZones,
        zoneIndex:currentZone,
        zoneMask:getLocalZoneMask(),
        guest:!fbUser
      })
    });
    if(res.ok){
      await fetchLiveStats();
    }
  }catch{}
}

window.addEventListener('pagehide',()=>{
  try{
    if(navigator.sendBeacon){
      navigator.sendBeacon('./api/live/leave',new Blob([JSON.stringify({sid:sessionSid})],{type:'application/json'}));
    }
  }catch{}
});

let viewer=null,loading=null,timer=null;
let stemCatalog=null;
let metadataZones=FALLBACK_ZONES.map(z=>({...z}));
let playerPose={x:0,z:-33.8,yaw:0,nearestIndex:2,nearestDistance:24.8};
let activeStepIndex=0;

// === v13 Real-Time Collaborative Multiplayer, Rentable 2× Plots, Chat, World Map & Dated Finale ===
const COLLAB_WALLET_KEY='stemcycle-regen-collab-v1';
const WELCOME_ECO_GRANT=20;
function loadCollabWallet(){
  try{
    const d=JSON.parse(localStorage.getItem(COLLAB_WALLET_KEY)||'{}');
    return {
      bonusScore:Math.max(0,Number(d.bonusScore)||0),
      spentRent:Math.max(0,Number(d.spentRent)||0),
      rentedPlotId:String(d.rentedPlotId||''),
      placedCount:Math.max(0,Number(d.placedCount)||0),
      suggestionsCount:Math.max(0,Number(d.suggestionsCount)||0)
    };
  }catch{
    return {bonusScore:0,spentRent:0,rentedPlotId:'',placedCount:0,suggestionsCount:0};
  }
}
function saveCollabWallet(){
  try{localStorage.setItem(COLLAB_WALLET_KEY,JSON.stringify(collabWallet));}catch{}
}
let collabWallet=loadCollabWallet();
function getAvailableRentPoints(){
  const p=computeProgress(state,language);
  return Math.max(0,WELCOME_ECO_GRANT+p.score+collabWallet.bonusScore-collabWallet.spentRent);
}

const ECO_MODELS=[
  {id:'solar_tree',icon:'☀️',label:{en:'Solar Tree',tr:'Güneş Ağacı',ro:'Arbore Solar',uk:'Сонячне дерево'}},
  {id:'rain_collector',icon:'💧',label:{en:'Rain Tank',tr:'Yağmur Deposu',ro:'Rezervor Ploaie',uk:'Бак дощової води'}},
  {id:'wind_turbine',icon:'🌬️',label:{en:'Wind Turbine',tr:'Rüzgâr Türbini',ro:'Turbină Eoliană',uk:'Вітротурбіна'}},
  {id:'green_bench',icon:'🪴',label:{en:'Green Bench',tr:'Yeşil Bank',ro:'Bancă Verde',uk:'Зелена лава'}},
  {id:'water_sensor',icon:'📡',label:{en:'Water Sensor',tr:'Su Sensörü',ro:'Senzor Apă',uk:'Датчик води'}},
  {id:'eco_gazebo',icon:'🏡',label:{en:'Eco Gazebo',tr:'Eko Çardak',ro:'Foișor Eco',uk:'Еко-альтанка'}},
  {id:'recycle_hub',icon:'♻️',label:{en:'Recycle Hub',tr:'Geri Dönüşüm',ro:'Centru Reciclare',uk:'Сортування'}},
  {id:'idea_board',icon:'💡',label:{en:'Idea Board',tr:'Öneri Panosu',ro:'Panou Idei',uk:'Дошка ідей'}}
];
const ACTIVITY_TYPES=[
  {id:'water_lab',label:{en:'Water Lab',tr:'Su Atölyesi',ro:'Lab Apă',uk:'Водна лаб.'}},
  {id:'rain_garden',label:{en:'Rain Garden',tr:'Yağmur Bahçesi',ro:'Grădină Ploaie',uk:'Дощовий сад'}},
  {id:'solar_hub',label:{en:'Solar Hub',tr:'Güneş Merkezi',ro:'Hub Solar',uk:'Сонячний хаб'}},
  {id:'eco_expo',label:{en:'Eco Expo',tr:'Eko Sergi',ro:'Expo Eco',uk:'Еко-виставка'}},
  {id:'team_workshop',label:{en:'Team Workshop',tr:'Ekip Çalışması',ro:'Atelier Echipă',uk:'Командний воркшоп'}}
];

const COLLAB_LABELS={
  en:{
    ctrlPlots:'🏗️ Plots (2×)',ctrlChat:'💬 Chat',
    worldStripTitle:'Live World Map · Where Am I? (Me & Partners)',
    worldStripSub:'Online partner schools and explorers — your location appears marked as “Me”.',
    planTab:'🏙️ Plan',worldTab:'🌍 World',
    modalTitle:'Collaborative City · Rent Activity Plots & Build (2× Points)',
    tabPlots:'🏷️ Activity Plots (2×)',tabBuild:'🏗️ Place Model',tabSuggest:'💡 Suggestions',
    availPts:'Available to spend',bonusEarned:'2× Bonus',welcomeGrant:'(+20 ✦ Eco-Grant included)',
    freePlot:'Available',rentedByYou:'Yours · 2× ACTIVE',rentedByOther:'Rented',
    actTitlePh:'Activity title (e.g. Smart Rain Lab)',rentBtn:'🏷️ Rent & Activate 2×',
    goPlotBtn:'📍 Go to Plot',buildHereBtn:'🏗️ Build Here (2×)',releaseBtn:'Release',
    rentOk:'Plot rented! Placing models & suggestions here awards 2× DOUBLE POINTS!',
    rentErrPts:'Not enough points yet. Complete a mission to earn more points!',
    rentErrTaken:'This plot is currently rented by another explorer.',
    chooseModel:'Choose an eco-model to place live in 3D:',
    targetLabel:'Placement target',currentPos:'Current 3D position (+15 ✦)',
    plotTarget2x:'Rented plot · 2× DOUBLE (+30 ✦)',
    suggInputPh:'Optional suggestion/note attached to your model…',
    placeBtn:'🚀 Place Live for Everyone',
    placedOk:'Placed live! Everyone sees it now',
    liveObjects:'Live Models in City',delBtn:'Remove',noObjects:'No models placed yet — place the first one!',
    suggPh:'Share a water or green-city suggestion for partners…',
    suggSend:'💡 Post Suggestion',suggOk:'Suggestion shared live!',
    suggEmpty:'No suggestions yet — share your idea!',
    chatTitle:'Live Collaborative Chat',chatPh:'Write a safe message (no email/links)…',
    chatSend:'Send',chatOnline:'online',chatEmpty:'Say hello to explorers from TR / RO / UA!',
    quick1:'Hello team! 👋',quick2:'Check my 2× plot! 🏗️',quick3:'Nice eco-model! 🌱',quick4:'Great rain idea! 💧',
    chatCooldown:'Please wait a second before sending again.',
    peerClicked:'Explorer nearby',placedClicked:'Eco-model by'
  },
  tr:{
    ctrlPlots:'🏗️ Alanlar (2×)',ctrlChat:'💬 Sohbet',
    worldStripTitle:'Canlı Dünya Haritası · Ben Neredeyim? (Ortak Okullar)',
    worldStripSub:'Türkiye, Romanya ve Ukrayna’dan canlı kâşifler — konumun “Ben” olarak işaretlenir.',
    planTab:'🏙️ Plan',worldTab:'🌍 Dünya',
    modalTitle:'Ortak Şehir · Etkinlik Alanı Kirala & Model Koy (2× Puan)',
    tabPlots:'🏷️ Etkinlik Alanları (2×)',tabBuild:'🏗️ Model Yerleştir',tabSuggest:'💡 Öneriler',
    availPts:'Harcanabilir Puan',bonusEarned:'2× Bonus',welcomeGrant:'(+20 ✦ Hoş Geldin Puanı dahil)',
    freePlot:'Boş / Kiralanabilir',rentedByYou:'Senin Alanın · 2× AKTİF',rentedByOther:'Kiralı',
    actTitlePh:'Etkinlik adı (örn. Akıllı Yağmur Atölyesi)',rentBtn:'🏷️ Kirala & 2× Puan Başlat',
    goPlotBtn:'📍 Alana Git',buildHereBtn:'🏗️ Buraya Model Koy (2×)',releaseBtn:'Bırak',
    rentOk:'Alan kiralandı! Buraya koyacağın model ve öneriler 2× DOUBLE PUAN kazandırır!',
    rentErrPts:'Yeterli puan yok. Bir görev tamamlayarak hemen puan kazan!',
    rentErrTaken:'Bu alan şu anda başka bir kâşif tarafından kiralı.',
    chooseModel:'3B şehirde canlı görünecek eko-modeli seç:',
    targetLabel:'Yerleştirme hedefi',currentPos:'Bulunduğum 3B nokta (+15 ✦)',
    plotTarget2x:'Kiralı alan · 2× DOUBLE (+30 ✦)',
    suggInputPh:'Modeline iliştirilecek kısa öneri/not (isteğe bağlı)…',
    placeBtn:'🚀 Herkes İçin Canlı Yerleştir',
    placedOk:'Canlı yerleştirildi! Herkes eş zamanlı görüyor',
    liveObjects:'Şehirdeki Canlı Modeller',delBtn:'Sil',noObjects:'Henüz model yok — ilkini sen koy!',
    suggPh:'Ortak okullar için su / yeşil şehir önerini yaz…',
    suggSend:'💡 Öneri Gönder',suggOk:'Önerin canlı paylaşıldı!',
    suggEmpty:'Henüz öneri yok — ilk fikrini yaz!',
    chatTitle:'Eş Zamanlı Sohbet',chatPh:'Güvenli mesaj yaz (e-posta/link yok)…',
    chatSend:'Gönder',chatOnline:'çevrimiçi',chatEmpty:'TR / RO / UA kâşiflerine merhaba de!',
    quick1:'Merhaba ekip! 👋',quick2:'2× alanıma bakın! 🏗️',quick3:'Harika eko-model! 🌱',quick4:'Süper yağmur fikri! 💧',
    chatCooldown:'Yeni mesaj için 1 saniye bekle.',
    peerClicked:'Yakındaki kâşif',placedClicked:'Eko-model:'
  },
  ro:{
    ctrlPlots:'🏗️ Parcele (2×)',ctrlChat:'💬 Chat',
    worldStripTitle:'Harta Lumii Live · Unde sunt Eu? (Școli Partenere)',
    worldStripSub:'Exploratori live din TR / RO / UA — poziția ta apare marcată „Eu”.',
    planTab:'🏙️ Plan',worldTab:'🌍 Lume',
    modalTitle:'Oraș Colaborativ · Închiriază Parcele & Construiește (2× Puncte)',
    tabPlots:'🏷️ Parcele (2×)',tabBuild:'🏗️ Plasează Model',tabSuggest:'💡 Sugestii',
    availPts:'Puncte disponibile',bonusEarned:'Bonus 2×',welcomeGrant:'(+20 ✦ Bonus bun venit)',
    freePlot:'Liberă',rentedByYou:'A ta · 2× ACTIV',rentedByOther:'Închiriată',
    actTitlePh:'Titlu activitate (ex. Lab Ploaie)',rentBtn:'🏷️ Închiriază & Activează 2×',
    goPlotBtn:'📍 Mergi la parcelă',buildHereBtn:'🏗️ Construiește aici (2×)',releaseBtn:'Eliberează',
    rentOk:'Parcelă închiriată! Modelele și sugestiile aici primesc 2× PUNCTE!',
    rentErrPts:'Nu ai destule puncte. Finalizează o misiune!',
    rentErrTaken:'Această parcelă este deja închiriată.',
    chooseModel:'Alege un eco-model 3D live:',
    targetLabel:'Ținta plasării',currentPos:'Poziția curentă 3D (+15 ✦)',
    plotTarget2x:'Parcelă închiriată · 2× (+30 ✦)',
    suggInputPh:'Sugestie scurtă opțională…',
    placeBtn:'🚀 Plasează Live pentru Toți',
    placedOk:'Plasat live! Toți îl văd acum',
    liveObjects:'Modele Live în Oraș',delBtn:'Șterge',noObjects:'Încă nu există modele!',
    suggPh:'Trimite o idee eco pentru parteneri…',
    suggSend:'💡 Trimite sugestie',suggOk:'Sugestie publicată live!',
    suggEmpty:'Încă nu există sugestii!',
    chatTitle:'Chat Live Colaborativ',chatPh:'Scrie un mesaj sigur…',
    chatSend:'Trimite',chatOnline:'online',chatEmpty:'Salută exploratorii din TR / RO / UA!',
    quick1:'Salut echipă! 👋',quick2:'Vedeți parcela mea 2×! 🏗️',quick3:'Model eco super! 🌱',quick4:'Idee grozavă! 💧',
    chatCooldown:'Așteaptă o secundă.',
    peerClicked:'Explorator aproape',placedClicked:'Eco-model de'
  },
  uk:{
    ctrlPlots:'🏗️ Ділянки (2×)',ctrlChat:'💬 Чат',
    worldStripTitle:'Жива карта світу · Де Я? (Школи-партнери)',
    worldStripSub:'Дослідники онлайн з TR / RO / UA — твоя позиція позначена як «Я».',
    planTab:'🏙️ План',worldTab:'🌍 Світ',
    modalTitle:'Спільне місто · Оренда ділянок і 3D-моделі (2× бали)',
    tabPlots:'🏷️ Ділянки (2×)',tabBuild:'🏗️ Розмістити модель',tabSuggest:'💡 Пропозиції',
    availPts:'Доступно балів',bonusEarned:'2× Бонус',welcomeGrant:'(+20 ✦ вітальний грант)',
    freePlot:'Вільна',rentedByYou:'Твоя · 2× АКТИВНО',rentedByOther:'Орендовано',
    actTitlePh:'Назва активності (напр. Лаб. дощу)',rentBtn:'🏷️ Орендувати й активувати 2×',
    goPlotBtn:'📍 Перейти до ділянки',buildHereBtn:'🏗️ Побудувати тут (2×)',releaseBtn:'Звільнити',
    rentOk:'Ділянку орендовано! Моделі та пропозиції тут дають 2× БАЛИ!',
    rentErrPts:'Недостатньо балів. Виконай місію!',
    rentErrTaken:'Ця ділянка вже орендована іншим учасником.',
    chooseModel:'Обери еко-модель для 3D-міста:',
    targetLabel:'Місце розміщення',currentPos:'Поточна 3D-позиція (+15 ✦)',
    plotTarget2x:'Орендована ділянка · 2× (+30 ✦)',
    suggInputPh:'Коротка пропозиція до моделі (необов’язково)…',
    placeBtn:'🚀 Розмістити для всіх',
    placedOk:'Розміщено наживо!',
    liveObjects:'Живі моделі в місті',delBtn:'Видалити',noObjects:'Ще немає моделей!',
    suggPh:'Поділися еко-ідеєю з партнерами…',
    suggSend:'💡 Надіслати ідею',suggOk:'Ідею опубліковано!',
    suggEmpty:'Ще немає пропозицій!',
    chatTitle:'Живий чат дослідників',chatPh:'Напиши безпечне повідомлення…',
    chatSend:'Надіслати',chatOnline:'онлайн',chatEmpty:'Привітайся з командами TR / RO / UA!',
    quick1:'Привіт команді! 👋',quick2:'Дивіться мою ділянку 2×! 🏗️',quick3:'Чудова еко-модель! 🌱',quick4:'Класна ідея про воду! 💧',
    chatCooldown:'Зачекай секунду.',
    peerClicked:'Дослідник поруч',placedClicked:'Еко-модель від'
  }
}[language]||{};

const FINALE_LABELS={
  en:{
    tabFinale:'🎯 4-Step January Guide',
    step1Title:'1. Capture Screenshots for All 7 Districts (01–07)',
    step1Sub:'After finishing each district, save its screenshot so it appears on both your dated Score Card & Experience Poster.',
    shotDone:'Captured',shotTodo:'Capture now',
    step2Title:'2. Build Dated Score Card (with District Screenshots)',
    step2Sub:'Generates a 1600×1080 PNG containing your date stamp, 01–07 progress, 2× plot bonus, water/CO₂e, and captured frames.',
    step3Title:'3. Build Dated Experience Poster (3×3)',
    step3Sub:'Generates a 1240×1754 JPG poster with DD.MM.YYYY · HH:mm date stamps on every frame.',
    step4Title:'4. Share Dated Post on January Padlet',
    step4Sub:'Copy the dated caption below, attach your downloaded Score Card PNG & Poster JPG, and open the Padlet board.',
    copyBtn:'📋 Copy Dated Caption',copied:'Dated caption copied!',
    openJanBtn:'↗ Open January Padlet Board',
    fallbackNote:'Note: showing latest verified board until Coordinator adds the dedicated January 2027 Padlet link in ⚙ Admin.',
    zoneShotPrompt:'📸 Take District Screenshot'
  },
  tr:{
    tabFinale:'🎯 4 Adımlı Ocak Rehberi',
    step1Title:'1. Her 7 Alanın Ekran Görüntüsünü Al (01–07)',
    step1Sub:'Her alandaki görevler bittikten sonra o alanın ekran görüntüsünü al; tarihli puan kartı ve posterine otomatik eklensin.',
    shotDone:'Alındı',shotTodo:'Şimdi çek',
    step2Title:'2. Tarihli Puan Kartını Oluştur (Ekran Görüntülü)',
    step2Sub:'Tarih-saat damgalı 1600×1080 PNG kartta puanın, 2× bonusun, su/CO₂e etkin ve yakaladığın ekran görüntüleri yer alır.',
    step3Title:'3. Tarihli Deneyim Posterini Oluştur (3×3)',
    step3Sub:'Her karede GG.AA.YYYY · SS:DD tarih damgası bulunan 1240×1754 JPG poster hazırlar.',
    step4Title:'4. Ocak Ayı Padlet’inde Tarihli Paylaş',
    step4Sub:'Aşağıdaki tarihli açıklamayı kopyala, indirdiğin Puan Kartı PNG ve Poster JPG dosyalarını Padlet’e ekle.',
    copyBtn:'📋 Tarihli Açıklamayı Kopyala',copied:'Tarihli açıklama kopyalandı!',
    openJanBtn:'↗ Ocak Ayı Padlet Panosunu Aç',
    fallbackNote:'Not: Koordinatör ⚙ Yönetici panelinden Ocak 2027 Padlet linkini ekleyene kadar en güncel doğrulanmış pano açılır.',
    zoneShotPrompt:'📸 Alanın Ekran Görüntüsünü Al'
  },
  ro:{
    tabFinale:'🎯 Ghid Ianuarie (4 Pași)',
    step1Title:'1. Fă Capturi pentru Cele 7 Zone (01–07)',
    step1Sub:'După fiecare zonă, salvează captura — apare automat pe Fișa de Punctaj și pe Posterul datat.',
    shotDone:'Salvat',shotTodo:'Capturează',
    step2Title:'2. Creează Fișa de Punctaj Datată',
    step2Sub:'PNG 1600×1080 cu data, progres 01–07, bonus 2×, apă/CO₂e și capturile tale.',
    step3Title:'3. Creează Posterul de Experiență Datat (3×3)',
    step3Sub:'JPG 1240×1754 cu marcaj de dată și oră sub fiecare cadru.',
    step4Title:'4. Distribuie Datat pe Padlet Ianuarie',
    step4Sub:'Copiază descrierea datată și încarcă Fișa PNG + Posterul JPG pe Padlet.',
    copyBtn:'📋 Copiază Descrierea Datată',copied:'Descrierea a fost copiată!',
    openJanBtn:'↗ Deschide Padlet Ianuarie',
    fallbackNote:'Notă: se deschide cel mai recent panou verificat până la adăugarea linkului Ianuarie 2027 din ⚙ Admin.',
    zoneShotPrompt:'📸 Capturează Zona'
  },
  uk:{
    tabFinale:'🎯 Січневий гід (4 кроки)',
    step1Title:'1. Збережи скріншоти всіх 7 зон (01–07)',
    step1Sub:'Після завершення кожної зони зроби скріншот для датованої картки балів і постера.',
    shotDone:'Готово',shotTodo:'Зняти',
    step2Title:'2. Створи датовану картку балів',
    step2Sub:'PNG 1600×1080 із датою, балами 2×, водою/CO₂e та скріншотами.',
    step3Title:'3. Створи датований постер досвіду (3×3)',
    step3Sub:'JPG 1240×1754 з датою й часом під кожним кадром.',
    step4Title:'4. Опублікуй у січневому Padlet з датою',
    step4Sub:'Скопіюй текст з датою та прикріпи картку PNG і постер JPG на Padlet.',
    copyBtn:'📋 Скопіювати текст із датою',copied:'Текст скопійовано!',
    openJanBtn:'↗ Відкрити січневий Padlet',
    fallbackNote:'Примітка: відкривається остання перевірена дошка, доки координатор не додасть посилання січня 2027 у ⚙ Admin.',
    zoneShotPrompt:'📸 Скріншот цієї зони'
  }
}[language]||{};

let collabState={selfId:'',peers:[],plots:[],objects:[],suggestions:[],chat:[],worldMap:{}};
let minimapMode='plan';
let chatDockOpen=false;
let chatUnread=0;
let lastChatIdSeen='';
let lastPoseSentAt=0;
let lastPoseKeySent='';
let collabEventSource=null;
let collabPollTimer=null;
let collabSelectedModel='solar_tree';

function getJanuaryPadletBoard(){
  const all=getAllPadletBoards();
  const jan=all.find(b=>/2027-01|\bjan(uary)?\b|\bocak\b/i.test(`${b.monthTag||''} ${b.label?.en||''} ${b.label?.tr||''}`));
  return {board:jan||findPadletBoard('dec2026'),isDedicatedJan:Boolean(jan)};
}

function getOwnRentedPlot(){
  if(!collabState.plots?.length)return null;
  return collabState.plots.find(p=>p.rented&&(
    (collabState.selfId&&p.lease?.ownerId===collabState.selfId)||
    (collabWallet.rentedPlotId&&p.id===collabWallet.rentedPlotId)
  ))||null;
}

function syncCollabToViewer(){
  if(!viewer)return;
  viewer.syncPlots?.(collabState.plots||[],collabState.selfId);
  viewer.syncPlacedObjects?.(collabState.objects||[]);
  viewer.syncPeers?.(collabState.peers||[],collabState.selfId);
}

function updateChatUnreadBadge(){
  const txt=COLLAB_LABELS.ctrlChat+(chatUnread>0?' ('+chatUnread+')':'');
  if($('collab-chat-btn'))$('collab-chat-btn').textContent=txt;
  if($('sidebar-chat-button'))$('sidebar-chat-button').textContent=txt;
}

function applyCollabPayload(kind,data){
  if(!data)return;
  if(kind==='snapshot'){
    collabState.peers=Array.isArray(data.peers)?data.peers:[];
    collabState.plots=Array.isArray(data.plots)?data.plots:[];
    collabState.objects=Array.isArray(data.objects)?data.objects:[];
    collabState.suggestions=Array.isArray(data.suggestions)?data.suggestions:[];
    collabState.chat=Array.isArray(data.chat)?data.chat:[];
    if(data.worldMap)collabState.worldMap=data.worldMap;
    if(collabState.chat.length)lastChatIdSeen=collabState.chat[collabState.chat.length-1].id;
  }else if(kind==='peers'){
    if(Array.isArray(data.peers))collabState.peers=data.peers;
    if(data.worldMap)collabState.worldMap=data.worldMap;
  }else if(kind==='plots'){
    if(Array.isArray(data.plots))collabState.plots=data.plots;
  }else if(kind==='objects'){
    if(Array.isArray(data.objects))collabState.objects=data.objects;
  }else if(kind==='object_moved'){
    if(Array.isArray(data.objects))collabState.objects=data.objects;
    if(data.object?.id){
      viewer?.updatePlacedObjectPosition?.(data.object.id,data.object.x,data.object.z);
    }
  }else if(kind==='suggestions'){
    if(Array.isArray(data.suggestions))collabState.suggestions=data.suggestions;
  }else if(kind==='chat'){
    const prev=lastChatIdSeen;
    if(Array.isArray(data.messages))collabState.chat=data.messages;
    const latest=data.latest||collabState.chat[collabState.chat.length-1];
    if(latest&&latest.id&&latest.id!==prev){
      lastChatIdSeen=latest.id;
      if(!chatDockOpen&&latest.ownerId!==collabState.selfId){
        chatUnread=Math.min(99,chatUnread+1);
        updateChatUnreadBadge();
      }
    }
  }
  if(data.worldMap&&serverStats)serverStats.worldMap=data.worldMap;
  syncCollabToViewer();
  renderEntryWorldMap();
  renderWorldLiveMinimap();
  renderLiveTicker();
  if(chatDockOpen)renderChatDock();
}

async function fetchCollabState(){
  try{
    const res=await fetch('./api/collab/state',{cache:'no-store'});
    if(res.ok)applyCollabPayload('snapshot',await res.json());
  }catch{}
}

function connectCollabStream(){
  if(collabEventSource)return;
  fetchCollabState();
  if(typeof EventSource==='undefined'){
    if(!collabPollTimer)collabPollTimer=setInterval(fetchCollabState,4000);
    return;
  }
  try{
    const es=new EventSource('./api/collab/stream');
    collabEventSource=es;
    ['snapshot','peers','plots','objects','object_moved','suggestions','chat'].forEach(ev=>{
      es.addEventListener(ev,e=>{
        try{applyCollabPayload(ev,JSON.parse(e.data));}catch{}
      });
    });
    es.onerror=()=>{
      es.close();
      collabEventSource=null;
      if(!collabPollTimer)collabPollTimer=setInterval(fetchCollabState,4000);
      setTimeout(()=>{
        if(!collabEventSource&&document.visibilityState==='visible')connectCollabStream();
      },8000);
    };
    if(collabPollTimer){clearInterval(collabPollTimer);collabPollTimer=null;}
  }catch{
    if(!collabPollTimer)collabPollTimer=setInterval(fetchCollabState,4000);
  }
}

async function teleportToPlot(plot,focusObj=null){
  if(!plot)return;
  const v=await load();
  if(!v?.gotoCoords)return;
  const r=Number(plot.r)||4.2;
  const standZ=Math.max(-32,plot.z-r-3.0);
  const lx=focusObj?Number(focusObj.x):plot.x;
  const lz=focusObj?Number(focusObj.z):plot.z;
  v.gotoCoords(plot.x,standZ,lx,lz);
}

async function movePlacedObjectAction({id,x,z,plotId}={}){
  if(!id)return;
  const res=await fetch('./api/collab/build/move',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sid:sessionSid,id,x,z})
  }).catch(()=>null);
  if(res?.ok){
    const d=await res.json().catch(()=>({}));
    if(d.object){
      const idx=collabState.objects.findIndex(o=>o.id===d.object.id);
      if(idx>=0)collabState.objects[idx]=d.object;
      viewer?.updatePlacedObjectPosition?.(d.object.id,d.object.x,d.object.z);
    }
    const moveMsg={
      en:'↔️ Model moved inside your workspace'+(plotId?' ('+plotId+')':'')+'!',
      tr:'↔️ Nesne çalışma alanında yeni konumuna taşındı'+(plotId?' ('+plotId+')':'')+'!',
      ro:'↔️ Modelul a fost mutat în parcela ta'+(plotId?' ('+plotId+')':'')+'!',
      uk:'↔️ Модель переміщено у твоїй ділянці'+(plotId?' ('+plotId+')':'')+'!'
    }[language]||'↔️ Model moved!';
    toast(moveMsg);
  }
}

async function sendCollabPose(force=false){
  if(!viewer)return;
  const now=Date.now();
  const px=Number(playerPose.x)||0;
  const pz=Number(playerPose.z)||0;
  const pyaw=Number(playerPose.yaw)||0;
  const key=`${Math.round(px*2)}:${Math.round(pz*2)}:${Math.round(pyaw*10)}:${activeStepIndex}`;
  if(!force&&now-lastPoseSentAt<700)return;
  if(!force&&key===lastPoseKeySent&&now-lastPoseSentAt<4000)return;
  lastPoseSentAt=now;
  lastPoseKeySent=key;
  try{
    const p=computeProgress(state,language);
    const schoolObj=getSchool(state.explorer.school||draftForm.school||PARTNER_SCHOOLS[0].name);
    const uname=(state.explorer.username||draftForm.username||'Guest').trim().slice(0,24)||'Guest';
    const fni=(state.explorer.firstNameInitial||draftForm.firstNameInitial||uname).trim().slice(0,30)||uname;
    const res=await fetch('./api/collab/pose',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        sid:sessionSid,
        username:uname,
        firstNameInitial:fni,
        country:state.explorer.country||schoolObj.country||'TR',
        school:schoolObj.name,
        avatarId:state.explorer.avatarId||'drop',
        role:state.explorer.role||'detective',
        x:px,y:2.12,z:pz,yaw:pyaw,
        zoneIndex:Number.isInteger(playerPose.nearestIndex)?playerPose.nearestIndex:activeStepIndex,
        score:p.score,
        bonusScore:collabWallet.bonusScore,
        zonesDone:p.completedZones,
        rentedPlotId:collabWallet.rentedPlotId||'',
        guest:!fbUser
      })
    });
    if(res.ok){
      const d=await res.json();
      if(d.you&&d.you!==collabState.selfId){
        collabState.selfId=d.you;
        syncCollabToViewer();
      }
    }
  }catch{}
}

function renderEntryWorldMap(){
  const strip=$('entry-world-map-strip');
  if(!strip)return;
  const welcome=$('welcome');
  if(welcome&&welcome.hidden)return;
  const snap=buildCommunitySnapshot();
  const schoolName=$('entry-school')?.value||state.explorer.school||draftForm.school||PARTNER_SCHOOLS[0].name;
  const schoolObj=getSchool(schoolName);
  const country=state.explorer.entered?(state.explorer.country||schoolObj.country):schoolObj.country;
  const meText={tr:'Ben',en:'Me',ro:'Eu',uk:'Я'}[language]||'Me';
  const wm=collabState.worldMap&&Object.keys(collabState.worldMap).length?collabState.worldMap:(snap.worldMap||{});
  const svg=renderWorldMapSvg({
    selfCountry:country||'TR',
    selfSchool:schoolObj.name,
    selfLabel:meText,
    worldMap:wm,
    onlineList:snap.online||[],
    compact:false,
    lang:language
  });
  const myHub=hubKeyFor(country||'TR',schoolObj.name);
  const rentedCount=(collabState.plots||[]).filter(p=>p.rented).length;
  strip.innerHTML=
    '<div class="rg-wm-strip-head">'+
      '<div><strong>🌍 '+esc(COLLAB_LABELS.worldStripTitle)+'</strong><small>'+esc(COLLAB_LABELS.worldStripSub)+'</small></div>'+
      '<div class="rg-wm-strip-badges">'+
        '<span class="rg-wm-me-pill">📍 '+esc(meText)+': '+esc(shortSchoolName(schoolObj.name))+'</span>'+
        '<span class="rg-wm-stat-pill">🟢 '+Math.max(1,snap.onlineCount||0)+'</span>'+
        '<span class="rg-wm-stat-pill">🏗️ '+(collabState.objects||[]).length+' · 🏷️ '+rentedCount+'/7</span>'+
      '</div>'+
    '</div>'+
    '<div class="rg-wm-strip-svg" data-my-hub="'+esc(myHub)+'">'+svg+'</div>';
}

function toggleChatDock(forceState){
  const dock=$('world-chat-dock');
  if(!dock)return;
  chatDockOpen=typeof forceState==='boolean'?forceState:!chatDockOpen;
  dock.hidden=!chatDockOpen;
  if(chatDockOpen){
    chatUnread=0;
    updateChatUnreadBadge();
    renderChatDock();
    const inp=$('rg-chat-input');
    if(inp)setTimeout(()=>inp.focus(),40);
  }
}

async function sendChatMessage(rawText){
  const text=String(rawText||'').trim();
  if(!text)return;
  const schoolObj=getSchool(state.explorer.school||draftForm.school||PARTNER_SCHOOLS[0].name);
  const uname=(state.explorer.username||draftForm.username||'Guest').trim().slice(0,24)||'Guest';
  try{
    const res=await fetch('./api/collab/chat',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        sid:sessionSid,
        username:uname,
        country:state.explorer.country||schoolObj.country||'TR',
        school:schoolObj.name,
        avatarId:state.explorer.avatarId||'drop',
        text
      })
    });
    if(res.status===429){toast(COLLAB_LABELS.chatCooldown);return;}
    if(res.ok){
      const inp=$('rg-chat-input');
      if(inp)inp.value='';
      const d=await res.json();
      if(d.message&&!collabState.chat.some(m=>m.id===d.message.id)){
        collabState.chat.push(d.message);
        lastChatIdSeen=d.message.id;
      }
      renderChatDock();
    }
  }catch{}
}

let lastChatPeersSig='',lastChatMsgsSig='';

function renderChatDock(){
  const dock=$('world-chat-dock');
  if(!dock||dock.hidden)return;
  const peers=collabState.peers||[];
  const peerChips=peers.slice(0,10).map(pr=>
    '<span class="rg-chat-peer">'+esc(getCountry(pr.country).flag)+' @'+esc(pr.username)+'</span>'
  ).join('');
  const msgs=(collabState.chat||[]).slice(-40);
  const msgHtml=msgs.length?msgs.map(m=>{
    const isMe=collabState.selfId&&m.ownerId===collabState.selfId;
    const isSys=Boolean(m.system);
    const timeStr=new Date(m.ts||Date.now()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    return '<div class="rg-chat-msg'+(isMe?' me':'')+(isSys?' sys':'')+'">'+
      '<div class="rg-chat-msg-head"><strong>'+esc(isSys?'⚡':getCountry(m.country).flag)+' '+esc(isSys?'REGEN':'@'+m.username)+'</strong><small>'+esc(timeStr)+'</small></div>'+
      '<p>'+esc(m.text)+'</p>'+
    '</div>';
  }).join(''):'<p class="rg-chat-empty">'+esc(COLLAB_LABELS.chatEmpty)+'</p>';

  if(!$('rg-chat-form')){
    dock.innerHTML=
      '<div class="rg-chat-head">'+
        '<strong>💬 '+esc(COLLAB_LABELS.chatTitle)+' <small id="rg-chat-online"></small></strong>'+
        '<button type="button" id="rg-chat-close" aria-label="Close">×</button>'+
      '</div>'+
      '<div class="rg-chat-peers" id="rg-chat-peers"></div>'+
      '<div class="rg-chat-messages" id="rg-chat-messages"></div>'+
      '<div class="rg-chat-quick">'+
        [COLLAB_LABELS.quick1,COLLAB_LABELS.quick2,COLLAB_LABELS.quick3,COLLAB_LABELS.quick4].map(q=>
          '<button type="button" data-quick-chat="'+esc(q)+'">'+esc(q)+'</button>'
        ).join('')+
      '</div>'+
      '<form id="rg-chat-form" class="rg-chat-form">'+
        '<input id="rg-chat-input" maxlength="160" autocomplete="off" placeholder="'+esc(COLLAB_LABELS.chatPh)+'">'+
        '<button type="submit">'+esc(COLLAB_LABELS.chatSend)+'</button>'+
      '</form>';
    lastChatPeersSig='';
    lastChatMsgsSig='';
    $('rg-chat-close').onclick=()=>toggleChatDock(false);
    dock.querySelectorAll('[data-quick-chat]').forEach(b=>b.onclick=()=>sendChatMessage(b.dataset.quickChat));
    $('rg-chat-form').onsubmit=e=>{
      e.preventDefault();
      sendChatMessage($('rg-chat-input')?.value||'');
    };
  }

  const onl=$('rg-chat-online');
  if(onl)onl.textContent='('+Math.max(1,peers.length)+' '+COLLAB_LABELS.chatOnline+')';

  const peersBox=$('rg-chat-peers');
  if(peersBox&&peerChips!==lastChatPeersSig){
    lastChatPeersSig=peerChips;
    peersBox.hidden=!peerChips;
    peersBox.innerHTML=peerChips;
  }

  const box=$('rg-chat-messages');
  if(box&&msgHtml!==lastChatMsgsSig){
    lastChatMsgsSig=msgHtml;
    box.innerHTML=msgHtml;
    box.scrollTop=box.scrollHeight;
  }
}

function openCollabStudio(tab='plots',preselectPlotId=''){
  $('routes')?.classList.remove('open');
  const plots=collabState.plots||[];
  const ownPlot=getOwnRentedPlot();
  const activeTargetPlotId=preselectPlotId||ownPlot?.id||'';
  const availPts=getAvailableRentPoints();
  const schoolObj=getSchool(state.explorer.school||draftForm.school||PARTNER_SCHOOLS[0].name);
  const uname=(state.explorer.username||draftForm.username||'Guest').trim().slice(0,24)||'Guest';

  const kpiStrip=
    '<div class="rg-collab-kpi">'+
      '<span>✦ <strong>'+availPts+'</strong> '+esc(COLLAB_LABELS.availPts)+' <small>'+esc(COLLAB_LABELS.welcomeGrant)+'</small></span>'+
      '<span class="rg-double-badge">⚡ '+esc(COLLAB_LABELS.bonusEarned)+': +'+collabWallet.bonusScore+' ✦</span>'+
    '</div>';

  const tabsHtml=
    '<div class="rg-padlet-tabs">'+
      '<button type="button" data-collab-tab="plots" aria-pressed="'+(tab==='plots')+'">'+esc(COLLAB_LABELS.tabPlots)+'</button>'+
      '<button type="button" data-collab-tab="build" aria-pressed="'+(tab==='build')+'">'+esc(COLLAB_LABELS.tabBuild)+'</button>'+
      '<button type="button" data-collab-tab="suggest" aria-pressed="'+(tab==='suggest')+'">'+esc(COLLAB_LABELS.tabSuggest)+' ('+(collabState.suggestions||[]).length+')</button>'+
    '</div>';

  let bodyHtml='';
  if(tab==='plots'){
    const cards=plots.map(p=>{
      const isMine=Boolean(p.rented&&((collabState.selfId&&p.lease?.ownerId===collabState.selfId)||collabWallet.rentedPlotId===p.id));
      const statusTxt=isMine?COLLAB_LABELS.rentedByYou:p.rented?(COLLAB_LABELS.rentedByOther+': @'+p.lease?.username):COLLAB_LABELS.freePlot;
      return '<article class="rg-plot-card'+(isMine?' mine':p.rented?' busy':'')+'">'+
        '<div class="rg-plot-head"><strong>'+esc(p.id)+' · '+esc(pick(p.label,language))+'</strong><span class="rg-double-badge">'+(p.rented?'2×':p.rentCost+' ✦')+'</span></div>'+
        '<small class="rg-plot-status">'+esc(statusTxt)+(p.rented&&p.lease?.activityTitle?' — '+esc(p.lease.activityTitle):'')+'</small>'+
        (!p.rented?
          '<input type="text" data-plot-title="'+esc(p.id)+'" maxlength="60" placeholder="'+esc(COLLAB_LABELS.actTitlePh)+'">'+
          '<select data-plot-type="'+esc(p.id)+'">'+ACTIVITY_TYPES.map(t=>'<option value="'+t.id+'">'+esc(pick(t.label,language))+'</option>').join('')+'</select>'+
          '<div class="actions"><button type="button" class="primary" data-rent-plot="'+esc(p.id)+'" data-rent-cost="'+p.rentCost+'">'+esc(COLLAB_LABELS.rentBtn)+' (-'+p.rentCost+' ✦)</button><button type="button" data-go-plot="'+esc(p.id)+'">'+esc(COLLAB_LABELS.goPlotBtn)+'</button></div>'
          :'<div class="actions"><button type="button" data-go-plot="'+esc(p.id)+'">'+esc(COLLAB_LABELS.goPlotBtn)+'</button>'+
           '<button type="button" class="primary" data-build-plot="'+esc(p.id)+'">'+esc(COLLAB_LABELS.buildHereBtn)+'</button>'+
           (isMine?'<button type="button" data-release-plot="'+esc(p.id)+'">'+esc(COLLAB_LABELS.releaseBtn)+'</button>':'')+'</div>')+
      '</article>';
    }).join('');
    bodyHtml='<div class="rg-collab-grid">'+(cards||'<p class="meta">Loading plots…</p>')+'</div>';
  }else if(tab==='build'){
    const rentedOptions=plots.filter(p=>p.rented).map(p=>
      '<option value="'+esc(p.id)+'"'+(activeTargetPlotId===p.id?' selected':'')+'>'+esc(p.id+' · '+COLLAB_LABELS.plotTarget2x+' — '+(p.lease?.activityTitle||''))+'</option>'
    ).join('');
    const modelGrid=ECO_MODELS.map(m=>
      '<button type="button" class="rg-model-card'+(collabSelectedModel===m.id?' active':'')+'" data-eco-model="'+m.id+'"><span>'+m.icon+'</span><strong>'+esc(pick(m.label,language))+'</strong></button>'
    ).join('');
    const objRows=(collabState.objects||[]).slice().reverse().slice(0,20).map(o=>{
      const mine=collabState.selfId&&o.ownerId===collabState.selfId;
      return '<div class="rg-live-obj-row">'+
        '<span>'+(o.doubleAwarded?'<b class="rg-double-mini">2×</b> ':'')+'<strong>@'+esc(o.username)+'</strong> · '+esc(o.modelType.replace('_',' '))+(o.suggestion?' — “'+esc(o.suggestion)+'”':'')+'</span>'+
        '<span class="actions" style="margin:0"><button type="button" data-goto-obj-x="'+o.x+'" data-goto-obj-z="'+o.z+'">📍</button>'+(mine?'<button type="button" data-del-obj="'+esc(o.id)+'">'+esc(COLLAB_LABELS.delBtn)+'</button>':'')+'</span>'+
      '</div>';
    }).join('');
    bodyHtml=
      '<p class="meta" style="margin:4px 0 8px"><strong>'+esc(COLLAB_LABELS.chooseModel)+'</strong></p>'+
      '<div class="rg-model-grid">'+modelGrid+'</div>'+
      '<div class="rg-build-form">'+
        '<label><span>'+esc(COLLAB_LABELS.targetLabel)+'</span><select id="collab-target-plot"><option value="">'+esc(COLLAB_LABELS.currentPos)+'</option>'+rentedOptions+'</select></label>'+
        '<label><span>'+esc(COLLAB_LABELS.tabSuggest)+'</span><input id="collab-build-suggestion" maxlength="140" placeholder="'+esc(COLLAB_LABELS.suggInputPh)+'"></label>'+
        '<button type="button" id="collab-place-submit" class="primary">'+esc(COLLAB_LABELS.placeBtn)+'</button>'+
      '</div>'+
      '<h3 style="margin:12px 0 6px;font-size:13.5px;color:#0f332c">'+esc(COLLAB_LABELS.liveObjects)+' ('+(collabState.objects||[]).length+')</h3>'+
      '<div class="rg-live-obj-list">'+(objRows||'<p class="meta">'+esc(COLLAB_LABELS.noObjects)+'</p>')+'</div>';
  }else{
    const rentedOptions=plots.filter(p=>p.rented).map(p=>
      '<option value="'+esc(p.id)+'"'+(activeTargetPlotId===p.id?' selected':'')+'>'+esc(p.id+' · '+COLLAB_LABELS.plotTarget2x)+'</option>'
    ).join('');
    const items=(collabState.suggestions||[]).slice().reverse().map(s=>
      '<article class="rg-sugg-item">'+
        '<div><strong>'+esc(getCountry(s.country).flag)+' @'+esc(s.username)+'</strong>'+(s.plotId?' <span class="rg-double-mini">'+esc(s.plotId)+' · 2×</span>':'')+'</div>'+
        '<p>'+esc(s.text)+'</p>'+
      '</article>'
    ).join('');
    bodyHtml=
      '<form id="collab-sugg-form" class="rg-build-form">'+
        '<label><span>'+esc(COLLAB_LABELS.targetLabel)+'</span><select id="collab-sugg-plot"><option value="">'+esc(COLLAB_LABELS.currentPos.replace('15','10'))+'</option>'+rentedOptions+'</select></label>'+
        '<textarea id="collab-sugg-text" rows="2" maxlength="160" placeholder="'+esc(COLLAB_LABELS.suggPh)+'" required></textarea>'+
        '<button type="submit" class="primary">'+esc(COLLAB_LABELS.suggSend)+'</button>'+
      '</form>'+
      '<div class="rg-sugg-list" style="margin-top:10px">'+(items||'<p class="meta">'+esc(COLLAB_LABELS.suggEmpty)+'</p>')+'</div>';
  }

  showWide(COLLAB_LABELS.modalTitle,kpiStrip+tabsHtml+bodyHtml);
  $('wide-dialog-body').querySelectorAll('[data-collab-tab]').forEach(b=>b.onclick=()=>openCollabStudio(b.dataset.collabTab));
  $('wide-dialog-body').querySelectorAll('[data-go-plot]').forEach(b=>b.onclick=async()=>{
    const pl=plots.find(x=>x.id===b.dataset.goPlot);
    if(!pl)return;
    closeWide();
    await teleportToPlot(pl);
  });
  $('wide-dialog-body').querySelectorAll('[data-build-plot]').forEach(b=>b.onclick=()=>openCollabStudio('build',b.dataset.buildPlot));
  $('wide-dialog-body').querySelectorAll('[data-rent-plot]').forEach(b=>b.onclick=async()=>{
    const pid=b.dataset.rentPlot;
    const cost=Number(b.dataset.rentCost)||20;
    const curAvail=getAvailableRentPoints();
    if(curAvail<cost){toast(COLLAB_LABELS.rentErrPts);return;}
    const titleInput=$('wide-dialog-body').querySelector('[data-plot-title="'+pid+'"]');
    const typeSel=$('wide-dialog-body').querySelector('[data-plot-type="'+pid+'"]');
    const res=await fetch('./api/collab/plot/rent',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        sid:sessionSid,plotId:pid,availablePoints:curAvail,
        username:uname,country:state.explorer.country||schoolObj.country||'TR',
        school:schoolObj.name,avatarId:state.explorer.avatarId||'drop',
        activityTitle:titleInput?.value||'',activityType:typeSel?.value||'water_lab'
      })
    }).catch(()=>null);
    if(!res){return;}
    const d=await res.json().catch(()=>({}));
    if(res.status===409){toast(COLLAB_LABELS.rentErrTaken);return;}
    if(!res.ok){toast(COLLAB_LABELS.rentErrPts);return;}
    collabWallet.spentRent+=(Number(d.cost)||0);
    collabWallet.rentedPlotId=pid;
    saveCollabWallet();
    if(d.plots)collabState.plots=d.plots;
    syncCollabToViewer();
    updateProgressUI();
    const rentedPlot=(collabState.plots||[]).find(x=>x.id===pid);
    if(rentedPlot&&viewer)teleportToPlot(rentedPlot);
    toast(COLLAB_LABELS.rentOk);
    openCollabStudio('build',pid);
  });
  $('wide-dialog-body').querySelectorAll('[data-release-plot]').forEach(b=>b.onclick=async()=>{
    const pid=b.dataset.releasePlot;
    const res=await fetch('./api/collab/plot/release',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({sid:sessionSid,plotId:pid})
    }).catch(()=>null);
    if(res?.ok){
      const d=await res.json();
      if(collabWallet.rentedPlotId===pid)collabWallet.rentedPlotId='';
      saveCollabWallet();
      if(d.plots)collabState.plots=d.plots;
      syncCollabToViewer();
      openCollabStudio('plots');
    }
  });
  $('wide-dialog-body').querySelectorAll('[data-eco-model]').forEach(b=>b.onclick=()=>{
    collabSelectedModel=b.dataset.ecoModel;
    $('wide-dialog-body').querySelectorAll('[data-eco-model]').forEach(x=>x.classList.toggle('active',x===b));
  });
  if($('collab-place-submit'))$('collab-place-submit').onclick=async()=>{
    const targetPlot=$('collab-target-plot')?.value||'';
    const sugg=$('collab-build-suggestion')?.value?.trim()||'';
    const res=await fetch('./api/collab/build',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        sid:sessionSid,modelType:collabSelectedModel,plotId:targetPlot,
        x:playerPose.x,z:playerPose.z,rotationY:playerPose.yaw||0,
        username:uname,country:state.explorer.country||schoolObj.country||'TR',
        school:schoolObj.name,avatarId:state.explorer.avatarId||'drop',suggestion:sugg
      })
    }).catch(()=>null);
    if(!res?.ok)return;
    const d=await res.json();
    const awarded=Number(d.pointsAwarded)||15;
    collabWallet.bonusScore+=awarded;
    collabWallet.placedCount+=1;
    saveCollabWallet();
    if(d.object&&!collabState.objects.some(o=>o.id===d.object.id))collabState.objects.push(d.object);
    syncCollabToViewer();
    updateProgressUI();
    const dragHint={
      en:' · Drag model to reposition inside workspace!',
      tr:' · Çalışma alanında nesneyi sürükleyip taşıyabilirsin!',
      ro:' · Trage modelul pentru a-l muta în parcelă!',
      uk:' · Перетягуй модель усередині ділянки!'
    }[language]||'';
    toast(COLLAB_LABELS.placedOk+' (+'+awarded+' ✦'+(d.doubleAwarded?' · 2×!':'')+')'+dragHint);
    if(d.object){
      closeWide();
      const boundPlot=d.object.plotId?(collabState.plots||[]).find(x=>x.id===d.object.plotId):null;
      if(boundPlot){
        await teleportToPlot(boundPlot,d.object);
      }else{
        const v=await load();
        v?.gotoCoords?.(d.object.x,d.object.z-5.2,d.object.x,d.object.z);
      }
    }
  };
  $('wide-dialog-body').querySelectorAll('[data-goto-obj-x]').forEach(b=>b.onclick=async()=>{
    const x=Number(b.dataset.gotoObjX)||0,z=Number(b.dataset.gotoObjZ)||0;
    closeWide();
    const v=await load();
    v?.gotoCoords?.(x,z-5.2,x,z);
  });
  $('wide-dialog-body').querySelectorAll('[data-del-obj]').forEach(b=>b.onclick=async()=>{
    const res=await fetch('./api/collab/build/delete',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({sid:sessionSid,id:b.dataset.delObj})
    }).catch(()=>null);
    if(res?.ok){
      const d=await res.json();
      if(d.objects)collabState.objects=d.objects;
      syncCollabToViewer();
      openCollabStudio('build');
    }
  });
  if($('collab-sugg-form'))$('collab-sugg-form').onsubmit=async e=>{
    e.preventDefault();
    const text=$('collab-sugg-text')?.value?.trim()||'';
    if(text.length<2)return;
    const plotId=$('collab-sugg-plot')?.value||'';
    const res=await fetch('./api/collab/suggest',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        sid:sessionSid,text,plotId,zoneIndex:activeStepIndex,
        username:uname,country:state.explorer.country||schoolObj.country||'TR',
        school:schoolObj.name,avatarId:state.explorer.avatarId||'drop'
      })
    }).catch(()=>null);
    if(!res?.ok)return;
    const d=await res.json();
    const awarded=Number(d.pointsAwarded)||10;
    collabWallet.bonusScore+=awarded;
    collabWallet.suggestionsCount+=1;
    saveCollabWallet();
    if(d.item&&!collabState.suggestions.some(s=>s.id===d.item.id))collabState.suggestions.push(d.item);
    updateProgressUI();
    toast(COLLAB_LABELS.suggOk+' (+'+awarded+' ✦'+(d.doubleAwarded?' · 2×!':'')+')');
    openCollabStudio('suggest');
  };
}

const topics=c.topics.map(t=>({title:t[0],reading:t[1],task:t[2]}));

// === v13.2 PEACEVERSE-Inspired Guided Flash-Card, Live Activity Ticker & Realistic eTwinning Scenes ===
const ZONE_SCENE_MAP=['water','water','careers','materials','water','water','energy'];
const ETWINNING_SCENES={
  water:{
    id:'water',
    img:'./assets/scenes/scene-water.jpg',
    zoneIndex:0,
    icon:'💧',
    title:{en:'Water Transformation: Polluted Drought → Living Wetlands',tr:'Su Dönüşümü: Kuraklık ve Kirlilikten → Yaşayan Sulak Alanlara',ro:'Transformarea Apei: Secetă → Zone Umede Vii',uk:'Трансформація води: Посуха → Живі водно-болотні угіддя'},
    desc:{en:'From cracked dry beds and leaking pipes to circular filtration basins, biodiversity and clean coastal water.',tr:'Çatlamış kuru yataklardan ve sızıntılı borulardan döngüsel arıtma havuzlarına, biyoçeşitliliğe ve temiz kıyı sularına.',ro:'De la albii uscate la bazine circulare de filtrare și apă curată.',uk:'Від висохлих русел до кругових басейнів очищення та чистої води.'},
    q:{en:'Which everyday water leak or waste point at your school would you transform first?',tr:'Okulunda ilk hangi su sızıntısını veya israf noktasını dönüştürmek istersin?',ro:'Ce sursă de risipă a apei ai transforma prima la școală?',uk:'Яке місце втрат води у школі ти б оновив першим?'}
  },
  energy:{
    id:'energy',
    img:'./assets/scenes/scene-energy.jpg',
    zoneIndex:6,
    icon:'⚡',
    title:{en:'Energy & City: Heavy Smoke → Solar Roofs & Wind Coast',tr:'Enerji ve Şehir: Sanayi Dumanından → Güneş Çatılı ve Rüzgârlı Şehre',ro:'Energie & Oraș: Fum → Acoperișuri Solare și Eoliene',uk:'Енергія і місто: Дим → Сонячні дахи та вітропарк'},
    desc:{en:'From fossil-heavy industrial harbors to solar-roofed schools, green courtyards, bike bridges and coastal wind turbines.',tr:'Fosil yakıtlı sanayi limanlarından güneş panelli okullara, yeşil avlulara, yaya köprülerine ve kıyı rüzgâr türbinlerine.',ro:'De la porturi industriale la școli solare, curți verzi și turbine eoliene.',uk:'Від промислових портів до сонячних шкіл та берегових вітротурбін.'},
    q:{en:'Where would solar panels or a small wind model save the most energy on your campus?',tr:'Okul kampüsünde güneş paneli veya rüzgâr modeli en çok nerede enerji tasarrufu sağlar?',ro:'Unde ar economisi panourile solare cea mai multă energie?',uk:'Де сонячні панелі заощадять найбільше енергії?'}
  },
  materials:{
    id:'materials',
    img:'./assets/scenes/scene-materials.jpg',
    zoneIndex:3,
    icon:'♻️',
    title:{en:'Materials Cycle: Waste Piles → Circular Maker Lab',tr:'Malzeme Döngüsü: Atık Yığınlarından → Döngüsel Tasarım Atölyesine',ro:'Ciclul Materialelor: Deșeuri → Atelier Circular',uk:'Цикл матеріалів: Сміття → Кругова майстерня'},
    desc:{en:'From overflowing landfills and e-waste to bright glass-and-timber maker labs where students repair, sort and upcycle.',tr:'Taşan çöp ve e-atık yığınlarından öğrencilerin onardığı, ayrıştırdığı ve ileri dönüştürdüğü aydınlık tasarım atölyelerine.',ro:'De la gropi de gunoi la ateliere luminoase de reparare și reciclare.',uk:'Від звалищ до світлих майстерень ремонту й апсайклінгу.'},
    q:{en:'What discarded classroom item can your team upcycle into a STEM water prototype?',tr:'Sınıfınızda atıl duran hangi malzemeyi bir STEM su prototipine dönüştürebilirsiniz?',ro:'Ce obiect din clasă poate deveni un prototip STEM?',uk:'Яку річ у класі можна перетворити на STEM-прототип?'}
  },
  careers:{
    id:'careers',
    img:'./assets/scenes/scene-careers.jpg',
    zoneIndex:2,
    icon:'👩‍🔬',
    title:{en:'Future Skills: Old Factory → Green–Blue Innovation Lab',tr:'Geleceğin Meslekleri: Eski Fabrikadan → Yeşil–Mavi İnovasyon Labına',ro:'Cariere Verzi–Albastre: Fabrică Veche → Lab de Inovație',uk:'Зелено-сині професії: Старий завод → Інноваційна лабораторія'},
    desc:{en:'From aging industrial halls to daylight innovation studios where young engineers model watersheds, sensors and blue cities.',tr:'Eski endüstri salonlarından genç mühendislerin havza, sensör ve mavi şehir modelleri ürettiği gün ışıklı laboratuvarlara.',ro:'De la hale vechi la studiouri unde elevii modelează senzori și orașe albastre.',uk:'Від старих цехів до сучасних студій моделювання датчиків і синіх міст.'},
    q:{en:'Which green–blue engineering or design role fits your strengths best?',tr:'Hangi yeşil–mavi mühendislik veya tasarım rolü sana en çok uyuyor?',ro:'Ce rol de inginerie verde–albastră ți se potrivește?',uk:'Яка зелено-синя інженерна роль тобі найближча?'}
  }
};

const GUIDE_LABELS={
  en:{
    station:'Stop',pill:'Guide',start:'🎯 Start Task',listen:'🔊 Listen',snap:'📸 Snap',next:'Next ▶',
    l1:'Read & listen to this district brief (+10 ✦).',
    l2:'Solve the interactive water/eco task (+20 ✦).',
    l3:'Tick team action & snap screenshot (+10 ✦) for January Padlet!',
    tickerEmpty:'🏷️ Rent an activity plot (2× points) · 🏗️ Place live 3D eco-models · 💬 Chat with TR/RO/UA teams!',
    tickerLive:'LIVE',
    muralZoom:'Click visual to enlarge',muralGoZone:'Go to related district →',
    sceneCaption:'eTwinning Transformation Visual · Before → Regenerated Future'
  },
  tr:{
    station:'Durak',pill:'Rehber',start:'🎯 Göreve Başla',listen:'🔊 Dinle',snap:'📸 Yakala',next:'Sonraki ▶',
    l1:'Bu bölgenin özetini oku ve sesli rehberi dinle (+10 ✦).',
    l2:'Etkileşimli su / eko görev sorusunu çöz (+20 ✦).',
    l3:'Ekip adımını işaretle ve Ocak Padlet için görüntü al (+10 ✦)!',
    tickerEmpty:'🏷️ Etkinlik alanı kirala & 2× puan kazan · 🏗️ Canlı 3B model koy · 💬 TR/RO/UA ortaklarla sohbet et!',
    tickerLive:'CANLI',
    muralZoom:'Görseli büyütmek için tıkla',muralGoZone:'İlgili bölgeye git →',
    sceneCaption:'eTwinning Dönüşüm Görseli · Önce → Yenileyici Gelecek'
  },
  ro:{
    station:'Stația',pill:'Ghid',start:'🎯 Începe Sarcina',listen:'🔊 Ascultă',snap:'📸 Capturează',next:'Înainte ▶',
    l1:'Citește și ascultă rezumatul zonei (+10 ✦).',
    l2:'Rezolvă simularea eco interactivă (+20 ✦).',
    l3:'Bifează pasul echipei și fă captură pentru Padlet Ianuarie (+10 ✦)!',
    tickerEmpty:'🏷️ Închiriază o parcelă (2× puncte) · 🏗️ Plasează modele 3D · 💬 Chat live TR/RO/UA!',
    tickerLive:'LIVE',
    muralZoom:'Apasă pentru a mări',muralGoZone:'Mergi la zona asociată →',
    sceneCaption:'Vizual Transformare eTwinning · Înainte → Viitor Regenerativ'
  },
  uk:{
    station:'Зупинка',pill:'Гід',start:'🎯 Почати завдання',listen:'🔊 Слухати',snap:'📸 Зняти',next:'Далі ▶',
    l1:'Прочитай та прослухай опис зони (+10 ✦).',
    l2:'Виконай інтерактивне еко-завдання (+20 ✦).',
    l3:'Познач дію команди та зроби скріншот для Padlet (+10 ✦)!',
    tickerEmpty:'🏷️ Орендуй ділянку (2× бали) · 🏗️ Розміщуй 3D-моделі · 💬 Живий чат TR/RO/UA!',
    tickerLive:'НАЖИВО',
    muralZoom:'Натисни, щоб збільшити',muralGoZone:'До пов’язаної зони →',
    sceneCaption:'Візуал трансформації eTwinning · До → Відновлювальне майбутнє'
  }
}[language]||{};

let guideCardOpen=typeof window!=='undefined'?window.innerWidth>920:true;
let lastTickerSig='';

function renderLiveTicker(){
  const el=$('regen-live-ticker');
  if(!el||!viewer)return;
  el.hidden=false;
  const items=[];
  for(const pl of (collabState.plots||[]).filter(x=>x.rented)){
    items.push('🏷️ @'+esc(pl.lease?.username||'Team')+' → '+esc(pl.id)+' ('+esc(pl.lease?.activityTitle||'2×')+') · 2×');
  }
  for(const o of (collabState.objects||[]).slice(-6).reverse()){
    items.push((o.doubleAwarded?'⚡2× ':'🏗️ ')+'@'+esc(o.username)+' · '+esc(String(o.modelType||'').replace('_',' ')));
  }
  for(const s of (collabState.suggestions||[]).slice(-4).reverse()){
    items.push('💡 @'+esc(s.username)+': “'+esc(String(s.text||'').slice(0,48))+'”');
  }
  for(const m of (collabState.chat||[]).filter(x=>!x.system).slice(-3).reverse()){
    items.push('💬 @'+esc(m.username)+': '+esc(String(m.text||'').slice(0,42)));
  }
  const sig=language+'|'+items.join('|');
  if(sig===lastTickerSig)return;
  lastTickerSig=sig;
  const contentHtml=items.length
    ?items.map(t=>'<span class="rg-tk-item">'+t+'</span>').join('')
    :'<span class="rg-tk-item">'+esc(GUIDE_LABELS.tickerEmpty)+'</span>';
  const dur=Math.max(24,items.length*6.5);
  el.innerHTML='<span class="rg-tk-live">● '+esc(GUIDE_LABELS.tickerLive)+'</span>'+
    '<div class="rg-tk-track"><div class="rg-tk-move" style="animation-duration:'+dur+'s">'+contentHtml+contentHtml+'</div></div>';
}

function speakGuideCard(i){
  try{
    if(!window.speechSynthesis)return;
    window.speechSynthesis.cancel();
    const t=topics[i]||topics[0];
    const text=[t?.title||'',GUIDE_LABELS.l1,GUIDE_LABELS.l2,GUIDE_LABELS.l3].join(' ');
    const u=new SpeechSynthesisUtterance(text);
    u.lang=language==='tr'?'tr-TR':language==='ro'?'ro-RO':language==='uk'?'uk-UA':'en-GB';
    u.rate=0.98;
    window.speechSynthesis.speak(u);
  }catch{}
}

function renderGuidedFlashCard(){
  const root=$('regen-flash-card-root');
  if(!root)return;
  if(!viewer){root.hidden=true;return;}
  root.hidden=false;
  const p=computeProgress(state,language);
  const i=Math.max(0,Math.min(topics.length-1,activeStepIndex||0));
  const t=topics[i]||topics[0];
  const q=ZONE_QUESTS[i];
  const num=String(i+1).padStart(2,'0');
  if(!guideCardOpen){
    root.innerHTML='<button type="button" id="rg-fc-reopen" class="rg-fc-pill">🧭 '+esc(GUIDE_LABELS.pill)+' · '+num+'/07 · '+p.completedZones+'/7 ✓</button>';
    $('rg-fc-reopen').onclick=()=>{guideCardOpen=true;renderGuidedFlashCard();};
    return;
  }
  root.innerHTML=
    '<section class="rg-flash-card" aria-live="polite">'+
      '<div class="rg-fc-head">'+
        '<span class="rg-fc-step">🧭 '+esc(GUIDE_LABELS.station)+' '+num+'/07</span>'+
        '<span class="rg-fc-meta">'+p.completedZones+'/7 · '+p.score+' ✦</span>'+
        '<button type="button" id="rg-fc-close" class="rg-fc-x" aria-label="Close">×</button>'+
      '</div>'+
      '<div class="rg-fc-prog"><i style="width:'+p.percent+'%"></i></div>'+
      '<div class="rg-fc-body">'+
        '<div class="rg-fc-icon">'+(q?.icon||'💧')+'</div>'+
        '<div><h3>'+esc(t?.title||'')+'</h3>'+
        '<ol><li>'+esc(GUIDE_LABELS.l1)+'</li><li>'+esc(GUIDE_LABELS.l2)+'</li><li>'+esc(GUIDE_LABELS.l3)+'</li></ol></div>'+
      '</div>'+
      '<div class="rg-fc-actions">'+
        '<button type="button" id="rg-fc-start" class="rg-fc-btn primary">'+esc(GUIDE_LABELS.start)+'</button>'+
        '<button type="button" id="rg-fc-listen" class="rg-fc-btn">'+esc(GUIDE_LABELS.listen)+'</button>'+
        '<button type="button" id="rg-fc-snap" class="rg-fc-btn">'+esc(GUIDE_LABELS.snap)+'</button>'+
        '<button type="button" id="rg-fc-next" class="rg-fc-btn gold">'+esc(GUIDE_LABELS.next)+'</button>'+
      '</div>'+
    '</section>';
  $('rg-fc-close').onclick=()=>{guideCardOpen=false;window.speechSynthesis?.cancel?.();renderGuidedFlashCard();};
  $('rg-fc-start').onclick=()=>openTopic(i);
  $('rg-fc-listen').onclick=()=>speakGuideCard(i);
  $('rg-fc-snap').onclick=()=>doCaptureStep(num+' · '+(t?.title||'REGEN'),i);
  $('rg-fc-next').onclick=()=>goStep((i+1)%topics.length,false);
}

function openMuralModal(muralId){
  const m=ETWINNING_SCENES[muralId]||ETWINNING_SCENES.water;
  showWide(m.icon+' '+pick(m.title,language),
    '<figure class="rg-mural-modal-fig">'+
      '<img src="'+esc(m.img)+'" alt="'+esc(pick(m.title,language))+'">'+
      '<figcaption><p style="margin:0 0 6px">'+esc(pick(m.desc,language))+'</p>'+
      '<strong>💬 '+esc(pick(m.q,language))+'</strong></figcaption>'+
    '</figure>'+
    '<div class="actions">'+
      '<button type="button" id="mural-go-zone" class="primary">'+esc(GUIDE_LABELS.muralGoZone)+'</button>'+
    '</div>'
  );
  if($('mural-go-zone'))$('mural-go-zone').onclick=()=>{closeWide();goStep(m.zoneIndex,true);};
}

function toast(text){
  $('toast').textContent=text;
  $('toast').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,5000);
}

function getAllPadletBoards(){
  const dynamic=fbBoards.map(b=>({
    key:'fb:'+b.id,
    id:b.id,
    isDynamic:true,
    boardUrl:b.boardUrl,
    embedUrl:b.embedUrl,
    label:{en:b.title,tr:b.title,ro:b.title,uk:b.title},
    desc:{en:b.description||b.monthTag,tr:b.description||b.monthTag,ro:b.description||b.monthTag,uk:b.description||b.monthTag}
  }));
  return [...dynamic,...PADLET_BOARDS];
}

function findPadletBoard(key){
  const all=getAllPadletBoards();
  return all.find(b=>b.key===key)||all[0];
}

function getActiveClassSettings(){
  if(fbClassSettings&&Number.isInteger(fbClassSettings.activeZoneIndex)){
    return {
      activeZoneIndex:fbClassSettings.activeZoneIndex>=0?fbClassSettings.activeZoneIndex:null,
      classNotice:fbClassSettings.classNotice||''
    };
  }
  return {activeZoneIndex:null,classNotice:''};
}

function scheduleCloudBackup(quiet=false,incrementVisit=false){
  if(!fbUser)return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(async()=>{
    try{
      const schoolObj=getSchool(state.explorer.school||PARTNER_SCHOOLS[0].name);
      const uname=(state.explorer.username||suggestEcoUsername()).trim();
      const fni=(state.explorer.firstNameInitial||state.explorer.nickname||uname).trim();
      const saved=await saveExplorerBackup(
        fbUser,
        {
          nickname:fni,
          firstNameInitial:fni,
          username:uname,
          school:schoolObj.name,
          country:hasCloudProfile?(state.explorer.country||schoolObj.country||'TR'):schoolObj.country,
          role:state.explorer.role,
          avatarId:state.explorer.avatarId,
          language
        },
        {
          readZones:state.readZones,
          solvedZones:state.solvedZones,
          visitedZones:state.visitedZones,
          checklists:state.checklists
        },
        fbExplorerCode,
        loadCapturedShots().length,
        incrementVisit
      );
      if(saved?.explorerCode)fbExplorerCode=saved.explorerCode;
      if(!quiet)toast(LIVE_LABELS.cloudSaved);
      updateProgressUI();
    }catch(e){
      console.warn('Firebase backup deferred:',e?.message||e);
    }
  },450);
}

function persistState(quiet=true){
  saveState(state);
  if(fbUser)scheduleCloudBackup(quiet);
  sendLiveHeartbeat();
}

// Fetch saved exhibition metadata & city coordinates
fetch('./data/stem-gallery.json').then(r=>r.ok?r.json():null).then(d=>{stemCatalog=d}).catch(()=>null);
fetch('./assets/regen-metadata.json').then(r=>r.ok?r.json():null).then(m=>{
  if(Array.isArray(m?.topicHotspots)&&m.topicHotspots.length){
    metadataZones=m.topicHotspots.map((h,i)=>({index:i,id:h.id,hotspot:h.hotspot,viewPosition:h.viewPosition}));
    renderEntryLiveMap();
    renderWorldLiveTelemetry(false);
  }
}).catch(()=>null);

let guide=null;
const guideReady=createAudioGuide('STEM').then(value=>guide=value).catch(error=>{toast(error.message);return null});
const gallery=createDigitalGallery('stem',{
  onOpen:()=>{
    guide?.stop();
    document.getElementById('ambient')?.pause();
    $('music-button').setAttribute('aria-pressed','false');
    $('music-button').textContent=L('♫ Müzik');
    $('panel').close();
    $('padlet-dialog').close();
    viewer?.setPaused(true);
  },
  onClose:()=>viewer?.setPaused(false),
  getViewer:()=>viewer
});

const guideWords={
  en:['Audio guide','VR / AR · Device support','Open the 3D world first. VR requires a compatible headset browser. AR requires a WebXR device with surface detection. On unsupported devices, use the route, readings, audio and Padlet buttons. VR controllers: point at an exhibit and press the trigger; point at the floor to teleport. AR: scan a surface and tap the ring to place the model.'],
  tr:['Sesli rehber','VR / AR · Cihaz desteği','Önce 3B dünyayı açın. VR için uyumlu bir gözlük tarayıcısı; AR için WebXR ve yüzey algılama destekli cihaz gerekir. Desteklenmeyen cihazlarda rota, okumalar, sesler ve Padlet düğmeleri kullanılabilir. VR kumandasıyla ürünü işaret edip tetiğe basın; zemini işaret ederek ışınlanın. AR için yüzeyi tarayın ve maketi yerleştirmek için halkaya dokunun.'],
  ro:['Ghid audio','VR / AR · Compatibilitate','Deschide mai întâi lumea 3D. VR necesită un browser de cască compatibil. AR necesită un dispozitiv WebXR cu detectarea suprafețelor. Pe alte dispozitive folosește ruta, textele, înregistrările și Padlet. În VR indică exponatul și apasă trăgaciul; indică podeaua pentru teleportare. În AR scanează o suprafață și atinge inelul pentru a plasa macheta.'],
  uk:['Аудіогід','VR / AR · Підтримка пристрою','Спочатку відкрий 3D-світ. VR потребує сумісного браузера гарнітури, AR — пристрою WebXR із виявленням поверхонь. На інших пристроях користуйся маршрутом, текстами, записами та Padlet. У VR наведи контролер на експонат і натисни тригер; наведи на підлогу для телепортації. В AR скануй поверхню й торкнися кільця, щоб розмістити макет.']
}[language]||['Audio guide','VR / AR · Device support',''];

function switchLanguage(next){
  if(!LANG_META.some(l=>l.code===next)||next===language)return;
  captureDraftInputs();
  persistState(true);
  try{localStorage.setItem('regen-language-v2',next)}catch{}
  const u=new URL(location.href);
  u.searchParams.set('lang',next);
  location.assign(u.href);
}

function renderLangButtons(container){
  if(!container)return;
  container.innerHTML=LANG_META.map(l=>
    '<button type="button" class="rg-lang-btn'+(l.code===language?' active':'')+'" data-lang-pick="'+l.code+'" aria-pressed="'+(l.code===language)+'">'+
    '<span class="rg-lang-flag" aria-hidden="true">'+l.flag+'</span><span>'+esc(l.name)+'</span></button>'
  ).join('');
  container.querySelectorAll('[data-lang-pick]').forEach(btn=>{
    btn.onclick=()=>switchLanguage(btn.dataset.langPick);
  });
}

renderLangButtons($('lang-pills'));
renderLangButtons($('entry-lang-pills'));
renderLangButtons($('sidebar-lang-pills'));

const MINIMAP_LABELS={
  en:{title:'My Plan Position',miniPill:'🗺 My Spot',planBtn:'📐 Plan',overviewBtn:'Overview',walkBtn:'🚶 Walk',walkShort:'Walk',tourShort:'Auto tour',zoomHint:'Wheel / 2-finger pinch to zoom',ovTitle:'Overview',planTitle:'Plan View',loading:'Loading 3D city…'},
  tr:{title:'Planda Konumum',miniPill:'🗺 Konumum',planBtn:'📐 Plan',overviewBtn:'Genel',walkBtn:'🚶 Yürü',walkShort:'Yürü',tourShort:'Oto tur',zoomHint:'Tekerlek / 2 parmakla büyüt-küçült',ovTitle:'Genel Görünüm',planTitle:'Plan Modu',loading:'3B şehir yükleniyor…'},
  ro:{title:'Poziția pe Plan',miniPill:'🗺 Poziția mea',planBtn:'📐 Plan',overviewBtn:'General',walkBtn:'🚶 Mergi',walkShort:'Mergi',tourShort:'Tur auto',zoomHint:'Rotiță / 2 degete pentru zoom',ovTitle:'Vedere generală',planTitle:'Mod Plan',loading:'Se încarcă orașul 3D…'},
  uk:{title:'Моя позиція на плані',miniPill:'🗺 Де я',planBtn:'📐 План',overviewBtn:'Огляд',walkBtn:'🚶 Йти',walkShort:'Йти',tourShort:'Автотур',zoomHint:'Колесо / 2 пальці — масштаб',ovTitle:'Загальний огляд',planTitle:'Режим плану',loading:'Завантаження 3D-міста…'}
}[language]||{};
let worldMinimapCollapsed=false;
let lastMinimapRedrawAt=0;
let lastMinimapSig='';
let currentWorldMode='walk';

// Narrated in-game tutorial video card (English narration, selected-language subtitles)
function buildVideoTracksHtml(){
  const defs=[
    ['en','English','./assets/regen-tutorial-en.vtt'],
    ['tr','Türkçe','./assets/regen-tutorial-tr.vtt'],
    ['ro','Română','./assets/regen-tutorial-ro.vtt'],
    ['uk','Українська','./assets/regen-tutorial-uk.vtt']
  ];
  return defs.map(([code,label,src])=>
    '<track kind="subtitles" srclang="'+code+'" label="'+label+'" src="'+src+'"'+(language===code?' default':'')+'>'
  ).join('');
}

function activateSelectedSubtitleTrack(vid){
  if(!vid)return;
  const apply=()=>{
    const tracks=vid.textTracks;
    for(let i=0;i<tracks.length;i++){
      tracks[i].mode=(tracks[i].language===language)?'showing':'disabled';
    }
  };
  apply();
  vid.addEventListener('loadedmetadata',apply,{once:true});
  vid.addEventListener('play',()=>{
    document.getElementById('ambient')?.pause();
    apply();
  });
  vid.addEventListener('ended',()=>{if(!ambientUserMuted)tryAutoPlayAmbient()});
  vid.addEventListener('pause',()=>{if(!ambientUserMuted&&!guide)tryAutoPlayAmbient()});
}

function cueTextForTime(sec,langCode){
  const list=TUTORIAL_CUES[langCode]||TUTORIAL_CUES.en;
  for(const [start,end,txt] of list){
    if(sec>=start&&sec<end)return txt;
  }
  return list[0][2];
}

function mountEntryTutorial(){
  const box=$('entry-tutorial-box');
  if(!box)return;
  tutorialCaptionLang=language;
  const tutSubText={
    en:'English voice · Live subtitles in EN / TR / RO / UK (auto-plays on entry only)',
    tr:'İngilizce anlatım · EN / TR / RO / UK canlı altyazı (yalnız girişte otomatik oynar)',
    ro:'Narațiune engleză · Subtitrări live EN / TR / RO / UK (rulează doar la intrare)',
    uk:'Англійське озвучення · Живі субтитри EN / TR / RO / UK (лише на вході)'
  }[language]||'English voice · EN / TR / RO / UK subtitles';
  const langChips=['en','tr','ro','uk'].map(code=>
    '<button type="button" data-tut-lang="'+code+'" class="'+(tutorialCaptionLang===code?'active':'')+'">'+code.toUpperCase()+'</button>'
  ).join('');
  box.innerHTML=
    '<div class="rg-tut-head">'+
      '<div><strong>🎬 '+esc(LIVE_LABELS.tutTitle)+'</strong><small>'+esc(tutSubText)+'</small></div>'+
      '<div class="rg-tut-tools">'+
        '<button type="button" id="tut-mute-btn">'+esc(PROJECT_GUIDE_LABELS.soundOn)+'</button>'+
        '<button type="button" id="tut-expand-btn">⛶ '+esc(LIVE_LABELS.tutExpand)+'</button>'+
      '</div>'+
    '</div>'+
    '<video id="entry-tutorial-video" autoplay muted loop controls playsinline preload="auto" crossorigin="anonymous" poster="./assets/regen-tutorial-poster.jpg">'+
      '<source src="./assets/regen-tutorial.mp4?v=8.0" type="video/mp4">'+
      buildVideoTracksHtml()+
    '</video>'+
    '<div class="rg-tut-caption-bar">'+
      '<p id="entry-tut-caption-text" class="rg-tut-caption-text">'+esc(cueTextForTime(0,tutorialCaptionLang))+'</p>'+
      '<div class="rg-tut-lang-pills">'+langChips+'<span class="rg-tut-auto-tag">● '+esc(PROJECT_GUIDE_LABELS.autoTag)+'</span></div>'+
    '</div>';
  const vid=$('entry-tutorial-video');
  const capEl=$('entry-tut-caption-text');
  const muteBtn=$('tut-mute-btn');
  const applyTrackLang=()=>{
    if(!vid)return;
    const tracks=vid.textTracks;
    for(let i=0;i<tracks.length;i++){
      tracks[i].mode=(tracks[i].language===tutorialCaptionLang)?'hidden':'disabled';
    }
    if(capEl)capEl.textContent=cueTextForTime(vid.currentTime||0,tutorialCaptionLang);
  };
  applyTrackLang();
  vid?.addEventListener('loadedmetadata',applyTrackLang,{once:true});
  vid?.addEventListener('play',()=>{
    if(!vid.muted)document.getElementById('ambient')?.pause();
    applyTrackLang();
  });
  vid?.addEventListener('timeupdate',()=>{
    if(capEl)capEl.textContent=cueTextForTime(vid.currentTime||0,tutorialCaptionLang);
  });
  // Trigger muted autoplay immediately (allowed by all browsers on entry only)
  if(vid){
    vid.muted=true;
    const pr=vid.play();
    if(pr&&typeof pr.catch==='function')pr.catch(()=>undefined);
  }
  box.querySelectorAll('[data-tut-lang]').forEach(btn=>{
    btn.onclick=()=>{
      tutorialCaptionLang=btn.dataset.tutLang||'en';
      box.querySelectorAll('[data-tut-lang]').forEach(b=>b.classList.toggle('active',b===btn));
      applyTrackLang();
    };
  });
  if(muteBtn&&vid){
    muteBtn.onclick=()=>{
      vid.muted=!vid.muted;
      if(!vid.muted){
        document.getElementById('ambient')?.pause();
        vid.play().catch(()=>undefined);
      }else if(!ambientUserMuted){
        tryAutoPlayAmbient(true);
      }
      muteBtn.textContent=vid.muted?PROJECT_GUIDE_LABELS.soundOn:PROJECT_GUIDE_LABELS.soundOff;
    };
  }
  $('tut-expand-btn').onclick=()=>{
    vid?.pause();
    showWide(LIVE_LABELS.tutTitle,
      '<p class="meta">'+esc(tutSubText)+'</p>'+
      '<video id="modal-tutorial-video" class="rg-tutorial-modal-video" controls autoplay playsinline preload="metadata" crossorigin="anonymous" poster="./assets/regen-tutorial-poster.jpg">'+
        '<source src="./assets/regen-tutorial.mp4?v=8.0" type="video/mp4">'+
        buildVideoTracksHtml()+
      '</video>'
    );
    activateSelectedSubtitleTrack($('modal-tutorial-video'));
  };
}
mountEntryTutorial();

// Selected official project poster & logo showcase on entry screen
function openSelectedPosterModal(){
  showWide(BRAND_FLOW_LABELS.posterBadge,
    '<div class="rg-poster-modal-wrap">'+
      '<img class="rg-poster-modal-img" src="./assets/regen-selected-poster.jpg" alt="STEMCYCLE-G2B REGEN selected poster">'+
      '<p class="meta" style="margin:0">'+esc(BRAND_FLOW_LABELS.posterCredit)+'</p>'+
      '<div class="actions" style="justify-content:center">'+
        '<button type="button" id="modal-poster-guest-btn" class="primary">'+esc(BRAND_FLOW_LABELS.quickGuestTitle)+'</button>'+
        '<a class="rg-ext-link" href="./assets/regen-selected-poster.jpg" download="STEMCYCLE-G2B-REGEN-Poster.jpg">⬇ JPG</a>'+
      '</div>'+
    '</div>'
  );
  if($('modal-poster-guest-btn'))$('modal-poster-guest-btn').onclick=()=>{closeWide();enterAsGuest()};
}

function renderEntryPosterCard(){
  const box=$('entry-poster-box');
  if(!box)return;
  box.innerHTML=
    '<button type="button" class="rg-poster-thumb-btn" id="entry-poster-thumb-btn" aria-label="'+esc(BRAND_FLOW_LABELS.posterFullBtn)+'">'+
      '<img src="./assets/regen-selected-poster.jpg" alt="STEMCYCLE-G2B REGEN Every Drop Counts poster">'+
    '</button>'+
    '<div class="rg-poster-meta">'+
      '<div class="rg-poster-badge-row">'+
        '<img class="rg-poster-mini-logo" src="./assets/regen-selected-logo.png" alt="Selected logo">'+
        '<span class="rg-poster-kicker">'+esc(BRAND_FLOW_LABELS.posterBadge)+'</span>'+
      '</div>'+
      '<h3 class="rg-poster-title">'+esc(BRAND_FLOW_LABELS.posterTitle)+'</h3>'+
      '<p class="rg-poster-slogan">'+esc(BRAND_FLOW_LABELS.posterSlogan)+'</p>'+
      '<div class="rg-poster-actions">'+
        '<button type="button" id="open-selected-poster-btn" class="rg-poster-zoom-btn">'+esc(BRAND_FLOW_LABELS.posterFullBtn)+'</button>'+
      '</div>'+
    '</div>';
  $('entry-poster-thumb-btn').onclick=openSelectedPosterModal;
  $('open-selected-poster-btn').onclick=openSelectedPosterModal;
}
renderEntryPosterCard();

const INSTALL_LABELS={
  en:{
    btn:'📱 Android APK & iOS',
    title:'Install App · Android APK & iOS',
    sub:'Use directly on the web, install the official Android .APK (INTERNET permission only), or add to your iPhone/iPad Home Screen.',
    safetyTitle:'eSafety & Automatic Updates',
    safetyBody:'Child-safe by design: INTERNET permission only (no contacts, camera, or location access). Updates load automatically from the live cloud app — students never need to reinstall.',
    apkTitle:'Android App (.APK · Direct Install)',
    apkSteps:[
      'Tap the Download APK button below on your Android phone or tablet.',
      'Open the downloaded .apk file and allow installation from your browser if prompted.',
      'Launch STEMCYCLE G2B ReGen directly from your Home Screen.'
    ],
    apkDownload:'Download Android APK',
    apkCheck:'SHA-256 checksum',
    chromeTitle:'Android Chrome / Edge (No APK needed)',
    chromeSteps:[
      'Open https://stemcycle-regen-city.cloud.run in Chrome or Edge.',
      'Tap ⋮ (menu) → “Install app” or “Add to Home screen”.',
      'Confirm “Install” to add the full-screen icon.'
    ],
    iosTitle:'iPhone / iPad (iOS Safari · Home Screen App)',
    iosSteps:[
      'Open https://stemcycle-regen-city.cloud.run in Safari on iPhone or iPad.',
      'Tap the Share icon (↑) at the bottom/top bar.',
      'Scroll down, select “Add to Home Screen”, and tap “Add”.'
    ],
    iosNote:'Apple does not allow direct .ipa sideloading outside the App Store; adding via Safari installs the official full-screen Home Screen app with our logo icon.'
  },
  tr:{
    btn:'📱 Android APK & iOS',
    title:'Uygulamayı Kur · Android APK & iOS',
    sub:'Web üzerinden anında kullan, resmi Android .APK dosyasını indir (yalnızca INTERNET izni) ya da iPhone/iPad Ana Ekranına ekle.',
    safetyTitle:'e-Güvenlik ve Otomatik Güncelleme',
    safetyBody:'Öğrenci güvenliği önceliklidir: yalnızca INTERNET izni ister (rehber, kamera, konum erişimi yoktur). Yeni güncellemeler otomatik yüklenir; yeniden indirme gerekmez.',
    apkTitle:'Android Uygulaması (.APK · Doğrudan Kurulum)',
    apkSteps:[
      'Android telefon veya tabletinde aşağıdaki APK İndir düğmesine dokun.',
      'İnen .apk dosyasını aç ve gerekirse tarayıcıdan kurulum iznini onayla.',
      'Ana ekranındaki STEMCYCLE G2B ReGen logosuna dokunarak başlat.'
    ],
    apkDownload:'Android APK İndir',
    apkCheck:'SHA-256 doğrulama kodu',
    chromeTitle:'Android Chrome / Edge (APK gerekmeden)',
    chromeSteps:[
      'Chrome veya Edge ile https://stemcycle-regen-city.cloud.run adresini aç.',
      'Sağ üstteki ⋮ menüsüne → “Uygulamayı yükle” / “Ana ekrana ekle” seçeneğine dokun.',
      'Onayla ve tam ekran kısayoldan başlat.'
    ],
    iosTitle:'iPhone / iPad (iOS Safari · Ana Ekran Uygulaması)',
    iosSteps:[
      'iPhone veya iPad cihazında Safari ile https://stemcycle-regen-city.cloud.run adresini aç.',
      'Alt/üst çubuktaki Paylaş (↑) simgesine dokun.',
      'Aşağı kaydırıp “Ana Ekrana Ekle” → “Ekle” seçeneğine dokun.'
    ],
    iosNote:'Apple, App Store dışında doğrudan .ipa kurulumuna izin vermez; Safari üzerinden “Ana Ekrana Ekle” adımıyla resmi logolu tam ekran iOS uygulaması olarak kurulur.'
  },
  ro:{
    btn:'📱 Android APK & iOS',
    title:'Instalează Aplicația · Android APK & iOS',
    sub:'Folosește portalul pe web, instalează fișierul oficial Android .APK (doar permisiunea INTERNET) sau adaugă-l pe ecranul principal iOS.',
    safetyTitle:'eSafety și Actualizări Automate',
    safetyBody:'Sigur pentru elevi: solicită doar permisiunea INTERNET. Actualizările se încarcă automat fără reinstalare.',
    apkTitle:'Aplicație Android (.APK)',
    apkSteps:[
      'Apasă butonul de descărcare APK de mai jos pe telefonul sau tableta Android.',
      'Deschide fișierul .apk descărcat și aprobă instalarea dacă browserul solicită.',
      'Pornește STEMCYCLE G2B ReGen de pe ecranul principal.'
    ],
    apkDownload:'Descarcă Android APK',
    apkCheck:'Cod verificare SHA-256',
    chromeTitle:'Android Chrome / Edge (fără APK)',
    chromeSteps:[
      'Deschide https://stemcycle-regen-city.cloud.run în Chrome sau Edge.',
      'Apasă ⋮ → „Instalează aplicația” / „Adaugă pe ecranul principal”.',
      'Confirmă instalarea.'
    ],
    iosTitle:'iPhone / iPad (iOS Safari)',
    iosSteps:[
      'Deschide https://stemcycle-regen-city.cloud.run în Safari pe iPhone/iPad.',
      'Apasă pictograma Partajare (↑).',
      'Selectează „Adaugă pe ecranul principal” și apasă „Adaugă”.'
    ],
    iosNote:'Apple nu permite instalarea directă a fișierelor .ipa în afara App Store; prin Safari obții aplicația completă cu sigla oficială pe ecranul principal.'
  },
  uk:{
    btn:'📱 Android APK & iOS',
    title:'Встановити · Android APK & iOS',
    sub:'Відкривай у браузері, встановлюй офіційний Android .APK (лише дозвіл INTERNET) або додавай на головний екран iPhone/iPad.',
    safetyTitle:'eSafety та автооновлення',
    safetyBody:'Безпечно для учнів: лише дозвіл INTERNET. Усі оновлення завантажуються автоматично без повторної інсталяції.',
    apkTitle:'Додаток Android (.APK)',
    apkSteps:[
      'Натисни кнопку завантаження APK нижче на телефоні чи планшеті Android.',
      'Відкрий завантажений .apk і дозволь встановлення з браузера за потреби.',
      'Запускай STEMCYCLE G2B ReGen із головного екрана.'
    ],
    apkDownload:'Завантажити Android APK',
    apkCheck:'Контрольна сума SHA-256',
    chromeTitle:'Android Chrome / Edge (без APK)',
    chromeSteps:[
      'Відкрий https://stemcycle-regen-city.cloud.run у Chrome або Edge.',
      'Натисни ⋮ → «Встановити додаток» або «Додати на головний екран».',
      'Підтвердь встановлення.'
    ],
    iosTitle:'iPhone / iPad (iOS Safari)',
    iosSteps:[
      'Відкрий https://stemcycle-regen-city.cloud.run у Safari на iPhone або iPad.',
      'Натисни значок «Поділитися» (↑).',
      'Обери «На екран «Додому»» і натисни «Додати».'
    ],
    iosNote:'Apple не дозволяє пряме встановлення .ipa поза App Store; Safari додає офіційний повноекранний вебдодаток із логотипом проєкту.'
  }
}[language]||{};

let cachedApkInfo=null;
async function openInstallAppModal(){
  if(!cachedApkInfo){
    cachedApkInfo=await fetch('./api/apk-info',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  }
  const apk=cachedApkInfo;
  const kb=apk?.sizeBytes?Math.round(apk.sizeBytes/1024):124;
  showWide(INSTALL_LABELS.title,
    '<p class="rg-install-sub">'+esc(INSTALL_LABELS.sub)+'</p>'+
    '<div class="rg-install-safety"><strong>🛡️ '+esc(INSTALL_LABELS.safetyTitle)+'</strong><p>'+esc(INSTALL_LABELS.safetyBody)+'</p></div>'+
    '<div class="rg-install-grid">'+
      '<div class="rg-install-card">'+
        '<span class="rg-inst-badge green">Android .APK · v'+esc(apk?.version||'13.2.0')+'</span>'+
        '<h4>'+esc(INSTALL_LABELS.apkTitle)+'</h4>'+
        '<ol>'+INSTALL_LABELS.apkSteps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+
        (apk?.available
          ?'<a class="rg-inst-dl" href="'+esc(apk.downloadUrl)+'" download>⬇️ '+esc(INSTALL_LABELS.apkDownload)+' ('+kb+' KB)</a>'+
           '<div class="rg-inst-hash"><strong>'+esc(INSTALL_LABELS.apkCheck)+':</strong><code>'+esc(apk.sha256)+'</code></div>'
          :'<p class="meta">APK metadata unavailable.</p>')+
      '</div>'+
      '<div class="rg-install-stack">'+
        '<div class="rg-install-card">'+
          '<span class="rg-inst-badge blue">Android Chrome / Edge</span>'+
          '<h4>'+esc(INSTALL_LABELS.chromeTitle)+'</h4>'+
          '<ol>'+INSTALL_LABELS.chromeSteps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+
        '</div>'+
        '<div class="rg-install-card">'+
          '<span class="rg-inst-badge rose">iPhone / iPad · iOS Safari</span>'+
          '<h4>'+esc(INSTALL_LABELS.iosTitle)+'</h4>'+
          '<ol>'+INSTALL_LABELS.iosSteps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+
          '<p class="rg-inst-note">'+esc(INSTALL_LABELS.iosNote)+'</p>'+
        '</div>'+
      '</div>'+
    '</div>'
  );
}
if($('sidebar-install-button')){
  $('sidebar-install-button').textContent=INSTALL_LABELS.btn;
  $('sidebar-install-button').onclick=()=>{closeRoutesDrawer();openInstallAppModal();};
}

// Project website & beginner 3-step guide on entry screen
function renderEntryProjectGuide(){
  const box=$('entry-project-guide');
  if(!box)return;
  box.innerHTML=
    '<div class="rg-pg-head">🧭 '+esc(PROJECT_GUIDE_LABELS.title)+'</div>'+
    '<div class="rg-pg-steps">'+
      '<span>'+esc(PROJECT_GUIDE_LABELS.s1)+'</span>'+
      '<span>'+esc(PROJECT_GUIDE_LABELS.s2)+'</span>'+
      '<span>'+esc(PROJECT_GUIDE_LABELS.s3)+'</span>'+
    '</div>'+
    '<div class="rg-pg-links">'+
      '<button type="button" id="entry-install-app-btn" class="rg-pg-link">'+esc(INSTALL_LABELS.btn)+'</button>'+
      '<a class="rg-pg-link secondary" href="'+esc(PROJECT_SITE_URL)+'" target="_blank" rel="noopener noreferrer">'+esc(PROJECT_GUIDE_LABELS.portal)+'</a>'+
      '<a class="rg-pg-link secondary" href="'+esc(PROJECT_PADLET_URL)+'" target="_blank" rel="noopener noreferrer">'+esc(PROJECT_GUIDE_LABELS.padlet)+'</a>'+
      '<a class="rg-pg-link secondary" href="'+esc(PROJECT_RESOURCES_URL)+'" target="_blank" rel="noopener noreferrer">'+esc(PROJECT_GUIDE_LABELS.docs)+'</a>'+
    '</div>';
  if($('entry-install-app-btn'))$('entry-install-app-btn').onclick=()=>openInstallAppModal();
}
renderEntryProjectGuide();

function shortSchoolName(school){
  const s=String(school||'').trim();
  if(!s)return 'Partner School';
  if(s.includes('Kayaşehir'))return 'TOKİ Kayaşehir MTAL';
  if(s.includes('Silivri'))return 'Silivri Y.S. MTAL';
  if(s.includes('Canik'))return 'Samsun Canik BAL';
  if(s.includes('Aurel Vlaicu'))return 'LTAV Breaza';
  if(s.includes('Ripky'))return 'Ripky Lyceum';
  if(s.includes('Romania'))return 'RO Partner';
  if(s.includes('Türkiye'))return 'TR Partner';
  return 'Guest';
}

// Shared SVG City Map renderer (used on Entry Live Map, In-World Mini Map, and Full Map dialog)
function buildCityMapSvg({compact=false,snap,p,cls}={}){
  const sx=x=>((x+38)/76)*480+20;
  const sy=z=>((56-z)/92)*380+20;
  const routePts=metadataZones.map(z=>sx(z.hotspot[0]).toFixed(1)+','+sy(z.hotspot[2]).toFixed(1)).join(' ');
  const zoneCounts=snap?.zoneCounts||[0,0,0,0,0,0,0];
  const parkBg=
    '<rect x="0" y="0" width="520" height="420" fill="#cfe4d5" rx="10"/>'+
    '<rect x="18" y="18" width="484" height="384" fill="#dcebdd" rx="10" stroke="#b6ceb9" stroke-width="1.5"/>'+
    '<rect x="'+sx(-33)+'" y="'+sy(55.5)+'" width="'+(sx(33)-sx(-33))+'" height="'+(sy(35.5)-sy(55.5))+'" fill="#e9e1cc" stroke="#c89c3d" stroke-width="1.6" stroke-dasharray="6 4" rx="9"/>'+
    '<text x="'+sx(0)+'" y="'+(sy(55.5)+12)+'" text-anchor="middle" fill="#6b4e13" font-size="'+(compact?8.2:9.5)+'" font-weight="800" font-family="system-ui,sans-serif">🏗️ ECO-BUILD PARK · P1–P7 (2×)</text>'+
    '<circle cx="110" cy="210" r="48" fill="#c3dec7" opacity="0.7"/>'+
    '<circle cx="408" cy="316" r="54" fill="#c3dec7" opacity="0.7"/>'+
    '<rect x="'+sx(-3.5)+'" y="'+sy(33)+'" width="'+(sx(3.5)-sx(-3.5))+'" height="'+(sy(-34)-sy(33))+'" fill="#7fc1d8" rx="7"/>'+
    '<rect x="'+sx(-35)+'" y="'+sy(3.5)+'" width="'+(sx(35)-sx(-35))+'" height="'+(sy(-3.5)-sy(3.5))+'" fill="#7fc1d8" rx="7"/>'+
    '<rect x="'+sx(-35)+'" y="'+sy(1.4)+'" width="'+(sx(35)-sx(-35))+'" height="'+(sy(-1.4)-sy(1.4))+'" fill="#a6dae9" opacity="0.55"/>';

  const pinsSvg=metadataZones.map((z,i)=>{
    const cx=sx(z.hotspot[0]),cy=sy(z.hotspot[2]);
    const done=p?.completedSet?.has(i);
    const isFocus=cls?.activeZoneIndex===i;
    const isStep=activeStepIndex===i;
    const liveN=Number(zoneCounts[i])||0;
    const r=compact?20:18;
    const fill=done?'#228a5f':isFocus?'#a16b08':isStep?'#18665b':'#0f332c';
    const pulseRing=(liveN>0||isFocus)
      ?'<circle class="rg-map-pulse" cx="'+cx+'" cy="'+cy+'" r="'+(r+4)+'" fill="none" stroke="'+(liveN>0?'#22e58c':'#f2c967')+'" stroke-width="'+(compact?4:3)+'"/>'
      :'';
    const liveBadge=liveN>0
      ?'<g transform="translate('+(cx+r-2)+','+(cy-r+2)+')">'+
          '<circle cx="0" cy="0" r="'+(compact?11.5:10)+'" fill="#16a34a" stroke="#ffffff" stroke-width="2"/>'+
          '<text x="0" y="'+(compact?4:3.5)+'" text-anchor="middle" fill="#ffffff" font-size="'+(compact?11:9.5)+'" font-weight="900" font-family="system-ui,sans-serif">'+liveN+'</text>'+
       '</g>'
      :'';
    const labelBox=compact
      ?'<rect x="'+(cx-42)+'" y="'+(cy+22)+'" width="84" height="16" rx="5" fill="rgba(10,34,31,0.88)"/>'+
       '<text x="'+cx+'" y="'+(cy+33.5)+'" text-anchor="middle" fill="#f7f4e9" font-size="9.2" font-weight="700" font-family="system-ui,sans-serif">'+esc((topics[i]?.title||'').slice(0,13))+'</text>'
      :'<rect x="'+(cx-69)+'" y="'+(cy+21)+'" width="138" height="19" rx="6" fill="rgba(12,38,35,0.9)"/>'+
       '<text x="'+cx+'" y="'+(cy+34)+'" text-anchor="middle" fill="#f7f4e9" font-size="9.2" font-weight="700" font-family="system-ui,sans-serif">'+esc((topics[i]?.title||'').slice(0,24))+'</text>';
    return '<g class="rg-map-pin" data-map-pin="'+i+'" tabindex="0" role="button" aria-label="'+esc((topics[i]?.title||'')+(liveN>0?' ('+liveN+' live)':''))+'">'+
      pulseRing+
      '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" stroke="'+(isFocus?'#fff2b2':'#e5c67e')+'" stroke-width="'+(compact?3.5:3)+'"/>'+
      '<text x="'+cx+'" y="'+(cy+(compact?5.5:5))+'" text-anchor="middle" fill="#ffffff" font-size="'+(compact?14:13)+'" font-weight="800" font-family="system-ui,sans-serif">'+(done?'✓':String(i+1).padStart(2,'0'))+'</text>'+
      liveBadge+
      labelBox+
      '</g>';
  }).join('');

  const plotsSvg=(collabState.plots||[]).map(pl=>{
    const cx=sx(pl.x),cy=sy(pl.z);
    const isMine=pl.rented&&((collabState.selfId&&pl.lease?.ownerId===collabState.selfId)||collabWallet.rentedPlotId===pl.id);
    const fill=isMine?'#00f5b8':pl.rented?'#ffb938':'#38bdf8';
    return '<g class="rg-map-plot" transform="translate('+cx.toFixed(1)+','+cy.toFixed(1)+')">'+
      '<rect x="-9" y="-9" width="18" height="18" rx="4" fill="'+fill+'" fill-opacity="0.35" stroke="'+fill+'" stroke-width="2"/>'+
      '<text x="0" y="3.5" text-anchor="middle" fill="#082421" font-size="8" font-weight="900">'+esc(pl.id)+'</text>'+
      '</g>';
  }).join('');

  const peersSvg=(collabState.peers||[]).filter(pr=>!collabState.selfId||pr.id!==collabState.selfId).map(pr=>{
    const cx=sx(pr.x),cy=sy(pr.z);
    return '<g transform="translate('+cx.toFixed(1)+','+cy.toFixed(1)+')">'+
      '<circle r="6" fill="#00e5ff" stroke="#083033" stroke-width="2"/>'+
      (compact?'':'<text y="-9" text-anchor="middle" fill="#062c30" font-size="8.5" font-weight="800">@'+esc(String(pr.username||'').slice(0,10))+'</text>')+
      '</g>';
  }).join('');

  const px=sx(playerPose.x),py=sy(playerPose.z);
  const yawDeg=((Number(playerPose.yaw)||0)*180/Math.PI).toFixed(1);
  const playerSvg='<g>'+
    '<g transform="translate('+px.toFixed(1)+','+py.toFixed(1)+') rotate('+yawDeg+')">'+
      '<polygon points="0,0 -13,-30 13,-30" fill="rgba(255,112,67,0.42)" stroke="#ff7043" stroke-width="1.2"/>'+
    '</g>'+
    '<circle class="rg-map-pulse" cx="'+px+'" cy="'+py+'" r="11" fill="none" stroke="#ff7043" stroke-width="2.8"/>'+
    '<circle cx="'+px+'" cy="'+py+'" r="'+(compact?9:10)+'" fill="#ff7043" stroke="#ffffff" stroke-width="2.5"/>'+
    '<text x="'+px+'" y="'+(py-(compact?13:14))+'" text-anchor="middle" fill="#8f2d0f" font-size="'+(compact?11:10)+'" font-weight="800">'+esc(ui.mapYou)+'</text>'+
    '</g>';
  return '<svg viewBox="0 0 520 420" role="img" aria-label="'+esc(LIVE_MAP_LABELS.cardTitle)+'">'+
    parkBg+
    '<polyline points="'+routePts+'" fill="none" stroke="#c89c3d" stroke-width="'+(compact?4.5:3.5)+'" stroke-dasharray="8 6" opacity="0.95"/>'+
    plotsSvg+pinsSvg+peersSvg+playerSvg+
    '</svg>';
}

function renderLiveFeedHtml(snap,limit=4){
  const list=(snap.online&&snap.online.length?snap.online:snap.visitors||[]).slice(0,limit);
  if(!list.length){
    return '<p class="rg-live-empty">'+esc(LIVE_MAP_LABELS.feedEmpty)+'</p>';
  }
  return list.map(u=>{
    const cn=getCountry(u.country);
    const name=u.username||u.firstNameInitial||'Guest';
    const liveDot=snap.online?.includes(u)?'<span class="rg-online-dot" aria-hidden="true"></span>':'';
    return '<div class="rg-live-item">'+
      '<div class="rg-live-item-left">'+liveDot+'<span>'+cn.flag+' <strong>@'+esc(name)+'</strong> · '+esc(shortSchoolName(u.school))+'</span></div>'+
      '<span class="rg-live-zone-tag">'+esc(zoneTagFor(u.zoneIndex))+'</span>'+
    '</div>';
  }).join('');
}

function renderEntryLiveMap(){
  const box=$('entry-map-box');
  if(!box)return;
  const welcome=$('welcome');
  if(welcome&&welcome.hidden)return;
  const snap=buildCommunitySnapshot();
  const p=computeProgress(state,language);
  const cls=getActiveClassSettings();
  const fp=snap.liveFootprint;
  const activeCount=Math.max(1,snap.onlineCount||0);
  const busyZoneIdx=snap.zoneCounts.reduce((best,n,i)=>n>snap.zoneCounts[best]?i:best,0);
  const busyLabel=snap.zoneCounts[busyZoneIdx]>0
    ?LIVE_MAP_LABELS.zoneShort+' '+String(busyZoneIdx+1).padStart(2,'0')+' ('+snap.zoneCounts[busyZoneIdx]+')'
    :'01–07';

  box.innerHTML=
    '<div class="rg-entry-map-head">'+
      '<span class="rg-entry-map-title"><span class="rg-online-dot" aria-hidden="true"></span>'+esc(LIVE_MAP_LABELS.cardTitle)+' <span class="rg-live-badge">'+esc(LIVE_MAP_LABELS.liveBadge)+'</span></span>'+
      '<button type="button" id="entry-open-full-map" class="rg-entry-map-open">⛶ '+esc(LIVE_MAP_LABELS.fullMap)+'</button>'+
    '</div>'+
    '<div class="rg-entry-map-svg-wrap">'+buildCityMapSvg({compact:true,snap,p,cls})+'</div>'+
    '<div class="rg-live-strip">'+
      '<div class="rg-live-kpi"><strong>'+activeCount+'</strong><span>'+esc(LIVE_LABELS.kpiOnline)+'</span></div>'+
      '<div class="rg-live-kpi"><strong>'+esc(busyLabel)+'</strong><span>'+esc(LIVE_MAP_LABELS.kpiZoneActive)+'</span></div>'+
      '<div class="rg-live-kpi"><strong>'+snap.todayVisits+'</strong><span>'+esc(LIVE_LABELS.kpiToday)+'</span></div>'+
      '<div class="rg-live-kpi"><strong>'+p.completedZones+'/7</strong><span>'+esc(LIVE_MAP_LABELS.kpiProgress)+'</span></div>'+
    '</div>'+
    '<div class="rg-footprint-mini-grid">'+
      '<div class="rg-fp-card water">'+
        '<div class="rg-fp-top"><span>💧 '+esc(LIVE_MAP_LABELS.waterFpTitle)+'</span><span>+'+fmtNum(fp.rateWaterLPerMin,1)+' L/m</span></div>'+
        '<strong>'+fmtNum(fp.waterSavedL)+' '+esc(LIVE_MAP_LABELS.waterUnit)+'</strong>'+
        '<span class="rg-fp-sub">'+esc(LIVE_MAP_LABELS.youShare)+': '+fmtNum(fp.localWaterL)+' L · '+fp.waterPct+'%</span>'+
        '<div class="rg-fp-bar"><i style="width:'+fp.waterPct+'%"></i></div>'+
      '</div>'+
      '<div class="rg-fp-card carbon">'+
        '<div class="rg-fp-top"><span>🌱 '+esc(LIVE_MAP_LABELS.carbonFpTitle)+'</span><span>+'+fmtNum(fp.rateCarbonKgPerHr,2)+' kg/h</span></div>'+
        '<strong>'+fmtNum(fp.carbonSavedKg,2)+' '+esc(LIVE_MAP_LABELS.carbonUnit)+'</strong>'+
        '<span class="rg-fp-sub">'+esc(LIVE_MAP_LABELS.youShare)+': '+fmtNum(fp.localCarbonKg,2)+' kg · '+fmtNum(fp.treeDaysEq,1)+' '+esc(LIVE_MAP_LABELS.treeEq)+'</span>'+
        '<div class="rg-fp-bar"><i style="width:'+fp.carbonPct+'%"></i></div>'+
      '</div>'+
    '</div>'+
    '<div class="rg-live-feed">'+renderLiveFeedHtml(snap,3)+'</div>'+
    '<p class="rg-model-note">ℹ '+esc(LIVE_MAP_LABELS.tapPinHint)+' '+esc(LIVE_MAP_LABELS.modelNote)+'</p>';

  $('entry-open-full-map').onclick=()=>openMap();
  box.querySelectorAll('[data-map-pin]').forEach(el=>{
    el.onclick=()=>{
      const idx=Number(el.dataset.mapPin);
      sendLiveHeartbeat();
      goStep(idx,false);
    };
  });
}

function renderWorldLiveTelemetry(allowFlash=true){
  const el=$('world-live-telemetry');
  if(!el||el.hidden)return;
  const snap=buildCommunitySnapshot();
  const p=computeProgress(state,language);
  const cls=getActiveClassSettings();
  const fp=snap.liveFootprint;
  const activeCount=Math.max(1,snap.onlineCount||0);

  if(allowFlash&&(fp.localWaterL>lastKnownLocalWaterL||fp.localCarbonKg>lastKnownLocalCarbonKg)){
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }
  lastKnownLocalWaterL=fp.localWaterL;
  lastKnownLocalCarbonKg=fp.localCarbonKg;

  el.classList.toggle('collapsed',worldTelemetryCollapsed);
  if(worldTelemetryCollapsed){
    el.innerHTML=
      '<div class="rg-wt-compact-row">'+
        '<span class="rg-online-dot" aria-hidden="true"></span><span>'+activeCount+'</span>'+
        '<span>💧 '+fmtNum(fp.waterSavedL)+' L</span>'+
        '<span>🌱 '+fmtNum(fp.carbonSavedKg,2)+' kg</span>'+
        '<button type="button" class="rg-wt-btn" id="wt-toggle-btn">▾</button>'+
      '</div>';
    $('wt-toggle-btn').onclick=()=>{worldTelemetryCollapsed=false;renderWorldLiveTelemetry(false)};
    return;
  }

  el.innerHTML=
    '<div class="rg-wt-head">'+
      '<span class="rg-wt-head-left"><span class="rg-online-dot" aria-hidden="true"></span>'+esc(LIVE_MAP_LABELS.worldHudTitle)+' · '+activeCount+'</span>'+
      '<div class="rg-wt-actions">'+
        '<button type="button" class="rg-wt-btn" id="wt-map-btn">🗺 '+esc(LIVE_MAP_LABELS.worldHudMap)+'</button>'+
        '<button type="button" class="rg-wt-btn" id="wt-toggle-btn">▴</button>'+
      '</div>'+
    '</div>'+
    '<div class="rg-wt-row">'+
      '<div class="rg-wt-row-top"><span>💧 '+esc(LIVE_MAP_LABELS.waterShort)+'</span><strong>'+fmtNum(fp.waterSavedL)+' L</strong></div>'+
      '<div class="rg-fp-bar"><i style="width:'+fp.waterPct+'%;background:linear-gradient(90deg,#5ec9f8,#a5ecff)"></i></div>'+
      '<div class="rg-wt-row-sub"><span>'+esc(LIVE_MAP_LABELS.youShare)+': '+fmtNum(fp.localWaterL)+' L</span><span>+'+fmtNum(fp.rateWaterLPerMin,1)+' L/m</span></div>'+
    '</div>'+
    '<div class="rg-wt-row">'+
      '<div class="rg-wt-row-top"><span>🌱 CO₂e</span><strong>'+fmtNum(fp.carbonSavedKg,2)+' kg</strong></div>'+
      '<div class="rg-fp-bar"><i style="width:'+fp.carbonPct+'%;background:linear-gradient(90deg,#4fd992,#e5c67e)"></i></div>'+
      '<div class="rg-wt-row-sub"><span>'+esc(LIVE_MAP_LABELS.youShare)+': '+fmtNum(fp.localCarbonKg,2)+' kg</span><span>+'+fmtNum(fp.rateCarbonKgPerHr,2)+' kg/h</span></div>'+
    '</div>'+
    '<div class="rg-model-note">ℹ '+esc(LIVE_MAP_LABELS.modelNote)+'</div>';

  $('wt-toggle-btn').onclick=()=>{worldTelemetryCollapsed=true;renderWorldLiveTelemetry(false)};
  $('wt-map-btn').onclick=()=>openMap();
}

function nearestZoneInfo(){
  let bestIdx=0,bestDist=Infinity;
  metadataZones.forEach((z,i)=>{
    const d=Math.hypot((z.hotspot?.[0]||0)-playerPose.x,(z.hotspot?.[2]||0)-playerPose.z);
    if(d<bestDist){bestDist=d;bestIdx=i;}
  });
  return {idx:bestIdx,dist:Math.round(bestDist),title:topics[bestIdx]?.title||('Zone '+String(bestIdx+1).padStart(2,'0'))};
}

function updateOverviewBrandBadge(mode){
  const badge=$('overview-brand-badge');
  if(!badge)return;
  const show=mode==='overview'||mode==='plan';
  badge.hidden=!show;
  if(!show)return;
  const modeEl=$('ov-badge-mode');
  if(modeEl)modeEl.textContent=mode==='plan'?MINIMAP_LABELS.planTitle:MINIMAP_LABELS.ovTitle;
  const btn=$('ov-return-walk');
  if(btn){
    btn.textContent=MINIMAP_LABELS.walkBtn;
    btn.onclick=()=>viewer?.setMode('walk');
  }
}

function renderWorldLiveMinimap(force=false){
  const el=$('world-live-minimap');
  if(!el||el.hidden)return;
  const snap=buildCommunitySnapshot();
  const p=computeProgress(state,language);
  const cls=getActiveClassSettings();
  const rentedCount=(collabState.plots||[]).filter(pl=>pl.rented).length;
  const sig=[
    worldMinimapCollapsed?1:0,
    minimapMode,
    currentWorldMode,
    Math.round(playerPose.x*2),
    Math.round(playerPose.z*2),
    Math.round((Number(playerPose.yaw)||0)*18),
    activeStepIndex,
    p.completedZones,
    (snap.zoneCounts||[]).join(','),
    cls?.activeZoneIndex??-1,
    (collabState.peers||[]).length,
    rentedCount,
    state.explorer.school||''
  ].join('|');
  if(!force&&sig===lastMinimapSig)return;
  lastMinimapSig=sig;
  const nz=nearestZoneInfo();
  const isPlan=currentWorldMode==='plan'||currentWorldMode==='overview';

  el.classList.toggle('collapsed',worldMinimapCollapsed);
  if(worldMinimapCollapsed){
    el.innerHTML=
      '<div class="rg-mm-compact">'+
        '<button type="button" class="rg-mm-expand" id="mm-toggle-btn">'+esc(MINIMAP_LABELS.miniPill)+' · '+String(nz.idx+1).padStart(2,'0')+' ('+nz.dist+'m) ▴</button>'+
        '<button type="button" class="rg-mm-btn'+(isPlan?' active':'')+'" id="mm-plan-btn">'+esc(isPlan?MINIMAP_LABELS.walkBtn:MINIMAP_LABELS.planBtn)+'</button>'+
      '</div>';
    $('mm-toggle-btn').onclick=()=>{worldMinimapCollapsed=false;renderWorldLiveMinimap(true)};
    $('mm-plan-btn').onclick=()=>viewer?.togglePlanMode?.();
    return;
  }

  const meText={tr:'Ben',en:'Me',ro:'Eu',uk:'Я'}[language]||'Me';
  const schoolObj=getSchool(state.explorer.school||draftForm.school||PARTNER_SCHOOLS[0].name);
  const wm=collabState.worldMap&&Object.keys(collabState.worldMap).length?collabState.worldMap:(snap.worldMap||{});
  const bodySvg=minimapMode==='world'
    ?renderWorldMapSvg({
      selfCountry:state.explorer.country||schoolObj.country||'TR',
      selfSchool:schoolObj.name,
      selfLabel:meText,
      worldMap:wm,
      onlineList:snap.online||[],
      compact:true,
      lang:language
    })
    :buildCityMapSvg({compact:true,snap,p,cls});

  el.innerHTML=
    '<div class="rg-mm-head">'+
      '<div class="rg-mm-tabs" role="tablist">'+
        '<button type="button" data-mm-tab="plan" class="'+(minimapMode==='plan'?'active':'')+'" aria-pressed="'+(minimapMode==='plan')+'">'+esc(COLLAB_LABELS.planTab)+'</button>'+
        '<button type="button" data-mm-tab="world" class="'+(minimapMode==='world'?'active':'')+'" aria-pressed="'+(minimapMode==='world')+'">'+esc(COLLAB_LABELS.worldTab)+'</button>'+
      '</div>'+
      '<div class="rg-mm-actions">'+
        '<button type="button" class="rg-mm-btn'+(isPlan?' active':'')+'" id="mm-plan-btn">'+esc(isPlan?MINIMAP_LABELS.walkBtn:MINIMAP_LABELS.planBtn)+'</button>'+
        '<button type="button" class="rg-mm-btn" id="mm-full-btn" aria-label="'+esc(LIVE_MAP_LABELS.fullMap)+'" title="'+esc(LIVE_MAP_LABELS.fullMap)+'">⛶</button>'+
        '<button type="button" class="rg-mm-btn" id="mm-toggle-btn" aria-label="Collapse">▾</button>'+
      '</div>'+
    '</div>'+
    '<div class="rg-mm-svg-wrap'+(minimapMode==='world'?' world':'')+'">'+bodySvg+'</div>'+
    '<div class="rg-mm-foot">'+
      '<span class="rg-mm-zone">'+(minimapMode==='world'
        ?'📍 '+esc(meText)+' · '+esc(shortSchoolName(schoolObj.name))+' · 🟢 '+Math.max(1,(collabState.peers||[]).length||snap.onlineCount||1)
        :String(nz.idx+1).padStart(2,'0')+' · '+esc(nz.title)+' · <b>'+nz.dist+'m</b>')+'</span>'+
      '<small>'+esc(MINIMAP_LABELS.zoomHint)+'</small>'+
    '</div>';

  el.querySelectorAll('[data-mm-tab]').forEach(btn=>{
    btn.onclick=()=>{
      minimapMode=btn.dataset.mmTab==='world'?'world':'plan';
      renderWorldLiveMinimap(true);
    };
  });
  $('mm-toggle-btn').onclick=()=>{worldMinimapCollapsed=true;renderWorldLiveMinimap(true)};
  $('mm-full-btn').onclick=()=>openMap();
  $('mm-plan-btn').onclick=()=>viewer?.togglePlanMode?.();
  el.querySelectorAll('[data-map-pin]').forEach(pin=>{
    pin.onclick=()=>{
      const idx=Number(pin.dataset.mapPin);
      sendLiveHeartbeat();
      goStep(idx,false);
    };
  });
}

// Localize always-visible 4-way+Turn console pad labels (full on desktop, compact keycap on small screens)
function localizeConsolePad(){
  const labels={
    turnLeft:['↺','Q','Q · '+LIVE_LABELS.cmdTurnL],
    forward:['↑','W','W · '+LIVE_LABELS.cmdFwd],
    turnRight:['↻','R','R · '+LIVE_LABELS.cmdTurnR],
    left:['←','A','A · '+LIVE_LABELS.cmdLeft],
    back:['↓','S','S · '+LIVE_LABELS.cmdBack],
    right:['→','D','D · '+LIVE_LABELS.cmdRight]
  };
  document.querySelectorAll('#joystick [data-move]').forEach(btn=>{
    const triple=labels[btn.dataset.move];
    if(triple){
      btn.innerHTML='<b>'+triple[0]+'</b><small class="rg-pad-lbl-full">'+esc(triple[2])+'</small><small class="rg-pad-lbl-short">'+esc(triple[1])+'</small>';
      btn.setAttribute('aria-label',triple[2]);
    }
  });
  if($('console-hint'))$('console-hint').textContent=LIVE_LABELS.cmdMouseHint+' · '+MINIMAP_LABELS.zoomHint;
}
localizeConsolePad();

// Static text bindings
$('route-title').textContent=c.route;
$('world-eyebrow').textContent=ui.entryBadge;
$('world-title').innerHTML=c.title.split('\n').map(esc).join('<br>');
$('world-intro').textContent=c.intro;
$('concept-note').textContent=c.note;
$('entry-chips').innerHTML=['7 '+ui.zonesDone,'PBR 3D','☁ Firebase','📸 Poster & Card','5 Padlets'].map(s=>'<span>'+esc(s)+'</span>').join('');

$('studio-button').textContent='📸 '+LIVE_LABELS.studioBtn;
$('sidebar-studio-button').textContent='📸 '+LIVE_LABELS.studioBtn;
if($('collab-build-btn'))$('collab-build-btn').textContent=COLLAB_LABELS.ctrlPlots;
if($('sidebar-collab-button'))$('sidebar-collab-button').textContent=COLLAB_LABELS.ctrlPlots;
updateChatUnreadBadge();
const TOPO_LAB_LABEL={en:'🏔 Contour & Rain Lab ↗',tr:'🏔 İzohips & Yağmur Labı ↗',ro:'🏔 Lab Izohipse & Ploaie ↗',uk:'🏔 Лаб. ізогіпс і дощу ↗'}[language]||'🏔 Contour & Rain Lab ↗';
if($('sidebar-topo-link')){$('sidebar-topo-link').textContent=TOPO_LAB_LABEL;$('sidebar-topo-link').href='./topo-lab.html?lang='+language;}
$('capture-btn').textContent='📸 '+LIVE_LABELS.captureBtn;
if($('walk-mode'))$('walk-mode').textContent=MINIMAP_LABELS.walkShort;
if($('tour-mode'))$('tour-mode').textContent=MINIMAP_LABELS.tourShort;
if($('overview-mode'))$('overview-mode').textContent=MINIMAP_LABELS.overviewBtn;
if($('plan-mode'))$('plan-mode').textContent=MINIMAP_LABELS.planBtn;
if($('loading-splash-status'))$('loading-splash-status').textContent=MINIMAP_LABELS.loading;
if($('ov-return-walk'))$('ov-return-walk').textContent=MINIMAP_LABELS.walkBtn;
$('map-button').textContent='🗺 '+ui.mapBtn;
$('padlet-hub-button').textContent='▣ '+ui.padletBtn;
$('digital-gallery-button').textContent='▣ '+ui.exhibitionBtn;
$('narration-button').textContent='♫ '+ui.audioBtn;
$('xr-help-button').textContent=ui.xrBtn;
$('link-peaceverse').textContent=ui.openInPeaceverse;
$('link-treelab').textContent=ui.treeLabLink;
$('link-resources').textContent=ui.docsLink;

function updateAdminButton(){
  const ab=$('admin-button');
  if(!ab)return;
  const active=Boolean(fbUser&&isCoordinatorUser(fbUser));
  ab.classList.toggle('active',active);
  ab.textContent=(active?'● ⚙ ':'⚙ ')+ui.adminBtn;
}

function captureDraftInputs(){
  if($('entry-school'))draftForm.school=$('entry-school').value;
  if($('entry-country'))draftForm.country=$('entry-country').value;
  if($('entry-role'))draftForm.role=$('entry-role').value;
  if($('entry-first-initial'))draftForm.firstNameInitial=$('entry-first-initial').value.trim().slice(0,30);
  if($('entry-username'))draftForm.username=$('entry-username').value.trim().slice(0,24);
  if($('entry-first-initial'))draftForm.nickname=draftForm.firstNameInitial;
}

async function handleGoogleLogin(){
  fbAuthError='';
  try{
    const res=await signInWithGoogle();
    if(res?.redirected)return;
    if(res?.user){
      toast(LIVE_LABELS.cloudSyncing);
    }
  }catch(err){
    console.warn('Google sign-in error:',err?.code||err?.message||err);
    fbAuthError=LIVE_LABELS.popupHint;
    renderEntryAuthPanel();
  }
}

async function enterAsGuest(){
  tryAutoPlayAmbient(true);
  captureDraftInputs();
  const suffix=String(Math.floor(1000+Math.random()*9000));
  const gUser=draftForm.username&&!/@/.test(draftForm.username)?draftForm.username.replace(/[\s@/:?#]/g,'').slice(0,24):('RegenGuest'+suffix);
  const gName=draftForm.firstNameInitial&&!/@/.test(draftForm.firstNameInitial)?draftForm.firstNameInitial:LIVE_LABELS.guestTag;
  state.explorer={
    ...state.explorer,
    nickname:gName,
    firstNameInitial:gName,
    username:gUser,
    school:draftForm.school||PARTNER_SCHOOLS[7].name,
    country:draftForm.country||getSchool(draftForm.school||PARTNER_SCHOOLS[7].name).country||'INT',
    role:draftForm.role,
    avatarId:draftForm.avatarId,
    guest:true,
    entered:true
  };
  saveState(state);
  sendLiveHeartbeat();
  updateProgressUI();
  (await load())?.setMode('walk');
}

function renderEntryAuthPanel(){
  const host=$('entry-auth-panel');
  if(!host)return;
  if($('passport-form'))captureDraftInputs();
  const liveSnap=buildCommunitySnapshot();
  const onlineCount=Math.max(1,liveSnap.onlineCount||0);
  const onlineBadgeHtml='<div id="entry-online-badge" class="rg-entry-online"><span class="rg-online-dot" aria-hidden="true"></span> '+onlineCount+' '+esc(LIVE_LABELS.onlineNowText)+'</div>';

  if(fbUser&&hasCloudProfile&&!editingProfile){
    const p=computeProgress(state,language);
    const cn=getCountry(state.explorer.country);
    const role=getRole(state.explorer.role);
    const schoolObj=getSchool(state.explorer.school||PARTNER_SCHOOLS[0].name);
    host.innerHTML=
      '<div class="rg-returning-card">'+
        onlineBadgeHtml+
        '<div><h2>'+esc(ui.returningTitle)+'</h2><p class="rg-privacy" style="margin-top:2px">'+esc(ui.returningSub)+'</p></div>'+
        '<div class="rg-returning-head">'+
          renderAvatarSvg(state.explorer.avatarId,52)+
          '<div><strong>'+cn.flag+' '+esc(getExplorerDisplay(state.explorer))+'</strong>'+
          '<span>'+role.icon+' '+esc(pick(role.label,language))+'</span>'+
          '<small style="display:block;color:#3c6157;font-size:11px;margin-top:2px">🏫 '+esc(schoolObj.name)+'</small></div>'+
        '</div>'+
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">'+
          (fbExplorerCode?'<span class="rg-code-badge">'+esc(fbExplorerCode)+'</span>':'')+
          '<span class="rg-cloud-pill">'+esc(LIVE_LABELS.cloudBadge)+'</span>'+
        '</div>'+
        '<div class="rg-returning-progress">'+
          '<div class="rg-progress-top"><span>'+esc(ui.progressLabel)+'</span><strong>'+p.completedZones+'/7 '+esc(ui.zonesDone)+' · '+p.score+' '+esc(ui.pointsLabel)+'</strong></div>'+
          '<div class="rg-progress-bar"><i style="width:'+p.percent+'%"></i></div>'+
          '<div style="font-size:11px;color:#3c6157">'+esc(p.rank)+' · '+p.percent+'%</div>'+
        '</div>'+
        '<div class="rg-entry-actions">'+
          '<button type="button" id="enter" class="primary rg-glow-cta-guest">'+esc(ui.returningContinue)+'</button>'+
          '<button type="button" id="start-tour">'+esc(ui.tourBtn)+'</button>'+
          '<button type="button" id="returning-edit-btn">'+esc(ui.returningEdit)+'</button>'+
          '<button type="button" id="welcome-gallery">'+esc(ui.galleryBtn)+'</button>'+
        '</div>'+
        '<div class="rg-entry-admin-row">'+
          '<button type="button" class="rg-entry-admin-link" id="returning-switch-btn">'+esc(ui.returningSwitch)+'</button>'+
          '<button type="button" class="rg-entry-admin-link" id="entry-admin-link">⚙ '+esc(ui.adminBtn)+'</button>'+
        '</div>'+
      '</div>';

    $('enter').onclick=async()=>{tryAutoPlayAmbient(true);sendLiveHeartbeat();(await load())?.setMode('walk')};
    $('start-tour').onclick=async()=>{tryAutoPlayAmbient(true);sendLiveHeartbeat();const v=await load();v?.setMode('tour');if(v)toast(ui.welcomeTourToast)};
    $('welcome-gallery').onclick=()=>openPadletHub();
    $('returning-edit-btn').onclick=()=>{editingProfile=true;renderEntryAuthPanel()};
    $('returning-switch-btn').onclick=async()=>{
      await signOutUser();
      fbExplorerCode='';
      hasCloudProfile=false;
      visitIncrementedForSession=false;
      editingProfile=false;
      toast(ui.signedOutToast);
    };
    $('entry-admin-link').onclick=openAdmin;
    return;
  }

  const avatarGrid=REGEN_AVATARS.map(av=>
    '<button type="button" class="rg-avatar-opt'+(draftForm.avatarId===av.id?' selected':'')+'" data-av="'+av.id+'" role="radio" aria-checked="'+(draftForm.avatarId===av.id)+'" title="'+esc(pick(av.label,language))+'" aria-label="'+esc(pick(av.label,language))+'">'+
    renderAvatarSvg(av.id,32)+'</button>'
  ).join('');

  const availableSchools=(hasCloudProfile&&editingProfile)
    ?PARTNER_SCHOOLS.filter(s=>s.country===state.explorer.country)
    :PARTNER_SCHOOLS;
  const schoolOptions=availableSchools.length?availableSchools:PARTNER_SCHOOLS;
  if(!schoolOptions.some(s=>s.name===draftForm.school)){
    draftForm.school=schoolOptions[0].name;
  }
  draftForm.country=getSchool(draftForm.school).country;

  host.innerHTML=
    '<div class="rg-unified-hub-head">'+
      onlineBadgeHtml+
      '<span class="rg-hub-kicker">'+esc(BRAND_FLOW_LABELS.entryHubKicker)+'</span>'+
    '</div>'+
    '<div class="rg-unified-login-bar" id="unified-login-bar">'+
      '<button type="button" id="quick-guest-enter" class="rg-unified-cta rg-glow-cta-guest">'+
        '<strong>'+esc(BRAND_FLOW_LABELS.guestBtnTitle)+'</strong>'+
        '<small>'+esc(BRAND_FLOW_LABELS.guestBtnDesc)+'</small>'+
      '</button>'+
      (!fbUser?
        '<button type="button" id="google-signin-btn" class="rg-unified-cta rg-glow-cta-user">'+
          '<span class="rg-unified-user-top">'+GOOGLE_G_SVG+'<strong>'+esc(BRAND_FLOW_LABELS.userBtnTitle)+'</strong></span>'+
          '<small>'+esc(BRAND_FLOW_LABELS.userBtnDesc)+'</small>'+
        '</button>'
        :'<div class="rg-unified-cta rg-unified-signed"><span class="rg-cloud-pill">'+esc(LIVE_LABELS.cloudBadge)+'</span><small>'+esc(ui.passportHeading)+'</small></div>'
      )+
    '</div>'+
    (fbAuthError?'<div class="rg-auth-err" role="alert">'+esc(fbAuthError)+' <a href="'+esc(getStandaloneUrl())+'" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:800">'+esc(LIVE_LABELS.openBrowser)+'</a></div>':'')+
    '<h2>'+esc(ui.passportHeading)+'</h2>'+
    '<form id="passport-form" style="display:grid;gap:8px" novalidate>'+
      '<label><span>'+esc(LIVE_LABELS.schoolLabel)+'</span><select id="entry-school">'+
        schoolOptions.map(s=>'<option value="'+esc(s.name)+'"'+(draftForm.school===s.name?' selected':'')+'>'+getCountry(s.country).flag+' '+esc(s.name)+'</option>').join('')+
      '</select></label>'+
      '<div class="rg-form-row">'+
        '<label><span>'+esc(ui.countryLabel)+'</span><select id="entry-country" disabled>'+
          COUNTRIES.map(cn=>'<option value="'+cn.code+'"'+(draftForm.country===cn.code?' selected':'')+'>'+cn.flag+' '+esc(pick(cn.label,language))+'</option>').join('')+
        '</select></label>'+
        '<label><span>'+esc(ui.roleLabel)+'</span><select id="entry-role">'+
          ROLES.map(r=>'<option value="'+r.id+'"'+(draftForm.role===r.id?' selected':'')+'>'+r.icon+' '+esc(pick(r.label,language))+'</option>').join('')+
        '</select></label>'+
      '</div>'+
      '<div class="rg-form-row">'+
        '<label><span>'+esc(LIVE_LABELS.firstNameLabel)+'</span><input id="entry-first-initial" maxlength="30" autocomplete="off" placeholder="'+esc(LIVE_LABELS.firstNamePh)+'" value="'+esc(draftForm.firstNameInitial)+'"></label>'+
        '<label><span>'+esc(LIVE_LABELS.usernameLabel)+'</span><div class="rg-input-row-inline"><input id="entry-username" maxlength="24" autocomplete="off" placeholder="'+esc(LIVE_LABELS.usernamePh)+'" value="'+esc(draftForm.username)+'"><button type="button" id="suggest-username-btn" class="rg-dice-btn" title="'+esc(LIVE_LABELS.randomUserTip)+'" aria-label="'+esc(LIVE_LABELS.randomUserTip)+'">🎲</button></div></label>'+
      '</div>'+
      '<div><label><span>'+esc(ui.avatarLabel)+'</span></label><div id="entry-avatars" class="rg-avatar-grid" role="radiogroup">'+avatarGrid+'</div></div>'+
      '<div class="rg-entry-actions">'+
        '<button id="enter" class="primary rg-glow-cta-primary" type="submit">'+esc(editingProfile&&hasCloudProfile?ui.returningContinue:ui.enterBtn)+'</button>'+
        '<button id="start-tour" type="button">'+esc(ui.tourBtn)+'</button>'+
        '<button id="welcome-gallery" type="button">'+esc(ui.galleryBtn)+'</button>'+
      '</div>'+
    '</form>'+
    '<p class="rg-privacy">🛡️ '+esc(LIVE_LABELS.guestBackupHint)+'</p>'+
    '<div class="rg-entry-admin-row">'+
      (editingProfile&&hasCloudProfile?'<button type="button" class="rg-entry-admin-link" id="cancel-edit-btn">← '+esc(ui.returningTitle)+'</button>':'<span class="meta" style="font-size:10px">stemcycle-regen-city-db</span>')+
      '<button type="button" class="rg-entry-admin-link" id="entry-admin-link">⚙ '+esc(ui.adminBtn)+'</button>'+
    '</div>';

  $('quick-guest-enter').onclick=()=>enterAsGuest();
  $('entry-school').onchange=()=>{
    const chosen=getSchool($('entry-school').value);
    draftForm.school=chosen.name;
    draftForm.country=chosen.country;
    if($('entry-country'))$('entry-country').value=chosen.country;
    renderEntryWorldMap();
  };
  $('suggest-username-btn').onclick=()=>{
    const suggested=suggestEcoUsername();
    draftForm.username=suggested;
    if($('entry-username'))$('entry-username').value=suggested;
  };

  host.querySelectorAll('[data-av]').forEach(btn=>{
    btn.onclick=()=>{
      draftForm.avatarId=btn.dataset.av;
      host.querySelectorAll('[data-av]').forEach(other=>{
        const on=other===btn;
        other.classList.toggle('selected',on);
        other.setAttribute('aria-checked',String(on));
      });
    };
  });
  if($('google-signin-btn'))$('google-signin-btn').onclick=handleGoogleLogin;
  if($('cancel-edit-btn'))$('cancel-edit-btn').onclick=()=>{editingProfile=false;renderEntryAuthPanel()};
  $('entry-admin-link').onclick=openAdmin;
  $('welcome-gallery').onclick=()=>openPadletHub();
  $('start-tour').onclick=async()=>{
    tryAutoPlayAmbient(true);
    captureDraftInputs();
    const safeFni=(draftForm.firstNameInitial||'Explorer').replace(/@/g,'').trim();
    const safeU=(draftForm.username||suggestEcoUsername()).replace(/[\s@/:?#]/g,'').trim().slice(0,24);
    state.explorer={...state.explorer,nickname:safeFni,firstNameInitial:safeFni,username:safeU,school:draftForm.school||PARTNER_SCHOOLS[0].name,country:draftForm.country,role:draftForm.role,avatarId:draftForm.avatarId,entered:true};
    persistState(true);
    updateProgressUI();
    const v=await load();
    v?.setMode('tour');
    if(v)toast(ui.welcomeTourToast);
  };
  if($('guest-enter'))$('guest-enter').onclick=()=>enterAsGuest();
  $('passport-form').onsubmit=async e=>{
    e.preventDefault();
    tryAutoPlayAmbient(true);
    captureDraftInputs();
    const rawFni=draftForm.firstNameInitial;
    const rawUser=draftForm.username;
    if(/[@\uFF20<>]/.test(rawFni)||/[@\uFF20<>]/.test(rawUser)||/(https?:\/\/|www\.|mailto:)/i.test(rawFni)||/(https?:\/\/|www\.|mailto:)/i.test(rawUser)){
      toast(LIVE_LABELS.piiBlockedToast);
      return;
    }
    const cleanUser=rawUser.replace(/[\s@/:?#\r\n<>"'`\u00A0\u200B\u202E\uFEFF\uFF20]+/g,'').slice(0,24);
    if(!rawFni||cleanUser.length<2){
      toast(LIVE_LABELS.passportMissingToast);
      return;
    }
    const chosenSchool=getSchool(draftForm.school||PARTNER_SCHOOLS[0].name);
    state.explorer={
      ...state.explorer,
      nickname:rawFni,
      firstNameInitial:rawFni,
      username:cleanUser,
      school:chosenSchool.name,
      country:chosenSchool.country||'TR',
      role:draftForm.role,
      avatarId:draftForm.avatarId,
      guest:!fbUser,
      entered:true
    };
    editingProfile=false;
    persistState(false);
    updateProgressUI();
    renderEntryAuthPanel();
    (await load())?.setMode('walk');
  };
}

function updateProgressUI(){
  const p=computeProgress(state,language);
  const cn=getCountry(state.explorer.country);
  const displayName=getExplorerDisplay(state.explorer);
  const cls=getActiveClassSettings();

  const pb=$('passport-button');
  if(pb){
    pb.hidden=false;
    pb.innerHTML=renderAvatarSvg(state.explorer.avatarId,26)+
      '<span>'+(fbUser?'☁ ':'')+cn.flag+' '+esc(displayName)+'</span>'+
      '<small>'+p.completedZones+'/7 · '+p.score+' ✦</small>';
  }
  updateOnlinePills();

  $('route-progress').innerHTML=
    '<div class="rg-progress-top"><span>'+esc(ui.progressLabel)+'</span><strong>'+p.completedZones+'/7 '+esc(ui.zonesDone)+' · '+p.score+' '+esc(ui.pointsLabel)+'</strong></div>'+
    '<div class="rg-progress-bar" role="progressbar" aria-valuenow="'+p.percent+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+p.percent+'%"></i></div>'+
    '<div class="rg-progress-rank">'+esc(p.rank)+' · '+p.percent+'%'+(fbUser?' · ☁':'')+'</div>'+
    '<div class="rg-route-formula">'+esc(BRAND_FLOW_LABELS.formulaLine)+'</div>';

  const noteBar=$('class-note-bar');
  if(noteBar){
    if(cls.classNotice){noteBar.hidden=false;noteBar.textContent='★ '+cls.classNotice}
    else{noteBar.hidden=true}
  }

  $('topic-list').innerHTML=topics.map((t,i)=>{
    const zp=getZonePoints(state,i);
    const done=zp.zoneDone;
    const isAct=i===activeStepIndex;
    const isFocus=cls.activeZoneIndex===i;
    return '<button type="button" data-topic="'+i+'" class="'+(done?'done ':'')+(isAct?'active':'')+'">'+
      '<span class="num">'+(done?'✓':String(i+1).padStart(2,'0'))+'</span>'+
      '<span class="rg-topic-title">'+esc(t.title)+'</span>'+
      (isFocus?'<span class="rg-focus-badge">★</span>':'')+
      '<span class="rg-pts-pill">'+zp.total+'/40 ✦</span>'+
      '</button>';
  }).join('');
  document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>openTopic(Number(b.dataset.topic)));

  viewer?.setCompletedZones?.(p.completedSet);
  viewer?.setActiveZone?.(activeStepIndex,p.completedSet);
  const shotsCount=loadCapturedShots().length;
  if($('studio-button'))$('studio-button').textContent='📸 '+LIVE_LABELS.studioBtn+(shotsCount?' ('+shotsCount+'/9)':'');
  if($('sidebar-studio-button'))$('sidebar-studio-button').textContent='📸 '+LIVE_LABELS.studioBtn+(shotsCount?' ('+shotsCount+'/9)':'');
  renderRouteStepper();
  updateAdminButton();
  updateWayfinder();
  renderEntryLiveMap();
  renderWorldLiveTelemetry(true);
  renderWorldLiveMinimap();
  renderGuidedFlashCard();
}

async function goStep(idx,openMission=false){
  tryAutoPlayAmbient(true);
  const clamped=((idx%topics.length)+topics.length)%topics.length;
  activeStepIndex=clamped;
  const p=computeProgress(state,language);
  const v=await load();
  v?.goto?.(clamped);
  v?.setActiveZone?.(clamped,p.completedSet);
  renderRouteStepper();
  updateProgressUI();
  if(openMission)openTopic(clamped);
}

function renderRouteStepper(){
  const nav=$('route-stepper');
  if(!nav||nav.hidden)return;
  const p=computeProgress(state,language);
  const t=topics[activeStepIndex]||topics[0];
  const zp=getZonePoints(state,activeStepIndex);
  const subTxt={1:BRAND_FLOW_LABELS.nextSub1,2:BRAND_FLOW_LABELS.nextSub2,3:BRAND_FLOW_LABELS.nextSub3,4:BRAND_FLOW_LABELS.nextSub4}[zp.nextSubStep]||BRAND_FLOW_LABELS.nextSub4;
  const dots=topics.map((_,k)=>
    '<button type="button" class="rg-step-dot'+(k===activeStepIndex?' on':p.completedSet.has(k)?' done':'')+'" data-step-dot="'+k+'" aria-label="'+esc(LIVE_LABELS.stepLabel+' '+(k+1))+'"></button>'
  ).join('');
  nav.innerHTML=
    '<button type="button" id="rs-prev">'+esc(LIVE_LABELS.stepPrev)+'</button>'+
    '<div class="rg-step-center">'+
      '<div class="rg-step-text"><small>'+esc(LIVE_LABELS.stepLabel)+' '+String(activeStepIndex+1).padStart(2,'0')+'/07 · '+zp.total+'/40 ✦ · '+esc(subTxt)+'</small><strong>'+esc(t.title)+'</strong></div>'+
      '<div class="rg-step-dots">'+dots+'</div>'+
    '</div>'+
    '<button type="button" id="rs-open">'+esc(LIVE_LABELS.stepOpen)+'</button>'+
    '<button type="button" id="rs-cap" aria-label="'+esc(LIVE_LABELS.captureBtn)+'">📸</button>'+
    '<button type="button" id="rs-next" class="rg-step-next">'+esc(LIVE_LABELS.stepNext)+'</button>';
  $('rs-prev').onclick=()=>goStep(activeStepIndex-1,false);
  $('rs-next').onclick=()=>goStep(activeStepIndex+1,false);
  $('rs-open').onclick=()=>openTopic(activeStepIndex);
  $('rs-cap').onclick=()=>doCaptureStep();
  nav.querySelectorAll('[data-step-dot]').forEach(b=>b.onclick=()=>goStep(Number(b.dataset.stepDot),false));
}

function updateWayfinder(){
  const wf=$('wayfinder');
  if(!wf||wf.hidden)return;
  const idx=playerPose.nearestIndex??0;
  const dist=Math.round(playerPose.nearestDistance??0);
  const t=topics[idx]||topics[0];
  const nextIdx=(idx+1)%topics.length;
  wf.innerHTML=
    '<span>'+esc(ui.nearestLabel)+': <strong>'+String(idx+1).padStart(2,'0')+' · '+esc(t.title)+'</strong> ('+dist+' '+esc(ui.distUnit)+')</span>'+
    '<button type="button" id="wf-open">'+esc(ui.mapOpenTask)+'</button>'+
    '<button type="button" id="wf-cap">📸</button>'+
    '<button type="button" id="wf-map">🗺 '+esc(ui.backMap)+'</button>'+
    '<button type="button" id="wf-next">'+esc(ui.nextZone)+'</button>';
  $('wf-open').onclick=()=>openTopic(idx);
  $('wf-cap').onclick=()=>doCaptureStep();
  $('wf-map').onclick=()=>openMap();
  $('wf-next').onclick=()=>goStep(nextIdx,false);
}

function doCaptureStep(customLabel='',zoneIndex=-1){
  if(!viewer){
    toast(LIVE_LABELS.captureNeed3D);
    return;
  }
  const idx=Number.isInteger(zoneIndex)&&zoneIndex>=0&&zoneIndex<=6?zoneIndex:(activeStepIndex??(playerPose.nearestIndex??0));
  const label=customLabel||(String(idx+1).padStart(2,'0')+' · '+(topics[idx]?.title||'REGEN'));
  const res=captureStepFromViewer(viewer,label,Number.isInteger(zoneIndex)&&zoneIndex>=0?zoneIndex:idx);
  if(!res.ok){
    toast(LIVE_LABELS.captureNeed3D);
    return;
  }
  toast(LIVE_LABELS.capturedToast+' ('+res.shots.length+'/9)');
  updateProgressUI();
  if(fbUser)scheduleCloudBackup(true);
}

// Progress Poster, Dated Score Card & 4-Step January Padlet Finale Wizard
function openStudio(defaultTab='finale'){
  studioTab=defaultTab||'finale';
  const shots=loadCapturedShots();
  const p=computeProgress(state,language);
  const localImp=computeImpactFromMaskOrCount(getLocalZoneMask(),p.completedZones);
  const ownPlot=getOwnRentedPlot();
  const rentedPlotLabel=ownPlot?(ownPlot.id+' · '+(ownPlot.lease?.activityTitle||pick(ownPlot.label,language))):'';
  const {board:janBoard,isDedicatedJan}=getJanuaryPadletBoard();
  const nowStamp=formatDateTimeStamp(Date.now(),language);
  const schoolObj=getSchool(state.explorer.school||PARTNER_SCHOOLS[0].name);
  const totalPts=p.score+collabWallet.bonusScore;
  const captionLines={
    tr:`📅 ${nowStamp} | STEMCYCLE G2B ReGen Ocak Ayı Deneyimi\n👤 @${state.explorer.username||'Guest'} (${state.explorer.firstNameInitial||'Explorer'}) · 🏫 ${schoolObj.name}\n🏆 Puan: ${totalPts} ✦ (${p.score}/280 Görev + ${collabWallet.bonusScore} 2× Bonus) · ${p.completedZones}/7 Alan\n💧 ${localImp.waterL} L Su · 🌱 ${localImp.carbonKg.toFixed(2)} kg CO₂e · 📸 ${shots.length} ekran görüntüsü\n🌐 https://stemcycle-regen-city.cloud.run`,
    en:`📅 ${nowStamp} | STEMCYCLE G2B ReGen January Experience\n👤 @${state.explorer.username||'Guest'} (${state.explorer.firstNameInitial||'Explorer'}) · 🏫 ${schoolObj.name}\n🏆 Score: ${totalPts} ✦ (${p.score}/280 Missions + ${collabWallet.bonusScore} 2× Bonus) · ${p.completedZones}/7 Districts\n💧 ${localImp.waterL} L Water · 🌱 ${localImp.carbonKg.toFixed(2)} kg CO₂e · 📸 ${shots.length} screenshots\n🌐 https://stemcycle-regen-city.cloud.run`,
    ro:`📅 ${nowStamp} | STEMCYCLE G2B ReGen Experiența Ianuarie\n👤 @${state.explorer.username||'Guest'} · 🏫 ${schoolObj.name}\n🏆 Scor: ${totalPts} ✦ (${p.score}/280 + ${collabWallet.bonusScore} Bonus 2×) · ${p.completedZones}/7 Zone\n💧 ${localImp.waterL} L · 🌱 ${localImp.carbonKg.toFixed(2)} kg CO₂e · 📸 ${shots.length} capturi\n🌐 https://stemcycle-regen-city.cloud.run`,
    uk:`📅 ${nowStamp} | STEMCYCLE G2B ReGen Січневий досвід\n👤 @${state.explorer.username||'Guest'} · 🏫 ${schoolObj.name}\n🏆 Бали: ${totalPts} ✦ (${p.score}/280 + ${collabWallet.bonusScore} 2× Бонус) · ${p.completedZones}/7 зон\n💧 ${localImp.waterL} L · 🌱 ${localImp.carbonKg.toFixed(2)} kg CO₂e · 📸 ${shots.length} скріншотів\n🌐 https://stemcycle-regen-city.cloud.run`
  }[language]||'';

  const janBanner=
    '<div class="rg-jan-banner">'+
      '<div><strong>🎯 '+esc(LIVE_LABELS.janMissionTag)+' · 📅 '+esc(nowStamp)+':</strong> '+esc(LIVE_LABELS.janStudioBanner)+'</div>'+
      '<button type="button" id="st-share-padlet" class="primary">'+esc(FINALE_LABELS.openJanBtn)+'</button>'+
    '</div>';

  const zoneShotChecklist=topics.map((t,idx)=>{
    const hasShot=shots.some(s=>s.zoneIndex===idx);
    return '<button type="button" class="rg-shot-chip'+(hasShot?' done':'')+'" data-fin-shot="'+idx+'">'+
      '<span>'+(hasShot?'✅':'📸')+' '+String(idx+1).padStart(2,'0')+'</span>'+
      '<small>'+esc(t.title.slice(0,16))+'</small>'+
    '</button>';
  }).join('');

  const finaleView=
    '<div class="rg-finale-wizard">'+
      '<section class="rg-finale-step">'+
        '<h3>'+esc(FINALE_LABELS.step1Title)+' <span class="rg-double-badge">'+shots.length+'/9</span></h3>'+
        '<p class="meta">'+esc(FINALE_LABELS.step1Sub)+'</p>'+
        '<div class="rg-shot-checklist">'+zoneShotChecklist+'</div>'+
        '<div class="actions" style="margin-top:8px"><button type="button" id="st-capture">📸 '+esc(LIVE_LABELS.captureBtn)+'</button><button type="button" id="st-clear">'+esc(LIVE_LABELS.clearShots)+'</button></div>'+
      '</section>'+
      '<section class="rg-finale-step">'+
        '<h3>'+esc(FINALE_LABELS.step2Title)+'</h3>'+
        '<p class="meta">'+esc(FINALE_LABELS.step2Sub)+'</p>'+
        '<div class="actions">'+
          '<button type="button" id="st-build-score" class="primary">🏅 '+esc(LIVE_LABELS.makeScore)+'</button>'+
          (scorePreviewUrl?'<a class="rg-ext-link" href="'+scorePreviewUrl+'" download="stemcycle-regen-score-card-'+new Date().toISOString().slice(0,10)+'.png">'+esc(LIVE_LABELS.downloadScore)+'</a>':'')+
        '</div>'+
        (scorePreviewUrl?'<img class="rg-studio-preview" src="'+scorePreviewUrl+'" alt="Dated score card preview">':'')+
      '</section>'+
      '<section class="rg-finale-step">'+
        '<h3>'+esc(FINALE_LABELS.step3Title)+'</h3>'+
        '<p class="meta">'+esc(FINALE_LABELS.step3Sub)+'</p>'+
        '<div class="actions">'+
          '<button type="button" id="st-build-poster" class="primary"'+(shots.length?'':' disabled')+'>🖼️ '+esc(LIVE_LABELS.makePoster)+'</button>'+
          (posterPreviewUrl?'<a class="rg-ext-link" href="'+posterPreviewUrl+'" download="stemcycle-regen-poster-'+new Date().toISOString().slice(0,10)+'.jpg">'+esc(LIVE_LABELS.downloadPoster)+'</a>':'')+
        '</div>'+
        (posterPreviewUrl?'<img class="rg-studio-preview" src="'+posterPreviewUrl+'" alt="Dated experience poster preview">':'')+
      '</section>'+
      '<section class="rg-finale-step">'+
        '<h3>'+esc(FINALE_LABELS.step4Title)+'</h3>'+
        '<p class="meta">'+esc(FINALE_LABELS.step4Sub)+'</p>'+
        '<textarea id="rg-finale-caption" class="rg-finale-caption" rows="4" readonly>'+esc(captionLines)+'</textarea>'+
        '<div class="actions">'+
          '<button type="button" id="st-copy-caption" class="primary">'+esc(FINALE_LABELS.copyBtn)+'</button>'+
          '<button type="button" id="st-open-jan-embed">'+esc(FINALE_LABELS.openJanBtn)+'</button>'+
          '<a class="rg-ext-link" href="'+esc(janBoard.boardUrl)+'" target="_blank" rel="noopener noreferrer">↗ '+esc(pick(janBoard.label,language))+'</a>'+
        '</div>'+
        (!isDedicatedJan?'<p class="meta" style="margin:6px 0 0;font-size:11px">ℹ '+esc(FINALE_LABELS.fallbackNote)+'</p>':'')+
      '</section>'+
    '</div>';

  const shotsHtml=shots.length
    ?'<div class="rg-shots-grid">'+shots.map((s,i)=>'<figure class="rg-shot-card"><img src="'+s.url+'" alt=""><figcaption>'+(i+1)+'. '+esc(s.label)+' · '+esc(formatDateTimeStamp(s.ts,language))+'</figcaption></figure>').join('')+'</div>'
    :'<p class="empty">'+esc(LIVE_LABELS.noShots)+'</p>';

  const posterView=
    '<div class="actions">'+
      '<button type="button" id="st-capture" class="primary">📸 '+esc(LIVE_LABELS.captureBtn)+'</button>'+
      '<button type="button" id="st-build-poster"'+(shots.length?'':' disabled')+'>🖼️ '+esc(LIVE_LABELS.makePoster)+'</button>'+
      (posterPreviewUrl?'<a class="rg-ext-link" href="'+posterPreviewUrl+'" download="stemcycle-regen-poster-'+new Date().toISOString().slice(0,10)+'.jpg">'+esc(LIVE_LABELS.downloadPoster)+'</a>':'')+
      '<button type="button" id="st-clear">'+esc(LIVE_LABELS.clearShots)+'</button>'+
    '</div>'+
    '<p class="meta">'+shots.length+'/9 '+esc(LIVE_LABELS.shotsLabel)+' · 📅 '+esc(nowStamp)+'</p>'+
    (posterPreviewUrl?'<img class="rg-studio-preview" src="'+posterPreviewUrl+'" alt="Progress poster preview">':'')+
    shotsHtml;

  const scoreView=
    '<div class="actions">'+
      '<button type="button" id="st-build-score" class="primary">🏅 '+esc(LIVE_LABELS.makeScore)+'</button>'+
      (scorePreviewUrl?'<a class="rg-ext-link" href="'+scorePreviewUrl+'" download="stemcycle-regen-score-card-'+new Date().toISOString().slice(0,10)+'.png">'+esc(LIVE_LABELS.downloadScore)+'</a>':'')+
      '<a class="rg-ext-link" href="'+esc(janBoard.boardUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(FINALE_LABELS.openJanBtn)+'</a>'+
    '</div>'+
    '<p class="meta">'+esc(p.rank)+' · '+p.completedZones+'/7 '+esc(ui.zonesDone)+' · '+totalPts+' ✦ ('+p.score+'/280 + '+collabWallet.bonusScore+' 2×) · 📅 '+esc(nowStamp)+'</p>'+
    (scorePreviewUrl?'<img class="rg-studio-preview" src="'+scorePreviewUrl+'" alt="Score card preview">':'');

  showWide(LIVE_LABELS.studioTitle,
    janBanner+
    '<div class="rg-padlet-tabs">'+
      '<button type="button" data-st-tab="finale" aria-pressed="'+(studioTab==='finale')+'">'+esc(FINALE_LABELS.tabFinale)+'</button>'+
      '<button type="button" data-st-tab="score" aria-pressed="'+(studioTab==='score')+'">'+esc(LIVE_LABELS.tabScore)+'</button>'+
      '<button type="button" data-st-tab="poster" aria-pressed="'+(studioTab==='poster')+'">'+esc(LIVE_LABELS.tabPoster)+'</button>'+
    '</div>'+
    (studioTab==='finale'?finaleView:studioTab==='poster'?posterView:scoreView)
  );

  if($('st-share-padlet'))$('st-share-padlet').onclick=()=>openPadletHub(janBoard.key);
  if($('st-open-jan-embed'))$('st-open-jan-embed').onclick=()=>openPadletHub(janBoard.key);
  if($('st-copy-caption'))$('st-copy-caption').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(captionLines);
      toast(FINALE_LABELS.copied);
    }catch{
      $('rg-finale-caption')?.select();
      toast(FINALE_LABELS.copied);
    }
  };
  $('wide-dialog-body').querySelectorAll('[data-st-tab]').forEach(b=>{
    b.onclick=()=>openStudio(b.dataset.stTab);
  });
  $('wide-dialog-body').querySelectorAll('[data-fin-shot]').forEach(b=>{
    b.onclick=async()=>{
      const idx=Number(b.dataset.finShot);
      closeWide();
      const v=await load();
      v?.goto?.(idx);
      setTimeout(()=>{
        doCaptureStep(String(idx+1).padStart(2,'0')+' · '+(topics[idx]?.title||'REGEN'),idx);
        openStudio('finale');
      },520);
    };
  });
  if($('st-capture'))$('st-capture').onclick=()=>{
    closeWide();
    setTimeout(()=>{doCaptureStep();openStudio(studioTab)},180);
  };
  if($('st-clear'))$('st-clear').onclick=()=>{
    clearCapturedShots();
    posterPreviewUrl='';
    scorePreviewUrl='';
    updateProgressUI();
    openStudio(studioTab);
  };
  if($('st-build-poster'))$('st-build-poster').onclick=async()=>{
    posterPreviewUrl=await buildProgressPoster({
      shots:loadCapturedShots(),
      explorer:state.explorer,
      explorerCode:fbExplorerCode,
      score:p.score,
      bonusScore:collabWallet.bonusScore,
      waterL:localImp.waterL,
      carbonKg:localImp.carbonKg,
      rank:p.rank,
      lang:language,
      monthLabel:new Date().toISOString().slice(0,7),
      missionTag:LIVE_LABELS.janMissionTag,
      createdAt:Date.now()
    });
    openStudio(studioTab);
  };
  if($('st-build-score'))$('st-build-score').onclick=async()=>{
    scorePreviewUrl=await buildScoreCard({
      explorer:state.explorer,
      explorerCode:fbExplorerCode,
      progress:p,
      topics,
      completedSet:p.completedSet,
      shots:loadCapturedShots(),
      shotsCount:loadCapturedShots().length,
      bonusScore:collabWallet.bonusScore,
      rentedPlotLabel,
      waterL:localImp.waterL,
      carbonKg:localImp.carbonKg,
      lang:language,
      missionTag:LIVE_LABELS.janMissionTag,
      createdAt:Date.now()
    });
    openStudio(studioTab);
  };
}

// Dialog helpers
function closePanel(){
  clearAutoAdvanceTimer();
  guide?.stop();
  document.querySelectorAll('#panel audio,#panel video').forEach(media=>media.pause());
  if($('panel').open)$('panel').close();
  viewer?.setPaused(false);
}
function closeWide(){
  if($('padlet-dialog').open)$('padlet-dialog').close();
  $('wide-dialog-body').innerHTML='';
  viewer?.setPaused(false);
}
$('close-panel').onclick=closePanel;
$('panel').addEventListener('cancel',()=>{clearAutoAdvanceTimer();guide?.stop();viewer?.setPaused(false)});
$('panel').addEventListener('click',e=>{if(e.target===$('panel'))closePanel()});
$('close-wide-dialog').onclick=closeWide;
$('padlet-dialog').addEventListener('cancel',e=>{e.preventDefault();closeWide()});
$('padlet-dialog').addEventListener('click',e=>{if(e.target===$('padlet-dialog'))closeWide()});

function show(title,kicker,body){
  guide?.stop();
  closeWide();
  viewer?.setPaused(true);
  $('panel-kicker').textContent=kicker||'STEMCYCLE G2B REGEN';
  $('panel-body').innerHTML='<h2>'+esc(title)+'</h2>'+body;
  if(!$('panel').open)$('panel').showModal();
  $('close-panel').focus();
}

function showWide(title,html){
  guide?.stop();
  if($('panel').open)$('panel').close();
  viewer?.setPaused(true);
  $('wide-dialog-title').textContent=title;
  $('wide-dialog-body').innerHTML=html;
  if(!$('padlet-dialog').open)$('padlet-dialog').showModal();
  $('close-wide-dialog').focus();
}

// 4-step Zone Mission Panel
function openTopic(i,keepActiveStep=false,focusStep=0){
  clearAutoAdvanceTimer();
  const t=topics[i];
  const q=ZONE_QUESTS[i];
  if(!t||!q)return;
  if(!keepActiveStep){
    activeStepIndex=i;
    viewer?.setActiveZone?.(i,computeProgress(state,language).completedSet);
    renderRouteStepper();
    updateProgressUI();
  }
  guide?.stop();
  $('routes').classList.remove('open');
  if(!state.visitedZones.includes(i)){
    state.visitedZones.push(i);
    persistState(true);
  }
  if(viewer?.isXR?.()){
    viewer.showXRPanel({
      title:String(i+1).padStart(2,'0')+' · '+t.title,
      body:t.reading+'\n'+c.task+': '+t.task,
      buttons:[{label:'♫ '+guideWords[0]+' EN / TR',run:()=>guide?.toggle(i+1)},{label:L('Keşfe dön'),run:()=>viewer.clearXRPanel()}]
    });
    return;
  }

  const zp=getZonePoints(state,i);
  const {readDone,solved,listDone}=zp;
  const checked=Array.isArray(state.checklists[i])?state.checklists[i]:[];
  const board=findPadletBoard(q.padletKey);
  const related=(stemCatalog?.items||[]).filter(item=>q.relatedExhibitIds.includes(item.id));
  const noteVal=state.notes[i]||'';
  const prevIdx=(i+6)%7,nextIdx=(i+1)%7;
  const num=String(i+1).padStart(2,'0');
  const allDone=computeProgress(state,language).completedZones>=7;
  const nextSubText={1:BRAND_FLOW_LABELS.nextSub1,2:BRAND_FLOW_LABELS.nextSub2,3:BRAND_FLOW_LABELS.nextSub3,4:BRAND_FLOW_LABELS.nextSub4}[zp.nextSubStep]||BRAND_FLOW_LABELS.nextSub4;

  const sceneKey=ZONE_SCENE_MAP[i]||'water';
  const sceneObj=ETWINNING_SCENES[sceneKey]||ETWINNING_SCENES.water;
  const body=
    '<figure class="rg-scene-hero" id="zone-scene-hero" tabindex="0" role="button">'+
      '<img src="'+esc(sceneObj.img)+'" alt="'+esc(pick(sceneObj.title,language))+'">'+
      '<figcaption><span>'+sceneObj.icon+' <strong>'+esc(pick(sceneObj.title,language))+'</strong></span><small>'+esc(GUIDE_LABELS.muralZoom)+' ↗</small></figcaption>'+
    '</figure>'+
    '<div class="rg-score-explainer">'+
      '<div class="rg-score-explainer-top"><span>🎯 '+esc(BRAND_FLOW_LABELS.scoreCardHeading)+' · '+esc(nextSubText)+'</span><strong>'+zp.total+'/40 ✦</strong></div>'+
      '<div class="rg-score-explainer-bar"><i style="width:'+Math.round((zp.total/40)*100)+'%"></i></div>'+
      '<p>'+esc(BRAND_FLOW_LABELS.scoreRuleText)+'</p>'+
    '</div>'+
    '<div id="zone-auto-advance-slot"></div>'+
    '<div class="rg-steps-bar" role="tablist">'+
      '<button type="button" data-jump-step="1" title="'+esc(BRAND_FLOW_LABELS.stepJumpTip)+'" class="rg-step-pill'+(readDone?' done':zp.nextSubStep===1?' active':'')+'"><span>'+(readDone?'✓ ':'1. ')+esc(BRAND_FLOW_LABELS.step1Short)+'</span><small>'+(readDone?'10/10 ✦':'+10 ✦')+'</small></button>'+
      '<button type="button" data-jump-step="2" title="'+esc(BRAND_FLOW_LABELS.stepJumpTip)+'" class="rg-step-pill'+(solved?' done':zp.nextSubStep===2?' active':'')+'"><span>'+(solved?'✓ ':'2. ')+esc(BRAND_FLOW_LABELS.step2Short)+'</span><small>'+(solved?'20/20 ✦':'+20 ✦')+'</small></button>'+
      '<button type="button" data-jump-step="3" title="'+esc(BRAND_FLOW_LABELS.stepJumpTip)+'" class="rg-step-pill'+(listDone?' done':zp.nextSubStep===3?' active':'')+'"><span>'+(listDone?'✓ ':'3. ')+esc(BRAND_FLOW_LABELS.step3Short)+'</span><small>'+(listDone?'10/10 ✦':'+10 ✦')+'</small></button>'+
      '<button type="button" data-jump-step="4" title="'+esc(BRAND_FLOW_LABELS.stepJumpTip)+'" class="rg-step-pill'+(zp.nextSubStep===4?' active':'')+'"><span>4. '+esc(BRAND_FLOW_LABELS.step4Short)+'</span><small>📸 / ↗</small></button>'+
    '</div>'+
    '<section id="mission-step-1" class="rg-section-card">'+
      '<h3>'+esc(ui.step1)+' <span class="rg-step-pts-badge'+(readDone?' done':'')+'">'+(readDone?'✓ 10/10 ✦':'+10 ✦')+'</span></h3><div id="audio-slot"></div>'+
      '<p class="reading">'+esc(t.reading)+'</p>'+
      '<p class="rg-water-fact">'+q.icon+' '+esc(pick(q.waterFact,language))+'</p>'+
      '<div class="actions"><button type="button" id="mark-read-btn" class="'+(readDone?'':'primary')+'" '+(readDone?'disabled':'')+'>'+esc(readDone?ui.readDone:ui.markRead+' (+10 ✦)')+'</button></div>'+
    '</section>'+
    '<section id="mission-step-2" class="rg-section-card">'+
      '<h3>'+esc(ui.step2)+' <span class="rg-step-pts-badge'+(solved?' done':'')+'">'+(solved?'✓ 20/20 ✦':'+20 ✦')+'</span></h3>'+
      (q.activity.isSimulation?'<span class="rg-sim-badge">'+esc(ui.simBadge)+'</span>':'')+
      '<p><strong>'+esc(pick(q.activity.prompt,language))+'</strong></p>'+
      '<div id="quiz-options">'+pick(q.activity.options,language).map((opt,idx)=>
        '<button type="button" class="rg-quiz-opt'+(solved&&idx===q.activity.correctIndex?' correct':'')+'" data-qopt="'+idx+'">'+esc(opt)+'</button>'
      ).join('')+'</div>'+
      '<div id="quiz-feedback">'+(solved?'<p class="rg-feedback ok">'+esc(pick(q.activity.success,language))+'</p>':'')+'</div>'+
    '</section>'+
    '<section id="mission-step-3" class="rg-section-card">'+
      '<h3>'+esc(ui.step3)+' — '+esc(c.task)+' <span class="rg-step-pts-badge'+(listDone?' done':'')+'">'+(listDone?'✓ 10/10 ✦':'+10 ✦')+'</span></h3><p>'+esc(t.task)+'</p>'+
      '<div class="rg-checklist">'+pick(q.checklist,language).map((item,idx)=>
        '<label class="check"><input type="checkbox" data-chk="'+idx+'"'+(checked.includes(idx)?' checked':'')+'> <span>'+esc(item)+'</span></label>'
      ).join('')+'</div>'+
      '<p class="meta" id="chk-status">'+esc(listDone?ui.checklistBonus:ui.checklistHint)+'</p>'+
      '<label><span>'+esc(ui.noteLabel)+'</span><textarea id="zone-note" rows="3" maxlength="800" placeholder="'+esc(ui.notePlaceholder)+'">'+esc(noteVal)+'</textarea></label>'+
      '<div class="actions"><button type="button" id="save-note-btn">'+esc(ui.saveNote)+'</button><button type="button" id="zone-capture-btn">📸 '+esc(LIVE_LABELS.captureBtn)+'</button></div>'+
    '</section>'+
    '<section id="mission-step-4" class="rg-section-card">'+
      '<h3>'+esc(ui.step4)+'</h3>'+
      '<p class="meta">'+esc(pick(board.label,language))+': '+esc(pick(board.desc,language))+'</p>'+
      '<div class="actions">'+
        '<button type="button" id="open-zone-padlet" class="primary">'+esc(ui.openBoardEmbed)+'</button>'+
        ((i===4||i===5)?'<a class="rg-ext-link" href="./topo-lab.html?lang='+language+'">'+esc(TOPO_LAB_LABEL)+'</a>':'')+
        '<a class="rg-ext-link" href="'+esc(board.boardUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(ui.openBoardTab)+'</a>'+
        '<button type="button" id="go-topic">'+esc(ui.go3D)+'</button>'+
      '</div>'+
      (related.length?'<p class="meta"><strong>'+esc(ui.relatedWorks)+':</strong></p><div class="actions">'+
        related.map(item=>'<button type="button" data-open-exhibit="'+esc(item.id)+'">▣ '+esc(item.title)+'</button>').join('')+'</div>':'')+
      (q.externalLinks?.length?'<p class="meta"><strong>'+esc(ui.externalRefs)+':</strong></p><div class="actions">'+
        q.externalLinks.map(l=>'<a class="rg-ext-link" href="'+esc(l.url)+'" target="_blank" rel="noopener noreferrer">'+esc(pick(l.label,language))+' ↗</a>').join('')+'</div>':'')+
      '<p class="meta">'+esc(c.note)+'</p>'+
    '</section>'+
    '<div class="rg-nav-footer">'+
      '<button type="button" id="prev-zone">'+esc(ui.prevZone)+'</button>'+
      '<button type="button" id="back-map-btn">🗺 '+esc(ui.backMap)+'</button>'+
      '<button type="button" id="cap-next-zone" class="primary">'+esc(i===6||allDone?LIVE_LABELS.buildJanPoster:LIVE_LABELS.captureAndNext)+'</button>'+
      '<button type="button" id="next-zone">'+esc(ui.nextZone)+'</button>'+
    '</div>';

  show(num+' · '+t.title,c.name+' · '+num+'/07 · '+zp.total+'/40 ✦',body);
  if($('zone-scene-hero'))$('zone-scene-hero').onclick=()=>openMuralModal(sceneKey);
  const slot=$('audio-slot');
  guideReady.then(g=>{if(g&&slot?.isConnected)g.mount(slot,i+1)});

  const jumpToSubStep=stepNum=>{
    const target=$('mission-step-'+stepNum);
    if(!target)return;
    target.scrollIntoView({behavior:'smooth',block:'center'});
    target.classList.remove('rg-step-flash');
    void target.offsetWidth;
    target.classList.add('rg-step-flash');
    setTimeout(()=>target.classList.remove('rg-step-flash'),950);
  };
  $('panel-body').querySelectorAll('[data-jump-step]').forEach(btn=>{
    btn.onclick=()=>jumpToSubStep(Number(btn.dataset.jumpStep));
  });
  if(focusStep>=1&&focusStep<=4){
    requestAnimationFrame(()=>setTimeout(()=>jumpToSubStep(focusStep),60));
  }

  const nextAfter=idx=>{
    for(let off=1;off<=topics.length;off++){
      const cand=(idx+off)%topics.length;
      if(!getZonePoints(state,cand).fullyDone)return cand;
    }
    return (idx+1)%topics.length;
  };
  const syncGlowNext=()=>{
    const nxt=nextAfter(i);
    activeStepIndex=nxt;
    const pNow=computeProgress(state,language);
    viewer?.setActiveZone?.(nxt,pNow.completedSet);
    renderRouteStepper();
    updateProgressUI();
  };
  const startAutoAdvanceToNextZone=completedIdx=>{
    clearAutoAdvanceTimer();
    const advSlot=$('zone-auto-advance-slot');
    if(!advSlot)return;
    const allZonesFull=topics.every((_,k)=>getZonePoints(state,k).fullyDone);
    const nxt=nextAfter(completedIdx);
    const nxtTitle=String(nxt+1).padStart(2,'0')+' · '+(topics[nxt]?.title||'');
    let secs=3;
    let paused=false;
    const renderBar=()=>{
      if(!$('zone-auto-advance-slot'))return;
      const msg=paused
        ?BRAND_FLOW_LABELS.autoAdvPaused
        :(allZonesFull?BRAND_FLOW_LABELS.autoAdvAllSub:BRAND_FLOW_LABELS.autoAdvSub)
          .replace('{next}',nxtTitle)
          .replace('{s}',String(secs));
      $('zone-auto-advance-slot').innerHTML=
        '<div class="rg-auto-advance-bar">'+
          '<div><strong>✨ '+esc(BRAND_FLOW_LABELS.autoAdvTitle.replace('{num}',String(completedIdx+1).padStart(2,'0')))+'</strong><small>'+esc(msg)+'</small></div>'+
          '<div class="rg-auto-advance-actions">'+
            '<button type="button" id="adv-snap-shot" class="snap-shot">'+esc(FINALE_LABELS.zoneShotPrompt)+'</button>'+
            '<button type="button" id="adv-go-now" class="go-now">'+esc(BRAND_FLOW_LABELS.autoAdvGoNow)+'</button>'+
            '<button type="button" id="adv-stay" class="stay-here">'+esc(BRAND_FLOW_LABELS.autoAdvStay)+'</button>'+
          '</div>'+
        '</div>';
      if($('adv-snap-shot'))$('adv-snap-shot').onclick=async()=>{
        clearAutoAdvanceTimer();
        closePanel();
        const v=await load();
        v?.goto?.(completedIdx);
        setTimeout(()=>{
          doCaptureStep(String(completedIdx+1).padStart(2,'0')+' · '+(topics[completedIdx]?.title||'REGEN'),completedIdx);
          if(allZonesFull)openStudio('finale');
        },500);
      };
      $('adv-go-now').onclick=async()=>{
        clearAutoAdvanceTimer();
        closePanel();
        if(allZonesFull)openStudio('finale');
        else await goStep(nxt,false);
      };
      $('adv-stay').onclick=()=>{
        clearAutoAdvanceTimer();
        if($('zone-auto-advance-slot'))$('zone-auto-advance-slot').innerHTML='';
      };
    };
    renderBar();
    const noteEl=$('zone-note');
    if(noteEl){
      noteEl.addEventListener('focus',()=>{
        if(!paused){paused=true;renderBar();}
      });
    }
    if($('panel'))$('panel').scrollTop=0;
    autoAdvanceTimer=setInterval(async()=>{
      if(!$('panel').open){clearAutoAdvanceTimer();return;}
      if(paused)return;
      secs-=1;
      if(secs<=0){
        clearAutoAdvanceTimer();
        closePanel();
        if(allZonesFull)openStudio('finale');
        else await goStep(nxt,false);
      }else{
        renderBar();
      }
    },1000);
  };

  $('mark-read-btn').onclick=()=>{
    if(!state.readZones.includes(i)){
      state.readZones.push(i);
      persistState(false);
      const afterZp=getZonePoints(state,i);
      if(afterZp.zoneDone)syncGlowNext();
      updateProgressUI();
      toast(BRAND_FLOW_LABELS.awardRead);
      openTopic(i,true,afterZp.fullyDone?0:afterZp.nextSubStep);
      if(afterZp.fullyDone)startAutoAdvanceToNextZone(i);
    }
  };
  $('quiz-options').querySelectorAll('[data-qopt]').forEach(btn=>{
    btn.onclick=()=>{
      const chosen=Number(btn.dataset.qopt);
      $('quiz-options').querySelectorAll('[data-qopt]').forEach(b=>b.classList.remove('correct','incorrect','selected'));
      if(chosen===q.activity.correctIndex){
        btn.classList.add('correct');
        const wasSolved=state.solvedZones.includes(i);
        if(!wasSolved){
          state.solvedZones.push(i);
          persistState(false);
          const afterZp=getZonePoints(state,i);
          if(afterZp.zoneDone)syncGlowNext();
          updateProgressUI();
          toast(BRAND_FLOW_LABELS.awardQuiz);
          openTopic(i,true,afterZp.fullyDone?0:afterZp.nextSubStep);
          if(afterZp.fullyDone)startAutoAdvanceToNextZone(i);
          return;
        }
        $('quiz-feedback').innerHTML='<p class="rg-feedback ok">'+esc(pick(q.activity.success,language))+'</p>';
      }else{
        btn.classList.add('incorrect');
        $('quiz-feedback').innerHTML='<p class="rg-feedback warn">'+esc(ui.tryAgain)+' '+esc(pick(q.activity.hint,language))+'</p>';
      }
    };
  });
  $('panel-body').querySelectorAll('[data-chk]').forEach(box=>{
    box.onchange=()=>{
      const idx=Number(box.dataset.chk);
      const cur=new Set(Array.isArray(state.checklists[i])?state.checklists[i]:[]);
      const wasDone=isChecklistDone(state,i);
      if(box.checked)cur.add(idx);else cur.delete(idx);
      state.checklists[i]=Array.from(cur).sort();
      persistState(false);
      updateProgressUI();
      const nowDone=isChecklistDone(state,i);
      if($('chk-status'))$('chk-status').textContent=nowDone?ui.checklistBonus:ui.checklistHint;
      if(!wasDone&&nowDone){
        const afterZp=getZonePoints(state,i);
        toast(BRAND_FLOW_LABELS.awardTeam);
        if(afterZp.fullyDone)syncGlowNext();
        openTopic(i,true,afterZp.fullyDone?0:afterZp.nextSubStep);
        if(afterZp.fullyDone)startAutoAdvanceToNextZone(i);
      }
    };
  });
  $('save-note-btn').onclick=async()=>{
    const txt=$('zone-note').value.trim().slice(0,800);
    state.notes[i]=txt;
    saveState(state);
    if(fbUser){
      try{await saveZoneNoteBackup(fbUser,i,txt);toast(LIVE_LABELS.cloudSaved)}
      catch{toast(ui.noteSaved)}
    }else{
      toast(ui.noteSaved);
    }
  };
  $('zone-capture-btn').onclick=async()=>{
    closePanel();
    const v=await load();
    v?.goto(i);
    setTimeout(()=>doCaptureStep(num+' · '+t.title,i),600);
  };
  $('cap-next-zone').onclick=async()=>{
    closePanel();
    const v=await load();
    v?.goto(i);
    setTimeout(()=>{
      doCaptureStep(num+' · '+t.title,i);
      if(i===6||allDone)openStudio('finale');
      else goStep(nextAfter(i),false);
    },550);
  };
  $('open-zone-padlet').onclick=()=>openPadletHub(q.padletKey);
  $('panel-body').querySelectorAll('[data-open-exhibit]').forEach(b=>b.onclick=()=>gallery.openWork(b.dataset.openExhibit));
  $('go-topic').onclick=async()=>{closePanel();goStep(i,false)};
  $('prev-zone').onclick=()=>openTopic(prevIdx);
  $('next-zone').onclick=()=>openTopic(nextIdx);
  $('back-map-btn').onclick=()=>openMap();
}

// Numbered SVG City Map with Real-Time Monitoring & Converted Carbon/Water Footprint
function openMap(){
  $('routes').classList.remove('open');
  const p=computeProgress(state,language);
  const cls=getActiveClassSettings();
  const snap=buildCommunitySnapshot();
  const fp=snap.liveFootprint;
  const activeCount=Math.max(1,snap.onlineCount||0);
  const mapSvg=buildCityMapSvg({compact:false,snap,p,cls});
  const listHtml=topics.map((t,i)=>{
    const zp=getZonePoints(state,i);
    const done=zp.zoneDone;
    const isFocus=cls.activeZoneIndex===i;
    const liveN=Number(snap.zoneCounts[i])||0;
    const zi=ZONE_IMPACT[i];
    return '<article class="rg-map-item'+(done?' done':'')+'">'+
      '<div class="rg-map-item-head"><span class="rg-map-badge">'+(done?'✓':String(i+1).padStart(2,'0'))+'</span><span>'+esc(t.title)+'</span>'+
      (liveN>0?'<span class="rg-status-on">● '+liveN+'</span>':'')+
      (isFocus?'<span class="rg-focus-badge">★ '+esc(ui.classFocusBadge)+'</span>':'')+
      '</div>'+
      '<small class="meta">✦ '+zp.total+'/40 · 💧 +'+zi.waterL+' L · 🌱 +'+zi.carbonKg.toFixed(2)+' kg CO₂e</small>'+
      '<div class="actions"><button type="button" data-map-go="'+i+'" class="primary">'+esc(ui.mapGo3D)+'</button><button type="button" data-map-task="'+i+'">'+esc(ui.mapOpenTask)+'</button></div></article>';
  }).join('');

  const kpiHtml=
    '<div class="rg-kpi-grid" style="margin:6px 0 12px">'+
      '<div class="rg-kpi-card"><strong>'+activeCount+'</strong><span>'+esc(LIVE_LABELS.kpiOnline)+'</span></div>'+
      '<div class="rg-kpi-card"><strong>'+snap.todayVisits+'</strong><span>'+esc(LIVE_LABELS.kpiToday)+'</span></div>'+
      '<div class="rg-kpi-card" style="background:#e6f5fb;border-color:#98d3ec"><strong>'+fmtNum(fp.waterSavedL)+' L</strong><span>💧 '+esc(LIVE_MAP_LABELS.waterFpTitle)+'</span></div>'+
      '<div class="rg-kpi-card" style="background:#e6f6ec;border-color:#8fd9ad"><strong>'+fmtNum(fp.carbonSavedKg,2)+' kg</strong><span>🌱 '+esc(LIVE_MAP_LABELS.carbonFpTitle)+'</span></div>'+
    '</div>';

  const maxW=Math.max(...ZONE_IMPACT.map(z=>z.waterL));
  const maxC=Math.max(...ZONE_IMPACT.map(z=>z.carbonKg));
  const barsHtml=topics.map((t,i)=>{
    const zi=ZONE_IMPACT[i];
    const done=p.completedSet.has(i);
    return '<div class="rg-map-fp-bar-row">'+
      '<strong style="color:'+(done?'#1b7a50':'#0f332c')+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+(done?'✓ ':'')+String(i+1).padStart(2,'0')+' '+esc(t.title.slice(0,18))+'</strong>'+
      '<div class="rg-dual-bar"><i class="w" style="width:'+Math.round((zi.waterL/maxW)*100)+'%"></i><i class="c" style="width:'+Math.round((zi.carbonKg/maxC)*100)+'%"></i></div>'+
      '<span style="text-align:right;font-variant-numeric:tabular-nums">'+zi.waterL+' L · '+zi.carbonKg.toFixed(2)+' kg</span>'+
    '</div>';
  }).join('');

  showWide(ui.mapTitle+' · '+LIVE_MAP_LABELS.liveBadge,
    '<p class="meta">'+esc(ui.mapSubtitle)+'</p>'+
    kpiHtml+
    '<div class="rg-map-layout">'+
      '<div>'+
        '<div class="rg-map-canvas">'+mapSvg+
          '<p class="meta" style="margin:8px 4px 0">● '+esc(ui.mapLegendDone)+' ('+p.completedZones+'/7) · ● '+esc(ui.mapLegendTodo)+' ('+(7-p.completedZones)+') · <span style="color:#16a34a">● N</span> '+esc(LIVE_LABELS.kpiOnline)+' · <span style="color:#c4451f">●</span> '+esc(ui.mapYou)+'</p>'+
        '</div>'+
        '<div class="rg-map-live-feed"><h4>🟢 '+esc(LIVE_MAP_LABELS.feedTitle)+'</h4><div class="rg-live-feed">'+renderLiveFeedHtml(snap,6)+'</div></div>'+
        '<div class="rg-map-fp-panel">'+
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:12.5px;color:#0f332c">📊 '+esc(LIVE_MAP_LABELS.zoneBreakdownTitle)+'</strong><small class="meta">'+esc(LIVE_MAP_LABELS.youShare)+': '+fmtNum(fp.localWaterL)+' L · '+fmtNum(fp.localCarbonKg,2)+' kg CO₂e</small></div>'+
          '<div class="rg-map-fp-bars">'+barsHtml+'</div>'+
          '<p class="meta" style="margin:0;font-size:10px">ℹ '+esc(LIVE_MAP_LABELS.modelNote)+'</p>'+
        '</div>'+
      '</div>'+
      '<div class="rg-map-list">'+listHtml+'</div>'+
    '</div>'
  );
  $('wide-dialog-body').querySelectorAll('[data-map-pin],[data-map-task]').forEach(el=>el.onclick=()=>{const idx=Number(el.dataset.mapPin??el.dataset.mapTask);closeWide();openTopic(idx)});
  $('wide-dialog-body').querySelectorAll('[data-map-go]').forEach(el=>el.onclick=async()=>{const idx=Number(el.dataset.mapGo);closeWide();await goStep(idx,false)});
}

// Live Updated Padlet Hub (5 verified boards + live Firestore Coordinator-added boards + Refresh)
function openPadletHub(boardKey='dec2026'){
  $('routes').classList.remove('open');
  const allBoards=getAllPadletBoards();
  const active=findPadletBoard(boardKey);
  const tabs=allBoards.map(b=>
    '<button type="button" data-padlet-tab="'+esc(b.key)+'" aria-pressed="'+(b.key===active.key)+'">'+(b.isDynamic?'★ ':'')+esc(pick(b.label,language))+'</button>'
  ).join('')+'<button type="button" id="padlet-to-saved">'+esc(ui.padletTabSaved)+'</button>';

  const cacheBustUrl=active.embedUrl+(active.embedUrl.includes('?')?'&':'?')+'t='+Date.now();
  showWide(ui.padletTitle,
    '<div class="rg-padlet-tabs">'+tabs+'</div>'+
    '<div class="rg-padlet-notice">🛡️ '+esc(ui.padletNotice)+'</div>'+
    '<div class="rg-padlet-frame-wrap">'+
      '<div class="rg-padlet-bar">'+
        '<span>● '+esc(pick(active.label,language))+'</span>'+
        '<span style="display:flex;gap:10px;align-items:center">'+
          '<button type="button" class="rg-padlet-refresh" id="padlet-refresh-btn">'+esc(LIVE_LABELS.padletRefresh)+'</button>'+
          '<a href="'+esc(active.boardUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(ui.openBoardTab)+'</a>'+
        '</span>'+
      '</div>'+
      '<iframe id="regen-padlet-iframe" title="'+esc(pick(active.label,language))+'" src="'+esc(cacheBustUrl)+'" allow="clipboard-write; fullscreen" referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>'+
    '</div>'+
    '<p class="meta" style="margin-top:10px">'+esc(ui.padletFallback)+' <a class="rg-ext-link" href="'+esc(active.boardUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(active.boardUrl)+' ↗</a></p>'
  );

  $('wide-dialog-body').querySelectorAll('[data-padlet-tab]').forEach(b=>b.onclick=()=>openPadletHub(b.dataset.padletTab));
  $('padlet-refresh-btn').onclick=()=>openPadletHub(active.key);
  $('padlet-to-saved').onclick=()=>{closeWide();gallery.open('all')};
}

// Explorer Passport Dialog
function openPassport(){
  const p=computeProgress(state,language);
  const cn=getCountry(state.explorer.country);
  const role=getRole(state.explorer.role);
  const schoolObj=getSchool(state.explorer.school||PARTNER_SCHOOLS[0].name);
  const displayName=getExplorerDisplay(state.explorer);
  show(ui.passportTitle,c.name,
    '<div class="rg-passport-card">'+
      renderAvatarSvg(state.explorer.avatarId,56)+
      '<div><strong>'+cn.flag+' '+esc(displayName)+'</strong><span>'+role.icon+' '+esc(pick(role.label,language))+' · '+esc(p.rank)+'</span><span style="display:block;color:#e4f0e9;font-size:11px;margin-top:2px">🏫 '+esc(schoolObj.name)+'</span><span style="display:block;color:#b8d7ca;font-size:11px">'+(fbUser?esc(LIVE_LABELS.cloudBadge):esc(ui.authModeGuest))+'</span></div>'+
    '</div>'+
    (fbExplorerCode?'<p style="margin:0 0 12px"><span class="meta">'+esc(ui.explorerCodeLabel)+': </span><span class="rg-code-badge">'+esc(fbExplorerCode)+'</span></p>':'')+
    '<div class="progress-grid"><div><strong>'+p.score+'</strong>'+esc(ui.pointsLabel)+'</div><div><strong>'+p.readCount+'/7</strong>'+esc(ui.passportStatsRead)+'</div><div><strong>'+p.solvedCount+'/7</strong>'+esc(ui.passportStatsSolved)+'</div></div>'+
    (!fbUser?'<div class="actions"><button type="button" id="passport-google-btn" class="rg-google-btn">'+GOOGLE_G_SVG+'<span>'+esc(LIVE_LABELS.googleBtn)+'</span></button></div>':'')+
    '<div class="actions">'+
      '<button type="button" id="passport-studio-btn" class="primary">📸 '+esc(LIVE_LABELS.studioBtn)+'</button>'+
      '<button type="button" id="passport-rank-btn">🏆 '+esc(LIVE_LABELS.rankBtn)+'</button>'+
      '<button type="button" id="passport-edit-btn">'+esc(ui.passportEdit)+'</button>'+
      (fbUser?'<button type="button" id="passport-signout-btn">'+esc(ui.returningSwitch)+'</button>':'')+
      '<button type="button" id="passport-reset-btn">'+esc(ui.passportReset)+'</button>'+
    '</div>'
  );
  if($('passport-google-btn'))$('passport-google-btn').onclick=async()=>{closePanel();await handleGoogleLogin()};
  $('passport-studio-btn').onclick=()=>{closePanel();openStudio('score')};
  $('passport-rank-btn').onclick=()=>{closePanel();openCommunityModal('ranking')};
  $('passport-edit-btn').onclick=()=>{closePanel();editingProfile=true;$('welcome').hidden=false;renderEntryAuthPanel()};
  if($('passport-signout-btn'))$('passport-signout-btn').onclick=async()=>{await signOutUser();fbExplorerCode='';hasCloudProfile=false;visitIncrementedForSession=false;closePanel();$('welcome').hidden=false;renderEntryAuthPanel()};
  $('passport-reset-btn').onclick=()=>{
    if(!confirm(ui.passportResetConfirm))return;
    state=resetState();
    persistState(false);
    updateProgressUI();
    renderEntryAuthPanel();
    toast(ui.passportResetDone);
    closePanel();
  };
}

// Live Explorers, Past Visitors & Ranking Dialog
function openCommunityModal(tab='ranking'){
  $('routes').classList.remove('open');
  const snap=buildCommunitySnapshot();
  const medalFor=idx=>idx===0?'🥇':idx===1?'🥈':idx===2?'🥉':String(idx+1);

  const fp=snap.liveFootprint;
  const kpiHtml=
    '<div class="rg-kpi-grid">'+
      '<div class="rg-kpi-card"><strong>'+snap.onlineCount+'</strong><span>'+esc(LIVE_LABELS.kpiOnline)+'</span></div>'+
      '<div class="rg-kpi-card"><strong>'+snap.explorersCount+'</strong><span>'+esc(LIVE_LABELS.kpiExplorers)+'</span></div>'+
      '<div class="rg-kpi-card" style="background:#e6f5fb;border-color:#98d3ec"><strong>'+fmtNum(fp.waterSavedL)+' L</strong><span>💧 '+esc(LIVE_MAP_LABELS.waterFpTitle)+'</span></div>'+
      '<div class="rg-kpi-card" style="background:#e6f6ec;border-color:#8fd9ad"><strong>'+fmtNum(fp.carbonSavedKg,2)+' kg</strong><span>🌱 '+esc(LIVE_MAP_LABELS.carbonFpTitle)+'</span></div>'+
    '</div>'+
    '<p class="meta" style="margin:0 0 8px;font-size:10.5px">ℹ '+esc(LIVE_LABELS.kpiToday)+': <strong>'+snap.todayVisits+'</strong> · '+esc(LIVE_LABELS.kpiTotalVisits)+': <strong>'+snap.totalVisits+'</strong> · '+esc(LIVE_MAP_LABELS.modelNote)+'</p>';

  const tabsHtml=
    '<div class="actions" style="justify-content:space-between;align-items:center;margin:0 0 8px">'+
      '<div class="rg-padlet-tabs" style="margin:0">'+
        '<button type="button" data-comm-tab="online" aria-pressed="'+(tab==='online')+'">'+esc(LIVE_LABELS.tabOnline)+' ('+snap.onlineCount+')</button>'+
        '<button type="button" data-comm-tab="visitors" aria-pressed="'+(tab==='visitors')+'">'+esc(LIVE_LABELS.tabVisitors)+' ('+snap.explorersCount+')</button>'+
        '<button type="button" data-comm-tab="ranking" aria-pressed="'+(tab==='ranking')+'">'+esc(LIVE_LABELS.tabRanking)+'</button>'+
      '</div>'+
      '<button type="button" id="comm-refresh-btn">'+esc(LIVE_LABELS.padletRefresh)+'</button>'+
    '</div>';

  let contentHtml='';
  if(tab==='online'){
    const rows=snap.online.length
      ?snap.online.map(u=>{
        const cn=getCountry(u.country);
        const label=u.firstNameInitial&&u.firstNameInitial.toLowerCase()!==u.username.toLowerCase()
          ?'@'+u.username+' ('+u.firstNameInitial+')'
          :'@'+u.username;
        return '<tr>'+
          '<td>'+renderAvatarSvg(u.avatarId,26)+'</td>'+
          '<td><strong>'+cn.flag+' '+esc(label)+'</strong>'+(u.guest?' <small class="meta">('+esc(LIVE_LABELS.guestTag)+')</small>':'')+'</td>'+
          '<td>'+esc(u.school)+'</td>'+
          '<td>'+esc(zoneTagFor(u.zoneIndex))+'<br><small class="meta">'+u.zonesDone+'/7</small></td>'+
          '<td><strong>'+u.score+' ✦</strong></td>'+
          '<td><span class="rg-status-on">'+esc(LIVE_LABELS.onlineBadge)+'</span></td>'+
        '</tr>';
      }).join('')
      :'<tr><td colspan="6" class="meta">'+esc(LIVE_LABELS.noVisitorsYet)+'</td></tr>';
    contentHtml='<div class="rg-comm-table-wrap"><table class="rg-comm-table"><thead><tr><th></th><th>'+esc(LIVE_LABELS.colExplorer)+'</th><th>'+esc(LIVE_LABELS.colSchool)+'</th><th>'+esc(LIVE_LABELS.colZones)+'</th><th>'+esc(LIVE_LABELS.colScore)+'</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }else if(tab==='visitors'){
    const rows=snap.visitors.length
      ?snap.visitors.map(u=>{
        const cn=getCountry(u.country);
        const label=u.firstNameInitial&&u.firstNameInitial.toLowerCase()!==u.username.toLowerCase()
          ?'@'+u.username+' ('+u.firstNameInitial+')'
          :'@'+u.username;
        return '<tr>'+
          '<td>'+renderAvatarSvg(u.avatarId,26)+'</td>'+
          '<td><strong>'+cn.flag+' '+esc(label)+'</strong>'+(u.online?' <span class="rg-status-on">'+esc(LIVE_LABELS.onlineBadge)+'</span>':'')+'</td>'+
          '<td>'+esc(u.school)+'</td>'+
          '<td>'+u.visits+'</td>'+
          '<td>'+esc(formatVisitDate(u.firstSeen))+'</td>'+
          '<td>'+esc(formatRelativeTime(u.lastSeen))+'</td>'+
          '<td><strong>'+u.score+' ✦</strong></td>'+
        '</tr>';
      }).join('')
      :'<tr><td colspan="7" class="meta">'+esc(LIVE_LABELS.noVisitorsYet)+'</td></tr>';
    contentHtml='<div class="rg-comm-table-wrap"><table class="rg-comm-table"><thead><tr><th></th><th>'+esc(LIVE_LABELS.colExplorer)+'</th><th>'+esc(LIVE_LABELS.colSchool)+'</th><th>'+esc(LIVE_LABELS.colVisits)+'</th><th>'+esc(LIVE_LABELS.colFirstSeen)+'</th><th>'+esc(LIVE_LABELS.colLastSeen)+'</th><th>'+esc(LIVE_LABELS.colScore)+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }else{
    const schoolRows=snap.schoolRank.length
      ?snap.schoolRank.map((s,idx)=>{
        const cn=getCountry(s.country);
        return '<div class="rg-rank-row">'+
          '<span class="rg-rank-medal">'+medalFor(idx)+'</span>'+
          '<div class="rg-rank-meta"><strong>'+cn.flag+' '+esc(s.school)+'</strong><small>'+s.explorers+' '+esc(LIVE_LABELS.kpiExplorers)+' · '+s.zonesDone+' '+esc(ui.zonesDone)+' · 💧 '+fmtNum(s.waterSavedL)+' L · 🌱 '+fmtNum(s.carbonSavedKg,2)+' kg</small></div>'+
          '<span class="rg-rank-score">'+s.totalScore+' ✦</span>'+
        '</div>';
      }).join('')
      :'<p class="meta">'+esc(LIVE_LABELS.noVisitorsYet)+'</p>';

    const expRows=snap.explorersRank.length
      ?snap.explorersRank.slice(0,25).map((u,idx)=>{
        const cn=getCountry(u.country);
        const label=u.firstNameInitial&&u.firstNameInitial.toLowerCase()!==u.username.toLowerCase()
          ?'@'+u.username+' ('+u.firstNameInitial+')'
          :'@'+u.username;
        return '<div class="rg-rank-row">'+
          '<span class="rg-rank-medal">'+medalFor(idx)+'</span>'+
          renderAvatarSvg(u.avatarId,26)+
          '<div class="rg-rank-meta"><strong>'+cn.flag+' '+esc(label)+'</strong><small>'+esc(u.school)+' · '+u.zonesDone+'/7</small></div>'+
          '<span class="rg-rank-score">'+u.score+' ✦</span>'+
        '</div>';
      }).join('')
      :'<p class="meta">'+esc(LIVE_LABELS.noVisitorsYet)+'</p>';

    contentHtml=
      '<div class="rg-rank-grid">'+
        '<section class="rg-rank-col"><h3>'+esc(LIVE_LABELS.rankSchoolsTitle)+'</h3>'+schoolRows+'</section>'+
        '<section class="rg-rank-col"><h3>'+esc(LIVE_LABELS.rankExplorersTitle)+'</h3>'+expRows+'</section>'+
      '</div>';
  }

  showWide(LIVE_LABELS.communityTitle,kpiHtml+tabsHtml+contentHtml);
  $('wide-dialog-body').querySelectorAll('[data-comm-tab]').forEach(btn=>{
    btn.onclick=()=>openCommunityModal(btn.dataset.commTab);
  });
  $('comm-refresh-btn').onclick=async()=>{
    await sendLiveHeartbeat();
    openCommunityModal(tab);
  };
}

// Coordinator-Only Admin Panel (REAL verified Firebase Google account only)
async function openAdmin(){
  if(!fbUser){
    show(LIVE_LABELS.adminTitle,'FIREBASE AUTH',
      '<div class="rg-admin-banner">🛡️ '+esc(LIVE_LABELS.adminLoginNote)+'</div>'+
      '<div class="actions"><button type="button" id="adm-google-btn" class="rg-google-btn">'+GOOGLE_G_SVG+'<span>'+esc(LIVE_LABELS.googleBtn)+'</span></button></div>'
    );
    $('adm-google-btn').onclick=handleGoogleLogin;
    return;
  }
  if(!isCoordinatorUser(fbUser)){
    show(LIVE_LABELS.adminTitle,'ACCESS DENIED',
      '<div class="rg-admin-banner">🛡️ '+esc(LIVE_LABELS.adminDenied)+'</div>'+
      '<p class="meta">'+esc(fbUser.email||'')+'</p>'+
      '<div class="actions"><button type="button" id="adm-switch-btn">'+esc(ui.returningSwitch)+'</button></div>'
    );
    $('adm-switch-btn').onclick=async()=>{await signOutUser();closePanel();handleGoogleLogin()};
    return;
  }

  let explorers=[];
  try{explorers=await listAllExplorers(fbUser)}catch(e){toast(e.message)}
  const cls=getActiveClassSettings();

  const rows=explorers.length
    ?explorers.map(acc=>{
      const cn=getCountry(acc.country);
      const disp=acc.username?'@'+acc.username+' ('+(acc.firstNameInitial||acc.nickname||'—')+')':(acc.nickname||'—');
      return '<tr>'+
        '<td>'+renderAvatarSvg(acc.avatarId,24)+'</td>'+
        '<td><strong>'+cn.flag+' '+esc(disp)+'</strong><br><small class="meta">'+esc(acc.school||'—')+'</small></td>'+
        '<td><span class="rg-code-badge" style="font-size:11px;padding:2px 6px">'+esc(acc.explorerCode)+'</span></td>'+
        '<td>'+((acc.readZones?.length||0))+'/7 · '+((acc.solvedZones?.length||0))+'/7<br><small class="meta">'+esc(LIVE_LABELS.colVisits)+': '+(acc.visits||1)+'</small></td>'+
        '<td><strong>'+(acc.score||0)+' ✦</strong></td>'+
      '</tr>';
    }).join('')
    :'<tr><td colspan="5" class="meta">'+esc(ui.adminNoExplorers)+'</td></tr>';

  const dynamicRows=fbBoards.map(b=>
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #d7e2da">'+
      '<span style="font-size:12.5px"><strong>★ '+esc(b.title)+'</strong> <small class="meta">('+esc(b.monthTag)+')</small></span>'+
      '<span class="actions" style="margin:0"><button type="button" data-adm-del-board="'+esc(b.id)+'" style="padding:4px 9px;font-size:11.5px">×</button></span>'+
    '</div>'
  ).join('');

  showWide(LIVE_LABELS.adminTitle,
    '<div class="rg-admin-banner">☁ '+esc(COORDINATOR_EMAIL)+' · Database: <strong>stemcycle-regen-city-db</strong></div>'+
    '<div class="rg-admin-grid">'+
      '<section class="rg-section-card" style="margin:0"><h3>'+esc(ui.adminExplorersHeading)+' ('+explorers.length+')</h3>'+
        '<div class="rg-admin-table-wrap"><table class="rg-admin-table"><thead><tr><th></th><th>Explorer</th><th>Code</th><th>R/A</th><th>Score</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      '</section>'+
      '<section class="rg-section-card" style="margin:0"><h3>'+esc(ui.adminFocusHeading)+'</h3>'+
        '<form id="admin-focus-form" style="display:grid;gap:9px">'+
          '<select id="admin-focus-zone"><option value="-1">'+esc(ui.adminFocusNone)+'</option>'+
            topics.map((t,i)=>'<option value="'+i+'"'+(cls.activeZoneIndex===i?' selected':'')+'>'+String(i+1).padStart(2,'0')+' · '+esc(t.title)+'</option>').join('')+
          '</select>'+
          '<label><span>'+esc(ui.adminFocusNoteLabel)+'</span><input id="admin-focus-note" maxlength="180" value="'+esc(cls.classNotice)+'"></label>'+
          '<button type="submit" class="primary">'+esc(ui.adminFocusSave)+'</button>'+
        '</form>'+
      '</section>'+
    '</div>'+
    '<section class="rg-section-card"><h3>'+esc(LIVE_LABELS.adminAddBoard)+'</h3>'+
      dynamicRows+
      '<form id="admin-board-form" style="display:grid;gap:8px;margin-top:10px">'+
        '<div class="rg-form-row"><label><span>'+esc(LIVE_LABELS.boardTitleLabel)+'</span><input id="adm-b-title" maxlength="120" required></label><label><span>'+esc(LIVE_LABELS.boardMonthLabel)+'</span><input id="adm-b-month" maxlength="40" placeholder="2027-01" required></label></div>'+
        '<label><span>'+esc(LIVE_LABELS.boardUrlLabel)+'</span><input id="adm-b-url" type="url" maxlength="300" placeholder="https://padlet.com/..." required></label>'+
        '<label><span>'+esc(LIVE_LABELS.boardDescLabel)+'</span><input id="adm-b-desc" maxlength="300"></label>'+
        '<button type="submit" class="primary">'+esc(LIVE_LABELS.boardAddBtn)+'</button>'+
      '</form>'+
    '</section>'+
    '<div class="actions"><button type="button" id="admin-signout-btn">'+esc(ui.adminSignOut)+'</button></div>'
  );

  $('admin-focus-form').onsubmit=async e=>{
    e.preventDefault();
    try{
      await saveClassFocus(fbUser,Number($('admin-focus-zone').value),$('admin-focus-note').value);
      toast(ui.adminFocusSaved);
    }catch(err){toast(err.message)}
  };
  $('admin-board-form').onsubmit=async e=>{
    e.preventDefault();
    try{
      await addPadletBoard(fbUser,{
        title:$('adm-b-title').value,
        monthTag:$('adm-b-month').value,
        boardUrl:$('adm-b-url').value,
        description:$('adm-b-desc').value
      });
      toast(LIVE_LABELS.boardAdded);
      openAdmin();
    }catch(err){
      toast(err.message==='invalid_padlet_url'?LIVE_LABELS.boardBadUrl:err.message);
    }
  };
  $('wide-dialog-body').querySelectorAll('[data-adm-del-board]').forEach(btn=>{
    btn.onclick=async()=>{
      try{await deletePadletBoard(fbUser,btn.dataset.admDelBoard);toast(LIVE_LABELS.boardDeleted);openAdmin()}
      catch(err){toast(err.message)}
    };
  });
  $('admin-signout-btn').onclick=async()=>{await signOutUser();closeWide()};
}

// Header & sidebar bindings
$('online-pill').onclick=()=>openCommunityModal('online');
$('ranking-button').onclick=()=>openCommunityModal('ranking');
$('sidebar-community-button').onclick=()=>openCommunityModal('visitors');
$('passport-button').onclick=openPassport;
$('admin-button').onclick=openAdmin;
$('studio-button').onclick=()=>openStudio('finale');
$('sidebar-studio-button').onclick=()=>openStudio('finale');
if($('collab-build-btn'))$('collab-build-btn').onclick=()=>openCollabStudio('plots');
if($('sidebar-collab-button'))$('sidebar-collab-button').onclick=()=>openCollabStudio('plots');
if($('collab-chat-btn'))$('collab-chat-btn').onclick=()=>toggleChatDock();
if($('sidebar-chat-button'))$('sidebar-chat-button').onclick=()=>{$('routes')?.classList.remove('open');toggleChatDock();};
$('capture-btn').onclick=()=>doCaptureStep();
$('map-button').onclick=openMap;
$('padlet-hub-button').onclick=()=>openPadletHub('dec2026');
$('narration-button').onclick=async()=>{const g=await guideReady;if(!g)return;show(guideWords[0],c.name,'<div id="audio-slot"></div>');g.mount($('audio-slot'),0,{choose:true})};
$('xr-help-button').onclick=()=>show(guideWords[1],'WEBXR','<p class="xr-help">'+esc(guideWords[2])+'</p><p class="meta">'+esc(ui.vrNoteShort)+'</p>');
$('routes-toggle').onclick=()=>$('routes').classList.toggle('open');
$('help-button').onclick=()=>show(c.name,'STEMCYCLE G2B REGEN','<p>'+esc(c.intro)+'</p><p>'+esc(ui.controlsHint)+'</p><p>'+esc(ui.vrNoteShort)+'</p><p class="meta">'+esc(c.note)+'</p>');
$('digital-gallery-button').onclick=()=>gallery.open('all');

// Subscribe to live Firebase Auth & Firestore state
let hadSignedInUser=false;
subscribeFirebaseState({
  onAuth:({user,profile})=>{
    const wasSignedIn=hadSignedInUser;
    hadSignedInUser=Boolean(user);
    fbUser=user;
    if(!user){
      hasCloudProfile=false;
      if(wasSignedIn){
        fbExplorerCode='';
        visitIncrementedForSession=false;
        state.notes={};
        saveState(state);
      }
    }else if(user&&profile){
      hasCloudProfile=true;
      editingProfile=false;
      fbExplorerCode=profile.explorerCode||generateExplorerCode(profile.country||'TR');
      const schoolObj=getSchool(profile.school||state.explorer.school||PARTNER_SCHOOLS[0].name);
      const uname=profile.username||state.explorer.username||suggestEcoUsername();
      const fni=profile.firstNameInitial||profile.nickname||uname;
      state={
        explorer:{
          nickname:fni,
          firstNameInitial:fni,
          username:uname,
          school:schoolObj.name,
          country:profile.country||schoolObj.country||'TR',
          avatarId:profile.avatarId||'drop',
          role:profile.role||'detective',
          guest:false,
          entered:true
        },
        readZones:Array.isArray(profile.readZones)?[...profile.readZones]:[],
        solvedZones:Array.isArray(profile.solvedZones)?[...profile.solvedZones]:[],
        visitedZones:Array.isArray(profile.visitedZones)?[...profile.visitedZones]:[],
        checklists:checklistArrayToMap(profile.checklistItems||[]),
        notes:{}
      };
      draftForm={
        country:state.explorer.country,
        school:state.explorer.school,
        role:state.explorer.role,
        firstNameInitial:state.explorer.firstNameInitial,
        username:state.explorer.username,
        nickname:state.explorer.nickname,
        avatarId:state.explorer.avatarId
      };
      saveState(state);
      if(!visitIncrementedForSession){
        visitIncrementedForSession=true;
        scheduleCloudBackup(true,true);
      }
      sendLiveHeartbeat();
    }else if(user&&!profile){
      hasCloudProfile=false;
      fbExplorerCode='';
      const hasSubmittedPassport=Boolean(
        state.explorer.entered&&
        !state.explorer.guest&&
        state.explorer.firstNameInitial&&
        state.explorer.username&&
        state.explorer.school
      );
      if(hasSubmittedPassport){
        const schoolObj=getSchool(state.explorer.school);
        state.explorer.country=schoolObj.country||'TR';
        visitIncrementedForSession=true;
        scheduleCloudBackup(false,false);
        sendLiveHeartbeat();
      }else{
        editingProfile=true;
        if(!draftForm.username)draftForm.username=suggestEcoUsername();
      }
    }
    updateProgressUI();
    if(user||wasSignedIn||!$('passport-form'))renderEntryAuthPanel();
  },
  onNotes:(notesMap)=>{
    if(fbUser){
      state.notes={...notesMap};
      saveState(state);
    }
  },
  onSettings:(settings)=>{
    fbClassSettings=settings;
    updateProgressUI();
  },
  onBoards:(boards)=>{
    fbBoards=boards||[];
  },
  onDirectory:(list)=>{
    fbDirectory=Array.isArray(list)?list:[];
    updateOnlinePills();
  },
  onError:(e)=>{
    console.warn('Firebase listener notice:',e?.message||e);
  }
}).catch(e=>console.warn('Firebase init deferred:',e?.message||e));

// Initial & periodic live presence sync (real-time 12s polling while visible)
let lastPoseRedrawAt=0;
fetchLiveStats();
sendLiveHeartbeat();
connectCollabStream();
setInterval(()=>{
  if(document.visibilityState==='visible'){
    sendLiveHeartbeat();
    if(viewer)sendCollabPose(true);
  }
},12000);
setInterval(()=>{
  if(document.visibilityState==='visible'&&fbUser)touchExplorerPresence(fbUser);
},60000);

renderEntryAuthPanel();
renderEntryWorldMap();
updateProgressUI();

// Lazy-load 3D REGEN engine
async function load(){
  if(viewer)return viewer;
  if(loading)return loading;
  loading=(async()=>{
    try{
      const tv=$('entry-tutorial-video');
      if(tv){tv.pause();tv.muted=true;}
      const eb=$('enter');if(eb)eb.disabled=true;
      const splash=$('loading-splash');
      const splashStatus=$('loading-splash-status');
      if(splash)splash.hidden=false;
      if(splashStatus)splashStatus.textContent=MINIMAP_LABELS.loading;
      const {createRegenWorld}=await import('./regen-world-engine.js?v=13.3-backpark-drag');
      const p=computeProgress(state,language);
      viewer=await createRegenWorld($('world'),{
        status:text=>{
          $('load-status').textContent=text;
          if(splashStatus)splashStatus.textContent=text;
        },
        toast,
        onMovePlacedObject:movePlacedObjectAction,
        mode:mode=>{
          currentWorldMode=mode;
          ['walk','tour','overview','plan'].forEach(m=>{
            const b=$(m+'-mode');
            if(b)b.classList.toggle('active',mode===m);
          });
          $('crosshair').hidden=mode!=='walk';
          if(mode==='walk')$('location').textContent=c.name;
          updateOverviewBrandBadge(mode);
          renderWorldLiveMinimap(true);
        },
        activate:a=>{
          if(a.kind==='digital-padlet')openPadletHub('dec2026');
          else if(a.kind==='digital-work')gallery.openWork(a.id);
          else if(a.kind==='topic')openTopic(a.index);
          else if(a.kind==='mural')openMuralModal(a.id);
          else if(a.kind==='plot')openCollabStudio('plots',a.plotId);
          else if(a.kind==='peer')toast(COLLAB_LABELS.peerClicked+': '+getCountry(a.peer?.country).flag+' @'+(a.peer?.username||'Peer')+' · '+((a.peer?.score||0)+(a.peer?.bonusScore||0))+' ✦');
          else if(a.kind==='placed')toast(COLLAB_LABELS.placedClicked+' @'+(a.object?.username||'Guest')+(a.object?.suggestion?' — “'+a.object.suggestion+'”':''));
        },
        near:a=>{
          const btn=$('interact');
          btn.hidden=!a;
          if(a?.kind==='topic')btn.textContent='E · '+String(a.index+1).padStart(2,'0')+' '+topics[a.index].title;
          else if(a?.kind==='digital-padlet')btn.textContent='E · '+ui.padletBtn;
          else if(a?.kind==='digital-work')btn.textContent='E · '+ui.exhibitionBtn;
          else if(a?.kind==='mural')btn.textContent='E · '+(pick(ETWINNING_SCENES[a.id]?.title,language)||'eTwinning');
        },
        location:text=>$('location').textContent=text,
        pose:pose=>{
          playerPose=pose;
          updateWayfinder();
          sendCollabPose(false);
          const now=performance.now();
          if(now-lastMinimapRedrawAt>160){
            lastMinimapRedrawAt=now;
            renderWorldLiveMinimap();
          }
          if(now-lastPoseRedrawAt>900){
            lastPoseRedrawAt=now;
            renderWorldLiveTelemetry(false);
          }
        },
        xr:active=>{
          $('exit-xr').hidden=!active;
          $('joystick').hidden=Boolean(active);
          $('route-stepper').hidden=Boolean(active);
          const wt=$('world-live-telemetry');if(wt)wt.hidden=Boolean(active);
          const mm=$('world-live-minimap');if(mm)mm.hidden=Boolean(active);
          const tk=$('regen-live-ticker');if(tk)tk.hidden=Boolean(active);
          const fc=$('regen-flash-card-root');if(fc)fc.hidden=Boolean(active);
          if(active){
            const ov=$('overview-brand-badge');if(ov)ov.hidden=true;
            toggleChatDock(false);
          }
        }
      },{
        modelURL:'./assets/regen-world.glb',
        metadataURL:'./assets/regen-metadata.json',
        title:c.name,
        topics,
        completedZones:Array.from(p.completedSet),
        doneLabel:ui.mapLegendDone,
        tapHint:ui.mapOpenTask,
        digitalGallery:await gallery.ready
      });
      if(splash)splash.hidden=true;
      document.body.classList.add('in-3d');
      $('routes')?.classList.remove('open');
      $('welcome').hidden=true;
      $('world-poster').hidden=true;
      window.scrollTo(0,0);
      const appUi=$('app-ui');if(appUi)appUi.scrollTop=0;
      $('controls').hidden=false;
      $('location').hidden=false;
      $('wayfinder').hidden=false;
      $('route-stepper').hidden=false;
      $('crosshair').hidden=false;
      $('joystick').hidden=false;
      const mm=$('world-live-minimap');
      if(mm){
        worldMinimapCollapsed=false;
        mm.hidden=false;
        renderWorldLiveMinimap(true);
      }
      guideCardOpen=window.innerWidth>920;
      renderLiveTicker();
      renderGuidedFlashCard();
      const wt=$('world-live-telemetry');
      if(wt){
        worldTelemetryCollapsed=window.innerWidth<=920;
        wt.hidden=false;
        renderWorldLiveTelemetry(false);
      }
      $('vr-button').disabled=!viewer.support.vr;
      $('ar-button').disabled=!viewer.support.ar;
      viewer.setActiveZone?.(activeStepIndex,p.completedSet);
      try{syncCollabToViewer();}catch(err){console.warn('collab sync:',err);}
      sendCollabPose(true);
      connectCollabStream();
      renderRouteStepper();
      updateWayfinder();
      updateOverviewBrandBadge(currentWorldMode);
      sendLiveHeartbeat();
      tryAutoPlayAmbient();
      toast(ui.controlsHint);
      return viewer;
    }catch(e){
      const eb=$('enter');if(eb)eb.disabled=false;
      $('load-status').textContent='3D unavailable';
      toast(L('3B görünüm kullanılamıyor; içerik menüsü açık.'));
      console.warn(e.message);
      return null;
    }finally{
      const splash=$('loading-splash');if(splash)splash.hidden=true;
      loading=null;
    }
  })();
  return loading;
}

$('interact').onclick=()=>viewer?.interact();
for(const mode of ['walk','tour','overview','plan']){
  const mb=$(mode+'-mode');
  if(mb)mb.onclick=()=>viewer?.setMode(mode);
}
if($('zoom-in-btn'))$('zoom-in-btn').onclick=()=>viewer?.zoomBy?.(1);
if($('zoom-out-btn'))$('zoom-out-btn').onclick=()=>viewer?.zoomBy?.(-1);
if($('ov-return-walk'))$('ov-return-walk').onclick=()=>viewer?.setMode('walk');
document.querySelectorAll('[data-move]').forEach(b=>{
  b.onpointerdown=e=>{
    e.preventDefault();
    try{b.setPointerCapture(e.pointerId)}catch{}
    viewer?.nudgeMove?.(b.dataset.move);
    viewer?.setMove(b.dataset.move,true);
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>viewer?.setMove(b.dataset.move,false));
});
$('vr-button').onclick=()=>viewer?.startXR('immersive-vr');
$('ar-button').onclick=()=>viewer?.startXR('immersive-ar');
$('exit-xr').onclick=()=>viewer?.endXR();
$('fullscreen-button').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast(L('Bu tarayıcı tam ekranı desteklemiyor.'))}
};

// Auto-playing nature, flowing water & soft ambient music bed (muted-video safe + always-visible toggle)
let ambientUserMuted=(()=>{
  try{return localStorage.getItem('regen-ambient-muted')==='1';}catch{return false;}
})();
function syncMusicBtn(playing){
  const label=playing?BRAND_FLOW_LABELS.musicOn:BRAND_FLOW_LABELS.musicOff;
  for(const id of ['music-button','header-music-button']){
    const btn=$(id);
    if(!btn)continue;
    btn.textContent=label;
    btn.setAttribute('aria-pressed',playing?'true':'false');
    btn.title=BRAND_FLOW_LABELS.musicHint;
    btn.classList.toggle('playing',Boolean(playing));
    btn.classList.toggle('muted',!playing);
  }
}
function tryAutoPlayAmbient(){
  if(ambientUserMuted)return;
  const a=$('ambient');
  if(!a)return;
  const tv=$('entry-tutorial-video');
  const mv=$('modal-tutorial-video');
  // Do NOT block background music when the intro video is auto-playing muted!
  if((tv&&!tv.paused&&!tv.muted)||(mv&&!mv.paused&&!mv.muted))return;
  a.volume=0.28;
  const p=a.play();
  if(p&&typeof p.then==='function'){
    p.then(()=>syncMusicBtn(true)).catch(()=>syncMusicBtn(false));
  }else{
    syncMusicBtn(!a.paused);
  }
}
async function toggleAmbientMusic(){
  try{
    const a=$('ambient');
    if(!a)return;
    if(a.paused){
      ambientUserMuted=false;
      try{localStorage.setItem('regen-ambient-muted','0');}catch{}
      guide?.stop();
      // Mute entry video if it was playing unmuted so two audio tracks do not clash
      const tv=$('entry-tutorial-video');
      if(tv&&!tv.muted){
        tv.muted=true;
        const mb=$('tut-mute-btn');
        if(mb)mb.textContent=PROJECT_GUIDE_LABELS.soundOn;
      }
      a.volume=0.28;
      await a.play();
      syncMusicBtn(true);
    }else{
      ambientUserMuted=true;
      try{localStorage.setItem('regen-ambient-muted','1');}catch{}
      a.pause();
      syncMusicBtn(false);
    }
  }catch{
    syncMusicBtn(false);
    toast(L('Müzik bu tarayıcıda başlatılamadı.'));
  }
}
const ambEl=$('ambient');
if(ambEl){
  ambEl.addEventListener('playing',()=>syncMusicBtn(true));
  ambEl.addEventListener('pause',()=>syncMusicBtn(false));
}
syncMusicBtn(Boolean(ambEl&&!ambEl.paused));
tryAutoPlayAmbient();
const unlockAmbientOnce=()=>{
  if(ambientUserMuted)return;
  const a=$('ambient');
  if(a&&a.paused)tryAutoPlayAmbient(true);
};
for(const ev of ['pointerdown','click','keydown']){
  window.addEventListener(ev,unlockAmbientOnce,{passive:true});
}
if($('music-button'))$('music-button').onclick=toggleAmbientMusic;
if($('header-music-button'))$('header-music-button').onclick=toggleAmbientMusic;
