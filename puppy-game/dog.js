/* dog.js: the 3D dog. Built from primitives, rigged with pivots, animated procedurally.
   Exposes window.Dog, window.BREEDS, window.ACCESSORIES. Needs THREE (r128). */
(function () {
  'use strict';
  const T = THREE;
  const SPH = new T.SphereGeometry(1, 28, 20);
  const TAU = Math.PI * 2;

  const BREEDS = {
    golden:    { main: 0xe9a94e, sec: 0xf8d795, ear: 0xc98835, muzzle: 0xf8d795, ears: 'floppy', tail: 'plume', leg: 0.42, snout: 0.26 },
    corgi:     { main: 0xe8963f, sec: 0xfff6ea, ear: 0xe8963f, muzzle: 0xfff6ea, ears: 'pointy', tail: 'nub', leg: 0.22, snout: 0.26, face: true, blaze: true },
    dalmatian: { main: 0xfbfbfb, sec: 0xffffff, ear: 0x2b2b30, muzzle: 0xffffff, ears: 'floppy', tail: 'long', leg: 0.46, snout: 0.27, spots: 0x2b2b30 },
    husky:     { main: 0x7f8a9c, sec: 0xffffff, ear: 0x7f8a9c, muzzle: 0xffffff, eye: 0x4db8ff, ears: 'pointy', tail: 'curl', leg: 0.42, snout: 0.27, face: true, blaze: true },
    pug:       { main: 0xe8cb9f, sec: 0xf3dfbd, ear: 0x3f302b, muzzle: 0x3f302b, ears: 'fold', tail: 'curl', leg: 0.26, snout: 0.13 },
    poodle:    { main: 0xfff3f7, sec: 0xffffff, ear: 0xffdbe8, muzzle: 0xffffff, ears: 'floppy', tail: 'pom', leg: 0.44, snout: 0.25, fluff: true },
    shiba:     { main: 0xe38d3d, sec: 0xfff2de, ear: 0xe38d3d, muzzle: 0xfff2de, ears: 'pointy', tail: 'curl', leg: 0.34, snout: 0.24, face: true },
    beagle:    { main: 0xbb6d35, sec: 0xffffff, ear: 0x7c4421, muzzle: 0xffffff, ears: 'floppy', tail: 'long', tailTip: 0xffffff, leg: 0.32, snout: 0.26, saddle: 0x2e231e, blaze: true },
  };

  function mat(color, rough) {
    return new T.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.82 : rough, metalness: 0 });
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
  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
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

  /* ---------- pose defaults ---------- */
  const POSE0 = {
    bodyY: 0, bodyPitch: 0, bodyRoll: 0, bodyYaw: 0, squash: 0,
    headPitch: 0, headYaw: 0, headRoll: 0,
    leg0: 0, leg1: 0, leg2: 0, leg3: 0, splay: 0,
    tailLift: 0, wagAmp: 0.3, wagSpeed: 8, ear: 0, earFlap: 0, mouth: 0, eye: 1,
  };

  function Dog(breedKey) {
    const b = this.b = BREEDS[breedKey] || BREEDS.golden;
    this.breed = breedKey;
    const m = this.m = {
      main: mat(b.main), sec: mat(b.sec), ear: mat(b.ear), muzzle: mat(b.muzzle),
      nose: mat(0x2b2024, 0.3), eye: mat(0x1c1418, 0.12), white: mat(0xffffff, 0.2),
      tongue: mat(0xff7f9e, 0.55), inner: mat(0xffb3c4),
      blush: new T.MeshBasicMaterial({ color: 0xff7f9e, transparent: true, opacity: 0.4, depthWrite: false }),
      mud: mat(0x7a5234, 1), foam: mat(0xffffff, 0.4),
    };
    const L = this.L = b.leg, legH = this.legH = L + 0.12;
    this.root = new T.Group();
    this.rig = new T.Group(); this.root.add(this.rig);
    this.baseY = L + 0.42;
    const body = this.body = new T.Group(); body.position.y = this.baseY; this.rig.add(body);
    const torso = this.torso = new T.Group(); body.add(torso);
    torso.add(ball(m.main, 0.46, 0.42, 0.62));
    torso.add(ball(m.sec, 0.39, 0.34, 0.5, 0, -0.09, 0.08));
    torso.add(ball(m.sec, 0.33, 0.33, 0.26, 0, 0.02, 0.4));
    if (b.saddle) torso.add(ball(mat(b.saddle), 0.44, 0.34, 0.5, 0, 0.1, -0.12));

    /* legs: 0 front-left, 1 front-right, 2 back-left, 3 back-right */
    this.legs = [];
    const self = this;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (p) {
      const piv = new T.Group(); piv.position.set(p[0] * 0.25, -0.2, p[1] * 0.36);
      piv.userData.side = p[0];
      piv.add(mesh(new T.CylinderGeometry(0.125, 0.115, legH, 14), m.main, 0, -legH / 2, 0));
      piv.add(ball(m.main, 0.14, 0.15, 0.15));
      piv.add(ball(m.sec, 0.15, 0.1, 0.19, 0, -legH, 0.045));
      if (b.fluff) piv.add(ball(m.main, 0.19, 0.15, 0.19, 0, -legH + 0.16, 0));
      body.add(piv); self.legs.push(piv);
    });

    /* head */
    const neck = this.neck = new T.Group(); neck.position.set(0, 0.3, 0.44); body.add(neck);
    const head = this.head = new T.Group(); head.position.set(0, 0.4, 0.16); neck.add(head);
    head.add(ball(m.main, 0.46, 0.42, 0.44));
    if (b.face) head.add(ball(m.sec, 0.425, 0.3, 0.34, 0, -0.11, 0.16));
    if (b.blaze) head.add(ball(m.sec, 0.07, 0.2, 0.1, 0, 0.2, 0.36));
    const s = b.snout;
    head.add(ball(m.muzzle, 0.23, 0.18, s, 0, -0.1, 0.3));
    head.add(ball(m.nose, 0.085, 0.062, 0.06, 0, -0.03, 0.3 + s * 0.95));
    const lip = mat(0x2b2024, 0.5);
    [-1, 1].forEach(function (sx) {
      const u = new T.Mesh(new T.TorusGeometry(0.052, 0.011, 6, 12, Math.PI), lip);
      u.position.set(sx * 0.052, -0.125, 0.3 + s * 0.955); u.rotation.z = Math.PI; head.add(u);
    });
    this.jaw = new T.Group(); this.jaw.position.set(0, -0.17, 0.26); head.add(this.jaw);
    this.jaw.add(ball(m.muzzle, 0.15, 0.06, s * 0.8, 0, -0.015, s * 0.4));
    this.tongue = ball(m.tongue, 0.075, 0.022, 0.12, 0, 0.012, s * 0.75); this.jaw.add(this.tongue);

    this.eyes = [];
    [-1, 1].forEach(function (sx) {
      const e = new T.Group(); e.position.set(sx * 0.19, 0.07, 0.385);
      const eyeMat = b.eye ? mat(b.eye, 0.15) : m.eye;
      e.add(ball(eyeMat, 0.082, 0.095, 0.05));
      if (b.eye) e.add(ball(m.eye, 0.045, 0.055, 0.03, 0, 0, 0.03));
      const hl = ball(m.white, 0.028, 0.028, 0.02, 0.025, 0.038, 0.042); hl.castShadow = false; e.add(hl);
      const hl2 = ball(m.white, 0.014, 0.014, 0.01, -0.03, -0.03, 0.045); hl2.castShadow = false; e.add(hl2);
      head.add(e); self.eyes.push(e);
      const bl = ball(m.blush, 0.075, 0.045, 0.02, sx * 0.3, -0.08, 0.335); bl.rotation.y = sx * 0.75; bl.castShadow = false; head.add(bl);
      /* brows give expression */
      const brow = ball(mat(b.ear === b.main ? b.sec : b.ear), 0.05, 0.022, 0.02, sx * 0.19, 0.215, 0.37); brow.rotation.z = sx * -0.2; head.add(brow);
    });

    this.ears = [];
    [-1, 1].forEach(function (sx) {
      const piv = new T.Group(); piv.userData.side = sx;
      if (b.ears === 'floppy') {
        piv.position.set(sx * 0.36, 0.24, 0.02);
        piv.add(ball(m.ear, 0.11, 0.27, 0.17, sx * 0.06, -0.2, 0));
        if (b.fluff) piv.add(ball(m.ear, 0.17, 0.2, 0.2, sx * 0.08, -0.33, 0));
      } else if (b.ears === 'pointy') {
        piv.position.set(sx * 0.25, 0.3, 0);
        piv.add(mesh(new T.ConeGeometry(0.16, 0.36, 14), m.ear, 0, 0.14, 0));
        const inn = mesh(new T.ConeGeometry(0.1, 0.26, 12), m.inner, 0, 0.12, 0.055); inn.castShadow = false; piv.add(inn);
      } else {
        piv.position.set(sx * 0.31, 0.3, 0.06);
        const f = ball(m.ear, 0.14, 0.1, 0.12, sx * 0.05, -0.01, 0.06); f.rotation.z = sx * -0.5; piv.add(f);
      }
      head.add(piv); self.ears.push(piv);
    });
    if (b.fluff) { head.add(ball(m.main, 0.3, 0.26, 0.3, 0, 0.36, 0)); torso.add(ball(m.main, 0.4, 0.38, 0.34, 0, 0.1, 0.34)); }

    /* tail */
    const tail = this.tail = new T.Group(); tail.position.set(0, 0.2, -0.54); body.add(tail);
    const tailMat = b.tail === 'plume' ? m.ear : m.main;
    if (b.tail === 'long' || b.tail === 'plume' || b.tail === 'pom') {
      tail.add(mesh(new T.CylinderGeometry(0.035, 0.07, 0.52, 10), tailMat, 0, 0.26, 0));
      tail.add(ball(b.tailTip ? mat(b.tailTip) : tailMat, 0.04, 0.05, 0.04, 0, 0.52, 0));
      if (b.tail === 'plume') tail.add(ball(m.sec, 0.1, 0.27, 0.13, 0, 0.3, -0.04));
      if (b.tail === 'pom') tail.add(ball(m.main, 0.15, 0.15, 0.15, 0, 0.54, 0));
    } else if (b.tail === 'curl') {
      const c = mesh(new T.TorusGeometry(0.13, 0.07, 10, 20), b.face ? m.sec : m.main, 0, 0.17, 0.04); c.rotation.y = Math.PI / 2; tail.add(c);
    } else {
      tail.add(ball(m.sec, 0.12, 0.12, 0.12, 0, 0.04, 0));
    }

    /* spots */
    if (b.spots) {
      const r = rng(7), sm = mat(b.spots);
      for (let i = 0; i < 16; i++) {
        const th = r() * TAU, ph = 0.25 + r() * 1.5, k = 0.05 + r() * 0.06;
        torso.add(ball(sm, k, k, k, 0.455 * Math.sin(ph) * Math.cos(th), 0.415 * Math.cos(ph), 0.61 * Math.sin(ph) * Math.sin(th)));
      }
      for (let i = 0; i < 7; i++) {
        const th = Math.PI + (r() - 0.5) * 3.6, ph = 0.3 + r() * 1.0, k = 0.04 + r() * 0.04;
        head.add(ball(sm, k, k, k, 0.455 * Math.sin(ph) * Math.cos(th), 0.415 * Math.cos(ph), 0.43 * Math.sin(ph) * Math.sin(th)));
      }
      head.add(ball(sm, 0.1, 0.1, 0.05, 0.2, 0.08, 0.35));
    }

    /* dirt, foam, messy tufts */
    this.dirt = []; this.foam = []; this.tufts = [];
    const r2 = rng(21);
    [[0.32, 0.18, 0.3], [-0.38, 0.05, -0.1], [0.2, 0.34, -0.3], [-0.22, 0.31, 0.25], [0.4, -0.1, -0.25], [-0.3, -0.2, 0.4], [0.05, 0.4, 0.05]].forEach(function (p) {
      const d = ball(m.mud, 0.09 + r2() * 0.05, 0.05, 0.08 + r2() * 0.05, p[0], p[1], p[2]); d.lookAt(0, 0, 0); d.visible = false; torso.add(d); self.dirt.push(d);
    });
    [[0.26, 0.27, 0.28], [-0.33, -0.02, 0.28]].forEach(function (p) {
      const d = ball(m.mud, 0.08, 0.06, 0.04, p[0], p[1], p[2]); d.visible = false; head.add(d); self.dirt.push(d);
    });
    for (let i = 0; i < 22; i++) {
      const onHead = i % 3 === 0, th = r2() * TAU, ph = r2() * 1.25, k = 0.09 + r2() * 0.09;
      const R = onHead ? [0.46, 0.42, 0.44] : [0.48, 0.44, 0.64];
      const f = ball(m.foam, k, k, k, R[0] * Math.sin(ph) * Math.cos(th), R[1] * Math.cos(ph), R[2] * Math.sin(ph) * Math.sin(th));
      f.visible = false; f.userData.k = k; (onHead ? head : torso).add(f); self.foam.push(f);
    }
    for (let i = 0; i < 9; i++) {
      const onHead = i < 4, th = r2() * TAU, ph = r2() * 0.9;
      const R = onHead ? [0.44, 0.41, 0.42] : [0.44, 0.41, 0.6];
      const tf = mesh(new T.ConeGeometry(0.045, 0.2, 6), m.main, R[0] * Math.sin(ph) * Math.cos(th), R[1] * Math.cos(ph), R[2] * Math.sin(ph) * Math.sin(th));
      tf.rotation.set((r2() - 0.5) * 1.4, 0, (r2() - 0.5) * 1.4); tf.visible = false; (onHead ? head : torso).add(tf); self.tufts.push(tf);
    }

    /* accessory anchors */
    this.slots = {
      head: new T.Group(), eyes: new T.Group(), neck: new T.Group(), back: new T.Group(),
    };
    this.slots.head.position.set(0, 0.41, 0.02); head.add(this.slots.head);
    this.slots.eyes.position.set(0, 0.07, 0.47); head.add(this.slots.eyes);
    this.slots.neck.position.set(0, 0.41, 0.4); this.slots.neck.rotation.x = -0.9; body.add(this.slots.neck);
    this.slots.back.position.set(0, 0.28, -0.05); body.add(this.slots.back);
    this.mouthSlot = new T.Group(); this.mouthSlot.position.set(0, -0.17, 0.32 + s); head.add(this.mouthSlot);
    this.wings = null;

    /* invisible touch targets */
    const hitM = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.hits = [];
    const h1 = new T.Mesh(SPH, hitM); h1.scale.set(0.6, 0.6, 0.78); body.add(h1); this.hits.push(h1);
    const h2 = new T.Mesh(SPH, hitM); h2.scale.set(0.58, 0.56, 0.6); head.add(h2); this.hits.push(h2);
    h1.userData.part = 'body'; h2.userData.part = 'head';

    /* animation state */
    this.S = Object.assign({}, POSE0);
    this.P = Object.assign({}, POSE0);
    this.D = { hop: 0, spin: 0, roll: 0, flip: 0 };
    this.t = 0; this.action = 'idle'; this.actionStart = 0; this.actionDur = 0; this.onDone = null; this.hold = 'idle';
    this.yaw = 0.45; this.targetYaw = 0.45; this.move = null; this.walkPhase = 0; this.wagPhase = 0;
    this.lookX = 0; this.lookY = 0; this.mood = 0.8; this.petting = 0; this.blink = 2; this.growth = 1; this.headScale = 1;
    this.idleNext = 4; this.root.rotation.y = this.yaw;
  }

  Dog.prototype.setGrowth = function (scale, headScale) {
    this.growth = scale; this.headScale = headScale;
    this.rig.scale.setScalar(scale); this.head.scale.setScalar(headScale);
  };
  Dog.prototype.setAccessory = function (slot, id) {
    const g = this.slots[slot];
    while (g.children.length) g.remove(g.children[0]);
    if (slot === 'back') this.wings = null;
    const def = id && ACCESSORIES[slot][id];
    if (def) def.build(g, this);
  };
  Dog.prototype.setDirt = function (v) { const n = Math.round(v * this.dirt.length); this.dirt.forEach(function (d, i) { d.visible = i < n; }); };
  Dog.prototype.setFoam = function (v) {
    const n = v * this.foam.length;
    this.foam.forEach(function (f, i) { f.visible = i < n; if (f.visible) { const k = f.userData.k * Math.min(1, n - i + 0.3); f.scale.setScalar(k); } });
  };
  Dog.prototype.setMess = function (v) { const n = Math.round(v * this.tufts.length); this.tufts.forEach(function (d, i) { d.visible = i < n; }); };

  /* Play a timed action. When it ends, the dog returns to its hold pose (idle, sit, lie, sleep). */
  Dog.prototype.play = function (name, dur, onDone) {
    this.action = name; this.actionStart = this.t; this.actionDur = dur || 0; this.onDone = onDone || null;
    this.D.hop = 0; this.D.spin = 0; this.D.roll = 0; this.D.flip = 0;
  };
  Dog.prototype.setHold = function (name) { this.hold = name; if (!this.busy()) this.play(name, 0); };
  Dog.prototype.busy = function () { return !!this.move || this.actionDur > 0; };
  Dog.prototype.moveTo = function (x, z, speed, cb) { this.move = { x: x, z: z, speed: speed || 2.2, cb: cb || null }; };
  Dog.prototype.face = function (yaw) { this.targetYaw = yaw; };
  Dog.prototype.faceTo = function (x, z) { this.targetYaw = Math.atan2(x - this.root.position.x, z - this.root.position.z); };

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function sitPose(d, P, pitch) {
    const L = d.L, drop = L * 0.55 + 0.12;
    P.bodyPitch = pitch; P.bodyY = -drop;
    const h = (L + 0.22) - drop + 0.36 * Math.sin(-pitch);
    const a = Math.acos(Math.max(0, Math.min(1, (h - 0.1) / d.legH)));
    P.leg0 = P.leg1 = -pitch - a * 0.6;
    P.leg2 = P.leg3 = -1.45 - pitch;
    P.headPitch = 0.3; P.splay = 0.12;
  }
  function liePose(d, P) {
    P.bodyY = -(d.L + 0.08); P.leg0 = P.leg1 = -1.45; P.leg2 = P.leg3 = 1.45; P.headPitch = 0.18; P.splay = 0.15;
  }

  const ACTIONS = {
    idle: function (d, t, P) {
      const T0 = d.t;
      P.squash = Math.sin(T0 * (2 + d.mood * 3)) * 0.014;
      P.headYaw = d.lookX * 0.55; P.headPitch = -d.lookY * 0.3 + (d.mood < 0.35 ? 0.28 : 0);
      P.wagAmp = d.mood < 0.35 ? 0.04 : 0.2 + 0.5 * d.mood; P.wagSpeed = 5 + 11 * d.mood;
      P.mouth = d.mood > 0.6 ? 0.55 + Math.sin(T0 * 9) * 0.15 : 0;
      P.ear = d.mood < 0.35 ? 0.25 : 0;
      P.headRoll = Math.sin(T0 * 0.45) > 0.9 ? 0.32 : 0;
      P.tailLift = d.mood < 0.35 ? -0.6 : 0;
    },
    walk: function (d, t, P) {
      const a = Math.sin(d.walkPhase) * 0.6;
      P.leg0 = a; P.leg3 = a; P.leg1 = -a; P.leg2 = -a;
      P.bodyY = Math.abs(Math.sin(d.walkPhase)) * 0.04; P.bodyRoll = Math.sin(d.walkPhase) * 0.04;
      P.mouth = 0.7; P.wagAmp = 0.5; P.wagSpeed = 14; P.earFlap = Math.sin(d.walkPhase * 2) * 0.25; P.headPitch = -0.08;
    },
    run: function (d, t, P) {
      const ph = d.walkPhase, a = Math.sin(ph) * 0.95, b = Math.sin(ph + 0.6) * 0.95;
      P.leg0 = a; P.leg1 = b; P.leg2 = -a; P.leg3 = -b;
      d.D.hop = Math.max(0, Math.sin(ph * 1 + 1)) * 0.12;
      P.bodyPitch = Math.sin(ph) * 0.12; P.mouth = 1; P.wagAmp = 0.3; P.wagSpeed = 18; P.earFlap = Math.sin(ph) * 0.5 - 0.3; P.tailLift = -0.5; P.headPitch = -0.12;
    },
    sit: function (d, t, P) {
      sitPose(d, P, -0.5);
      P.headYaw = d.lookX * 0.5; P.headPitch = 0.3 - d.lookY * 0.25;
      P.wagAmp = 0.15 + 0.4 * d.mood; P.wagSpeed = 6 + 8 * d.mood; P.mouth = d.mood > 0.6 ? 0.5 : 0;
      P.squash = Math.sin(d.t * 3) * 0.012;
    },
    lie: function (d, t, P) {
      liePose(d, P); P.headYaw = d.lookX * 0.4; P.wagAmp = 0.3; P.wagSpeed = 6; P.squash = Math.sin(d.t * 2) * 0.015;
    },
    sleep: function (d, t, P) {
      liePose(d, P); P.headPitch = 0.55; P.headRoll = 0.25; P.eye = 0.06; P.wagAmp = 0; P.squash = Math.sin(d.t * 1.4) * 0.035; P.ear = 0.2;
    },
    eat: function (d, t, P) {
      P.bodyPitch = 0.2; P.leg0 = P.leg1 = -0.55; P.bodyY = -0.05;
      P.headPitch = 0.62 + Math.sin(t * 15) * 0.12; P.mouth = Math.sin(t * 15) > 0 ? 1 : 0.15;
      P.wagAmp = 0.7; P.wagSpeed = 16; P.earFlap = Math.sin(t * 15) * 0.1;
    },
    happy: function (d, t, P) {
      d.D.hop = Math.abs(Math.sin(t * Math.PI / 0.42)) * 0.38;
      P.leg0 = P.leg1 = -0.6; P.leg2 = P.leg3 = 0.5; P.mouth = 1; P.wagAmp = 0.8; P.wagSpeed = 20;
      P.earFlap = Math.sin(t * 15) * 0.5; P.headPitch = -0.2; P.squash = Math.sin(t * Math.PI / 0.21) * 0.05;
    },
    bark: function (d, t, P) {
      const k = Math.sin(t * 16);
      P.headPitch = -0.3 + (k > 0 ? -0.12 : 0); P.mouth = k > 0 ? 1 : 0.1; P.bodyPitch = -0.08; d.D.hop = Math.max(0, k) * 0.05;
      P.wagAmp = 0.6; P.wagSpeed = 16; P.leg0 = P.leg1 = -0.15;
    },
    spin: function (d, t, P) {
      const k = ease(t / d.actionDur);
      d.D.spin = k * TAU * 2; d.D.hop = Math.sin(Math.PI * t / d.actionDur) * 0.18;
      const a = Math.sin(t * 22) * 0.6; P.leg0 = a; P.leg3 = a; P.leg1 = -a; P.leg2 = -a; P.mouth = 1; P.wagAmp = 0.6; P.wagSpeed = 18; P.earFlap = 0.4;
    },
    paw: function (d, t, P) {
      sitPose(d, P, -0.5); P.leg1 = -1.75 + Math.sin(t * 9) * 0.22; P.headRoll = 0.2; P.mouth = 0.8; P.wagAmp = 0.5; P.wagSpeed = 14; P.headPitch = 0.2;
    },
    roll: function (d, t, P) {
      liePose(d, P); const k = ease((t - 0.25) / (d.actionDur - 0.5));
      d.D.roll = k * TAU; P.leg0 = P.leg1 = -1.0 - Math.sin(k * Math.PI) * 0.6; P.leg2 = P.leg3 = 1.0 + Math.sin(k * Math.PI) * 0.6;
      d.D.hop = Math.sin(k * Math.PI) * 0.12; P.mouth = 1; P.wagAmp = 0.5; P.wagSpeed = 16;
    },
    dance: function (d, t, P) {
      P.bodyPitch = -1.05; P.bodyY = 0.3;
      const k = Math.sin(t * 10);
      P.leg2 = 1.05 + k * 0.22; P.leg3 = 1.05 - k * 0.22; P.leg0 = -0.4 + k * 0.7; P.leg1 = -0.4 - k * 0.7;
      d.D.hop = Math.abs(k) * 0.07; d.D.spin = Math.sin(t * 2.6) * 0.7; P.headPitch = 0.75; P.headRoll = Math.sin(t * 5) * 0.25;
      P.mouth = 1; P.wagAmp = 0.7; P.wagSpeed = 18; P.earFlap = k * 0.3;
    },
    flip: function (d, t, P) {
      const u = t / d.actionDur, k = ease((u - 0.2) / 0.6);
      d.D.hop = Math.sin(Math.max(0, Math.min(1, (u - 0.12) / 0.76)) * Math.PI) * 1.15; d.D.flip = -k * TAU;
      if (u < 0.15) { P.bodyY = -0.12; P.leg0 = P.leg1 = -0.4; P.leg2 = P.leg3 = 0.4; }
      else { P.leg0 = P.leg1 = -0.9; P.leg2 = P.leg3 = 0.9; }
      P.mouth = 1; P.earFlap = 0.5; P.wagAmp = 0.4; P.wagSpeed = 20;
    },
    playdead: function (d, t, P) {
      const u = t / d.actionDur;
      liePose(d, P);
      d.D.roll = ease(u * 5) * Math.PI - ease((u - 0.8) * 5) * Math.PI;
      P.leg0 = -0.9; P.leg1 = -0.6; P.leg2 = 0.5; P.leg3 = 0.9; P.eye = u > 0.15 && u < 0.8 ? 0.06 : 1; P.mouth = 0.9; P.wagAmp = u > 0.5 && u < 0.8 ? 0.5 : 0; P.wagSpeed = 20;
      d.D.hop = 0.1 * Math.sin(Math.min(1, u * 5) * Math.PI);
    },
    bow: function (d, t, P) {
      P.bodyPitch = 0.42; P.bodyY = -0.1; P.leg0 = P.leg1 = -1.25; P.leg2 = P.leg3 = -0.42;
      P.headPitch = -0.35; P.wagAmp = 0.9; P.wagSpeed = 20; P.mouth = 1; P.tailLift = 0.3; P.headRoll = Math.sin(t * 6) * 0.15;
    },
    shake: function (d, t, P) {
      const k = Math.sin(t * 38);
      P.bodyRoll = k * 0.2; P.headRoll = -k * 0.35; P.earFlap = k * 0.8; P.eye = 0.1; P.wagAmp = 0.6; P.wagSpeed = 30; P.splay = 0.15;
    },
    jumpCatch: function (d, t, P) {
      const u = t / d.actionDur;
      d.D.hop = Math.sin(u * Math.PI) * 1.0; P.bodyPitch = -0.7 + u * 0.9; P.leg0 = P.leg1 = -1.0; P.leg2 = P.leg3 = 0.9; P.mouth = u < 0.5 ? 1 : 0.2; P.headPitch = -0.3; P.earFlap = 0.5;
    },
    scratch: function (d, t, P) {
      sitPose(d, P, -0.45); P.bodyRoll = 0.18; P.headRoll = 0.45; P.headYaw = 0.3; P.eye = 0.12;
      P.leg3 = -1.9 + Math.sin(t * 30) * 0.3; P.wagAmp = 0.1; P.mouth = 0.3;
    },
    yawn: function (d, t, P) {
      const u = Math.sin(Math.min(1, t / d.actionDur) * Math.PI);
      P.headPitch = -0.45 * u; P.mouth = u; P.eye = 1 - u * 0.94; P.bodyPitch = 0.25 * u; P.leg0 = P.leg1 = -0.7 * u; P.leg2 = P.leg3 = -0.2 * u; P.bodyY = -0.06 * u; P.wagAmp = 0.1;
    },
    sniff: function (d, t, P) {
      P.bodyPitch = 0.22; P.leg0 = P.leg1 = -0.5; P.bodyY = -0.05; P.headPitch = 0.7 + Math.sin(t * 20) * 0.04; P.headYaw = Math.sin(t * 3) * 0.6; P.wagAmp = 0.5; P.wagSpeed = 12; P.tailLift = 0.2;
    },
    chase: function (d, t, P) {
      d.D.spin = -t * 7; const a = Math.sin(t * 20) * 0.6; P.leg0 = a; P.leg3 = a; P.leg1 = -a; P.leg2 = -a;
      P.headYaw = -0.7; P.bodyRoll = -0.12; P.mouth = 1; P.wagAmp = 0.8; P.wagSpeed = 22; d.D.hop = Math.abs(Math.sin(t * 10)) * 0.05;
      if (t > d.actionDur - 0.1) d.D.spin = Math.round(d.D.spin / TAU) * TAU;
    },
    tilt: function (d, t, P) {
      const u = Math.sin(Math.min(1, t / d.actionDur) * Math.PI); P.headRoll = 0.5 * u * (d.tiltDir || 1); P.ear = -0.15 * u; P.wagAmp = 0.3; P.headYaw = d.lookX * 0.5;
    },
    beg: function (d, t, P) {
      sitPose(d, P, -0.95); P.bodyY += 0.12; P.leg0 = -0.5 + Math.sin(t * 8) * 0.2; P.leg1 = -0.5 - Math.sin(t * 8) * 0.2;
      P.headPitch = 0.55; P.mouth = 0.8; P.wagAmp = 0.6; P.wagSpeed = 16;
    },
  };
  const IDLE_BITS = [['scratch', 1.6], ['yawn', 1.8], ['sniff', 2.2], ['chase', 1.8], ['tilt', 1.4], ['bow', 1.3], ['bark', 0.8], ['tilt', 1.4]];

  Dog.prototype.update = function (dt) {
    this.t += dt;
    const P = this.P, S = this.S, D = this.D;
    for (const k in POSE0) P[k] = POSE0[k];
    let t = this.t - this.actionStart;

    /* timed action finished */
    if (this.actionDur > 0 && t >= this.actionDur) {
      const cb = this.onDone;
      this.play(this.hold, 0); t = 0;
      if (cb) cb();
    }
    /* spontaneous idle behaviours keep the dog alive */
    if (this.autoIdle && !this.busy() && this.action === 'idle' && this.petting <= 0) {
      this.idleNext -= dt;
      if (this.idleNext <= 0) {
        this.idleNext = 5 + Math.random() * 6;
        const bit = IDLE_BITS[Math.floor(Math.random() * IDLE_BITS.length)];
        if (this.mood > 0.35 || bit[0] === 'yawn' || bit[0] === 'scratch') { this.tiltDir = Math.random() < 0.5 ? -1 : 1; this.play(bit[0], bit[1]); if (this.onIdleBit) this.onIdleBit(bit[0]); }
      }
    }

    /* locomotion */
    if (this.move) {
      const mv = this.move, p = this.root.position, dx = mv.x - p.x, dz = mv.z - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.06) {
        this.move = null; D.hop = 0;
        if (mv.cb) mv.cb();
      } else {
        const step = Math.min(dist, mv.speed * dt);
        p.x += dx / dist * step; p.z += dz / dist * step;
        this.targetYaw = Math.atan2(dx, dz);
        this.walkPhase += dt * (mv.speed > 3 ? 15 : 11);
        ACTIONS[mv.speed > 3 ? 'run' : 'walk'](this, t, P);
      }
    }
    if (!this.move) (ACTIONS[this.action] || ACTIONS.idle)(this, t, P);

    /* petting overlay: eyes smile shut, lean in */
    if (this.petting > 0) {
      this.petting -= dt; P.eye = 0.1; P.headRoll += Math.sin(this.t * 5) * 0.12; P.headPitch -= 0.12; P.wagAmp = 0.9; P.wagSpeed = 22; P.mouth = Math.max(P.mouth, 0.6); P.ear += 0.12;
    }
    /* blink */
    this.blink -= dt;
    if (this.blink < 0) this.blink = 2 + Math.random() * 3;
    if (this.blink < 0.12) P.eye = Math.min(P.eye, 0.08);

    const k = 1 - Math.exp(-dt * 14);
    for (const key in POSE0) S[key] += (P[key] - S[key]) * k;

    /* yaw, shortest way round */
    let dy = this.targetYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.yaw += dy * (1 - Math.exp(-dt * 10));
    this.root.rotation.y = this.yaw;
    this.rig.rotation.y = D.spin;
    this.rig.position.y = D.hop * this.growth;

    this.body.position.y = this.baseY + S.bodyY;
    this.body.rotation.set(S.bodyPitch + D.flip, S.bodyYaw, S.bodyRoll + D.roll);
    this.torso.scale.set(1 - S.squash * 0.5, 1 + S.squash, 1 - S.squash * 0.5);
    this.neck.rotation.set(S.headPitch, S.headYaw, S.headRoll);
    for (let i = 0; i < 4; i++) {
      this.legs[i].rotation.x = S['leg' + i];
      this.legs[i].rotation.z = this.legs[i].userData.side * S.splay;
    }
    this.wagPhase += dt * S.wagSpeed;
    this.tail.rotation.set(-0.8 + S.tailLift, 0, Math.sin(this.wagPhase) * S.wagAmp);
    const floppy = this.b.ears === 'floppy';
    for (let i = 0; i < 2; i++) {
      const e = this.ears[i], sx = e.userData.side;
      if (floppy) { e.rotation.z = sx * (0.12 + S.ear + Math.max(0, S.earFlap) * 0.9); e.rotation.x = S.earFlap * 0.3; }
      else { e.rotation.z = -sx * (0.22 + S.ear * 1.4); e.rotation.x = -S.earFlap * 0.35 - S.ear; }
      this.eyes[i].scale.y = Math.max(0.06, S.eye);
    }
    this.jaw.rotation.x = S.mouth * 0.5;
    this.tongue.scale.set(0.075, 0.022, 0.03 + 0.1 * S.mouth);
    this.tongue.rotation.x = S.mouth * 0.25;
    if (this.wings) {
      const f = Math.sin(this.t * 9) * 0.35 + 0.35;
      this.wings.forEach(function (w) { w.rotation.z = w.userData.side * f; });
    }
  };

  /* world position of a named point, for particles and speech bubbles */
  Dog.prototype.point = function (where, out) {
    out = out || new T.Vector3();
    if (where === 'head') this.head.getWorldPosition(out);
    else if (where === 'mouth') this.mouthSlot.getWorldPosition(out);
    else this.body.getWorldPosition(out);
    return out;
  };

  window.Dog = Dog; window.BREEDS = BREEDS; window.ACCESSORIES = ACCESSORIES;
})();
