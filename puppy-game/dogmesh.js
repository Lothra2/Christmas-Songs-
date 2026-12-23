/* dogmesh.js: sculpts a dog as ONE smooth skinned mesh from a "look" object.
   How: signed distance shapes are blended together, surface nets turn them into triangles,
   each vertex gets bone weights, coat colour, fur length and combing direction.
   Exposes window.LOOKS (breed presets), window.lookOf, window.sculptDog, window.furMaterial. */
(function () {
  'use strict';
  const T = THREE;
  const LOOKS = {
    boxer:     { main: '#c47a3a', sec: '#ffffff', acc: '#2a1f1d', eye: '#4a2812', pattern: 'solid', marks: 'boxer', ears: 'button', tail: 'nub', leg: 0.38, snout: 0.08, chub: 1.0, fur: 0.12, curl: 0, earSize: 1.0, jowl: 1, sq: 1 },
    golden:    { main: '#e2a04a', sec: '#fdebc8', acc: '#c27a30', eye: '#5a3216', pattern: 'solid', marks: 'soft', ears: 'floppy', tail: 'plume', leg: 0.34, snout: 0.5, chub: 1.0, fur: 0.65, curl: 0, earSize: 1, jowl: 0, mw: 1.1, mh: 1.14, tp: 1.08, earY: -0.035 },
    corgi:     { main: '#e08a35', sec: '#fffaf2', acc: '#c9742a', eye: '#4a2a14', pattern: 'solid', marks: 'full', ears: 'pointy', tail: 'nub', leg: 0.17, snout: 0.5, chub: 1.12, fur: 0.5, curl: 0, earSize: 1.15, jowl: 0, mw: 0.86, mh: 0.92, tp: 0.8, nw: 0.88, earH: 1.02, tilt: 0.08 },
    dalmatian: { main: '#fbfaf8', sec: '#ffffff', acc: '#26252b', eye: '#5a3a20', pattern: 'spots', marks: 'none', ears: 'floppy', tail: 'long', leg: 0.42, snout: 0.55, chub: 0.92, fur: 0.18, curl: 0, earSize: 0.95, jowl: 0, mw: 0.98, mh: 1.12, tp: 1.04, earY: -0.02 },
    husky:     { main: '#5f6b80', sec: '#ffffff', acc: '#3b4354', eye: '#3fb4ff', pattern: 'solid', marks: 'full', ears: 'pointy', tail: 'curl', leg: 0.36, snout: 0.52, chub: 1.02, fur: 0.75, curl: 0, earSize: 0.9, jowl: 0, mw: 0.92, mh: 1.02, tp: 0.9, earH: 1.24, mk: 'husky', tilt: 0.14, lid: 0.1 },
    pug:       { main: '#e2bf8c', sec: '#eed3a8', acc: '#2e2422', eye: '#3a2014', pattern: 'solid', marks: 'mask', ears: 'button', tail: 'curl', leg: 0.22, snout: 0.05, chub: 1.18, fur: 0.15, curl: 0, earSize: 0.85, jowl: 0.5, flat: 1, nw: 0.9 },
    poodle:    { main: '#fbeef2', sec: '#ffffff', acc: '#ffb3cf', eye: '#3a2418', pattern: 'solid', marks: 'none', ears: 'floppy', tail: 'pom', leg: 0.38, snout: 0.42, chub: 1.0, fur: 0.9, curl: 1, earSize: 1.05, jowl: 0, mw: 0.76, mh: 0.88, tp: 0.8, nw: 0.88, puff: 1 },
    shiba:     { main: '#d9782c', sec: '#fff1dc', acc: '#b85f1e', eye: '#4a2814', pattern: 'solid', marks: 'full', ears: 'pointy', tail: 'curl', leg: 0.3, snout: 0.42, chub: 1.05, fur: 0.5, curl: 0, earSize: 0.8, jowl: 0, mw: 0.86, mh: 0.96, tp: 0.84, nw: 0.86, earH: 1.34, ck: 1.06, mk: 'shiba', tilt: 0.16, lid: 0.12 },
    beagle:    { main: '#b8642a', sec: '#ffffff', acc: '#2c211d', eye: '#4a2a16', pattern: 'saddle', marks: 'full', ears: 'floppy', tail: 'long', leg: 0.29, snout: 0.5, chub: 1.02, fur: 0.22, curl: 0, earSize: 1.12, jowl: 0, mw: 1.02, mh: 1.12, tp: 1.05, earY: -0.05, earC: '#8a4419' },
  };
  function lookOf(breed, custom) {
    const o = Object.assign({ breed: breed }, LOOKS[breed] || LOOKS.golden, custom || {});
    if (breed === 'boxer' && o.snout === 0.2) { o.snout = LOOKS.boxer.snout; if (o.earSize === 1.05) o.earSize = LOOKS.boxer.earSize; } /* boxers saved with the first, longer muzzle */
    return o;
  }

  /* ---------- distance shapes ---------- */
  const len = function (x, y, z) { return Math.sqrt(x * x + y * y + (z || 0) * (z || 0)); };
  function ell(c, r, o) { return Object.assign({ t: 0, c: c, r: r, k: 0.09, bone: 'body', tag: 'body', fur: 1 }, o, { rad: Math.max(r[0], r[1], r[2]) }); }
  function cap(a, b, ra, rb, o) { return Object.assign({ t: 1, a: a, b: b, ra: ra, rb: rb, flat: 1, k: 0.07, bone: 'body', tag: 'body', fur: 1 }, o); }
  function dist(p, x, y, z) {
    if (p.t === 2) return p.f(x, y, z);
    if (p.t === 0) {
      let dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2];
      if (p.rz) { const c = Math.cos(p.rz), s = Math.sin(p.rz), t = dx * c + dy * s; dy = -dx * s + dy * c; dx = t; }
      if (p.rx) { const c = Math.cos(p.rx), s = Math.sin(p.rx), t = dy * c + dz * s; dz = -dy * s + dz * c; dy = t; }
      const r = p.r, k0 = len(dx / r[0], dy / r[1], dz / r[2]), k1 = len(dx / (r[0] * r[0]), dy / (r[1] * r[1]), dz / (r[2] * r[2]));
      return k1 < 1e-6 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
    }
    const a = p.a, b = p.b, f = p.flat;
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1];
    let pz = z - a[2];
    const L2 = bx * bx + by * by + bz * bz, h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / L2));
    pz -= bz * h;
    return (len(px - bx * h, py - by * h, pz / f) - (p.ra + (p.rb - p.ra) * h)) * Math.min(1, f);
  }
  function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }

  /* ---------- anatomy ---------- */
  function anatomy(k) {
    const L = k.leg, H = L + 0.17, c = k.chub, s = k.snout, es = k.earSize, P = [], N = [], J = [];
    const hy = H + 0.6, hz = 0.5, HC = [0, hy, hz], jw = k.jowl || 0, sq = k.sq || 0, fl = k.flat || 0, mw = k.mw || 1, mh = k.mh || 1, tp = k.tp || 1, ck = k.ck || 1, eh = k.earH || 1, ey = k.earY || 0, fz = 0.265 + s * 0.19 - fl * 0.042;
    const bones = {
      body: [null, [0, H + 0.1, 0]], hips: ['body', [0, H + 0.12, -0.2]], chest: ['body', [0, H + 0.12, 0.16]],
      neck: ['chest', [0, H + 0.24, 0.32]], head: ['neck', [0, hy - 0.14, hz - 0.1]], jaw: ['head', [0, hy - 0.16, hz + 0.1]],
    };
    P.push(ell([0, H + 0.1, 0.2], [0.265 * c, 0.27, 0.29], { bone: 'chest', tag: 'chest', fur: 1.25, k: 0.14 }));
    P.push(ell([0, H + 0.08, -0.06], [0.25 * c, 0.24 * (0.6 + 0.4 * c), 0.32], { bone: 'body', k: 0.14 }));
    P.push(ell([0, H + 0.1, -0.29], [0.25 * c, 0.25, 0.23], { bone: 'hips', k: 0.14 }));
    P.push(ell([0, H + 0.17, 0.33], [0.19 * c, 0.2, 0.17], { bone: 'chest', tag: 'chest', fur: 1.7, k: 0.12 }));
    P.push(cap([0, H + 0.2, 0.3], [0, hy - 0.16, hz - 0.1], 0.2 * (0.7 + 0.3 * c), 0.19, { bone: 'neck', tag: 'neck', fur: 1.2, k: 0.12 }));
    /* head */
    const hd = function (o) { return Object.assign({ bone: 'head', tag: 'head', fur: 0.55 }, o); };
    P.push(ell([0, hy + 0.05, hz], [0.348, 0.305, 0.305], hd({ k: 0.1 })));
    [-1, 1].forEach(function (x) {
      P.push(ell([x * 0.172, hy - 0.1, hz + 0.1], [0.168 * ck, 0.138 * ck, 0.172], hd({ fur: 0.8, k: 0.09 })));
      P.push(ell([x * 0.14, hy + 0.14, hz + 0.2], [0.1, 0.06, 0.07], hd({ k: 0.06, fur: 0.4 })));
      if (fl) { /* a pug: hardly any muzzle, two round cushions pressed against the face */
        P.push(ell([x * 0.078, hy - 0.122, hz + fz + 0.018], [0.1, 0.084, 0.07], hd({ tag: 'snout', fur: 0.12, k: 0.035 })));
        P.push(ell([x * 0.15, hy - 0.16, hz + 0.2], [0.066, 0.08, 0.09], hd({ tag: 'snout', fur: 0.12, k: 0.05, rz: x * 0.25 })));
      } else if (!sq) P.push(ell([x * (0.06 * tp + jw * 0.02), hy - 0.115 - jw * 0.03, hz + fz + 0.025], [0.083 * tp + jw * 0.018, 0.068 * mh + jw * 0.04, 0.082], hd({ tag: 'snout', fur: 0.13, k: 0.045 })));
      else { /* a boxer: short, broad and square, with the lips falling at the sides and not at the front */
        P.push(ell([x * 0.076, hy - 0.13, hz + fz + 0.012], [0.098, 0.082, 0.08], hd({ tag: 'snout', fur: 0.12, k: 0.04 })));
        P.push(ell([x * 0.146, hy - 0.168, hz + 0.205], [0.058, 0.092, 0.096], hd({ tag: 'snout', fur: 0.12, k: 0.045, rz: x * 0.2 })));
      }
    });
    P.push(ell([0, hy - 0.09, hz + 0.2 + s * 0.095], [(0.132 + jw * 0.02 + sq * 0.012) * mw, 0.095 * (0.5 + 0.5 * mh), 0.13 + s * 0.1], hd({ tag: 'snout', fur: 0.2, k: 0.07 })));
    if (fl) P.push(ell([0, hy + 0.012, hz + 0.262], [0.098, 0.03, 0.05], hd({ fur: 0.12, k: 0.03 }))); /* the roll of skin over a pug's nose */
    if (k.puff) P.push(ell([0, hy + 0.2, hz - 0.03], [0.27, 0.2, 0.25], hd({ fur: 0.6, k: 0.07 }))); /* the poodle's topknot */
    if (sq) P.push(ell([0, hy - 0.07, hz + fz + 0.012], [0.09, 0.054, 0.07], hd({ tag: 'snout', fur: 0.12, k: 0.04 })));
    [-1, 1].forEach(function (x) { P.push(ell([x * 0.186, hy + 0.03, hz + 0.15], [0.142, 0.146, 0.125], hd({ k: 0.05, fur: 0.35 }))); N.push(ell([x * 0.176, hy + 0.022, hz + 0.315], [0.107, 0.112, 0.105], { k: 0.03 })); });
    N.push(ell([0, hy - 0.212 - sq * 0.014, hz + 0.18 + s * 0.085], [0.092 * (sq || fl ? 1 : mw), 0.05 - (sq || fl) * 0.012, 0.124 + s * 0.088], { k: 0.02, mouth: true })); if (!sq && !fl) [-1, 1].forEach(function (x) { N.push(ell([x * 0.088 * mw, hy - 0.186, hz + 0.2 + s * 0.06], [0.03, 0.026, 0.05 + s * 0.03], { k: 0.02, mouth: true, rz: x * 0.7 })); });
    J.push(ell([0, hy - 0.2, hz + 0.165 + s * 0.075], [(0.088 + (sq || fl) * 0.02) * mw, 0.036, 0.112 + s * 0.082 + sq * 0.012], { bone: 'jaw', tag: 'snout', fur: 0.16, k: 0.04 }));
    if (sq) J.push(ell([0, hy - 0.222, hz + fz - 0.02], [0.084, 0.04, 0.07], { bone: 'jaw', tag: 'snout', fur: 0.12, k: 0.04 }));
    J.push(ell([0, hy - 0.2, hz + 0.08], [0.105 * mw, 0.048, 0.1], { bone: 'jaw', tag: 'snout', fur: 0.3, k: 0.06 }));
    /* ears: two bones each so they flop */
    [-1, 1].forEach(function (x) {
      const n = x < 0 ? 'L' : 'R', E = function (i, o) { return Object.assign({ bone: 'ear' + n + i, tag: 'ear', fur: 0.75, k: 0.05 }, o); };
      if (k.ears === 'pointy') {
        bones['ear' + n + '1'] = ['head', [x * 0.17, hy + 0.2, hz - 0.02]]; bones['ear' + n + '2'] = ['ear' + n + '1', [x * 0.215, hy + 0.2 + 0.16 * eh, hz - 0.03]];
        const tx = 0.262, ty = 0.2 + 0.265 * es * eh, q = 0.52, w0 = 0.15 * es * (0.6 + 0.4 * eh), w1 = 0.112 * es * (0.7 + 0.3 * eh);
        P.push(cap([x * 0.19, hy + 0.17, hz - 0.02], [x * (0.19 + (tx - 0.19) * q), hy + 0.17 + (ty - 0.17) * q, hz - 0.014], w0, w1, E(1, { k: 0.055, flat: 0.44, fur: 0.3, split: true })));
        P.push(cap([x * (0.19 + (tx - 0.19) * q), hy + 0.17 + (ty - 0.17) * q, hz - 0.014], [x * tx, hy + ty - 0.012, hz - 0.004], w1, 0.036 * es, E(1, { k: 0.04, flat: 0.44, fur: 0.3, split: true })));
        N.push(ell([x * 0.226, hy + 0.19 + 0.115 * es * eh, hz + 0.062], [0.074 * es, 0.15 * es * eh, 0.05], { k: 0.035, ear: true, rz: -x * 0.24 }));
      } else if (k.ears === 'button' && fl) {
        /* a pug's ears: small velvet triangles that fold down against the temples */
        bones['ear' + n + '1'] = ['head', [x * 0.22, hy + 0.235, hz + 0.0]]; bones['ear' + n + '2'] = ['ear' + n + '1', [x * 0.3, hy + 0.23, hz + 0.05]];
        P.push(cap([x * 0.22, hy + 0.19, hz - 0.02], [x * 0.305, hy + 0.205, hz + 0.03], 0.082 * es, 0.066 * es, E(1, { k: 0.05, flat: 0.8, fur: 0.25 })));
        P.push(cap([x * 0.318, hy + 0.185, hz + 0.045], [x * 0.378, hy + 0.165 - 0.17 * es, hz + 0.115], 0.084 * es, 0.03, E(2, { k: 0.03, flat: 0.62, fur: 0.25 })));
      } else if (k.ears === 'button') {
        /* folded ears: stand up from the corner of the skull, then tip forward */
        bones['ear' + n + '1'] = ['head', [x * 0.21, hy + 0.25, hz]]; bones['ear' + n + '2'] = ['ear' + n + '1', [x * 0.305, hy + 0.3, hz + 0.05]];
        P.push(cap([x * 0.195, hy + 0.24, hz - 0.01], [x * 0.285, hy + 0.285 + 0.02 * es, hz + 0.02], 0.09 * es, 0.062 * es, E(1, { k: 0.05, flat: 0.62, fur: 0.3 })));
        P.push(cap([x * 0.3, hy + 0.265 + 0.02 * es, hz + 0.055], [x * (0.4 + 0.03 * es), hy + 0.2 - 0.205 * es, hz + 0.135], 0.088 * es, 0.036, E(2, { k: 0.03, flat: 0.6, fur: 0.3 })));
      } else {
        const lo = k.ears === 'long' ? 1.45 : 1, e = es * lo;
        /* hanging ears: spring out from the top of the head and drop clear of the cheeks */
        bones['ear' + n + '1'] = ['head', [x * 0.25, hy + 0.23 + ey, hz - 0.03]]; bones['ear' + n + '2'] = ['ear' + n + '1', [x * 0.4, hy + 0.2 + ey, hz]];
        P.push(ell([x * 0.33, hy + 0.215 + ey, hz - 0.01], [0.125, 0.056, 0.115], E(1, { rz: -x * 0.35, k: 0.035 })));
        P.push(ell([x * 0.44, hy + 0.2 + ey - 0.215 * e, hz + 0.02], [0.044, 0.225 * e, 0.145 * es], E(2, { rz: x * 0.13, k: 0.028, fur: 0.9 })));
      }
    });
    /* tail: four bones */
    const y0 = H + 0.22, z0 = -0.46;
    const TP = {
      plume: [[0, y0, z0], [0, y0 + 0.09, z0 - 0.13], [0, y0 + 0.21, z0 - 0.23], [0, y0 + 0.35, z0 - 0.28], [0, y0 + 0.47, z0 - 0.26]],
      long: [[0, y0, z0], [0, y0 + 0.09, z0 - 0.12], [0, y0 + 0.21, z0 - 0.2], [0, y0 + 0.34, z0 - 0.23], [0, y0 + 0.46, z0 - 0.2]],
      pom: [[0, y0, z0], [0, y0 + 0.1, z0 - 0.07], [0, y0 + 0.2, z0 - 0.12], [0, y0 + 0.3, z0 - 0.15], [0, y0 + 0.38, z0 - 0.16]],
      curl: [[0, y0, z0 + 0.02], [0, y0 + 0.16, z0 - 0.09], [0, y0 + 0.31, z0 - 0.03], [0.03, y0 + 0.34, z0 + 0.11], [0.06, y0 + 0.25, z0 + 0.18]],
      nub: [[0, y0 - 0.02, z0 + 0.03], [0, y0 + 0.01, z0 - 0.02], [0, y0 + 0.03, z0 - 0.05], [0, y0 + 0.05, z0 - 0.07], [0, y0 + 0.07, z0 - 0.09]],
    }[k.tail] || [];
    const TR = { plume: [0.055, 0.07, 0.085, 0.07, 0.02], long: [0.055, 0.048, 0.042, 0.036, 0.025], pom: [0.045, 0.04, 0.035, 0.06, 0.11], curl: [0.07, 0.085, 0.09, 0.08, 0.04], nub: [0.08, 0.08, 0.075, 0.07, 0.06] }[k.tail];
    for (let i = 0; i < 4; i++) {
      bones['tail' + (i + 1)] = [i ? 'tail' + i : 'hips', TP[i]];
      P.push(cap(TP[i], TP[i + 1], TR[i], TR[i + 1], { bone: 'tail' + (i + 1), tag: 'tail', tip: i / 4, fur: k.tail === 'plume' ? 1.7 : k.tail === 'long' ? 0.5 : k.tail === 'nub' ? 0.8 : 1.2, k: 0.035 }));
    }
    /* legs */
    const w = 0.165 * (0.55 + 0.45 * c), legs = [];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q, i) {
      const x = q[0] * w, f = q[1] > 0;
      const j = f ? [[x, H, 0.26], [x * 1.05, 0.06 + (H - 0.06) * 0.52, 0.2], [x * 1.05, 0.105, 0.255], [x * 1.05, 0.055, 0.3]]
        : [[x, H, -0.28], [x * 1.12, 0.06 + (H - 0.06) * 0.58, -0.17], [x * 1.08, 0.075 + H * 0.24, -0.36], [x * 1.08, 0.055, -0.27]];
      const nm = ['leg' + i + 'a', 'leg' + i + 'b', 'leg' + i + 'c', 'leg' + i + 'd'];
      bones[nm[0]] = [f ? 'chest' : 'hips', j[0]]; bones[nm[1]] = [nm[0], j[1]]; bones[nm[2]] = [nm[1], j[2]]; bones[nm[3]] = [nm[2], j[3]];
      const o = function (b, e) { return Object.assign({ bone: nm[b], tag: 'leg', fur: 0.6, k: 0.05 }, e); };
      if (f) P.push(ell([x * 1.02, H + 0.02, 0.24], [0.1, 0.17, 0.13], o(0, { fur: 0.9, k: 0.08 }))); else P.push(ell([x * 1.02, H + 0.0, -0.25], [0.105, 0.19, 0.165], o(0, { fur: 0.9, k: 0.08 })));
      P.push(cap(j[0], j[1], f ? 0.1 : 0.12, 0.082, o(0)));
      P.push(cap(j[1], j[2], 0.082, f ? 0.074 : 0.062, o(1)));
      if (!f) P.push(cap(j[2], [j[3][0], 0.075, j[3][2] - 0.02], 0.06, 0.066, o(2)));
      const pz = j[3][2];
      P.push(ell([j[3][0], 0.066, pz + 0.01], [0.093, 0.068, 0.112], o(3, { tag: 'paw', fur: 0.25, k: 0.045 })));
      [-1, 0, 1].forEach(function (t) { P.push(ell([j[3][0] + t * 0.055, 0.05, pz + 0.1 - Math.abs(t) * 0.02], [0.033, 0.046, 0.045], o(3, { tag: 'paw', fur: 0.12, k: 0.014 }))); });
      legs.push({ j: j, front: f, side: q[0], names: nm });
    });
    return { P: P, N: N, J: J, bones: bones, legs: legs, H: H, hy: hy, hz: hz, fz: fz, HC: HC, snout: s, tail: TP };
  }

  /* ---------- surface nets ---------- */
  function polygonise(P, N, lo, hi, cs, quick) {
    const nx = Math.ceil((hi[0] - lo[0]) / cs / 8) * 8, ny = Math.ceil((hi[1] - lo[1]) / cs / 8) * 8, nz = Math.ceil((hi[2] - lo[2]) / cs / 8) * 8;
    const X = nx + 1, Y = ny + 1, Z = nz + 1, F = new Float32Array(X * Y * Z).fill(1), half = 4 * cs, hd = half * 1.733 + 0.1;
    for (let bz = 0; bz < nz; bz += 8) for (let by = 0; by < ny; by += 8) for (let bx = 0; bx < nx; bx += 8) {
      const cx = lo[0] + bx * cs + half, cy = lo[1] + by * cs + half, cz = lo[2] + bz * cs + half, A = [];
      for (const p of P) if (dist(p, cx, cy, cz) < hd + 0.06) A.push(p);
      if (!A.length) continue;
      const solid = quick && N.every(function (p) { return dist(p, cx, cy, cz) > hd; }) && field(A, [], cx, cy, cz) < -hd * 1.5; /* deep inside: nothing to find here */
      const ex = bx + 8 >= nx ? 9 : 8, ey = by + 8 >= ny ? 9 : 8, ez = bz + 8 >= nz ? 9 : 8;
      for (let z = 0; z < ez; z++) for (let y = 0; y < ey; y++) for (let x = 0; x < ex; x++) {
        const px = lo[0] + (bx + x) * cs, py = lo[1] + (by + y) * cs, pz = lo[2] + (bz + z) * cs;
        F[(bx + x) + X * ((by + y) + Y * (bz + z))] = solid ? -1 : field(A, N, px, py, pz);
      }
    }
    const idx = new Int32Array(X * Y * Z).fill(-1), V = [], I = [], sx = 1, sy = X, sz = X * Y;
    const C = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
    const ED = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const o = x + sy * y + sz * z; let m = 0;
      for (let i = 0; i < 8; i++) if (F[o + C[i]] < 0) m |= 1 << i;
      if (m === 0 || m === 255) continue;
      let ax = 0, ay = 0, az = 0, n = 0;
      for (const e of ED) {
        const a = e[0], b = e[1]; if (((m >> a) & 1) === ((m >> b) & 1)) continue;
        const fa = F[o + C[a]], fb = F[o + C[b]], t = fa / (fa - fb);
        ax += (a & 1) + ((b & 1) - (a & 1)) * t; ay += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; az += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++;
      }
      idx[o] = V.length / 3; V.push(lo[0] + (x + ax / n) * cs, lo[1] + (y + ay / n) * cs, lo[2] + (z + az / n) * cs);
      const s0 = m & 1;
      const quad = function (a, b, c, d, flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
      if (y && z && s0 !== ((m >> 1) & 1)) quad(idx[o], idx[o - sy], idx[o - sy - sz], idx[o - sz], !!s0);
      if (x && z && s0 !== ((m >> 2) & 1)) quad(idx[o], idx[o - sz], idx[o - sz - sx], idx[o - sx], !!s0);
      if (x && y && s0 !== ((m >> 4) & 1)) quad(idx[o], idx[o - sx], idx[o - sx - sy], idx[o - sy], !!s0);
    }
    return { V: V, I: I };
  }
  function field(P, N, x, y, z) {
    let d = 1e3;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = dist(p, x, y, z); d = i ? smin(d, q, p.k) : q; }
    if (d < 0.2) for (const n of N) { const q = -dist(n, x, y, z); const k = n.k, h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.max(d, q) + h * h * k * 0.25; }
    return d;
  }

  /* ---------- noise and coat ---------- */
  function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let r = 0; x -= X; y -= Y; z -= Z;
    const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
    for (let i = 0; i < 8; i++) r += hash(X + (i & 1), Y + ((i >> 1) & 1), Z + (i >> 2)) * (i & 1 ? u : 1 - u) * ((i >> 1) & 1 ? v : 1 - v) * (i >> 2 ? w : 1 - w);
    return r;
  }
  const sm = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function coat(k, A, tag, tip, x, y, z, nrm, C, out) {
    const hx = x, hy = y - A.hy, hz = z - A.hz, isHead = tag === 'head' || tag === 'snout';
    let sec = 0, acc = 0; const w = (noise(x * 7 + 3, y * 7, z * 7) - 0.5) * 0.09;
    if (k.marks === 'full' && isHead && k.mk === 'husky') { /* an open mask: the dark cap comes down in a point between the brows */
      const ax = Math.abs(hx) + w * 0.25, cap = 0.215 - 1.5 * Math.max(0, ax - 0.235) - 5.2 * Math.max(0, 0.062 - ax); sec = tag === 'snout' ? 1 - 0.7 * sm(0.034, 0.016, ax) * sm(-0.075, -0.03, hy) : sm(cap + 0.018, cap - 0.018, hy + w * 0.3) * sm(-0.02, 0.09, hz);
    } else if (k.marks === 'full' && isHead && k.mk === 'shiba') { /* cream cheeks and muzzle, two brow dots, red bridge and forehead */
      const ax = Math.abs(hx); sec = tag === 'snout' ? 1 - 0.95 * sm(0.062, 0.03, ax + w * 0.2) * sm(-0.09, -0.045, hy) : Math.max(sm(0.0, -0.06, hy + w * 0.5) * sm(0.0, 0.1, hz), 0.92 * sm(0.042, 0.022, len((ax - 0.115) * 0.8, hy - 0.2)) * sm(0.05, 0.12, hz));
    } else if (k.marks === 'full') {
      if (isHead) { sec = Math.max(sm(0.0, -0.07, hy + w * 0.6 - Math.max(0, 0.12 - Math.abs(hx)) * 0.4) * sm(0.02, 0.12, hz), sm(0.055, 0.03, Math.abs(hx) + w * 0.3) * sm(0.05, 0.14, hz)); if (tag === 'snout') sec = 1; }
      else if (tag === 'chest' || tag === 'neck') sec = Math.max(sm(0.0, 0.2, nrm[2] + w), sm(0, -0.35, nrm[1])); else if (tag === 'body') sec = sm(-0.15, -0.5, nrm[1] + w);
      else if (tag === 'paw') sec = 1; else if (tag === 'leg') sec = sm(A.H * 0.55, A.H * 0.4, y + w); else if (tag === 'tail') sec = tip > 0.6 ? 1 : sm(0.1, -0.4, nrm[1]) * 0.8;
    } else if (k.marks === 'soft') {
      if (tag === 'snout') sec = 0.75; else if (isHead) sec = 0.5 * sm(0, -0.12, hy); else if (tag === 'chest' || tag === 'neck') sec = sm(0.1, 0.7, nrm[2] + w) * 0.95; else if (tag === 'body') sec = sm(-0.1, -0.7, nrm[1]);
      else if (tag === 'tail') sec = sm(0.3, -0.6, nrm[1]) * 0.8; else if (tag === 'leg') sec = z < 0 ? sm(0.2, -0.6, nrm[2]) * 0.8 : 0.25; else if (tag === 'paw') sec = 0.45;
    } else if (k.marks === 'mask') { if (tag === 'snout' && !k.flat) acc = 1; else if (isHead) { if (k.flat && hy < -0.17) acc = sm(0.15, 0.1, Math.abs(hx)); acc = Math.max(acc, sm(0.17, 0.09, len(Math.abs(hx) - 0.172, hy - 0.02, (hz - 0.27) * 0.8) + w * 0.4));
        if (k.flat) acc = Math.max(acc, sm(1.16, 0.84, len(hx / 0.2, (hy + 0.12) / 0.13) + w) * sm(0.1, 0.17, hz));
        if (k.flat && hz > 0.1) { const ax = Math.abs(hx), arc = hy - 0.05 * Math.cos(ax * 9) + 0.05, W = function (y0, xm, d) { return sm(0.017, 0.004, Math.abs(arc - y0)) * sm(xm, xm * 0.55, ax) * d; }; acc = Math.max(acc, W(0.175, 0.15, 0.62), W(0.222, 0.17, 0.5), W(0.265, 0.13, 0.36), sm(0.018, 0.006, ax) * sm(0.1, 0.13, hy) * sm(0.28, 0.23, hy) * 0.55, sm(0.05, 0.02, ax) * sm(0.05, 0.02, hy) * 0.9); } } }
    else if (k.marks === 'boxer') {
      if (tag === 'snout') { acc = 0.94; sec = 0; if (Math.abs(hx) < 0.024 && hy > -0.06) { sec = 1; acc = 0; } } else if (isHead) { acc = 0.8 * sm(0.0, -0.09, hy + w) * sm(0.14, 0.24, hz); const bz = sm(0.05, 0.026, Math.abs(hx) + w * 0.25) * sm(0.05, 0.14, hz); sec = bz; acc *= 1 - bz; acc = Math.max(acc, 0.75 * sm(0.135, 0.1, len(Math.abs(hx) - 0.172, hy - 0.02)) * sm(0.08, 0.18, hz)); }
      else if (tag === 'chest' || tag === 'neck') sec = Math.max(sm(0.35, 0.62, nrm[2] + w * 2), sm(-0.3, -0.6, nrm[1])); else if (tag === 'paw') sec = 1; else if (tag === 'leg') sec = sm(A.H * 0.42, A.H * 0.3, y + w * 1.4);
    } else if (k.marks === 'belly') { if (tag === 'snout') sec = 1; else if (!isHead) sec = Math.max(sm(-0.1, -0.5, nrm[1]), tag === 'chest' || tag === 'neck' ? sm(0.3, 0.75, nrm[2]) : 0); }
    if (tag === 'ear') acc = k.pattern === 'spots' || k.marks === 'mask' || k.breed === 'poodle' ? 1 : k.marks === 'boxer' ? 0.62 : 1;
    if (k.pattern === 'saddle' && !isHead && tag !== 'leg' && tag !== 'paw' && tag !== 'ear') acc = Math.max(acc, sm(0.05, 0.35, nrm[1] + w * 2.5) * (tag === 'tail' && tip > 0.6 ? 0 : 1) * sm(0.42, 0.3, z));
    if (k.pattern === 'spots' && tag !== 'ear') { /* round spots of every size, scattered evenly, small on the face and the legs */
      const cs = 0.128, X = Math.floor(x / cs), Y = Math.floor(y / cs), Z = Math.floor(z / cs), eye = isHead && hz > 0.05 ? len(Math.abs(hx) - 0.172, hy - 0.022) : 1, sc = tag === 'snout' ? 0.5 : isHead ? 0.8 : tag === 'leg' || tag === 'paw' ? 0.72 : 1; let m = 0;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const u = X + a, v = Y + b, q = Z + c, r0 = (0.036 + hash(u + 11, v, q) * 0.032) * sc, d = len(x - (u + 0.2 + hash(u, v, q) * 0.6) * cs, y - (v + 0.2 + hash(u + 3, v, q) * 0.6) * cs, z - (q + 0.2 + hash(u, v + 5, q) * 0.6) * cs); m = Math.max(m, sm(r0 + 0.007, r0 - 0.007, d + w * 0.09)); }
      acc = Math.max(acc, m * (eye < 0.15 || (tag === 'snout' && hy < -0.17) ? 0 : 1));
    }
    if (k.pattern === 'patches') acc = Math.max(acc, sm(0.52, 0.57, noise(x * 3.1 + 9, y * 3.1 + 2, z * 3.1)) * (tag === 'snout' ? 0 : 1));
    if (k.pattern === 'tiger') acc = Math.max(acc, sm(0.25, 0.6, Math.sin((isHead ? hx * 26 : z * 22) + w * 40)) * sm(-0.5, 0.2, nrm[1]) * (tag === 'snout' ? 0 : 0.9));
    if (k.pattern === 'galaxy') acc = Math.max(acc, sm(0.35, 0.65, noise(x * 4, y * 4 + 5, z * 4)));
    let a = C.main;
    if (k.pattern === 'rainbow') { const h6 = ((z * 0.55 + y * 0.35 + 1.4) % 1 + 1) % 1; a = new T.Color().setHSL(h6, 0.8, 0.64).convertSRGBToLinear(); }
    for (let i = 0; i < 3; i++) { const c = 'rgb'[i]; let v = a[c]; v += (C.sec[c] - v) * sec; v += (C.acc[c] - v) * acc; out[i] = v; }
    if (tag === 'ear' && C.ear) { out[0] = C.ear.r; out[1] = C.ear.g; out[2] = C.ear.b; }
    if (k.pattern === 'galaxy' && hash(Math.floor(x * 24), Math.floor(y * 24), Math.floor(z * 24)) > 0.95) { out[0] = out[1] = out[2] = 1; }
    const j = (0.94 + noise(x * 13, y * 13, z * 13) * 0.14) * (1 - 0.2 * sm(0.5, 1, (out[0] + out[1] + out[2]) / 3)); /* white coats leave room for light and shade */ out[0] *= j; out[1] *= j; out[2] *= j;
  }

  /* ---------- the sculptor ---------- */
  function sculptDog(k, cs) {
    const A = anatomy(k), names = Object.keys(A.bones), bi = {}; names.forEach(function (n, i) { bi[n] = i; });
    const top = A.hy + (k.ears === 'pointy' ? 0.62 + Math.max(0, (k.earH || 1) - 1) * 0.34 : 0.56) + Math.max(0, k.earSize - 1) * 0.4 * (k.earH || 1);
    const parts = [[A.P, A.N, polygonise(A.P, A.N, [-0.56, -0.03, -0.9], [0.56, top, A.hz + 0.75], cs)], [A.J, [], polygonise(A.J, [], [-0.2, A.hy - 0.32, A.hz - 0.08], [0.2, A.hy - 0.1, A.hz + 0.6], cs * 0.8)]];
    const C = { main: new T.Color(k.main).convertSRGBToLinear(), sec: new T.Color(k.sec).convertSRGBToLinear(), acc: new T.Color(k.acc).convertSRGBToLinear() }; if (k.earC && k.acc === (LOOKS[k.breed] || {}).acc) C.ear = new T.Color(k.earC).convertSRGBToLinear();
    let nv = 0; const I = []; parts.forEach(function (p) { p[2].I.forEach(function (i) { I.push(i + nv); }); nv += p[2].V.length / 3; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), fur = new Float32Array(nv), suit = new Float32Array(nv), comb = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    let v = 0; const n = [0, 0, 0], c3 = [0, 0, 0], bd = new Float32Array(names.length);
    parts.forEach(function (part) {
      const P = part[0], N = part[1], V = part[2].V;
      for (let i = 0; i < V.length; i += 3, v++) {
        const x = V[i], y = V[i + 1], z = V[i + 2], e = 0.006;
        const near = P.filter(function (p) { return p.t ? true : len(x - p.c[0], y - p.c[1], z - p.c[2]) < p.rad + 0.3; });
        n[0] = field(near, N, x + e, y, z) - field(near, N, x - e, y, z); n[1] = field(near, N, x, y + e, z) - field(near, N, x, y - e, z); n[2] = field(near, N, x, y, z + e) - field(near, N, x, y, z - e);
        const nl = len(n[0], n[1], n[2]) || 1; n[0] /= nl; n[1] /= nl; n[2] /= nl;
        bd.fill(9); let best = null, dm = 9, fs = 0, ft = 0, fb = 0; const ds = [];
        for (const p of near) { const d = dist(p, x, y, z); ds.push(d); if (d < dm) { dm = d; best = p; } }
        near.forEach(function (p, q) {
          const d = ds[q], w = Math.exp(-(d - dm) / 0.03); fs += w * p.fur; ft += w; if (p.tag === 'body' || p.tag === 'chest' || (p.tag === 'neck' && y < A.hy - 0.3) || (p.tag === 'leg' && y > A.H * 0.6)) fb += w; let b = bi[p.bone];
          if (p.split) { const h = sm(A.hy + 0.3, A.hy + 0.42, y); if (h > 0) bd[bi[p.bone.replace('1', '2')]] = Math.min(9, d - Math.log(Math.max(h, 1e-3)) * 0.03); bd[b] = Math.min(bd[b], d - Math.log(Math.max(1 - h, 1e-3)) * 0.03); }
          else if (d < bd[b]) bd[b] = d;
        });
        const ord = names.map(function (_, q) { return q; }).filter(function (q) { return bd[q] < dm + 0.16; }).sort(function (a, b) { return bd[a] - bd[b]; }).slice(0, 4);
        let ws = 0; const W = ord.map(function (q) { const w = Math.exp(-(bd[q] - dm) / 0.03); ws += w; return w; });
        for (let q = 0; q < 4; q++) { si[v * 4 + q] = ord[q] || 0; sw[v * 4 + q] = q < ord.length ? W[q] / ws : 0; }
        coat(k, A, best.tag, best.tip || 0, x, y, z, n, C, c3);
        let fl = fs / ft;
        /* bare skin: mouth, inner ears, around nose and eyes */
        for (const q of N) { const d = dist(q, x, y, z); if (d < 0.012) { if (q.mouth) { c3[0] = 0.36; c3[1] = 0.07; c3[2] = 0.09; fl = 0; } else if (q.ear) { const t = sm(0.012, -0.01, d); c3[0] += (1.0 - c3[0]) * t * 0.8; c3[1] += (0.62 - c3[1]) * t * 0.8; c3[2] += (0.62 - c3[2]) * t * 0.8; fl *= 0.4; } else { /* the skin is dark only against the eyeball, like eyeliner, and keeps the coat colour further out */ const de = len(Math.abs(x) - 0.17, y - A.hy - 0.024, z - A.hz - 0.168) - 0.124, dk = sm(0.034, 0.01, de) * 0.76; c3[0] *= 1 - dk; c3[1] *= 1 - dk * 1.04; c3[2] *= 1 - dk * 1.04; fl *= 0.16 * sm(0.02, 0.05, de); } } else if (q.mouth && d < 0.03 && y < A.hy - 0.15) { const lp = sm(0.03, 0.016, d) * 0.82; c3[0] += (0.05 - c3[0]) * lp; c3[1] += (0.022 - c3[1]) * lp; c3[2] += (0.024 - c3[2]) * lp; fl *= 0.3; } else if (!q.mouth && !q.ear && d < 0.06) fl *= 0.12 + 0.88 * sm(0.012, 0.06, d); }
        if (part[0] === A.J) { const up = sm(0.35, 0.7, n[1]), rm = sm(0.05, 0.3, n[1]) * (1 - up); c3[0] += (0.45 - c3[0]) * up; c3[1] += (0.1 - c3[1]) * up; c3[2] += (0.13 - c3[2]) * up; c3[0] += (0.05 - c3[0]) * rm * 0.9; c3[1] += (0.022 - c3[1]) * rm * 0.9; c3[2] += (0.024 - c3[2]) * rm * 0.9; if (n[1] > -0.15) fl = 0; }
        if (best.tag !== 'ear') { const h1 = 0.05, h2 = 0.13, o1 = field(near, N, x + n[0] * h1, y + n[1] * h1, z + n[2] * h1) / h1, o2 = field(near, N, x + n[0] * h2, y + n[1] * h2, z + n[2] * h2) / h2, oc = 0.66 + 0.34 * sm(0.1, 0.95, Math.min(o1 + 0.12, o2 + 0.05)); c3[0] *= oc; c3[1] *= oc * (0.97 + 0.03 * oc); c3[2] *= oc; }
        const nd = len(x, y - (A.hy - 0.03), z - (A.hz + A.fz + 0.1)); if (nd < 0.12) fl *= sm(0.05, 0.12, nd);
        if (k.curl) { if (best.tag === 'head') fl *= 1 + 2.2 * sm(A.hy + 0.06, A.hy + 0.2, y); if (best.tag === 'leg') fl *= 1.5; if (best.tag === 'tail' && best.tip > 0.4) fl *= 1.6; if (best.tag === 'ear') fl *= 1.3; }
        else { if (best.tag === 'head') fl *= 1 + 0.75 * sm(0.17, 0.02, Math.abs(x)) * sm(A.hy + 0.12, A.hy + 0.3, y); if (k.fur > 0.4) { if (best.tag === 'ear' && k.ears !== 'pointy') fl *= 1 + 0.7 * sm(A.hy + 0.1, A.hy - 0.2, y); if (best.tag === 'leg' && n[2] < -0.3) fl *= 1.7; if (best.tag === 'chest' && n[2] > 0.2) fl *= 1.25; if (best.tag === 'head') fl *= 1 + 0.35 * sm(A.hy, A.hy - 0.08, y); } }
        /* comb direction, projected on the surface */
        let cx = 0, cy = -0.55, cz = -1; const t = best.tag;
        if (t === 'head' || t === 'snout') { cx = x * 2.4; cy = (y - A.hy + 0.02) * 1.6 - 0.1; cz = -0.7; } else if (t === 'leg' || t === 'paw') { cy = -1; cz = t === 'paw' ? 0.6 : -0.25; } else if (t === 'ear') { cy = k.ears === 'pointy' ? 1 : -1; cz = -0.2; } else if (t === 'tail') { cx = best.b[0] - best.a[0]; cy = best.b[1] - best.a[1] - 0.05; cz = best.b[2] - best.a[2]; } else if (t === 'chest' || t === 'neck') { cy = -1; cz = -0.45; }
        const dt = cx * n[0] + cy * n[1] + cz * n[2]; cx -= dt * n[0]; cy -= dt * n[1]; cz -= dt * n[2]; const cl = len(cx, cy, cz) || 1;
        pos.set([x, y, z], v * 3); nor.set(n, v * 3); col.set(c3, v * 3); comb.set([cx / cl, cy / cl, cz / cl], v * 3); fur[v] = fl * (0.012 + k.fur * 0.07); suit[v] = fb / ft;
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('aFur', new T.BufferAttribute(fur, 1)); g.setAttribute('aSuit', new T.BufferAttribute(suit, 1)); g.setAttribute('aComb', new T.BufferAttribute(comb, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setIndex(I);
    return { geo: g, A: A, names: names };
  }

  /* ---------- groomed locks: thousands of curved strips, each one a small lock of tapering hairs ---------- */
  function sculptLocks(geo, k, count) {
    const P = geo.attributes, I = geo.index.array, nt = I.length / 3, A = P.position.array, Fu = P.aFur.array, cum = new Float32Array(nt); let sum = 0, sd = 7; const rnd = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let t = 0; t < nt; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[c] - A[a], vy = A[c + 1] - A[a + 1], vz = A[c + 2] - A[a + 2], f = (Fu[a / 3] + Fu[b / 3] + Fu[c / 3]) / 3; sum += f < 0.008 ? 0 : len(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * (0.35 + Math.min(1.3, 0.03 / f)); cum[t] = sum; }
    const R = 4, V = R * 2, N = Object.keys(P), out = {}, idx = new Uint32Array(count * (R - 1) * 6), lock = new Float32Array(count * V * 4), so = new Float32Array(count * V * 2); N.forEach(function (n) { out[n] = new P[n].array.constructor(count * V * P[n].itemSize); });
    for (let q = 0; q < count; q++) {
      const r = (q + rnd()) / count * sum; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
      const ia = I[lo * 3], ib = I[lo * 3 + 1], ic = I[lo * 3 + 2]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, near = u > v && u > w ? ib : v > w ? ic : ia, r0 = rnd(), r1 = rnd(), roll = (rnd() - 0.5) * 1.5;
      for (let j = 0; j < V; j++) { const o = q * V + j; N.forEach(function (n) { const S = P[n].itemSize, a = P[n].array; for (let c = 0; c < S; c++) out[n][o * S + c] = n === 'skinIndex' || n === 'skinWeight' ? a[near * S + c] : a[ia * S + c] * w + a[ib * S + c] * u + a[ic * S + c] * v; }); lock.set([(j >> 1) / (R - 1), j & 1 ? 1 : -1, r0, r1], o * 4); so[o * 2] = roll; }
      for (let j = 0; j < R - 1; j++) { const b = q * V + j * 2; idx.set([b, b + 1, b + 3, b, b + 3, b + 2], (q * (R - 1) + j) * 6); }
    }
    const g = new T.BufferGeometry(); N.forEach(function (n) { g.setAttribute(n, new T.BufferAttribute(out[n], P[n].itemSize)); }); g.setAttribute('aLock', new T.BufferAttribute(lock, 4)); g.setAttribute('aRoll', new T.BufferAttribute(so, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); return g;
  }

  /* ---------- fur shader: shell 0 is skin, the rest are hair layers ---------- */
  function furMaterial(shell, U, locks) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, skinning: true, envMapIntensity: 0.35 });
    m.onBeforeCompile = function (s) {
      for (const u in U) s.uniforms[u] = U[u];
      s.uniforms.uShell = { value: shell };
      s.vertexShader = 'attribute float aFur,aSuit; attribute vec3 aComb; uniform vec4 uSuit; varying float vSuit; uniform float uShell,uTime,uMess,uWet,uCurl,uUnder; uniform vec3 uWind,uStroke; uniform vec4 uTouch; varying vec3 vRest,vHair; varying float vFur; varying vec4 vLock;\n#ifdef LOCKS\nattribute vec4 aLock; attribute vec2 aRoll;\n#endif\n' + s.vertexShader
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
          vRest = position; vFur = aFur;
          /* fur under a finger, brush or towel lies down and follows the stroke */
          float press = uTouch.w * smoothstep(0.27, 0.03, distance(position, uTouch.xyz));
          float fl = aFur * (1.0 - 0.62 * uWet) * (1.0 - 0.35 * press);
          #ifndef LOCKS
          fl *= 1.0 - 0.42 * uUnder;
          #endif
          vec3 cw = normalize((skinMatrix * vec4(aComb, 0.0)).xyz + 1e-4);
          cw = normalize(cw + (skinMatrix * vec4(uStroke, 0.0)).xyz * press * 2.6);
          vec3 nn = normalize(objectNormal);
          vec3 q = position * 9.0;
          vec3 tang = cross(nn, cw);
          float me = sin(q.x * 1.7 + sin(q.z * 2.3) * 2.0) * sin(q.y * 2.1 + q.z);
          cw = normalize(cw + tang * me * uMess * 2.2 + tang * sin(q.x*3.0+q.y*4.0+q.z*3.5) * uCurl * 1.4);
          vSuit = aSuit * step(0.5, uSuit.x); float su = smoothstep(0.42, 0.62, vSuit); transformed += nn * su * (0.012 + 0.016 * uShell); fl *= 1.0 - su;
          #ifdef LOCKS
          { float t = aLock.x, L = fl * (1.0 + 0.55 * aLock.z) * (1.0 - 0.32 * uCurl), wd = (0.0095 + aFur * 0.2 * (1.0 + 0.1 * uCurl)) * (0.75 + 0.5 * aLock.w) * smoothstep(0.004, 0.014, fl);
            vec3 cv = normalize(cw + tang * ((aLock.w - 0.5) * 0.7 + me * uMess * 1.4)), sd = normalize(cross(nn, cv)), sr = normalize(sd * cos(aRoll.x) + nn * sin(aRoll.x));
            float sway = sin(uTime * 1.7 + q.x + q.z + aLock.w * 2.0) * 0.06;
            transformed += nn * (L * (0.62 * t - 0.16 * t * t) * (1.0 - 0.55 * press - 0.3 * uWet) - 0.002) + (cv * (0.3 + 0.75 * t + 0.5 * uWet + press * 0.6) + uWind + vec3(0.0, -0.22 * t, 0.0) + sd * sway + (tang * sin(t * 4.5 + aLock.z * 6.0) + nn * cos(t * 4.5 + aLock.z * 6.0) * 0.6) * uCurl * 0.8) * L * t;
            transformed += sr * aLock.y * wd * (1.0 - 0.55 * t);
            vLock = aLock; vHair = normalize((modelViewMatrix * vec4(cv + nn * (0.5 - 0.5 * t), 0.0)).xyz); }
          #else
          vLock = vec4(0.0); transformed += nn * fl * uShell * (1.0 - 0.3 * press) + (cw * (0.75 + 0.7 * uWet + press * 0.5) + uWind + vec3(0.0,-0.18,0.0) + nn * me * uMess * 0.8) * fl * uShell * uShell;
          transformed += cw * sin(uTime * 1.7 + q.x + q.z) * fl * uShell * uShell * 0.05;
          vHair = normalize((modelViewMatrix * vec4(cw + nn * 0.55, 0.0)).xyz);
          #endif`);
      s.fragmentShader = `uniform vec4 uSuit; uniform vec3 uS1,uS2,uS3; varying float vSuit; uniform float uShell,uUnder,uDirt,uWet,uGlow,uGold,uCurl,uA2C,uShine; uniform vec3 uGlowC; varying vec3 vRest,vHair; varying float vFur; varying vec4 vLock;
        float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
        /* knitted and sewn clothes, drawn on the coat itself so they bend with the dog */
        vec3 cloth(vec3 p){ float a = atan(p.x, p.y - uSuit.y), z = p.z, k = uSuit.x; vec3 c = uS1; float e = 0.012;
          if (k < 1.5) c = mix(uS1, uS2, smoothstep(-e, e, sin(z * 34.0)));
          else if (k < 2.5) { float zz = abs(fract(a * 3.2) - 0.5) * 0.11; float b = mod(z + 0.5, 0.30); c = mix(c, uS2, smoothstep(0.012, 0.006, abs(b - 0.05 - zz))); c = mix(c, uS3, smoothstep(0.012, 0.006, abs(b - 0.20 + zz))); vec2 g = vec2(fract(a * 3.2) - 0.5, (b - 0.125) * 10.0); c = mix(c, uS2, smoothstep(0.17, 0.12, length(g))); }
          else if (k < 3.5) { c = mix(c, uS2, smoothstep(0.035, 0.028, length(p.x)) * step(uSuit.y, p.y + 0.4) * step(0.0, z)); c = mix(c, vec3(0.02,0.015,0.02), smoothstep(0.045, 0.04, abs(z + 0.04))); float bk = max(abs(a - 3.14159) , 0.0); c = mix(c, uS3, smoothstep(0.05, 0.045, abs(z + 0.04)) * smoothstep(0.16, 0.14, min(bk, abs(a)))); }
          else if (k < 4.5) { vec2 g = vec2(a * 2.6, z * 11.0); g.x += 0.5 * mod(floor(g.y), 2.0); c = mix(c, uS2, smoothstep(0.30, 0.25, length((fract(g) - 0.5) * vec2(1.0, 1.0)))); }
          else if (k < 5.5) { c = mix(uS1, uS2, smoothstep(-0.1, 0.1, sin(z * 26.0 + a * 4.0))); }
          else if (k < 6.5) { float w1 = smoothstep(0.35, 0.45, abs(fract(a * 1.9) - 0.5)), w2 = smoothstep(0.35, 0.45, abs(fract(z * 7.0) - 0.5)); c = mix(uS1, uS2, (w1 + w2) * 0.42); c = mix(c, uS3, max(smoothstep(0.035, 0.02, abs(fract(a * 1.9) - 0.5)), smoothstep(0.035, 0.02, abs(fract(z * 7.0) - 0.5))) * 0.8); }
          else if (k < 7.5) { c = 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + z * 1.1)); c = c * c * 0.95 + 0.03; }
          else { float n1 = n3(p * 6.0); c = mix(uS1, uS2, smoothstep(0.35, 0.75, n1)); c = mix(c, uS3, smoothstep(0.6, 0.85, n3(p * 9.0 + 5.0)) * 0.6); vec3 sg = floor(p * 34.0); c += step(0.965, h31(sg)) * smoothstep(0.5, 0.1, length(fract(p * 34.0) - 0.5)); }
          float rib = smoothstep(0.80, 0.70, vSuit); c = mix(c, uS3, rib * uSuit.w);
          float row = sin(z * 240.0), st = abs(fract(a * 22.0 + 0.25 * sin(z * 240.0)) - 0.5); return c * (0.80 + 0.12 * row + 0.34 * (0.5 - st)); }
        ` + s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          #ifdef LOCKS
          normal = normalize(vNormal); geometryNormal = normal; /* both faces of a lock take the light of the coat under it */
          #endif`).replace('#include <color_fragment>', `#include <color_fragment>
          bool dressed = vSuit > 0.52; float cover = 1.0, hh, clump, lock1, shortF = 1.0 - smoothstep(0.009, 0.016, vFur);
          /* the cheap questions go first: most points of a shell are empty and end here */
          #ifdef LOCKS
          if (dressed || vFur < 0.006) discard;
          float hY = vLock.x;
          { float un = (vLock.y * 0.5 + 0.5) * 3.0, si = floor(min(un, 2.99)), f = fract(un) - 0.5; vec2 key = vec2(si, vLock.z * 91.0 + vLock.w * 37.0); float a = h31(vec3(key, 1.0)), b2 = h31(vec3(key, 7.0)); hh = a;
            float mid = 1.0 - abs(si - 1.0) * mix(0.2, 0.08, uCurl), top = mid * (0.78 + 0.22 * a), wd = 0.66 * (1.0 - pow(clamp(hY / top, 0.0, 1.0), mix(2.0, 3.2, uCurl))); float dd = abs(f + (b2 - 0.5) * 0.3 * hY), aw = max(fwidth(un) * 0.75, 0.03);
            if (hY > top) discard; cover = clamp((wd - dd) / aw + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.10, hY + 0.05); if (cover < (uA2C > 0.5 ? 0.08 : 0.45)) discard; }
          lock1 = n3(vRest * vec3(34.0, 15.0, 15.0) + 7.0);
          #else
          float hY = uShell; bool hair = uShell > 0.001 && !dressed;
          vec3 rr = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * mat3(0.6, 0.0, 0.8, 0.0, 1.0, 0.0, -0.8, 0.0, 0.6) * vRest; float fq = mix(mix(128.0, 82.0, uCurl), 215.0, step(0.5, shortF)); vec3 rq = rr * fq + 40.0 + 0.45 * sin(rr.yzx * fq * 0.37) + 0.3 * sin(rr.zxy * fq * 0.83), rw = fwidth(rq);
          if (hair && vFur < 0.0025) discard;
          vec3 id = floor(rq), fp = fract(rq) - 0.5; hh = h31(id);
          if (hair) {
            /* hairs in a lock share a height, so the coat breaks into tufts and not into static */
            float hb = 0.3 + 0.25 * uUnder + 0.4 * h31(id + 17.0); if (uShell > hb + 0.42) discard;
            lock1 = n3(vRest * vec3(34.0, 15.0, 15.0) + 7.0); float hl = clamp(hb + 0.42 * lock1, 0.2, 1.0); if (uShell > hl) discard;
            vec3 at = fp + (vec3(hh, fract(hh * 7.31), fract(hh * 13.7)) - 0.5) * 0.42; float dd = length(at), th = mix(0.78, 1.05, uUnder) * (1.0 - uShell / hl * 0.8), aw = max(fwidth(dd), 0.02);
            cover = smoothstep(th + aw * 0.6, th - aw * 0.6, dd);
            if (cover < (uA2C > 0.5 ? 0.06 : 0.5)) discard;
          } else lock1 = n3(vRest * vec3(34.0, 15.0, 15.0) + 7.0);
          /* far away single hairs melt into the coat instead of turning into sand */
          float farF = smoothstep(0.35, 1.1, rw.x + rw.y + rw.z); hh = mix(hh, 0.6, farF);
          #endif
          clump = n3(vRest * 21.0);
          diffuseColor.a = uA2C > 0.5 ? cover : 1.0;
          float ao = mix(1.0, mix(mix(mix(0.42, 0.66, uUnder), 0.85, shortF), 1.1, pow(hY, 0.75)), smoothstep(0.0025, 0.009, vFur)); /* where the hair ends, by the eyes and lips, the skin has the colour of the coat */
          #ifdef LOCKS
          ao = mix(0.76, 1.13, smoothstep(0.0, 0.8, hY)) * (0.92 + 0.16 * vLock.z);
          #endif
          diffuseColor.rgb *= ao * (1.0 + (hh - 0.6) * 0.2 * (1.0 - 0.6 * shortF)) * (0.84 + 0.3 * mix(clump, lock1, 0.5));
          /* sun-bleached tips over a warmer undercoat */
          diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.0), vec3(1.06, 0.95, 0.84), 1.0 - hY), diffuseColor.rgb + vec3(0.05, 0.042, 0.03), hY * hY * (1.0 - shortF) * 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.53, 0.55), uWet * 0.75);
          if (uDirt > 0.01) { float mud = smoothstep(0.78 - uDirt * 0.3, 0.84 - uDirt * 0.3, n3(vRest * 8.5 + 3.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.115, 0.055) * (0.75 + 0.5 * hh), mud * 0.85); }
          if (dressed) diffuseColor.rgb = cloth(vRest) * (1.0 - 0.35 * max(uWet, 0.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, uGlowC, uGold);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.34, max(uWet, 0.0) * 0.8 * (1.0 - uGold));`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 vv = normalize(vViewPosition); float rim = pow(1.0 - max(dot(normalize(vNormal), vv), 0.0), 2.6);
          totalEmissiveRadiance += diffuseColor.rgb * rim * 0.5 * (1.0 - uGold) + uGlowC * uGlow * (rim * 1.3 + 0.08);`)
          .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= all\([^?]*\? )(getShadow\( directionalShadowMap[^:]*)( : 1\.0)/, '$1mix(0.42, 1.0, $2)$3')) /* light passes through fur: its own shadows stay soft */
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            /* silky highlight that runs across the hairs, as real coats do */
            vec3 hT = normalize(vHair), hH = normalize(directionalLights[0].direction + vv); float th1 = dot(hT, hH + 0.0), th2 = dot(normalize(hT + normal * 0.18), hH);
            float lit = clamp(dot(normal, directionalLights[0].direction) * 0.8 + 0.3, 0.0, 1.0);
            float sp = pow(max(1.0 - th1 * th1, 0.0), 22.0) * 0.35 + pow(max(1.0 - th2 * th2, 0.0), 80.0) * 0.6;
            reflectedLight.directSpecular += directionalLights[0].color * mix(vec3(0.5), diffuseColor.rgb * 1.5 + 0.12, 0.75) * sp * lit * (0.11 + uShine * 0.32 + max(uWet, 0.0) * 0.3) * (0.35 + 0.65 * hY) * (1.0 - uGold) * (dressed ? 0.15 : 1.0);
          #endif`)
          .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
          /* soft shoulder: white coats keep their shape in full sun */
          if (uGold < 0.5) { vec3 hi = max(outgoingLight - 0.6, 0.0); outgoingLight = min(outgoingLight, vec3(0.6)) + hi / (1.0 + hi * 1.5); }
          gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
    };
    m.alphaToCoverage = shell > 0; if (locks) { m.side = T.DoubleSide; m.defines = Object.assign(m.defines || {}, { LOCKS: '' }); }
    m.customProgramCacheKey = function () { return locks ? 'lock7' : 'fur13'; };
    return m;
  }
  /* ready-made designs for the studio */
  window.IDEAS = [['unicorn', { main: '#fbe9f6', sec: '#ffffff', acc: '#ff9ad0', eye: '#8a4df0', pattern: 'solid', marks: 'soft', tail: 'plume', fur: 1 }], ['rainbow', { pattern: 'rainbow', sec: '#ffffff', acc: '#ffffff', marks: 'belly', fur: 0.9 }], ['galaxy', { pattern: 'galaxy', main: '#3a2a86', sec: '#ff8fd8', acc: '#1a1450', eye: '#ff5cb0', marks: 'soft' }], ['tiger', { pattern: 'tiger', main: '#f08a24', sec: '#fff1dc', acc: '#2a1c18', marks: 'full', ears: 'button' }], ['ice', { main: '#a9dcff', sec: '#ffffff', acc: '#4fa6e8', eye: '#1b5fd0', pattern: 'solid', marks: 'full', fur: 0.9 }], ['berry', { main: '#ff7f9e', sec: '#ffe3ea', acc: '#e23b3b', pattern: 'spots', marks: 'none' }], ['panda', { main: '#fbfaf8', sec: '#ffffff', acc: '#26252b', pattern: 'patches', marks: 'mask', ears: 'button', chub: 1.3, fur: 0.7 }], ['clover', { main: '#7ed957', sec: '#f4ffd8', acc: '#2fb38a', eye: '#e8b81a', pattern: 'patches', marks: 'belly' }], ['mouse', { leg: 0.17, chub: 1.3, snout: 0.25, earSize: 1.4, main: '#c9ced8', sec: '#ffffff', acc: '#f2a6c4', eye: '#2a1810', pattern: 'solid', marks: 'belly', ears: 'button', tail: 'long', fur: 0.6 }]];
  window.LOOKS = LOOKS; window.lookOf = lookOf; window.sculptDog = sculptDog; window.furMaterial = furMaterial; window.sculptLocks = sculptLocks; window.SDF = { ell: ell, cap: cap, polygonise: polygonise, field: field, dist: dist, noise: noise, sm: sm };
})();
