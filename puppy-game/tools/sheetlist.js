/* What goes on the photo sheet, in order. Used by sheet.html (to draw it) and copied into uisheet.js (to read it). */
(function () {
  'use strict';
  const T = THREE, S = 160, COLS = 12, SS = 4;
  const list = [];
  Icons.names.forEach(function (n) { list.push([n, function () { return Icons(n); }, 0.3]); });
  Food.ids.forEach(function (n) { list.push(['f_' + n, function () { const g = Food.build(n); if (/kibble|water|milk/.test(n)) { const k = Icons.kit, o = new T.Group(); k.a(o, k.cyl(0.36, 0.44, 0.22), k.m(0xff4f86), 0, 0.1, 0); k.a(o, k.tor(0.35, 0.045), k.m(0xff8fb5), 0, 0.21, 0, Math.PI / 2); g.position.y = 0.19; o.add(g); return o; } return g; }, 0.42]); });
  Food.extra.forEach(function (n) { list.push(['f_' + n, function () { return Food.build(n); }, 0.42]); }); Food.forms.forEach(function (n, i) { list.push(['d_' + n, function () { return Food.dish(n, [['carrot', 'meat', 'egg'], ['cheese', 'steak'], ['cheese', 'meat', 'carrot'], ['berry', 'banana'], ['berry', 'apple', 'banana'], ['berry', 'apple']][i]); }, 0.42]); });
  ['head', 'eyes', 'neck', 'back', 'paws', 'body'].forEach(function (s) { Object.keys(ACCESSORIES[s]).forEach(function (id) { if (s === 'body') { list.push(['a_body_' + id, { breed: 'golden', suit: id }, 'dog']); return; } list.push(['a_' + s + '_' + id, function () { const g = new T.Group(); ACCESSORIES[s][id].build(g, {}); const o = new T.Group(); o.add(g); if (s === 'eyes') g.scale.z = 0.35; if (s === 'neck') o.rotation.x = -0.35; if (s === 'back') o.rotation.y = 0.25; return o; }, s === 'back' ? 0.55 : s === 'eyes' ? 0.02 : 0.18]); }); });
  for (let i = 0; i < Avatar.count; i++) list.push(['av_' + i, function () { return Avatar.build(i, undefined, { bust: true }); }, 'av']);
  window.IDEAS.forEach(function (q) { list.push(['idea_' + q[0], q[1], 'dog']); });
  Object.keys(LOOKS).forEach(function (k) { list.push(['breed_' + k, Object.assign({ breed: k }, LOOKS[k]), 'dog']); });
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(S * SS, S * SS); r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const e = new T.Scene(), card = function (c, k, x, y, z, w, h) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x6a7288, side: T.BackSide }))); card(0xfff4e0, 6, -5, 8, 6, 7, 5); card(0xbfe0ff, 3, 8, 3, 5, 4, 8); card(0xffc9e6, 3, 0, 4, -9, 14, 5); card(0x8a6a4a, 0.8, 0, -8, 0, 20, 20);
  const env = new T.PMREMGenerator(r).fromScene(e, 0.03).texture, out = document.createElement('canvas'), rows = Math.ceil(list.length / COLS); out.width = COLS * S; out.height = rows * S; const ox = out.getContext('2d');
  window.bake = function (from, to) {
    for (let n = from; n < Math.min(to, list.length); n++) {
      const q = list[n], sc = new T.Scene(), c = new T.PerspectiveCamera(22, 1, 0.05, 60); sc.environment = env; sc.add(new T.HemisphereLight(0xffffff, 0xd09a9a, 0.34));
      const k = new T.DirectionalLight(0xfff0dc, 0.8); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 6; k.shadow.bias = -0.0015; k.shadow.normalBias = 0.02; sc.add(k); const rm = new T.DirectionalLight(0xffb8ec, 0.75); rm.position.set(4, 3, -5); sc.add(rm);
      let sz, ce;
      if (q[2] === 'dog') { const d = new Dog(window.lookOf ? lookOf(q[1].breed || 'golden', q[1]) : q[1], { shells: 12, cell: 0.024 }); d.mood = 0.9; d.setGrowth(1, 1.18); d.setAccessory('neck', q[1].suit ? null : 'red'); if (q[1].suit) d.setAccessory('body', q[1].suit); d.yaw = d.targetYaw = 0.3; d.t = 10; d.play('idle', 0); d.blink = 2; for (let i = 0; i < 40; i++) d.update(0.01); d.blobs.forEach(function (b) { b.visible = false; }); sc.add(d.root); ce = new T.Vector3(0.05, d.A.hy + 0.02, 0.3); sz = 1.12; Dog.furMode.value = 0; if (q[1].suit) { d.yaw = d.targetYaw = 0.85; d.update(0.01); ce.set(0, d.A.H + 0.22, 0); } k.position.set(-2, 5, 5); c.position.set(0.1, ce.y + (q[1].suit ? 0.7 : 0.1), q[1].suit ? 4.4 : 4.0); c.lookAt(ce); }
      else {
        const w = new T.Group(); w.add(q[1]()); w.rotation.y = q[2] === 'av' ? 0 : -0.42; sc.add(w); w.traverse(function (o) { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } }); w.updateMatrixWorld(true);
        const bx = new T.Box3().setFromObject(w); ce = bx.getCenter(new T.Vector3()); sz = bx.getSize(new T.Vector3()).length(); if (q[2] === 'av') { const fr = Avatar.FRAME[+q[0].slice(3)]; ce.set(0, 0.1 + fr[1], 0); sz = 3.75 * fr[0]; } const D = sz * 1.75, t = q[2] === 'av' ? 0.03 : q[2]; c.near = sz * 0.1; c.far = sz * 6; c.position.set(ce.x, ce.y + Math.sin(t) * D, ce.z + Math.cos(t) * D); c.lookAt(ce); c.fov = q[2] === 'av' ? 24 : 32; k.position.set(ce.x - sz * 0.7, ce.y + sz * 1.3, ce.z + sz * 1.3); k.target.position.copy(ce); sc.add(k.target); const h = sz * 0.75; k.shadow.camera.left = k.shadow.camera.bottom = -h; k.shadow.camera.right = k.shadow.camera.top = h; k.shadow.camera.near = sz * 0.2; k.shadow.camera.far = sz * 5;
      }
      c.updateProjectionMatrix(); r.setClearColor(0, 0); r.render(sc, c);
      /* crop to the picture, then set it down with a soft shadow */
      const W = S * SS, t2 = document.createElement('canvas'); t2.width = t2.height = W; const tx = t2.getContext('2d'); tx.drawImage(r.domElement, 0, 0); const px = tx.getImageData(0, 0, W, W).data; let x0 = W, y0 = W, x1 = 0, y1 = 0; for (let y = 0; y < W; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const X = (n % COLS) * S, Y = Math.floor(n / COLS) * S; ox.save(); ox.beginPath(); ox.rect(X, Y, S, S); ox.clip(); ox.imageSmoothingQuality = 'high';
      if (q[2] === 'av' || q[2] === 'dog') ox.drawImage(t2, X, Y, S, S);
      else { const side = Math.max(x1 - x0, y1 - y0), pad = 9, kk = (S - pad * 2) / side, w = (x1 - x0) * kk, h = (y1 - y0) * kk; ox.shadowColor = 'rgba(40,12,60,.42)'; ox.shadowBlur = 6; ox.shadowOffsetY = 4; const half = document.createElement('canvas'); half.width = Math.ceil(w * 2); half.height = Math.ceil(h * 2); const hx = half.getContext('2d'); hx.imageSmoothingQuality = 'high'; hx.drawImage(t2, x0, y0, x1 - x0, y1 - y0, 0, 0, half.width, half.height); ox.drawImage(half, X + (S - w) / 2, Y + (S - h) / 2 - 1, w, h); }
      ox.restore();
    }
    return list.length;
  };
  window.finish = function () { return { png: out.toDataURL('image/png'), names: list.map(function (q) { return q[0]; }), cols: COLS, rows: rows }; };
})();
