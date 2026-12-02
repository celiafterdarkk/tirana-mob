/* =====================================================================
   TIRANA MOB — Ndërfaqja
   Ekranet, dialogët, portretet vektoriale dhe veprimet.
   ===================================================================== */
'use strict';

let sheetName = null, sheetArgs = {}, modalOpen = false, DLG = null;

const UI = {
  crewTab: 'enf', taskTab: 'daily', facTab: 'aid', invTab: 'crates',
  targetTab: 'rivals', campElite: false,
  trainTier: { bruiser: 0, marksman: 0, driver: 0, broker: 0 }, trainQty: 10
};

const ALLIES = [
  { name: 'Arben Kelmendi', power: 14200, on: true },
  { name: 'Dafina Prifti', power: 11800, on: true },
  { name: 'Ilir Dema', power: 9600, on: true },
  { name: 'Rina Kola', power: 8400, on: false },
  { name: 'Sokol Gashi', power: 7600, on: true },
  { name: 'Teuta Basha', power: 6900, on: false },
  { name: 'Valon Hoxha', power: 6100, on: true },
  { name: 'Njomza Berisha', power: 5400, on: true }
];

const FR_NODES = [
  { id: 'power', name: 'Fuqia e Fisit', icon: 'crew', desc: '+3% fuqi rekrutësh për nivel' },
  { id: 'wealth', name: 'Pasuria e Fisit', icon: 'cash', desc: '+3% prodhim për nivel' },
  { id: 'speed', name: 'Shpejtësia e Fisit', icon: 'bolt', desc: '-3% kohë ndërtimi për nivel' }
];

const CRATE_NAMES = { common: 'e zakonshme', rare: 'e rrallë', epic: 'epike', legendary: 'legjendare' };
const CRATE_COLORS = { common: '#9fb0c0', rare: '#5aa9ff', epic: '#b887ff', legendary: '#d9a83f' };
const RICON = { cash: 'cash', arms: 'arms', cargo: 'cargo', metal: 'metal', gold: 'diamond' };

const BD = id => D.bld.find(b => b.id === id);

function B(label, act, id, cls, dis, extra) {
  return '<button class="btn ' + (cls || '') + '" ' + (dis ? 'disabled' : '') + ' data-act="' + act + '" data-id="' + esc(id || '') + '" ' + (extra || '') + '>' + label + '</button>';
}
function tab(label, act, id, on) {
  return '<button class="tab ' + (on ? 'on' : '') + '" data-act="' + act + '" data-id="' + esc(id) + '">' + label + '</button>';
}
function costLine(c) {
  const parts = [];
  for (const k of Object.keys(c || {})) {
    if (!c[k] || !RES_META[k]) continue;
    parts.push('<span class="cost ' + (S.res[k] >= c[k] ? '' : 'no') + '">' + I(RICON[k]) + fmt(c[k]) + '</span>');
  }
  return '<div class="costs">' + parts.join('') + '</div>';
}
function bar(pct, color) {
  return '<div class="bar"><i style="width:' + clamp(pct, 0, 100) + '%;background:' + (color || 'var(--red)') + '"></i></div>';
}
function pips(n, max, color) {
  let h = '<div class="pips">';
  for (let i = 0; i < max; i++) h += '<i class="' + (i < n ? 'on' : '') + '" style="--pc:' + (color || 'var(--gold)') + '"></i>';
  return h + '</div>';
}
function empty(tx) { return '<div class="empty">' + tx + '</div>'; }
function lock(tx) { return '<div class="lock">' + I('lock') + '<span>' + tx + '</span></div>'; }
function fmtLeft(ts) { return fmtT(Math.max(0, (ts - now()) / 1000)); }
function H(icon, title, sub, tone) { return { icon: icon, title: title, sub: sub || '', tone: tone || 'var(--text)' }; }

/* ---------------------------- portrete ---------------------------- */
function portraitSVG(id) {
  const a = D.avatars[id] || D.avatars.beni;
  const p = D.people.find(x => x.id === id);
  const c = (p && p.color) || '#d81f38';
  const hair = a.shortHair
    ? '<path d="M33 36c0-11 7-18 17-18s17 7 17 18c0 2-.4 4-1 5-1-6-4-9-7-10-4 2-9 3-14 2-4 1-6 4-7 8-2-1-5-3-5-5z" fill="' + a.hair + '"/>'
    : '<path d="M32 40c-1-14 8-22 18-22s19 8 18 22c-2-3-3-7-3-9-3 3-8 4-15 4s-12-1-15-4c0 2-1 6-3 9z" fill="' + a.hair + '"/>';
  const glasses = a.glasses
    ? '<g stroke="#1b1715" stroke-width="1.6" fill="none" opacity=".85"><rect x="38.5" y="36.5" width="9" height="7" rx="2"/><rect x="52.5" y="36.5" width="9" height="7" rx="2"/><path d="M47.5 39.5h5"/></g>'
    : '';
  let clothes = '';
  if (a.uniform) clothes = '<path d="M38 70l12 7 12-7 4 3-16 9-16-9z" fill="#1b232d"/><path d="M44 71l6 4 6-4" stroke="#8fa0b2" stroke-width="1.4" fill="none"/>';
  else if (a.suit) clothes = '<path d="M50 74l-8 26h16z" fill="' + a.shirt + '"/><path d="M50 74l11 5-4 21z" fill="#00000055"/><path d="M50 74l-11 5 4 21z" fill="#00000055"/>';
  else if (a.jacket) clothes = '<path d="M50 73l-9 27h18z" fill="#14100f"/><path d="M50 73l9 6-3 21z" fill="#00000044"/>';
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<defs><linearGradient id="pg-' + id + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + c + '" stop-opacity=".34"/>' +
    '<stop offset="1" stop-color="' + c + '" stop-opacity=".04"/></linearGradient></defs>' +
    '<rect width="100" height="100" fill="url(#pg-' + id + ')"/>' +
    '<circle cx="50" cy="34" r="30" fill="' + c + '" opacity=".10"/>' +
    '<path d="M8 104c2-22 18-34 42-34s40 12 42 34z" fill="' + a.shirt + '"/>' +
    '<path d="M8 104c2-22 18-34 42-34s40 12 42 34z" fill="#000" opacity=".12"/>' + clothes +
    '<path d="M43 52h14v14c0 3-3 5-7 5s-7-2-7-5z" fill="' + a.skin + '"/>' +
    '<path d="M43 52h14v8c-4 3-10 3-14 0z" fill="#000" opacity=".10"/>' +
    '<ellipse cx="50" cy="38" rx="16" ry="18" fill="' + a.skin + '"/>' +
    '<ellipse cx="34.5" cy="40" rx="3" ry="4.4" fill="' + a.skin + '"/>' +
    '<ellipse cx="65.5" cy="40" rx="3" ry="4.4" fill="' + a.skin + '"/>' + hair +
    '<path d="M42 40.5c1.4-1.2 3.4-1.2 4.8 0" stroke="#241a15" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M53.2 40.5c1.4-1.2 3.4-1.2 4.8 0" stroke="#241a15" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="44.4" cy="44" r="1.5" fill="#221a17"/><circle cx="55.6" cy="44" r="1.5" fill="#221a17"/>' +
    '<path d="M47 49.5c2 1.3 4 1.3 6 0" stroke="#8c4b3f" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    glasses + '</svg>';
}
function portrait(id, cls) { return '<span class="portrait ' + (cls || '') + '">' + portraitSVG(id) + '</span>'; }

/* ---------------------------- panel ------------------------------- */
function openSheet(name, args) {
  sheetName = name; sheetArgs = args || {};
  const sh = $('sheet'); if (sh) sh.classList.add('open');
  const sc = $('scrim'); if (sc) sc.classList.add('open');
  document.body.classList.add('sheet-open');
  renderSheet(true);
}
function closeSheet() {
  sheetName = null; sheetArgs = {};
  const sh = $('sheet'); if (sh) sh.classList.remove('open');
  const sc = $('scrim'); if (sc) sc.classList.remove('open');
  document.body.classList.remove('sheet-open');
  if (window.View) View.clearSelect();
}
function renderSheet(resetScroll) {
  if (!sheetName) return;
  const fn = SHEETS[sheetName];
  if (!fn) return;
  const sh = $('sheet'), head = $('sheetHead'), body = $('sheetBody');
  if (!sh || !body || !head) return;
  const st = resetScroll ? 0 : body.scrollTop;
  let out;
  try { out = fn(sheetArgs || {}); }
  catch (e) {
    console.error('Sheet error', sheetName, e);
    out = Object.assign(H('warning', 'Pati një gabim', sheetName), { body: empty('Ky ekran nuk u ngarkua.') });
  }
  head.innerHTML = '<div class="sh-tile" style="--tone:' + out.tone + '">' + I(out.icon) + '</div>' +
    '<div class="sh-text"><h2>' + out.title + '</h2>' + (out.sub ? '<p>' + out.sub + '</p>' : '') + '</div>' +
    '<button class="sh-close" data-act="closeSheet" aria-label="Mbyll">' + I('x') + '</button>';
  body.innerHTML = out.body;
  body.scrollTop = st;
}
function refreshSheet() {
  if (!sheetName || modalOpen) return;
  const ae = document.activeElement;
  if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
  renderSheet(false);
}
function openModal(html, opts) {
  const m = $('modal'), c = $('modalCard');
  if (!m || !c) return;
  c.className = (opts && opts.wide ? 'wide' : '') + (opts && opts.cls ? ' ' + opts.cls : '');
  c.innerHTML = html;
  m.classList.add('open');
  modalOpen = true;
  document.body.classList.add('modal-open');
  m.dataset.locked = (opts && opts.locked) ? '1' : '';
}
function closeModal() {
  const m = $('modal');
  if (!m || m.dataset.locked === '1') return;
  m.classList.remove('open'); modalOpen = false;
  document.body.classList.remove('modal-open');
  renderSheet(false);
}
function closeModalForce() {
  const m = $('modal');
  if (!m) return;
  m.dataset.locked = ''; m.classList.remove('open'); modalOpen = false;
  document.body.classList.remove('modal-open');
  renderSheet(false);
}

/* ---------------------------- dialogët ---------------------------- */
function playDialogue(id, onEnd) {
  const d = D.dlg[id];
  if (!d) { if (onEnd) onEnd(); return; }
  DLG = { id: id, i: 0, onEnd: onEnd };
  S.story.seen['dlg_' + id] = 1;
  renderDialogue();
}
function dialogueSpeaker(who) {
  if (who === 'narr') return { name: '', role: '', person: null };
  if (who === 'beni') return { name: 'Beni', role: 'Ti', person: 'beni' };
  const p = D.people.find(x => x.id === who);
  return p ? { name: p.name, role: p.role, person: p.id } : { name: who, role: '', person: null };
}
function renderDialogue() {
  if (!DLG) return;
  const d = D.dlg[DLG.id];
  const line = d.lines[DLG.i];
  if (!line) { endDialogue(); return; }
  const sp = dialogueSpeaker(line.who);
  const isNarr = line.who === 'narr';
  const total = d.lines.length;
  let cast;
  if (isNarr) cast = '';
  else cast = '<div class="dlg-cast">' + (sp.person ? portrait(sp.person) : '') +
    '<div class="dlg-speaker"><b>' + esc(sp.name) + '</b><small>' + esc(sp.role) + '</small></div></div>';
  const text = isNarr ? '<em>' + esc(line.text) + '</em>' : esc(line.text);
  let foot;
  if (line.choices) {
    foot = '<div class="dlg-choices">' + line.choices.map((c, i) =>
      '<button class="dlg-choice ' + (i === 0 ? 'primary' : '') + '" data-act="dlgChoose" data-id="' + i + '">' +
      '<b>' + esc(c.text) + '</b>' + (c.note ? '<small>' + esc(c.note) + '</small>' : '') + '</button>').join('') + '</div>';
  } else {
    foot = '<div class="dlg-next"><span class="dlg-hint">' + (DLG.i + 1) + ' / ' + total + '</span>' +
      '<button class="btn sm ' + (DLG.i === total - 1 ? 'gold' : 'alt') + '" data-act="dlgNext">' +
      (DLG.i === total - 1 ? 'Mbyll' : 'Vazhdo') + I('chevron') + '</button></div>';
  }
  openModal('<div class="dlg-scene' + (isNarr ? ' narr' : '') + '"><div class="dlg-place">' + I('map') + '<span>' + esc(d.place || '') + '</span></div>' +
    cast + '</div><div class="dlg-box"><div class="dlg-text">' + text + '</div>' + foot + '</div>', { wide: true, cls: 'dlg' });
}
function dlgNext() {
  if (!DLG) return;
  const d = D.dlg[DLG.id];
  if (DLG.i >= d.lines.length - 1) { endDialogue(); return; }
  DLG.i++; renderDialogue(); sfx('click');
}
function dlgChoose(i) {
  if (!DLG) return;
  const d = D.dlg[DLG.id];
  const line = d.lines[DLG.i];
  const ch = line && line.choices && line.choices[i];
  if (ch && typeof ch.fx === 'function') { try { ch.fx(S); } catch (e) { console.error(e); } }
  sfx('click');
  if (DLG.i >= d.lines.length - 1) endDialogue();
  else { DLG.i++; renderDialogue(); }
  renderHUD(); save();
}
function endDialogue() {
  const cb = DLG && DLG.onEnd;
  DLG = null;
  closeModalForce();
  if (cb) cb();
  renderHUD();
}

/* ---------------------------- navigimi ---------------------------- */
function nav(tabId) {
  document.querySelectorAll('#nav .nav-btn').forEach(b => b.classList.toggle('on', b.dataset.nav === tabId));
  if (tabId === 'map') { closeSheet(); View.setMode('map'); document.body.dataset.mode = 'map'; return; }
  if (View.mode() !== 'city') View.setMode('city');
  document.body.dataset.mode = 'city';
  if (tabId === 'city') { closeSheet(); return; }
  if (tabId === 'crew') openSheet('crew', {});
  if (tabId === 'campaign') openSheet('campaign', {});
  if (tabId === 'story') openSheet('story', {});
  if (tabId === 'faction') openSheet('faction', {});
}

/* ---------------------------- ndërtesa ---------------------------- */
function buildingSheet(id) {
  const d = BD(id), st = S.b[id];
  const lvl = st.l, prod = prodOf(id), qi = queueOf(id), upgrading = qi >= 0;
  const c = costOf(id, lvl), dur = durOf(id, lvl), block = upgradeBlock(id);
  let b = '<div class="hero"><span class="row-tile" style="--rc:var(--gold)">' + I(BLD_ICON[id] || 'hammer') + '</span>' +
    '<div class="hero-tx"><b>' + esc(d.name) + '</b><small>' + (lvl ? 'Nivel ' + lvl + ' / ' + d.max : 'E pandërtuar') + '</small></div>' +
    (lvl ? '<span class="tag" style="--tc:var(--gold)">Nv ' + lvl + '</span>' : '') + '</div>' +
    '<p class="fine" style="margin:0 0 4px">' + esc(d.desc) + '</p>';
  if (prod.total > 0 && lvl) {
    const k = prodResource(id), capS = storeCapFor(id);
    b += '<div class="card"><div class="card-head"><span>Prodhimi</span><span class="val">' + fmt(prod[k]) + '/s</span></div>' +
      '<div class="kv"><span>Magazinuar</span><b>' + fmt(st.store) + ' / ' + fmt(capS) + '</b></div>' +
      bar(st.store / capS * 100, 'linear-gradient(90deg,#8a6a1f,#d9a83f)') +
      '<div class="mt">' + B(I(RICON[k]) + ' Mblidh ' + fmt(Math.floor(st.store)), 'claimB', id, 'gold block', Math.floor(st.store) < 1) + '</div></div>';
  }
  if (upgrading) {
    const q = S.queues[qi], left = Math.max(0, q.end - now());
    b += '<div class="card"><div class="card-head"><span>Në ndërtim</span><span class="val">' + fmtT(left / 1000) + '</span></div>' +
      bar(100 - left / q.dur * 100, 'var(--gold)') + '<div class="actions-grid">' +
      B(I('bolt') + ' Shpejto · ' + speedCost(left), 'speedUp', String(qi), 'alt', S.res.gold < speedCost(left)) +
      B(I('handshake') + ' Ndihmë', 'askHelp', String(qi), 'ghost', !!q.assist) + '</div></div>';
  } else if (lvl < d.max) {
    b += '<div class="card"><div class="card-head"><span>' + (lvl ? 'Përmirësim' : 'Ndërtim') + ' → Nv ' + (lvl + 1) + '</span><span class="val">' + fmtT(dur) + '</span></div>' +
      costLine(c) + '<div class="mt">' + B(lvl ? 'Përmirëso' : 'Ndërto', 'startBuild', id, 'block', !!block) + '</div>' +
      (block ? '<div class="fine warn mt">' + esc(block) + '</div>' : '') + '</div>';
  } else {
    b += '<div class="card"><div class="card-head"><span>Niveli maksimal</span><span class="val">' + I('check') + '</span></div></div>';
  }
  if (id === 'camp' && lvl) {
    b += '<div class="card"><div class="card-head"><span>Kampi</span><span class="val">' + squadSize() + ' rekrutë</span></div>' +
      '<div class="kv"><span>Kapaciteti për lloj</span><b>' + trainCap() + '</b></div>' +
      '<div class="kv"><span>Fuqia e rrugës</span><b>' + fmt(squadPower()) + '</b></div>' +
      '<div class="mt">' + B('Stërvit rekrutë', 'openTrain', '', 'alt block') + '</div></div>';
  }
  if (id === 'invest' && lvl) {
    b += '<div class="card"><div class="card-head"><span>Laboratori</span><span class="val">Nv ' + lvl + '</span></div>' +
      '<p>Kërkimi është i përhershëm. ' + (S.b.invest.l * 2) + ' nivele të hapura për degë.</p>' +
      '<div class="mt">' + B('Hap kërkimin', 'openResearch', '', 'alt block') + '</div></div>';
  }
  if (id === 'market' && lvl) {
    b += '<div class="card"><div class="card-head"><span>Tregu i Zi</span><span class="val">' + (S.stat.trades || 0) + ' shkëmbime</span></div>' +
      '<div class="mt">' + B('Shkëmbe burime', 'openMarket', '', 'alt block') + '</div></div>';
  }
  if (id === 'casino' && lvl) {
    const cd = (S.spinCd || 0) - now();
    b += '<div class="card"><div class="card-head"><span>Kazinoja</span><span class="val">' + (cd > 0 ? fmtT(cd / 1000) : 'e hapur') + '</span></div>' +
      '<div class="mt">' + B('Rrotullo · 400 lekë', 'spinCasino', '', 'gold block', cd > 0) + '</div></div>';
  }
  if (id === 'garage' && lvl) {
    b += '<div class="card"><div class="kv"><span>Ekipi</span><b>' + squadSize() + ' rekrutë</b></div>' +
      '<div class="kv"><span>Fuqia e sulmit</span><b>' + fmt(squadPower()) + '</b></div>' +
      '<div class="kv"><span>Marshime aktive</span><b>' + S.marches.filter(m => m.kind !== 'return').length + ' / 2</b></div></div>';
  }
  if (id === 'mansion') {
    b += '<div class="card"><div class="card-head"><span>Familja</span><span class="val">' + esc(S.family) + '</span></div>' +
      '<div class="kv"><span>Ndikimi</span><b>' + fmt(influence()) + '</b></div>' +
      '<div class="kv"><span>Rekrutë</span><b>' + squadSize() + '</b></div>' +
      '<div class="kv"><span>Enforcëtorë</span><b>' + D.enf.filter(e => S.enf[e.id].owned).length + ' / ' + D.enf.length + '</b></div>' +
      '<div class="kv"><span>Nivele ndërtesash</span><b>' + D.bld.reduce((a, x) => a + S.b[x.id].l, 0) + '</b></div></div>';
  }
  return Object.assign(H(BLD_ICON[id] || 'hammer', esc(d.name), lvl ? 'Nivel ' + lvl + ' / ' + d.max : 'E pandërtuar'), { body: b });
}

/* ---------------------------- kërkimi ----------------------------- */
function researchSheet() {
  if (!S.b.invest.l) return Object.assign(H('flask', 'Kërkimi', 'Qendra e Investimeve'), { body: lock('Ndërto Qendrën e Investimeve për të hapur kërkimin.') });
  let b = '';
  if (S.rq) {
    const def = D.research.find(r => r.id === S.rq.id);
    const left = Math.max(0, S.rq.end - now());
    b += '<div class="card"><div class="card-head"><span>' + esc(def.name) + ' · Nv ' + ((S.research[def.id] || 0) + 1) + '</span><span class="val">' + fmtT(left / 1000) + '</span></div>' +
      bar(100 - left / S.rq.dur * 100, 'var(--gold)') +
      '<div class="mt">' + B(I('bolt') + ' Shpejto · ' + speedCost(left), 'speedResearch', '', 'alt block', S.res.gold < speedCost(left)) + '</div></div>';
  }
  for (const cat of D.researchCats) {
    b += '<div class="sect">' + esc(cat.name) + '</div>';
    for (const r of D.research.filter(x => x.cat === cat.id)) {
      const lvl = researchLvl(r.id), block = researchBlock(r.id);
      const c = researchCost(r, lvl), dur = researchDur(r, lvl);
      b += '<div class="card"><div class="card-head"><span>' + esc(r.name) + '</span><span class="val">' + lvl + '/' + r.max + '</span></div>' +
        '<p>' + esc(r.desc) + '</p>' + pips(lvl, r.max, cat.color);
      if (lvl >= r.max) b += '<div class="fine ok mt">I përfunduar</div>';
      else {
        b += '<div class="costs">' + Object.keys(c).map(k => '<span class="cost ' + (S.res[k] >= c[k] ? '' : 'no') + '">' + I(RICON[k]) + fmt(c[k]) + '</span>').join('') +
          '<span class="cost">' + I('timer') + fmtT(dur) + '</span></div>' +
          '<div class="mt">' + B('Kërko', 'startResearch', r.id, 'alt block', !!block) + '</div>' +
          (block ? '<div class="fine warn mt">' + esc(block) + '</div>' : '');
      }
      b += '</div>';
    }
  }
  return Object.assign(H('flask', 'Kërkimi', 'Qendra e Investimeve · Nv ' + S.b.invest.l, '#5f9fd8'), { body: b });
}

/* ---------------------------- stërvitja --------------------------- */
function trainSheet() {
  if (!S.b.camp.l) return Object.assign(H('tent', 'Kampi i Stërvitjes'), { body: lock('Ndërto Kampin e Stërvitjes.') });
  let b = '';
  if (S.trq) {
    const t = S.trq, left = Math.max(0, t.end - now());
    b += '<div class="card"><div class="card-head"><span>' + t.n + ' × ' + D.types.find(x => x.id === t.type).name + '</span><span class="val">' + fmtT(left / 1000) + '</span></div>' +
      bar(100 - left / t.dur * 100, 'var(--gold)') +
      '<div class="mt">' + B(I('bolt') + ' Shpejto · ' + speedCost(left), 'speedTraining', '', 'alt block', S.res.gold < speedCost(left)) + '</div></div>';
  }
  b += '<div class="costs" style="align-items:center"><span class="fine" style="margin-right:4px">Sasia</span>' +
    [10, 25, 50].map(n => '<button class="btn sm ' + (UI.trainQty === n ? 'gold' : 'ghost') + '" data-act="trainQty" data-id="' + n + '">' + n + '</button>').join('') + '</div>';
  for (const t of D.types) {
    const tier = UI.trainTier[t.id] || 0;
    const c = trainCost(t.id, tier, UI.trainQty), dur = trainDur(t.id, tier, UI.trainQty);
    const block = trainBlock(t.id, tier, UI.trainQty), counts = S.tp[t.id] || [0, 0, 0, 0];
    b += '<div class="card"><div class="card-head"><span>' + esc(t.name) + '</span><span class="val">' + assocCount(t.id) + '/' + trainCap() + '</span></div>' +
      '<p>' + esc(t.desc) + '</p><div class="costs">' +
      D.tiers.map((tr, i) => {
        const lk = tierUnlock(i) > S.b.camp.l;
        return '<button class="btn sm ' + (tier === i ? 'gold' : 'ghost') + '" data-act="trainTier" data-id="' + t.id + '" data-n="' + i + '" ' + (lk ? 'disabled' : '') + '>' + tr.name + ' · ' + (counts[i] || 0) + '</button>';
      }).join('') + '</div><div class="costs">' +
      Object.keys(c).map(k => '<span class="cost ' + (S.res[k] >= c[k] ? '' : 'no') + '">' + I(RICON[k]) + fmt(c[k]) + '</span>').join('') +
      '<span class="cost">' + I('timer') + fmtT(dur) + '</span></div>' +
      '<div class="mt">' + B('Stërvit ' + UI.trainQty, 'trainNow', t.id, 'alt block', !!block) + '</div>' +
      (block ? '<div class="fine warn mt">' + esc(block) + '</div>' : '') + '</div>';
  }
  return Object.assign(H('tent', 'Kampi i Stërvitjes', squadSize() + ' rekrutë · ' + fmt(squadPower()) + ' fuqi'), { body: b });
}

/* ------------------------------ ekipi ----------------------------- */
function crewSheet() {
  const owned = D.enf.filter(e => S.enf[e.id].owned).length;
  let b = '<div class="tabs">' + tab('Enforcëtorët', 'crewTab', 'enf', UI.crewTab === 'enf') +
    tab('Rekrutët', 'crewTab', 'crew', UI.crewTab === 'crew') + tab('Pajisjet', 'crewTab', 'gear', UI.crewTab === 'gear') + '</div>';
  if (UI.crewTab === 'enf') {
    b += '<div class="fine center" style="margin-bottom:6px">Dosje: ' + S.items.dossier + ' · copëza nga fushata, kokat dhe kutitë.</div>';
    for (const e of D.enf) {
      const st = S.enf[e.id], rc = rar(e).color;
      if (!st.owned) {
        const need = enfRecruitCost(e.id);
        b += '<div class="card-row"><span class="row-tile" style="--rc:' + rc + '">' + I('user') + '</span>' +
          '<div class="row-body"><b>' + esc(e.name) + '</b><small>' + esc(e.passText) + '</small>' + bar(st.shards / need * 100, rc) + '</div>' +
          '<div class="row-end">' + B('Rekruto', 'recruitEnf', e.id, 'sm gold', st.shards < need) + '</div></div>';
      } else {
        b += '<div class="card-row" role="button" tabindex="0" data-act="openEnf" data-id="' + e.id + '">' +
          '<span class="row-tile" style="--rc:' + rc + '">' + I('user') + '</span>' +
          '<div class="row-body"><b>' + esc(e.name) + '</b><small>Nv ' + st.lvl + '/' + enfLevelCap(st) + ' · ' + '★'.repeat(st.stars) + '☆'.repeat(5 - st.stars) + '</small>' +
          '<small style="color:' + rc + '">' + esc(e.passText) + '</small></div>' +
          '<div class="person-end"><b>' + fmt(16 + st.lvl * 6 + st.stars * 26 + gearPowerOf(e.id) * 0.8) + '</b><small>fuqi</small></div></div>';
      }
    }
  } else if (UI.crewTab === 'crew') {
    b += '<div class="card"><div class="kv"><span>Fuqia e rrugës</span><b>' + fmt(assocPower()) + '</b></div>' +
      '<div class="kv"><span>Bonus rekrutësh</span><b>+' + Math.round(bns().assocPow * 100) + '%</b></div>' +
      '<div class="kv"><span>Ekipi</span><b>' + squadSize() + '</b></div>' +
      '<div class="kv"><span>Fuqia e sulmit</span><b>' + fmt(squadPower()) + '</b></div></div>';
    for (const t of D.types) {
      const arr = S.tp[t.id] || [0, 0, 0, 0];
      let pow = 0;
      arr.forEach((n, i) => { pow += n * t.power * D.tiers[i].mul; });
      b += '<div class="card"><div class="card-head"><span>' + esc(t.name) + '</span><span class="val">' + pow.toFixed(0) + ' fuqi</span></div>' +
        '<div class="costs">' + D.tiers.map((tr, i) => '<span class="cost">' + tr.name + ' · ' + (arr[i] || 0) + '</span>').join('') + '</div>' +
        '<div class="fine mt">Kapaciteti ' + assocCount(t.id) + '/' + trainCap() + '</div></div>';
    }
    b += '<div class="mt">' + B('Stërvit më shumë', 'openTrain', '', 'alt block') + '</div>';
  } else {
    if (!S.gear.length) b += empty('Nuk ke pajisje. Hap kuti ose fito nga kokat.');
    for (const g of S.gear.slice().sort((a, c) => c.rarity - a.rarity)) {
      const rr = D.gearRarity[g.rarity], slot = D.gearSlots.find(s => s.id === g.slot);
      const owner = g.owner ? D.enf.find(e => e.id === g.owner) : null;
      b += '<div class="row"><span class="row-tile" style="--rc:' + rr.color + '">' + I('star') + '</span>' +
        '<div class="row-body"><b>' + esc(g.name) + '</b><small>' + rr.name + ' · ' + slot.name + ' · +' + rr.power + ' fuqi</small></div>' +
        '<div class="row-end"><span class="tag" style="--tc:' + rr.color + '">' + (owner ? esc(owner.name.split(' ')[0]) : 'lirë') + '</span></div></div>';
    }
  }
  return Object.assign(H('crew', 'Ekipi', owned + '/' + D.enf.length + ' enforcëtorë · ' + squadSize() + ' rekrutë', '#a87bd8'), { body: b });
}

function enforcerSheet(id) {
  const e = D.enf.find(x => x.id === id);
  const st = S.enf[id];
  if (!e || !st || !st.owned) return crewSheet();
  const rc = rar(e).color, cap = enfLevelCap(st), sc = enfStarCost(id);
  let b = '<div class="profile-head"><span class="row-tile" style="--rc:' + rc + ';width:54px;height:54px">' + I('user') + '</span>' +
    '<div class="profile-name"><b>' + esc(e.name) + '</b><small>' + rar(e).name + ' · ' + D.types.find(t => t.id === e.role).name + '</small>' +
    '<div class="profile-meta"><span class="tag" style="--tc:' + rc + '">' + '★'.repeat(st.stars) + '☆'.repeat(5 - st.stars) + '</span></div></div></div>' +
    '<p class="fine" style="margin:0 0 8px">' + esc(e.bio) + '</p>' +
    '<div class="card"><div class="kv"><span>Nivel</span><b>' + st.lvl + ' / ' + cap + '</b></div>' +
    '<div class="kv"><span>Fuqia</span><b>' + fmt(16 + st.lvl * 6 + st.stars * 26 + gearPowerOf(id) * 0.8) + '</b></div>' +
    '<div class="kv"><span>Copëza</span><b>' + st.shards + '</b></div></div>' +
    '<div class="card"><div class="card-head"><span>Pasivja</span></div><p style="color:' + rc + '">' + esc(e.passText) + '</p>' +
    '<div class="fine">Vlen për gjithë familjen.</div></div><div class="actions-grid">' +
    B(I('arrowUp') + ' Nivel · 1 dosje', 'enfLevel', id, 'alt', S.items.dossier < 1 || st.lvl >= cap) +
    B(I('star') + ' Yll · ' + sc, 'enfStar', id, 'gold', st.shards < sc || st.stars >= 5) + '</div><div class="sect">Pajisjet</div>';
  for (const slot of D.gearSlots) {
    const item = S.gear.find(g => g.owner === id && g.slot === slot.id);
    const rr = item ? D.gearRarity[item.rarity] : null;
    b += '<div class="row" role="button" tabindex="0" data-act="openGearPick" data-id="' + id + '" data-n="' + slot.id + '">' +
      '<span class="row-tile" style="--rc:' + (rr ? rr.color : 'var(--text-3)') + '">' + I('star') + '</span>' +
      '<div class="row-body"><b>' + (item ? esc(item.name) : slot.name) + '</b><small>' + (item ? D.gearRarity[item.rarity].name : 'bosh') + '</small></div>' +
      '<div class="row-end">' + (item
        ? '<button class="btn sm ghost" data-act="unequipGear" data-id="' + item.uid + '" data-n="' + id + '">' + I('x') + '</button>'
        : '<span class="tag">' + slot.name + '</span>') + '</div></div>';
  }
  return Object.assign(H('user', esc(e.name), rar(e).name, rc), { body: b });
}

function gearPickSheet(args) {
  const id = args.id, slot = args.slot;
  const e = D.enf.find(x => x.id === id);
  const items = S.gear.filter(g => g.slot === slot && (!g.owner || g.owner === id));
  const slotName = D.gearSlots.find(s => s.id === slot).name;
  let b = '';
  if (!items.length) b += empty('Nuk ke pajisje për këtë vend.');
  for (const g of items) {
    const rr = D.gearRarity[g.rarity];
    b += '<div class="row"><span class="row-tile" style="--rc:' + rr.color + '">' + I('star') + '</span>' +
      '<div class="row-body"><b>' + esc(g.name) + '</b><small>' + rr.name + ' · +' + rr.power + ' fuqi</small></div>' +
      '<div class="row-end">' + (g.owner === id
        ? B('Hiq', 'unequipGear', String(g.uid), 'sm ghost', false, 'data-n="' + id + '"')
        : B('Vish', 'equipGear', String(g.uid), 'sm gold', false, 'data-n="' + id + '"')) + '</div></div>';
  }
  return Object.assign(H('star', 'Zgjidh ' + slotName, e ? e.name : '', '#5f9fd8'), { body: b });
}

/* ---------------------------- fushata ----------------------------- */
function campaignSheet() {
  const elite = UI.campElite;
  let b = '<div class="tabs">' + tab('Normal', 'campTab', 'normal', !elite) + tab('Elitë', 'campTab', 'elite', elite) + '</div>';
  if (elite) b += '<div class="fine center" style="margin-bottom:8px">1.55× ndikim · 8 staminë · copëza të dyfishta.</div>';
  D.campaign.forEach((ch, ci) => {
    const cleared = ci < S.camp.chapter ? 8 : (ci === S.camp.chapter ? S.camp.cleared : 0);
    const locked = ci > S.camp.chapter;
    b += '<div class="card ' + (locked ? 'muted' : '') + '"><div class="card-head"><span>' + esc(ch.name) + '</span><span class="val">' + cleared + '/8</span></div>' +
      '<div class="fine">' + esc(ch.district) + '</div>' + bar(cleared / 8 * 100, ch.color);
    ch.stages.forEach((st, si) => {
      const open = elite ? ci < S.camp.chapter : stageOpen(ci, si);
      const done = !elite && (ci < S.camp.chapter || (ci === S.camp.chapter && si < S.camp.cleared));
      const att = attemptsLeft(ci, si, elite);
      const req = Math.round(st.req * (elite ? 1.55 : 1));
      const chance = Math.round(winChance(ci, si, elite) * 100);
      b += '<div class="row" style="' + (open ? '' : 'opacity:.45') + '">' +
        '<span class="row-tile" style="--rc:' + (done ? 'var(--green)' : 'var(--text-3)') + '">' +
        (done ? I('check') : '<span style="font-size:10px;font-weight:700">' + (si + 1) + '</span>') + '</span>' +
        '<div class="row-body"><b>' + esc(st.name) + '</b><small>' + fmt(req) + ' ndikim · ' + chance + '% · ' + att + ' tentativa</small>' +
        '<small>' + fmt(st.cash || 0) + ' lekë · ' + (st.shards ? st.shards[1] * (elite ? 2 : 1) : 0) + ' copëza</small></div>' +
        '<div class="row-end">' + (open && att > 0
          ? B(done ? 'Përsërit' : 'Nis', 'fightStage', ci + '|' + si, done ? 'sm ghost' : 'sm gold', S.stamina < (elite ? 8 : 5))
          : '<span class="fine">' + (open ? 'sot' : I('lock')) + '</span>') + '</div></div>';
    });
    b += '</div>';
  });
  return Object.assign(H('flag', 'Fushata', 'Ndikimi ' + fmt(campaignInfluence()) + ' · staminë ' + Math.floor(S.stamina) + '/30', '#d81f38'), { body: b });
}

/* ------------------------------ harta ----------------------------- */
function targetsSheet() {
  let b = '<div class="tabs">' + tab('Rivalët', 'targetTab', 'rivals', UI.targetTab === 'rivals') +
    tab('Kokat', 'targetTab', 'kingpins', UI.targetTab === 'kingpins') +
    tab('Burimet', 'targetTab', 'spots', UI.targetTab === 'spots') +
    tab('Rrugaçët', 'targetTab', 'bruisers', UI.targetTab === 'bruisers') + '</div>';
  if (UI.targetTab === 'rivals') {
    for (const r of D.rivals) {
      const cd = Math.max(0, ((S.rivals[r.id] || {}).cd || 0) - now());
      b += '<div class="row"><span class="row-tile" style="--rc:' + r.color + '">' + I('flag') + '</span>' +
        '<div class="row-body"><b>' + esc(r.name) + '</b><small>Fuqi ' + fmt(r.power) + ' · plaçkë ' + fmt(r.loot) + (scoutedRival(r.id) ? ' · e zbuluar' : '') + '</small></div>' +
        '<div class="row-end">' + B('Shiko', 'openRival', r.id, 'sm alt', cd > 0) + '</div></div>';
    }
  } else if (UI.targetTab === 'kingpins') {
    for (const k of D.kingpins) {
      const st = activeKingpin(k.id), dead = st.hp <= 0;
      b += '<div class="row"><span class="row-tile" style="--rc:' + k.color + '">' + I('crown') + '</span>' +
        '<div class="row-body"><b>' + esc(k.name) + '</b><small>' + (dead ? 'e rrëzuar · ' + fmtLeft(st.until) : fmt(st.hp) + ' / ' + fmt(k.hp) + ' HP · ' + k.energy + ' energji') + '</small>' +
        bar(dead ? 0 : st.hp / k.hp * 100, k.color) + '</div>' +
        '<div class="row-end">' + B('Sulmo', 'openKingpin', k.id, 'sm gold', dead) + '</div></div>';
    }
  } else if (UI.targetTab === 'spots') {
    D.spots.forEach((sp, i) => {
      const busy = S.spots[i].until > now();
      b += '<div class="row"><span class="row-tile" style="--rc:' + RES_META[sp.res].color + '">' + I(RICON[sp.res]) + '</span>' +
        '<div class="row-body"><b>' + esc(sp.name) + '</b><small>' + RES_META[sp.res].name + ' · ' + fmtT(sp.duration) + (busy ? ' · i zënë' : '') + '</small></div>' +
        '<div class="row-end">' + B('Dërgo', 'openSpot', sp.id, 'sm gold', busy) + '</div></div>';
    });
  } else {
    b += '<div class="card"><div class="card-head"><span>Rrugaçët e rrugës</span><span class="val">Nv ' + S.bruisers.level + '</span></div>' +
      '<div class="kv"><span>Tentativa</span><b>' + S.bruisers.attempts + '/10</b></div>' +
      '<div class="kv"><span>Fuqia e tyre</span><b>' + fmt(bruiserNeed()) + '</b></div>' +
      '<div class="kv"><span>Fuqia jote</span><b>' + fmt(squadPower()) + '</b></div>' +
      '<div class="mt">' + B('Sulmo rrugaçët', 'fightBruiser', '', 'gold block', S.bruisers.attempts < 1) + '</div></div>';
  }
  return Object.assign(H('map', 'Objektivat e Tiranës', 'Nga harta ose nga lista', '#4fbf8f'), { body: b });
}

function rivalSheet(id) {
  const r = D.rivals.find(x => x.id === id);
  if (!r) return targetsSheet();
  const st = S.rivals[id] || {}, cd = Math.max(0, (st.cd || 0) - now());
  const scouted = scoutedRival(id), mine = squadPower();
  const b = '<div class="card"><div class="kv"><span>Fuqia e tyre</span><b>' + (scouted ? fmt(r.power) : '???') + '</b></div>' +
    '<div class="kv"><span>Fuqia jote</span><b>' + fmt(mine) + '</b></div>' +
    '<div class="kv"><span>Plaçka</span><b>' + fmt(r.loot) + '</b></div>' +
    bar(clamp(mine / Math.max(1, r.power) * 100, 0, 100), r.color) +
    '<p class="fine">' + (scouted ? 'E zbuluar. Bonus +8% sulmi.' : 'Nuk e ke zbuluar. Fuqia e saktë mbetet e panjohur.') + '</p>' +
    '<div class="actions-grid">' + B(I('search') + ' Zbulo · 2 staminë', 'scoutRival', id, 'ghost', S.stamina < 2 || scouted) +
    B('Sulmo', 'attackRival', id, 'gold', cd > 0) + '</div>' +
    (cd > 0 ? '<div class="fine warn mt">Rikuperim: ' + fmtT(cd / 1000) + '</div>' : '') + '</div>' +
    '<div class="fine center">Marshimi zgjat ~' + travelTime('rival', id) + 's. Rezultati vjen me postë.</div>';
  return Object.assign(H('flag', esc(r.name), 'Territor rival', r.color), { body: b });
}

function kingpinSheet(id) {
  const k = D.kingpins.find(x => x.id === id);
  const st = activeKingpin(id), dead = st.hp <= 0;
  let b = '<p class="fine" style="margin:0 0 6px">' + esc(k.text) + '</p>' +
    '<div class="card"><div class="card-head"><span>HP</span><span class="val">' + fmt(st.hp) + ' / ' + fmt(k.hp) + '</span></div>' +
    bar(st.hp / k.hp * 100, k.color) +
    '<div class="kv"><span>Dëmtimi</span><b>' + fmt(kingpinDamage(id)) + '</b></div>' +
    '<div class="kv"><span>Goditje radhazi</span><b>' + st.hits + ' (+' + Math.round(st.hits * 18) + '%)</b></div>' +
    '<div class="kv"><span>Energjia jote</span><b>' + Math.floor(S.energy) + '</b></div>' +
    '<div class="mt">' + B(dead ? 'E rrëzuar' : 'Godit · ' + k.energy + ' energji', 'hitKingpin', id, 'gold block', dead || S.energy < k.energy) + '</div>' +
    (dead ? '<div class="fine warn mt">Ringjallet pas ' + fmtLeft(st.until) + '.</div>' : '') + '</div>' +
    '<div class="card"><div class="card-head"><span>Shpërblimet</span></div><div class="rewards">' +
    '<span class="reward">' + I('cash') + fmt(k.rewards.cash || 0) + '</span>' +
    (k.rewards.cargo ? '<span class="reward">' + I('cargo') + fmt(k.rewards.cargo) + '</span>' : '') +
    (k.rewards.arms ? '<span class="reward">' + I('arms') + fmt(k.rewards.arms) + '</span>' : '') +
    (k.gold ? '<span class="reward">' + I('diamond') + k.gold + '</span>' : '') + '</div></div>';
  return Object.assign(H('crown', esc(k.name), 'Kokë e qytetit', k.color), { body: b });
}

function spotSheet(id) {
  const idx = D.spots.findIndex(s => s.id === id);
  const sp = D.spots[idx];
  if (!sp) return targetsSheet();
  const busy = S.spots[idx].until > now();
  const amount = sp.res === 'gold' ? Math.max(1, Math.round(sp.yield * 8)) : Math.round(sp.yield * 30);
  const b = '<div class="card"><div class="kv"><span>Burimi</span><b>' + RES_META[sp.res].name + '</b></div>' +
    '<div class="kv"><span>Fitimi</span><b>~' + fmt(amount) + '</b></div>' +
    '<div class="kv"><span>Kohëzgjatja</span><b>' + fmtT(sp.duration) + '</b></div>' +
    '<div class="kv"><span>Ekipi</span><b>20 rekrutë</b></div>' +
    '<div class="mt">' + B(busy ? 'Ekipi është atje' : 'Dërgo ekipin', 'marchSpot', id, 'gold block', busy || squadSize() < 20) + '</div>' +
    (busy ? '<div class="fine mt">Kthehet pas ' + fmtLeft(S.spots[idx].until) + '.</div>' : '') + '</div>';
  return Object.assign(H('search', esc(sp.name), RES_META[sp.res].name, RES_META[sp.res].color), { body: b });
}

/* ---------------------------- misionet ---------------------------- */
function tasksSheet() {
  let b = '<div class="tabs">' + tab('Ditor', 'taskTab', 'daily', UI.taskTab === 'daily') +
    tab('Porosi', 'taskTab', 'orders', UI.taskTab === 'orders') + tab('Arritje', 'taskTab', 'ach', UI.taskTab === 'ach') + '</div>';
  if (UI.taskTab === 'daily') {
    b += '<div class="card"><div class="card-head"><span>Arkë ditore</span><span class="val">' + dailyCount() + '/6</span></div>' +
      bar(dailyCount() / 6 * 100, 'var(--green)') + '<div class="costs">' +
      D.dailyChests.map(c => '<button class="btn sm ' + (S.daily.chests[c.at] ? 'ghost' : 'gold') + '" data-act="claimChest" data-id="' + c.at + '" ' +
        (S.daily.chests[c.at] || dailyCount() < c.at ? 'disabled' : '') + '>' +
        (S.daily.chests[c.at] ? I('check') : I('gift')) + ' ' + c.at + ' misione</button>').join('') + '</div></div>';
    for (const d of D.daily) {
      const prog = Math.min(d.target, Math.floor(S.daily.stats[d.stat] || 0)), claimed = !!S.daily.claimed[d.id];
      b += '<div class="row"><span class="row-tile">' + I(d.icon) + '</span>' +
        '<div class="row-body"><b>' + esc(d.name) + '</b><small>' + prog + '/' + d.target + ' · ' + d.gold + ' diamante</small>' +
        bar(prog / d.target * 100, 'var(--green)') + '</div><div class="row-end">' +
        (claimed ? '<span class="tag" style="--tc:var(--green)">' + I('check') + '</span>' : B('Merr', 'claimDaily', d.id, 'sm gold', prog < d.target)) + '</div></div>';
    }
  } else if (UI.taskTab === 'orders') {
    refreshOrders();
    b += '<div class="fine center" style="margin-bottom:6px">Rivendosen pas ' + fmtT(Math.max(0, S.orders.at - now()) / 1000) + '</div>';
    for (const o of S.orders.list) {
      const def = orderDef(o.id);
      if (!def) continue;
      const prog = Math.min(def.target, Math.floor(o.prog || 0));
      b += '<div class="row"><span class="row-tile">' + I(def.icon) + '</span>' +
        '<div class="row-body"><b>' + esc(def.name) + '</b><small>' + prog + '/' + def.target + ' · ' + def.gold + ' diamante</small>' +
        bar(prog / def.target * 100, 'var(--gold)') + '</div><div class="row-end">' +
        (o.claimed ? '<span class="tag" style="--tc:var(--green)">' + I('check') + '</span>' : B('Merr', 'claimOrder', o.id, 'sm gold', prog < def.target)) + '</div></div>';
    }
  } else {
    for (const a of D.ach) {
      const t = S.ach[a.id] || 0, val = statOf(a.stat);
      const next = t < a.tiers.length ? a.tiers[t] : null;
      b += '<div class="row"><span class="row-tile">' + I(a.icon) + '</span>' +
        '<div class="row-body"><b>' + esc(a.name) + '</b><small>' + fmt(val) + (next ? ' / ' + fmt(next) : ' · i plotësuar') + '</small>' +
        pips(t, a.tiers.length, 'var(--gold)') + (next ? bar(val / next * 100, 'var(--gold)') : '') + '</div><div class="row-end">' +
        (next ? B('Merr', 'claimAch', a.id, 'sm gold', val < next) : '<span class="tag" style="--tc:var(--gold)">' + I('crown') + '</span>') + '</div></div>';
    }
  }
  return Object.assign(H('tasks', 'Misionet', 'Ditor · Porosi · Arritje', '#4fbf8f'), { body: b });
}

/* ------------------------------ fisi ------------------------------ */
function factionSheet() {
  const f = S.faction;
  let b = '<div class="tabs">' + tab('Ndihma', 'factionTab', 'aid', UI.facTab === 'aid') +
    tab('Kërkim', 'factionTab', 'res', UI.facTab === 'res') + tab('Dyqan', 'factionTab', 'shop', UI.facTab === 'shop') +
    tab('Anëtarë', 'factionTab', 'members', UI.facTab === 'members') + '</div>';
  if (UI.facTab === 'aid') {
    const g = D.giftTiers;
    const idx = g.findIndex((x, i) => f.gift >= x.need && !f['g' + i]);
    b += '<div class="card"><div class="card-head"><span>Dhurata e fisit</span><span class="val">' + f.gift + ' pikë</span></div>' +
      '<div class="costs">' + g.map((x, i) => '<span class="cost ' + (f['g' + i] ? '' : f.gift >= x.need ? 'no' : '') + '">' +
        (f['g' + i] ? I('check') : I('gift')) + ' ' + x.need + '</span>').join('') + '</div>' +
      '<p class="fine">Çdo ndihmë mbush matësin. Hapi kur të mbushet.</p>' +
      '<div class="mt">' + B(idx >= 0 ? 'Merr dhuratën' : 'Mblidh më shumë', 'claimGift', '', 'gold block', idx < 0) + '</div></div>' +
      '<div class="card"><div class="card-head"><span>Ndihmo aleatët</span><span class="val">' + fmt(S.faction.helps) + ' herë</span></div>' +
      '<p class="fine">Çdo ndihmë jep nder dhe shkurton një ndërtim tëndin me 30 sekonda.</p>' +
      '<div class="mt">' + B('Ndihmo të gjithë', 'factionHelp', '', 'alt block', now() - f.helpAt < 60000) + '</div></div>' +
      '<div class="sect">Aleatë në linjë</div>';
    for (const a of ALLIES) {
      b += '<div class="row"><span class="row-tile">' + I('user') + '</span>' +
        '<div class="row-body"><b>' + esc(a.name) + '</b><small>' + fmt(a.power) + ' fuqi</small></div>' +
        '<div class="row-end"><span style="width:6px;height:6px;border-radius:50%;background:' + (a.on ? 'var(--green)' : 'var(--text-3)') + '"></span></div></div>';
    }
  } else if (UI.facTab === 'res') {
    for (const node of FR_NODES) {
      const lvl = f.research[node.id] || 0, c = factionResearchCost(node.id);
      b += '<div class="card"><div class="card-head"><span>' + esc(node.name) + '</span><span class="val">Nv ' + lvl + '/10</span></div>' +
        '<p class="fine">' + esc(node.desc) + '</p>' + pips(lvl, 10, 'var(--gold)') +
        '<div class="costs"><span class="cost">' + I('star') + c.favor + '</span><span class="cost">' + I('cash') + fmt(c.cash) + '</span>' +
        '<span class="cost">' + I('cargo') + fmt(c.cargo) + '</span></div>' +
        '<div class="mt">' + B('Kontribuo', 'factionResearch', node.id, 'alt block', f.favor < c.favor) + '</div></div>';
    }
  } else if (UI.facTab === 'shop') {
    for (const it of D.shop) {
      b += '<div class="row"><span class="row-tile" style="--rc:var(--gold)">' + I('gift') + '</span>' +
        '<div class="row-body"><b>' + esc(it.name) + '</b><small>' + it.favor + ' nder</small></div>' +
        '<div class="row-end">' + B('Bli', 'shopBuy', it.id, 'sm gold', f.favor < it.favor) + '</div></div>';
    }
  } else {
    b += '<div class="card"><div class="kv"><span>Fuqia e fisit</span><b>' + fmt(ALLIES.reduce((a, x) => a + x.power, 0) + squadPower()) + '</b></div>' +
      '<div class="kv"><span>Ndihma</span><b>' + f.helps + '</b></div><div class="kv"><span>Nder</span><b>' + f.favor + '</b></div></div>';
    const list = [{ name: S.family + ' (ti)', power: squadPower() }].concat(ALLIES);
    for (const a of list) {
      b += '<div class="row"><span class="row-tile">' + I('user') + '</span>' +
        '<div class="row-body"><b>' + esc(a.name) + '</b><small>' + fmt(a.power) + ' fuqi</small></div></div>';
    }
  }
  return Object.assign(H('handshake', esc(f.name), f.helps + ' ndihma · ' + f.favor + ' nder', '#d9a83f'), { body: b });
}

/* ------------------- posta, çanta, evenimente --------------------- */
function mailSheet() {
  let b = '';
  if (!S.mail.length) b = empty('Posta është bosh.');
  for (const m of S.mail) {
    b += '<button class="mail-row ' + (m.read ? '' : 'unread') + '" data-act="openMail" data-id="' + m.id + '">' +
      '<span class="row-tile">' + I('mail') + '</span>' +
      '<div class="row-body"><b>' + esc(m.subject) + '</b><small>' + esc(m.from) + ' · ' + new Date(m.at).toLocaleDateString('sq-AL') + '</small></div>' +
      '<div class="row-end">' + (m.claimed ? '<span class="tag" style="--tc:var(--green)">' + I('check') + '</span>' : '<span class="mail-dot"></span>') + '</div></button>';
  }
  return Object.assign(H('mail', 'Posta', S.mail.filter(m => !m.read).length + ' të palexuara', '#5f9fd8'), { body: b });
}
function mailDetailSheet(id) {
  const m = S.mail.find(x => x.id === id);
  if (!m) return mailSheet();
  m.read = true;
  const keys = Object.keys(m.items || {});
  let b = '<p class="fine" style="margin:0 0 8px">' + esc(m.from) + ' · ' + new Date(m.at).toLocaleDateString('sq-AL') + '</p>' +
    '<div class="card"><p style="margin:0">' + esc(m.body) + '</p></div>';
  if (keys.length) {
    b += '<div class="card"><div class="card-head"><span>Bashkëlidhur</span></div><div class="rewards">';
    for (const k of keys) {
      const v = m.items[k];
      if (k === 'crate') b += '<span class="reward">' + I('gift') + 'Kuti ' + (CRATE_NAMES[v] || v) + '</span>';
      else if (k === 'dossier') b += '<span class="reward">' + I('book') + v + ' dosje</span>';
      else if (k === 'speed') b += '<span class="reward">' + I('bolt') + (v / 3600) + ' orë</span>';
      else if (RES_META[k]) b += '<span class="reward">' + I(RICON[k]) + fmt(v) + '</span>';
    }
    b += '</div><div class="mt">' + B(m.claimed ? 'Marrë' : 'Merr shpërblimin', 'claimMail', id, 'gold block', m.claimed) + '</div></div>';
  }
  return Object.assign(H('mail', esc(m.subject), esc(m.from), '#5f9fd8'), { body: b });
}

function inventorySheet() {
  let b = '<div class="tabs">' + tab('Kutitë', 'invTab', 'crates', UI.invTab === 'crates') +
    tab('Pajisjet', 'invTab', 'gear', UI.invTab === 'gear') + tab('Përshpejtues', 'invTab', 'speed', UI.invTab === 'speed') + '</div>';
  if (UI.invTab === 'crates') {
    b += '<div class="crates">';
    for (const key of ['common', 'rare', 'epic', 'legendary']) {
      const n = S.items.crates[key] || 0;
      b += '<button class="crate" style="--rc:' + CRATE_COLORS[key] + '" data-act="openCrate" data-id="' + key + '" ' + (n < 1 ? 'disabled' : '') + '>' +
        I('gift') + '<b>Kuti ' + CRATE_NAMES[key] + '</b><small>' + n + ' në çantë</small><span class="open">' + (n ? 'Hap' : 'Bosh') + '</span></button>';
    }
    b += '</div><div class="card"><div class="card-head"><span>Dosje</span><span class="val">' + S.items.dossier + '</span></div>' +
      '<p class="fine">Për të ngritur nivelin e enforcëtorëve.</p></div>' +
      '<div class="card"><div class="card-head"><span>Besa</span><span class="val">' + (S.shield > now() ? fmtLeft(S.shield) : 'pa Besë') + '</span></div>' +
      '<p class="fine">Besa të mbron nga plaçkitja. Bie sapo sulmon.</p></div>';
  } else if (UI.invTab === 'gear') {
    if (!S.gear.length) b += empty('Asnjë pajisje.');
    for (const g of S.gear.slice().sort((a, c) => c.rarity - a.rarity)) {
      const rr = D.gearRarity[g.rarity], slot = D.gearSlots.find(s => s.id === g.slot);
      const owner = g.owner ? D.enf.find(e => e.id === g.owner) : null;
      b += '<div class="row"><span class="row-tile" style="--rc:' + rr.color + '">' + I('star') + '</span>' +
        '<div class="row-body"><b>' + esc(g.name) + '</b><small>' + rr.name + ' · ' + slot.name + ' · +' + rr.power + '</small></div>' +
        '<div class="row-end"><span class="tag" style="--tc:' + rr.color + '">' + (owner ? esc(owner.name.split(' ')[0]) : 'lirë') + '</span></div></div>';
    }
  } else {
    b += '<div class="card"><div class="card-head"><span>Përshpejtues</span><span class="val">' + (S.items.speed ? S.items.speed / 3600 + ' orë' : 'asnjë') + '</span></div>' +
      '<p class="fine">Zvogëlon ndërtimin aktiv me një orë.</p>' +
      '<div class="mt">' + B('Përdor', 'useSpeed', '', 'alt block', !S.items.speed) + '</div></div>';
  }
  return Object.assign(H('bag', 'Çanta', 'Kuti · pajisje · përshpejtues', '#a87bd8'), { body: b });
}

function eventsSheet() {
  const list = activeEvents();
  if (!list.length) return Object.assign(H('sparkles', 'Evenimentet', 'Asnjë aktiv'), { body: empty('Kthehu më vonë.') });
  let b = '';
  for (const ev of list) {
    const st = S.ev[ev.id];
    b += '<div class="card"><div class="card-head"><span style="color:' + ev.color + '">' + esc(ev.name) + '</span><span class="val">' + fmtLeft(st.until) + '</span></div>' +
      '<p class="fine">' + esc(ev.desc) + '</p>';
    ev.goals.forEach((g, i) => {
      const prog = Math.min(g.target, Math.floor(st.prog[g.stat] || 0));
      b += '<div class="row" style="padding:6px 0"><div class="row-body"><small>' + prog + ' / ' + g.target + '</small>' +
        bar(prog / g.target * 100, ev.color) + '</div><div class="row-end">' +
        (st.claimed[i] ? '<span class="tag" style="--tc:var(--green)">' + I('check') + '</span>' : B(String(g.gold), 'claimEvent', ev.id, 'sm gold', prog < g.target, 'data-n="' + i + '"')) + '</div></div>';
    });
    b += '</div>';
  }
  return Object.assign(H('sparkles', 'Evenimentet e Tiranës', 'Shpërblime me afat', '#d9a83f'), { body: b });
}

function loginSheet() {
  const avail = loginAvailable();
  let b = '<div class="login-grid">';
  D.login.forEach((r, i) => {
    const claimed = i < S.login.streak, today = i === S.login.streak && avail;
    b += '<div class="login-day ' + (claimed ? 'done' : '') + ' ' + (today ? 'today' : '') + '">' +
      '<small>Dita ' + r.day + '</small>' + I(r.crate ? 'gift' : r.arms ? 'arms' : r.cargo ? 'cargo' : 'cash') +
      '<b>' + r.gold + ' ◆</b>' + (claimed ? '<span class="ok">' + I('check') + '</span>' : '') + '</div>';
  });
  b += '</div><div class="mt">' + B(avail ? 'Merr shpërblimin' : 'Kthyer nesër', 'claimLogin', '', 'gold block', !avail) + '</div>' +
    '<div class="fine center" style="margin-top:8px">Hyr çdo ditë. Cikli rivendoset pas ditës 7.</div>';
  return Object.assign(H('calendar', 'Ditari i hyrjes', 'Dita ' + Math.min(7, S.login.streak + 1) + ' e 7', '#d9a83f'), { body: b });
}

function settingsSheet() {
  const sw = v => '<span class="switch ' + (v ? 'on' : '') + '"></span>';
  const b = '<div class="card">' +
    '<div class="kv"><span>Zëri</span><button data-act="toggleSound">' + sw(S.settings.sound) + '</button></div>' +
    '<div class="kv"><span>Animacione</span><button data-act="toggleMotion">' + sw(S.settings.motion) + '</button></div>' +
    '<div class="kv"><span>Konfirmo sulmet</span><button data-act="toggleConfirm">' + sw(S.settings.confirm) + '</button></div></div>' +
    '<div class="card"><div class="card-head"><span>Emri i fisit</span></div>' +
    '<div class="inline" style="margin-top:6px"><input id="famNameSet" maxlength="24" value="' + esc(S.family) + '">' + B('Ruaj', 'saveFamily', '', 'alt') + '</div></div>' +
    '<div class="card"><div class="card-head"><span>Ruajtja</span><span class="val">' + fmtT((now() - S.created) / 1000) + '</span></div>' +
    '<p class="fine">Përparimi ruhet vetvetiu. Kopjo kodin për ta transferuar.</p>' +
    '<div class="inline">' + B('Kopjo kodin', 'exportSave', '', 'ghost') + B('Ngarko kodin', 'importSave', '', 'ghost') + '</div>' +
    '<div id="saveBox" class="save-box"></div></div>' +
    '<div class="card" style="border-color:rgba(216,31,56,.28)"><div class="card-head"><span>Rivendosje</span></div>' +
    '<p class="fine">Fshin gjithë përparimin në këtë shfletues.</p>' +
    '<div class="mt">' + B('Fshi dhe fillo nga e para', 'resetGame', '', 'danger block') + '</div></div>' +
    '<div class="fine center">Tirana Mob · fiksion. Personazhet dhe institucionet janë të imagjinuara.</div>';
  return Object.assign(H('gear', 'Cilësimet', 'Zë, ruajtje dhe familja', '#b3a9a1'), { body: b });
}

function marketSheet() {
  let b = '';
  for (const t of MARKET) {
    const give = Object.keys(t.give).map(k => I(RICON[k]) + fmt(t.give[k])).join(' ');
    const get = Object.keys(t.get).map(k => k === 'crate' ? I('gift') + 'kuti' : I(RICON[k]) + fmt(t.get[k])).join(' ');
    b += '<div class="row"><span class="row-tile">' + I('handshake') + '</span>' +
      '<div class="row-body"><b>' + esc(t.name) + '</b><small>' + give + ' → ' + get + '</small></div>' +
      '<div class="row-end">' + B('Shkëmbe', 'trade', t.id, 'sm gold', !canAfford(t.give)) + '</div></div>';
  }
  return Object.assign(H('bag', 'Tregu i Zi', 'Shkëmbe tepricat', '#4fbf8f'), { body: b });
}

function directivesSheet() {
  let b = '';
  D.directives.forEach((d, i) => {
    const done = i < S.direct, cur = i === S.direct, ok = cur && d.check(S);
    b += '<div class="row" style="' + (done ? 'opacity:.5' : cur ? '' : 'opacity:.4') + '">' +
      '<span class="row-tile" style="--rc:' + (done ? 'var(--green)' : 'var(--gold)') + '">' +
      (done ? I('check') : '<span style="font-size:10px;font-weight:700">' + (i + 1) + '</span>') + '</span>' +
      '<div class="row-body"><b>' + esc(d.text) + '</b><small>' + d.gold + ' diamante · ' + fmt(d.cash) + ' lekë</small></div>' +
      '<div class="row-end">' + (cur ? B('Merr', 'claimDirective', '', 'sm gold', !ok) : '') + '</div></div>';
  });
  return Object.assign(H('flag', 'Urdhrat e familjes', S.direct + '/' + D.directives.length, '#d9a83f'), { body: b });
}

function buildMenuSheet() {
  let b = '<div class="fine center" style="margin-bottom:6px">' + activeQueues() + '/' + queueCount() + ' radhë të zëna</div>';
  for (const d of D.bld) {
    const st = S.b[d.id], lk = !isUnlocked(d.id) && st.l === 0, block = upgradeBlock(d.id);
    b += '<button class="row" style="width:100%;text-align:left" data-act="openBuilding" data-id="' + d.id + '">' +
      '<span class="row-tile" style="--rc:' + (lk ? 'var(--text-3)' : 'var(--gold)') + '">' + I(BLD_ICON[d.id] || 'hammer') + '</span>' +
      '<div class="row-body"><b>' + esc(d.name) + '</b><small>' + (st.l ? 'Nv ' + st.l : lk ? 'Hapet në Rezidencën Nv ' + d.unlock : 'E pandërtuar') +
      (block && !lk ? ' · ' + esc(block) : '') + '</small></div>' +
      '<div class="row-end">' + I(lk ? 'lock' : st.l ? 'arrowUp' : 'plus') + '</div></button>';
  }
  return Object.assign(H('hammer', 'Ndërto dhe përmirëso', queueCount() + ' radhë ndërtimi', '#d9a83f'), { body: b });
}

/* ---------------------------- historia ---------------------------- */
function storySheet() {
  const ch = currentChapter(), stage = polStage();
  let b = '';
  if (S.pol.stage >= 5) {
    const ending = S.pol.ending || 'reform';
    b += '<div class="card" style="border-color:rgba(217,168,63,.35)"><div class="card-head"><span style="color:var(--gold)">Epilogu</span>' +
      '<span class="val">' + (ending === 'reform' ? 'Reformë' : 'Heq dorë') + '</span></div><p>' +
      (ending === 'reform'
        ? 'Qeveria ra me votë, jo me gjak. Zgjedhjet u caktuan për në prill. Nuk e fituat qytetin — vetëm i dhatë kohë.'
        : 'Qeveria ra, por rruga mësoi se trysnia punon më shpejt se ligji. Ajo që mbetet është një qytet që të njeh dhe një çmim që nuk e ke paguar ende.') +
      '</p><div class="mt">' + B('Lexo epilogun', 'playEnding', '', 'gold block') + '</div></div>';
  } else if (ch) {
    const ready = chapterReady(), started = chapterIntroSeen(ch.id);
    b += '<div class="card" style="border-color:rgba(217,168,63,.28)"><div class="card-head"><span>Kapitull ' + ch.no + ' · ' + esc(ch.name) + '</span>' +
      '<span class="val">' + esc((ch.place || '').split('·')[1] || '') + '</span></div><p>' + esc(ch.goal) + '</p>' +
      bar(ch.check(S) ? 100 : 0, 'var(--gold)') + '<div class="mt">' +
      (ready ? B('Përfundo kapitullin', 'finishChapter', '', 'gold block')
        : B(started ? 'Shko te qyteti' : 'Fillo kapitullin', started ? 'goCity' : 'startChapter', '', 'alt block')) + '</div></div>';
  } else {
    b += '<div class="card"><div class="card-head"><span>Historia u mbyll</span></div><p>Të gjitha kapitujt u kaluan.</p></div>';
  }
  b += '<div class="card"><div class="card-head"><span>Gjendja politike</span><span class="val" style="color:var(--gold)">' + esc(stage.name) + '</span></div>' +
    '<div class="kv"><span>Mbështetje</span><b>' + Math.round(S.pol.movement) + ' / 100</b></div>' + bar(S.pol.movement, 'var(--green)') +
    '<div class="kv mt"><span>Skandal</span><b>' + Math.round(S.pol.scandal) + ' / 100</b></div>' + bar(S.pol.scandal, 'var(--gold)') +
    '<div class="mt">' + B('Hap politikën', 'openPolitics', '', 'alt block') + '</div></div>';
  if (romanceReady()) {
    b += '<div class="card" style="border-color:rgba(216,31,56,.3)"><div class="card-head"><span>Një natë, dy telefona</span></div>' +
      '<p>Drita dhe Elira të kërkuan të dyja. Nuk mund t\'u përgjigjesh të dyve.</p>' +
      '<div class="mt">' + B('Zgjidh', 'playHeart', '', 'gold block') + '</div></div>';
  }
  b += '<div class="sect">Njerëzit</div>';
  for (const p of D.people.filter(x => !x.antagonist)) {
    const t = trustOf(p.id);
    b += '<button class="person" data-act="openPerson" data-id="' + p.id + '">' + portrait(p.id) +
      '<div class="person-body"><b>' + esc(p.short) + '</b><small>' + esc(p.role) + '</small>' + bar(t, p.color) +
      '<small>' + trustLabel(t) + ' · ' + t + '/100</small></div><div class="person-end">' + I('chevron') + '</div></button>';
  }
  b += '<div class="sect">Kapitujt</div><div class="chapter-list">';
  D.chapters.forEach((c, i) => {
    const done = i < S.story.ch, cur = i === S.story.ch;
    b += '<div class="chapter-item ' + (done ? 'done' : cur ? 'current' : 'locked') + '">' +
      '<span class="ch-no">' + (done ? I('check') : c.no) + '</span>' +
      '<div class="ch-body"><b>' + esc(c.name) + '</b><small>' + esc(c.place) + '</small>' +
      (cur ? '<div class="ch-goal">' + esc(c.goal) + '</div>' : '') + '</div></div>';
  });
  b += '</div>';
  return Object.assign(H('book', 'Historia', ch ? 'Kapitull ' + ch.no + ' e ' + D.chapters.length : 'Epilogu', '#d9a83f'), { body: b });
}

function peopleSheet() {
  let b = '';
  for (const p of D.people) {
    const isAnt = !!p.antagonist, t = isAnt ? 0 : trustOf(p.id);
    b += '<button class="person" data-act="' + (isAnt ? 'toast' : 'openPerson') + '" data-id="' + (isAnt ? '' : p.id) + '">' +
      portrait(p.id) + '<div class="person-body"><b>' + esc(p.short) + '</b><small>' + esc(p.role) + '</small>' +
      (isAnt ? '<small style="color:var(--text-3)">Kundërshtar</small>'
        : bar(t, p.color) + '<small>' + trustLabel(t) + ' · ' + t + '/100</small>') +
      '</div><div class="person-end">' + (isAnt ? '<span class="tag" style="--tc:' + p.color + '">' + I('lock') + '</span>' : I('chevron')) + '</div></button>';
  }
  return Object.assign(H('crew', 'Njerëzit', 'Besimi hap rrugë të tjera', '#d81f38'), { body: b });
}

function personSheet(id) {
  const p = D.people.find(x => x.id === id);
  if (!p) return peopleSheet();
  const t = trustOf(id), talk = talkState(id), fav = favorState(id);
  const giftReady = 3 * HOUR - (now() - (S.people[id].giftAt || 0)) <= 0;
  const perkOn = perkActive(id);
  const b = '<div class="profile-head">' + portrait(id) +
    '<div class="profile-name"><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small>' +
    '<div class="profile-meta"><span class="tag" style="--tc:' + p.color + '">' + trustLabel(t) + '</span>' +
    (S.pol.romance === id ? '<span class="tag" style="--tc:var(--red)">' + I('heart') + ' i afërt</span>' : '') +
    '</div></div></div><p class="fine" style="margin:0 0 8px">' + esc(p.blurb) + '</p>' +
    '<div class="card"><div class="card-head"><span>Besimi</span><span class="val">' + t + ' / 100</span></div>' + bar(t, p.color) +
    (p.perk ? '<div class="fine ' + (perkOn ? 'ok' : '') + '" style="margin-top:6px">' + (perkOn ? I('check') + ' ' : '') +
      esc(p.perk.text) + (perkOn ? '' : ' · hapet në ' + p.perk.at) + '</div>' : '') + '</div>' +
    '<div class="actions-grid">' + B(I('mic') + ' Bisedo', 'talkPerson', id, 'alt', !talk.ok) +
    B(I('gift') + ' Dhuratë · ' + fmt(giftCost(id)), 'giftPerson', id, 'alt', !giftReady || S.res.cash < giftCost(id)) + '</div>' +
    '<div class="mt">' + B(I('handshake') + ' Kërko favor', 'favorPerson', id, 'block', !fav.ok) + '</div>' +
    (!fav.ok ? '<div class="fine center" style="margin-top:6px">' + esc(fav.why || '') + '</div>' : '') +
    (!talk.ok ? '<div class="fine center" style="margin-top:4px">' + esc(talk.why) + '</div>' : '');
  return Object.assign(H('user', esc(p.short), esc(p.role), p.color), { body: b });
}

function politicsSheet() {
  const st = polStage();
  let b = '<div class="card"><div class="card-head"><span>' + esc(st.name) + '</span><span class="val">' + Math.round(S.pol.movement) + ' / 100</span></div>' +
    '<p class="fine">' + esc(st.text) + '</p></div><div class="card">';
  const meters = [
    { k: 'Mbështetje', v: S.pol.movement, c: 'var(--green)' },
    { k: 'Skandal', v: S.pol.scandal, c: 'var(--gold)' },
    { k: 'Trysni policore', v: S.pol.heat, c: 'var(--red)' },
    { k: 'Integritet', v: S.pol.integrity, c: 'var(--blue)' }
  ];
  for (const m of meters) {
    b += '<div class="meter" style="--mc:' + m.c + '"><div class="meter-top"><b>' + m.k + '</b><span>' + Math.round(m.v) +
      (m.k === 'Trysni policore' ? ' · ' + heatLabel() : '') + '</span></div>' + bar(m.v, m.c) + '</div>';
  }
  b += '<div class="kv"><span>Protesta</span><b>' + S.pol.protests + '</b></div>' +
    '<div class="kv"><span>Dosje të publikuara</span><b>' + S.pol.exposes + '</b></div>' +
    '<div class="kv"><span>Zarfe</span><b>' + S.pol.bribes + '</b></div></div><div class="sect">Veprimet</div>';
  for (const a of D.pol.actions) {
    const state = polActionState(a);
    const cd = (a.cd || 0) * 1000 - (now() - (S.pol.lastAction[a.id] || 0));
    b += '<div class="action-card ' + (a.final ? 'final' : '') + '">' +
      '<span class="row-tile" style="--rc:' + (a.final ? 'var(--gold)' : 'var(--text-2)') + '">' + I(a.icon) + '</span>' +
      '<div class="row-body"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small>' +
      (a.cost ? costLine(a.cost) : '') + (cd > 0 ? '<small style="color:var(--text-3)">' + fmtT(cd / 1000) + '</small>' : '') + '</div>' +
      '<div class="row-end">' + B(a.final ? 'Nis' : 'Bëj', 'polAction', a.id, a.final ? 'gold' : 'alt', !state.ok) + '</div></div>';
    if (!state.ok && state.why) b += '<div class="fine warn" style="margin:-2px 0 6px 44px">' + esc(state.why) + '</div>';
  }
  b += '<div class="card"><div class="card-head"><span>Qeveria</span></div>' +
    '<p class="fine">Kryeministri Vasil Mara dhe ministrja Lira Kovaçi. Të dy fiksion.</p></div>';
  return Object.assign(H('scale', 'Politika', st.name, '#d81f38'), { body: b });
}

/* ---------------------------- raporti ----------------------------- */
function openBattleReport(r) {
  const mine = Math.max(1, r.mine || 0), theirs = Math.max(1, r.theirs || 0);
  const myPct = Math.round(mine / (mine + theirs) * 100);
  openModal('<div class="report"><div class="report-mark" style="--rc:' + (r.win ? 'var(--gold)' : 'var(--red)') + '">' +
    I(r.win ? 'crown' : 'skull') + '</div><h2>' + (r.win ? 'Fitore' : 'Humbje') + '</h2>' +
    '<div class="sub">' + esc(r.title || '') + '</div>' +
    '<div class="duel"><div class="duel-side"><small>Ti</small><b>' + fmt(mine) + '</b></div>' +
    '<div class="duel-mid">VS</div><div class="duel-side right"><small>Armiku</small><b>' + fmt(theirs) + '</b></div>' +
    '<div class="duel-bar"><i style="width:' + myPct + '%"></i><u></u></div></div>' +
    (r.rewards && r.rewards.length ? '<div class="rewards">' + r.rewards.map(x => '<span class="reward">' + (x.icon ? I(x.icon) : '') + esc(x.text) + '</span>').join('') + '</div>' : '') +
    (r.losses ? '<div class="fine warn">' + esc(r.losses) + '</div>' : '') +
    (r.note ? '<div class="fine">' + esc(r.note) + '</div>' : '') +
    '<div class="mt">' + B('Vazhdo', 'closeModal', '', 'gold block') + '</div></div>');
}

/* ----------------------------- fillimi --------------------------- */
function onboardingHTML() {
  const tip = D.tips[Math.floor(Math.random() * D.tips.length)];
  return '<div class="intro-scene">' +
    '<div class="intro-crest"><svg viewBox="0 0 48 48"><path d="M24 3.5 41 9v14c0 9.7-6.9 17-17 21.5C13.9 40 7 32.7 7 23V9z" fill="#2a1114" stroke="#d9a83f" stroke-opacity=".55" stroke-width="1.4"/><path d="m24 12 3.1 6.4 7 .9-5.1 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5.1-4.9 7-.9z" fill="#d9a83f"/></svg></div>' +
    '<h1>Tirana Mob</h1><div class="kicker">Bulevardi i vërtetë</div>' +
    '<p class="body">Kthehesh pas dymbëdhjetë vjetësh dhe gjen një letër mbi tavolinën e Nonit: toka i takon «zhvillimit», dhe nënshkrimi ka vulë ministrie.</p>' +
    '<p class="body">Nuk ke ushtri. Ke një kafe, një lagje dhe njerëz që kanë pritur dikë të qëndrojë përpara.</p>' +
    '<div class="intro-field"><label for="famName">Emri i fisit</label>' +
    '<input id="famName" maxlength="24" value="' + esc(D.world.familyDefault) + '" autocomplete="off"></div>' +
    '<div class="intro-note" style="margin-top:10px"><b style="color:var(--gold)">Këshilla:</b> ' + esc(tip) + '</div>' +
    '<div class="mt">' + B('Merr komandën', 'startGame', '', 'gold block lg') + '</div>' +
    '<div class="intro-note">Fiksion. Personazhet dhe institucionet janë të imagjinuara. Ruajtja mbetet në këtë pajisje.</div></div>';
}

function startGame() {
  const input = $('famName');
  const v = (input && input.value.trim().slice(0, 24)) || D.world.familyDefault;
  S.family = v; S.faction.name = v; S.firstRun = false;
  closeModalForce();
  addMail({
    from: 'Këshilli i familjes', subject: 'Mirë se u ktheve',
    body: 'Rezidenca është gati, radhët presin dhe lagja ka harruar emrin tënd. Nis nga themelet.',
    items: { cash: 1200, crate: 'rare' }
  });
  save(); renderHUD();
  markIntroSeen('kthimi');
  playDialogue('ch1_in', () => openSheet('story'));
  sfx('win');
}

function exportSave() {
  const box = $('saveBox');
  if (!box) return;
  try {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    box.innerHTML = '<textarea id="saveCode" readonly>' + esc(code) + '</textarea><div class="fine">Kopjo kodin dhe ruaje.</div>';
    const ta = $('saveCode'); if (ta) { ta.focus(); ta.select(); }
  } catch (e) { toast('Nuk mund të eksportohet'); }
}
function importSave() {
  const box = $('saveBox');
  if (!box) return;
  box.innerHTML = '<textarea id="saveCode" placeholder="Ngjit kodin…"></textarea><div class="mt">' + B('Ngarko', 'doImport', '', 'gold block') + '</div>';
}
function doImport() {
  const ta = $('saveCode');
  if (!ta || !ta.value.trim()) { toast('Kodi është bosh'); return; }
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(ta.value.trim()))));
    if (!data || !data.res || !data.b) throw new Error('bad');
    localStorage.setItem(D.saveKey, JSON.stringify(data));
    toast('U ngarkua. Po rifreskohet…');
    setTimeout(() => location.reload(), 700);
  } catch (e) { toast('Kodi nuk është i vlefshëm'); }
}
function saveFamily() {
  const input = $('famNameSet');
  if (!input) return;
  S.family = input.value.trim().slice(0, 24) || D.world.familyDefault;
  S.faction.name = S.family;
  save(); toast('Emri u ruajt'); renderSheet(); renderHUD();
}

/* ------------------------- tabela e ekraneve --------------------- */
const SHEETS = {
  building: a => buildingSheet(a.id),
  research: () => researchSheet(),
  train: () => trainSheet(),
  crew: () => crewSheet(),
  enforcer: a => enforcerSheet(a.id),
  gearPick: a => gearPickSheet(a),
  campaign: () => campaignSheet(),
  targets: () => targetsSheet(),
  rival: a => rivalSheet(a.id),
  kingpin: a => kingpinSheet(a.id),
  spot: a => spotSheet(a.id),
  tasks: () => tasksSheet(),
  faction: () => factionSheet(),
  mail: () => mailSheet(),
  mailDetail: a => mailDetailSheet(a.id),
  inventory: () => inventorySheet(),
  events: () => eventsSheet(),
  login: () => loginSheet(),
  settings: () => settingsSheet(),
  market: () => marketSheet(),
  directives: () => directivesSheet(),
  buildMenu: () => buildMenuSheet(),
  story: () => storySheet(),
  people: () => peopleSheet(),
  person: a => personSheet(a.id),
  politics: () => politicsSheet()
};

/* ---------------------------- veprimet --------------------------- */
const ACTIONS = {
  closeSheet: () => closeSheet(),
  closeModal: () => closeModal(),
  startGame: () => startGame(),
  toast: id => toast(id),
  openStory: () => openSheet('story'),
  openPeople: () => openSheet('people'),
  openPolitics: () => openSheet('politics'),
  openPerson: id => openSheet('person', { id: id }),
  goCity: () => { closeSheet(); nav('city'); },
  startChapter: () => {
    const ch = currentChapter();
    if (!ch) return;
    markIntroSeen(ch.id);
    playDialogue(ch.intro, () => openSheet('story'));
  },
  finishChapter: () => {
    const ch = currentChapter();
    if (!ch) return;
    const outro = ch.outro;
    if (!completeChapter()) return;
    toast('Kapitulli ' + ch.no + ' u mbyll');
    if (outro) playDialogue(outro, () => openSheet('story'));
    else openSheet('story');
  },
  playEnding: () => playDialogue(S.pol.ending === 'iron' ? 'end_iron' : 'end_reform', () => openSheet('story')),
  playHeart: () => playDialogue('heart', () => openSheet('story')),
  talkPerson: id => {
    const scene = talkTo(id);
    if (scene) playDialogue(scene, () => renderSheet());
    else { toast(shortName(id) + ' nuk ka gjë të re.'); renderSheet(); }
  },
  giftPerson: id => { giveGift(id); renderSheet(); },
  favorPerson: id => { askFavor(id); renderSheet(); },
  polAction: id => {
    const ok = doPolAction(id);
    if (ok && id === 'motion') playDialogue(S.pol.ending === 'iron' ? 'end_iron' : 'end_reform', () => openSheet('story'));
    else renderSheet();
  },
  dlgNext: () => dlgNext(),
  dlgChoose: id => dlgChoose(Number(id)),
  openBuilding: id => { View.select(id); openSheet('building', { id: id }); },
  openBuildMenu: () => openSheet('buildMenu'),
  startBuild: id => { startBuild(id); renderSheet(); },
  speedUp: qi => { speedUp(+qi); refreshSheet(); },
  askHelp: qi => { askHelp(+qi); refreshSheet(); },
  claimB: id => {
    const t = claimBuilding(id);
    if (t > 0) {
      const k = prodResource(id);
      const p = View.screenOfCity(BD(id).plot[0] + 1, BD(id).plot[1] + 1, 50);
      View.fly('+' + fmt(t), p.x, p.y, '#ffe6ad');
      View.burst(p.x, p.y, '#ffd76a');
      toast('+' + fmt(t) + ' ' + RES_META[k].name);
    } else toast('Magazina është plot ose bosh');
    renderSheet(); renderHUD();
  },
  claimAllBtn: () => claimAll(),
  openResearch: () => openSheet('research'),
  startResearch: id => { startResearch(id); renderSheet(); },
  speedResearch: () => { speedResearch(); refreshSheet(); },
  openTrain: () => openSheet('train'),
  trainTier: (id, n) => { UI.trainTier[id] = +n; renderSheet(); sfx('click'); },
  trainQty: id => { UI.trainQty = +id; renderSheet(); sfx('click'); },
  trainNow: id => { train(id, UI.trainTier[id] || 0, UI.trainQty); renderSheet(); },
  crewTab: id => { UI.crewTab = id; renderSheet(true); },
  openEnf: id => openSheet('enforcer', { id: id }),
  recruitEnf: id => { recruitEnf(id); renderSheet(); },
  enfLevel: id => { enfLevelUp(id); renderSheet(); },
  enfStar: id => { enfStarUp(id); renderSheet(); },
  openGearPick: (id, n) => openSheet('gearPick', { id: id, slot: n }),
  equipGear: (uid, enf) => { equipGear(+uid, enf); openSheet('enforcer', { id: enf }); },
  unequipGear: (uid, enf) => { unequipGear(+uid); openSheet('enforcer', { id: enf }); },
  campTab: id => { UI.campElite = id === 'elite'; renderSheet(true); },
  fightStage: id => {
    const parts = id.split('|');
    fightStage(Number(parts[0]), Number(parts[1]), UI.campElite);
  },
  targetTab: id => { UI.targetTab = id; renderSheet(true); },
  openRival: id => openSheet('rival', { id: id }),
  openKingpin: id => openSheet('kingpin', { id: id }),
  openSpot: id => openSheet('spot', { id: id }),
  scoutRival: id => { scoutRival(id); openSheet('rival', { id: id }); },
  attackRival: id => {
    if (S.settings.confirm === false || confirm('Sulmi heq Besën dhe ekipi niset menjëherë. Vazhdon?')) attackRival(id);
  },
  hitKingpin: id => { hitKingpin(id); },
  marchSpot: id => { marchSpot(id); },
  fightBruiser: () => { fightBruiser(); },
  openTargets: () => openSheet('targets'),
  taskTab: id => { UI.taskTab = id; renderSheet(true); },
  claimDaily: id => { claimDaily(id); renderSheet(); },
  claimChest: id => { claimDailyChest(+id); renderSheet(); },
  claimOrder: id => { claimOrder(id); renderSheet(); },
  claimAch: id => { claimAch(id); renderSheet(); },
  factionTab: id => { UI.facTab = id; renderSheet(true); },
  factionHelp: () => { factionHelp(); renderSheet(); },
  claimGift: () => { claimFactionGift(); renderSheet(); },
  factionResearch: id => { upgradeFactionResearch(id); renderSheet(); },
  shopBuy: id => { shopBuy(id); renderSheet(); },
  openMailbox: () => openSheet('mail'),
  openMail: id => {
    const m = S.mail.find(x => x.id === id);
    if (m) m.read = true;
    openSheet('mailDetail', { id: id });
    renderHUD();
  },
  claimMail: id => { claimMail(id); openSheet('mailDetail', { id: id }); },
  openInventory: () => openSheet('inventory'),
  invTab: id => { UI.invTab = id; renderSheet(true); },
  openCrate: id => { openCrate(id); refreshSheet(); },
  useSpeed: () => { useSpeedItem(); renderSheet(); },
  openEvents: () => openSheet('events'),
  claimEvent: (id, n) => { claimEventGoal(id, +n); renderSheet(); },
  openLogin: () => openSheet('login'),
  claimLogin: () => { claimLogin(); renderSheet(); },
  openSettings: () => openSheet('settings'),
  toggleSound: () => { S.settings.sound = !S.settings.sound; if (S.settings.sound) sfx('click'); renderSheet(); },
  toggleMotion: () => { S.settings.motion = !S.settings.motion; document.body.classList.toggle('no-motion', !S.settings.motion); renderSheet(); },
  toggleConfirm: () => { S.settings.confirm = !S.settings.confirm; renderSheet(); },
  saveFamily: () => saveFamily(),
  exportSave: () => exportSave(),
  importSave: () => importSave(),
  doImport: () => doImport(),
  resetGame: () => {
    if (!confirm('Të fshihet gjithë përparimi? Nuk mund të kthehet.')) return;
    localStorage.removeItem(D.saveKey);
    location.reload();
  },
  openMarket: () => openSheet('market'),
  trade: id => { doTrade(id); renderSheet(); },
  spinCasino: () => { spinCasino(); },
  openDirectives: () => openSheet('directives'),
  claimDirective: () => { claimDirective(); renderSheet(); },
  nav: id => nav(id)
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (!act || !ACTIONS[act]) return;
  if (t.disabled) return;
  e.preventDefault();
  e.stopPropagation();
  ACTIONS[act](t.dataset.id || '', t.dataset.n, t.dataset.s, t);
});

document.addEventListener('click', e => {
  const n = e.target.closest('[data-nav]');
  if (!n) return;
  nav(n.dataset.nav);
});

document.addEventListener('click', e => {
  if (e.target.id === 'scrim') closeSheet();
  if (e.target.id === 'modal' && e.target.dataset.locked !== '1') closeModal();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (DLG) return;
    if (modalOpen) closeModal(); else closeSheet();
  }
});

/* ------------------------------ nisja ---------------------------- */
function boot() {
  load();
  ensureEvents();
  refreshOrders(true);
  const away = (now() - S.last) / 1000;
  catchUp(away);
  S.staminaAt = now();
  S.energyAt = now();
  S.bruisers.at = now();
  View.init();
  View.setMode('city');
  document.body.dataset.mode = 'city';
  document.body.classList.toggle('no-motion', !S.settings.motion);
  hydrateIcons();
  renderHUD();
  renderSheet(true);
  setInterval(tick, 1000);
  setInterval(() => save(), 15000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  addEventListener('beforeunload', save);

  if (S.firstRun) openModal(onboardingHTML(), { locked: true, wide: true });
  else if (away > 180) setTimeout(() => toast('Mirë se u ktheve. Prodhimi vazhdoi edhe pa ty.'), 600);
  setTimeout(() => { S.hintSeen = 2; }, 45000);

  window.Game = {
    S: () => S,
    state: () => S,
    fmt: fmt,
    fmtT: fmtT,
    prodOf: prodOf,
    storedOf: storedOf,
    claimBubble: id => {
      const t = claimBuilding(id);
      if (t > 0) {
        const k = prodResource(id);
        const d = BD(id);
        const p = View.screenOfCity(d.plot[0] + 1, d.plot[1] + 1, 50);
        View.fly('+' + fmt(t), p.x, p.y, '#ffe6ad');
        View.burst(p.x, p.y, '#ffd76a');
        toast('+' + fmt(t) + ' ' + RES_META[k].name);
        renderSheet(); renderHUD();
      }
    },
    openBuilding: id => ACTIONS.openBuilding(id),
    openTarget: (kind, id) => {
      if (kind === 'rival') openSheet('rival', { id: id });
      else if (kind === 'kingpin') openSheet('kingpin', { id: id });
      else if (kind === 'spot') openSheet('spot', { id: id });
    },
    closeSheet: closeSheet,
    shieldLeft: () => Math.max(0, (S.shield - now()) / 1000),
    openTargets: () => openSheet('targets'),
    openStory: () => openSheet('story'),
    playDialogue: playDialogue
  };
  if (!localStorage.getItem(D.saveKey)) save();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
