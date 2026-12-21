/* Zombis en realidad aumentada (lado del celular).
   El anfitrión decide cuántos hay, su vida, su distancia y a quién persiguen.
   Cada celular dibuja solo los zombis que lo persiguen a él, anclados al mundo con la orientación del teléfono. */
import { ZTYPES } from './host.js';
import { groan, thud } from './audio.js';
import { cameraTone } from './qr.js';

/* Arte: cada variante tiene 2 cuadros de caminata y una pose de ataque. Los caminantes tienen 3 variantes para que no sean clones. */
const VARIANTS = { walker: ['walker', 'nurse', 'suit'], runner: ['runner'], brute: ['brute'] };
const HEIGHT = { walker: 1.78, runner: 1.72, brute: 2.35 };     // metros
const EYE = 1.45;                                             // altura de la cámara
const art = {};
let loaded = false;
const mk = n => { const i = new Image(); i.decoding = 'async'; i.src = `assets/zombies/${n}.webp`; return i; };
export function loadZombieArt() {
  if (loaded) return; loaded = true;
  for (const list of Object.values(VARIANTS)) for (const n of list) art[n] = { f: [mk(n + '_0'), mk(n + '_1')], atk: mk(n + '_atk') };
}
const ready = i => i && i.complete && i.naturalWidth > 0;
/* Variante de este zombi (estable por id). Si su arte aún no cargó, usa la primera del tipo. */
function variant(z) {
  const list = VARIANTS[z.ty] || VARIANTS.walker, v = art[list[z.id % list.length]];
  if (v && ready(v.f[0])) return v;
  const base = art[list[0]]; if (base && ready(base.f[0])) return base;
  return art.walker && ready(art.walker.f[0]) ? art.walker : null;
}
const frameOf = (v, i) => !v ? null : ready(v.f[i]) ? v.f[i] : v.f[0];

const TAU = Math.PI * 2, D = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

/* Sincroniza con la foto del anfitrión: zs = [[id, ty, tg, b, d, hp, max, stun, atk], ...] */
export function zSync(g, zs) {
  const seen = new Set();
  for (const r of zs || []) {
    const [id, ty, tg, b, d, hp, mx, stun, atk] = r; seen.add(id);
    let z = g.zmap.get(id);
    if (!z) { z = { id, ty, b, dd: d + .4, ph: rnd(0, 2), hitT: 0, dying: 0, kick: 0, spawn: 1, near: 0, gr: rnd(.5, 4), step: 0, dust: 0, flip: (id * 7 + 3) % 5 < 2, sc: 1 + (((id * 37) % 13) / 13 - .5) * .1 }; g.zmap.set(id, z); }
    Object.assign(z, { ty, tg, b, d, hp, mx, stun: !!stun, atk: !!atk });
  }
  for (const z of g.zmap.values()) if (!seen.has(z.id) && !z.dying) z.dying = .001;
}
export function zKill(g, id, head) {
  const z = g.zmap.get(id); if (z && !z.dying) { z.dying = .001; z.head = head; }
}

/* Luz del cuarto: los zombis se oscurecen y toman el tono de lo que ve la cámara, así no parecen calcomanías */
const amb = { r: 1, g: 1, b: 1, k: 1, t: 0 };
function updateAmbient(g) {
  if (g.t - amb.t < .4) return; amb.t = g.t;
  const c = cameraTone(g.video); if (!c) return;
  const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) || 1, k = clamp(l / 135, .42, 1.06), e = .12;
  const tr = clamp(1 + (c[0] / l - 1) * .55, .8, 1.2), tg = clamp(1 + (c[1] / l - 1) * .55, .8, 1.2), tb = clamp(1 + (c[2] / l - 1) * .55, .8, 1.2);
  amb.r += (tr - amb.r) * e * 3; amb.g += (tg - amb.g) * e * 3; amb.b += (tb - amb.b) * e * 3; amb.k += (k - amb.k) * e * 3;
}

let lastGroan = 0;
export function zUpdate(g, dt) {
  updateAmbient(g);
  for (const z of g.zmap.values()) {
    const T = ZTYPES[z.ty] || ZTYPES.walker;
    if (z.dying) { z.dying += dt; if (z.dying > 1.7) g.zmap.delete(z.id); continue; }
    if (!z.stun && !z.atk) { z.dd = Math.max(1, Math.max(z.d - .25, z.dd - T.v * dt)); z.ph += dt * (z.ty === 'runner' ? 3.4 : z.ty === 'brute' ? 1.3 : 1.9); }
    z.dd += (z.d - z.dd) * Math.min(1, dt * 1.5);
    z.hitT = Math.max(0, z.hitT - dt * 4); z.kick = Math.max(0, z.kick - dt * 3); z.spawn = Math.max(0, z.spawn - dt * 1.1);
    z.near += ((z.dd < 1.9 ? 1 : 0) - z.near) * Math.min(1, dt * 5);
    if (z.tg !== g.me.id) continue;
    // voz: gruñidos que suenan del lado donde está el zombi
    z.gr -= dt;
    if (z.gr <= 0 && g.t - lastGroan > .45) {
      z.gr = z.atk ? rnd(1.2, 2.2) : rnd(3, 7); lastGroan = g.t;
      const rel = g.relYaw(z.b), behind = Math.abs(rel) > 95;
      groan(z.ty, clamp(Math.sin(rel * D) * 1.1, -1, 1), clamp(1.15 / (1 + z.dd * .28), .12, 1) * (behind ? .75 : 1), behind);
    }
    // pasos del bruto: se sienten cuando está cerca
    const st = Math.floor(z.ph);
    if (st !== z.step) { z.step = st; z.dust = 1; if (z.ty === 'brute' && z.dd < 7 && !z.stun) thud(clamp(Math.sin(g.relYaw(z.b) * D), -1, 1), clamp(1.2 / (1 + z.dd * .3), .1, 1)); }
  }
  if (g.splats) { for (const s of g.splats) s.life -= dt; g.splats = g.splats.filter(s => s.life > 0); }
}

/* Rectángulo en pantalla del zombi (null si está fuera de vista) */
export function zRect(g, z) {
  const Hm = (HEIGHT[z.ty] || 1.75) * (z.sc || 1), dd = z.dd + z.kick * .25;
  const feet = g.proj(z.b, -Math.atan(EYE / dd) / D), head = g.proj(z.b, Math.atan((Hm - EYE) / dd) / D);
  const img = frameOf(variant(z), 0), asp = img ? img.naturalWidth / img.naturalHeight : .42;
  const h = feet.y - head.y, w = h * asp;
  return { x: feet.x - w / 2, y: head.y, w, h, feet, head, vis: feet.front && feet.x + w / 2 > 0 && feet.x - w / 2 < g.W, p: feet };
}

/* Lienzo auxiliar: ahí se mezclan los cuadros y se aplica la luz antes de pintar en pantalla */
const OW = 1000, OH = 800;                                              // tamaño fijo: no se reserva memoria en cada cuadro
const off = document.createElement('canvas'), oc = off.getContext('2d'), raw = document.createElement('canvas'), rc = raw.getContext('2d');
off.width = raw.width = OW; off.height = raw.height = OH;
function compose(layers, w, h, mul, haze) {
  const cw = Math.min(OW, Math.ceil(w)), ch = Math.min(OH, Math.ceil(h));
  rc.clearRect(0, 0, cw, ch); oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, cw, ch);
  for (const [img, a, hs] of layers) {                                  // 1) mezcla de poses, sin luz
    if (!img || a <= .01) continue;
    const ih = h * (hs || 1), iw = ih * img.naturalWidth / img.naturalHeight;
    rc.globalAlpha = a; rc.drawImage(img, (w - iw) / 2, h - ih, iw, ih);
  }
  rc.globalAlpha = 1;
  oc.drawImage(raw, 0, 0, cw, ch, 0, 0, cw, ch);
  oc.globalCompositeOperation = 'multiply'; oc.fillStyle = mul; oc.fillRect(0, 0, cw, ch);          // 2) luz del cuarto
  if (haze) { oc.globalCompositeOperation = 'source-over'; oc.fillStyle = haze; oc.fillRect(0, 0, cw, ch); }   // 3) bruma con la distancia
  oc.globalCompositeOperation = 'destination-in'; oc.drawImage(raw, 0, 0, cw, ch, 0, 0, cw, ch);    // 4) recorta con la silueta original
  oc.globalCompositeOperation = 'source-over';
  return [cw, ch];
}
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* Si el celular no puede con el dibujo completo, pasa solo a un modo liviano (sin luz ni franjas) */
let zCost = 0, zLow = false;
export function zDraw(g, c) {
  const t0 = performance.now(), force = window.ARENA_ZQ;
  const low = force ? force === 'low' : zLow;
  const me = g.me.id, list = [...g.zmap.values()].filter(z => z.tg === me).sort((a, b) => b.dd - a.dd);
  for (const z of list) {
    const R = zRect(g, z);
    if (!R.vis) { if (!z.dying) g.edgeArrow(c, { rel: R.feet.rel, er: 0, front: R.feet.front }, z.dd < 2.5 ? '#ff2a3a' : '#ff8a3a', z.dd < 2.5 ? 1.5 : 1); continue; }
    const v = variant(z), cyc = z.ph % 2, flip = z.flip ? -1 : 1;
    // caminata: se sostiene cada pose y se funde rápido a la siguiente (sin el parpadeo de cambiar de golpe)
    const wB = cyc < 1 ? sm(.78, 1, cyc) : 1 - sm(1.78, 2, cyc);
    const stepK = Math.sin(z.ph * Math.PI), bob = Math.abs(stepK) * R.h * .014;
    const sway = (z.ty === 'brute' ? .016 : z.ty === 'runner' ? .012 : .024) * R.h;      // el torso se mece al andar
    let a = 1, rot = Math.sin(z.ph * Math.PI * .5 + z.id) * .03, sy = 1, sx = 1, ox = 0, oy = -bob, dark = 1;
    if (z.atk && !z.dying) { const p = Math.max(0, Math.sin(g.t * 7.5 + z.id)); sx = sy = 1 + p * .1; ox = Math.sin(g.t * 40) * 3; oy += p * R.h * .03; rot += p * .05 * flip; }
    if (z.stun && !z.dying) rot = Math.sin(g.t * 9 + z.id) * .09;
    rot += z.kick * .13 * (z.id % 2 ? 1 : -1);                                             // sacudida al recibir un tiro
    if (z.dying) { const k = clamp(z.dying / 1.0, 0, 1), f = k * k; rot = (z.head ? -1 : 1) * flip * f * 1.42; oy = f * R.h * .06; sy = 1 - f * .12; a = 1 - sm(1.05, 1.7, z.dying); dark = 1 - f * .45; }
    const nearK = z.dying ? 0 : sm(.25, .85, z.near), atkImg = v && ready(v.atk) ? v.atk : null, useAtk = atkImg ? nearK : 0;
    // sombra de contacto
    { const sw = R.w * .5, sh = Math.max(3, R.w * .11); c.save(); c.translate(R.feet.x, R.feet.y); c.scale(1, sh / sw);
      const sg = c.createRadialGradient(0, 0, 0, 0, 0, sw); sg.addColorStop(0, `rgba(0,0,0,${.55 * a * (1 - z.spawn * .7)})`); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, sw, 0, TAU); c.fill(); c.restore(); }
    if (v && low) {
      c.save(); c.globalAlpha = a; c.translate(R.feet.x + ox, R.feet.y + oy); c.rotate(rot); c.scale(sx * flip, sy);
      const dr = (img, al, hs = 1) => { if (!img || al <= .01) return; const ih = R.h * hs, iw = ih * img.naturalWidth / img.naturalHeight; c.globalAlpha = a * al; c.drawImage(img, -iw / 2, -ih, iw, ih); };
      if (useAtk > .5) dr(atkImg, 1, .98); else { dr(frameOf(v, wB > .5 ? 1 : 0), 1); }
      c.restore();
    } else if (v) {
      // resolución del lienzo auxiliar: la del zombi en pantalla, con tope para no gastar de más cuando está encima
      const q = Math.min(Math.min(1.5, g.dpr || 1), OH / R.h, OW / (R.w * 1.5)), cw = R.w * 1.5 * q, chh = R.h * q;
      const k = amb.k * dark, hz = clamp((z.dd - 4.5) / 12, 0, .3);
      const mul = `rgb(${Math.round(clamp(255 * k * amb.r, 0, 255))},${Math.round(clamp(255 * k * amb.g, 0, 255))},${Math.round(clamp(255 * k * amb.b, 0, 255))})`;
      const haze = hz > .01 ? `rgba(${Math.round(150 * amb.k * amb.r)},${Math.round(155 * amb.k * amb.g)},${Math.round(165 * amb.k * amb.b)},${hz.toFixed(3)})` : null;
      const walkA = 1 - useAtk, layers = useAtk > .99 ? [[atkImg, 1, .98]] : [[frameOf(v, 0), walkA], [frameOf(v, 1), walkA * wB], [atkImg, useAtk, .98]];
      const [uw, uh] = compose(layers, cw, chh, mul, haze);
      c.save(); c.globalAlpha = a;
      c.translate(R.feet.x + ox, R.feet.y + oy);
      if (z.spawn > 0) { c.beginPath(); c.rect(-R.w * 2, -R.h * 1.5, R.w * 4, R.h * 1.5 + 2); c.clip(); c.translate(0, z.spawn * z.spawn * R.h * .55); }   // sale del piso
      c.rotate(rot); c.scale(sx * flip, sy);
      // se pinta por franjas: las de arriba se mecen más que los pies, así el cuerpo "vive" entre cuadro y cuadro
      const STRIPS = Math.round(clamp(R.h / 14, 12, 44)), dw = R.w * 1.5, dh = R.h, sH = uh / STRIPS, dH = dh / STRIPS, moving = z.stun || z.dying ? 0 : 1;
      for (let i = 0; i < STRIPS; i++) {
        const t = 1 - (i + .5) / STRIPS, dxs = moving * (stepK * sway * t * t + Math.sin(g.t * 1.7 + z.id + t * 2.2) * sway * .35 * t);
        c.drawImage(off, 0, i * sH, uw, sH, -dw / 2 + dxs, -dh + i * dH, dw, dH + .6);
      }
      if (z.hitT > 0) { c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(0, -R.h * .6, 0, 0, -R.h * .6, R.w * .7); gr.addColorStop(0, `rgba(255,60,40,${.5 * z.hitT})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(-R.w, -R.h * 1.3, R.w * 2, R.h * 1.4); c.globalCompositeOperation = 'source-over'; }
      c.restore();
    } else { c.save(); c.globalAlpha = a; c.translate(R.feet.x, R.feet.y); c.fillStyle = '#2a2f2a'; c.fillRect(-R.w * .3, -R.h, R.w * .6, R.h); c.restore(); }
    // polvo al pisar y al salir del piso
    if ((z.dust || z.spawn > .5) && !z.dying && g.parts.length < 360) { z.dust = 0; for (let i = 0; i < (z.spawn > .5 ? 1 : 2); i++) g.parts.push({ t: 'smoke', x: R.feet.x + rnd(-R.w * .25, R.w * .25), y: R.feet.y - rnd(0, 4), r: rnd(3, 7) * Math.max(1, R.w / 90), vr: rnd(14, 30), vy: -rnd(4, 14), life: .7, max: .7, light: true }); }
    if (z.dying) continue;
    // aturdido: estrellas
    if (z.stun) { c.save(); c.fillStyle = '#fff6b0'; c.shadowColor = '#fff'; c.shadowBlur = 8; for (let i = 0; i < 4; i++) { const an = g.t * 4 + i * TAU / 4, rx = R.feet.x + Math.cos(an) * R.w * .35, ry = R.y - 10 + Math.sin(an) * 6; c.beginPath(); c.arc(rx, ry, 3, 0, TAU); c.fill(); } c.restore(); }
    // barra de vida
    if (z.hp < z.mx) { const bw = Math.max(40, R.w * .6), bx = R.feet.x - bw / 2, by = Math.max(70, R.y - 16); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(bx, by, bw, 5); c.fillStyle = z.ty === 'brute' ? '#ff8a3a' : '#ff3b4e'; c.fillRect(bx, by, bw * clamp(z.hp / z.mx, 0, 1), 5); }
    if (z.ty === 'brute' && R.h > 60) { c.save(); c.font = '800 12px Rajdhani,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffb36b'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillText('BRUTO', R.feet.x, Math.max(64, R.y - 22)); c.restore(); }
  }
  if (list.length) { zCost += (performance.now() - t0 - zCost) * .05; if (!zLow && zCost > 15) { zLow = true; console.warn('zombis: modo liviano'); } }
  // sangre en el "lente" cuando te alcanzan
  if (g.splats && g.splats.length) {
    c.save();
    for (const s of g.splats) {
      const k = clamp(s.life / s.max, 0, 1); c.globalAlpha = Math.min(1, k * 1.8) * .85;
      for (const b of s.blobs) { c.fillStyle = b.c; c.beginPath(); c.ellipse(s.x + b.x, s.y + b.y + (1 - k) * b.drip, b.r, b.r * b.e, b.a, 0, TAU); c.fill(); }
    }
    c.restore();
  }
}
/* Salpicadura de sangre en pantalla (un zarpazo te alcanzó) */
export function zSplat(g) {
  if (!g.splats) g.splats = []; if (g.splats.length > 5) g.splats.shift();
  const W = g.W, H = g.H, side = Math.random() < .5 ? rnd(.08, .3) : rnd(.7, .92), x = W * side, y = H * rnd(.25, .7), R0 = Math.min(W, H) * rnd(.07, .12), blobs = [];
  for (let i = 0; i < 16; i++) { const an = rnd(0, TAU), d = Math.pow(Math.random(), .6) * R0 * 2.2; blobs.push({ x: Math.cos(an) * d, y: Math.sin(an) * d, r: R0 * rnd(.08, .5) * (1 - d / (R0 * 3)), e: rnd(.6, 1.5), a: an, drip: rnd(0, 46), c: i % 3 ? '#7d0a10' : '#a8121a' }); }
  g.splats.push({ x, y, blobs, life: 3.6, max: 3.6 });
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
