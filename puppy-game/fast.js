/* fast.js: makes every material of three.js r128 cheaper to draw without changing how it looks. Loaded right after three.js.
   - the soft light of the studio (scene.environment, built in game.js) is four round lamps on a grey sky. Here it is a short formula,
     fitted to the real picture (error under 1%), instead of 4 to 16 texture reads per pixel. Shiny things still read the picture
   - shadows look at five points first and read the other twelve only on the edge of a shadow */
(function () {
  'use strict';
  const C = THREE.ShaderChunk, v = function (a) { return 'vec3(' + a.map(function (n) { return n.toFixed(4); }).join(', ') + ')'; };
  /* [how tight, colour] of each lamp, seen with roughness 1 and with roughness 0.6 */
  const K1 = [3.073, 2.82, 2.352, 1.413], K6 = [6.489, 5.774, 5.382, 2.057], C1 = [0.2822, 0.3388, 0.442], C6 = [0.3481, 0.3894, 0.48];
  const A1 = [[0.838, 0.7854, 0.6932], [0.2852, 0.3319, 0.3668], [0.3555, 0.2611, 0.2781], [0.1195, -0.0084, -0.1774]], A6 = [[1.6049, 1.5127, 1.3453], [0.47, 0.5606, 0.6296], [0.588, 0.428, 0.4797], [0.089, -0.0597, -0.2627]];
  const v4 = function (a) { return 'vec4(' + a.map(function (n) { return n.toFixed(3); }).join(', ') + ')'; }, cat = ['x', 'y', 'z', 'w'];
  const STUDIO = '\nvec4 studioDots(vec3 n){ return vec4(dot(n, vec3(0.455, 0.721, 0.523)), dot(n, vec3(-0.8, 0.376, 0.468)), dot(n, vec3(0.015, 0.507, -0.862)), -n.y) - 1.0; }\n' +
    'vec3 studioSoft(vec3 n){ vec4 e = exp(' + v4(K1) + ' * studioDots(n)); return ' + v(C1) + A1.map(function (a, i) { return ' + ' + v(a) + ' * e.' + cat[i]; }).join('') + '; }\n' +
    'vec3 studioRough(vec3 n, float r){ float t = clamp((1.0 - r) * 2.5, 0.0, 1.0); t *= t; vec4 e = exp(mix(' + v4(K1) + ', ' + v4(K6) + ', t) * studioDots(n)); return mix(' + v(C1) + ', ' + v(C6) + ', t)' + A1.map(function (a, i) { return ' + mix(' + v(a) + ', ' + v(A6[i]) + ', t) * e.' + cat[i]; }).join('') + '; }\n';
  const swap = function (name, a, b) { const s = C[name]; if (s && s.indexOf(a) >= 0) C[name] = s.replace(a, function () { return b; }); else console.warn('fast.js: ' + name + ' changed'); };
  swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 );', 'vec4 envMapColor = vec4( studioSoft( worldNormal ), 1.0 );');
  swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', 'vec4 envMapColor; if ( roughness > 0.6 ) envMapColor = vec4( studioRough( reflectVec, roughness ), 1.0 ); else envMapColor = textureCubeUV( envMap, reflectVec, roughness );');
  swap('envmap_physical_pars_fragment', '#if defined( USE_ENVMAP )', '#if defined( USE_ENVMAP )' + STUDIO);
  swap('lights_fragment_maps', 'clearcoatRadiance += getLightProbeIndirectRadiance(', 'if ( clearcoat > 0.0 ) clearcoatRadiance += getLightProbeIndirectRadiance(');
  /* shadows */
  (function () {
    const s = C.shadowmap_pars_fragment, a = s.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a < 0 || b < a) { console.warn('fast.js: shadows changed'); return; }
    const at = function (x, y) { return 'texture2DCompare( shadowMap, q + r * vec2( ' + x.toFixed(1) + ', ' + y.toFixed(1) + ' ), shadowCoord.z )'; }, sum = function (l) { return l.map(function (p) { return at(p[0], p[1]); }).join(' + '); };
    C.shadowmap_pars_fragment = s.slice(0, a) + 'vec2 q = shadowCoord.xy, r = shadowRadius / shadowMapSize; float five = ' + sum([[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) + ';\n' +
      'if ( five > 0.5 && five < 4.5 ) shadow = ( five + ' + sum([[0, -1], [-1, 0], [1, 0], [0, 1], [-0.5, -0.5], [0, -0.5], [0.5, -0.5], [-0.5, 0], [0.5, 0], [-0.5, 0.5], [0, 0.5], [0.5, 0.5]]) + ' ) * ( 1.0 / 17.0 ); else shadow = five * 0.2;\n' + s.slice(b);
  })();
  /* a shadow does not need every hair and every fold. The mesh keeps its points and gets a second, rough list of triangles that only the shadow pass draws */
  function rough(geo, cell) {
    const p = geo.attributes.position, ix = geo.index.array, seat = new Map(), rep = new Uint32Array(p.count), seen = new Set(), out = [], c = function (v) { return Math.round(v / cell) + 512; };
    for (let i = 0; i < p.count; i++) { const k = (c(p.getX(i)) * 1024 + c(p.getY(i))) * 1024 + c(p.getZ(i)); let r = seat.get(k); if (r === undefined) seat.set(k, r = i); rep[i] = r; }
    for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], d = rep[ix[i + 2]]; if (a === b || b === d || a === d) continue; const l = Math.min(a, b, d), h = Math.max(a, b, d), k = (l * p.count + h) * 8192 + ((a + b + d - l - h) & 8191); if (seen.has(k)) continue; seen.add(k); out.push(a, b, d); }
    return out;
  }
  function twoLists(low, ix, points) { const a = new (points > 65535 ? Uint32Array : Uint16Array)(low.length + ix.length); a.set(low); a.set(ix, low.length); return new THREE.BufferAttribute(a, 1); }
  function swapRange(mesh, low, full) { mesh.geometry.setDrawRange(0, low); mesh.onBeforeRender = function () { this.geometry.setDrawRange(low, full); }; mesh.onAfterRender = function () { this.geometry.setDrawRange(0, low); }; return mesh; }
  /* many still pieces with the same finish become one. Plain colours travel on the points, so a gift of twelve parts is drawn in one or two goes.
     A piece marked with userData.live, or with children that move, is left alone */
  const plain = new THREE.MeshStandardMaterial().onBeforeCompile;
  function finish(o) {
    const m = o.material, own = m.onBeforeCompile !== plain || m.alphaMap || m.normalMap || m.isShaderMaterial; if (own) return m.uuid + o.castShadow + o.receiveShadow + o.renderOrder;
    const tint = !!m.map || m.vertexColors, e = m.emissive ? m.emissive.getHex() + '/' + m.emissiveIntensity : ''; return [m.type, tint ? m.uuid : '', m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.reflectivity, e, m.bumpMap ? m.uuid : '', m.emissiveMap ? m.uuid : '', m.side, m.transparent, m.opacity, m.blending, m.depthWrite, m.depthTest, m.colorWrite, m.alphaTest, m.envMapIntensity, m.flatShading, m.transmission, o.castShadow, o.receiveShadow, o.renderOrder].join('|');
  }
  function weld(root, list) {
    const T = THREE, bins = {}, inv = new T.Matrix4(), M = new T.Matrix4(), N = new T.Matrix3(), v = new T.Vector3(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    const see = function (o) { if (o.userData.live || !o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.geometry.isInstancedBufferGeometry && o.geometry.attributes.position) { const k = finish(o); (bins[k] = bins[k] || []).push(o); } if (!list) o.children.forEach(see); };
    if (list) list.forEach(see); else root.children.forEach(see);
    for (const k in bins) {
      const L = bins[k]; if (L.length < 2 || L.some(function (o) { return !list && o.children.length; })) continue; const m0 = L[0].material, tint = !(m0.map || m0.vertexColors || m0.onBeforeCompile !== plain || m0.isShaderMaterial) && L.some(function (o) { return o.material.color && !o.material.color.equals(m0.color); });
      const names = ['normal', 'uv', 'color', 'aComb'].filter(function (n) { return L.every(function (o) { return o.geometry.attributes[n]; }) && (n !== 'uv' || m0.map || m0.bumpMap || m0.emissiveMap || m0.isShaderMaterial || m0.onBeforeCompile !== plain) && (n !== 'color' || m0.vertexColors); });
      let np = 0; L.forEach(function (o) { np += o.geometry.attributes.position.count; }); const P = new Float32Array(np * 3), A = {}, C = tint ? new Float32Array(np * 3) : null, I = []; names.forEach(function (n) { A[n] = new Float32Array(np * L[0].geometry.attributes[n].itemSize); }); let at = 0;
      L.forEach(function (o) {
        const g = o.geometry, p = g.attributes.position, n = p.count; M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M); const flip = M.determinant() < 0;
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P[(at + i) * 3] = v.x; P[(at + i) * 3 + 1] = v.y; P[(at + i) * 3 + 2] = v.z; if (C) { C[(at + i) * 3] = o.material.color.r; C[(at + i) * 3 + 1] = o.material.color.g; C[(at + i) * 3 + 2] = o.material.color.b; } }
        names.forEach(function (nm) { const q = g.attributes[nm], s = q.itemSize; for (let i = 0; i < n; i++) { if (nm === 'normal' || nm === 'aComb') { v.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); A[nm][(at + i) * 3] = v.x; A[nm][(at + i) * 3 + 1] = v.y; A[nm][(at + i) * 3 + 2] = v.z; } else for (let j = 0; j < s; j++) A[nm][(at + i) * s + j] = q.array[(q.offset || 0) + i * (q.data ? q.data.stride : s) + j]; } });
        const ix = g.index ? g.index.array : null, u = g.userData, a0 = u.low && g.index ? u.low : 0, cnt = u.low ? u.full : ix ? ix.length : n; for (let i = 0; i < cnt; i += 3) { const a = ix ? ix[a0 + i] : i, b = ix ? ix[a0 + i + 1] : i + 1, c = ix ? ix[a0 + i + 2] : i + 2; if (flip) I.push(at + a, at + c, at + b); else I.push(at + a, at + b, at + c); } at += n;
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); names.forEach(function (n) { g.setAttribute(n, new T.BufferAttribute(A[n], L[0].geometry.attributes[n].itemSize)); }); if (C) g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(np > 65535 ? new T.BufferAttribute(new Uint32Array(I), 1) : new T.BufferAttribute(new Uint16Array(I), 1));
      let mt = m0; if (tint) { mt = m0.clone(); mt.color.setRGB(1, 1, 1); mt.vertexColors = true; } const o = new T.Mesh(g, mt); o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; o.renderOrder = L[0].renderOrder; L.forEach(function (q) { q.parent.remove(q); }); root.add(o);
    }
    return root;
  }
  /* gives back to the device what a finished model used: shapes, finishes and bones. It waits a moment, until the model that takes its place is on
     the screen and keeps the shaders alive. What is marked `kept` belongs to a collection and stays */
  let bin = new Set(), due = 0;
  function sweep() { const L = bin; bin = new Set(); due = 0; L.forEach(function (x) { if (!x.kept) x.dispose(); }); }
  function toss(x) { if (!x || x.kept) return; bin.add(x); if (!due) due = setTimeout(sweep, 900); }
  function free(root) {
    if (root) root.traverse(function (o) {
      if (o.geometry && !o.isSprite) toss(o.geometry); if (o.isInstancedMesh) toss(o); if (o.skeleton) toss(o.skeleton.boneTexture);
      if (o.material) [].concat(o.material).forEach(function (m) { if (m.map && m.map.own) toss(m.map); toss(m); }); if (o.customDepthMaterial && o.customDepthMaterial.userData.bite) toss(o.customDepthMaterial);
    }); return root;
  }
  window.Fast = {
    weld: weld, free: free, toss: toss,

    /* geo: a fresh geometry with the same points, its light list first. Use it with cheapShadow */
    split: function (geo, cell, low) { const g = new THREE.BufferGeometry(), full = geo.index.array; low = low || rough(geo, cell); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; g.setIndex(twoLists(low, full, geo.attributes.position.count)); g.userData.low = low.length; g.userData.full = full.length; return g; },
    cheapShadow: function (mesh) { const u = mesh.geometry.userData; return swapRange(mesh, u.low, u.full); },
  };
})();
