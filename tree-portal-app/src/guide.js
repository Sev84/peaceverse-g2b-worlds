// Guided route stations, flash-card texts (written + voiced) in 4 languages.
// at = standing point on the ground [x, z]; look = what the camera faces; via = route waypoints before the station.

export const STATIONS = [
  {
    id: 'welcome', icon: '🧭', color: '#f0cf7b', at: [0, 14.2], look: [0, 3.6, 0], action: null,
    title: { en: 'Welcome, explorer!', tr: 'Hoş geldin kaşif!', ro: 'Bun venit, explorator!', uk: 'Вітаємо, дослідникові!' },
    lines: {
      en: ['Tap or click the ground to walk there — no keys needed.', 'Drag to look around. Follow the glowing line to each numbered station.', 'Collect green Peace Seeds on the way: each one is +5 points.'],
      tr: ['Gitmek istediğin yere zemine dokun ya da tıkla — tuş gerekmez.', 'Etrafa bakmak için sürükle. Parlayan çizgiyi izleyerek numaralı duraklara git.', 'Yolda yeşil Barış Tohumlarını topla: her biri +5 puan.'],
      ro: ['Atinge sau dă clic pe sol ca să mergi acolo — fără taste.', 'Trage pentru a privi în jur. Urmează linia luminoasă spre fiecare stație numerotată.', 'Adună Semințele Păcii verzi pe drum: fiecare valorează +5 puncte.'],
      uk: ['Торкнись або клацни по землі, щоб піти туди — клавіші не потрібні.', 'Перетягуй, щоб роззирнутися. Іди за світною лінією до пронумерованих зупинок.', 'Збирай зелені Насінини миру: кожна дає +5 балів.']
    }
  },
  {
    id: 'tree', icon: '🌳', color: '#ffd36b', at: [0, 6.4], look: [0, 4.4, 0], back: 2.6, action: 'fruit',
    title: { en: 'The Tree of Life & Peace Fruits', tr: 'Hayat Ağacı ve Barış Meyveleri', ro: 'Arborele Vieții & Fructele Păcii', uk: 'Дерево життя та Плоди миру' },
    lines: {
      en: ['Each glowing fruit hides a short peace quiz.', 'Answer correctly to harvest it and earn points.', 'Golden medallions on the tree are our real common products.'],
      tr: ['Her parlayan meyvenin içinde kısa bir barış sorusu var.', 'Doğru cevapla, meyveyi topla ve puan kazan.', 'Ağaçtaki altın madalyonlar gerçek ortak ürünlerimizdir.'],
      ro: ['Fiecare fruct luminos ascunde un scurt test despre pace.', 'Răspunde corect pentru a-l culege și a câștiga puncte.', 'Medalioanele aurii din copac sunt produsele noastre comune reale.'],
      uk: ['Кожен світний плід приховує коротку вікторину про мир.', 'Відповідай правильно, щоб зібрати його та отримати бали.', 'Золоті медальйони на дереві — наші справжні спільні продукти.']
    },
    actionLabel: { en: '🍎 Open a fruit quiz', tr: '🍎 Meyve sorusunu aç', ro: '🍎 Deschide un test', uk: '🍎 Відкрити вікторину' }
  },
  {
    id: 'studio', icon: '💌', color: '#58e8a2', at: [3.5, 6.0], look: [5.5, 1.9, 4.4], back: 1.8, action: 'studio',
    title: { en: 'Peace Studio · Kindness Postcard', tr: 'Barış Stüdyosu · İyilik Kartpostalı', ro: 'Studioul Păcii · Carte poștală', uk: 'Студія миру · Листівка доброти' },
    lines: {
      en: ['Write a short kindness message.', 'Download your postcard or hang it as a leaf on the tree.', 'Use first name + initial only — never personal contact details.'],
      tr: ['Kısa bir iyilik mesajı yaz.', 'Kartpostalını indir ya da ağaca yaprak olarak as.', 'Sadece ad + soyad baş harfi kullan — kişisel iletişim bilgisi asla.'],
      ro: ['Scrie un scurt mesaj de bunătate.', 'Descarcă cartea poștală sau agaț-o ca frunză în copac.', 'Folosește doar prenumele + inițiala — fără date de contact.'],
      uk: ['Напиши коротке повідомлення доброти.', 'Завантаж листівку або повісь її листком на дерево.', 'Лише ім’я + ініціал — жодних контактних даних.']
    },
    actionLabel: { en: '💌 Open Peace Studio', tr: '💌 Stüdyoyu aç', ro: '💌 Deschide studioul', uk: '💌 Відкрити студію' }
  },
  {
    id: 'garden', icon: '🌷', color: '#9dffcb', at: [19.4, 2.0], look: [25, 0.6, 2], back: 2.4,
    via: [[8.8, 4.2], [13.6, 2.4]], action: 'garden',
    title: { en: 'Peace Garden', tr: 'Barış Bahçesi', ro: 'Grădina Păcii', uk: 'Сад миру' },
    lines: {
      en: ['Drag a flower from the basket and drop it into the garden.', 'Add a short friendly phrase — it grows here for every partner school to see.', 'Tulip 🇹🇷, peony 🇷🇴, sunflower 🇺🇦, olive, lavender or daisy.'],
      tr: ['Sepetten bir çiçeği sürükle ve bahçeye bırak.', 'Kısa bir dostluk sözü ekle — tüm ortak okullar görsün diye burada büyür.', 'Lale 🇹🇷, şakayık 🇷🇴, ayçiçeği 🇺🇦, zeytin, lavanta veya papatya.'],
      ro: ['Trage o floare din coș și las-o în grădină.', 'Adaugă o frază prietenoasă — crește aici pentru toate școlile partenere.', 'Lalea 🇹🇷, bujor 🇷🇴, floarea-soarelui 🇺🇦, măslin, lavandă sau margaretă.'],
      uk: ['Перетягни квітку з кошика та посади її в саду.', 'Додай коротку дружню фразу — вона ростиме тут для всіх шкіл-партнерів.', 'Тюльпан 🇹🇷, півонія 🇷🇴, соняшник 🇺🇦, оливка, лаванда чи ромашка.']
    },
    actionLabel: { en: '🌷 Plant a flower', tr: '🌷 Çiçek dik', ro: '🌷 Plantează o floare', uk: '🌷 Посадити квітку' }
  },
  {
    id: 'cinema', icon: '🎬', color: '#63d8ff', at: [0, -21.4], look: [0, 3.1, -31.5], back: 1.5,
    via: [[20.5, -6.0], [14.0, -15.5], [5.0, -20.5]], action: 'cinema',
    title: { en: 'Open-Air Cinema', tr: 'Açık Hava Sineması', ro: 'Cinema în aer liber', uk: 'Кінотеатр просто неба' },
    lines: {
      en: ['Watch the short portal video with sound.', 'It shows how to explore, harvest and share.', 'Sit in the amphitheatre with your class!'],
      tr: ['Kısa portal videosunu sesli izle.', 'Nasıl keşfedeceğini, toplayacağını ve paylaşacağını gösterir.', 'Sınıfınla amfi tiyatroya otur!'],
      ro: ['Urmărește scurtul video al portalului cu sunet.', 'Arată cum explorezi, culegi și împărtășești.', 'Stai în amfiteatru cu clasa ta!'],
      uk: ['Переглянь коротке відео порталу зі звуком.', 'Воно показує, як досліджувати, збирати та ділитися.', 'Сідай в амфітеатрі разом із класом!']
    },
    actionLabel: { en: '▶ Watch video', tr: '▶ Videoyu izle', ro: '▶ Vezi video', uk: '▶ Дивитися' }
  },
  {
    id: 'gate', icon: '🇪🇺', color: '#6ec5ff', at: [0, -17.6], look: [0, 2.4, -14.2], back: 2.2, action: 'etwinning',
    title: { en: 'eTwinning Star Gate', tr: 'eTwinning Yıldız Kapısı', ro: 'Poarta Stelară eTwinning', uk: 'Зоряна брама eTwinning' },
    lines: {
      en: ['Step through to our TwinSpace pages.', 'Interactive Tree portal, All Teams activities and Common Products.', 'Pupils log in with their eTwinning pupil account.'],
      tr: ['TwinSpace sayfalarımıza geçiş yap.', 'Etkileşimli Ağaç portalı, Tüm Takımlar etkinlikleri ve Ortak Ürünler.', 'Öğrenciler eTwinning öğrenci hesabıyla giriş yapar.'],
      ro: ['Treci spre paginile noastre TwinSpace.', 'Portalul Arborelui, activitățile echipelor și produsele comune.', 'Elevii intră cu contul lor eTwinning.'],
      uk: ['Перейди на наші сторінки TwinSpace.', 'Портал Дерева, діяльність усіх команд і спільні продукти.', 'Учні входять через свій обліковий запис eTwinning.']
    },
    actionLabel: { en: '🇪🇺 Open TwinSpace links', tr: '🇪🇺 TwinSpace bağlantıları', ro: '🇪🇺 Linkuri TwinSpace', uk: '🇪🇺 Посилання TwinSpace' }
  },
  {
    id: 'card', icon: '📄', color: '#ff9bb4', at: [4.9, -1.4], look: [6.4, 1.9, -2.5], back: 1.8,
    via: [[4.4, -12.6], [7.6, -7.0]], action: 'missions',
    title: { en: 'Missions, Score Card & PDF', tr: 'Görevler, Puan Kartı ve PDF', ro: 'Misiuni, Fișă de punctaj & PDF', uk: 'Місії, картка балів і PDF' },
    lines: {
      en: ['From January 2027 our tasks become collaborative common products.', 'Tick each step, then open your mission sheet as a PDF.', 'Download it and share it with your teacher.'],
      tr: ['Ocak 2027’den itibaren görevlerimiz ortak işbirliği ürünlerine dönüşüyor.', 'Her adımı işaretle, sonra görev föyünü PDF olarak aç.', 'İndir ve öğretmeninle paylaş.'],
      ro: ['Din ianuarie 2027 sarcinile devin produse comune de colaborare.', 'Bifează fiecare pas, apoi deschide fișa misiunii ca PDF.', 'Descarc-o și trimite-o profesorului.'],
      uk: ['Із січня 2027 наші завдання стають спільними продуктами співпраці.', 'Познач кожен крок і відкрий аркуш місій у PDF.', 'Завантаж його та поділися з учителем.']
    },
    actionLabel: { en: '📋 Open missions & PDF', tr: '📋 Görevler ve PDF', ro: '📋 Misiuni & PDF', uk: '📋 Місії та PDF' }
  },
  {
    id: 'ebulletins', icon: '📰', color: '#ffd166', at: [-4.9, -1.4], look: [-6.4, 1.9, -2.5], back: 1.8,
    via: [[0, -5.6]], action: 'ebulletins',
    title: { en: 'E-Bulletins & Monthly Padlets', tr: 'E-Bültenler ve Aylık Padlet’ler', ro: 'E-Buletine & Padlet-uri lunare', uk: 'Е-бюлетені та щомісячні Padlet' },
    lines: {
      en: ['Read what every partner school created each month.', 'Open the PDF bulletins and the Padlet walls.', 'Then walk around the 9 monthly pavilions to see the real covers.'],
      tr: ['Her ortak okulun her ay neler ürettiğini oku.', 'PDF bültenleri ve Padlet duvarlarını aç.', 'Sonra 9 aylık pavyonu dolaşıp gerçek kapakları gör.'],
      ro: ['Citește ce a creat fiecare școală parteneră în fiecare lună.', 'Deschide buletinele PDF și panourile Padlet.', 'Apoi plimbă-te pe la cele 9 pavilioane lunare.'],
      uk: ['Дізнайся, що створювала кожна школа щомісяця.', 'Відкрий PDF-бюлетені та стіни Padlet.', 'Потім обійди 9 щомісячних павільйонів зі справжніми обкладинками.']
    },
    actionLabel: { en: '📰 Open E-Bulletins', tr: '📰 E-Bültenleri aç', ro: '📰 Deschide E-Buletinele', uk: '📰 Відкрити бюлетені' }
  },
  {
    id: 'board', icon: '🗂️', color: '#ffe58a', at: [-19.2, 2.0], look: [-27.2, 2.7, 2], back: 1.2,
    via: [[-8.8, 1.2], [-13.6, 2.4]], action: 'board',
    title: { en: 'Collaboration Board · Jan–Jun 2027', tr: 'İşbirliği Panosu · Ocak–Haziran 2027', ro: 'Panoul de colaborare · ian.–iun. 2027', uk: 'Дошка співпраці · січ.–черв. 2027' },
    lines: {
      en: ['Suggest an activity idea for a month.', 'Drag your sticky note onto the month column.', 'The best ideas become our next common products.'],
      tr: ['Bir ay için etkinlik fikri öner.', 'Yapışkan notunu ilgili ay sütununa sürükle.', 'En iyi fikirler sonraki ortak ürünlerimiz olur.'],
      ro: ['Propune o idee de activitate pentru o lună.', 'Trage bilețelul pe coloana lunii.', 'Cele mai bune idei devin următoarele produse comune.'],
      uk: ['Запропонуй ідею активності на місяць.', 'Перетягни стікер у стовпець місяця.', 'Найкращі ідеї стануть нашими наступними спільними продуктами.']
    },
    actionLabel: { en: '🗂️ Add an idea', tr: '🗂️ Fikir ekle', ro: '🗂️ Adaugă o idee', uk: '🗂️ Додати ідею' }
  },
  {
    id: 'teams', icon: '🤝', color: '#63d8ff', at: [-7.6, 2.6], look: [-5.5, 1.9, 4.4], back: 1.8,
    via: [[-13.6, 3.6], [-10.2, 3.0]], action: 'teams',
    title: { en: 'All Teams & Anonymous Leaf Wall', tr: 'Tüm Takımlar ve Anonim Yaprak Duvarı', ro: 'Toate echipele & Peretele frunzelor', uk: 'Усі команди та стіна листків' },
    lines: {
      en: ['Meet the mixed TR·RO·UA teams and their activities.', 'Answer a question anonymously — your leaf lights up on the tree.', 'Kind words only; no names of classmates or contact details.'],
      tr: ['Karma TR·RO·UA takımlarını ve etkinliklerini tanı.', 'Bir soruyu anonim cevapla — yaprağın ağaçta parlasın.', 'Sadece nazik sözler; arkadaş adı veya iletişim bilgisi yok.'],
      ro: ['Cunoaște echipele mixte TR·RO·UA și activitățile lor.', 'Răspunde anonim — frunza ta se aprinde în copac.', 'Doar cuvinte bune; fără nume sau date de contact.'],
      uk: ['Познайомся зі змішаними командами TR·RO·UA.', 'Відповідай анонімно — твій листок засвітиться на дереві.', 'Лише добрі слова; без імен і контактів.']
    },
    actionLabel: { en: '🤝 Open All Teams', tr: '🤝 Tüm Takımlar', ro: '🤝 Toate echipele', uk: '🤝 Усі команди' }
  },
  {
    id: 'finish', icon: '🏆', color: '#f0cf7b', at: [0.6, 9.4], look: [0, 4.2, 0], back: 2.4,
    via: [[-6.9, 7.6]], action: 'rank',
    title: { en: 'Finish · Leaderboard', tr: 'Bitiş · Puan Sıralaması', ro: 'Final · Clasament', uk: 'Фініш · Рейтинг' },
    lines: {
      en: ['Publish your score with your avatar (first name + initial).', 'See which partner school is growing the tree fastest.', 'Come back every month — new fruits and missions will ripen!'],
      tr: ['Puanını avatarınla yayınla (ad + soyad baş harfi).', 'Hangi ortak okulun ağacı en hızlı büyüttüğünü gör.', 'Her ay geri gel — yeni meyveler ve görevler olgunlaşacak!'],
      ro: ['Publică scorul cu avatarul tău (prenume + inițială).', 'Vezi ce școală crește cel mai repede copacul.', 'Revino lunar — vor apărea fructe și misiuni noi!'],
      uk: ['Опублікуй свій результат з аватаром (ім’я + ініціал).', 'Подивись, яка школа найшвидше вирощує дерево.', 'Повертайся щомісяця — дозріють нові плоди та місії!']
    },
    actionLabel: { en: '🏆 Open leaderboard', tr: '🏆 Sıralamayı aç', ro: '🏆 Deschide clasamentul', uk: '🏆 Відкрити рейтинг' }
  }
];

export const GUIDE_UI = {
  en: {
    navMissions: '🧭 Missions', routeBtn: '🧭 Guided Route', vrBtn: '🥽 VR', vrExit: 'Exit VR', next: 'Next ▶', prev: '◀', listen: '🔊 Listen',
    station: 'Station', seeds: 'Seeds', seedToast: '🌱 Peace Seed +5!', seedAll: '🌳 All 16 Peace Seeds found — Seed Keeper badge!',
    walkHint: 'Tap the ground to walk · drag to look · follow the glowing line',
    missionsTitle: 'Missions & Common Products', missionsSub: 'Guided route · Peace Seeds · January–June 2027 collaborative missions',
    routeProgress: 'Route progress', go: 'Go', done: 'Done', active: 'Now', upcoming: 'Coming', starts: 'Starts',
    collabTitle: 'From January 2027: collaborative common products', stepsHint: 'Tick the steps you completed with your team (saved on this device).',
    pdfBtn: '📄 View mission sheet (PDF)', pdfTitle: 'Mission Sheet · PDF', pdfDownload: '⬇️ Download PDF', pdfNote: 'If the preview is blank on your phone, use Download.',
    gardenTitle: 'Peace Garden & Ideas Board', gardenSub: 'Drag, drop and grow kindness together',
    tabGarden: '🌷 Peace Garden', tabBoard: '🗂️ Ideas Board', basket: 'Flower basket — drag one into the garden',
    dropHint: 'Drop here', phrase: 'Friendly phrase (optional, 80 chars)', alias: 'First name + initial (optional)', plant: '🌱 Plant it', cancel: 'Cancel',
    planted: '🌷 Your flower is growing in the Peace Garden!', flowersCount: 'flowers planted',
    noteLabel: 'Your activity idea (140 chars)', noteDrag: 'Drag this note onto a month →', or: 'or choose', addIdea: 'Add idea', ideaAdded: '🗂️ Idea pinned to the board!',
    blocked: 'Please remove contact details or links.', saveErr: 'Could not save, please try again.',
    productTitle: 'Common product', productUpcoming: 'Will ripen soon', productOpen: 'Open source ↗',
    flowers: { tulip: 'Tulip', peony: 'Peony', sunflower: 'Sunflower', olive: 'Olive sprig', lavender: 'Lavender', daisy: 'Daisy' }
  },
  tr: {
    navMissions: '🧭 Görevler', routeBtn: '🧭 Rehberli Rota', vrBtn: '🥽 VR', vrExit: 'VR’den çık', next: 'Sonraki ▶', prev: '◀', listen: '🔊 Dinle',
    station: 'Durak', seeds: 'Tohum', seedToast: '🌱 Barış Tohumu +5!', seedAll: '🌳 16 Barış Tohumunun hepsi bulundu — Tohum Koruyucu rozeti!',
    walkHint: 'Yürümek için zemine dokun · bakmak için sürükle · parlayan çizgiyi izle',
    missionsTitle: 'Görevler ve Ortak Ürünler', missionsSub: 'Rehberli rota · Barış Tohumları · Ocak–Haziran 2027 işbirliği görevleri',
    routeProgress: 'Rota ilerlemesi', go: 'Git', done: 'Tamam', active: 'Şimdi', upcoming: 'Yakında', starts: 'Başlangıç',
    collabTitle: 'Ocak 2027’den itibaren: ortak işbirliği ürünleri', stepsHint: 'Takımınla tamamladığın adımları işaretle (bu cihazda saklanır).',
    pdfBtn: '📄 Görev föyünü gör (PDF)', pdfTitle: 'Görev Föyü · PDF', pdfDownload: '⬇️ PDF indir', pdfNote: 'Telefonda önizleme boşsa İndir’i kullan.',
    gardenTitle: 'Barış Bahçesi ve Fikir Panosu', gardenSub: 'Sürükle, bırak ve iyiliği birlikte büyüt',
    tabGarden: '🌷 Barış Bahçesi', tabBoard: '🗂️ Fikir Panosu', basket: 'Çiçek sepeti — birini bahçeye sürükle',
    dropHint: 'Buraya bırak', phrase: 'Dostluk sözü (isteğe bağlı, 80 karakter)', alias: 'Ad + soyad baş harfi (isteğe bağlı)', plant: '🌱 Dik', cancel: 'Vazgeç',
    planted: '🌷 Çiçeğin Barış Bahçesinde büyüyor!', flowersCount: 'çiçek dikildi',
    noteLabel: 'Etkinlik fikrin (140 karakter)', noteDrag: 'Bu notu bir aya sürükle →', or: 'ya da seç', addIdea: 'Fikri ekle', ideaAdded: '🗂️ Fikrin panoya iğnelendi!',
    blocked: 'Lütfen iletişim bilgisi veya bağlantı yazma.', saveErr: 'Kaydedilemedi, tekrar dene.',
    productTitle: 'Ortak ürün', productUpcoming: 'Yakında olgunlaşacak', productOpen: 'Kaynağı aç ↗',
    flowers: { tulip: 'Lale', peony: 'Şakayık', sunflower: 'Ayçiçeği', olive: 'Zeytin dalı', lavender: 'Lavanta', daisy: 'Papatya' }
  },
  ro: {
    navMissions: '🧭 Misiuni', routeBtn: '🧭 Traseu ghidat', vrBtn: '🥽 VR', vrExit: 'Ieși din VR', next: 'Înainte ▶', prev: '◀', listen: '🔊 Ascultă',
    station: 'Stația', seeds: 'Semințe', seedToast: '🌱 Sămânța Păcii +5!', seedAll: '🌳 Toate cele 16 semințe găsite — insigna Păstrătorul Semințelor!',
    walkHint: 'Atinge solul ca să mergi · trage ca să privești · urmează linia luminoasă',
    missionsTitle: 'Misiuni & Produse comune', missionsSub: 'Traseu ghidat · Semințele Păcii · misiuni de colaborare ian.–iun. 2027',
    routeProgress: 'Progresul traseului', go: 'Mergi', done: 'Gata', active: 'Acum', upcoming: 'În curând', starts: 'Începe',
    collabTitle: 'Din ianuarie 2027: produse comune de colaborare', stepsHint: 'Bifează pașii finalizați cu echipa (salvat pe acest dispozitiv).',
    pdfBtn: '📄 Vezi fișa misiunii (PDF)', pdfTitle: 'Fișa misiunii · PDF', pdfDownload: '⬇️ Descarcă PDF', pdfNote: 'Dacă previzualizarea e goală pe telefon, folosește Descarcă.',
    gardenTitle: 'Grădina Păcii & Panoul de idei', gardenSub: 'Trage, plasează și crește bunătatea împreună',
    tabGarden: '🌷 Grădina Păcii', tabBoard: '🗂️ Panoul de idei', basket: 'Coșul cu flori — trage una în grădină',
    dropHint: 'Plasează aici', phrase: 'Frază prietenoasă (opțional, 80 caractere)', alias: 'Prenume + inițială (opțional)', plant: '🌱 Plantează', cancel: 'Anulează',
    planted: '🌷 Floarea ta crește în Grădina Păcii!', flowersCount: 'flori plantate',
    noteLabel: 'Ideea ta de activitate (140 caractere)', noteDrag: 'Trage bilețelul pe o lună →', or: 'sau alege', addIdea: 'Adaugă ideea', ideaAdded: '🗂️ Ideea a fost fixată pe panou!',
    blocked: 'Te rugăm să elimini datele de contact sau linkurile.', saveErr: 'Nu s-a putut salva, încearcă din nou.',
    productTitle: 'Produs comun', productUpcoming: 'Se va coace curând', productOpen: 'Deschide sursa ↗',
    flowers: { tulip: 'Lalea', peony: 'Bujor', sunflower: 'Floarea-soarelui', olive: 'Ramură de măslin', lavender: 'Lavandă', daisy: 'Margaretă' }
  },
  uk: {
    navMissions: '🧭 Місії', routeBtn: '🧭 Маршрут', vrBtn: '🥽 VR', vrExit: 'Вийти з VR', next: 'Далі ▶', prev: '◀', listen: '🔊 Слухати',
    station: 'Зупинка', seeds: 'Насіння', seedToast: '🌱 Насінина миру +5!', seedAll: '🌳 Усі 16 насінин знайдено — значок Хранителя насіння!',
    walkHint: 'Торкнись землі, щоб іти · перетягуй, щоб дивитися · йди за світною лінією',
    missionsTitle: 'Місії та спільні продукти', missionsSub: 'Маршрут · Насіння миру · місії співпраці січ.–черв. 2027',
    routeProgress: 'Прогрес маршруту', go: 'Іти', done: 'Готово', active: 'Зараз', upcoming: 'Скоро', starts: 'Початок',
    collabTitle: 'Із січня 2027: спільні продукти співпраці', stepsHint: 'Познач кроки, виконані з командою (зберігається на цьому пристрої).',
    pdfBtn: '📄 Аркуш місій (PDF)', pdfTitle: 'Аркуш місій · PDF', pdfDownload: '⬇️ Завантажити PDF', pdfNote: 'Якщо на телефоні перегляд порожній — натисни Завантажити.',
    gardenTitle: 'Сад миру та дошка ідей', gardenSub: 'Перетягуй, саджай і вирощуй доброту разом',
    tabGarden: '🌷 Сад миру', tabBoard: '🗂️ Дошка ідей', basket: 'Кошик квітів — перетягни одну в сад',
    dropHint: 'Відпусти тут', phrase: 'Дружня фраза (необов’язково, 80 символів)', alias: 'Ім’я + ініціал (необов’язково)', plant: '🌱 Посадити', cancel: 'Скасувати',
    planted: '🌷 Твоя квітка росте в Саду миру!', flowersCount: 'квіток посаджено',
    noteLabel: 'Твоя ідея активності (140 символів)', noteDrag: 'Перетягни стікер на місяць →', or: 'або обери', addIdea: 'Додати ідею', ideaAdded: '🗂️ Ідею прикріплено до дошки!',
    blocked: 'Будь ласка, прибери контакти чи посилання.', saveErr: 'Не вдалося зберегти, спробуй ще раз.',
    productTitle: 'Спільний продукт', productUpcoming: 'Скоро дозріє', productOpen: 'Відкрити джерело ↗',
    flowers: { tulip: 'Тюльпан', peony: 'Півонія', sunflower: 'Соняшник', olive: 'Гілка оливи', lavender: 'Лаванда', daisy: 'Ромашка' }
  }
};

export const FLOWER_EMOJI = { tulip: '🌷', peony: '🌺', sunflower: '🌻', olive: '🌿', lavender: '💜', daisy: '🌼' };

// Decorative bed planting so the garden never looks empty (not user content; no messages).
export const DECOR_FLOWERS = Array.from({ length: 26 }, (_, i) => {
  const a = i * 2.39996;
  const r = 0.12 + ((i * 37) % 100) / 100 * 0.36;
  return {
    type: ['tulip', 'peony', 'sunflower', 'olive', 'lavender', 'daisy'][i % 6],
    x: 0.5 + Math.cos(a) * r,
    y: 0.5 + Math.sin(a) * r
  };
});
