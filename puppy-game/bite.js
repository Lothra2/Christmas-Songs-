/* bite.js: food that is really eaten. What is solid loses what the mouth takes, with the marks of the bites, and shows what it has inside.
   A bowl of soup and a glass stay on the plate: what they hold goes down and the pieces go to the mouth one by one.
   window.Bite(model, o) -> { bite(mouth), step(dt), wet(), cup }
   o: { h, r: height and radius, y0, y1: height of the lips at the first and at the last bite, N: how many bites, dog: [x, z] from the food to the dog, inner: [colour, how much] }, all in the units of the room */
(function () {
  'use strict';
  const T = THREE, FAR = 1e3, CREAM = new T.Color(0xffedc8).convertSRGBToLinear();
  const FN = 'uniform vec4 uCut, uGap; varying vec3 vBite;\n' +
    /* round hollows with a sharp edge between them, like a spoon or a mouth leaves */
    'float dent(vec2 p){ float c = cos(uCut.w), s = sin(uCut.w); p = mat2(c, s, -s, c) * p; p += 0.02 * sin(p.yx * 17.0 + uCut.w * 5.0); vec2 q = abs(sin(p * 13.0)); return q.x * q.y; }\n' +
    /* more than zero where the food is gone: over the level uCut.z, or in the gap that opens from the side of the dog to the middle */
    'float eaten(vec3 w){ vec2 p = w.xz - uCut.xy; float d = dent(p); return max(w.y - uCut.z + uGap.w * d, uGap.x + 0.7 * uGap.w * d - length(p - uGap.yz * max(dot(p, uGap.yz), 0.0))); }\n';
  /* behind the skin that is gone one sees the back of the other side: from there it walks towards the eye until the place of the cut */
  const CUT = 'uniform vec4 uIn; vec3 cutN; bool cutAt(inout vec3 P){ vec3 D = normalize(cameraPosition - P); float t = 0.0, u = 0.0; bool hit = false; for (int i = 0; i < 24; i++) { u = t + 0.036; if (eaten(P + D * u) > 0.0) { hit = true; break; } t = u; } if (!hit) return false;\n' +
    'for (int j = 0; j < 5; j++) { float m = (t + u) * 0.5; if (eaten(P + D * m) > 0.0) u = m; else t = m; } P += D * t; float f = eaten(P), e = 0.007; cutN = normalize(vec3(eaten(P + vec3(e, 0.0, 0.0)) - f, eaten(P + vec3(0.0, e, 0.0)) - f, eaten(P + vec3(0.0, 0.0, e)) - f)); return true; }\n';
  const put = function (s, a, b) { if (s.indexOf(a) < 0) console.warn('bite.js: no ' + a); return s.replace(a, function () { return b; }); };
  const points = function (sh) { sh.vertexShader = 'varying vec3 vBite;\n' + put(sh.vertexShader, '#include <project_vertex>', '#include <project_vertex>\nvBite = (modelMatrix * vec4(transformed, 1.0)).xyz;'); };
  function solid(sh) {
    const u = this.userData.bite; sh.uniforms.uCut = u.cut; sh.uniforms.uGap = u.gap; sh.uniforms.uIn = this.userData.inner; points(sh); let f = sh.fragmentShader;
    f = put(f, 'void main() {', FN + CUT + 'void main() {\nif (eaten(vBite) > 0.0) discard; vec3 cutP = vBite; bool inside = !gl_FrontFacing && cutAt(cutP), sun = receiveShadow && !inside;');
    f = put(f, '#include <color_fragment>', '#include <color_fragment>\nif (inside) { vec3 c = cutP * 150.0; diffuseColor.rgb = mix(diffuseColor.rgb, uIn.rgb, uIn.a) * (0.97 - 0.22 * dent(cutP.xz - uCut.xy) + 0.07 * sin(c.x) * sin(c.y) * sin(c.z)); }');
    f = put(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (inside) roughnessFactor = 0.8;');
    f = put(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (inside) { normal = normalize((viewMatrix * vec4(cutN, 0.0)).xyz); geometryNormal = normal; }');
    f = put(f, '#include <lights_fragment_begin>', '#ifdef CLEARCOAT\nif (inside) material.clearcoat = 0.0;\n#endif\n' + T.ShaderChunk.lights_fragment_begin.replace(/receiveShadow/g, 'sun'));
    sh.fragmentShader = f;
  }
  function shade(sh) { const u = this.userData.bite; sh.uniforms.uCut = u.cut; sh.uniforms.uGap = u.gap; points(sh); sh.fragmentShader = put(sh.fragmentShader, 'void main() {', FN + 'void main() {\nif (eaten(vBite) > 0.0) discard;'); }
  const fresh = function () { return { cut: { value: new T.Vector4(0, 0, FAR, 1) }, gap: { value: new T.Vector4(-1, 0, 1, 0.05) } }; };
  function dress(m, u, inner) { const c = inner ? new T.Color(inner[0]).convertSRGBToLinear() : CREAM; m.userData.bite = u; m.userData.inner = { value: new T.Vector4(c.r, c.g, c.b, inner ? inner[1] : 0.5) }; m.onBeforeCompile = solid; if (!m.transparent) m.side = T.DoubleSide; m.needsUpdate = true; return m; }
  function shadow(u) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.userData.bite = u; m.onBeforeCompile = shade; return m; }

  window.Bite = function (model, o) {
    const N = o.N, q = model.userData.pieces ? model : model.children[0], cup = q && q.userData.cup, L = q && q.userData.pieces ? q.userData.pieces.slice() : [], u = fresh(), cut = u.cut.value, gap = u.gap.value, flat = !cup && o.h < o.r * 0.75, at = new T.Vector3(), v = new T.Vector3(), fly = [], X = { cup: cup || null, n: 0 };
    let want = 0, fill = 1, rest = 0;
    /* the pieces next to the dog go first, and the lid of a burger before all */
    L.forEach(function (p) { p.userData.y = p.position.y; }); L.sort(function (a, b) { return b.position.x * o.dog[0] + b.position.z * o.dog[1] - a.position.x * o.dog[0] - a.position.z * o.dog[1]; }); if (q && q.userData.top) L.unshift(q.userData.top); const P = L.length;
    if (cup) { if (cup.tip) { q.position.x -= cup.tip[0]; q.position.z -= cup.tip[1]; } }
    else { const depth = shadow(u), done = new Set(), see = function (m) { if (L.indexOf(m) >= 0) return; if (m.isMesh) { m.customDepthMaterial = depth; if (!done.has(m.material)) { dress(m.material, u, o.inner); done.add(m.material); } } m.children.forEach(see); }; see(model); }
    const take = function (i, m) { fly.push({ o: L.splice(i, 1)[0], t: 0, m: m }); };
    /* mouth: a function that says where the mouth is */
    X.bite = function (mouth) {
      const n = ++X.n, last = n >= N, gone = last ? P : Math.min(P, Math.ceil(P * n / Math.max(1, N - 2)));
      if (cup) want = 1 - n / N;
      else {
        if (n === 1) { model.getWorldPosition(at); cut.set(at.x, at.z, flat ? FAR : at.y + o.h + 0.03, 1); const d = Math.hypot(o.dog[0], o.dog[1]) || 1; gap.set(flat ? 0 : -1, o.dog[0] / d, o.dog[1] / d, flat ? 0.05 : Math.min(0.06, o.h * 0.16)); }
        cut.w = 0.6 + n * 1.7; want = flat ? (last ? o.r * 2 + 1 : o.r * (0.36 + 0.56 * (n - 1) / Math.max(1, N - 2))) : at.y + (last ? -0.1 : o.y0 + (o.y1 - o.y0) * n / (N - 1));
      }
      if (flat && !last) { for (let i = L.length - 1; i >= 0; i--) { L[i].getWorldPosition(v); const x = v.x - cut.x, z = v.z - cut.y, h = Math.max(0, x * gap.y + z * gap.z); if (Math.hypot(x - gap.y * h, z - gap.z * h) < want) take(i, mouth); } } else while (P - L.length < gone) take(0, mouth);
    };
    X.step = function (dt) {
      if (!X.n || X.n >= N && (rest += dt) > 2) return;
      if (cup) { fill += (want - fill) * Math.min(1, dt * 7); cup.set(fill, L); }
      else if (flat) gap.x += (want - gap.x) * Math.min(1, dt * (want > 1 ? 6 : 15));
      else { cut.z += (want - cut.z) * Math.min(1, dt * 15); if (L.length) { v.set(at.x, cut.z, at.z); q.worldToLocal(v); L.forEach(function (p) { if (p !== q.userData.top) p.position.y = Math.min(p.userData.y, v.y - 0.02); }); } }
      for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i], e = Math.min(1, (f.t += dt) / 0.2); if (f.m) { const w = f.m(); v.set(w.x, w.y, w.z); q.worldToLocal(v); f.o.position.lerp(v, Math.min(1, dt * 16)); } f.o.scale.setScalar(Math.max(0.001, (f.s = f.s || f.o.scale.x) * (1 - e * e))); if (e >= 1) { f.o.visible = false; fly.splice(i, 1); } }
    };
    X.jump = function (n, mouth) { for (let i = 0; i < n; i++) { X.bite(mouth); for (let j = 0; j < 40; j++) X.step(0.05); } };
    /* only the liquid is left */
    X.wet = function () { return !!cup && !L.length; };
    return X;
  };
  /* one tiny piece that is always there keeps the shaders ready: the first bite must not stop the picture */
  window.Bite.keep = function () { const u = fresh(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); const o = new T.Mesh(g, dress(window.Icons.kit.m(0xffffff, 0.4), u)); o.customDepthMaterial = shadow(u); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
})();
