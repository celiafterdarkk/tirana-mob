/* =====================================================================
   TIRANA MOB — Ikona
   Komplet SVG i vetëm, me vija 1.7px. Zëvendëson çdo emoji në ndërfaqe.
   Përdorimi: I('cash') -> '<svg class="ic">…</svg>'
   ===================================================================== */
'use strict';

const ICONS = {
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>',
  arms: '<path d="M3 10.5h9.5l3-2.5H21v3.5h-3.2l-1.6 2H13l-.8 3H9.5l.4-3H6.6L5 15H3z"/><path d="M9.2 12.4h3.4"/>',
  cargo: '<path d="M3.2 7.6 12 4l8.8 3.6v8.8L12 20l-8.8-3.6z"/><path d="M3.2 7.6 12 11.2l8.8-3.6M12 11.2V20"/>',
  metal: '<path d="M12 3.2 19.6 7.6v8.8L12 20.8 4.4 16.4V7.6z"/><circle cx="12" cy="12" r="3.4"/>',
  diamond: '<path d="M7.4 4h9.2l3.4 5-8 11-8-11z"/><path d="M3.9 9h16.2M9.5 4 12 20l2.5-16"/>',
  bolt: '<path d="M13.5 2.5 4.5 13.5h6L9 21.5 19 10h-6z"/>',
  battery: '<rect x="2.5" y="8" width="16.5" height="8.5" rx="2"/><path d="M21.5 10.6v3.2"/><path d="M6 11.4v2.2M9.4 11.4v2.2"/>',
  shield: '<path d="M12 2.8 5 5.6v6.1c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V5.6z"/><path d="m9.2 12 2 2 3.6-4"/>',
  heart: '<path d="M12 20.4S3.6 15.2 3.6 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.4 2.9c0 5.6-8.4 10.8-8.4 10.8z"/>',
  star: '<path d="m12 3.2 2.7 5.7 6.1.8-4.5 4.3 1.2 6.2-5.5-3-5.5 3 1.2-6.2L3.2 9.7l6.1-.8z"/>',
  crown: '<path d="M3 7.6l3.6 3L12 4.4l5.4 6.2 3.6-3-2 11.4H5z"/><path d="M5 19h14"/>',
  hammer: '<path d="m13.5 6.5 4-4 4 4-4 4z"/><path d="M15.5 8.5 6 18a2.1 2.1 0 0 1-3-3l9.5-9.5"/>',
  flask: '<path d="M9.5 3h5v5.2l4.6 8.4A2.6 2.6 0 0 1 16.8 21H7.2a2.6 2.6 0 0 1-2.3-4.4L9.5 8.2z"/><path d="M7 15h10M9.5 3h5"/>',
  car: '<path d="M3 15.5v-3l2-4.6A2.4 2.4 0 0 1 7.2 6.5h9.6A2.4 2.4 0 0 1 19 8l2 4.6v3z"/><path d="M5 15.5v2.2M19 15.5v2.2M5.5 12.6h13"/><circle cx="7.4" cy="15.6" r="1.5"/><circle cx="16.6" cy="15.6" r="1.5"/>',
  city: '<path d="M3 21V9.5l5-2.5v14M8 21V4l6 3v14M14 21V10l7 2.6V21"/><path d="M2 21h20M10.5 9h1M10.5 12.5h1M10.5 16h1M16.6 14h1.4M16.6 17.4h1.4"/>',
  crew: '<circle cx="8.5" cy="8" r="3.2"/><path d="M2.6 20a6 6 0 0 1 11.8 0"/><path d="M16 5.4a3.1 3.1 0 0 1 0 6"/><path d="M17.4 14.2A5.4 5.4 0 0 1 21.6 19"/>',
  flag: '<path d="M5 21V3.6"/><path d="M5 4.4h13l-2.4 4.2L18 13H5"/>',
  book: '<path d="M4 4.4h6.2A2.8 2.8 0 0 1 13 7.2V21a2.4 2.4 0 0 0-2.4-2.4H4z"/><path d="M20 4.4h-6.2A2.8 2.8 0 0 0 11 7.2V21a2.4 2.4 0 0 1 2.4-2.4H20z"/>',
  map: '<path d="m3 6.4 5.4-2.2 7.2 2.4L21 4.4v13.2L15.6 20l-7.2-2.4L3 19.6z"/><path d="M8.4 4.2v13.4M15.6 6.6V20"/>',
  handshake: '<path d="m3 11.4 4.4-4 4.2 1.6 4.2-1.6 4.2 4"/><path d="M7.4 12.6 12 17l2-2 2.4 2.4"/><path d="m3 11.4 4.4 4M21 11.4l-4.4 4"/>',
  mail: '<rect x="2.6" y="5" width="18.8" height="14" rx="2.2"/><path d="m3.4 6.6 8.6 6 8.6-6"/>',
  bag: '<path d="M5 8.4h14l-1 12.2H6z"/><path d="M9 8.4V6.2A3 3 0 0 1 15 6.2v2.2"/><path d="M9.4 12v2.6M14.6 12v2.6"/>',
  sparkles: '<path d="m12 3 1.7 4.6L18.4 9.3l-4.7 1.7L12 15.6l-1.7-4.6L5.6 9.3l4.7-1.7z"/><path d="m18.4 15 .9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7.4 14h2M12 14h2M16.6 14h.2M7.4 17.6h2M12 17.6h2"/>',
  tasks: '<path d="m3.4 7 2 2 3.4-3.6M3.4 16l2 2 3.4-3.6"/><path d="M12 7h9M12 16h9"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  lock: '<rect x="4.6" y="10.4" width="14.8" height="10.6" rx="2.4"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/><path d="M12 14.4v2.6"/>',
  check: '<path d="m4.6 12.6 4.8 4.8 10-10.6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevron: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  eye: '<path d="M2.4 12S6 5.6 12 5.6 21.6 12 21.6 12 18 18.4 12 18.4 2.4 12 2.4 12z"/><circle cx="12" cy="12" r="3"/>',
  badge: '<path d="M12 2.6 14.6 5l3.4-.2.6 3.3 2.6 2.2-1.8 2.9.6 3.3-3.3.9L14.9 21 12 18.9 9.1 21l-1.8-3.6-3.3-.9.6-3.3-1.8-2.9L5.4 8.1l.6-3.3L9.4 5z"/><circle cx="12" cy="11.4" r="2.6"/>',
  scale: '<path d="M12 4v16M7 20h10M4 8h16"/><path d="M4 8 1.6 14h4.8zM20 8l-2.4 6h4.8z"/>',
  megaphone: '<path d="M4 10.4v3.2a2 2 0 0 0 2 2h1.4L18 20V4L7.4 8.4H6a2 2 0 0 0-2 2z"/><path d="M7.4 15.6V20l3.6 1v-5.2"/>',
  camera: '<rect x="2.8" y="6.6" width="18.4" height="13" rx="2.6"/><path d="M8.4 6.6 9.8 4h4.4l1.4 2.6"/><circle cx="12" cy="13.2" r="3.4"/>',
  phone: '<rect x="6.4" y="2.6" width="11.2" height="18.8" rx="2.6"/><path d="M10.4 18.4h3.2"/>',
  gift: '<path d="M3.6 9.4h16.8v11H3.6z"/><path d="M2.6 9.4h18.8v3.2H2.6zM12 9.4v11"/><path d="M12 9.4S10.6 4 8 4a2.4 2.4 0 0 0 0 4.8M12 9.4S13.4 4 16 4a2.4 2.4 0 0 1 0 4.8"/>',
  timer: '<circle cx="12" cy="13.4" r="7.6"/><path d="M12 9.6v4l2.6 1.6M9.4 2.6h5.2"/>',
  arrowUp: '<path d="M12 20V5M5.6 11.4 12 5l6.4 6.4"/>',
  news: '<path d="M3.4 5h13.2v14H5.6a2.2 2.2 0 0 1-2.2-2.2z"/><path d="M16.6 8.6h4v8.2a2.2 2.2 0 0 1-4 0z"/><path d="M6.6 8.6h6.4M6.6 12h6.4M6.6 15.4h4"/>',
  mic: '<rect x="9" y="2.6" width="6" height="11" rx="3"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3.4M8.6 21.4h6.8"/>',
  key: '<circle cx="8" cy="8" r="4.4"/><path d="m11.4 11.4 8 8M16 15.4l2-2M18.4 17.8l2-2"/>',
  skull: '<path d="M12 2.8c-4.4 0-7.4 3-7.4 7 0 2.4 1 4 2.4 5.2v3h2.6v2.2h4.8V18H17v-3c1.4-1.2 2.4-2.8 2.4-5.2 0-4-3-7-7.4-7z"/><circle cx="9.2" cy="10" r="1.5"/><circle cx="14.8" cy="10" r="1.5"/><path d="M11 14h2"/>',
  warning: '<path d="M12 3.4 21.4 20H2.6z"/><path d="M12 9.4v4.4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.4M12 7.8h.01"/>',
  user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.6 20.4a7.4 7.4 0 0 1 14.8 0"/>',
  search: '<circle cx="10.6" cy="10.6" r="6.6"/><path d="m15.4 15.4 4.6 4.6"/>',
  coffee: '<path d="M4 8h12v6.6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 9.4h2.2a2.6 2.6 0 0 1 0 5.2H16M3 21h14"/>',
  house: '<path d="m3.4 10.6 8.6-7 8.6 7"/><path d="M5.6 9.4V20h12.8V9.4"/><path d="M10 20v-5.4h4V20"/>',
  factory: '<path d="M3 20V9.4l5.4 3.2V9.4L14 12.6V6h7v14z"/><path d="M17.4 9.4h.01M17.4 13h.01"/>',
  tower: '<path d="M9 20.6V6.4L12 2.6l3 3.8v14.2"/><path d="M7 20.6h10M12 2.6V6.4M10 9.4h4M10 13h4M10 16.6h4"/>',
  tent: '<path d="M12 3.4 21 20.4H3z"/><path d="M12 3.4v17M8 20.4l4-6 4 6"/>',
  moon: '<path d="M20 14.4A8.6 8.6 0 0 1 9.6 4 8.6 8.6 0 1 0 20 14.4z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.8M12 18.6v2.8M2.6 12h2.8M18.6 12h2.8M5.4 5.4l2 2M16.6 16.6l2 2M18.6 5.4l-2 2M7.4 16.6l-2 2"/>',
  person: '<circle cx="12" cy="7.4" r="3.4"/><path d="M6 20.4c0-3.4 2.7-6 6-6s6 2.6 6 6"/>'
};

(function injectSprite() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>` +
    Object.keys(ICONS).map(k => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</symbol>`).join('') +
    `</defs></svg>`;
  const mount = () => {
    if (document.getElementById('icon-sprite')) return;
    const d = document.createElement('div');
    d.id = 'icon-sprite';
    d.innerHTML = svg;
    document.body.insertBefore(d.firstChild, document.body.firstChild);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();

function hydrateIcons(root) {
  (root || document).querySelectorAll('[data-ic]').forEach(el => {
    if (el.dataset.icDone) return;
    el.innerHTML = I(el.dataset.ic);
    el.dataset.icDone = '1';
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => hydrateIcons());
else hydrateIcons();

function I(name, cls) {
  if (!ICONS[name]) name = 'info';
  return `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}
