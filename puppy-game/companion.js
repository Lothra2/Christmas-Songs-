/* companion.js: the child's own character inside the game. It walks next to the dog, throws the ball, pets, cheers and worries.
   window.Companion(G) -> { build, place, hide, park, toss, pet, play, cheer, tap, touch, update, on, pos } */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, S = 0.42, V = function (x, y, z) { return new T.Vector3(x, y || 0, z || 0); }, pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  /* where the character waits in each room: wide screens first, then tall ones */
  const SPOT = { living: [-1.4, -0.3], kitchen: [-1.85, -0.35], bath: [-1.8, -0.75], salon: [-1.85, -0.45], park: [1.2, 0.95], bedroom: [1.8, -0.5], vet: [-1.8, -0.3] };
  const TALL = { living: [-0.98, -0.65], kitchen: [-1.12, -0.75], bath: [-1.12, -1.25], salon: [-0.98, -1.1], park: [-0.92, 0.45], bedroom: [-1.12, -1.2], vet: [-1.15, -0.7] };
  /* a person made by avatar.js that can walk and look at things. The doctor is one too */
  window.Person = function (G, root, size) {
    const g = new T.Group(), D = root.userData, p = g.position, X = { g: g, D: D, yaw: 0, want: 0, path: [], speed: 1.5, cb: null, size: size, t: Math.random() * 9, watch: null, stay: null };
    root.scale.setScalar(size); root.position.y = 2.545 * size; g.add(root); D.calm = true; D.speed = 0;
    const tx = document.createElement('canvas'); tx.width = tx.height = 64; { const x = tx.getContext('2d'), q = x.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(30,12,44,.8)'); q.addColorStop(1, 'rgba(30,12,44,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }
    const st = new T.CanvasTexture(tx); st.own = true; const sh = new T.Mesh(new T.PlaneGeometry(1.5 * size, 1.1 * size), new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0.75 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; g.add(sh);
    X.at = function (x, z, yaw) { p.set(x, 0, z); X.path = []; X.cb = null; D.speed = 0; X.yaw = X.want = yaw === undefined ? X.yaw : yaw; g.rotation.y = X.yaw; };
    X.go = function (x, z, speed, cb) { X.path = G.worlds.route(p.x, p.z, x, z, 0.24); X.speed = speed || 1.6; X.cb = cb || null; X.stay = null; };
    X.walking = function () { return X.path.length > 0; };
    X.arrive = function () { X.path = []; D.speed = 0; const f = X.cb; X.cb = null; if (f) f(); };
    X.face = function (x, z) { X.stay = Math.atan2(x - p.x, z - p.z); };
    X.play = function (n) { D.play(n); return D.lasts(n); };
    X.hand = function (i, out) { out = out || V(); D.arms[i].H.localToWorld(out.set(0, -0.15, 0.02)); return out; };
    X.update = function (dt) {
      X.t += dt; let sp = 0;
      if (X.path.length) {
        const q = X.path[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), st = X.speed * dt; if (d < Math.max(0.05, st)) { p.x = q[0]; p.z = q[1]; X.path.shift(); if (!X.path.length) { const f = X.cb; X.cb = null; if (f) f(); } } else { p.x += dx / d * st; p.z += dz / d * st; X.want = Math.atan2(dx, dz); } sp = X.path.length ? X.speed : 0;
      }
      D.speed = sp; let look = null;
      if (!sp) { const w = X.watch && X.watch(); let a = 0; if (w) a = Math.atan2(w.x - p.x, w.z - p.z); X.want = X.stay !== null ? X.stay : a * 0.42; if (w) { look = Math.atan2(Math.sin(a - X.yaw), Math.cos(a - X.yaw)); if (Math.abs(look) > 1.5) look = 0; D.lookY = Math.max(-0.2, Math.min(0.32, (1.25 * size / 0.42 - w.y) * 0.24)); } }
      D.look = D.acting() && !/look|wave|clap|cheer/.test(D.acting()) ? null : look; if (D.look === null) D.lookY = 0;
      const d = Math.atan2(Math.sin(X.want - X.yaw), Math.cos(X.want - X.yaw)); X.yaw += d * (1 - Math.exp(-dt * 8)); g.rotation.y = X.yaw; D.anim(X.t, dt);
    };
    X.show = function (v) { if (v && !g.parent) G.scene.add(g); if (!v && g.parent) G.scene.remove(g); };
    X.shown = function () { return !!g.parent; };
    return X;
  };

  window.Companion = function (G) {
    const X = {}, sfx = G.sfx; let P = null, key = '', room = '', job = false, idle = 4, touchN = 0, petN = 0, hug = 0, front = 0, thrown = false; const sp = new T.Sphere(), hit = V(), tmp = V();
    X.on = function () { return !!(P && P.shown()); }; X.pos = function () { return P.g.position; }; X.person = function () { return P; }; X.busy = function () { return job || (P && P.walking()); };
    const watch = function () { const d = G.dog(), w = G.treat && G.treat.gaze() || G.wild && G.wild.gaze(); return w || (d && d.root.visible ? d.point('head', tmp) : null); };
    X.build = function () {
      const p = G.state().player, k = p.avatar + JSON.stringify(p.face); if (P && k === key) return; if (P) { P.show(false); window.Fast.free(P.g); } key = k;
      P = window.Person(G, window.Avatar.build(p.avatar, p.face, { lite: 1.42 }), S); P.watch = watch;
    };
    /* the boutique and the designer cover one side of a wide screen: the character comes closer */
    let half = false; X.aside = function (on) { half = on; }; const spot = function (r) { return half && r === 'salon' && !G.tall() ? [-1.32, -0.95] : (G.tall() ? TALL : SPOT)[r]; };
    X.home = function () { return spot(room); };
    /* seen from the camera, would somebody who stands at x, z hide the dog? */
    const hides = function (x, z, q) { const C = G.camera.position, a = C.z - z, b = C.z - q.z; return b - a > 0.12 && a > 0.3 && Math.abs((x - C.x) * b / a + C.x - q.x) < 0.78; };
    /* next to the dog and a little behind, on the side where there is picture left */
    const beside = function (q) { const p = P.g.position, m = G.camera.position.x, lim = G.tall() ? 1.02 : 2.2; let s = p.x < q.x ? -1 : 1; if (Math.abs(q.x + s * 1.12 - m) > lim + 0.12) s = -s; return [q.x + s * 1.12, q.z - 0.32]; };
    const rest = function (q) { const h = spot(room); return !h || hides(h[0], h[1], q) || Math.hypot(h[0] - q.x, h[1] - q.z) < 1 ? beside(q) : h; };
    /* the dog is going to run to q and jump there: the character leaves that picture and that way, to the nearest place that can be seen */
    X.clear = function (q) {
      if (!X.on()) return; if (thrown) { thrown = false; G.after(0.3, function () { if (!P.shown() || !G.toys.busy()) return; job = false; X.calm(); X.clear(q); }); return; } if (job) return;
      const p = P.g.position, o = G.dog().root.position, a = { x: o.x, z: o.z }, m = { x: (a.x + q.x) / 2, z: (a.z + q.z) / 2 }, C = G.camera.position, dx = q.x - a.x, dz = q.z - a.z, L = dx * dx + dz * dz || 1, half1 = G.tall() ? 0.74 : 0.62;
      const off = function (x, z) { const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)); return Math.hypot(a.x + dx * k - x, a.z + dz * k - z); }, side = function (x, z) { return (x - a.x) * dz - (z - a.z) * dx; };
      const bad = function (x, z) { return (hides(x, z, q) ? 6 : 0) + (hides(x, z, m) ? 2 : 0) + Math.max(0, 0.95 - off(x, z)) * 4 + Math.max(0, Math.abs(tmp.set(x, 0.8, z).project(G.camera).x) - half1) * 7; };
      const here = bad(p.x, p.z); if (here < 0.5) return; let best = null, low = here - 0.4;
      for (let i = -8; i < 9; i++) for (let j = 0; j < 9; j++) { const x = C.x + i * 0.34, z = Math.min(a.z, q.z) - 1.3 + j * 0.3; if (G.worlds.space(x, z) < 0.24) continue; const v = bad(x, z) + Math.hypot(x - p.x, z - p.z) * 0.35 + (side(x, z) * side(p.x, p.z) < 0 && off((x + p.x) / 2, (z + p.z) / 2) < 0.8 ? 1.2 : 0); if (v < low) { low = v; best = [x, z]; } }
      if (best) P.go(best[0], best[1], 3.1);
    };
    /* two bodies, never one inside the other: the head, the snout and the trunk of the dog against the head and the trunk of the character.
       Whoever is too close steps back, the character first and the dog when there is no room left on the screen */
    const A = V(), B = V(), push = [0, 0]; let blocked = 0;
    const gap = function (ax, ay, az, ra, b, rb) { const dy = ay - b.y, need = (ra + rb) * (ra + rb) - dy * dy; if (need <= 0) return; let x = ax + push[0] - b.x, z = az + push[1] - b.z, l = Math.hypot(x, z); const o = Math.sqrt(need) - l; if (o <= 0) return; if (l < 0.02) { x = ax < 0 ? -1 : 1; z = 0; l = 1; } push[0] += x / l * o; push[1] += z / l * o; };
    X.apart = function (dt) {
      const d = G.dog(); if (!d || !d.root.visible || !P.shown()) return 0; const p = P.g.position, q = d.root.position, g = d.growth || 1, hs = g * (d.headScale || 1), wide = P.D.wide || 1.04; push[0] = push[1] = 0; P.D.head.getWorldPosition(A);
      for (let i = 0; i < 2; i++) { gap(A.x, A.y, A.z, S * wide, d.point('head', B), 0.375 * hs); gap(A.x, A.y, A.z, S * wide, d.point('mouth', B), 0.17 * hs); gap(A.x, A.y, A.z, S * wide, d.point('body', B), 0.29 * g); gap(p.x, 0.42, p.z, 0.19, d.point('body', B), 0.3 * g); gap(p.x, 0.42, p.z, 0.19, d.point('chest', B), 0.3 * g); }
      if (d.S.fold > 0.02) ['earL2', 'earR2'].forEach(function (n) { gap(p.x, 0.16, p.z, 0.24, d.b[n].getWorldPosition(B), (0.1 + 0.2 * d.S.fold) * g); }); /* ears spread on the floor: a step aside */
      const l = Math.hypot(push[0], push[1]); if (l < 0.004) return 0; const k = Math.min(1, (1.1 + l * 5) * dt / l), lim = G.tall() ? 1.02 : 2.3, x0 = p.x; p.x += push[0] * k; p.z += push[1] * k; const x1 = Math.max(-lim, Math.min(lim, p.x)); if (Math.abs(x0) <= lim && x1 !== p.x) { if (!d.move) q.x -= p.x - x1; p.x = x1; } return l;
    };
    X.place = function (r) { half = false; if (!P) return; X.reset(); room = r; job = thrown = false; hug = 0; P.D.loop = null; const q = spot(r); if (!q) { P.show(false); return; } P.stay = null; P.at(q[0], q[1], 0); P.show(true); idle = 5; };
    /* during the games at home the character watches from the side, or leaves the room free for the ones that need all of it */
    X.reset = function () { if (!P) return; P.watch = watch; P.stay = null; P.hold = null; P.D.loop = null; };
    X.game = function (n) { if (/hide|cook/.test(n) || G.tall() && /cups|catch|simon/.test(n)) X.hide(); else if (/cups|catch|simon/.test(n) && P) { P.at(-1.75, -0.55, 0.3); P.show(true); } };
    X.hide = function () { if (P) { P.show(false); P.D.loop = null; } job = thrown = false; hug = 0; };
    X.play = function (n, loop) { if (!X.on() || P.walking()) return 0; P.D.loop = loop ? n : null; return P.play(n); };
    X.calm = function () { if (!P) return; P.D.loop = null; if (P.D.acting()) P.D.quit(); };
    X.cheer = function (big) { if (!X.on() || job || P.walking()) return; const a = P.D.acting(); if (a && a !== 'look' && a !== 'wave') return; P.play(pick(big ? ['cheer', 'clap', 'dance', 'twirl'] : ['clap', 'cheer', 'laugh', 'clap'])); idle = 6; };
    X.worry = function () { if (X.on() && !job && !P.walking() && P.D.acting() !== 'worry') P.play('worry'); };
    /* the wind up, and the ball leaves from the hand */
    X.toss = function (obj, x, z, cb) {
      job = true; const q = spot('park'), throwIt = function () {
        P.face(x, z); let t = -0.45; const p0 = obj.position.clone(); obj.visible = true; /* it hops from the grass into the hand */ P.hold = function (dt) { t += dt; if (t >= 0 && !obj.userData.wind) { obj.userData.wind = 1; P.play('toss'); } P.hand(1, tmp); const k = Math.min(1, (t + 0.45) / 0.38); obj.position.lerpVectors(p0, tmp, k); obj.position.y += Math.sin(k * Math.PI) * 0.35; if (t > 0.5) { P.hold = null; obj.userData.wind = 0; thrown = true; cb(obj.position.clone()); G.after(0.9, function () { thrown = false; if (P.walking()) return; job = false; P.stay = null; if (P.shown()) X.play('look'); }); } };
      }; if (Math.hypot(P.g.position.x - q[0], P.g.position.z - q[1]) > 0.5) P.go(q[0], q[1], 2.4, throwIt); else throwIt();
    };
    /* where the dog brings the toy back */
    X.beside = function () { const p = P.g.position, s = p.x > 0 ? -1 : 1; return [p.x + s * (G.tall() ? 1.1 : 1.2), p.z - 0.12]; };
    /* goes to the dog, kneels and gives love. kind: pet, hug or five */
    X.pet = function (kind, cb) {
      const d = G.dog(); if (!X.on() || job || d.busy() || !d.root.visible) return false; job = true; const p = P.g.position, q = d.root.position, s = p.x < q.x ? -1 : 1, W = G.worlds.now(), was = W && W.extra; if (W) W.extra = []; G.busy(true);
      const front = kind === 'five', x = q.x + s * (front ? 1.04 : 0.74) * Math.max(0.9, d.growth), z = q.z + (front ? 0.36 : -0.16) * d.growth; P.go(x, z, 1.9, function () {
        P.face(q.x, q.z + (front ? 0.1 : 0.16)); d.face(front ? s * 1.05 : s * 0.12); if (front) { d.setHold('sit'); G.after(0.25, function () { d.play('paw', 1.5); }); }
        G.after(0.3, function () {
          const len = P.play(kind), n = front ? 1 : 6; hug = front ? 0 : len; if (front) G.after(0.55, function () { sfx.ok(); G.burst3(G.TEX.star, P.hand(1), 9, { size: 0.24, spread: 0.3 }); });
          for (let i = 0; i < n; i++) G.after(0.4 + i * 0.42, function () { G.burst3(G.TEX.heart, d.point('head'), front ? 4 : 2, { size: 0.26 }); sfx.heart(); });
          G.after(len - 0.25, function () { if (front) d.setHold('idle'); G.add('love', 6); G.add('fun', 2); sfx.happy(G.pitch()); d.play('happy', 0.84, function () { d.face(0.45); }); G.busy(false); if (W) W.extra = was || []; G.cur().n.pets++; G.gainXp(2); if (++petN % 3 === 0) G.did('pet'); G.after(0.3, function () { if (!spot(room)) { job = false; return; } const h = room === 'living' ? [q.x + s * 1.15, q.z - 0.3] : rest(q); P.stay = null; P.go(h[0], h[1], 1.4, function () { job = false; }); if (cb) cb(); }); });
        });
      }); if (W) W.extra = was || []; return true;
    };
    X.tap = function (ray) { if (!X.on()) return null; const p = P.g.position; let b = null; [[0.45, 0.32], [1.12, 0.42]].forEach(function (q) { sp.center.set(p.x, q[0], p.z); sp.radius = q[1]; if (ray.intersectSphere(sp, hit)) { const d = hit.distanceTo(ray.origin); if (b === null || d < b) b = d; } }); return b; };
    X.touch = function (free) { if (!X.on() || job) return; sfx.pop(); G.burst3(G.TEX.star, V(P.g.position.x, 1.3, P.g.position.z), 6, { size: 0.2 }); const k = ['pet', 'sig', 'five', 'dance', 'hug'][touchN++ % 5]; if (free && /pet|five|hug/.test(k) && X.pet(k)) return; if (k === 'dance' && free) { P.play('dance'); const d = G.dog(); if (!d.busy()) { d.play('dance', 3.2, function () { G.celebrate(2); }); sfx.note(1); G.after(0.4, function () { sfx.note(3); }); G.after(0.8, function () { sfx.note(5); }); } return; } if (k === 'sig') P.D.sig(); else P.play(pick(['wave', 'cheer', 'laugh', 'twirl'])); };
    X.update = function (dt, free) {
      if (!X.on()) return; const d = G.dog(); if (P.hold) P.hold(dt); if (hug > 0) { hug -= dt; if (d) { d.petting = 0.3; d.react('lean', P.g.position.x < d.root.position.x ? -1 : 1, 0.2); } }
      P.update(dt); const near = X.apart(dt); if (P.walking()) { const e = P.path[P.path.length - 1]; blocked = near > 0.02 && Math.hypot(e[0] - P.g.position.x, e[1] - P.g.position.z) < 0.7 ? blocked + dt : Math.max(0, blocked - dt * 0.3); if (blocked > 0.25) { blocked = 0; P.arrive(); } } else blocked = 0;
      if (!d || job || P.walking()) return;
      /* keeps the dog company: a stroll when it goes far away */
      if (room === 'living' || room === 'park' && G.state().toy === 'walk') { const p = P.g.position, q = d.root.position, far = Math.hypot(p.x - q.x, p.z - q.z), h = spot(room); if (far > 2.35 || far < 0.5) { const s = p.x < q.x ? -1 : 1, tx = room === 'park' ? q.x + s * 0.95 : far < 0.62 ? h[0] : Math.max(h[0] - 0.6, Math.min(-h[0] + 0.2, q.x + s * 1.1)); P.stay = null; P.go(tx, q.z - 0.35, far > 3.4 ? 2.6 : 1.5); return; } }
      { const h = spot(room), p = P.g.position, q = d.root.position; if (h && room !== 'living' && !(room === 'park' && G.state().toy === 'walk') && !near && !d.move && !G.toys.busy() && !P.D.acting() && Math.hypot(p.x - h[0], p.z - h[1]) > 0.3 && Math.hypot(q.x - h[0], q.z - h[1]) > 1.5 && !hides(h[0], h[1], q)) { P.stay = null; P.go(h[0], h[1], 1.3); return; }
        /* never between the camera and the dog */
        front = h && !d.move && hides(p.x, p.z, q) ? front + dt : 0; if (front > 0.7 && !P.D.acting()) { front = 0; const b = beside(q); P.stay = null; P.go(b[0], b[1], 1.5); return; } }
      if (free && (idle -= dt) < 0) { idle = 11 + Math.random() * 9; if (G.cur().sick) { P.play(pick(['worry', 'worry', 'look'])); return; } const r = Math.random(); if (r < 0.4 && /living|park|kitchen/.test(room) && X.pet(pick(['pet', 'pet', 'hug', 'five']))) return; P.play(pick(['wave', 'clap', 'look', 'laugh', 'dance'])); }
    };
    return X;
  };
})();
