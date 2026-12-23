/* toys.js: a ball and a frisbee that really fly. A finger grabs them, the swipe gives them direction and strength, they bounce and roll,
   and the dog works out where it can catch them and brings them back. It also knows which part of the dog is under a finger.
   window.Toys(G) -> { enter, leave, down, move, up, update, throwTo, zone, screen, place, yield, busy, at } */
(function () {
  'use strict';
  const T = THREE, V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, R = function (a, b) { return a + Math.random() * (b - a); }, ease = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const FPS = 60, GR = 10.5, RAD = { ball: 0.16, frisbee: 0.045 }, TAU = Math.PI * 2;
  /* where they wait for a hand: [x, z] from the middle of the picture, for wide and for tall screens */
  const REST = { living: [[0.98, 1.3], [0.5, 1.2]], park: [[-0.98, 1.32], [0.5, 1.32]] };
  window.Toys = function (G) {
    const X = {}, sfx = G.sfx, fx = G.fx, cam = G.camera, rig = G.rig, props = G.props, canvas = G.canvas;
    let kind = '', obj = null, st = 'off', room = '', t = 0, path = null, plan = null, held = null, job = 0, own = false, streak = 0, off = 0, bored = 9, pal = false, nudge = 3, late = 0; const pos = V(), tmp = V(), tm2 = V(), from = V(), was = V();

    /* ---------- screen and room ---------- */
    const lens = function () { const r = canvas.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, k: r.height / 2 / Math.tan(cam.fov * Math.PI / 360) }; };
    X.screen = function (p) { const q = lens(); tm2.copy(p).applyMatrix4(cam.matrixWorldInverse); const d = Math.max(0.1, -tm2.z); return { x: q.x + tm2.x / d * q.k, y: q.y - tm2.y / d * q.k, px: q.k / d, d: d }; };
    const inRoom = function (x, y, d, out) { const q = lens(); return out.set((x - q.x) / q.k * d, (q.y - y) / q.k * d, -d).applyMatrix4(cam.matrixWorld); };
    X.room = inRoom;
    const home = function () { const q = (REST[room] || REST.park)[G.tall() ? 1 : 0]; return [rig.x + q[0], Math.min(0.2, rig.z) + q[1]]; };
    /* a little smaller between the teeth than in the hand, and it changes little by little */
    let big = 1; const Q = new T.Quaternion(), Q1 = new T.Quaternion(); const size = function () { obj.scale.setScalar((kind === 'ball' ? RAD.ball : 1) * big); };
    const toRoom = function () { if (obj.parent !== G.scene) { obj.getWorldPosition(pos); G.scene.add(obj); obj.position.copy(pos); } size(); G.dog().carry = 0; };

    /* ---------- the flight, worked out in advance so that the dog can meet it ---------- */
    function fly(p, v, k) {
      const w = G.worlds.now(), B = w ? w.def.bounds : [-3, 3, -3, 2], bl = w ? w.blocks.concat(G.things()) : [], r = RAD[k], disc = k === 'frisbee', P = [], hits = [], h = 1 / FPS; let x = p.x, y = p.y, z = p.z, vx = v.x, vy = v.y, vz = v.z, still = 0;
      const bounce = function (nx, nz) { const d = vx * nx + vz * nz; if (d < 0) { vx -= 1.55 * d * nx; vz -= 1.55 * d * nz; if (d < -0.7) hits.push([P.length / 3, -d, 'side']); } };
      for (let i = 0; i < FPS * 7; i++) {
        P.push(x, y, z); const s = Math.hypot(vx, vz), low = y <= r + 0.002;
        if (disc) { if (!low) { const lift = Math.min(1.02, s * s / 30); vy += (-GR * (1 - lift) * 0.55 - vy * 1.5) * h; const f = Math.exp(-0.42 * h), c = (v.w || 0) * h; vx *= f; vz *= f; const a = vx * Math.cos(c) - vz * Math.sin(c); vz = vx * Math.sin(c) + vz * Math.cos(c); vx = a; } else { const f = Math.exp(-6 * h); vx *= f; vz *= f; } }
        else if (!low || vy > 0) vy -= GR * h; else { const f = Math.exp(-1.35 * h); vx *= f; vz *= f; }
        x += vx * h; y += vy * h; z += vz * h;
        if (y < r) { y = r; if (vy < -0.8) { hits.push([P.length / 3, -vy, 'floor']); vy = disc ? 0 : -vy * 0.56; vx *= disc ? 0.6 : 0.78; vz *= disc ? 0.6 : 0.78; } else vy = 0; }
        if (x < B[0]) { x = B[0]; bounce(1, 0); } if (x > B[1]) { x = B[1]; bounce(-1, 0); } if (z < B[2]) { z = B[2]; bounce(0, 1); } if (z > B[3] + 0.4 && vz > 0) { z = B[3] + 0.4; bounce(0, -1); }
        if (y < 1.1) for (const c of bl) { const dx = x - c[0], dz = z - c[1], l = Math.hypot(dx, dz) || 0.01, q = c[2] + r; if (l < q) { x = c[0] + dx / l * q; z = c[1] + dz / l * q; bounce(dx / l, dz / l); } }
        if (y <= r + 0.002 && Math.hypot(vx, vz) < 0.12) { if (++still > 6) break; } else still = 0;
      }
      return { P: P, n: P.length / 3, hits: hits };
    }
    /* never out of the garden: the same swipe with a little less strength */
    function aim(p, v, k) { const w = G.worlds.now(), B = w ? w.def.bounds : [-3, 3, -3, 2]; for (let i = 0; i < 12; i++) { const f = fly(p, v, k); if (!f.hits.some(function (q) { const j = q[0] * 3; return q[2] === 'side' && (f.P[j] <= B[0] + 0.05 || f.P[j] >= B[1] - 0.05 || f.P[j + 2] <= B[2] + 0.05); })) return f; v.x *= 0.88; v.z *= 0.88; } return fly(p, v, k); }
    const at = function (i, out) { const j = clamp(Math.floor(i), 0, path.n - 1) * 3, k = Math.min(j + 3, (path.n - 1) * 3), u = clamp(i - Math.floor(i), 0, 1), P = path.P; return out.set(P[j] + (P[k] - P[j]) * u, P[j + 1] + (P[k + 1] - P[j + 1]) * u, P[j + 2] + (P[k + 2] - P[j + 2]) * u); };
    /* the first moment at which the dog can be there: in the air if it is low enough for a jump, or else rolling on the floor */
    function meet() {
      const d = G.dog(), g = d.growth, p = d.root.position, w = G.worlds.now(), B = w ? w.def.bounds : [-3, 3, -3, 2], i0 = Math.floor(t * FPS), run = 4.6; let last = null;
      for (let i = i0 + 8; i < path.n; i += 2) {
        const x = path.P[i * 3], y = path.P[i * 3 + 1], z = path.P[i * 3 + 2], s = i / FPS, sure = x > B[0] + 0.2 && x < B[1] - 0.2 && z > B[2] + 0.2 && z < B[3] - 0.3, need = Math.max(0, Math.hypot(x - p.x, z - p.z) - 0.55 * g) / run + 0.42; if (s - t < need) continue;
        const down = i > 2 && path.P[i * 3 + 1] < path.P[i * 3 - 5]; if (sure && down && y > 0.5 * g && y < 1.22 * g && s - t > need + 0.1) return { t: s, x: x, y: y, z: z, air: true };
        if (y < 0.3) { last = { t: s, x: x, y: y, z: z, air: false }; return last; }
      }
      const e = (path.n - 1) * 3; return { t: Math.max(t + 0.6, path.n / FPS), x: path.P[e], y: path.P[e + 1], z: path.P[e + 2], air: false };
    }

    /* ---------- the throw ---------- */
    function launch(v, mine) {
      size(); obj.visible = true; path = aim(obj.position, v, kind); t = 0; st = 'fly'; own = !!mine; const me = ++job, d = G.dog(), c = G.cur(); from.copy(obj.position); path.hit = 0; bored = 12;
      if (!own) { G.busy(true); G.unhint(); c.n.fetches++; G.guide.rest(); if (room === 'park') G.shoot(1.04 * 1.12); sfx.whoosh(); sfx.yip(G.pitch()); }
      pal = G.comp.on(); if (pal && !own) G.comp.person().watch = X.at; if (!d.busy() || own) d.play('eager', 0); G.after(own ? 0.05 : 0.14, function () { if (me === job) chase(me); });
    }
    function chase(me) {
      const d = G.dog(), g = d.growth, p = d.root.position; plan = meet(); const dx = plan.x - p.x, dz = plan.z - p.z, L = Math.hypot(dx, dz) || 1, near = (plan.air ? 0.3 : 0.62) * g; if (pal) G.comp.clear(plan);
      const x = plan.x - dx / L * Math.min(near, L), z = plan.z - dz / L * Math.min(near, L); plan.here = false; plan.me = me;
      if (L < near + 0.12) { plan.here = true; d.faceTo(plan.x, plan.z); } else G.go(x, z, own ? 3.6 : 4.7, function () { if (me !== job) return; plan.here = true; if (plan.air) d.faceTo(from.x, from.z); else d.faceTo(plan.x, plan.z); d.play('eager', 0); });
    }
    function take(me) {
      const d = G.dog(); st = 'mouth'; d.mouthSlot.add(obj); d.carry = 1; d.watch = null; fit(); (kind === 'ball' ? sfx.squeak : sfx.swish)();
      if (own || me !== job) return; const far = Math.hypot(plan.x - from.x, plan.z - from.z), best = G.cur().best;
      if (plan.air) { streak++; G.burst3(G.TEX.star, d.point('head', tmp), 8 + Math.min(8, streak * 2), { size: 0.3, spread: 0.9 }); for (let i = 0; i < Math.min(5, streak + 1); i++) G.after(i * 0.09, function () { sfx.note(i); }); G.banner(streak > 1 ? '{i:star} x' + streak : G.L('¡Qué atrapada!', 'What a catch!'), 1300, 'low'); G.earn(1, d); G.did('air'); } else streak = 0;
      if (room === 'park' && far > (best.far || 0) + 0.4 && far > 3.5) { const first = !best.far; best.far = Math.round(far * 10) / 10; if (!first) G.after(plan.air ? 1.5 : 0.2, function () { if (me === job) G.banner('{i:trophy} ' + G.L('Récord: ', 'Record: ') + Math.round(best.far) + ' m', 1700, 'low'); }); }
    }
    const fit = function () {
      const d = G.dog(), inv = 1 / (d.growth * d.headScale), b = kind === 'ball'; obj.position.set(0, b ? -0.035 : -0.01, b ? 0.065 : 0.11); obj.rotation.set(0, 0, 0); obj.scale.setScalar((b ? RAD.ball : 1) * big * inv); if (d.action !== 'pick') return;
      /* it is still on the floor: it neither sinks nor tilts until the head comes up */
      d.mouthSlot.getWorldQuaternion(Q1).invert(); if (!b) obj.quaternion.slerp(Q1, 1 - ease(((d.t - d.actionStart) / d.actionDur - 0.5) / 0.4)); obj.getWorldPosition(pos); const low = (b ? RAD.ball * big : 0.05) + 0.005 - pos.y; if (low > 0) obj.position.add(tmp.set(0, low * inv, 0).applyQuaternion(Q1));
    };
    function bring(me) {
      /* in front of the player, next to the place where the toy will wait once the camera is back */
      const d = G.dog(), q = (REST[room] || REST.park)[G.tall() ? 1 : 0], x0 = clamp(d.root.position.x * 0.3, -0.6, 0.6) + q[0], bx = x0 + (q[0] > 0 ? -0.74 : 0.74), bz = Math.min(0.72, q[1] - 0.3); if (pal) G.comp.clear({ x: bx, z: bz }); G.go(bx, bz, own ? 2.4 : 4.4, function () { if (me !== job) return; const h = home(); d.faceTo(h[0], h[1] + 0.4); G.after(0.3, function () { if (me === job) drop(me); }); });
    }
    function drop(me) {
      const d = G.dog(), h = home(), mine = own; toRoom(); path = fly(obj.position, V((h[0] - obj.position.x) * 0.85, 0.8, (h[1] - obj.position.z) * 0.85), kind); path.hit = 0; t = 0; st = 'roll'; own = false; job++; G.frameRoom(); if (G.comp.on()) G.comp.reset(); void me;
      if (mine) { sfx.yip(G.pitch()); d.play('bow', 1.2, function () { d.face(0.45); }); return; }
      G.busy(false); G.earn(2, d); G.did('throw'); G.add('fun', 13); G.add('energy', -4); G.add('clean', -2.5); G.add('love', 2); G.celebrate(7); sfx.bark(G.pitch()); d.play('happy', 0.84, function () { d.play('bow', 1.0, function () { d.face(0.45); }); if (G.cur().stats.energy < 30) G.hint('h_tired'); G.thrown(); });
    }

    /* ---------- the hand ---------- */
    X.down = function (x, y) {
      if (!obj || !obj.visible || (st !== 'rest' && st !== 'roll') || !G.canPlay()) return false; const s = X.screen(obj.position), r = Math.max(46, s.px * (kind === 'ball' ? 0.3 : 0.4)); if (Math.hypot(s.x - x, s.y - y) > r) return false; return X.grab(x, y);
    };
    /* now: it comes from the tray and it is already under the finger */
    X.grab = function (x, y, now) {
      if (!obj || !/^(rest|roll)$/.test(st) || !G.canPlay()) return false; const s = X.screen(obj.position);
      if (G.health.block()) return !now; const d = G.dog(); if (!G.ready()) return false; job++; own = false; st = 'hold'; held = { x: x, y: y, x0: x, y0: y, d: s.d * 0.86, log: [[performance.now(), x, y]], t: 0, far: 0 }; sfx.squeak(); d.move = null; d.play('eager', 0); if (now) { inRoom(x, y - 34, held.d, obj.position); obj.position.y = Math.max(0.2, obj.position.y); } d.face(clamp((obj.position.x - d.root.position.x) * 0.5, -0.7, 0.7)); G.guide.rest(12); return true;
    };
    /* while it leaves the tray its picture is enough */
    X.veil = function (v) { if (obj && st !== 'away' && st !== 'off') obj.visible = !v; };
    X.move = function (x, y) { if (!held) return; held.far += Math.hypot(x - held.x, y - held.y); held.x = x; held.y = y; held.log.push([performance.now(), x, y]); if (held.log.length > 40) held.log.shift(); };
    X.up = function (cancel) {
      if (st !== 'hold' || !held) return; const q = held, L = q.log, n = L.length - 1, now = performance.now(), H = canvas.getBoundingClientRect().height || 1; held = null; let i = n; while (i > 0 && now - L[i - 1][0] < 130) i--; const dt = Math.max(0.016, (L[n][0] - L[i][0]) / 1000), late = now - L[n][0] > 110; let vx = i < n && !late ? (L[n][1] - L[i][1]) / dt / H : 0, vy = i < n && !late ? (L[i][2] - L[n][2]) / dt / H : 0;
      const tap = q.far < 14 && now - L[0][0] < 450; if (tap && !cancel) { vx = R(-0.5, 0.5); vy = R(1.3, 2.0); } const s = Math.hypot(vx, vy); if (cancel || s < 0.35) { letGo(); return; }
      const p = clamp((s - 0.35) / 2.9, 0, 1), up = Math.max(0.2, vy / s), sd = vx / s, S = kind === 'ball' ? 3.6 + 6.2 * p : 5.6 + 4.2 * p, sn = Math.sin(rig.yaw), cs = Math.cos(rig.yaw), v = V(S * (sd * cs * 0.8 - up * sn), kind === 'ball' ? 3.7 + 2.5 * p : 1.5 + 0.9 * p, S * (-sd * sn * 0.8 - up * cs)); if (kind !== 'ball') v.w = -sd * 0.55; launch(v);
    };
    /* let go without a throw: it falls, bounces a little and rolls back to its place */
    function letGo() { const h = home(); held = null; path = fly(obj.position, V((h[0] - obj.position.x) * 0.9, 0.2, (h[1] - obj.position.z) * 0.9), kind); path.hit = 0; t = 0; st = 'roll'; const d = G.dog(); if (d.action === 'eager') d.play('tilt', 0.9, function () { d.face(0.45); }); }

    /* a tap on the grass: the friend takes it, winds up and throws it there */
    X.throwTo = function (x, z) {
      if (!obj || G.health.block() || !G.ready()) return; const w = G.worlds.now(), B = w.def.bounds; x = clamp(x, B[0] + 0.5, B[1] - 0.5); z = clamp(z, B[2] + 0.4, 0.8); const me = ++job, to = function (p) {
        if (me !== job) return; obj.position.copy(p); const L = Math.hypot(x - p.x, z - p.z), disc = kind === 'frisbee', s = clamp(0.62 + L * 0.05, 0.66, 1.05); if (disc) { const k = clamp(L * 1.25, 4.6, 9) / (L || 1); launch(V((x - p.x) * k, 1.4, (z - p.z) * k)); } else launch(V((x - p.x) / s, (RAD.ball - p.y + 0.5 * GR * s * s) / s, (z - p.z) / s)); };
      G.busy(true); G.guide.rest(); const d = G.dog(); d.play('eager', 0); if (st === 'mouth') toRoom(); obj.visible = true; size(); if (G.comp.on()) { st = 'given'; G.comp.toss(obj, x, z, to); } else { st = 'given'; G.after(0.15, function () { to(obj.position.clone()); }); }
    };

    /* ---------- coming and going ---------- */
    X.enter = function (r, k) { X.leave(); room = r; kind = REST[r] ? k : ''; if (!kind) return; obj = props[kind]; streak = 0; big = 1; X.place(true); };
    X.place = function (drop1) { if (!kind) return; const h = home(); G.scene.add(obj); size(); obj.rotation.set(0, 0, 0); obj.visible = true; if (drop1) { obj.position.set(h[0], 1.1, h[1]); path = fly(obj.position, V(0, 0, 0), kind); path.hit = 9; t = -0.25; st = 'roll'; } else { obj.position.set(h[0], RAD[kind], h[1]); st = 'rest'; } };
    X.leave = function () { job++; held = null; plan = null; path = null; own = false; const d = G.dog(); if (d) { d.carry = 0; d.watch = null; d.rub = 0; } [props.ball, props.frisbee].forEach(function (o) { if (o.parent !== G.scene) G.scene.add(o); o.visible = false; }); st = 'off'; kind = ''; obj = null; };
    /* the player wants something else from the dog while it plays by itself */
    X.yield = function () { if (!own) return; const m = st === 'mouth'; if (m) toRoom(); own = false; job++; if (m || st === 'fly') { const h = home(); path = fly(obj.position, V((h[0] - obj.position.x) * 0.9, 0.3, (h[1] - obj.position.z) * 0.9), kind); path.hit = 0; t = 0; st = 'roll'; } };
    X.busy = function () { return st === 'hold' || st === 'fly' || st === 'mouth' || st === 'given'; };
    X.at = function () { return obj && obj.visible ? obj.getWorldPosition(pos) : null; };
    X.state = function () { return { st: st, kind: kind, plan: plan, streak: streak, own: own, t: t }; };

    /* ---------- the parts of the dog under a finger ---------- */
    const PART = [['nose', 0.115], ['paw', 0.13, 'leg0d', 0], ['paw', 0.13, 'leg1d', 1], ['ear', 0.16, 'earL2', -1], ['ear', 0.16, 'earR2', 1], ['tail', 0.17, 'tail2'], ['tail', 0.17, 'tail4']];
    X.zone = function (x, y, ray) {
      const d = G.dog(), g = d.growth; let best = null, bd = 1; d.point('body', tmp); const body = X.screen(tmp).d, hit = ray && ray.intersectObjects(d.hits, false)[0], dh = hit ? X.screen(hit.point).d : 99;
      PART.forEach(function (q) { const b = q[0] === 'nose' ? d.nose : d.b[q[2]]; if (!b) return; b.getWorldPosition(tmp); const s = X.screen(tmp), r = q[1] * g * (q[0] === 'nose' || q[0] === 'ear' ? d.headScale : 1); if (s.d > dh + 0.24 * g || q[0] === 'nose' && s.d > body - 0.12) return; const e = Math.hypot(s.x - x, s.y - y) / Math.max(30, r * s.px); if (e < bd) { bd = e; best = { name: q[0], side: q[3] || 0, at: tmp.clone() }; } }); return best;
    };

    /* ---------- every frame ---------- */
    X.update = function (dt, o) {
      const d = G.dog(); if (!obj || !d) return; if (!o.free) { if (st === 'hold') letGo(); if (st === 'rest' || st === 'roll') { st = 'away'; obj.visible = false; d.watch = null; } return; } if (st === 'away') X.place(true); if (st === 'hold' && !o.held) letGo();
      d.watch = (st === 'fly' || st === 'hold' || st === 'given') ? X.at : null; was.copy(obj.position); const r = RAD[kind], ball = kind === 'ball'; big += ((st === 'mouth' ? 0.75 : 1) - big) * Math.min(1, dt * 11); if (st !== 'mouth') size();
      /* whatever happens, nobody waits forever: after a while the toy is back in its place */
      if (st === 'fly' || st === 'mouth' || st === 'given') { if ((late += dt) > 16) { const mine = own; late = 0; job++; own = false; d.carry = 0; d.move = null; d.play('idle', 0); X.place(true); if (!mine) { G.busy(false); G.frameRoom(); if (G.comp.on()) G.comp.reset(); } return; } } else late = 0;
      if (st === 'hold') { const h = held, f = 1 - Math.exp(-dt * 24); h.t += dt; inRoom(h.x, h.y - 34, h.d, pos); pos.y = Math.max(r, pos.y); obj.position.lerp(pos, f); if (!ball) obj.rotation.x += (0.5 - obj.rotation.x) * f; d.face(clamp(Math.atan2(obj.position.x - d.root.position.x, 2.2), -0.9, 0.9)); if (h.t > 1.6) { h.t = R(-1.2, 0); if (Math.random() < 0.6) sfx.yip(G.pitch()); else sfx.pant(); } }
      if (st === 'fly' || st === 'roll') {
        t += dt; const i = Math.max(0, t) * FPS; at(i, obj.position); while (path.hit < path.hits.length && path.hits[path.hit][0] <= i) { const q = path.hits[path.hit++], k = clamp(q[1] / 6, 0.1, 1); if (st === 'fly' || q[1] > 1.4) { sfx.step(0.5 * k + 0.1); if (q[1] > 2.4) { sfx.thud(); for (let j = 0; j < 4; j++) fx.puff({ x: obj.position.x, y: 0.06, z: obj.position.z }, { v: [R(-0.8, 0.8), 0.3, R(-0.5, 0.5)], s: 0.13, a: 0.4 * k, life: 0.5, c: G.dustC }); } } }
        if (st === 'fly' && !own && obj.position.y > r + 0.1 && Math.random() < dt * 30) G.spawn(G.TEX.star, obj.position.x, obj.position.y, obj.position.z, { vy: 0, life: 0.45, size: 0.13 }); if (st === 'roll' && t * FPS >= path.n) { st = 'rest'; off = 0; }
      }
      if (st === 'fly' && plan) {
        const g = d.growth, me = plan.me, left = plan.t - t;
        if (plan.air && !plan.up && left < 0.34) { if (plan.here || Math.hypot(plan.x - d.root.position.x, plan.z - d.root.position.z) < 0.85 * g) { plan.up = true; d.move = null; d.faceTo(from.x, from.z); /* it turns in the air */ d.play('jumpCatch', 0.7, function () { if (me !== job) return; if (st === 'mouth') { G.land(); bring(me); } else { d.play('eager', 0); chase(me); } }); d.jumpH = clamp(plan.y / g - 0.66, 0.1, 0.95); /* no higher than the toy */ } else if (left < 0.05) chase(me); }
        if (plan.up && left < 0.12 && !plan.got) { d.point('mouth', pos); obj.position.lerp(pos, clamp(1 - left / 0.12, 0, 1)); if (left <= 0) { plan.got = true; take(me); } }
        if (!plan.air && plan.here && !plan.up && left < 0.3) { plan.up = true; const L = Math.hypot(obj.position.x - d.root.position.x, obj.position.z - d.root.position.z); d.faceTo(obj.position.x, obj.position.z); if (L > 1.05 * g) { plan.up = false; chase(me); } else d.play('pick', 0.5, function () { if (me === job) bring(me); }); }
        if (!plan.air && plan.up && !plan.got && d.action === 'pick') { const u = (d.t - d.actionStart) / d.actionDur; if (u > 0.24) { d.point('mouth', pos); pos.y = Math.max(r, pos.y); obj.position.lerp(pos, clamp((u - 0.24) / 0.2, 0, 1)); if (u > 0.44) { plan.got = true; take(me); } } }
      }
      if (st === 'mouth') fit();
      if (st === 'rest') {
        const lie = !ball && room === 'park' ? 0.1 : 0; if (!ball) { obj.rotation.x += (0.34 - obj.rotation.x) * Math.min(1, dt * 8); }
        /* it stays in the picture when the camera walks away, and now and then it hops to be seen */
        const h = home(), dx = h[0] - obj.position.x, dz = h[1] - obj.position.z, L = Math.hypot(dx, dz); off = d.move ? 0 : off + dt; if (L > (off > 0.5 ? 0.04 : 9)) { const v = Math.min(L, Math.min(3.2, 0.4 + L * 3) * dt); obj.position.x += dx / L * v; obj.position.z += dz / L * v; }
        if (o.calm) { nudge -= dt; const u = -nudge / 0.5; obj.position.y = r + lie + (u > 0 && u < 1 ? Math.sin(u * Math.PI) * 0.16 : 0); if (nudge < -0.5) nudge = R(4, 8); } else { obj.position.y += (r + lie - obj.position.y) * Math.min(1, dt * 12); nudge = Math.max(nudge, 2); }
        if (o.calm && !d.busy() && G.mood() > 0.35 && (bored -= dt) < 0) { bored = R(24, 40); if (Math.random() < 0.7) tease(); }
      }
      /* it rolls as far as it moves */
      if (st !== 'mouth' && st !== 'given') { const mx = obj.position.x - was.x, mz = obj.position.z - was.z, m = Math.hypot(mx, mz); if (ball && m > 1e-5) { tm2.set(mz / m, 0, -mx / m); obj.quaternion.premultiply(Q.setFromAxisAngle(tm2, Math.min(0.9, m / r))); } if (!ball) { spinN += dt * (st === 'fly' && obj.position.y > r + 0.02 ? 16 : 0); if (st === 'fly') obj.rotation.set(clamp(-(obj.position.z - was.z) / Math.max(dt, 0.004) * 0.02, -0.25, 0.25), spinN, clamp((obj.position.x - was.x) / Math.max(dt, 0.004) * -0.04, -0.4, 0.4)); else if (st === 'roll') { obj.rotation.x *= Math.exp(-dt * 8); obj.rotation.z *= Math.exp(-dt * 8); } } }
    };
    let spinN = 0;
    /* nobody plays with it: it goes to the ball, pounces, chases it and brings it as an invitation */
    function tease() {
      const d = G.dog(), h = [obj.position.x, obj.position.z], me = ++job, s = d.root.position.x > h[0] ? 1 : -1; own = true; G.go(h[0] + s * 0.42, h[1] - 0.72, 2.2, function () {
        if (me !== job || st !== 'rest') return; d.faceTo(h[0], h[1]); d.play('pounce', 1.2); G.after(1.0, function () { if (me !== job || st !== 'rest') return; sfx.squeak(); launch(V(-s * R(0.6, 1.8), 2.4, -R(1.4, 2.6)), true); });
      });
    }
    X.tease = function () { if (st === 'rest') tease(); }; void ease; void TAU;
    return X;
  };
})();
