/* =====================================================================
   TIRANA MOB — Historia, njerëzit dhe politika
   Fiksion. Të gjithë personazhet, partitë dhe institucionet janë të
   imagjinuara; çdo ngjashmëri me persona realë është rastësi.
   ===================================================================== */
'use strict';

/* ------------------------------------------------------------------ */
/*  Personazhet                                                        */
/* ------------------------------------------------------------------ */
D.people = [
  {
    id: 'noni', name: 'Vangjel «Noni» Kola', short: 'Noni', role: 'Xhaxhai · Kafeneja',
    color: '#c9903f', tone: 'warm',
    blurb: 'E hapi kafenë në vitin 1987 dhe nuk e ka mbyllur asnjë ditë. Tani i kërkojnë tokën.',
    perk: { at: 30, text: 'Kafja e Nonit: prodhimi i lekëve +10%', fx: 'prodCash', val: 0.10 }
  },
  {
    id: 'drita', name: 'Drita Krasniqi', short: 'Drita', role: 'Organizatore · Lagjja',
    color: '#d14a52', tone: 'red',
    blurb: 'Mblidhte nënshkrime para se të mbushë njëzet e pesë. Nuk i pëlqen fjalimet, i pëlqejnë listat.',
    perk: { at: 30, text: 'Rrjeti i lagjes: protestat sjellin +50% mbështetje', fx: 'movement', val: 0.50 }
  },
  {
    id: 'elira', name: 'Elira Doda', short: 'Elira', role: 'Gazetare · Hetim',
    color: '#5f9fd8', tone: 'blue',
    blurb: 'Punon për një portal që askush nuk e financon. I mbetet gjithmonë një pyetje e pabërë.',
    perk: { at: 30, text: 'Arkivi: dosjet nxjerrin +50% skandal', fx: 'scandal', val: 0.50 }
  },
  {
    id: 'zeka', name: 'Komisar Ilir Zeka', short: 'Zeka', role: 'Policia · Drejtoria',
    color: '#7c8b9c', tone: 'steel',
    blurb: 'Nuk është i korruptuar sepse e do pushtetin. Është sepse i duhet për fëmijët.',
    perk: { at: 30, text: 'Një telefonatë: trysnia e policisë bie më shpejt', fx: 'heatDrop', val: 0.50 }
  },
  {
    id: 'mara', name: 'Vasil Mara', short: 'Kryeministri', role: 'Qeveria · Fronti i Stabilitetit',
    color: '#9a6bd0', tone: 'violet', antagonist: true,
    blurb: 'Tre mandate, asnjë debat i humbur. E quan veten «gardian i qetësisë».'
  },
  {
    id: 'kovaci', name: 'Lira Kovaçi', short: 'Ministrja', role: 'Ministria e Zhvillimit',
    color: '#b887ff', tone: 'violet', antagonist: true,
    blurb: 'Nënshkruan tenderat pa i lexuar. Ose kështu thotë.'
  }
];

/* ------------------------------------------------------------------ */
/*  Skela e politikës                                                  */
/* ------------------------------------------------------------------ */
D.pol = {
  stages: [
    { at: 0,  name: 'Qetësi',   text: 'Askush nuk flet. Të gjithë dëgjojnë.' },
    { at: 15, name: 'Shqetësim', text: 'Njerëzit fillojnë të pyesin me zë.' },
    { at: 35, name: 'Trysni',   text: 'Mediat e huaja kërkojnë koment.' },
    { at: 55, name: 'Revoltë',  text: 'Bulevardi mbushet çdo mbrëmje.' },
    { at: 75, name: 'Mocion',   text: 'Kuvendi nuk gjen dot shumicë.' },
    { at: 92, name: 'Kapitullim', text: 'Qeveria kërkon zgjedhje të parakohshme.' }
  ],
  actions: [
    { id: 'protest', name: 'Organizo protestë', icon: 'megaphone', desc: 'Njerëz, transparentë dhe një rrugë e mbyllur.',
      cost: { cash: 900 }, cd: 75, effect: 'protest' },
    { id: 'dossier', name: 'Publiko dosjen', icon: 'news', desc: 'Dokumente, data dhe nënshkrime. Kërkon Elira.',
      cost: { cash: 1400 }, cd: 180, effect: 'dossier' },
    { id: 'bribe', name: 'Bli heshtjen', icon: 'badge', desc: 'Një zarf, një komisar dhe dy javë qetësi.',
      cost: { cash: 2400 }, cd: 240, effect: 'bribe' },
    { id: 'rally', name: 'Mblidh lagjen', icon: 'users', desc: 'Furnizime për tendat dhe një skenë të vogël.',
      cost: { cash: 1600, cargo: 400 }, cd: 150, effect: 'rally' },
    { id: 'motion', name: 'Kërko mocion mosbesimi', icon: 'scale', desc: 'Duhet mbështetje dhe skandal i provuar.',
      cost: { cash: 6000 }, cd: 0, effect: 'motion', final: true }
  ]
};

/* ------------------------------------------------------------------ */
/*  Kapitujt                                                           */
/*  check(s) -> a është plotësuar objektivi                            */
/* ------------------------------------------------------------------ */
D.chapters = [
  {
    id: 'kthimi', no: 1, name: 'Kthimi', place: 'Qendra · Kafeneja e Nonit',
    goal: 'Përmirëso Rezidencën në nivelin 2',
    check: s => s.b.mansion.l >= 2,
    intro: 'ch1_in', outro: 'ch1_out',
    reward: { gold: 12, cash: 1500, xp: 120 }
  },
  {
    id: 'rruga', no: 2, name: 'Rruga', place: 'Bulevardi · Pasdite',
    goal: 'Organizo protestën e parë dhe mblidh 20 mbështetje',
    check: s => s.pol.movement >= 20,
    intro: 'ch2_in', outro: 'ch2_out',
    reward: { gold: 15, cash: 3000, xp: 160 }
  },
  {
    id: 'letra', no: 3, name: 'Letra', place: 'Redaksia · Natë',
    goal: 'Fito besimin e Elirës (25) dhe publiko një dosje',
    check: s => s.people.elira.trust >= 25 && s.pol.exposes >= 1,
    intro: 'ch3_in', outro: 'ch3_out',
    reward: { gold: 18, cash: 6000, xp: 220 }
  },
  {
    id: 'cmimi', no: 4, name: 'Çmimi i heshtjes', place: 'Drejtoria e Policisë',
    goal: 'Zgjidh marrëveshjen me komisarin',
    check: s => !!s.pol.zekaChoice,
    intro: 'ch4_in', outro: 'ch4_out',
    reward: { gold: 20, cash: 9000, xp: 260 }
  },
  {
    id: 'bulevardi', no: 5, name: 'Bulevardi', place: 'Sheshi · Mbrëmje',
    goal: 'Arrij 55 mbështetje dhe 35 skandal',
    check: s => s.pol.movement >= 55 && s.pol.scandal >= 35,
    intro: 'ch5_in', outro: 'ch5_out',
    reward: { gold: 25, cash: 16000, xp: 320 }
  },
  {
    id: 'vota', no: 6, name: 'Vota', place: 'Kuvendi · Paradite',
    goal: 'Kalo mocionin e mosbesimit',
    check: s => s.pol.stage >= 5,
    intro: 'ch6_in', outro: 'ch6_out',
    reward: { gold: 60, cash: 60000, xp: 800 }
  }
];

/* ------------------------------------------------------------------ */
/*  Dialogët                                                          */
/*  who: id personazhi, 'beni' (ti) ose 'narr'                        */
/*  choices: [{ text, note, fx }]                                     */
/* ------------------------------------------------------------------ */
D.dlg = {
  /* ---------------- Kapitulli 1 ---------------- */
  ch1_in: {
    bg: 'kafe', place: 'Kafeneja e Nonit · 19:40',
    lines: [
      { who: 'narr', text: 'Kafeneja e Nonit. Tavolina e njëjtë prej tridhjetë e tetë vjetësh, tani me një letër të palosur mbi të.' },
      { who: 'noni', text: 'Erdhi një komision dje. Pa emra, vetëm vulë, dhe një afat prej tridhjetë ditësh.' },
      { who: 'beni', text: 'Për çfarë?' },
      { who: 'noni', text: 'Për tokën. Thonë se kjo zonë i duhet «zhvillimit». Sikur të mos ishte e jona.' },
      { who: 'beni', text: 'Kush e nënshkroi?' },
      { who: 'noni', text: 'Ministria. Lira Kovaçi. Dhe kryeministri e quan vizion kombëtar.' },
      { who: 'beni', text: 'Atëherë do ta ndalojmë.' },
      { who: 'noni', text: 'Me çfarë, bir? Me kafe të ftohtë?' },
      { who: 'beni', text: 'Nuk e di ende. Por e di nga kush fillon.', choices: [
        { text: 'Me njerëz. Lagjja do të dalë në rrugë.', note: '+Mbështetje · +Besim me Dritën',
          fx: s => { s.pol.movement += 6; addTrust('drita', 6); } },
        { text: 'Me letra. Kush e nënshkroi, do ta shohë i gjithë qyteti.', note: '+Skandal · +Besim me Elirën',
          fx: s => { s.pol.scandal += 6; addTrust('elira', 5); } }
      ] }
    ]
  },
  ch1_out: {
    bg: 'street', place: 'Bulevardi · Të nesërmen',
    lines: [
      { who: 'narr', text: 'Drita vjen me një fletore të konsumuar dhe një stilolaps që rrjedh.' },
      { who: 'drita', text: 'Nëntëdhjetë e katër nënshkrime brenda një dite. Njerëzit nuk janë të frikësuar. Janë të lodhur.' },
      { who: 'beni', text: 'Lodhja nuk mbyll tenderat.' },
      { who: 'drita', text: 'Jo. Por turma e mbyll rrugën, dhe rruga e mbyll projektin.' },
      { who: 'beni', text: 'Kush e regjistron?' },
      { who: 'drita', text: 'Kam dikë. Quhet Elira. Nuk buzëqesh kurrë, por mban mend çdo datë.' }
    ]
  },

  /* ---------------- Kapitulli 2 ---------------- */
  ch2_in: {
    bg: 'street', place: 'Bulevardi · Ora pesë',
    lines: [
      { who: 'narr', text: 'Tridhjetë vetë, dy transparentë dhe një altoparlant i huazuar. Mjafton për një fotografi.' },
      { who: 'drita', text: 'Qëndro përpara. Nëse fshihesh pas turmës, ata shkruajnë se ishte «grumbullim i vogël».' },
      { who: 'beni', text: 'Dhe nëse qëndroj përpara?' },
      { who: 'drita', text: 'Atëherë shkruajnë emrin tënd. Dhe emri është gjëja e parë që ata nuk mund ta marrin.' },
      { who: 'narr', text: 'Një furgon i bardhë ndalon në fund të rrugës. Dritat e blerta nuk ndizen.' }
    ]
  },
  ch2_out: {
    bg: 'street', place: 'Bulevardi · Ora shtatë',
    lines: [
      { who: 'narr', text: 'Policia qëndron larg. Një burrë me pallto të errët shikon nga makina, pa zbritur.' },
      { who: 'zeka', text: 'Zoti Kola. Unë jam komisar Zeka. Nuk kam ardhur të arrestoj njeri.' },
      { who: 'beni', text: 'Atëherë pse erdhe?' },
      { who: 'zeka', text: 'Sepse nesër do të më kërkojnë emra. Po të them që mund të mos i gjej.' },
      { who: 'beni', text: 'Kjo është kërcënim apo ofertë?' },
      { who: 'zeka', text: 'Është një telefonatë që nuk e bëra ende. Vendos ti.' }
    ]
  },

  /* ---------------- Kapitulli 3 ---------------- */
  ch3_in: {
    bg: 'office', place: 'Redaksia · 23:10',
    lines: [
      { who: 'narr', text: 'Një zyrë me dy tavolina, tre ekrane dhe një radio që luan shumë ulët.' },
      { who: 'elira', text: 'Kam gjashtë tender nga e njëjta kompani. E njëjta firmë, e njëjta vulë, e njëjta datë.' },
      { who: 'beni', text: 'Kjo mjafton?' },
      { who: 'elira', text: 'Kjo mjafton për një pyetje. Për një akuzë duhet një dokument që ata nuk e kanë firmosur me mend.' },
      { who: 'beni', text: 'Dhe ku e gjej?' },
      { who: 'elira', text: 'Në arkivin e ministrisë. Ose në telefonin e dikujt që ka frikë.', choices: [
        { text: 'Do ta gjej dokumentin.', note: '+1 dosje · +Besim me Elirën',
          fx: s => { addTrust('elira', 8); s.items.dossier += 1; } },
        { text: 'Do të gjej dikë që ka frikë.', note: '+Besim me Dritën · +Skandal',
          fx: s => { addTrust('drita', 8); s.pol.scandal += 5; } }
      ] }
    ]
  },
  ch3_out: {
    bg: 'office', place: 'Redaksia · 01:20',
    lines: [
      { who: 'elira', text: 'E publikova. Nëntë minuta dhe ministria nisi ta quajë «gabim administrativ».' },
      { who: 'beni', text: 'Gabim me gjashtë nënshkrime?' },
      { who: 'elira', text: 'Kur të bëhet shtatë, nuk quhet më gabim. Quhet sistem.' },
      { who: 'narr', text: 'Telefoni i Elirës vibron. Në ekran shkruan: «Ndal. Ka fëmijë në shtëpi.»' },
      { who: 'elira', text: 'Kjo është hera e parë që më kërcënojnë me dashamirësi.' }
    ]
  },

  /* ---------------- Kapitulli 4 ---------------- */
  ch4_in: {
    bg: 'police', place: 'Drejtoria e Policisë · 08:15',
    lines: [
      { who: 'narr', text: 'Një zyrë me dritare të pistë dhe një kondicioner që punon më shumë se ai.' },
      { who: 'zeka', text: 'Nuk të thirra për protestat. Ato janë ligjore. Të thirra për tenderin.' },
      { who: 'beni', text: 'Unë nuk kam tender.' },
      { who: 'zeka', text: 'Jo. Por e ke dosjen, dhe dosja ka një emër që nuk duhet të dalë.' },
      { who: 'zeka', text: 'Merr zarfin. Askush nuk mëson. Askush nuk lëndohet. Edhe kafja e Nonit qëndron.' },
      { who: 'narr', text: 'Zarfi është i trashë. Mbi të ka një vulë që nuk është e policisë.' },
      { who: 'beni', text: 'Dhe nëse e marr, kush e mban mend që e mora?', choices: [
        { text: 'Merr zarfin.', note: '−Trysni · −Integritet · +Lekë',
          fx: s => { s.pol.heat = Math.max(0, s.pol.heat - 25); s.pol.integrity -= 9; s.pol.bribes += 1; s.pol.zekaChoice = 'bribe'; s.res.cash += 9000; } },
        { text: 'Ktheje mbrapsht.', note: '+Integritet · +Trysni',
          fx: s => { s.pol.integrity += 10; s.pol.heat = Math.min(100, s.pol.heat + 8); s.pol.zekaChoice = 'refuse'; addTrust('elira', 6); addTrust('drita', 6); } },
        { text: 'Merr zarfin dhe fotografoje.', note: 'Rrezik i lartë · +Skandal',
          fx: s => { s.pol.heat = Math.min(100, s.pol.heat + 14); s.pol.scandal += 14; s.pol.integrity += 3; s.pol.zekaChoice = 'trap'; s.items.dossier += 2; } }
      ] }
    ]
  },
  ch4_out: {
    bg: 'street', place: 'Rruga e Kavajës · Më vonë',
    lines: [
      { who: 'narr', text: 'Zeka del pas teje në shkallë dhe ndez një cigare që nuk e pi.' },
      { who: 'zeka', text: 'Ke bërë një zgjedhje. Tani e di çfarë lloj njeriu je.' },
      { who: 'beni', text: 'Dhe ti e di çfarë lloj njeriu je?' },
      { who: 'zeka', text: 'Unë e di prej dhjetë vjetësh. Ti sapo e mësove.' }
    ]
  },

  /* ---------------- Kapitulli 5 ---------------- */
  ch5_in: {
    bg: 'square', place: 'Sheshi · Ora gjashtë',
    lines: [
      { who: 'narr', text: 'Pesë mijë vetë. Në mes të turmës një pllakatë me emrin e Nonit, shkruar me shkumës.' },
      { who: 'drita', text: 'Shiko majtas. Tre kamera televizive. Ata erdhën sepse menduan se do të kishte dhunë.' },
      { who: 'beni', text: 'Dhe nuk ka.' },
      { who: 'drita', text: 'Kjo është problemi i tyre. Pa dhunë, nuk kanë çfarë të transmetojnë. Duhet t’u japësh një fjali.' },
      { who: 'narr', text: 'Mikrofoni është para teje. Pas teje, gjithë qyteti që pret të thuas diçka që ia vlen.' },
      { who: 'beni', text: 'Unë nuk erdha t’ju flas për një ndërtesë. Erdha t’ju flas për një letër që askush nuk e lexoi.', choices: [
        { text: 'Fol për Nonin dhe lagjen.', note: '+Mbështetje e madhe · +Besim me Dritën',
          fx: s => { s.pol.movement += 10; addTrust('drita', 10); } },
        { text: 'Lexo dokumentin para kamerave.', note: '+Skandal · +Besim me Elirën',
          fx: s => { s.pol.scandal += 12; addTrust('elira', 10); s.pol.heat += 6; } }
      ] }
    ]
  },
  ch5_out: {
    bg: 'square', place: 'Sheshi · Ora nëntë',
    lines: [
      { who: 'narr', text: 'Në orën nëntë, ministria publikon një deklaratë tre rreshtash. Në orën nëntë e dhjetë, e fshin.' },
      { who: 'elira', text: 'E ruajta. Tani e ka gjithë bota.' },
      { who: 'drita', text: 'Ata sapo e pranuan. Pa e thënë.' },
      { who: 'beni', text: 'Tani duhet ta thonë me zë, në Kuvend.' },
      { who: 'narr', text: 'Në telefon, tre numra që nuk i njihej. Të gjithë duan të dinë nëse je serioz.' }
    ]
  },

  /* ---------------- Kapitulli 6 ---------------- */
  ch6_in: {
    bg: 'parliament', place: 'Kuvendi · 10:00',
    lines: [
      { who: 'narr', text: 'Salla ka një erë të vjetër qilimi dhe një orë që është pesë minuta prapa.' },
      { who: 'mara', text: 'Zoti Kola. Ju nuk jeni zgjedhur nga askush.' },
      { who: 'beni', text: 'As ju, nëse i numërojmë si duhet.' },
      { who: 'narr', text: 'Salla qesh. Nuk është qeshje e mirë. Është qeshja e njerëzve që kanë pritur shumë.' },
      { who: 'mara', text: 'Kjo është një shfaqje. Nesër do të keni një komision dhe pas një jave askush nuk do të kujtojë emrin tuaj.' },
      { who: 'beni', text: 'Nuk më duhet ta kujtojnë emrin tim. Mjafton të kujtojnë letrën.' }
    ]
  },
  ch6_out: {
    bg: 'parliament', place: 'Kuvendi · 10:41',
    lines: [
      { who: 'narr', text: 'Nëntëdhjetë e një vota kundër. Salla hesht për një sekondë të tërë, pastaj shpërthen.' },
      { who: 'mara', text: 'Kjo nuk mbaroi. Kjo sapo filloi.' },
      { who: 'beni', text: 'E di. Për herë të parë, edhe unë e di.' },
      { who: 'narr', text: 'Nga dritarja, Bulevardi duket sikur është zgjuar. Kolona e Sahatit tregon po atë orë si gjithmonë.' }
    ]
  },

  /* ---------------- Marrëdhëniet ---------------- */
  noni_1: {
    bg: 'kafe', place: 'Kafeneja · Mëngjes',
    lines: [
      { who: 'noni', text: 'Ke ndryshuar. Më parë fshiheshe pas tavolinës. Tani fshihesh pas emrit.' },
      { who: 'beni', text: 'Nuk fshihem.' },
      { who: 'noni', text: 'Atëherë pse nuk e ke pyetur ndonjëherë se çfarë dua unë? Ndoshta unë dua ta shes kafenë.' },
      { who: 'beni', text: 'E do?' },
      { who: 'noni', text: 'Jo. Por doja ta thosha një herë, me zërin tim.' }
    ]
  },
  noni_2: {
    bg: 'kafe', place: 'Kafeneja · Pasdite',
    lines: [
      { who: 'noni', text: 'Sot bëra dyqind kafe. Nuk i kam shitur. I kam dhënë.' },
      { who: 'beni', text: 'Pse?' },
      { who: 'noni', text: 'Sepse njerëzit që rrinë në rrugë nuk kanë ku të ulen. Kjo është puna e kafesë, bir, jo lekët.' },
      { who: 'narr', text: 'Nuk të thotë më shumë. Nuk ka nevojë.' }
    ]
  },
  drita_1: {
    bg: 'street', place: 'Rruga e Barrikadave · Mbrëmje',
    lines: [
      { who: 'drita', text: 'Kur ishim dymbëdhjetë, ti më the se rruga është e të gjithëve.' },
      { who: 'beni', text: 'Dhe ti the që rruga nuk ushqen askënd.' },
      { who: 'drita', text: 'Kisha gabim. Rruga ushqen shumë njerëz. Vetëm jo ata që e mbyllin.' },
      { who: 'beni', text: 'Pse po ma kujton tani?' },
      { who: 'drita', text: 'Sepse nesër do të kesh nevojë të kujtohesh pse e nise. Jo pse vazhdon.' }
    ]
  },
  drita_2: {
    bg: 'street', place: 'Lagjja · Pas shiut',
    lines: [
      { who: 'drita', text: 'Pesëmbëdhjetë veta më thanë se do të vijnë. Tre erdhën.' },
      { who: 'beni', text: 'Të tjerët?' },
      { who: 'drita', text: 'Kanë frikë se do të humbin punën. Nuk u them asgjë. Kanë të drejtë.' },
      { who: 'beni', text: 'Atëherë si vazhdon?' },
      { who: 'drita', text: 'Me ata tre. Pastaj me ata që vijnë kur shohin që tre mjaftuan.', choices: [
        { text: 'Qëndro me ta gjithë natën.', note: '+Besim i madh',
          fx: s => { addTrust('drita', 10); s.pol.movement += 3; } },
        { text: 'Paguaj faturat e tyre të rrymës.', note: '−Lekë · +Integritet',
          fx: s => { s.res.cash = Math.max(0, s.res.cash - 1200); addTrust('drita', 7); s.pol.integrity += 3; } }
      ] }
    ]
  },
  elira_1: {
    bg: 'office', place: 'Redaksia · Pas orarit',
    lines: [
      { who: 'elira', text: 'Nuk të besoj sepse je i sinqertë. Të besoj sepse je i dobishëm.' },
      { who: 'beni', text: 'Kjo duhej të më lëndonte?' },
      { who: 'elira', text: 'Jo. Duhej të të qetësonte. Sinqeriteti shitet, dobishmëria provohet.' },
      { who: 'narr', text: 'Ajo kthen ekranin. Në të, një tabelë me data që nuk përputhen.' },
      { who: 'elira', text: 'Shiko. Tenderi u nënshkrua tre ditë para se të hapej konkursi.' }
    ]
  },
  elira_2: {
    bg: 'office', place: 'Redaksia · Dy javë më vonë',
    lines: [
      { who: 'elira', text: 'Më kanë ofruar një punë në një televizion. Më shumë para, më pak guxim.' },
      { who: 'beni', text: 'Do ta marrësh?' },
      { who: 'elira', text: 'Nëse e marr, ky dosje mbyllet. Nëse nuk e marr, ndoshta më mbyllin mua.' },
      { who: 'beni', text: 'Atëherë mos e merr.' },
      { who: 'elira', text: 'E lehtë të thuash ti. Ti nuk ke karrierë për të humbur.' },
      { who: 'narr', text: 'Heshtja zgjat më shumë se duhet.' }
    ]
  },
  zeka_1: {
    bg: 'police', place: 'Korridori i Drejtorisë',
    lines: [
      { who: 'zeka', text: 'Kam dy fëmijë në shkollë private. E di sa kushton? As unë nuk e di, se e paguan dikush tjetër.' },
      { who: 'beni', text: 'Kjo nuk është justifikim.' },
      { who: 'zeka', text: 'Jo. Është arsyeja. Justifikimi e bën njeriu vetë, natën, kur nuk fle.' },
      { who: 'beni', text: 'Pse po më tregon?' },
      { who: 'zeka', text: 'Sepse ti je i pari që nuk më kërkoi asgjë. Kjo më shqetëson.' }
    ]
  },

  /* ---------------- Romance ---------------- */
  heart: {
    bg: 'street', place: 'Pas protestës · Ora njëmbëdhjetë',
    lines: [
      { who: 'narr', text: 'Të gjithë shkuan. Mbetën karriget plastike, një transparent i thyer dhe dy njerëz që nuk dinë si ta mbyllin natën.' },
      { who: 'drita', text: 'Nesër në shtatë. Mos u vono.' },
      { who: 'beni', text: 'Nuk vonohem.' },
      { who: 'drita', text: 'Vonoheshe gjithmonë.' },
      { who: 'narr', text: 'Elira të shkruan: «Nuk fle. Nëse je zgjuar, kam një pyetje.»' },
      { who: 'narr', text: 'Dy telefona, dy njerëz, një natë. Zgjidh kujt i përgjigjesh.', choices: [
        { text: 'Qëndro me Dritën.', note: 'Drita bëhet më shumë se aleate · +Mbështetje',
          fx: s => { s.pol.romance = 'drita'; addTrust('drita', 15); addTrust('elira', -6); s.pol.movement += 5; } },
        { text: 'Shko te Elira.', note: 'Elira bëhet më shumë se burim · +Skandal',
          fx: s => { s.pol.romance = 'elira'; addTrust('elira', 15); addTrust('drita', -6); s.pol.scandal += 5; } },
        { text: 'Mos u përgjigj askujt.', note: 'Asnjë favor · +Integritet',
          fx: s => { s.pol.romance = 'vetja'; s.pol.integrity += 4; } }
      ] }
    ]
  },

  /* ---------------- Fundi ---------------- */
  end_reform: {
    bg: 'parliament', place: 'Pas votimit · Sheshi',
    lines: [
      { who: 'narr', text: 'Zgjedhjet e parakohshme u caktuan për në prill. Mara doli nga salla pa folur me askënd.' },
      { who: 'drita', text: 'Nuk e fituam. Vetëm e ndalëm.' },
      { who: 'beni', text: 'Mjafton për një prill.' },
      { who: 'noni', text: 'Kafja mbetet. Tavolina mbetet. Ti më nuk mbetesh gjatë.' },
      { who: 'narr', text: 'Qyteti nuk u pastrua. Vetëm u hap një dritare, dhe dikush e mbajti hapur.' }
    ]
  },
  end_iron: {
    bg: 'street', place: 'Pas votimit · Ora tre',
    lines: [
      { who: 'narr', text: 'Qeveria ra. Por rruga mësoi se trysnia punon më shpejt se ligji.' },
      { who: 'zeka', text: 'Ke marrë gjithçka që doje. Tani kush e mban qytetin?' },
      { who: 'beni', text: 'Kush e mbante më parë?' },
      { who: 'narr', text: 'Askush nuk përgjigjet. Diku, një transparent i ri po shtypet për nesër.' }
    ]
  }
};

/* ------------------------------------------------------------------ */
/*  Shënime për profil-in e personazhit (vizatimi)                     */
/* ------------------------------------------------------------------ */
D.avatars = {
  noni:  { skin: '#d8a982', hair: '#cfd2d6', shirt: '#6f5a44', accent: '#c9903f', glasses: true },
  drita: { skin: '#c9926b', hair: '#2c1d15', shirt: '#8c2430', accent: '#d14a52', jacket: true },
  elira: { skin: '#e0b894', hair: '#4a2f22', shirt: '#2c3f52', accent: '#5f9fd8', glasses: true },
  zeka:  { skin: '#c9a183', hair: '#3a3a3a', shirt: '#2f3a46', accent: '#7c8b9c', uniform: true },
  mara:  { skin: '#d8b291', hair: '#8a8378', shirt: '#2a2432', accent: '#9a6bd0', suit: true },
  kovaci:{ skin: '#d9b393', hair: '#5c3d2e', shirt: '#3a2c44', accent: '#b887ff', suit: true },
  beni:  { skin: '#d3a880', hair: '#231a14', shirt: '#1e1c1c', accent: '#c8102e', jacket: true }
};
