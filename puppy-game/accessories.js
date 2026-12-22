/* accessories.js: wearable items. Each build(group, dog) adds meshes to a slot. Exposes window.ACCESSORIES. */
(function () {
  'use strict';
  const T = THREE, SPH = new T.SphereGeometry(1, 28, 20), TAU = Math.PI * 2;
  function mat(color, rough) {
    return new T.MeshStandardMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness: rough === undefined ? 0.82 : rough, metalness: 0 });
  }
  function ball(m, sx, sy, sz, x, y, z) {
    const o = new T.Mesh(SPH, m);
    o.scale.set(sx, sy, sz);
    o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = true;
    return o;
  }
  function mesh(geo, m, x, y, z) {
    const o = new T.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = true;
    return o;
  }
  function shapeGeo(kind, size) {
    const s = new T.Shape();
    if (kind === 'heart') {
      s.moveTo(0, -0.9);
      s.bezierCurveTo(-1.5, 0.1, -0.8, 1.2, 0, 0.45);
      s.bezierCurveTo(0.8, 1.2, 1.5, 0.1, 0, -0.9);
    } else {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.45 : 1, a = Math.PI / 2 + i * Math.PI / 5;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false });
    g.scale(size, size, size);
    return g;
  }

  /* ---------- accessories ---------- */
  const ACCESSORIES = {
    head: {
      party: { icon: '🎉', build: function (g) {
        const c = mesh(new T.ConeGeometry(0.17, 0.42, 20), mat(0xff5c8d), 0, 0.2, 0); g.add(c);
        g.add(mesh(new T.TorusGeometry(0.17, 0.03, 8, 20), mat(0xffc843), 0, 0, 0)).rotation.x = Math.PI / 2;
        g.add(ball(mat(0xffc843), 0.06, 0.06, 0.06, 0, 0.42, 0));
        [0.1, 0.2, 0.3].forEach(function (y, i) { g.add(ball(mat([0x4fbff5, 0xffffff, 0x4fcf86][i]), 0.03, 0.03, 0.03, (0.17 - y * 0.4) * 0.95, y, 0.02)); });
        g.rotation.z = -0.15;
      } },
      crown: { icon: '👑', build: function (g) {
        const gold = new T.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, metalness: 0.6 });
        g.add(mesh(new T.CylinderGeometry(0.2, 0.18, 0.12, 20), gold, 0, 0.04, 0));
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU;
          g.add(mesh(new T.ConeGeometry(0.05, 0.14, 8), gold, Math.cos(a) * 0.17, 0.16, Math.sin(a) * 0.17));
          g.add(ball(mat([0xff3b6b, 0x4fbff5][i % 2], 0.2), 0.028, 0.028, 0.028, Math.cos(a + 0.52) * 0.2, 0.05, Math.sin(a + 0.52) * 0.2));
        }
      } },
      bow: { icon: '🎀', build: function (g) {
        const m = mat(0xff5c8d);
        const b = new T.Group(); b.position.set(0.2, -0.03, 0.14); b.rotation.set(-0.3, 0, -0.5);
        b.add(ball(m, 0.14, 0.1, 0.06, -0.13, 0, 0)); b.add(ball(m, 0.14, 0.1, 0.06, 0.13, 0, 0)); b.add(ball(mat(0xffa3bf), 0.06, 0.07, 0.07));
        g.add(b);
      } },
      cap: { icon: '🧢', build: function (g) {
        const m = mat(0x3d7df0);
        const dome = mesh(new T.SphereGeometry(0.34, 24, 12, 0, TAU, 0, Math.PI / 2), m, 0, -0.16, 0.0); dome.scale.set(1, 0.85, 1); g.add(dome);
        const visor = mesh(new T.CylinderGeometry(0.22, 0.22, 0.03, 20), mat(0xff5c8d), 0, -0.13, 0.3); visor.scale.set(1, 1, 0.8); g.add(visor);
        g.add(ball(mat(0xffffff), 0.04, 0.03, 0.04, 0, 0.13, 0));
        g.rotation.x = 0.12;
      } },
      flower: { icon: '🌸', build: function (g) {
        const f = new T.Group(); f.position.set(-0.22, -0.04, 0.16); f.rotation.set(-0.4, -0.5, 0.4);
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; f.add(ball(mat(0xff9ec4), 0.07, 0.03, 0.07, Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09)); }
        f.add(ball(mat(0xffd84a), 0.055, 0.045, 0.055, 0, 0.02, 0));
        g.add(f);
      } },
      santa: { icon: '🎅', build: function (g) {
        const tilt = new T.Group(); tilt.rotation.z = -0.4;
        tilt.add(mesh(new T.ConeGeometry(0.25, 0.5, 20), mat(0xe8323e), 0, 0.2, 0));
        tilt.add(ball(mat(0xffffff, 1), 0.08, 0.08, 0.08, 0, 0.46, 0));
        g.add(tilt);
        const rim = mesh(new T.TorusGeometry(0.25, 0.07, 10, 24), mat(0xffffff, 1), 0, -0.03, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
      } },
      tophat: { icon: '🎩', build: function (g) {
        g.add(mesh(new T.CylinderGeometry(0.18, 0.17, 0.28, 24), mat(0x2b2333, 0.5), 0, 0.14, 0));
        g.add(mesh(new T.CylinderGeometry(0.29, 0.29, 0.03, 24), mat(0x2b2333, 0.5), 0, 0, 0));
        g.add(mesh(new T.CylinderGeometry(0.185, 0.185, 0.06, 24), mat(0xff5c8d), 0, 0.05, 0));
        g.rotation.z = 0.12;
      } },
      unicorn: { icon: '🦄', build: function (g) {
        const gold = new T.MeshStandardMaterial({ color: 0xffd45e, roughness: 0.3, metalness: 0.4 });
        const h = new T.Group(); h.position.set(0, -0.04, 0.16); h.rotation.x = 0.45;
        h.add(mesh(new T.ConeGeometry(0.065, 0.42, 12), gold, 0, 0.21, 0));
        for (let i = 0; i < 4; i++) { const r = mesh(new T.TorusGeometry(0.055 - i * 0.011, 0.012, 6, 14), mat(0xff9ec4), 0, 0.05 + i * 0.09, 0); r.rotation.x = Math.PI / 2 + 0.3; h.add(r); }
        g.add(h);
      } },
    },
    eyes: {
      sun: { icon: '🕶️', build: function (g) { lenses(g, function () { const l = mesh(new T.CylinderGeometry(0.125, 0.125, 0.025, 22), mat(0x1d1a26, 0.15)); l.rotation.x = Math.PI / 2; return l; }, 0x1d1a26); } },
      round: { icon: '👓', build: function (g) { lenses(g, function () { return mesh(new T.TorusGeometry(0.115, 0.018, 8, 24), mat(0xe2a01f, 0.3)); }, 0xe2a01f); } },
      heart: { icon: '💗', build: function (g) { lenses(g, function () { const l = mesh(shapeGeo('heart', 0.115), mat(0xff4f86, 0.25)); l.position.y = 0.0; return l; }, 0xff4f86); } },
      star: { icon: '⭐', build: function (g) { lenses(g, function () { return mesh(shapeGeo('star', 0.14), mat(0xffc843, 0.25)); }, 0xffc843); } },
    },
    neck: {
      red: { icon: '❤️', build: function (g) { collar(g, 0xe8323e, 0.045); tag(g); } },
      blue: { icon: '💙', build: function (g) { collar(g, 0x3d7df0, 0.045); tag(g); } },
      bandana: { icon: '🔻', build: function (g) {
        collar(g, 0x4fcf86, 0.04);
        const t = mesh(new T.ConeGeometry(0.22, 0.3, 3), mat(0x4fcf86), 0, -0.42, 0.03); t.rotation.z = Math.PI; t.rotation.y = Math.PI; t.scale.z = 0.25; g.add(t);
        [[-0.07, -0.36], [0.07, -0.38], [0, -0.46]].forEach(function (p) { g.add(ball(mat(0xffffff), 0.022, 0.022, 0.012, p[0], p[1], 0.06)); });
      } },
      bowtie: { icon: '🎗️', build: function (g) {
        collar(g, 0x2b2333, 0.03);
        const m = mat(0xe8323e);
        [-1, 1].forEach(function (s) { const c = mesh(new T.ConeGeometry(0.1, 0.16, 12), m, s * 0.09, -0.34, 0.05); c.rotation.z = s * Math.PI / 2; c.scale.z = 0.6; g.add(c); });
        g.add(ball(m, 0.045, 0.045, 0.045, 0, -0.34, 0.06));
      } },
      pearls: { icon: '📿', build: function (g) {
        const m = mat(0xfff5ee, 0.2);
        for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.add(ball(m, 0.045, 0.045, 0.045, Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0)); }
      } },
      scarf: { icon: '🧣', build: function (g) {
        collar(g, 0x8a6bf2, 0.085);
        const e = mesh(new T.BoxGeometry(0.13, 0.3, 0.05), mat(0x8a6bf2), 0.16, -0.45, 0.06); e.rotation.z = 0.2; g.add(e);
        const e2 = mesh(new T.BoxGeometry(0.13, 0.06, 0.055), mat(0xffc843), 0.185, -0.56, 0.06); e2.rotation.z = 0.2; g.add(e2);
      } },
    },
    back: {
      cape: { icon: '🦸', build: function (g) {
        const c = ball(mat(0xe8323e, 0.6), 0.44, 0.03, 0.6, 0, 0.13, -0.28); c.rotation.x = 0.3; g.add(c);
        const c2 = ball(mat(0xe8323e, 0.6), 0.4, 0.03, 0.3, 0, 0.16, 0.12); c2.rotation.x = -0.25; g.add(c2);
        g.add(ball(new T.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, metalness: 0.6 }), 0.05, 0.05, 0.03, 0, 0.2, 0.36));
      } },
      wings: { icon: '👼', build: function (g, dog) {
        const m = mat(0xffffff, 0.6);
        dog.wings = [];
        [-1, 1].forEach(function (s) {
          const w = new T.Group(); w.position.set(s * 0.16, 0.18, -0.02);
          w.add(ball(m, 0.3, 0.05, 0.17, s * 0.3, 0.1, 0));
          w.add(ball(m, 0.22, 0.045, 0.13, s * 0.24, 0.05, -0.14));
          w.add(ball(m, 0.14, 0.04, 0.1, s * 0.16, 0.02, -0.25));
          w.userData.side = s; g.add(w); dog.wings.push(w);
        });
      } },
      fairy: { icon: '🦋', build: function (g, dog) {
        dog.wings = [];
        [-1, 1].forEach(function (s) {
          const w = new T.Group(); w.position.set(s * 0.1, 0.2, -0.02);
          const m1 = new T.MeshStandardMaterial({ color: 0x9d7cff, roughness: 0.3, transparent: true, opacity: 0.85 });
          const m2 = new T.MeshStandardMaterial({ color: 0xff8fc0, roughness: 0.3, transparent: true, opacity: 0.85 });
          w.add(ball(m1, 0.26, 0.02, 0.2, s * 0.26, 0.14, 0.06));
          w.add(ball(m2, 0.18, 0.02, 0.14, s * 0.2, 0.06, -0.18));
          w.userData.side = s; g.add(w); dog.wings.push(w);
        });
      } },
    },
  };
  function lenses(g, make, barColor) {
    [-1, 1].forEach(function (s) { const l = make(); l.position.x = s * 0.19; l.rotation.y = s * 0.28; l.position.z += -0.02; g.add(l); });
    g.add(mesh(new T.BoxGeometry(0.14, 0.025, 0.025), mat(barColor, 0.3), 0, 0.03, 0.02));
    [-1, 1].forEach(function (s) { const arm = mesh(new T.BoxGeometry(0.02, 0.02, 0.36), mat(barColor, 0.3), s * 0.33, 0.03, -0.2); arm.rotation.y = s * -0.25; g.add(arm); });
  }
  function collar(g, color, tube) { g.add(mesh(new T.TorusGeometry(0.3, tube, 10, 28), mat(color, 0.6))); }
  function tag(g) {
    const t = mesh(new T.CylinderGeometry(0.055, 0.055, 0.02, 16), new T.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, metalness: 0.7 }), 0, -0.37, 0.03);
    t.rotation.x = Math.PI / 2; g.add(t);
  }

  window.ACCESSORIES = ACCESSORIES;
})();
