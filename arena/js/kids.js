/* MODO KIDS · CAZA GLOBOS
   Galería de tiro para niños en realidad aumentada: los globos suben flotando por el cuarto y se revientan con un lanzaburbujas.
   Sin daño, sin vidas, sin cronómetro. Rondas cortas, estrellas al final y una piñata de premio en cada ronda.
   Es un juego aparte y liviano: no usa la IA, ni la red, ni el motor de armas. */
import { orient, wrap, startOrient, sensorLive, lookBy, askOrientPermission } from './orient.js';
import { sfx, buzz } from './audio.js';

const TAU = Math.PI * 2, D = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const FONT = '"Arial Rounded MT Bold", ui-rounded, "Baloo 2", "Trebuchet MS", system-ui, sans-serif';
/* color, brillo, sombra */
const COLS = [['#ff4d6d', '#ffb3c1', '#c9184a'], ['#ffb703', '#ffe08a', '#e08900'], ['#3a86ff', '#a9d0ff', '#1b5fd1'], ['#2ec4b6', '#b5f5ec', '#178f84'], ['#9b5de5', '#dcc6ff', '#6a32b8'], ['#ff7b00', '#ffc48a', '#cc5a00'], ['#06d6a0', '#b4f7e2', '#04996f']];
const CONF = ['#ff4d6d', '#ffb703', '#3a86ff', '#2ec4b6', '#9b5de5', '#ff7b00', '#ffffff', '#06d6a0'];
export const LEVELS = {
  easy: { name: 'FÁCIL',  rounds: 4, per: 8,  speed: .6, size: 1.35, two: 99, assist: 1.5 },
  fast: { name: 'RÁPIDO', rounds: 5, per: 10, speed: 1,  size: 1,    two: 2,  assist: 1.2 },
};
const TYPES = {
  balloon: { pts: 1,  r: 5.4, v: 9,  hp: 1 },
  mini:    { pts: 2,  r: 3.6, v: 12, hp: 1 },
  star:    { pts: 5,  r: 4.6, v: 20, hp: 1 },
  pinata:  { pts: 10, r: 7.4, v: 6,  hp: 3 },
};

/* Arsenal. muz = boca del arma dentro de la imagen de cadera (fracción). am = boca en la imagen apuntando. ax = punto de esa imagen que va al centro de la pantalla. */
export const KW = [
  { id: 'blaster', name: 'LANZABURBUJAS',  col: '#7fd8ff', rate: .23, rec: .7,  proj: 'bubble', sfx: 'kshot',    muz: [.1, .2],  am: [.5, .06], ax: .5 },
  { id: 'wand',    name: 'VARITA ESTELAR', col: '#ffd23b', rate: .3,  rec: .5,  proj: 'star',   sfx: 'kwand',    muz: [.25, .07],   am: [.5, .16],  ax: .5 },
  { id: 'hearts',  name: 'LANZACORAZONES', col: '#ff5d8f', rate: .11, rec: .32, proj: 'heart',  sfx: 'kheart',   muz: [.06, .13], am: [.5, .06], ax: .5, auto: true },
  { id: 'rainbow', name: 'CAÑÓN ARCOÍRIS', col: '#c77dff', rate: .8,  rec: 1.5, proj: 'beam',   sfx: 'krainbow', muz: [.1, .2], am: [.5, .06], ax: .5, splash: true },
];
const RAIN = ['#ff4d6d', '#ff9f1c', '#ffd23b', '#3ddc97', '#3a86ff', '#9b5de5'];
const art = {}; let artAsked = false;
const ready = i => i && i.complete && i.naturalWidth > 0;
function loadArt() {
  if (artAsked) return; artAsked = true;
  const mk = n => { const i = new Image(); i.decoding = 'async'; i.src = `assets/kids/${n}.webp`; return i; };
  for (const w of KW) art[w.id] = { hip: mk(w.id + '_hip'), ads: mk(w.id + '_ads') };
}

export class KidsGame {
  constructor(root, cb = {}) {
    this.root = root; this.cb = cb; this.cv = root.querySelector('canvas'); this.ctx = this.cv.getContext('2d'); this.video = root.querySelector('video');
    this.card = root.querySelector('.kids-card'); this.pill = root.querySelector('.kids-pill'); this.bar = root.querySelector('.kids-bar'); this.aimBtn = root.querySelector('.kids-aim');
    this.wi = clamp(+(localStorage.getItem('aa_kids_w') || 0), 0, KW.length - 1) || 0;
    this.bar.innerHTML = KW.map((w, i) => `<button data-i="${i}" style="--c:${w.col}" aria-label="${w.name}"><img src="assets/kids/${w.id}_hip.webp" alt=""></button>`).join('');
    this.bar.querySelectorAll('button').forEach(b => b.addEventListener('click', () => this.pickWeapon(+b.dataset.i)));
    this.aimBtn.addEventListener('click', () => { this.adsT = this.adsT ? 0 : 1; this.aimBtn.classList.toggle('on', !!this.adsT); sfx('scope'); });
    this.running = false; this.parts = []; this.targets = [];
    addEventListener('resize', () => this.running && this.resize());
    const cv = this.cv;
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const live = sensorLive(); this.pd = { x: e.clientX, y: e.clientY, moved: false, live }; if (live) { this.holding = true; this.fire(); } });
    cv.addEventListener('pointermove', e => {
      const p = this.pd; if (!p || p.live) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; if (!p.moved && Math.hypot(dx, dy) < 9) return;
      p.moved = true; p.x = e.clientX; p.y = e.clientY; const k = 62 / Math.max(this.W, this.H); lookBy(-dx * k, dy * k);
    });
    const up = () => { const p = this.pd; this.pd = null; this.holding = false; if (p && !p.live && !p.moved) this.fire(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { this.pd = null; this.holding = false; });
    addEventListener('keydown', e => { if (!this.running) return; if (e.code === 'Space' || e.key === 'Enter') this.fire(); else if (e.key >= '1' && e.key <= '4') this.pickWeapon(+e.key - 1); else if (e.key === 'z') this.aimBtn.click(); });
    this.pill.addEventListener('click', () => { askOrientPermission(); });
  }
  resize() {
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.W = innerWidth; this.H = innerHeight;
    this.cv.width = this.W * this.dpr; this.cv.height = this.H * this.dpr; this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
  /* Abre la pantalla con la tarjeta para elegir nivel */
  open() {
    loadArt();
    this.root.classList.add('active'); this.resize(); startOrient();
    this.running = true; this.phase = 'intro'; this.targets = []; this.parts = []; this.score = 0; this.t = 0; this.kick = 0; this.rcp = 0; this.rcv = 0; this.adsT = 0; this.ads = 0; this.swap = 0; this.sway = { x: 0, y: 0 }; this.lastO = null; this.flash = 0; this.shake = 0; this.holding = false; this.zoom = 1; this.lockK = 0;
    this.aimBtn.classList.remove('on'); this.paintBar(); this.bannerT = 0; this.t0 = performance.now(); this.baseYaw = orient.yaw;
    this.showCard('intro');
    this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(t => this.frame(t));
  }
  get w() { return KW[this.wi]; }
  paintBar() { [...this.bar.children].forEach((b, i) => b.classList.toggle('sel', i === this.wi)); }
  pickWeapon(i) {
    if (i === this.wi || !KW[i]) return; this.wi = i; this.swap = 1; this.paintBar(); sfx('swap'); try { localStorage.setItem('aa_kids_w', i); } catch (e) {}
    if (this.phase === 'play' || this.phase === 'roundend') this.text(this.W / 2, this.H * .78, KW[i].name, KW[i].col, 24);
  }
  close() { this.video.style.transform = ''; this.running = false; cancelAnimationFrame(this.raf); clearTimeout(this.tm); this.root.classList.remove('active'); this.card.classList.remove('show'); }
  showCard(kind) {
    const c = this.card, best = l => +(localStorage.getItem('aa_kids_best_' + l) || 0);
    if (kind === 'intro') {
      c.innerHTML = `<h2>CAZA GLOBOS</h2><p>Gira con el celular para buscar los globos.<br>Toca la pantalla para lanzar burbujas.</p>
        <div class="kids-btns"><button data-l="easy" class="kb kb-a">🐣 FÁCIL<small>${best('easy') ? 'RÉCORD ' + best('easy') : 'GLOBOS GRANDES Y LENTOS'}</small></button>
        <button data-l="fast" class="kb kb-b">🚀 RÁPIDO<small>${best('fast') ? 'RÉCORD ' + best('fast') : 'MÁS GLOBOS, MÁS VELOCES'}</small></button></div>`;
    } else {
      const max = this.L.rounds * 3, rec = this.record;
      c.innerHTML = `<h2>${this.stars >= max * .8 ? '¡INCREÍBLE!' : this.stars >= max * .5 ? '¡MUY BIEN!' : '¡BUEN TRABAJO!'}</h2>
        <div class="kids-score">${this.score}<small>PUNTOS</small></div><div class="kids-stars">${'⭐'.repeat(this.stars)}</div>
        <p>${rec ? '🏆 ¡NUEVO RÉCORD!' : 'RÉCORD: ' + best(this.level)} · ${this.popped} GLOBOS REVENTADOS</p>
        <div class="kids-btns"><button data-l="${this.level}" class="kb kb-a">OTRA VEZ</button><button data-l="menu" class="kb kb-c">CAMBIAR NIVEL</button></div>`;
    }
    c.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { sfx('kding'); if (b.dataset.l === 'menu') { this.phase = 'intro'; this.showCard('intro'); } else this.begin(b.dataset.l); }));
    c.classList.add('show');
  }
  begin(level) {
    this.level = level; this.L = LEVELS[level]; this.card.classList.remove('show');
    this.score = 0; this.stars = 0; this.popped = 0; this.streak = 0; this.round = 0; this.targets = []; this.parts = []; this.baseYaw = orient.yaw;
    this.nextRound();
  }
  nextRound() {
    this.round++; const L = this.L, n = L.per, q = [];
    for (let i = 0; i < n - 1; i++) q.push(this.round >= 2 && Math.random() < .22 + this.round * .04 ? 'mini' : 'balloon');
    q[Math.floor(rnd(2, n - 2))] = 'star'; q.push('pinata');
    this.queue = q; this.marks = new Array(n).fill(0); this.qi = 0; this.spawnT = 1.9; this.phase = 'play';
    this.banner('RONDA ' + this.round, this.round === 1 ? '¡A REVENTAR GLOBOS!' : this.round === L.rounds ? '¡ÚLTIMA RONDA!' : '¡MÁS RÁPIDO!', 1.8); sfx('go');
  }
  banner(a, b, secs = 2) { this.bn = { a, b, t: secs, max: secs }; }
  spawn() {
    const ty = this.queue[this.qi], T = TYPES[ty], L = this.L, look = wrap(orient.yaw - this.baseYaw), p0 = clamp(orient.pitch, -12, 22);
    const sp = L.speed * (1 + (this.round - 1) * .13), col = pick(COLS);
    const o = { ty, i: this.qi, hp: T.hp, r: T.r * L.size, col, t: 0, ph: rnd(0, TAU), hit: 0, face: Math.floor(rnd(0, 3)) };
    if (ty === 'star') { const dir = Math.random() < .5 ? 1 : -1; Object.assign(o, { b0: look - dir * 46, e0: p0 + rnd(4, 16), vb: dir * T.v * sp, ve: 0, span: 92 }); }
    else Object.assign(o, { b0: look + rnd(-26, 26), e0: p0 - 27, vb: 0, ve: T.v * sp * rnd(.9, 1.12), amp: rnd(3, 7), w: rnd(.7, 1.2), span: 60 });
    this.targets.push(o); this.qi++; sfx('kup');
  }
  pos(o) {
    if (o.ty === 'star') return { b: o.b0 + o.vb * o.t, e: o.e0 + Math.sin(o.t * 2.2 + o.ph) * 4 };
    return { b: o.b0 + Math.sin(o.t * o.w + o.ph) * o.amp, e: o.e0 + o.ve * o.t };
  }
  focal() {
    const v = this.video, vw = v.videoWidth || this.W, vh = v.videoHeight || this.H, s = Math.max(this.W / vw, this.H / vh);
    const half = Math.atan(Math.tan(32 * D) * vw / Math.max(vw, vh)); return (vw * s / 2) / Math.tan(half);
  }
  proj(b, e) {
    const rel = wrap(b - (orient.yaw - this.baseYaw)), er = e - orient.pitch, f = this.f * this.zoom, front = Math.abs(rel) < 80 && Math.abs(er) < 80;
    return { x: this.W / 2 + Math.tan(clamp(rel, -80, 80) * D) * f, y: this.H / 2 - Math.tan(clamp(er, -80, 80) * D) * f, rel, er, front };
  }
  scr(o) { const q = this.pos(o), p = this.proj(q.b, q.e); p.r = Math.tan(o.r * D) * this.f * this.zoom; p.vis = p.front && p.x > -p.r && p.x < this.W + p.r && p.y > -p.r * 1.3 && p.y < this.H + p.r * 1.3; return p; }
  /* Globo bajo la mira (con ayuda para apuntar) */
  aimed() {
    let best = null, bd = 1e9; const cx = this.W / 2, cy = this.H / 2;
    for (const o of this.targets) { if (o.dead) continue; const p = this.scr(o); if (!p.front) continue; const d = Math.hypot(p.x - cx, p.y - cy); if (d < p.r * this.L.assist + 12 && d < bd) { bd = d; best = { o, p }; } }
    return best;
  }
  fire() {
    if (!this.running || this.phase === 'intro' || this.phase === 'end') return;
    const w = this.w, now = performance.now(); if (now < (this.nextShot || 0) || this.swap > .4) return; this.nextShot = now + w.rate * 1000;
    this.kick = 1; this.rcv += w.rec * 26; this.flash = 1; sfx(w.sfx); buzz(w.splash ? 35 : 10);
    const m = this.muz || { x: this.W * .7, y: this.H * .8 }, play = this.phase === 'play', cx = this.W / 2, cy = this.H / 2;
    let hits = [];
    if (play && w.splash) {                                     // el arcoíris revienta todo lo que esté cerca de la mira
      const R = Math.min(this.W, this.H) * .2;
      for (const o of this.targets) { if (o.dead) continue; const p = this.scr(o); if (p.front && Math.hypot(p.x - cx, p.y - cy) < p.r + R) hits.push({ o, p }); }
    } else if (play) { const h = this.aimed(); if (h) hits = [h]; }
    const tx = hits.length ? hits[0].p.x : cx, ty = hits.length ? hits[0].p.y : cy;
    if (w.proj === 'beam') { this.parts.push({ k: 'beam', x0: m.x, y0: m.y, x1: cx, y1: cy, life: .26, max: .26 }); this.parts.push({ k: 'ring', x: cx, y: cy, r: 20, vr: 900, life: .3, max: .3, col: '#ffffff' }); this.shake = .25; for (let i = 0; i < 14; i++) this.shape(cx, cy, 'star', pick(RAIN), 380); }
    else { const sp = w.auto ? 16 : 0; this.parts.push({ k: 'proj', sh: w.proj, x0: m.x, y0: m.y, x1: tx + rnd(-sp, sp), y1: ty + rnd(-sp, sp), p: 0, life: 1, r: rnd(10, 14), rot: rnd(0, TAU), col: w.col }); }
    for (let i = 0; i < (w.splash ? 10 : 4); i++) { if (w.proj === 'bubble') this.parts.push({ k: 'bub', x: m.x + rnd(-8, 8), y: m.y + rnd(-8, 8), vx: rnd(-60, 20), vy: rnd(-120, -30), r: rnd(3, 7), life: rnd(.4, .8), max: .8 }); else this.shape(m.x, m.y, w.proj === 'heart' ? 'heart' : 'star', w.splash ? pick(RAIN) : w.col, 190, .6); }
    if (hits.length) { for (const h of hits) this.hit(h.o, h.p); if (hits.length > 1) this.text(cx, cy - 60, '¡' + hits.length + ' DE UN TIRO!', '#ffe08a', 28); }
    else if (play) { this.streak = 0; if (w.proj !== 'beam') this.tm2 = setTimeout(() => this.puff(tx, ty), 90); }
  }
  shape(x, y, sh, col, speed, life = 1) { const a = rnd(0, TAU), s = rnd(.25, 1) * speed; this.parts.push({ k: 'shape', sh, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, rot: rnd(0, TAU), vr: rnd(-8, 8), w: rnd(6, 12), life: rnd(.5, 1) * life, max: life, col }); }
  puff(x, y) { for (let i = 0; i < 6; i++) { const a = rnd(0, TAU); this.parts.push({ k: 'bub', x, y, vx: Math.cos(a) * rnd(40, 110), vy: Math.sin(a) * rnd(40, 110), r: rnd(2, 5), life: .35, max: .35 }); } }
  hit(o, p) {
    o.hp--; o.hit = 1;
    if (o.hp > 0) { sfx('kpin'); buzz(15); this.confetti(p.x, p.y, 10, p.r); this.text(p.x, p.y - p.r, '¡OTRA VEZ!', '#fff', 22); return; }
    const T = TYPES[o.ty]; o.dead = true; this.marks[o.i] = 1; this.popped++; this.streak++;
    let pts = T.pts; const big = o.ty === 'pinata', star = o.ty === 'star';
    if (this.streak > 0 && this.streak % 5 === 0) { pts += 2; this.text(this.W / 2, this.H * .3, '¡' + this.streak + ' SEGUIDOS!  +2', '#ffe08a', 30); sfx('kstar', .12); }
    this.score += pts; this.scoreK = 1;
    sfx(big ? 'kpinata' : star ? 'kstar' : 'kpop'); buzz(big ? [30, 30, 60] : 22);
    this.confetti(p.x, p.y, big ? 70 : star ? 40 : 24, p.r, big); if (big) this.shake = .35;
    { const w = this.w, sh = w.proj === 'heart' ? 'heart' : w.proj === 'bubble' ? null : 'star'; if (sh) for (let i = 0; i < 9; i++) this.shape(p.x, p.y, sh, w.splash ? pick(RAIN) : w.col, 330); }
    this.parts.push({ k: 'ring', x: p.x, y: p.y, r: p.r * .5, vr: p.r * 5, life: .32, max: .32, col: big || star ? '#ffe08a' : o.col[1] });
    if (!big && !star) for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), s = rnd(120, 300); this.parts.push({ k: 'shred', x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, rot: rnd(0, TAU), vr: rnd(-12, 12), w: p.r * rnd(.25, .5), life: rnd(.5, .9), max: .9, col: o.col[0] }); }
    this.text(p.x, p.y - p.r * .4, '+' + pts, big || star ? '#ffe08a' : '#ffffff', big ? 46 : star ? 38 : 30);
  }
  confetti(x, y, n, r, candy) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(90, 420) * (candy ? 1.25 : 1); this.parts.push({ k: candy && i % 3 === 0 ? 'candy' : 'conf', x: x + Math.cos(a) * r * .3, y: y + Math.sin(a) * r * .3, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 140, rot: rnd(0, TAU), vr: rnd(-14, 14), w: rnd(5, 10), life: rnd(.8, 1.6), max: 1.6, col: pick(CONF) }); }
  }
  text(x, y, s, col, size) { this.parts.push({ k: 'text', x, y, s, col, size, life: 1.1, max: 1.1 }); }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    try { this.update(dt); this.draw(); } catch (e) { console.error(e); }
    this.raf = requestAnimationFrame(t => this.frame(t));
  }
  update(dt) {
    this.f = this.focal(); this.kick = Math.max(0, this.kick - dt * 7); this.scoreK = Math.max(0, (this.scoreK || 0) - dt * 3);
    for (let i = 0, h = dt / 2; i < 2; i++) { this.rcv += (-300 * this.rcp - 24 * this.rcv) * h; this.rcp += this.rcv * h; }         // retroceso con rebote
    this.ads += (this.adsT - this.ads) * Math.min(1, dt * 10); this.adsE = this.ads * this.ads * (3 - 2 * this.ads); this.zoom = 1 + .55 * this.adsE;
    this.video.style.transform = this.zoom > 1.003 ? `scale(${this.zoom.toFixed(3)})` : '';
    this.swap = Math.max(0, this.swap - dt * 3.6); this.flash = Math.max(0, this.flash - dt * 11); this.shake = Math.max(0, this.shake - dt);
    // el arma se queda atrás cuando giras y luego alcanza: peso
    { const o = this.lastO || { y: orient.yaw, p: orient.pitch }, vy = dt > 0 ? wrap(orient.yaw - o.y) / dt : 0, vp = dt > 0 ? (orient.pitch - o.p) / dt : 0; this.lastO = { y: orient.yaw, p: orient.pitch };
      const tx = clamp(-vy * 1.1, -70, 70), ty = clamp(vp * 1.0, -50, 50), k = Math.min(1, dt * 8); this.sway.x += (tx - this.sway.x) * k; this.sway.y += (ty - this.sway.y) * k; }
    if (this.holding && this.w.auto) this.fire();
    const need = performance.now() - this.t0 > 2500 && !sensorLive() && this.phase !== 'intro' && this.phase !== 'end'; if (need !== this._pill) { this._pill = need; this.pill.classList.toggle('show', need); }
    if (this.bn) { this.bn.t -= dt; if (this.bn.t <= 0) this.bn = null; }
    if (this.phase === 'play') {
      const L = this.L, max = this.round >= L.two ? 2 : 1, alive = this.targets.filter(o => !o.dead).length;
      this.spawnT -= dt;
      if (this.qi < this.queue.length && alive < max && this.spawnT <= 0) { this.spawn(); this.spawnT = max > 1 ? rnd(.9, 1.6) : .7; }
      for (const o of this.targets) {
        if (o.dead) continue; o.t += dt; o.hit = Math.max(0, o.hit - dt * 4);
        const gone = o.ty === 'star' ? Math.abs(o.vb * o.t) > o.span : o.ve * o.t > o.span;
        if (gone) { o.dead = true; this.marks[o.i] = -1; this.streak = 0; sfx('kaway'); this.text(this.W / 2, this.H * .24, o.ty === 'pinata' ? '¡SE FUE LA PIÑATA!' : '¡SE ESCAPÓ!', '#ffffff', 24); }
        else if (o.ty === 'star' && Math.random() < dt * 30) { const p = this.scr(o); if (p.vis) this.parts.push({ k: 'spark', x: p.x + rnd(-p.r, p.r) * .5, y: p.y + rnd(-p.r, p.r) * .5, life: .5, max: .5, r: rnd(2, 5) }); }
      }
      this.targets = this.targets.filter(o => !o.dead);
      if (this.qi >= this.queue.length && !this.targets.length) this.endRound();
    }
    const a = this.phase === 'play' ? this.aimed() : null; this.lockK += ((a ? 1 : 0) - this.lockK) * Math.min(1, dt * 14);
    for (const q of this.parts) {
      q.life -= dt;
      if (q.k === 'proj') { q.p += dt / .11; q.rot += dt * 9; if (q.p >= 1) q.life = 0; }
      else if (q.k === 'conf' || q.k === 'candy' || q.k === 'shred' || q.k === 'shape') { q.vy += 620 * dt; q.vx *= 1 - dt * 1.4; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; }
      else if (q.k === 'bub') { q.vy -= 60 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
      else if (q.k === 'ring') q.r += q.vr * dt;
      else if (q.k === 'text') q.y -= 46 * dt;
    }
    this.parts = this.parts.filter(q => q.life > 0); if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
  }
  endRound() {
    const hits = this.marks.filter(m => m > 0).length, n = this.marks.length, st = hits >= n * .9 ? 3 : hits >= n * .6 ? 2 : 1;
    this.stars += st; this.phase = 'roundend'; sfx('win');
    this.banner(hits + ' DE ' + n, '⭐'.repeat(st), 3);
    for (let i = 0; i < 5; i++) this.confetti(rnd(.15, .85) * this.W, rnd(.15, .5) * this.H, 16, 20);
    const last = this.round >= this.L.rounds;
    this.tm = setTimeout(() => { if (!this.running) return; if (last) this.finish(); else this.nextRound(); }, 3100);
  }
  finish() {
    const key = 'aa_kids_best_' + this.level, best = +(localStorage.getItem(key) || 0); this.record = this.score > best;
    if (this.record) { try { localStorage.setItem(key, this.score); } catch (e) {} }
    this.phase = 'end'; sfx('kstar'); this.showCard('end');
  }

  /* ---------- Dibujo ---------- */
  draw() {
    const c = this.ctx, W = this.W, H = this.H; c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round';
    c.save(); if (this.shake > 0) c.translate(rnd(-1, 1) * this.shake * 22, rnd(-1, 1) * this.shake * 22);
    if (this.adsE > .02) { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .34, W / 2, H / 2, Math.max(W, H) * .72); g.addColorStop(0, 'rgba(30,10,60,0)'); g.addColorStop(1, `rgba(30,10,60,${(.5 * this.adsE).toFixed(3)})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const list = this.targets.map(o => ({ o, p: this.scr(o) })).sort((a, b) => b.o.r - a.o.r);
    for (const { o, p } of list) { if (p.vis) this.drawTarget(c, o, p); else this.arrow(c, p, o); }
    this.drawParts(c, false);
    this.drawBlaster(c);
    this.drawParts(c, true);
    this.drawCross(c);
    c.restore();
    this.drawHud(c);
  }
  drawTarget(c, o, p) {
    const r = p.r, wob = Math.sin(this.t * 2 + o.ph) * .06, sq = 1 + o.hit * .12;
    c.save(); c.translate(p.x, p.y); c.rotate(wob); c.scale(sq, 2 - sq);
    if (o.ty === 'star') this.star(c, r, o); else if (o.ty === 'pinata') this.pinata(c, r, o); else this.balloon(c, r, o);
    c.restore();
  }
  balloon(c, r, o) {
    const [col, hi, sh] = o.col, rx = r * .84;
    // cuerda
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1.5, r * .035); c.beginPath(); c.moveTo(0, r * 1.08);
    for (let i = 1; i <= 8; i++) c.lineTo(Math.sin(this.t * 3 + o.ph + i * .9) * r * .1 * (i / 8), r * 1.08 + i * r * .16); c.stroke();
    // nudo y cuerpo
    c.fillStyle = sh; c.beginPath(); c.moveTo(-r * .1, r * 1.1); c.lineTo(r * .1, r * 1.1); c.lineTo(0, r * .94); c.closePath(); c.fill();
    const g = c.createRadialGradient(-rx * .32, -r * .36, r * .06, 0, 0, r * 1.05); g.addColorStop(0, hi); g.addColorStop(.38, col); g.addColorStop(1, sh);
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, r, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-rx * .42, -r * .48, rx * .13, r * .24, -.5, 0, TAU); c.fill();
    if (o.ty === 'balloon' && r > 16) {       // carita
      const ey = -r * .06, ex = rx * .3, er = r * .085; c.fillStyle = 'rgba(40,20,60,.85)';
      if (o.face === 1) { c.lineWidth = r * .05; c.strokeStyle = 'rgba(40,20,60,.85)'; c.beginPath(); c.arc(-ex, ey, er, Math.PI, TAU); c.stroke(); c.beginPath(); c.arc(ex, ey, er, Math.PI, TAU); c.stroke(); }
      else { c.beginPath(); c.arc(-ex, ey, er, 0, TAU); c.arc(ex, ey, er, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-ex - er * .3, ey - er * .3, er * .35, 0, TAU); c.arc(ex - er * .3, ey - er * .3, er * .35, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(40,20,60,.85)'; c.lineWidth = r * .055; c.beginPath(); c.arc(0, r * .12, rx * .3, .15 * Math.PI, .85 * Math.PI); c.stroke();
      if (o.face === 2) { c.fillStyle = 'rgba(255,120,150,.5)'; c.beginPath(); c.arc(-rx * .52, r * .14, r * .09, 0, TAU); c.arc(rx * .52, r * .14, r * .09, 0, TAU); c.fill(); }
    }
  }
  star(c, r, o) {
    const gl = c.createRadialGradient(0, 0, r * .3, 0, 0, r * 2); gl.addColorStop(0, 'rgba(255,230,120,.55)'); gl.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, r * 2, 0, TAU); c.fill();
    c.rotate(Math.sin(this.t * 3 + o.ph) * .25);
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, k = i % 2 ? r * .52 : r * 1.12; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.closePath();
    const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#ffd23b'); g.addColorStop(1, '#ff9f1c'); c.fillStyle = g; c.fill(); c.lineWidth = r * .09; c.strokeStyle = '#fff8d6'; c.stroke();
    c.fillStyle = 'rgba(90,50,0,.85)'; c.beginPath(); c.arc(-r * .2, -r * .05, r * .08, 0, TAU); c.arc(r * .2, -r * .05, r * .08, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,50,0,.85)'; c.lineWidth = r * .06; c.beginPath(); c.arc(0, r * .08, r * .2, .15 * Math.PI, .85 * Math.PI); c.stroke();
  }
  pinata(c, r, o) {
    const STR = ['#ff4d6d', '#ffb703', '#06d6a0', '#3a86ff', '#9b5de5'], sp = this.t * .7 + o.ph;
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1.5, r * .03); c.beginPath(); c.moveTo(0, -r * .7); c.lineTo(0, -r * 2.4); c.stroke();
    c.rotate(Math.sin(sp) * .22);
    for (let i = 0; i < 7; i++) {            // picos con flecos
      const a = i * TAU / 7; c.save(); c.rotate(a);
      for (let k = 0; k < 4; k++) { const y0 = -r * (.55 + k * .15), y1 = -r * (.55 + (k + 1) * .15), w0 = r * .3 * (1 - k / 4), w1 = r * .3 * (1 - (k + 1) / 4); c.fillStyle = STR[(i + k) % 5]; c.beginPath(); c.moveTo(-w0, y0); c.lineTo(w0, y0); c.lineTo(w1, y1); c.lineTo(-w1, y1); c.closePath(); c.fill(); }
      c.strokeStyle = '#fff'; c.lineWidth = r * .03; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, -r * 1.15); c.lineTo((k - 1) * r * .12, -r * 1.36); c.stroke(); }
      c.restore();
    }
    c.save(); c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.clip();
    for (let k = 0; k < 6; k++) { c.fillStyle = STR[k % 5]; c.fillRect(-r, -r * .62 + k * r * .21, r * 2, r * .22); }
    const g = c.createRadialGradient(-r * .2, -r * .25, r * .05, 0, 0, r * .7); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
    c.fillStyle = 'rgba(40,20,60,.9)'; c.beginPath(); c.arc(-r * .2, -r * .06, r * .075, 0, TAU); c.arc(r * .2, -r * .06, r * .075, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(40,20,60,.9)'; c.lineWidth = r * .055; c.beginPath(); c.arc(0, r * .08, r * .2, .15 * Math.PI, .85 * Math.PI); c.stroke();
    c.rotate(-Math.sin(sp) * .22); c.font = `${Math.round(r * .36)}px ${FONT}`; c.textAlign = 'center'; c.fillText('💛'.repeat(o.hp), 0, r * 1.75);
  }
  arrow(c, p, o) {
    const W = this.W, H = this.H, cx = W / 2, cy = H / 2, m = 46;
    let a = Math.atan2(-p.er, p.rel); if (!p.front && Math.abs(p.rel) >= 80) a = Math.atan2(0, p.rel);
    const k = Math.min(Math.abs((cx - m) / (Math.cos(a) || 1e-6)), Math.abs((cy - m) / (Math.sin(a) || 1e-6))), bob = Math.sin(this.t * 7) * 6;
    const x = cx + Math.cos(a) * (k + bob), y = cy + Math.sin(a) * (k + bob), s = 20, col = o.ty === 'balloon' || o.ty === 'mini' ? o.col[0] : '#ffd23b';
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .6, -s * .8); c.lineTo(-s * .25, 0); c.lineTo(-s * .6, s * .8); c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  drawBlaster(c) {
    const W = this.W, H = this.H, w = this.w, a = art[w.id] || {}, hip = ready(a.hip) ? a.hip : null, ads = ready(a.ads) ? a.ads : null, land = W > H, e = this.adsE;
    const rc = clamp(this.rcp, -.3, 2), t = this.t, calm = 1 - .75 * e;
    const ox = (this.sway.x + Math.sin(t * 1.5) * 3) * calm + rc * 16, oy = (this.sway.y + Math.cos(t * 1.1) * 4) * calm + rc * 24 + this.swap * this.swap * H * .7;
    const rot = -rc * .1 + this.sway.x * .0016 * calm - this.swap * .5;
    c.save(); c.translate(W + ox, H + oy); c.rotate(rot); c.scale(1 + rc * .04, 1 + rc * .04); c.translate(-W, -H); c.imageSmoothingQuality = 'high';
    // cadera: abajo a la derecha. Al apuntar se desliza hacia el centro y da paso a la pose de mira.
    const ih = land ? H * .62 : H * .36, iw = hip ? ih * hip.naturalWidth / hip.naturalHeight : ih * 1.2;
    const hx0 = W - iw * (land ? .97 : .88), hy0 = H - ih * .97;
    const ah = land ? H * .47 : H * .31, aw = ads ? ah * ads.naturalWidth / ads.naturalHeight : 0, ax0 = W / 2 - aw * w.ax, ay0 = H - ah * .98;
    const tgx = ads ? W / 2 - iw * .45 : W / 2 - iw * .2, tgy = ads ? H - ih * .9 : H - ih * 1.02;       // hacia dónde va la pose de cadera al apuntar
    const hx = hx0 + (tgx - hx0) * e, hy = hy0 + (tgy - hy0) * e, aH = ads ? 1 - sm(.3, .7, e) : 1, aA = ads ? sm(.3, .7, e) : 0;
    if (hip && aH > .01) { c.globalAlpha = aH; c.drawImage(hip, hx, hy, iw, ih); }
    else if (!hip) { c.fillStyle = w.col; c.beginPath(); c.roundRect(hx + iw * .1, hy + ih * .3, iw * .7, ih * .25, ih * .1); c.fill(); }
    if (ads && aA > .01) { c.globalAlpha = aA; c.drawImage(ads, ax0 + (hx0 - tgx) * (1 - e) * .5, ay0 + (1 - e) * H * .12, aw, ah); }
    c.globalAlpha = 1;
    const q = ads ? sm(.3, .7, e) : 0, mx = (hx + iw * w.muz[0]) * (1 - q) + (ax0 + aw * w.am[0]) * q, my = (hy + ih * w.muz[1]) * (1 - q) + (ay0 + ah * w.am[1]) * q;
    if (this.flash > 0) {                       // destello en la boca del arma
      const f = this.flash, r = (w.splash ? 90 : 46) * (.6 + f * .6); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(mx, my, 0, mx, my, r); g.addColorStop(0, `rgba(255,255,255,${(.9 * f).toFixed(3)})`); g.addColorStop(.35, w.col + 'cc'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = f; c.fillStyle = g; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 4 + t; c.moveTo(mx - Math.cos(an) * r * .9, my - Math.sin(an) * r * .9); c.lineTo(mx + Math.cos(an) * r * .9, my + Math.sin(an) * r * .9); } c.stroke();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    c.restore();
    this.muz = { x: mx + ox, y: my + oy };
  }
  heartPath(c, r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .2, -r * .7, -r * 1.2, 0, -r * .4); c.bezierCurveTo(r * .7, -r * 1.2, r * 1.5, -r * .2, 0, r * .9); c.closePath(); }
  starPath(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, k = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.closePath(); }
  drawParts(c, over) {
    for (const q of this.parts) {
      const a = clamp(q.life / (q.max || 1), 0, 1);
      if (q.k === 'proj') { if (over) continue; const e = q.p, x = q.x0 + (q.x1 - q.x0) * e, y = q.y0 + (q.y1 - q.y0) * e, r = q.r * (1 - e * .45);
        if (q.sh === 'bubble') this.bub(c, x, y, r, 1);
        else { c.save(); c.translate(x, y); c.rotate(q.sh === 'star' ? q.rot : 0); c.shadowColor = q.col; c.shadowBlur = 16; c.fillStyle = q.sh === 'star' ? '#fff6c2' : q.col; if (q.sh === 'star') this.starPath(c, r * 1.3); else this.heartPath(c, r * 1.1); c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); c.restore(); } }
      else if (q.k === 'beam') { if (over) continue; const n = RAIN.length, dx = q.x1 - q.x0, dy = q.y1 - q.y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wd = 7 * (.4 + a);
        c.save(); c.globalAlpha = Math.min(1, a * 2); c.lineCap = 'round';
        for (let i = 0; i < n; i++) { const o0 = (i - (n - 1) / 2) * wd * 1.6, o1 = (i - (n - 1) / 2) * wd * .5; c.strokeStyle = RAIN[i]; c.lineWidth = wd * 1.7; c.beginPath(); c.moveTo(q.x0 + nx * o0, q.y0 + ny * o0); c.lineTo(q.x1 + nx * o1, q.y1 + ny * o1); c.stroke(); }
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,255,255,${(.6 * a).toFixed(3)})`; c.lineWidth = wd * 2.5; c.beginPath(); c.moveTo(q.x0, q.y0); c.lineTo(q.x1, q.y1); c.stroke(); c.restore(); }
      else if (q.k === 'shape') { if (over) continue; c.save(); c.globalAlpha = Math.min(1, a * 2.5); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; if (q.sh === 'heart') this.heartPath(c, q.w); else this.starPath(c, q.w); c.fill(); c.restore(); }
      else if (q.k === 'bub') { if (!over) continue; this.bub(c, q.x, q.y, q.r, a); }
      else if (over) continue;
      else if (q.k === 'conf') { c.save(); c.globalAlpha = Math.min(1, a * 2.5); c.translate(q.x, q.y); c.rotate(q.rot); c.scale(1, Math.cos(q.rot * 1.7)); c.fillStyle = q.col; c.fillRect(-q.w / 2, -q.w * .3, q.w, q.w * .6); c.restore(); }
      else if (q.k === 'candy') { c.save(); c.globalAlpha = Math.min(1, a * 2.5); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; c.beginPath(); c.arc(0, 0, q.w * .7, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(q.w * .6, 0); c.lineTo(q.w * 1.5, -q.w * .6); c.lineTo(q.w * 1.5, q.w * .6); c.closePath(); c.moveTo(-q.w * .6, 0); c.lineTo(-q.w * 1.5, -q.w * .6); c.lineTo(-q.w * 1.5, q.w * .6); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-q.w * .2, -q.w * .2, q.w * .22, 0, TAU); c.fill(); c.restore(); }
      else if (q.k === 'shred') { c.save(); c.globalAlpha = Math.min(1, a * 2); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.col; c.beginPath(); c.moveTo(-q.w, 0); c.quadraticCurveTo(0, -q.w * .9, q.w, 0); c.quadraticCurveTo(0, q.w * .3, -q.w, 0); c.fill(); c.restore(); }
      else if (q.k === 'ring') { c.globalAlpha = a; c.strokeStyle = q.col; c.lineWidth = 5 * a + 1; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      else if (q.k === 'spark') { c.globalAlpha = a; c.fillStyle = '#fff6c2'; c.beginPath(); c.arc(q.x, q.y, q.r * a, 0, TAU); c.fill(); c.globalAlpha = 1; }
      else if (q.k === 'text') { const pop = 1 + sm(.85, 1, a) * .5; c.save(); c.globalAlpha = Math.min(1, a * 2.2); c.translate(q.x, q.y); c.scale(pop, pop); c.font = `${q.size}px ${FONT}`; c.textAlign = 'center'; c.lineWidth = Math.max(4, q.size * .2); c.strokeStyle = 'rgba(30,20,70,.85)'; c.strokeText(q.s, 0, 0); c.fillStyle = q.col; c.fillText(q.s, 0, 0); c.restore(); }
    }
  }
  bub(c, x, y, r, a) {
    c.save(); c.globalAlpha = a; const g = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.5, 'rgba(150,225,255,.3)'); g.addColorStop(1, 'rgba(120,200,255,.55)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1, r * .12); c.stroke(); c.restore();
  }
  drawCross(c) {
    if (this.phase === 'intro' || this.phase === 'end') return;
    const x = this.W / 2, y = this.H / 2, k = this.lockK, w = this.w, r = (22 + k * 8 + Math.sin(this.t * 6) * k * 2 + this.kick * 7) * (1 - .2 * this.adsE), col = k > .5 ? '#7dff9b' : '#ffffff';
    c.save(); c.translate(x, y);
    const ring = (lw, st) => { c.lineWidth = lw; c.strokeStyle = st; if (w.proj === 'heart') { this.heartPath(c, r * .95); c.stroke(); } else if (w.proj === 'star') { c.save(); c.rotate(this.t * .6); this.starPath(c, r * 1.2); c.stroke(); c.restore(); }
      else if (w.proj === 'beam') { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, r * 1.25, this.t + i * TAU / 3, this.t + i * TAU / 3 + 1.5); c.stroke(); } } else { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } };
    ring(7, 'rgba(30,20,70,.55)'); ring(4, k > .5 ? col : w.proj === 'bubble' ? '#ffffff' : w.col);
    c.fillStyle = k > .5 ? '#7dff9b' : '#ffd23b'; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill(); c.restore();
  }
  pillBox(c, x, y, w, h, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); }
  /* Radar: el centro es tu mira. Cada punto es un globo y te dice hacia dónde girar. El aro del medio es lo que ves en pantalla. */
  radar(c) {
    const W = this.W, H = this.H, land = W > H, r = land ? 44 : 46, x = land ? W - 86 - r : W - 14 - r, y = land ? 12 + r : 196 + r, t = this.t;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(30,20,70,.72)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke();
    const view = clamp(Math.atan(Math.min(W, H) / 2 / (this.f * this.zoom)) / D / 50, .15, .85) * r;
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.45)'; c.setLineDash([4, 4]); c.beginPath(); c.arc(0, 0, view, 0, TAU); c.stroke(); c.setLineDash([]);
    c.save(); c.beginPath(); c.arc(0, 0, r - 2, 0, TAU); c.clip();
    const sw = (t * 2.2) % TAU, g = c.createConicGradient ? c.createConicGradient(sw, 0, 0) : null;          // barrido
    if (g) { g.addColorStop(0, 'rgba(255,210,59,0)'); g.addColorStop(.8, 'rgba(255,210,59,0)'); g.addColorStop(1, 'rgba(255,210,59,.4)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); }
    for (const o of this.targets) {
      if (o.dead) continue; const q = this.pos(o), rel = wrap(q.b - (orient.yaw - this.baseYaw)), er = q.e - orient.pitch;
      const d = Math.min(1, Math.hypot(rel, er) / 50) * (r - 7), an = Math.atan2(-er, rel), px = Math.cos(an) * d, py = Math.sin(an) * d, pul = 1 + Math.sin(t * 7 + o.ph) * .15;
      c.fillStyle = o.ty === 'star' ? '#ffd23b' : o.ty === 'pinata' ? RAIN[Math.floor(t * 6) % RAIN.length] : o.col[0]; c.strokeStyle = '#fff'; c.lineWidth = 2;
      if (o.ty === 'star') { c.save(); c.translate(px, py); this.starPath(c, 7 * pul); c.fill(); c.stroke(); c.restore(); }
      else { c.beginPath(); c.arc(px, py, (o.ty === 'pinata' ? 7 : o.ty === 'mini' ? 3.5 : 5) * pul, 0, TAU); c.fill(); c.stroke(); }
    }
    c.restore();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.moveTo(0, -5); c.lineTo(0, 5); c.stroke();
    c.restore();
  }
  drawHud(c) {
    if (this.phase === 'intro' || this.phase === 'end') return;
    this.radar(c);
    const W = this.W, H = this.H, land = W > H, top = land ? 14 : 22;
    // puntos
    const sk = 1 + (this.scoreK || 0) * .25; c.save(); c.translate(16, top); c.scale(sk, sk);
    this.pillBox(c, 0, 0, 118, 44, 'rgba(30,20,70,.72)'); c.font = `26px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#ffd23b'; c.fillText('⭐', 12, 23); c.fillStyle = '#fff'; c.fillText(String(this.score), 50, 24); c.restore();
    // marcador de la ronda: un punto por globo
    if (this.marks) {
      const n = this.marks.length, d = Math.min(26, (W - (land ? 330 : 40)) / n), w = n * d + 22, x0 = land ? W / 2 - w / 2 : W / 2 - w / 2, y0 = land ? top + 4 : top + 58;
      this.pillBox(c, x0, y0, w, 36, 'rgba(30,20,70,.6)');
      for (let i = 0; i < n; i++) { const m = this.marks[i], cx = x0 + 11 + d * (i + .5), cy = y0 + 18, r = d * .32;
        c.beginPath(); c.arc(cx, cy, r, 0, TAU); if (m > 0) { c.fillStyle = '#7dff9b'; c.fill(); } else if (m < 0) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fill(); } else { c.lineWidth = 2.5; c.strokeStyle = i === this.qi - 1 ? '#ffd23b' : 'rgba(255,255,255,.8)'; c.stroke(); } }
      c.font = `15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 4; c.strokeStyle = 'rgba(30,20,70,.8)'; const lab = `RONDA ${this.round} DE ${this.L.rounds}`;
      c.strokeText(lab, W / 2, y0 + 56); c.fillStyle = '#fff'; c.fillText(lab, W / 2, y0 + 56);
    }
    // cartel grande
    if (this.bn) { const b = this.bn, a = Math.min(1, b.t * 3) * Math.min(1, (b.max - b.t) * 6), pop = 1 + (1 - Math.min(1, (b.max - b.t) * 5)) * .4, s = Math.min(W * .13, H * .16);
      c.save(); c.globalAlpha = a; c.translate(W / 2, H * .4); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.font = `${s}px ${FONT}`; c.lineWidth = s * .2; c.strokeStyle = 'rgba(30,20,70,.9)'; c.strokeText(b.a, 0, 0); c.fillStyle = '#ffd23b'; c.fillText(b.a, 0, 0);
      c.font = `${s * .42}px ${FONT}`; c.lineWidth = s * .1; c.strokeText(b.b, 0, s * .62); c.fillStyle = '#fff'; c.fillText(b.b, 0, s * .62); c.restore(); }
  }
}
