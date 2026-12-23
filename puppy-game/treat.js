/* treat.js: a biscuit in the hand. The dog never takes its eyes off it, follows it around the room and answers every movement with a trick:
   over the head it sits, higher up it stands on two legs, on the floor it lies down, still in front of the face it gives the paw,
   around the head it turns, and thrown in the air it jumps for it. In the end the dog always gets the biscuit.
   window.Treat(G) -> { on, show, hide, down, grab, move, up, update, demo, tray, yield, leave, busy, at, gaze, state } */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, R = function (a, b) { return a + Math.random() * (b - a); }, ease = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, turn = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); };
  const GR = 10, RAD = 0.175, CRUMB = [0xe0a55c, 0x4452cc, 0xf0c484, 0xff7fa8];
  /* where it waits for a hand, for wide and for tall screens */
  const REST = [[0.98, 1.3, 0.5], [0.44, 1.15, 0.48]];
  /* the card of tricks: name, pose for its picture, label, and how it is asked for */
  const GOALS = [
    ['sit', 'sit', ['Siéntate', 'Sit'], ['Sube la galleta encima de su cabeza', 'Hold the treat over the head']],
    ['lie', 'lie', ['Échate', 'Lie down'], ['Baja la galleta hasta el piso', 'Take the treat down to the floor']],
    ['paw', 'paw', ['La pata', 'Paw'], ['Déjala quieta frente a su carita', 'Hold it still in front of the face']],
    ['beg', 'beg', ['De pie', 'Stand'], ['Sube la galleta bien, bien alto', 'Take the treat way up high']],
    ['spin', 'spin', ['Vuelta', 'Spin'], ['Dale la vuelta a su cabeza', 'Go all around the head']],
    ['catch', 'happy', ['¡Salta!', 'Jump'], ['Lánzala hacia arriba', 'Toss it up in the air']],
  ];
  window.Treat = function (G) {
    const X = {}, L = G.L, sfx = G.sfx, fx = G.fx, rig = G.rig, TEX = G.TEX;
    let st = 'off', obj = null, held = null, demo = null, job = 0, t = 0, late = 0, own = false, pop = 1, zone = '', dw = 0, acc = 0, ang = null, sp = 0, close = 0, cool = 0, want = null, lick = 2, bored = 24, eaten = 0, made = {}, n = 0, fly = null;
    const look = V(), seen = V(), to = V(), tmp = V(), tm2 = V(), was = V(), from = V(), vel = V(), Q = new T.Quaternion();
    const goal = function (k) { return GOALS.filter(function (q) { return q[0] === k; })[0]; }, say = function (a) { return L(a[0], a[1]); }, book = function () { const c = G.cur(); return c.goals || (c.goals = {}); };

    /* ---------- the biscuit ---------- */
    function build() {
      const K = window.Icons.kit, c = new T.Group(), mt = [K.m(0x4452cc, 0.25), K.m(0xff7fa8, 0.25)], pts = [[0, -0.17], [0.7, -0.17], [0.92, -0.11], [1, 0], [0.93, 0.11], [0.72, 0.17], [0.35, 0.21], [0, 0.22]].map(function (p) { return new T.Vector2(p[0], p[1]); });
      K.a(c, new T.LatheGeometry(new T.SplineCurve(pts).getPoints(26), 44), K.m(0xcf8b43, 0.66, { clearcoat: 0.12, side: T.DoubleSide }), 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 15; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.35) / 15) * 0.8; K.b(c, mt[i % 3 === 2 ? 1 : 0], 0.095, 0.095, 0.07, Math.cos(a) * r, Math.sin(a) * r, 0.215 - r * r * 0.09); }
      c.scale.setScalar(RAD); c.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); obj = new T.Group(); obj.add(window.Fast.weld(c));
      const gl = new T.Sprite(new T.SpriteMaterial({ map: TEX.spark, color: 0xffd98a, transparent: true, opacity: 0.5, depthWrite: false })); gl.scale.setScalar(0.92); gl.position.z = -0.1; obj.add(gl); obj.glow = gl; obj.visible = false; G.scene.add(obj);
    }
    const free = function () { if (obj.parent !== G.scene) G.scene.add(obj); obj.scale.setScalar(1); const d = G.dog(); if (d) d.carry = 0; };
    function attach() { const d = G.dog(); d.mouthSlot.add(obj); d.carry = 1; obj.position.set(0, -0.012, 0.075); obj.rotation.set(-Math.PI / 2 + 0.12, 0, 0); obj.scale.setScalar(0.82 / (d.growth * d.headScale)); obj.glow.visible = false; }
    X.at = function () { return obj && obj.visible ? obj.getWorldPosition(seen) : null; };
    X.gaze = function () { return /hold|demo|fly|give/.test(st) ? X.at() : null; };
    X.on = function () { return st !== 'off'; };
    X.shows = function () { return st === 'demo' || st === 'next' && t < 0; };
    /* where the dog looks: at the biscuit, and while it waits, now and then at the player, with its best begging face */
    const eyes = function () { const p = X.at(); if (!p || st !== 'rest') return p; if (t % 4.8 > 3.1) return look.copy(G.camera.position).setY(1.5); return look.copy(p).setY(p.y + 0.34 * G.dog().growth); };
    X.busy = function () { return /hold|fly|give|floor|pick|eat/.test(st); };
    X.state = function () { return { st: st, zone: zone, dw: dw, acc: acc, sp: sp, made: Object.keys(made), demo: demo && demo.k, own: own, job: job }; };

    /* ---------- places, measured with the body of the dog: to the right on the screen, over the head, towards the player ---------- */
    const front = function (up) { return 0.3 + 0.5 * (1 - ease((up - 0.1) / 0.55)) + 0.25 * ease((-0.35 - up) / 0.4); };
    const spot = function (lat, up, out) { const d = G.dog(), g = d.growth, q = d.root.position, c = Math.cos(rig.yaw), s = Math.sin(rig.yaw), k = front(up); return out.set(q.x + (c * lat + s * k) * g, q.y + (d.A.hy + up) * g, q.z + (c * k - s * lat) * g); };
    const home = function (out) { const q = REST[G.tall() ? 1 : 0]; const d = G.dog(); return out.set(rig.x + q[0], Math.max(q[2], d ? d.A.hy * d.growth * 0.46 : 0), Math.min(0.2, rig.z) + q[1]); };
    const overHead = function (p) { const d = G.dog(); return (p.y - d.root.position.y) / d.growth - d.A.hy; };
    /* the biscuit floats a little over the finger, at the depth of the dog and always in front of its snout */
    function aim(x, y, dt, now) {
      const d = G.dog(), g = d.growth, q = d.root.position, D = G.toys.screen(tmp.set(q.x, q.y + d.A.hy * g, q.z)).d; G.toys.room(x, y - 38, D - front(overHead(obj.position)) * g, to); to.y = Math.max(q.y + 0.13, to.y);
      if (now) obj.position.copy(to); else obj.position.lerp(to, 1 - Math.exp(-dt * 24));
    }

    /* the shot opens until the biscuit fits, way up over the head */
    const view = function () { const d = G.dog(); G.fit(-0.1, (d.A.hy + 1.2) * d.growth); };
    /* ---------- coming and going ---------- */
    function place(fresh) {
      const d = G.dog(); st = 'rest'; t = late = 0; held = demo = null; own = false; fly = null; calmDown(); free(); obj.visible = true; obj.glow.visible = true; if (fresh) { home(obj.position); obj.position.y -= 0.3; obj.rotation.set(0, 0, 0); pop = 0; sfx.bub(); } if (d) d.watch = eyes;
    }
    const calmDown = function () { zone = ''; dw = acc = sp = close = 0; ang = want = null; };
    const stand = function () { const d = G.dog(); if (d && /^(sit|lie|beg|eager)$/.test(d.action)) d.play(d.hold, 0); };
    X.show = function (quiet) {
      if (st !== 'off') return true; if (G.health.block() || !G.ready()) return false; if (!obj) build(); G.toys.leave(); made = {}; n = 0; bored = 24; lick = 1.5; place(true); G.buildTray(); const d = G.dog(), p = d.root.position; d.autoIdle = false; view(); sfx.yip(G.pitch()); d.react('ears', 0.4, 0.8); d.react('joy', 1, 1.6); G.hint('h_treat', null, true); if (G.first('treat')) G.say('treat', 0.3);
      if (!quiet && Math.hypot(p.x, p.z) > 0.55) G.go(0, 0, 2.6, function () { d.face(rig.yaw + 0.3); }); else d.face(rig.yaw + 0.3); return true;
    };
    X.hide = function () { if (st === 'off') return; if (X.busy() && st !== 'hold') return; const p = obj.position; if (obj.visible) for (let i = 0; i < 5; i++) fx.puff({ x: p.x, y: p.y, z: p.z }, { v: [R(-0.6, 0.6), R(0, 0.7), 0.2], s: 0.16, a: 0.5, life: 0.5 }); X.leave(); G.frameRoom(); stand(); sfx.pop(); G.toys.enter('living', 'ball'); G.buildTray(); G.hint('h_living'); };
    X.leave = function () { job++; if (st === 'off') return; if (demo) G.guide.rest(4); st = 'off'; held = demo = null; own = false; if (obj) { free(); obj.visible = false; } const d = G.dog(); if (d) { d.watch = null; d.autoIdle = true; } };
    /* the player wants something else from the dog */
    X.yield = function () { if (st === 'off') return; if (demo) { G.guide.rest(4); stand(); place(); } else if (own) { job++; place(); } };

    /* ---------- the hand ---------- */
    X.down = function (x, y) { if (!obj || !obj.visible || !/^(rest|demo)$/.test(st) || !G.canPlay()) return false; const s = G.toys.screen(obj.position); if (Math.hypot(s.x - x, s.y - y) > Math.max(56, s.px * 0.34)) return false; return X.grab(x, y); };
    X.grab = function (x, y, now) {
      if (!obj || !/^(rest|demo|next)$/.test(st) || !G.canPlay()) return false; if (G.health.block()) return false; if (!G.ready()) return false; if (st === 'next') place(true); const d = G.dog(); job++; demo = null; own = false; calmDown(); st = 'hold'; t = late = 0; pop = 1; held = { x: x, y: y, t: 0, far: 0, log: [[performance.now(), x, y]] }; if (now) aim(x, y, 0, true); was.copy(obj.position); obj.glow.visible = false; sfx.tap(); sfx.yip(G.pitch()); d.watch = X.at; d.play('eager', 0); G.guide.rest(14); G.unhint(); return true;
    };
    /* while it leaves the tray its picture is enough */
    X.veil = function (v) { if (obj && /hold|rest/.test(st)) obj.visible = !v; };
    X.move = function (x, y) { if (!held) return; held.far += Math.hypot(x - held.x, y - held.y); held.x = x; held.y = y; held.log.push([performance.now(), x, y]); if (held.log.length > 40) held.log.shift(); };
    X.up = function (cancel) {
      if (st !== 'hold' || !held) return; const q = held, Lg = q.log, m = Lg.length - 1, now = performance.now(), H = G.canvas.getBoundingClientRect().height || 1; held = null; if (cancel) { stand(); place(); return; } let i = m; while (i > 0 && now - Lg[i - 1][0] < 130) i--;
      const dt = Math.max(0.016, (Lg[m][0] - Lg[i][0]) / 1000), old = now - Lg[m][0] > 110 || i === m, vx = old ? 0 : (Lg[m][1] - Lg[i][1]) / dt / H, vy = old ? 0 : (Lg[i][2] - Lg[m][2]) / dt / H;
      if (vy > 0.5 || q.far < 14 && q.t < 0.45) { toss(clamp((vy - 0.5) / 1.6, 0, 1)); return; } if (zone === 'far' && dw > 0.1 || Math.abs(vx) > 0.9) { drop(clamp(vx, -1.4, 1.4) * 1.6); return; } give();
    };

    /* ---------- what the movements of the hand mean ---------- */
    function sense(dt) {
      const d = G.dog(), g = d.growth, q = d.root.position, p = obj.position, c = Math.cos(rig.yaw), s = Math.sin(rig.yaw), lat = ((p.x - q.x) * c - (p.z - q.z) * s) / g, up = overHead(p); sp += (Math.min(9, p.distanceTo(was) / Math.max(dt, 0.004) / g) - sp) * Math.min(1, dt * 9); was.copy(p);
      const H = G.toys.screen(tmp.set(q.x, q.y + d.A.hy * g, q.z)), C = G.toys.screen(p), M = G.toys.screen(d.point('mouth', tmp)), u = H.px * g, rx = C.x - H.x, ry = C.y - H.y, a = Math.atan2(ry, rx), md = Math.hypot(C.x - M.x, C.y - M.y) / u, edge = Math.min(1.2, innerWidth / 2 / u * 0.8);
      if (Math.hypot(rx, ry) > 0.3 * u) { if (ang !== null) acc = acc * Math.exp(-dt * 0.12) + turn(a - ang); ang = a; } else ang = null;
      const z = Math.abs(lat) > edge && !demo ? 'far' : up > 0.86 ? 'high' : up > 0.42 ? 'above' : (p.y - q.y) / g < 0.36 ? 'low' : md < 0.28 ? 'mouth' : 'front'; if (z === zone) dw += dt; else { zone = z; dw = 0; } cool -= dt;
      const act = d.action, timed = d.actionDur > 0; if (act === 'idle' && !d.move) d.play('eager', 0); if (!d.move && !timed) d.face(rig.yaw + clamp(Math.atan2(lat, 1.7), -0.85, 0.85));
      /* all the way around the head */
      if (Math.abs(acc) > TAU * 0.8 && act !== 'spin') { d.move = null; d.spinDir = acc > 0 ? -1 : 1; acc = 0; dw = 0; d.play('spin', 1.15); sfx.whoosh(); trick('spin'); return; }
      if (act === 'spin') return;
      if (zone === 'far') {
        if (dw < 0.14) return; const w = G.worlds.now(), B = w ? w.def.bounds : [-3, 3, -2, 2], x = clamp(p.x - Math.sign(lat) * 0.5 * g * c, B[0] + 0.5, B[1] - 0.5); if (Math.abs(x - q.x) < 0.16 || want !== null && Math.abs(x - want) < 0.22 && d.move) return; want = x; if (act !== 'eager') d.play('eager', 0); G.go(x, clamp(q.z, -0.5, 0.35), 2.6, function () { want = null; }); return;
      }
      if (d.move) { if (dw > 0.1) { d.move = null; want = null; d.play('eager', 0); } return; } if (timed) return;
      if (zone === 'high' && dw > 0.26) { if (act !== 'beg') { d.play('beg', 0); sfx.yip(G.pitch()); trick('beg'); } }
      else if (zone === 'above' && dw > 0.3) { if (act !== 'sit') { d.play('sit', 0); trick('sit'); } }
      else if (zone === 'low' && dw > 0.3) { if (act !== 'lie') { d.play('lie', 0); sfx.cloth(); trick('lie'); } }
      else if ((zone === 'front' || demo && zone === 'mouth') && dw > 0.5) { if (/lie|beg/.test(act)) d.play('sit', 0); else if (sp < 0.5 && dw > 1.1 && cool < 0) { cool = 3.4; d.play('paw', 1.7); sfx.yip(G.pitch()); trick('paw'); } }
      /* close to the lips for a moment: it cannot wait any longer */
      if (!demo) { close = md < 0.3 && sp < 0.9 ? close + dt : 0; if (close > (zone === 'mouth' ? 0.45 : 1.3) && held && held.t > 1.1) { give(); return; } }
      if ((lick -= dt) < 0) { lick = R(1.6, 3); const r = Math.random(); if (r < 0.5) d.react('lick', 1, 0.9); else if (r < 0.75) sfx.pant(); else sfx.whine(G.pitch()); if (zone === 'front') { const m = d.point('mouth', tmp); G.meal.drip({ x: m.x, y: m.y - 0.03, z: m.z }); } }
    }
    function trick(k) {
      const d = G.dog(), p = d.point('head', tmp); if (demo) { G.burst3(TEX.star, p, 4, { size: 0.2, spread: 0.8 }); sfx.note(2); return; } if (made[k]) return; made[k] = 1; n++; const c = G.cur(), B = book(), q = goal(k);
      sfx.ok(); sfx.note(n + 1); G.burst3(TEX.star, p, 9, { size: 0.28, spread: 1 }); d.react('joy', 1, 1.2); G.banner('{i:star} ' + say(q[2]).replace(/[¡!]/g, ''), 1200, 'low'); c.n.tricks++; G.did('trick'); G.add('fun', 4); G.add('love', 1.5); if (!B[k]) { B[k] = 1; G.buildTray(); G.save(); }
    }

    /* ---------- how the biscuit gets to the mouth ---------- */
    function go1(s, mine) { const d = G.dog(); job++; st = s; t = late = 0; held = null; own = !!mine; from.copy(obj.position); if (!mine) { G.busy(true); G.guide.rest(); G.unhint(); } d.watch = X.at; return job; }
    function give(mine) { const d = G.dog(); go1('give', mine); d.move = null; d.react('snap', 1, 0.3); }
    /* up in the air: the dog works out where it comes down and jumps */
    function toss(v) {
      const d = G.dog(), g = d.growth, q = d.root.position, J = 0.36 + 0.3 * v, y = rig.yaw + clamp((obj.position.x - q.x) * 0.3, -0.4, 0.4); go1('fly'); d.move = null; if (!/sit|beg/.test(d.action)) d.play('eager', 0); d.face(y); fly = { T: 0.7 + 0.3 * v, J: J, up: false, got: false };
      to.set(q.x + Math.sin(y) * 0.34 * g, q.y + (0.66 + J) * g, q.z + Math.cos(y) * 0.34 * g); vel.copy(to).sub(from).divideScalar(fly.T); vel.y += 0.5 * GR * fly.T; sfx.whoosh(); sfx.yip(G.pitch());
    }
    function drop(v) {
      go1('floor'); const w = G.worlds.now(), B = w ? w.def.bounds : [-3, 3, -2, 2], half = G.tall() ? 0.85 : 1.9, p = obj.position, c = Math.cos(rig.yaw), T0 = 0.5, x = clamp(p.x + c * v * T0, Math.max(B[0] + 0.5, rig.x - half), Math.min(B[1] - 0.5, rig.x + half)); vel.set((x - p.x) / T0, 0.6, -Math.sin(rig.yaw) * v + 0.1); fly = { n: 0 };
    }
    function fetch() {
      const d = G.dog(), g = d.growth, me = job, p = d.root.position, dx = obj.position.x - p.x, dz = obj.position.z - p.z, l = Math.hypot(dx, dz) || 1, k = Math.max(0, l - 0.6 * g) / l; st = 'wait';
      G.go(p.x + dx * k, p.z + dz * k, 3.4, function () { if (me !== job) return; d.faceTo(obj.position.x, obj.position.z); st = 'pick'; fly = { got: false }; from.copy(obj.position); d.play('pick', 0.55, function () { if (me !== job) return; if (!fly || !fly.got) attach(); chew(); }); });
    }
    function chew() {
      const d = G.dog(), me = ++job; st = 'eat'; t = 0; fly = null; d.watch = null; d.carry = 0; d.play('chew', 1.2, function () { if (me === job) done(); });
      [0.12, 0.48, 0.84].forEach(function (w, i) { G.after(w, function () { if (me !== job) return; sfx.munch(); const p = d.point('mouth', tmp); fx.crumbs({ x: p.x, y: p.y, z: p.z }, 10 - i * 2, { colors: CRUMB, v: 1, up: 1.3, s: 0.017 }); if (i === 0) obj.scale.multiplyScalar(0.72); else if (i === 1) { obj.visible = false; free(); } }); });
    }
    function done() {
      const d = G.dog(), mine = own, k = n; free(); obj.visible = false; if (!mine) G.busy(false); own = false; st = 'next'; t = 0; made = {}; n = 0; d.play(d.hold, 0); d.react('lick', 1, 1.1); G.add('food', 2); G.add('love', 2); G.add('fun', 2); eaten++;
      if (eaten % 7 === 0) G.after(0.5, function () { sfx.burp(); const m = d.point('mouth', tmp); fx.puff(m, { s: 0.14, a: 0.5, v: [0, 0.4, 0.8], c: new T.Color(0xd8f5a8) }); });
      if (mine) { G.unhint(); G.banner(L('¡Se la comió solito!', 'Snatched it!'), 1500, 'low'); if (G.comp.on()) G.comp.play('laugh'); back(); return; }
      if (k) { G.celebrate(2 + 2 * k); G.earn(Math.min(3, k), d); sfx.bark(G.pitch()); d.play('happy', 0.84); } else sfx.happy(G.pitch()); back(); const B = book(); if (GOALS.every(function (q) { return B[q[0]]; })) prize();
    }
    /* after a run to the side it comes back to the middle of the rug */
    function back() { const d = G.dog(), p = d.root.position, f = function () { d.face(rig.yaw + 0.3); }; if (Math.hypot(p.x, p.z) > 0.7) G.after(0.9, function () { if (st !== 'off' && !d.busy() && !X.busy()) G.go(0, 0, 2.4, f); }); else f(); }
    /* the whole card: a medal, coins and a dance, and the card starts again */
    function prize() {
      const c = G.cur(), d = G.dog(), me = job; c.goals = {}; c.n.cards = (c.n.cards || 0) + 1; G.save(); t = -2.6; G.after(0.6, function () { if (me !== job || st !== 'next') return; G.confetti(); sfx.win(); G.banner('{i:medal3} ' + L('¡Aprendió todos los trucos!', 'Learned every trick!'), 2600, 'low'); G.say('p2', 0.3); G.earn(15, d); G.gainXp(8); d.play('dance', 2.6); if (G.comp.on()) G.comp.cheer(true); }); G.after(3, function () { if (st !== 'off') G.buildTray(); });
    }
    /* nobody plays with it: the dog creeps up to the biscuit and eats it */
    function steal() {
      const d = G.dog(), g = d.growth, me = ++job, p = d.root.position; own = true; home(to); const dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz) || 1, k = Math.max(0, l - 0.62 * g) / l; d.react('ears', -0.6, 1.4); G.go(p.x + dx * k, p.z + dz * k, 1.0, function () { if (me !== job || st !== 'rest') return; d.faceTo(obj.position.x, obj.position.z); G.after(0.35, function () { if (me === job && st === 'rest') give(true); }); });
    }

    /* ---------- a hand that shows how it is done ---------- */
    X.demo = function (k) { if (!obj || !/^(rest|demo|next)$/.test(st) || G.health.block() || !G.ready()) return; job++; if (st === 'next') place(true); calmDown(); cool = 0; pop = 1; demo = { k: k, t: 0, from: obj.position.clone(), end: { sit: 2.1, lie: 2.3, paw: 3.4, beg: 2.4, spin: 3.4, catch: 0.75 }[k] }; st = 'demo'; obj.glow.visible = false; was.copy(obj.position); G.dog().play('eager', 0); UI(goal(k)[3]); };
    const UI = function (a) { const e = G.$('#hint'); G.UI.set(e, say(a)); e.classList.remove('off'); clearTimeout(G.hint.t); };
    const WAY = { sit: function () { return [0, 0.66]; }, lie: function (u, d) { return [0.12, 0.13 - d.A.hy]; }, paw: function () { return G.tall() ? [0.88, 0.08] : [0.98, -0.08]; }, beg: function () { return [0, 1.04]; }, spin: function (u) { const a = clamp((u - 0.55) / 1.5, 0, 1.12) * TAU; return [Math.sin(a) * (G.tall() ? 0.66 : 0.82), Math.cos(a) * 0.74 + 0.02]; }, catch: function () { return [0.22, 0.4]; } };
    function show(dt) {
      const q = demo, d = G.dog(); q.t += dt; const w = WAY[q.k](q.t, d), u = ease(q.t / 0.55); spot(w[0], w[1], to); to.y = Math.max(d.root.position.y + 0.13, to.y); obj.position.lerpVectors(q.from, to, u); const s = G.toys.screen(obj.position); G.guide.hold(s.x, s.y + 16); if (q.t > 0.5) sense(dt); if (st !== 'demo') return;
      if (q.t > q.end) { if (q.k === 'catch') { G.guide.rest(6); toss(0.3); return; } stand(); place(); UI(['¡Ahora tú!', 'Now you!']); G.guide.rest(1.6); }
    }

    /* ---------- the tray: put it away, and the card with its six tricks ---------- */
    X.tray = function (put, item) { const B = book(); put(item('f_cookie', L('Guardar', 'Put away'), X.hide, { on: true, id: 'tr_keep' })); GOALS.forEach(function (q) { const b = item('', say(q[2]), function () { X.demo(q[0]); }, { pose: q[1], id: 'tr_' + q[0] }); b.classList.add('goal'); if (B[q[0]]) b.append(G.ic('check', 'tick')); put(b); }); };

    /* ---------- every frame ---------- */
    X.update = function (dt, o) {
      const d = G.dog(); if (st === 'off' || !obj || !d) return; if (!o.free) { if (/^(rest|hold|demo|next)$/.test(st)) { job++; held = demo = null; own = false; st = 'away'; obj.visible = false; d.watch = null; } return; } if (st === 'away') place(true); if (st === 'hold' && !o.held) X.up(true);
      if (/fly|give|floor|wait|pick|eat/.test(st)) { if ((late += dt) > 9) { const mine = own; job++; d.move = null; d.play(d.hold, 0); if (!mine) G.busy(false); place(true); return; } }
      t += dt; if (pop < 1) { pop = Math.min(1, pop + dt * 3); const e = pop - 1; obj.scale.setScalar(Math.max(0.01, 1 + 2.7 * e * e * e + 1.7 * e * e)); }
      if (st === 'rest') {
        home(to); to.y += Math.sin(t * 2.4) * 0.05; obj.position.lerp(to, 1 - Math.exp(-dt * 7)); obj.rotation.x += (0 - obj.rotation.x) * Math.min(1, dt * 6); obj.rotation.z += (0.12 * Math.sin(t * 1.3) - obj.rotation.z) * Math.min(1, dt * 6); obj.rotation.y += (Math.sin(t * 1.1) * 0.5 - obj.rotation.y) * Math.min(1, dt * 6); obj.glow.material.opacity = 0.42 + 0.16 * Math.sin(t * 3.1);
        if (o.calm) { if (Math.random() < dt * 1.6) G.spawn(TEX.gold, to.x + R(-0.24, 0.24), to.y + R(-0.2, 0.24), to.z + 0.1, { vy: 0.12, life: 0.9, size: R(0.05, 0.1) }); if ((lick -= dt) < 0) { lick = R(3.2, 6); if (!d.busy()) { const r = Math.random(); if (r < 0.5) d.react('lick', 1, 1.1); else if (r < 0.75) { sfx.whine(G.pitch()); d.play('tilt', 1.1); } else { sfx.yip(G.pitch()); d.play('eager', 0.9); } } } if ((bored -= dt) < 0 && !d.busy()) { bored = R(26, 42); steal(); } } else bored = Math.max(bored, 12);
      }
      if (st === 'hold') { held.t += dt; aim(held.x, held.y, dt); obj.rotation.y += (0 - obj.rotation.y) * Math.min(1, dt * 9); obj.rotation.z += (clamp((obj.position.x - was.x) / Math.max(dt, 0.004) * -0.06, -0.4, 0.4) - obj.rotation.z) * Math.min(1, dt * 9); sense(dt); }
      else if (st === 'demo') show(dt);
      else if (st === 'give') { const u = clamp(t / 0.2, 0, 1); d.point('mouth', to); obj.position.lerpVectors(from, to, ease(u)); obj.position.y += Math.sin(u * Math.PI) * 0.08; if (u >= 1) { attach(); chew(); } }
      else if (st === 'fly') {
        const f = fly, left = f.T - t, me = job; if (!f.got) { obj.position.copy(from).addScaledVector(vel, t); obj.position.y -= 0.5 * GR * t * t; obj.rotation.x += dt * 9; if (Math.random() < dt * 26) G.spawn(TEX.star, obj.position.x, obj.position.y, obj.position.z, { vy: 0, life: 0.45, size: 0.12 }); }
        if (!f.up && left < 0.34) { f.up = true; d.move = null; d.play('jumpCatch', 0.7, function () { if (me !== job) return; G.land(); if (!f.got) attach(); chew(); }); d.jumpH = f.J; } if (f.up && !f.got && left < 0.12) { d.point('mouth', to); obj.position.lerp(to, clamp(1 - left / 0.12, 0, 1)); if (left <= 0) { f.got = true; attach(); sfx.munch(); trick('catch'); } }
      } else if (st === 'floor') { const p = obj.position; vel.y -= GR * dt; p.addScaledVector(vel, dt); obj.rotation.x += (-1.45 - obj.rotation.x) * Math.min(1, dt * 7); if (p.y < 0.04) { p.y = 0.04; if (fly.n++ < 1) { vel.y = 1.3; vel.x *= 0.5; vel.z *= 0.5; sfx.step(0.4); fx.crumbs({ x: p.x, y: 0.06, z: p.z }, 4, { colors: CRUMB, v: 0.6, up: 0.8, s: 0.014 }); } else { vel.set(0, 0, 0); obj.glow.visible = false; fetch(); } } }
      else if (st === 'pick' && d.action === 'pick' && fly && !fly.got) { const u = (d.t - d.actionStart) / d.actionDur; if (u > 0.24) { d.point('mouth', to); to.y = Math.max(0.05, to.y); obj.position.lerpVectors(from, to, ease((u - 0.24) / 0.2)); if (u > 0.44) { fly.got = true; attach(); } } }
      else if (st === 'next' && t > 0.5 && G.canPlay()) place(true);
    };
    X.feel = function () { const d = G.dog(), g = d.growth, C = G.toys.screen(obj.position), M = G.toys.screen(d.point('mouth', tm2)), H = G.toys.screen(tmp.set(d.root.position.x, d.root.position.y + d.A.hy * g, d.root.position.z)); return { md: Math.hypot(C.x - M.x, C.y - M.y) / H.px / g, up: overHead(obj.position), mx: (M.x - H.x) / H.px / g, my: (H.y - M.y) / H.px / g, cx: (C.x - H.x) / H.px / g }; };
    void Q; return X;
  };
  window.Treat.goals = GOALS;
})();
