/* dog.js: the living dog. Rig, foot IK, procedural animation, face, dirt/foam/wet states.
   Needs THREE, dogmesh.js, accessories.js. Exposes window.Dog. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, V3 = T.Vector3, Q4 = T.Quaternion;
  const SPH = new T.SphereGeometry(1, 28, 20);
  const cache = new Map();
  function sculpt(look, cs) {
    const key = JSON.stringify(look) + cs; let r = cache.get(key);
    if (!r) { r = sculptDog(look, cs); cache.set(key, r); if (cache.size > 10) cache.delete(cache.keys().next().value); }
    return r;
  }
  function lin(c) { return new T.Color(c).convertSRGBToLinear(); }
  function phys(c, rough, coat) { return new T.MeshPhysicalMaterial({ color: lin(c), roughness: rough, clearcoat: coat || 0, clearcoatRoughness: 0.06 }); }
  function ball(m, sx, sy, sz, x, y, z) { const o = new T.Mesh(SPH, m); o.scale.set(sx, sy, sz); o.position.set(x || 0, y || 0, z || 0); return o; }
  /* the iris is a painted disc that sits behind the cornea. The shader looks through the cornea and bends the view, so the eye has depth from every side */
  const irisCache = {};
  function irisTex(hex) {
    if (irisCache[hex]) return irisCache[hex];
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), cx = 256, cy = 256, R = 256, q = new T.Color(hex), hs = q.getHSL({});
    const css = function (l, sat, a) { const k = new T.Color().setHSL(hs.h + (l > 0.5 ? 0.018 : 0), Math.min(1, hs.s * sat), l); return 'rgba(' + Math.round(k.r * 255) + ',' + Math.round(k.g * 255) + ',' + Math.round(k.b * 255) + ',' + (a === undefined ? 1 : a) + ')'; }, L = Math.max(0.2, Math.min(0.5, hs.l));
    let g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, css(L * 0.62, 1.05)); g.addColorStop(0.5, css(L * 1.35, 1.15)); g.addColorStop(0.82, css(Math.min(0.7, L * 2.5), 1.3)); g.addColorStop(1, css(Math.min(0.76, L * 2.8), 1.3)); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { const a = i / 260 * TAU + Math.sin(i * 91.7) * 0.03, r0 = R * (0.5 + 0.06 * Math.sin(i * 7.3)), r1 = R * (0.74 + 0.2 * Math.abs(Math.sin(i * 3.7))), low = 0.5 + 0.5 * Math.sin(a); x.strokeStyle = i % 3 ? css(Math.min(0.85, L * 1.7 + 0.2 * low), 1.1, 0.1 + 0.22 * low) : 'rgba(20,6,2,.25)'; x.lineWidth = 1 + 2.2 * Math.abs(Math.sin(i * 1.9)); x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.quadraticCurveTo(cx + Math.cos(a + 0.05) * (r0 + r1) / 2, cy + Math.sin(a + 0.05) * (r0 + r1) / 2, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); }
    g = x.createRadialGradient(cx, cy + R * 0.7, 0, cx, cy + R * 0.7, R * 0.75); g.addColorStop(0, css(Math.min(0.84, L * 2.9), 1.3, 0.9)); g.addColorStop(1, css(0.6, 1.2, 0)); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    g = x.createRadialGradient(cx, cy, R * 0.74, cx, cy, R); g.addColorStop(0, 'rgba(16,6,4,0)'); g.addColorStop(0.6, 'rgba(16,6,4,.55)'); g.addColorStop(1, 'rgba(12,5,4,1)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55); g.addColorStop(0, '#030102'); g.addColorStop(0.92, '#040202'); g.addColorStop(1, 'rgba(5,2,2,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return (irisCache[hex] = t);
  }
  /* shared by the dogs and the people. o: { limb: size of the iris 0..1, white, big: size of the light in the eye } */
  function eyeMat(hex, o) {
    o = o || {}; const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.35 }), u = { uIris: { value: irisTex(hex) }, uLimb: { value: o.limb || 0.86 }, uWhite: { value: lin(o.white || 0xf7efe8) }, uBig: { value: o.big || 1 } };
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; { vec3 sc = vec3(length(modelViewMatrix[0].xyz), length(modelViewMatrix[1].xyz), length(modelViewMatrix[2].xyz)); vec3 v = -(modelViewMatrix * vec4(position, 1.0)).xyz; vEye = vec3(dot(modelViewMatrix[0].xyz / sc.x, v), dot(modelViewMatrix[1].xyz / sc.y, v), dot(modelViewMatrix[2].xyz / sc.z, v)); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vEye; uniform sampler2D uIris; uniform float uLimb, uBig; uniform vec3 uWhite;\nfloat rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 pO = normalize(vO), vD = normalize(vEye); float zc = sqrt(1.0 - uLimb * uLimb); vec3 iris; float rr;
          { vec3 rd = refract(-vD, pO, 0.78); float t = (zc - pO.z) / min(-0.05, rd.z); vec2 h = (pO + rd * max(t, 0.0)).xy / uLimb; rr = length(h); iris = texture2D(uIris, clamp(h, -1.0, 1.0) * 0.498 + 0.5).rgb; iris = iris * iris * (iris * 0.305306011 + 0.682171111) + iris * 0.012522878; }
          float edge = smoothstep(zc - 0.05, zc + 0.05, pO.z); /* soft join between the coloured disc and the white */
          vec3 wh = uWhite * mix(vec3(0.62, 0.44, 0.4), vec3(1.0), smoothstep(0.0, 0.34, zc - pO.z + 0.02));
          diffuseColor.rgb = mix(wh, iris * mix(1.0, 0.25, smoothstep(0.93, 1.05, rr)), edge);
          diffuseColor.rgb *= mix(0.16, 1.0, smoothstep(0.8, -0.35, pO.y + 0.12 * abs(pO.x))); /* the lid and the lashes shade the top */`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directSpecular = vec3(0.0); reflectedLight.indirectSpecular = vec3(0.0);
          { vec3 n = normalize(vNormal); float lum = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.33)) / max(0.02, dot(diffuseColor.rgb, vec3(0.33))), 0.6, 1.0) * 1.2;
            vec2 p = n.xy - vec2(0.25, 0.33); float a = -0.22; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; float aw = max(fwidth(p.x) * 1.2, 0.012);
            float h1 = smoothstep(aw, -aw, rbox(p, vec2(0.165, 0.2) * uBig, 0.15 * uBig)) * (0.86 + 0.14 * smoothstep(-0.2, 0.2, p.y));
            float h2 = smoothstep(0.1, 0.06, length((n.xy - vec2(-0.30, -0.36)) * vec2(1.0, 1.1))) * 0.62;
            float h3 = smoothstep(0.05, 0.025, length(n.xy - vec2(-0.04, 0.42))) * 0.8;
            float sweep = smoothstep(0.62, 0.9, length(n.xy)) * smoothstep(0.1, -0.7, n.y) * 0.16; /* light from the floor along the lower edge */
            float fr = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0) * 0.10;
            totalEmissiveRadiance += (vec3(1.0, 0.99, 0.97) * (h1 + h2 + h3) + vec3(0.75, 0.82, 1.0) * (sweep + fr)) * lum * step(0.0, n.z); }`);
    };
    m.customProgramCacheKey = function () { return 'eye2'; }; return m;
  }
  window.EyeMat = eyeMat;
  /* short hair for the eyelids */
  let lidT = null; function lidTex() { if (lidT) return lidT; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 5200; i++) { const a = (i * 97.13) % 512, b = (i * 41.77 + i * i * 0.013) % 256, l = 8 + (i % 7) * 1.6; x.strokeStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(110,100,100,.28)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.sin(i) * 3, b + l); x.stroke(); } lidT = new T.CanvasTexture(c); lidT.wrapS = T.RepeatWrapping; return lidT; }
  /* pebbled leather for the nose */
  let noseTex = null; function noseBump() { if (noseTex) return noseTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 420; i++) { const a = (i * 47.3) % 128, b = (i * 83.9 + i * i * 0.37) % 128, g = x.createRadialGradient(a, b, 0, a, b, 5); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.7, 'rgba(120,120,120,.2)'); g.addColorStop(1, 'rgba(30,30,30,0)'); x.fillStyle = g; x.fillRect(a - 5, b - 5, 10, 10); } noseTex = new T.CanvasTexture(c); noseTex.wrapS = noseTex.wrapT = T.RepeatWrapping; noseTex.repeat.set(3, 2); return noseTex; }
  const FURMODE = { value: 1 };

  const POSE0 = { by: 0, bx: 0, bz: 0, pitch: 0, roll: 0, yaw: 0, hipP: 0, chP: 0, chY: 0, neckP: 0, hp: 0, hy: 0, hr: 0, squash: 0, tailLift: 0, wagAmp: 0.3, wagSpeed: 8, ear: 0, mouth: 0, tongue: 1, eye: 1, mad: 0, air: 0 };
  for (let i = 0; i < 4; i++) ['x', 'y', 'z', 'p', 't'].forEach(function (k) { POSE0['f' + i + k] = 0; });
  const KEYS = Object.keys(POSE0);

  let slot = 0;
  function Dog(look, opts) {
    opts = opts || {}; this.opts = opts; this.slot = opts.gold || opts.cell ? -1 : slot++ % 2;
    if (typeof look === 'string') look = lookOf(look);
    this.root = new T.Group(); this.rig = new T.Group(); this.root.add(this.rig);
    this.U = { uTime: { value: 0 }, uMess: { value: 0 }, uWet: { value: 0 }, uDirt: { value: 0 }, uCurl: { value: 0 }, uGlow: { value: 0 }, uGold: { value: opts.gold ? 1 : 0 }, uGlowC: { value: new T.Color(0xffffff) }, uWind: { value: new V3() }, uTouch: { value: new T.Vector4(0, 0, 0, 0) }, uStroke: { value: new V3() }, uShine: { value: 0 }, uUnder: { value: 0 }, uA2C: FURMODE, uSuit: { value: new T.Vector4(0, 0, 0, 1) }, uS1: { value: new T.Color() }, uS2: { value: new T.Color() }, uS3: { value: new T.Color() } };
    this.S = Object.assign({}, POSE0); this.P = Object.assign({}, POSE0); this.D = { hop: 0, spin: 0, roll: 0, flip: 0 };
    this.t = Math.random() * 5; this.action = 'idle'; this.actionStart = 0; this.actionDur = 0; this.onDone = null; this.hold = 'idle';
    this.yaw = 0.45; this.targetYaw = 0.45; this.move = null; this.gait = 0; this.gaitSpeed = 0; this.wagPhase = 0; this.lookX = 0; this.lookY = 0; this.mood = 0.8; this.petting = 0; this.blink = 2; this.growth = 1; this.headScale = 1; this.idleNext = 4; this.glow = 0;
    this.earV = [0, 0, 0, 0]; this.earA = [0, 0, 0, 0]; this.prevHead = new V3(); this.prevVel = new V3(); this.wetT = 0; this.acc = {}; this.R = {}; this.RA = { squint: 0, shiver: 0, lick: 0, snap: 0, kick: 0, ears: 0, lean: 0, nod: 0, joy: 0 }; this.touchHold = 0;
    this.root.rotation.y = this.yaw; this.setLook(look);
  }
  Dog.prototype.setLook = function (look) {
    this.look = look; const cs = this.opts.cell || 0.0235, r = this.sculpt = sculpt(look, cs), A = this.A = r.A, self = this, b = this.b = {}, mats = this.mats = [];
    while (this.rig.children.length) this.rig.remove(this.rig.children[0]);
    this.rig.scale.setScalar(1); this.U.uCurl.value = look.curl;
    r.names.forEach(function (n) { const d = A.bones[n], o = new T.Bone(); o.name = n; const p = d[0] ? A.bones[d[0]][1] : [0, 0, 0]; o.position.set(d[1][0] - p[0], d[1][1] - p[1], d[1][2] - p[2]); o.rest = o.position.clone(); o.abs = new V3().fromArray(d[1]); o.rm = new T.Matrix4(); if (d[0]) b[d[0]].add(o); else self.rig.add(o); b[n] = o; });
    const px = this.root.position.clone(), ry = this.root.rotation.y, par = this.root.parent; if (par) par.remove(this.root); this.root.position.set(0, 0, 0); this.root.rotation.y = 0; this.root.updateMatrixWorld(true);
    const skel = new T.Skeleton(r.names.map(function (n) { return b[n]; })); this.skel = skel; this.shellMeshes = [];
    const shells = this.opts.gold ? 0 : Math.min(look.fur >= 0.2 ? 8 : 11, this.opts.shells === undefined ? 14 : this.opts.shells); /* long coats get their looks from the locks */
    for (let i = 0; i <= shells; i++) {
      const m = furMaterial(i / Math.max(1, shells), this.U); if (this.opts.gold) { m.metalness = 0.85; m.roughness = 0.28; m.envMapIntensity = 1.4; }
      const s = new T.SkinnedMesh(r.geo, m); s.frustumCulled = false; s.castShadow = i === 0; s.receiveShadow = i > 0 || !!this.opts.gold; s.renderOrder = i; s.bind(skel, new T.Matrix4()); this.rig.add(s); mats.push(m); this.shellMeshes.push(s);
    }
    this.locks = null; this.U.uUnder.value = shells && look.fur >= 0.2 ? 1 : 0; if (this.U.uUnder.value) { const lg = r.locks || (r.locks = sculptLocks(r.geo, look, Math.round(5600 + look.fur * 3400))), lm = furMaterial(0.5, this.U, true), ls = new T.SkinnedMesh(lg, lm); ls.frustumCulled = false; ls.receiveShadow = true; ls.renderOrder = shells + 1; ls.bind(skel, new T.Matrix4()); this.rig.add(ls); mats.push(lm); this.locks = ls; }
    if (par) par.add(this.root); this.root.position.copy(px); this.root.rotation.y = ry;
    this.buildFace(r.geo); this.buildExtras(); this.buildContact(); this.setGrowth(this.growth, this.headScale);
    for (const s in this.acc) this.setAccessory(s, this.acc[s]);
    this.setQuality(this.quality || 1);
  };
  Dog.prototype.setQuality = function (q) { this.quality = q; this.shellMeshes.forEach(function (s, i) { s.visible = q === 1 || i === 0 || i % q === 0; }); };
  Dog.prototype.dispose = function () { if (window.Flora && this.slot >= 0) window.Flora.press(this.slot, 0, 0, 0.4, 0); if (this.root.parent) this.root.parent.remove(this.root); this.mats.forEach(function (m) { m.dispose(); }); if (this.skel.boneTexture) this.skel.boneTexture.dispose(); };

  const jowl = function (k) { return k.jowl || 0; };
  Dog.prototype.geoColor = function (geo, p) { const q = geo.attributes.position.array, c = geo.attributes.color.array; let best = 0, bd = 9; for (let i = 0; i < q.length; i += 3) { const e = (Math.abs(q[i]) - p[0]) * (Math.abs(q[i]) - p[0]) + (q[i + 1] - p[1]) * (q[i + 1] - p[1]) + (q[i + 2] - p[2]) * (q[i + 2] - p[2]); if (e < bd) { bd = e; best = i; } } return new T.Color(c[best], c[best + 1], c[best + 2]); };
  Dog.prototype.buildFace = function (r0) {
    const A = this.A, k = this.look, h = this.b.head, o = h.abs, gold = this.opts.gold ? new T.MeshStandardMaterial({ color: lin(0xffb52e), metalness: 0.9, roughness: 0.25 }) : null, self = this;
    const at = function (x, y, z) { return [x - o.x, y - o.y, z - o.z]; };
    const dark = gold || phys(0x17100f, 0.32, 0.9), lidCol = lin(k.marks === 'mask' || k.marks === 'boxer' ? k.acc : k.main).multiplyScalar(0.82);
    /* nose: one soft leather piece, wide on top, with the nostrils pressed into it */
    const ng = new T.SphereGeometry(1, 56, 40), p = ng.attributes.position, nc = new Float32Array(p.count * 3), G = function (a, b, c, r) { return Math.exp(-(a * a + b * b + c * c) / (r * r)); };
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ax = Math.abs(x), hole = G(ax - 0.5, (y + 0.06) * 1.25 - (ax - 0.5) * 0.5, z - 0.82, 0.27), slit = G(ax - 0.86, (y + 0.24) * 2.0, z - 0.48, 0.26), wing = G(ax - 0.62, y + 0.12, z - 0.7, 0.55), mid = z > 0 ? Math.exp(-x * x / 0.006) * Math.max(0, 0.45 - y) : 0;
      const k1 = 1 + wing * 0.13 - hole * 0.42 - slit * 0.2 - mid * 0.1, d = 1 - Math.min(1, hole * 1.35 + slit * 0.7) * 0.92; x *= k1 * (0.84 + 0.26 * y); y *= k1; z *= k1; if (y > 0.55) y = 0.55 + (y - 0.55) * 0.55; p.setXYZ(i, x, y, z * (0.92 + 0.1 * y)); nc[i * 3] = nc[i * 3 + 1] = nc[i * 3 + 2] = d; }
    ng.setAttribute('color', new T.BufferAttribute(nc, 3)); ng.computeVertexNormals();
    const nz = A.hz + A.fz + 0.088, nose = new T.Mesh(ng, dark); nose.scale.set(0.074, 0.056, 0.05); nose.position.fromArray(at(0, A.hy - 0.048, nz)); nose.castShadow = true; h.add(nose); this.nose = nose; if (!gold) { nose.material = phys(0x2a1c1c, 0.42, 0.55); nose.material.vertexColors = true; nose.material.clearcoatRoughness = 0.22; nose.material.envMapIntensity = 0.7; nose.material.bumpMap = noseBump(); nose.material.bumpScale = 0.0028; }
    /* eyes */
    this.eyes = []; this.lids = null; const R = 0.124, skin = this.geoColor(r0, [0.168, A.hy + 0.15, A.hz + 0.27]), line = gold || phys(0x000000, 0.45, 0.4); if (!gold) { lidCol.copy(skin).multiplyScalar(0.8); line.color.copy(skin).multiplyScalar(0.16).lerp(new T.Color(0x0c0504), 0.6); }
    [-1, 1].forEach(function (x) {
      const e = new T.Group(); e.position.fromArray(at(x * 0.17, A.hy + 0.024, A.hz + 0.168)); e.rotation.y = x * 0.24; h.add(e);
      const bm = gold || eyeMat(k.eye, { limb: 0.88 });
      const bl = new T.Mesh(SPH, bm); bl.scale.setScalar(R); e.add(bl);
      const lm = gold || new T.MeshStandardMaterial({ color: lidCol, roughness: 0.95, side: T.DoubleSide, map: lidTex(), bumpMap: lidTex(), bumpScale: 0.004, envMapIntensity: 0.35 }); if (!gold) (self.lids = self.lids || []).push([lm, lidCol.clone()]);
      const mk = function (up) { const g = new T.Group(), d = new T.Mesh(new T.SphereGeometry(R * 1.03, 32, 12, 0, TAU, 0, Math.PI / 2), lm); if (!up) d.rotation.x = Math.PI; g.add(d); const r = new T.Mesh(new T.TorusGeometry(R * 1.024, up ? 0.0062 : 0.0036, 8, 48), line); r.rotation.x = Math.PI / 2; g.add(r); e.add(g); return g; };
      if (!gold) { const up = e.children[e.children.length - 1]; void up; }
      self.eyes.push({ g: e, ball: bl, up: mk(true), lo: mk(false), side: x });
    });
    /* tongue and teeth live on the jaw */
    const j = this.b.jaw, jo = j.abs, s = k.snout;
    const tg = new T.SphereGeometry(1, 20, 14), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const z = tp.getZ(i), x = tp.getX(i); tp.setY(i, tp.getY(i) * 0.35 - Math.max(0, z) * Math.max(0, z) * 0.55 + (Math.abs(x) < 0.15 ? -0.08 : 0)); } tg.computeVertexNormals();
    this.tongue = new T.Mesh(tg, gold || phys(0xf0637f, 0.38, 0.5)); this.tongue.position.set(0, A.hy - 0.168 - jo.y, A.hz + 0.2 + s * 0.12 - jo.z); this.tongueZ = 0.1 + s * 0.09; this.tongue.scale.set(0.062, 0.05, this.tongueZ); j.add(this.tongue);
    const tm = gold || phys(0xfffaf0, 0.25, 0.5); [-1, 1].forEach(function (x) { const u = new T.Mesh(new T.ConeGeometry(0.011, 0.03, 8), tm); u.rotation.x = Math.PI; u.position.fromArray(at(x * 0.066, A.hy - 0.178, A.hz + 0.26 + s * 0.17)); h.add(u); });
    /* whiskers and brow hairs */
    if (!gold) { const wm = new T.MeshBasicMaterial({ color: lin(k.marks === 'mask' || k.marks === 'boxer' ? 0x3a2c2a : 0xffffff), transparent: true, opacity: 0.5 }), hair = function (a, b, c1) { const q = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, b, c1), 8, 0.0016, 4), wm); h.add(q); };
      [-1, 1].forEach(function (x) { for (let i = 0; i < 4; i++) { const p = new V3().fromArray(at(x * (0.1 + jowl(k) * 0.018), A.hy - 0.1 - i * 0.02, A.hz + A.fz + 0.03 - i * 0.012)); hair(p, p.clone().add(new V3(x * 0.1, 0.02 - i * 0.012, 0.02)), p.clone().add(new V3(x * 0.2, -0.004 - i * 0.032, -0.01))); } });
    }
    /* slots */
    const sl = this.slots = { head: new T.Group(), eyes: new T.Group(), neck: new T.Group(), back: new T.Group() };
    sl.head.position.fromArray(at(0, A.hy + 0.32, A.hz + 0.01)); sl.head.scale.setScalar(0.86); h.add(sl.head);
    sl.eyes.position.fromArray(at(0, A.hy + 0.035, A.hz + 0.35)); sl.eyes.scale.setScalar(0.96); h.add(sl.eyes);
    const nk = this.b.neck, no = nk.abs, na = new V3(0, A.H + 0.2, 0.3), nb = new V3(0, A.hy - 0.16, A.hz - 0.1), np = na.lerp(nb, 0.6), fw = 0.212 + k.fur * 0.042 + (k.chub - 1) * 0.06;
    sl.neck.position.set(0, np.y - no.y, np.z - no.z); sl.neck.rotation.x = -1.16; sl.neck.scale.set(fw / 0.3, fw / 0.3, fw / 0.3); nk.add(sl.neck);
    const bo = this.b.chest.abs; sl.back.position.set(0, A.H + 0.24 - bo.y + k.fur * 0.04, 0.02 - bo.z); sl.back.scale.setScalar(0.72); this.b.chest.add(sl.back);
    this.mouthSlot = new T.Group(); this.mouthSlot.position.fromArray(at(0, A.hy - 0.185, A.hz + 0.3 + s * 0.18)); h.add(this.mouthSlot); this.wings = null;
    /* touch targets */
    const hm = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.hits = [];
    const h1 = new T.Mesh(SPH, hm); h1.scale.set(0.42, 0.42, 0.62); this.b.body.add(h1); const h2 = new T.Mesh(SPH, hm); h2.scale.set(0.46, 0.46, 0.5); h2.position.set(0, 0.14, 0.12); h.add(h2); this.hits.push(h1, h2);
  };
  Dog.prototype.buildExtras = function () {
    /* points spread evenly over the coat: foam grows on them, fingers find the fur through them */
    const g = this.sculpt.geo, q = g.attributes.position.array, nr = g.attributes.normal.array, si = g.attributes.skinIndex.array, A = this.A, names = this.sculpt.names, S = this.points = [], n = q.length / 3, cell = {}, D = 0.066;
    for (let k = 0, i = 0; k < n; k++) {
      i = (i + 7919) % n; const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2], cx = Math.floor(x / D), cy = Math.floor(y / D), cz = Math.floor(z / D); let ok = true;
      for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (let c = -1; c < 2 && ok; c++) { const l = cell[(cx + a) + ',' + (cy + b) + ',' + (cz + c)]; if (l) for (const o of l) if (Math.hypot(o.p.x - x, o.p.y - y, o.p.z - z) < D) { ok = false; break; } }
      if (!ok) continue; const bn = names[si[i * 4]], bo = this.b[bn], face = z > A.hz + 0.16 && y > A.hy - 0.27, low = y < A.H * 0.7, ear = bn.slice(0, 3) === 'ear', o = { p: new V3(x, y, z), n: new V3(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]), b: bo, l: new V3(x, y, z).sub(bo.abs), w: new V3(), foam: !face && !low && bn !== 'jaw', head: y > A.hy - 0.05, ear: ear, g: 0, r: 0.6 + (S.length * 0.618 % 1) * 0.8 };
      if (!Number.isFinite(o.n.x)) continue; S.push(o); (cell[cx + ',' + cy + ',' + cz] = cell[cx + ',' + cy + ',' + cz] || []).push(o);
    }
  };
  /* soft contact shadows: one under the body, one under every paw */
  let blobTex = null;
  Dog.prototype.buildContact = function () {
    if (!blobTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.3, 0.72], [0.6, 0.28], [0.85, 0.05], [1, 0]].forEach(function (q) { g.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')'); }); x.fillStyle = g; x.fillRect(0, 0, 128, 128); blobTex = new T.CanvasTexture(c); }
    if (this.blobs) this.blobs.forEach(function (b) { b.parent.remove(b); }); this.blobs = [];
    for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobTex, color: 0x24102e, transparent: true, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; m.position.y = 0.006 + i * 0.001; this.root.add(m); this.blobs.push(m); }
  };
  Dog.prototype.updateContact = function () {
    const g = this.growth, B = this.blobs, lift = this.rig.position.y, y0 = -this.root.position.y + (this.floorY || 0) + 0.006, hop = lift + max(0, this.root.position.y - (this.floorY || 0)); this.root.updateWorldMatrix(true, false); const inv = m1.copy(this.root.matrixWorld).invert();
    this.b.body.getWorldPosition(v1).applyMatrix4(inv); B[0].position.set(v1.x, y0, v1.z); const low = max(0, 1 - (v1.y - lift) / (0.75 * g)); B[0].scale.set((0.95 + hop * 0.5) * g, (1.45 + hop * 0.5) * g, 1); B[0].rotation.z = this.rig.rotation.y; B[0].material.opacity = (0.72 + low * 0.18) / (1 + hop * 2.5);
    for (let i = 0; i < 4; i++) { this.b['leg' + i + 'd'].getWorldPosition(v1).applyMatrix4(inv); const h = max(0, v1.y - y0 - 0.06 * g), b = B[i + 1]; b.position.set(v1.x, y0 + 0.001 + i * 0.0005, v1.z); b.scale.setScalar(0.36 * g * (1 + h)); b.material.opacity = 0.95 * max(0, 1 - h * 4); }
  };
  Dog.prototype.setGrowth = function (s, hs) { this.growth = s; this.headScale = hs; this.rig.scale.setScalar(s); this.b.head.scale.setScalar(hs); };
  Dog.prototype.setAccessory = function (slot, id) {
    this.acc[slot] = id; if (slot === 'body') { const q = id && ACCESSORIES.body[id], U = this.U; U.uSuit.value.set(q ? q.suit[0] : 0, this.A.H + 0.1, 0, q && q.suit[4] === 0 ? 0 : 1); if (q) [1, 2, 3].forEach(function (i) { U['uS' + i].value.set(q.suit[i]).convertSRGBToLinear(); }); return; }
    if (slot === 'aura') return;
    if (slot === 'paws') { (this.shoes || []).forEach(function (o) { if (o.parent) o.parent.remove(o); }); this.shoes = []; if (id && !this.opts.gold) for (let i = 0; i < 4; i++) { const bn = this.b['leg' + i + 'd'], o = new T.Group(); ACCESSORIES.paws[id].build(o, i % 2 ? 1 : -1, this); o.position.set(0, -bn.abs.y, 0.01); bn.add(o); this.shoes.push(o); } return; }
    const g = this.slots[slot]; while (g.children.length) g.remove(g.children[0]); if (slot !== 'neck') g.rotation.set(0, 0, 0);
    if (slot === 'back') this.wings = null; this.tick = this.tick || {}; delete this.tick[slot]; const def = id && ACCESSORIES[slot][id]; if (def) { const inner = new T.Group(); g.add(inner); def.build(inner, this); }
  };
  Dog.prototype.setDirt = function (v) { this.U.uDirt.value = v; };
  Dog.prototype.setMess = function (v) { this.U.uMess.value = v; };
  Dog.prototype.setWet = function (v) { this.wetT = v; };
  Dog.prototype.setGlow = function (hex, v) { if (hex !== null) this.U.uGlowC.value.set(hex); this.glow = v; };
  /* a finger, brush or towel on the coat: finds the nearest point and lays the hair along the stroke */
  Dog.prototype.touch = function (pt, k, vel) {
    let best = null, bd = 9; for (const o of this.points) { o.w.copy(o.l); o.b.localToWorld(o.w); const e = o.w.distanceToSquared(pt); if (e < bd) { bd = e; best = o; } } if (!best) return null;
    const T4 = this.U.uTouch.value; T4.w > 0.05 ? T4.lerp(tv4.set(best.p.x, best.p.y, best.p.z, k), 0.45) : T4.set(best.p.x, best.p.y, best.p.z, k * 0.6); this.touchHold = 0.12;
    if (vel) { v1.copy(vel).applyQuaternion(best.b.getWorldQuaternion(q1).invert()).clampLength(0, 1); this.U.uStroke.value.lerp(v1, 0.35); } return best;
  };
  const tv4 = new T.Vector4();
  /* small reflexes laid over any pose: squint, shiver, lick, snap, kick, ears, lean (value is -1 to 1), joy */
  Dog.prototype.react = function (name, v, dur) { this.R[name] = { v: v, t: dur }; };
  Dog.prototype.reflex = function (P, dt) {
    const R = this.R, A = this.RA; for (const k in A) { const r = R[k]; let v = 0; if (r) { r.t -= dt; if (r.t <= 0) delete R[k]; else v = r.v; } A[k] += (v - A[k]) * min(1, dt * (k === 'lick' ? 14 : 9)); }
    const t = this.t; if (A.squint > 0.01) P.eye = min(P.eye, 1 - A.squint);
    if (A.shiver > 0.01) { P.roll += sin(t * 47) * 0.035 * A.shiver; P.hr += sin(t * 41 + 1) * 0.07 * A.shiver; P.squash -= 0.02 * A.shiver; }
    P.ear += A.ears; P.hr -= A.lean * 0.3; P.hy += A.lean * 0.3; P.roll -= A.lean * 0.05; P.bx += A.lean * 0.025; P.hp += A.nod * 0.4;
    if (A.snap > 0.01) { const s = max(0, sin(t * 13)); P.hp -= (0.3 + s * 0.12) * A.snap; P.mouth = max(P.mouth, s * 0.95 * A.snap); P.neckP -= 0.12 * A.snap; }
    if (A.lick > 0.01) P.mouth = max(P.mouth, (0.3 + 0.12 * sin(t * 9)) * A.lick);
    if (A.kick > 0.05 && this.S.air < 0.1) { const w = sin(t * 31); P.f3y += (0.09 + w * 0.04) * A.kick; P.f3z += (0.06 + w * 0.05) * A.kick; P.f3p -= 0.5 * A.kick; P.roll -= 0.08 * A.kick; P.mouth = max(P.mouth, 0.5 * A.kick); }
    /* not feeling well: ears down, sleepy eyes, slow tail. A thorn also keeps that paw off the floor */
    if (this.ill && this.S.air < 0.1 && !/shake|flip|roll|sleep|happy|eat/.test(this.action)) { P.wagAmp *= 0.35; P.wagSpeed *= 0.6; P.ear += 0.3; P.hp += 0.14; P.eye = min(P.eye, 0.66); P.tailLift -= 0.5; if (this.ill !== 'thorn') P.mouth *= 0.35; else if (this.action !== 'sit' || this.move) { const w = this.move ? 0.05 * abs(sin(this.gait)) : 0.012 * sin(t * 6); P.f1y = 0.14 + w; P.f1z = 0.05; P.f1p = 0.7; P.f1t = 0.6; P.roll -= 0.05; P.bx -= 0.02; if (this.move) P.by += 0.035 * abs(sin(this.gait)); } else { P.f1y = 0.1 + 0.012 * sin(t * 5); P.f1p = 0.6; P.f1t = 0.7; } }
    if (A.joy > 0.01) { P.wagAmp = max(P.wagAmp, 0.85 * A.joy); P.wagSpeed = max(P.wagSpeed, 22 * A.joy); P.mouth = max(P.mouth, 0.55 * A.joy); }
  };
  Dog.prototype.play = function (name, dur, cb) { this.action = name; this.actionStart = this.t; this.actionDur = dur || 0; this.onDone = cb || null; this.D.hop = this.D.spin = this.D.roll = this.D.flip = 0; };
  Dog.prototype.setHold = function (n) { this.hold = n; if (!this.busy()) this.play(n, 0); };
  Dog.prototype.busy = function () { return !!this.move || this.actionDur > 0; };
  Dog.prototype.moveTo = function (x, z, speed, cb) { this.move = { x: x, z: z, speed: speed || 2.2, cb: cb || null }; };
  Dog.prototype.face = function (y) { this.targetYaw = y; };
  Dog.prototype.faceTo = function (x, z) { this.targetYaw = Math.atan2(x - this.root.position.x, z - this.root.position.z); };
  Dog.prototype.point = function (w, out) { out = out || new V3(); if (w === 'head') this.b.head.getWorldPosition(out), out.y += 0.14 * this.growth; else if (w === 'mouth') this.mouthSlot.getWorldPosition(out); else if (w === 'chest') this.b.chest.getWorldPosition(out); else this.b.body.getWorldPosition(out); return out; };

  /* ---------- poses ---------- */
  const ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min;
  function feet(P, i, x, y, z, p, t) { const f = 'f' + i; P[f + 'x'] = x; P[f + 'y'] = y; P[f + 'z'] = z; P[f + 'p'] = p || 0; P[f + 't'] = t || 0; }
  function sit(d, P) {
    const H = d.A.H, s = max(0.12, (0.97 * H - 0.17) / 0.54), th = Math.asin(min(0.85, s)); P.pitch = -th; P.by = 0.17 - H + 0.28 * s; P.hp = th * 0.55; P.neckP = th * 0.35; P.hipP = -0.12;
    feet(P, 0, 0.02, 0, 0.0); feet(P, 1, -0.02, 0, 0.0); feet(P, 2, -0.075, 0, 0.27, -1.0); feet(P, 3, 0.075, 0, 0.27, -1.0); P.tailLift = -0.35;
  }
  function lie(d, P) {
    P.by = -(d.A.H - 0.15); feet(P, 0, 0, 0, 0.17, 0.2); feet(P, 1, 0, 0, 0.17, 0.2); feet(P, 2, -0.1, 0, 0.16, -1.15); feet(P, 3, 0.1, 0, 0.16, -1.15); P.tailLift = -0.7; P.hp = 0.05;
  }
  function gait(d, P, A, lift, ph, off) { for (let i = 0; i < 4; i++) { const a = ph + off[i], s = sin(a); feet(P, i, 0, max(0, -s) * lift, A * cos(a), max(0, -s) * (i < 2 ? 1.0 : 0.7), max(0, -s) * 0.9); } }
  const TROT = [0, Math.PI, Math.PI, 0], GALLOP = [0, 0.7, 3.3, 3.9];
  function breathe(d, P, a) { P.squash += sin(d.t * 2.4) * (a || 0.012); }
  function look(d, P, k) { P.hy = d.lookX * 0.6 * k; P.hp += -d.lookY * 0.35 * k; P.hr += d.lookX * 0.08 * k; }
  const AC = {
    idle: function (d, t, P) {
      const m = d.mood, T0 = d.t; breathe(d, P, 0.014); look(d, P, 1); P.bx = sin(T0 * 0.7) * 0.014; P.roll = sin(T0 * 0.7) * 0.015; P.chY = d.lookX * 0.12;
      P.wagAmp = m < 0.35 ? 0.05 : 0.2 + 0.45 * m; P.wagSpeed = 5 + 11 * m; P.mouth = m > 0.6 ? 0.3 + sin(T0 * 8) * 0.07 : 0; if (m < 0.35) { P.hp += 0.25; P.ear = 0.3; P.tailLift = -0.6; } P.hr += sin(T0 * 0.41) > 0.88 ? 0.3 : 0;
      P.f0y = sin(T0 * 0.31) > 0.97 ? 0.08 : 0; P.f0p = P.f0y * 8;
    },
    walk: function (d, t, P) { gait(d, P, 0.15, 0.09, d.gait, TROT); P.by = -0.012 + abs(sin(d.gait)) * 0.022; P.roll = sin(d.gait) * 0.03; P.hipP = 0; P.chY = sin(d.gait) * 0.06; P.hp = -0.05 + sin(d.gait * 2) * 0.04; P.mouth = 0.5; P.wagAmp = 0.45; P.wagSpeed = 12; },
    run: function (d, t, P) { const g = d.gait; gait(d, P, 0.27, 0.16, g, GALLOP); const s = sin(g + 0.6); P.pitch = s * 0.13; P.hipP = -s * 0.3; P.chP = s * 0.12; P.neckP = -s * 0.12 + 0.12; P.hp = -0.12 - s * 0.05; d.D.hop = max(0, sin(g + 2.2)) * 0.11; P.by = -0.03; P.mouth = 0.85; P.wagAmp = 0.15; P.wagSpeed = 16; P.tailLift = -0.55; P.ear = -0.2; },
    sit: function (d, t, P) { sit(d, P); breathe(d, P); look(d, P, 0.8); P.wagAmp = 0.15 + 0.35 * d.mood; P.wagSpeed = 6 + 7 * d.mood; P.mouth = d.mood > 0.6 ? 0.4 : 0; },
    lie: function (d, t, P) { lie(d, P); breathe(d, P, 0.02); look(d, P, 0.7); P.wagAmp = 0.25; P.wagSpeed = 5; },
    sleep: function (d, t, P) { lie(d, P); breathe(d, P, 0.045); P.neckP = 0.62; P.hp = 0.12; P.hr = 0.22; P.hy = 0.25; P.eye = 0; P.wagAmp = 0; P.ear = 0.15; if (sin(d.t * 0.5) > 0.94) P.f1y = abs(sin(d.t * 18)) * 0.03; },
    sneeze: function (d, t, P) { if (d.hold === 'sit') sit(d, P); const u = t / d.actionDur, a = ease(u / 0.5) * (u < 0.55 ? 1 : 0), b = u > 0.55 ? 1 - ease((u - 0.6) / 0.3) : 0; P.neckP += -0.3 * a + 0.35 * b; P.hp += -0.35 * a + 0.4 * b; P.hr = sin(t * 30) * 0.03 * a; P.eye = min(1 - a, 1 - b); P.mouth = 0.35 * a + 0.9 * b; P.tongue = 0.2; P.ear = -0.3 * a + 0.7 * b; P.bz = -0.04 * a + 0.06 * b; P.squash = 0.03 * a - 0.05 * b; },
    chew: function (d, t, P) { const k = sin(t * 15); P.neckP = -0.05; P.hp = 0.02 + k * 0.03; P.hy = sin(t * 2.2) * 0.12; P.hr = 0.1 * sin(t * 3); P.mouth = 0.14 + max(0, k) * 0.34; P.tongue = 0.1; P.eye = 0.55 + 0.45 * sin(t * 2) ; P.wagAmp = 0.7; P.wagSpeed = 17; P.squash = k * 0.008; },
    gulp: function (d, t, P) { AC.eat(d, t, P); P.mouth = 0.25; P.hp += sin(t * 14) * 0.03; d.react('lick', 1, 0.2); },
    peek: function (d, t, P) { const u = t / d.actionDur, k = ease(u * 4) - ease((u - 0.75) * 4); P.by = -0.16 * k; P.pitch = 0.12 * k; P.neckP = 0.2 * k; P.hp = -0.1 * k; P.hr = sin(t * 5) * 0.18 * k; P.ear = 0.5 * k; P.eye = 1; P.wagAmp = 0.7; P.wagSpeed = 18; },
    eat: function (d, t, P) { P.pitch = 0.16; P.neckP = 0.75; P.hp = 0.3 + sin(t * 14) * 0.09; P.by = -0.06; feet(P, 0, -0.03, 0, 0.05); feet(P, 1, 0.03, 0, 0.05); P.mouth = 0.4 + sin(t * 14 + 1) * 0.4; P.tongue = 0.6; P.wagAmp = 0.6; P.wagSpeed = 15; },
    happy: function (d, t, P) { const u = (t % 0.42) / 0.42, h = sin(u * Math.PI); d.D.hop = h * 0.34; P.pitch = -0.18 * cos(u * Math.PI); P.by = u < 0.12 || u > 0.9 ? -0.08 : 0; for (let i = 0; i < 4; i++) feet(P, i, 0, h * 0.05, (i < 2 ? 0.08 : -0.08) * h, h * 0.7, h * 0.6); P.air = h > 0.25 ? 0.8 : 0; P.mouth = 0.9; P.wagAmp = 0.7; P.wagSpeed = 20; P.hp = -0.2; P.squash = -0.06 + h * 0.1; P.hr = sin(t * 7) * 0.15; },
    bark: function (d, t, P) { const k = max(0, sin(t * 15)); P.neckP = -0.15; P.hp = -0.22 - k * 0.16; P.mouth = 0.1 + k * 0.9; P.tongue = 0.35; P.by = -0.02 - k * 0.02; P.pitch = -0.05; d.D.hop = k * 0.035; P.chP = -k * 0.08; P.wagAmp = 0.55; P.wagSpeed = 15; P.ear = -0.15; },
    spin: function (d, t, P) { const u = t / d.actionDur; d.D.spin = ease(u) * TAU * 2; gait(d, P, 0.1, 0.1, t * 24, TROT); P.chY = 0.35 * sin(u * Math.PI); P.hy = 0.4 * sin(u * Math.PI); P.mouth = 0.9; P.wagAmp = 0.5; P.wagSpeed = 18; P.roll = -0.1 * sin(u * Math.PI); },
    paw: function (d, t, P) { sit(d, P); const w = sin(t * 8.5); feet(P, 1, 0.0, 0.33 + w * 0.05, 0.27, -0.6 + w * 0.35, -0.7 + w * 0.3); P.bx = -0.03; P.roll = 0.06; P.hr = 0.22; P.mouth = 0.7; P.wagAmp = 0.45; P.wagSpeed = 13; },
    roll: function (d, t, P) { lie(d, P); const k = ease((t - 0.3) / (d.actionDur - 0.6)), s = sin(k * Math.PI); d.D.roll = k * TAU; d.D.hop = s * 0.1; P.air = s > 0.05 ? 1 : 0; if (P.air) { feet(P, 0, 0, 0.16, 0.0, 0.8, 0.8); feet(P, 1, 0, 0.12, 0.05, 1, 0.8); feet(P, 2, 0, 0.12, 0.02, 0.2, 0.7); feet(P, 3, 0, 0.16, -0.02, 0.2, 0.7); } P.mouth = 0.9; P.wagAmp = 0.5; P.wagSpeed = 15; },
    dance: function (d, t, P) { const b = t * 9, k = sin(b), H = d.A.H; P.pitch = -1.12; P.by = 0.29 * 0.9 - 0.02 + abs(k) * 0.03; P.bz = -0.2; P.neckP = 0.5; P.hp = 0.5; P.hr = k * 0.22; P.roll = k * 0.12; feet(P, 2, 0, max(0, k) * 0.08, 0.05); feet(P, 3, 0, max(0, -k) * 0.08, 0.05); feet(P, 0, 0.02, H + 0.27 + k * 0.1, 0.02, 0.9, 0.7); feet(P, 1, -0.02, H + 0.27 - k * 0.1, 0.02, 0.9, 0.7); d.D.spin = sin(t * 2.2) * 0.8; P.mouth = 0.9; P.wagAmp = 0.6; P.wagSpeed = 18; },
    flip: function (d, t, P) { const u = t / d.actionDur, k = ease((u - 0.18) / 0.62), h = sin(max(0, min(1, (u - 0.14) / 0.72)) * Math.PI); d.D.hop = h * 1.1; d.D.flip = -k * TAU; if (u < 0.15 || u > 0.88) { P.by = -0.13; P.squash = -0.08; } else { P.air = 1; P.hipP = -0.5; for (let i = 0; i < 4; i++) feet(P, i, 0, 0.15, i < 2 ? -0.05 : 0.12, 0.8, 0.8); } P.mouth = 0.9; P.wagAmp = 0.3; P.wagSpeed = 20; },
    playdead: function (d, t, P) { const u = t / d.actionDur, k = ease(u * 5) - ease((u - 0.8) * 5); lie(d, P); d.D.roll = k * Math.PI * 0.94; d.D.hop = 0.12 * k + 0.1 * sin(min(1, u * 5) * Math.PI); P.air = k > 0.1 ? 1 : 0; if (P.air) { const w = u > 0.45 && u < 0.75 ? sin(t * 16) * 0.03 : 0; feet(P, 0, 0, 0.14 + w, 0.02, 1.2, 1); feet(P, 1, 0, 0.1 - w, 0.04, 1.2, 1); feet(P, 2, -0.05, 0.08, -0.05, 0.4, 1); feet(P, 3, 0.05, 0.1, 0, 0.4, 1); } P.eye = u > 0.12 && u < 0.78 ? 0 : 1; P.mouth = 0.8; P.hp = -0.4 * k; P.wagAmp = u > 0.45 ? 0.4 : 0; P.wagSpeed = 20; },
    bow: function (d, t, P) { const H = d.A.H; P.pitch = 0.5; P.by = -0.13 * H / 0.5; P.hipP = -0.15; P.neckP = -0.45; P.hp = -0.2 + sin(t * 5) * 0.05; P.hr = sin(t * 5) * 0.2; feet(P, 0, -0.03, 0, 0.17, 0.2); feet(P, 1, 0.03, 0, 0.17, 0.2); P.mouth = 0.85; P.wagAmp = 0.8; P.wagSpeed = 19; P.tailLift = 0.3; P.bz = -0.05; },
    shake: function (d, t, P) { const f = min(1, t * 4) * min(1, (d.actionDur - t) * 4), k = sin(t * 36) * f; P.roll = k * 0.22; P.hr = -k * 0.4; P.chY = -k * 0.12; P.eye = 0.05; P.by = -0.05; P.wagAmp = 0.5; P.wagSpeed = 34; P.ear = 0.5 * abs(k); feet(P, 0, -0.04, 0, 0.02); feet(P, 1, 0.04, 0, 0.02); feet(P, 2, -0.05, 0, -0.02); feet(P, 3, 0.05, 0, -0.02); },
    jumpCatch: function (d, t, P) { const u = t / d.actionDur, h = sin(u * Math.PI); d.D.hop = h * 0.95; P.pitch = -0.75 + u * 1.0; P.air = h > 0.1 ? 1 : 0; for (let i = 0; i < 4; i++) feet(P, i, 0, 0.07, i < 2 ? 0.1 : -0.14, 0.7, 0.8); P.mouth = u < 0.5 ? 1 : 0.25; P.hp = -0.3; },
    scratch: function (d, t, P) { sit(d, P); P.roll = -0.22; P.bx = -0.05; P.hr = -0.5; P.hy = 0.35; P.hp += 0.15; P.eye = 0.08; const w = sin(t * 30); feet(P, 3, 0.03, 0.34 + w * 0.04, 0.32 + w * 0.03, -1.6, 0.3); P.mouth = 0.35; P.wagAmp = 0.06; },
    yawn: function (d, t, P) { const u = sin(min(1, t / d.actionDur) * Math.PI); P.neckP = -0.25 * u; P.hp = -0.4 * u; P.mouth = u; P.eye = 1 - u; P.pitch = 0.26 * u; P.by = -0.07 * u; feet(P, 0, 0, 0, 0.14 * u); feet(P, 1, 0, 0, 0.14 * u); P.ear = 0.35 * u; P.bz = -0.04 * u; P.wagAmp = 0.08; },
    sniff: function (d, t, P) { P.pitch = 0.2; P.neckP = 0.75; P.hp = 0.15 + sin(t * 22) * 0.025; P.hy = sin(t * 2.6) * 0.5; P.by = -0.07; feet(P, 0, 0, 0, 0.07); feet(P, 1, 0, 0, -0.02); P.wagAmp = 0.45; P.wagSpeed = 11; P.tailLift = 0.2; },
    chase: function (d, t, P) { d.D.spin = -t * 6.5; gait(d, P, 0.11, 0.09, t * 20, TROT); P.chY = -0.42; P.hy = -0.7; P.roll = -0.1; P.yaw = 0; P.mouth = 0.9; P.wagAmp = 0.7; P.wagSpeed = 20; if (t > d.actionDur - 0.12) d.D.spin = Math.round(d.D.spin / TAU) * TAU; },
    tilt: function (d, t, P) { const u = sin(min(1, t / d.actionDur) * Math.PI); breathe(d, P); P.hr = 0.48 * min(1, u * 1.6) * (d.tiltDir || 1); P.ear = -0.25 * u; P.wagAmp = 0.25; },
    beg: function (d, t, P) { sit(d, P); P.pitch -= 0.5; P.by += 0.08; P.neckP += 0.2; const w = sin(t * 8) * 0.04; feet(P, 0, 0, 0.34 + w, 0.1, 0.7, 0.8); feet(P, 1, 0, 0.34 - w, 0.1, 0.7, 0.8); P.mouth = 0.7; P.wagAmp = 0.5; P.wagSpeed = 15; },
    /* real pet moves: the park corner, saying no, and spitting it out */
    squat: function (d, t, P) { const k = min(1, t * 3) * min(1, max(0, (d.actionDur - t) * 3)); sit(d, P); P.pitch *= 0.72; P.by = -(d.A.H * 0.36) * k; P.neckP = -0.1; P.hp = 0.1 + sin(t * 24) * 0.02 * k; P.hy = sin(t * 1.4) * 0.45; P.eye = 0.45 + 0.4 * abs(sin(t * 1.4)); P.ear = 0.25; P.tailLift = 0.55; P.wagAmp = 0; P.squash = -0.03 * abs(sin(t * 5)) * k; feet(P, 0, 0, 0, 0.0); feet(P, 1, 0, 0, 0.0); feet(P, 2, -0.09, 0, 0.12, -0.3); feet(P, 3, 0.09, 0, 0.12, -0.3); },
    refuse: function (d, t, P) { if (d.hold === 'sit') sit(d, P); const k = min(1, t * 5) * min(1, max(0, (d.actionDur - t) * 4)); P.hy = (d.tiltDir || 1) * 0.95 * k + sin(t * 13) * 0.14 * k; P.hp += -0.28 * k; P.neckP += -0.16 * k; P.bz = -0.07 * k; P.eye = min(P.eye, 1 - 0.78 * k); P.ear = 0.4 * k; P.mouth = 0; P.wagAmp = 0.05; P.mad = 0.35 * k; },
    spit: function (d, t, P) { const u = t / d.actionDur, a = ease(u * 3), b = u > 0.42 ? 1 - ease((u - 0.46) / 0.4) : 0; P.neckP = -0.22 * a * (1 - b) + 0.28 * b; P.hp = -0.2 * a * (1 - b) + 0.18 * b; P.hr = sin(t * 28) * 0.12 * (b > 0 ? b : 0.3); P.eye = 0.12; P.mad = 0.6; P.mouth = b > 0 ? 1 : 0.2; P.tongue = 1.3; P.ear = 0.55; P.bz = -0.06 * a + 0.05 * b; P.squash = 0.03 * a; P.wagAmp = 0.03; if (u > 0.6) d.react('lick', 1, 0.3); },
    faint: function (d, t, P) { lie(d, P); breathe(d, P, 0.03); P.neckP = 0.45; P.hp = 0.16; P.hr = 0.2 + sin(t * 2) * 0.05; P.eye = 0.35; P.ear = 0.4; P.wagAmp = 0.03; P.mouth = 0.12; },
    /* adventure moves */
    ready: function (d, t, P) { const b = sin(d.t * 5); P.by = -0.05 + b * 0.012; P.pitch = 0.05; P.chP = 0.04; P.neckP = -0.12; P.hp = 0.02; feet(P, 0, -0.035, 0, 0.07); feet(P, 1, 0.035, 0, 0.02); feet(P, 2, -0.04, 0, -0.06); feet(P, 3, 0.04, 0, -0.02); P.mad = 0.55; P.mouth = 0.18; P.tongue = 0.2; P.wagAmp = 0.35; P.wagSpeed = 10; P.tailLift = 0.15; P.bx = sin(d.t * 2.5) * 0.02; },
    dash: function (d, t, P) { gait(d, P, 0.28, 0.16, t * 30, GALLOP); const s = sin(t * 30); P.pitch = s * 0.12; P.hipP = -s * 0.25; P.hp = -0.1; P.by = -0.05; P.mad = 0.6; P.mouth = 0.6; P.tailLift = -0.6; P.ear = 0.3; },
    cast: function (d, t, P) { const u = t / d.actionDur; if (u < 0.45) { const k = ease(u / 0.45); P.by = -0.1 * k; P.pitch = -0.2 * k; P.bz = -0.09 * k; P.neckP = -0.3 * k; P.hp = -0.25 * k; P.eye = 1 - 0.6 * k; P.bx = sin(t * 60) * 0.008 * k; } else { const k = 1 - ease((u - 0.55) / 0.45); P.pitch = 0.16 * k; P.bz = 0.14 * k; P.neckP = 0.05; P.hp = -0.1 * k; P.mouth = k; P.tongue = 0.1; d.D.hop = 0.06 * k; } P.mad = 0.8; P.tailLift = 0.3; feet(P, 0, -0.05, 0, 0.09); feet(P, 1, 0.05, 0, 0.05); feet(P, 2, -0.05, 0, -0.08); feet(P, 3, 0.05, 0, -0.05); },
    howl: function (d, t, P) { sit(d, P); const u = min(1, t * 3) * min(1, (d.actionDur - t) * 3); P.neckP = -0.45 * u; P.hp = -0.55 * u; P.mouth = 0.75 * u + sin(t * 20) * 0.04; P.tongue = 0.1; P.eye = 1 - u * 0.95; P.ear = 0.35 * u; P.wagAmp = 0.1; },
    hit: function (d, t, P) { const u = t / d.actionDur, k = sin(min(1, u * 1.2) * Math.PI); P.bz = -0.2 * k; P.pitch = -0.28 * k; P.hr = 0.35 * k; P.hp = -0.2 * k; P.eye = 0.1; P.ear = 0.5 * k; P.mouth = 0.5 * k; P.by = -0.05; d.D.hop = 0.1 * k; for (let i = 0; i < 4; i++) feet(P, i, i % 2 ? 0.04 : -0.04, 0, -0.12 * k); },
    block: function (d, t, P) { P.by = -0.14; P.pitch = 0.04; P.neckP = 0.25; P.hp = 0.05; P.eye = 0.35; P.mad = 0.9; for (let i = 0; i < 4; i++) feet(P, i, i % 2 ? 0.06 : -0.06, 0, i < 2 ? 0.06 : -0.05); },
    dizzy: function (d, t, P) { sit(d, P); const a = t * 3; P.hr = sin(a) * 0.3; P.hp += cos(a) * 0.12; P.roll = sin(a) * 0.08; P.eye = 0.4; P.ear = 0.35; P.mouth = 0.45; P.wagAmp = 0.05; },
    tug: function (d, t, P) { const k = d.tugPull || 0, j = sin(d.t * 26) * 0.012; P.pitch = -0.14 - k * 0.14; P.bz = -0.12 - k * 0.12 + j; P.by = -0.13; P.neckP = 0.35 + k * 0.1; P.hp = -0.1; P.hr = sin(d.t * 9) * 0.14; P.mad = 0.6; P.mouth = 0.2; P.tongue = 0; P.wagAmp = 0.5; P.wagSpeed = 15; for (let i = 0; i < 4; i++) feet(P, i, i % 2 ? 0.05 : -0.05, 0, (i < 2 ? 0.14 : 0.05) + (sin(d.t * 8 + i * 2) > 0.8 ? 0.05 : 0)); },
    leap: function (d, t, P) { const s = min(1, t / 0.5); P.air = 1; P.pitch = -0.3 + s * 0.55; for (let i = 0; i < 4; i++) feet(P, i, 0, 0.09, i < 2 ? 0.12 : -0.16, 0.8, 0.8); P.mouth = 0.9; P.ear = -0.3; P.tailLift = -0.4; },
    stumble: function (d, t, P) { const u = t / d.actionDur; P.pitch = 0.4 * sin(u * Math.PI); P.by = -0.12; P.hp = -0.2; P.hr = sin(t * 18) * 0.25; gait(d, P, 0.18, 0.12, t * 26, TROT); P.eye = 0.2; P.ear = 0.4; },
  };
  const BITS = [['scratch', 1.7], ['yawn', 1.9], ['sniff', 2.3], ['chase', 1.93], ['tilt', 1.5], ['bow', 1.4], ['bark', 0.84], ['tilt', 1.5], ['shake', 0.8], ['paw', 1.5]];

  /* ---------- update ---------- */
  const v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), qb = new Q4(), X = new V3(1, 0, 0), S0 = new V3(), TG = new V3(), E = new V3(), m1 = new T.Matrix4();
  Dog.prototype.update = function (dt) {
    if (window.Flora && this.slot >= 0 && this.root.parent) window.Flora.press(this.slot, this.root.position.x, this.root.position.z, 0.62 * this.growth, this.root.visible ? Math.max(0, 1 - this.root.position.y * 2) : 0);
    this.t += dt; const P = this.P, S = this.S, D = this.D, b = this.b, A = this.A; for (const k of KEYS) P[k] = POSE0[k];
    let t = this.t - this.actionStart;
    if (this.actionDur > 0 && t >= this.actionDur) { const cb = this.onDone; this.play(this.hold, 0); t = 0; if (cb) cb(); }
    if (this.autoIdle && !this.ill && !this.busy() && this.action === 'idle' && this.petting <= 0) {
      this.idleNext -= dt;
      if (this.idleNext <= 0) { this.idleNext = 4.5 + Math.random() * 5; const bit = BITS[Math.floor(Math.random() * BITS.length)]; if (this.mood > 0.35 || bit[0] === 'yawn' || bit[0] === 'scratch') { this.tiltDir = Math.random() < 0.5 ? -1 : 1; this.play(bit[0], bit[1]); if (this.onIdleBit) this.onIdleBit(bit[0]); } }
    }
    let rate = 14, moving = false;
    if (this.move) {
      const mv = this.move, p = this.root.position, dx = mv.x - p.x, dz = mv.z - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.05) { this.move = null; D.hop = 0; if (mv.cb) mv.cb(); }
      else { const step = min(dist, mv.speed * dt); p.x += dx / dist * step; p.z += dz / dist * step; if (dist > 0.12) this.targetYaw = Math.atan2(dx, dz); this.gaitSpeed = mv.speed; moving = true; const run = mv.speed > 3; this.gait += dt * mv.speed * 1.57 / (run ? 0.36 : 0.15) / this.growth; AC[run ? 'run' : 'walk'](this, t, P); rate = 30; const st = Math.floor(this.gait / Math.PI); if (st !== this.stepN) { this.stepN = st; if (this.onStep) this.onStep(st & 1, run); } }
    }
    if (!moving && !this.move) { if (this.action === 'run' || this.action === 'walk') { this.gait += dt * (this.runRate || 15); rate = 30; } (AC[this.action] || AC.idle)(this, t, P); if (/shake|scratch|dash|spin|chase|stumble|bark|happy/.test(this.action)) rate = 30; }
    if (this.petting > 0) { this.petting -= dt; P.eye = 0; P.hr += sin(this.t * 4.5) * 0.16; P.hp -= 0.1; P.wagAmp = 0.8; P.wagSpeed = 21; P.mouth = max(P.mouth, 0.45); P.ear += 0.2; P.roll += 0.04; }
    this.reflex(P, dt);
    this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.2; if (this.blink < 0.13) P.eye = 0;
    const kk = 1 - Math.exp(-dt * rate), ke = 1 - Math.exp(-dt * 26); for (const k of KEYS) S[k] += (P[k] - S[k]) * (k === 'eye' ? ke : kk);

    let dy = this.targetYaw - this.yaw; dy = Math.atan2(sin(dy), cos(dy)); this.yaw += dy * (1 - Math.exp(-dt * 9)); this.root.rotation.y = this.yaw;
    this.rig.rotation.y = D.spin; this.rig.position.y = D.hop * this.growth;
    const lean = moving ? max(-0.25, min(0.25, dy * 0.4)) : 0;

    b.body.position.set(b.body.rest.x + S.bx, b.body.rest.y + S.by, b.body.rest.z + S.bz); b.body.rotation.set(S.pitch + D.flip, S.yaw, S.roll + D.roll - lean);
    b.hips.rotation.set(S.hipP, -S.chY * 0.6, 0); b.chest.rotation.set(S.chP, S.chY, 0); b.neck.rotation.set(S.neckP, S.hy * 0.4, S.hr * 0.25); b.head.rotation.set(S.hp, S.hy * 0.6, S.hr * 0.75);
    const sq = S.squash; b.body.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.3);
    b.jaw.rotation.x = 0.03 + S.mouth * 0.52; this.tongue.scale.z = this.tongueZ * (0.72 + 0.5 * S.mouth * S.tongue); this.tongue.rotation.x = S.mouth * S.tongue * 0.22;
    const lk = this.RA.lick, lp = sin(this.t * 9); this.tongue.rotation.z = lk * lp * 0.5; if (lk > 0.02) { const u = 0.5 + 0.5 * sin(this.t * 9 * 0.5); this.tongue.rotation.x -= lk * (0.35 + u * 0.75); this.tongue.scale.z *= 1 + lk * (0.25 + u * 0.35); } this.tongue.position.x = lk * lp * 0.02;
    [b.body, b.hips, b.chest].forEach(function (o) { o.updateMatrix(); if (o.parent.rm) o.rm.multiplyMatrices(o.parent.rm, o.matrix); else o.rm.copy(o.matrix); });
    b.body.getWorldQuaternion(qb); qb.setFromEuler(b.body.rotation);

    /* foot IK: paws stay planted while the body moves */
    for (let i = 0; i < 4; i++) {
      const L = A.legs[i], n = L.names, par = L.front ? b.chest : b.hips, u = b[n[0]], lo = b[n[1]], an = b[n[2]], pw = b[n[3]], f = 'f' + i, fp = S[f + 'p'];
      S0.copy(u.rest).applyMatrix4(par.rm);
      TG.set(pw.abs.x + S[f + 'x'], pw.abs.y + S[f + 'y'], pw.abs.z + S[f + 'z']);
      if (S.air > 0.01) { v1.copy(TG).sub(b.body.abs).applyMatrix4(b.body.rm); TG.lerp(v1, S.air); }
      q1.setFromAxisAngle(X, fp); q2.copy(qb).multiply(q1); q3.copy(q1).slerp(q2, S.air);
      v1.copy(an.abs).sub(pw.abs).applyQuaternion(q3); TG.add(v1);
      const l1 = u.abs.distanceTo(lo.abs), l2 = lo.abs.distanceTo(an.abs); v1.copy(TG).sub(S0); let d = v1.length(); v1.divideScalar(d || 1); d = max(abs(l1 - l2) + 0.01, min(l1 + l2 - 0.003, d));
      v2.set(0, 0, L.front ? -1 : 1).applyQuaternion(qb); v2.addScaledVector(v1, -v2.dot(v1)).normalize();
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - a * a)); E.copy(S0).addScaledVector(v1, a).addScaledVector(v2, h); TG.copy(S0).addScaledVector(v1, d);
      m1.extractRotation(par.rm); const pq = q1.setFromRotationMatrix(m1).clone();
      v3.copy(lo.abs).sub(u.abs).normalize().applyQuaternion(qb); v4.copy(E).sub(S0).normalize(); q2.setFromUnitVectors(v3, v4).multiply(qb); u.quaternion.copy(pq.invert()).multiply(q2);
      v3.copy(an.abs).sub(lo.abs).normalize().applyQuaternion(q2); v4.copy(TG).sub(E).normalize(); q1.setFromUnitVectors(v3, v4).multiply(q2); lo.quaternion.copy(q2.invert()).multiply(q1);
      an.quaternion.copy(q1.clone().invert()).multiply(q3);
      q1.setFromAxisAngle(X, S[f + 't']); q2.copy(qb).multiply(q1); q1.slerp(q2, S.air); pw.quaternion.copy(q3.invert()).multiply(q1);
    }

    /* tail wave */
    this.wagPhase += dt * S.wagSpeed; const kind = this.look.tail;
    for (let i = 1; i < 5; i++) { const s = sin(this.wagPhase - i * 0.55) * S.wagAmp; b['tail' + i].rotation.set((i === 1 ? 1 : 0.35) * -S.tailLift * (kind === 'curl' ? 0.3 : 0.75), s * 0.35, -s * (kind === 'curl' ? (i === 1 ? 0.6 : 0.15) : kind === 'nub' ? 0.6 : 0.5)); }

    /* ears: springs driven by how the head really moves */
    b.head.getWorldPosition(v1); v2.copy(v1).sub(this.prevHead).divideScalar(max(dt, 0.008)); v3.copy(v2).sub(this.prevVel); this.prevHead.copy(v1); this.prevVel.lerp(v2, 0.6);
    const kick = max(-1.2, min(1.2, v3.y * 0.5)), roll = S.hr, soft = this.look.ears !== 'pointy' && this.look.ears !== 'button';
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const q = i * 2 + j, sx = i ? 1 : -1, tgt = (soft ? S.ear * 0.5 : -S.ear * 0.9) + (soft ? -sx * roll * 0.5 : 0); this.earV[q] += ((tgt - this.earA[q]) * (soft ? 90 : 220) - this.earV[q] * (soft ? 7 : 16)) * min(dt, 0.033) - (soft ? kick * (j ? 5 : 3) : kick * 1.2); this.earA[q] = max(-0.5, min(1.5, this.earA[q] + this.earV[q] * min(dt, 0.033)));
      b['ear' + 'LR'[i] + (j + 1)].rotation.set(soft ? 0 : -S.ear * 0.4 + (sin(this.t * 0.9 + i * 2) > 0.985 ? 0.3 : 0), 0, sx * this.earA[q] * (soft ? 1 : 0.6));
    }
    /* face */
    for (const e of this.eyes) {
      const o = S.eye; (e.gl || (e.gl = e.g.children.filter(function (c) { return c.material && c.material.isMeshBasicMaterial; }))).forEach(function (c) { c.visible = o > 0.45; }); e.up.rotation.x = -0.8 + (1 - o) * 1.16 + S.mad * 0.42; e.lo.rotation.x = 0.96 - (1 - o) * 0.6 - S.mouth * 0.14; e.up.rotation.z = e.side * (-0.16 + S.mad * 0.6);
      e.ball.rotation.set(-this.lookY * 0.16, this.lookX * 0.22 - e.side * 0.14, 0);
    }
    for (const k in this.tick) this.tick[k](this.t, dt);
    if (this.wings) { const f = sin(this.t * 9) * 0.35 + 0.35; this.wings.forEach(function (w) { w.rotation.z = w.userData.side * f; }); }
    const U = this.U; U.uTime.value = this.t; U.uWet.value += (this.wetT - U.uWet.value) * min(1, dt * 3); if (this.lids) { const wk = 1 - U.uWet.value * 0.5; this.lids.forEach(function (q) { q[0].color.copy(q[1]).multiplyScalar(wk); }); } U.uGlow.value += (this.glow - U.uGlow.value) * min(1, dt * 7);
    const T4 = U.uTouch.value; if ((this.touchHold -= dt) < 0) { T4.w *= Math.exp(-dt * 2.6); U.uStroke.value.multiplyScalar(Math.exp(-dt * 2.2)); }
    v4.copy(this.prevVel).multiplyScalar(-0.13); v4.applyAxisAngle(v2.set(0, 1, 0), -this.yaw - D.spin); v4.clampLength(0, 0.7); U.uWind.value.lerp(v4, min(1, dt * 8)); this.updateContact();
  };
  Dog.furMode = FURMODE; Dog.iris = irisTex; window.Dog = Dog;
})();
