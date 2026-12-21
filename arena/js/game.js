/* Motor del juego en el celular: cámara + HUD + armas + efectos + disparo con IA. */
import { WEAPONS, getArt, weaponIcon, colorById, RACK, preloadArt, onArtReady, getFP } from './weapons.js';
import { classifyColor } from './detect.js';
import { sfx, buzz } from './audio.js';
import { orient, wrap, startOrient } from './orient.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const PRACTICE_SECONDS = 90;

export class Game {
  constructor(cb) {
    this.cb = cb;
    this.screen = $('screen-game'); this.video = $('cam'); this.cv = $('fx'); this.ctx = this.cv.getContext('2d');
    this.el = {
      time: $('h-time'), timeBox: $('h-time').parentElement, score: $('h-score'), feed: $('h-feed'), banner: $('h-banner'), hint: $('h-hint'),
      hpArc: $('hp-arc'), hpWrap: $('hp-arc').closest('.hp-wrap'), hp: $('h-hp'), kills: $('h-kills'), deaths: $('h-deaths'),
      wname: $('h-wname'), mag: $('h-mag'), res: $('h-res'), ammo: $('h-ammo'), mana: $('h-mana'), manabar: $('h-manabar'), reload: $('h-reload'),
      wheel: $('wheel'), hurt: $('hurt'), frost: $('frost'), flash: $('flash'), scope: $('btn-scope'),
    };
    this.running = false; this.mode = 'match'; this.phase = 'idle';
    this.me = { id: '', name: '', color: 'blue' };
    this.roster = new Map(); this.dets = []; this.parts = []; this.drones = [];
    this.gyro = { yaw: 0, pitch: 0 };
    this.timers = [];
    this.buildWheel(); this.bind();
    onArtReady(id => { const i = WEAPONS.findIndex(w => w.id === id), b = this.el.wheel.children[i], old = b && b.querySelector('canvas'); if (old) old.replaceWith(weaponIcon(id)); });
    preloadArt();
    addEventListener('resize', () => this.resize());
  }

  /* ---------- Preparación ---------- */
  buildWheel() {
    this.el.wheel.innerHTML = '';
    WEAPONS.forEach((w, i) => {
      const b = document.createElement('button'); b.className = 'wb'; b.style.setProperty('--c', w.color); b.dataset.i = i;
      b.appendChild(weaponIcon(w.id)); const em = document.createElement('em'); em.textContent = i + 1; b.appendChild(em);
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.switchTo(i); });
      this.el.wheel.appendChild(b);
    });
  }
  bind() {
    const hold = (id) => {
      const b = $(id);
      const down = e => { e.preventDefault(); b.classList.add('down'); this.held = true; this.tryFire(true); };
      const up = () => { b.classList.remove('down'); this.held = false; };
      b.addEventListener('pointerdown', down);
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, up));
    };
    hold('btn-fire-l'); hold('btn-fire-r');
    $('btn-reload').addEventListener('pointerdown', e => { e.preventDefault(); this.reload(); });
    $('btn-scope').addEventListener('pointerdown', e => { e.preventDefault(); this.toggleScope(); });
    $('btn-quit').addEventListener('click', () => this.cb.onQuit());
    addEventListener('keydown', e => {
      if (!this.running || e.repeat) return;
      if (e.key >= '1' && e.key <= '6') this.switchTo(+e.key - 1);
      else if (e.code === 'Space' || e.key === 'f') { this.held = true; this.tryFire(true); }
      else if (e.key === 'r') this.reload();
      else if (e.key === 'z') this.toggleScope();
    });
    addEventListener('keyup', e => { if (e.code === 'Space' || e.key === 'f') this.held = false; });
    document.addEventListener('visibilitychange', () => { this.held = false; });
    // Giroscopio: el arma se balancea al mover el celular
    addEventListener('devicemotion', e => {
      const r = e.rotationRate; if (!r) return;
      const ang = (screen.orientation && screen.orientation.angle) || 0;
      let yaw = r.gamma || 0, pitch = r.beta || 0;
      if (ang === 90) { yaw = r.beta || 0; pitch = -(r.gamma || 0); } else if (ang === 270 || ang === -90) { yaw = -(r.beta || 0); pitch = r.gamma || 0; }
      this.gyro.yaw = clamp(yaw, -240, 240); this.gyro.pitch = clamp(pitch, -240, 240);
    });
  }
  resize() {
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.W = innerWidth; this.H = innerHeight;
    this.cv.width = this.W * this.dpr; this.cv.height = this.H * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /* ---------- Ciclo de vida ---------- */
  start({ mode, me }) {
    this.mode = mode; this.me = me; this.roster = new Map(); this.dets = []; this.parts = []; this.drones = [];
    this.resize();
    this.alive = true; this.hp = 100; this.kills = 0; this.deaths = 0; this.pscore = 0; this.mana = 100;
    this.wi = 0; this.st = WEAPONS.map(w => ({ ammo: w.mag || 0, next: 0, reloadEnd: 0, reloadStart: 0, heat: 0, pending: null, mana0: 0 }));
    this.zoom = 1; this.zoomT = 1; this.ads = 0; this.adsE = 0; this.adsT = 0; this.kick = 0; this.muzzle = 0; this.swap = 0; this.sway = { x: 0, y: 0 }; this.t = 0; this.pulse = 0;
    this.frozenUntil = 0; this.lockInfo = null; this.hitM = 0; this.hitHead = false; this.killM = 0; this.lastHp = 100; this.remaining = 0; this.remAt = 0;
    this.held = false; this.phase = 'idle'; this.cache = {};
    this.el.feed.innerHTML = ''; this.el.banner.className = 'banner'; this.el.hint.textContent = '';
    this.el.hurt.className = 'hurt'; this.el.frost.classList.remove('on');
    this.screen.classList.add('active'); this.running = true; this.last = performance.now();
    this.updateWheel(); this.renderScore();
    this.timers.forEach(clearTimeout); this.timers = [];
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(t => this.frame(t));
    startOrient(); this.baseYaw = orient.yaw;
    if (mode === 'practice') {
      for (let i = 0; i < 3; i++) this.spawnDrone();
      this.remaining = PRACTICE_SECONDS; this.remAt = performance.now();
      this.beginCountdown(() => { this.phase = 'live'; this.remAt = performance.now(); });
    }
  }
  stop() {
    this.running = false; cancelAnimationFrame(this.raf); this.timers.forEach(clearTimeout); this.timers = [];
    this.screen.classList.remove('active', 'ads-on'); this.adsCls = false; this.video.style.transform = ''; this.held = false;
  }
  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }

  beginCountdown(done) {
    this.phase = 'countdown'; sfx('beep'); this.banner('3');
    this.later(() => { this.banner('2'); sfx('beep'); }, 1000);
    this.later(() => { this.banner('1'); sfx('beep'); }, 2000);
    this.later(() => { this.banner('FIGHT!'); sfx('go'); this.hint('APUNTA A TU RIVAL Y TOCA FIRE', 5000); done && done(); }, 3000);
  }

  /* ---------- Mensajes de red ---------- */
  onSnap(s) {
    this.remaining = s.rem; this.remAt = performance.now();
    this.roster = new Map(s.players.map(p => [p.id, p]));
    const me = this.roster.get(this.me.id);
    if (me) {
      const was = this.alive; this.hp = me.hp; this.kills = me.kills; this.deaths = me.deaths; this.alive = me.alive;
      if (was && !me.alive) this.die(); else if (!was && me.alive) this.respawn();
    }
    if (s.phase === 'live' && this.phase !== 'live') { this.phase = 'live'; this.banner('FIGHT!'); sfx('go'); this.hint('APUNTA A TU RIVAL Y TOCA FIRE', 5000); }
    else if (s.phase !== 'live' && s.phase !== 'countdown') this.phase = s.phase;
    this.renderScore();
  }
  onStart() { if (this.phase !== 'live') this.beginCountdown(null); }
  onHurt(m) {
    const h = this.el.hurt; h.classList.remove('low'); h.classList.add('on'); void h.offsetWidth; h.classList.remove('on');
    this.screen.classList.remove('shake'); void this.screen.offsetWidth; this.screen.classList.add('shake');
    sfx('hurt'); buzz([70, 40, 70]);
    if (m.freeze) { this.frozenUntil = performance.now() + m.freeze; this.el.frost.classList.add('on'); sfx('frozen'); this.hint('CONGELADO', m.freeze); this.held = false; }
    this.addText(this.W / 2, this.H * .62, '-' + m.dmg, '#ff5a6a', 34);
  }
  onFeed(m) {
    const k = this.roster.get(m.k), v = this.roster.get(m.v); if (!k || !v) return;
    const d = document.createElement('div'); if (m.k === this.me.id) d.className = 'you';
    const wn = (WEAPONS.find(w => w.id === m.w) || {}).name || '';
    d.innerHTML = `<b style="--c:${colorById(k.color).hex}">${k.name}</b> ${m.head ? '💀' : '▸'} <b style="--c:${colorById(v.color).hex}">${v.name}</b>`;
    d.title = wn; this.el.feed.appendChild(d); while (this.el.feed.children.length > 4) this.el.feed.firstChild.remove();
    setTimeout(() => d.remove(), 4600);
    if (m.k === this.me.id) { this.banner('ELIMINASTE A ' + v.name, 'small'); sfx('kill'); this.killM = 1; buzz([30, 30, 60]); }
  }
  die() {
    sfx('die'); buzz(220); this.exitAds(); { const o = this.st[this.wi]; o.reloadEnd = 0; o.pending = null; } this.held = false; this.banner('ELIMINADO', 'red'); this.el.hurt.classList.add('low');
    this.hint('REAPARECES EN 4 s', 3800);
  }
  respawn() {
    this.mana = 100; this.st.forEach((s, i) => { s.ammo = WEAPONS[i].mag || 0; s.reloadEnd = 0; s.pending = null; });
    this.el.hurt.classList.remove('low'); this.banner('DE VUELTA', 'small'); sfx('swap');
  }

  /* ---------- Detección ---------- */
  setDets(dets) {
    const others = [...this.roster.values()].filter(p => p.id !== this.me.id && p.alive);
    const colorIds = [...this.roster.values()].filter(p => p.id !== this.me.id).map(p => p.color);
    for (const d of dets) {
      if (this.mode === 'practice') d.who = { id: 'dummy', name: 'OBJETIVO', color: 'white' };
      else if (!others.length) d.who = null;
      else if (this.roster.size <= 2) d.who = others[0];
      else { const cid = classifyColor(d.rgb, colorIds); d.who = cid ? others.find(p => p.color === cid) || null : null; }
    }
    this.dets = dets;
  }

  /* ---------- Geometría ---------- */
  cover() {
    const vw = this.video.videoWidth || 16, vh = this.video.videoHeight || 9, W = this.W, H = this.H;
    const s = Math.max(W / vw, H / vh);
    return { s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2, vw, vh };
  }
  v2s(x, y, c = this.cover()) { return { x: this.W / 2 + ((x * c.s + c.ox) - this.W / 2) * this.zoom, y: this.H / 2 + ((y * c.s + c.oy) - this.H / 2) * this.zoom }; }
  s2v(x, y, c = this.cover()) { return { x: ((this.W / 2 + (x - this.W / 2) / this.zoom) - c.ox) / c.s, y: ((this.H / 2 + (y - this.H / 2) / this.zoom) - c.oy) / c.s }; }
  get w() { return WEAPONS[this.wi]; }
  frozen() { return performance.now() < this.frozenUntil; }
  canAct() { return this.running && this.alive && this.phase === 'live' && !this.frozen(); }

  /* ---------- Armas ---------- */
  switchTo(i) {
    if (i === this.wi || !this.running) return;
    const o = this.st[this.wi]; o.reloadEnd = 0; o.pending = null;      // cambiar de arma cancela la recarga
    this.adsT = 0; this.ads = this.adsE = 0; this.wi = i; this.swap = 1; this.zoom = this.zoomT = 1; sfx('swap'); this.updateWheel(); this.el.hint.textContent = '';
  }
  updateWheel() {
    [...this.el.wheel.children].forEach((b, i) => b.classList.toggle('sel', i === this.wi));
    this.el.scope.classList.toggle('on', !!this.adsT);
    this.el.wname.textContent = this.w.name; this.el.wname.style.color = this.w.color;
  }
  toggleScope() {                       // apuntar (ADS) en todas las armas
    const st = this.st[this.wi];
    if (!this.canAct() || performance.now() < st.reloadEnd) return;
    this.adsT = this.adsT ? 0 : 1; this.zoomT = this.adsT ? (this.w.zoom || this.w.adsZoom || 1.3) : 1;
    sfx('scope'); this.el.scope.classList.toggle('on', !!this.adsT);
  }
  exitAds() { this.adsT = 0; this.zoomT = 1; this.el.scope.classList.remove('on'); }
  reload() {
    const w = this.w, st = this.st[this.wi], now = performance.now();
    if (!this.canAct() || now < st.reloadEnd) return;
    if (w.kind === 'gun') {
      if (st.ammo >= w.mag) return;
      st.reloadStart = now; st.reloadEnd = now + w.reload * 1000; st.pending = 'ammo'; this.exitAds();
      sfx('magout', w.reload * .13); sfx('magin', w.reload * .6); sfx('rack', w.reload * .84);
    } else {                               // armas mágicas: canalizar mana hacia el orbe
      if (this.mana >= 99) return;
      st.reloadStart = now; st.reloadEnd = now + 1300; st.pending = 'mana'; st.mana0 = this.mana; this.exitAds(); sfx('charge');
    }
  }
  channelFx(w) {
    const m = this.muz; if (!m) return;
    for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), r = rnd(120, 280), x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r; this.parts.push({ t: 'spark', x, y, vx: (m.x - x) * 3.2, vy: (m.y - y) * 3.2, life: .3, max: .3, col: w.color }); }
  }
  tryFire(press) {
    const w = this.w, st = this.st[this.wi], now = performance.now();
    if (!this.canAct() || now < st.next || now < st.reloadEnd) return;
    if (w.kind === 'gun') { if (st.ammo <= 0) { sfx('empty'); st.next = now + 280; this.reload(); return; } }
    else if (this.mana < w.mana) { st.next = now + 220; if (press) { sfx('empty'); this.hint('SIN MANA · TOCA RECARGAR', 900); } return; }
    this.fire(w, st, now);
  }

  aimVideo(w, st) {
    const c = this.cover(), p = this.s2v(this.W / 2, this.H / 2, c);
    const sp = (w.spread || 0) * (1 + st.heat * 2.5) * (1 - .65 * this.adsE) * c.vh;
    const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * sp;
    return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
  }

  /* Devuelve el objetivo que quedaría bajo `aim` (coordenadas de video), o null */
  resolve(w, aim) {
    const now = performance.now(), c = this.cover();
    let best = null, bd = 1e9;
    for (const d of this.dets) {
      if (now - d.t > 450 || !d.who) continue;
      const tol = (w.tol || 0) * Math.min(d.w, d.h) + (w.splash ? w.splash * d.h : 0);
      if (aim.x < d.x - tol || aim.x > d.x + d.w + tol || aim.y < d.y - tol || aim.y > d.y + d.h + tol) continue;
      const dist = Math.hypot(aim.x - (d.x + d.w / 2), aim.y - (d.y + d.h / 2));
      if (dist < bd) { bd = dist; best = d; }
    }
    if (best) {
      const d = best, inside = aim.x >= d.x && aim.x <= d.x + d.w && aim.y >= d.y && aim.y <= d.y + d.h;
      const head = w.head > 1 && aim.y < d.y + .22 * d.h && Math.abs(aim.x - (d.x + d.w / 2)) < .32 * d.w;
      let f = 1; if (w.close) f = clamp((d.h / c.vh - .10) / .26, .15, 1); if (w.splash && !inside) f *= .6;
      const px = inside ? aim.x : clamp(aim.x, d.x, d.x + d.w), py = inside ? aim.y : clamp(aim.y, d.y, d.y + d.h);
      return { kind: 'player', id: d.who.id, who: d.who, d, head, f, far: !!w.close && f < .35, pos: this.v2s(px, py, c) };
    }
    if (this.mode === 'practice') {
      const C = { x: this.W / 2, y: this.H / 2 }; let bi = null, bdd = 1e9;
      for (const dr of this.drones) {
        if (dr.dead) continue;
        const p = this.dronePos(dr); const r = p.r + (w.tol || 0) * p.r + (w.splash ? w.splash * this.H * .18 : 0);
        const dist = Math.hypot(p.x - C.x, p.y - C.y);
        if (dist < r && dist < bdd) { bdd = dist; bi = { dr, p }; }
      }
      if (bi) {
        const head = w.head > 1 && bi.p.y > C.y && (bi.p.y - C.y) < bi.p.r * .45 && bdd < bi.p.r * .55;
        let f = 1; if (w.close) f = bi.dr.dist <= 4.2 ? 1 : .2; if (w.splash && bdd > bi.p.r) f *= .6;
        return { kind: 'drone', dr: bi.dr, head, f, far: !!w.close && f < .35, pos: { x: bi.p.x, y: bi.p.y } };
      }
    }
    return null;
  }

  fire(w, st, now) {
    st.next = now + w.rate * 1000;
    if (w.kind === 'gun') st.ammo--; else this.mana -= w.mana;
    st.heat = clamp(st.heat + (w.heat || 0), 0, 1);
    sfx(w.sfx); buzz(w.id === 'sniper' ? 45 : w.kind === 'magic' ? 22 : 12);
    this.kick = clamp(this.kick + w.recoil, 0, 1.6); this.muzzle = 1; this.pulse = 1;
    const aim = this.aimVideo(w, st), tg = this.resolve(w, aim);
    const C = { x: this.W / 2, y: this.H / 2 };
    const m = this.muz || { x: this.W * .8, y: this.H * .85 };
    const end = tg ? tg.pos : { x: C.x + rnd(-6, 6), y: C.y + rnd(-6, 6) };

    if (w.fx === 'fire') this.fxFire(m, end, tg, w);
    else if (w.fx === 'lightning') this.fxLightning(m, end, tg, w);
    else if (w.fx === 'ice') this.fxIce(m, end, tg, w);
    else this.fxBullet(m, end, tg, w);

    if (tg) {
      const dmg = Math.max(1, Math.round(w.dmg * tg.f * (tg.head ? w.head : 1)));
      if (tg.kind === 'player') { if (tg.id !== 'dummy') this.cb.onClaim({ tid: tg.id, dmg, head: tg.head, w: w.id }); }
      else this.hitDrone(tg.dr, dmg);
      this.hitM = 1; this.hitHead = tg.head; sfx(tg.head ? 'head' : 'hit');
      this.addText(end.x + rnd(-14, 14), end.y - 24, (tg.head ? '★ ' : '') + dmg, tg.head ? '#ffd23b' : '#ffffff', tg.head ? 30 : 24);
      if (tg.far) this.hint('DEMASIADO LEJOS · ACÉRCATE', 900);
    }
    if (st.ammo === 0 && w.kind === 'gun') this.later(() => this.reload(), 220);
  }

  /* ---------- Efectos de arma ---------- */
  fxBullet(m, e, tg, w) {
    this.parts.push({ t: 'tracer', x0: m.x, y0: m.y, x1: e.x, y1: e.y, life: .09, max: .09, col: w.id === 'sniper' ? '#ff8a8a' : '#aef6ff', w: w.id === 'sniper' ? 3.5 : 2 });
    this.parts.push({ t: 'casing', x: m.x + 60, y: m.y + 40, vx: rnd(40, 120), vy: rnd(-260, -140), rot: 0, vr: rnd(-12, 12), life: .7, max: .7 });
    if (tg) this.sparks(e.x, e.y, 10, '#fff0b0');
    else this.sparks(e.x, e.y, 3, '#cfeaff');
  }
  fxFire(m, e, tg) {
    this.parts.push({ t: 'proj', x: m.x, y: m.y, x0: m.x, y0: m.y, x1: e.x, y1: e.y, p: 0, dur: tg ? .2 : .35, hit: !!tg, kind: 'fire' });
  }
  fxIce(m, e, tg) {
    for (let i = 0; i < 4; i++) this.parts.push({ t: 'proj', x: m.x, y: m.y, x0: m.x, y0: m.y, x1: e.x + rnd(-26, 26), y1: e.y + rnd(-26, 26), p: -i * .03, dur: .16, hit: !!tg && i === 0, kind: 'ice' });
  }
  fxLightning(m, e, tg) {
    const main = this.bolt(m.x, m.y, e.x, e.y); this.parts.push({ t: 'bolt', pts: main, life: .22, max: .22, col: '#bfe4ff', w: 4 });
    for (let i = 0; i < 4; i++) {
      const k = main[(2 + Math.random() * (main.length - 4)) | 0], a = rnd(0, TAU), L = rnd(60, 160);
      this.parts.push({ t: 'bolt', pts: this.bolt(k[0], k[1], k[0] + Math.cos(a) * L, k[1] + Math.sin(a) * L), life: .16, max: .16, col: '#6fb8ff', w: 2 });
    }
    this.parts.push({ t: 'glow', x: e.x, y: e.y, r: 120, life: .3, max: .3, col: '110,180,255' });
    this.parts.push({ t: 'ring', x: e.x, y: e.y, r: 10, vr: 520, life: .35, max: .35, col: '150,210,255' });
    this.sparks(e.x, e.y, 18, '#bfe4ff'); this.screenFlash(.35, '#9fd0ff');
    this.screen.classList.remove('shake'); void this.screen.offsetWidth; this.screen.classList.add('shake');
  }
  bolt(x0, y0, x1, y1) {
    const pts = [[x0, y0]], n = 10, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 1; i < n; i++) { const t = i / n, o = (Math.random() - .5) * len * .13 * (1 - Math.abs(t - .5) * .7); pts.push([x0 + dx * t + nx * o, y0 + dy * t + ny * o]); }
    pts.push([x1, y1]); return pts;
  }
  sparks(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(80, 420); this.parts.push({ t: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.15, .45), max: .45, col }); } }
  addText(x, y, s, col, size = 24) { this.parts.push({ t: 'text', x, y, s, col, size, vy: -90, life: .8, max: .8 }); }
  screenFlash(a, col) { const f = this.el.flash; f.style.background = col; f.style.transition = 'none'; f.style.opacity = a; void f.offsetWidth; f.style.transition = 'opacity .35s'; f.style.opacity = 0; }
  explode(x, y, kind) {
    if (kind === 'fire') {
      this.parts.push({ t: 'glow', x, y, r: 150, life: .45, max: .45, col: '255,150,50' });
      this.parts.push({ t: 'ring', x, y, r: 8, vr: 480, life: .4, max: .4, col: '255,170,80' });
      for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), s = rnd(60, 380); this.parts.push({ t: 'ember', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rnd(.4, .9), max: .9, size: rnd(2, 5) }); }
      for (let i = 0; i < 6; i++) this.parts.push({ t: 'smoke', x: x + rnd(-20, 20), y: y + rnd(-20, 20), r: rnd(14, 28), vr: rnd(40, 90), vy: -rnd(20, 60), life: .8, max: .8 });
      this.screenFlash(.25, '#ff9a3a');
    } else {
      this.parts.push({ t: 'glow', x, y, r: 90, life: .35, max: .35, col: '150,230,255' });
      for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), s = rnd(60, 280); this.parts.push({ t: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.2, .5), max: .5, col: '#d8f8ff' }); }
    }
  }

  /* ---------- Modo práctica: drones ---------- */
  spawnDrone() { this.drones.push({ b: rnd(-45, 45), e: rnd(-2, 14), dist: rnd(2.5, 5), a: rnd(0, TAU), sp: rnd(.5, 1.1), hp: 60, hit: 0, fireT: rnd(2.5, 5), dead: false }); }
  /* Proyección mundo → pantalla. b = rumbo (grados, relativo al inicio), e = elevación (grados) */
  focal() {
    const c = this.cover(), half = Math.atan(Math.tan(32 * Math.PI / 180) * c.vw / Math.max(c.vw, c.vh));
    return (c.vw * c.s / 2) / Math.tan(half);
  }
  proj(b, e) {
    const D = Math.PI / 180, rel = wrap(b - (orient.yaw - this.baseYaw)), er = e - orient.pitch, f = this.focal(), z = this.zoom;
    const front = Math.abs(rel) < 80 && Math.abs(er) < 80;
    const x = this.W / 2 + Math.tan(clamp(rel, -80, 80) * D) * f * z, y = this.H / 2 - Math.tan(clamp(er, -80, 80) * D) * f * z;
    return { x, y, f: f * z, rel, er, front, vis: front && x > -80 && x < this.W + 80 && y > -80 && y < this.H + 80 };
  }
  dronePos(d) {
    const b = d.b + 9 * Math.sin(this.t * d.sp + d.a), e = d.e + 4 * Math.sin(this.t * d.sp * 1.3 + d.a);
    const p = this.proj(b, e); p.r = p.f * .17 / d.dist; return p;
  }
  /* Flecha en el borde de la pantalla hacia algo que está fuera de vista */
  edgeArrow(c, p, col, size = 1) {
    const W = this.W, H = this.H, cx = W / 2, cy = H / 2;
    let a = Math.atan2(-p.er, p.rel); if (!p.front && Math.abs(p.rel) >= 80) a = Math.atan2(0, p.rel);
    const m = 34, rx = cx - m, ry = cy - m, k = Math.min(Math.abs(rx / (Math.cos(a) || 1e-6)), Math.abs(ry / (Math.sin(a) || 1e-6)));
    const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k, s = 13 * size, pul = .7 + .3 * Math.sin(this.t * 8);
    c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = pul; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12;
    c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .7, -s * .75); c.lineTo(-s * .3, 0); c.lineTo(-s * .7, s * .75); c.closePath(); c.fill(); c.restore();
  }
  hitDrone(d, dmg) {
    d.hp -= dmg; d.hit = 1;
    if (d.hp <= 0 && !d.dead) {
      d.dead = true; this.pscore++; this.renderScore(); const p = this.dronePos(d); this.explode(p.x, p.y, 'fire'); sfx('kill'); this.killM = 1;
      this.later(() => { this.drones = this.drones.filter(x => x !== d); if (this.running) this.spawnDrone(); }, 900);
    }
  }

  /* ---------- Bucle ---------- */
  frame(now) {
    if (!this.running) return;
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.update(dt, now); this.render(now);
    this.raf = requestAnimationFrame(t => this.frame(t));
  }

  update(dt, now) {
    const w = this.w, st = this.st[this.wi];
    this.mana = Math.min(100, this.mana + 14 * dt);
    for (const s of this.st) s.heat = Math.max(0, s.heat - dt * .9);
    this.kick = Math.max(0, this.kick - dt * 6.5); this.muzzle = Math.max(0, this.muzzle - dt * 14);
    this.swap = Math.max(0, this.swap - dt * 4); this.pulse = Math.max(0, this.pulse - dt * 3);
    if ((this.adsT > 0) !== this.adsCls) { this.adsCls = this.adsT > 0; this.screen.classList.toggle('ads-on', this.adsCls); }
    this.ads += (this.adsT - this.ads) * Math.min(1, dt * 9); if (Math.abs(this.ads - this.adsT) < .004) this.ads = this.adsT; this.adsE = this.ads * this.ads * (3 - 2 * this.ads);
    if (st.pending && now >= st.reloadEnd) { if (st.pending === 'ammo') st.ammo = w.mag; else this.mana = 100; st.pending = null; }
    if (st.pending === 'mana') { const p = clamp((now - st.reloadStart) / (st.reloadEnd - st.reloadStart), 0, 1); this.mana = Math.max(this.mana, st.mana0 + (100 - st.mana0) * p); this.channelFx(w); }
    this.hitM = Math.max(0, this.hitM - dt * 4.5); this.killM = Math.max(0, this.killM - dt * 1.6);
    if (this.held && w.auto) this.tryFire(false);
    if (this.zoom !== this.zoomT) { this.zoom += (this.zoomT - this.zoom) * Math.min(1, dt * 12); if (Math.abs(this.zoom - this.zoomT) < .005) this.zoom = this.zoomT; }
    this.video.style.transform = this.zoom > 1.001 ? `scale(${this.zoom.toFixed(3)})` : '';
    if (this.frozenUntil && now > this.frozenUntil) { this.frozenUntil = 0; this.el.frost.classList.remove('on'); }
    // balanceo por giroscopio + respiración
    const k = this.W * .0026, tx = clamp(-this.gyro.yaw * k, -70, 70), ty = clamp(this.gyro.pitch * k * .8, -50, 50);
    this.sway.x += (tx - this.sway.x) * Math.min(1, dt * 7); this.sway.y += (ty - this.sway.y) * Math.min(1, dt * 7);
    // objetivo bajo la mira (para el color de la mira y la etiqueta LOCK)
    const c = this.cover(), p = this.s2v(this.W / 2, this.H / 2, c);
    this.lockInfo = this.resolve(w, p);
    // práctica
    if (this.mode === 'practice') {
      if (this.phase === 'live') {
        const left = PRACTICE_SECONDS - (now - this.remAt) / 1000;
        if (left <= 0) { this.phase = 'ended'; const sc = this.pscore; this.cb.onPracticeEnd({ score: sc }); return; }
        this.kills = this.pscore;
        for (const d of this.drones) {
          d.hit = Math.max(0, d.hit - dt * 5);
          if (d.dead) continue; d.fireT -= dt;
          if (d.fireT <= 0) { d.fireT = rnd(2.5, 4.5); this.droneShoot(d); }
        }
        if (this.hp < 100 && now - (this.lastHurt || 0) > 3000) this.hp = Math.min(100, this.hp + 8 * dt);
      }
    }
    // partículas
    for (const q of this.parts) {
      q.life -= dt;
      if (q.t === 'spark' || q.t === 'ember') { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.t === 'ember' ? -40 : 520) * dt; q.vx *= .98; }
      else if (q.t === 'casing') { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; q.rot += q.vr * dt; }
      else if (q.t === 'text') q.y += q.vy * dt;
      else if (q.t === 'ring') q.r += q.vr * dt;
      else if (q.t === 'smoke') { q.r += q.vr * dt; q.y += q.vy * dt; }
      else if (q.t === 'proj') {
        q.p += dt / q.dur; if (q.p >= 0 && q.p < 1) { const e = q.p * q.p * (3 - 2 * q.p); q.x = q.x0 + (q.x1 - q.x0) * e; q.y = q.y0 + (q.y1 - q.y0) * e;
          this.parts.push(q.kind === 'fire' ? { t: 'ember', x: q.x, y: q.y, vx: rnd(-40, 40), vy: rnd(-30, 50), life: .35, max: .35, size: rnd(2, 5) } : { t: 'spark', x: q.x, y: q.y, vx: rnd(-20, 20), vy: rnd(-20, 20), life: .25, max: .25, col: '#bff3ff' }); }
        if (q.p >= 1 && !q.done) { q.done = true; q.life = 0; if (q.hit) this.explode(q.x1, q.y1, q.kind); else if (q.kind === 'fire') this.explode(q.x1, q.y1, 'fire'); }
        else if (!q.done) q.life = 1;
      }
    }
    this.parts = this.parts.filter(q => q.life > 0);
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
    this.updateHud(now);
  }

  droneShoot(d) {
    const p = this.dronePos(d); this.parts.push({ t: 'tracer', x0: p.x, y0: p.y, x1: this.W / 2 + rnd(-40, 40), y1: this.H * .9, life: .25, max: .25, col: '#ff5a6a', w: 3 });
    this.later(() => { if (!this.running || this.phase !== 'live') return; this.hp = Math.max(5, this.hp - 9); this.lastHurt = performance.now(); this.onHurt({ dmg: 9 }); }, 260);
  }

  /* ---------- HUD (DOM) ---------- */
  updateHud(now) {
    const E = this.el, w = this.w, st = this.st[this.wi], hp = Math.round(this.hp);
    if (hp !== this.lastHp) { E.hp.textContent = hp; E.hpArc.style.strokeDashoffset = (326.7 * (1 - clamp(hp, 0, 100) / 100)).toFixed(1); E.hpWrap.className = 'hp-wrap' + (hp <= 30 ? ' low' : hp <= 60 ? ' mid' : ''); this.lastHp = hp; if (hp <= 30 && this.alive) E.hurt.classList.add('low'); else if (this.alive) E.hurt.classList.remove('low'); }
    E.kills.textContent = this.mode === 'practice' ? this.pscore : this.kills; E.deaths.textContent = this.deaths;
    const reloading = now < st.reloadEnd;
    if (w.kind === 'gun') {
      E.mana.style.display = 'none'; E.mag.textContent = st.ammo; E.res.textContent = '/ ' + w.mag; E.ammo.classList.toggle('empty', st.ammo === 0);
    } else {
      E.mana.style.display = 'block'; const ch = Math.floor(this.mana / w.mana); E.mag.textContent = ch; E.res.textContent = 'CARGAS'; E.manabar.style.width = this.mana.toFixed(0) + '%'; E.ammo.classList.toggle('empty', ch === 0);
    }
    E.reload.classList.toggle('on', reloading);
    if (reloading) E.reload.firstElementChild.style.width = (100 * (now - st.reloadStart) / (st.reloadEnd - st.reloadStart)).toFixed(0) + '%';
    // tiempo
    let left = this.remaining;
    if (this.phase === 'live' || this.mode === 'practice') left = Math.max(0, this.mode === 'practice' ? PRACTICE_SECONDS - (this.phase === 'live' ? (now - this.remAt) / 1000 : 0) : this.remaining - (now - this.remAt) / 1000);
    const s = Math.ceil(left), txt = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (txt !== this.lastTime) { E.time.textContent = txt; E.timeBox.classList.toggle('warn', s <= 30 && s > 0); this.lastTime = txt; }
  }
  renderScore() {
    const E = this.el;
    if (this.mode === 'practice') { E.score.innerHTML = `<div class="chip me" style="--c:#00e5ff"><i></i>PUNTOS<em>${this.pscore}</em></div>`; return; }
    const list = [...this.roster.values()].sort((a, b) => b.kills - a.kills);
    E.score.innerHTML = list.map(p => `<div class="chip${p.id === this.me.id ? ' me' : ''}${p.alive ? '' : ' dead'}" style="--c:${colorById(p.color).hex}"><i></i>${p.name}<em>${p.kills}</em></div>`).join('');
  }
  banner(t, cls = '') { const b = this.el.banner; b.className = 'banner'; b.textContent = t; void b.offsetWidth; b.className = 'banner show ' + cls; }
  hint(t, ms = 2500) { this.el.hint.textContent = t; clearTimeout(this._ht); if (ms) this._ht = setTimeout(() => { this.el.hint.textContent = ''; }, ms); }

  /* ---------- Dibujo en canvas ---------- */
  render(now) {
    const c = this.ctx, W = this.W, H = this.H, C = { x: W / 2, y: H / 2 }; c.clearRect(0, 0, W, H);
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (this.adsE > .02 && !(this.w.zoom && this.zoom > 1.4)) {     // túnel al apuntar
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.max(W, H) * .72);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${(.55 * this.adsE).toFixed(3)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    this.drawDets(c, now); this.drawDrones(c);
    this.drawParts(c, 'under');
    this.drawWeapon(c, now);
    this.drawParts(c, 'over');
    if (this.w.zoom && this.zoom > 1.4) this.drawScope(c); else this.drawCross(c, C);
    this.drawMarkers(c, C);
  }

  drawDets(c, now) {
    const cv = this.cover(), lock = this.lockInfo && this.lockInfo.kind === 'player' ? this.lockInfo.d : null;
    for (const d of this.dets) {
      const age = now - d.t; if (age > 600) continue;
      const a = this.v2s(d.x, d.y, cv), b = this.v2s(d.x + d.w, d.y + d.h, cv), x = a.x, y = a.y, w = b.x - a.x, h = b.y - a.y;
      const locked = d === lock, who = d.who;
      const col = locked ? '#ff3b4e' : who ? colorById(who.color).hex : 'rgba(255,255,255,.55)';
      c.globalAlpha = clamp(1 - (age - 300) / 300, .25, 1); c.strokeStyle = col; c.lineWidth = locked ? 3.5 : 2.2; c.shadowColor = col; c.shadowBlur = locked ? 16 : 8;
      const L = Math.min(w, h) * .2; if (!who) c.setLineDash([6, 6]);
      c.beginPath();
      c.moveTo(x, y + L); c.lineTo(x, y); c.lineTo(x + L, y); c.moveTo(x + w - L, y); c.lineTo(x + w, y); c.lineTo(x + w, y + L);
      c.moveTo(x + w, y + h - L); c.lineTo(x + w, y + h); c.lineTo(x + w - L, y + h); c.moveTo(x + L, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h - L);
      c.stroke(); c.setLineDash([]); c.shadowBlur = 0;
      if (locked) { c.globalAlpha *= .12 + .1 * Math.sin(now / 60); c.fillStyle = '#ff3b4e'; c.fillRect(x, y, w, h); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,60,80,.8)'; c.lineWidth = 1.5; c.strokeRect(x + w * .34, y + h * .015, w * .32, h * .2); }
      // etiqueta
      c.globalAlpha = clamp(1 - (age - 300) / 300, .3, 1);
      const ph = this.roster.get(who && who.id), hpv = ph ? ph.hp : 100, dist = (1.83 / Math.max(.05, d.h / cv.vh)).toFixed(1);
      c.font = '800 13px Rajdhani,system-ui,sans-serif'; c.textBaseline = 'bottom';
      const label = (who ? who.name : 'SIN ID') + '  ' + dist + ' M', tw = c.measureText(label).width + 16, lx = x, ly = y - 12;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(lx, ly - 18, tw, 18); c.fillStyle = col; c.fillRect(lx, ly - 18, 3, 18);
      c.fillStyle = '#fff'; c.fillText(label, lx + 9, ly - 3);
      if (who && who.id !== 'dummy') { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(lx, ly, Math.max(60, tw), 5); c.fillStyle = hpv > 60 ? '#37e07a' : hpv > 30 ? '#ffb020' : '#ff3b4e'; c.fillRect(lx, ly, Math.max(60, tw) * hpv / 100, 5); }
      c.globalAlpha = 1;
    }
  }

  drawDrones(c) {
    if (this.mode !== 'practice') return;
    for (const d of this.drones) {
      if (d.dead) continue; const p = this.dronePos(d), r = p.r;
      if (!p.vis) { this.edgeArrow(c, p, '#ff3b5a'); continue; }
      c.save(); c.translate(p.x, p.y);
      const glowc = d.hit > 0 ? '255,255,255' : '255,60,90';
      const g = c.createRadialGradient(0, 0, r * .2, 0, 0, r * 2); g.addColorStop(0, `rgba(${glowc},.5)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
      c.rotate(this.t * .8 + d.a);
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
      c.fillStyle = d.hit > 0 ? '#ffffff' : '#1a2030'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#ff3b5a'; c.stroke();
      c.rotate(-(this.t * .8 + d.a) * 2);
      c.beginPath(); c.arc(0, 0, r * .42, 0, TAU); c.fillStyle = '#ff2d55'; c.shadowColor = '#ff2d55'; c.shadowBlur = 14; c.fill(); c.shadowBlur = 0;
      c.restore();
      // barra de vida
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(p.x - r, p.y - r - 14, r * 2, 5); c.fillStyle = '#ff5a6a'; c.fillRect(p.x - r, p.y - r - 14, r * 2 * clamp(d.hp / 60, 0, 1), 5);
    }
  }

  drawParts(c, layer) {
    for (const q of this.parts) {
      const k = clamp(q.life / q.max, 0, 1);
      switch (q.t) {
        case 'tracer': if (layer !== 'over') break; c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.strokeStyle = q.col; c.lineWidth = q.w; c.shadowColor = q.col; c.shadowBlur = 10;
          c.beginPath(); c.moveTo(q.x0, q.y0); c.lineTo(q.x0 + (q.x1 - q.x0) * (1 - k * .15), q.y0 + (q.y1 - q.y0) * (1 - k * .15)); c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; break;
        case 'spark': if (layer !== 'over') break; c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.strokeStyle = q.col; c.lineWidth = 2;
          c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .03, q.y - q.vy * .03); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; break;
        case 'ember': if (layer !== 'over') break; c.globalCompositeOperation = 'lighter'; c.globalAlpha = k;
          c.fillStyle = k > .5 ? '#ffd27a' : '#ff6a1a'; c.beginPath(); c.arc(q.x, q.y, q.size * (.4 + k * .6), 0, TAU); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; break;
        case 'smoke': if (layer !== 'under') break; c.globalAlpha = k * .35; c.fillStyle = '#2a1f1a'; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); c.globalAlpha = 1; break;
        case 'glow': if (layer !== 'over') break; { const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r); g.addColorStop(0, `rgba(${q.col},${.8 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } break;
        case 'ring': if (layer !== 'over') break; c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.strokeStyle = `rgb(${q.col})`; c.lineWidth = 4 * k + 1; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; break;
        case 'bolt': if (layer !== 'over') break; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, k * 1.6); c.shadowColor = q.col; c.shadowBlur = 18;
          c.strokeStyle = q.col; c.lineWidth = q.w * 2.2; c.beginPath(); q.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = q.w * .7; c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; break;
        case 'casing': if (layer !== 'over') break; c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.globalAlpha = k; c.fillStyle = '#d9b25a'; c.fillRect(-4, -1.6, 8, 3.2); c.restore(); c.globalAlpha = 1; break;
        case 'text': if (layer !== 'over') break; c.globalAlpha = Math.min(1, k * 1.8); c.font = `800 ${q.size}px Rajdhani,system-ui,sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(q.s, q.x, q.y); c.fillStyle = q.col; c.fillText(q.s, q.x, q.y); c.textAlign = 'start'; c.globalAlpha = 1; break;
        case 'proj': if (layer !== 'over' || q.p < 0 || q.p >= 1) break; c.globalCompositeOperation = 'lighter';
          if (q.kind === 'fire') { const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, 34); g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(.3, 'rgba(255,170,60,.9)'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, 34, 0, TAU); c.fill(); }
          else { c.strokeStyle = '#c8f6ff'; c.lineWidth = 3; c.shadowColor = '#7fe7ff'; c.shadowBlur = 12; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - (q.x1 - q.x0) * .12, q.y - (q.y1 - q.y0) * .12); c.stroke(); c.shadowBlur = 0; }
          c.globalCompositeOperation = 'source-over'; break;
      }
    }
  }

  /* Recarga por piezas: p = progreso 0..1 */
  magAnim(rp) {
    if (rp < .12) return { dx: 0, dy: 0, rot: 0, a: 1 };
    if (rp < .34) { const q = (rp - .12) / .22; return { dx: 34 * q, dy: 200 * q * q, rot: .8 * q, a: 1 - q * q * .7 }; }   // el cargador cae
    if (rp < .46) return { dx: 0, dy: 0, rot: 0, a: 0 };
    if (rp < .64) { const q = (rp - .46) / .18, k = 1 - Math.pow(1 - q, 3); return { dx: (1 - k) * 60, dy: (1 - k) * 210, rot: (1 - k) * -.35, a: Math.min(1, q * 5) }; } // entra el nuevo
    return { dx: 0, dy: 0, rot: 0, a: 1 };
  }
  rackAnim(rp) { return rp > .8 && rp < .95 ? Math.sin(Math.PI * (rp - .8) / .15) : 0; }      // corredera / cerrojo
  layer(c, l, dx, dy, rot, a) {
    const cx = l.bx + l.bw / 2, cy = l.by + l.bh / 2;
    c.save(); c.globalAlpha *= a; c.translate(cx + dx, cy + dy); if (rot) c.rotate(rot); c.drawImage(l.cv, -l.bw / 2, -l.bh / 2, l.bw, l.bh); c.restore();
  }

  /* ---------- Viewmodel IA en primera persona ---------- */
  drawPose(c, p, fx, fy, k, a) {
    if (a <= .01) return; const [bx, by, bw, bh] = p.box;
    c.globalAlpha = a; c.drawImage(p.img, fx + bx * k, fy + by * k, bw * k, bh * k);
  }
  drawFP(c, now, fp) {
    const w = this.w, W = this.W, H = this.H, st = this.st[this.wi], t = this.t, e = this.adsE, gun = w.kind === 'gun';
    const k = Math.min(Math.max(W / 1280, H / 720), W / 700) * (gun ? 1 : .78);
    const rp = now < st.reloadEnd ? clamp((now - st.reloadStart) / (st.reloadEnd - st.reloadStart), 0, 1) : -1;
    const env = rp < 0 ? 0 : sm(0, .14, rp) - sm(.84, 1, rp), bump = rp > .55 && rp < .7 ? Math.sin(Math.PI * (rp - .55) / .15) : 0;
    const ke = 1 - .7 * e, kk = this.kick * (1 - .55 * e);
    let ox = this.sway.x * ke + Math.sin(t * 1.5) * 3 * ke, oy = this.sway.y * ke + Math.cos(t * 1.1) * 3 * ke + this.swap * this.swap * H * .7;
    let rot = -kk * .17 * (w.recoil > 1 ? 1.15 : 1), sc = 1 + kk * .07;   // retroceso: el cañón sube y el arma golpea hacia atrás
    if (gun) { ox += kk * 30 * k; oy += kk * 46 * k; } else { ox -= kk * 46 * k; oy -= kk * 30 * k; sc += kk * .05; rot = kk * .1; }
    if (!this.alive) oy += H * .8;
    if (this.frozen()) ox += Math.sin(t * 60) * 2;
    if (!gun) oy += Math.sin(t * 2.2) * 5 * k;
    const hip = fp.hip, ads = fp.ads, rel = fp.rel;
    if (rp >= 0 && !rel) {                 // recarga sin pose propia: el arma baja y se inclina
      if (gun) { oy += env * H * .42 + bump * 10; rot += env * .32; } else { oy -= env * 18 * k; rot -= env * .06; }
    }
    if (rp >= 0 && rel) oy += env * H * .04 + bump * 14 * k;
    const port = H > W, tH = gun ? (port ? { x: W * .4, y: H * .7 } : { x: W * .6, y: H * .62 }) : (port ? { x: W * .7, y: H * .55 } : { x: W * .76, y: H * .45 });
    const H0 = { x: tH.x - hip.m[0] * k, y: tH.y - hip.m[1] * k };
    const hide = w.zoom ? clamp((this.zoom - 1.05) / .35, 0, 1) : 0;
    const RX = W * .56 - 640 * k, RY = H - 640 * k;   // pose de recarga: manos y cargador a la vista
    c.save(); c.translate(W + ox, H + oy); c.rotate(rot); c.scale(sc, sc); c.translate(-W, -H);
    c.imageSmoothingQuality = 'high';
    let mz;                                      // boca del cañón en pantalla (antes de rotar)
    if (ads) {
      const hs = { x: H0.x + hip.s[0] * k, y: H0.y + hip.s[1] * k }, d = { x: W / 2 - hs.x, y: H / 2 - hs.y };
      const kA = Math.max(k, (H / 2 + 4) / (720 - ads.s[1]));   // en vertical, que las manos lleguen al borde
      const A0 = { x: W / 2 - ads.s[0] * kA, y: H / 2 - ads.s[1] * kA };
      const aH = (1 - sm(.35, .75, e)) * (1 - hide), aA = sm(.25, .65, e) * (1 - hide);
      const hx = H0.x + d.x * e, hy = H0.y + d.y * e, ax = A0.x - d.x * (1 - e), ay = A0.y - d.y * (1 - e);
      const relA = rel ? sm(.1, .24, rp) - sm(.8, .94, rp) : 0;
      this.drawPose(c, hip, hx, hy, k, aH * (1 - relA));
      if (rel) this.drawPose(c, rel, RX, RY, k, relA * (1 - hide));
      this.drawPose(c, ads, ax, ay, kA, aA);
      const q = sm(.3, .7, e); mz = { x: (hx + hip.m[0] * k) * (1 - q) + (ax + ads.m[0] * kA) * q, y: (hy + hip.m[1] * k) * (1 - q) + (ay + ads.m[1] * kA) * q };
    } else {
      const tA = gun ? { x: W * .52, y: H * .56 } : { x: W * .64, y: H * .44 };
      const fx = H0.x + (tA.x - tH.x) * e, fy = H0.y + (tA.y - tH.y) * e;
      const relA = rel && rp >= 0 ? sm(.1, .24, rp) - sm(.8, .94, rp) : 0;
      this.drawPose(c, hip, fx, fy, k, (1 - relA) * (1 - hide));
      if (rel) this.drawPose(c, rel, RX, RY, k, relA * (1 - hide));
      mz = rel && relA > .5 ? { x: RX + rel.m[0] * k, y: RY + rel.m[1] * k } : { x: fx + hip.m[0] * k, y: fy + hip.m[1] * k };
    }
    const tr = c.getTransform(), mp = tr.transformPoint(mz); this.muz = { x: mp.x / this.dpr, y: mp.y / this.dpr };
    c.restore();
    // brillos: orbe, canalización y destello del cañón
    c.save(); c.globalAlpha = 1 - hide; c.globalCompositeOperation = 'lighter';
    const m = this.muz, ch = rp >= 0 && !gun ? env : 0, s = k * 1.1;
    if (!gun) {
      const rad = (40 + this.pulse * 70 + ch * 90 + Math.sin(t * 5) * 6) * s, col = w.id === 'staff' ? '255,150,50' : w.id === 'mace' ? '110,180,255' : '150,230,255';
      const g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, rad); g.addColorStop(0, `rgba(${col},${.45 + ch * .4})`); g.addColorStop(.4, `rgba(${col},.2)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, rad, 0, TAU); c.fill();
      if (w.id === 'mace' && Math.random() < .35 + ch * .5) { const a = rnd(0, TAU), Ln = rnd(60, 110) * s; c.strokeStyle = '#cfe8ff'; c.lineWidth = 1.6; c.shadowColor = '#6fb8ff'; c.shadowBlur = 8; c.beginPath(); (this.bolt(m.x, m.y, m.x + Math.cos(a) * Ln, m.y + Math.sin(a) * Ln)).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.shadowBlur = 0; }
    }
    if (this.muzzle > .05 && gun) {
      const q = this.muzzle, Rr = (w.id === 'sniper' ? 120 : w.id === 'rifle' ? 80 : 90) * s * q * (1 - .4 * e);
      const g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, Rr * 1.4); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.3, 'rgba(255,200,90,.8)'); g.addColorStop(1, 'rgba(255,100,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, Rr * 1.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,240,200,.95)';
      const dir = Math.atan2(H * .5 - m.y, W * .5 - m.x);
      for (let i = 0; i < 6; i++) { const a = dir + rnd(-1.1, 1.1), Ln = Rr * rnd(.8, 1.9); c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + Math.cos(a - .09) * Ln * .35, m.y + Math.sin(a - .09) * Ln * .35); c.lineTo(m.x + Math.cos(a) * Ln, m.y + Math.sin(a) * Ln); c.lineTo(m.x + Math.cos(a + .09) * Ln * .35, m.y + Math.sin(a + .09) * Ln * .35); c.closePath(); c.fill(); }
    }
    c.restore();
  }

  drawWeapon(c, now) {
    { const fp = getFP(this.w.id); if (fp) return this.drawFP(c, now, fp); }
    const w = this.w, W = this.W, H = this.H, art = getArt(w.id), st = this.st[this.wi], t = this.t, e = this.adsE;
    const s0 = art.img ? (w.kind === 'magic' ? Math.min(W * .72 / art.w, H * .74 / art.h, 1.6) : Math.min(W * .62 / art.w, H * .5 / art.h, 1.4)) : Math.min(W * .98 / art.w, H * .42 / art.h, 1.1);
    const rp = now < st.reloadEnd ? clamp((now - st.reloadStart) / (st.reloadEnd - st.reloadStart), 0, 1) : -1;
    const env = rp < 0 ? 0 : sm(0, .12, rp) - sm(.9, 1, rp), bump = rp > .62 && rp < .74 ? Math.sin(Math.PI * (rp - .62) / .12) : 0, k = 1 - .7 * e;
    // pose de cadera
    let ox = this.sway.x * k + Math.sin(t * 1.5) * 3 * s0, oy = this.sway.y * k + Math.cos(t * 1.1) * 3 * s0 + this.swap * this.swap * 220 * s0;
    let rot = .09 + this.kick * .045 * (w.recoil > 1 ? 1.3 : 1);
    ox += this.kick * 20 * s0 * (1 - .5 * e); oy += this.kick * 14 * s0 * (1 - .5 * e);
    if (rp >= 0) {
      if (w.kind === 'gun') { oy += -env * H * .13 + bump * 14 * s0; ox -= env * W * .13; rot += env * .30 - bump * .05; }
      else { oy -= env * 40 * s0; rot += env * .22; }
    }
    if (!this.alive) oy += 260 * s0;
    if (this.frozen()) ox += Math.sin(t * 60) * 2;
    if (w.kind === 'magic') oy += Math.sin(t * 2.2) * 5 * s0;
    const hip = { s: s0, rot, ax: W + 26 * s0 + ox, ay: H + 10 * s0 + oy };
    // pose apuntando: la mira del arma queda alineada con el centro de la pantalla
    const s2 = s0 * (art.img ? (w.kind === 'gun' ? .9 : 1) : 1.18), rot2 = this.kick * .03;
    const tg = art.img ? (w.kind === 'gun' ? { x: W / 2, y: H * .6 } : { x: W * .66, y: H * .56 }) : (w.kind === 'gun' ? { x: W / 2, y: H * .80 } : { x: W / 2, y: H * .68 });
    const dx = (art.sx - art.w) * s2, dy = (art.sy - art.h) * s2, cs = Math.cos(rot2), sn = Math.sin(rot2);
    const ads = { s: s2, rot: rot2, ax: tg.x - (dx * cs - dy * sn) + ox, ay: tg.y - (dx * sn + dy * cs) + oy };
    const s = hip.s + (ads.s - hip.s) * e, R = hip.rot + (ads.rot - hip.rot) * e, ax = hip.ax + (ads.ax - hip.ax) * e, ay = hip.ay + (ads.ay - hip.ay) * e;
    const hide = w.zoom ? clamp((this.zoom - 1.05) / .35, 0, 1) : 0;

    c.save(); c.globalAlpha = 1 - hide;
    c.translate(ax, ay); c.rotate(R); c.scale(s, s); c.translate(-art.w, -art.h);
    c.drawImage(art.cv, 0, 0, art.w, art.h);
    if (art.layers) {
      const L = art.layers, mg = rp < 0 ? null : this.magAnim(rp), rk = rp < 0 ? 0 : this.rackAnim(rp), rc = RACK[w.id] || { dx: 0, dy: 0 };
      if (!mg || mg.a > .01) this.layer(c, L.mag, mg ? mg.dx : 0, mg ? mg.dy : 0, mg ? mg.rot : 0, mg ? mg.a : 1);
      if (L.rack) this.layer(c, L.rack, rc.dx * rk, rc.dy * rk, 0, 1);
      if (L.front) this.layer(c, L.front, 0, 0, 0, 1);
    }
    const tr = c.getTransform(), mp = tr.transformPoint({ x: art.mx, y: art.my }), sp = tr.transformPoint({ x: art.sx, y: art.sy });
    this.muz = { x: mp.x / this.dpr, y: mp.y / this.dpr }; const sight = { x: sp.x / this.dpr, y: sp.y / this.dpr };
    c.restore();

    // brillos: orbe, canalización, mira, destello del cañón
    c.save(); c.globalAlpha = 1 - hide; c.globalCompositeOperation = 'lighter';
    const m = this.muz, ch = rp >= 0 && w.kind === 'magic' ? env : 0;
    if (art.orb) {
      const rad = (50 + this.pulse * 60 + ch * 80 + Math.sin(t * 5) * 6) * s * 1.2, col = w.id === 'staff' ? '255,150,50' : w.id === 'mace' ? '110,180,255' : '150,230,255';
      const g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, rad); g.addColorStop(0, `rgba(${col},.85)`); g.addColorStop(.4, `rgba(${col},.35)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, rad, 0, TAU); c.fill();
      if (w.id === 'mace' && Math.random() < .5 + ch * .4) { const a = rnd(0, TAU), Ln = rnd(30, 60) * s; c.strokeStyle = '#cfe8ff'; c.lineWidth = 1.5; c.shadowColor = '#6fb8ff'; c.shadowBlur = 8; c.beginPath(); (this.bolt(m.x, m.y, m.x + Math.cos(a) * Ln, m.y + Math.sin(a) * Ln)).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.shadowBlur = 0; }
    }
    if (e > .02 && w.kind === 'gun' && !w.zoom) {                  // punto de mira iluminado
      const col = w.id === 'rifle' ? '0,229,255' : '125,255,154', r = 30 * s * e + 4;
      const g = c.createRadialGradient(sight.x, sight.y, 0, sight.x, sight.y, r); g.addColorStop(0, `rgba(${col},${.9 * e})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(sight.x, sight.y, r, 0, TAU); c.fill();
    }
    if (this.muzzle > .05 && w.kind === 'gun') {
      const kk = this.muzzle, Rr = (w.id === 'sniper' ? 110 : w.id === 'rifle' ? 62 : 80) * s * kk;
      const g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, Rr * 1.4); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.3, 'rgba(255,200,90,.8)'); g.addColorStop(1, 'rgba(255,100,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, Rr * 1.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,240,200,.95)';
      for (let i = 0; i < 6; i++) { const a = Math.PI + rnd(-1.0, 1.0), Ln = Rr * rnd(.9, 2.1); c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + Math.cos(a - .09) * Ln * .35, m.y + Math.sin(a - .09) * Ln * .35); c.lineTo(m.x + Math.cos(a) * Ln, m.y + Math.sin(a) * Ln); c.lineTo(m.x + Math.cos(a + .09) * Ln * .35, m.y + Math.sin(a + .09) * Ln * .35); c.closePath(); c.fill(); }
    }
    c.restore();
  }

  drawCross(c, C) {
    const w = this.w, st = this.st[this.wi], li = this.lockInfo, lock = !!li && li.kind !== undefined;
    const col = lock ? '#ff3b4e' : w.color, spread = (w.spread || .01) * 1.2 * Math.min(this.W, this.H) * 1.6 * (1 + st.heat * 2.5) * (1 - .65 * this.adsE), gap = 7 + spread + this.kick * 9;
    c.save(); c.translate(C.x, C.y); c.strokeStyle = col; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 8; c.lineWidth = 2.4;
    const t = this.t;
    if (w.id === 'staff') {
      c.rotate(t * .8); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 22 + gap * .3, i * 2.1 + .3, i * 2.1 + 1.5); c.stroke(); }
      c.rotate(-t * 1.6); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.stroke();
    } else if (w.id === 'mace') {
      c.lineWidth = 3; const a = 34; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * a, -a); c.lineTo(sx * (a + 12), -a); c.lineTo(sx * (a + 12), a); c.lineTo(sx * a, a); c.stroke(); }
      c.beginPath(); c.moveTo(4, -14); c.lineTo(-6, 2); c.lineTo(2, 2); c.lineTo(-4, 16); c.lineTo(8, -2); c.lineTo(0, -2); c.closePath(); c.fill();
    } else if (w.id === 'wand') {
      for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU + t * .5); c.beginPath(); c.moveTo(0, -(gap + 3)); c.lineTo(0, -(gap + 13)); c.stroke(); c.restore(); }
      c.beginPath(); c.arc(0, 0, 1.8, 0, TAU); c.fill();
    } else {
      const L = 11; c.beginPath(); c.moveTo(-gap - L, 0); c.lineTo(-gap, 0); c.moveTo(gap, 0); c.lineTo(gap + L, 0); c.moveTo(0, gap); c.lineTo(0, gap + L); c.moveTo(0, -gap - L * .5); c.lineTo(0, -gap); c.stroke();
      c.beginPath(); c.arc(0, 0, 1.8, 0, TAU); c.fill();
      if (lock) { c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, gap + 14 + Math.sin(t * 14) * 2, 0, TAU); c.stroke(); }
    }
    c.restore();
    if (lock && li.kind === 'player' && li.who) {
      c.save(); c.font = '800 13px Rajdhani,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ff6b7a'; c.shadowColor = '#000'; c.shadowBlur = 6;
      c.fillText(li.head ? '▼ CABEZA' : 'LOCK · ' + li.who.name, C.x, C.y + 54); c.restore();
    }
  }

  drawScope(c) {
    const W = this.W, H = this.H, C = { x: W / 2, y: H / 2 }, R = Math.min(W, H) * .46, a = clamp((this.zoom - 1.4) / 1, 0, 1);
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(0,0,0,.94)'; c.beginPath(); c.rect(0, 0, W, H); c.arc(C.x, C.y, R, 0, TAU, true); c.fill('evenodd');
    c.strokeStyle = '#05070a'; c.lineWidth = 8; c.beginPath(); c.arc(C.x, C.y, R, 0, TAU); c.stroke();
    c.strokeStyle = this.lockInfo ? '#ff3b4e' : 'rgba(255,255,255,.85)'; c.lineWidth = 1.4; c.shadowColor = '#000'; c.shadowBlur = 3;
    c.beginPath(); c.moveTo(C.x - R, C.y); c.lineTo(C.x - 14, C.y); c.moveTo(C.x + 14, C.y); c.lineTo(C.x + R, C.y); c.moveTo(C.x, C.y - R); c.lineTo(C.x, C.y - 14); c.moveTo(C.x, C.y + 14); c.lineTo(C.x, C.y + R); c.stroke();
    c.lineWidth = 3; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(C.x + s * R * .45, C.y); c.lineTo(C.x + s * R * .98, C.y); c.moveTo(C.x, C.y + s * R * .45); c.lineTo(C.x, C.y + s * R * .98); } c.stroke();
    for (let i = 1; i <= 5; i++) { c.fillStyle = 'rgba(255,255,255,.85)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(C.x + s * i * 26, C.y, 1.8, 0, TAU); c.arc(C.x, C.y + s * i * 26, 1.8, 0, TAU); c.fill(); } }
    c.fillStyle = '#ff3b4e'; c.beginPath(); c.arc(C.x, C.y, 2.2, 0, TAU); c.fill();
    c.font = '800 12px Rajdhani,system-ui,sans-serif'; c.fillStyle = '#9fd9ea'; c.fillText(this.zoom.toFixed(1) + 'X', C.x + R * .55, C.y + R * .62);
    c.restore();
  }

  drawMarkers(c, C) {
    if (this.hitM > .02) {
      const k = this.hitM, d = 10 + (1 - k) * 12, col = this.hitHead ? '#ff3b4e' : '#ffffff';
      c.save(); c.translate(C.x, C.y); c.strokeStyle = col; c.globalAlpha = k; c.lineWidth = 3; c.shadowColor = col; c.shadowBlur = 8;
      c.beginPath(); for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.moveTo(sx * d, sy * d); c.lineTo(sx * (d + 9), sy * (d + 9)); } c.stroke(); c.restore();
    }
    if (this.killM > .02) {
      const k = this.killM, d = 22 + (1 - k) * 26; c.save(); c.translate(C.x, C.y); c.strokeStyle = '#ff3b4e'; c.globalAlpha = Math.min(1, k * 1.4); c.lineWidth = 5; c.shadowColor = '#ff3b4e'; c.shadowBlur = 14;
      c.beginPath(); for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.moveTo(sx * d, sy * d); c.lineTo(sx * (d + 16), sy * (d + 16)); } c.stroke(); c.restore();
    }
  }
}
