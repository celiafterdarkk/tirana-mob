/* =====================================================================
   TIRANA MOB — Shtresa e përmbajtjes
   Të gjitha të dhënat statike. Balancimi është i lexueshëm qëllimisht,
   që loja të rregullohet pa prekur sistemet.
   ===================================================================== */
'use strict';

const D = {
  version: 4,
  saveKey: 'tirana-mob-v4',

  /* ---------------------------------------------------------------- */
  res: [
    { id: 'cash',  name: 'Lekë',     icon: '💵', color: '#f0c463' },
    { id: 'arms',  name: 'Armë',     icon: '🔫', color: '#c3a6ff' },
    { id: 'cargo', name: 'Mallra',   icon: '📦', color: '#68cfa6' },
    { id: 'metal', name: 'Metal',    icon: '🔩', color: '#a9bccf' },
    { id: 'gold',  name: 'Diamante', icon: '💎', color: '#7bd8ff' }
  ],
  resIndex: { cash: 0, arms: 1, cargo: 2, metal: 3, gold: 4 },

  /* ----------------------------------------------------------------
     Ndërtesat.
     plot   : cepi verior në rrjetën 15x15
     size   : zënia në katrorë
     unlock : niveli i Rezidencës që kërkohet
     base   : kosto e nivelit 1
     time   : kohë ndërtimi e nivelit 1 (sekonda)
     prod   : prodhim për sekondë në nivelin 1
     ---------------------------------------------------------------- */
  bld: [
    { id: 'mansion', name: 'Rezidenca', icon: '🏛️', plot: [6, 6], size: [3, 3], visual: 'mansion', max: 20,
      unlock: 0, start: 1, time: 90, base: { cash: 900, arms: 200, cargo: 200, metal: 120 },
      desc: 'Zemra e familjes. Çdo ndërtesë tjetër kufizohet nga niveli i Rezidencës. Çdo nivel shton ndikim, magazinim dhe hap mundësi të reja.',
      fame: 40 },

    { id: 'bank', name: 'Shtëpia e Parave', icon: '🏦', plot: [0, 0], size: [2, 2], visual: 'bank', max: 20,
      unlock: 0, start: 1, time: 30, base: { cash: 160, cargo: 40 }, prod: { cash: 9 },
      desc: 'Lekët e rrugës kthehen në lekë të pastër. Trokit flluskën mbi kasafortë për t’i mbledhur.' },

    { id: 'arms', name: 'Depoja e Armëve', icon: '🔫', plot: [2, 0], size: [2, 2], visual: 'arms', max: 20,
      unlock: 1, start: 1, time: 32, base: { cash: 150, metal: 30 }, prod: { arms: 3 },
      desc: 'Armë të shkurtra, pistoleta surplus dhe ndonjë granatë. Prodhon armë për stërvitje e për sulme.' },

    { id: 'camp', name: 'Kampi i Stërvitjes', icon: '🪖', plot: [10, 0], size: [2, 2], visual: 'camp', max: 20,
      unlock: 1, start: 1, time: 40, base: { cash: 240, cargo: 50 }, train: 20,
      desc: 'Djemtë e lagjes bëhen rekrutë. Çdo nivel shton kapacitetin për të katër llojet dhe hap nivele më të larta.' },

    { id: 'metal', name: 'Fonderi', icon: '🏭', plot: [12, 0], size: [2, 2], visual: 'metal', max: 20,
      unlock: 2, time: 62, base: { cash: 300, cargo: 90 }, prod: { metal: 2 },
      desc: 'Oborr me hekurishte dhe një furrë që s’fiket kurrë. Prodhon metalin e çdo përmirësimi serioz.' },

    { id: 'warehouse', name: 'Magazina', icon: '🏚️', plot: [0, 2], size: [2, 2], visual: 'warehouse', max: 20,
      unlock: 1, start: 1, time: 36, base: { cash: 190, cargo: 60 }, storage: 2600, safe: 900,
      desc: 'Ngrit kapacitetin e magazinimit për çdo burim dhe sasinë që rivalët nuk mund të grabisin.' },

    { id: 'cargo', name: 'Porti i Mallrave', icon: '📦', plot: [2, 2], size: [2, 2], visual: 'cargo', max: 20,
      unlock: 2, time: 48, base: { cash: 220, arms: 40 }, prod: { cargo: 3 },
      desc: 'Kontejnerë që nuk figurojnë në asnjë manifest. Prodhon mallra për ndërtim e tregti.' },

    { id: 'garage', name: 'Garazhi', icon: '🏎️', plot: [10, 2], size: [2, 2], visual: 'garage', max: 20,
      unlock: 3, time: 58, base: { cash: 340, metal: 90 }, squad: 8,
      desc: 'Makina, targa dhe shoferë. Rrit numrin e rekrutëve që mund të nisen dhe shkurton rrugën.' },

    { id: 'invest', name: 'Qendra e Investimeve', icon: '📈', plot: [12, 2], size: [2, 2], visual: 'invest', max: 20,
      unlock: 3, time: 70, base: { cash: 380, cargo: 110 }, research: 6,
      desc: 'Firma të pastra, tavolina kërkimi dhe nëpunës të blerë. Hap dhe përshpejton kërkimin.' },

    { id: 'bunker', name: 'Bunkeri', icon: '🚪', plot: [0, 10], size: [2, 2], visual: 'bunker', max: 20,
      unlock: 4, time: 78, base: { cash: 520, arms: 150 }, defend: 0.06,
      desc: 'Beton i derdhur dekada më parë, i ripërshtatur me dyer çeliku. Zvogëlon humbjet kur të sulmojnë.' },

    { id: 'kafe', name: 'Kafeneja', icon: '☕', plot: [2, 10], size: [2, 2], visual: 'kafe', max: 20,
      unlock: 4, time: 52, base: { cash: 300, cargo: 70 }, prod: { cash: 5 },
      desc: 'Kafe turke, tavolina plastike dhe gjithë lagja që di çdo gjë. Prodhon lekë dhe reputacion.' },

    { id: 'market', name: 'Tregu i Zi', icon: '🕶️', plot: [10, 10], size: [2, 2], visual: 'market', max: 20,
      unlock: 5, time: 95, base: { cash: 700, cargo: 170 }, trade: 1,
      desc: 'Shkëmbe tepricat me atë që të duhet vërtet, dhe shet kuti me pajisje të dyshimta.' },

    { id: 'club', name: 'Klubi i Natës', icon: '🎧', plot: [12, 10], size: [2, 2], visual: 'club', max: 20,
      unlock: 6, time: 120, base: { cash: 1100, cargo: 240, metal: 200 }, prod: { cash: 6 }, night: true,
      desc: 'Dhoma më e zhurmshme e qytetit. Ndërmjet 22:00 dhe 06:00 prodhimi i lekëve dyfishohet.' },

    { id: 'casino', name: 'Kazinoja', icon: '🎰', plot: [10, 12], size: [2, 2], visual: 'casino', max: 20,
      unlock: 8, time: 135, base: { cash: 1300, metal: 260, cargo: 260 }, spin: 4,
      desc: 'Tavolina të licencuara për vendime të këqija. Rrotullo çdo disa orë për lekë, diamante e pajisje.' }
  ],

  /* Zënie dekorative që nuk bëhen ndërtesa */
  decor: [
    { id: 'park1', plot: [0, 12], size: [2, 2], kind: 'park' },
    { id: 'park2', plot: [4, 2], size: [2, 2], kind: 'park' },
    { id: 'park3', plot: [10, 4], size: [2, 2], kind: 'park' },
    { id: 'park4', plot: [4, 10], size: [2, 2], kind: 'park' },
    { id: 'plaza1', plot: [6, 10], size: [3, 2], kind: 'plaza' },
    { id: 'monument', plot: [2, 12], size: [3, 2], kind: 'monument' },
    { id: 'plaza2', plot: [12, 12], size: [2, 2], kind: 'fountain' }
  ],

  /* ----------------------------------------------------------------
     Kërkimi. req = nivelet e nevojshme të kërkimeve të tjera.
     ---------------------------------------------------------------- */
  researchCats: [
    { id: 'biz', name: 'Biznes', icon: '💼', color: '#f0c463' },
    { id: 'muscle', name: 'Muskuj', icon: '🥊', color: '#ef7d6b' },
    { id: 'build', name: 'Ndërtim', icon: '🏗️', color: '#8fb3ff' },
    { id: 'city', name: 'Qytet', icon: '🎖️', color: '#a9e07d' }
  ],
  research: [
    { id: 'trade', cat: 'biz', name: 'Aftësi Tregtare', icon: '💱', max: 5, req: {}, cost: { cash: 450, cargo: 80 },
      time: 45, fx: 'prodAll', val: 0.15, desc: 'Gjithë prodhimi +15% për nivel.' },
    { id: 'logistics', cat: 'biz', name: 'Logjistikë', icon: '🚚', max: 5, req: { trade: 1 }, cost: { cash: 700, cargo: 160 },
      time: 70, fx: 'storage', val: 0.12, desc: 'Kapaciteti i magazinimit +12% për nivel.' },
    { id: 'smuggle', cat: 'biz', name: 'Rrugë Kontrabande', icon: '🛣️', max: 5, req: { trade: 2 }, cost: { cash: 1100, cargo: 300, metal: 80 },
      time: 110, fx: 'prodGoods', val: 0.10, desc: 'Prodhimi i armëve e mallrave +10% për nivel.' },
    { id: 'accounting', cat: 'biz', name: 'Kontabilitet', icon: '🧾', max: 5, req: { trade: 2 }, cost: { cash: 1300, cargo: 220 },
      time: 120, fx: 'prodCash', val: 0.10, desc: 'Prodhimi i lekëve +10% për nivel.' },

    { id: 'hood', cat: 'muscle', name: 'Stërvitje Rruge', icon: '🥊', max: 5, req: {}, cost: { cash: 500, arms: 100 },
      time: 50, fx: 'assocPow', val: 0.08, desc: 'Fuqia e rekrutëve +8% për nivel.' },
    { id: 'tactics', cat: 'muscle', name: 'Taktika Rruge', icon: '🧠', max: 5, req: { hood: 1 }, cost: { cash: 900, arms: 180 },
      time: 90, fx: 'infl', val: 0.06, desc: 'Ndikimi total +6% për nivel.' },
    { id: 'recruit', cat: 'muscle', name: 'Fushatë Rekrutimi', icon: '📣', max: 5, req: { hood: 2 }, cost: { cash: 1200, arms: 240, cargo: 120 },
      time: 115, fx: 'trainSpeed', val: 0.08, desc: 'Koha e stërvitjes -8% për nivel.' },
    { id: 'hunt', cat: 'muscle', name: 'Gjueti Kokash', icon: '🎯', max: 5, req: { tactics: 2 }, cost: { cash: 2000, arms: 400, metal: 150 },
      time: 170, fx: 'kingpinDmg', val: 0.15, desc: 'Dëmtimi ndaj kokave +15% për nivel.' },

    { id: 'mason', cat: 'build', name: 'Masoneri', icon: '🧱', max: 5, req: {}, cost: { cash: 420, cargo: 100, metal: 40 },
      time: 55, fx: 'buildSpeed', val: 0.06, desc: 'Koha e ndërtimit -6% për nivel.' },
    { id: 'arch', cat: 'build', name: 'Arkitekturë', icon: '📐', max: 5, req: { mason: 1 }, cost: { cash: 800, cargo: 180, metal: 100 },
      time: 95, fx: 'bldInfl', val: 0.10, desc: 'Ndikimi nga ndërtesat +10% për nivel.' },
    { id: 'fort', cat: 'build', name: 'Fortifikim', icon: '🛡️', max: 5, req: { mason: 2 }, cost: { cash: 1200, cargo: 260, metal: 200 },
      time: 130, fx: 'defend', val: 0.08, desc: 'Humbjet nga grabitja -8% për nivel.' },
    { id: 'eng', cat: 'build', name: 'Inxhinieri', icon: '⚙️', max: 5, req: { mason: 3 }, cost: { cash: 1800, cargo: 380, metal: 320 },
      time: 165, fx: 'resSpeed', val: 0.08, desc: 'Koha e kërkimit -8% për nivel.' },

    { id: 'diplo', cat: 'city', name: 'Diplomaci', icon: '🤝', max: 5, req: {}, cost: { cash: 600, cargo: 120 },
      time: 60, fx: 'favor', val: 0.20, desc: 'Nderi i fisit +20% për nivel.' },
    { id: 'recon', cat: 'city', name: 'Zbulim', icon: '🔭', max: 5, req: { diplo: 1 }, cost: { cash: 1000, arms: 160, cargo: 160 },
      time: 100, fx: 'marchSpeed', val: 0.10, desc: 'Koha e marshimit -10% për nivel.' },
    { id: 'extort', cat: 'city', name: 'Haraç', icon: '💰', max: 5, req: { diplo: 2 }, cost: { cash: 1600, arms: 300, metal: 140 },
      time: 140, fx: 'loot', val: 0.10, desc: 'Plaçka nga territoret rivale +10% për nivel.' },
    { id: 'fame', cat: 'city', name: 'Famë', icon: '⭐', max: 5, req: { recon: 1 }, cost: { cash: 2200, cargo: 400, metal: 260 },
      time: 180, fx: 'xp', val: 0.08, desc: 'Përvoja e fituar +8% për nivel.' }
  ],

  /* ---------------------------------------------------------------- */
  types: [
    { id: 'bruiser', name: 'Rrugaçë', icon: '🥊', power: 3.2, tier: 1,
      train: { time: 9, cash: 60, arms: 20 }, desc: 'Duar të rënda. Të fortë në sulme dhe në mbrojtje.' },
    { id: 'marksman', name: 'Snajperistë', icon: '🎯', power: 4.0, tier: 2,
      train: { time: 12, cash: 90, arms: 45 }, desc: 'Qitës në çati. Shumë efikasë ndaj kokave.' },
    { id: 'driver', name: 'Shoferë', icon: '🏎️', power: 3.0, tier: 3,
      train: { time: 16, cash: 130, arms: 60, cargo: 30 }, desc: 'Njerëz të timonit që shkurtojnë çdo marshim.' },
    { id: 'broker', name: 'Ndërmjetës', icon: '💼', power: 4.6, tier: 4,
      train: { time: 22, cash: 210, cargo: 90, metal: 30 }, desc: 'Para të pastra, marrëveshje të pista. Rrisin të ardhurat.' }
  ],
  tiers: [
    { name: 'Rrugë', mul: 1.0 },
    { name: 'I stërvitur', mul: 1.6 },
    { name: 'Elitë', mul: 2.6 },
    { name: 'Fantazmë', mul: 4.2 }
  ],

  /* ----------------------------------------------------------------
     Enforcëtorët: copëza për rekrutim, pastaj copëza për yje.
     ---------------------------------------------------------------- */
  enf: [
    { id: 'besnik', name: 'Besnik Kola', icon: '🕴️', role: 'bruiser', rarity: 'rare',
      pass: { fx: 'assocPow', val: 0.10 }, passText: 'Fuqia e rekrutëve +10%',
      bio: 'Enforcëtor i shkollës së vjetër: grushte dhe besnikëri.' },
    { id: 'ardita', name: 'Ardita Hoxha', icon: '👩‍💼', role: 'broker', rarity: 'rare',
      pass: { fx: 'prodCash', val: 0.12 }, passText: 'Prodhimi i lekëve +12%',
      bio: 'Kthen një klub nate në lavanderi me tre telefonata.' },
    { id: 'luan', name: 'Luan Dervishi', icon: '🧔', role: 'bruiser', rarity: 'epic',
      pass: { fx: 'prodArms', val: 0.12 }, passText: 'Prodhimi i armëve +12%',
      bio: 'Mban depon plot dhe fqinjët të qetë.' },
    { id: 'mira', name: 'Mira Shehu', icon: '💼', role: 'broker', rarity: 'epic',
      pass: { fx: 'prodCargo', val: 0.12 }, passText: 'Prodhimi i mallrave +12%',
      bio: 'Kontrata në port, pa pyetje, pa fatura.' },
    { id: 'gezim', name: 'Gezim Berisha', icon: '🎩', role: 'marksman', rarity: 'epic',
      pass: { fx: 'kingpinDmg', val: 0.15 }, passText: 'Dëmtimi ndaj kokave +15%',
      bio: 'Një goditje nga çatia, pastaj një drekë e gjatë.' },
    { id: 'sonila', name: 'Sonila Kelmendi', icon: '🕶️', role: 'driver', rarity: 'epic',
      pass: { fx: 'marchSpeed', val: 0.12 }, passText: 'Marshimi -12% kohë',
      bio: 'I di të gjitha rrugicat nga Kombinati në liqen.' },
    { id: 'endrit', name: 'Endrit Rama', icon: '🥊', role: 'bruiser', rarity: 'legendary',
      pass: { fx: 'campaignPow', val: 0.10 }, passText: 'Ndikimi në fushatë +10%',
      bio: 'Doli nga gjashtë vite burg me një plan.' },
    { id: 'elira', name: 'Elira Basha', icon: '🎯', role: 'marksman', rarity: 'legendary',
      pass: { fx: 'prodMetal', val: 0.14 }, passText: 'Prodhimi i metalit +14%',
      bio: 'Drejton hekurishtet dhe poligonin pas tyre.' },
    { id: 'dritan', name: 'Dritan Zeka', icon: '🏎️', role: 'driver', rarity: 'legendary',
      pass: { fx: 'loot', val: 0.12 }, passText: 'Plaçka nga rivalët +12%',
      bio: 'Dy makina, gjashtë targa, zero durim.' },
    { id: 'vesa', name: 'Vesa Gashi', icon: '💎', role: 'broker', rarity: 'legendary',
      pass: { fx: 'favor', val: 0.15 }, passText: 'Nderi i fisit +15%',
      bio: 'Rri në këshillin e familjes dhe numëron çdo nder.' }
  ],
  rarities: {
    rare: { name: 'I rrallë', color: '#5aa9ff', shards: 20 },
    epic: { name: 'Epik', color: '#b887ff', shards: 40 },
    legendary: { name: 'Legjendar', color: '#f0c463', shards: 70 }
  },

  /* ---------------------------------------------------------------- */
  gearSlots: [
    { id: 'weapon', name: 'Armë', icon: '🔪' },
    { id: 'armor', name: 'Jelek', icon: '🦺' },
    { id: 'boots', name: 'Këpucë', icon: '👟' },
    { id: 'ring', name: 'Unazë', icon: '💍' },
    { id: 'watch', name: 'Orë', icon: '⌚' },
    { id: 'car', name: 'Makinë', icon: '🚗' }
  ],
  gearNames: {
    weapon: ['Thikë xhepi', 'Kallash i shkurtër', 'Pistoletë me silenciator', 'AK i praruar'],
    armor: ['Xhaketë lëkure', 'Jelek antiplumb', 'Jelek taktik', 'Kostum me porosi'],
    boots: ['Atlete të vjetra', 'Këpucë me majë çeliku', 'Çizme garash', 'Mokasina lëkure'],
    ring: ['Unazë bronzi', 'Unazë argjendi', 'Unazë me rubin', 'Vula e familjes'],
    watch: ['Orë dixhitale', 'Kronograf çeliku', 'Orë zvicerane', 'Orë me diamante'],
    car: ['Hatchback i ndryshkur', 'Sedan i modifikuar', 'SUV i blinduar', 'Roadster klasik']
  },
  gearRarity: [
    { id: 'common', name: 'E zakonshme', color: '#9fb0c0', power: 8, mul: 1.0 },
    { id: 'rare', name: 'E rrallë', color: '#5aa9ff', power: 18, mul: 1.35 },
    { id: 'epic', name: 'Epike', color: '#b887ff', power: 36, mul: 1.8 },
    { id: 'legendary', name: 'Legjendare', color: '#f0c463', power: 70, mul: 2.4 }
  ],

  /* ----------------------------------------------------------------
     Fushata: 3 kapituj x 8 etapa.
     ---------------------------------------------------------------- */
  campaign: [
    {
      name: 'Kthimi në Bulevard', district: 'Qendra', color: '#d62828', icon: '🌆',
      stages: [
        { name: 'Kafja e këndit', req: 120, shards: ['besnik', 2], cash: 300, xp: 20 },
        { name: 'Klubi i vjetër', req: 180, shards: ['ardita', 2], cash: 420, xp: 24 },
        { name: 'Pazari i Ri', req: 260, shards: ['besnik', 3], cash: 560, xp: 28 },
        { name: 'Depoja e stacionit', req: 350, shards: ['luan', 3], cash: 760, xp: 32 },
        { name: 'Bulevardi', req: 450, shards: ['ardita', 3], cash: 980, xp: 36 },
        { name: 'Rruga e Kavajës', req: 570, shards: ['gezim', 4], cash: 1300, xp: 40 },
        { name: 'Ura e Lanës', req: 700, shards: ['mira', 4], cash: 1700, xp: 46 },
        { name: 'Piramida', req: 860, shards: ['endrit', 8], cash: 2300, xp: 60, crate: 'rare' }
      ]
    },
    {
      name: 'Beton dhe Lekë', district: 'Kombinati', color: '#5aa9ff', icon: '🏗️',
      stages: [
        { name: 'Porta e fonderisë', req: 1100, shards: ['elira', 4], cash: 3000, xp: 60 },
        { name: 'Oborri i vinçave', req: 1350, shards: ['sonila', 4], cash: 3500, xp: 66 },
        { name: 'Turni i natës', req: 1650, shards: ['luan', 5], cash: 4200, xp: 72 },
        { name: 'Peshorja', req: 2000, shards: ['mira', 5], cash: 4900, xp: 78 },
        { name: 'Selvia', req: 2350, shards: ['dritan', 5], cash: 5600, xp: 84 },
        { name: 'Blloku i ri', req: 2750, shards: ['gezim', 5], cash: 6500, xp: 90 },
        { name: 'Konvoji i gjatë', req: 3200, shards: ['vesa', 6], cash: 7400, xp: 96 },
        { name: 'Mbretërit e Kombinatit', req: 3700, shards: ['elira', 8], cash: 9000, xp: 120, crate: 'epic' }
      ]
    },
    {
      name: 'Liqeni dhe Mali', district: 'Liqeni', color: '#63cfa4', icon: '🏔️',
      stages: [
        { name: 'Skela e agimit', req: 4400, shards: ['sonila', 6], cash: 11000, xp: 130 },
        { name: 'Rruga e liqenit', req: 5200, shards: ['mira', 6], cash: 12500, xp: 140 },
        { name: 'Shtëpia e barkave', req: 6100, shards: ['dritan', 7], cash: 14500, xp: 150 },
        { name: 'Kthesat e Dajtit', req: 7200, shards: ['elira', 7], cash: 16500, xp: 160 },
        { name: 'Stacioni i teleferikut', req: 8400, shards: ['vesa', 8], cash: 19000, xp: 175 },
        { name: 'Portat e vilës', req: 9800, shards: ['endrit', 10], cash: 22000, xp: 190 },
        { name: 'Shiu i malit', req: 11500, shards: ['gezim', 10], cash: 26000, xp: 210 },
        { name: 'Maja', req: 13500, shards: ['vesa', 15], cash: 32000, xp: 260, crate: 'legendary' }
      ]
    }
  ],

  /* ----------------------------------------------------------------
     Harta
     ---------------------------------------------------------------- */
  rivals: [
    { id: 'pazari', name: 'Çeta e Pazarit', icon: '🏪', power: 600, loot: 900, x: 14, y: 72, color: '#ef7d6b' },
    { id: 'station', name: 'Mbretërit e Stacionit', icon: '🚉', power: 1600, loot: 2400, x: 28, y: 24, color: '#5aa9ff' },
    { id: 'kombinat', name: 'Ujqërit e Kombinatit', icon: '🐺', power: 3800, loot: 5800, x: 80, y: 16, color: '#a9bccf' },
    { id: 'lake', name: 'Sindikata e Liqenit', icon: '⛵', power: 7600, loot: 12000, x: 92, y: 58, color: '#63cfa4' },
    { id: 'dajti', name: 'Karteli i Dajtit', icon: '🏔️', power: 15000, loot: 26000, x: 54, y: 92, color: '#b887ff' },
    { id: 'pyramid', name: 'Rrethi i Piramidës', icon: '🔺', power: 28000, loot: 48000, x: 32, y: 56, color: '#f0c463' }
  ],
  kingpins: [
    { id: 'accountant', name: 'Kontabilisti', icon: '🧾', hp: 6000, energy: 10, gold: 6, xp: 90, x: 24, y: 40,
      rewards: { cash: 4200, cargo: 600 }, shards: ['mira', 3], color: '#5aa9ff',
      text: 'Mban librat për gjysmën e qytetit. Digji.' },
    { id: 'rider', name: 'Kalorësi i Hekurt', icon: '🏍️', hp: 14000, energy: 12, gold: 10, xp: 150, x: 72, y: 28,
      rewards: { cash: 9500, metal: 900 }, shards: ['dritan', 4], color: '#ef7d6b',
      text: 'Korrier që nuk ndalet dhe nuk flet.' },
    { id: 'matriarch', name: 'Matriarkia', icon: '👑', hp: 30000, energy: 14, gold: 16, xp: 220, x: 80, y: 82,
      rewards: { cash: 22000, arms: 1800 }, shards: ['vesa', 5], color: '#f0c463',
      text: 'Kontrollon veriun përmes tre nipërve dhe një noteri.' }
  ],
  spots: [
    { id: 'vault', name: 'Kasaforta private', icon: '🏦', res: 'cash', x: 8, y: 46, yield: 26, duration: 300 },
    { id: 'armory', name: 'Depo ushtarake', icon: '🔫', res: 'arms', x: 62, y: 8, yield: 9, duration: 300 },
    { id: 'depot', name: 'Depo doganore', icon: '📦', res: 'cargo', x: 94, y: 36, yield: 10, duration: 300 },
    { id: 'scrapyard', name: 'Hekurishte', icon: '🔩', res: 'metal', x: 82, y: 88, yield: 8, duration: 300 },
    { id: 'jeweler', name: 'Argjendaria', icon: '💎', res: 'gold', x: 12, y: 90, yield: 0.16, duration: 300 }
  ],

  /* ---------------------------------------------------------------- */
  daily: [
    { id: 'claim', name: 'Mblidh prodhimin', icon: '💵', stat: 'claimed', target: 10, gold: 3, xp: 20 },
    { id: 'up', name: 'Përfundo një ndërtim', icon: '🔨', stat: 'built', target: 2, gold: 4, xp: 30 },
    { id: 'train', name: 'Stërvit rekrutë', icon: '🪖', stat: 'trained', target: 30, gold: 4, xp: 30 },
    { id: 'camp', name: 'Fito beteja fushate', icon: '⚔️', stat: 'campaignWins', target: 2, gold: 5, xp: 40 },
    { id: 'bruiser', name: 'Mund rrugaçët', icon: '🥊', stat: 'bruisers', target: 3, gold: 4, xp: 30 },
    { id: 'research', name: 'Nis një kërkim', icon: '📈', stat: 'research', target: 1, gold: 4, xp: 25 }
  ],
  dailyChests: [
    { at: 3, gold: 8, cash: 1200 },
    { at: 6, gold: 20, cash: 4000, crate: 'rare' }
  ],
  orders: [
    { id: 'o1', name: 'Mbush magazinën', icon: '📦', stat: 'produced', target: 1200, gold: 5, xp: 50 },
    { id: 'o2', name: 'Trego praninë në rrugë', icon: '🥊', stat: 'bruisers', target: 5, gold: 6, xp: 60 },
    { id: 'o3', name: 'Merr një territor rival', icon: '🏴', stat: 'rivalWins', target: 1, gold: 8, xp: 80 },
    { id: 'o4', name: 'Mblidh në një pikë burimi', icon: '⛏️', stat: 'gathered', target: 2, gold: 6, xp: 60 },
    { id: 'o5', name: 'Stërvit ekipin', icon: '🪖', stat: 'trained', target: 60, gold: 6, xp: 60 }
  ],
  ach: [
    { id: 'a_build', name: 'Pronar tokash', icon: '🏗️', stat: 'levels', tiers: [25, 75, 150], gold: [6, 14, 30] },
    { id: 'a_cash', name: 'Bërës shiu', icon: '💵', stat: 'cashEarned', tiers: [20000, 150000, 900000], gold: [6, 14, 30] },
    { id: 'a_crew', name: 'Ushtria e lagjes', icon: '🪖', stat: 'trained', tiers: [100, 500, 2000], gold: [6, 14, 30] },
    { id: 'a_camp', name: 'Tur në qytet', icon: '⚔️', stat: 'campaignWins', tiers: [8, 16, 24], gold: [10, 20, 40] },
    { id: 'a_bruise', name: 'Derëtar', icon: '🥊', stat: 'bruisers', tiers: [10, 40, 120], gold: [8, 16, 34] },
    { id: 'a_king', name: 'Vrasës kokash', icon: '👑', stat: 'kingpins', tiers: [1, 5, 15], gold: [12, 24, 48] },
    { id: 'a_rival', name: 'Pushtues territori', icon: '🏴', stat: 'rivalWins', tiers: [2, 8, 20], gold: [10, 22, 44] },
    { id: 'a_research', name: 'Mendimtari', icon: '📈', stat: 'research', tiers: [4, 12, 24], gold: [8, 18, 36] },
    { id: 'a_enf', name: 'Portreti i familjes', icon: '🕴️', stat: 'enforcers', tiers: [3, 6, 10], gold: [10, 25, 50] },
    { id: 'a_gear', name: 'I veshur mirë', icon: '💍', stat: 'gear', tiers: [6, 18, 36], gold: [8, 16, 32] },
    { id: 'a_faction', name: 'Fqinj i mirë', icon: '🤝', stat: 'helps', tiers: [5, 25, 80], gold: [6, 16, 30] },
    { id: 'a_login', name: 'I besueshëm', icon: '📅', stat: 'logins', tiers: [3, 7, 14], gold: [6, 14, 30] }
  ],

  /* ----------------------------------------------------------------
     Evenimente me kohë.
     ---------------------------------------------------------------- */
  events: [
    { id: 'golden', name: 'Java e Artë', icon: '🌅', color: '#f0c463', days: 7,
      desc: 'Çdo ndërtesë prodhon +50% gjatë javës së dasmave dhe panairit.',
      fx: 'prodAll', val: 0.50,
      goals: [
        { stat: 'claimed', target: 20, gold: 6 },
        { stat: 'cashEarned', target: 40000, gold: 14 },
        { stat: 'campaignWins', target: 5, gold: 20 }
      ] },
    { id: 'hunt', name: 'Gjuetia e Kokave', icon: '🎯', color: '#ef7d6b', days: 3,
      desc: 'Kokat marrin +60% dëmtim dhe lëshojnë diamante shtesë.',
      fx: 'kingpinDmg', val: 0.60,
      goals: [
        { stat: 'kingpinHits', target: 5, gold: 8 },
        { stat: 'kingpins', target: 1, gold: 16 },
        { stat: 'kingpins', target: 3, gold: 30 }
      ] },
    { id: 'fair', name: 'Panaia e Tregut të Zi', icon: '🕶️', color: '#68cfa6', days: 4,
      desc: 'Shkëmbimet në Tregun e Zi paguajnë 30% më shumë dhe kutitë kushtojnë më pak.',
      fx: 'loot', val: 0.30,
      goals: [
        { stat: 'trades', target: 3, gold: 6 },
        { stat: 'gathered', target: 3, gold: 14 }
      ] },
    { id: 'dasma', name: 'Dasma e Madhe', icon: '💍', color: '#e8d7a8', days: 5,
      desc: 'Dasma e vitit në Tiranë. Zarfi mbusheshin vetë dhe fisit i shtohen dhurata.',
      fx: 'favor', val: 0.50,
      goals: [
        { stat: 'helps', target: 5, gold: 8 },
        { stat: 'trained', target: 80, gold: 14 },
        { stat: 'claimed', target: 30, gold: 22 }
      ] }
  ],

  /* ---------------------------------------------------------------- */
  login: [
    { day: 1, gold: 5, cash: 800 },
    { day: 2, gold: 8, cash: 1500, crate: 'common' },
    { day: 3, gold: 10, arms: 300 },
    { day: 4, gold: 12, cash: 4000, crate: 'rare' },
    { day: 5, gold: 15, cargo: 600 },
    { day: 6, gold: 20, cash: 8000, crate: 'epic' },
    { day: 7, gold: 40, cash: 20000, crate: 'legendary' }
  ],

  /* Dyqani i fisit, me nder */
  shop: [
    { id: 'speed', name: 'Përshpejtues 1 orë', icon: '⏩', favor: 30, give: { speed: 3600 } },
    { id: 'shield', name: 'Besa 2 orë', icon: '🛡️', favor: 45, give: { shield: 7200 } },
    { id: 'stamina', name: 'Mbush staminën', icon: '⚡', favor: 25, give: { stamina: 30 } },
    { id: 'crate', name: 'Kuti e rrallë', icon: '🎁', favor: 60, give: { crate: 'rare' } },
    { id: 'diamond', name: '15 diamante', icon: '💎', favor: 80, give: { gold: 15 } }
  ],

  giftTiers: [
    { need: 5, gold: 4, cash: 600 },
    { need: 10, gold: 8, cash: 1800, crate: 'common' },
    { need: 20, gold: 14, cash: 5000, crate: 'rare' }
  ],

  /* ----------------------------------------------------------------
     Urdhrat: kthimi i udhëhequr, objektiva origjinale.
     ---------------------------------------------------------------- */
  directives: [
    { text: 'Përmirëso Rezidencën në nivelin 2', check: s => s.b.mansion.l >= 2, gold: 8, cash: 500 },
    { text: 'Ndërto Portin e Mallrave', check: s => s.b.cargo.l >= 1, gold: 8, cash: 800 },
    { text: 'Stërvit 30 rekrutë', check: s => s.stat.trained >= 30, gold: 8, cash: 900 },
    { text: 'Kalo etapën 1 të fushatës', check: s => s.camp.cleared >= 1, gold: 10, cash: 1200 },
    { text: 'Ndërto Qendrën e Investimeve', check: s => s.b.invest.l >= 1, gold: 10, cash: 1500 },
    { text: 'Kërko Aftësi Tregtare', check: s => s.research.trade >= 1, gold: 10, cash: 1800 },
    { text: 'Rekruto një enforcëtor', check: s => s.enf.some(e => e.owned), gold: 12, cash: 2400 },
    { text: 'Arrij Rezidencën nivelin 4', check: s => s.b.mansion.l >= 4, gold: 12, cash: 3000 },
    { text: 'Mund një rrugaç', check: s => s.stat.bruisers >= 1, gold: 12, cash: 3600 },
    { text: 'Fund një kokë', check: s => s.stat.kingpins >= 1, gold: 16, cash: 6000 },
    { text: 'Fito një territor rival', check: s => s.stat.rivalWins >= 1, gold: 18, cash: 9000 },
    { text: 'Ndërto Klubin e Natës', check: s => s.b.club.l >= 1, gold: 25, cash: 20000 },
    { text: 'Kalo kapitujt 2 të fushatës', check: s => s.camp.chapter >= 2, gold: 30, cash: 30000 },
    { text: 'Arrij Rezidencën nivelin 10', check: s => s.b.mansion.l >= 10, gold: 40, cash: 60000 }
  ],

  /* Këshilla për kartën e nisjes */
  tips: [
    'Dy radhë ndërtimi janë më mirë se një. Mbaji të dyja të zëna.',
    'Çdo aleat shkurton një minutë ndërtimi. Kërko ndihmë sapo e nis.',
    'Kërkimi është i përhershëm. Prodhimi pret, bonuset jo.',
    'Zbulimi kushton më pak se një ekip i humbur. Kontrollo fuqinë para sulmit.',
    'Magazinimi kufizon sa mund të grabisin rivalët. Shpenzo atë që s’mund të mbrosh.',
    'Pasivet e enforcëtorëve vlejnë për gjithë familjen, jo vetëm për ekipin e tyre.',
    'Etapat elitë lëshojnë copëza më të rralla, por kushtojnë më shumë staminë.',
    'Besa bie sapo sulmon. Ndërto forcën para se ta heqësh.',
    'Pajisjet lëvizin mes enforcëtorëve. Armët më të mira te më i forti.',
    'Mblidh para se të mbyllësh lojën. Prodhimi ndalon në kapacitet.'
  ],

  /* ----------------------------------------------------------------
     Qyteti dhe harta — emra, lagje, pika referimi
     ---------------------------------------------------------------- */
  world: {
    city: 'Tirana',
    familyDefault: 'Fisi i Bulevardit',
    districts: [
      { name: 'QENDRA', x: 40, y: 38 },
      { name: 'BLLOKU', x: 68, y: 52 },
      { name: 'KOMBINATI', x: 76, y: 22 },
      { name: 'LAPRAKË', x: 50, y: 16 },
      { name: 'LIQENI', x: 86, y: 70 },
      { name: 'DAJTI', x: 66, y: 88 }
    ],
    landmarks: [
      { name: 'Kulla e Sahatit', icon: '🕰️' },
      { name: 'Piramida', icon: '🔺' },
      { name: 'Xhamia e Et’hem Beut', icon: '🕌' },
      { name: 'Katedralja', icon: '⛪' },
      { name: 'Liqeni Artificial', icon: '🌊' },
      { name: 'Mali i Dajtit', icon: '🏔️' }
    ]
  }
};
