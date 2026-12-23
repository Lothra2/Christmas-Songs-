/* wild.js: who else lives outside. Butterflies and a dragonfly by day, fireflies and a moon moth at night, a robin in December and a crab on the
   beach. The dog follows them with its eyes, stalks them and lets them rest on its nose. A tap makes a new friend for the album.
   And now and then something shines under the earth, and the dog digs it out.
   window.Wild(G) -> { enter, leave, yield, update, tap, album, at, mound, state, send, bury } */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, R = function (a, b) { return a + Math.random() * (b - a); }, ease = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, lin = function (c) { return new T.Color(c).convertSRGBToLinear(); };
  /* n: name. c: colours of the wings from the body to the edge. day, night, xmas, beach: how often it comes there */
  const KINDS = {
    blue: { n: ['Mariposa azul', 'Blue butterfly'], c: ['#b4f4ff', '#2f8bff', '#0e2360'], day: 1 },
    monarch: { n: ['Mariposa monarca', 'Monarch butterfly'], c: ['#ffcf6b', '#ff7d14', '#2b1309'], vein: 1, day: 1 },
    lemon: { n: ['Mariposa limón', 'Lemon butterfly'], c: ['#fffcc0', '#ffd42e', '#e27c00'], day: 1 },
    rose: { n: ['Mariposa rosa', 'Pink butterfly'], c: ['#ffe6f4', '#ff6cb8', '#8d2472'], day: 1 },
    rainbow: { n: ['Mariposa arcoíris', 'Rainbow butterfly'], day: 0.4 },
    dragonfly: { n: ['Libélula', 'Dragonfly'], day: 0.9 },
    robin: { n: ['Pajarito de Navidad', 'Christmas robin'], xmas: 2.4, ground: 1 },
    crab: { n: ['Cangrejito', 'Little crab'], beach: 2.4, ground: 1 },
    moon: { n: ['Mariposa de luna', 'Moon moth'], c: ['#fbffe9', '#9ff2d3', '#4a86b8'], eyes: 1, night: 1 },
    firefly: { n: ['Luciérnaga', 'Firefly'], night: 1.4 },
  }, ORDER = Object.keys(KINDS);
  /* what the earth hides: picture, text, coins, how often */
  const PRIZE = [['coin', ['¡Monedas!', 'Coins!'], 8, 5], ['bone', ['¡Un hueso!', 'A bone!'], 6, 3], ['star', ['¡Una estrella!', 'A star!'], 10, 2.4], ['duck', ['¡Un patito!', 'A little duck!'], 7, 2], ['boot', ['¡Una bota vieja!', 'An old boot!'], 3, 2], ['crown', ['¡Una corona!', 'A crown!'], 20, 0.8]];

  /* ---------- models ---------- */
  const SPH = new T.SphereGeometry(1, 18, 12), WING = new T.PlaneGeometry(1, 1, 6, 1), FLAT = new T.PlaneGeometry(1, 1), uL = { value: new T.Color(1, 1, 1) }; WING.translate(0.5, 0, 0).rotateX(Math.PI / 2); (function () { const p = WING.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * Math.PI) * 0.05); })(); FLAT.rotateX(-Math.PI / 2); SPH.kept = WING.kept = FLAT.kept = true;
  function paint(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  function wingTex(K) {
    return paint(256, function (x) {
      const edge = K.c ? K.c[2] : '#6f35c0', fore = function () { x.beginPath(); x.moveTo(2, 138); x.bezierCurveTo(24, 84, 96, 14, 196, 8); x.bezierCurveTo(246, 4, 256, 44, 236, 86); x.bezierCurveTo(212, 134, 110, 152, 2, 144); x.closePath(); }, hind = function () { x.beginPath(); x.moveTo(2, 138); x.bezierCurveTo(60, 128, 158, 128, 186, 166); x.bezierCurveTo(206, 198, 168, 248, 122, 250); x.bezierCurveTo(72, 250, 22, 200, 2, 144); x.closePath(); };
      const DOT = [[[178, 180, 5], [178, 202, 6], [163, 222, 6], [142, 235, 6], [119, 238, 5]], [[214, 22, 7], [234, 34, 7], [238, 56, 7], [228, 80, 6], [208, 101, 6], [182, 116, 5]]];
      [hind, fore].forEach(function (path, f) {
        x.save(); path(); x.clip(); const g = x.createRadialGradient(12, 140, 8, 30, 134, f ? 215 : 168); if (K.c) { g.addColorStop(0, K.c[0]); g.addColorStop(0.6, K.c[1]); g.addColorStop(1, K.c[1]); } else ['#ffffff', '#ff6f9f', '#ffa23c', '#ffe14a', '#5fe07a', '#46c8ff', '#a070ff'].forEach(function (q, i) { g.addColorStop(i / 6, q); }); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
        x.strokeStyle = edge; x.globalAlpha = K.vein ? 0.92 : 0.26; x.lineWidth = K.vein ? 5 : 3; for (let i = 0; i < 6; i++) { const a = f ? -1.12 + i * 0.2 : 0.1 + i * 0.24, b = a + (f ? 0.08 : -0.1); x.beginPath(); x.moveTo(4, 140); x.quadraticCurveTo(4 + Math.cos(a) * 120, 140 + Math.sin(a) * 120, 4 + Math.cos(b) * 270, 140 + Math.sin(b) * 270); x.stroke(); }
        x.globalAlpha = 1; path(); x.lineWidth = K.vein ? 40 : 32; x.stroke(); x.fillStyle = '#fff'; DOT[f].forEach(function (d) { x.beginPath(); x.arc(d[0], d[1], d[2], 0, TAU); x.fill(); });
        if (K.eyes) { const o = f ? [160, 66] : [112, 192]; [['#fff4c2', 24], ['#ff8fc0', 18], ['#3a2a78', 12], ['#fff', 4]].forEach(function (q, i) { x.fillStyle = q[0]; x.beginPath(); x.arc(o[0] - (i > 2 ? 4 : 0), o[1] - (i > 2 ? 4 : 0), q[1], 0, TAU); x.fill(); }); }
        x.restore();
      });
    });
  }
  const glassTex = function () { return paint(128, function (x) { x.beginPath(); x.moveTo(2, 64); x.bezierCurveTo(30, 20, 100, 6, 122, 40); x.bezierCurveTo(132, 74, 96, 104, 60, 96); x.bezierCurveTo(30, 90, 10, 78, 2, 64); x.closePath(); x.save(); x.clip(); x.fillStyle = '#d5f6ff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#6fb4d8'; x.lineWidth = 2.5; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(0, 64); x.lineTo(130, 4 + i * 20); x.stroke(); x.beginPath(); x.arc(0, 64, 24 + i * 17, -1, 1); x.stroke(); } x.fillStyle = '#27406e'; x.fillRect(100, 14, 14, 12); x.restore(); x.lineWidth = 5; x.strokeStyle = '#4f93c0'; x.stroke(); }); };
  /* paper thin, lit from both sides, and the same small shader for all of them */
  function wingMat(tex) {
    return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uMap: { value: tex }, uL: uL }, vertexShader: 'varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D uMap; uniform vec3 uL; varying vec2 vU; varying vec3 vN;\nvoid main(){ vec4 c=texture2D(uMap,vU); if(c.a<.5) discard; vec3 k=c.rgb*c.rgb*(c.rgb*.305306011+.682171111)+c.rgb*.012522878; gl_FragColor=vec4(k*uL*(.74+.42*abs(normalize(vN).z)),1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
  }
  function build(k) {
    const g = new T.Group(), body = new T.Group(), K = KINDS[k], o = { g: g, own: [], tick: null }, m = function (c, r) { return new T.MeshStandardMaterial({ color: lin(c), roughness: r === undefined ? 0.6 : r }); }; g.add(body);
    const ell = function (p, mt, sx, sy, sz, x, y, z) { const e = new T.Mesh(SPH, mt); e.scale.set(sx, sy, sz); e.position.set(x || 0, y || 0, z || 0); p.add(e); return e; }, stick = function (p, mt, a, b, r) { const e = new T.Mesh(new T.CylinderGeometry(r, r, 1, 7), mt), d = V().subVectors(b, a), l = d.length(); e.scale.y = l; e.position.copy(a).addScaledVector(d, 0.5); e.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); p.add(e); return e; };
    const wing = function (mt, s, sx, sz, z, turn) { const h = new T.Group(), w = new T.Mesh(WING, mt); w.scale.set(s * sx, 1, sz); w.rotation.y = -s * (turn || 0); h.add(w); h.position.set(s * 0.02, 0.01, z || 0); body.add(h); h.userData.live = true; return h; };
    const skin = function (t) { o.own.push(t); const q = wingMat(t); o.own.push(q); return q; };
    if (K.c || k === 'rainbow') {
      const w = skin(wingTex(K)), b = new T.Group(), dk = m(k === 'moon' ? 0xf4f0ff : 0x2c1f2c, 0.7), a = wing(w, 1, 1, 1), c = wing(w, -1, 1, 1), hz = k === 'moon' ? 17 : 25; ell(b, dk, 0.045, 0.05, 0.17, 0, 0, 0.02); ell(b, dk, 0.034, 0.034, 0.2, 0, -0.01, -0.17); ell(b, dk, 0.052, 0.052, 0.052, 0, 0.012, 0.2); [-1, 1].forEach(function (s) { const p = V(s * 0.13, 0.12, 0.42); stick(b, dk, V(s * 0.02, 0.04, 0.23), p, 0.008); ell(b, dk, 0.018, 0.018, 0.018, p.x, p.y, p.z); }); body.add(window.Fast.weld(b)); g.scale.setScalar(k === 'moon' ? 0.3 : 0.27);
      o.tick = function (t, dt, c1) { const r = c1.calm, f = Math.sin(t * hz + Math.sin(t * 2.7) * 2.2), q = (1 - r) * (0.3 + f * 0.92) + r * (1.16 + 0.26 * Math.sin(t * 2.6)); a.rotation.z = q; c.rotation.z = -q; body.position.y = (1 - r) * -f * 0.14; };
    } else if (k === 'dragonfly') {
      const w = skin(glassTex()), b = new T.Group(), t1 = m(0x16b8b0, 0.25), t2 = m(0x2f7fe0, 0.25), W = [wing(w, 1, 0.92, 0.42, 0.1, 0.16), wing(w, -1, 0.92, 0.42, 0.1, 0.16), wing(w, 1, 0.84, 0.46, -0.06, -0.2), wing(w, -1, 0.84, 0.46, -0.06, -0.2)]; ell(b, t1, 0.075, 0.08, 0.13, 0, 0, 0.04); for (let i = 0; i < 7; i++) ell(b, i & 1 ? t1 : t2, 0.046 - i * 0.004, 0.046 - i * 0.004, 0.085, 0, -0.004 * i, -0.13 - i * 0.115); [-1, 1].forEach(function (s) { ell(b, m(0xff5c8d, 0.15), 0.062, 0.07, 0.062, s * 0.052, 0.025, 0.2); ell(b, m(0xffffff, 0.2), 0.016, 0.016, 0.012, s * 0.066, 0.06, 0.25); }); ell(b, t2, 0.05, 0.05, 0.05, 0, -0.012, 0.2); body.add(window.Fast.weld(b)); g.scale.setScalar(0.26);
      o.tick = function (t, dt, c1) { const r = c1.calm; W.forEach(function (h, i) { const s = i & 1 ? -1 : 1; h.rotation.z = s * ((1 - r) * (0.12 + Math.sin(t * 58 + (i > 1 ? 1.6 : 0)) * 0.34) + r * (0.05 + Math.sin(t * 2 + i) * 0.05)); }); body.rotation.x = (1 - r) * 0.12; };
    } else if (k === 'firefly') {
      const w = skin(glassTex()), b = new T.Group(), dk = m(0x4a3040, 0.5), a = wing(w, 1, 0.42, 0.3, -0.02, -0.5), c = wing(w, -1, 0.42, 0.3, -0.02, -0.5), gm = new T.MeshBasicMaterial({ color: 0xf2ff7a }), glow = new T.Mesh(SPH, gm), halo = new T.Sprite(new T.SpriteMaterial({ map: TEXT.spark, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xd8ff5a })); ell(b, dk, 0.075, 0.075, 0.12, 0, 0, 0.05); ell(b, m(0xff7a4a, 0.5), 0.078, 0.07, 0.05, 0, 0.012, 0.14); ell(b, dk, 0.056, 0.056, 0.05, 0, 0.004, 0.2); [-1, 1].forEach(function (s) { ell(b, m(0xffffff, 0.3), 0.03, 0.034, 0.02, s * 0.03, 0.026, 0.235); ell(b, m(0x111018, 0.2), 0.016, 0.02, 0.012, s * 0.031, 0.026, 0.251); const p = V(s * 0.07, 0.13, 0.27); stick(b, dk, V(s * 0.02, 0.05, 0.22), p, 0.006); ell(b, dk, 0.013, 0.013, 0.013, p.x, p.y, p.z); }); body.add(window.Fast.weld(b));
      glow.scale.set(0.085, 0.085, 0.13); glow.position.set(0, -0.01, -0.1); body.add(glow); o.halo = halo; o.glow = glow; g.scale.setScalar(0.42);
      o.tick = function (t, dt, c1) { const p = 0.62 + 0.38 * Math.sin(t * 2.3 + Math.sin(t * 0.9)), f = Math.sin(t * 44) * 0.4 * (1 - c1.calm); a.rotation.z = 0.5 + f; c.rotation.z = -0.5 - f; gm.color.setRGB(0.7 + 0.5 * p, 0.95 + 0.5 * p, 0.12 + 0.3 * p); halo.scale.setScalar(0.2 + 0.22 * p); halo.material.opacity = (0.35 + 0.55 * p) * (c1.size || 1); };
    } else if (k === 'robin') {
      const br = m(0x9a6440, 0.8), rd = m(0xff6a2e, 0.8), wh = m(0xfff6ea, 0.85), or = m(0xffa52e, 0.4), bk = m(0x17121c, 0.12), hr = m(0xe8283c, 0.7), b = new T.Group(), W = []; ell(b, br, 0.108, 0.104, 0.125, 0, 0.14, 0); ell(b, rd, 0.088, 0.085, 0.085, 0, 0.142, 0.05); ell(b, wh, 0.08, 0.066, 0.09, 0, 0.09, 0.008); ell(b, br, 0.084, 0.08, 0.08, 0, 0.246, 0.045); ell(b, rd, 0.066, 0.058, 0.05, 0, 0.232, 0.082);
      [-1, 1].forEach(function (s) { ell(b, bk, 0.0165, 0.0185, 0.0125, s * 0.045, 0.258, 0.113); ell(b, m(0xffffff, 0.3), 0.0055, 0.0055, 0.004, s * 0.041, 0.265, 0.1235); stick(b, or, V(s * 0.036, 0.075, 0.012), V(s * 0.038, 0.006, 0.02), 0.0065); [-0.6, 0, 0.6].forEach(function (q) { stick(b, or, V(s * 0.038, 0.007, 0.02), V(s * 0.038 + Math.sin(q) * 0.03, 0.005, 0.02 + Math.cos(q) * 0.036), 0.0048); }); const h = new T.Group(); ell(h, br, 0.02, 0.056, 0.094, 0, -0.03, -0.02).rotation.x = -0.35; h.position.set(s * 0.1, 0.175, 0.02); h.userData.live = true; W.push(h); });
      const beak = new T.Mesh(new T.ConeGeometry(0.0155, 0.05, 10), or); beak.rotation.x = Math.PI / 2 + 0.1; beak.position.set(0, 0.24, 0.148); b.add(beak); const tl = ell(b, br, 0.034, 0.012, 0.085, 0, 0.165, -0.155); tl.rotation.x = 0.38; const hat = new T.Mesh(new T.ConeGeometry(0.062, 0.12, 18), hr); hat.position.set(0, 0.362, 0.026); hat.rotation.x = -0.22; b.add(hat); const rim = new T.Mesh(new T.TorusGeometry(0.058, 0.017, 10, 24), wh); rim.position.set(0, 0.309, 0.038); rim.rotation.x = Math.PI / 2 - 0.22; b.add(rim); ell(b, wh, 0.022, 0.022, 0.022, 0, 0.423, 0.012); window.Fast.weld(b); W.forEach(function (h) { b.add(h); }); body.add(b); body.traverse(function (q) { if (q.isMesh) q.castShadow = true; }); g.scale.setScalar(0.92);
      o.tick = function (t, dt, c1) { const f = c1.air || 0; W[0].rotation.z = -f * (0.9 + Math.sin(t * 38) * 0.95) - 0.12; W[1].rotation.z = f * (0.9 + Math.sin(t * 38) * 0.95) + 0.12; b.rotation.x += ((f ? 0.25 : c1.peck ? 0.95 : 0.02 * Math.sin(t * 2)) - b.rotation.x) * Math.min(1, dt * 22); b.rotation.z = f ? 0 : 0.05 * Math.sin(t * 1.3); };
    } else {
      const sh = m(0xff5b3a, 0.35), lt = m(0xffa37e, 0.5), wh = m(0xffffff, 0.2), bk = m(0x1b1220, 0.1), b = new T.Group(), A = [], C = [], gr = [new T.Group(), new T.Group()]; ell(b, sh, 0.165, 0.092, 0.118, 0, 0.112, 0); ell(b, lt, 0.135, 0.06, 0.1, 0, 0.082, 0.026); [[-0.07, 0.19, -0.02], [0.03, 0.202, -0.03], [0.09, 0.178, 0.01]].forEach(function (p, i) { ell(b, lt, 0.024 - i * 0.003, 0.008, 0.02, p[0], p[1], p[2]); });
      [-1, 1].forEach(function (s) { stick(b, sh, V(s * 0.05, 0.17, 0.05), V(s * 0.058, 0.255, 0.066), 0.0115); ell(b, wh, 0.034, 0.036, 0.032, s * 0.059, 0.272, 0.068); ell(b, bk, 0.0185, 0.022, 0.011, s * 0.055, 0.274, 0.0935); ell(b, wh, 0.007, 0.007, 0.004, s * 0.05, 0.282, 0.103); ell(b, m(0xff8fa0, 0.7), 0.02, 0.013, 0.008, s * 0.075, 0.122, 0.106); const h = new T.Group(); stick(h, sh, V(0, 0, 0), V(s * 0.07, 0.045, 0.05), 0.017); ell(h, sh, 0.05, 0.062, 0.036, s * 0.088, 0.088, 0.062); const u = ell(h, sh, 0.018, 0.052, 0.024, s * 0.062, 0.145, 0.066); u.rotation.z = s * 0.3; const d = ell(h, sh, 0.024, 0.062, 0.028, s * 0.11, 0.15, 0.066); d.rotation.z = -s * 0.24; h.position.set(s * 0.13, 0.115, 0.06); h.userData.live = true; C.push(window.Fast.weld(h)); for (let i = 0; i < 3; i++) { const p = V(s * 0.12, 0.09, 0.05 - i * 0.055), q = V(s * 0.215, 0.105, 0.075 - i * 0.075), e = V(s * 0.245, 0.006, 0.085 - i * 0.085), G1 = gr[(i + (s > 0 ? 1 : 0)) & 1]; stick(G1, sh, p, q, 0.0125); stick(G1, sh, q, e, 0.0095); ell(G1, sh, 0.0125, 0.0125, 0.0125, q.x, q.y, q.z); } });
      const mo = new T.Mesh(new T.TorusGeometry(0.026, 0.0052, 6, 16, Math.PI), bk); mo.rotation.z = Math.PI; mo.position.set(0, 0.125, 0.1185); b.add(mo); window.Fast.weld(b); body.add(b); C.forEach(function (h) { body.add(h); }); gr.forEach(function (h) { h.userData.live = true; body.add(window.Fast.weld(h)); }); body.traverse(function (q) { if (q.isMesh) q.castShadow = true; }); void A; g.scale.setScalar(0.95);
      o.tick = function (t, dt, c1) { const w = c1.run ? 1 : 0, s = t * 24; gr[0].position.y = w * Math.max(0, Math.sin(s)) * 0.03; gr[1].position.y = w * Math.max(0, -Math.sin(s)) * 0.03; gr[0].rotation.z = w * Math.cos(s) * 0.07; gr[1].rotation.z = -w * Math.cos(s) * 0.07; body.position.y = w * Math.abs(Math.sin(s)) * 0.01; const u = c1.snap ? 0.55 + 0.35 * Math.sin(t * 15) : 0.08 * Math.sin(t * 2.4); C[0].rotation.z = -u; C[1].rotation.z = u; C[0].rotation.x = C[1].rotation.x = c1.snap ? -0.5 : 0; };
    }
    return o;
  }
  const TEXT = {}; /* the textures of the game that the models use */ let blobT = null; const blob = function () { if (!blobT) blobT = paint(64, function (x) { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(20,12,40,.55)'); g.addColorStop(1, 'rgba(20,12,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); const s = new T.Mesh(FLAT, new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); s.renderOrder = 1; return s; };

  window.Wild = function (G) {
    TEXT.spark = G.TEX.spark; const X = {}, L = G.L, sfx = G.sfx, fx = G.fx, TEX = G.TEX, cam = G.camera, rig = G.rig, h = G.h; let room = '', c = null, wait = 4, job = 0, act = 7, look = 3, gaze = true, last = '', mine = false; const pos = V(), v1 = V(), v2 = V(), v3 = V(), q0 = new T.Quaternion();
    const say = function (a) { return L(a[0], a[1]); }, book = function () { const S = G.state(); return S.wild || (S.wild = {}); }, low = function () { return G.state().place === 'beach' ? 0.03 : 0.1; };
    /* half of what the picture shows, in the room, at the distance of the dog */
    const span = function () { return Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(v2.set(rig.x, 0.7, rig.z)) * cam.aspect; }, wide = function () { return Math.min(2.0, span() * (G.tall() ? 0.72 : 0.62)); };
    X.at = function () { return c ? pos.copy(c.p) : null; };
    X.gaze = function () { return c && (gaze || c.st === 'joy' || mine) ? pos.copy(c.p) : null; };
    X.near = function () { return !!c || !!tre && /dig|out/.test(tre.st); };
    X.state = function () { return { kind: c && c.k, st: c && c.st, wait: wait, mound: tre && tre.st, job: job }; };

    /* ---------- who comes today ---------- */
    function choose() {
      const S = G.state(), B = book(), n = G.night() > 0.5, sea = S.place === 'beach', W = ORDER.map(function (k) { const K = KINDS[k]; let w = n ? K.night || 0 : K.day || 0; if (!n && !sea && G.XMAS && K.xmas) w = K.xmas; if (!n && sea) w = K.beach || w * 0.5; if (w && !B[k]) w *= 2.5; return k === last ? w * 0.1 : w; }); let r = Math.random() * W.reduce(function (a, b) { return a + b; }, 0);
      for (let i = 0; i < W.length; i++) if ((r -= W[i]) < 0) return ORDER[i]; return n ? 'firefly' : 'blue';
    }
    function come(k) {
      gone(); const K = KINDS[k], o = build(k), s = Math.random() < 0.5 ? -1 : 1, a = span(); last = k; c = Object.assign(o, { k: k, K: K, p: V(rig.x + s * (a + 0.4), K.ground ? 1.5 : R(0.9, 1.4), rig.z + R(0, 0.6)), v: V(), to: V(), yaw: -s * 1.4, st: 'roam', t: R(0, 9), u: 0, age: 0, calm: 0, air: 1, size: 1, paid: false, next: 0 });
      if (o.halo) G.scene.add(o.halo); c.tip = new T.Group(); c.tip.add(c.g); c.sh = blob(); G.scene.add(c.tip); G.scene.add(c.sh); act = R(4, 7); if (k === 'crab') { spot(c.to, 0.9); c.p.set(c.to.x, 0, c.to.z); c.size = 0.01; c.air = 0; state('rise'); sand(c.p, 14); } else if (K.ground) { spot(c.to, 0.9); c.from = c.p.clone(); state('hopfly'); } else aim();
      if (Object.keys(book()).length < 2) { const voice = G.first('critter'); G.after(2.4, function () { if (!c || !room) return; G.hint('h_bug'); if (voice) G.say('critter'); }); }
    }
    function gone() { if (!c) return; G.scene.remove(window.Fast.free(c.tip)); G.scene.remove(c.sh); c.sh.material.dispose(); if (c.halo) { G.scene.remove(c.halo); c.halo.material.dispose(); } c.own.forEach(function (q) { q.dispose(); }); const d = G.dog(); if (d && d.watch === X.at) d.watch = null; c = null; }
    const state = function (s) { c.st = s; c.u = 0; }, sand = function (p, n) { fx.crumbs({ x: p.x, y: 0.05, z: p.z }, n, { colors: soil(), v: 0.9, up: 1.7, s: 0.02 }); };
    /* the colours of the ground, darker at night like everything around it */
    const soil = function () { const k = 1 - 0.6 * Math.round(G.night() * 4) / 4; return (G.state().place === 'beach' ? [0xecd09a, 0xd9b67a, 0xf8e6c0] : [0x6b4426, 0x55341b, 0x8a5c36]).map(function (q) { return new T.Color(q).multiplyScalar(k).getHex(); }); };
    /* a free place on the ground, in the picture and not on top of anybody */
    /* a place is good when the player can see it and touch it: nobody in front and no button on top */
    const hid = function (x, z) {
      const s = G.toys.screen(v3.set(x, 0.15, z)), m = Math.min(innerWidth, innerHeight) * 0.07, t = G.toys.at(); if (s.x < m || s.x > innerWidth - m || [-26, 26].some(function (e) { return document.elementFromPoint(s.x + e, s.y) !== G.canvas; })) return true;
      if (t) { const b = G.toys.screen(v3.copy(t)); if (Math.hypot(b.x - s.x, b.y - s.y) < 84) return true; }
      return [G.dog().root.position].concat(G.comp.on() ? [G.comp.pos()] : []).some(function (q) { const o = G.toys.screen(v3.set(q.x, 0.4, q.z)); return o.d < s.d - 0.1 && Math.abs(o.x - s.x) < 0.45 * o.px; });
    };
    function spot(out, far, front, must) {
      const w = G.worlds.now(), B = w ? w.def.bounds : [-3, 3, -3, 1.5], p = G.dog().root.position, a = wide(), t = G.toys.at(); if (w) w.extra = G.things(); let ok = null;
      for (let i = 0; i < 20; i++) { const x = clamp(rig.x + R(-a, a), B[0] + 0.3, B[1] - 0.3), top = G.tall() ? 1.35 : 0.95, z = clamp(front ? R(p.z - 0.05, top) : R(-0.7, top), B[2] + 0.3, B[3] - 0.4), e = w ? G.worlds.route(p.x, p.z, x, z, 0.42).pop() : [x, z], q = Math.hypot(e[0] - p.x, e[1] - p.z); if (!ok || q > ok[2]) ok = [e[0], e[1], q]; if (q < far || t && Math.hypot(t.x - e[0], t.z - e[1]) < 0.7 || tre && Math.hypot(tre.x - e[0], tre.z - e[1]) < 0.7 || hid(e[0], e[1])) continue; return out.set(e[0], 0, e[1]); }
      return must ? null : out.set(ok[0], 0, ok[1]);
    }
    function aim() { const a = wide(), d = G.dog(); c.to.set(rig.x + R(-a, a), R(0.62, 1.05 + 0.45 * d.growth), clamp(d.root.position.z + R(-0.15, 0.85), -1.5, 1.15)); c.next = R(1.2, 3); }

    /* ---------- with the dog ---------- */
    const free = function () { const d = G.dog(), t = G.toys.state().st; return !d.busy() && d.action === 'idle' && d.hold === 'idle' && !d.ill && !mine && (t === 'rest' || t === 'off'); };
    const nose = function (out) { const d = G.dog(); d.nose.localToWorld(out.set(0, 0.96, 0.25)); return out; };
    /* it comes down on the nose. The dog holds its breath, goes cross-eyed, and sneezes */
    function visit() { const d = G.dog(); job++; mine = true; state('tonose'); d.move = null; d.play('idle', 7); d.face(clamp((c.p.x - d.root.position.x) * 0.3, -0.35, 0.35)); }
    function landed() {
      const d = G.dog(), me = ++job; state('nose'); sfx.sparkle(); d.play('hush', 2.7, function () { if (me !== job) return; sfx.sneeze(); d.play('sneeze', 1.0, function () { if (me === job) mine = false; d.face(0.45); d.play('tilt', 0.9); }); G.after(0.52, function () { if (me !== job) return; const m = d.point('mouth', v1); for (let i = 0; i < 6; i++) fx.spray(m, R(-0.5, 0.5), R(0, 0.5), 1, 1.8, 0.01); if (c && c.st === 'nose') flee(); }); });
    }
    /* it rests on the grass, the dog comes on tiptoe and jumps. It never catches anybody */
    function stalk() {
      const d = G.dog(), g = d.growth, me = ++job; mine = true; if (!c.K.ground) { spot(c.to, 0.9, true); c.to.y = low() + 0.03; state('land'); } else { c.run = 0; c.peck = false; state('sit'); }
      G.after(c.K.ground ? 0.2 : 1.1, function () {
        if (me !== job || !c) return; const p = d.root.position, x = c.K.ground ? c.p.x : c.to.x, z = c.K.ground ? c.p.z : c.to.z, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, r = Math.min(l, 0.84 * g); d.play('idle', 0);
        G.go(x - dx / l * r, z - dz / l * r, 0.95, function () {
          if (me !== job || !c) return; d.faceTo(x, z); d.play('pounce', 1.2, function () { if (me !== job) return; mine = false; sfx.yip(G.pitch()); d.face(0.45); d.play(Math.random() < 0.5 ? 'happy' : 'tilt', 0.84); }); G.after(0.56, function () { if (me === job && c) flee(); }); G.after(1.05, function () { if (me === job) G.land(); });
        });
      });
    }
    function flee() {
      const d = G.dog(), s = c.p.x < d.root.position.x ? -1 : 1; if (c.k === 'crab') { state('dash'); c.side = s; sfx.zip(); return; } if (c.K.ground) { spot(c.to, 1.1); c.from = c.p.clone(); state('hopfly'); sfx.swish(); return; }
      state('flee'); c.v.set(s * R(0.4, 0.9), 2.4, R(0.1, 0.5)); G.burst3(TEX.star, c.p, 5, { size: 0.16, spread: 0.3 }); sfx.swish();
    }
    /* whatever the player asks for comes first */
    X.yield = function () { if (!mine) return; mine = false; job++; if (c && /tonose|nose|land|sit/.test(c.st)) { if (c.K.ground) state('roam'); else flee(); } if (tre && tre.st === 'sniff') tre.st = 'here'; };

    /* ---------- a tap ---------- */
    X.tap = function (x, y) {
      if (tre && tre.st !== 'dig') { const s = G.toys.screen(v3.set(tre.x, 0.1, tre.z)); if (Math.hypot(s.x - x, s.y - y) < Math.max(50, s.px * 0.36) && !(c && near(x, y) < 1)) { dig(); return true; } }
      if (!c || near(x, y) > 1) return false; hello(); return true;
    };
    const near = function (x, y) { const s = G.toys.screen(v3.copy(c.p).setY(c.p.y + (c.K.ground ? 0.14 : 0))); return Math.hypot(s.x - x, s.y - y) / Math.max(48, s.px * 0.26); };
    function hello() {
      if (c.st === 'joy' || c.st === 'leave') return; const B = book(), k = c.k, first = !B[k], d = G.dog(), n = ORDER.filter(function (q) { return B[q]; }).length + (first ? 1 : 0); B[k] = (B[k] || 0) + 1; G.guide.rest(); sfx.sparkle(); if (first) sfx.magic(); else sfx.note(R(0, 5) | 0); G.burst3(TEX.star, c.p, first ? 16 : 8, { size: 0.26, spread: 0.5 });
      G.banner('{i:butterfly} ' + say(c.K.n) + (first ? ' ' + n + '/' + ORDER.length : ''), first ? 2400 : 1500, 'high'); if (!c.paid) { c.paid = true; G.earn(first ? 10 : 2); G.did('bug'); } G.add('fun', 3); G.save(); c.peck = false; c.home = c.p.clone(); state('joy'); if (c.K.ground && G.canPlay() && !mine && !d.busy()) { d.faceTo(c.p.x, c.p.z); d.play('bow', 1.4, function () { d.face(0.45); }); sfx.yip(G.pitch()); }
    }
    /* after the greeting a flyer goes to rest on the nose, if the dog has a moment */
    const after = function () { const d = G.dog(); if (!c.K.ground && G.canPlay() && !mine && d.hold === 'idle' && !d.ill && !G.toys.busy() && G.ready()) visit(); else { state('roam'); if (!c.K.ground) aim(); } };

    /* ---------- buried treasure ---------- */
    let tre = null, treT = 9, hintT = 6;
    function mound() {
      const sea = G.state().place === 'beach', g = new T.Group(), C = soil(), q = new T.SphereGeometry(0.34, 26, 9, 0, TAU, 0, Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), k = 1 + 0.1 * Math.sin(x * 31 + 1) * Math.sin(z * 27); p.setXYZ(i, x * k, y * 0.46 + 0.012 * Math.sin(x * 40) * Math.cos(z * 37), z * k); } q.computeVertexNormals();
      const mat = function (a) { return new T.MeshStandardMaterial({ color: lin(a), roughness: 1 }); }, top = new T.Group(); top.add(new T.Mesh(q, mat(C[0]))); for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.13 + 0.21 * ((i * 0.618) % 1), e = new T.Mesh(SPH, mat(C[i % 3])); e.scale.set(0.034 + 0.02 * ((i * 0.37) % 1), 0.024, 0.032); e.position.set(Math.cos(a) * r, 0.156 * Math.sqrt(Math.max(0.02, 1 - r * r / 0.118)) + 0.004, Math.sin(a) * r); e.rotation.y = a; top.add(e); }
      window.Fast.weld(top); top.traverse(function (o) { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.add(top); const hole = new T.Mesh(FLAT, new T.MeshBasicMaterial({ map: blob().material.map, transparent: true, depthWrite: false, color: sea ? 0x6b4a28 : 0x1c0f06 })); hole.position.y = 0.02; hole.scale.setScalar(0.01); hole.renderOrder = 2; g.add(hole); g.userData = { top: top, hole: hole }; return g;
    }
    X.bury = function () { drop(); if (!spot(v3, 0.4 + 0.5 * G.dog().growth, false, true)) { treT = 4; return; } const g = mound(); g.position.set(v3.x, 0, v3.z); g.scale.setScalar(0.01); G.scene.add(g); tre = { g: g, x: v3.x, z: v3.z, st: 'here', t: 0, dig: 0, shine: 0 }; hintT = R(5, 9); sand(v3, 12); sfx.pop(); if (window.Flora) window.Flora.press(3, tre.x, tre.z, 0.44, 1); if ((G.cur().n.digs || 0) < 2) { const voice = G.first('dig'); G.after(1.2, function () { if (!tre || !room) return; G.hint('h_dig'); if (voice) G.say('dig'); }); } };
    function drop() { if (!tre) return; G.scene.remove(window.Fast.free(tre.g)); if (tre.prize) { G.scene.remove(window.Fast.free(tre.prize)); G.dog().carry = 0; } if (window.Flora) window.Flora.press(3, 0, 0, 0.4, 0); tre = null; }
    X.mound = function () { return tre && tre.st === 'here' && tre.t > 0.6 ? v3.set(tre.x, 0.12, tre.z) : null; };
    /* it runs there, digs with both paws and pulls it out */
    function dig() {
      if (tre.st === 'out' || tre.st === 'dig' || !G.canPlay() || G.health.block() || !G.ready()) return; const d = G.dog(), m = tre, g = d.growth, s = d.root.position.x <= m.x ? -1 : 1, me = ++job; G.busy(true); G.guide.rest(); G.unhint(); m.st = 'dig'; m.dig = 0; m.side = s; m.late = 0; sfx.yip(G.pitch());
      G.go(m.x + s * 0.5 * g, m.z - 0.05, 3.7, function () { if (me !== job || tre !== m) return; d.faceTo(m.x, m.z); d.play('sniff', 0.7, function () { if (me !== job || tre !== m) return; m.dig = 0.001; d.play('dig', 2.3, function () { if (me === job && tre === m) found(m, me); }); }); });
    }
    function found(m, me) {
      const d = G.dog(), W = PRIZE.concat(G.XMAS ? [['gift', ['¡Un regalo perdido!', 'A lost present!'], 15, 2.4]] : []); let r = Math.random() * W.reduce(function (a, q) { return a + q[3]; }, 0), P = W[0]; for (const q of W) if ((r -= q[3]) < 0) { P = q; break; }
      const o = window.Fast.weld(window.Icons(P[0])), s = m.side; o.traverse(function (q) { if (q.isMesh) q.castShadow = true; }); m.prize = o; m.boot = P[0] === 'boot'; m.out = m.fall = 0; m.st = 'out'; o.position.set(m.x, 0.05, m.z); o.scale.setScalar(0.01); G.scene.add(o); sand(m, 16); sfx.star(); sfx.pop(); d.face(-s * 0.42); G.banner(say(P[1]), 1700, 'high');
      G.after(0.6, function () { if (me === job) G.earn(P[2], d); }); G.did('dig'); G.add('fun', 9); G.add('clean', -2); G.celebrate(6); G.comp.cheer(true); G.cur().n.digs = (G.cur().n.digs || 0) + 1;
      const end = function () { if (me !== job) return; G.busy(false); d.carry = 0; d.face(0.45); };
      if (m.boot) d.play('tilt', 1.1, function () { if (me !== job) return; m.fall = 0.01; d.carry = 0; sfx.boing(); d.play('refuse', 1.1, end); }); else { sfx.happy(G.pitch()); d.play('happy', 1.68, end); }
    }

    /* ---------- coming and going ---------- */
    X.enter = function (r) { X.leave(); room = r === 'park' ? r : ''; wait = R(2.5, 5); treT = R(9, 14); };
    X.leave = function () { job++; mine = false; room = ''; gone(); drop(); };
    X.send = function (k) { come(k); }; X.visit = function () { if (c && !c.K.ground) visit(); }; X.stalk = function () { if (c) stalk(); };

    /* ---------- every frame ---------- */
    X.update = function (dt, o) {
      const d = G.dog(); if (!room || !d) return; const n = G.night(); uL.value.setRGB(1.12 - 0.3 * n, 1.1 - 0.22 * n, 1.04 + 0.1 * n);
      /* they come while the game goes on, also in the middle of a throw */ if (!c) { if (o.open && (wait -= dt) < 0) come(choose()); } else fly(dt, d, o); if (!tre) { if (o.open && (treT -= dt) < 0 && !G.playing()) X.bury(); } else earth(dt, d, o);
    };
    function fly(dt, d, o) {
      c.t += dt; c.u += dt; c.age += dt; const g = d.growth, st = c.st; let sp = 1.15, still = false;
      if (c.age > 52 && st === 'roam' && !mine) { state('leave'); const s = c.p.x < rig.x ? -1 : 1; c.to.set(rig.x + s * (span() + 1), 2.6, c.p.z); c.from = c.p.clone(); }
      if (c.K.ground) ground(dt, d, o); else {
        if (st === 'roam') { if ((c.next -= dt) < 0) aim(); if (o.calm && (act -= dt) < 0) { act = R(9, 15); if (free()) { if (Math.random() < 0.55) visit(); else stalk(); } } }
        if (st === 'tonose') { nose(c.to); const q = Math.hypot(c.to.x - c.p.x, c.to.z - c.p.z); c.to.y += Math.min(0.34, q * 0.8); sp = 1.5; if (q < 0.045 && Math.abs(c.p.y - c.to.y) < 0.06 && d.action === 'idle') landed(); else if (c.u > 6.5) { mine = false; job++; state('roam'); aim(); if (d.action === 'idle') d.play('idle', 0); } }
        if (st === 'land') { sp = 1.4; if (c.p.distanceTo(c.to) < 0.06) state('sit'); }
        if ((st === 'sit' || st === 'land') && c.u > 9) { mine = false; job++; flee(); }
        if (st === 'flee') { c.v.multiplyScalar(Math.exp(-dt * 1.7)); c.p.addScaledVector(c.v, dt); if (c.u > 0.75) { state('roam'); aim(); } }
        if (st === 'joy') { const a = c.u * 11, r = 0.24 * Math.sin(Math.min(1, c.u / 1.15) * Math.PI); v1.copy(c.p); c.p.set(c.home.x + Math.sin(a) * r, c.home.y + c.u * 0.16, c.home.z + (1 - Math.cos(a)) * r * 0.5); c.v.subVectors(c.p, v1).divideScalar(Math.max(dt, 0.004)); if (Math.random() < dt * 34) G.spawn(TEX.star, c.p.x, c.p.y, c.p.z, { vy: -0.25, life: 0.8, size: 0.15 }); if (c.u > 1.15) after(); }
        if (st === 'leave') { sp = 1.5; if (c.p.distanceTo(c.to) < 0.4 || c.u > 6) { gone(); wait = R(8, 16); return; } }
        if (st === 'nose') { nose(c.p); c.v.set(0, 0, 0); still = true; } else if (st === 'sit') { c.p.copy(c.to); c.v.set(0, 0, 0); still = true; }
        else if (st !== 'flee' && st !== 'joy') {
          v1.subVectors(c.to, c.p); const l = v1.length(); if (l < 0.12 && st === 'roam') c.next = Math.min(c.next, 0.25); v1.multiplyScalar(Math.min(sp, l * 3.2) / (l || 1)); c.v.lerp(v1, 1 - Math.exp(-dt * (st === 'roam' ? 2.6 : 5))); c.p.addScaledVector(c.v, dt);
          if (c.k === 'rainbow' && Math.random() < dt * 9) G.spawn(TEX.spark, c.p.x, c.p.y, c.p.z, { vy: -0.12, life: 0.9, size: 0.1, color: [0xff8fb8, 0xffd75a, 0x8fe8a0, 0x7fd0ff][Math.random() * 4 | 0] });
          /* around the dog, never through it */
          if (st !== 'tonose') { d.point('body', v2); v2.y = clamp(c.p.y, v2.y - 0.2 * g, v2.y + 0.5 * g); v3.subVectors(c.p, v2); const e = v3.length(), r = 0.56 * g; if (e < r) c.p.addScaledVector(v3.divideScalar(e || 1), r - e); if (G.comp.on()) { const f = G.comp.pos(), x = c.p.x - f.x, z = c.p.z - f.z, q = Math.hypot(x, z) || 1; if (q < 0.5 && c.p.y < 1.75) { c.p.x += x / q * (0.5 - q); c.p.z += z / q * (0.5 - q); } } }
        }
      }
      if (!c) return; c.calm += ((still ? 1 : 0) - c.calm) * Math.min(1, dt * 9); c.tick(c.t, dt, c);
      /* where it looks: along the flight, or at the dog when it sits on the nose */
      let y = c.yaw; if (st === 'nose') y = d.yaw + Math.PI; else if (c.K.ground ? c.face !== undefined : Math.hypot(c.v.x, c.v.z) > 0.12) y = c.K.ground ? c.face : Math.atan2(c.v.x, c.v.z); const dy = Math.atan2(Math.sin(y - c.yaw), Math.cos(y - c.yaw)); c.yaw += dy * Math.min(1, dt * (st === 'nose' ? 5 : 7));
      const f = c.K.ground ? 0 : 1 - c.calm; c.tip.position.set(c.p.x + Math.sin(c.t * 3.1) * 0.035 * f, c.p.y + Math.sin(c.t * 5.3) * 0.03 * f, c.p.z); c.tip.rotation.x = 0.55 * f; /* its back leans to the camera: the wings are never seen from the edge */ c.g.rotation.set(-0.3 * f * clamp(c.v.y, -1, 1) - 0.12 * f, c.yaw, clamp(-dy * 0.8, -0.5, 0.5) * f); const S0 = c.size * (c.K.ground ? 1 : 1 - 0.12 * c.calm); if (!c.s0) c.s0 = c.g.scale.x; c.g.scale.setScalar(c.s0 * S0);
      if (c.halo) { c.glow.getWorldPosition(v1); v2.subVectors(cam.position, v1).setLength(0.16); c.halo.position.copy(v1).add(v2); }
      c.sh.position.set(c.p.x, 0.022, c.p.z); c.sh.scale.setScalar(c.K.ground ? 0.42 : 0.26 + c.p.y * 0.12); c.sh.material.opacity = (c.K.ground ? 0.7 : 0.55) * clamp(1.15 - c.p.y * 0.55, 0, 1) * (st === 'nose' ? 0 : 1) * c.size;
      /* the dog follows it with its eyes, but not all the time */
      if ((look -= dt) < 0) { gaze = !gaze; look = gaze ? R(3, 6) : R(1.2, 2.6); } const busy = G.toys.busy(), keen = /tonose|land|sit|joy|dash/.test(c.st); if (!busy && c.st !== 'nose' && !o.held && (keen || gaze && /^(idle|walk|bow|tilt)$/.test(d.action) && c.p.distanceTo(d.root.position) < 2.8)) d.watch = X.at; else if (d.watch === X.at) d.watch = null;
    }
    /* the robin hops, pecks and flies to another place. The crab goes sideways and hides in the sand */
    function ground(dt, d, o) {
      const st = c.st, p = d.root.position, crab = c.k === 'crab';
      if (st === 'hopfly') { const l = Math.max(0.8, c.from.distanceTo(c.to)), u = Math.min(1, c.u / (0.35 + l * 0.34)), k = ease(u); c.air = u < 0.96 ? 1 : 0; v1.copy(c.p); c.p.lerpVectors(c.from, c.to, k); c.p.y += Math.sin(u * Math.PI) * (0.35 + l * 0.16); c.face = Math.atan2(c.to.x - c.from.x, c.to.z - c.from.z); if (u >= 1) { c.air = 0; c.p.y = 0; c.next = 0.4; state('roam'); } return; }
      if (st === 'rise') { const u = Math.min(1, c.u / 0.7); c.size = ease(u) * (1 + 0.2 * Math.sin(u * Math.PI)); c.p.y = (1 - ease(u)) * -0.12; c.snap = u < 1; c.face = 0.2; if (u >= 1) { c.size = 1; c.p.y = 0; c.snap = false; c.next = 0.5; state('roam'); } return; }
      if (st === 'hide') { const u = Math.min(1, c.u / 0.5); c.size = Math.max(0.01, 1 - ease(u)); c.run = 1; if (u >= 1) { if (c.age > 50) { gone(); wait = R(8, 16); return; } if (c.u > 2.6) { spot(c.to, 0.9); c.p.set(c.to.x, 0, c.to.z); c.run = 0; sand(c.p, 12); sfx.pop(); state('rise'); } } return; }
      if (st === 'dash') { c.run = 1; c.p.x += c.side * dt * 2.1; c.face = 0; if (c.u > 0.42) { c.run = 0; sand(c.p, 14); sfx.cloth(); state('hide'); } return; }
      if (st === 'joy') { if (crab) { c.snap = true; c.face = 0.25 * Math.sin(c.u * 7); c.p.y = Math.abs(Math.sin(c.u * 9)) * 0.06; } else { c.p.y = Math.abs(Math.sin(c.u * 8.4)) * 0.2; c.air = c.p.y > 0.05 ? 1 : 0; c.face = Math.atan2(cam.position.x - c.p.x, cam.position.z - c.p.z); if (c.u - (c.sung || 0) > 0.32) { c.sung = c.u; sfx.note(R(0, 5) | 0); G.spawn(TEX.note, c.p.x + R(-0.15, 0.15), 0.5, c.p.z, { vy: 0.6, life: 1, size: 0.2, wob: 3 }); } } if (c.u > 1.5) { c.p.y = 0; c.air = 0; c.snap = false; c.sung = 0; state('roam'); } return; }
      if (st === 'leave') { if (crab) { sand(c.p, 12); state('hide'); return; } c.air = 1; c.face = Math.atan2(c.to.x - c.p.x, 0.2); v1.subVectors(c.to, c.p).normalize(); c.p.addScaledVector(v1, dt * 2.3); if (c.p.distanceTo(c.to) < 0.4 || c.u > 5) { gone(); wait = R(8, 16); } return; }
      if (st === 'sit') { c.run = 0; c.air = 0; if (crab) { c.snap = Math.hypot(p.x - c.p.x, p.z - c.p.z) < 1.3; c.face = Math.atan2(p.x - c.p.x, p.z - c.p.z); } else c.peck = Math.sin(c.u * 9) > 0.55; if (c.u > 9) { mine = false; job++; flee(); } return; }
      /* roam */
      const far = Math.hypot(p.x - c.p.x, p.z - c.p.z); if (far < 0.62 * d.growth + 0.1 || G.comp.on() && Math.hypot(G.comp.pos().x - c.p.x, G.comp.pos().z - c.p.z) < 0.4) { flee(); return; } if (o.calm && (act -= dt) < 0) { act = R(9, 15); if (free()) { stalk(); return; } }
      if (c.hop > 0) { c.hop -= dt; const u = clamp(1 - c.hop / c.hopT, 0, 1); if (crab) { c.p.x += c.side * dt * 0.42; c.run = 1; } else { c.p.lerpVectors(c.from, c.to, u); c.p.y = Math.sin(u * Math.PI) * 0.085; } if (c.hop <= 0) { c.p.y = 0; c.run = 0; c.next = crab ? R(0.7, 1.8) : c.left-- > 0 ? 0.07 : R(0.7, 1.6); c.peck = false; c.beat = 0; } return; }
      if (!crab && c.left <= 0) { c.beat = (c.beat || 0) + dt; c.peck = Math.sin(c.beat * 15) > 0.5 && c.beat < 1; }
      if ((c.next -= dt) < 0) {
        c.peck = false; const a = wide(); if (crab) { c.side = c.p.x > rig.x + a ? -1 : c.p.x < rig.x - a ? 1 : Math.random() < 0.5 ? -1 : 1; if (Math.abs(c.p.z - p.z) < 0.7 && (p.x - c.p.x) * c.side > 0 && Math.abs(p.x - c.p.x) < 1.5 || hid(c.p.x + c.side * 0.5, c.p.z)) c.side *= -1; c.hop = c.hopT = R(0.7, 1.5); c.face = R(-0.2, 0.3); }
        else { if (!(c.left > 0)) { c.left = 2 + (Math.random() * 3 | 0); c.dir = Math.atan2(rig.x + R(-a, a) - c.p.x, R(-0.5, 0.85) - c.p.z); if (Math.abs(Math.sin((c.dir - Math.atan2(p.x - c.p.x, p.z - c.p.z)) / 2)) < 0.45 && far < 1.6) c.dir += Math.PI * 0.8; for (let i = 0; i < 5 && hid(c.p.x + Math.sin(c.dir) * 0.5, c.p.z + Math.cos(c.dir) * 0.5); i++) c.dir += 1.3; } c.hop = c.hopT = 0.2; c.from = c.p.clone(); c.to.set(c.p.x + Math.sin(c.dir) * 0.17, 0, clamp(c.p.z + Math.cos(c.dir) * 0.17, -0.8, 1.1)); c.face = c.dir; }
      }
    }
    const out = function (m) { const q = m.prize; G.burst3(TEX.star, q.position, 12, { size: 0.24, spread: 0.3 }); for (let i = 0; i < 5; i++) fx.puff(q.position, { v: [R(-0.6, 0.6), R(0, 0.6), 0.2], s: 0.2, a: 0.5, life: 0.5 }); sfx.pop(); G.scene.remove(window.Fast.free(q)); m.prize = null; m.st = 'gone'; m.end = m.t; G.dog().carry = 0; };
    function earth(dt, d, o) {
      const m = tre, u = m.g.userData; m.t += dt; const k = m.st === 'gone' ? 1 - ease((m.t - m.end) / 0.5) : ease(m.t / 0.45); m.g.scale.setScalar(Math.max(0.01, k * (1 + 0.12 * Math.sin(Math.min(1, m.t / 0.6) * Math.PI)))); if (m.st === 'gone') { if (m.t - m.end > 0.5) { drop(); treT = R(35, 60); } return; }
      if (m.st !== 'out') { if ((m.shine -= dt) < 0) { m.shine = R(0.35, 0.8); G.spawn(TEX.star, m.x + R(-0.2, 0.2), R(0.14, 0.3), m.z + R(0, 0.2), { vy: 0.35, life: 0.9, size: R(0.12, 0.24) }); } }
      if (m.st === 'dig') {
        if ((m.late += dt) > 11) { job++; G.busy(false); G.dog().move = null; G.dog().play('idle', 0); drop(); treT = 30; return; }
        if (m.dig) { m.dig += dt; const q = Math.min(1, m.dig / 2.2); u.top.scale.set(1 + q * 0.12, Math.max(0.12, 1 - q * 0.9), 1 + q * 0.12); u.hole.scale.setScalar(0.01 + q * 0.62); m.bit = (m.bit || 0) - dt; if (m.bit < 0 && d.action === 'dig') { m.bit = 0.045; fx.crumbs({ x: m.x + m.side * 0.1, y: 0.1, z: m.z + R(-0.08, 0.08) }, 2, { colors: soil(), v: 0.5, up: 2.6, s: 0.026, dx: m.side * R(0.9, 2.2), dz: R(-0.3, 0.6) }); if (Math.random() < 0.3) fx.puff({ x: m.x + m.side * 0.2, y: 0.1, z: m.z + 0.1 }, { v: [m.side * 0.8, 0.5, 0.2], s: 0.2, a: 0.4, life: 0.7, c: G.dustC }); } m.scr = (m.scr || 0) - dt; if (m.scr < 0) { m.scr = 0.26; sfx.scrub(); } }
      } else if (m.st === 'out') {
        /* out of the hole and into the mouth, proud, with the prize for everybody to see. The boot it drops at once */
        m.out += dt; const q = m.prize, a = ease(m.out / 0.42), g = d.growth; d.b.head.getWorldQuaternion(q0); d.mouthSlot.getWorldPosition(v1); v1.addScaledVector(v2.set(0, -0.25, 1).applyQuaternion(q0), 0.07 * g); const big = (0.15 + 0.02 * g) * (0.3 + 0.7 * a) * (1 + 0.3 * Math.sin(Math.min(1, m.out / 0.6) * Math.PI));
        if (m.fall) { m.fall += dt; const y = m.fallY = m.fallY === undefined ? q.position.y : m.fallY, u = m.fall; q.position.y = Math.max(0.13, y - 4.6 * u * u); q.position.z += dt * 0.25; q.rotation.z += dt * (q.position.y > 0.14 ? 4 : 0); if (u > 0.95) out(m); } else { if (a > 0.9) d.carry = 1; v2.set(m.x, 0.05, m.z).lerp(v1, a); v2.y += Math.sin(a * Math.PI) * 0.35; q.position.copy(v2); q.quaternion.copy(q0); q.scale.setScalar(big); if (Math.random() < dt * 20) G.spawn(TEX.star, v2.x + R(-0.22, 0.22), v2.y + R(-0.2, 0.2), v2.z + 0.1, { vy: 0.2, life: 0.7, size: 0.16 }); if (!m.boot && m.out > 1.62) out(m); }
      } else if (o.calm && m.st === 'here' && (hintT -= dt) < 0) {
        /* it found something, and it says so */
        hintT = R(14, 22); if (!free() || G.mood() < 0.3) return; const me = ++job, s = d.root.position.x <= m.x ? -1 : 1, g = d.growth; mine = true; m.st = 'sniff';
        G.go(m.x + s * 0.62 * g, m.z - 0.08, 1.7, function () { if (me !== job || tre !== m) return; d.faceTo(m.x, m.z); d.play('sniff', 1.7, function () { if (me !== job || tre !== m) return; d.face(0.2); sfx.bark(G.pitch()); d.play('bark', 0.84, function () { if (me !== job) return; mine = false; if (tre === m && m.st === 'sniff') m.st = 'here'; d.play('bow', 1.1); }); }); });
      }
      if (m.st === 'sniff' && !mine) m.st = 'here';
    }

    /* ---------- the album ---------- */
    X.album = function () {
      const B = book(), s = G.modal('wide'), got = ORDER.filter(function (k) { return B[k]; }).length, t = h('div', { class: 'tiles stick bugs' }), when = { night: ['De noche', 'At night'], xmas: ['En diciembre', 'In December'], beach: ['En la playa', 'At the beach'], day: ['De día', 'By day'] }; sfx.page(); G.unhint();
      s.append(h('h2', { text: '{i:butterfly} ' + L('Bichitos ', 'Critters ') + got + '/' + ORDER.length }), h('p', { text: L('Visitan el parque y la playa. Tócalos y serán tus amigos.', 'They visit the park and the beach. Tap them to make friends.') }));
      ORDER.forEach(function (k) {
        const K = KINDS[k], e = h('span', { class: 'e' }), b = h('div', { class: 'stk' + (B[k] ? '' : ' no') }, e), w = K.night ? 'night' : K.xmas ? 'xmas' : K.beach ? 'beach' : 'day'; let o = null; G.photoOf('wild:' + k, { n: 160, tilt: K.ground ? 0.25 : k === 'firefly' ? 0.4 : 0.95, make: function () { o = build(k); const q = new T.Group(); if (o.halo) { o.halo.position.copy(o.glow.position); o.g.add(o.halo); } o.tick(0.3, 0.02, { calm: K.ground ? 0 : 0.35, air: 0 }); o.g.scale.setScalar(1); q.add(o.g); q.rotation.y = K.ground ? 0.35 : k === 'firefly' ? 0.7 : 0.45 + Math.PI; return q; } }, function (u) { if (o) o.own.forEach(function (z) { z.dispose(); }); e.style.backgroundImage = 'url(' + u + ')'; e.classList.add('photo'); });
        if (B[k] > 1) b.append(h('b', { text: 'x' + B[k] })); t.append(h('div', { class: 'bug' }, b, h('small', { text: B[k] ? say(K.n) : say(when[w]) })));
      }); s.append(t);
    };
    return X;
  };
  window.Wild.kinds = ORDER;
})();
