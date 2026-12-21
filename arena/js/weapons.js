/* Definiciones de armas + arte vectorial procedural (vista lateral, apuntando a la izquierda). */

export const COLORS = [
  { id: 'red',    name: 'ROJO',     hex: '#ff3b4e', hue: 0   },
  { id: 'yellow', name: 'AMARILLO', hex: '#ffd23b', hue: 50  },
  { id: 'green',  name: 'VERDE',    hex: '#37e07a', hue: 135 },
  { id: 'blue',   name: 'AZUL',     hex: '#3b8bff', hue: 215 },
  { id: 'purple', name: 'MORADO',   hex: '#a45cff', hue: 275 },
  { id: 'white',  name: 'BLANCO',   hex: '#f2f6ff', hue: -1  },
];
export const colorById = id => COLORS.find(c => c.id === id) || COLORS[3];

/*  dmg: daño base · head: multiplicador cabeza · rate: seg entre disparos · spread: dispersión (fracción de alto de video)
    tol: tolerancia extra del hitbox (fracción del lado menor) · splash: radio de explosión (fracción del alto de la persona)
    mana: costo de mana (armas mágicas) · mag: cargador (armas de fuego) · zoom: aumento de mira */
export const WEAPONS = [
  { id: 'pistol', name: 'VX-9 PISTOLA',    kind: 'gun',   dmg: 18, head: 2,   rate: 0.26, mag: 12, reload: 1.25, spread: 0.010, auto: false, tol: 0.04, recoil: 0.55, color: '#7df3ff', sfx: 'pistol', adsZoom: 1.3 },
  { id: 'rifle',  name: 'FULGOR R-40',     kind: 'gun',   dmg: 9,  head: 1.8, rate: 0.095, mag: 30, reload: 1.9,  spread: 0.020, auto: true,  tol: 0.04, recoil: 0.35, color: '#7df3ff', sfx: 'rifle', heat: 0.05, adsZoom: 1.5 },
  { id: 'sniper', name: 'VIPERA S-7',      kind: 'gun',   dmg: 75, head: 2,   rate: 1.25, mag: 5,  reload: 3.6,  spread: 0.0,   auto: false, tol: 0.0,  recoil: 1.5,  color: '#ff6a6a', sfx: 'sniper', zoom: 2.5, zoomLevels: [2.5, 4, 8], bolt: true },
  { id: 'staff',  name: 'BÁCULO ARCANO',   kind: 'magic', dmg: 40, head: 1,   rate: 0.7,  mana: 28, spread: 0.0, auto: false, tol: 0.10, splash: 0.30, recoil: 0.7, color: '#ff8a2e', sfx: 'fire', fx: 'fire', adsZoom: 1.25 },
  { id: 'mace',   name: 'MAZA DEL TRUENO', kind: 'magic', dmg: 58, head: 1,   rate: 0.95, mana: 45, spread: 0.0, auto: false, tol: 0.30, close: true, recoil: 1.0, color: '#6fb8ff', sfx: 'thunder', fx: 'lightning', adsZoom: 1.15 },
  { id: 'wand',   name: 'VARITA GLACIAL',  kind: 'magic', dmg: 11, head: 1,   rate: 0.22, mana: 9,  spread: 0.012, auto: true, tol: 0.06, freeze: 1100, recoil: 0.25, color: '#a8f0ff', sfx: 'ice', fx: 'ice', adsZoom: 1.3 },
];
export const weaponById = id => WEAPONS.find(w => w.id === id);

/* ---------------- Dibujo ---------------- */
const ART_W = 640, ART_H = 380, K = 2;
const cache = {};

const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
function poly(c, pts, fill, stroke, lw = 1.5) {
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function rr(c, x, y, w, h, r, fill, stroke, lw = 1.5) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
const METAL = (c, y0, y1) => lg(c, 0, y0, 0, y1, [[0, '#8794a6'], [.12, '#d6dfec'], [.35, '#6a7688'], [.7, '#2a313c'], [1, '#12161d']]);
const DARK  = (c, y0, y1) => lg(c, 0, y0, 0, y1, [[0, '#4a5463'], [.25, '#313945'], [1, '#10141a']]);
function glow(c, x, y, r, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
}
function line(c, x0, y0, x1, y1, w, style) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = w; c.strokeStyle = style; c.lineCap = 'round'; c.stroke(); }

/* Guante táctico + antebrazo que sale por la esquina inferior derecha */
function glove(c, x, y, rot = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  // antebrazo
  poly(c, [[10, 18], [-14, 40], [140, 220], [210, 160]], lg(c, 0, 0, 120, 120, [[0, '#2b323d'], [1, '#0b0e13']]));
  poly(c, [[22, 34], [60, 80], [118, 62]], 'rgba(0,229,255,.10)'); // luz del brazo
  // puño
  rr(c, -34, -24, 76, 50, 20, lg(c, 0, -24, 0, 26, [[0, '#4a5360'], [.45, '#222830'], [1, '#0a0d12']]), 'rgba(255,255,255,.10)');
  for (let i = 0; i < 4; i++) { line(c, -22 + i * 17, -22, -22 + i * 17, 4, 2, 'rgba(0,0,0,.55)'); }
  rr(c, -30, -26, 68, 9, 5, 'rgba(255,255,255,.13)');       // brillo de nudillos
  rr(c, -4, 10, 44, 11, 5, '#0d1015');                     // pulgar
  rr(c, 18, 18, 56, 16, 7, lg(c, 0, 18, 0, 34, [[0, '#2a313c'], [1, '#0a0d12']]), 'rgba(0,229,255,.35)'); // muñequera
  c.restore();
}

const ART = {
  pistol(c, L) {
    const B = L === 'base', M = L === 'mag', R = L === 'rack', F = L === 'front';
    if (B) {
      poly(c, [[336, 140], [398, 140], [436, 300], [352, 300]], lg(c, 336, 0, 436, 0, [[0, '#2d343e'], [1, '#0f1217']]), '#06080b');
      for (let i = 0; i < 9; i++) line(c, 346 + i * 3, 150 + i * 16, 420 + i * 2, 144 + i * 16, 1.4, 'rgba(0,0,0,.45)');
      poly(c, [[347, 205], [409, 205], [432, 300], [356, 300]], '#020304');                 // pozo del cargador
      rr(c, 112, 136, 280, 28, 6, DARK(c, 136, 164), '#05070a');
      c.beginPath(); c.arc(258, 176, 30, 0.1, Math.PI - .1); c.lineWidth = 9; c.strokeStyle = '#0d1116'; c.stroke();
      poly(c, [[286, 150], [298, 150], [300, 188], [288, 190]], '#080a0d');
      rr(c, 60, 106, 240, 18, 4, METAL(c, 106, 124), '#06080b');                            // cañón (se ve al correr la corredera)
      rr(c, 36, 102, 40, 22, 4, '#161a21', '#06080b'); c.fillStyle = '#000'; c.beginPath(); c.arc(40, 113, 6, 0, 7); c.fill();
    }
    if (M) {
      poly(c, [[347, 205], [409, 205], [432, 300], [356, 300]], lg(c, 347, 0, 432, 0, [[0, '#3a424e'], [1, '#151a21']]), '#05070a');
      for (let i = 0; i < 5; i++) line(c, 352 + i * 4, 215 + i * 16, 414 + i * 4, 212 + i * 16, 1.2, 'rgba(255,255,255,.10)');
      rr(c, 350, 294, 90, 14, 4, DARK(c, 294, 308), '#05070a');
    }
    if (R) {
      rr(c, 58, 84, 340, 56, 12, METAL(c, 84, 140), '#06080b');
      poly(c, [[80, 74], [98, 74], [102, 88], [78, 88]], '#bfc9d8', '#06080b');
      glow(c, 90, 78, 10, '#7dff9a', .8);
      rr(c, 352, 74, 36, 16, 3, '#aeb9c9', '#06080b'); rr(c, 360, 78, 6, 8, 1, '#06080b'); rr(c, 374, 78, 6, 8, 1, '#06080b');
      for (let i = 0; i < 6; i++) rr(c, 318 + i * 9, 92, 4, 42, 2, 'rgba(0,0,0,.55)');
      rr(c, 190, 96, 86, 26, 5, '#07090c', 'rgba(255,255,255,.12)'); rr(c, 196, 102, 40, 14, 3, '#b08a3a');
      rr(c, 104, 128, 200, 5, 2, '#00e5ff'); glow(c, 200, 130, 90, 'rgba(0,229,255,.55)', .5);
      c.fillStyle = 'rgba(255,255,255,.30)'; c.font = '800 20px sans-serif'; c.fillText('VX-9', 130, 118);
      rr(c, 70, 90, 250, 3, 1.5, 'rgba(255,255,255,.35)');
    }
    if (F) glove(c, 392, 214, -.1, 1.05);
    return { mx: 36, my: 113, sx: 366, sy: 80 };
  },

  rifle(c, L) {
    const B = L === 'base', M = L === 'mag', R = L === 'rack', F = L === 'front';
    if (B) {
      poly(c, [[478, 98], [610, 86], [616, 176], [480, 164]], lg(c, 0, 90, 0, 170, [[0, '#3b434f'], [1, '#12161c']]), '#06080b');
      rr(c, 596, 84, 22, 98, 5, '#0b0d11');
      poly(c, [[462, 160], [500, 160], [522, 252], [482, 258]], lg(c, 0, 160, 0, 258, [[0, '#2b323c'], [1, '#0b0e12']]), '#05070a');
      rr(c, 40, 120, 190, 14, 3, METAL(c, 120, 134), '#06080b');
      rr(c, 18, 108, 52, 38, 5, lg(c, 0, 108, 0, 146, [[0, '#6a7688'], [.5, '#262d38'], [1, '#0e1116']]), '#05070a');
      for (let i = 0; i < 4; i++) rr(c, 26 + i * 10, 112, 4, 30, 2, '#000');
      rr(c, 150, 98, 190, 54, 8, lg(c, 0, 98, 0, 152, [[0, '#556071'], [.3, '#38404c'], [1, '#12161c']]), '#05070a');
      for (let i = 0; i < 6; i++) rr(c, 168 + i * 26, 112, 16, 26, 8, '#06080b', 'rgba(0,229,255,.25)', 1);
      rr(c, 150, 88, 320, 12, 2, '#1a1f27', '#05070a');
      for (let i = 0; i < 30; i++) rr(c, 154 + i * 10.5, 88, 5, 12, 1, '#0a0c10');
      rr(c, 330, 96, 156, 66, 10, METAL(c, 96, 162), '#06080b');
      rr(c, 372, 112, 54, 20, 4, '#07090c', 'rgba(255,255,255,.12)'); rr(c, 378, 118, 24, 9, 2, '#b08a3a');
      rr(c, 338, 100, 140, 4, 2, 'rgba(255,255,255,.35)');
      rr(c, 342, 150, 120, 4, 2, '#00e5ff'); glow(c, 400, 152, 80, 'rgba(0,229,255,.5)', .5);
      rr(c, 370, 154, 60, 12, 3, '#020304');                                              // ranura del cargador
      rr(c, 250, 78, 40, 14, 3, '#0d1116'); rr(c, 380, 78, 40, 14, 3, '#0d1116');
      rr(c, 232, 40, 200, 42, 16, lg(c, 0, 40, 0, 82, [[0, '#6d7a8e'], [.3, '#3b4350'], [1, '#0b0d11']]), '#05070a');
      rr(c, 214, 34, 36, 54, 10, '#161a21', '#05070a');
      c.fillStyle = lg(c, 214, 40, 250, 80, [[0, '#00e5ff'], [1, '#2b1a8a']]); c.beginPath(); c.ellipse(222, 61, 7, 22, 0, 0, 7); c.fill();
      glow(c, 222, 61, 36, 'rgba(0,229,255,.8)', .8);
      rr(c, 420, 36, 18, 50, 6, '#161a21', '#05070a');
    }
    if (M) {
      poly(c, [[372, 160], [428, 160], [452, 272], [398, 276]], lg(c, 0, 160, 0, 276, [[0, '#3a424d'], [1, '#0e1116']]), '#05070a');
      for (let i = 0; i < 5; i++) line(c, 384 + i * 4, 176 + i * 20, 438 + i * 4, 176 + i * 20, 1.2, 'rgba(255,255,255,.10)');
      rr(c, 380, 262, 80, 12, 4, '#07090c');
    }
    if (R) { rr(c, 440, 86, 36, 10, 3, '#2a313c', '#05070a'); rr(c, 470, 80, 14, 20, 4, '#cfd8e6', '#05070a'); }
    if (F) { glove(c, 232, 172, 0.12, 1.05); glove(c, 492, 222, -.1, 1.05); }
    return { mx: 18, my: 127, sx: 322, sy: 56 };
  },

  sniper(c, L) {
    const B = L === 'base', M = L === 'mag', R = L === 'rack', F = L === 'front';
    if (B) {
      poly(c, [[470, 104], [614, 118], [622, 214], [528, 208], [496, 160], [470, 156]], lg(c, 0, 100, 0, 214, [[0, '#46503c'], [1, '#161a12']]), '#06080b');
      c.fillStyle = '#05070a'; c.beginPath(); c.ellipse(512, 168, 22, 30, .2, 0, 7); c.fill();
      rr(c, 600, 112, 24, 100, 6, '#0b0d11');
      rr(c, 60, 124, 280, 12, 3, METAL(c, 124, 136), '#06080b');
      rr(c, 8, 110, 140, 40, 10, lg(c, 0, 110, 0, 150, [[0, '#59647a'], [.4, '#2a313d'], [1, '#0b0d11']]), '#05070a');
      for (let i = 0; i < 9; i++) line(c, 22 + i * 14, 113, 22 + i * 14, 147, 1.3, 'rgba(0,0,0,.55)');
      rr(c, 8, 120, 6, 20, 3, '#000');
      line(c, 160, 138, 112, 206, 6, '#1a1f27'); line(c, 176, 138, 128, 206, 6, '#1a1f27');
      rr(c, 290, 100, 190, 58, 8, METAL(c, 100, 158), '#06080b');
      rr(c, 300, 106, 160, 4, 2, 'rgba(255,255,255,.35)');
      rr(c, 304, 146, 150, 4, 2, '#ff3b3b'); glow(c, 380, 148, 80, 'rgba(255,60,60,.5)', .45);
      rr(c, 378, 148, 50, 10, 3, '#020304');
      rr(c, 214, 76, 30, 22, 4, '#0d1116'); rr(c, 392, 76, 30, 22, 4, '#0d1116');
      rr(c, 150, 36, 320, 46, 20, lg(c, 0, 36, 0, 82, [[0, '#7c8aa0'], [.3, '#3d4655'], [1, '#0a0c10']]), '#05070a');
      poly(c, [[150, 28], [118, 20], [118, 98], [150, 90]], lg(c, 0, 20, 0, 98, [[0, '#566176'], [1, '#0b0d11']]), '#05070a');
      c.fillStyle = lg(c, 118, 30, 140, 90, [[0, '#ff6a6a'], [1, '#2b0a14']]); c.beginPath(); c.ellipse(124, 59, 9, 34, 0, 0, 7); c.fill();
      glow(c, 124, 59, 44, 'rgba(255,90,90,.7)', .7);
      rr(c, 296, 28, 26, 14, 4, '#161a21', '#05070a'); rr(c, 330, 40, 18, 44, 4, '#161a21');
      rr(c, 470, 40, 22, 38, 8, '#0f1217', '#05070a');
    }
    if (M) { rr(c, 380, 150, 46, 60, 6, DARK(c, 150, 210), '#05070a'); rr(c, 386, 156, 34, 4, 2, 'rgba(255,255,255,.14)'); }
    if (R) { line(c, 426, 116, 452, 160, 6, '#cfd8e6'); c.fillStyle = '#e9eef7'; c.beginPath(); c.arc(455, 166, 10, 0, 7); c.fill(); }
    if (F) { glove(c, 232, 178, .12, 1.05); glove(c, 500, 232, -.1, 1.05); }
    return { mx: 8, my: 130, sx: 300, sy: 56 };
  },

  staff(c) {
    const x0 = 560, y0 = 330, x1 = 150, y1 = 80;      // base y punta
    // asta de madera
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 22; c.strokeStyle = '#0c0805'; c.stroke();
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 17; c.strokeStyle = lg(c, 150, 80, 560, 330, [[0, '#a97a45'], [.5, '#5b3a21'], [1, '#2a1a0e']]); c.stroke();
    c.beginPath(); c.moveTo(x0 - 2, y0 - 4); c.lineTo(x1 - 2, y1 - 4); c.lineWidth = 3; c.strokeStyle = 'rgba(255,220,170,.35)'; c.stroke();
    // anillos metálicos
    for (const t of [.14, .30, .72]) {
      const x = x1 + (x0 - x1) * t, y = y1 + (y0 - y1) * t;
      c.save(); c.translate(x, y); c.rotate(Math.atan2(y0 - y1, x0 - x1) + Math.PI / 2);
      rr(c, -15, -5, 30, 10, 4, lg(c, 0, -5, 0, 5, [[0, '#f1d58a'], [.5, '#a6791e'], [1, '#4a3208']]), '#1a1204'); c.restore();
    }
    // runas
    for (let i = 0; i < 5; i++) {
      const t = .38 + i * .06, x = x1 + (x0 - x1) * t, y = y1 + (y0 - y1) * t;
      c.save(); c.translate(x, y); c.rotate(Math.atan2(y0 - y1, x0 - x1));
      c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.shadowColor = '#ff8a2e'; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(-3, -4); c.lineTo(3, 0); c.lineTo(-3, 4); c.stroke(); c.restore();
    }
    // garras
    for (let i = 0; i < 4; i++) {
      const a = -2.4 + i * 0.5;
      c.beginPath(); c.moveTo(x1 + 12, y1 + 8); c.quadraticCurveTo(x1 + Math.cos(a) * 60, y1 + Math.sin(a) * 60 + 10, x1 + Math.cos(a) * 42 - 8, y1 + Math.sin(a) * 52 - 18);
      c.lineWidth = 7; c.strokeStyle = lg(c, 0, 0, 100, 100, [[0, '#f1d58a'], [1, '#6b4a10']]); c.stroke();
    }
    // orbe
    const og = c.createRadialGradient(x1 - 18, y1 - 20, 4, x1 - 8, y1 - 10, 44);
    og.addColorStop(0, '#fff6d0'); og.addColorStop(.35, '#ffb347'); og.addColorStop(.75, '#e2531a'); og.addColorStop(1, '#5a1604');
    c.fillStyle = og; c.beginPath(); c.arc(x1 - 10, y1 - 12, 38, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x1 - 10, y1 - 12, 38, 3.4, 4.7); c.stroke();
    glove(c, 440, 262, .05, 1.0);
    return { mx: x1 - 10, my: y1 - 12, orb: true };
  },

  mace(c) {
    const x0 = 560, y0 = 320, x1 = 190, y1 = 128;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 24; c.strokeStyle = '#06080b'; c.stroke();
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 18; c.strokeStyle = lg(c, 190, 128, 560, 320, [[0, '#59647a'], [.5, '#2a313d'], [1, '#12161c']]); c.stroke();
    for (let i = 0; i < 9; i++) {      // envoltura de cuero
      const t = .52 + i * .04, x = x1 + (x0 - x1) * t, y = y1 + (y0 - y1) * t;
      line(c, x - 7, y - 3, x + 7, y + 4, 3, 'rgba(255,255,255,.15)');
    }
    // cabeza con púas
    const hx = 138, hy = 96;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const ax = hx + Math.cos(a) * 44, ay = hy + Math.sin(a) * 44, bx = hx + Math.cos(a) * 78, by = hy + Math.sin(a) * 78;
      const nx = -Math.sin(a) * 9, ny = Math.cos(a) * 9;
      poly(c, [[ax + nx, ay + ny], [bx, by], [ax - nx, ay - ny]], lg(c, ax, ay, bx, by, [[0, '#8794a6'], [1, '#d9e4f5']]), '#06080b');
    }
    const g = c.createRadialGradient(hx - 16, hy - 18, 6, hx, hy, 54);
    g.addColorStop(0, '#d6e1f2'); g.addColorStop(.4, '#6a7688'); g.addColorStop(1, '#10141b');
    c.fillStyle = g; c.beginPath(); c.arc(hx, hy, 50, 0, 7); c.fill(); c.strokeStyle = '#06080b'; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 6; i++) {         // cristales eléctricos
      const a = i / 6 * Math.PI * 2 + .3;
      const cx = hx + Math.cos(a) * 30, cy = hy + Math.sin(a) * 30;
      poly(c, [[cx, cy - 11], [cx + 7, cy], [cx, cy + 11], [cx - 7, cy]], lg(c, cx, cy - 11, cx, cy + 11, [[0, '#e8fbff'], [1, '#2a7bff']]));
      glow(c, cx, cy, 20, 'rgba(90,170,255,.8)', .8);
    }
    c.fillStyle = '#0d1116'; c.beginPath(); c.arc(hx, hy, 14, 0, 7); c.fill();
    glow(c, hx, hy, 28, '#7fc4ff', .9);
    // collar
    rr(c, 168, 112, 34, 22, 6, lg(c, 0, 112, 0, 134, [[0, '#f1d58a'], [1, '#6b4a10']]), '#1a1204');
    glove(c, 452, 262, .06, 1.0);
    return { mx: hx, my: hy, orb: true };
  },

  wand(c) {
    const x0 = 580, y0 = 320, x1 = 120, y1 = 70;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 15; c.strokeStyle = '#0a1a24'; c.stroke();
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 11; c.strokeStyle = lg(c, 120, 70, 580, 320, [[0, '#f4fdff'], [.5, '#9fdcf0'], [1, '#3a6f87']]); c.stroke();
    // espiral
    c.save(); c.setLineDash([6, 10]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 15; c.strokeStyle = 'rgba(0,120,170,.55)'; c.stroke(); c.restore();
    for (let i = 0; i < 6; i++) {
      const t = .1 + i * .12, x = x1 + (x0 - x1) * t, y = y1 + (y0 - y1) * t;
      glow(c, x, y, 14, 'rgba(170,240,255,.6)', .7);
    }
    // cristal de hielo
    const tx = x1 - 14, ty = y1 - 8;
    poly(c, [[tx - 46, ty - 26], [tx + 6, ty - 12], [tx + 14, ty + 12], [tx - 30, ty + 18]], lg(c, tx - 46, ty - 26, tx + 14, ty + 18, [[0, '#ffffff'], [.4, '#9fe8ff'], [1, '#2a8fd0']]), '#e8fbff', 2);
    poly(c, [[tx - 46, ty - 26], [tx - 8, ty - 2], [tx - 30, ty + 18]], 'rgba(255,255,255,.35)');
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      line(c, tx - 10 + Math.cos(a) * 18, ty + Math.sin(a) * 18, tx - 10 + Math.cos(a) * 34, ty + Math.sin(a) * 34, 3, 'rgba(210,250,255,.9)');
    }
    glow(c, tx - 12, ty - 2, 46, '#7fe7ff', .9);
    glove(c, 456, 262, .05, 1.0);
    return { mx: tx - 24, my: ty - 8, orb: true };
  },
};

/* Cajas [x,y,ancho,alto] de cada capa animable, en coordenadas del arte */
const LAYER_BOX = {
  pistol: { mag: [340, 195, 110, 125], rack: [30, 66, 390, 84], front: [330, 170, 310, 210] },
  rifle:  { mag: [360, 150, 110, 135], rack: [430, 74, 64, 34], front: [190, 130, 450, 250] },
  sniper: { mag: [370, 142, 66, 76],   rack: [410, 100, 60, 80], front: [190, 140, 450, 240] },
};
export const RACK = { pistol: { dx: 46, dy: 0 }, rifle: { dx: 30, dy: 0 }, sniper: { dx: 30, dy: 0 } };

function renderLayer(id, L, box) {
  const [bx, by, bw, bh] = box || [0, 0, ART_W, ART_H];
  const cv = document.createElement('canvas'); cv.width = Math.ceil(bw * K); cv.height = Math.ceil(bh * K);
  const c = cv.getContext('2d'); c.scale(K, K); c.translate(-bx, -by);
  const meta = ART[id](c, L);
  return { cv, bx, by, bw, bh, meta };
}

/* Viewmodel en primera persona generado con IA (Higgsfield · Grok Image).
   Cada arma tiene poses: hip (cadera), ads (apuntando) y rel (recargando).
   Coordenadas en un cuadro de 1280x720. box = [x, y, ancho, alto] del recorte dentro del cuadro.
   m = boca del cañón / orbe, s = punto de mira. */
export const FP_FRAME = { w: 1280, h: 720 };
export const FP_META = {
  pistol: { hip: { box: [636, 235, 644, 485], m: [717, 258], s: [917, 292] }, ads: { box: [331, 291, 684, 429], m: [637, 310], s: [637, 305] }, rel: { box: [0, 80, 1198, 640], m: [620, 108], s: [880, 280] } },
  rifle:  { hip: { box: [332, 193, 948, 527], m: [545, 305], s: [815, 250] }, ads: { box: [273, 213, 730, 507], m: [640, 300], s: [637, 272] }, rel: { box: [212, 150, 1068, 570], m: [520, 222], s: [800, 260] } },
  sniper: { hip: { box: [373, 176, 907, 544], m: [500, 283], s: [760, 240] }, rel: { box: [413, 127, 867, 593], m: [503, 143], s: [760, 120] } },
  staff:  { hip: { box: [545, 1, 735, 719], m: [642, 158] } },
  mace:   { hip: { box: [351, 41, 929, 679], m: [553, 250] } },
  wand:   { hip: { box: [403, 124, 877, 596], m: [483, 147] } },
};
const fpCache = {}, readyCbs = [];
let started = false;
function loadImg(src) { return new Promise((ok, ko) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = ko; i.src = src; }); }
export function onArtReady(cb) { readyCbs.push(cb); }
export function preloadArt() {
  if (started) return; started = true;
  for (const [id, poses] of Object.entries(FP_META)) {
    const keys = Object.keys(poses); if (!keys.length) continue;
    Promise.all(keys.map(k => loadImg(`assets/weapons/${id}_${k}.webp`))).then(imgs => {
      const out = {}; keys.forEach((k, i) => { out[k] = { ...poses[k], img: imgs[i] }; });
      fpCache[id] = out; readyCbs.forEach(cb => cb(id));
    }).catch(() => {});
  }
}
/* Poses listas del arma (o null mientras carga: se usa el arte vectorial) */
export function getFP(id) { return fpCache[id] || null; }

/* Devuelve el arte: base + capas (cargador, corredera, guante) para animar la recarga */
export function getArt(id) {
  if (cache[id]) return cache[id];
  const base = renderLayer(id, 'base', null), m = base.meta, boxes = LAYER_BOX[id];
  let layers = null;
  if (boxes) { layers = {}; for (const k of ['mag', 'rack', 'front']) layers[k] = renderLayer(id, k, boxes[k]); }
  return (cache[id] = { cv: base.cv, mx: m.mx, my: m.my, sx: m.sx ?? m.mx, sy: m.sy ?? m.my, w: ART_W, h: ART_H, orb: !!m.orb, layers });
}

/* Ícono pequeño para la rueda de armas (arma completa en reposo) */
export function weaponIcon(id, size = 92) {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * .66);
  const c = cv.getContext('2d'), fp = getFP(id); c.imageSmoothingQuality = 'high';
  if (fp) {
    const p = fp.hip, [, , bw, bh] = p.box, sc = Math.min(cv.width / bw, cv.height / bh) * 1.25;
    c.translate((cv.width - bw * sc) / 2, (cv.height - bh * sc) / 2); c.scale(sc, sc); c.drawImage(p.img, 0, 0, bw, bh);
    return cv;
  }
  const a = getArt(id), sc = Math.min(cv.width / a.w, cv.height / a.h) * 1.15;
  c.translate((cv.width - a.w * sc) / 2, (cv.height - a.h * sc) / 2); c.scale(sc, sc);
  c.drawImage(a.cv, 0, 0, a.w, a.h);
  if (a.layers) for (const k of ['mag', 'rack', 'front']) { const l = a.layers[k]; if (l) c.drawImage(l.cv, l.bx, l.by, l.bw, l.bh); }
  return cv;
}
