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
  buildScoreCard
} from './regen-poster-card.mjs';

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
    const zones=Array.isArray(d.solvedZones)?new Set([...(d.readZones||[]),...d.solvedZones]).size:(d.readZones?.length||0);
    byKey.set(key,{
      key,
      source:'firebase',
      username,
      firstNameInitial:String(d.firstNameInitial||d.nickname||username).trim(),
      avatarId:d.avatarId||'drop',
      country:d.country||getSchool(school).country||'INT',
      school,
      score:Number(d.score)||0,
      zonesDone:Math.min(7,zones),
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
    if(fbNameSet.has(sig)){
      for(const item of byKey.values()){
        if(item.username.toLowerCase()+'|'+item.school===sig){
          item.lastSeen=Math.max(item.lastSeen||0,v.lastSeen||0);
          if(v.lastSeen&&now-v.lastSeen<=ONLINE_WINDOW)item.online=true;
          item.visits=Math.max(item.visits||1,v.visits||1);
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
    onlineMap.set(sig,{
      username,
      firstNameInitial:String(o.firstNameInitial||username).trim(),
      avatarId:o.avatarId||'drop',
      country:o.country||'INT',
      school,
      score:Number(o.score)||0,
      zonesDone:Math.min(7,Number(o.zonesDone)||0),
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

  const schoolMap=new Map();
  for(const item of visitors){
    const s=item.school||PARTNER_SCHOOLS[7].name;
    const cur=schoolMap.get(s)||{school:s,country:item.country||getSchool(s).country||'INT',totalScore:0,explorers:0,zonesDone:0,visits:0};
    cur.totalScore+=item.score||0;
    cur.explorers+=1;
    cur.zonesDone+=item.zonesDone||0;
    cur.visits+=item.visits||1;
    schoolMap.set(s,cur);
  }
  const schoolRank=Array.from(schoolMap.values()).sort((a,b)=>b.totalScore-a.totalScore||b.explorers-a.explorers);
  const sumVisits=visitors.reduce((acc,v)=>acc+(v.visits||1),0);
  const totalVisits=Math.max(Number(serverStats?.totalVisits)||0,sumVisits);
  const todayStart=new Date();todayStart.setHours(0,0,0,0);
  const fbToday=visitors.filter(v=>(v.lastSeen||0)>=todayStart.getTime()).length;
  const todayVisits=Math.max(Number(serverStats?.todayVisits)||0,fbToday);

  return {
    online,
    onlineCount:online.length,
    visitors,
    explorersRank,
    schoolRank,
    totalVisits,
    todayVisits,
    explorersCount:visitors.length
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
const topics=c.topics.map(t=>({title:t[0],reading:t[1],task:t[2]}));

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

function mountEntryTutorial(){
  const box=$('entry-tutorial-box');
  if(!box)return;
  const tutSubText={
    en:'English narration · Subtitles: English (switch language flags to change)',
    tr:'İngilizce anlatım · Altyazı: Türkçe (seçili dile göre değişir)',
    ro:'Narațiune în engleză · Subtitrare: Română (în funcție de limba aleasă)',
    uk:'Озвучення англійською · Субтитри: Українська (залежить від вибраної мови)'
  }[language]||'English narration · Localized subtitles';
  box.innerHTML=
    '<div class="rg-tut-head">'+
      '<div><strong>🎬 '+esc(LIVE_LABELS.tutTitle)+'</strong><small>'+esc(tutSubText)+'</small></div>'+
      '<button type="button" id="tut-expand-btn">⛶ '+esc(LIVE_LABELS.tutExpand)+'</button>'+
    '</div>'+
    '<video id="entry-tutorial-video" controls playsinline preload="metadata" crossorigin="anonymous" poster="./assets/regen-tutorial-poster.jpg">'+
      '<source src="./assets/regen-tutorial.mp4?v=8.0" type="video/mp4">'+
      buildVideoTracksHtml()+
    '</video>';
  const vid=$('entry-tutorial-video');
  activateSelectedSubtitleTrack(vid);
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

// Localize always-visible 4-way+Turn console pad labels
function localizeConsolePad(){
  const labels={
    turnLeft:['↺','Q · '+LIVE_LABELS.cmdTurnL],
    forward:['↑','W · '+LIVE_LABELS.cmdFwd],
    turnRight:['↻','R · '+LIVE_LABELS.cmdTurnR],
    left:['←','A · '+LIVE_LABELS.cmdLeft],
    back:['↓','S · '+LIVE_LABELS.cmdBack],
    right:['→','D · '+LIVE_LABELS.cmdRight]
  };
  document.querySelectorAll('#joystick [data-move]').forEach(btn=>{
    const pair=labels[btn.dataset.move];
    if(pair){
      btn.innerHTML='<b>'+pair[0]+'</b><small>'+esc(pair[1])+'</small>';
      btn.setAttribute('aria-label',pair[1]);
    }
  });
  if($('console-hint'))$('console-hint').textContent=LIVE_LABELS.cmdMouseHint;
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
const TOPO_LAB_LABEL={en:'🏔 Contour & Rain Lab ↗',tr:'🏔 İzohips & Yağmur Labı ↗',ro:'🏔 Lab Izohipse & Ploaie ↗',uk:'🏔 Лаб. ізогіпс і дощу ↗'}[language]||'🏔 Contour & Rain Lab ↗';
if($('sidebar-topo-link')){$('sidebar-topo-link').textContent=TOPO_LAB_LABEL;$('sidebar-topo-link').href='./topo-lab.html?lang='+language;}
$('capture-btn').textContent='📸 '+LIVE_LABELS.captureBtn;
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

function renderEntryAuthPanel(){
  const host=$('entry-auth-panel');
  if(!host)return;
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
          '<button type="button" id="enter" class="primary">'+esc(ui.returningContinue)+'</button>'+
          '<button type="button" id="start-tour">'+esc(ui.tourBtn)+'</button>'+
          '<button type="button" id="returning-edit-btn">'+esc(ui.returningEdit)+'</button>'+
          '<button type="button" id="welcome-gallery">'+esc(ui.galleryBtn)+'</button>'+
        '</div>'+
        '<div class="rg-entry-admin-row">'+
          '<button type="button" class="rg-entry-admin-link" id="returning-switch-btn">'+esc(ui.returningSwitch)+'</button>'+
          '<button type="button" class="rg-entry-admin-link" id="entry-admin-link">⚙ '+esc(ui.adminBtn)+'</button>'+
        '</div>'+
      '</div>';

    $('enter').onclick=async()=>{sendLiveHeartbeat();(await load())?.setMode('walk')};
    $('start-tour').onclick=async()=>{sendLiveHeartbeat();const v=await load();v?.setMode('tour');if(v)toast(ui.welcomeTourToast)};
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
    onlineBadgeHtml+
    '<h2>'+esc(ui.passportHeading)+'</h2>'+
    (!fbUser?
      '<button type="button" id="google-signin-btn" class="rg-google-btn">'+GOOGLE_G_SVG+'<span>'+esc(LIVE_LABELS.googleBtn)+'</span></button>'+
      (fbAuthError?'<div class="rg-auth-err" role="alert">'+esc(fbAuthError)+' <a href="'+esc(getStandaloneUrl())+'" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:800">'+esc(LIVE_LABELS.openBrowser)+'</a></div>':'')
      :'<span class="rg-cloud-pill">'+esc(LIVE_LABELS.cloudBadge)+'</span>'
    )+
    '<form id="passport-form" style="display:grid;gap:9px" novalidate>'+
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
      '<label><span>'+esc(LIVE_LABELS.firstNameLabel)+'</span><input id="entry-first-initial" maxlength="30" autocomplete="off" placeholder="'+esc(LIVE_LABELS.firstNamePh)+'" value="'+esc(draftForm.firstNameInitial)+'"></label>'+
      '<label><span>'+esc(LIVE_LABELS.usernameLabel)+'</span><div class="rg-input-row-inline"><input id="entry-username" maxlength="24" autocomplete="off" placeholder="'+esc(LIVE_LABELS.usernamePh)+'" value="'+esc(draftForm.username)+'"><button type="button" id="suggest-username-btn" class="rg-dice-btn" title="'+esc(LIVE_LABELS.randomUserTip)+'" aria-label="'+esc(LIVE_LABELS.randomUserTip)+'">🎲</button></div></label>'+
      '<div><label><span>'+esc(ui.avatarLabel)+'</span></label><div id="entry-avatars" class="rg-avatar-grid" role="radiogroup">'+avatarGrid+'</div></div>'+
      '<div class="rg-entry-actions">'+
        '<button id="enter" class="primary" type="submit">'+esc(editingProfile&&hasCloudProfile?ui.returningContinue:ui.enterBtn)+'</button>'+
        '<button id="start-tour" type="button">'+esc(ui.tourBtn)+'</button>'+
        '<button id="guest-enter" type="button">'+esc(ui.guestBtn)+'</button>'+
        '<button id="welcome-gallery" type="button">'+esc(ui.galleryBtn)+'</button>'+
      '</div>'+
    '</form>'+
    '<p class="rg-privacy">🛡️ '+esc(LIVE_LABELS.guestBackupHint)+'</p>'+
    '<div class="rg-entry-admin-row">'+
      (editingProfile&&hasCloudProfile?'<button type="button" class="rg-entry-admin-link" id="cancel-edit-btn">← '+esc(ui.returningTitle)+'</button>':'<span class="meta" style="font-size:10px">stemcycle-regen-city-db</span>')+
      '<button type="button" class="rg-entry-admin-link" id="entry-admin-link">⚙ '+esc(ui.adminBtn)+'</button>'+
    '</div>';

  $('entry-school').onchange=()=>{
    const chosen=getSchool($('entry-school').value);
    draftForm.school=chosen.name;
    draftForm.country=chosen.country;
    if($('entry-country'))$('entry-country').value=chosen.country;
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
  $('guest-enter').onclick=async()=>{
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
  };
  $('passport-form').onsubmit=async e=>{
    e.preventDefault();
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
    '<div class="rg-progress-rank">'+esc(p.rank)+' · '+p.percent+'%'+(fbUser?' · ☁':'')+'</div>';

  const noteBar=$('class-note-bar');
  if(noteBar){
    if(cls.classNotice){noteBar.hidden=false;noteBar.textContent='★ '+cls.classNotice}
    else{noteBar.hidden=true}
  }

  $('topic-list').innerHTML=topics.map((t,i)=>{
    const done=p.completedSet.has(i);
    const isFocus=cls.activeZoneIndex===i;
    return '<button type="button" data-topic="'+i+'" class="'+(done?'done':'')+'">'+
      '<span class="num">'+String(i+1).padStart(2,'0')+'</span>'+
      '<span class="rg-topic-title">'+esc(t.title)+'</span>'+
      (isFocus?'<span class="rg-focus-badge">★ '+esc(ui.classFocusBadge)+'</span>':'')+
      (done?'<span class="rg-tick" aria-label="Done">✓</span>':'')+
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
}

async function goStep(idx,openMission=false){
  const clamped=((idx%topics.length)+topics.length)%topics.length;
  activeStepIndex=clamped;
  const p=computeProgress(state,language);
  const v=await load();
  v?.goto?.(clamped);
  v?.setActiveZone?.(clamped,p.completedSet);
  renderRouteStepper();
  if(openMission)openTopic(clamped);
}

function renderRouteStepper(){
  const nav=$('route-stepper');
  if(!nav||nav.hidden)return;
  const p=computeProgress(state,language);
  const t=topics[activeStepIndex]||topics[0];
  const dots=topics.map((_,k)=>
    '<button type="button" class="rg-step-dot'+(k===activeStepIndex?' on':p.completedSet.has(k)?' done':'')+'" data-step-dot="'+k+'" aria-label="'+esc(LIVE_LABELS.stepLabel+' '+(k+1))+'"></button>'
  ).join('');
  nav.innerHTML=
    '<button type="button" id="rs-prev">'+esc(LIVE_LABELS.stepPrev)+'</button>'+
    '<div class="rg-step-center">'+
      '<div class="rg-step-text"><small>'+esc(LIVE_LABELS.stepLabel)+' '+String(activeStepIndex+1).padStart(2,'0')+'/07</small><strong>'+esc(t.title)+'</strong></div>'+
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

function doCaptureStep(customLabel=''){
  if(!viewer){
    toast(LIVE_LABELS.captureNeed3D);
    return;
  }
  const idx=activeStepIndex??(playerPose.nearestIndex??0);
  const label=customLabel||(String(idx+1).padStart(2,'0')+' · '+(topics[idx]?.title||'REGEN'));
  const res=captureStepFromViewer(viewer,label);
  if(!res.ok){
    toast(LIVE_LABELS.captureNeed3D);
    return;
  }
  toast(LIVE_LABELS.capturedToast+' ('+res.shots.length+'/9)');
  updateProgressUI();
  if(fbUser)scheduleCloudBackup(true);
}

// Progress Poster & Score Card Studio
function openStudio(defaultTab=studioTab){
  studioTab=defaultTab;
  const shots=loadCapturedShots();
  const p=computeProgress(state,language);
  const janBoard=findPadletBoard('dec2026');
  const janBanner=
    '<div class="rg-jan-banner">'+
      '<div><strong>🎯 '+esc(LIVE_LABELS.janMissionTag)+':</strong> '+esc(LIVE_LABELS.janStudioBanner)+'</div>'+
      '<button type="button" id="st-share-padlet" class="primary">'+esc(LIVE_LABELS.janSharePadlet)+'</button>'+
    '</div>';
  const shotsHtml=shots.length
    ?'<div class="rg-shots-grid">'+shots.map((s,i)=>'<figure class="rg-shot-card"><img src="'+s.url+'" alt=""><figcaption>'+(i+1)+'. '+esc(s.label)+'</figcaption></figure>').join('')+'</div>'
    :'<p class="empty">'+esc(LIVE_LABELS.noShots)+'</p>';

  const posterView=
    '<div class="actions">'+
      '<button type="button" id="st-capture" class="primary">📸 '+esc(LIVE_LABELS.captureBtn)+'</button>'+
      '<button type="button" id="st-build-poster"'+(shots.length?'':' disabled')+'>🖼️ '+esc(LIVE_LABELS.makePoster)+'</button>'+
      (posterPreviewUrl?'<a class="rg-ext-link" href="'+posterPreviewUrl+'" download="stemcycle-regen-poster-'+new Date().toISOString().slice(0,7)+'.jpg">'+esc(LIVE_LABELS.downloadPoster)+'</a>':'')+
      '<button type="button" id="st-clear">'+esc(LIVE_LABELS.clearShots)+'</button>'+
    '</div>'+
    '<p class="meta">'+shots.length+'/9 '+esc(LIVE_LABELS.shotsLabel)+'</p>'+
    (posterPreviewUrl?'<img class="rg-studio-preview" src="'+posterPreviewUrl+'" alt="Progress poster preview">':'')+
    shotsHtml;

  const scoreView=
    '<div class="actions">'+
      '<button type="button" id="st-build-score" class="primary">🏅 '+esc(LIVE_LABELS.makeScore)+'</button>'+
      (scorePreviewUrl?'<a class="rg-ext-link" href="'+scorePreviewUrl+'" download="stemcycle-regen-score-card.png">'+esc(LIVE_LABELS.downloadScore)+'</a>':'')+
      '<a class="rg-ext-link" href="'+esc(janBoard.boardUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(LIVE_LABELS.janSharePadlet)+'</a>'+
    '</div>'+
    '<p class="meta">'+esc(p.rank)+' · '+p.completedZones+'/7 '+esc(ui.zonesDone)+' · '+p.score+'/280 ✦</p>'+
    (scorePreviewUrl?'<img class="rg-studio-preview" src="'+scorePreviewUrl+'" alt="Score card preview">':'');

  showWide(LIVE_LABELS.studioTitle,
    janBanner+
    '<div class="rg-padlet-tabs">'+
      '<button type="button" data-st-tab="poster" aria-pressed="'+(studioTab==='poster')+'">'+esc(LIVE_LABELS.tabPoster)+'</button>'+
      '<button type="button" data-st-tab="score" aria-pressed="'+(studioTab==='score')+'">'+esc(LIVE_LABELS.tabScore)+'</button>'+
    '</div>'+
    (studioTab==='poster'?posterView:scoreView)
  );

  if($('st-share-padlet'))$('st-share-padlet').onclick=()=>openPadletHub(janBoard.key);
  $('wide-dialog-body').querySelectorAll('[data-st-tab]').forEach(b=>{
    b.onclick=()=>openStudio(b.dataset.stTab);
  });
  if($('st-capture'))$('st-capture').onclick=()=>{
    closeWide();
    setTimeout(()=>{doCaptureStep();openStudio('poster')},160);
  };
  if($('st-clear'))$('st-clear').onclick=()=>{
    clearCapturedShots();
    posterPreviewUrl='';
    updateProgressUI();
    openStudio('poster');
  };
  if($('st-build-poster'))$('st-build-poster').onclick=async()=>{
    posterPreviewUrl=await buildProgressPoster({
      shots:loadCapturedShots(),
      explorer:state.explorer,
      explorerCode:fbExplorerCode,
      score:p.score,
      rank:p.rank,
      lang:language,
      monthLabel:new Date().toISOString().slice(0,7),
      missionTag:LIVE_LABELS.janMissionTag
    });
    openStudio('poster');
  };
  if($('st-build-score'))$('st-build-score').onclick=async()=>{
    scorePreviewUrl=await buildScoreCard({
      explorer:state.explorer,
      explorerCode:fbExplorerCode,
      progress:p,
      topics,
      completedSet:p.completedSet,
      shotsCount:loadCapturedShots().length,
      lang:language,
      missionTag:LIVE_LABELS.janMissionTag
    });
    openStudio('score');
  };
}

// Dialog helpers
function closePanel(){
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
$('panel').addEventListener('cancel',()=>{guide?.stop();viewer?.setPaused(false)});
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
function openTopic(i,keepActiveStep=false){
  const t=topics[i];
  const q=ZONE_QUESTS[i];
  if(!t||!q)return;
  if(!keepActiveStep){
    activeStepIndex=i;
    viewer?.setActiveZone?.(i,computeProgress(state,language).completedSet);
    renderRouteStepper();
  }
  guide?.stop();
  $('routes').classList.remove('open');
  if(!state.visitedZones.includes(i)){
    state.visitedZones.push(i);
    persistState(true);
  }
  if(viewer?.isXR()){
    viewer.showXRPanel({
      title:String(i+1).padStart(2,'0')+' · '+t.title,
      body:t.reading+'\n'+c.task+': '+t.task,
      buttons:[{label:'♫ '+guideWords[0]+' EN / TR',run:()=>guide?.toggle(i+1)},{label:L('Keşfe dön'),run:()=>viewer.clearXRPanel()}]
    });
    return;
  }

  const readDone=state.readZones.includes(i);
  const solved=state.solvedZones.includes(i);
  const checked=Array.isArray(state.checklists[i])?state.checklists[i]:[];
  const listDone=isChecklistDone(state,i);
  const board=findPadletBoard(q.padletKey);
  const related=(stemCatalog?.items||[]).filter(item=>q.relatedExhibitIds.includes(item.id));
  const noteVal=state.notes[i]||'';
  const prevIdx=(i+6)%7,nextIdx=(i+1)%7;
  const num=String(i+1).padStart(2,'0');
  const allDone=computeProgress(state,language).completedZones>=7;

  const body=
    '<div class="rg-steps-bar">'+
      '<span class="rg-step-pill'+(readDone?' done':'')+'">'+(readDone?'✓ ':'')+esc(ui.step1)+'</span>'+
      '<span class="rg-step-pill'+(solved?' done':'')+'">'+(solved?'✓ ':'')+esc(ui.step2)+'</span>'+
      '<span class="rg-step-pill'+(listDone?' done':'')+'">'+(listDone?'✓ ':'')+esc(ui.step3)+'</span>'+
      '<span class="rg-step-pill">'+esc(ui.step4)+'</span>'+
    '</div>'+
    '<section class="rg-section-card">'+
      '<h3>'+esc(ui.step1)+'</h3><div id="audio-slot"></div>'+
      '<p class="reading">'+esc(t.reading)+'</p>'+
      '<p class="rg-water-fact">'+q.icon+' '+esc(pick(q.waterFact,language))+'</p>'+
      '<div class="actions"><button type="button" id="mark-read-btn" class="'+(readDone?'':'primary')+'" '+(readDone?'disabled':'')+'>'+esc(readDone?ui.readDone:ui.markRead)+'</button></div>'+
    '</section>'+
    '<section class="rg-section-card">'+
      '<h3>'+esc(ui.step2)+'</h3>'+
      (q.activity.isSimulation?'<span class="rg-sim-badge">'+esc(ui.simBadge)+'</span>':'')+
      '<p><strong>'+esc(pick(q.activity.prompt,language))+'</strong></p>'+
      '<div id="quiz-options">'+pick(q.activity.options,language).map((opt,idx)=>
        '<button type="button" class="rg-quiz-opt'+(solved&&idx===q.activity.correctIndex?' correct':'')+'" data-qopt="'+idx+'">'+esc(opt)+'</button>'
      ).join('')+'</div>'+
      '<div id="quiz-feedback">'+(solved?'<p class="rg-feedback ok">'+esc(pick(q.activity.success,language))+'</p>':'')+'</div>'+
    '</section>'+
    '<section class="rg-section-card">'+
      '<h3>'+esc(ui.step3)+' — '+esc(c.task)+'</h3><p>'+esc(t.task)+'</p>'+
      '<div class="rg-checklist">'+pick(q.checklist,language).map((item,idx)=>
        '<label class="check"><input type="checkbox" data-chk="'+idx+'"'+(checked.includes(idx)?' checked':'')+'> <span>'+esc(item)+'</span></label>'
      ).join('')+'</div>'+
      '<p class="meta" id="chk-status">'+esc(listDone?ui.checklistBonus:ui.checklistHint)+'</p>'+
      '<label><span>'+esc(ui.noteLabel)+'</span><textarea id="zone-note" rows="3" maxlength="800" placeholder="'+esc(ui.notePlaceholder)+'">'+esc(noteVal)+'</textarea></label>'+
      '<div class="actions"><button type="button" id="save-note-btn">'+esc(ui.saveNote)+'</button><button type="button" id="zone-capture-btn">📸 '+esc(LIVE_LABELS.captureBtn)+'</button></div>'+
    '</section>'+
    '<section class="rg-section-card">'+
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

  show(num+' · '+t.title,c.name+' · '+num+'/07',body);
  const slot=$('audio-slot');
  guideReady.then(g=>{if(g&&slot?.isConnected)g.mount(slot,i+1)});

  const nextAfter=idx=>{
    const pNow=computeProgress(state,language);
    for(let off=1;off<=topics.length;off++){
      const cand=(idx+off)%topics.length;
      if(!pNow.completedSet.has(cand))return cand;
    }
    return (idx+1)%topics.length;
  };
  const syncGlowNext=()=>{
    const nxt=nextAfter(i);
    activeStepIndex=nxt;
    const pNow=computeProgress(state,language);
    viewer?.setActiveZone?.(nxt,pNow.completedSet);
    renderRouteStepper();
  };

  $('mark-read-btn').onclick=()=>{
    if(!state.readZones.includes(i)){
      state.readZones.push(i);
      persistState(false);
      updateProgressUI();
      toast(ui.readDone);
      openTopic(i);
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
          updateProgressUI();
          syncGlowNext();
          const nxt=activeStepIndex;
          toast('✨ '+String(nxt+1).padStart(2,'0')+' · '+(topics[nxt]?.title||'')+' →');
        }
        $('quiz-feedback').innerHTML='<p class="rg-feedback ok">'+esc(pick(q.activity.success,language))+'</p>';
        if(!wasSolved)openTopic(i,true);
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
      $('chk-status').textContent=nowDone?ui.checklistBonus:ui.checklistHint;
      if(!wasDone&&nowDone)toast(ui.checklistBonus);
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
    setTimeout(()=>doCaptureStep(num+' · '+t.title),600);
  };
  $('cap-next-zone').onclick=async()=>{
    closePanel();
    const v=await load();
    v?.goto(i);
    setTimeout(()=>{
      doCaptureStep(num+' · '+t.title);
      if(i===6||allDone)openStudio('poster');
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

// Numbered SVG City Map
function openMap(){
  $('routes').classList.remove('open');
  const p=computeProgress(state,language);
  const cls=getActiveClassSettings();
  const sx=x=>((x+38)/76)*480+20;
  const sy=z=>((32-z)/67)*380+20;
  const routePts=metadataZones.map(z=>sx(z.hotspot[0]).toFixed(1)+','+sy(z.hotspot[2]).toFixed(1)).join(' ');
  const pinsSvg=metadataZones.map((z,i)=>{
    const cx=sx(z.hotspot[0]),cy=sy(z.hotspot[2]);
    const done=p.completedSet.has(i);
    const isFocus=cls.activeZoneIndex===i;
    return '<g class="rg-map-pin" data-map-pin="'+i+'" tabindex="0" role="button">'+
      '<circle cx="'+cx+'" cy="'+cy+'" r="18" fill="'+(done?'#2a8f63':isFocus?'#a16b08':'#0f332c')+'" stroke="#e5c67e" stroke-width="3"/>'+
      '<text x="'+cx+'" y="'+(cy+5)+'" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800" font-family="system-ui,sans-serif">'+(done?'✓':String(i+1).padStart(2,'0'))+'</text>'+
      '<rect x="'+(cx-69)+'" y="'+(cy+21)+'" width="138" height="19" rx="6" fill="rgba(12,38,35,0.9)"/>'+
      '<text x="'+cx+'" y="'+(cy+34)+'" text-anchor="middle" fill="#f7f4e9" font-size="9.2" font-weight="700" font-family="system-ui,sans-serif">'+esc(topics[i].title.slice(0,24))+'</text>'+
      '</g>';
  }).join('');
  const px=sx(playerPose.x),py=sy(playerPose.z);
  const playerSvg='<g><circle cx="'+px+'" cy="'+py+'" r="10" fill="#ff7043" stroke="#ffffff" stroke-width="2.5"/><text x="'+px+'" y="'+(py-14)+'" text-anchor="middle" fill="#8f2d0f" font-size="10" font-weight="800">'+esc(ui.mapYou)+'</text></g>';
  const canalSvg='<rect x="'+sx(-3.5)+'" y="'+sy(30)+'" width="'+(sx(3.5)-sx(-3.5))+'" height="'+(sy(-34)-sy(30))+'" fill="#9ed0e0" rx="6"/><rect x="'+sx(-35)+'" y="'+sy(3.5)+'" width="'+(sx(35)-sx(-35))+'" height="'+(sy(-3.5)-sy(3.5))+'" fill="#9ed0e0" rx="6"/>';
  const listHtml=topics.map((t,i)=>{
    const done=p.completedSet.has(i);
    const isFocus=cls.activeZoneIndex===i;
    return '<article class="rg-map-item'+(done?' done':'')+'">'+
      '<div class="rg-map-item-head"><span class="rg-map-badge">'+(done?'✓':String(i+1).padStart(2,'0'))+'</span><span>'+esc(t.title)+'</span>'+(isFocus?'<span class="rg-focus-badge">★ '+esc(ui.classFocusBadge)+'</span>':'')+'</div>'+
      '<div class="actions"><button type="button" data-map-go="'+i+'" class="primary">'+esc(ui.mapGo3D)+'</button><button type="button" data-map-task="'+i+'">'+esc(ui.mapOpenTask)+'</button></div></article>';
  }).join('');
  showWide(ui.mapTitle,
    '<p class="meta">'+esc(ui.mapSubtitle)+'</p>'+
    '<div class="rg-map-layout"><div class="rg-map-canvas"><svg viewBox="0 0 520 420" role="img"><rect x="0" y="0" width="520" height="420" fill="#d9e8dd" rx="10"/>'+canalSvg+'<polyline points="'+routePts+'" fill="none" stroke="#c89c3d" stroke-width="3.5" stroke-dasharray="7 6" opacity="0.9"/>'+pinsSvg+playerSvg+'</svg><p class="meta" style="margin:8px 4px 0">● '+esc(ui.mapLegendDone)+' ('+p.completedZones+'/7) · ● '+esc(ui.mapLegendTodo)+' ('+(7-p.completedZones)+') · <span style="color:#c4451f">●</span> '+esc(ui.mapYou)+'</p></div><div class="rg-map-list">'+listHtml+'</div></div>'
  );
  $('wide-dialog-body').querySelectorAll('[data-map-pin],[data-map-task]').forEach(el=>el.onclick=()=>{const idx=Number(el.dataset.mapPin??el.dataset.mapTask);closeWide();openTopic(idx)});
  $('wide-dialog-body').querySelectorAll('[data-map-go]').forEach(el=>el.onclick=async()=>{const idx=Number(el.dataset.mapGo);closeWide();(await load())?.goto(idx)});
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

  const kpiHtml=
    '<div class="rg-kpi-grid">'+
      '<div class="rg-kpi-card"><strong>'+snap.onlineCount+'</strong><span>'+esc(LIVE_LABELS.kpiOnline)+'</span></div>'+
      '<div class="rg-kpi-card"><strong>'+snap.explorersCount+'</strong><span>'+esc(LIVE_LABELS.kpiExplorers)+'</span></div>'+
      '<div class="rg-kpi-card"><strong>'+snap.todayVisits+'</strong><span>'+esc(LIVE_LABELS.kpiToday)+'</span></div>'+
      '<div class="rg-kpi-card"><strong>'+snap.totalVisits+'</strong><span>'+esc(LIVE_LABELS.kpiTotalVisits)+'</span></div>'+
    '</div>';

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
          '<td>'+u.zonesDone+'/7</td>'+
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
          '<div class="rg-rank-meta"><strong>'+cn.flag+' '+esc(s.school)+'</strong><small>'+s.explorers+' '+esc(LIVE_LABELS.kpiExplorers)+' · '+s.zonesDone+' '+esc(ui.zonesDone)+' · '+s.visits+' '+esc(LIVE_LABELS.colVisits)+'</small></div>'+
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
$('studio-button').onclick=()=>openStudio('poster');
$('sidebar-studio-button').onclick=()=>openStudio('poster');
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
    renderEntryAuthPanel();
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

// Initial & periodic live presence sync
fetchLiveStats();
setInterval(()=>{
  if(document.visibilityState==='visible')sendLiveHeartbeat();
},20000);
setInterval(()=>{
  if(document.visibilityState==='visible'&&fbUser)touchExplorerPresence(fbUser);
},60000);

renderEntryAuthPanel();
updateProgressUI();

// Lazy-load 3D REGEN engine
async function load(){
  if(viewer)return viewer;
  if(loading)return loading;
  loading=(async()=>{
    try{
      $('entry-tutorial-video')?.pause?.();
      const eb=$('enter');if(eb)eb.disabled=true;
      const {createRegenWorld}=await import('./regen-world-engine.js?v=8.0-cobble-glow-nature');
      const p=computeProgress(state,language);
      viewer=await createRegenWorld($('world'),{
        status:text=>$('load-status').textContent=text,
        toast,
        mode:mode=>{
          ['walk','tour','overview'].forEach(m=>$(m+'-mode').classList.toggle('active',mode===m));
          $('crosshair').hidden=mode!=='walk';
          if(mode==='walk')$('location').textContent=c.name;
        },
        activate:a=>{
          if(a.kind==='digital-padlet')openPadletHub('dec2026');
          else if(a.kind==='digital-work')gallery.openWork(a.id);
          else if(a.kind==='topic')openTopic(a.index);
        },
        near:a=>{
          const btn=$('interact');
          btn.hidden=!a;
          if(a?.kind==='topic')btn.textContent='E · '+String(a.index+1).padStart(2,'0')+' '+topics[a.index].title;
          else if(a?.kind==='digital-padlet')btn.textContent='E · '+ui.padletBtn;
          else if(a?.kind==='digital-work')btn.textContent='E · '+ui.exhibitionBtn;
        },
        location:text=>$('location').textContent=text,
        pose:pose=>{playerPose=pose;updateWayfinder()},
        xr:active=>{
          $('exit-xr').hidden=!active;
          $('joystick').hidden=Boolean(active);
          $('route-stepper').hidden=Boolean(active);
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
      $('welcome').hidden=true;
      $('world-poster').hidden=true;
      $('controls').hidden=false;
      $('location').hidden=false;
      $('wayfinder').hidden=false;
      $('route-stepper').hidden=false;
      $('crosshair').hidden=false;
      $('joystick').hidden=false;
      $('vr-button').disabled=!viewer.support.vr;
      $('ar-button').disabled=!viewer.support.ar;
      viewer.setActiveZone?.(activeStepIndex,p.completedSet);
      renderRouteStepper();
      updateWayfinder();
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
      loading=null;
    }
  })();
  return loading;
}

$('interact').onclick=()=>viewer?.interact();
for(const mode of ['walk','tour','overview'])$(mode+'-mode').onclick=()=>viewer?.setMode(mode);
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

// Auto-playing nature, flowing water & soft ambient music bed
let ambientUserMuted=false;
function syncMusicBtn(playing){
  const mb=$('music-button');
  if(!mb)return;
  mb.textContent=playing?L('♫ Müzik açık'):L('♫ Müzik');
  mb.setAttribute('aria-pressed',playing?'true':'false');
}
function tryAutoPlayAmbient(){
  if(ambientUserMuted)return;
  const a=$('ambient');
  if(!a)return;
  const tv=$('entry-tutorial-video');
  const mv=$('modal-tutorial-video');
  if((tv&&!tv.paused)||(mv&&!mv.paused))return;
  a.volume=0.28;
  const p=a.play();
  if(p&&typeof p.then==='function'){
    p.then(()=>syncMusicBtn(true)).catch(()=>syncMusicBtn(false));
  }else{
    syncMusicBtn(!a.paused);
  }
}
tryAutoPlayAmbient();
const unlockAmbientOnce=()=>{
  if(ambientUserMuted)return;
  const a=$('ambient');
  if(a&&a.paused)tryAutoPlayAmbient();
};
for(const ev of ['pointerdown','click','keydown']){
  window.addEventListener(ev,unlockAmbientOnce,{passive:true});
}

$('music-button').onclick=async()=>{
  try{
    const a=$('ambient');
    if(a.paused){
      ambientUserMuted=false;
      guide?.stop();a.volume=0.28;await a.play();
      syncMusicBtn(true);
    }else{
      ambientUserMuted=true;
      a.pause();
      syncMusicBtn(false);
    }
  }catch{
    toast(L('Müzik bu tarayıcıda başlatılamadı.'));
  }
};
