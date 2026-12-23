/* avatar.js: the player. A whole little person sculpted as one soft volume: skin, hair and twelve original costumes.
   window.Avatar.build(costume, face, { bust }) returns a group; face = { skin, hair, style, eye } (indices). group.userData.anim(t, dt) makes it breathe, blink and wave. */
(function () {
  'use strict';
  const T = THREE, S = window.SDF, ell = S.ell, cap = S.cap, K = window.Icons.kit, a = K.a, b = K.b, cyl = K.cyl, tor = K.tor, TAU = Math.PI * 2, V = function (x, y, z) { return new T.Vector3(x, y, z); };
  let swap = {}; const lin = function (c) { c = swap[c] || c; return new T.Color(c).convertSRGBToLinear(); }, sm = S.sm, LR = [-1, 1];
  const m = function (c, r, o) { return K.m(c, r, Object.assign({ clearcoat: 0.12, side: T.DoubleSide }, o || {})); };
  const SKIN = ['#ffdcc2', '#f8c49a', '#e3a070', '#bf7847', '#8d5029', '#5a331d'], HAIR = ['#2b1b18', '#5b3320', '#9a5a2a', '#d99a3c', '#f4d27a', '#d8502e', '#ff7fb8', '#7a5cff'], EYE = ['#5a3216', '#2f7fd6', '#3f9b4a', '#8a4df0'];
  const TINT = ['', '#ff8fc0', '#ff7a6b', '#ffd45a', '#7ed66a', '#4fd0c8', '#5aa8ff', '#a583f5', '#fff6ee', '#4a4660'];
  const STYLES = ['fleco', 'colitas', 'rizos', 'corto', 'largo'];
  const C = [['unicorn', [1, 3, 1, 1]], ['cat', [2, 1, 0, 2]], ['fox', [0, 5, 0, 2]], ['panda', [1, 0, 3, 0]], ['bunny', [3, 0, 1, 0]], ['butterfly', [1, 2, 4, 3]], ['rainbow', [4, 0, 2, 0]], ['astro', [2, 0, 3, 1]], ['frog', [5, 0, 2, 0]], ['lion', [1, 2, 0, 2]], ['octopus', [0, 6, 4, 3]], ['flower', [3, 1, 4, 0]]];

  let RES = 1; /* the copy that walks around the rooms is sculpted with fewer points: it is seen from far away */
  /* ---------- sculpting: shapes melt together, each brings its own colour ---------- */
  function sculpt(P, N, lo, hi, cs, o) {
    o = o || {}; const M = S.polygonise(P, N, lo, hi, cs * RES, true), VV = M.V, nv = VV.length / 3, nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), comb = o.comb ? new Float32Array(nv * 3) : null, tail = o.rig ? new Float32Array(nv) : null, W = new T.Color(1, 1, 1), c = [0, 0, 0], bl = o.blend || 0.012;
    for (let i = 0; i < nv; i++) {
      const x = VV[i * 3], y = VV[i * 3 + 1], z = VV[i * 3 + 2], e = 0.008, near = P.filter(function (p) { if (p.t === 2 && !p.mid) return true; if (!p.mid) { p.mid = p.t ? [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2] : p.c; p.far = 0.3 + (p.t ? Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1], p.a[2] - p.b[2]) / 2 + Math.max(p.ra, p.rb) : p.rad); } const dx = x - p.mid[0], dy = y - p.mid[1], dz = z - p.mid[2]; return dx * dx + dy * dy + dz * dz < p.far * p.far; });
      const ds = near.map(function (p) { return S.dist(p, x, y, z); }), dm = Math.min.apply(null, ds), cl = near.filter(function (p, q) { return ds[q] < dm + p.k * 1.5 + 0.03; }), cn = N.filter(function (q) { return S.dist(q, x, y, z) < q.k * 1.5 + 0.04; });
      const g1 = S.field(cl, cn, x + e, y - e, z - e), g2 = S.field(cl, cn, x - e, y - e, z + e), g3 = S.field(cl, cn, x - e, y + e, z - e), g4 = S.field(cl, cn, x + e, y + e, z + e); let nx = g1 - g2 - g3 + g4, ny = g3 - g1 - g2 + g4, nz = g2 - g1 - g3 + g4; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let w = 0, best = near[ds.indexOf(dm)]; c[0] = c[1] = c[2] = 0; near.forEach(function (p, q) { const k = Math.exp(-(ds[q] - dm) / bl); if (k < 0.01) return; const pc = p.col || W; c[0] += pc.r * k; c[1] += pc.g * k; c[2] += pc.b * k; w += k; }); c[0] /= w; c[1] /= w; c[2] /= w;
      if (tail && best.tail) tail[i] = best.tail(x, y, z);
      for (const q of cn) if (q.col && S.dist(q, x, y, z) < 0.012 && S.field(cl, [], x, y, z) < -0.014) { c[0] = q.col.r; c[1] = q.col.g; c[2] = q.col.b; }
      if (o.paint) o.paint(x, y, z, nx, ny, nz, c, best);
      const h1 = 0.08, h2 = 0.22, o1 = S.field(near, N, x + nx * h1, y + ny * h1, z + nz * h1) / h1, o2 = S.field(near, N, x + nx * h2, y + ny * h2, z + nz * h2) / h2, oc = 1 - (o.ao === undefined ? 0.45 : o.ao) * (1 - sm(0.05, 0.95, Math.min(o1 + 0.1, o2 + 0.08)));
      nor.set([nx, ny, nz], i * 3); col.set([c[0] * oc, c[1] * oc, c[2] * oc], i * 3);
      if (comb) { let cx = 0, cy = -1, cz = 0; if (best.dir) best = best.dir(x, y, z); if (best.a) { cx = best.b[0] - best.a[0]; cy = best.b[1] - best.a[1]; cz = best.b[2] - best.a[2]; } else if (best.r) { cx = x * 0.9; cy = -0.7; cz = z * 0.5; } const d = cx * nx + cy * ny + cz * nz; cx -= d * nx; cy -= d * ny; cz -= d * nz; const q = Math.hypot(cx, cy, cz) || 1; comb.set([cx / q, cy / q, cz / q], i * 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(VV, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); if (comb) g.setAttribute('aComb', new T.BufferAttribute(comb, 3)); g.setIndex(M.I); if (tail) { g.setAttribute('aTail', new T.BufferAttribute(tail, 1)); rig(g, o.rig); } return g;
  }
  /* bones of the body: 0 hips, 1 chest, 2-3 left leg and shin, 4-5 right leg and shin. Weights come from where each point sits */
  function rig(g, o) {
    const p = g.attributes.position, n = p.count, tl = g.attributes.aTail, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), up = sm(-1.62, -1.32, y), tail = tl && tl.getX(i) > 0.02; let leg = o.legs ? 1 : sm(-1.68, -1.9, y); if (tail || (o.skirt && y > -2.02)) leg = 0; const r = sm(-0.07, 0.07, x) > 0.5 ? 4 : 2, sh = sm(-1.98, -2.14, y), W = [(1 - up) * (1 - leg), up * (1 - leg), leg * (1 - sh), leg * sh];
      if (tail) { W[0] = 1; W[1] = 0; } si.set([0, 1, r, r + 1], i * 4); sw.set(W, i * 4);
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); return g;
  }
  /* one smooth strand along a curve: no knots where its pieces meet */
  function strand(pts, rad, o0) {
    const n = pts.length - 1, sg = []; for (let i = 0; i < n; i++) sg.push(cap(pts[i], pts[i + 1], rad(i / n), rad((i + 1) / n), { flat: o0.flat || 1 }));
    const Q = new Float64Array(n * 9); for (let i = 0; i < n; i++) { const p0 = pts[i], p1 = pts[i + 1], bx = p1[0] - p0[0], by = p1[1] - p0[1], bz = p1[2] - p0[2]; Q.set([p0[0], p0[1], p0[2], bx, by, bz, 1 / (bx * bx + by * by + bz * bz || 1), rad(i / n), rad((i + 1) / n) - rad(i / n)], i * 9); }
    const c = [0, 0, 0], p = { t: 2, k: o0.k || 0.03, col: o0.col, f: function (x, y, z) { const m = p.mid, o1 = Math.sqrt((x - m[0]) * (x - m[0]) + (y - m[1]) * (y - m[1]) + (z - m[2]) * (z - m[2])) - p.far + 0.3; if (o1 > 0.5) return o1; let d = 9; const fl = o0.flat || 1, m1 = Math.min(1, fl);
        for (let i = 0; i < n; i++) { const w = i * 9, bx = Q[w + 3], by = Q[w + 4], bz = Q[w + 5], px = x - Q[w], py = y - Q[w + 1]; let pz = z - Q[w + 2], h = (px * bx + py * by + pz * bz) * Q[w + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h; const ux = px - bx * h, uy = py - by * h; pz = (pz - bz * h) / fl; const q = (Math.sqrt(ux * ux + uy * uy + pz * pz) - Q[w + 7] - Q[w + 8] * h) * m1; if (q < d) d = q; } return d; }, dir: function (x, y, z) { let d = 9, b = sg[0]; sg.forEach(function (q) { const e = S.dist(q, x, y, z); if (e < d) { d = e; b = q; } }); return b; } };
    pts.forEach(function (q) { for (let j = 0; j < 3; j++) c[j] += q[j] / (n + 1); }); p.mid = c; p.far = 0; pts.forEach(function (q, i) { p.far = Math.max(p.far, Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) + rad(i / n)); }); p.far += 0.3; return p;
  }
  const curve = function (pts, n) { return new T.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); })).getPoints(n).map(function (p) { return [p.x, p.y, p.z]; }); };
  /* the last sixty pieces stay ready. The one nobody has asked for in the longest time gives its memory back */
  const cache = new Map(); function keep(k, f) {
    if (RES !== 1) k += '~' + RES; let g = cache.get(k); if (g) cache.delete(k); else { g = f(); g.kept = true; } cache.set(k, g);
    if (cache.size > 60) { const q = cache.keys().next().value, old = cache.get(q), l = old.userData && old.userData.lean; cache.delete(q); [old, l].forEach(function (x) { if (x && x.dispose) { x.kept = false; window.Fast.toss(x); } }); }
    return g;
  }

  /* ---------- three materials: skin that glows at the edge of the light, brushed hair, soft fleece ---------- */
  const NOISE = 'float ah(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float an(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ah(i), ah(i + vec3(1,0,0)), f.x), mix(ah(i + vec3(0,1,0)), ah(i + vec3(1,1,0)), f.x), f.y), mix(mix(ah(i + vec3(0,0,1)), ah(i + vec3(1,0,1)), f.x), mix(ah(i + vec3(0,1,1)), ah(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
  let CU = null, HD = 0, SK = false; /* the character being built: its uniforms, whether a piece belongs to the head, and whether it bends with the bones */
  const newU = function () { return { uSw: { value: new T.Vector4() }, uTm: { value: 0 }, uTa: { value: new T.Vector2(1, 0) } }; };
  function mat(kind, color) {
    const U = CU || newU(), hd = HD, skn = SK;
    const q = new T.MeshPhysicalMaterial({ color: lin(color || '#ffffff'), vertexColors: true, roughness: kind === 'skin' ? 0.52 : kind === 'hair' ? 0.5 : 0.95, envMapIntensity: kind === 'cloth' ? 0.35 : kind === 'hair' ? 0.22 : 0.45, clearcoat: 0, side: kind === 'skin' ? T.FrontSide : T.DoubleSide, skinning: skn });
    q.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U, { uHd: { value: hd } });
      s.vertexShader = (kind === 'hair' ? 'attribute vec3 aComb; varying vec3 vT;' : '') + 'varying vec3 vR; attribute float aTail; uniform vec4 uSw; uniform float uTm, uHd; uniform vec2 uTa;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vR = position;
        if (uHd > 0.5) { /* ears, hair, petals and mane trail behind the head */
          float far = smoothstep(0.95, 1.75, length(position.xy)), low = smoothstep(-0.25, -1.5, position.y) * smoothstep(0.35, 0.6, length(position.xz)); float w = max(far, low);
          transformed.xyz += uSw.xyz * w; transformed.xy *= 1.0 + uSw.w * far * 0.16;
          transformed.xy += vec2(sin(uTm * 2.1 + position.y * 4.0), cos(uTm * 1.7 + position.x * 4.0)) * 0.016 * w; }
        if (aTail > 0.0) { float ph = position.x * 1.4 + position.z * 1.1, k = aTail * aTail; transformed += vec3(sin(uTm * 2.3 * uTa.x - aTail * 2.4 + ph) * 0.17, sin(uTm * 1.9 * uTa.x - aTail * 2.0 + ph * 1.7) * 0.10, cos(uTm * 2.0 * uTa.x - aTail * 2.2 + ph) * 0.07) * k * (1.0 + uTa.y) + uSw.xyz * k * 0.8; }` + (kind === 'hair' ? ' vT = normalize((modelViewMatrix * vec4(aComb, 0.0)).xyz);' : ''));
      s.fragmentShader = (kind === 'hair' ? 'varying vec3 vT;' : '') + 'varying vec3 vR;\n' + NOISE + s.fragmentShader;
      s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', '{ vec3 hi = max(outgoingLight - 0.55, 0.0); outgoingLight = min(outgoingLight, vec3(0.55)) + hi / (1.0 + hi * 1.7); } gl_FragColor = vec4( outgoingLight, diffuseColor.a );');
      if (kind === 'skin') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          { float nl = dot(normal, directionalLights[0].direction); float band = smoothstep(-0.55, 0.05, nl) * smoothstep(0.55, 0.0, nl); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.55, 0.16, 0.08) * band * directionalLights[0].color * 0.42; vec3 hv = normalize(directionalLights[0].direction + normalize(vViewPosition)); reflectedLight.directSpecular += vec3(1.0, 0.93, 0.88) * directionalLights[0].color * (pow(max(dot(normal, hv), 0.0), 26.0) * 0.05 + pow(max(dot(normal, hv), 0.0), 110.0) * 0.06); }
        #endif`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float r = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 3.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.55, 0.45) * r * 0.35; }');
      if (kind === 'hair') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          vec3 hs = vec3(vR.x * 1.0, vR.y * 0.12, vR.z * 1.0); float st = an(hs * 34.0) * 0.6 + an(hs * 78.0) * 0.4; diffuseColor.rgb *= 0.72 + 0.56 * st;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + normalize(cross(vT, normal)) * (st - 0.5) * 0.55);')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          { vec3 v = normalize(vViewPosition), h = normalize(directionalLights[0].direction + v), t1 = normalize(vT + normal * (0.05 + (st - 0.5) * 0.3)), t2 = normalize(vT + normal * (-0.16 + (st - 0.5) * 0.3)); float a1 = dot(t1, h), a2 = dot(t2, h), li = clamp(dot(normal, directionalLights[0].direction) + 0.35, 0.0, 1.0);
            reflectedLight.directSpecular += (vec3(0.15) * pow(max(1.0 - a1 * a1, 0.0), 70.0) + (diffuseColor.rgb * 1.6 + 0.04) * pow(max(1.0 - a2 * a2, 0.0), 18.0) * 0.34) * li * directionalLights[0].color; }
        #endif`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float r = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 3.0); totalEmissiveRadiance += (diffuseColor.rgb + 0.02) * r * 0.5; }');
      if (kind === 'cloth') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fz = an(vR * 62.0) * 0.55 + an(vR * 130.0) * 0.45, lump = an(vR * 15.0); diffuseColor.rgb *= (0.86 + 0.24 * fz) * (0.94 + 0.12 * lump);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 dn = vec3(dFdx(fz), dFdy(fz), 0.0); float k = 1.0 / (1.0 + 6.0 * length(fwidth(vR * 62.0))); normal = normalize(normal - dn * 1.3 * k); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float r = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 2.2); totalEmissiveRadiance += (diffuseColor.rgb * 0.8 + 0.05) * r * 0.55; }');
    };
    q.customProgramCacheKey = function () { return 'av6' + kind; }; return q;
  }
  /* big pieces cast their shadow with a light copy of their triangles */
  const lean = function (geo) { if (!geo.index || geo.index.count < 4500) return null; const u = geo.userData; if (!u.lean) { u.lean = window.Fast.split(geo, 0.12); u.lean.kept = geo.kept; } return u.lean; };
  const mesh = function (g, geo, mt) { const l = lean(geo), o = new T.Mesh(l || geo, mt); if (l) window.Fast.cheapShadow(o); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  /* a tube that gets thinner towards both ends, or one */
  function tube(pts, r, ends) { const c = new T.CatmullRomCurve3(pts), n = 30, k = 10, g = new T.TubeGeometry(c, n, r, k), p = g.attributes.position; for (let i = 0; i <= n; i++) { const u = i / n, q = c.getPointAt(u), s = ends === 1 ? Math.pow(1 - u, 0.7) : ends === 3 ? 1 - u * 0.5 : Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))), 0.6); for (let j = 0; j <= k; j++) { const o = i * (k + 1) + j; p.setXYZ(o, q.x + (p.getX(o) - q.x) * s, q.y + (p.getY(o) - q.y) * s, q.z + (p.getZ(o) - q.z) * s); } } g.computeVertexNormals(); return g; }

  /* ---------- the head ---------- */
  const EX = 0.292, EY = -0.02, HEAD = (function () {
    const P = [ell([0, 0.1, -0.02], [0.8, 0.77, 0.74], { k: 0.2 })], N = [];
    LR.forEach(function (x) { P.push(ell([x * 0.325, -0.255, 0.27], [0.385, 0.315, 0.385], { k: 0.26 })); P.push(ell([x * 0.8, -0.09, -0.04], [0.09, 0.17, 0.12], { k: 0.05, rz: -x * 0.12, lobe: true })); });
    P.push(ell([0, -0.52, 0.31], [0.225, 0.175, 0.25], { k: 0.2 })); P.push(ell([0, -0.165, 0.735], [0.066, 0.052, 0.062], { k: 0.075 })); P.push(cap([0, -0.55, -0.02], [0, -1.0, -0.04], 0.21, 0.24, { k: 0.12 }));
    LR.forEach(function (x) { N.push(ell([x * EX, EY, 0.75], [0.168, 0.205, 0.2], { k: 0.035 })); N.push(ell([x * 0.86, -0.08, 0.05], [0.05, 0.1, 0.05], { k: 0.04, lobe: true })); });
    const me = ell([0, -0.325, 0.68], [0.17, 0.148, 0.17]), dark = lin('#5a1220'); N.push({ t: 2, k: 0.018, col: dark, f: function (x, y, z) { return Math.max(S.dist(me, x, y, z), y + 0.345 - 2.0 * x * x); } });
    return { P: P, N: N };
  })();
  function onFace(x, y) { let lo = 0.2, hi = 1.1; for (let i = 0; i < 24; i++) { const q = (lo + hi) / 2; if (S.field(HEAD.P, [], x, y, q) < 0) lo = q; else hi = q; } return lo; }
  function face(g, f, hood) { /* under a hood there are no ears to poke through the cloth */
    const sk = SKIN[f.skin], deep = f.skin > 3, hc = lin(HAIR[f.hair]).multiplyScalar(f.hair < 2 ? 1.1 : 0.62), head = new T.Group(); g.add(head);
    const bare = function (l) { return hood ? l.filter(function (q) { return !q.lobe; }) : l; }, geo = keep('head' + (hood ? 'h' : ''), function () { return sculpt(bare(HEAD.P), bare(HEAD.N), [-0.98, -1.05, -0.84], [0.98, 0.96, 0.92], 0.026, { ao: 0.3, paint: function (x, y, z, nx, ny, nz, c) {
      const mul = function (r, gg, bb, k) { c[0] *= 1 + (r - 1) * k; c[1] *= 1 + (gg - 1) * k; c[2] *= 1 + (bb - 1) * k; }; if (c[0] < 0.5) return; const ax = Math.abs(x);
      mul(1.0, 0.62, 0.6, 0.85 * Math.exp(-(Math.pow((ax - 0.47) / 0.17, 2) + Math.pow((y + 0.25) / 0.115, 2))) * (z > 0 ? 1 : 0)); mul(1, 0.78, 0.74, 0.75 * Math.exp(-(x * x + (y + 0.17) * (y + 0.17)) / 0.006) * (z > 0.6 ? 1 : 0)); if (ax > 0.76) mul(1, 0.78, 0.74, 0.8);
      const lip = y + 0.345 - 2.0 * x * x; if (z > 0.4 && ax < 0.23 && y < -0.2 && y > -0.56) mul(0.95, 0.6, 0.58, 0.6 * sm(0.24, 0.17, ax) * Math.exp(-Math.pow(Math.max(lip, 0) / 0.022, 2)) * (lip > -0.01 ? 1 : 0)); } }); });
    mesh(head, geo, mat('skin', sk));
    /* eyes: the whole eyeball sits in the head, the lids are the skin around it */
    const eyes = [], R = 0.238, lashM = new T.MeshStandardMaterial({ color: lin('#1c0f10'), roughness: 0.6 }), lidM = new T.MeshStandardMaterial({ color: lin(sk).multiply(new T.Color(0.82, 0.73, 0.72)), roughness: 0.85, envMapIntensity: 0.8, side: T.DoubleSide });
    LR.forEach(function (x) {
      const e = new T.Group(); e.position.set(x * EX, EY, onFace(x * EX, EY) - R + 0.028); e.rotation.y = x * 0.13; head.add(e);
      const ball = new T.Mesh(new T.SphereGeometry(R, 40, 30), window.EyeMat(EYE[f.eye], { limb: 0.7, white: '#fffaf6', big: 0.72 })); e.add(ball);
      const lid = new T.Mesh(new T.SphereGeometry(R * 1.012, 32, 14, 0, TAU, 0, Math.PI / 2), lidM); lid.rotation.x = -0.78; e.add(lid); const low = new T.Mesh(new T.SphereGeometry(R * 1.01, 32, 14, 0, TAU, Math.PI / 2, Math.PI / 2), lidM); low.rotation.x = 1.05; e.add(low);
      const pt = function (deg, sx, sy, dz) { const q = deg / 180 * Math.PI, px = x * EX + x * Math.cos(q) * sx, py = EY + Math.sin(q) * sy; return V(px, py, onFace(px, py) + dz); };
      mesh(head, tube([pt(-14, 0.205, 0.205, -0.012), pt(14, 0.186, 0.212, 0.01), pt(45, 0.172, 0.208, 0.016), pt(80, 0.168, 0.205, 0.016), pt(118, 0.166, 0.203, 0.008), pt(152, 0.166, 0.2, -0.004)], 0.026), lashM).castShadow = false;
      [[4, 0.29], [24, 0.275], [44, 0.268]].forEach(function (l) { mesh(head, tube([pt(l[0], 0.18, 0.205, 0.008), pt(l[0] - 1, 0.23, 0.245, 0.03), pt(l[0] + 7, l[1], l[1] + 0.015, 0.045)], 0.013, 1), lashM).castShadow = false; });
      const br = function (u, h) { const px = x * (0.14 + 0.36 * u), py = 0.292 + h; return V(px, py, onFace(px, py) + 0.006); }; const brow = mesh(head, tube([br(0.06, 0.03), br(0.34, 0.062), br(0.68, 0.045), br(1, -0.03)], 0.028, 3), new T.MeshStandardMaterial({ color: hc, roughness: 0.8 })); brow.castShadow = false;
      eyes.push({ lid: lid, low: low, ball: ball, brow: brow });
    });
    /* teeth and tongue */
    const tp = []; for (let i = -4; i <= 4; i++) { const x = i / 4 * 0.125; tp.push(V(x, -0.366 + 2.0 * x * x, 0.655 - x * x * 1.4)); } const tth = mesh(head, tube(tp, 0.036), new T.MeshPhysicalMaterial({ color: 0xfffcf6, roughness: 0.25, clearcoat: 0.6 })); tth.castShadow = false; void deep;
    const lp = [], edge = function (q) { let r = 0.3; const c = Math.cos(q), d = Math.sin(q); for (let i = 0; i < 300; i++) { const x = c * r, y = -0.365 + d * r; if (Math.pow(x / 0.17, 2) + Math.pow((y + 0.325) / 0.148, 2) < 1 && y + 0.345 - 2.0 * x * x < 0) break; r -= 0.001; } return V(c * r, -0.365 + d * r, onFace(c * r, -0.365 + d * r) - 0.004); }; for (let i = 0; i < 40; i++) lp.push(edge(i / 40 * TAU));
    mesh(head, new T.TubeGeometry(new T.CatmullRomCurve3(lp, true), 90, 0.0085, 8, true), new T.MeshStandardMaterial({ color: lin(sk).multiply(new T.Color(0.86, 0.6, 0.6)), roughness: 0.5 })).castShadow = false;
    b(head, new T.MeshPhysicalMaterial({ color: lin('#ff7088'), roughness: 0.4, clearcoat: 0.4 }), 0.088, 0.045, 0.08, 0, -0.445, 0.6);
    return { head: head, eyes: eyes };
  }

  /* ---------- hair: tapered locks that melt at the root ---------- */
  function hairGeo(style, hood, fit) { /* fit: 'globe' stays inside a glass helmet, 'wings' leaves the back free */
    return keep('hair' + style + hood + (fit || ''), function () {
      const P = [], N = [], s = STYLES[style]; let lowest = -0.95;
      const lock = function (pts, r0, r1, k, bulge) { const n = pts.length - 1; P.push(strand(curve(pts, n * 4), function (u) { return (r0 + (r1 - r0) * Math.pow(u, 1.5)) * (1 + (bulge || 0) * Math.sin(u * Math.PI)); }, { k: k || 0.035 })); pts.forEach(function (p) { lowest = Math.min(lowest, p[1] - 0.3); }); };
      const front = function (x, y, d) { return [x, y, onFace(x * 0.94, Math.min(y, 0.62)) + (d || 0.02)]; };
      if (!hood) { P.push(ell([0, 0.16, -0.1], [0.89, 0.81, 0.8], { k: 0.06 })); N.push(ell([0, -0.16, 0.86], [0.71, 0.66, 0.78], { k: 0.09 })); if (s !== 'fleco' && s !== 'largo') LR.forEach(function (x) { N.push(ell([x * 0.86, -0.35, 0.18], [0.24, 0.4, 0.26], { k: 0.06 })); }); }
      /* a lock that is born at the crown, follows the head and falls: thin, then full, then thin */
      const flow = function (k, end, full) { const q = Math.sin(k), w = -Math.cos(k), on = function (f, o) { const c = Math.cos(f) * (1 + o); return [q * 0.89 * c, 0.16 + 0.81 * Math.sin(f) * (1 + o), -0.1 + w * 0.8 * c]; }, pts = [on(1.2, -0.09), on(0.8, -0.05), on(0.4, -0.03), on(0.05, -0.01)].concat(end(q, w)), n = pts.length - 1; P.push(strand(curve(pts, n * 4), function (u) { return (0.05 + ((full || 0.15) - 0.05) * sm(0, 0.42, u)) * (1 - 0.74 * sm(0.62, 1, u)); }, { k: 0.045 })); pts.forEach(function (p) { lowest = Math.min(lowest, p[1] - 0.3); }); };
      if (hood) N.push({ t: 2, k: 0.03, f: function (x, y) { return Math.max(0.64 - Math.hypot(x, y + 0.05), 0.12 - y) * 0.8; } });
      const fringe = function (part, list) { list.forEach(function (q) { const x1 = q[0], y1 = q[1], x0 = part + (x1 - part) * 0.32, mx = (x0 + x1) / 2 + (x1 - part) * 0.12; if (hood) lock([[x0, 0.66, 0.42], front(mx, (0.66 + y1) / 2 + 0.09, 0.055), front(x1 * 0.99, y1 + 0.15, 0.05), front(x1, y1 + 0.07, 0.02)], (q[2] || 0.15) * 0.92, 0.02, 0.018, 0.25); else lock([[x0 * 0.6, 0.93, -0.02], [x0 * 1.05, 0.86, 0.36], front(mx, 0.56, 0.085), front(x1 * 1.02, y1 + 0.06, 0.08), front(x1 * 1.08, y1 - 0.12 + 0.05 * Math.sin(x1 * 23), 0.045)], (q[2] || 0.15) * 0.72, 0.018, 0.012, 0.45); }); };
      if (s === 'rizos') {
        const n = hood ? 13 : 96; for (let i = 0; i < n; i++) { if (hood) { const k = -1 + i / (n - 1) * 2; P.push(ell(front(k * 0.6, 0.55 - k * k * 0.17 + (i % 2) * 0.06, 0.0), [0.125, 0.12, 0.11], { k: 0.02 })); } else { const g = i * 2.39996, y = 1 - (i + 0.5) / n * 1.45, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(g) * q, z = Math.sin(g) * q; if (z > 0.35 && y < 0.42) continue; const r = 0.16 + 0.03 * Math.sin(i * 7.1); P.push(ell([x * 0.95, y * 0.88 + 0.16, z * 0.88 - 0.1], [r, r, r], { k: 0.02 })); } }
      } else if (s === 'corto') { fringe(-0.3, [[-0.56, 0.36, 0.14], [-0.38, 0.4, 0.15], [-0.14, 0.42, 0.16], [0.1, 0.4, 0.17], [0.33, 0.37, 0.16], [0.54, 0.3, 0.14]]); if (!hood) { [[-0.1, 0.72, 0.25, -0.42, 1.0, 0.3], [0.05, 0.75, 0.2, 0.08, 1.08, 0.34], [0.2, 0.72, 0.1, 0.5, 0.98, 0.22], [-0.2, 0.72, -0.2, -0.5, 1.0, -0.2], [0.15, 0.72, -0.25, 0.42, 1.03, -0.24], [0.08, 0.72, -0.45, -0.12, 0.99, -0.42]].forEach(function (q) { lock([[q[0], q[1], q[2]], [(q[0] + q[3]) / 2, (q[1] + q[4]) / 2 + 0.09, (q[2] + q[5]) / 2], [q[3], q[4], q[5]]], 0.2, 0.03, 0.07); }); LR.forEach(function (x) { lock([[x * 0.76, 0.2, 0.18], [x * 0.79, -0.06, 0.22], [x * 0.74, -0.24, 0.26]], 0.11, 0.02, 0.04); }); } }
      else {
        fringe(0.12, [[-0.6, 0.2, 0.13], [-0.45, 0.28, 0.15], [-0.26, 0.33, 0.16], [-0.06, 0.36, 0.16], [0.2, 0.38, 0.15], [0.4, 0.31, 0.15], [0.58, 0.2, 0.13]]);
        const short = fit === 'globe' || s === 'fleco';
        LR.forEach(function (x) { const l = s === 'largo' ? 0.95 : 0.62; if (s === 'colitas' && hood) return;
          if (hood) lock([front(x * 0.5, 0.42, 0.0), front(x * 0.62, 0.1, 0.03), front(x * 0.64, -0.3, 0.05), [x * 0.56, -l * 0.86, 0.62], [x * 0.5, -l, 0.6]], 0.1, 0.03, 0.03, 0.3);
          else if (s === 'colitas') lock([[x * 0.6, 0.6, 0.3], [x * 0.8, 0.26, 0.32], [x * 0.86, 0.0, 0.28], [x * 0.84, -0.2, 0.26]], 0.11, 0.02, 0.04, 0.2);
          else lock([[x * 0.56, 0.66, 0.24], [x * 0.83, 0.26, 0.3], [x * 0.91, -0.12, 0.26], [x * 0.87, -0.48, 0.2]].concat(short ? [[x * 0.76, fit === 'globe' ? -0.62 : -0.76, 0.2]] : [[x * 0.72, -0.92, 0.32], [x * 0.61, -1.2, 0.46], [x * 0.59, -1.4, 0.48]]), 0.12, short ? 0.045 : 0.02, 0.045, 0.3); });
        if ((s === 'fleco' || s === 'largo') && !hood) {
          P.push(ell([0, -0.16, -0.3], [0.8, 0.6, 0.5], { k: 0.12 })); const bob = short || fit === 'wings', n = 12;
          for (let i = 0; i < n; i++) { const k = -1.85 + i / (n - 1) * 3.7, e = 0.05 * Math.sin(i * 2.3); flow(k, bob ? function (q, w) { return [[q * 0.92, -0.34, w * 0.8 - 0.12], [q * 0.84, fit === 'globe' ? -0.48 : -0.6, w * 0.72 - 0.12], [q * 0.7, (fit === 'globe' ? -0.6 : fit === 'wings' ? -0.76 : -0.84) - e * (fit === 'globe' ? 0.5 : 1), w * 0.6 - 0.12]]; } : function (q, w) { return [[q * 0.93, -0.42, w * 0.8 - 0.14], [q * 0.8, -0.9, Math.min(-0.2, w * 0.56 - 0.24)], [q * 0.64, -1.24, Math.min(-0.3, w * 0.36 - 0.42)], [q * 0.56, -1.5 - e * 1.6 + Math.abs(k) * 0.07, Math.min(-0.32, w * 0.3 - 0.44)]]; }); }
        }
        if (s === 'colitas') LR.forEach(function (x) { if (hood) { lock([[x * 0.55, -0.5, 0.52], [x * 0.58, -0.74, 0.66], [x * 0.5, -0.98, 0.7], [x * 0.53, -1.2, 0.64]], 0.12, 0.03, 0.03, 0.45); return; } if (fit === 'globe') { P.push(ell([x * 0.6, 0.74, -0.1], [0.2, 0.2, 0.2], { k: 0.03 })); for (let i = 0; i < 7; i++) { const g = i / 7 * TAU; P.push(ell([x * (0.62 + Math.cos(g) * 0.085), 0.77 + Math.sin(g) * 0.085, -0.1 + Math.sin(g * 2) * 0.05], [0.12, 0.12, 0.13], { k: 0.012 })); } return; } for (let i = 0; i < 6; i++) { const k = i / 6 * TAU, c = Math.cos(k), d = Math.sin(k); lock([[x * 0.88, 0.42, -0.16], [x * (1.14 + c * 0.07), 0.44 + d * 0.06, -0.14 + d * 0.1], [x * (1.3 + c * 0.13), 0.08, -0.1 + d * 0.15], [x * (1.26 + c * 0.12), -0.36, -0.04 + d * 0.13], [x * (1.36 + c * 0.05), -0.74, 0.02 + d * 0.05]], 0.12, 0.025, 0.05, 0.5); } });
      }
      const w = s === 'colitas' && !hood && fit !== 'globe' ? 1.65 : 1.25; return sculpt(P, N, [-w, Math.min(lowest, s === 'largo' && !hood ? -1.95 : lowest), -1.2], [w, 1.4, 1.1], hood ? 0.026 : 0.029, { ao: 0.6, comb: true });
    });
  }
  function hair(H, f, hood, fit) { mesh(H, hairGeo(f.style, hood, fit), mat('hair', HAIR[f.hair])); const s = STYLES[f.style]; if (s === 'colitas' && fit !== 'globe') LR.forEach(function (x) { const c = m('#ff5c8d', 0.4); if (hood) a(H, tor(0.1, 0.045), c, x * 0.6, -0.6, 0.55, Math.PI / 2 - 0.3); else { a(H, tor(0.13, 0.062), c, x * 0.98, 0.43, -0.16, 0, Math.PI / 2, 0); b(H, m('#ffd23c', 0.3), 0.075, 0.075, 0.06, x * 1.0, 0.45, 0.03); } }); }

  /* ---------- the suit ---------- */
  function wearer(o) {
    const c = lin(o.c), belly = o.belly && lin(o.belly), arm = lin(o.arm || o.c), leg = lin(o.leg || o.c), shoe = lin(o.shoe || o.leg || o.c), P = [], e = function (p, r, col, q) { const d = ell(p, r, Object.assign({ k: 0.12 }, q)); d.col = col; P.push(d); return d; }, k = function (p0, p1, r0, r1, col, q) { const d = cap(p0, p1, r0, r1, Object.assign({ k: 0.08 }, q)); d.col = col; P.push(d); return d; };
    e([0, -1.12, -0.03], [0.4, 0.36, 0.33], c); e([0, -1.46, 0.0], [0.45, 0.42, 0.39], c); k([0, -0.86, -0.04], [0, -1.0, -0.04], 0.27, 0.34, c);
    if (!o.skirt) e([0, -1.72, -0.02], [0.42, 0.27, 0.36], leg); LR.forEach(function (x) { k([x * 0.2, -1.72, 0], [x * 0.235, -2.24, 0.02], o.bare ? 0.11 : 0.205, o.bare ? 0.1 : 0.19, o.bare ? null : leg); e([x * 0.25, -2.4, 0.09], [0.19, 0.145, 0.275], shoe, { k: 0.05 }); });
    if (o.skirt) { const d = { t: 2, k: 0.05, col: lin(o.skirt), f: function (x, y, z) { const t = (-1.28 - y) / 0.62, r = 0.36 + 0.42 * Math.max(0, Math.min(1, t)) + 0.03 * Math.sin(Math.atan2(z, x) * 11) * Math.max(0, t); return Math.max(Math.hypot(x, z) - r, y + 1.24, -1.92 - y + 0.02 * Math.sin(Math.atan2(z, x) * 11)) * 0.8; } }; P.push(d); }
    tails = P; if (o.more) o.more(e, k, P);
    return { P: P, belly: belly, arm: arm, c: c, o: o };
  }
  function dress(g, id, o, f, bust, bones) {
    const W = wearer(o), hands = [], sk = mat('skin', SKIN[f.skin]), cl = mat('cloth'), top = bones.top; SK = true; const cl2 = mat('cloth'), sk2 = mat('skin', SKIN[f.skin]); SK = false; const bend = function (geo, mt) { const l = lean(geo), q = new T.SkinnedMesh(l || geo, mt); if (l) window.Fast.cheapShadow(q); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); g.updateMatrixWorld(true); q.bind(bones.skel, new T.Matrix4()); return q; };
    const geo = keep('suit' + id + f.tint + (bust ? 'b' : ''), function () { return sculpt(W.P, o.neg || [], [-1.75, bust ? -1.62 : -2.58, -1.75], [1.75, o.top || 1.5, 1.35], bust ? 0.036 : 0.033, { rig: { skirt: !!o.skirt }, ao: 0.5, blend: 0.01, paint: function (x, y, z, nx, ny, nz, c, best) {
      if (W.belly && z > 0 && y < -0.98 && best && best.col === W.c) { const q = Math.hypot(x / 0.3, (y + 1.42) / 0.37), t = sm(1.04, 0.96, q); c[0] += (W.belly.r - c[0]) * t; c[1] += (W.belly.g - c[1]) * t; c[2] += (W.belly.b - c[2]) * t; }
      if (o.paint) o.paint(x, y, z, c, best, nz); } }); });
    bend(geo, cl2); const skinTone = lin(SKIN[f.skin]); void skinTone;
    /* shoulder, elbow and wrist: short round arms. At rest the palms face the legs and the thumbs point forward; the wrist turns when the hand goes up */
    LR.forEach(function (x) {
      const A = new T.Group(), E = new T.Group(), H = new T.Group(); A.position.set(x * 0.33, -1.03, 0); top.add(A); E.position.y = -0.235; A.add(E); H.position.y = -0.225; H.scale.setScalar(1.22); E.add(H); const cuff = lin(o.cuff || o.c), pa = o.paintArm;
      mesh(A, keep('arm' + id + f.tint, function () { const p = cap([0, 0.03, 0], [0, -0.235, 0], 0.16, 0.14, { k: 0.03 }); p.col = W.arm; return sculpt([p], [], [-0.26, -0.45, -0.26], [0.26, 0.28, 0.26], 0.03, { ao: 0, paint: pa }); }), cl);
      mesh(E, keep('fore' + id + f.tint, function () { const p = cap([0, 0, 0], [0, -0.17, 0], 0.14, 0.13, { k: 0.03 }), q = cap([0, -0.165, 0], [0, -0.2, 0], 0.148, 0.142, { k: 0.02 }); p.col = W.arm; q.col = cuff; return sculpt([p, q], [], [-0.26, -0.42, -0.26], [0.26, 0.24, 0.26], 0.028, { ao: 0, paint: pa && function (X, y, z, a1, a2, a3, c) { if (y > -0.12) pa(X, y - 0.235, z, a1, a2, a3, c); } }); }), cl);
      const hg = keep('hand' + x, function () {
        const P = [ell([0, -0.085, 0], [0.056, 0.092, 0.09], { k: 0.03 }), cap([0, 0.03, 0], [0, -0.05, 0], 0.062, 0.062, { k: 0.04 })], len = [0.062, 0.085, 0.092, 0.08];
        for (let f = 0; f < 4; f++) { const u = (f - 1.5) * 0.045, y0 = -0.145 - (f === 0 ? -0.012 : 0); P.push(cap([0, y0, u], [-x * 0.022, y0 - len[f], u * 1.16], 0.0295, 0.0255, { k: 0.01 })); }
        P.push(cap([-x * 0.012, -0.055, 0.062], [-x * 0.03, -0.118, 0.138], 0.036, 0.03, { k: 0.028 })); return sculpt(P, [], [-0.13, -0.3, -0.15], [0.13, 0.12, 0.21], 0.011, { ao: 0.3 });
      });
      mesh(H, hg, o.glove ? mat('cloth', o.glove) : sk); hands.push({ x: x, A: A, E: E, H: H });
    });
    if (o.bare) { const lg = keep('legs', function () { return sculpt(LR.map(function (x) { return cap([x * 0.2, -1.7, 0], [x * 0.235, -2.3, 0.02], 0.155, 0.14, { k: 0.01 }); }), [], [-0.5, -2.5, -0.3], [0.5, -1.5, 0.3], 0.035, { ao: 0, rig: { legs: true } }); }); bend(lg, sk2); }
    return hands;
  }
  /* a hood: a ball with a round window and a fluffy border */
  function hoodOf(o, id, H, ears, off) {
    const P = [], N = [ell([0, -0.07, 0.98], [0.69, 0.68, 0.86], { k: 0.05 })], c = lin(o.c), rim = lin(o.rim), e = function (p, r, col, q) { const d = ell(p, r, Object.assign({ k: 0.05 }, q)); d.col = col ? lin(col) : c; P.push(d); return d; }, k = function (p0, p1, r0, r1, col, q) { const d = cap(p0, p1, r0, r1, Object.assign({ k: 0.05 }, q)); d.col = col ? lin(col) : c; P.push(d); return d; };
    mesh(H, keep('hood' + id + (off ? 'x' : ''), function () {
      if (off) { ears(e, k); return sculpt(P, [], [-1.3, 0.3, -0.9], [1.3, 2.1, 0.9], 0.034, { ao: 0.2, blend: 0.01, paint: o.hoodPaint }); }
      e([0, 0.09, -0.11], [0.99, 0.95, 0.93]); e([0, -0.62, -0.16], [0.6, 0.42, 0.5], null, { k: 0.2 }); if (ears) ears(e, k);
      const n = 40; for (let i = 0; i < n; i++) { const q = i / n * TAU, w = function (t) { const x = Math.cos(t) * 0.705, y = -0.05 + Math.sin(t) * 0.7; return [x, y, 0.93 * Math.sqrt(Math.max(0.02, 1 - x * x / 0.98 - (y - 0.09) * (y - 0.09) / 0.9)) - 0.09]; }, p = w(q), r = 0.088 + 0.016 * Math.sin(i * 2.7) + 0.01 * Math.sin(i * 5.3); const d = ell(p, [r, r, r], { k: 0.045 }); d.col = rim; P.push(d); }
      return sculpt(P, N, [-1.75, -1.1, -1.35], [1.75, 2.1, 1.1], 0.034, { ao: 0.45, blend: 0.01, paint: o.hoodPaint });
    }), mat('cloth'));
  }
  const earTri = function (w, h, out, inn) { return function (e, k) { LR.forEach(function (x) { k([x * 0.5, 0.72, -0.08], [x * (0.5 + out), 0.72 + h, -0.1], w, 0.05, null, { flat: 0.5, k: 0.07 }); k([x * 0.51, 0.8, 0.02], [x * (0.5 + out * 0.86), 0.68 + h * 0.82, -0.02], w * 0.6, 0.03, inn, { flat: 0.45, k: 0.02 }); }); }; };
  let tails = null; const chain = function (k, pts, r, col, q) { const n = pts.length - 1, cv = curve(pts, 12), z = strand(curve(pts, n * 4), function (u) { const v = u * n, j = Math.min(n - 1, Math.floor(v)); return r[j] + (r[j + 1] - r[j]) * (v - j); }, { k: q && q.k, col: col }); z.tail = function (x, y, w) { let d = 99, b = 0; for (let i = 0; i < 12; i++) { const p0 = cv[i], p1 = cv[i + 1], bx = p1[0] - p0[0], by = p1[1] - p0[1], bz = p1[2] - p0[2], h = Math.max(0, Math.min(1, ((x - p0[0]) * bx + (y - p0[1]) * by + (w - p0[2]) * bz) / (bx * bx + by * by + bz * bz))), ex = p0[0] + bx * h - x, ey = p0[1] + by * h - y, ez = p0[2] + bz * h - w, e = ex * ex + ey * ey + ez * ez; if (e < d) { d = e; b = i + h; } } return b / 12; }; tails.push(z); };
  const RB = ['#ff6f91', '#ffb04a', '#ffe25c', '#7fdc92', '#62bdff', '#a98bff'];
  const wingTex = {}; function wingT(k, c1, c2, c3) { if (wingTex[k]) return wingTex[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(20, 128, 10, 60, 128, 230); g.addColorStop(0, c3); g.addColorStop(0.5, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 128); x.quadraticCurveTo(110, 128 + (i - 4) * 18, 256, 128 + (i - 4) * 58); x.stroke(); } [[170, 60, 22], [205, 120, 17], [175, 190, 20], [120, 86, 12], [125, 170, 12]].forEach(function (q) { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(q[0], q[1], q[2], 0, TAU); x.fill(); x.fillStyle = c2; x.beginPath(); x.arc(q[0], q[1], q[2] * 0.5, 0, TAU); x.fill(); }); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (wingTex[k] = t); }
  function wing(p, pts, tex, edge) { const s = new T.Shape(); s.moveTo(0, 0); pts.forEach(function (q) { s.bezierCurveTo.apply(s, q); }); const g = new T.ShapeGeometry(s, 24), q = g.attributes.position, uv = g.attributes.uv; g.computeBoundingBox(); const B = g.boundingBox, w = B.max.x - B.min.x, h = B.max.y - B.min.y; for (let i = 0; i < q.count; i++) { uv.setXY(i, (q.getX(i) - B.min.x) / w, (q.getY(i) - B.min.y) / h); } const o = new T.Mesh(g, new T.MeshPhysicalMaterial({ map: tex, side: T.DoubleSide, roughness: 0.3, clearcoat: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 })); p.add(o); const c = new T.CatmullRomCurve3(s.getPoints(16).slice(0, -1).map(function (v) { return V(v.x, v.y, 0); }), true); p.add(new T.Mesh(new T.TubeGeometry(c, 70, 0.028, 8, true), m(edge, 0.35))); return o; }
  const cloud = [[0, 0, 0.17], [0.16, -0.05, 0.12], [-0.16, -0.04, 0.13], [0.03, 0.1, 0.12]];

  /* the lion's mane: fine curved strands gathered in tufts, honey at the face and chestnut at the back, over a dark soft ring */
  function maneGeo() {
    let sd = 11; const R = function (a, b) { sd = (sd * 48271) % 2147483647; return a + sd / 2147483647 * (b - a); }, pos = [], nor = [], col = [], comb = [], ix = [], SH = ['#ffa62e', '#ee7d1c', '#bd4f12', '#86330c'].map(lin), q = new T.Color(), v = V(0, 0, 0), RINGS = 12, SIDES = 8;
    const strandAt = function (p, r, shade) {
      const base = pos.length / 3, c = new T.CatmullRomCurve3(p);
      for (let i = 0; i <= RINGS; i++) {
        const u = i / RINGS, o = c.getPoint(u), t = c.getTangent(u), out = V(o.x, o.y, 0.35 + (o.z - 0.1) * 1.6).normalize(), a1 = V(0, 0, 0).crossVectors(t, Math.abs(t.z) > 0.85 ? out : V(0, 0, 1)).normalize(), a2 = V(0, 0, 0).crossVectors(a1, t), w = r * (0.7 + 0.75 * Math.sin(u * 2.6)) * Math.pow(1 - u, 0.8) + 0.001;
        q.copy(shade).multiplyScalar(0.26 + 0.72 * Math.pow(u, 0.8));
        for (let k = 0; k < SIDES; k++) { const g = k / SIDES * TAU; v.set(0, 0, 0).addScaledVector(a1, Math.cos(g)).addScaledVector(a2, Math.sin(g)); pos.push(o.x + v.x * w, o.y + v.y * w, o.z + v.z * w); v.multiplyScalar(1.3).add(out).normalize(); nor.push(v.x, v.y, v.z); col.push(q.r, q.g, q.b); comb.push(t.x, t.y, t.z); }
        if (i) for (let k = 0; k < SIDES; k++) { const a0 = base + (i - 1) * SIDES + k, b0 = base + (i - 1) * SIDES + (k + 1) % SIDES; ix.push(a0, b0, b0 + SIDES, a0, b0 + SIDES, a0 + SIDES); }
      }
    };
    /* layers from front to back: tufts, ring radius, depth, length */
    [[34, 0.76, 0.52, 0.34], [36, 0.8, 0.4, 0.46], [38, 0.84, 0.24, 0.57], [38, 0.86, 0.04, 0.66], [36, 0.84, -0.18, 0.7], [30, 0.76, -0.4, 0.7]].forEach(function (l, j) {
      for (let i = 0; i < l[0]; i++) {
        const w = (i + (j % 2) * 0.5 + R(-0.25, 0.25)) / l[0] * TAU, c = Math.cos(w), s = Math.sin(w), len = l[3] * R(0.86, 1.16) * (1 - 0.36 * sm(-0.25, -0.75, s)), swirl = -c * R(0.2, 0.42) + R(-0.1, 0.1), fall = Math.abs(c) * 0.1 + 0.03, lift = R(-0.03, 0.06), sh = R(-0.35, 0.35), tw = w + swirl, r1 = l[1] + len;
        const tip = V(Math.cos(tw) * r1, Math.sin(tw) * r1 - fall, l[2] - 0.16 + lift - 0.16 * sm(-0.2, -0.7, s)), body = sm(-0.72, -0.98, tip.y) * sm(0.78, 0.5, Math.abs(tip.x)), shade = SH[0].clone(), d = Math.max(0, Math.min(2.99, j * 0.56 + sh)); tip.z += ((j < 3 ? Math.max(tip.z, 0.52 + 0.04 * (2 - j)) : Math.min(tip.z, -0.56)) - tip.z) * body; shade.copy(SH[Math.floor(d)]).lerp(SH[Math.floor(d) + 1], d % 1);
        for (let n = 0; n < 2; n++) {
          const w0 = w + (n ? R(-0.12, 0.12) : 0), r0 = l[1] + R(-0.04, 0.05), z0 = l[2] + R(-0.09, 0.09), root = V(Math.cos(w0) * r0, Math.sin(w0) * r0, z0 - 0.05), end = tip.clone().add(V(n ? R(-0.12, 0.12) : 0, n ? R(-0.12, 0.12) : 0, n ? R(-0.05, 0.05) : 0)), mid = root.clone().lerp(end, 0.42), out = V(Math.cos(w0), Math.sin(w0), 0); mid.addScaledVector(out, len * 0.16); mid.z += 0.11 + R(0, 0.05); mid.x += (Math.cos(w) * (l[1] + len * 0.45) - mid.x) * 0.25;
          const cu = -Math.sign(c || 1) * R(0.02, 0.09); strandAt([root, mid, end.clone().lerp(mid, 0.38).add(V(0, 0, 0.02)), end.add(V(-Math.sin(tw) * cu, Math.cos(tw) * cu, 0.05))], n ? R(0.045, 0.06) : R(0.072, 0.092), shade.clone().multiplyScalar(R(0.86, 1.16)));
        }
      }
    });
    /* the back of the head: rows of locks that start at the crown and fall over each other */
    [[30, 0.97], [28, 0.84], [24, 0.68], [18, 0.5], [12, 0.3], [6, 0.1]].forEach(function (l, j) {
      for (let i = 0; i < l[0]; i++) {
        const w = (i + (j % 2) * 0.5 + R(-0.2, 0.2)) / l[0] * TAU, c = Math.cos(w), s = Math.sin(w), on = function (f, up, dw) { const q = Math.min(f, 1.25), b0 = q < 1 ? Math.sqrt(1 - q * q) : 0; return V(c * q * (0.99 + up), 0.02 + s * q * (0.95 + up) - dw, -0.11 - b0 * (0.93 + up)); }, len = R(0.42, 0.55);
        const shade = SH[2].clone().lerp(j % 2 ? SH[3] : SH[1], R(0.1, 0.6)).multiplyScalar(R(0.88, 1.12)); strandAt([on(l[1], -0.05, 0), on(l[1] + len * 0.35, 0.1, 0.03), on(l[1] + len * 0.7, 0.13, 0.1), on(l[1] + len, 0.12, 0.2)], R(0.085, 0.11), shade);
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aComb', new T.Float32BufferAttribute(comb, 3)); g.setIndex(ix); return g;
  }

  /* each costume: hood or free hair, suit, and a few things of its own */
  const X = {
    unicorn: { c: '#fff4fb', belly: '#ffc9e4', cuff: '#ffc9e4', shoe: '#ff9ccb', hood: { c: '#fff4fb', rim: '#ffc9e4' }, ears: function (e, k) { earTri(0.19, 0.36, 0.14, '#ff9ccb')(e, k); RB.forEach(function (c, i) { const u = i / 5 * 2.1 - 0.35; e([Math.sin(i * 2.2) * 0.05, 0.09 + Math.cos(u) * 0.99, -0.11 - Math.sin(u) * 0.97], [0.16, 0.22, 0.24], c, { rx: 0, k: 0.03 }); }); [[0.17, 0.98, 0.34, 1], [-0.16, 1.0, 0.36, 4]].forEach(function (q) { e([q[0], q[1], q[2]], [0.17, 0.13, 0.15], RB[q[3]], { k: 0.03 }); }); },
      more: function (e, k) { RB.slice(0, 5).forEach(function (c, i) { const x = (i - 2) * 0.09; chain(k, [[x * 0.4, -1.55, -0.34], [x * 1.4, -1.5, -0.68], [x * 2.4, -1.85, -0.86], [x * 2.0, -2.15, -0.74]], [0.07, 0.11, 0.1, 0.03], null, { k: 0.02 }); const l = lin(c); for (let j = 1; j <= 3; j++) arguments[0] && void 0; void l; }); },
      extra: function (H) { const h = new T.Group(), pts = []; for (let i = 0; i <= 90; i++) { const u = i / 90, q = u * 4 * TAU, r = 0.142 * (1 - u * 0.95); pts.push(V(Math.cos(q) * r, u * 0.62, Math.sin(q) * r)); } const gm = new T.MeshPhysicalMaterial({ color: lin('#ffc22e'), metalness: 0.75, roughness: 0.24, clearcoat: 0.6 }); h.add(new T.Mesh(new T.ConeGeometry(0.15, 0.66, 28), gm)); h.children[0].position.y = 0.3; h.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.02, 7), gm)); h.position.set(0, 0.9, 0.5); h.rotation.x = 0.5; H.add(h); } },
    cat: { c: '#9aa3cc', belly: '#f3f4ff', cuff: '#f3f4ff', shoe: '#f3f4ff', hood: { c: '#9aa3cc', rim: '#e3e6fa', hoodPaint: function (x, y, z, nx, ny, nz, c) { if (y > 0.62 && z > -0.3 && Math.abs(x) < 0.42 && z < 0.72) { const t = sm(0.045, 0.028, Math.abs(Math.abs(x) < 0.12 ? x : Math.abs(x) - 0.24)) * sm(0.62, 0.72, y); c[0] *= 1 - 0.5 * t; c[1] *= 1 - 0.5 * t; c[2] *= 1 - 0.4 * t; } } }, ears: earTri(0.27, 0.42, 0.13, '#ff9fc0'), more: function (e, k) { chain(k, [[0.1, -1.7, -0.34], [0.5, -1.75, -0.7], [1.0, -1.56, -0.8], [1.2, -1.26, -0.8], [1.12, -1.04, -0.8]], [0.1, 0.105, 0.1, 0.1, 0.09], lin('#9aa3cc'), { k: 0.04 }); }, extra: function (H, g) { a(g, tor(0.345, 0.052), m('#ff5c8d', 0.4), 0, -0.93, -0.02, Math.PI / 2 - 0.12); b(g, K.gold(), 0.1, 0.1, 0.095, 0, -1.0, 0.36); } },
    fox: { c: '#ff8f3a', belly: '#fff2df', cuff: '#4a2a1c', shoe: '#4a2a1c', hood: { c: '#ff8f3a', rim: '#fff2df', hoodPaint: function (x, y, z, nx, ny, nz, c) { if (y > 1.02) { const t = sm(1.06, 1.16, y); c[0] += (0.07 - c[0]) * t; c[1] += (0.024 - c[1]) * t; c[2] += (0.012 - c[2]) * t; } } }, ears: earTri(0.25, 0.52, 0.14, '#fff2df'), more: function (e, k) { const w = lin('#fff2df'), o = lin('#ff8f3a'); chain(k, [[0.08, -1.7, -0.34], [0.5, -1.8, -0.66], [0.98, -1.55, -0.7], [1.12, -1.15, -0.62]], [0.1, 0.21, 0.27, 0.22], o, { k: 0.05 }); chain(k, [[1.12, -1.15, -0.62], [1.02, -0.78, -0.55]], [0.215, 0.05], w, { k: 0.03 }); tails[tails.length - 1].tail = function (x, y) { return 1 + sm(-1.1, -0.8, y) * 0.2; }; } },
    panda: { c: '#fbfbff', arm: '#2d2a38', leg: '#2d2a38', shoe: '#2d2a38', cuff: '#2d2a38', hood: { c: '#ffffff', rim: '#ececf6' }, ears: function (e) { LR.forEach(function (x) { e([x * 0.66, 0.84, -0.1], [0.27, 0.27, 0.14], '#2d2a38', { k: 0.03 }); e([x * 0.66, 0.83, 0.03], [0.15, 0.15, 0.07], '#ff9cc0', { k: 0.02 }); }); }, paint: function (x, y, z, c, q) { if (y > -1.12 && c[0] > 0.3) { const t = sm(-1.14, -1.08, y); c[0] += (0.027 - c[0]) * t; c[1] += (0.023 - c[1]) * t; c[2] += (0.04 - c[2]) * t; } } },
    bunny: { c: '#ffc2db', belly: '#ffffff', cuff: '#ffffff', shoe: '#ffffff', hood: { c: '#ffc2db', rim: '#ffffff' }, top: 1, ears: function (e, k) { k([-0.36, 0.85, -0.1], [-0.52, 1.62, -0.12], 0.16, 0.13, null, { flat: 0.55, k: 0.06 }); k([-0.375, 1.0, -0.02], [-0.51, 1.56, -0.04], 0.085, 0.07, '#ff8ab4', { flat: 0.5, k: 0.02 }); k([0.36, 0.85, -0.1], [0.5, 1.32, -0.1], 0.16, 0.15, null, { flat: 0.55, k: 0.06 }); k([0.52, 1.36, -0.06], [0.86, 1.06, 0.1], 0.15, 0.12, null, { flat: 0.6, k: 0.03 }); k([0.58, 1.32, 0.02], [0.83, 1.1, 0.16], 0.075, 0.06, '#ff8ab4', { flat: 0.6, k: 0.02 }); }, more: function (e) { e([0, -1.66, -0.46], [0.18, 0.18, 0.17], lin('#ffffff'), { k: 0.03 }); } },
    butterfly: { fit: 'wings', c: '#b79cff', arm: '#d8c8ff', skirt: '#ff9fd2', bare: true, shoe: '#7a4fd0', cuff: '#ffffff', paint: function (x, y, z, c, q) { if (y < -1.8 && y > -1.95) { c[0] = 1; c[1] = 0.86; c[2] = 0.95; } }, extra: function (H, g, A) {
      const band = m('#5a2f7a', 0.4), bd = a(H, tor(0.93, 0.042, Math.PI), band, 0, 0.12, 0.02, -0.1); bd.scale.set(0.98, 0.95, 1); LR.forEach(function (x) { mesh(H, tube([V(x * 0.24, 0.98, -0.05), V(x * 0.34, 1.24, 0.05), V(x * 0.52, 1.4, 0.16), V(x * 0.66, 1.4, 0.24)], 0.032, 3), band); b(H, m('#ffc843', 0.25), 0.085, 0.085, 0.085, x * 0.66, 1.4, 0.24);
        const w = new T.Group(); w.userData.wing = 1; w.position.set(x * 0.05, -1.16, -0.44); w.scale.set(x * 1.26, 1.1, 1); g.add(w); A.wings = A.wings || []; A.wings.push([w, x]);
        /* they hang from the back and always open away from the body; the lower pair leans out over the skirt */
        wing(w, [[0.42, 0.24, 0.84, 1.16, 1.36, 0.98], [1.6, 0.6, 1.2, 0.08, 0, 0]], wingT('u', '#ff8fcb', '#c04fd8', '#ffe2a0'), '#5a2f7a'); const lw = new T.Group(); lw.rotation.x = 0.36; w.add(lw); wing(lw, [[0.7, 0.06, 1.25, -0.25, 1.05, -0.72], [0.85, -1.1, 0.25, -0.8, 0, 0]], wingT('l', '#a58bff', '#5a7bf0', '#ffc4ec'), '#5a2f7a'); }); b(g, band, 0.09, 0.15, 0.07, 0, -1.16, -0.39); b(g, m('#ffd23c', 0.3), 0.07, 0.07, 0.05, 0, -1.26, 0.36); } },
    rainbow: { c: '#4fb8ff', arm: '#4fb8ff', leg: '#4a68c8', shoe: '#ff5c7a', cuff: '#ffe25c', paint: function (x, y, z, c, q) { if (y > -1.62) { const l = lin(RB[Math.floor(((-0.86 - y) / 0.13 % 6 + 6) % 6)]); c[0] = l.r; c[1] = l.g; c[2] = l.b; } if (Math.abs(x) < 0.5 && z > -0.4 && y < -1.28 && y > -1.7 && Math.abs(x) < 0.27 + (y < -1.6 ? 0.3 : 0) && z > 0) { const l = lin('#4a68c8'); c[0] = l.r; c[1] = l.g; c[2] = l.b; } }, paintArm: function (x, y, z, nx, ny, nz, c) { const l = lin(RB[Math.floor(((-y + 0.1) / 0.12 % 6 + 6) % 6)]); if (y > -0.52) { c[0] = l.r; c[1] = l.g; c[2] = l.b; } }, extra: function (H, g) { K.star(g, 0.1, 0, -1.45, 0.41, 0xffe25c); LR.forEach(function (x) { cloud.forEach(function (q) { b(H, m('#ffffff', 0.8), q[2], q[2], q[2] * 0.95, x * 0.88 + q[0] * 0.8, 0.66 + q[1], 0.16 + (q[0] ? 0.05 : 0)); }); }); RB.forEach(function (c, i) { a(H, tor(1.02 - i * 0.05, 0.03, Math.PI * 0.8), m(c, 0.35), 0, 0.42, 0.12, -0.1, 0, Math.PI * 0.1); }); } },
    astro: { fit: 'globe', c: '#f3f6fc', cuff: '#ff8a3c', glove: '#ff8a3c', shoe: '#ff8a3c', more: function (e, k) { const w = lin('#f3f6fc'), o = lin('#ff8a3c'); e([0, -1.2, -0.42], [0.36, 0.44, 0.2], lin('#c9d3e6'), { k: 0.04 }); LR.forEach(function (x) { k([x * 0.225, -2.12, 0.01], [x * 0.23, -2.18, 0.01], 0.225, 0.225, o, { k: 0.03 }); }); k([0, -0.86, -0.02], [0, -0.9, -0.02], 0.46, 0.48, o, { k: 0.05 }); void w; }, extra: function (H, g) { const gl = a(H, new T.SphereGeometry(1.16, 48, 32), new T.MeshPhysicalMaterial({ color: 0xcfeaff, roughness: 0.02, transparent: true, opacity: 0.13, clearcoat: 1, depthWrite: false, envMapIntensity: 1.6 }), 0, 0.06, -0.03); gl.renderOrder = 5; gl.castShadow = gl.receiveShadow = false; const sh = a(H, tor(0.98, 0.03, 0.75), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), 0, 0.08, 0.55, 0, 0, 2.05); sh.renderOrder = 6; mesh(g, new T.LatheGeometry([[0.4, -1.04], [0.5, -0.98], [0.66, -0.9], [0.8, -0.8], [0.76, -0.75], [0.3, -0.84]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 48), m('#f3f6fc', 0.5)).position.z = -0.03; a(g, tor(0.79, 0.085), m('#ff8a3c', 0.3), 0, -0.79, -0.03, Math.PI / 2); LR.forEach(function (x) { a(H, cyl(0.17, 0.2, 0.16), m('#ff8a3c', 0.3), x * 1.15, 0.04, -0.03, 0, 0, Math.PI / 2); }); a(H, cyl(0.02, 0.02, 0.32), m('#c9d6e4', 0.2), 0.42, 1.24, -0.05); b(H, m('#ff5c7a', 0.25), 0.075, 0.075, 0.075, 0.42, 1.42, -0.05); a(g, K.box(0.38, 0.24, 0.1, 0.05), m('#4fb8ff', 0.35), 0, -1.32, 0.36); [['#ff5c7a', -0.1], ['#ffe04a', 0], ['#5fd98a', 0.1]].forEach(function (q) { b(g, m(q[0], 0.2), 0.035, 0.035, 0.03, q[1], -1.32, 0.42); }); K.star(g, 0.07, 0, -1.56, 0.4, 0xffc21f); } },
    frog: { c: '#74d65f', belly: '#e6ffc4', cuff: '#a8ec86', shoe: '#4fb04a', hood: { c: '#74d65f', rim: '#d2f7a8' }, ears: function (e) { LR.forEach(function (x) { e([x * 0.45, 0.96, 0.1], [0.27, 0.27, 0.25], null, { k: 0.06 }); }); }, extra: function (H) { LR.forEach(function (x) { const e = new T.Group(); e.position.set(x * 0.46, 1.0, 0.27); e.rotation.set(-0.12, x * 0.1, 0); H.add(e); b(e, m('#ffffff', 0.12, { clearcoat: 1 }), 0.185, 0.185, 0.12, 0, 0, 0); b(e, m('#1c1420', 0.08, { clearcoat: 1 }), 0.105, 0.125, 0.06, -x * 0.02, -0.01, 0.085); b(e, new T.MeshBasicMaterial({ color: 0xffffff }), 0.034, 0.038, 0.015, 0.02, 0.045, 0.14); b(H, m('#ff9ab0', 0.8), 0.1, 0.055, 0.03, x * 0.27, 0.77, 0.66).rotation.x = -0.6; }); } },
    lion: { c: '#f7b844', belly: '#fff0cf', cuff: '#fff0cf', shoe: '#c9702c', hood: { c: '#f7b844', rim: '#ffe2a2', hoodPaint: function (x, y, z, nx, ny, nz, c) { const ear = Math.abs(x) > 0.38 && y > 0.7 && z > 0.16; if (!ear && y > -0.95 && z < 0.62) { c[0] = 0.23; c[1] = 0.06; c[2] = 0.015; } } }, ears: function (e) { LR.forEach(function (x) { e([x * 0.64, 0.95, 0.34], [0.235, 0.235, 0.14], null, { k: 0.04 }); e([x * 0.64, 0.94, 0.45], [0.145, 0.145, 0.06], '#ffb9a8', { k: 0.02 }); }); },
      extra: function (H) { mesh(H, keep('mane', maneGeo), mat('hair', '#ffffff')).receiveShadow = false; const u = a(H, tor(0.93, 0.17, TAU * 0.78), m('#5a2810', 0.95), 0, 0, 0.02, 0, 0, -Math.PI * 0.28); u.scale.z = 2.1; }, more: function (e, k) { chain(k, [[0.08, -1.7, -0.34], [0.5, -1.98, -0.68], [0.98, -1.94, -0.78], [1.26, -1.66, -0.76]], [0.07, 0.065, 0.06, 0.055], lin('#f7b844'), { k: 0.03 }); e([1.31, -1.52, -0.75], [0.15, 0.2, 0.14], lin('#b85a22'), { k: 0.04 }).tail = function () { return 1; }; } },
    octopus: { open: 0.34, c: '#9b66ea', cuff: '#d9bcff', shoe: '#7a48d0', hood: { c: '#a772f2', rim: '#dcc3ff' }, ears: function (e) { e([0, 0.62, -0.22], [0.86, 0.68, 0.78], null, { k: 0.2 }); [[0.52, 0.98, 0.22, 0.09], [-0.5, 1.02, 0.18, 0.075], [0.1, 1.26, 0.12, 0.08], [-0.2, 1.2, 0.05, 0.05]].forEach(function (q) { e([q[0], q[1], q[2]], [q[3], q[3], q[3]], '#ffc4f0', { k: 0.015 }); }); }, more: function (e, k) { for (let i = 0; i < 8; i++) { const q = [0.62, 1.24, 1.9, 2.52, 3.76, 4.38, 5.04, 5.66][i], c = Math.cos(q), s = Math.sin(q), y = Math.sin(i * 2.1) * 0.06; chain(k, [[c * 0.3, -1.62, s * 0.28], [c * 0.64, -1.82, s * 0.6], [c * 0.9, -2.1 + y, s * 0.86], [c * 1.14, -2.04 + y, s * 1.06], [c * 1.2, -1.84 + y, s * 1.12]], [0.16, 0.145, 0.115, 0.085, 0.05], lin('#a772f2'), { k: 0.04 }); [[0.66, -1.93, 0.055], [0.84, -2.15, 0.045]].forEach(function (u) { e([c * u[0], u[1] + y * 0.6, s * u[0] * 0.95], [u[2], u[2], u[2]], lin('#ffc4f0'), { k: 0.012 }).tail = function () { return u[0] < 0.8 ? 0.42 : 0.6; }; }); } }, extra: function (H) { LR.forEach(function (x) { const e = new T.Group(); e.position.set(x * 0.24, 0.98, 0.52); e.rotation.x = -0.4; H.add(e); b(e, m('#ffffff', 0.12, { clearcoat: 1 }), 0.135, 0.15, 0.08, 0, 0, 0); b(e, m('#1c1420', 0.08, { clearcoat: 1 }), 0.078, 0.095, 0.045, -x * 0.01, -0.01, 0.055); b(e, new T.MeshBasicMaterial({ color: 0xffffff }), 0.025, 0.028, 0.012, 0.018, 0.035, 0.1); }); } },
    flower: { c: '#6ccf62', belly: '#d3f7b0', cuff: '#d3f7b0', shoe: '#4fa84a', hood: { c: '#ffd04a', rim: '#ffe48f' }, ears: function (e, k) { for (let i = 0; i < 15; i++) { const j = i % 2, q = -0.7 + i / 14 * (Math.PI + 1.4), c = Math.cos(q), s = Math.sin(q), dn = sm(-0.05, -0.65, s), z = 0.12 - j * 0.24 - dn * 0.14; k([c * 0.85, 0.02 + s * 0.83, z], [c * (1.32 + dn * 0.04), 0.02 + s * 1.28 + dn * 0.1, z + 0.05 - dn * 0.3], 0.2, 0.235, j ? '#ff6fa6' : '#ff9ac4', { flat: 0.34, k: 0.02 }); } }, more: function (e, k) { LR.forEach(function (x) { k([x * 0.14, -0.98, 0.22], [x * 0.5, -1.14, 0.38], 0.13, 0.05, lin('#8fe67f'), { flat: 0.6, k: 0.03 }); }); }, extra: function (H) { const l = new T.Group(); l.position.set(0.86, 0.86, 0.22); l.rotation.set(0.3, 0.3, -0.6); H.add(l); b(l, m('#e8323e', 0.2, { clearcoat: 1 }), 0.12, 0.1, 0.09, 0, 0, 0); b(l, m('#1c1420', 0.3), 0.06, 0.06, 0.055, -0.1, 0, 0.01); [[0.03, 0.05], [0.05, -0.04], [-0.03, 0.0]].forEach(function (q) { b(l, m('#1c1420', 0.3), 0.022, 0.022, 0.012, q[0], q[1], 0.083); }); } },
  };
  X.unicorn.more = function (e, k) { RB.slice(0, 5).forEach(function (c, i) { const x = (i - 2) * 0.09; chain(k, [[x * 0.4, -1.55, -0.34], [x * 1.4, -1.5, -0.68], [x * 2.4, -1.85, -0.86], [x * 2.0, -2.15, -0.74]], [0.07, 0.11, 0.1, 0.03], lin(c), { k: 0.02 }); }); };

  X.doctor = { c: '#ffffff', skirt: '#ffffff', arm: '#ffffff', leg: '#2fa79b', shoe: '#ffffff', cuff: '#e6f4f2', paint: function (x, y, z, c, q) { if (z > 0.05 && y > -1.3 && Math.abs(x) < 0.04 + (y + 1.3) * 0.42) { const l = lin('#3fc0b0'); c[0] = l.r; c[1] = l.g; c[2] = l.b; } }, extra: function (H, g) {
    const s = m('#4a4456', 0.35), si = m('#dfe8f0', 0.2, { metalness: 0.7 }), wr = m('#ff6f9a', 0.3); LR.forEach(function (x) { mesh(H, tube([V(x * 0.0, 0.03, 0.93), V(x * 0.05, 0.035, 0.925), V(x * 0.095, 0.02, 0.9)], 0.018), wr); mesh(H, tube([V(x * 0.5, 0.0, 0.84), V(x * 0.68, 0.02, 0.5), V(x * 0.8, 0.03, 0.1)], 0.016), wr); a(H, tor(0.215, 0.02), wr, x * EX, EY, 0.885, 0, x * 0.2, 0); mesh(g, tube([V(x * 0.27, -0.88, -0.16), V(x * 0.3, -0.96, 0.14), V(x * 0.2, -1.15, 0.37), V(0, -1.3, 0.43)], 0.027, 3), s); b(g, m('#ffc84a', 0.3), 0.028, 0.028, 0.02, 0.0, -1.5 - (x + 1) * 0.08, 0.5); });
    mesh(g, tube([V(0, -1.3, 0.43), V(0.05, -1.4, 0.47), V(0.16, -1.44, 0.48)], 0.024, 3), s); a(g, cyl(0.075, 0.075, 0.04), si, 0.18, -1.45, 0.49, Math.PI / 2 - 0.15); K.star(g, 0.001, 0, -9, 0, 0xffffff); b(g, m('#ff4f7f', 0.3), 0.075, 0.06, 0.03, -0.2, -1.2, 0.36);
    const bd = a(H, tor(0.9, 0.05, Math.PI), m('#ffffff', 0.5), 0, 0.12, 0.12, -0.18); bd.scale.set(0.99, 0.97, 1); a(H, cyl(0.17, 0.17, 0.05), si, 0, 0.93, 0.38, Math.PI / 2 - 0.75); b(H, m('#ff4f6a', 0.25), 0.075, 0.075, 0.03, 0, 0.955, 0.41); } };
  const DOC = ['doctor', [2, 1, 1, 0]];
  const BAND = { cat: 1, fox: 1, panda: 1, bunny: 1, lion: 1 }, LOOSE = { lion: 1, frog: 1, octopus: 1, flower: 1 };
  /* what the hands must not enter, seen from the head */
  function hard(id, s, up, fit) {
    const L = [], rod = function (p, r) { LR.forEach(function (x) { for (let i = 0; i < p.length - 1; i++) L.push([[p[i][0] * x, p[i][1], p[i][2]], [p[i + 1][0] * x, p[i + 1][1], p[i + 1][2]], r]); }); };
    if (fit === 'globe') return [[[0, 0.02, 0], [1.16, 1.12, 1.16]]];
    L.push(up ? [[0, 0, -0.1], [1.05, 1, 1.05]] : s === 'rizos' ? [[0, 0.05, -0.08], [1.08, 1, 1]] : [[0, 0.04, -0.06], s === 'corto' ? [0.96, 0.96, 0.92] : [1.05, 1.02, 0.98]]); if (id === 'lion' && up) L.push([[0, 0, 0.12], [1.3, 1.24, 0.6]]);
    if (!up && (s === 'fleco' || s === 'largo')) L.push([[0, -0.36, -0.2], [1.0, 0.64, 0.8]]);
    if (s === 'colitas') { if (up) rod([[0.56, -0.55, 0.54], [0.56, -0.8, 0.67], [0.53, -1.18, 0.65]], 0.13); else rod([[1.27, 0.1, -0.08], [1.33, -0.72, 0]], 0.2); }
    if (s === 'largo') { if (up) rod([[0.64, -0.3, 0.6], [0.52, -0.93, 0.6]], 0.08); else rod([[0.87, -0.48, 0.2], [0.71, -0.92, 0.34], [0.59, -1.42, 0.48]], 0.1); }
    return L;
  }
  function build(i, f, opt) {
    const E0 = i === 'doctor' ? DOC : C[i] || C[0]; i = i === 'doctor' ? i : C[i] ? i : 0; f = norm(i, f); opt = opt || {}; const id = E0[0], o = X[id], g = new T.Group(), A = {}, H = new T.Group(), up1 = !!o.hood && !f.hood; g.add(H); swap = {};
    if (f.tint) { const to = TINT[f.tint]; if (id === 'rainbow') swap['#4a68c8'] = to; else if (id === 'butterfly') swap[o.skirt] = to; else { swap[o.c] = to; if (o.hood && id !== 'flower') swap[o.hood.c] = to; } }
    RES = opt.lite || 1; CU = newU(); const U = CU, bone = function (p, x, y) { const q = new T.Bone(); q.position.set(x, y, 0); p.add(q); return q; };
    const hips = bone(g, 0, -1.72), chest = bone(hips, 0, 0.17), legs = LR.map(function (x) { const l = bone(hips, x * 0.22, -0.02); return { x: x, l: l, k: bone(l, x * 0.01, -0.32) }; }), top = new T.Group(), neck = new T.Group(); top.position.y = 1.55; chest.add(top); neck.position.y = -0.82; top.add(neck); H.position.y = 0.82; neck.add(H); g.updateMatrixWorld(true);
    const bones = { top: top, skel: new T.Skeleton([hips, chest, legs[0].l, legs[0].k, legs[1].l, legs[1].k]) };
    HD = 1; const F = face(H, f, up1); if (up1) hoodOf(o.hood, id + f.tint, H, o.ears); else if (o.hood && BAND[id]) hoodOf(o.hood, id + f.tint, H, o.ears, true); hair(H, f, up1, o.fit);
    if (o.extra) { const hx = new T.Group(); H.add(hx); o.extra(hx, top, A); if (!up1 && LOOSE[id]) hx.visible = false; } HD = 0; const arms = dress(g, id, o, f, opt.bust, bones); swap = {}; CU = null;
    const root = new T.Group(); root.add(g); perform(root, { g: g, U: U, hips: hips, chest: chest, legs: legs, neck: neck, arms: arms, H: H, F: F, A: A, hard: hard(id, STYLES[f.style], up1, o.fit), open: o.open || 0, skirt: !!o.skirt, collar: o.fit === 'globe', wide: id === 'lion' && up1 ? 1.32 : id === 'flower' && up1 ? 1.24 : o.fit === 'globe' ? 1.2 : 1.05, sig: SIG[id] || 'wave' }); RES = 1; return root;
  }

  /* ---------- acting ---------- */
  const SIG = { unicorn: 'prance', cat: 'paw', fox: 'swish', panda: 'belly', bunny: 'hop', butterfly: 'flutter', rainbow: 'twirl', astro: 'float', frog: 'frog', lion: 'roar', octopus: 'wiggle', flower: 'bloom' };
  const env = function (t, d, a, b) { return sm(0, a || 0.3, t) * sm(d, d - (b || 0.35), t); }, bnc = function (v) { return Math.abs(Math.sin(v)); };
  const both = function (P, o) { for (const k in o) { P[k + 0] = o[k]; P[k + 1] = o[k]; } };
  /* every move: length in seconds and what it does to the pose at time t; e is how strongly it applies */
  const MOVES = {
    wave: [2.6, function (P, t, m) { m(P, { ab1: 1.45, yw1: 0.8, el1: 0.85 + Math.sin(t * 10) * 0.26, tw1: 0.85, ef1: 0, ab0: 0.62, nz: -0.13, nx: -0.05, cz: 0.07, hx: -0.06, br: 0.5 }); }],
    cheer: [1.9, function (P, t, m) { const h = bnc(t * 5.2); m(P, { hy: h * 0.42 - (h < 0.25 ? 0.1 : 0), ab0: 1.75, ab1: 1.75, yw0: 0.7, yw1: 0.7, el0: 0.7, el1: 0.7, tw0: 0.85, tw1: 0.85, nx: -0.14, br: 1, sm: 0.35, kn0: h * 0.7, kn1: h * 0.7, lr0: -h * 0.3, lr1: -h * 0.3 }); }],
    dance: [4.6, function (P, t, m) { const b = t * 5.6, s = Math.sin(b), q = Math.sin(b * 2); m(P, { hx: s * 0.13, hy: -0.05 - q * 0.04, hr: s * 0.13, cz: -s * 0.2, cy: s * 0.22, nz: s * 0.12, ab0: 1.1 + s * 0.5, ab1: 1.1 - s * 0.5, yw0: 0.6, yw1: 0.6, el0: 0.7 + s * 0.4, el1: 0.7 - s * 0.4, tw0: 0.7, tw1: 0.7, lr0: -Math.max(0, s) * 0.35, lr1: -Math.max(0, -s) * 0.35, kn0: Math.max(0, s) * 0.7, kn1: Math.max(0, -s) * 0.7, sm: 0.2, br: 0.5 }); }],
    clap: [2.2, function (P, t, m) { const c = bnc(t * 7); m(P, { fw0: -1.0, fw1: -1.0, ab0: -0.1 - c * 0.3, ab1: -0.1 - c * 0.3, el0: -0.15, el1: -0.15, ef0: -0.35, ef1: -0.35, tw0: 0, tw1: 0, hy: -0.03 + c * 0.03, nz: Math.sin(t * 3.5) * 0.1, sm: 0.3, br: 0.7 }); }],
    look: [3.2, function (P, t, m) { const s = t < 1.5 ? 1 : -1; m(P, { ny: s * 0.55, nx: -0.06, cy: s * 0.18, ey: s * 0.35, hx: s * 0.05, br: 0.8 }); }],
    twirl: [1.7, function (P, t, m, d) { const u = sm(0.12, 1.35, t); P.turn = u * TAU; m(P, { hy: Math.sin(Math.min(1, t / 1.4) * Math.PI) * 0.16, ab0: 1.35, ab1: 1.35, yw0: 0.2, yw1: 0.2, el0: 0.35, el1: 0.35, lr1: -0.5, kn1: 1.0, nx: -0.1, sm: 0.3, br: 0.6 }); }],
    prance: [3, function (P, t, m) { const b = t * 7, s = Math.sin(b); m(P, { hy: bnc(b) * 0.1, lr0: -Math.max(0, s) * 1.1, lr1: -Math.max(0, -s) * 1.1, kn0: Math.max(0, s) * 1.3, kn1: Math.max(0, -s) * 1.3, fw0: -0.75 + s * 0.4, fw1: -0.75 - s * 0.4, ef0: -0.9, ef1: -0.9, ab0: 0.25, ab1: 0.25, nx: -0.08 + bnc(b) * 0.1, cz: s * 0.05, br: 0.5, ta: 1.5 }); }],
    paw: [3, function (P, t, m) { const s = Math.sin(t * 6); m(P, { ab1: 1.25, yw1: 1.05, el1: 0.95, tw1: 0.85, ef1: s * 0.28, ab0: 0.7, nz: 0.2, nx: 0.05, hx: 0.08, hr: 0.07, lr0: -0.35, kn0: 0.8, sm: 0.3 + bnc(t * 1.05) * 0.3, br: 0.4, ta: 0.8 }); }],
    swish: [3.2, function (P, t, m) { m(P, { hry: -0.95 + Math.sin(t * 5) * 0.1, ny: 0.75, nz: -0.08, ab0: 0.85, ab1: 0.85, el0: -0.7, el1: -0.7, hx: Math.sin(t * 5) * 0.05, br: 0.7, sm: 0.25, ta: 2.6 }); }],
    belly: [2.8, function (P, t, m) { const s = Math.sin(t * 9), j = Math.abs(s); m(P, { fw0: -0.55, fw1: -0.55, ab0: 0.1, ab1: 0.1, yw0: 0.5, yw1: 0.5, ef0: -0.9 - s * 0.25, ef1: -0.9 + s * 0.25, el0: -0.75, el1: -0.75, tw0: -0.3, tw1: -0.3, cx: -0.12, nx: 0.1, sq: -0.02 + j * 0.03, hy: -0.03, sm: 0.4, br: 0.5 }); }],
    hop: [2.5, function (P, t, m) { const u = t * 1.6 % 1, h = Math.max(0, Math.sin((u - 0.22) / 0.62 * Math.PI)) * (u > 0.22 && u < 0.84 ? 1 : 0); m(P, { hy: h > 0 ? h * 0.55 : -0.16, sq: h > 0 ? h * 0.05 : -0.05, fw0: -0.95, fw1: -0.95, ab0: 0.2, ab1: 0.2, ef0: -0.95, ef1: -0.95, lr0: h * 0.25, lr1: h * 0.25, kn0: h * 0.7, kn1: h * 0.7, nx: -h * 0.1, br: 0.8 }); }],
    frog: [2.9, function (P, t, m) { const u = t / 1.45 % 1, h = u > 0.4 && u < 0.86 ? Math.sin((u - 0.4) / 0.46 * Math.PI) : 0; m(P, { hy: h > 0 ? h * 0.8 : -0.24, sq: h > 0 ? h * 0.08 : -0.07, ab0: h > 0 ? 1.5 : 0.75, ab1: h > 0 ? 1.5 : 0.75, yw0: 0.5, yw1: 0.5, fw0: h > 0 ? 0 : -0.25, fw1: h > 0 ? 0 : -0.25, el0: 0.3, el1: 0.3, tw0: 0.5, tw1: 0.5, lz0: 0.4, lz1: 0.4, lr0: h > 0 ? 0.2 : 0, lr1: h > 0 ? 0.2 : 0, kn0: h * 0.4, kn1: h * 0.4, br: 1 }); }],
    roar: [2.7, function (P, t, m) { const r = sm(0.55, 0.8, t); m(P, { hy: r ? -0.09 * r : -0.02, cx: -0.16 + r * 0.34, nx: -0.22 + r * 0.2 + Math.sin(t * 34) * 0.012 * r, nz: Math.sin(t * 13) * 0.05 * r, ab0: 1.6, ab1: 1.6, yw0: 1.0, yw1: 1.0, el0: 0.8, el1: 0.8, ef0: 0.35 - r * 0.6, ef1: 0.35 - r * 0.6, tw0: 0.85, tw1: 0.85, lz0: 0.2, lz1: 0.2, fl: r, br: -0.8 * r, ta: 1.6 }); }],
    flutter: [3.6, function (P, t, m) { m(P, { hy: 0.42 + Math.sin(t * 4) * 0.07, hx: Math.sin(t * 2.4) * 0.12, hr: -Math.sin(t * 2.4) * 0.1, cx: 0.1, nx: -0.14, ab0: 1.25 + Math.sin(t * 8) * 0.15, ab1: 1.25 + Math.sin(t * 8) * 0.15, yw0: 0.2, yw1: 0.2, el0: 0.35, el1: 0.35, lr0: 0.35, lr1: 0.2, kn0: 0.6, kn1: 0.9, wg: 1, sm: 0.25, br: 0.6 }); }],
    float: [4.2, function (P, t, m) { m(P, { hy: 0.42 + Math.sin(t * 1.7) * 0.1, hr: Math.sin(t * 1.1) * 0.22, hry: Math.sin(t * 0.9) * 0.45, cx: 0.08, ab0: 1.2 + Math.sin(t * 1.5) * 0.25, ab1: 1.2 - Math.sin(t * 1.5) * 0.25, yw0: 0.35, yw1: 0.35, el0: 0.4, el1: 0.4, lr0: -0.35 + Math.sin(t * 1.8) * 0.4, lr1: -0.35 - Math.sin(t * 1.8) * 0.4, kn0: 0.7, kn1: 0.7, nx: -0.1, br: 0.9 }); }],
    wiggle: [3.4, function (P, t, m) { const s = Math.sin(t * 6), c = Math.cos(t * 6); m(P, { hx: s * 0.1, hy: -0.05 + c * 0.05, hr: s * 0.1, hry: c * 0.25, cz: -s * 0.18, nz: s * 0.14, ab0: 1.1 + Math.sin(t * 6 - 1) * 0.45, ab1: 1.1 + Math.sin(t * 6 + 1) * 0.45, el0: 0.4 + Math.sin(t * 6 - 2) * 0.6, el1: 0.4 + Math.sin(t * 6) * 0.6, yw0: 0.4, yw1: 0.4, tw0: 0.6, tw1: 0.6, ta: 1.9, sm: 0.2, br: 0.6 }); }],
    /* playing with the dog */
    toss: [1.15, function (P, t, m) { const w = sm(0, 0.34, t) * sm(0.52, 0.38, t), r = sm(0.38, 0.5, t) * sm(1.1, 0.75, t); m(P, { cy: 0.55 * w - 0.6 * r, cx: -0.16 * w + 0.3 * r, hx: -0.08 * w + 0.12 * r, fw1: 0.9 * w - 2.0 * r, ab1: 0.9 * w + 0.35 * r, el1: 0.35 * w, ef1: -0.9 * w - 0.1 * r, tw1: 0, ab0: 0.95, el0: 0.2, fw0: -0.55 * w + 0.4 * r, lr0: -0.5 * w, kn0: 0.7 * w, lr1: 0.35 * r, nx: -0.1 * w, br: 0.8, sm: 0.25 }); }],
    pet: [3.4, function (P, t, m) { const s = Math.sin(t * 5.2); m(P, { hy: -0.3, cx: 0.34, nx: 0.05, nz: 0.12 + s * 0.04, hx: 0.03, fw1: -1.15 + s * 0.16, ab1: 0.28 + s * 0.14, el1: 0.05, ef1: -0.15 - s * 0.12, tw1: -0.5, fw0: -0.75 - s * 0.1, ab0: 0.3 - s * 0.1, ef0: -0.35, sm: 0.5, br: 0.5 }); }],
    hug: [3.2, function (P, t, m) { const s = Math.sin(t * 2.6); m(P, { hy: -0.3, cx: 0.3, cz: s * 0.08, nz: 0.26 + s * 0.05, nx: 0.05, fw0: -1.25, fw1: -1.25, ab0: 0.5, ab1: 0.5, yw0: 0, yw1: 0, ef0: -0.35, ef1: -0.35, el0: -0.5, el1: -0.5, tw0: -0.4, tw1: -0.4, sm: 0.8, br: 0.2 }); }],
    five: [1.8, function (P, t, m) { const k = sm(0.3, 0.55, t); m(P, { hy: -0.24, cx: 0.2, fw1: -1.45 - k * 0.15, ab1: 0.35, el1: 0, ef1: -0.2 + k * 0.15, tw1: 0.85, ab0: 0.7, el0: -0.7, sm: 0.4, br: 1 }); }],
    stir: [3.4, function (P, t, m) { const a = t * 6.4; m(P, { cx: 0.16, nx: 0.14, fw1: -1.0 + Math.sin(a) * 0.22, ab1: 0.12 + Math.cos(a) * 0.24, ef1: -0.55, el1: -0.1, fw0: -0.85, ab0: 0.35, ef0: -0.5, hx: Math.cos(a) * 0.05, cy: Math.cos(a) * 0.1, hr: Math.cos(a) * 0.03, sm: 0.3, br: 0.4 }); }],
    laugh: [2.4, function (P, t, m) { const s = bnc(t * 9); m(P, { cx: 0.12 + s * 0.08, nx: -0.18 + s * 0.1, hy: -0.05 + s * 0.04, fw0: -0.6, fw1: -0.6, ab0: 0.1, ab1: 0.1, ef0: -0.95, ef1: -0.95, el0: -0.75, el1: -0.75, sm: 0.9, br: 0.8 }); }],
    worry: [2.8, function (P, t, m) { const s = Math.sin(t * 3); m(P, { cx: 0.08, nx: 0.08, nz: s * 0.1, fw0: -1.15, fw1: -1.15, ab0: -0.02, ab1: -0.02, ef0: -1.0, ef1: -1.0, el0: -0.45, el1: -0.45, tw0: 0.4, tw1: 0.4, hx: s * 0.05, br: 1.1 }); }],
    yuck: [2.0, function (P, t, m) { m(P, { cx: -0.16, nx: -0.1, ny: Math.sin(t * 9) * 0.35, ab1: 1.3, yw1: 0.8, el1: 0.9, fw1: -0.3, tw1: 0.9, ab0: 0.7, hx: -0.05, br: -0.9 }); }],
    offer: [2.6, function (P, t, m) { m(P, { cx: 0.14, fw0: -1.2, fw1: -1.2, ab0: 0.05, ab1: 0.05, ef0: -0.3, ef1: -0.3, tw0: -1.2, tw1: -1.2, nz: Math.sin(t * 3) * 0.08, sm: 0.4, br: 0.8 }); }],
    treat: [2.2, function (P, t, m) { const s = Math.sin(t * 6); m(P, { cx: 0.22, nx: 0.1, fw1: -1.35 + s * 0.06, ab1: 0.15, ef1: -0.1, tw1: 0, ab0: 0.6, el0: -0.6, sm: 0.3, br: 0.5 }); }],
    night: [3.0, function (P, t, m) { m(P, { nz: 0.3, nx: 0.12, fw0: -1.35, fw1: -1.35, ab0: 0.2, ab1: 0.2, ef0: -0.95, ef1: -0.95, el0: -0.35, el1: -0.35, sm: 1, br: 0 }); }],
    bloom: [3.6, function (P, t, m) { const o = sm(0.7, 1.4, t); m(P, { hy: -0.2 * (1 - o), cx: 0.2 * (1 - o) - 0.1 * o, nx: 0.35 * (1 - o) - 0.2 * o, cz: Math.sin(t * 2.4) * 0.12 * o, nz: Math.sin(t * 2.4 - 0.6) * 0.14 * o, fw0: -0.5 * (1 - o), fw1: -0.5 * (1 - o), ab0: 0.1 + o * 1.55, ab1: 0.1 + o * 1.55, yw0: o * 0.7, yw1: o * 0.7, el0: o * 0.6, el1: o * 0.6, tw0: 0.85 * o, tw1: 0.85 * o, sm: 0.5, fl: o * 0.6, br: 0.6 }); }],
  };
  function perform(root, B) {
    const S1 = {}, V1 = {}, lag = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; let act = null, at = 0, next = 2.6, bl = 1.6, bt = -1, seen = -1, gaze = 0, gz = 0, gt = 0, wk = 0, ph = 0;
    const REST = { hx: 0, hy: 0, hr: 0, hry: 0, cx: 0, cy: 0, cz: 0, nx: 0, ny: 0, nz: 0, ey: 0, sq: 0, br: 0, sm: 0, fl: 0, wg: 0, ta: 0 }; both(REST, { ab: 0.5, fw: 0, yw: 0, el: -0.22, ef: -0.12, tw: -0.55, lr: 0, lz: 0, kn: 0 }); for (const k in REST) { S1[k] = REST[k]; V1[k] = 0; }
    const lids = function (k, sm1) { B.F.eyes.forEach(function (e) { const q = Math.min(1, k), l = 1.05 - 0.62 * Math.max(0, Math.min(1, (sm1 || 0) * 2.2)); e.low.rotation.x = l - Math.max(0, l - 0.86) * q; e.lid.rotation.x = -0.78 + 1.72 * q; }); };
    /* no hand goes through the body: an arm that would is opened just enough. The body is a column whose width changes with height */
    const pH = V(0, 0, 0), girth = function (y) { const t1 = sm(-1.0, -1.46, y), base = 0.36 + 0.1 * t1 - 0.03 * sm(-1.6, -1.95, y); return B.skirt && y < -1.2 ? Math.max(base, 0.38 + 0.42 * Math.max(0, Math.min(1, (-1.28 - y) / 0.62))) : base; };
    /* the same for the head, the hair and the hood: B.hard lists them as eggs [centre, radii] and rods [from, to, radius] */
    const NI = new T.Matrix4(), AP = [[-0.2, 0.11], [-0.34, 0.11], [-0.47, 0.085]], back = V(0, 0.82, 0);
    function press(h) {
      h.A.updateMatrix(); h.E.updateMatrix(); let sum = 0;
      for (const a of AP) {
        pH.set(0, a[0], 0).applyMatrix4(h.E.matrix).applyMatrix4(h.A.matrix); const x = pH.x, y = pH.y, z = pH.z, rz = B.skirt && y < -1.3 ? 1 : 0.88;
        if (y > -2.05 && y < -0.7) sum += Math.max(0, girth(y) + a[1] + (B.skirt && y < -1.2 ? 0.05 : 0.01) - Math.hypot(x, z / rz));
        if (B.collar) sum += Math.max(0, 0.17 + a[1] - Math.hypot(x / 0.94, (y + 0.79) / 0.17, (z + 0.03) / 0.94) * 0.17);
        pH.applyMatrix4(NI).sub(back);
        for (const q of B.hard) { if (q[2] === undefined) { const c = q[0], r = q[1], l = Math.min(r[0], r[1], r[2]); sum += Math.max(0, l + a[1] - Math.hypot((pH.x - c[0]) / r[0], (pH.y - c[1]) / r[1], (pH.z - c[2]) / r[2]) * l); }
          else { const f = q[0], e = q[1], bx = e[0] - f[0], by = e[1] - f[1], bz = e[2] - f[2], px = pH.x - f[0], py = pH.y - f[1], pz = pH.z - f[2], k = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); sum += Math.max(0, q[2] + a[1] - Math.hypot(px - bx * k, py - by * k, pz - bz * k)); } }
      } return sum;
    }
    /* the correction has memory: it starts where it was, relaxes slowly and never moves faster than an arm would, so nothing trembles */
    let fdt = 0; const AX = ['x', 'y', 'z'];
    function clear(h) {
      const R = h.A.rotation, w = h.w || (h.w = [0, 0, 0]), was = w.slice(), R0 = [R.x, R.y, R.z], relax = fdt ? Math.exp(-fdt * 5) : 0; AX.forEach(function (k, i) { w[i] *= relax; R[k] += w[i]; });
      for (let n = 0; n < 5; n++) { const p = press(h); if (p < 0.004) break; const g = AX.map(function (k) { R[k] += 0.03; const d = (press(h) - p) / 0.03; R[k] -= 0.03; return d; }), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + 0.02, st = Math.min(p / l, 0.2 / Math.sqrt(l)); AX.forEach(function (k, i) { R[k] -= g[i] * st; }); }
      const top = fdt ? 7 * fdt : 9; AX.forEach(function (k, i) { w[i] = Math.max(-1.6, Math.min(1.6, was[i] + Math.max(-top, Math.min(top, R[k] - R0[i] - was[i])))); R[k] = R0[i] + w[i]; });
    }
    function apply(t, turn) {
      const s = S1, sy = 1 + s.sq, fall = Math.max(0, -s.hy), cr = Math.acos(Math.max(0.3, 1 - fall / 0.66)); B.g.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); B.g.position.y = -2.545 * (1 - sy); B.g.rotation.y = turn || 0;
      B.hips.position.set(s.hx, -1.72 + s.hy, 0); B.hips.rotation.set(0, s.hry, s.hr); B.chest.rotation.set(s.cx, s.cy, s.cz); B.neck.rotation.set(B.A.wings ? Math.max(s.nx, -0.08) : s.nx, s.ny, s.nz); const plant = s.hy > 0.05 ? 0 : -Math.asin(Math.max(-0.5, Math.min(0.5, s.hx / 0.7))) - s.hr;
      B.legs.forEach(function (l, i) { l.l.rotation.set(s['lr' + i] - cr, 0, plant + l.x * s['lz' + i]); l.k.rotation.x = s['kn' + i] + 2 * cr; });
      B.arms.forEach(function (h, i) { const x = h.x; h.A.rotation.set(s['fw' + i], -x * s['yw' + i], x * (s['ab' + i] + B.open * sm(0.9, 0.4, s['ab' + i]))); h.E.rotation.set(s['ef' + i], 0, x * s['el' + i]); h.H.rotation.set(0, x * s['tw' + i], 0); if (!i) { B.neck.updateMatrix(); NI.copy(B.neck.matrix).invert(); } clear(h); });
      B.F.eyes.forEach(function (e) { e.ball.rotation.y = gz + s.ey; e.brow.position.y = s.br * 0.035; });
      if (B.A.wings) B.A.wings.forEach(function (w) { w[0].rotation.y = w[1] * (0.58 + 0.28 * (0.5 + 0.5 * Math.sin(t * 4)) * (1 - s.wg) + s.wg * 0.5 * (0.5 + 0.5 * Math.sin(t * 24)) + Math.max(0, w[1] * s.ny) * 0.45 + Math.max(0, -s.nx) * 0.8); });
    }
    const start = function (n) { act = MOVES[n] ? n : 'wave'; at = 0; next = 99; };
    apply(0, 0); lids(0); const D = root.userData; D.play = start; D.wave = function () { start('wave'); }; D.sig = function () { start(B.sig); }; D.moves = Object.keys(MOVES); D.acting = function () { return act; }; D.quit = function () { if (act) at = Math.max(at, MOVES[act][0] - 0.3); }; D.arms = B.arms; D.head = B.H; D.wide = B.wide; D.lasts = function (n) { return MOVES[n] ? MOVES[n][0] : 0; };
    D.anim = function (t, dt) {
      dt = Math.min(dt, 0.1); const P = Object.assign({}, REST), w = Math.sin(t * 0.75), br = Math.sin(t * 2); let turn = 0;
      /* standing: the weight goes from foot to foot, the chest breathes, the eyes wander */
      P.hx = w * 0.05; P.hr = w * 0.035; P.cz = -w * 0.05; P.cy = Math.sin(t * 0.5) * 0.05; P.cx = br * 0.012; P.nz = w * 0.045 + Math.sin(t * 1.1) * 0.02; P.nx = Math.sin(t * 0.9) * 0.03; P.ny = gaze * 0.5; P.sq = br * 0.006; P.ab0 += br * 0.03 - w * 0.05; P.ab1 += br * 0.03 + w * 0.05; P.kn0 = Math.max(0, w) * 0.12; P.kn1 = Math.max(0, -w) * 0.12; P.lr0 = -P.kn0 * 0.5; P.lr1 = -P.kn1 * 0.5;
      gt -= dt; if (gt < 0) { gt = 1.2 + Math.random() * 2.4; gaze = Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 0.44; } gz += (gaze - gz) * Math.min(1, dt * 9);
      /* on the way somewhere: hips, knees and arms swing with the step */
      wk += ((D.speed || 0) - wk) * Math.min(1, dt * 8); if (wk > 0.03) { const run = Math.min(1, Math.max(0, wk - 1.6) / 1.4), k = Math.min(1, wk / 0.7); ph += dt * (4.6 + wk * 2.5); const s = Math.sin(ph), c = Math.cos(ph), am = k * (0.6 + run * 0.35); P.lr0 = -s * am - 0.1 * run; P.lr1 = s * am - 0.1 * run; P.kn0 = Math.max(0, c) * (0.8 + run * 0.7) * k; P.kn1 = Math.max(0, -c) * (0.8 + run * 0.7) * k; P.fw0 = s * am * 0.9; P.fw1 = -s * am * 0.9; P.ef0 = P.ef1 = -0.3 - run * 0.9; P.ab0 = P.ab1 = 0.46 + run * 0.12; P.hy = 0.03 + Math.abs(c) * (0.035 + run * 0.09) * k; P.hr = c * 0.04 * k; P.hx = 0; P.cy = s * 0.14 * k; P.cx = 0.05 + run * 0.12; P.cz = 0; P.nz = c * 0.04; P.ny = 0; P.ta = 0.8; P.sm = 0.2; if (act && act !== 'toss' && D.speed > 0.05) act = null; next = Math.max(next, 1.2); }
      if (D.look !== undefined && D.look !== null) { P.ny += Math.max(-0.85, Math.min(0.85, D.look)); P.nx += D.lookY || 0; }
      next -= dt; if (!act && next < 0) { const l = D.calm ? ['look', 'look', 'wave', B.sig] : ['dance', 'clap', 'look', 'twirl', 'cheer', 'wave', B.sig, B.sig, B.sig].filter(function (n) { return n !== seen; }); start(l[Math.floor(Math.random() * l.length)]); }
      if (act) { const mv = MOVES[act]; at += dt; if (D.loop === act && at > mv[0] - 0.35) at -= Math.max(0.5, mv[0] - 0.75); const e = env(at, mv[0], 0.22, 0.3); P.turn = 0; mv[1](P, at, function (p, o) { for (const k in o) p[k] += (o[k] - p[k]) * e; }); turn = P.turn; delete P.turn; if (at >= mv[0]) { seen = act; act = null; next = (D.calm ? 9 : 2.2) + Math.random() * (D.calm ? 9 : 2.4); } }
      /* springs: every joint arrives a little late and settles, so nothing moves like a robot */
      const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let i = 0; i < n; i++) for (const k in P) { const q = k === 'hy' || k === 'sq' ? 260 : 150, c = k === 'hy' ? 26 : 17; V1[k] += ((P[k] - S1[k]) * q - V1[k] * c) * h; S1[k] += V1[k] * h; }
      /* follow-through of hair, ears, mane and tail */
      const px = S1.hx - S1.nz * 1.2 - S1.cz, py = S1.hy, pz = S1.nx * 1.1 + S1.cx; for (let i = 0; i < n; i++) { ['x', 'y', 'z'].forEach(function (k) { const g1 = k === 'x' ? px : k === 'y' ? py : pz; lag['v' + k] += ((g1 - lag[k]) * 95 - lag['v' + k] * 7) * h; lag[k] += lag['v' + k] * h; }); }
      const cl = function (v, m) { return Math.max(-m, Math.min(m, v)); }; B.U.uSw.value.set(cl((lag.x - px) * 0.9 - V1.ny * 0.02, 0.2), cl((lag.y - py) * 0.9, 0.24), cl((lag.z - pz) * 0.9, 0.18), S1.fl + (act === 'roar' ? Math.sin(t * 40) * 0.18 * S1.fl : 0)); B.U.uTm.value = t; B.U.uTa.value.set(1, S1.ta);
      bl -= dt; if (bl < 0) { bl = 1.5 + Math.random() * 2.8; bt = 0; } let k = 0; if (bt >= 0) { bt += dt; k = Math.max(k, Math.sin(Math.min(1, bt / 0.18) * Math.PI)); if (bt > 0.18) bt = -1; } lids(k, S1.sm); fdt = dt; apply(t, turn);
    };
  }
  const norm = function (i, f) { const d = (i === 'doctor' ? DOC : C[i])[1]; f = f || {}; const n = function (v, k, len) { return typeof v === 'number' && v >= 0 && v < len ? v | 0 : d[k]; }; return { skin: n(f.skin, 0, SKIN.length), hair: n(f.hair, 1, HAIR.length), style: n(f.style, 2, STYLES.length), eye: n(f.eye, 3, EYE.length), tint: typeof f.tint === 'number' && TINT[f.tint] ? f.tint : 0, hood: f.hood ? 1 : 0 }; };
  window.Avatar = { FRAME: [[1.16, 0.16], [1, 0], [1.03, 0.05], [1, 0], [1.26, 0.3], [1.2, 0.2], [1.02, 0], [1.1, 0.1], [1.02, 0.05], [1.4, 0], [1.02, 0.05], [1.4, 0]], /* how much room each costume needs in a portrait */ TINT: TINT, SIG: C.map(function (c) { return SIG[c[0]]; }), base: C.map(function (c) { const o = X[c[0]]; return c[0] === 'rainbow' ? o.leg : o.skirt || o.c; }), hooded: C.map(function (c) { return !!X[c[0]].hood; }), SKIN: SKIN, HAIR: HAIR, EYE: EYE, STYLES: STYLES, count: C.length, norm: function (i, f) { return norm(C[i] ? i : 0, f); }, build: build };
})();
