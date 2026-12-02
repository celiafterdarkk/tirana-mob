/* =====================================================================
   TIRANA MOB — Sistemet e lojës
   Ekonomia, ndërtimi, kërkimi, ekipi, fushata, harta, fisi, misionet.
   ===================================================================== */
'use strict';

const $ = id => document.getElementById(id);
const now = () => Date.now();
const HOUR = 3600000, MIN = 60000, DAY = 86400000;

/* ------------------------------------------------------------------ */
/*  Formatimi                                                          */
/* ------------------------------------------------------------------ */
function fmt(n) {
  n = Number(n) || 0;
  const neg = n < 0; n = Math.abs(n);
  let s;
  if (n < 10000) s = String(Math.floor(n));
  else if (n < 1e6) s = (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace('.0', '') + 'K';
  else if (n < 1e9) s = (n / 1e6).toFixed(n < 1e8 ? 1 : 0).replace('.0', '') + 'M';
  else s = (n / 1e9).toFixed(1).replace('.0', '') + 'B';
  return (neg ? '-' : '') + s;
}
function fmtT(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec >= 86400) return Math.floor(sec / 86400) + 'd ' + Math.floor(sec % 86400 / 3600) + 'o';
  if (sec >= 3600) return Math.floor(sec / 3600) + 'o ' + Math.floor(sec % 3600 / 60) + 'm';
  if (sec >= 60) return Math.floor(sec / 60) + 'm ' + (sec % 60) + 's';
  return sec + 's';
}
const fmtClock = ts => fmtT(Math.max(0, (ts - now()) / 1000));
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const RES_ORDER = ['cash', 'arms', 'cargo', 'metal'];
const RES_META = {};
D.res.forEach(r => RES_META[r.id] = r);

/* ------------------------------------------------------------------ */
/*  Gjendja                                                            */
/* ------------------------------------------------------------------ */
function freshState() {
  const b = {};
  D.bld.forEach(d => { b[d.id] = { l: d.start || 0, up: 0, dur: 0, store: 0 }; });
  const enf = {};
  D.enf.forEach(e => { enf[e.id] = { owned: false, shards: 0, lvl: 1, stars: 0 }; });
  const camp = { cleared: 0, chapter: 0, att: {}, attE: {}, elite: {} };
  const spots = D.spots.map(() => ({ until: 0 }));
  const kingpins = {};
  D.kingpins.forEach(k => { kingpins[k.id] = { hp: k.hp, hits: 0, until: now() + 6 * HOUR }; });
  return {
    v: 4,
    firstRun: true,
    family: D.world.familyDefault,
    created: now(),
    last: now(),
    res: { cash: 1600, arms: 360, cargo: 360, metal: 260, gold: 30 },
    b,
    queues: [null, null],
    research: {},
    rq: null,
    tp: { bruiser: [18, 0, 0, 0], marksman: [4, 0, 0, 0], driver: [1, 0, 0, 0], broker: [1, 0, 0, 0] },
    trq: null,
    enf,
    gear: [],
    uid: 1,
    camp,
    stamina: 30, staminaAt: now(),
    energy: 60, energyAt: now(),
    bruisers: { level: 1, attempts: 10, at: now() },
    kingpins,
    spots,
    marches: [],
    rivals: {},
    counter: 0,
    shield: now() + 2 * HOUR,
    faction: {
      name: D.world.familyDefault,
      joined: true,
      favor: 25,
      gift: 0,
      helps: 0,
      helpAt: 0,
      research: { power: 0, wealth: 0, speed: 0 }
    },
    daily: { date: todayKey(), stats: {}, claimed: {}, chests: {} },
    orders: { at: 0, list: [] },
    ach: {},
    ev: {},
    mail: [],
    login: { streak: 0, last: '', claimed: 0 },
    items: { crates: { common: 0, rare: 0, epic: 0, legendary: 0 }, speed: 0, dossier: 4 },
    stat: {
      claimed: 0, built: 0, trained: 0, campaignWins: 0, bruisers: 0, research: 0,
      produced: 0, rivalWins: 0, gathered: 0, kingpins: 0, kingpinHits: 0,
      cashEarned: 0, helps: 0, logins: 0, trades: 0, levels: 0, enforcers: 0, gear: 0,
      spins: 0, mails: 0, speedups: 0, shields: 0
    },
    direct: 0,
    xp: 0,
    hintSeen: 0,
    story: { ch: 0, done: {}, seen: {} },
    people: {
      noni: { trust: 6, giftAt: 0, talkAt: 0 },
      drita: { trust: 8, giftAt: 0, talkAt: 0 },
      elira: { trust: 4, giftAt: 0, talkAt: 0 },
      zeka: { trust: 0, giftAt: 0, talkAt: 0 }
    },
    pol: {
      heat: 0, movement: 0, integrity: 50, scandal: 0, stage: 0,
      bribes: 0, exposes: 0, protests: 0, raidAt: 0,
      romance: null, zekaChoice: null, lastAction: {}
    },
    settings: { sound: true, motion: true, confirm: true },
    pendingSheet: null
  };
}

let S = freshState();

function load() {
  let raw = null;
  try { raw = localStorage.getItem(D.saveKey); } catch (e) { }
  if (!raw) return;
  try {
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return;
    const base = freshState();
    // bashkim i cekët për objektet kryesore
    Object.assign(base, p);
    base.res = Object.assign({}, freshState().res, p.res || {});
    base.stat = Object.assign(freshState().stat, p.stat || {});
    base.settings = Object.assign(freshState().settings, p.settings || {});
    base.items = Object.assign(freshState().items, p.items || {});
    base.items.crates = Object.assign(freshState().items.crates, (p.items && p.items.crates) || {});
    base.faction = Object.assign(freshState().faction, p.faction || {});
    base.faction.research = Object.assign({ power: 0, wealth: 0, speed: 0 }, (p.faction && p.faction.research) || {});
    base.daily = Object.assign(freshState().daily, p.daily || {});
    base.login = Object.assign(freshState().login, p.login || {});
    base.bruisers = Object.assign(freshState().bruisers, p.bruisers || {});
    base.camp = Object.assign(freshState().camp, p.camp || {});
    base.camp.att = base.camp.att || {};
    base.camp.attE = base.camp.attE || {};
    base.enf = base.enf || {};
    const freshEnf = freshState().enf;
    for (const id of Object.keys(freshEnf)) {
      if (!base.enf[id]) base.enf[id] = freshEnf[id];
      else base.enf[id] = Object.assign({}, freshEnf[id], base.enf[id]);
    }
    base.queues = (p.queues && p.queues.length === 2) ? p.queues : [null, null];
    base.orders = Object.assign({ at: 0, list: [] }, p.orders || {});
    base.ev = p.ev || {};
    base.mail = p.mail || [];
    base.gear = p.gear || [];
    base.marches = p.marches || [];
    base.rivals = p.rivals || {};
    base.tp = Object.assign(freshState().tp, p.tp || {});
    base.kingpins = Object.assign(freshState().kingpins, p.kingpins || {});
    base.spots = (p.spots && p.spots.length === D.spots.length) ? p.spots : freshState().spots;
    base.story = Object.assign({ ch: 0, done: {}, seen: {} }, p.story || {});
    base.story.done = base.story.done || {};
    base.story.seen = base.story.seen || {};
    base.people = Object.assign(freshState().people, p.people || {});
    for (const id of ['noni', 'drita', 'elira', 'zeka']) {
      base.people[id] = Object.assign({ trust: 0, giftAt: 0, talkAt: 0 }, base.people[id] || {});
    }
    base.pol = Object.assign(freshState().pol, p.pol || {});
    base.pol.lastAction = base.pol.lastAction || {};
    // ndërtesat
    for (const d of D.bld) {
      const src = p.b && p.b[d.id];
      if (src) base.b[d.id] = Object.assign({ l: d.start || 0, up: 0, dur: 0, store: 0 }, src);
    }
    base.firstRun = false;
    S = base;
  } catch (e) {
    console.warn('Ruajtja nuk u lexua:', e);
  }
}

function save() {
  try {
    S.last = now();
    localStorage.setItem(D.saveKey, JSON.stringify(S));
  } catch (e) { }
}
let saveAt = 0;
function saveThrottled() { if (now() - saveAt > 4000) { saveAt = now(); save(); } }

/* ------------------------------------------------------------------ */
/*  Nivel, përvojë, ndikim                                             */
/* ------------------------------------------------------------------ */
const xpForLevel = l => Math.floor(80 * Math.pow(l - 1, 1.65));
function level() { return Math.floor(Math.pow(S.xp / 80, 1 / 1.65)) + 1; }
function levelProgress() {
  const l = level();
  const a = xpForLevel(l), b = xpForLevel(l + 1);
  return { level: l, cur: S.xp - a, need: Math.max(1, b - a), pct: clamp((S.xp - a) / Math.max(1, b - a) * 100, 0, 100) };
}
function addXp(n) {
  n = Math.round(n * (1 + bns().xp));
  S.xp += n;
  if (n > 0) stat('xp', n);
}

function bonusTable() {
  const b = {
    prodAll: 0, prodCash: 0, prodArms: 0, prodCargo: 0, prodMetal: 0,
    storage: 0, assocPow: 0, infl: 0, trainSpeed: 0, kingpinDmg: 0,
    buildSpeed: 0, bldInfl: 0, defend: 0, resSpeed: 0, favor: 0,
    marchSpeed: 0, loot: 0, xp: 0, campaignPow: 0
  };
  for (const r of D.research) {
    const lv = S.research[r.id] || 0;
    if (lv) b[r.fx] = (b[r.fx] || 0) + r.val * lv;
  }
  for (const e of D.enf) {
    const st = S.enf[e.id];
    if (st && st.owned) b[e.pass.fx] = (b[e.pass.fx] || 0) + e.pass.val;
  }
  const fr = S.faction.research;
  b.assocPow += (fr.power || 0) * 0.03;
  b.prodAll += (fr.wealth || 0) * 0.03;
  b.buildSpeed += (fr.speed || 0) * 0.03;
  for (const ev of D.events) {
    const st = S.ev[ev.id];
    if (st && st.until > now()) b[ev.fx] = (b[ev.fx] || 0) + ev.val;
  }
  // pasivet e njerëzve
  for (const p of D.people) {
    if (!p.perk) continue;
    const ps = S.people[p.id];
    if (!ps || ps.trust < p.perk.at) continue;
    if (['prodCash', 'prodArms', 'prodCargo', 'prodMetal', 'prodAll', 'assocPow', 'infl', 'buildSpeed', 'storage', 'defend', 'loot', 'xp'].includes(p.perk.fx)) {
      b[p.perk.fx] = (b[p.perk.fx] || 0) + p.perk.val;
    }
  }
  if (S.pol.romance === 'elira' || S.pol.romance === 'drita') b.prodAll += 0.05;
  return b;
}
function bns() { return bonusTable(); }

function assocCount(type) {
  return (S.tp[type] || []).reduce((a, b) => a + b, 0);
}
function squadSize() {
  return D.types.reduce((a, t) => a + assocCount(t.id), 0);
}
function assocPower() {
  let p = 0;
  for (const t of D.types) {
    const arr = S.tp[t.id] || [];
    for (let i = 0; i < 4; i++) p += arr[i] * t.power * D.tiers[i].mul;
  }
  return p;
}
function gearPowerOf(enfId) {
  let p = 0;
  for (const g of S.gear) if (g.owner === enfId) p += (D.gearRarity[g.rarity] || D.gearRarity[0]).power;
  return p;
}
function enforcerPower() {
  let p = 0;
  for (const e of D.enf) {
    const st = S.enf[e.id];
    if (st.owned) p += 16 + st.lvl * 6 + st.stars * 26 + gearPowerOf(e.id) * 0.8;
  }
  return p;
}
function squadPower() {
  return Math.floor((assocPower() * 1.15 + enforcerPower() * 0.7) * (1 + bns().assocPow));
}
function influence() {
  const b = bns();
  let lvSum = 0;
  for (const d of D.bld) lvSum += S.b[d.id].l;
  const bld = lvSum * 13 * (1 + b.bldInfl);
  const man = S.b.mansion.l * 22;
  return Math.floor((bld + man + assocPower() * 0.9 + enforcerPower() * 1.2) * (1 + b.infl));
}
function campaignInfluence() {
  return Math.floor(influence() * (1 + bns().campaignPow));
}
function statOf(k) { return S.stat[k] || 0; }

/* ------------------------------------------------------------------ */
/*  Prodhimi, magazinimi, mbledhja                                     */
/* ------------------------------------------------------------------ */
const isNight = () => { const h = new Date().getHours(); return h >= 22 || h < 6; };
const isUnlocked = id => {
  const d = D.bld.find(x => x.id === id);
  return d ? d.unlock <= S.b.mansion.l : false;
};
function storageCap() {
  return Math.floor((5200 + 3600 * S.b.warehouse.l + 1100 * S.b.mansion.l) * (1 + bns().storage));
}
function storageSafe() {
  return Math.floor(storageCap() * (0.30 + S.b.bunker.l * 0.02 + bns().defend));
}
function prodOf(id) {
  const def = D.bld.find(x => x.id === id);
  const out = { cash: 0, arms: 0, cargo: 0, metal: 0, total: 0 };
  const st = S.b[id];
  if (!def || !def.prod || !st || !st.l) return out;
  const b = bns();
  for (const k of Object.keys(def.prod)) {
    let v = def.prod[k] * st.l;
    const goods = (k === 'arms' || k === 'cargo') ? b.prodGoods : 0;
    v *= 1 + b.prodAll + goods + (b['prod' + k.charAt(0).toUpperCase() + k.slice(1)] || 0);
    if (def.night && isNight()) v *= 2;
    out[k] = v;
    out.total += v;
  }
  return out;
}
function storedOf(id) { return Math.max(0, Math.floor((S.b[id] && S.b[id].store) || 0)); }
function prodResource(id) {
  const p = prodOf(id);
  for (const k of RES_ORDER) if (p[k] > 0) return k;
  return null;
}
const storeCapFor = id => {
  const p = prodOf(id);
  return Math.max(40, p.total * 8 * 3600);
};
function claimBuilding(id) {
  const st = S.b[id];
  if (!st) return 0;
  const k = prodResource(id);
  if (!k) return 0;
  const have = Math.floor(st.store);
  if (have < 1) return 0;
  const room = storageCap() - S.res[k];
  const take = Math.max(0, Math.min(have, room));
  if (take <= 0) return 0;
  st.store -= take;
  S.res[k] += take;
  stat('claimed', 1);
  stat('cashEarned', k === 'cash' ? take : 0);
  stat('produced', take);
  addXp(1);
  sfx('coin');
  return take;
}
function claimAll() {
  let totalTaken = 0, n = 0;
  for (const d of D.bld) if (d.prod && S.b[d.id].l) {
    const t = claimBuilding(d.id);
    if (t > 0) { totalTaken += t; n++; }
  }
  if (n) { toast('Mblodhe prodhimin nga ' + n + ' ndërtesa'); }
  else toast('Asgjë për të mbledhur. Prodhimi vazhdon.');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Kosto dhe ndërtim                                                  */
/* ------------------------------------------------------------------ */
function costOf(id, lvl) {
  const d = D.bld.find(x => x.id === id);
  const out = {};
  for (const k of Object.keys(d.base)) out[k] = Math.ceil(d.base[k] * Math.pow(1.62, lvl));
  return out;
}
function durOf(id, lvl) {
  const d = D.bld.find(x => x.id === id);
  return Math.max(4, Math.ceil(d.time * Math.pow(1.52, lvl) / (1 + bns().buildSpeed)));
}
function canAfford(c) {
  for (const k of Object.keys(c)) {
    if (!(k in S.res)) continue;
    if ((S.res[k] || 0) < c[k]) return false;
  }
  return true;
}
function pay(c) {
  for (const k of Object.keys(c)) {
    if (!(k in S.res)) continue;
    S.res[k] -= c[k];
  }
}
function missing(c) {
  const out = [];
  for (const k of Object.keys(c)) {
    if (!(k in S.res)) continue;
    if ((S.res[k] || 0) < c[k]) out.push(RES_META[k].name);
  }
  return out;
}
function queueCount() { return S.b.mansion.l >= 2 ? 2 : 1; }
function activeQueues() { return S.queues.filter(Boolean).length; }
function queueOf(id) { return S.queues.findIndex(q => q && q.id === id); }
function upgradeBlock(id) {
  if (id !== 'mansion' && S.b[id].l >= S.b.mansion.l) return 'Kërkon Rezidencën nivel ' + (S.b[id].l + 1);
  if (id !== 'mansion' && S.b[id].l === 0 && !isUnlocked(id)) {
    const d = D.bld.find(x => x.id === id);
    return 'Hapet në Rezidencën nivel ' + d.unlock;
  }
  if (queueOf(id) >= 0) return 'Në ndërtim';
  if (activeQueues() >= queueCount()) return queueCount() === 1 ? 'Radha e dytë hapet në Rezidencën Nv 2' : 'Të dyja radhët janë të zëna';
  return null;
}
function startBuild(id) {
  const block = upgradeBlock(id);
  if (block) { toast(block); return false; }
  const st = S.b[id];
  const c = costOf(id, st.l);
  if (!canAfford(c)) { toast('Nuk mjaftojnë burimet: ' + missing(c).join(', ')); sfx('no'); return false; }
  pay(c);
  const qi = S.queues.findIndex(q => !q);
  const dur = durOf(id, st.l);
  const q = { id, from: st.l, start: now(), end: now() + dur * 1000, dur: dur * 1000, assist: 0 };
  S.queues[qi] = q;
  st.up = q.end; st.dur = q.dur;
  sfx('build');
  toast('Ndërtimi nisi: ' + D.bld.find(x => x.id === id).name);
  renderSheet(); renderHUD();
  return true;
}
function speedCost(ms) { return Math.max(1, Math.ceil(ms / 60000)); }
function speedUp(qi) {
  const q = S.queues[qi];
  if (!q) return;
  const left = q.end - now();
  if (left <= 0) return;
  const c = speedCost(left);
  if (S.res.gold < c) { toast('Duhen ' + c + ' diamante'); return; }
  S.res.gold -= c;
  q.end = now() + 800;
  stat('speedups');
  sfx('coin');
  renderSheet(); renderHUD();
}
function askHelp(qi) {
  const q = S.queues[qi];
  if (!q || q.assist) return;
  q.assist = 5;
  q.assistAt = now() + 1200;
  sfx('click');
  toast('Kërkuat ndihmë. Aleatët po vijnë…');
  renderSheet();
}
function useSpeedItem() {
  if (!S.items.speed) { toast('Nuk ke përshpejtues'); return; }
  const q = S.queues.find(x => x && x.end > now());
  if (!q) { toast('Asnjë ndërtim aktiv'); return; }
  S.items.speed = Math.max(0, S.items.speed - 3600);
  q.end = Math.max(now() + 800, q.end - 3600000);
  stat('speedups');
  toast('Përshpejtuesi u përdor: -1 orë');
  sfx('build');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Kërkimi                                                            */
/* ------------------------------------------------------------------ */
function researchLvl(id) { return S.research[id] || 0; }
function researchCost(def, lvl) {
  const out = {};
  for (const k of Object.keys(def.cost)) out[k] = Math.ceil(def.cost[k] * Math.pow(1.7, lvl));
  return out;
}
function researchDur(def, lvl) {
  return Math.max(8, Math.ceil(def.time * Math.pow(1.5, lvl) / (1 + bns().resSpeed)));
}
function researchBlock(id) {
  const def = D.research.find(r => r.id === id);
  if (!def) return 'I panjohur';
  if (S.rq) return 'Një kërkim është në proces';
  if (researchLvl(id) >= def.max) return 'Niveli maksimal';
  if (S.b.invest.l < 1) return 'Kërkon Qendrën e Investimeve';
  const maxByBuilding = Math.min(def.max, S.b.invest.l * 2);
  if (researchLvl(id) >= maxByBuilding) return 'Kërkon Qendrën e Investimeve Nv ' + Math.ceil((researchLvl(id) + 1) / 2);
  for (const k of Object.keys(def.req)) if (researchLvl(k) < def.req[k]) {
    const pre = D.research.find(r => r.id === k);
    return 'Kërkon ' + pre.name + ' Nv ' + def.req[k];
  }
  return null;
}
function startResearch(id) {
  const block = researchBlock(id);
  if (block) { toast(block); return; }
  const def = D.research.find(r => r.id === id);
  const lvl = researchLvl(id);
  const c = researchCost(def, lvl);
  if (!canAfford(c)) { toast('Nuk mjaftojnë burimet'); sfx('no'); return; }
  pay(c);
  const dur = researchDur(def, lvl);
  S.rq = { id, start: now(), end: now() + dur * 1000, dur: dur * 1000 };
  stat('research');
  sfx('build');
  toast('Kërkimi nisi: ' + def.name);
  renderSheet(); renderHUD();
}
function speedResearch() {
  if (!S.rq) return;
  const left = S.rq.end - now();
  const c = speedCost(left);
  if (S.res.gold < c) { toast('Duhen ' + c + ' diamante'); return; }
  S.res.gold -= c; S.rq.end = now() + 800;
  stat('speedups');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Rekrutët                                                           */
/* ------------------------------------------------------------------ */
const tierUnlock = t => [1, 4, 7, 10][t] || 99;
function trainCap() {
  const def = D.bld.find(b => b.id === 'camp');
  return (def && def.train ? def.train : 20) * Math.max(1, S.b.camp.l);
}
function trainCost(type, tier, n) {
  const def = D.types.find(t => t.id === type);
  const out = {};
  for (const k of Object.keys(def.train)) {
    if (k === 'time') continue;
    out[k] = Math.ceil(def.train[k] * n * (1 + tier * 0.95));
  }
  return out;
}
function trainDur(type, tier, n) {
  const def = D.types.find(t => t.id === type);
  return Math.max(4, Math.ceil(def.train.time * n * (1 + tier * 0.85) / (1 + bns().trainSpeed)));
}
function trainBlock(type, tier, n) {
  if (!S.b.camp.l) return 'Kërkon Kampin e Stërvitjes';
  if (S.trq) return 'Kampi është i zënë';
  if (tierUnlock(tier) > S.b.camp.l) return 'Kërkon Kampin Nv ' + tierUnlock(tier);
  if (assocCount(type) + n > trainCap()) return 'Kapaciteti: ' + assocCount(type) + '/' + trainCap();
  return null;
}
function train(type, tier, n) {
  const block = trainBlock(type, tier, n);
  if (block) { toast(block); sfx('no'); return; }
  const c = trainCost(type, tier, n);
  if (!canAfford(c)) { toast('Nuk mjaftojnë burimet'); sfx('no'); return; }
  pay(c);
  const dur = trainDur(type, tier, n);
  S.trq = { type, tier, n, start: now(), end: now() + dur * 1000, dur: dur * 1000 };
  sfx('build');
  toast(n + ' rekrutë në stërvitje');
  renderSheet(); renderHUD();
}
function speedTraining() {
  if (!S.trq) return;
  const left = S.trq.end - now();
  const c = speedCost(left);
  if (S.res.gold < c) { toast('Duhen ' + c + ' diamante'); return; }
  S.res.gold -= c; S.trq.end = now() + 800;
  stat('speedups');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Enforcëtorët                                                       */
/* ------------------------------------------------------------------ */
const enfDef = id => D.enf.find(e => e.id === id);
const rar = e => D.rarities[e.rarity] || D.rarities.rare;
function enfRecruitCost(id) {
  const e = enfDef(id);
  return Math.floor(rar(e).shards);
}
function recruitEnf(id) {
  const e = enfDef(id), st = S.enf[id];
  if (st.owned) return;
  const need = enfRecruitCost(id);
  if (st.shards < need) { toast('Duhen ' + (need - st.shards) + ' copëza të tjera'); return; }
  st.shards -= need;
  st.owned = true;
  stat('enforcers');
  addXp(40);
  sfx('win');
  View.celebrate();
  toast(e.name + ' iu bashkua familjes');
  renderSheet(); renderHUD();
}
function enfLevelCap(st) { return 20 + st.stars * 10; }
function enfLevelUp(id) {
  const st = S.enf[id];
  if (!st.owned) return;
  if (st.lvl >= enfLevelCap(st)) { toast('Arriti nivelin maksimal për këtë rang'); return; }
  if (S.items.dossier < 1) { toast('Nuk ke dosje'); return; }
  S.items.dossier--;
  st.lvl++;
  addXp(10);
  sfx('coin');
  renderSheet(); renderHUD();
}
function enfStarCost(id) {
  const st = S.enf[id], e = enfDef(id);
  return Math.ceil(rar(e).shards * (0.6 + st.stars * 0.55));
}
function enfStarUp(id) {
  const st = S.enf[id];
  if (!st.owned || st.stars >= 5) return;
  const c = enfStarCost(id);
  if (st.shards < c) { toast('Duhen ' + (c - st.shards) + ' copëza'); return; }
  st.shards -= c;
  st.stars++;
  addXp(30);
  sfx('win');
  View.celebrate();
  toast('U ngjit në ' + st.stars + ' yje');
  renderSheet(); renderHUD();
}
function addShards(id, n) {
  const st = S.enf[id];
  if (!st) return;
  st.shards += n;
  if (!st.owned && st.shards >= enfRecruitCost(id)) toast('Copëza të mjaftueshme për ' + enfDef(id).name);
}

/* ------------------------------------------------------------------ */
/*  Pajisje                                                            */
/* ------------------------------------------------------------------ */
const RARITY_KEYS = ['common', 'rare', 'epic', 'legendary'];
function gearName(slot, rarity) {
  const arr = D.gearNames[slot];
  return arr[Math.min(arr.length - 1, Math.max(0, rarity))];
}
function rollGear(forceRarity) {
  const slots = D.gearSlots;
  const slot = pick(slots).id;
  const r = forceRarity !== undefined ? forceRarity : (Math.random() < 0.55 ? 0 : Math.random() < 0.75 ? 1 : 2);
  const g = {
    uid: S.uid++,
    slot,
    rarity: r,
    name: gearName(slot, r),
    owner: null
  };
  S.gear.push(g);
  return g;
}
function equipGear(uid, enfId) {
  const g = S.gear.find(x => x.uid === uid);
  if (!g) return;
  const st = S.enf[enfId];
  if (!st || !st.owned) return;
  for (const other of S.gear) if (other.owner === enfId && other.slot === g.slot) other.owner = null;
  g.owner = enfId;
  sfx('click');
  renderSheet();
}
function unequipGear(uid) {
  const g = S.gear.find(x => x.uid === uid);
  if (g) g.owner = null;
  renderSheet();
}

/* ------------------------------------------------------------------ */
/*  Fushata                                                            */
/* ------------------------------------------------------------------ */
function stageAt(ch, st) { return D.campaign[ch] && D.campaign[ch].stages[st]; }
function campaignStageKey(ch, st, elite) { return (elite ? 'e' : 'c') + ch + 's' + st; }
function attemptsLeft(ch, st, elite) {
  const key = campaignStageKey(ch, st, elite);
  const max = elite ? 3 : 6;
  return Math.max(0, max - ((elite ? S.camp.attE : S.camp.att)[key] || 0));
}
function chapterCleared(ch) {
  return ch < S.camp.chapter || (ch === S.camp.chapter && S.camp.cleared >= 8);
}
function eliteUnlocked(ch) {
  return ch < S.camp.chapter;
}
function stageOpen(ch, st) {
  if (ch < S.camp.chapter) return true;
  if (ch > S.camp.chapter) return false;
  return st <= S.camp.cleared;
}
function winChance(ch, st, elite) {
  const def = stageAt(ch, st);
  const req = def.req * (elite ? 1.55 : 1);
  const infl = campaignInfluence();
  if (infl >= req) return 1;
  return clamp(Math.pow(infl / req, 2.1) * 0.85, 0.03, 0.85);
}
function fightStage(ch, st, elite) {
  if (!stageOpen(ch, st)) { toast('Kjo etapë është e mbyllur'); return; }
  if (elite && !eliteUnlocked(ch)) { toast('Përfundo kapitujt për të hapur eliten'); return; }
  const cost = elite ? 8 : 5;
  if (S.stamina < cost) { toast('Nuk ke staminë. Prit ose blej me diamante.'); return; }
  if (attemptsLeft(ch, st, elite) <= 0) { toast('Nuk ke tentativa të mbetura sot'); return; }
  const key = campaignStageKey(ch, st, elite);
  if (elite) S.camp.attE[key] = (S.camp.attE[key] || 0) + 1;
  else S.camp.att[key] = (S.camp.att[key] || 0) + 1;
  S.stamina -= cost;
  const chance = winChance(ch, st, elite);
  const def = stageAt(ch, st);
  const win = Math.random() < chance;
  const req = Math.round(def.req * (elite ? 1.55 : 1));
  if (!win) {
    sfx('lose');
    openBattleReport({
      title: 'Etapa ' + (st + 1) + ' · ' + def.name,
      win: false, mine: campaignInfluence(), theirs: req,
      rewards: [], losses: 'Askush nuk u lëndua. Fitorja nuk u arrit.',
      note: 'Përmirëso ndikimin dhe provo përsëri.'
    });
    renderSheet(); renderHUD();
    return;
  }
  const mul = elite ? 2 : 1;
  const cash = Math.round((def.cash || 0) * mul);
  const gainCash = Math.min(cash, Math.max(0, storageCap() - S.res.cash));
  S.res.cash += gainCash;
  stat('cashEarned', gainCash);
  if (def.shards) addShards(def.shards[0], def.shards[1] * mul);
  let crate = null;
  if (def.crate && !elite) {
    const prev = S.camp.cleared;
    if (ch === S.camp.chapter && st === prev) crate = def.crate;
  }
  if (crate) grantCrate(crate);
  addXp((def.xp || 20) * mul);
  stat('campaignWins');
  // progresi
  if (!elite && ch === S.camp.chapter && st === S.camp.cleared) {
    S.camp.cleared++;
    if (S.camp.cleared >= 8) {
      S.camp.chapter++;
      S.camp.cleared = 0;
      toast('Kapituj i ri u hap!');
    }
  }
  if (elite) S.camp.elite[key] = (S.camp.elite[key] || 0) + 1;
  sfx('win');
  openBattleReport({
    title: 'Etapa ' + (st + 1) + ' · ' + def.name + (elite ? ' (Elitë)' : ''),
    win: true, mine: campaignInfluence(), theirs: req,
    rewards: [
      { icon: '💵', text: '+' + fmt(gainCash) + ' lekë' },
      { icon: '📘', text: '+' + ((def.xp || 20) * mul) + ' përvojë' },
      { icon: '🧩', text: '+' + (def.shards ? def.shards[1] * mul : 0) + ' copëza ' + (def.shards ? enfDef(def.shards[0]).name : '') },
      crate ? { icon: '🎁', text: 'Kuti ' + crate } : null
    ].filter(Boolean),
    losses: 'Pa humbje.',
    note: elite ? 'Shpërblimet e eliten u dyfishuan.' : ''
  });
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Harta: zbulim, sulme, marshime                                     */
/* ------------------------------------------------------------------ */
function travelTime(kind, id) {
  const base = { rival: 70, spot: 55, kingpin: 45 }[kind] || 60;
  return Math.max(12, Math.round(base / (1 + bns().marchSpeed)));
}
function marchCount() { return S.marches.filter(m => m.kind !== 'return').length; }
function scoutedRival(id) {
  const r = S.rivals[id];
  return r && r.scout && now() - r.scout < 10 * MIN;
}
function scoutRival(id) {
  if (S.stamina < 2) { toast('Duhen 2 staminë'); return; }
  S.stamina -= 2;
  S.rivals[id] = S.rivals[id] || {};
  S.rivals[id].scout = now();
  S.shield = 0;
  addXp(6);
  sfx('click');
  toast('Zbulimi përfundoi. Besa ra.');
  renderSheet(); renderHUD();
}
function attackRival(id) {
  if (marchCount() >= 2) { toast('Ke dy marshime aktive'); return; }
  const r = S.rivals[id] || {};
  if (r.cd && r.cd > now()) { toast('Ky territor po rikuperohet'); return; }
  const dist = D.rivals.find(x => x.id === id);
  const t = travelTime('rival', id);
  S.shield = 0;
  S.marches.push({
    kind: 'rival', id, phase: 'out', start: now(), end: now() + t * 1000,
    squad: squadPower(), scouted: !!scoutedRival(id), travel: t
  });
  sfx('click');
  toast('Ekipi u nis drejt ' + dist.name);
  closeSheet();
  renderHUD();
}
function resolveRival(m) {
  const def = D.rivals.find(x => x.id === m.id);
  if (!def) return null;
  const st = S.rivals[m.id] || (S.rivals[m.id] = {});
  const my = squadPower() * (m.scouted ? 1.08 : 1) * rnd(0.9, 1.1);
  const their = def.power * rnd(0.92, 1.1);
  const win = my >= their;
  let rewards = [], losses = '';
  if (win) {
    const loot = Math.round(def.loot * (1 + bns().loot) * rnd(0.85, 1.15));
    let taken = 0;
    for (const k of ['cash', 'arms', 'cargo']) {
      const gain = Math.min(Math.round(loot / 3), Math.max(0, storageCap() - S.res[k]));
      S.res[k] += gain;
      taken += gain;
    }
    S.res.metal = Math.min(storageCap(), S.res.metal + Math.round(loot / 8));
    stat('rivalWins');
    stat('cashEarned', Math.round(loot / 3));
    addXp(60);
    const sh = Math.random() < 0.5 ? 1 : 0;
    if (sh) addShards(pick(D.enf).id, 1);
    st.cd = now() + 120000;
    st.wins = (st.wins || 0) + 1;
    deathOfSquad(0.06);
    rewards = [
      { icon: '💵', text: '+' + fmt(taken) + ' plaçkë' },
      { icon: '📘', text: '+60 përvojë' }
    ];
    if (sh) rewards.push({ icon: '🧩', text: '+1 copëz' });
    losses = 'Humbëm ~6% të ekipit.';
    scheduleCounter();
  } else {
    deathOfSquad(0.22);
    st.cd = now() + 60000;
    losses = 'Humbëm ~22% të ekipit.';
    scheduleCounter();
  }
  sfx(win ? 'win' : 'lose');
  return {
    title: 'Sulm: ' + def.name, win, mine: Math.round(my), theirs: Math.round(their),
    rewards, losses, note: win ? 'Territori u plaçkit.' : 'Fuqia jote ishte e pamjaftueshme.'
  };
}
function deathOfSquad(frac) {
  for (const t of D.types) {
    const arr = S.tp[t.id];
    for (let i = 3; i >= 0; i--) {
      arr[i] = Math.max(0, Math.round(arr[i] * (1 - frac)));
    }
  }
}
function scheduleCounter() {
  if (S.shield > now()) return;
  if (Math.random() < 0.55) S.counter = now() + rnd(70, 150) * 1000;
}
function resolveCounter() {
  S.counter = 0;
  const safe = storageSafe();
  const lost = [];
  for (const k of ['cash', 'arms', 'cargo', 'metal']) {
    if (S.res[k] > safe) {
      const take = Math.floor((S.res[k] - safe) * rnd(0.06, 0.14));
      if (take > 0) { S.res[k] -= take; lost.push(RES_META[k].icon + fmt(take)); }
    }
  }
  if (lost.length) {
    addMail({
      from: 'Rojet e rezidencës',
      subject: 'Një çetë rivalësh trokiti natën',
      body: 'Dikush e shfrytëzoi mungesën e Besës. Humbëm ' + lost.join(' · ') + '. Mbaje Besën ose bunkerin gati.',
      items: {}
    });
    toast('U sulmuam! Humbëm ' + lost.join(' '));
    sfx('lose');
  }
}
function activeKingpin(id) {
  const k = D.kingpins.find(x => x.id === id);
  let st = S.kingpins[id];
  if (!st) st = S.kingpins[id] = { hp: k.hp, hits: 0, until: now() + 6 * HOUR };
  if (st.hp <= 0 && now() > st.until) { st.hp = k.hp; st.hits = 0; st.until = now() + 6 * HOUR; }
  return st;
}
function kingpinDamage(id) {
  const st = activeKingpin(id);
  const base = campaignInfluence() * 1.1 + squadPower() * 0.35;
  return Math.round(base * (1 + st.hits * 0.18) * (1 + bns().kingpinDmg) * rnd(0.92, 1.08));
}
function hitKingpin(id) {
  const k = D.kingpins.find(x => x.id === id);
  const st = activeKingpin(id);
  if (st.hp <= 0) { toast('Kjo kokë ka rënë. Prit ringjalljen.'); return; }
  if (S.energy < k.energy) { toast('Duhen ' + k.energy + ' energji'); return; }
  S.energy -= k.energy;
  st.hits++;
  const dmg = kingpinDamage(id);
  st.hp = Math.max(0, st.hp - dmg);
  stat('kingpinHits');
  addXp(8);
  sfx('click');
  if (st.hp <= 0) {
    S.res.cash = Math.min(storageCap(), S.res.cash + (k.rewards.cash || 0));
    if (k.rewards.cargo) S.res.cargo = Math.min(storageCap(), S.res.cargo + k.rewards.cargo);
    if (k.rewards.arms) S.res.arms = Math.min(storageCap(), S.res.arms + k.rewards.arms);
    if (k.rewards.metal) S.res.metal = Math.min(storageCap(), S.res.metal + k.rewards.metal);
    if (k.gold) S.res.gold += k.gold;
    if (k.shards) addShards(k.shards[0], k.shards[1]);
    stat('kingpins');
    stat('cashEarned', k.rewards.cash || 0);
    addXp(k.xp || 60);
    if (k.gold) { const extra = Math.random() < 0.5 ? 2 : 0; S.res.gold += extra; }
    st.until = now() + 6 * HOUR;
    sfx('win');
    openModal(`
      <div class="modal-head"><span class="modal-ic">${k.icon}</span><h2>${esc(k.name)} u fundos</h2></div>
      <p class="muted">${esc(k.text)}</p>
      <div class="reward-list">
        <div class="reward">💵 +${fmt(k.rewards.cash || 0)}</div>
        ${k.gold ? `<div class="reward">💎 +${k.gold}</div>` : ''}
        ${k.shards ? `<div class="reward">🧩 +${k.shards[1]} · ${esc(enfDef(k.shards[0]).name)}</div>` : ''}
        <div class="reward">📘 +${k.xp || 60}</div>
      </div>
      <p class="fine">Koka ringjallet pas 6 orësh.</p>
      <button class="btn gold wide" data-act="closeModal">Vazhdo</button>
    `);
  } else {
    toast('Goditje ' + fmt(dmg) + ' · ' + fmt(st.hp) + ' mbetur');
  }
  renderSheet(); renderHUD();
}
function marchSpot(id) {
  const idx = D.spots.findIndex(s => s.id === id);
  const spot = D.spots[idx];
  if (!spot) return;
  if (S.spots[idx].until > now()) { toast('Ekipi është ende atje'); return; }
  if (marchCount() >= 2) { toast('Ke dy marshime aktive'); return; }
  if (squadSize() < 20) { toast('Duhen të paktën 20 rekrutë'); return; }
  const t = travelTime('spot', id);
  S.marches.push({
    kind: 'spot', id, idx, phase: 'out', start: now(),
    end: now() + t * 1000, travel: t, gather: spot.duration * 1000
  });
  S.spots[idx].until = now() + (t * 2 + spot.duration) * 1000;
  sfx('click');
  toast('Ekipi u nis për ' + spot.name);
  closeSheet();
  renderHUD();
}
function resolveSpot(m) {
  const idx = D.spots.findIndex(s => s.id === m.id);
  const spot = D.spots[idx];
  if (!spot) return null;
  const k = spot.res;
  let amount;
  if (k === 'gold') amount = Math.max(1, Math.round(spot.yield * 8 * (1 + bns().loot * 0.5)));
  else amount = Math.round(spot.yield * 30 * (1 + bns().loot * 0.5));
  if (k === 'gold') S.res.gold += amount;
  else S.res[k] = Math.min(storageCap(), S.res[k] + amount);
  stat('gathered');
  addXp(18);
  sfx('coin');
  renderHUD();
  return { icon: RES_META[k].icon, amount };
}

/* ------------------------------------------------------------------ */
/*  Rrugaçët                                                            */
/* ------------------------------------------------------------------ */
function bruiserNeed() { return Math.floor(60 * Math.pow(1.55, S.bruisers.level - 1)); }
function fightBruiser() {
  if (S.bruisers.attempts < 1) { toast('Nuk ke tentativa. Rikthehen me kohë.'); return; }
  S.bruisers.attempts--;
  const need = bruiserNeed();
  const win = squadPower() >= need * rnd(0.88, 1.02);
  if (win) {
    const cash = Math.round(140 * S.bruisers.level * (1 + S.bruisers.level * 0.1));
    S.res.cash = Math.min(storageCap(), S.res.cash + cash);
    stat('cashEarned', cash);
    stat('bruisers');
    addXp(16 + S.bruisers.level * 2);
    const sh = Math.random() < 0.45;
    if (sh) addShards(pick(D.enf).id, 1);
    S.bruisers.level++;
    sfx('win');
    openBattleReport({
      title: 'Rrugaçët — niveli ' + (S.bruisers.level - 1),
      win: true, mine: squadPower(), theirs: need,
      rewards: [{ icon: '💵', text: '+' + fmt(cash) + ' lekë' }, { icon: '📘', text: '+ përvojë' }],
      losses: 'Pa humbje.', note: 'Niveli tjetër u hap.'
    });
  } else {
    sfx('lose');
    openBattleReport({
      title: 'Rrugaçët — niveli ' + S.bruisers.level,
      win: false, mine: squadPower(), theirs: need,
      rewards: [], losses: 'Ekipi u kthye me gërvishtje.', note: 'Stërvit më shumë rekrutë.'
    });
  }
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Fisi                                                               */
/* ------------------------------------------------------------------ */
function factionHelp() {
  if (now() - S.faction.helpAt < 60000) { toast('Prit një minutë para se të ndihmosh përsëri'); return; }
  S.faction.helpAt = now();
  const gain = Math.round((3 + researchLvl('diplo')) * (1 + bns().favor));
  S.faction.favor += gain;
  S.faction.helps++;
  S.faction.gift++;
  stat('helps');
  // aleatët ndihmojnë edhe ndërtimet e tua
  const q = S.queues.find(x => x && x.end > now());
  if (q) q.end = Math.max(now() + 600, q.end - 30000);
  sfx('coin');
  toast('+ ' + gain + ' nder · aleatët të shpejtuan ndërtimin');
  renderSheet(); renderHUD();
}
function claimFactionGift() {
  const tierIdx = D.giftTiers.findIndex((g, i) => S.faction.gift >= g.need && !S.faction['g' + i]);
  if (tierIdx < 0) { toast('Mblidh më shumë ndihma për dhuratën tjetër'); return; }
  const g = D.giftTiers[tierIdx];
  S.faction['g' + tierIdx] = 1;
  addRes({ cash: g.cash || 0, gold: g.gold || 0 });
  if (g.crate) grantCrate(g.crate);
  sfx('win');
  toast('Dhurata e fisit u mor');
  renderSheet(); renderHUD();
}
function factionGiftReset() {
  const all = D.giftTiers.every((g, i) => S.faction['g' + i]);
  if (all) {
    S.faction.gift = 0;
    D.giftTiers.forEach((g, i) => { S.faction['g' + i] = 0; });
  }
}
function factionResearchCost(node) {
  const lvl = S.faction.research[node] || 0;
  return { favor: 30 + lvl * 25, cash: 1200 * (lvl + 1), cargo: 260 * (lvl + 1), metal: lvl > 2 ? 300 * lvl : 0 };
}
function upgradeFactionResearch(node) {
  const lvl = S.faction.research[node] || 0;
  if (lvl >= 10) { toast('Niveli maksimal'); return; }
  const c = factionResearchCost(node);
  if (S.faction.favor < c.favor) { toast('Duhen ' + c.favor + ' nder'); return; }
  if (S.res.cash < c.cash || S.res.cargo < c.cargo || S.res.metal < c.metal) { toast('Nuk mjaftojnë burimet'); return; }
  S.faction.favor -= c.favor;
  S.res.cash -= c.cash; S.res.cargo -= c.cargo; S.res.metal -= Math.min(S.res.metal, c.metal);
  S.faction.research[node] = lvl + 1;
  sfx('win');
  toast('Kërkimi i fisit u përmirësua');
  renderSheet(); renderHUD();
}
function shopBuy(id) {
  const item = D.shop.find(s => s.id === id);
  if (!item) return;
  if (S.faction.favor < item.favor) { toast('Duhen ' + item.favor + ' nder'); return; }
  S.faction.favor -= item.favor;
  const g = item.give;
  if (g.gold) S.res.gold += g.gold;
  if (g.speed) S.items.speed += g.speed;
  if (g.shield) { S.shield = Math.max(now(), S.shield) + g.shield * 1000; stat('shields'); }
  if (g.stamina) S.stamina = Math.min(30, S.stamina + g.stamina);
  if (g.crate) grantCrate(g.crate);
  sfx('coin');
  toast(item.name + ' u ble');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Misionet                                                           */
/* ------------------------------------------------------------------ */
function orderDef(id) { return D.orders.find(o => o.id === id); }
function refreshOrders(force) {
  const due = !S.orders.at || now() >= S.orders.at;
  if (!force && !due && S.orders.list.length) return;
  const pool = D.orders.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  S.orders = {
    at: now() + 6 * HOUR,
    list: pool.map(o => ({ id: o.id, prog: 0, claimed: false }))
  };
}
function claimOrder(id) {
  refreshOrders();
  const o = S.orders.list.find(x => x.id === id);
  if (!o || o.claimed) return;
  const def = orderDef(id);
  if (o.prog < def.target) return;
  o.claimed = true;
  S.res.gold += def.gold;
  addXp(def.xp);
  sfx('win');
  toast('Porosia u përfundua: +' + def.gold + ' diamante');
  renderSheet(); renderHUD();
}
function dailyCount() {
  return D.daily.filter(d => S.daily.claimed[d.id] || (S.daily.stats[d.stat] || 0) >= d.target).length;
}
function claimDaily(id) {
  const def = D.daily.find(d => d.id === id);
  if (!def || S.daily.claimed[id]) return;
  const prog = S.daily.stats[def.stat] || 0;
  if (prog < def.target) return;
  S.daily.claimed[id] = true;
  S.res.gold += def.gold;
  addXp(def.xp);
  sfx('win');
  toast('Misioni ditor u mor: +' + def.gold + ' 💎');
  renderSheet(); renderHUD();
}
function claimDailyChest(at) {
  const chest = D.dailyChests.find(c => c.at === at);
  if (!chest || S.daily.chests[at]) return;
  if (dailyCount() < at) return;
  S.daily.chests[at] = true;
  addRes({ gold: chest.gold || 0, cash: chest.cash || 0 });
  if (chest.crate) grantCrate(chest.crate);
  sfx('win');
  toast('Arkë ditore u hap');
  renderSheet(); renderHUD();
}
function achTierClaimed(id) { return S.ach[id] || 0; }
function claimAch(id) {
  const def = D.ach.find(a => a.id === id);
  if (!def) return;
  const t = S.ach[id] || 0;
  if (t >= def.tiers.length) return;
  if (statOf(def.stat) < def.tiers[t]) return;
  S.ach[id] = t + 1;
  S.res.gold += def.gold[t];
  addXp(30 + t * 20);
  sfx('win');
  toast('Arritje: +' + def.gold[t] + ' diamante');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Evenimentet, posta, kutitë                                         */
/* ------------------------------------------------------------------ */
function ensureEvents() {
  for (const ev of D.events) {
    const st = S.ev[ev.id];
    if (!st || !st.until || st.until < now()) {
      S.ev[ev.id] = { until: now() + ev.days * DAY, prog: {}, claimed: {} };
    } else {
      st.prog = st.prog || {};
      st.claimed = st.claimed || {};
    }
  }
}
function activeEvents() {
  return D.events.filter(ev => S.ev[ev.id] && S.ev[ev.id].until > now());
}
function claimEventGoal(evId, i) {
  const ev = D.events.find(e => e.id === evId);
  const st = S.ev[evId];
  if (!ev || !st) return;
  const goal = ev.goals[i];
  if (!goal || st.claimed[i]) return;
  if ((st.prog[goal.stat] || 0) < goal.target) return;
  st.claimed[i] = true;
  S.res.gold += goal.gold;
  addXp(40);
  sfx('win');
  toast('Objektivi i evenimentit u mor: +' + goal.gold + ' 💎');
  renderSheet(); renderHUD();
}
function addMail(m) {
  const mail = {
    id: 'm' + now() + Math.floor(Math.random() * 1000),
    from: m.from || 'Familja',
    subject: m.subject || 'Mesazh',
    body: m.body || '',
    items: m.items || {},
    at: now(),
    read: false,
    claimed: !m.items || Object.keys(m.items).length === 0
  };
  S.mail.unshift(mail);
  if (S.mail.length > 40) S.mail.length = 40;
  S.stat.mails++;
  renderHUD();
  return mail;
}
function claimMail(id) {
  const m = S.mail.find(x => x.id === id);
  if (!m || m.claimed) return;
  m.claimed = true;
  addRes(m.items);
  for (const k of Object.keys(m.items)) {
    if (k === 'crate') grantCrate(m.items[k]);
    if (k === 'dossier') S.items.dossier += m.items[k];
    if (k === 'speed') S.items.speed += m.items[k];
    if (k === 'shield') S.shield = Math.max(S.shield, now()) + m.items[k] * 1000;
    if (k === 'stamina') S.stamina = Math.min(30, S.stamina + m.items[k]);
  }
  sfx('coin');
  toast('Shpërblimi u mor');
  renderSheet(); renderHUD();
}
function addRes(items) {
  for (const k of ['cash', 'arms', 'cargo', 'metal']) {
    if (items[k]) {
      S.res[k] = Math.min(storageCap(), S.res[k] + items[k]);
      if (k === 'cash') stat('cashEarned', items[k]);
    }
  }
  if (items.gold) S.res.gold += items.gold;
}
function grantCrate(type) { S.items.crates[type] = (S.items.crates[type] || 0) + 1; }
function openCrate(type) {
  if (!S.items.crates[type]) return;
  S.items.crates[type]--;
  const weights = {
    common: [0.64, 0.28, 0.07, 0.01],
    rare: [0.30, 0.50, 0.17, 0.03],
    epic: [0.07, 0.31, 0.47, 0.15],
    legendary: [0.0, 0.10, 0.48, 0.42]
  }[type] || [0.6, 0.3, 0.1, 0];
  let r = Math.random(), idx = 0, acc = 0;
  for (let i = 0; i < weights.length; i++) { acc += weights[i]; if (r <= acc) { idx = i; break; } idx = i; }
  const gear = rollGear(idx);
  const dossier = 1 + (idx >= 2 ? 1 : 0);
  S.items.dossier += dossier;
  const cash = Math.round([600, 1800, 5000, 12000][idx] * rnd(0.8, 1.2));
  addRes({ cash });
  if (Math.random() < 0.5) addShards(pick(D.enf).id, 1 + idx);
  stat('gear');
  sfx('win');
  const crateLabel = { common: 'e zakonshme', rare: 'e rrallë', epic: 'epike', legendary: 'legjendare' }[type] || type;
  openModal(`
    <div class="modal-head"><span class="modal-ic">🎁</span><h2>Kuti ${crateLabel}</h2></div>
    <div class="loot-row">
      <div class="loot-item" style="--rc:${D.gearRarity[idx].color}">
        <span>${D.gearSlots.find(s => s.id === gear.slot).icon}</span>
        <b>${esc(gear.name)}</b>
        <small>${D.gearRarity[idx].name} · ${D.gearSlots.find(s => s.id === gear.slot).name}</small>
      </div>
      <div class="loot-item"><span>📁</span><b>${dossier} dosje</b><small>Për nivel enforcëtorësh</small></div>
      <div class="loot-item"><span>💵</span><b>${fmt(cash)} lekë</b><small>Nga tregu i zi</small></div>
    </div>
    <button class="btn gold wide" data-act="closeModal">Në çantë</button>
  `);
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Tregu dhe kazinoja                                                 */
/* ------------------------------------------------------------------ */
const MARKET = [
  { id: 'm1', give: { cash: 900 }, get: { cargo: 520 }, name: 'Lekë → mallra' },
  { id: 'm2', give: { cargo: 600 }, get: { metal: 380 }, name: 'Mallra → metal' },
  { id: 'm3', give: { arms: 420 }, get: { cash: 1100 }, name: 'Armë → lekë' },
  { id: 'm4', give: { cash: 2600 }, get: { crate: 'rare' }, name: 'Kuti e rrallë' }
];
function doTrade(id) {
  const t = MARKET.find(x => x.id === id);
  if (!t) return;
  if (!canAfford(t.give)) { toast('Nuk mjaftojnë burimet'); return; }
  pay(t.give);
  if (t.get.crate) grantCrate(t.get.crate);
  addRes(t.get);
  stat('trades');
  addXp(12);
  sfx('coin');
  toast('Shkëmbimi u krye');
  renderSheet(); renderHUD();
}
function casinoBlock() {
  if (!S.b.casino.l) return 'Kërkon Kazinonë';
  const cd = (S.spinCd || 0) - now();
  if (cd > 0) return 'Prit ' + fmtT(cd / 1000);
  if (S.res.cash < 400) return 'Duhen 400 lekë';
  return null;
}
function spinCasino() {
  const block = casinoBlock();
  if (block) { toast(block); return; }
  S.res.cash -= 400;
  S.spinCd = now() + 4 * HOUR;
  stat('spins');
  const roll = Math.random();
  let html = '';
  if (roll < 0.42) {
    const cash = Math.round(rnd(600, 1800) * S.b.casino.l);
    addRes({ cash });
    html = `<div class="spin-result">💵 <b>${fmt(cash)} lekë</b><small>Fitoi tavolina</small></div>`;
  } else if (roll < 0.72) {
    const g = Math.round(rnd(1, 4));
    S.res.gold += g;
    html = `<div class="spin-result">💎 <b>${g} diamante</b><small>Jackpot i vogël</small></div>`;
  } else if (roll < 0.9) {
    const gear = rollGear(1 + (Math.random() < 0.3 ? 1 : 0));
    stat('gear');
    html = `<div class="spin-result">${D.gearSlots.find(s => s.id === gear.slot).icon} <b>${esc(gear.name)}</b><small>Pajisje e rrallë</small></div>`;
  } else {
    S.items.dossier += 3;
    html = `<div class="spin-result">📁 <b>3 dosje</b><small>Për enforcëtorët</small></div>`;
  }
  sfx('win');
  openModal(`
    <div class="modal-head"><span class="modal-ic">🎰</span><h2>Kazinoja</h2></div>
    <div class="slot-view"><span>🍒</span><span>🍋</span><span>🔔</span></div>
    ${html}
    <p class="fine">Tavolina rihapet pas 4 orësh.</p>
    <button class="btn gold wide" data-act="closeModal">Në qytet</button>
  `);
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Ditari i hyrjes                                                    */
/* ------------------------------------------------------------------ */
function loginAvailable() {
  if (S.login.streak >= 7 && S.login.last !== todayKey()) { S.login.streak = 0; S.login.last = ''; }
  return S.login.last !== todayKey() && S.login.streak < 7;
}
function claimLogin() {
  if (!loginAvailable()) { toast('E morët shpërblimin e ditës'); return; }
  const idx = Math.min(6, S.login.streak);
  const r = D.login[idx];
  S.login.streak++;
  S.login.last = todayKey();
  S.login.claimed = S.login.streak;
  S.res.gold += r.gold || 0;
  addRes({ cash: r.cash || 0, arms: r.arms || 0, cargo: r.cargo || 0 });
  if (r.crate) grantCrate(r.crate);
  stat('logins');
  addXp(30);
  sfx('win');
  View.celebrate();
  toast('Dita ' + (idx + 1) + ' u mor');
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Urdhrat                                                            */
/* ------------------------------------------------------------------ */
function currentDirective() { return D.directives[S.direct] || null; }
function claimDirective() {
  const d = currentDirective();
  if (!d) return;
  if (!d.check(S)) { toast('Objektivi nuk është plotësuar'); return; }
  S.res.gold += d.gold;
  addRes({ cash: d.cash });
  addXp(50);
  S.direct++;
  sfx('win');
  View.celebrate();
  toast('Urdhri u plotësua: +' + d.gold + ' 💎');
  if (S.direct >= D.directives.length) addMail({ from: 'Këshilli', subject: 'Tirana është e jona', body: 'Urdhrat e familjes u plotësuan. Tani ndërto perandorinë tënde.' });
  renderSheet(); renderHUD();
}

/* ------------------------------------------------------------------ */
/*  Statistikat                                                        */
/* ------------------------------------------------------------------ */
function stat(k, n) {
  n = n === undefined ? 1 : n;
  if (!n) return;
  S.stat[k] = (S.stat[k] || 0) + n;
  if (S.daily.date !== todayKey()) resetDaily();
  S.daily.stats[k] = (S.daily.stats[k] || 0) + n;
  refreshOrders();
  for (const o of S.orders.list) {
    const def = orderDef(o.id);
    if (def && def.stat === k && !o.claimed) o.prog = Math.min(def.target, (o.prog || 0) + n);
  }
  for (const ev of D.events) {
    const st = S.ev[ev.id];
    if (st && st.until > now() && st.prog) st.prog[k] = (st.prog[k] || 0) + n;
  }
}
function resetDaily() {
  S.daily = { date: todayKey(), stats: {}, claimed: {}, chests: {} };
  S.camp.att = {};
  S.camp.attE = {};
}
function rollDay() {
  if (S.daily.date !== todayKey()) resetDaily();
  // rikthimi i energjive ditore
  const d = new Date();
  const key = d.toDateString();
  if (S.dayKey !== key) {
    S.dayKey = key;
    if (S.login.last !== todayKey()) toast('Shpërblimi ditor i hyrjes është gati');
  }
}

/* ------------------------------------------------------------------ */
/*  Tik dhe progres pasiv                                              */
/* ------------------------------------------------------------------ */
function produce(dt) {
  for (const d of D.bld) {
    const st = S.b[d.id];
    if (!st || !st.l || !d.prod) continue;
    const p = prodOf(d.id);
    if (p.total <= 0) continue;
    const cap = storeCapFor(d.id);
    const before = st.store;
    st.store = Math.min(cap, st.store + p.total * dt);
    const delta = st.store - before;
    if (delta > 0.001) {
      // shpërndaj në burimin përkatës për statistika
      for (const k of RES_ORDER) if (p[k] > 0) { stat('produced', p[k] * dt); break; }
    }
  }
}
function completeBuilds() {
  for (let i = 0; i < S.queues.length; i++) {
    const q = S.queues[i];
    if (!q || q.end > now()) continue;
    const st = S.b[q.id];
    st.l++;
    st.up = 0; st.dur = 0;
    S.queues[i] = null;
    stat('built');
    stat('levels');
    addXp(18 + st.l * 4);
    sfx('build');
    const def = D.bld.find(d => d.id === q.id);
    toast(def.name + ' u përfundua · Nv ' + st.l);
    View.celebrate();
  }
}
function completeResearch() {
  if (!S.rq || S.rq.end > now()) return;
  S.research[S.rq.id] = (S.research[S.rq.id] || 0) + 1;
  const def = D.research.find(r => r.id === S.rq.id);
  S.rq = null;
  stat('research');
  addXp(45);
  sfx('win');
  toast('Kërkimi përfundoi: ' + (def ? def.name : '') + ' Nv ' + (S.research[def.id] || 1));
  View.celebrate();
}
function completeTraining() {
  if (!S.trq || S.trq.end > now()) return;
  const t = S.trq;
  if (!S.tp[t.type]) S.tp[t.type] = [0, 0, 0, 0];
  S.tp[t.type][t.tier] += t.n;
  S.trq = null;
  stat('trained', t.n);
  addXp(6 * t.n);
  sfx('win');
  toast(t.n + ' rekrutë janë gati');
}
function regen() {
  const t = now();
  const ds = (t - (S.staminaAt || t)) / 1000;
  if (ds > 0) {
    S.stamina = Math.min(30, S.stamina + ds / 45);
    S.staminaAt = t;
  }
  const de = (t - (S.energyAt || t)) / 1000;
  if (de > 0) {
    S.energy = Math.min(60, S.energy + de / 40);
    S.energyAt = t;
  }
  if (S.bruisers.attempts < 10) {
    const db = (t - (S.bruisers.at || t)) / 1000;
    if (db >= 7200) {
      const add = Math.floor(db / 7200);
      S.bruisers.attempts = Math.min(10, S.bruisers.attempts + add);
      S.bruisers.at = t;
    }
  } else S.bruisers.at = t;
}
function processMarches() {
  for (let i = S.marches.length - 1; i >= 0; i--) {
    const m = S.marches[i];
    if (m.end > now()) continue;
    if (m.phase === 'out') {
      if (m.kind === 'rival') {
        const rep = resolveRival(m);
        if (rep) {
          addMail({
            from: rep.win ? 'Ekipi i familjes' : 'Rojet e rezidencës',
            subject: (rep.win ? 'Fitore: ' : 'Humbje: ') + rep.title,
            body: rep.win ? 'Plaçka u soll në magazinë. ' + rep.losses : 'U kthyem pa plaçkë. ' + rep.losses,
            items: {}
          });
          if (!document.hidden) openBattleReport(rep);
        }
        S.marches.splice(i, 1);
      } else if (m.kind === 'spot') {
        m.phase = 'back';
        m.start = now();
        m.end = now() + m.travel * 1000;
        const idx = D.spots.findIndex(s => s.id === m.id);
        const spot = D.spots[idx];
        m.reward = resolveSpot(m);
        S.marches.splice(i, 1);
        S.marches.push({ kind: 'return', id: m.id, phase: 'back', start: m.start, end: m.end, reward: m.reward });
        // shëno pikën e lirë pas kthimit
        if (idx >= 0) S.spots[idx].until = m.end;
      }
    } else if (m.kind === 'return') {
      const reward = m.reward || { icon: '📦', amount: 0 };
      addMail({
        from: 'Ekipi i familjes',
        subject: 'Mblodhëm burime',
        body: 'Ekipi u kthye me ' + reward.icon + ' ' + fmt(reward.amount) + '.',
        items: {}
      });
      toast('Ekipi u kthye: ' + reward.icon + ' ' + fmt(reward.amount));
      S.marches.splice(i, 1);
    }
  }
}
function assistQueues() {
  for (const q of S.queues) {
    if (!q || !q.assist) continue;
    while (q.assist > 0 && q.assistAt <= now()) {
      q.end = Math.max(now() + 500, q.end - 60000);
      q.assist--;
      q.assistAt += 1400;
      S.faction.favor += 1;
      sfx('coin');
      toast('🤝 Aleati shkurtoi ndërtimin me 1 minutë');
      if (q.end <= now()) break;
    }
    if (q.assist <= 0) q.assist = 0;
  }
}
function tick() {
  rollDay();
  ensureEvents();
  refreshOrders();
  assistQueues();
  completeBuilds();
  completeResearch();
  completeTraining();
  produce(1);
  regen();
  for (const k of D.kingpins) activeKingpin(k.id);
  processMarches();
  decayPolitics(1);
  if (S.counter && now() >= S.counter) resolveCounter();
  factionGiftReset();
  renderHUD();
  saveThrottled();
  if (sheetName && !modalOpen) refreshSheet();
}
function catchUp(sec) {
  sec = clamp(sec, 0, 8 * 3600);
  if (sec < 5) return;
  produce(sec);
  completeBuilds();
  completeResearch();
  completeTraining();
  // energjitë
  S.stamina = Math.min(30, S.stamina + sec / 45);
  S.energy = Math.min(60, S.energy + sec / 40);
  if (S.bruisers.attempts < 10) S.bruisers.attempts = Math.min(10, S.bruisers.attempts + Math.floor(sec / 7200));
  // marshimet
  for (const m of S.marches) {
    if (m.end < now()) m.end = now() + 1000;
  }
  rollDay();
  ensureEvents();
  return sec;
}

/* ------------------------------------------------------------------ */
/*  Zëri                                                               */
/* ------------------------------------------------------------------ */
let AC = null;
function sfx(kind) {
  if (!S.settings.sound) return;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.connect(g); g.connect(AC.destination);
    const cfg = {
      click: { f: 420, d: 0.05, w: 'triangle', v: 0.03 },
      coin: { f: 780, d: 0.12, w: 'sine', v: 0.05 },
      build: { f: 220, d: 0.18, w: 'sawtooth', v: 0.03 },
      win: { f: 620, d: 0.30, w: 'sine', v: 0.06 },
      lose: { f: 180, d: 0.28, w: 'sawtooth', v: 0.04 },
      no: { f: 130, d: 0.12, w: 'square', v: 0.03 }
    }[kind] || { f: 400, d: 0.05, w: 'sine', v: 0.03 };
    o.type = cfg.w;
    o.frequency.setValueAtTime(cfg.f, t);
    if (kind === 'win') o.frequency.exponentialRampToValueAtTime(cfg.f * 1.7, t + cfg.d);
    if (kind === 'lose' || kind === 'no') o.frequency.exponentialRampToValueAtTime(cfg.f * 0.6, t + cfg.d);
    g.gain.setValueAtTime(cfg.v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + cfg.d);
    o.start(t); o.stop(t + cfg.d + 0.02);
  } catch (e) { }
}

/* ------------------------------------------------------------------ */
/*  Ikona për HUD                                                      */
/* ------------------------------------------------------------------ */
const RES_ICON = { cash: 'cash', arms: 'arms', cargo: 'cargo', metal: 'metal', gold: 'diamond' };
const BLD_ICON = {
  mansion: 'house', bank: 'cash', arms: 'arms', camp: 'tent', metal: 'factory',
  warehouse: 'cargo', cargo: 'cargo', garage: 'car', invest: 'flask',
  bunker: 'shield', kafe: 'coffee', market: 'bag', club: 'sparkles', casino: 'crown'
};

/* ------------------------------------------------------------------ */
/*  Politika                                                           */
/* ------------------------------------------------------------------ */
function polStage() {
  let out = D.pol.stages[0];
  for (const st of D.pol.stages) if (S.pol.movement >= st.at) out = st;
  return out;
}
function heatLabel() {
  const h = S.pol.heat;
  if (h >= 80) return 'Ata të kërkojnë';
  if (h >= 55) return 'Nën vëzhgim';
  if (h >= 25) return 'Me sy mbi ty';
  return 'I qetë';
}
function decayPolitics(dt) {
  if (S.pol.heat > 0) {
    const bonus = perkActive('zeka') ? 1.6 : 1;
    S.pol.heat = Math.max(0, S.pol.heat - 0.02 * bonus * dt);
  }
  if (S.pol.heat >= 70 && now() > (S.pol.raidAt || 0) && Math.random() < 0.0025 * dt) {
    policeRaid();
  }
}
function policeRaid() {
  S.pol.raidAt = now() + 120000;
  const loss = Math.floor(S.res.cash * 0.05);
  S.res.cash -= loss;
  S.pol.heat = Math.max(0, S.pol.heat - 22);
  addMail({
    from: 'Avokati i familjes',
    subject: 'Një bastisje në bulevard',
    body: 'Policia hyri në magazinë pa urdhër gjyqësor. Morën ' + fmt(loss) + ' lekë dhe dy kuti. Nuk lanë asnjë faturë.',
    items: {}
  });
  toast('Bastisje! Humbëm ' + fmt(loss) + ' lekë');
  sfx('lose');
}
function polActionState(a) {
  if (S.pol.stage >= 5) return { ok: false, why: 'Qeveria ra. Shiko epilogun.' };
  const last = S.pol.lastAction[a.id] || 0;
  const cd = (a.cd || 0) * 1000 - (now() - last);
  if (cd > 0) return { ok: false, why: 'Prit ' + fmtT(cd / 1000) };
  if (a.id === 'dossier') {
    if (trustOf('elira') < 20) return { ok: false, why: 'Kërkon besimin e Elirës (20)' };
    if (S.items.dossier < 1) return { ok: false, why: 'Kërkon 1 dosje' };
  }
  if (a.id === 'motion') {
    if (S.pol.movement < 70) return { ok: false, why: 'Duhen 70 mbështetje' };
    if (S.pol.scandal < 50) return { ok: false, why: 'Duhen 50 skandal' };
  }
  if (a.cost && !canAfford(a.cost)) return { ok: false, why: 'Nuk mjaftojnë burimet' };
  return { ok: true };
}
function doPolAction(id) {
  const a = D.pol.actions.find(x => x.id === id);
  if (!a) return false;
  const st = polActionState(a);
  if (!st.ok) { toast(st.why); sfx('no'); return false; }
  if (a.cost) pay(a.cost);
  S.pol.lastAction[id] = now();
  if (id === 'protest') {
    const bonus = perkActive('drita') ? 1.5 : 1;
    S.pol.movement = Math.min(100, S.pol.movement + Math.round(7 * bonus));
    S.pol.heat = Math.min(100, S.pol.heat + 7);
    S.pol.protests++;
    addXp(20);
  } else if (id === 'dossier') {
    const bonus = perkActive('elira') ? 1.5 : 1;
    S.items.dossier--;
    S.pol.exposes++;
    S.pol.scandal = Math.min(100, S.pol.scandal + Math.round(7 * bonus));
    S.pol.heat = Math.max(0, S.pol.heat - 12);
    addXp(30);
  } else if (id === 'bribe') {
    S.pol.heat = Math.max(0, S.pol.heat - 25);
    S.pol.integrity = Math.max(0, S.pol.integrity - 6);
    S.pol.bribes++;
    addXp(10);
  } else if (id === 'rally') {
    S.pol.movement = Math.min(100, S.pol.movement + 4);
    S.pol.integrity = Math.min(100, S.pol.integrity + 2);
    S.pol.heat = Math.min(100, S.pol.heat + 2);
    addXp(15);
  } else if (id === 'motion') {
    S.pol.stage = 5;
    S.pol.ending = S.pol.integrity >= 50 ? 'reform' : 'iron';
    addXp(400);
    sfx('win');
    renderHUD();
    return true;
  }
  sfx(id === 'bribe' ? 'coin' : 'click');
  renderHUD();
  return true;
}

/* ------------------------------------------------------------------ */
/*  Njerëzit                                                           */
/* ------------------------------------------------------------------ */
function trustOf(id) { return (S.people[id] && S.people[id].trust) || 0; }
function shortName(id) {
  const p = D.people.find(x => x.id === id);
  return p ? p.short : id;
}
function addTrust(id, n) {
  const p = S.people[id];
  if (!p) return;
  const before = p.trust;
  p.trust = clamp(p.trust + n, 0, 100);
  if (n > 0 && before < 100 && p.trust >= 100) toast('Besim i plotë me ' + shortName(id));
  renderHUD();
}
function perkActive(id) {
  const p = D.people.find(x => x.id === id);
  return !!(p && p.perk && trustOf(id) >= p.perk.at);
}
function trustLabel(v) {
  if (v >= 85) return 'Familje';
  if (v >= 60) return 'I afërt';
  if (v >= 35) return 'I besueshëm';
  if (v >= 15) return 'I njohur';
  return 'I huaj';
}
function giftCost(id) { return 900 + Math.round(trustOf(id) * 22); }
function talkState(id) {
  const p = S.people[id];
  if (!p) return { ok: false, why: 'I panjohur' };
  const cd = 40000 - (now() - (p.talkAt || 0));
  if (cd > 0) return { ok: false, why: 'Prit ' + fmtT(cd / 1000) };
  return { ok: true };
}
function talkTo(id) {
  const st = talkState(id);
  if (!st.ok) { toast(st.why); return null; }
  const p = S.people[id];
  p.talkAt = now();
  addTrust(id, 2 + Math.floor(Math.random() * 3));
  addXp(6);
  sfx('click');
  return npcScene(id);
}
function giveGift(id) {
  const p = S.people[id];
  if (!p) return false;
  const cd = 3 * HOUR - (now() - (p.giftAt || 0));
  if (cd > 0) { toast('Prit ' + fmtT(cd / 1000) + ' para dhuratës tjetër'); return false; }
  const c = giftCost(id);
  if (S.res.cash < c) { toast('Duhen ' + fmt(c) + ' lekë'); return false; }
  S.res.cash -= c;
  p.giftAt = now();
  addTrust(id, 7);
  addXp(15);
  sfx('coin');
  toast(shortName(id) + ': «Nuk duhej.»');
  return true;
}
function favorState(id) {
  const p = S.people[id];
  if (!p) return { ok: false, why: 'I panjohur' };
  if (trustOf(id) < 45) return { ok: false, why: 'Duhet besim 45' };
  const cd = 6 * HOUR - (now() - (p.favorAt || 0));
  if (cd > 0) return { ok: false, why: 'Prit ' + fmtT(cd / 1000) };
  return { ok: true };
}
function askFavor(id) {
  const st = favorState(id);
  if (!st.ok) { toast(st.why); return false; }
  const p = S.people[id];
  p.favorAt = now();
  if (id === 'noni') {
    const v = 2000 + trustOf(id) * 40;
    S.res.cash = Math.min(storageCap(), S.res.cash + v);
    toast('Noni dërgoi ' + fmt(v) + ' lekë nga arka e kafesë');
  } else if (id === 'drita') {
    S.pol.movement = Math.min(100, S.pol.movement + 7);
    toast('Drita mblodhi 7 mbështetje të reja');
  } else if (id === 'elira') {
    S.pol.scandal = Math.min(100, S.pol.scandal + 8);
    toast('Elira publikoi një dokument të ri');
  } else if (id === 'zeka') {
    S.pol.heat = Math.max(0, S.pol.heat - 18);
    toast('Zeka «humbi» dosjen endore');
  }
  addXp(25);
  sfx('win');
  renderHUD();
  return true;
}
const NPC_SCENES = {
  noni: [{ at: 12, id: 'noni_1' }, { at: 40, id: 'noni_2' }],
  drita: [{ at: 12, id: 'drita_1' }, { at: 38, id: 'drita_2' }],
  elira: [{ at: 12, id: 'elira_1' }, { at: 38, id: 'elira_2' }],
  zeka: [{ at: 12, id: 'zeka_1' }]
};
function npcScene(id) {
  const list = NPC_SCENES[id] || [];
  for (const s of list) {
    if (trustOf(id) >= s.at && !S.story.seen['dlg_' + s.id]) return s.id;
  }
  return null;
}
function romanceReady() {
  if (S.pol.romance) return null;
  if (S.pol.movement < 30) return null;
  if (trustOf('drita') >= 38 && trustOf('elira') >= 38 && !S.story.seen.dlg_heart) return 'heart';
  return null;
}

/* ------------------------------------------------------------------ */
/*  Historia                                                           */
/* ------------------------------------------------------------------ */
function currentChapter() { return D.chapters[S.story.ch] || null; }
function chapterReady() {
  const ch = currentChapter();
  return !!(ch && ch.check(S));
}
function chapterIntroSeen(id) { return !!S.story.seen['intro_' + id]; }
function markIntroSeen(id) { S.story.seen['intro_' + id] = 1; }
function completeChapter() {
  const ch = currentChapter();
  if (!ch || !ch.check(S)) return false;
  S.story.done[S.story.ch] = true;
  S.res.gold += ch.reward.gold || 0;
  addRes({ cash: ch.reward.cash || 0 });
  addXp(ch.reward.xp || 0);
  S.story.ch++;
  sfx('win');
  renderHUD();
  return true;
}

/* ------------------------------------------------------------------ */
/*  Toast                                                              */
/* ------------------------------------------------------------------ */
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ------------------------------------------------------------------ */
/*  HUD                                                                */
/* ------------------------------------------------------------------ */
function setText(id, v) { const e = $(id); if (e) e.textContent = v; }
function countClaimable() {
  let n = 0;
  for (const d of D.daily) {
    if (!S.daily.claimed[d.id] && (S.daily.stats[d.stat] || 0) >= d.target) n++;
  }
  for (const c of D.dailyChests) if (!S.daily.chests[c.at] && dailyCount() >= c.at) n++;
  for (const o of S.orders.list) {
    const def = orderDef(o.id);
    if (def && !o.claimed && o.prog >= def.target) n++;
  }
  for (const a of D.ach) {
    const t = S.ach[a.id] || 0;
    if (t < a.tiers.length && statOf(a.stat) >= a.tiers[t]) n++;
  }
  return n;
}
function countEventClaimable() {
  let n = 0;
  for (const ev of D.events) {
    const st = S.ev[ev.id];
    if (!st || st.until <= now()) continue;
    ev.goals.forEach((g, i) => { if (!st.claimed[i] && (st.prog[g.stat] || 0) >= g.target) n++; });
  }
  return n;
}
function renderHUD() {
  const lp = levelProgress();
  setText('hudLv', lp.level);
  setText('hudTitle', S.family);
  const xb = $('hudXp'); if (xb) xb.style.width = lp.pct + '%';
  setText('hudInfl', fmt(influence()) + ' ndikim');
  setText('hudStage', polStage().name);

  const resRow = $('resRow');
  if (resRow) {
    resRow.innerHTML = D.res.map(r =>
      `<div class="res-pill" style="--rc:${r.color}">${I(RES_ICON[r.id])}<b>${fmt(S.res[r.id])}</b></div>`
    ).join('');
  }

  setText('hudStamina', Math.floor(S.stamina));
  setText('hudEnergy', Math.floor(S.energy));
  const sh = Math.max(0, (S.shield - now()) / 1000);
  setText('hudShield', sh > 0 ? fmtT(sh) : '—');
  const sb = $('hudStaminaBar'); if (sb) sb.style.width = clamp(S.stamina / 30 * 100, 0, 100) + '%';
  const eb = $('hudEnergyBar'); if (eb) eb.style.width = clamp(S.energy / 60 * 100, 0, 100) + '%';
  const hb = $('hudHeatBar'); if (hb) hb.style.width = clamp(S.pol.heat, 0, 100) + '%';
  setText('hudHeat', Math.round(S.pol.heat));
  const heatBtn = document.querySelector('.vital.heat');
  if (heatBtn) heatBtn.dataset.hot = S.pol.heat >= 65 ? '1' : '0';
  setText('hudLogin', loginAvailable() ? '!' : 'D' + Math.min(7, S.login.streak + 1));

  const badge = (id, n) => {
    const e = $(id); if (!e) return;
    e.textContent = n > 0 ? (n > 9 ? '9+' : n) : '';
    e.classList.toggle('on', n > 0);
  };
  badge('badgeMail', S.mail.filter(m => !m.read).length);
  badge('badgeTasks', countClaimable());
  badge('badgeEvents', countEventClaimable());

  const qBox = $('queues');
  if (qBox) {
    let html = '';
    S.queues.forEach((q, i) => {
      if (q) {
        const def = D.bld.find(d => d.id === q.id);
        html += `<button class="qchip live" data-act="openBuilding" data-id="${q.id}">
          <span class="qic">${I(BLD_ICON[q.id] || 'hammer')}</span><span class="qt">${def.name}</span><span class="qs">${fmtClock(q.end)}</span></button>`;
      } else if (i === 0 || S.b.mansion.l >= 2) {
        html += `<button class="qchip idle" data-act="openBuildMenu"><span class="qic">${I('hammer')}</span><span class="qt">Radhë e lirë</span><span class="qs">ndërto</span></button>`;
      } else {
        html += `<button class="qchip locked" data-act="toast" data-id="Radha e dytë hapet në Rezidencën Nv 2"><span class="qic">${I('lock')}</span><span class="qt">Radhë e dytë</span><span class="qs">Nv 2</span></button>`;
      }
    });
    if (S.rq) {
      const def = D.research.find(r => r.id === S.rq.id);
      html += `<button class="qchip live" data-act="openResearch"><span class="qic">${I('flask')}</span><span class="qt">${def.name}</span><span class="qs">${fmtClock(S.rq.end)}</span></button>`;
    }
    if (S.trq) {
      const t = D.types.find(x => x.id === S.trq.type);
      html += `<button class="qchip live" data-act="openTrain"><span class="qic">${I('crew')}</span><span class="qt">${S.trq.n} ${t.name}</span><span class="qs">${fmtClock(S.trq.end)}</span></button>`;
    }
    qBox.innerHTML = html;
  }

  const dir = $('directive');
  if (dir) {
    const d = currentDirective();
    if (!d) {
      dir.innerHTML = `<span class="dir-ic">${I('check')}</span><span class="dir-tx"><b>Urdhrat u plotësuan</b><small>Tirana është e jona.</small></span>`;
    } else {
      const ok = d.check(S);
      dir.innerHTML = `<span class="dir-ic">${I(ok ? 'check' : 'flag')}</span>
        <span class="dir-tx"><b>${esc(d.text)}</b><small>${ok ? 'Gati për t’u marrë' : 'Objektivi aktual'}</small></span>
        ${ok ? `<button class="btn sm gold" data-act="claimDirective">Merr</button>` : `<button class="btn sm ghost" data-act="openDirectives">Shiko</button>`}`;
    }
  }

  // karta e historisë
  const ch = D.chapters[S.story.ch];
  const chip = $('storyChip');
  if (chip) {
    if (ch) {
      const ready = ch.check(S);
      setText('scNo', ch.no);
      setText('scName', ch.name);
      setText('scGoal', ready ? 'Gati për të vazhduar' : ch.goal);
      chip.classList.toggle('ready', ready);
    } else {
      setText('scNo', '★');
      setText('scName', 'Epilogu');
      setText('scGoal', 'Qeveria ra. Shiko fundin.');
      chip.classList.add('ready');
    }
  }

  let any = 0;
  for (const bd of D.bld) if (bd.prod && S.b[bd.id].store >= 1) any++;
  const ca = $('claimAll');
  if (ca) ca.classList.toggle('ready', any > 0);
  const loginChip = $('loginChip');
  if (loginChip) loginChip.classList.toggle('ready', loginAvailable());
}
