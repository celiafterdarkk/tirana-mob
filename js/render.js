/* =====================================================================
   TIRANA MOB — Vizatimi
   Qyteti izometrik, harta e Tiranes, drita e ditës, trafiku, ndërtimet.
   Lexon gjendjen vetëm përmes Game.S() dhe API-t të lojës.
   ===================================================================== */
'use strict';

const View = (() => {
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');

  const TW = 64, TH = 32, N = 15, CX = 7.5, CY = 7.5;
  const PAL = {
    red: '#c8102e', red2: '#e33b45', black: '#151312', cream: '#f2e7d2',
    gold: '#e8b74a', stone: '#cdbfa6', stoneDark: '#a8997f',
    terracotta: '#b5543b', grass: '#6f8f5a'
  };

  let W = 0, H = 0, dpr = 1;
  let mode = 'city';
  let baseZoom = 1, Z = 1;
  let panX = 0, panY = 0;
  let camZoom = 1;
  let baseX = 0, baseY = 0;
  let mapSize = 400, mapCX = 0, mapCY = 0, mapZoom = 1;
  let selected = null;
  let time = 0, lastFrame = 0, raf = 0;
  let dragging = false, dragMoved = 0, lastPX = 0, lastPY = 0;
  let pinch = null;

  const bubbles = [];       // {id, x, y, r}
  let mapPins = [];         // {kind, id, x, y, r}
  const floats = [];        // floating labels
  const particles = [];     // {x,y,vx,vy,life,max,color,size,icon}
  let lastSmoke = 0;
  let flash = 0;

  /* ------------------------------------------------------------------ */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash = (a, b, c) => {
    let h = (a * 374761393 + b * 668265263 + (c || 0) * 1442695041) & 0x7fffffff;
    h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff;
    return (h % 1000) / 1000;
  };

  function iso(x, y) {
    return [baseX + ((x - CX) - (y - CY)) * TW / 2 * Z,
            baseY + ((x - CX) + (y - CY)) * TH / 2 * Z];
  }
  function pt(x, y, h) { const p = iso(x, y); return [p[0], p[1] - (h || 0) * Z]; }
  function invert(sx, sy) {
    const u = (sx - baseX) / (TW / 2 * Z);
    const v = (sy - baseY) / (TH / 2 * Z);
    return [(u + v) / 2 + CX, (v - u) / 2 + CY];
  }

  function poly(pts, fill, stroke, lw) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function shade(hex, f, a) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
    const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
    const b = clamp(Math.round((n & 255) * f), 0, 255);
    return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
  }
  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(str, x, y, size, color, align, weight) {
    ctx.font = `${weight || 600} ${size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function shadowText(str, x, y, size, color, align) {
    ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  /* ------------------------------------------------------------------ */
  /*  Kulla e ditës                                                      */
  /* ------------------------------------------------------------------ */
  function hour() {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }
  function dayness() {
    const h = hour();
    if (h < 6) return 0;
    if (h < 8) return (h - 6) / 2;
    if (h < 18) return 1;
    if (h < 20.5) return 1 - (h - 18) / 2.5;
    return 0;
  }
  const SKY = [
    { h: 0, top: '#070c1a', bot: '#131f33' },
    { h: 5, top: '#101a30', bot: '#3a3550' },
    { h: 6.5, top: '#5a7fa8', bot: '#e7b48b' },
    { h: 9, top: '#7db9dd', bot: '#d8e8ec' },
    { h: 13, top: '#78bce4', bot: '#cfe6f2' },
    { h: 17, top: '#8fc2dc', bot: '#f1d9b0' },
    { h: 19.5, top: '#5d5f8b', bot: '#e08a5e' },
    { h: 21, top: '#1c2544', bot: '#3c2c44' },
    { h: 24, top: '#070c1a', bot: '#131f33' }
  ];
  function skyColors() {
    const h = hour();
    let a = SKY[0], b = SKY[SKY.length - 1];
    for (let i = 0; i < SKY.length - 1; i++) {
      if (h >= SKY[i].h && h <= SKY[i + 1].h) { a = SKY[i]; b = SKY[i + 1]; break; }
    }
    const t = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
    return [mix(a.top, b.top, t), mix(a.bot, b.bot, t)];
  }
  function mix(h1, h2, t) {
    const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
    const c = (x, y) => Math.round(lerp((x >> 8) & 255, (y >> 8) & 255, t));
    return `rgb(${c(a, b)},${c(a, b)},${c(a, b)})`;
  }
  function isNight() { const h = hour(); return h < 6.3 || h > 20.2; }

  /* ------------------------------------------------------------------ */
  /*  Sfondi i qytetit                                                   */
  /* ------------------------------------------------------------------ */
  const STARS = [];
  for (let i = 0; i < 90; i++) STARS.push([hash(i, 1), hash(i, 2), hash(i, 3)]);
  const CLOUDS = [];
  for (let i = 0; i < 6; i++) CLOUDS.push({ x: hash(i, 7), y: 0.06 + hash(i, 8) * 0.24, s: 0.5 + hash(i, 9), v: 0.002 + hash(i, 10) * 0.004 });

  function drawSky(hz) {
    const [top, bot] = skyColors();
    const g = ctx.createLinearGradient(0, 0, 0, hz + 40);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 40);

    const night = 1 - dayness();
    if (night > 0.05) {
      for (const s of STARS) {
        const tw = 0.55 + 0.45 * Math.sin(time * 0.0016 + s[2] * 12);
        ctx.globalAlpha = night * tw * 0.9;
        ctx.fillStyle = s[2] > 0.8 ? '#cfe4ff' : '#ffffff';
        ctx.fillRect(s[0] * W, s[1] * hz * 0.92, s[2] > 0.6 ? 2 : 1.4, s[2] > 0.6 ? 2 : 1.4);
      }
      ctx.globalAlpha = 1;
    }

    // dielli / hëna
    const h = hour();
    if (h > 5.5 && h < 19.5) {
      const t = (h - 5.5) / 14;
      const sx = W * (0.08 + t * 0.84);
      const sy = hz * (0.62 - Math.sin(t * Math.PI) * 0.48);
      const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
      glow.addColorStop(0, 'rgba(255,232,160,.55)');
      glow.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sx - 100, sy - 100, 200, 200);
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(sx, sy, 18, 0, 7); ctx.fill();
    } else {
      const t = ((h + 24 - 19.5) % 24) / 10;
      const mx = W * (0.1 + t * 0.8);
      const my = hz * (0.5 - Math.sin(t * Math.PI) * 0.34);
      const glow = ctx.createRadialGradient(mx, my, 2, mx, my, 70);
      glow.addColorStop(0, 'rgba(200,215,255,.35)');
      glow.addColorStop(1, 'rgba(180,200,255,0)');
      ctx.fillStyle = glow; ctx.fillRect(mx - 80, my - 80, 160, 160);
      ctx.fillStyle = '#e8eefc';
      ctx.beginPath(); ctx.arc(mx, my, 14, 0, 7); ctx.fill();
      ctx.fillStyle = top; ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(mx + 5, my - 4, 13, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // re
    ctx.save();
    for (const c of CLOUDS) {
      const x = ((c.x + time * 0.000006 * c.v * 1000) % 1.2 - 0.1) * W;
      const y = c.y * hz;
      ctx.globalAlpha = 0.28 + night * 0.05;
      ctx.fillStyle = night > 0.4 ? '#4a5878' : '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, y, 54 * c.s, 15 * c.s, 0, 0, 7);
      ctx.ellipse(x + 34 * c.s, y + 4, 38 * c.s, 12 * c.s, 0, 0, 7);
      ctx.ellipse(x - 30 * c.s, y + 5, 32 * c.s, 10 * c.s, 0, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMountains(hz) {
    const layers = [
      { y: hz + 6, h: 0.20, c: '#8ea3b5', a: 0.55, s: 0.7 },
      { y: hz + 18, h: 0.15, c: '#6f889b', a: 0.7, s: 1.1 },
      { y: hz + 30, h: 0.10, c: '#5b7285', a: 0.85, s: 1.5 }
    ];
    for (const L of layers) {
      ctx.beginPath();
      ctx.moveTo(-20, L.y + 90);
      const peaks = 7;
      for (let i = 0; i <= peaks; i++) {
        const x = (-0.05 + i / peaks * 1.1) * W;
        const y = L.y - (Math.sin(i * 1.7 + L.s * 3) * 0.5 + 0.5) * H * L.h;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W + 20, L.y + 90);
      ctx.closePath();
      ctx.globalAlpha = L.a;
      ctx.fillStyle = L.c;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Dajti me dëborë
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#eef3f6';
    ctx.beginPath();
    ctx.moveTo(W * 0.62, hz - H * 0.045);
    ctx.lineTo(W * 0.70, hz - H * 0.115);
    ctx.lineTo(W * 0.745, hz - H * 0.075);
    ctx.lineTo(W * 0.72, hz - H * 0.07);
    ctx.lineTo(W * 0.70, hz - H * 0.09);
    ctx.lineTo(W * 0.665, hz - H * 0.05);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawSkyline(hz) {
    const night = isNight();
    const base = hz + 8;
    const lit = night ? 0.85 : 0.15;
    const block = (x, w, h, tint) => {
      const c = tint || '#6a6270';
      ctx.fillStyle = shade(c, 0.85 + hash(x * 100, h) * 0.3);
      ctx.fillRect(x, base - h, w, h);
      // dritare
      const cols = Math.max(2, Math.floor(w / 9));
      const rows = Math.max(2, Math.floor(h / 11));
      for (let r = 0; r < rows; r++) {
        for (let c2 = 0; c2 < cols; c2++) {
          const on = hash(x + c2, r, h) < lit;
          ctx.fillStyle = on ? 'rgba(255,206,120,.85)' : 'rgba(20,24,34,.35)';
          ctx.fillRect(x + 3 + c2 * (w - 6) / cols, base - h + 4 + r * (h - 8) / rows, Math.max(1.6, (w - 6) / cols * 0.55), Math.max(1.6, (h - 8) / rows * 0.45));
        }
      }
    };

    // blloqe socialiste
    block(W * 0.01, W * 0.085, H * 0.085, '#7c6f6a');
    block(W * 0.10, W * 0.06, H * 0.115, '#6f6560');
    block(W * 0.78, W * 0.09, H * 0.10, '#736a66');
    block(W * 0.88, W * 0.07, H * 0.075, '#7a6f68');
    block(W * 0.33, W * 0.05, H * 0.06, '#6b6360');

    // Kulla e Sahatit
    const cx1 = W * 0.215, tw = Math.max(7, W * 0.013), th = H * 0.15;
    ctx.fillStyle = '#d8cbb4';
    ctx.fillRect(cx1 - tw / 2, base - th, tw, th);
    ctx.fillStyle = '#a8997f';
    ctx.fillRect(cx1 - tw / 2 - 2, base - th - 4, tw + 4, 5);
    ctx.fillStyle = '#2a2622';
    ctx.beginPath(); ctx.arc(cx1, base - th + 12, tw * 0.55, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f2e7d2'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx1, base - th + 12); ctx.lineTo(cx1, base - th + 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx1, base - th + 12); ctx.lineTo(cx1 + 3, base - th + 13); ctx.stroke();

    // Xhamia — kupolë dhe minare
    const mx = W * 0.285;
    ctx.fillStyle = '#cfc3ad';
    ctx.fillRect(mx - 22, base - 20, 44, 20);
    ctx.beginPath(); ctx.arc(mx, base - 20, 17, Math.PI, 0); ctx.fillStyle = '#8f9a86'; ctx.fill();
    ctx.fillStyle = '#cfc3ad';
    ctx.fillRect(mx - 34, base - 42, 5, 42);
    ctx.beginPath(); ctx.moveTo(mx - 31.5, base - 50); ctx.lineTo(mx - 37, base - 40); ctx.lineTo(mx - 26, base - 40); ctx.closePath();
    ctx.fillStyle = '#8f9a86'; ctx.fill();

    // Katedralja
    const kx = W * 0.36;
    ctx.fillStyle = '#b9b2a6';
    ctx.fillRect(kx - 26, base - 34, 52, 34);
    ctx.beginPath(); ctx.moveTo(kx - 24, base - 34); ctx.lineTo(kx - 14, base - 62); ctx.lineTo(kx - 4, base - 34); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(kx + 4, base - 34); ctx.lineTo(kx + 14, base - 62); ctx.lineTo(kx + 24, base - 34); ctx.closePath(); ctx.fill();

    // Piramida
    const px = W * 0.44;
    ctx.fillStyle = 'rgba(210,205,190,.9)';
    ctx.beginPath();
    ctx.moveTo(px - 30, base); ctx.lineTo(px, base - H * 0.095); ctx.lineTo(px + 32, base - H * 0.075);
    ctx.lineTo(px + 14, base); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,70,70,.35)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      ctx.beginPath();
      ctx.moveTo(px - 30 + 30 * t, base - (base - (base - H * 0.095)) * 0);
      ctx.lineTo(px - 30 + 30 * t, base);
      ctx.stroke();
    }

    // antena
    const ax = W * 0.535, ah = H * 0.19;
    ctx.strokeStyle = '#9a9aa4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, base); ctx.lineTo(ax, base - ah); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax - 9, base - ah * 0.62); ctx.lineTo(ax + 9, base - ah * 0.62); ctx.stroke();
    ctx.fillStyle = isNight() ? '#ff5a5a' : '#c8ccd4';
    ctx.beginPath(); ctx.arc(ax, base - ah, 2.2, 0, 7); ctx.fill();

    // blloqe të tjera
    block(W * 0.56, W * 0.08, H * 0.07, '#776c66');
    block(W * 0.66, W * 0.05, H * 0.095, '#6b625d');
    block(W * 0.72, W * 0.05, H * 0.055, '#7d7269');

    // mjegull
    const g = ctx.createLinearGradient(0, base - 30, 0, base + 26);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, night ? 'rgba(16,20,30,.85)' : 'rgba(224,224,206,.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, base - 30, W, 56);
  }

  /* ------------------------------------------------------------------ */
  /*  Toka, rruga, lumi                                                  */
  /* ------------------------------------------------------------------ */
  function drawGround(hz) {
    const night = isNight();
    const g = ctx.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, night ? '#26301f' : '#8aa06a');
    g.addColorStop(0.35, night ? '#1c2618' : '#6f8c52');
    g.addColorStop(1, night ? '#131b12' : '#557141');
    ctx.fillStyle = g;
    ctx.fillRect(0, hz, W, H - hz);

    // Lana — shirit uji në thellësi
    const rp = [
      pt(-9, 6.5), pt(4, 4.2), pt(12, 5.0), pt(22, 2.5),
      pt(22, 4.0), pt(12, 7.0), pt(4, 6.2), pt(-9, 8.6)
    ];
    ctx.save();
    const grd = ctx.createLinearGradient(0, hz + 40, 0, hz + 160);
    grd.addColorStop(0, night ? '#173a4a' : '#5fa6bf');
    grd.addColorStop(1, night ? '#0d2230' : '#3d7f99');
    poly(rp, grd);
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#d9f3ff'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.00004 + i * 0.2) % 1;
      const y = hz + 70 + t * 70;
      ctx.beginPath();
      ctx.moveTo(W * 0.1 + i * W * 0.17, y);
      ctx.lineTo(W * 0.1 + i * W * 0.17 + 30, y + 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Liqeni në të djathtë
    ctx.save();
    const lg = ctx.createLinearGradient(W * 0.8, hz, W, hz + 120);
    lg.addColorStop(0, night ? '#14303f' : '#4f9bb5');
    lg.addColorStop(1, night ? '#0a1d29' : '#2f7189');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(W * 0.94, hz + 54, W * 0.16, 30, -0.12, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 0.4; ctx.strokeStyle = '#cfefff'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(W * 0.94, hz + 52 + i * 7, W * 0.10 - i * 8, 3, 0, 0, 7);
      ctx.stroke();
    }
    ctx.restore();

    // pemë të mëdha përreth
    for (let i = 0; i < 18; i++) {
      const sx = (i / 18) * W + 20 * Math.sin(i * 2.3);
      const sy = hz + 40 + hash(i, 4) * 90;
      if (sx > W * 0.2 && sx < W * 0.8) continue;
      treeStone(sx, sy, 0.6 + hash(i, 5) * 0.7);
    }
  }

  function treeStone(sx, sy, s) {
    const night = isNight();
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(sx + 4 * s, sy + 4 * s, 18 * s, 7 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = night ? '#3a2f22' : '#6b5136';
    ctx.fillRect(sx - 2 * s, sy - 16 * s, 4 * s, 18 * s);
    const c = night ? '#1f3a24' : '#3f6b3a';
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(sx, sy - 26 * s, 15 * s, 0, 7); ctx.fill();
    ctx.fillStyle = shade(c, 1.25, 0.7);
    ctx.beginPath(); ctx.arc(sx - 5 * s, sy - 31 * s, 9 * s, 0, 7); ctx.fill();
  }

  function drawGrid() {
    const night = isNight();
    // baza e kompleksit
    const a = pt(-0.55, -0.55), b = pt(15.55, -0.55), c = pt(15.55, 15.55), d = pt(-0.55, 15.55);
    poly([a, b, c, d], night ? '#262422' : '#9a8f79');
    const a2 = pt(-0.28, -0.28), b2 = pt(15.28, -0.28), c2 = pt(15.28, 15.28), d2 = pt(-0.28, 15.28);
    poly([a2, b2, c2, d2], night ? '#3b3733' : '#c3b8a0');
    if (texReady(TEX.cobblestone_floor)) {
      const P = { O: a2, U: [b2[0] - a2[0], b2[1] - a2[1]], V: [d2[0] - a2[0], d2[1] - a2[1]] };
      const rx = Math.max(2, Math.round(Math.hypot(P.U[0], P.U[1]) / (58 * Z)));
      const ry = Math.max(2, Math.round(Math.hypot(P.V[0], P.V[1]) / (58 * Z)));
      texQuad(P, TEX.cobblestone_floor, rx, ry, night ? 0.30 : 0.42);
    }
    // shtresa e pllakave
    ctx.save();
    ctx.globalAlpha = night ? 0.5 : 0.42;
    ctx.strokeStyle = night ? 'rgba(0,0,0,.45)' : 'rgba(92,76,58,.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 15; i++) {
      const p1 = pt(i, -0.28), p2 = pt(i, 15.28);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      const q1 = pt(-0.28, i), q2 = pt(15.28, i);
      ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
    }
    // hije e butë në cepat
    ctx.globalAlpha = night ? 0.18 : 0.12;
    ctx.strokeStyle = night ? '#000' : '#4a3c2c';
    ctx.lineWidth = 5 * Z;
    poly([a2, b2, c2, d2], null, night ? '#000' : '#4a3c2c', 5 * Z);
    ctx.restore();
  }

  function drawRoads() {
    const night = isNight();
    const asphalt = night ? '#2f3138' : '#5c5a58';
    const line = night ? 'rgba(220,200,140,.55)' : 'rgba(240,225,180,.8)';
    // Bulevardet kalojnë në korridoret e lira mes parcelave.
    const bands = [
      { a: [9.5, -3], b: [9.5, 18], w: 0.9 },
      { a: [-3, 5.5], b: [18, 5.5], w: 0.9 },
      { a: [-3, 9.5], b: [18, 9.5], w: 0.9 }
    ];
    for (const r of bands) {
      const [x1, y1] = r.a, [x2, y2] = r.b;
      const w = r.w;
      const pts = [pt(x1 - w / 2, y1), pt(x2 - w / 2, y2), pt(x2 + w / 2, y2), pt(x1 + w / 2, y1)];
      poly(pts, asphalt);
      if (texReady(TEX.asphalt_floor)) {
        const P = { O: pts[0], U: [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], V: [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]] };
        const rx = Math.max(2, Math.round(Math.hypot(P.U[0], P.U[1]) / (52 * Z)));
        const ry = Math.max(1, Math.round(Math.hypot(P.V[0], P.V[1]) / (34 * Z)));
        texQuad(P, TEX.asphalt_floor, rx, ry, night ? 0.55 : 0.8);
      }
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = night ? '#8a8578' : '#d9cfb8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.moveTo(pts[3][0], pts[3][1]); ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = line;
    ctx.lineWidth = Math.max(1, 1.2 * Z);
    for (const r of bands) {
      const p1 = pt(r.a[0], r.a[1]), p2 = pt(r.b[0], r.b[1]);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    ctx.setLineDash([]);
    // kalime këmbësorësh
    const cross = (cx, cy, vertical) => {
      for (let i = -3; i <= 3; i++) {
        const a = vertical ? pt(cx - 0.32 + i * 0.1, cy - 0.42) : pt(cx - 0.42, cy - 0.32 + i * 0.1);
        const b = vertical ? pt(cx - 0.32 + i * 0.1, cy + 0.42) : pt(cx + 0.42, cy - 0.32 + i * 0.1);
        ctx.strokeStyle = 'rgba(245,240,220,.5)';
        ctx.lineWidth = Math.max(1, 1.6 * Z);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    };
    cross(9.5, 7.2, true);
    cross(7.6, 9.5, false);
    cross(12.4, 9.5, false);
  }

  function drawPlaza() {
    const night = isNight();
    // pllaka qendrore rreth rezidencës
    const p0 = pt(5.65, 5.65), p1 = pt(9.35, 5.65), p2 = pt(9.35, 9.35), p3 = pt(5.65, 9.35);
    poly([p0, p1, p2, p3], night ? '#3b3a3d' : '#cfc4ae', 'rgba(0,0,0,.15)');
    // motiv qilimi shqiptar: kuq e zi mbi gur
    ctx.save();
    ctx.globalAlpha = night ? 0.34 : 0.62;
    for (let i = 0; i < 2; i++) {
      const a = 5.78 + i * 0.10;
      const q = [pt(a, a), pt(9.22 - i * 0.10, a), pt(9.22 - i * 0.10, 9.22 - i * 0.10), pt(a, 9.22 - i * 0.10)];
      ctx.strokeStyle = i ? '#151312' : PAL.red;
      ctx.lineWidth = Math.max(1.5, 2.4 * Z);
      ctx.setLineDash(i ? [] : [9 * Z, 5 * Z]);
      ctx.beginPath();
      ctx.moveTo(q[0][0], q[0][1]);
      for (let k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]);
      ctx.closePath(); ctx.stroke();
    }
    // romb qilimi në katër qoshet e pllakatës
    ctx.setLineDash([]);
    ctx.strokeStyle = PAL.red;
    ctx.lineWidth = Math.max(1, 1.3 * Z);
    for (const c of [[5.95, 5.95], [9.05, 5.95], [5.95, 9.05], [9.05, 9.05]]) {
      const a = pt(c[0], c[1] - 0.12), b = pt(c[0] + 0.12, c[1]), d = pt(c[0], c[1] + 0.12), e = pt(c[0] - 0.12, c[1]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }

 /* ------------------------------------------------------------------ */
  /*  Ndërtesat                                                          */
  /* ------------------------------------------------------------------ */
  const SPEC = {
    mansion:   { h: 62, wall: '#e9ddc6', roof: '#a8272e', sign: 'FAMILJA', accent: '#c8102e' },
    bank:      { h: 40, wall: '#dccfb6', roof: '#8d6b3f', sign: 'LEKË', accent: '#e8b74a' },
    arms:      { h: 30, wall: '#797d6c', roof: '#4a4d45', sign: 'ARMË' },
    camp:      { h: 16, wall: '#6f6b57', roof: '#4c5a3a', sign: '' },
    metal:     { h: 34, wall: '#6f675d', roof: '#3d3934', sign: 'FONDERI', chimney: true },
    warehouse: { h: 26, wall: '#8f8069', roof: '#5b4a3a', sign: 'MAGAZINË' },
    cargo:     { h: 20, wall: '#5d6b78', roof: '#3f4a55', sign: 'PORTI' },
    garage:    { h: 24, wall: '#6b5c52', roof: '#463b34', sign: 'GARAZH' },
    invest:    { h: 54, wall: '#3d5464', roof: '#22323c', sign: 'INVEST', glass: true },
    bunker:    { h: 18, wall: '#747766', roof: '#52554a', sign: 'BUNKER' },
    kafe:      { h: 15, wall: '#dccdaf', roof: '#8a4a35', sign: 'KAFE' },
    market:    { h: 16, wall: '#7c5c45', roof: '#5c3f30', sign: 'TREG', awnings: true },
    club:      { h: 38, wall: '#2f3640', roof: '#1b2027', sign: 'KLUB', neon: '#ff5aa8' },
    casino:    { h: 34, wall: '#4a2f4f', roof: '#2c1b30', sign: 'KAZINO', neon: '#ffcc4d' }
  };

  function buildingHeight(def, lvl) {
    const s = SPEC[def.visual] || SPEC.bank;
    return s.h + Math.min(lvl, 20) * 2.4;
  }

  const WALLTEX = {
    mansion: 'plastered_wall', bank: 'concrete_wall', arms: 'concrete_wall', camp: 'corrugated_iron',
    metal: 'corrugated_iron', warehouse: 'corrugated_iron', cargo: 'corrugated_iron', garage: 'concrete_wall',
    invest: 'brushed_concrete', bunker: 'concrete_wall', kafe: 'plastered_wall', market: 'brick_wall_001',
    club: 'concrete_wall', casino: 'brushed_concrete'
  };
  const SHOPVISUAL = { kafe: 1, market: 1, club: 1, casino: 1, bank: 1 };

  function drawShadow(px, py, w, d) {
    const a = pt(px, py), b = pt(px + w, py), c = pt(px + w, py + d), e = pt(px, py + d);
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#000';
    const off = 5 * Z;
    ctx.beginPath();
    ctx.moveTo(a[0] + off, a[1] + off * 0.6);
    ctx.lineTo(b[0] + off, b[1] + off * 0.6);
    ctx.lineTo(c[0] + off, c[1] + off * 0.6);
    ctx.lineTo(e[0] + off, e[1] + off * 0.6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* Tekstura të ngarkuara (CC0, Poly Haven) */
const TEX = {};
(function loadTextures() {
  const names = ['asphalt_floor', 'brushed_concrete', 'brick_wall_001', 'cobblestone_floor',
    'corrugated_iron', 'concrete_wall', 'plastered_wall', 'clay_roof'];
  for (const n of names) {
    const img = new Image();
    img.decoding = 'async';
    img.src = 'assets/textures/' + n + '.jpg';
    TEX[n] = img;
  }
})();
const _patCache = new Map();
function patternFor(img) {
  let p = _patCache.get(img);
  if (!p) { p = ctx.createPattern(img, 'repeat'); _patCache.set(img, p); }
  return p;
}
function texReady(img) { return !!(img && img.complete && img.naturalWidth); }

/* Kuadër në hapësirën parametrike të një faqeje muri */
function wallQuad(P0, P1, px) {
  return { O: [P0[0], P0[1]], U: [P1[0] - P0[0], P1[1] - P0[1]], V: [0, px] };
}
function uvOf(P, u, v) {
  return [P.O[0] + P.U[0] * u + P.V[0] * v, P.O[1] + P.U[1] * u + P.V[1] * v];
}
function uvPoly(P, u0, v0, u1, v1) {
  return [uvOf(P, u0, v0), uvOf(P, u1, v0), uvOf(P, u1, v1), uvOf(P, u0, v1)];
}
function fillUV(P, u0, v0, u1, v1, color) {
  poly(uvPoly(P, u0, v0, u1, v1), color);
}
function texQuad(P, img, rx, ry, alpha) {
  if (!texReady(img) || rx <= 0 || ry <= 0) return false;
  const p0 = uvOf(P, 0, 0), p1 = uvOf(P, 1, 0), p2 = uvOf(P, 1, 1), p3 = uvOf(P, 0, 1);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
  ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
  ctx.closePath();
  ctx.clip();
  ctx.transform(P.U[0] / rx, P.U[1] / rx, P.V[0] / ry, P.V[1] / ry, P.O[0], P.O[1]);
  ctx.fillStyle = patternFor(img);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.fillRect(0, 0, rx, ry);
  ctx.restore();
  return true;
}

/* ------------------------------------------------------------------ */
/*  Fasadë: katet, dritaret, ballkonet, dyqani                         */
/* ------------------------------------------------------------------ */
function faceGrid(P0, P1, h, cols, rows, baseColor, litChance, seed, opts) {
  opts = opts || {};
  const px = h * Z;
  if (px < 2) return;
  const night = isNight();
  const dark = opts.dark === undefined ? 0 : opts.dark;
  const W = wallQuad(P0, P1, px);
  const wallW = Math.hypot(W.U[0], W.U[1]);
  const img = opts.tex ? TEX[opts.tex] : null;

  // bazamenti i teksturës
  let textured = false;
  if (img) {
    const tile = Math.max(22, 46 * Z);
    const rx = Math.max(1, Math.round(wallW / tile));
    const ry = Math.max(1, Math.round(px / tile));
    textured = texQuad(W, img, rx, ry, 1);
  }
  if (!textured) poly(uvPoly(W, 0, 0, 1, 1), baseColor);
  // hije anësore
  if (dark > 0) poly(uvPoly(W, 0, 0, 1, 1), 'rgba(12,10,12,' + dark + ')');

  const detail = px > 26 && wallW > 18;
  const top = 0.06, bot = 0.955;
  const nF = Math.max(1, rows);
  const fh = (bot - top) / nF;

  // kornizë sipër
  fillUV(W, 0, 0, 1, top * 0.85, night ? 'rgba(150,140,120,.85)' : 'rgba(255,253,246,.9)');
  fillUV(W, 0, top * 0.85, 1, top, 'rgba(0,0,0,.20)');
  // bazament
  fillUV(W, 0, bot, 1, 1, night ? 'rgba(40,36,30,.9)' : 'rgba(118,110,96,.85)');
  fillUV(W, 0, bot - 0.012, 1, bot, 'rgba(255,255,255,.16)');

  if (!detail) return;

  const win = (u0, v0, u1, v1, isGround, idx) => {
    const on = hash(seed, idx, Math.round(v0 * 100)) < (night ? 0.66 : 0.06);
    // harku i hijes sipër dritares
    fillUV(W, u0 - 0.012, v0 - 0.028, u1 + 0.012, v0 - 0.006, 'rgba(0,0,0,.22)');
    // kornizë guri
    fillUV(W, u0 - 0.014, v0 - 0.006, u1 + 0.014, v1 + 0.014, night ? 'rgba(158,148,126,.95)' : 'rgba(250,246,238,.96)');
    // xhami
    const gTop = v0 + 0.004, gBot = v1;
    if (on) {
      fillUV(W, u0, gTop, u1, gBot, 'rgba(255,203,118,.97)');
      fillUV(W, u0, gTop, u1, gTop + (gBot - gTop) * 0.45, 'rgba(255,232,180,.55)');
    } else {
      fillUV(W, u0, gTop, u1, gBot, night ? '#0e1620' : '#31485a');
      fillUV(W, u0, gTop, u1, gTop + (gBot - gTop) * 0.42, night ? 'rgba(120,150,180,.16)' : 'rgba(190,222,240,.5)');
    }
    // ndarëse
    const um = (u0 + u1) / 2;
    ctx.strokeStyle = night ? 'rgba(150,140,120,.9)' : 'rgba(250,247,240,.9)';
    ctx.lineWidth = Math.max(0.6, 0.9 * Z);
    const a = uvOf(W, um, gTop), b = uvOf(W, um, gBot);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    if (isGround) {
      const a2 = uvOf(W, u0, gTop + (gBot - gTop) * 0.55), b2 = uvOf(W, u1, gTop + (gBot - gTop) * 0.55);
      ctx.beginPath(); ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
    }
    // prag
    fillUV(W, u0 - 0.018, v1 + 0.012, u1 + 0.018, v1 + 0.030, night ? 'rgba(176,166,144,.95)' : 'rgba(255,252,244,.98)');
    fillUV(W, u0 - 0.018, v1 + 0.030, u1 + 0.018, v1 + 0.040, 'rgba(0,0,0,.26)');
    // grila hekur (grilë) ndonjëherë në katin përdhes
    if (isGround && hash(seed, idx, 7) > 0.6) {
      ctx.strokeStyle = 'rgba(30,28,26,.55)';
      ctx.lineWidth = Math.max(0.5, 0.6 * Z);
      for (let k = 1; k < 5; k++) {
        const uu = u0 + (u1 - u0) * k / 5;
        const q1 = uvOf(W, uu, gTop), q2 = uvOf(W, uu, gBot);
        ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
      }
    }
    // ballkon
    if (!isGround && hash(seed, idx, 3) > 0.74) {
      const bv = v1 + 0.034;
      fillUV(W, u0 - 0.03, bv, u1 + 0.03, bv + 0.028, night ? 'rgba(150,142,126,.95)' : 'rgba(236,230,216,.97)');
      fillUV(W, u0 - 0.03, bv + 0.028, u1 + 0.03, bv + 0.040, 'rgba(0,0,0,.28)');
      ctx.strokeStyle = night ? 'rgba(196,188,170,.5)' : 'rgba(74,68,58,.48)';
      ctx.lineWidth = Math.max(0.5, 0.6 * Z);
      for (let k = 0; k <= 5; k++) {
        const uu = u0 - 0.03 + (u1 - u0 + 0.06) * k / 5;
        const q1 = uvOf(W, uu, bv - 0.030), q2 = uvOf(W, uu, bv);
        ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
      }
      const r1 = uvOf(W, u0 - 0.03, bv - 0.032), r2 = uvOf(W, u1 + 0.03, bv - 0.032);
      ctx.beginPath(); ctx.moveTo(r1[0], r1[1]); ctx.lineTo(r2[0], r2[1]); ctx.stroke();
    }
  };

  for (let r = 0; r < nF; r++) {
    const fv0 = top + r * fh;
    const isGround = r === nF - 1;
    // vijë ndarëse mes kateve
    if (r > 0) fillUV(W, 0, fv0 - 0.008, 1, fv0, 'rgba(0,0,0,.16)');

    if (isGround && opts.shop) {
      // vitrinë + derë
      const sv0 = fv0 + fh * 0.10, sv1 = fv0 + fh * 0.80;
      fillUV(W, 0.05, sv0 - 0.014, 0.95, sv1 + 0.014, night ? 'rgba(70,58,44,.95)' : 'rgba(52,40,32,.92)');
      const warm = night ? 'rgba(255,196,110,.95)' : 'rgba(84,116,132,.92)';
      fillUV(W, 0.06, sv0, 0.62, sv1, warm);
      fillUV(W, 0.66, sv0, 0.94, sv1, night ? 'rgba(255,176,96,.75)' : 'rgba(96,128,144,.9)');
      // dera
      fillUV(W, 0.42, sv0 + (sv1 - sv0) * 0.28, 0.58, sv1, night ? '#20180f' : '#2a2118');
      fillUV(W, 0.42, sv0 + (sv1 - sv0) * 0.28, 0.44, sv1, 'rgba(255,220,160,.35)');
      // tendë me vija
      const ac = opts.awning || [PAL.red, '#f2e7d2'];
      const av0 = fv0 + fh * 0.02, av1 = fv0 + fh * 0.10;
      const stripes = 6;
      for (let s = 0; s < stripes; s++) {
        const u0 = 0.04 + (0.92 * s) / stripes, u1 = 0.04 + (0.92 * (s + 1)) / stripes;
        fillUV(W, u0, av0, u1, av1, ac[s % 2]);
      }
      fillUV(W, 0.04, av1, 0.96, av1 + 0.012, 'rgba(0,0,0,.30)');
      return;
    }

    const cols2 = Math.max(1, Math.min(cols, Math.round(wallW / (26 * Z))));
    for (let c = 0; c < cols2; c++) {
      const u0 = (c + 0.16) / cols2, u1 = (c + 0.84) / cols2;
      const v0 = fv0 + fh * (isGround ? 0.16 : 0.20);
      const v1 = fv0 + fh * (isGround ? 0.74 : 0.66);
      win(u0, v0, u1, v1, isGround, r * 10 + c);
    }
  }
}

  // Pajisje në çati: kondicionerë, tank, antenë, pjatë satelitore
  function drawRoofProps(A, B, C, D, visual, seed) {
    const cx = (A[0] + C[0]) / 2, cy = (A[1] + C[1]) / 2;
    const night = isNight();
    const put = (fx, fy, fn) => {
      const x = lerp(lerp(A[0], B[0], fx), lerp(D[0], C[0], fx), fy);
      const y = lerp(lerp(A[1], B[1], fx), lerp(D[1], C[1], fx), fy);
      fn(x, y);
    };
    const ac = (x, y) => {
      ctx.fillStyle = '#9aa0a4'; ctx.fillRect(x - 5 * Z, y - 7 * Z, 10 * Z, 6 * Z);
      ctx.fillStyle = '#6f767b'; ctx.fillRect(x - 4 * Z, y - 6 * Z, 6 * Z, 2 * Z);
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 0.8;
      ctx.strokeRect(x - 5 * Z, y - 7 * Z, 10 * Z, 6 * Z);
    };
    const tank = (x, y) => {
      ctx.fillStyle = '#8a8378'; roundRect(x - 5 * Z, y - 12 * Z, 10 * Z, 10 * Z, 2 * Z); ctx.fill();
      ctx.fillStyle = '#a49c8f'; ctx.fillRect(x - 5 * Z, y - 12 * Z, 10 * Z, 2 * Z);
    };
    const dish = (x, y) => {
      ctx.strokeStyle = '#cfd3d6'; ctx.lineWidth = Math.max(1, 0.8 * Z);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 8 * Z); ctx.stroke();
      ctx.fillStyle = '#d9dde0';
      ctx.beginPath(); ctx.ellipse(x + 2 * Z, y - 9 * Z, 4 * Z, 2.6 * Z, -0.5, 0, 7); ctx.fill();
    };
    const mast = (x, y) => {
      ctx.strokeStyle = '#b9bec2'; ctx.lineWidth = Math.max(1, 1 * Z);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 16 * Z); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 3 * Z, y - 11 * Z); ctx.lineTo(x + 3 * Z, y - 11 * Z); ctx.stroke();
      if (night) { ctx.fillStyle = '#ff6a6a'; ctx.beginPath(); ctx.arc(x, y - 16 * Z, 1.6 * Z, 0, 7); ctx.fill(); }
    };
    if (visual === 'mansion') {
      put(0.22, 0.28, ac); put(0.74, 0.22, tank);
      put(0.62, 0.70, dish);
    } else if (visual === 'invest') {
      put(0.30, 0.35, dish); put(0.70, 0.28, mast); put(0.55, 0.72, ac);
    } else if (visual === 'warehouse' || visual === 'cargo') {
      put(0.28, 0.40, ac); put(0.68, 0.55, tank);
    } else if (visual === 'metal') {
      put(0.24, 0.32, tank); put(0.62, 0.30, mast);
    } else if (visual === 'club' || visual === 'casino') {
      put(0.70, 0.30, ac); put(0.34, 0.66, dish);
    } else if (visual === 'bank' || visual === 'market') {
      put(0.30, 0.30, ac); put(0.66, 0.62, dish);
    } else if (visual !== 'camp' && visual !== 'bunker') {
      if (hash(seed, 3, 3) > 0.35) put(0.32, 0.36, ac);
      if (hash(seed, 4, 4) > 0.55) put(0.68, 0.58, tank);
    }
  }

  function drawWalls(px, py, pw, pd, h, spec, seed, winCols, winRows) {
    const A = pt(px, py, h), B = pt(px + pw, py, h), C = pt(px + pw, py + pd, h), D = pt(px, py + pd, h);
    const B0 = pt(px + pw, py), C0 = pt(px + pw, py + pd), D0 = pt(px, py + pd);
    // faqja djathtas (lindje)
    poly([B, C, C0, B0], shade(spec.wall, 0.92));
    // faqja majtas (jug)
    poly([C, D, D0, C0], shade(spec.wall, 0.66));
    // dritat e dritareve
    faceGrid([B[0], B[1]], [C[0], C[1]], h, winCols, winRows, spec.wall, 0.0, seed + 11);
    faceGrid([C[0], C[1]], [D[0], D[1]], h, winCols, winRows, spec.wall, 0.0, seed + 23);
    // qoshe
    ctx.strokeStyle = 'rgba(0,0,0,.18)';
    ctx.lineWidth = Math.max(1, 1.2 * Z);
    ctx.beginPath(); ctx.moveTo(C[0], C[1]); ctx.lineTo(C[0], C0[1]); ctx.stroke();
    return { A, B, C, D, B0, C0, D0 };
  }

  function roofFlat(A, B, C, D, color, texName) {
    poly([A, B, C, D], color);
    if (texName === undefined) texName = 'brushed_concrete';
    if (texName && texReady(TEX[texName])) {
      const P = { O: A, U: [B[0] - A[0], B[1] - A[1]], V: [D[0] - A[0], D[1] - A[1]] };
      const rx = Math.max(1, Math.round(Math.hypot(P.U[0], P.U[1]) / (34 * Z)));
      const ry = Math.max(1, Math.round(Math.hypot(P.V[0], P.V[1]) / (34 * Z)));
      texQuad(P, TEX[texName], rx, ry, 0.92);
      poly([A, B, C, D], color);
    }
    poly([A, B, C, D], null, 'rgba(255,255,255,.14)', 1);
    // parapet
    const up = 5 * Z;
    poly([[A[0], A[1] - up], [B[0], B[1] - up], [B[0], B[1]], [A[0], A[1]]], shade(color, 1.12));
    poly([[B[0], B[1] - up], [C[0], C[1] - up], [C[0], C[1]], [B[0], B[1]]], shade(color, 0.92));
    poly([[C[0], C[1] - up], [D[0], D[1] - up], [D[0], D[1]], [C[0], C[1]]], shade(color, 0.82));
  }

  function signOnFace(P0, P1, h, label, color, seed) {
    const mx = (P0[0] + P1[0]) / 2, my = (P0[1] + P1[1]) / 2;
    const ang = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]);
    const w = 52 * Z, hh = 15 * Z;
    ctx.save();
    ctx.translate(mx, my - h * 0.55 * Z);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(16,14,14,.78)';
    roundRect(-w / 2, -hh / 2, w, hh, 3 * Z); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.2;
    roundRect(-w / 2, -hh / 2, w, hh, 3 * Z); ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `800 ${Math.max(6, 8.5 * Z)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0.5);
    ctx.restore();
  }

  function flags(px, py, h, w) {
    const t = time * 0.003;
    for (const off of [0.12, 0.88]) {
      const base = pt(px + w * off, py + 0.15, h);
      ctx.strokeStyle = '#3a3330'; ctx.lineWidth = Math.max(1, 1.6 * Z);
      ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(base[0], base[1] - 34 * Z); ctx.stroke();
      // flamuri kuq e zi
      const fx = base[0], fy = base[1] - 34 * Z;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 12 * Z, fy + 2 * Z + Math.sin(t) * 2 * Z, fx + 22 * Z, fy + 4 * Z);
      ctx.lineTo(fx + 21 * Z, fy + 12 * Z);
      ctx.quadraticCurveTo(fx + 10 * Z, fy + 11 * Z + Math.sin(t + 1) * 2 * Z, fx, fy + 10 * Z);
      ctx.closePath();
      ctx.fillStyle = PAL.red; ctx.fill();
      // shqiponja
      ctx.fillStyle = '#141414';
      ctx.beginPath();
      ctx.arc(fx + 10 * Z, fy + 5.5 * Z, 1.8 * Z, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#141414'; ctx.lineWidth = Math.max(1, 1 * Z);
      ctx.beginPath();
      ctx.moveTo(fx + 10 * Z, fy + 4 * Z);
      ctx.lineTo(fx + 6 * Z, fy + 2 * Z);
      ctx.moveTo(fx + 10 * Z, fy + 4 * Z);
      ctx.lineTo(fx + 14 * Z, fy + 2 * Z);
      ctx.stroke();
    }
  }

  function eagleCrest(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = PAL.red;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.9, -s * 0.5); ctx.lineTo(s * 0.8, s * 0.55);
    ctx.lineTo(0, s); ctx.lineTo(-s * 0.8, s * 0.55); ctx.lineTo(-s * 0.9, -s * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,14,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#141414';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.11, s * 0.4, 0, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -s * 0.36, s * 0.11, 0, 7); ctx.fill();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.05, -s * 0.15);
      ctx.quadraticCurveTo(dir * s * 0.62, -s * 0.52, dir * s * 0.52, s * 0.1);
      ctx.quadraticCurveTo(dir * s * 0.3, -s * 0.05, dir * s * 0.05, s * 0.08);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function windowsOnWall(B, C, h, cols, rows, seed) {
    faceGrid([B[0], B[1]], [C[0], C[1]], h, cols, rows, null, 0.55, seed);
  }

  function drawBuilding(def, st, lvl) {
    const [px, py] = def.plot, [pw, pd] = def.size;
    const spec = SPEC[def.visual] || SPEC.bank;
    const seed = (def.id.charCodeAt(0) + def.id.length * 7) * 13;
    drawShadow(px, py, pw, pd);

    if (lvl === 0 && !st.up) {
      // vend i lirë
      const a = pt(px + 0.15, py + 0.15), b = pt(px + pw - 0.15, py + 0.15);
      const c = pt(px + pw - 0.15, py + pd - 0.15), d = pt(px + 0.15, py + pd - 0.15);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([7 * Z, 6 * Z]);
      poly([a, b, c, d], 'rgba(255,255,255,.06)', PAL.gold, 1.6);
      ctx.setLineDash([]);
      ctx.restore();
      const [cx, cy] = pt(px + pw / 2, py + pd / 2);
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath(); ctx.arc(cx, cy - 8 * Z, 15 * Z, 0, 7); ctx.fill();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy - 8 * Z, 15 * Z, 0, 7); ctx.stroke();
      text('+', cx, cy - 8 * Z, Math.max(14, 20 * Z), PAL.gold);
      return;
    }

    const h = buildingHeight(def, Math.max(lvl, 1));
    const rows = clamp(2 + Math.floor((Math.max(lvl, 1) - 1) / 2), 2, 7);
    const under = !!st.up;
    ctx.save();
    if (under) ctx.globalAlpha = lvl ? 0.86 : 0.5;

    const A = pt(px, py, h), B = pt(px + pw, py, h), C = pt(px + pw, py + pd, h), D = pt(px, py + pd, h);
    const B0 = pt(px + pw, py), C0 = pt(px + pw, py + pd), D0 = pt(px, py + pd);
    const A0 = pt(px, py);

    // trup
    poly([B, C, C0, B0], shade(spec.wall, 0.94));
    poly([C, D, D0, C0], shade(spec.wall, 0.67));
    // thellësi: dritë lart, hije poshtë
    const wg = ctx.createLinearGradient(0, A[1], 0, C0[1]);
    wg.addColorStop(0, 'rgba(255,255,255,.14)');
    wg.addColorStop(0.45, 'rgba(255,255,255,0)');
    wg.addColorStop(1, 'rgba(0,0,0,.26)');
    poly([B, C, C0, B0], wg);
    poly([C, D, D0, C0], wg);
    faceGrid(B, C, h, 2, rows, spec.wall, 0, seed, { tex: WALLTEX[def.visual], dark: 0.04, shop: !!SHOPVISUAL[def.visual], awning: spec.awning });
    faceGrid(C, D, h, 2, rows, spec.wall, 0, seed + 5, { tex: WALLTEX[def.visual], dark: 0.30 });

    // bazamenti
    poly([[B[0], B[1]], [C[0], C[1]], [C[0], C[1] + 5 * Z], [B[0], B[1] + 5 * Z]], shade(spec.wall, 0.5));
    poly([[C[0], C[1]], [D[0], D[1]], [D[0], D[1] + 5 * Z], [C[0], C[1] + 5 * Z]], shade(spec.wall, 0.45));

    if (def.visual === 'mansion') {
      // krahë anësore
      const wh = h * 0.55;
      for (const side of [[px - 0.9, py + 0.55], [px + pw - 0.1, py + 0.55]]) {
        const a2 = pt(side[0], side[1], wh), b2 = pt(side[0] + 1, side[1], wh);
        const c2 = pt(side[0] + 1, side[1] + 1.3, wh), d2 = pt(side[0], side[1] + 1.3, wh);
        poly([b2, c2, pt(side[0] + 1, side[1] + 1.3), pt(side[0] + 1, side[1])], shade(spec.wall, 0.9));
        poly([c2, d2, pt(side[0], side[1] + 1.3), pt(side[0] + 1, side[1] + 1.3)], shade(spec.wall, 0.64));
        poly([a2, b2, c2, d2], spec.roof);
        // dritare
        faceGrid(b2, c2, wh, 2, 2, spec.wall, 0, seed + 3);
      }
      roofFlat(A, B, C, D, shade(spec.roof, 1.0), 'clay_roof');
      // kulla qendrore
      const t = 16 * Z;
      ctx.fillStyle = shade(spec.wall, 0.86);
      ctx.beginPath();
      ctx.moveTo((A[0] + C[0]) / 2 - 9 * Z, (A[1] + C[1]) / 2 - t);
      ctx.lineTo((A[0] + C[0]) / 2 + 9 * Z, (A[1] + C[1]) / 2 - t + 5 * Z);
      ctx.lineTo((A[0] + C[0]) / 2 + 9 * Z, (A[1] + C[1]) / 2 + 5 * Z);
      ctx.lineTo((A[0] + C[0]) / 2 - 9 * Z, (A[1] + C[1]) / 2);
      ctx.closePath(); ctx.fill();
      eagleCrest((A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - t + 5 * Z, 9 * Z);
      flags(px, py, h + 8, pw);
      signOnFace(D, C, h, spec.sign, PAL.gold, seed);
    } else {
      // llojet e tjera
      if (def.visual === 'warehouse') {
        // çati me dy ujëra
        const ridgeL = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2 - 12 * Z];
        const ridgeR = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2 - 12 * Z];
        poly([A, B, ridgeR, ridgeL], shade(spec.roof, 1.05));
        poly([ridgeL, ridgeR, C, D], shade(spec.roof, 0.82));
        // porta
        const dx = (C[0] + D[0]) / 2, dy = (C[1] + D[1]) / 2;
        ctx.fillStyle = 'rgba(30,26,22,.65)';
        ctx.fillRect(dx - 9 * Z, dy - h * 0.5 * Z, 18 * Z, h * 0.5 * Z);
      } else if (def.visual === 'bunker') {
        // kupolë betoni
        poly([A, B, C, D], shade(spec.roof, 1.0));
        ctx.fillStyle = shade(spec.wall, 0.95);
        ctx.beginPath();
        ctx.ellipse((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, 30 * Z, 17 * Z, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
        ctx.fillStyle = 'rgba(20,24,22,.75)';
        ctx.fillRect((A[0] + C[0]) / 2 - 10 * Z, (A[1] + C[1]) / 2 - 4 * Z, 20 * Z, 3 * Z);
      } else if (def.visual === 'camp') {
        // tenda
        for (const [tx, ty, s] of [[px + 0.5, py + 0.5, 1], [px + 1.2, py + 0.9, 0.8], [px + 0.7, py + 1.3, 0.7]]) {
          const b = pt(tx, ty);
          ctx.fillStyle = '#4f5d3a';
          ctx.beginPath();
          ctx.moveTo(b[0] - 14 * Z * s, b[1]);
          ctx.lineTo(b[0], b[1] - 20 * Z * s);
          ctx.lineTo(b[0] + 14 * Z * s, b[1]);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,.35)';
          ctx.beginPath();
          ctx.moveTo(b[0] - 3 * Z * s, b[1]);
          ctx.lineTo(b[0], b[1] - 12 * Z * s);
          ctx.lineTo(b[0] + 3 * Z * s, b[1]);
          ctx.closePath(); ctx.fill();
        }
        // flamur stërvitjeje
        const f = pt(px + 1.7, py + 0.35);
        ctx.strokeStyle = '#3a3330'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(f[0], f[1] - 30 * Z); ctx.stroke();
        ctx.fillStyle = PAL.red;
        ctx.beginPath(); ctx.moveTo(f[0], f[1] - 30 * Z); ctx.lineTo(f[0] + 14 * Z, f[1] - 27 * Z); ctx.lineTo(f[0], f[1] - 23 * Z); ctx.fill();
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
      } else if (def.visual === 'cargo' || def.visual === 'market') {
        // kontejnerë / stenda
        if (def.visual === 'cargo') {
          const cols = ['#b4553c', '#3f6b8a', '#6c7a4a'];
          for (let i = 0; i < 3; i++) {
            const bx = pt(px + 0.35 + i * 0.55, py + 0.9);
            const w2 = 0.45;
            const h2 = 12 + (i % 2) * 7;
            const p1 = pt(px + 0.35 + i * 0.55, py + 0.9, h2), p2 = pt(px + 0.35 + i * 0.55 + w2, py + 0.9, h2);
            const p3 = pt(px + 0.35 + i * 0.55 + w2, py + 1.15, h2), p4 = pt(px + 0.35 + i * 0.55, py + 1.15, h2);
            poly([p1, p2, p3, p4], cols[i]);
            poly([p4, p3, pt(px + 0.35 + i * 0.55 + w2, py + 1.15), pt(px + 0.35 + i * 0.55, py + 1.15)], shade(cols[i], 0.6));
          }
          // vinç
          const cr = pt(px + 1.5, py + 0.4);
          ctx.strokeStyle = '#e8b74a'; ctx.lineWidth = 2 * Z;
          ctx.beginPath(); ctx.moveTo(cr[0], cr[1]); ctx.lineTo(cr[0], cr[1] - 40 * Z); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cr[0] - 20 * Z, cr[1] - 40 * Z); ctx.lineTo(cr[0] + 22 * Z, cr[1] - 40 * Z); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cr[0] + 14 * Z, cr[1] - 40 * Z); ctx.lineTo(cr[0] + 14 * Z, cr[1] - 25 * Z); ctx.stroke();
        } else {
          for (let i = 0; i < 3; i++) {
            const b = pt(px + 0.35 + i * 0.55, py + 0.6);
            ctx.fillStyle = i % 2 ? '#8a4a35' : '#a85c3c';
            ctx.beginPath();
            ctx.moveTo(b[0] - 12 * Z, b[1] - 6 * Z);
            ctx.lineTo(b[0] + 12 * Z, b[1] - 6 * Z);
            ctx.lineTo(b[0] + 12 * Z, b[1]);
            ctx.lineTo(b[0] - 12 * Z, b[1]);
            ctx.closePath(); ctx.fill();
          }
        }
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
      } else if (def.visual === 'kafe') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.05));
        // çadra
        for (let i = 0; i < 2; i++) {
          const b = pt(px + 1.15 + i * 0.0, py + 0.55 + i * 0.6);
          ctx.fillStyle = i ? '#c8102e' : '#e8dcc4';
          ctx.beginPath();
          ctx.moveTo(b[0] - 16 * Z, b[1] - 8 * Z);
          ctx.lineTo(b[0], b[1] - 20 * Z);
          ctx.lineTo(b[0] + 16 * Z, b[1] - 8 * Z);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(b[0], b[1] - 20 * Z); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
      } else if (def.visual === 'garage') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
        const dx = (C[0] + D[0]) / 2, dy = (C[1] + D[1]) / 2;
        ctx.fillStyle = '#2f2a25';
        ctx.fillRect(dx - 16 * Z, dy - h * 0.45 * Z, 14 * Z, h * 0.45 * Z);
        ctx.fillRect(dx + 3 * Z, dy - h * 0.45 * Z, 14 * Z, h * 0.45 * Z);
        // makinë e kuqe
        const car = pt(px + 0.55, py + pd - 0.15);
        ctx.fillStyle = PAL.red;
        roundRect(car[0] - 11 * Z, car[1] - 9 * Z, 22 * Z, 8 * Z, 3 * Z); ctx.fill();
        ctx.fillStyle = 'rgba(180,230,255,.7)';
        ctx.fillRect(car[0] - 5 * Z, car[1] - 8 * Z, 10 * Z, 3 * Z);
      } else if (def.visual === 'metal') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
        // oxhak
        const ch = pt(px + pw - 0.45, py + 0.45);
        ctx.fillStyle = '#8c7f6f';
        ctx.fillRect(ch[0] - 4 * Z, ch[1] - h * Z - 16 * Z, 8 * Z, 20 * Z);
        ctx.fillStyle = '#6a5f52';
        ctx.fillRect(ch[0] - 5 * Z, ch[1] - h * Z - 18 * Z, 10 * Z, 3 * Z);
        // pirgje hekurishtesh
        ctx.fillStyle = '#5a5148';
        ctx.beginPath();
        ctx.moveTo(C[0] - 22 * Z, C[1] - 2 * Z);
        ctx.lineTo(C[0] - 6 * Z, C[1] - 14 * Z);
        ctx.lineTo(C[0] + 10 * Z, C[1] - 2 * Z);
        ctx.closePath(); ctx.fill();
      } else if (def.visual === 'invest') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
        // xhami blu
        ctx.globalAlpha = 0.35;
        poly([A, B, C, D], '#8fd8ff');
        ctx.globalAlpha = 1;
        const ant = pt(px + pw / 2, py + pd / 2, h);
        ctx.strokeStyle = '#cfd8e0'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ant[0], ant[1]); ctx.lineTo(ant[0], ant[1] - 16 * Z); ctx.stroke();
        ctx.fillStyle = '#ff6a6a';
        ctx.beginPath(); ctx.arc(ant[0], ant[1] - 16 * Z, 1.6, 0, 7); ctx.fill();
      } else if (def.visual === 'club' || def.visual === 'casino') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
        const neon = spec.neon || PAL.red;
        ctx.save();
        ctx.shadowColor = neon; ctx.shadowBlur = 16;
        ctx.strokeStyle = neon; ctx.lineWidth = 1.6;
        roundRect(C[0] - 24 * Z, C[1] - h * 0.5 * Z, 48 * Z, 12 * Z, 3 * Z);
        ctx.stroke();
        ctx.restore();
        text(def.visual === 'club' ? 'KLUB' : '777', (C[0] + D[0]) / 2, (C[1] + D[1]) / 2 - h * 0.42 * Z, Math.max(6, 8 * Z), neon);
      } else if (def.visual === 'bank') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.05));
        // kolona
        for (let i = 0; i < 3; i++) {
          const b = pt(px + 0.25 + i * 0.6, py + pd - 0.06);
          ctx.fillStyle = shade(spec.wall, 1.08);
          ctx.fillRect(b[0] - 2 * Z, b[1] - h * 0.62 * Z, 4 * Z, h * 0.62 * Z);
        }
        const coin = pt(px + pw / 2, py + pd / 2, h + 18);
        ctx.fillStyle = PAL.gold;
        ctx.beginPath(); ctx.arc(coin[0], coin[1], 7 * Z, 0, 7); ctx.fill();
        ctx.fillStyle = '#8a6a1f';
        text('L', coin[0], coin[1] + 0.5, Math.max(7, 8 * Z), '#5d4512');
      } else if (def.visual === 'arms') {
        roofFlat(A, B, C, D, shade(spec.roof, 1.0));
        for (let i = 0; i < 3; i++) {
          const b = pt(px + 0.3 + i * 0.45, py + pd - 0.2);
          ctx.fillStyle = '#6b5a44';
          ctx.fillRect(b[0] - 5 * Z, b[1] - 10 * Z, 10 * Z, 10 * Z);
          ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 1;
          ctx.strokeRect(b[0] - 5 * Z, b[1] - 10 * Z, 10 * Z, 10 * Z);
        }
      } else {
        roofFlat(A, B, C, D, shade(spec.roof, 1.05));
      }

      if (spec.sign) signOnFace(D, C, h, spec.sign, spec.neon || PAL.gold, seed);
      drawRoofProps(A, B, C, D, def.visual, seed);
    }

    ctx.restore();

    // skela nëse ndërtohet
    if (under) drawScaffold(px, py, pw, pd, h, st);

    // emri dhe niveli
    const cxx = (A[0] + C[0]) / 2, cyy = Math.max(A[1], B[1], C[1], D[1]);
    const labelY = cyy + 11 * Z;
    if (Z > 0.32) {
      if (def.id === 'mansion' || selected === def.id) {
        shadowText(def.name.toUpperCase(), cxx, labelY, Math.max(8, Math.min(11, 10 * Z)), 'rgba(255,248,235,.95)');
      }
      if (lvl) {
        const tag = 'Nv ' + lvl;
        ctx.font = `800 ${Math.max(7, 8.2 * Z)}px "Segoe UI", system-ui, sans-serif`;
        const w2 = ctx.measureText(tag).width + 9 * Z;
        const ty = labelY + (def.id === 'mansion' || selected === def.id ? 7 * Z : 1 * Z);
        ctx.fillStyle = 'rgba(18,16,15,.78)';
        roundRect(cxx - w2 / 2, ty, w2, 11 * Z, 3 * Z); ctx.fill();
        text(tag, cxx, ty + 6 * Z, Math.max(6, 7.2 * Z), PAL.gold);
      }
    }
    return { cx: cxx, cy: cyy, h };
  }

  function drawScaffold(px, py, pw, pd, h, st) {
    const A = pt(px, py, h), B = pt(px + pw, py, h), C = pt(px + pw, py + pd, h), D = pt(px, py + pd, h);
    ctx.save();
    ctx.globalAlpha = 0.9;
    // rrjetë mbrojtëse
    poly([A, B, C, D], 'rgba(220,190,120,.14)', 'rgba(232,183,74,.6)', 1.2);
    ctx.strokeStyle = 'rgba(220,190,120,.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const a = pt(px, py, h * i / 4), b = pt(px + pw, py + pd, h * i / 4);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    // vinç i vogël
    const base = pt(px + 0.2, py + 0.2);
    ctx.strokeStyle = '#d9b25a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(base[0], base[1] - (h + 34) * Z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(base[0] - 16 * Z, base[1] - (h + 34) * Z); ctx.lineTo(base[0] + 20 * Z, base[1] - (h + 34) * Z); ctx.stroke();
    ctx.restore();
    // progres
    const end = st.up;
    const dur = (st.dur || 60) * 1000;
    const p = clamp(1 - (end - Date.now()) / dur, 0, 1);
    const mid = pt(px + pw / 2, py + pd / 2, h + 14);
    const bw = 54 * Z;
    ctx.fillStyle = 'rgba(12,10,9,.8)';
    roundRect(mid[0] - bw / 2, mid[1] - 5 * Z, bw, 9 * Z, 4 * Z); ctx.fill();
    ctx.fillStyle = PAL.gold;
    roundRect(mid[0] - bw / 2 + 1.5, mid[1] - 3.5 * Z, Math.max(2, (bw - 3) * p), 6 * Z, 3 * Z); ctx.fill();
    const secs = Math.max(0, (end - Date.now()) / 1000);
    shadowText(fmtShort(secs), mid[0], mid[1] - 12 * Z, Math.max(7, 8 * Z), '#ffe6ad');
  }

  function fmtShort(s) {
    s = Math.ceil(s);
    if (s >= 3600) return Math.floor(s / 3600) + 'o ' + Math.floor(s % 3600 / 60) + 'm';
    if (s >= 60) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
    return s + 's';
  }

  /* ------------------------------------------------------------------ */
  /*  Dekor, njerëz, makina                                              */
  /* ------------------------------------------------------------------ */
  function drawTree(sx, sy, s, kind) {
    const night = isNight();
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(sx + 2 * s, sy + 2 * s, 14 * s, 5 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = night ? '#3a2f22' : '#6b5136';
    ctx.fillRect(sx - 1.6 * s, sy - 12 * s, 3.2 * s, 13 * s);
    const c = kind === 'cypress' ? (night ? '#16301f' : '#2f5a37') : (night ? '#213d25' : '#477a3f');
    ctx.fillStyle = c;
    ctx.beginPath();
    if (kind === 'cypress') {
      ctx.ellipse(sx, sy - 24 * s, 6 * s, 16 * s, 0, 0, 7);
    } else {
      ctx.arc(sx, sy - 20 * s, 12 * s, 0, 7);
      ctx.arc(sx - 7 * s, sy - 15 * s, 8 * s, 0, 7);
      ctx.arc(sx + 7 * s, sy - 15 * s, 8 * s, 0, 7);
    }
    ctx.fill();
    ctx.fillStyle = shade(c, 1.3, 0.5);
    ctx.beginPath(); ctx.arc(sx - 3 * s, sy - 24 * s, 6 * s, 0, 7); ctx.fill();
  }

  function drawPark(def) {
    const [px, py] = def.plot, [pw, pd] = def.size;
    const night = isNight();
    const a = pt(px + 0.08, py + 0.08), b = pt(px + pw - 0.08, py + 0.08);
    const c = pt(px + pw - 0.08, py + pd - 0.08), d = pt(px + 0.08, py + pd - 0.08);
    poly([a, b, c, d], night ? '#22381f' : '#6d8f4f');
    // shteg
    const p1 = pt(px + 0.2, py + 0.2), p2 = pt(px + pw - 0.2, py + pd - 0.2);
    ctx.strokeStyle = night ? '#514a3c' : '#cdbfa2'; ctx.lineWidth = 5 * Z;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    const spots = [[0.4, 0.3], [1.5, 0.5], [0.8, 1.5], [1.6, 1.55], [0.3, 1.1]];
    for (let i = 0; i < spots.length; i++) {
      const t = pt(px + spots[i][0], py + spots[i][1]);
      drawTree(t[0], t[1], (0.55 + hash(i, 3) * 0.3) * Math.max(0.5, Z), i % 3 === 0 ? 'cypress' : 'oak');
    }
    // stol
    const bench = pt(px + 1.1, py + 1.1);
    ctx.fillStyle = night ? '#3b3025' : '#7a5c3c';
    ctx.fillRect(bench[0] - 7 * Z, bench[1] - 3 * Z, 14 * Z, 3 * Z);
  }

  function drawPlazaDecor(def) {
    const [px, py] = def.plot, [pw, pd] = def.size;
    const night = isNight();
    if (def.kind === 'monument') {
      const base = pt(px + pw / 2, py + pd / 2);
      // piedestal
      ctx.fillStyle = night ? '#6d6558' : '#d9d0bc';
      ctx.beginPath();
      ctx.ellipse(base[0], base[1], 26 * Z, 10 * Z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = night ? '#57503f' : '#bfb29b';
      ctx.fillRect(base[0] - 14 * Z, base[1] - 16 * Z, 28 * Z, 16 * Z);
      // kalorësi
      ctx.fillStyle = night ? '#3c3a33' : '#4b4438';
      ctx.beginPath();
      ctx.ellipse(base[0], base[1] - 34 * Z, 7 * Z, 16 * Z, 0, 0, 7); ctx.fill();
      ctx.beginPath();
      ctx.arc(base[0], base[1] - 52 * Z, 5 * Z, 0, 7); ctx.fill();
      ctx.strokeStyle = night ? '#3c3a33' : '#4b4438';
      ctx.lineWidth = 2.4 * Z;
      ctx.beginPath(); ctx.moveTo(base[0] + 4 * Z, base[1] - 46 * Z); ctx.lineTo(base[0] + 22 * Z, base[1] - 58 * Z); ctx.stroke();
      // kulla e sahatit
      const ct = pt(px + 0.5, py + 1.2);
      ctx.fillStyle = night ? '#a89a80' : '#e6dcc6';
      ctx.fillRect(ct[0] - 8 * Z, ct[1] - 46 * Z, 16 * Z, 46 * Z);
      ctx.fillStyle = night ? '#3c3a33' : '#8d7f68';
      ctx.beginPath();
      ctx.moveTo(ct[0] - 11 * Z, ct[1] - 46 * Z);
      ctx.lineTo(ct[0], ct[1] - 58 * Z);
      ctx.lineTo(ct[0] + 11 * Z, ct[1] - 46 * Z);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = night ? '#e8b74a' : '#2a2622';
      ctx.beginPath(); ctx.arc(ct[0], ct[1] - 34 * Z, 4.5 * Z, 0, 7); ctx.fill();
    } else if (def.kind === 'fountain') {
      const base = pt(px + pw / 2, py + pd / 2);
      ctx.fillStyle = night ? '#4b4a45' : '#cfc6b3';
      ctx.beginPath(); ctx.ellipse(base[0], base[1], 26 * Z, 11 * Z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = night ? '#1d4d63' : '#7cc4d8';
      ctx.beginPath(); ctx.ellipse(base[0], base[1] - 1 * Z, 21 * Z, 8 * Z, 0, 0, 7); ctx.fill();
      const wob = Math.sin(time * 0.004) * 2 * Z;
      ctx.fillStyle = 'rgba(220,245,255,.75)';
      ctx.beginPath(); ctx.arc(base[0], base[1] - 10 * Z + wob, 2.2 * Z, 0, 7); ctx.fill();
      ctx.fillStyle = night ? '#6d6558' : '#e6dcc6';
      ctx.fillRect(base[0] - 2 * Z, base[1] - 14 * Z, 4 * Z, 10 * Z);
    } else {
      // pllaka qilimi
      const a = pt(px, py), b = pt(px + pw, py), c = pt(px + pw, py + pd), d = pt(px, py + pd);
      poly([a, b, c, d], night ? '#3a3032' : '#b0403c', 'rgba(0,0,0,.2)');
      ctx.save();
      ctx.globalAlpha = 0.55;
      for (let i = 1; i < 3; i++) {
        const t = i / 3;
        const p1 = pt(px + pw * t, py), p2 = pt(px + pw * t, py + pd);
        const q1 = pt(px, py + pd * t), q2 = pt(px + pw, py + pd * t);
        ctx.strokeStyle = i === 1 ? '#f2e7d2' : '#151312';
        ctx.lineWidth = 2 * Z;
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawLamp(px, py) {
    const b = pt(px, py);
    const night = isNight();
    ctx.strokeStyle = night ? '#2b2a26' : '#4a453d';
    ctx.lineWidth = Math.max(1, 1.6 * Z);
    ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0], b[1] - 24 * Z); ctx.stroke();
    ctx.fillStyle = night ? '#ffd98a' : '#d8d2c2';
    ctx.beginPath(); ctx.arc(b[0], b[1] - 25 * Z, 2.6 * Z, 0, 7); ctx.fill();
    if (night) {
      const g = ctx.createRadialGradient(b[0], b[1] - 22 * Z, 1, b[0], b[1] - 22 * Z, 34 * Z);
      g.addColorStop(0, 'rgba(255,215,140,.35)');
      g.addColorStop(1, 'rgba(255,215,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b[0], b[1] - 22 * Z, 34 * Z, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,224,160,.12)';
      ctx.beginPath();
      ctx.moveTo(b[0], b[1] - 24 * Z);
      ctx.lineTo(b[0] - 18 * Z, b[1] + 8 * Z);
      ctx.lineTo(b[0] + 18 * Z, b[1] + 8 * Z);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawCars() {
    const night = isNight();
    const loop = [
      [5.5, 5.5], [9.5, 5.5], [9.5, 9.5], [5.5, 9.5]
    ];
    const per = 4;
    for (let i = 0; i < per; i++) {
      const t = ((time * 0.00006 + i / per) % 1) * 4;
      const seg = Math.floor(t), f = t - seg;
      const a = loop[seg], b = loop[(seg + 1) % 4];
      const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f);
      const p = pt(x, y);
      const ang = Math.atan2((b[1] - a[1]) * TH / 2 - (b[0] - a[0]) * TH / 2 * 0, 1);
      ctx.save();
      ctx.translate(p[0], p[1] - 2 * Z);
      const colors = ['#c8102e', '#e8dcc4', '#3f6b8a', '#2f2a25'];
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.beginPath(); ctx.ellipse(0, 3 * Z, 9 * Z, 3.4 * Z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = colors[i % 4];
      roundRect(-8 * Z, -6 * Z, 16 * Z, 8 * Z, 2.5 * Z); ctx.fill();
      ctx.fillStyle = night ? '#cfe6ff' : 'rgba(190,225,240,.85)';
      roundRect(-4 * Z, -5 * Z, 6 * Z, 3 * Z, 1 * Z); ctx.fill();
      if (night) {
        ctx.fillStyle = 'rgba(255,235,180,.55)';
        ctx.beginPath(); ctx.arc(8 * Z, -2 * Z, 2.4 * Z, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,90,90,.6)';
        ctx.beginPath(); ctx.arc(-8 * Z, -2 * Z, 1.8 * Z, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawPedestrians() {
    const night = isNight();
    const spots = [[6.3, 10.3], [8.8, 10.4], [6.1, 9.2], [3.0, 10.5], [12.2, 12.3], [1.2, 12.4]];
    for (let i = 0; i < spots.length; i++) {
      const t = spots[i];
      const wob = Math.sin(time * 0.002 + i * 1.7) * 0.25;
      const p = pt(t[0] + wob, t[1]);
      ctx.fillStyle = night ? '#2a2a2e' : (i % 2 ? '#5a4a3a' : '#3a3a44');
      ctx.beginPath(); ctx.arc(p[0], p[1] - 7 * Z, 2.2 * Z, 0, 7); ctx.fill();
      ctx.fillRect(p[0] - 1.4 * Z, p[1] - 5 * Z, 2.8 * Z, 5 * Z);
    }
  }

  function drawBirds() {
    if (isNight()) return;
    const t = time * 0.0004;
    for (let i = 0; i < 4; i++) {
      const x = W * (0.2 + 0.18 * i) + Math.sin(t + i) * 40;
      const y = H * 0.18 + Math.cos(t * 1.3 + i * 2) * 18;
      const f = Math.sin(time * 0.006 + i) * 3;
      ctx.strokeStyle = 'rgba(40,40,50,.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + f);
      ctx.quadraticCurveTo(x - 2, y - 2, x, y);
      ctx.quadraticCurveTo(x + 2, y - 2, x + 5, y + f);
      ctx.stroke();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Flluska mbledhjeje dhe efektet                                     */
  /* ------------------------------------------------------------------ */
  function drawBubble(id, x, y, r) {
    const pulse = 1 + Math.sin(time * 0.004 + id.length) * 0.05;
    const rr = r * pulse;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(x, y, rr + 7, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(x, y - rr, x, y + rr);
    g.addColorStop(0, '#fff4cf'); g.addColorStop(1, '#e8b74a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,10,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#3a2a08';
    text('💵', x, y + 0.5, rr * 1.05, '#3a2a08');
    ctx.restore();
  }

  function spawnSmoke() {
    const S = Game.S();
    for (const def of D.bld) {
      const st = S.b[def.id];
      if (!st || !st.l) continue;
      let pos = null;
      if (def.visual === 'metal') pos = [def.plot[0] + 1.55, def.plot[1] + 0.4, 46];
      if (def.visual === 'mansion') pos = [def.plot[0] + 0.6, def.plot[1] + 0.4, 72];
      if (def.visual === 'kafe') pos = [def.plot[0] + 1.4, def.plot[1] + 1.2, 14];
      if (!pos) continue;
      if (Math.random() > 0.30) continue;
      const p = pt(pos[0], pos[1], pos[2]);
      particles.push({
        x: p[0], y: p[1], vx: (Math.random() - 0.5) * 6, vy: -8 - Math.random() * 8,
        life: 0, max: 1400 + Math.random() * 900, color: 'rgba(180,180,175,', size: 3 + Math.random() * 4, smoke: true
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life > p.max) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt / 16;
      p.y += p.vy * dt / 16;
      if (p.smoke) { p.vy *= 0.995; p.size += dt * 0.004; }
      else { p.vy += dt * 0.0009; }
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life += dt;
      f.y -= dt * 0.035;
      if (f.life > f.max) floats.splice(i, 1);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const t = p.life / p.max;
      if (p.smoke) {
        ctx.fillStyle = p.color + (0.30 * (1 - t)) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + t), 0, 7); ctx.fill();
      } else {
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    for (const f of floats) {
      const t = f.life / f.max;
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      shadowText(f.text, f.x, f.y, f.size || 14, f.color || '#ffe6ad');
      ctx.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Qyteti                                                             */
  /* ------------------------------------------------------------------ */
  function drawPlazaProps() {
    const night = isNight();
    // qilim i kuq drejt hyrjes
    const c0 = pt(7.15, 8.98), c1 = pt(7.85, 8.98), c2 = pt(7.85, 9.55), c3 = pt(7.15, 9.55);
    poly([c0, c1, c2, c3], night ? '#6f0d18' : '#b01226', 'rgba(60,8,12,.5)');
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      const a = pt(7.15, 8.98 + 0.57 * t), b = pt(7.85, 8.98 + 0.57 * t);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.restore();
    // mbjellës me gjelbërim në cepat e pllakatës
    for (const p of [[5.82, 5.82], [9.18, 5.82], [5.82, 9.18], [9.18, 9.18]]) {
      const b = pt(p[0], p[1]);
      ctx.fillStyle = night ? '#3c2f24' : '#7d5a3a';
      ctx.beginPath();
      ctx.ellipse(b[0], b[1], 8 * Z, 4 * Z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = night ? '#1f3a24' : '#4a7a43';
      ctx.beginPath(); ctx.arc(b[0], b[1] - 9 * Z, 7 * Z, 0, 7); ctx.fill();
      ctx.fillStyle = night ? '#2b4d2f' : '#5d9150';
      ctx.beginPath(); ctx.arc(b[0] - 3 * Z, b[1] - 12 * Z, 4 * Z, 0, 7); ctx.fill();
    }
    // makina të parkuara buzë rrugës jugore
    const park = (x, y, col) => {
      const b = pt(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath(); ctx.ellipse(b[0], b[1] + 2 * Z, 10 * Z, 3.5 * Z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col;
      roundRect(b[0] - 10 * Z, b[1] - 7 * Z, 20 * Z, 8 * Z, 3 * Z); ctx.fill();
      ctx.fillStyle = night ? '#cfe6ff' : 'rgba(190,225,240,.8)';
      roundRect(b[0] - 5 * Z, b[1] - 6 * Z, 8 * Z, 3 * Z, 1 * Z); ctx.fill();
    };
    park(5.1, 9.62, night ? '#3a2a2a' : '#8a2a2a');
    park(10.2, 9.62, night ? '#26333a' : '#3c6a86');
  }

  /* ------------------------------------------------------------------ */
  /*  Njerëz                                                            */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /*  Njerëz — anatomi reale, cikël ecjeje                               */
  /* ------------------------------------------------------------------ */
  function drawPerson(sx, sy, o) {
    o = o || {};
    const s = (o.s || 1) * Math.max(0.72, Z) * (o.tall || 1);
    const night = isNight();
    const ph = o.phase || 0;
    const moving = o.walk !== false;
    const swing = moving ? Math.sin(ph) : 0;
    const bob = moving ? Math.abs(Math.cos(ph)) * 1.1 : Math.sin(ph * 0.4) * 0.35;

    const H = 46 * s;                 // gjatësia totale
    const headR = H * 0.070;
    const shoulderY = -H * 0.795 - bob;
    const hipY = -H * 0.455 - bob;
    const neckY = -H * 0.815 - bob;
    const headY = -H * 0.885 - bob;
    const shW = H * 0.108;            // gjysmë-gjerësia e shpatullave
    const waistW = H * 0.082;
    const thighL = H * 0.215;
    const shinL = H * 0.215;

    const skin = o.skin || '#c9946b';
    const skinDark = shade(skin, 0.78);
    const shirt = o.shirt || '#3a3a44';
    const shirtDark = shade(shirt, 0.70);
    const pants = o.pants || '#232022';
    const hair = o.hair || '#241a15';
    const shoe = o.shoe || '#171514';

    if (window.__dbgPerson) { ctx.fillStyle = 'rgba(255,0,255,.65)'; ctx.fillRect(sx - 9, sy - H, 18, H); }
    // hije
    ctx.fillStyle = 'rgba(10,8,8,' + (night ? 0.34 : 0.26) + ')';
    ctx.beginPath();
    ctx.ellipse(sx + 1.2 * s, sy + 0.8 * s, 7.4 * s, 2.6 * s, 0, 0, 7);
    ctx.fill();

    // kalojmë në koordinata lokale: këmbët në (0,0)
    ctx.save();
    ctx.translate(sx, sy);
    sx = 0; sy = 0;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // ---- këmbët ----
    const leg = (dir) => {
      const hipX = sx + dir * waistW * 0.52;
      const theta = swing * dir * 0.42;
      const kneeBend = Math.max(0, -swing * dir) * 0.55 + 0.06;
      const kneeX = hipX + Math.sin(theta) * thighL;
      const kneeY = hipY + Math.cos(theta) * thighL;
      const shinTheta = theta - kneeBend * Math.sign(theta || 1) * 0.5;
      const ankleX = kneeX + Math.sin(shinTheta) * shinL;
      const ankleY = kneeY + Math.cos(shinTheta) * shinL;
      // kofshë
      ctx.strokeStyle = pants;
      ctx.lineWidth = Math.max(1.6, H * 0.062);
      ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
      // kërci
      ctx.lineWidth = Math.max(1.3, H * 0.048);
      ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(ankleX, ankleY); ctx.stroke();
      // këpucë
      ctx.fillStyle = shoe;
      roundRect(ankleX - 2.4 * s + dir * 0.9 * s, ankleY - 1.2 * s, 5.0 * s, 2.5 * s, 1.1 * s);
      ctx.fill();
      return { x: ankleX, y: ankleY };
    };
    const ankleA = leg(-1);
    const ankleB = leg(1);

    // ---- trupi ----
    const torso = () => {
      ctx.beginPath();
      ctx.moveTo(sx - shW, shoulderY + 1.2 * s);
      ctx.quadraticCurveTo(sx - shW * 1.05, shoulderY - 2 * s, sx - shW * 0.62, shoulderY - 2.6 * s);
      ctx.quadraticCurveTo(sx, shoulderY - 3.4 * s, sx + shW * 0.62, shoulderY - 2.6 * s);
      ctx.quadraticCurveTo(sx + shW * 1.05, shoulderY - 2 * s, sx + shW, shoulderY + 1.2 * s);
      ctx.quadraticCurveTo(sx + waistW * 1.06, (shoulderY + hipY) / 2, sx + waistW, hipY + 1.5 * s);
      ctx.lineTo(sx - waistW, hipY + 1.5 * s);
      ctx.quadraticCurveTo(sx - waistW * 1.06, (shoulderY + hipY) / 2, sx - shW, shoulderY + 1.2 * s);
      ctx.closePath();
      const g = ctx.createLinearGradient(sx - shW, 0, sx + shW, 0);
      g.addColorStop(0, shade(shirt, 0.78));
      g.addColorStop(0.42, shirt);
      g.addColorStop(1, shade(shirt, 0.86));
      ctx.fillStyle = g;
      ctx.fill();
    };

    // krahët (mbrapa trupit kur janë larg)
    const arm = (dir, back) => {
      const shx = sx + dir * shW * 0.92;
      const shy = shoulderY + 1.4 * s;
      const theta = -swing * dir * 0.40;
      const elbowX = shx + Math.sin(theta) * H * 0.155;
      const elbowY = shy + Math.cos(theta) * H * 0.155;
      const foreTheta = theta + (back ? -0.12 : 0.16);
      const handX = elbowX + Math.sin(foreTheta) * H * 0.145;
      const handY = elbowY + Math.cos(foreTheta) * H * 0.145;
      ctx.strokeStyle = o.jacket ? shade(shirt, 0.86) : shirt;
      ctx.lineWidth = Math.max(1.5, H * 0.050);
      ctx.beginPath(); ctx.moveTo(shx, shy); ctx.lineTo(elbowX, elbowY); ctx.stroke();
      ctx.lineWidth = Math.max(1.3, H * 0.042);
      ctx.beginPath(); ctx.moveTo(elbowX, elbowY); ctx.lineTo(handX, handY); ctx.stroke();
      // dora
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(handX, handY, H * 0.024, 0, 7); ctx.fill();
      return { x: handX, y: handY };
    };

    arm(-1, true);
    arm(1, true);
    torso();
    arm(-1, false);
    const rightHand = arm(1, false);

    // rripi
    if (o.belt) {
      ctx.fillStyle = 'rgba(20,16,14,.65)';
      ctx.fillRect(sx - waistW, hipY - 1.4 * s, waistW * 2, 2.2 * s);
    }
    // xhaketa — jakë dhe xhepa
    if (o.jacket || o.coat) {
      ctx.fillStyle = shade(shirt, 0.62);
      ctx.beginPath();
      ctx.moveTo(sx - shW * 0.55, shoulderY - 2.2 * s);
      ctx.lineTo(sx - shW * 0.16, shoulderY + 2.4 * s);
      ctx.lineTo(sx - shW * 0.30, hipY + 1.4 * s);
      ctx.lineTo(sx - shW * 0.62, hipY + 1.2 * s);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + shW * 0.55, shoulderY - 2.2 * s);
      ctx.lineTo(sx + shW * 0.16, shoulderY + 2.4 * s);
      ctx.lineTo(sx + shW * 0.30, hipY + 1.4 * s);
      ctx.lineTo(sx + shW * 0.62, hipY + 1.2 * s);
      ctx.closePath(); ctx.fill();
      // këmishë e brendshme
      ctx.fillStyle = o.shirtLight || 'rgba(238,232,222,.85)';
      ctx.beginPath();
      ctx.moveTo(sx - shW * 0.16, shoulderY + 1.6 * s);
      ctx.lineTo(sx + shW * 0.16, shoulderY + 1.6 * s);
      ctx.lineTo(sx, shoulderY + 6.4 * s);
      ctx.closePath(); ctx.fill();
    }
    // fund / pallto
    if (o.coat) {
      ctx.fillStyle = shade(shirt, 0.72);
      ctx.beginPath();
      ctx.moveTo(sx - waistW * 1.02, hipY - 1 * s);
      ctx.lineTo(sx + waistW * 1.02, hipY - 1 * s);
      ctx.lineTo(sx + waistW * 1.12, hipY + H * 0.135);
      ctx.lineTo(sx - waistW * 1.12, hipY + H * 0.135);
      ctx.closePath(); ctx.fill();
    }
    // skirt
    if (o.skirt) {
      ctx.fillStyle = shade(shirt, 0.80);
      ctx.beginPath();
      ctx.moveTo(sx - waistW, hipY - 1 * s);
      ctx.lineTo(sx + waistW, hipY - 1 * s);
      ctx.lineTo(sx + waistW * 1.28, hipY + H * 0.13);
      ctx.lineTo(sx - waistW * 1.28, hipY + H * 0.13);
      ctx.closePath(); ctx.fill();
    }
    // uniformë: shirit krahu e jakë
    if (o.uniform) {
      ctx.fillStyle = '#1b232d';
      ctx.fillRect(sx - shW, shoulderY - 1.6 * s, shW * 2, 3.4 * s);
      ctx.fillStyle = '#c8d2dc';
      ctx.fillRect(sx - shW * 0.30, shoulderY - 0.2 * s, shW * 0.60, 1.1 * s);
      ctx.fillStyle = '#d9a83f';
      ctx.beginPath(); ctx.arc(sx - shW * 0.62, shoulderY + 6 * s, 1.5 * s, 0, 7); ctx.fill();
    }

    // ---- qafa dhe koka ----
    ctx.fillStyle = skinDark;
    ctx.fillRect(sx - H * 0.022, neckY - 1 * s, H * 0.044, H * 0.055);
    // koka
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(sx - headR, headY + headR * 0.15);
    ctx.quadraticCurveTo(sx - headR * 0.98, headY - headR * 1.32, sx, headY - headR * 1.34);
    ctx.quadraticCurveTo(sx + headR * 0.98, headY - headR * 1.32, sx + headR, headY + headR * 0.15);
    ctx.quadraticCurveTo(sx + headR * 0.92, headY + headR * 1.02, sx, headY + headR * 1.30);
    ctx.quadraticCurveTo(sx - headR * 0.92, headY + headR * 1.02, sx - headR, headY + headR * 0.15);
    ctx.closePath();
    ctx.fill();
    // hije e fytyrës
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    ctx.beginPath();
    ctx.ellipse(sx + headR * 0.42, headY + headR * 0.25, headR * 0.56, headR * 0.92, 0, 0, 7);
    ctx.fill();
    // veshë
    ctx.fillStyle = skinDark;
    ctx.beginPath(); ctx.ellipse(sx - headR * 0.98, headY + headR * 0.15, headR * 0.20, headR * 0.34, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx + headR * 0.98, headY + headR * 0.15, headR * 0.20, headR * 0.34, 0, 0, 7); ctx.fill();
    // flokët
    ctx.fillStyle = hair;
    const style = o.hairStyle || 'short';
    if (style === 'long') {
      ctx.beginPath();
      ctx.moveTo(sx - headR * 1.05, headY - headR * 0.1);
      ctx.quadraticCurveTo(sx - headR * 1.15, headY - headR * 1.55, sx, headY - headR * 1.45);
      ctx.quadraticCurveTo(sx + headR * 1.15, headY - headR * 1.55, sx + headR * 1.05, headY - headR * 0.1);
      ctx.lineTo(sx + headR * 1.02, headY + headR * 0.9);
      ctx.quadraticCurveTo(sx + headR * 1.35, headY - headR * 0.35, sx + headR * 1.28, headY + headR * 1.5);
      ctx.lineTo(sx - headR * 1.28, headY + headR * 1.5);
      ctx.quadraticCurveTo(sx - headR * 1.35, headY - headR * 0.35, sx - headR * 1.02, headY + headR * 0.9);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'bald') {
      ctx.beginPath();
      ctx.ellipse(sx, headY - headR * 0.55, headR * 0.98, headR * 0.55, 0, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(sx - headR * 1.02, headY + headR * 0.05);
      ctx.quadraticCurveTo(sx - headR * 1.08, headY - headR * 1.45, sx, headY - headR * 1.36);
      ctx.quadraticCurveTo(sx + headR * 1.08, headY - headR * 1.45, sx + headR * 1.02, headY + headR * 0.05);
      ctx.quadraticCurveTo(sx + headR * 0.70, headY - headR * 0.62, sx, headY - headR * 0.72);
      ctx.quadraticCurveTo(sx - headR * 0.70, headY - headR * 0.62, sx - headR * 1.02, headY + headR * 0.05);
      ctx.closePath();
      ctx.fill();
    }
    // fytyrë
    if (s > 0.5) {
      ctx.fillStyle = '#2a201b';
      ctx.beginPath(); ctx.ellipse(sx - headR * 0.34, headY + headR * 0.06, headR * 0.09, headR * 0.12, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + headR * 0.34, headY + headR * 0.06, headR * 0.09, headR * 0.12, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,60,.75)';
      ctx.lineWidth = Math.max(0.6, 0.6 * s);
      ctx.beginPath();
      ctx.moveTo(sx - headR * 0.2, headY + headR * 0.62);
      ctx.quadraticCurveTo(sx, headY + headR * 0.74, sx + headR * 0.2, headY + headR * 0.62);
      ctx.stroke();
      if (o.glasses) {
        ctx.strokeStyle = 'rgba(24,20,18,.8)';
        ctx.lineWidth = Math.max(0.5, 0.55 * s);
        ctx.beginPath(); ctx.arc(sx - headR * 0.34, headY + headR * 0.06, headR * 0.26, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx + headR * 0.34, headY + headR * 0.06, headR * 0.26, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx - headR * 0.1, headY + headR * 0.06); ctx.lineTo(sx + headR * 0.1, headY + headR * 0.06); ctx.stroke();
      }
      if (o.beard) {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.ellipse(sx, headY + headR * 0.78, headR * 0.72, headR * 0.46, 0, 0, Math.PI);
        ctx.fill();
      }
    }

    // ---- tabelë proteste ----
    if (o.sign) {
      const hx = rightHand.x, hy = rightHand.y;
      ctx.strokeStyle = '#8a6b4a';
      ctx.lineWidth = Math.max(0.8, 0.9 * s);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - H * 0.30); ctx.stroke();
      ctx.save();
      ctx.translate(hx, hy - H * 0.30);
      ctx.rotate(-0.05 + Math.sin(ph * 0.7) * 0.03);
      const w = H * 0.30, hh = H * 0.17;
      ctx.fillStyle = o.signColor || '#efe6d6';
      ctx.fillRect(-w / 2, -hh, w, hh);
      ctx.strokeStyle = 'rgba(30,22,20,.55)';
      ctx.lineWidth = Math.max(0.5, 0.6 * s);
      ctx.strokeRect(-w / 2, -hh, w, hh);
      ctx.fillStyle = '#3a2a26';
      ctx.fillRect(-w * 0.36, -hh * 0.68, w * 0.72, hh * 0.10);
      ctx.fillRect(-w * 0.36, -hh * 0.44, w * 0.50, hh * 0.10);
      ctx.restore();
    }
    // ---- flamur ----
    if (o.flag) {
      const hx = rightHand.x, hy = rightHand.y;
      ctx.strokeStyle = '#5a4a3a';
      ctx.lineWidth = Math.max(0.8, 0.9 * s);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - H * 0.34); ctx.stroke();
      const fy = hy - H * 0.34, wav = Math.sin(ph * 0.9) * H * 0.02;
      ctx.fillStyle = PAL.red;
      ctx.beginPath();
      ctx.moveTo(hx, fy);
      ctx.quadraticCurveTo(hx + H * 0.10, fy + wav, hx + H * 0.19, fy + H * 0.012);
      ctx.lineTo(hx + H * 0.185, fy + H * 0.085);
      ctx.quadraticCurveTo(hx + H * 0.09, fy + H * 0.065 + wav, hx, fy + H * 0.075);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#151312';
      ctx.beginPath(); ctx.arc(hx + H * 0.085, fy + H * 0.042, H * 0.016, 0, 7); ctx.fill();
    }
    // ----- telefoni / gota e kafesë -----
    if (o.coffee) {
      ctx.fillStyle = '#f0e8dc';
      ctx.fillRect(rightHand.x - 1.4 * s, rightHand.y - 2.6 * s, 2.8 * s, 2.4 * s);
      ctx.fillStyle = '#6d4a2f';
      ctx.fillRect(rightHand.x - 1.4 * s, rightHand.y - 2.6 * s, 2.8 * s, 0.6 * s);
    }
    ctx.restore();
  }

  let LAST_CROWD = 0, LAST_POS = [];
  function drawPeople() {
    const S = Game.S();
    const crowd = [];
    const SKINS = ['#d7a780', '#c08b62', '#e3bb95', '#a9714b', '#d2a07a', '#b8805a'];
    const HAIRS = ['#241a15', '#12100f', '#5b3a26', '#8a8578', '#3a2a1e'];
    const SHIRTS = ['#3f4a55', '#54402f', '#4a4038', '#2f3a34', '#5b4a52', '#3a3f4a'];
    const PANTS = ['#22201f', '#2a2622', '#1c1e24', '#33302b'];

    const walkers = [
      { a: [5.5, 9.02], b: [9.1, 9.02], sp: 0.00030, ph: 0.0 },
      { a: [9.3, 9.02], b: [5.3, 9.02], sp: 0.00026, ph: 1.9 },
      { a: [9.04, 6.3], b: [9.04, 9.2], sp: 0.00022, ph: 3.1 },
      { a: [9.96, 9.2], b: [9.96, 6.5], sp: 0.00024, ph: 0.7 },
      { a: [5.2, 10.02], b: [8.8, 10.02], sp: 0.00019, ph: 2.4 },
      { a: [1.6, 7.3], b: [4.9, 7.3], sp: 0.00017, ph: 4.0 },
      { a: [10.5, 10.35], b: [13.0, 10.35], sp: 0.00021, ph: 5.2 },
      { a: [4.15, 6.4], b: [4.15, 9.1], sp: 0.00018, ph: 2.9 }
    ];
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      const t = (Math.sin(time * w.sp + w.ph * 2.1) + 1) / 2;
      const x = lerp(w.a[0], w.b[0], t), y = lerp(w.a[1], w.b[1], t);
      const p = pt(x, y);
      crowd.push({
        x: p[0], y: p[1], d: x + y,
        o: {
          shirt: SHIRTS[i % SHIRTS.length], pants: PANTS[i % PANTS.length],
          skin: SKINS[i % SKINS.length], hair: HAIRS[i % HAIRS.length],
          phase: time * 0.0055 + i * 1.3, tall: 0.92 + (i % 3) * 0.06,
          hairStyle: i % 4 === 3 ? 'long' : 'short',
          jacket: i % 3 === 0, glasses: i % 5 === 0, coffee: i === 2
        }
      });
    }

    // rojet e rezidencës
    for (const g of [[6.6, 9.35], [8.6, 9.35]]) {
      const p = pt(g[0], g[1]);
      crowd.push({
        x: p[0], y: p[1], d: g[0] + g[1] + 0.2,
        o: {
          shirt: '#1b1b1d', pants: '#151413', skin: '#c08b62', hair: '#141110',
          phase: Math.sin(time * 0.001 + g[0]), walk: false, tall: 1.02,
          coat: true, uniform: true, belt: true
        }
      });
    }

    // protestues
    if (S.pol.movement >= 18) {
      const n = Math.min(11, 3 + Math.floor(S.pol.movement / 11));
      for (let i = 0; i < n; i++) {
        const ang = i * 2.399 + 0.5;
        const rad = 0.45 + (i % 3) * 0.42;
        const x = 8.0 + Math.cos(ang) * rad * 1.15;
        const y = 10.75 + Math.sin(ang) * rad * 0.55;
        const p = pt(x, y);
        crowd.push({
          x: p[0], y: p[1], d: x + y + 0.45,
          o: {
            shirt: i % 3 === 0 ? '#7d1a24' : SHIRTS[i % SHIRTS.length],
            pants: PANTS[i % PANTS.length], skin: SKINS[(i + 2) % SKINS.length],
            hair: HAIRS[(i + 1) % HAIRS.length],
            phase: time * 0.0048 + i * 1.7, tall: 0.95 + (i % 2) * 0.07,
            sign: i % 2 === 0, flag: i === 3,
            hairStyle: i % 5 === 4 ? 'long' : 'short',
            jacket: i % 4 === 1, glasses: i % 6 === 2
          }
        });
      }
    }

    // policia kur trysnia rritet
    if (S.pol.heat >= 55) {
      const van = pt(3.2, 9.55);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.30)';
      ctx.beginPath(); ctx.ellipse(van[0], van[1] + 2 * Z, 21 * Z, 6 * Z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e6e8ea';
      roundRect(van[0] - 20 * Z, van[1] - 14 * Z, 40 * Z, 14 * Z, 3 * Z); ctx.fill();
      ctx.fillStyle = '#243244';
      roundRect(van[0] - 17 * Z, van[1] - 12 * Z, 27 * Z, 6.5 * Z, 1.5 * Z); ctx.fill();
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(van[0] - 20 * Z, van[1] - 8.5 * Z, 40 * Z, 2.2 * Z);
      const flash = Math.sin(time * 0.009) > 0;
      ctx.fillStyle = flash ? '#3f8fe0' : '#ff4a5c';
      ctx.fillRect(van[0] - 4 * Z, van[1] - 16.5 * Z, 8 * Z, 2.8 * Z);
      ctx.fillStyle = '#1a1a1c';
      ctx.beginPath(); ctx.arc(van[0] - 12 * Z, van[1], 3 * Z, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(van[0] + 12 * Z, van[1], 3 * Z, 0, 7); ctx.fill();
      ctx.restore();
      for (const o of [[4.3, 9.9], [5.05, 9.88]]) {
        const p = pt(o[0], o[1]);
        crowd.push({
          x: p[0], y: p[1], d: o[0] + o[1] + 0.5,
          o: {
            shirt: '#22303f', pants: '#1a2430', skin: '#c9946b', hair: '#1c1a18',
            phase: 0, walk: false, tall: 1.0, uniform: true, belt: true
          }
        });
      }
    }

    crowd.sort((a, b) => a.d - b.d);
    LAST_CROWD = crowd.length;
    LAST_POS = crowd.map(function (c) { return { x: Math.round(c.x), y: Math.round(c.y) }; });
    for (const c of crowd) drawPerson(c.x, c.y, c.o);
  }

  function drawCity() {
    const S = Game.S();
    const hz = H * 0.245;
    drawSky(hz);
    drawMountains(hz);
    drawSkyline(hz);
    drawGround(hz);
    drawGrid();
    drawRoads();
    drawPlaza();
    drawPlazaProps();

    // dekor
    for (const dec of D.decor) {
      if (dec.kind === 'park') drawPark(dec);
      else drawPlazaDecor(dec);
    }
    // llamba
    for (const p of [[5.2, 5.2], [9.8, 5.2], [5.2, 9.8], [9.8, 9.8], [5.2, 12.2], [9.8, 12.2]]) drawLamp(p[0], p[1]);

    // ndërtesat, të renditura sipas thellësisë
    const list = D.bld.slice().sort((a, b) => (a.plot[0] + a.plot[1]) - (b.plot[0] + b.plot[1]));
    const bubblesNew = [];
    for (const def of list) {
      const st = S.b[def.id];
      if (!st) continue;
      if (st.l === 0 && !st.up) {
        const unlocked = def.unlock <= S.b.mansion.l;
        if (!unlocked) { drawLockedPlot(def); continue; }
      }
      const info = drawBuilding(def, st, st.l);
      if (st.l && def.prod) {
        const amount = Game.storedOf(def.id);
        if (amount >= Math.max(25, Game.prodOf(def.id).total * 18)) {
          const p = pt(def.plot[0] + def.size[0] / 2, def.plot[1] + def.size[1] / 2, buildingHeight(def, st.l) + 26);
          bubblesNew.push({ id: def.id, x: p[0], y: p[1], r: clamp(13 * Z, 11, 18) });
        }
      }
      if (selected === def.id && st.l) {
        const a = pt(def.plot[0], def.plot[1]), b = pt(def.plot[0] + def.size[0], def.plot[1]);
        const c = pt(def.plot[0] + def.size[0], def.plot[1] + def.size[1]), d = pt(def.plot[0], def.plot[1] + def.size[1]);
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -time * 0.02;
        poly([a, b, c, d], null, PAL.gold, 2);
        ctx.restore();
      }
    }
    bubbles.length = 0;
    for (const b of bubblesNew) {
      bubbles.push(b);
      drawBubble(b.id, b.x, b.y, b.r);
    }

    drawCars();
    drawPeople();
    drawBirds();

    // tym
    if (time - lastSmoke > 180) { spawnSmoke(); lastSmoke = time; }
    drawParticles();

    // etiketa e qytetit
    const night = isNight();
    ctx.save();
    ctx.globalAlpha = 0.55;
    text('TIRANA', W - 14, 17, 10, night ? '#f2e7d2' : '#3d2a20', 'right', 800);
    text('QENDRA · BESA JONË', W - 14, 28, 7.5, night ? 'rgba(242,231,210,.75)' : 'rgba(60,40,30,.7)', 'right', 700);
    ctx.restore();

    // udhëzim për zoom
    if (S.hintSeen < 2) {
      ctx.globalAlpha = 0.55 + Math.sin(time * 0.003) * 0.15;
      shadowText('Zvarrit për të lëvizur · dy gishta për zoom', W / 2, H - 14, 10, '#fff8e7');
      ctx.globalAlpha = 1;
    }

    // vinetë
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.28, W / 2, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, night ? 'rgba(0,0,0,.55)' : 'rgba(20,12,8,.30)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function drawLockedPlot(def) {
    const [px, py] = def.plot, [pw, pd] = def.size;
    const a = pt(px + 0.2, py + 0.2), b = pt(px + pw - 0.2, py + 0.2);
    const c = pt(px + pw - 0.2, py + pd - 0.2), d = pt(px + 0.2, py + pd - 0.2);
    ctx.save();
    ctx.globalAlpha = 0.35;
    poly([a, b, c, d], 'rgba(30,30,30,.35)', 'rgba(200,200,200,.4)', 1);
    ctx.restore();
    const m = pt(px + pw / 2, py + pd / 2);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.arc(m[0], m[1] - 6 * Z, 12 * Z, 0, 7); ctx.fill();
    // dry
    ctx.strokeStyle = '#f2e7d2'; ctx.lineWidth = Math.max(1.4, 1.6 * Z);
    const lx = m[0], ly = m[1] - 6 * Z;
    ctx.beginPath(); ctx.arc(lx, ly - 2 * Z, 3.2 * Z, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#f2e7d2';
    roundRect(lx - 5 * Z, ly - 2 * Z, 10 * Z, 7.5 * Z, 1.6 * Z); ctx.fill();
    ctx.fillStyle = '#3a2a12';
    ctx.beginPath(); ctx.arc(lx, ly + 1.6 * Z, 1.1 * Z, 0, 7); ctx.fill();
    if (Z > 0.42) shadowText(def.name + ' · Nv ' + def.unlock, m[0], m[1] + 12 * Z, Math.max(7, 8.5 * Z), 'rgba(255,235,200,.8)');
  }

  /* ------------------------------------------------------------------ */
  /*  Harta                                                              */
  /* ------------------------------------------------------------------ */
  function mapPt(nx, ny) {
    return [mapCX + (nx - 50) / 100 * mapSize,
            mapCY + (ny - 50) / 100 * mapSize];
  }

  function drawMap() {
    const S = Game.S();
    const night = isNight();
    // sfond
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, night ? '#0b1017' : '#16211f');
    bg.addColorStop(1, night ? '#070a0e' : '#0e1716');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // teksturë
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = '#a7c0b0';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.ellipse(W * hash(i, 2), H * hash(i, 3), 40 + hash(i, 4) * 160, 20 + hash(i, 5) * 80, hash(i, 6) * 3, 0, 7);
      ctx.stroke();
    }
    ctx.restore();

    // kornizë harte
    const pad = mapSize * 0.06;
    ctx.save();
    ctx.fillStyle = night ? 'rgba(24,32,30,.92)' : 'rgba(30,42,38,.92)';
    roundRect(mapCX - mapSize / 2 - pad, mapCY - mapSize / 2 - pad, mapSize + pad * 2, mapSize + pad * 2, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,170,110,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();

    // uji — Lana dhe liqeni
    ctx.save();
    ctx.strokeStyle = 'rgba(84,150,175,.55)';
    ctx.lineWidth = Math.max(3, mapSize * 0.016);
    ctx.beginPath();
    const r0 = mapPt(-5, 38), r1 = mapPt(30, 56), r2 = mapPt(56, 48), r3 = mapPt(80, 78), r4 = mapPt(108, 70);
    ctx.moveTo(r0[0], r0[1]);
    ctx.bezierCurveTo(r1[0], r1[1], r2[0], r2[1], r3[0], r3[1]);
    ctx.bezierCurveTo(r3[0] + 10, r3[1] + 8, r4[0] - 10, r4[1] + 6, r4[0], r4[1]);
    ctx.stroke();
    ctx.fillStyle = 'rgba(72,138,164,.45)';
    ctx.beginPath();
    ctx.ellipse(mapPt(96, 62)[0], mapPt(96, 62)[1], mapSize * 0.13, mapSize * 0.09, -0.2, 0, 7);
    ctx.fill();
    ctx.restore();

    // rrugët
    ctx.save();
    ctx.strokeStyle = night ? 'rgba(150,160,150,.18)' : 'rgba(210,200,170,.25)';
    const roads = [
      [[0, 52], [22, 52], [38, 44], [52, 44], [70, 48], [100, 40]],
      [[50, 0], [50, 30], [46, 44], [50, 62], [48, 100]],
      [[10, 100], [24, 74], [40, 64], [56, 60], [78, 40], [100, 20]],
      [[24, 0], [26, 22], [30, 40], [24, 60], [20, 100]],
      [[76, 0], [72, 20], [78, 42], [82, 56], [76, 74], [88, 100]]
    ];
    for (const r of roads) {
      ctx.lineWidth = mapSize * 0.008;
      ctx.beginPath();
      const p = mapPt(r[0][0], r[0][1]);
      ctx.moveTo(p[0], p[1]);
      for (let i = 1; i < r.length; i++) {
        const q = mapPt(r[i][0], r[i][1]);
        ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    }
    ctx.restore();

    // distriktet
    for (const d of D.world.districts) {
      const p = mapPt(d.x, d.y);
      ctx.globalAlpha = 0.42;
      text(d.name, p[0], p[1], Math.max(8, mapSize * 0.026), '#d8d0bb', 'center', 700);
      ctx.globalAlpha = 1;
    }

    // Dajti
    ctx.save();
    const m0 = mapPt(52, 96), m1 = mapPt(72, 84), m2 = mapPt(96, 98);
    ctx.fillStyle = 'rgba(70,86,76,.55)';
    ctx.beginPath();
    ctx.moveTo(m0[0], m0[1]);
    ctx.lineTo(mapPt(60, 90)[0], mapPt(60, 90)[1]);
    ctx.lineTo(mapPt(66, 86)[0], mapPt(66, 86)[1]);
    ctx.lineTo(mapPt(70, 90)[0], mapPt(70, 90)[1]);
    ctx.lineTo(m2[0], m2[1]);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // pikat
    mapPins = [];
    const mid = mapPt(50, 50);

    // fisi yt
    const ring = 1 + Math.sin(time * 0.003) * 0.08;
    ctx.save();
    const g = ctx.createRadialGradient(mid[0], mid[1], 4, mid[0], mid[1], 46 * ring);
    g.addColorStop(0, 'rgba(200,16,46,.45)');
    g.addColorStop(1, 'rgba(200,16,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mid[0], mid[1], 46 * ring, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(200,16,46,.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mid[0], mid[1], 26 * ring, 0, 7); ctx.stroke();
    ctx.fillStyle = '#1a1113';
    ctx.beginPath(); ctx.arc(mid[0], mid[1], 19, 0, 7); ctx.fill();
    ctx.strokeStyle = PAL.red; ctx.lineWidth = 2; ctx.stroke();
    text('🦅', mid[0], mid[1] + 1, 19, '#fff');
    shadowText('FISI YT', mid[0], mid[1] + 32, 9, '#ffd7a0');
    const shield = Game.shieldLeft();
    if (shield > 0) {
      text('🛡️ ' + fmtShort(shield), mid[0], mid[1] - 32, 9, '#9fe0ff');
    }
    ctx.restore();

    // rivalët
    for (const r of D.rivals) {
      const p = mapPt(r.x, r.y);
      const cd = S.rivals[r.id] ? S.rivals[r.id].cd : 0;
      mapPins.push({ kind: 'rival', id: r.id, x: p[0], y: p[1], r: 24 });
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.beginPath(); ctx.arc(p[0] + 2, p[1] + 2, 15, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a1a1c';
      ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 7); ctx.fill();
      ctx.strokeStyle = r.color; ctx.lineWidth = 2; ctx.stroke();
      text(r.icon, p[0], p[1] + 1, 15, '#fff');
      shadowText(r.name, p[0], p[1] + 27, 8.5, '#f2e7d2');
      shadowText('⚔ ' + Game.fmt(r.power), p[0], p[1] + 38, 8, r.color);
      if (cd > 0) {
        ctx.fillStyle = 'rgba(0,0,0,.62)';
        ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 7); ctx.fill();
        text(fmtShort((cd - Date.now()) / 1000), p[0], p[1], 7.5, '#fff');
      }
      ctx.restore();
    }

    // kokat
    for (const k of D.kingpins) {
      const st = S.kingpins[k.id];
      if (!st || st.hp <= 0) continue;
      const p = mapPt(k.x, k.y);
      mapPins.push({ kind: 'kingpin', id: k.id, x: p[0], y: p[1], r: 22 });
      ctx.save();
      ctx.fillStyle = 'rgba(24,16,16,.9)';
      ctx.beginPath(); ctx.arc(p[0], p[1], 13, 0, 7); ctx.fill();
      ctx.strokeStyle = k.color; ctx.lineWidth = 2; ctx.stroke();
      text(k.icon, p[0], p[1] + 1, 13, '#fff');
      const w = 34;
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      roundRect(p[0] - w / 2, p[1] + 17, w, 4, 2); ctx.fill();
      ctx.fillStyle = k.color;
      roundRect(p[0] - w / 2, p[1] + 17, Math.max(1, w * st.hp / k.hp), 4, 2); ctx.fill();
      ctx.restore();
    }

    // pikat e burimeve
    D.spots.forEach((s, i) => {
      const p = mapPt(s.x, s.y);
      const st = S.spots[i];
      mapPins.push({ kind: 'spot', id: s.id, x: p[0], y: p[1], r: 20 });
      const res = D.res.find(x => x.id === s.res);
      ctx.save();
      const busy = st && st.until > Date.now();
      ctx.fillStyle = 'rgba(14,20,18,.92)';
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 3 * k - Math.PI / 6;
        const rr = 13;
        if (k === 0) ctx.moveTo(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr);
        else ctx.lineTo(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = res.color; ctx.lineWidth = 1.6; ctx.stroke();
      text(res.icon, p[0], p[1] + 1, 12, '#fff');
      if (busy) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.beginPath(); ctx.arc(p[0] + 12, p[1] - 10, 7, 0, 7); ctx.fill();
        text('⏳', p[0] + 12, p[1] - 10, 8, '#fff');
      }
      ctx.restore();
    });

    // marshimet
    for (const m of S.marches) {
      if (!m.target) continue;
      let tx = 50, ty = 50;
      if (m.kind === 'spot') { const sp = D.spots.find(x => x.id === m.id); if (sp) { tx = sp.x; ty = sp.y; } }
      else if (m.kind === 'rival') { const r = D.rivals.find(x => x.id === m.id); if (r) { tx = r.x; ty = r.y; } }
      else if (m.kind === 'kingpin') {
        const k = D.kingpins.find(x => x.id === m.id);
        if (k) { tx = k.x; ty = k.y; }
      }
      const a = mapPt(50, 50), b = mapPt(tx, ty);
      ctx.save();
      ctx.strokeStyle = 'rgba(232,183,74,.7)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -time * 0.03;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.setLineDash([]);
      const t = clamp((Date.now() - m.start) / Math.max(1, m.end - m.start), 0, 1);
      const px = lerp(a[0], b[0], t), py = lerp(a[1], b[1], t);
      ctx.fillStyle = PAL.gold;
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(232,183,74,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px, py, 9 + Math.sin(time * 0.005) * 2, 0, 7); ctx.stroke();
      ctx.restore();
    }

    // titulli
    const top = mapCY - mapSize / 2 - pad - 30;
    text('HARTA E TIRANËS', W / 2, top, 13, 'rgba(232,183,74,.9)', 'center', 800);
    ctx.globalAlpha = 0.45;
    text('Trokit një pikë për detaje', W / 2, top + 15, 9, '#cfc7b5');
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ */
  /*  Cikli                                                              */
  /* ------------------------------------------------------------------ */
  function render(ts) {
    const dt = Math.min(64, ts - lastFrame || 16);
    lastFrame = ts;
    time = ts;

    // kamera
    Z = baseZoom * camZoom;
    baseX = W / 2 + panX;
    baseY = H * 0.60 + panY;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (flash > 0) flash = Math.max(0, flash - dt);

    if (!window.Game || !Game.S()) return;
    if (mode === 'city') drawCity(); else drawMap();

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,240,200,${flash / 900})`;
      ctx.fillRect(0, 0, W, H);
    }
    updateParticles(dt);
  }

  function draw(ts) {
    render(ts);
    raf = requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------ */
  /*  Hyrja / eventet                                                    */
  /* ------------------------------------------------------------------ */
  function fit() {
    const rect = cv.parentElement.getBoundingClientRect();
    W = Math.max(240, rect.width);
    H = Math.max(240, rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(W * dpr);
    cv.height = Math.floor(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    baseZoom = clamp(Math.min(W / 520, H / 640), 0.48, 1.6);
    if (W < 560) baseZoom = clamp(W / 610, 0.7, 1.0);
    mapSize = Math.min(W, H) * 0.80;
    mapCX = W / 2 + (W > 900 ? 0 : 0);
    mapCY = H * 0.50;
    clampPan();
  }

  function clampPan() {
    const limX = Math.max(40, W * 0.45);
    const limY = Math.max(30, H * 0.32);
    panX = clamp(panX, -limX, limX);
    panY = clamp(panY, -limY, limY);
  }

  function hitCity(sx, sy) {
    // flluska
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if ((sx - b.x) ** 2 + (sy - b.y) ** 2 < (b.r + 8) ** 2) return { kind: 'bubble', id: b.id };
    }
    const [x, y] = invert(sx, sy);
    for (const def of D.bld) {
      const [px, py] = def.plot, [pw, pd] = def.size;
      if (x >= px && x < px + pw && y >= py && y < py + pd) return { kind: 'building', id: def.id };
    }
    return null;
  }

  function hitMap(sx, sy) {
    let best = null, bestD = 1e9;
    for (const p of mapPins) {
      const d = (sx - p.x) ** 2 + (sy - p.y) ** 2;
      if (d < (p.r + 10) ** 2 && d < bestD) { bestD = d; best = p; }
    }
    return best ? { kind: best.kind, id: best.id } : null;
  }

  function pointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cv.setPointerCapture(e.pointerId);
    dragging = true; dragMoved = 0;
    lastPX = e.clientX; lastPY = e.clientY;
  }
  function pointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastPX, dy = e.clientY - lastPY;
    lastPX = e.clientX; lastPY = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    if (mode === 'city') { panX += dx; panY += dy; clampPan(); }
    else {
      const lim = mapSize * 0.42;
      panX = clamp(panX + dx, -lim, lim);
      panY = clamp(panY + dy, -lim, lim);
      mapCX = W / 2 + panX;
      mapCY = H * 0.5 + panY;
    }
  }
  function pointerUp(e) {
    if (!dragging) return;
    dragging = false;
    if (dragMoved > 7) return;
    const rect = cv.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    if (mode === 'city') {
      const hit = hitCity(sx, sy);
      if (!hit) { Game.closeSheet(); return; }
      if (hit.kind === 'bubble') Game.claimBubble(hit.id);
      else Game.openBuilding(hit.id);
    } else {
      const hit = hitMap(sx, sy);
      if (hit) Game.openTarget(hit.kind, hit.id);
    }
  }
  cv.addEventListener('pointerdown', pointerDown);
  cv.addEventListener('pointermove', pointerMove);
  cv.addEventListener('pointerup', pointerUp);
  cv.addEventListener('pointercancel', () => { dragging = false; });

  cv.addEventListener('wheel', e => {
    e.preventDefault();
    if (mode === 'city') {
      camZoom = clamp(camZoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.7, 2.4);
    } else {
      mapZoom = clamp(mapZoom * (e.deltaY > 0 ? 0.93 : 1.07), 0.7, 2.0);
      mapSize = Math.min(W, H) * 0.80 * mapZoom;
    }
  }, { passive: false });

  cv.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: camZoom, size: mapSize };
      dragging = false;
    }
  }, { passive: true });
  cv.addEventListener('touchmove', e => {
    if (e.touches.length === 2 && pinch) {
      const [a, b] = e.touches;
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (mode === 'city') camZoom = clamp(pinch.z * d / pinch.d, 0.7, 2.4);
      else { mapZoom = clamp(mapZoom * (d / pinch.d), 0.7, 2.0); mapSize = Math.min(W, H) * 0.80 * mapZoom; }
      e.preventDefault();
    }
  }, { passive: false });
  cv.addEventListener('touchend', () => { pinch = null; }, { passive: true });

  addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(() => { fit(); }).observe(cv.parentElement);

  return {
    init() { fit(); lastFrame = performance.now(); raf = requestAnimationFrame(draw); },
    setMode(m) {
      mode = m;
      panX = 0; panY = 0; camZoom = 1; mapZoom = 1;
      mapSize = Math.min(W, H) * 0.80;
      mapCX = W / 2; mapCY = H * 0.5;
      selected = null;
    },
    mode: () => mode,
    refresh: fit,
    select(id) { selected = id; },
    clearSelect() { selected = null; },
    fly(text, sx, sy, color) {
      floats.push({ text, x: sx, y: sy, color: color || '#ffe6ad', life: 0, max: 1300, size: 15 });
    },
    burst(sx, sy, color) {
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
        particles.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 0, max: 700 + Math.random() * 500, color: color || '#ffd76a', size: 2 + Math.random() * 2 });
      }
    },
    celebrate() {
      flash = 500;
      for (let i = 0; i < 40; i++) {
        particles.push({
          x: W / 2 + (Math.random() - 0.5) * W * 0.6,
          y: H * 0.3 + (Math.random() - 0.5) * 60,
          vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 5,
          life: 0, max: 1200 + Math.random() * 900,
          color: ['#c8102e', '#e8b74a', '#f2e7d2', '#151312'][i % 4], size: 2 + Math.random() * 2.6
        });
      }
    },
    tex: () => TEX,
    lastCrowd: () => LAST_CROWD,
    crowdPos: () => LAST_POS,
    hours: hour,
    night: isNight,
    isNight,
    frame: render,
    screenOfCity(x, y, h) { const p = pt(x, y, h); return { x: p[0], y: p[1] }; },
    stop() { cancelAnimationFrame(raf); }
  };
})();
