/* postfx.js: the camera. Depth of field, glow and film colour on top of the 3D scene.
   window.PostFX(renderer) returns { render(scene, camera, dt, want), level(n), size() }
   want = { focus: metres to the subject, blur: 0..1, glow: 0..1, tone: [warmth, contrast, saturation] }
   levels: 0 everything, 1 no depth of field, 2 only colour. Every device is tested once: if it can not read depth it simply skips the blur. */
(function () {
  'use strict';
  const T = THREE;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const DEPTH = 'uniform sampler2D tDepth; uniform vec2 uNF; float viewZ(vec2 p){ float d = texture2D(tDepth, p).x; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); } uniform vec3 uFocus; float coc(float z){ return smoothstep(uFocus.x, uFocus.y, z) * uFocus.z; }\n';
  window.PostFX = function (renderer) {
    const gl = renderer.getContext(), ok = renderer.capabilities.isWebGL2;
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
    const mk = function (fs, u) { return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }); };
    const pass = function (m, rt) { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
    const rtOf = function (w, h) { return new T.WebGLRenderTarget(Math.max(4, w | 0), Math.max(4, h | 0), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }); };
    const sceneRT = function (w, h, depth) { const r = new T.WebGLMultisampleRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, stencilBuffer: false, generateMipmaps: false }); r.samples = 4; r.texture.encoding = T.sRGBEncoding; if (depth) { r.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); r.depthTexture.format = T.DepthFormat; r.depthTexture.minFilter = r.depthTexture.magFilter = T.NearestFilter; } return r; };
    /* half size: colour squared (close to linear) and how out of focus each point is */
    const NF = { value: new T.Vector2(0.1, 100) }, FO = { value: new T.Vector3(8, 16, 0) };
    const mHalf = mk(DEPTH + 'uniform sampler2D tMap; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); float s = 0.0, k; for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -0.5 : 0.5, i < 2 ? -0.5 : 0.5); vec2 p = vUv + o * px; k = coc(viewZ(p)); vec3 t = texture2D(tMap, p).rgb; c += t * t * (k + 0.001); s += k; } gl_FragColor = vec4(c / (s + 0.004), s * 0.25); }', { tMap: { value: null }, tDepth: { value: null }, px: { value: new T.Vector2() }, uNF: NF, uFocus: FO });
    const mPlain = mk('uniform sampler2D tMap; varying vec2 vUv; void main(){ vec3 t = texture2D(tMap, vUv).rgb; gl_FragColor = vec4(t * t, 0.0); }', { tMap: { value: null } });
    /* the blur collects only points that are out of focus themselves, so the puppy never bleeds into the background */
    const mBlur = mk('uniform sampler2D tMap; uniform vec2 px; varying vec2 vUv; void main(){ vec4 c0 = texture2D(tMap, vUv); vec3 c = c0.rgb * (c0.a + 0.02); float s = c0.a + 0.02; float R = 5.2; for (int i = 1; i < 19; i++) { float f = float(i), a = f * 2.39996, r = sqrt(f / 18.0) * R; vec4 t = texture2D(tMap, vUv + vec2(cos(a), sin(a)) * r * px); float w = t.a * (0.7 + 1.6 * dot(t.rgb, vec3(0.33))); c += t.rgb * w; s += w; } gl_FragColor = vec4(c / s, c0.a); }', { tMap: { value: null }, px: { value: new T.Vector2() } });
    const mBright = mk('uniform sampler2D tMap; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0); vec3 t = texture2D(tMap, vUv + o * px).rgb; float m = max(t.r, max(t.g, t.b)); c += t * smoothstep(0.8, 1.0, m); } gl_FragColor = vec4(c * 0.25, 1.0); }', { tMap: { value: null }, px: { value: new T.Vector2() } });
    const mGauss = mk('uniform sampler2D tMap; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tMap, vUv).rgb * 0.2; c += (texture2D(tMap, vUv + dir * 1.4).rgb + texture2D(tMap, vUv - dir * 1.4).rgb) * 0.23; c += (texture2D(tMap, vUv + dir * 3.3).rgb + texture2D(tMap, vUv - dir * 3.3).rgb) * 0.12; c += (texture2D(tMap, vUv + dir * 5.4).rgb + texture2D(tMap, vUv - dir * 5.4).rgb) * 0.05; gl_FragColor = vec4(c, 1.0); }', { tMap: { value: null }, dir: { value: new T.Vector2() } });
    const mOut = mk('#ifdef DOF\n' + DEPTH + '#endif\n' + `uniform sampler2D tMap, tBlur, tGlow; uniform float uGlow; uniform vec3 uTone; varying vec2 vUv;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tMap, vUv).rgb;
        #ifdef DOF
          float k = clamp(coc(viewZ(vUv)) * 1.5, 0.0, 1.0); if (k > 0.003) c = mix(c, sqrt(texture2D(tBlur, vUv).rgb), k);
        #endif
        if (uGlow > 0.0) { vec3 g = texture2D(tGlow, vUv).rgb; vec3 l = c * c; l = 1.0 - (1.0 - l) * (1.0 - g * uGlow); c = sqrt(l); }
        /* film: soft S curve, cool shadows, warm lights, a little more colour */
        vec3 s = c * c * (3.0 - 2.0 * c); c = mix(c, s, uTone.y); float y = dot(c, vec3(0.3, 0.59, 0.11));
        c += vec3(0.012, -0.004, 0.022) * (1.0 - smoothstep(0.0, 0.45, y)) * uTone.x + vec3(0.022, 0.008, -0.020) * smoothstep(0.45, 1.0, y) * uTone.x;
        c = mix(vec3(y), c, uTone.z); c += (hs(vUv * 917.0) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }`, { tMap: { value: null }, tBlur: { value: null }, tGlow: { value: null }, tDepth: { value: null }, uNF: NF, uFocus: FO, uGlow: { value: 0 }, uTone: { value: new T.Vector3(1, 0.22, 1.06) } });
    const mOut0 = mOut.clone(); mOut.defines = { DOF: '' }; mOut0.uniforms.uNF = NF; mOut0.uniforms.uFocus = FO;
    /* one tiny picture with something near and something far: does the depth come back right? */
    let depthOk = false;
    (function () { if (!ok) return; try { const r = sceneRT(16, 16, true), s = new T.Scene(), c = new T.PerspectiveCamera(60, 1, 1, 10), m = new T.Mesh(new T.PlaneGeometry(9, 20), new T.MeshBasicMaterial({ color: 0xffffff })), o = rtOf(16, 16); m.position.set(-4.5, 0, -2); s.add(m); const keep = new T.Color(); renderer.getClearColor(keep); const ka = renderer.getClearAlpha();
        renderer.setRenderTarget(r); renderer.clear(); renderer.render(s, c); const t = mk('uniform sampler2D tDepth; varying vec2 vUv; void main(){ float d = texture2D(tDepth, vUv).x; gl_FragColor = vec4(d > 0.4 && d < 0.7 ? 1.0 : 0.0, d > 0.95 ? 1.0 : 0.0, 0.0, 1.0); }', { tDepth: { value: r.depthTexture } }); pass(t, o);
        const b = new Uint8Array(16 * 16 * 4); renderer.readRenderTargetPixels(o, 0, 0, 16, 16, b); const at = function (x) { const i = (8 * 16 + x) * 4; return [b[i], b[i + 1]]; }; depthOk = at(3)[0] > 200 && at(12)[1] > 200 && gl.getError() === 0; renderer.setRenderTarget(null); renderer.setClearColor(keep, ka); r.dispose(); o.dispose(); t.dispose(); } catch (e) { depthOk = false; renderer.setRenderTarget(null); } })();
    let W = 0, H = 0, main = null, half = null, blur = null, g1 = null, g2 = null, lev = 0; const st = { focus: 8, blur: 0, glow: 0.5, warm: 1, con: 0.22, sat: 1.06 }, v = new T.Vector2();
    function size() {
      renderer.getDrawingBufferSize(v); if (v.x === W && v.y === H) return; W = v.x; H = v.y; [main, half, blur, g1, g2].forEach(function (r) { if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } });
      main = sceneRT(W, H, depthOk); half = rtOf(W / 2, H / 2); blur = rtOf(W / 2, H / 2); g1 = rtOf(W / 6, H / 6); g2 = rtOf(W / 6, H / 6);
    }
    return {
      active: ok, depth: depthOk, level: function (n) { if (n !== undefined) lev = n; return lev; }, size: size,
      render: function (scene, camera, dt, want) {
        if (!ok) { renderer.render(scene, camera); return; } size();
        const e = Math.min(1, dt * 3); want = want || {}; const t = want.tone || [1, 0.22, 1.06]; st.focus += ((want.focus || 8) - st.focus) * Math.min(1, dt * 6); st.blur += ((want.blur || 0) - st.blur) * e; st.glow += ((want.glow === undefined ? 0.5 : want.glow) - st.glow) * e; st.warm += (t[0] - st.warm) * e; st.con += (t[1] - st.con) * e; st.sat += (t[2] - st.sat) * e;
        renderer.setRenderTarget(main); renderer.render(scene, camera);
        const dof = depthOk && lev < 1 && st.blur > 0.02, glow = lev < 2 && st.glow > 0.02;
        NF.value.set(camera.near, camera.far); FO.value.set(st.focus + 0.9, st.focus + 7.5, st.blur);
        if (dof || glow) { const m = dof ? mHalf : mPlain; m.uniforms.tMap.value = main.texture; if (dof) { m.uniforms.tDepth.value = main.depthTexture; m.uniforms.px.value.set(1 / W, 1 / H); } pass(m, half); }
        if (dof) { mBlur.uniforms.tMap.value = half.texture; mBlur.uniforms.px.value.set(1 / half.width, 1 / half.height).multiplyScalar(Math.sqrt(W * H) / 1650); pass(mBlur, blur); }
        if (glow) { mPlain.uniforms.tMap.value = main.texture; mBright.uniforms.tMap.value = main.texture; mBright.uniforms.px.value.set(1.5 / W, 1.5 / H); pass(mBright, g1); for (let i = 0; i < 2; i++) { const k = 1 + i * 1.3; mGauss.uniforms.tMap.value = g1.texture; mGauss.uniforms.dir.value.set(k / g1.width, 0); pass(mGauss, g2); mGauss.uniforms.tMap.value = g2.texture; mGauss.uniforms.dir.value.set(0, k / g1.height); pass(mGauss, g1); } }
        const o = dof ? mOut : mOut0, u = o.uniforms; u.tMap.value = main.texture; u.tBlur.value = blur.texture; u.tGlow.value = g1.texture; u.uGlow.value = glow ? st.glow : 0; u.uTone.value.set(st.warm, st.con, st.sat); if (dof) u.tDepth.value = main.depthTexture; pass(o, null);
      },
    };
  };
})();
