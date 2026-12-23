/* worlds.js: shows the sets from sets.js with their baked light (light/*.png), textures, sky, water, wind and sunbeams.
   window.Worlds(scene) returns { show, hide, now, update, tap, route, prefetch } */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, lin = function (c) { return new T.Color(c).convertSRGBToLinear(); };
  let sd = 5; const R = function (a, b) { sd = (sd * 16807) % 2147483647; const t = sd / 2147483647; return a + t * (b - a); };

  /* ---------- tileable textures, painted in light greys and tinted by the material ---------- */
  const N = 512, PAINT = {
    plank: function (x) { for (let r = 0; r < 6; r++) { const y = r * N / 6, off = (r * 197) % N; for (let i = 0; i < 2; i++) { const px = (off + i * N / 2) % N, k = Math.round(R(212, 255)); [px, px - N].forEach(function (q) { x.fillStyle = 'rgb(' + k + ',' + (k - 8) + ',' + (k - 18) + ')'; x.fillRect(q, y, N / 2, N / 6); x.save(); x.beginPath(); x.rect(q, y, N / 2, N / 6); x.clip(); const s0 = sd; for (let j = 0; j < 16; j++) { x.strokeStyle = 'rgba(120,70,30,' + R(0.05, 0.2) + ')'; x.lineWidth = R(0.6, 2.4); const yy = y + R(0, N / 6), w = R(2, 9); x.beginPath(); x.moveTo(q, yy); x.bezierCurveTo(q + 80, yy - w, q + 160, yy + w, q + 256, yy); x.stroke(); } sd = s0; x.restore(); x.fillStyle = 'rgba(80,40,20,.55)'; x.fillRect(q, y, 2.5, N / 6); }); } x.fillStyle = 'rgba(80,40,20,.55)'; x.fillRect(0, y, N, 2.5); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, y + 2.5, N, 1.5); } },
    grain: function (x) { x.fillStyle = '#f4ece2'; x.fillRect(0, 0, N, N); for (let i = 0; i < 90; i++) { const y = R(0, N), w = R(2, 10); x.strokeStyle = 'rgba(110,60,25,' + R(0.03, 0.11) + ')'; x.lineWidth = R(0.8, 3.5); [0, N, -N].forEach(function (o) { x.beginPath(); x.moveTo(0, y + o); x.bezierCurveTo(N * 0.33, y + o - w, N * 0.66, y + o + w, N, y + o); x.stroke(); }); } },
    check: function (x, a, b) { const c = [a || '#ffffff', b || '#ffd57a'], h = N / 2; for (let i = 0; i < 4; i++) { x.fillStyle = c[(i + (i >> 1)) % 2]; x.fillRect((i % 2) * h, (i >> 1) * h, h, h); } grout(x, h, h, 0); for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(150,120,90,.06)'; x.lineWidth = R(1, 5); const a0 = R(0, N), b0 = R(0, N); x.beginPath(); x.moveTo(a0, b0); x.lineTo(a0 + R(-60, 60), b0 + R(-60, 60)); x.stroke(); } },
    check2: function (x) { PAINT.check(x, '#ffffff', '#f7a8d4'); },
    tile: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const k = Math.round(R(232, 255)); x.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'; const px = (c * N / 2 + (r % 2) * N / 4) % N; x.fillRect(px, r * N / 4, N / 2, N / 4); x.fillRect(px - N, r * N / 4, N / 2, N / 4); } for (let r = 0; r < 4; r++) { line(x, 0, r * N / 4, N, 6); for (let c = 0; c < 2; c++) line(x, (c * N / 2 + (r % 2) * N / 4) % N, r * N / 4, 6, N / 4); } },
    hex: function (x) { x.fillStyle = '#cfdfe6'; x.fillRect(0, 0, N, N); const w = N / 4, hh = N / 2 / 2; for (let r = -1; r < 5; r++) for (let c = -1; c < 5; c++) { const cx = c * w + (r & 1) * w / 2, cy = r * hh; const k = Math.round(R(240, 255)); x.fillStyle = (((c + 4) % 4) * 2 + ((r + 4) & 1) + ((r + 4) % 4)) % 7 === 0 ? '#ffc3dc' : 'rgb(' + k + ',' + k + ',' + k + ')'; x.beginPath(); for (let i = 0; i < 6; i++) { const a = TAU / 12 + i * TAU / 6; x.lineTo(cx + Math.cos(a) * w * 0.545, cy + Math.sin(a) * hh * 0.635); } x.fill(); } },
    marble: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(150,140,160,' + R(0.08, 0.28) + ')'; x.lineWidth = R(1, 5); let a = R(0, N), b = R(0, N); x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 6; j++) { a += R(10, 70); b += R(-40, 60); x.lineTo(a, b); } x.stroke(); } },
    plaster: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); speck(x, 700, 'rgba(120,90,60,', 0.022, 5); },
    paw: function (x) { PAINT.plaster(x); [[0.25, 0.25], [0.75, 0.75]].forEach(function (p, i) { x.save(); x.translate(p[0] * N, p[1] * N); x.rotate(i ? 0.35 : -0.35); x.fillStyle = 'rgba(255,255,255,.95)'; x.globalAlpha = 0.9; pw(x, 46); x.restore(); }); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#dfe9e6'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.16; [[0.25, 0.25], [0.75, 0.75]].forEach(function (p, i) { x.save(); x.translate(p[0] * N, p[1] * N); x.rotate(i ? 0.35 : -0.35); x.fillStyle = '#fff'; pw(x, 46); x.restore(); }); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; },
    stars: function (x) { x.fillStyle = '#e2e2ee'; x.fillRect(0, 0, N, N); x.fillStyle = 'rgba(255,246,200,.95)'; [[100, 110, 26], [350, 60, 15], [250, 300, 30], [440, 400, 20], [80, 420, 16], [400, 220, 12]].forEach(function (s) { x.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? s[2] * 0.45 : s[2], a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(s[0] + Math.cos(a) * k, s[1] + Math.sin(a) * k); } x.fill(); }); },
    stripe: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); x.fillStyle = '#ecd3e8'; for (let i = 0; i < 4; i++) x.fillRect(i * N / 4, 0, N / 8, N); speck(x, 500, 'rgba(120,60,90,', 0.03, 10); },
    board: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(i * 128 - 7, 0, i * 128 + 9, 0); g.addColorStop(0, 'rgba(90,60,40,0)'); g.addColorStop(0.45, 'rgba(90,60,40,.5)'); g.addColorStop(1, 'rgba(90,60,40,0)'); x.fillStyle = g; x.fillRect(i * 128 - 7, 0, 16, N); if (!i) { x.save(); x.translate(N, 0); x.fillRect(-7, 0, 7, N); x.restore(); } } },
    glint: function (x) { x.fillStyle = '#d6e8f5'; x.fillRect(0, 0, N, N); [[40, 90, 0.8], [170, 34, 0.55], [300, 60, 0.35]].forEach(function (b) { x.strokeStyle = 'rgba(255,255,255,' + b[2] + ')'; x.lineWidth = b[1] * 0.7; [-N, 0, N].forEach(function (o) { x.beginPath(); x.moveTo(b[0] + o - 60, N + 60); x.lineTo(b[0] + o + N + 60, -60); x.stroke(); }); }); },
    weave: function (x) { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); const s = N / 16; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = (i + j) % 2, g = v ? x.createLinearGradient(i * s, 0, i * s + s, 0) : x.createLinearGradient(0, j * s, 0, j * s + s); g.addColorStop(0, 'rgba(90,60,60,.32)'); g.addColorStop(0.5, 'rgba(90,60,60,0)'); g.addColorStop(1, 'rgba(90,60,60,.32)'); x.fillStyle = g; x.fillRect(i * s, j * s, s, s); } },
    shag: function (x) { x.fillStyle = '#f1ebe4'; x.fillRect(0, 0, N, N); for (let i = 0; i < 5200; i++) { const a = R(0, N), b = R(0, N), t = R(0, TAU), l = R(6, 15), k = R(0, 1) > 0.5; x.strokeStyle = k ? 'rgba(255,255,255,.55)' : 'rgba(120,80,60,.2)'; x.lineWidth = 2; [[0, 0], [N, 0], [0, N], [-N, 0], [0, -N]].forEach(function (o) { x.beginPath(); x.moveTo(a + o[0], b + o[1]); x.lineTo(a + o[0] + Math.cos(t) * l, b + o[1] + Math.sin(t) * l); x.stroke(); }); } },
    wicker: function (x) { x.fillStyle = '#8f7a64'; x.fillRect(0, 0, N, N); const s = N / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = (i + j) % 2, g = v ? x.createLinearGradient(i * s, 0, i * s + s, 0) : x.createLinearGradient(0, j * s, 0, j * s + s); g.addColorStop(0, '#8a745e'); g.addColorStop(0.5, '#fff6e6'); g.addColorStop(1, '#8a745e'); x.fillStyle = g; if (v) x.fillRect(i * s + 6, j * s - 3, s - 12, s + 6); else x.fillRect(i * s - 3, j * s + 6, s + 6, s - 12); } },
    grass: function (x) { x.fillStyle = '#e4eed8'; x.fillRect(0, 0, N, N); for (let i = 0; i < 6500; i++) { const a = R(0, N), b = R(0, N), l = R(5, 16); x.strokeStyle = R(0, 1) > 0.5 ? 'rgba(255,255,220,.4)' : 'rgba(40,90,30,.22)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + R(-5, 5), b - l); x.stroke(); } },
    sand: function (x) { x.fillStyle = '#f6f2ec'; x.fillRect(0, 0, N, N); speck(x, 5200, 'rgba(120,80,40,', 0.2, 1.7); speck(x, 2600, 'rgba(255,255,255,', 0.5, 1.5); for (let i = 0; i < 14; i++) { x.strokeStyle = 'rgba(130,90,50,.07)'; x.lineWidth = 9; const y = i * N / 14; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(N * 0.33, y - 26, N * 0.66, y + 26, N, y); x.stroke(); } },
  };
  function line(x, a, b, w, hh) { x.fillStyle = 'rgba(120,110,120,.3)'; x.fillRect(a - (w < 10 ? w / 2 : 0), b - (hh < 10 ? hh / 2 : 0), w, hh); }
  function grout(x, w, hh) { for (let i = 0; i <= N / w; i++) line(x, i * w, 0, 5, N); for (let i = 0; i <= N / hh; i++) line(x, 0, i * hh, N, 5); }
  function speck(x, n, c, al, r) { for (let i = 0; i < n; i++) { x.fillStyle = c + R(0, al) + ')'; x.beginPath(); x.arc(R(0, N), R(0, N), R(r * 0.4, r), 0, TAU); x.fill(); } }
  function pw(x, r) { x.beginPath(); x.ellipse(0, r * 0.3, r * 0.52, r * 0.42, 0, 0, TAU); x.fill(); [[-0.6, -0.1], [-0.22, -0.5], [0.22, -0.5], [0.6, -0.1]].forEach(function (p) { x.beginPath(); x.ellipse(p[0] * r, p[1] * r, r * 0.17, r * 0.24, p[0] * 0.4, 0, TAU); x.fill(); }); }
  const texs = {};
  function tex(k) { if (texs[k]) return texs[k]; if (!PAINT[k]) return null; const c = document.createElement('canvas'); c.width = c.height = N; PAINT[k](c.getContext('2d')); const mk = function (srgb) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; }; return (texs[k] = [mk(true), mk(false)]); }

  /* ---------- the material: baked light times colour, live reflections, live dog shadows ---------- */
  const U = { uT: { value: 0 }, uMul: { value: new T.Color(1, 1, 1) }, uHaze: { value: new T.Color(0.8, 0.92, 1) }, uHazeK: { value: 0 }, uShade: { value: new T.Color(0.42, 0.36, 0.52) },
    /* the time of day: what is behind the windows, how dark the room was made on purpose, and up to three lamps that are on */
    uOut: { value: new T.Color(1, 1, 1) }, uDim: { value: new T.Color(1, 1, 1) }, uNite: { value: 0 }, uWall: { value: new T.Vector2(-99, -99) }, uLamp: { value: [new T.Vector4(0, 9, 0, 0), new T.Vector4(0, 9, 0, 0), new T.Vector4(0, 9, 0, 0)] }, uLampC: { value: new T.Color(0, 0, 0) } };
  const LAMPLIGHT = 'uniform vec4 uLamp[3]; uniform vec3 uLampC; vec3 lamps(vec3 w, vec3 n){ if (uLampC.r <= 0.0) return vec3(0.0); float s = 0.0; for (int i = 0; i < 3; i++) { vec3 d = uLamp[i].xyz - w; float q = length(d); s += uLamp[i].w * (0.4 + 0.6 * max(0.0, dot(n, d / q))) / (1.0 + q * q * 0.3); } return uLampC * s; }';
  window.LAMPLIGHT = LAMPLIGHT;
  /* the light of a set is painted in, so its shaders skip the lamps of the scene and keep only the soft reflections */
  const NOLAMPS = 'GeometricContext geometry; geometry.position = - vViewPosition; geometry.normal = normal; geometry.viewDir = normalize( vViewPosition ); vec3 iblIrradiance = vec3( 0.0 ), irradiance = vec3( 0.0 ), radiance = vec3( 0.0 ), clearcoatRadiance = vec3( 0.0 );';
  window.NOLAMPS = NOLAMPS;
  const mats = {};
  function material(k) {
    if (mats[k]) return mats[k]; const d = window.SET_MATS[k], tx = d[3] && tex(d[3]), glow = d[6] || 0;
    const m = new T.MeshStandardMaterial({ color: lin(d[0]), roughness: d[1], metalness: d[2] || 0, map: tx ? tx[0] : null, bumpMap: tx && d[5] ? tx[1] : null, bumpScale: (d[5] || 0) * 0.5, side: /leaf|blade|cloth|velvet|blossom|autumn|Blade|nightHill|nightLawn/.test(k) ? T.DoubleSide : T.FrontSide });
    m.envMapIntensity = d[2] ? 1.25 : 0.55;
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U); s.uniforms.uGlow = { value: glow };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bake; attribute float sway; varying vec3 vBake, vWp; uniform float uT;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake * bake * 2.0; { float ph = position.x * 0.8 + position.z * 0.6; float g = sin(uT * 1.6 + ph) + 0.5 * sin(uT * 3.7 + ph * 2.3); transformed.x += g * 0.035 * sway; transformed.z += cos(uT * 1.3 + ph) * 0.02 * sway; transformed.y += sin(uT * 2.9 + ph * 3.0) * 0.008 * sway; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake, vWp; uniform vec3 uMul, uOut, uDim, uHaze, uShade; uniform vec2 uWall; uniform float uHazeK, uGlow, uNite;' + LAMPLIGHT).replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <lights_fragment_begin>', NOLAMPS)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float sh = getShadowMask(); float ot = max(step(vWp.x, uWall.x), step(vWp.z, uWall.y)); vec3 mu = mix(uMul, uOut, ot); vec3 lit = (vBake * mu + lamps(vWp, inverseTransformDirection(normal, viewMatrix)) * (0.35 + 0.65 * min(1.0, dot(vBake, vec3(0.6))))) * mix(uShade, vec3(1.0), sh); float lum = clamp(dot(vBake, vec3(0.33)), 0.0, 1.0); reflectedLight.directDiffuse = vec3(0.0); reflectedLight.indirectDiffuse = material.diffuseColor * lit; reflectedLight.directSpecular = vec3(0.0); reflectedLight.indirectSpecular *= (0.25 + 0.75 * lum) * mu; if (uGlow > 0.0) { reflectedLight.indirectDiffuse = diffuseColor.rgb * (0.8 + uGlow * 0.35); reflectedLight.indirectSpecular = vec3(0.0); } }')
        .replace('#include <tonemapping_fragment>', 'if (uGlow < 0.5) { float nk = uNite * max(step(vWp.x, uWall.x), step(vWp.z, uWall.y)); gl_FragColor.rgb = mix(gl_FragColor.rgb, dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)) * vec3(0.55, 0.85, 1.7), nk * 0.45); }\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze * uDim, uHazeK * smoothstep(13.0, 62.0, length(vViewPosition)));\n#include <tonemapping_fragment>');
    };
    const lawn = k === 'lawn' || k === 'nightLawn' || /^hill|nightHill/.test(k); if (lawn) { const was = m.onBeforeCompile; m.onBeforeCompile = function (s) { was(s); s.uniforms.uNear = { value: /awn$/.test(k) ? 1 : 0 };
      s.vertexShader = s.vertexShader.replace('varying vec3 vBake, vWp;', 'varying vec3 vBake, vWp; varying vec3 vW;').replace('vBake = bake', 'vW = position; vBake = bake');
      s.fragmentShader = s.fragmentShader.replace('varying vec3 vBake, vWp;', 'varying vec3 vBake, vWp; varying vec3 vW; uniform float uNear; float lh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ln(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ float d = length(vViewPosition), p = ln(vW.xz * 0.35) * 0.55 + ln(vW.xz * 1.3 + 7.0) * 0.45, tu = ln(vW.xz * 9.0) * 0.6 + ln(vW.xz * 23.0) * 0.4; diffuseColor.rgb *= mix(vec3(0.72, 0.86, 0.7), vec3(1.16, 1.06, 0.82), p) * (1.0 + (tu - 0.5) * 0.35 * smoothstep(40.0, 8.0, d)); diffuseColor.rgb *= mix(1.0, 0.5, uNear * smoothstep(13.0, 7.5, d)); }'); }; }
    m.customProgramCacheKey = function () { return 'baked' + (glow ? 1 : 0) + (lawn ? 'L' : ''); };
    return (mats[k] = m);
  }

  /* ---------- skies ---------- */
  const DOMES = { day: ['#3f9df2', '#8fd0ff', '#e6f7ff', 0], beach: ['#2f9bef', '#7fd2ff', '#fff3dc', 0], night: ['#121a4e', '#26307e', '#4d4da6', 1], aurora: ['#0a1240', '#142a66', '#2b6f8e', 2], dusk: ['#32206e', '#8a3f9e', '#ff9f86', 1] };
  const domeU = { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, uK: { value: 0 }, uT: U.uT, uSun: { value: new T.Vector3(0, 1, 0) }, uDim: U.uDim, uDay: { value: 1 }, uOrb: { value: new T.Vector4(0, 1, 0, 0) }, uMoon: { value: 0 } };
  const dome = new T.Mesh(new T.SphereGeometry(80, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: domeU, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 a, b, c, uSun, uDim; uniform vec4 uOrb; uniform float uK, uT, uDay, uMoon;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 n = normalize(d); float y = max(0.0, n.y); vec3 k = mix(c, b, smoothstep(0.0, 0.22, y)); k = mix(k, a, smoothstep(0.18, 0.75, y));
        { float s = max(0.0, dot(n, uSun)); k += uDay * vec3(1.0, 0.85, 0.55) * (pow(s, 24.0) * 0.22 + pow(s, 700.0) * 2.0); }
        if (uK > 0.01) { vec2 q = vec2(atan(n.x, -n.z) * 26.0, n.y * 30.0); vec2 id = floor(q), f = fract(q) - 0.5; float r = h(id); vec2 o = vec2(h(id + 3.1), h(id + 7.7)) * 0.6 - 0.3; float st = step(0.62, r) * smoothstep(0.13 * (0.4 + r * 0.6), 0.0, length(f - o)); k += st * vec3(0.95, 0.97, 1.0) * (0.55 + 0.45 * sin(uT * (1.0 + r * 3.0) + r * 40.0)) * smoothstep(0.03, 0.2, y) * min(1.0, uK); }
        if (uOrb.w > 0.01) { vec3 o = normalize(uOrb.xyz); float s = max(0.0, dot(n, o)); vec3 q = n - o; float m = smoothstep(0.99885, 0.99905, s), cr = ns(q.xy * 46.0 + 3.0) * 0.6 + ns(q.xy * 100.0) * 0.4; vec3 moon = vec3(1.0, 0.97, 0.86) * (0.84 + 0.22 * cr), sun = vec3(1.7, 1.05, 0.5); vec3 hal = mix(vec3(1.0, 0.5, 0.2) * (pow(s, 14.0) * 0.55 + pow(s, 160.0) * 0.6), vec3(0.42, 0.52, 0.95) * (pow(s, 60.0) * 0.28 + pow(s, 700.0) * 0.5), uMoon); k = mix(k, mix(sun, moon, uMoon), m * uOrb.w) + hal * uOrb.w * (1.0 - m); }
        if (uK > 1.5) { float x = atan(n.x, -n.z); for (int i = 0; i < 3; i++) { float fi = float(i); float w = 0.075 + fi * 0.045 + 0.03 * sin(x * 2.3 + uT * 0.13 + fi * 2.0) + 0.03 * ns(vec2(x * 4.0 + fi * 9.0, uT * 0.15)); float t = (y - w) / 0.24; float band = step(0.0, t) * exp(-t * 4.5) * smoothstep(0.0, 0.07, t); float ray = 0.45 + 0.75 * ns(vec2(x * 24.0 + fi * 31.0, uT * 0.5)); k += band * ray * mix(vec3(0.15, 1.0, 0.65), vec3(0.65, 0.3, 1.0), clamp(t * 1.8 + fi * 0.2, 0.0, 1.0)) * 0.95; } }
        gl_FragColor = vec4(k * uDim, 1.0);
        #include <encodings_fragment>
      }` }));
  dome.renderOrder = 90; /* after everything solid, so it only paints the pixels that are still empty */ dome.frustumCulled = false;

  /* ---------- water ---------- */
  function water(sea) {
    const g = sea ? new T.PlaneGeometry(130, 80, 60, 60) : new T.CircleGeometry(1, 40), u = { uT: U.uT, uMul: U.uMul, uSea: { value: sea ? 1 : 0 } };
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 w; uniform float uT, uSea; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); if (uSea > 0.5) { p.y += sin(p.x * 0.5 + uT) * 0.03 + sin(p.z * 0.8 - uT * 1.2) * 0.035; } w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w; uniform float uT, uSea; uniform vec3 uMul;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float f2(vec2 p){ return ns(p) * 0.6 + ns(p * 2.3 + 4.0) * 0.4; }
        void main(){ vec2 p = w.xz * (uSea > 0.5 ? 0.9 : 2.2); float e = 0.15; vec2 o = vec2(uT * 0.25, uT * 0.4); float a = f2(p + o) + f2(p * 1.3 - o); float dx = f2(p + vec2(e, 0) + o) + f2((p + vec2(e, 0)) * 1.3 - o) - a, dz = f2(p + vec2(0, e) + o) + f2((p + vec2(0, e)) * 1.3 - o) - a;
          vec3 n = normalize(vec3(-dx * 1.3, 1.0, -dz * 1.3)), v = normalize(cameraPosition - w); float fr = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(n, v)), 4.0);
          float d = uSea > 0.5 ? (-6.2 + sin(w.x * 0.3) * 0.7) - w.z : 9.0; vec3 deep = uSea > 0.5 ? vec3(0.0, 0.26, 0.5) : vec3(0.02, 0.28, 0.38), shal = vec3(0.1, 0.72, 0.72); vec3 k = mix(shal, deep, smoothstep(1.0, 17.0, d)) ; k = mix(k, vec3(0.55, 0.83, 1.0), fr * 0.75);
          float sp = pow(max(0.0, dot(reflect(-normalize(vec3(-0.35, 0.6, -0.7)), n), v)), 60.0); k += vec3(1.0, 0.95, 0.8) * sp * 1.3; float al = 0.9;
          if (uSea > 0.5) { float tide = sin(uT * 0.7) * 0.32; float edge = d - 0.75 - tide + (f2(w.xz * 1.4 + uT * 0.12) - 0.5) * 0.7; al = smoothstep(0.0, 0.5, edge) * 0.92; float fo = smoothstep(0.75, 0.0, edge) * smoothstep(-0.05, 0.12, edge); float l2 = abs(fract(d * 0.22 + uT * 0.09 + ns(w.xz * 0.5) * 0.4) - 0.5); fo += smoothstep(0.075, 0.0, l2) * smoothstep(9.0, 1.5, d) * smoothstep(0.35, 0.7, f2(w.xz * 2.4)) * 0.85; k = mix(k, vec3(1.0), clamp(fo, 0.0, 1.0)); al = max(al, clamp(fo, 0.0, 1.0)); }
          gl_FragColor = vec4(k * uMul, al);
          #include <encodings_fragment>
        }` }));
    m.rotation.x = -Math.PI / 2; if (sea) m.position.set(0, -0.13, -44.5); else { m.position.set(4.6, -0.13, -8.6); m.scale.set(3.0, 1.75, 1); } m.renderOrder = 1; return m;
  }

  /* ---------- sunbeams from a window ---------- */
  const beamTex = (function () { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); x.globalCompositeOperation = 'destination-in'; const e = x.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.25, '#000'); e.addColorStop(0.75, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = e; x.fillRect(0, 0, 64, 128); return new T.CanvasTexture(c); })();
  function beams(a, b, up, dir, len) {
    const g = new T.Group(), m = new T.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, color: 0xffe2a8, opacity: 0.1 }), D = new T.Vector3(-dir[0], -dir[1], -dir[2]).normalize().multiplyScalar(len);
    for (let i = 0; i < 6; i++) { const y = (i + 0.5) / 6 * up, P = [[a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]]], gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute([].concat(P[0], P[1], [P[0][0] + D.x, P[0][1] + D.y, P[0][2] + D.z], [P[1][0] + D.x, P[1][1] + D.y, P[1][2] + D.z]), 3)); gg.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); gg.setIndex([0, 1, 3, 0, 3, 2]); const q = new T.Mesh(gg, m); q.renderOrder = 3; g.add(q); }
    return g;
  }
  const BEAMS = { living: [[-4.95, 1.4, -2.4], [-4.95, 1.4, 0.6], 2.4, 5.2], shelter: [[-4.95, 1.45, -2.3], [-4.95, 1.45, 0.8], 2.3, 5.2], kitchen: [[1.05, 2.0, -4.2], [3.15, 2.0, -4.2], 1.7, 4.8], bath: [[-0.85, 1.75, -4.2], [0.85, 1.75, -4.2], 1.8, 4.2] };

  const haloU = { uH: { value: 400 }, uT: U.uT, uOn: { value: 0.55 } };
  /* ---------- the time of day ---------- */
  const HOUR = {
    day: { dome: null, open: [1, 1, 1], room: [1, 1, 1], out: [1, 1, 1], bed: [4.6, 3.7, 2.5], lamp: 0 },
    dusk: { dome: ['#3a55b8', '#d9809f', '#ffb873'], open: [0.86, 0.5, 0.44], room: [0.62, 0.42, 0.36], out: [0.9, 0.5, 0.4], bed: [2.5, 1.35, 1.0], lamp: 0.5 },
    night: { dome: ['#0b1240', '#1f2c78', '#4456ad'], open: [0.075, 0.12, 0.34], room: [0.075, 0.08, 0.2], out: [0.035, 0.06, 0.18], bed: [1, 1, 1], lamp: 1 },
  };
  const LAMPS = { living: [[-2.45, 2.25, -3.3, 2.0], [0.4, 3.4, 0.9, 0.9]], kitchen: [[-1.9, 3.1, -1.6, 1.25], [1.9, 3.1, -1.6, 1.25]], bath: [[0, 3.4, -1.0, 1.9]], salon: [[-2.05, 2.6, -3.4, 0.7], [2.05, 2.6, -3.4, 0.7], [0, 3.6, 0.5, 0.6]], shelter: [[0, 3.6, 0, 1.1]], clinic: [[-1.7, 3.45, -1.1, 0.9], [1.7, 3.45, -1.1, 0.9]], bedroom: [], park: [[2.0, 2.7, -5.6, 1.9]] };
  /* ================= */
  window.Worlds = function (scene) {
    const cache = {}, imgs = {}; let now = null, quality = 1; const C1 = function () { return new T.Color(1, 1, 1); }, dimTo = C1(), base = C1(), outB = C1(), sky = { dusk: 0, night: 0 }, sw = { v: 0 }, tc = C1();
    scene.add(dome); dome.visible = false;
    function light(name) { return imgs[name] || (imgs[name] = new Promise(function (res) { const i = new Image(); i.onload = function () { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); try { res(x.getImageData(0, 0, i.width, i.height).data); } catch (e) { res(null); } }; i.onerror = function () { res(null); }; i.src = (window.LIGHT_PATH || 'light/') + name + '.png'; })); }
    function build(name) {
      if (cache[name]) return cache[name]; const s = window.buildSet(name), g = new T.Group(), w = cache[name] = { name: name, def: s.def, group: g, dyn: {}, taps: s.taps, blocks: s.blocks, pics: [], bake: [], hop: {} }; w.flora = window.Flora ? window.Flora.grow(s, U) : null; if (w.flora) { g.add(w.flora.group); w.flora.quality(quality); }
      s.parts.forEach(function (p) {
        const n = p.pos.length / 3, geo = new T.BufferGeometry(), nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(p.nor[i * 3 + k] * 127);
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(p.pos), 3)); geo.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(nn, 4), 3, 0, true)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.uv), 2)); const b = new Uint8Array(n * 4).fill(180); geo.setAttribute('bake', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(b, 4), 3, 0, true)); geo.setAttribute('sway', new T.BufferAttribute(new Float32Array(p.sway), 1)); geo.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 1));
        const m = new T.Mesh(geo, material(p.mat)); m.receiveShadow = true; if (p.mat === 'glowMoon') (w.moon = w.moon || []).push(m); w.bake.push({ a: geo.attributes.bake.data, start: p.start, n: n });
        if (p.dyn) { let d = w.dyn[p.dyn]; if (!d) { d = w.dyn[p.dyn] = new T.Group(); const o = s.dyn[p.dyn]; d.position.set(o[0], o[1], o[2]); d.userData.home = d.position.clone(); g.add(d); } d.add(m); } else g.add(m);
      });
      s.pics.forEach(function (p) { const m = new T.Mesh(new T.PlaneGeometry(p[3], p[3]), new T.MeshBasicMaterial({ color: 0xdff2ff })); m.position.set(p[0], p[1], p[2]); g.add(m); w.pics.push(m); });
      if (s.halos.length) { const P = [], C = [], Z = []; s.halos.forEach(function (h) { const c = lin(window.SET_MATS[h[4]][0]); P.push(h[0], h[1], h[2]); C.push(c.r, c.g, c.b); Z.push(h[3] * (h[3] > 0.4 ? 4.5 : h[3] > 0.1 ? 8 : 6)); }); const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); hg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); hg.setAttribute('sz', new T.Float32BufferAttribute(Z, 1));
        const hm = new T.Points(hg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, uniforms: haloU, vertexShader: 'attribute float sz; varying vec3 c; uniform float uH, uT, uOn; void main(){ c = color * uOn * (0.85 + 0.15 * sin(uT * 1.7 + position.x * 5.0 + position.y * 9.0)); vec4 p = modelViewMatrix * vec4(position, 1.0); p.xyz *= 0.985; gl_Position = projectionMatrix * p; gl_PointSize = sz * uH * projectionMatrix[1][1] / -p.z; }', fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); gl_FragColor = vec4(c * a * a * 0.55, 1.0); }' })); hm.renderOrder = 4; hm.frustumCulled = false; g.add(hm); }
      if (name === 'beach') g.add(water(true)); if (name === 'park') g.add(water(false));
      const b = BEAMS[name]; if (b) { const o = beams(b[0], b[1], b[2], s.def.sun, b[3]); w.beam = o.children[0]; g.add(o); }
      w.count = s.count; w.ready = light(name).then(function (d) { const e = d ? d.length - 4 : 0; if (!d || (d[e] << 16 | d[e + 1] << 8 | d[e + 2]) !== w.count) return; w.bake.forEach(function (q) { const o = q.a.array; for (let i = 0; i < q.n * 4; i++) o[i] = d[q.start * 4 + i]; q.a.needsUpdate = true; }); if (w.flora) w.flora.bake(w.bake); });
      return w;
    }
    /* mixes the hour into the light of the place that is showing. The village under the aurora and the arena keep their own sky */
    function paint(snap) {
      if (!now) return; const d = now.def, own = /arena|sky/.test(now.name), n = own ? 0 : sky.night, u = own ? 0 : sky.dusk * (1 - sky.night), dy = 1 - n - u, D = own ? DOMES[d.dome] : DOMES[d.dome === 'beach' ? 'beach' : 'day'], key = own ? null : d.open ? 'open' : now.name === 'bedroom' ? 'bed' : 'room';
      const mix = function (c, f) { c.setRGB(0, 0, 0); [['day', dy], ['dusk', u], ['night', n]].forEach(function (q) { const v = f(HOUR[q[0]]); if (Array.isArray(v)) { c.r += v[0] * q[1]; c.g += v[1] * q[1]; c.b += v[2] * q[1]; } else { c.r += v.r * q[1]; c.g += v.g * q[1]; c.b += v.b * q[1]; } }); return c; };
      ['a', 'b', 'c'].forEach(function (k, i) { mix(domeU[k].value, function (h) { return lin(h.dome ? h.dome[i] : D[i]); }); }); U.uHaze.value.copy(domeU.c.value);
      if (own) { base.setRGB(1, 1, 1); outB.setRGB(1, 1, 1); } else { mix(base, function (h) { return h[key]; }); mix(outB, function (h) { return d.open ? h.open : h.out; }); if (now.name === 'bedroom') outB.setRGB(1 + dy * 3.2 + u * 3, 1 + dy * 3.9 + u, 1 - dy * 0.35 - u * 0.2); }
      domeU.uK.value = own ? D[3] : n; domeU.uDay.value = own ? (D[3] ? 0 : 1) : dy; const moon = n > u; domeU.uMoon.value = moon ? 1 : 0; if (moon) domeU.uOrb.value.set(0.13, 0.215, -1, own || now.name === 'bedroom' ? 0 : Math.min(1, n * 1.4 - 0.4)); else domeU.uOrb.value.set(-0.42, 0.13, -1, own ? 0 : u);
      U.uWall.value.set(d.open ? 999 : -5.06, d.open ? 999 : -4.36); U.uNite.value = own || now.name === 'bedroom' ? 0 : n; const L = LAMPS[now.name] || [], on = HOUR.dusk.lamp * u + HOUR.night.lamp * n; U.uLamp.value.forEach(function (v, i) { const q = L[i]; if (q) v.set(q[0], q[1], q[2], q[3]); else v.set(0, 9, 0, 0); }); sw.v = L.length && !own ? on : 0; haloU.uOn.value = own || now.name === 'bedroom' ? 1 : 0.55 + 0.75 * on; if (now.beam) { now.beam.material.opacity = 0.1 * dy + 0.13 * u + 0.05 * n; now.beam.material.color.set(n > 0.5 ? 0x9fb8ff : u > 0.3 ? 0xffa566 : 0xffe2a8); }
      if (now.moon) now.moon.forEach(function (m) { m.visible = n > 0.5; }); if (snap) { U.uMul.value.copy(base).multiply(dimTo); U.uOut.value.copy(outB).multiply(dimTo); U.uDim.value.copy(dimTo); U.uLampC.value.setRGB(1.0, 0.68, 0.38).multiplyScalar(sw.v).multiply(dimTo); }
    }
    const API = {
      /* k: { dusk, night }, both from 0 to 1 */
      sky: function (k, snap) { sky.dusk = k.dusk; sky.night = k.night; paint(snap); }, hour: function () { return sky; },
      show: function (name) {
        const w = build(name); if (now === w) return w; if (now) scene.remove(now.group); now = w; scene.add(w.group); dome.visible = true; const D = DOMES[w.def.dome]; domeU.uSun.value.set(w.def.sun[0], w.def.sun[1], w.def.sun[2]).normalize(); void D;
        U.uHazeK.value = w.def.open ? (name === 'arena' ? 0.25 : 0.62) : 0.3; U.uShade.value.setRGB(0.42, 0.36, 0.52); if (w.def.dome === 'night' || w.def.dome === 'aurora') U.uShade.value.setRGB(0.4, 0.4, 0.55); paint(true); return w;
      },
      quality: function (q) { quality = q; for (const k in cache) if (cache[k].flora) cache[k].flora.quality(q); },
      height: function (px) { haloU.uH.value = px / 2; },
      hide: function () { if (now) scene.remove(now.group); now = null; dome.visible = false; },
      now: function () { return now; }, build: build,
      prefetch: function (names) { names.forEach(light); },
      dim: function (r, g, b, snap) { dimTo.setRGB(r, g, b); if (snap) paint(true); },
      hop: function (id) { if (now && now.dyn[id]) now.hop[id] = 0; },
      update: function (dt, t, camera) {
        if (now && now.flora && camera) now.flora.cull(camera);
        U.uT.value = t; { const k = Math.min(1, dt * 3); U.uMul.value.lerp(tc.copy(base).multiply(dimTo), k); U.uOut.value.lerp(tc.copy(outB).multiply(dimTo), k); U.uDim.value.lerp(dimTo, k); U.uLampC.value.lerp(tc.setRGB(1.0, 0.68, 0.38).multiplyScalar(sw.v).multiply(dimTo), k); } if (!now) return; const d = now.dyn;
        ['c1', 'c2', 'c3'].forEach(function (k, i) { const c = d[k]; if (c) c.position.x = c.userData.home.x + Math.sin(t * 0.02 + i * 2) * 5; });
        if (d.duckA) { [d.duckA, d.duckB].forEach(function (q, i) { const a = t * (0.16 + i * 0.05) + i * 2.5; q.position.set(4.6 + Math.cos(a) * (1.6 - i * 0.5), -0.12 + Math.sin(t * 2 + i) * 0.02, -8.6 + Math.sin(a) * 0.8); q.rotation.y = -a - 0.4; }); }
        if (d.boat) { d.boat.position.x = 6 + Math.sin(t * 0.05) * 7; d.boat.rotation.z = Math.sin(t * 0.8) * 0.05; } if (d.mob) d.mob.rotation.y = t * 0.35; if (d.trophy) d.trophy.rotation.y = Math.sin(t * 0.6) * 0.5;
        for (const k in now.hop) { const q = d[k], u = now.hop[k] += dt; const e = Math.max(0, 1 - u / 1.5); q.position.y = q.userData.home.y + Math.abs(Math.sin(u * 7)) * 0.75 * e * e; q.rotation.z = u * 4 * e; if (u > 1.5) { q.position.copy(q.userData.home); delete now.hop[k]; } }
      },
      /* nearest thing under a ray that answers to a tap */
      tap: function (ray) { if (!now) return null; let best = null, bd = 1e9; const s = new T.Sphere(), p = new T.Vector3(); now.taps.forEach(function (q) { s.center.set(q.x, q.y, q.z); s.radius = q.r; if (ray.intersectSphere(s, p)) { const d = p.distanceTo(ray.origin); if (d < bd) { bd = d; best = q; } } }); return best; },
      /* how much room there is around a place: less than nothing inside the furniture or outside */
      space: function (x, z) { if (!now) return 9; const B = now.def.bounds; let m = Math.min(x - B[0], B[1] - x, z - B[2], B[3] - z); now.blocks.concat(now.extra || []).forEach(function (c) { m = Math.min(m, Math.hypot(x - c[0], z - c[1]) - c[2]); }); return m; },
      /* a walk from a to b that goes around the furniture and never leaves the place. A straight line when it is free, else the shortest way on a grid with its corners cut */
      route: function (ax, az, bx, bz, pad) {
        if (!now) return [[bx, bz]]; const B = now.def.bounds, bl = now.blocks.concat(now.extra || []), S = 0.2, nx = Math.floor((B[1] - B[0]) / S) + 1, nz = Math.floor((B[3] - B[2]) / S) + 1;
        const room = function (x, z) { let m = 9; for (let i = 0; i < bl.length; i++) m = Math.min(m, Math.hypot(x - bl[i][0], z - bl[i][1]) - bl[i][2]); return m; }, inn = function (x, z) { return x >= B[0] && x <= B[1] && z >= B[2] && z <= B[3]; };
        const X = function (n) { return B[0] + n % nx * S; }, Z = function (n) { return B[2] + (n / nx | 0) * S; }, near = function (x, z) { let b = -1, bd = 1e9; for (let n = 0; n < nx * nz; n++) if (ok[n]) { const d = Math.hypot(X(n) - x, Z(n) - z); if (d < bd) { bd = d; b = n; } } return b; };
        /* a dog that already stands close to something may walk away from it, not deeper into it */
        const free = function (x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1; for (let i = 0; i < bl.length; i++) { const c = bl[i], t = Math.max(0, Math.min(1, ((c[0] - x0) * dx + (c[1] - z0) * dz) / L)); if (Math.hypot(x0 + dx * t - c[0], z0 + dz * t - c[1]) < Math.min(c[2] + pad * 0.85, Math.hypot(x0 - c[0], z0 - c[1])) - 0.02) return false; } return true; };
        bx = Math.max(B[0], Math.min(B[1], bx)); bz = Math.max(B[2], Math.min(B[3], bz));
        for (let i = 0; i < 3; i++) bl.forEach(function (c) { const dx = bx - c[0], dz = bz - c[1], r = c[2] + pad, l = Math.hypot(dx, dz) || 1; if (l < r) { bx = c[0] + (l < 0.01 ? 0 : dx / l) * r; bz = c[1] + (l < 0.01 ? 1 : dz / l) * r; } });
        const good = inn(bx, bz) && room(bx, bz) >= pad * 0.85; if (good && free(ax, az, bx, bz)) return [[bx, bz]];
        const ok = new Uint8Array(nx * nz); for (let n = 0; n < ok.length; n++) ok[n] = room(X(n), Z(n)) >= pad * 0.9 ? 1 : 0;
        const goal = near(bx, bz), from = near(ax, az); if (goal < 0) return [[ax, az]]; if (!good) { bx = X(goal); bz = Z(goal); }
        const cost = new Float32Array(ok.length).fill(1e9), prev = new Int32Array(ok.length).fill(-1), open = [from], h = function (n) { return Math.hypot(X(n) - bx, Z(n) - bz); }; let best = from; cost[from] = 0;
        while (open.length) {
          let k = 0; for (let i = 1; i < open.length; i++) if (cost[open[i]] + h(open[i]) < cost[open[k]] + h(open[k])) k = i; const n = open[k]; open[k] = open[open.length - 1]; open.pop(); if (h(n) < h(best)) best = n; if (n === goal) break; const i = n % nx, j = n / nx | 0;
          for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const m = (j + b) * nx + i + a; if ((!a && !b) || i + a < 0 || i + a >= nx || j + b < 0 || j + b >= nz || !ok[m]) continue; const c = cost[n] + (a && b ? 1.414 : 1) * S; if (c < cost[m] - 1e-4) { if (cost[m] > 1e8 || open.indexOf(m) < 0) open.push(m); cost[m] = c; prev[m] = n; } }
        }
        const pts = []; for (let n = best; n >= 0; n = prev[n]) pts.unshift([X(n), Z(n)]); pts.unshift([ax, az]); if (best === goal) pts.push([bx, bz]);
        const out = []; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !free(pts[i][0], pts[i][1], pts[j][0], pts[j][1])) j--; out.push(pts[j]); i = j; } return out;
      },
    };
    return API;
  };
})();
