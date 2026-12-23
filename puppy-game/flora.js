/* flora.js: living grass and leaves. It reads the simple blades and leaves of a set and grows real ones from them:
   curved, thin, many, lit by the same baked light, moved by gusts, and parted by the dog.
   window.Flora.grow(set, U) returns { group, bake(), quality(q) }; Flora.press(i, x, z, r) lays the grass down around a body. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2;
  const P = { uPush: { value: [0, 1, 2, 3].map(function () { return new T.Vector4(0, 0, 0, 0); }) } };
  const FR = new T.Frustum(), PV = new T.Matrix4();
  let seed = 77; const R = function (a, b) { seed = (seed * 48271) % 2147483647; return a + seed / 2147483647 * (b - a); };
  const lin = function (c) { return new T.Color(c).convertSRGBToLinear(); };

  const WIND = `
    float fh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }`;
  /* shared fragment: baked light, dog shadow, haze, and light that shines through thin leaves. Colours arrive ready from the corners of each blade */
  function patch(m, U, extra, vert, key, tint) {
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U, P, extra);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aAt, aVar; attribute vec3 aBake, aNor; attribute vec3 aDir; varying vec3 vBake, vWpos, vCa, vCb; varying vec4 vK; uniform float uT; uniform vec4 uPush[4]; uniform vec3 uPal[9];' + WIND)
        .replace('#include <beginnormal_vertex>', vert[0]).replace('#include <begin_vertex>', vert[1]);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake, vWpos, vCa, vCb; varying vec4 vK; uniform vec3 uMul, uDim, uHaze, uShade; uniform float uHazeK, uNite;' + window.LAMPLIGHT).replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <color_fragment>', tint)
        .replace('#include <lights_fragment_begin>', window.NOLAMPS).replace('#include <lights_fragment_maps>', '') /* a blade needs no reflections */
        .replace('#include <lights_fragment_end>', `
          { float sh = getShadowMask(); vec3 lit = vBake * mix(uShade, vec3(1.0), sh) * uMul + lamps(vWpos, vec3(0.0, 1.0, 0.0)); vec3 v = normalize(vViewPosition); float lum = clamp(dot(vBake, vec3(0.33)), 0.0, 1.0) * mix(0.4, 1.0, sh);
            #if NUM_DIR_LIGHTS > 0
              vec3 L = directionalLights[0].direction; float front = dot(normal, L); float thru = pow(clamp(dot(v, -L) * 0.5 + 0.5, 0.0, 1.0), 2.0) * vK.x; float gl = pow(max(dot(normalize(L + v), normal), 0.0), 26.0);
            #else
              float front = 0.5, thru = 0.0, gl = 0.0;
            #endif
            reflectedLight.directSpecular = vec3(gl * 0.16 * lum * vK.x) * uMul;
            reflectedLight.indirectDiffuse = material.diffuseColor * lit * (0.86 + 0.2 * front + 0.5 * thru); }`)
        .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)) * vec3(0.55, 0.85, 1.7), uNite * 0.45);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze * uDim, uHazeK * smoothstep(13.0, 62.0, length(vViewPosition)));\n#include <tonemapping_fragment>');
    };
    m.customProgramCacheKey = function () { return key; }; return m;
  }

  /* one blade: a narrow leaf, folded along its spine and tapering to a point */
  function bladeGeo(rows) {
    const p = [], ix = []; for (let i = 0; i < rows; i++) { const t = i / rows; p.push(-1, t, 0, 1, t, 0); if (i) { const b = i * 2; ix.push(b - 2, b - 1, b + 1, b - 2, b + 1, b); } } p.push(0, 1, 0); const b = rows * 2; ix.push(b - 2, b - 1, b); return [p, ix];
  }
  const BLADE = ['vec3 objectNormal = vec3(0.0, 1.0, 0.0);', `
    vec3 transformed; { float t = position.y, h = aVar.x, lean = aVar.y; vec2 b = aAt.xz; float ca = cos(aAt.w), sa = sin(aAt.w); vec2 side = vec2(ca, sa), fw = vec2(-sa, ca);
      float gust = fn(b * 0.38 - vec2(uT * 0.85, uT * 0.35)), fl = sin(uT * 3.1 + aVar.w * 40.0 + b.x * 2.0) * 0.5 + sin(uT * 5.3 + aVar.w * 90.0) * 0.25;
      vec2 bend = fw * lean + vec2(0.85, 0.35) * ((gust - 0.35) * 0.75 + fl * 0.10); float crush = 0.0;
      for (int i = 0; i < 4; i++) { vec2 d = b - uPush[i].xy; float l = length(d); float k = uPush[i].w * smoothstep(uPush[i].z, uPush[i].z * 0.25, l); bend += d / max(l, 0.02) * k * 1.5; crush = max(crush, k); }
      float bl = length(bend); bend *= min(1.0, 1.35 / max(bl, 0.001)); bl = min(bl, 1.35); h *= 1.0 - crush * 0.35;
      float c = t * bl * 0.95, up = bl < 0.01 ? t : sin(c) / (bl * 0.95), out1 = bl < 0.01 ? 0.0 : (1.0 - cos(c)) / (bl * 0.95); vec2 dir = bl < 0.01 ? fw : bend / bl;
      float w = aVar.z * (1.0 - 0.35 * t) * position.x * step(t, 0.99); vec3 q = vec3(b.x, aAt.y, b.y) + vec3(dir.x * out1 * h, up * h, dir.y * out1 * h) + vec3(side.x, 0.0, side.y) * w;
      transformed = q; vec3 tn = normalize(vec3(dir.x * sin(c), cos(c), dir.y * sin(c))); vec3 nn = normalize(cross(vec3(side.x, 0.0, side.y), tn)); if (nn.y < 0.0) nn = -nn; nn = normalize(nn + vec3(side.x, 0.0, side.y) * position.x * 0.45 + vec3(0.0, 1.1, 0.0)); vNormal = normalize(normalMatrix * nn);
      int pi = int(floor(aVar.w)) * 3; float rn = fract(aVar.w), patchy = fn(b * 0.55 + 3.0) * 0.6 + fn(b * 1.9) * 0.4; vec3 c2 = uPal[pi + 2];
      vCa = uPal[pi] * (0.9 + 0.22 * rn); vCb = mix(uPal[pi + 1], c2, clamp(rn * 0.55 + patchy * 0.75 - 0.2, 0.0, 1.0)) * (0.9 + 0.22 * rn);
      vK = vec4(t, position.x, 0.0, 0.0); vCb += c2 * smoothstep(0.55, 0.85, gust) * 0.2; vBake = aBake * aBake * 2.0; vWpos = q; }`];
  const BLADE_TINT = `diffuseColor.rgb = mix(vCa, vCb, smoothstep(0.0, 0.85, vK.x)) * (0.94 + 0.1 * abs(vK.y));`;
  const LEAF = ['vec3 objectNormal = vec3(0.0, 1.0, 0.0);', `
    vec3 transformed; { vec3 n = normalize(aNor), e1 = normalize(aDir), e2 = normalize(cross(n, e1)); float s = aVar.x; float g = sin(uT * 1.7 + aAt.x * 0.8 + aAt.z * 0.6) + 0.5 * sin(uT * 4.1 + aVar.w * 30.0); 
      vec3 q = aAt.xyz + e1 * position.x * s + e2 * position.z * s + n * (position.y * s + sin(uT * 3.0 + aVar.w * 60.0) * 0.012); q.x += g * 0.026; q.z += cos(uT * 1.3 + aAt.x) * 0.012;
      transformed = q; vNormal = normalize(normalMatrix * normalize(n + e2 * position.z * 0.8 + vec3(0.0, 0.25, 0.0))); vK = vec4(0.75, 0.0, 0.0, 0.0); float rn = fract(aVar.w); vCa = mix(uPal[0], mix(uPal[1], uPal[2], rn), clamp(0.35 + aVar.y * 0.75, 0.0, 1.0)) * (0.9 + 0.2 * rn); vCb = vCa; vBake = aBake * aBake * 2.0; vWpos = q; }`];
  const LEAF_TINT = 'diffuseColor.rgb = vCa;';

  function shades(k, leaf) {
    const c = lin(window.SET_MATS[k][0]), h = {}, mk = function (dh, s, l) { const q = c.clone().convertLinearToSRGB().getHSL(h), o = new T.Color().setHSL((q.h + dh + 1) % 1, Math.min(1, q.s * s), Math.min(0.94, q.l * l)); return o.convertSRGBToLinear(); };
    if (leaf) return /blossom/i.test(k) ? [mk(-0.02, 1.0, 0.8), mk(0, 1, 0.98), mk(0.01, 1, 1.1)] : [mk(0.02, 0.95, 0.55), mk(0, 0.95, 0.92), mk(-0.03, 1.0, 1.22)];
    return [mk(0.035, 0.95, 0.4), mk(0.012, 0.92, 0.84), mk(-0.045, 1.0, 1.14)];
  }

  function grow(set, U) {
    const group = new T.Group(), jobs = [];
    set.parts.forEach(function (p, pi) {
      if (p.dyn) return; const n = p.pos.length / 3, S = p.sway, N = p.nor, X = p.pos, dead = new Uint8Array(n), gr = [], lf = []; if (!S) return;
      const near = function (a, b) { return Math.abs(a - b) < 1e-3; };
      for (let i = 0; i < n;) {
        if (i + 4 < n && S[i] === 0 && S[i + 1] === 0 && near(S[i + 2], 0.5) && near(S[i + 3], 0.5) && near(S[i + 4], 1.3) && N[i * 3 + 1] > 0.99) { gr.push(i); for (let k = 0; k < 5; k++) dead[i + k] = 1; i += 5; }
        else if (/leaf|blossom|autumn|night/i.test(p.mat) && i + 3 < n && S[i] > 0 && near(S[i], S[i + 1]) && near(S[i + 2], S[i] * 1.4) && near(S[i + 3], S[i]) && near(N[i * 3], N[i * 3 + 6])) { lf.push(i); for (let k = 0; k < 4; k++) dead[i + k] = 1; i += 4; } else i++;
      }
      if (gr.length) jobs.push({ kind: 0, part: pi, mat: p.mat, src: gr, p: p }); if (lf.length) jobs.push({ kind: 1, part: pi, mat: p.mat, src: lf, p: p });
      if (gr.length || lf.length) { const I = p.idx, o = []; for (let i = 0; i < I.length; i += 3) if (!dead[I[i]]) o.push(I[i], I[i + 1], I[i + 2]); p.idx = o; }
    });
    /* everything is planted in beds. A bed the camera can not see is not drawn, and far beds use simpler blades and fewer, bigger leaves */
    const beds = {}, WIDE = [1.6, 1.6, 1.6, 2.4, 3.2, 4.8], ROWS = [3, 3, 3, 2, 1, 1], BED = 3.2, FAR = -8, /* the camera always looks from z = 8 (13 on a phone) towards -z */ bed = function (key, o) { return beds[key] || (beds[key] = Object.assign({ list: [] }, o)); }, q = new T.Vector3(), a = new T.Vector3(), t1 = new T.Vector3(); let pal = [], np = 0;
    jobs.forEach(function (j) {
      const X = j.p.pos, N = j.p.nor;
      if (!j.kind) { const id = np++; pal = pal.concat(shades(j.mat, 0)); j.src.forEach(function (i) {
        const x = (X[i * 3] + X[i * 3 + 3]) / 2, y = X[i * 3 + 1], z = (X[i * 3 + 2] + X[i * 3 + 5]) / 2, h = X[i * 3 + 13] - y, k = z > -3 ? 5 : 4, r = z > -3 ? 0.085 : 0.12, zone = z > 4.85 ? 0 : z > 3.1 ? 1 : z > 1.4 ? 2 : z > -1.8 ? 3 : z > -5 ? 4 : 5, B = bed('g' + zone + '|' + Math.floor(x / WIDE[zone]) + '|' + Math.floor(id / 3), { kind: 0, rows: ROWS[zone], group: Math.floor(id / 3) });
        for (let c = 0; c < k; c++) { const an = R(0, TAU), d = c ? r * Math.sqrt(R(0, 1)) : 0, tall = R(0, 1) > 0.93 ? 1.35 : 1; B.list.push([j.part, i, x + Math.cos(an) * d, y - 0.004, z + Math.sin(an) * d, R(0, TAU), (h * 0.6 + 0.045) * R(0.6, 1.15) * tall, R(0.15, 0.85), R(0.0058, 0.0105), id % 3 + R(0, 0.999)]); }
      }); }
      else j.src.forEach(function (i) {
        q.set((X[i * 3] + X[i * 3 + 6]) / 2, (X[i * 3 + 1] + X[i * 3 + 7]) / 2, (X[i * 3 + 2] + X[i * 3 + 8]) / 2); a.set(N[i * 3], N[i * 3 + 1] - 0.0, N[i * 3 + 2]).normalize(); const s = Math.hypot(X[i * 3] - X[i * 3 + 6], X[i * 3 + 1] - X[i * 3 + 7], X[i * 3 + 2] - X[i * 3 + 8]) / 2, far = q.z < FAR && set.def.open;
        if (a.z < -0.55 && a.y < 0.6) return; /* the back of a crown never faces the camera */
        const B = bed('l' + j.part + '|' + Math.floor(q.x / BED) + '|' + far, { kind: 1, mat: j.mat, far: far }), m = far ? 5 : 9, big = far ? 1.3 : 1;
        for (let c = 0; c < m; c++) { t1.set(R(-1, 1), R(-1, 1), R(-1, 1)); t1.addScaledVector(a, -t1.dot(a)).normalize(); const d = c ? s * R(0.4, 3.4) : 0; const u = R(-0.35, 0.45); B.list.push([j.part, i, q.x + t1.x * d - a.x * d * d * 0.32, q.y + t1.y * d - a.y * d * d * 0.32, q.z + t1.z * d - a.z * d * d * 0.32, 0, s * R(0.5, 0.86) * big, 0.5 + a.y * 0.4 + u * 0.3, 0, R(0, 0.999), a.x + R(-0.5, 0.5), a.y + R(-0.4, 0.6), a.z + R(-0.5, 0.5), R(-1, 1), R(-1, 0.5), R(-1, 1)]); }
      });
    });
    const shape = {}, attr = function (v) { return { position: new T.Float32BufferAttribute(v[0], 3), normal: new T.Float32BufferAttribute(v[0].map(function (_, i) { return i % 3 === 1 ? 1 : 0; }), 3), index: new T.BufferAttribute(new Uint16Array(v[1]), 1) }; }, shapeOf = function (k) { return shape[k] || (shape[k] = attr(k === 'far' ? [[-1, 0, 0, 0, 0.06, 0.42, 1, -0.1, 0, 0, 0.06, -0.42], [0, 1, 2, 0, 2, 3]] : k ? bladeGeo(k) : [[-1, 0, 0, -0.3, 0.06, 0.42, 0.35, 0.05, 0.36, 1, -0.12, 0, 0.35, 0.05, -0.36, -0.3, 0.06, -0.42, 0, 0, 0], [0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6]])); };
    const mats = {}, matOf = function (B) { const k = B.kind ? B.mat : 'g' + B.group; if (mats[k]) return mats[k]; let c = B.kind ? shades(B.mat, 1) : pal.slice(B.group * 9, B.group * 9 + 9); while (c.length < 9) c = c.concat(c.slice(0, 3)); return (mats[k] = patch(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.8 }), U, { uPal: { value: c } }, B.kind ? LEAF : BLADE, B.kind ? 'leaf2' : 'blade2', B.kind ? LEAF_TINT : BLADE_TINT)); };
    const made = Object.keys(beds).map(function (key) {
      const B = beds[key], list = B.list, n = list.length, g = new T.InstancedBufferGeometry(), at = new Float32Array(n * 4), va = new Float32Array(n * 4), bk = new Uint8Array(n * 3).fill(180), src = new Uint32Array(n), part = new Uint16Array(n), sh = shapeOf(B.kind ? (B.far ? 'far' : 0) : B.rows), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
      for (let i = n - 1; i > 0; i--) { const k = Math.floor(R(0, i + 0.999)), t = list[i]; list[i] = list[k]; list[k] = t; }
      g.setAttribute('position', sh.position); g.setAttribute('normal', sh.normal); g.setIndex(sh.index); let size = 0;
      list.forEach(function (e, i) { part[i] = e[0]; src[i] = e[1]; at.set([e[2], e[3], e[4], e[5]], i * 4); va.set([e[6], e[7], e[8], e[9]], i * 4); size = Math.max(size, e[6]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], e[2 + k]); hi[k] = Math.max(hi[k], e[2 + k]); } });
      g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4)); g.setAttribute('aVar', new T.InstancedBufferAttribute(va, 4)); g.setAttribute('aBake', new T.InstancedBufferAttribute(bk, 3, true));
      if (B.kind) { const nn = new Float32Array(n * 3), dd = new Float32Array(n * 3); list.forEach(function (e, i) { nn.set(e.slice(10, 13), i * 3); dd.set(e.slice(13, 16), i * 3); }); g.setAttribute('aNor', new T.InstancedBufferAttribute(nn, 3)); g.setAttribute('aDir', new T.InstancedBufferAttribute(dd, 3)); }
      g.instanceCount = n; const pad = B.kind ? size * 1.2 + 0.05 : 0.1, box = new T.Box3(new T.Vector3(lo[0] - pad, lo[1] - (B.kind ? pad : 0), lo[2] - pad), new T.Vector3(hi[0] + pad, hi[1] + (B.kind ? pad : size), hi[2] + pad));
      const o = new T.Mesh(g, matOf(B)); o.receiveShadow = true; o.frustumCulled = o.matrixAutoUpdate = false; group.add(o); return { o: o, box: box, g: g, n: n, src: src, bk: bk, part: part, kind: B.kind };
    });
    return { group: group, n: made.reduce(function (a, b) { return a + b.n; }, 0),
      bake: function (parts) { made.forEach(function (m) { for (let i = 0; i < m.n; i++) { const b = parts[m.part[i]].a.array, s = m.src[i] * 4; for (let k = 0; k < 3; k++) m.bk[i * 3 + k] = m.kind ? b[s + k] : Math.max(b[s + k], b[s + 16 + k]); } m.g.attributes.aBake.needsUpdate = true; }); },
      cull: function (camera) { camera.updateMatrixWorld(); FR.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (let i = 0; i < made.length; i++) made[i].o.visible = FR.intersectsBox(made[i].box); },
      quality: function (q) { made.forEach(function (m) { m.g.instanceCount = Math.round(m.n * (q > 2 ? 0.42 : q > 1 ? 0.68 : 1)); }); } };
  }
  window.Flora = { grow: grow, press: function (i, x, z, r, k) { P.uPush.value[i].set(x, z, r, k === undefined ? 1 : k); } };
})();
