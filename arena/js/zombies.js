/* Zombis en realidad aumentada (lado del celular).
   El anfitrión decide cuántos hay, su vida, su distancia y a quién persiguen.
   Cada celular dibuja solo los zombis que lo persiguen a él, anclados al mundo con la orientación del teléfono. */
import { ZTYPES } from './host.js';

const ART = { walker: ['walker_0', 'walker_1'], runner: ['runner_0', 'runner_1'], brute: ['brute_0', 'brute_1'] };
const HEIGHT = { walker: 1.78, runner: 1.72, brute: 2.35 };     // metros
const EYE = 1.45;                                             // altura de la cámara
const imgs = {};
let loaded = false;
export function loadZombieArt() {
  if (loaded) return; loaded = true;
  for (const [ty, list] of Object.entries(ART)) {
    imgs[ty] = list.map(n => { const i = new Image(); i.decoding = 'async'; i.src = `assets/zombies/${n}.webp`; return i; });
  }
}
const ready = i => i && i.complete && i.naturalWidth > 0;
function frameImg(ty, f) {
  const l = imgs[ty] || imgs.walker; if (!l) return null;
  const a = l[f % l.length]; if (ready(a)) return a;
  const b = l.find(ready); if (b) return b;
  const w = imgs.walker && imgs.walker.find(ready); return w || null;   // el brute usa al walker si aún no carga
}

const TAU = Math.PI * 2, D = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

/* Sincroniza con la foto del anfitrión: zs = [[id, ty, tg, b, d, hp, max, stun, atk], ...] */
export function zSync(g, zs) {
  const seen = new Set();
  for (const r of zs || []) {
    const [id, ty, tg, b, d, hp, mx, stun, atk] = r; seen.add(id);
    let z = g.zmap.get(id);
    if (!z) { z = { id, ty, b, dd: d + .4, ph: rnd(0, 2), hitT: 0, dying: 0, kick: 0, spawn: 1 }; g.zmap.set(id, z); }
    Object.assign(z, { ty, tg, b, d, hp, mx, stun: !!stun, atk: !!atk });
  }
  for (const z of g.zmap.values()) if (!seen.has(z.id) && !z.dying) z.dying = .001;
}
export function zKill(g, id, head) {
  const z = g.zmap.get(id); if (z && !z.dying) { z.dying = .001; z.head = head; }
}

export function zUpdate(g, dt) {
  for (const z of g.zmap.values()) {
    const T = ZTYPES[z.ty] || ZTYPES.walker;
    if (z.dying) { z.dying += dt; if (z.dying > 1.1) g.zmap.delete(z.id); continue; }
    if (!z.stun && !z.atk) { z.dd = Math.max(1, Math.max(z.d - .25, z.dd - T.v * dt)); z.ph += dt * (z.ty === 'runner' ? 3.4 : z.ty === 'brute' ? 1.3 : 1.9); }
    z.dd += (z.d - z.dd) * Math.min(1, dt * 1.5);
    z.hitT = Math.max(0, z.hitT - dt * 4); z.kick = Math.max(0, z.kick - dt * 3); z.spawn = Math.max(0, z.spawn - dt * 1.5);
  }
}

/* Rectángulo en pantalla del zombi (null si está fuera de vista) */
export function zRect(g, z) {
  const Hm = HEIGHT[z.ty] || 1.75, dd = z.dd + z.kick * .25;
  const feet = g.proj(z.b, -Math.atan(EYE / dd) / D), head = g.proj(z.b, Math.atan((Hm - EYE) / dd) / D);
  const img = frameImg(z.ty, 0), asp = img ? img.naturalWidth / img.naturalHeight : .42;
  const h = feet.y - head.y, w = h * asp;
  return { x: feet.x - w / 2, y: head.y, w, h, feet, head, vis: feet.front && feet.x + w / 2 > 0 && feet.x - w / 2 < g.W, p: feet };
}

export function zDraw(g, c) {
  const me = g.me.id, list = [...g.zmap.values()].filter(z => z.tg === me || z.dying).sort((a, b) => b.dd - a.dd);
  for (const z of list) {
    const R = zRect(g, z);
    if (!R.vis) { if (!z.dying) g.edgeArrow(c, { rel: R.feet.rel, er: 0, front: R.feet.front }, z.dd < 2.5 ? '#ff2a3a' : '#ff8a3a', z.dd < 2.5 ? 1.5 : 1); continue; }
    const f = Math.floor(z.ph) % 2, img = frameImg(z.ty, f);
    const bob = Math.abs(Math.sin(z.ph * Math.PI)) * R.h * .012, tilt = Math.sin(z.ph * Math.PI) * .035;
    let a = 1 - z.spawn * .9, rot = tilt, sy = 1, sx = 1, ox = 0, oy = -bob;
    if (z.atk && !z.dying) { const p = Math.max(0, Math.sin(g.t * 7.5 + z.id)); sx = sy = 1 + p * .07; ox = Math.sin(g.t * 40) * 3; rot += p * .05; }
    if (z.stun && !z.dying) { rot = Math.sin(g.t * 9 + z.id) * .09; }
    if (z.dying) { const k = clamp(z.dying / 1.0, 0, 1); rot = (z.head ? -1 : 1) * k * k * 1.3; oy = k * R.h * .35; a = 1 - k * k; sy = 1 - k * .25; }
    // sombra en el piso
    c.save(); c.globalAlpha = .45 * a; c.fillStyle = '#000'; c.beginPath(); c.ellipse(R.feet.x, R.feet.y, R.w * .42, R.w * .1, 0, 0, TAU); c.fill(); c.restore();
    c.save(); c.globalAlpha = a; c.translate(R.feet.x + ox, R.feet.y + oy); c.rotate(rot); c.scale(sx, sy);
    if (img) c.drawImage(img, -R.w / 2, -R.h, R.w, R.h);
    else { c.fillStyle = '#2a2f2a'; c.fillRect(-R.w * .3, -R.h, R.w * .6, R.h); c.beginPath(); c.arc(0, -R.h * .9, R.w * .2, 0, TAU); c.fill(); }
    // destello de impacto
    if (z.hitT > 0) { c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(0, -R.h * .6, 0, 0, -R.h * .6, R.w * .7); gr.addColorStop(0, `rgba(255,60,40,${.55 * z.hitT})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(-R.w, -R.h * 1.3, R.w * 2, R.h * 1.4); c.globalCompositeOperation = 'source-over'; }
    c.restore();
    if (z.dying) continue;
    // aturdido: estrellas
    if (z.stun) { c.save(); c.fillStyle = '#fff6b0'; c.shadowColor = '#fff'; c.shadowBlur = 8; for (let i = 0; i < 4; i++) { const an = g.t * 4 + i * TAU / 4, rx = R.feet.x + Math.cos(an) * R.w * .35, ry = R.y - 10 + Math.sin(an) * 6; c.beginPath(); c.arc(rx, ry, 3, 0, TAU); c.fill(); } c.restore(); }
    // barra de vida
    if (z.hp < z.mx) { const bw = Math.max(40, R.w * .6), bx = R.feet.x - bw / 2, by = R.y - 16; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(bx, by, bw, 5); c.fillStyle = z.ty === 'brute' ? '#ff8a3a' : '#ff3b4e'; c.fillRect(bx, by, bw * clamp(z.hp / z.mx, 0, 1), 5); }
    if (z.ty === 'brute' && R.h > 60) { c.save(); c.font = '800 12px Rajdhani,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffb36b'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillText('BRUTO', R.feet.x, R.y - 22); c.restore(); }
  }
}

/* ¿Qué zombi queda bajo el punto de mira (coordenadas de pantalla)? */
export function zResolve(g, w, s) {
  let best = null, bd = 1e9;
  for (const z of g.zmap.values()) {
    if (z.tg !== g.me.id || z.dying) continue;
    const R = zRect(g, z); if (!R.vis) continue;
    const tol = (w.tol || 0) * R.w + (w.splash ? w.splash * R.h * .5 : 0);
    if (s.x < R.x - tol || s.x > R.x + R.w + tol || s.y < R.y - tol || s.y > R.y + R.h + tol) continue;
    const dist = Math.hypot(s.x - (R.x + R.w / 2), s.y - (R.y + R.h / 2)) + z.dd * 20;
    if (dist < bd) { bd = dist; best = { z, R }; }
  }
  if (!best) return null;
  const { z, R } = best, inside = s.x >= R.x && s.x <= R.x + R.w && s.y >= R.y && s.y <= R.y + R.h;
  const head = w.head > 1 && s.y < R.y + R.h * .17 && Math.abs(s.x - (R.x + R.w / 2)) < R.w * .22;
  let f = 1; if (w.close) f = z.dd <= 2.6 ? 1 : .2; if (w.splash && !inside) f *= .6;
  return { kind: 'zombie', z, head, f, far: !!w.close && f < .35, pos: { x: clamp(s.x, R.x, R.x + R.w), y: clamp(s.y, R.y, R.y + R.h) } };
}

/* Zombis visibles en pantalla (para la granada) */
export function zVisible(g, region = .8) {
  const out = [];
  for (const z of g.zmap.values()) {
    if (z.tg !== g.me.id || z.dying) continue;
    const R = zRect(g, z); if (!R.vis) continue;
    const cx = R.x + R.w / 2; if (Math.abs(cx - g.W / 2) < g.W * region / 2) out.push(z.id);
  }
  return out;
}

/* Radar: tus zombis alrededor tuyo. Arriba = hacia donde miras. */
export function zRadar(g, c, x, y, r) {
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(4,10,20,.6)'; c.strokeStyle = 'rgba(0,229,255,.45)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(0,229,255,.16)'; c.beginPath(); c.arc(0, 0, r * .5, 0, TAU); c.stroke();
  const fov = g.fovH() / 2 * D;
  c.fillStyle = 'rgba(0,229,255,.12)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -Math.PI / 2 - fov, -Math.PI / 2 + fov); c.closePath(); c.fill();
  const sweep = (g.t * 2) % TAU; c.strokeStyle = 'rgba(0,229,255,.35)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(sweep) * r, Math.sin(sweep) * r); c.stroke();
  for (const z of g.zmap.values()) {
    if (z.tg !== g.me.id || z.dying) continue;
    const rel = g.relYaw(z.b) * D, rr = Math.min(1, z.dd / 11) * r;
    const px = Math.sin(rel) * rr, py = -Math.cos(rel) * rr, big = z.ty === 'brute';
    c.fillStyle = z.dd < 2.5 ? '#ff2a3a' : '#ff8a3a'; c.shadowColor = c.fillStyle; c.shadowBlur = 8;
    c.beginPath(); c.arc(px, py, big ? 4.5 : 3, 0, TAU); c.fill();
  }
  c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -5); c.lineTo(4, 4); c.lineTo(-4, 4); c.closePath(); c.fill();
  c.restore();
}
