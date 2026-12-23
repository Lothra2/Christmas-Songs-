/* meal.js: the bowl and everything that is served in it. A deep bowl, a jug with moving water inside, a stream that falls and
   breaks on the surface, rings that travel over the water, and a scoop for the kibble.
   window.Meal(scene, fx, sfx, snd) -> { bowl, slot, RIM, FLOOR, plate, pour, scoop, lap, drip, level, surface, calm, clear, update } */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, V3 = T.Vector3, V = function (x, y, z) { return new V3(x, y, z); }, rnd = function (a, b) { return a + Math.random() * (b - a); }, sm = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  window.Meal = function (scene, fx, sfx, snd) {
    const K = window.Icons.kit, X = { RIM: 0.215, FLOOR: 0.095, k: 1 }; let time = 0;

    /* ---------- the bowl: thick, round lipped and really hollow ---------- */
    const bowl = X.bowl = new T.Group(), shell = new T.Group(), plate = new T.Group(); bowl.add(shell, plate);
    const pr = [[0, 0.004], [0.4, 0.004], [0.425, 0.012], [0.43, 0.03], [0.415, 0.09], [0.395, 0.16], [0.383, 0.197], [0.372, 0.211], [0.356, 0.215], [0.341, 0.21], [0.332, 0.195], [0.318, 0.15], [0.292, 0.115], [0.25, 0.098], [0.18, 0.093], [0, 0.092]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    const pink = K.m(0xff5c8d, 0.28, { clearcoat: 0.8, side: T.DoubleSide }), body = K.a(shell, new T.LatheGeometry(pr, 56), pink); body.castShadow = body.receiveShadow = true;
    [[0, 0.085, 0.419, 0.05, 0.042], [-0.052, 0.128, 0.41, 0.019, 0.023], [-0.018, 0.146, 0.41, 0.019, 0.024], [0.018, 0.146, 0.41, 0.019, 0.024], [0.052, 0.128, 0.41, 0.019, 0.023]].forEach(function (q) { K.b(shell, K.m(0xffffff, 0.35), q[3], q[4], 0.012, q[0], q[1], q[2] - Math.abs(q[0]) * 0.13).rotation.x = -0.12; });
    /* dishes that children cook come on a plate of their own */
    K.a(plate, new T.LatheGeometry([[0, 0.004], [0.3, 0.004], [0.34, 0.014], [0.5, 0.05], [0.51, 0.06], [0.49, 0.062], [0.34, 0.032], [0, 0.03]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 56), K.m(0xffffff, 0.2, { clearcoat: 1, side: T.DoubleSide })); K.a(plate, K.tor(0.495, 0.014), K.m(0xff7fb0, 0.25), 0, 0.059, 0, Math.PI / 2); plate.visible = false; plate.children.forEach(function (o) { o.castShadow = o.receiveShadow = true; });
    const slot = X.slot = new T.Group(); slot.position.y = X.FLOOR; bowl.add(slot, window.Bite.keep());
    X.dish = function () { const p = plate.clone(); p.visible = true; return p; };
    X.plate = function (on) { plate.visible = on; shell.visible = !on; slot.position.y = on ? 0.03 : X.FLOOR; };

    /* ---------- the water in the bowl ---------- */
    const RN = 10, rings = []; for (let i = 0; i < RN; i++) rings.push(new T.Vector4(0, 0, 9, 0)); let ri = 0; const wu = { uR: { value: rings }, uT: { value: 0 }, uMilk: { value: 0 }, uAgi: { value: 0 } };
    const HG = 'uniform vec4 uR[' + RN + ']; uniform float uT, uAgi; float hgt(vec2 p){ float h = (sin(p.x*21.+uT*2.1)*sin(p.y*19.-uT*1.7)*.0012 + sin(p.x*37.-uT*7.)*sin(p.y*41.+uT*8.)*.004*uAgi); for (int i=0;i<' + RN + ';i++){ vec4 r = uR[i]; if (r.z < 1.5) { float d = length(p - r.xy) - r.z*.42; h += r.w*.011*sin(d*62.)*exp(-d*d*210.)*(1.-r.z/1.5); } } return h; }';
    const wm = new T.ShaderMaterial({ transparent: true, uniforms: wu, vertexShader: HG + 'varying vec3 vW; varying vec2 vL; void main(){ vL = position.xz; vec4 w = modelMatrix * vec4(position, 1.); w.y += hgt(position.xz); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: HG + `varying vec3 vW; varying vec2 vL; uniform float uMilk;
        void main(){ vec2 p = vL; float e = .006, h = hgt(p); vec3 n = normalize(vec3(h - hgt(p + vec2(e, 0.)), e * .62, h - hgt(p + vec2(0., e)))), v = normalize(cameraPosition - vW), r = reflect(-v, n);
          float f = .06 + .94 * pow(1. - max(dot(n, v), 0.), 4.), edge = smoothstep(.24, .325, length(vL));
          vec3 sky = mix(vec3(.62, .80, .95), vec3(1.), smoothstep(-.1, .9, r.y)); float s = pow(max(dot(r, normalize(vec3(.35, .8, .5))), 0.), 90.) * 1.3 + pow(max(dot(r, normalize(vec3(-.6, .7, .2))), 0.), 30.) * .3;
          float ca = smoothstep(.55, 1., sin(p.x * 34. + n.x * 9. + uT) * sin(p.y * 31. + n.z * 9. - uT * 1.2)) * .16; /* light dancing on the bottom */
          vec3 wat = mix(vec3(.34, .74, .95), vec3(.62, .90, 1.), .5 + n.x * 1.4) + ca; vec3 c = mix(wat, sky, f) + s; float a = mix(.58, .8, edge) + f * .3 + s;
          vec3 mk = vec3(.96, .94, .90) * (.90 + .16 * n.x * 2. + .1 * n.z) + s * .4; mk = mix(mk, vec3(.86, .82, .80), edge * .35);
          gl_FragColor = vec4(mix(c, mk, uMilk), mix(min(a, 1.), 1., uMilk)); }` });
    const wg = (function () { const P = [0, 0, 0], I = [], NR = 12, NS = 40; for (let i = 1; i <= NR; i++) for (let j = 0; j < NS; j++) { const a = j / NS * TAU, r = i / NR; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } for (let j = 0; j < NS; j++) I.push(0, 1 + (j + 1) % NS, 1 + j); for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NS; j++) { const a = 1 + i * NS + j, b = 1 + i * NS + (j + 1) % NS; I.push(a, b, a + NS, b, b + NS, a + NS); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; })();
    const base = wg.attributes.position.array.slice(), surf = new T.Mesh(wg, wm); surf.renderOrder = 4; surf.visible = false; surf.frustumCulled = false; bowl.add(surf);
    const W = { on: false, level: 0, want: 0, rate: 3, milk: false }; let rad = 0;
    X.level = function (v, rate) { W.want = v; W.rate = rate || 3; };
    const yOf = function (l) { return 0.1 + 0.085 * l; }, rOf = function (y) { return y < 0.115 ? 0.25 + (y - 0.098) * 2.4 : y < 0.15 ? 0.292 + (y - 0.115) * 0.74 : 0.318 + (y - 0.15) * 0.3; };
    X.surface = function (l) { return yOf(l === undefined ? W.level : l) * X.k; };
    const ring = X.ring = function (x, z, a) { const r = rings[ri = (ri + 1) % RN]; r.set((x - bowl.position.x) / X.k, (z - bowl.position.z) / X.k, 0, a); };

    /* ---------- the jug: glass with a flat water line that stays level when it tips ---------- */
    const jug = new T.Group(), tip = new T.Group(); jug.add(tip); jug.visible = false; scene.add(jug);
    const glass = new T.MeshPhysicalMaterial({ color: 0xe9f7ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.26, clearcoat: 1, side: T.DoubleSide, envMapIntensity: 1.6, depthWrite: false }), JH = 0.5, jr = function (y) { return y < 0.06 ? 0.15 + y * 0.6 : y < 0.24 ? 0.186 + (y - 0.06) * 0.1 : y < 0.38 ? 0.204 - (y - 0.24) * 0.46 : 0.1396 + (y - 0.38) * 0.24; };
    (function () {
      const p = []; for (let i = 0; i <= 26; i++) { const y = i / 26 * JH; p.push(new T.Vector2(jr(y) + 0.012, y)); } const g = new T.LatheGeometry(p, 44), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = sm((y - 0.4) / 0.1) * Math.exp(-Math.pow(Math.atan2(z, -x) / 0.42, 2)); q.setX(i, x - k * 0.075); q.setY(i, y + k * 0.018); } g.computeVertexNormals(); const o = new T.Mesh(g, glass); o.renderOrder = 8; tip.add(o);
      const blue = K.m(0x4fbff5, 0.22, { clearcoat: 1 }), lip = new T.CatmullRomCurve3(Array.from({ length: 32 }, function (_, i) { const a = i / 32 * TAU, k = Math.exp(-Math.pow(Math.atan2(Math.sin(a), -Math.cos(a)) / 0.42, 2)), r = jr(JH) + 0.012; return V(Math.cos(a) * r - k * 0.075, JH + k * 0.018, Math.sin(a) * r); }), true); tip.add(new T.Mesh(new T.TubeGeometry(lip, 64, 0.011, 8, true), blue));
      const h = new T.CatmullRomCurve3([V(0.14, 0.43, 0), V(0.27, 0.45, 0), V(0.33, 0.33, 0), V(0.3, 0.19, 0), V(0.19, 0.12, 0)]); tip.add(new T.Mesh(new T.TubeGeometry(h, 32, 0.024, 12), blue)); K.a(tip, K.cyl(0.165, 0.17, 0.024, 40), blue, 0, 0.005, 0); [[-0.11, 0.24, 0.17], [0.05, 0.13, 0.19], [0.1, 0.29, 0.155]].forEach(function (q2) { const f = K.b(tip, blue, 0.03, 0.03, 0.008, q2[0], q2[1], q2[2]); f.lookAt(q2[0] * 3, q2[1], q2[2] * 3); }); tip.traverse(function (o2) { if (o2.isMesh && o2.material !== glass) o2.castShadow = true; });
    })();
    const NS = 36, NL = 14, lg = new T.BufferGeometry(), lp = new Float32Array((NS * NL + 1) * 3); (function () { const I = [0, 0, 0]; I.length = 0; for (let i = 0; i < NL - 1; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS; I.push(a, a + NS, b, b, a + NS, b + NS); } const c = NS * NL; for (let j = 0; j < NS; j++) I.push((NL - 1) * NS + j, c, (NL - 1) * NS + (j + 1) % NS); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setIndex(I); })();
    const inMat = new T.MeshPhysicalMaterial({ color: 0x7fd0f7, roughness: 0.06, transparent: true, opacity: 0.62, clearcoat: 1, envMapIntensity: 0.9, side: T.DoubleSide }), inside = new T.Mesh(lg, inMat); inside.renderOrder = 6; inside.frustumCulled = false; tip.add(inside);
    /* the water keeps its line flat in the room: every column of it is cut by the same level plane */
    function fill(y0, ang) { const s = Math.tan(Math.min(1.35, Math.abs(ang))) * Math.sign(ang); let cx = 0, cy = 0; for (let j = 0; j < NS; j++) { const a = j / NS * TAU, c = Math.cos(a); let y = y0; for (let q = 0; q < 3; q++) y = Math.max(0.03, Math.min(JH - 0.005, y0 + c * (jr(y) - 0.004) * s)); for (let i = 0; i < NL; i++) { const v = 0.022 + (y - 0.022) * i / (NL - 1), r = jr(v) - 0.004, o = (i * NS + j) * 3; lp[o] = c * r; lp[o + 1] = v; lp[o + 2] = Math.sin(a) * r; if (i === NL - 1) { cx += c * r / NS; cy += v / NS; } } } lp[NS * NL * 3] = cx; lp[NS * NL * 3 + 1] = cy; lp[NS * NL * 3 + 2] = 0; lg.attributes.position.needsUpdate = true; lg.computeVertexNormals(); }

    /* ---------- the stream: a thread of water in free fall, thinner as it speeds up ---------- */
    const SN = 30, SR = 10, sg = new T.BufferGeometry(), sp = new Float32Array(SN * SR * 3), sI = []; for (let i = 0; i < SN - 1; i++) for (let j = 0; j < SR; j++) { const a = i * SR + j, b = i * SR + (j + 1) % SR; sI.push(a, b, a + SR, b, b + SR, a + SR); } sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setIndex(sI);
    const stMat = new T.MeshPhysicalMaterial({ color: 0xbfe9ff, roughness: 0.05, transparent: true, opacity: 0.78, clearcoat: 1, envMapIntensity: 1.5 }), stream = new T.Mesh(sg, stMat); stream.visible = false; stream.frustumCulled = false; stream.renderOrder = 9; stream.castShadow = true; scene.add(stream);
    const GR = 7.5, J = { t: -1, milk: false, cb: null, a0: 0, a1: 0, ang: 0, y0: 0.36, hit: false }, S0 = V(0, 0, 0), v0 = V(0, 0, 0), pt = V(0, 0, 0);
    const T_IN = 0.45, T_TIP = 0.95, T_END = 2.75, T_OUT = 3.3, T_GONE = 3.9;
    X.pour = function (milk, cb) {
      J.t = 0; J.milk = milk; J.cb = cb; J.a0 = J.a1 = 0; J.hit = false; J.y0 = 0.37; W.on = true; W.milk = milk; W.level = W.want = 0; wu.uMilk.value = milk ? 1 : 0; surf.visible = false; jug.visible = true;
      inMat.color.set(milk ? 0xfffaf2 : 0x7fd0f7).convertSRGBToLinear(); inMat.opacity = milk ? 1 : 0.62; stMat.color.set(milk ? 0xfffaf2 : 0xc9ecff).convertSRGBToLinear(); stMat.opacity = milk ? 1 : 0.74; X.pouring = true; sfx.whoosh();
    };
    X.pourTime = T_END; const bub = function (o) { fx.crumbs(o, 1, { colors: [0xffffff], v: 0.35, up: 0.9, s: 0.009, life: 0.4 }); };
    function pourStep(dt) {
      if (J.t < 0) return; J.t += dt; const t = J.t, b = bowl.position, k = X.k, on = sm(t / T_IN) - sm((t - T_OUT) / (T_GONE - T_OUT)), ti = sm((t - T_IN) / (T_TIP - T_IN)), back = sm((t - T_END) / (T_OUT - T_END)), used = Math.max(0, Math.min(1, (t - T_TIP) / (T_END - T_TIP)));
      /* the jug tips further as it empties, always round its lip, so the water leaves from the same place */
      const ang = (ti * 0.98 + used * 0.34) * (1 - back); J.ang = ang; J.y0 = 0.37 - used * 0.21; tip.rotation.z = ang; const sx = -(jr(JH) + 0.082), sy = JH + 0.018, lx = sx * Math.cos(ang) - sy * Math.sin(ang), ly = sx * Math.sin(ang) + sy * Math.cos(ang);
      S0.set(b.x + 0.2 * k, b.y + 0.72, b.z); jug.position.set(S0.x - lx + (1 - on) * 1.1, S0.y - ly + (1 - on) * 0.95 + (1 - ti) * 0.02 + Math.sin(time * 5) * 0.003, S0.z + 0.02); fill(J.y0 + Math.sin(time * 13) * 0.004 * (ti - back), ang);
      const run = t > T_TIP - 0.1 && t < T_END, sy1 = b.y + yOf(W.level) * k; if (run) J.a1 += dt; if (!run && J.a1 > 0) J.a0 += dt;
      v0.set(-0.42 * k, -0.25, 0); const fall = (-0.25 * -1 * -1 + Math.sqrt(0.0625 + 2 * GR * (S0.y - sy1))) / GR, a1 = Math.min(J.a1, fall), a0 = Math.min(J.a0, fall); stream.visible = a1 > 0.01 && a0 < fall - 0.004;
      if (stream.visible) {
        for (let i = 0; i < SN; i++) { const a = a0 + (a1 - a0) * i / (SN - 1), vy = v0.y - GR * a, sv = Math.hypot(v0.x, vy), e = a1 < fall ? Math.min(1, (SN - 1 - i) / 3 + 0.15) : 1, w = 0.034 * k * Math.sqrt(0.55 / (sv + 0.12)) * (1 + 0.13 * Math.sin(a * 46 - time * 34) + 0.07 * Math.sin(a * 91 - time * 51)) * e * (J.a0 > 0 ? Math.min(1, i / 3 + 0.12) : 1); pt.set(S0.x + v0.x * a + Math.sin(time * 9 + a * 14) * 0.004, S0.y + v0.y * a - GR / 2 * a * a, S0.z); const nx = -vy / sv, ny = v0.x / sv; for (let j = 0; j < SR; j++) { const q = j / SR * TAU, c = Math.cos(q) * w * (1.25 - 0.25 * Math.min(1, a / 0.12)), z = Math.sin(q) * w * (1 + 0.9 * Math.max(0, 1 - a / 0.09)), o = (i * SR + j) * 3; sp[o] = pt.x + nx * c; sp[o + 1] = pt.y + ny * c; sp[o + 2] = pt.z + z; } }
        sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
      }
      const falling = a1 >= fall && a0 < fall; wu.uAgi.value += ((falling ? 1 : 0) - wu.uAgi.value) * Math.min(1, dt * 5); snd.loop('l_pour', falling ? 0.75 : 0);
      if (falling) {
        const hx = S0.x + v0.x * fall, hz = S0.z; if (!J.hit) { J.hit = true; sfx.splash(); surf.visible = true; for (let i = 0; i < 9; i++) drop(hx, sy1, hz, 1.5); }
        W.want = 1; W.level = Math.min(1, W.level + dt / (T_END - T_TIP - 0.15)); if (Math.random() < dt * 13) ring(hx + rnd(-0.02, 0.02), hz + rnd(-0.02, 0.02), rnd(0.8, 1.3)); if (Math.random() < dt * 26) drop(hx, sy1, hz, rnd(0.8, 1.35)); if (Math.random() < dt * 9) bub({ x: hx, y: sy1 + 0.01, z: hz });
      }
      if (t > T_END + 0.2 && J.cb) { const f = J.cb; J.cb = null; f(); }
      if (t > T_GONE) { J.t = -1; jug.visible = stream.visible = false; X.pouring = false; snd.loop('l_pour', 0); }
    }
    function drop(x, y, z, sp1) { const a = rnd(0, TAU); if (W.milk) fx.crumbs({ x: x, y: y + 0.01, z: z }, 1, { colors: [0xfffaf2], v: 0.5, up: sp1 * 1.1, s: 0.011, life: 0.45 }); else fx.spray({ x: x + Math.cos(a) * 0.02, y: y + 0.012, z: z + Math.sin(a) * 0.02 }, Math.cos(a) * 0.35, 0.95, Math.sin(a) * 0.35, sp1, rnd(0.006, 0.012), { w: 0.3, life: 0.45 }); }

    /* one lick of the tongue: a ring, two drops, a little less water */
    X.lap = function (p, left) { X.level(left, 5); const b = bowl.position, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), m = 0.24 * X.k, q = d > m ? m / d : 1, x = b.x + dx * q, z = b.z + dz * q; ring(x, z, 1.15); for (let i = 0; i < 2; i++) drop(x, b.y + X.surface(), z, rnd(0.7, 1.15)); };
    /* what is left on the chin falls off afterwards */
    X.drip = function (p, milk) { if (milk) fx.crumbs(p, 1, { colors: [0xfffaf2], v: 0.05, up: 0.05, s: 0.011, life: 0.7 }); else fx.spray(p, 0, -0.2, 0, 0.2, 0.0105, { w: 0.08, life: 0.9 }); };

    /* ---------- the scoop: kibble slides out and every piece finds its place in the pile ---------- */
    const scoop = new T.Group(); scoop.visible = false; scene.add(scoop); (function () { const y = K.m(0xffc83c, 0.25, { clearcoat: 1, side: T.DoubleSide }), g = new T.CylinderGeometry(0.15, 0.13, 0.36, 28, 1, true, Math.PI * 0.42, Math.PI * 1.16); const a = K.a(scoop, g, y, 0, 0, 0, 0, 0, Math.PI / 2); a.rotation.set(0, 0, Math.PI / 2); const e = K.b(scoop, y, 0.028, 0.135, 0.14, 0.175, 0, 0); void e; K.b(scoop, y, 0.13, 0.032, 0.036, 0.3, 0.02, 0); K.b(scoop, K.m(0xff5c8d, 0.3), 0.045, 0.045, 0.045, 0.42, 0.02, 0); for (let i = 0; i < 26; i++) { const o = K.b(scoop, K.m([0x9a5a2c, 0xc27a3e, 0xb5682c][i % 3], 0.75), 0.045, 0.032, 0.045, -0.13 + (i % 7) * 0.043, -0.055 + ((i * 7) % 5) * 0.022, -0.075 + ((i * 3) % 6) * 0.03); o.rotation.set(i, i * 2, 0); o.userData.load = i; } scoop.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); })();
    const C = { t: -1, bits: null, cb: null, n: 0 };
    X.scoop = function (bits, cb) { C.t = 0; C.cb = cb; C.n = 0; C.bits = bits.map(function (o, i) { o.visible = false; return { o: o, y: o.position.clone(), at: 0.72 + i / bits.length * 0.95, r: o.rotation.clone() }; }); scoop.visible = true; X.pouring = true; sfx.whoosh(); };
    function scoopStep(dt) {
      if (C.t < 0) return; C.t += dt; const t = C.t, b = bowl.position, k = X.k, on = sm(t / 0.45) - sm((t - 1.95) / 0.5), tp = sm((t - 0.45) / 0.3) * (1 - sm((t - 1.8) / 0.3)), used = Math.max(0, Math.min(1, (t - 0.72) / 0.95));
      scoop.rotation.z = tp * (0.75 + 0.25 * used) + Math.sin(t * 36) * 0.045 * (used > 0 && used < 1 ? 1 : 0); scoop.position.set(b.x + 0.27 * k + (1 - on) * 1.1, b.y + 0.66 + (1 - on) * 0.9, b.z); scoop.children.forEach(function (o) { if (o.userData.load !== undefined) o.visible = o.userData.load / 26 > used; });
      const inv = 1 / (k * (slot.scale.x || 1)), sx = 0.1 * inv, sy = 0.5 * inv; let left = 0;
      C.bits.forEach(function (q) { const a = (t - q.at) / 0.36; if (a < 0) { left++; return; } const o = q.o; o.visible = true; if (a >= 1) { if (!q.done) { q.done = 1; C.n++; if (C.n % 3 === 1) sfx.kib(); if (C.n % 9 === 0) X.rattle = 0.25; } const s = Math.max(0, 1 - (a - 1) * 2.2); o.position.set(q.y.x, q.y.y + Math.abs(Math.sin((a - 1) * 9)) * 0.045 * s * s, q.y.z); o.rotation.copy(q.r); if (s > 0) left++; return; } left++; o.position.set(sx + (q.y.x - sx) * a, sy + (q.y.y - sy) * a * a, q.y.z * a); o.rotation.set(q.r.x + a * 9, q.r.y, a * 7); });
      if (!left && C.cb) { const f = C.cb; C.cb = null; f(); } if (t > 2.5 && !C.cb) { C.t = -1; scoop.visible = false; X.pouring = false; }
    }

    X.calm = function () { W.on = false; surf.visible = false; W.level = W.want = 0; };
    X.clear = function () { J.t = C.t = -1; J.cb = C.cb = null; jug.visible = stream.visible = scoop.visible = false; X.pouring = false; X.rattle = 0; snd.loop('l_pour', 0); X.calm(); X.plate(false); while (slot.children.length) slot.remove(window.Fast.free(slot.children[0])); };
    X.size = function (k) { X.k = k; bowl.scale.setScalar(k); };
    X.update = function (dt) {
      time += dt; if (!bowl.visible) { if (J.t >= 0 || C.t >= 0) X.clear(); return; } pourStep(dt); scoopStep(dt);
      if (W.on) { if (J.t < 0 || J.t > T_END) { W.level += (W.want - W.level) * Math.min(1, dt * W.rate); wu.uAgi.value *= Math.exp(-dt * 3); } wu.uT.value = time; for (const r of rings) r.z += dt; const y = yOf(W.level), r = rOf(y); surf.position.y = y; if (Math.abs(r - rad) > 0.0005) { rad = r; const p = wg.attributes.position.array; for (let i = 0; i < p.length; i += 3) { p[i] = base[i] * r; p[i + 2] = base[i + 2] * r; } wg.attributes.position.needsUpdate = true; } surf.visible = W.level > 0.02; }
    };
    return X;
  };
})();
