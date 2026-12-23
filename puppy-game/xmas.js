/* xmas.js: Christmas in the house. A real little fir with thousands of needles, glass baubles, gold beads and lights that breathe.
   window.Xmas.tree() returns a group (1.9 m tall, base at y = 0) and window.Xmas.swag() a string of lights for a wall; both have userData.anim(t). */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, V = function (x, y, z) { return new T.Vector3(x, y, z); }, lin = function (c) { return new T.Color(c).convertSRGBToLinear(); };
  let sd = 9; const R = function (a, b) { sd = (sd * 48271) % 2147483647; return a + sd / 2147483647 * (b - a); };
  const HUES = ['#ffd27a', '#ff6b7d', '#7fe0ff', '#ffc24a', '#9dff9a', '#ff9be0'];

  function bulbs(P, size) {
    const m = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), P.length), o = new T.Object3D(), c = new T.Color();
    P.forEach(function (p, i) { o.position.copy(p); o.scale.set(size, size * 1.35, size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(HUES[i % HUES.length])); }); m.frustumCulled = false;
    /* a soft halo around every bulb */
    const g = new T.BufferGeometry().setFromPoints(P), col = new Float32Array(P.length * 3); g.setAttribute('color', new T.BufferAttribute(col, 3)); const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const h = new T.Points(g, new T.PointsMaterial({ size: size * 13, map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, opacity: 0.6 })); h.frustumCulled = false; h.renderOrder = 3;
    const base = P.map(function (_, i) { return lin(HUES[i % HUES.length]); }), grp = new T.Group(); grp.add(m, h); let last = -1;
    grp.userData.anim = function (t) { if (Math.abs(t - last) < 0.06) return; last = t; for (let i = 0; i < P.length; i++) { const k = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.5 + (i % 4) * TAU / 4 + i * 0.13), 1.5); c.copy(base[i]).multiplyScalar(k); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; c.lerp(new T.Color(1, 1, 1).multiplyScalar(k), 0.22); m.setColorAt(i, c); } m.instanceColor.needsUpdate = true; g.attributes.color.needsUpdate = true; }; grp.userData.anim(0); return grp;
  }

  function tree() {
    sd = 9; const g = new T.Group(), pos = [], nor = [], col = [], ix = [], tips = [], c0 = lin('#0c3a26'), c1 = lin('#1f7d49'), c2 = lin('#93d97f'), q = new T.Color(), H0 = 0.26, H1 = 1.68;
    const needle = function (p, d, up, len, shade) {
      const s = V(0, 0, 0).crossVectors(d, up).normalize().multiplyScalar(0.0062), e = p.clone().addScaledVector(d, len), n = V(0, 0, 0).crossVectors(s, d).normalize(), b = pos.length / 3, out = V(p.x, 0.25, p.z).normalize(); n.lerp(out, 0.55).normalize();
      [[p.clone().sub(s), 0], [p.clone().add(s), 0], [e, 1]].forEach(function (v) { pos.push(v[0].x, v[0].y, v[0].z); nor.push(n.x, n.y, n.z); q.copy(c0).lerp(c1, Math.min(1, shade * 1.5)).lerp(c2, v[1] * shade * 0.75); col.push(q.r, q.g, q.b); }); ix.push(b, b + 1, b + 2);
    };
    const TIERS = 14; for (let i = 0; i < TIERS; i++) {
      const u = i / (TIERS - 1), y = H0 + (H1 - H0) * Math.pow(u, 0.92), rad = 0.76 * Math.pow(1 - u, 0.82) + 0.09, n = Math.round(17 - u * 10);
      for (let j = 0; j < n; j++) {
        const a = (j + (i % 2) * 0.5) / n * TAU + R(-0.12, 0.12), L = rad * R(0.86, 1.08), dr = V(Math.cos(a), 0, Math.sin(a)), side = V(-dr.z, 0, dr.x), c = new T.QuadraticBezierCurve3(V(0, y + 0.07, 0), dr.clone().multiplyScalar(L * 0.55).setY(y + 0.02), dr.clone().multiplyScalar(L).setY(y - 0.07 + u * 0.1 + R(-0.015, 0.02)));
        const steps = Math.round(16 + L * 58); for (let k = 0; k < steps; k++) {
          const t = 0.16 + 0.84 * k / steps, p = c.getPoint(t), d = c.getTangent(t), w = 0.15 * L * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.86) + 0.012;
          for (let s = 0; s < 5; s++) { const sg = s % 2 ? 1 : -1, dir = d.clone().multiplyScalar(R(0.5, 1)).addScaledVector(side, sg * R(0.35, 1.1)).add(V(0, R(-0.18, 0.5), 0)).normalize(), o = p.clone().addScaledVector(side, sg * R(0, w)).add(V(0, R(-0.02, 0.012), 0)); needle(o, dir, V(0, 1, 0), R(0.05, 0.085), Math.min(1, 0.12 + 0.95 * Math.pow(t, 1.6) + R(-0.12, 0.12))); }
        }
        if (i < TIERS - 1) tips.push({ p: c.getPoint(0.9), a: a, u: u, r: L });
      }
    }
    /* short twigs all around the heart of the tree */
    for (let k = 0; k < 5200; k++) { const u = Math.pow(R(0, 1), 1.35), a = R(0, TAU), r = (0.64 * Math.pow(1 - u, 0.85) + 0.05) * R(0.42, 0.92), y = 0.24 + u * 1.42 + (0.3 - r) * 0.12, out = V(Math.cos(a), R(-0.45, 0.35), Math.sin(a)); out.x += R(-0.6, 0.6); out.z += R(-0.6, 0.6); needle(V(Math.cos(a) * r, y, Math.sin(a) * r), out.normalize(), V(0, 1, 0), R(0.07, 0.12), R(0.1, 0.55)); }
    for (let k = 0; k < 90; k++) { const a = R(0, TAU), y = R(H1 - 0.02, H1 + 0.16); needle(V(0, y, 0), V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize(), V(Math.cos(a), 0, Math.sin(a)), 0.09, 0.8); }
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ng.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); ng.setAttribute('color', new T.Float32BufferAttribute(col, 3)); ng.setIndex(ix);
    const nm = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.72, envMapIntensity: 0.4 }); nm.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); geometryNormal = normal;'); }; const few = []; for (let i = 0; i < ix.length; i += 15) few.push(ix[i], ix[i + 1], ix[i + 2]); const nd = window.Fast.cheapShadow(new T.Mesh(window.Fast.split(ng, 0, few), nm)); g.add(nd); /* one needle in five is enough for the shadow */
    /* a dark core so that nobody sees through */
    const core = new T.Mesh(new T.ConeGeometry(0.34, 1.4, 18), new T.MeshStandardMaterial({ color: lin('#0a2e1f'), roughness: 1, envMapIntensity: 0.1 })); core.position.y = 0.95; g.add(core);
    const trunk = new T.Mesh(new T.CylinderGeometry(0.075, 0.1, 0.34, 14), new T.MeshStandardMaterial({ color: lin('#6b4226'), roughness: 0.95 })); trunk.position.y = 0.17; g.add(trunk);
    /* velvet skirt with a fluffy edge */
    const pr = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pr.push(new T.Vector2(0.1 + u * 0.56, 0.11 * Math.pow(1 - u, 1.7) + 0.012)); } const sg = new T.LatheGeometry(pr, 64), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)), r = Math.hypot(sp.getX(i), sp.getZ(i)); sp.setY(i, sp.getY(i) + (0.5 + 0.5 * Math.sin(a * 13)) * 0.022 * Math.min(1, r * 2)); } sg.computeVertexNormals(); g.add(new T.Mesh(sg, new T.MeshStandardMaterial({ color: lin('#c3203c'), roughness: 0.9, side: T.DoubleSide })));
    const puff = new T.InstancedMesh(new T.IcosahedronGeometry(0.036, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), 64), o = new T.Object3D(); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; o.position.set(Math.cos(a) * 0.665, 0.034, Math.sin(a) * 0.665); o.rotation.set(i, i * 2, 0); o.scale.setScalar(R(0.85, 1.2)); o.updateMatrix(); puff.setMatrixAt(i, o.matrix); } g.add(puff);
    /* glass baubles on gold caps, hanging from the branches */
    const CB = ['#e8173f', '#ffb92e', '#2f8dff', '#ff5fae', '#ffffff', '#8b4dff'], ball = new T.SphereGeometry(1, 26, 18), cap = new T.CylinderGeometry(0.28, 0.32, 0.26, 12), gold = new T.MeshStandardMaterial({ color: lin('#ffc44d'), metalness: 1, roughness: 0.22, envMapIntensity: 1.5 });
    const pickT = tips.filter(function (_, i) { return i % 3 === 0; }); CB.forEach(function (c, k) { const L = pickT.filter(function (_, i) { return i % CB.length === k; }), m = new T.InstancedMesh(ball, new T.MeshPhysicalMaterial({ color: lin(c), metalness: k === 4 ? 0.1 : 0.35, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 }), L.length), m2 = new T.InstancedMesh(cap, gold, L.length);
      L.forEach(function (t, i) { const s = 0.066 - t.u * 0.022; o.rotation.set(0, 0, 0); o.position.copy(t.p).multiply(V(1.03, 1, 1.03)); o.position.y -= s + 0.012; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); o.position.y += s * 1.06; o.updateMatrix(); m2.setMatrixAt(i, o.matrix); }); g.add(m, m2); });
    /* a string of gold beads and a string of lights, both winding up */
    const wind = function (n, off, turns, k) { const P = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = u * TAU * turns + off, y = 0.24 + u * 1.38, r = (0.735 * Math.pow(1 - u, 0.84) + 0.055) * k; P.push(V(Math.cos(a) * r, y + Math.sin(a * 7) * 0.014, Math.sin(a) * r)); } return P; };
    const bd = wind(230, 0, 5, 1.0), bm = new T.InstancedMesh(new T.SphereGeometry(0.0125, 8, 6), gold, bd.length); bd.forEach(function (p, i) { o.position.copy(p); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); }); g.add(bm);
    const li = bulbs(wind(64, 1.4, 5, 1.05), 0.0165); g.add(li);
    /* the star */
    const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.075 : 0.17, a = -Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r); } s.closePath();
    const st = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.035, bevelSegments: 5 }), new T.MeshStandardMaterial({ color: lin('#ffc93c'), metalness: 0.75, roughness: 0.2, emissive: lin('#ff9d1e'), emissiveIntensity: 0.65, envMapIntensity: 1.4 })); st.position.set(0, 1.94, -0.01); g.add(st);
    [nd, core, trunk, st].forEach(function (m) { m.castShadow = true; }); g.traverse(function (m) { if (m.isInstancedMesh) m.frustumCulled = false; });
    g.userData.anim = function (t) { li.userData.anim(t); st.rotation.y = Math.sin(t * 0.7) * 0.5; st.material.emissiveIntensity = 0.6 + 0.2 * Math.sin(t * 2.2); }; return g;
  }
  /* lights that hang along a wall between nails */
  function swag(w, n, drop) {
    const g = new T.Group(), P = [], pts = []; for (let k = 0; k < n; k++) for (let i = 0; i < 9; i++) { const u = i / 9, x = -w / 2 + (k + u) * w / n; P.push(V(x, -drop * 4 * u * (1 - u), 0)); } P.push(V(w / 2, 0, 0)); P.forEach(function (p) { pts.push(p.clone().add(V(0, 0.03, 0))); });
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.008, 5), new T.MeshStandardMaterial({ color: lin('#1d4a33'), roughness: 0.8 }))); const b = bulbs(P, 0.026); g.add(b); g.userData.anim = b.userData.anim; return g;
  }
  window.Xmas = { tree: tree, swag: swag };
})();
