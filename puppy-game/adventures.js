/* adventures.js: training games, the Paw Cup and friend duels.
   Exposes window.Adventures(G) where G is the toolbox game.js hands over. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2;
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, pick = function (a) { return a[Math.floor(Math.random() * a.length)]; }, rnd = function (a, b) { return a + Math.random() * (b - a); };
  /* each power beats the next one in the ring */
  const EL = {
    fire: { i: '{i:fire}', c: 0xff6a1f, c2: 0xffd23c, es: 'Fuego', en: 'Fire', beats: 'leaf', mv: ['Bola de fuego', 'Fireball'] },
    leaf: { i: '{i:leaf}', c: 0x3fd66b, c2: 0xd2ff7a, es: 'Hoja', en: 'Leaf', beats: 'bolt', mv: ['Remolino de hojas', 'Leaf twister'] },
    bolt: { i: '{i:bolt}', c: 0xffd21f, c2: 0xffffff, es: 'Rayo', en: 'Bolt', beats: 'water', mv: ['Súper rayo', 'Thunder zap'] },
    water: { i: '{i:drop}', c: 0x2fa8ff, c2: 0xc6f3ff, es: 'Agua', en: 'Water', beats: 'fire', mv: ['Ola gigante', 'Mega wave'] },
  };
  const R = function (name, el, breed, custom, acc) { return { name: name, el: el, look: Object.assign({}, LOOKS[breed], { breed: breed }, custom || {}), acc: acc || {} }; };
  const RIVALS = [
    R('Pompón', 'leaf', 'poodle', { main: '#c9f2d0', acc: '#7fd69a' }, { neck: 'bandana' }), R('Tostada', 'fire', 'corgi', {}, { head: 'cap' }), R('Botas', 'water', 'beagle', {}, { neck: 'scarf' }), R('Capitán Pug', 'bolt', 'pug', {}, { back: 'cape', head: 'crown' }),
    R('Mora', 'leaf', 'shiba', { main: '#8d6bd8', acc: '#5d3fb0', eye: '#7dff9c' }, { head: 'flower' }), R('Chili', 'fire', 'dalmatian', { acc: '#d8402a' }, { eyes: 'sun' }), R('Tormenta', 'bolt', 'husky', { main: '#3c4668', eye: '#ffd21f' }, { neck: 'blue' }), R('Sirena', 'water', 'golden', { main: '#4fc6d8', sec: '#e3fbff', acc: '#2a8fb8', eye: '#1b6fd0' }, { neck: 'pearls' }),
    R('Tigre', 'fire', 'shiba', { pattern: 'tiger', acc: '#2a1c18', main: '#f08a24' }, { neck: 'red' }), R('Selva', 'leaf', 'beagle', { pattern: 'patches', main: '#7fbf5a', acc: '#35703a', ears: 'long' }, { back: 'fairy' }), R('Nieve', 'water', 'husky', { main: '#dff1ff', acc: '#a9cdf0', eye: '#38c8ff', fur: 1, tail: 'plume' }, { head: 'santa' }), R('Galaxia', 'bolt', 'golden', { pattern: 'galaxy', main: '#3a2a86', sec: '#ff8fd8', acc: '#1a1450', eye: '#ff7af0', fur: 0.95 }, { back: 'wings', head: 'unicorn' }),
  ];
  const CUPS = [{ es: 'Copa Bronce', en: 'Bronze Cup', i: '{i:medal3}', c: '#d9843c' }, { es: 'Copa Plata', en: 'Silver Cup', i: '{i:medal2}', c: '#dbe4f0' }, { es: 'Copa Oro', en: 'Gold Cup', i: '{i:medal1}', c: '#ffb52e' }];
  const RANKS = [[0, 'Novato', 'Rookie'], [40, 'Explorador', 'Explorer'], [110, 'Valiente', 'Brave'], [220, 'Estrella', 'Star'], [380, 'Campeón', 'Champion'], [600, 'Leyenda', 'Legend']];
  const CAP = 30;

  window.Adventures = function (G) {
    const L = G.L, h = G.h, UI = G.UI, scene = G.scene, camera = G.camera;
    const box = document.querySelector('#adv'), ui = {};
    let mode = null, world = null, rival = null, token = 0, cam = { p: new T.Vector3(), l: new T.Vector3(), tp: new T.Vector3(), tl: new T.Vector3(), shake: 0, k: 4 };
    const name = function (o) { return L(o.es, o.en); };
    const rankOf = function (p) { let r = RANKS[0]; RANKS.forEach(function (x) { if (p >= x[0]) r = x; }); return r; };
    const lin = function (c) { return new T.Color(c).convertSRGBToLinear(); };
    const M = function (c, r) { return new T.MeshStandardMaterial({ color: lin(c), roughness: r === undefined ? 0.7 : r }); };
    const wait = function (s) { const t = token; return new Promise(function (r) { G.after(s, function () { if (t === token) r(); }); }); };
    const glowTex = (function () { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();

    function camTo(p, l, snap) { cam.tp.set(p[0], p[1], p[2]); cam.tl.set(l[0], l[1], l[2]); if (snap) { cam.p.copy(cam.tp); cam.l.copy(cam.tl); } }
    const wide = function (d) { return d * Math.max(1, Math.pow(1.25 / camera.aspect, 0.85)); };
    function enter(bg, lights) { token++; ui.update = ui.after = ui.drag = ui.act = ui.ring = null; G.enterAdventure(bg, lights); box.textContent = ''; box.hidden = false; world = new T.Group(); scene.add(world); cam.shake = 0; cam.k = 4; }
    /* things that come again and again (stars, hurdles, hay) are built once. What falls or runs towards the dog is a copy that shares shape and finish */
    let molds = {}; const cast = function (k, make) { if (!molds[k]) { const g = new T.Group(); make(g); g.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); molds[k] = g; } return molds[k].clone(); };
    const gone = function (o) { if (world) world.remove(window.Fast.free(o)); };
    function leave() { token++; mode = null; if (rival) { rival.dispose(); rival = null; } if (world) { scene.remove(window.Fast.free(world)); world = null; } for (const k in molds) window.Fast.free(molds[k]); molds = {}; if (scene.background && scene.background.isTexture) window.Fast.toss(scene.background); scene.background = null; scene.fog = null; box.textContent = ''; box.hidden = true; ui.ring = null; G.music('home'); G.dog().setGlow(null, 0); }
    function exitBtn() { return h('button', { class: 'round glass', 'aria-label': L('Salir', 'Exit'), text: '{i:close}', on: { click: function () { G.sfx.tap(); leave(); G.home(); hub(); } } }); }
    function topBar() { const b = h('div', { class: 'advtop' }, exitBtn()); for (let i = 0; i < arguments.length; i++) b.append(arguments[i]); box.append(b); return b; }
    function float(text, x, y, cls) { const e = h('div', { class: 'floaty ' + (cls || ''), text: text, style: 'left:' + x + 'px;top:' + y + 'px' }); box.append(e); setTimeout(function () { e.remove(); }, 1100); }
    const sv = new T.Vector3();
    function screen(v, dy) { sv.copy(v); sv.y += dy || 0; sv.project(camera); return [(sv.x + 1) / 2 * innerWidth, (1 - sv.y) / 2 * innerHeight]; }
    function floatAt(text, v, cls) { const p = screen(v, 0.4); float(text, p[0], p[1], cls); }
    async function countdown() { for (const n of ['3', '2', '1']) { G.banner(n, 650); G.sfx.tick(); await wait(0.75); } G.banner(L('¡YA!', 'GO!'), 700); G.sfx.go(); }

    /* ========== results ========== */
    const COIN = function (n) { return '+' + n + ' {i:coin}'; };
    const STAT = { str: ['{i:strong}', 'Fuerza', 'Strength'], spd: ['{i:speed}', 'Velocidad', 'Speed'], mag: ['{i:magic}', 'Magia', 'Magic'] };
    function result(stat, stars, score, replay) {
      mode = null; const d = G.cur(), gain = d.power[stat] >= CAP ? 0 : Math.min(CAP - d.power[stat], stars), pts = stars * 5; d.power[stat] += gain; d.points += pts; const rec = score > (d.best[stat] || 0); if (rec) d.best[stat] = score;
      G.add('fun', 14); G.add('energy', -5); G.add('food', -3); G.dog().play('dance', 3); if (stars > 1) { G.confetti(); G.sfx.applause(); } G.sfx.win(); G.gainXp(8 + stars * 4); const coins = 8 * stars; G.earn(coins); G.did('train'); G.say(stars > 2 ? 'p3' : 'p1', 0.4);
      const s = G.modal('', true), row = h('div', { class: 'stars3' }); for (let i = 0; i < 3; i++) row.append(h('span', { class: i < stars ? 'on' : '', style: 'animation-delay:' + (0.15 + i * 0.25) + 's', }, G.ic('star')));
      s.append(h('h2', { text: [L('¡Buen intento!', 'Nice try!'), L('¡Muy bien!', 'Well done!'), L('¡Increíble!', 'Amazing!')][stars - 1] }), row, h('p', { class: 'bigscore', text: String(score) + (rec ? '  {i:record} ' + L('¡Récord!', 'Record!') : '') }),
        h('p', { class: 'gain', text: STAT[stat][0] + ' ' + L(STAT[stat][1], STAT[stat][2]) + (gain ? ' +' + gain : L(' al máximo', ' maxed out')) + '   {i:trophy} +' + pts + '   ' + COIN(coins) }),
        h('div', { class: 'rowbtns' }, h('button', { class: 'btn ghost small', text: L('Salir', 'Exit'), on: { click: function () { G.closeModal(); leave(); G.home(); hub(); } } }), h('button', { class: 'btn small', text: L('Otra vez', 'Again'), on: { click: function () { G.closeModal(); leave(); replay(); } } })));
      G.save();
    }

    /* ========== 1. the great race (speed) ========== */
    function race() {
      enter(null, 'race'); mode = 'race'; const dog = G.dog(), W = world, spd = G.cur().power.spd; dog.autoIdle = false; dog.root.position.set(0, 0, 0); dog.face(Math.PI); dog.yaw = Math.PI; dog.setHold('idle');
      const sky = document.createElement('canvas'); sky.width = 8; sky.height = 256; const sx = sky.getContext('2d'), sg = sx.createLinearGradient(0, 0, 0, 256); sg.addColorStop(0, '#48aaf3'); sg.addColorStop(0.12, '#a8dbfb'); sg.addColorStop(0.26, '#e6f4fb'); sg.addColorStop(0.4, '#fdf3da'); sx.fillStyle = sg; sx.fillRect(0, 0, 8, 256); const st = new T.CanvasTexture(sky); st.encoding = T.sRGBEncoding; scene.background = st; scene.fog = new T.Fog(lin(0xdcedf6), 20, 64);
      const tex = function (a, b, n, rep, paint) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b; for (let i = 0; i < n; i++) { x.globalAlpha = rnd(0.1, 0.5); x.beginPath(); x.ellipse(rnd(0, 256), rnd(0, 256), rnd(1, 5), rnd(2, 9), 0, 0, TAU); x.fill(); } x.globalAlpha = 1; if (paint) paint(x); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.own = true; return t; };
      const gt = tex('#3c8a2e', '#5aa53c', 900, [40, 40]), rt = tex('#c08c52', '#9c6d3c', 620, [1, 26], function (x) { x.fillStyle = '#f6e3bd'; for (const u of [0, 82, 170, 250]) for (let i = 0; i < 4; i++) x.fillRect(u, i * 64 + 8, 6, 34); });
      const grass = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshStandardMaterial({ map: gt, roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.03, -40); grass.receiveShadow = true; W.add(grass);
      const road = new T.Mesh(new T.PlaneGeometry(4.6, 104), new T.MeshStandardMaterial({ map: rt, color: lin(0xd9cfc4), roughness: 1, envMapIntensity: 0.5 })); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.005, -40); road.receiveShadow = true; W.add(road);
      /* scenery: three leapfrogging chunks */
      const LEN = 30, chunks = [], leafG = new T.SphereGeometry(1, 20, 14), lp = leafG.attributes.position; for (let i = 0; i < lp.count; i++) { const k = 1 + Math.sin(lp.getX(i) * 7 + lp.getY(i) * 5) * Math.sin(lp.getZ(i) * 6) * 0.1; lp.setXYZ(i, lp.getX(i) * k, lp.getY(i) * k, lp.getZ(i) * k); } leafG.computeVertexNormals();
      const inst = function (g, m, list) { const o = new T.InstancedMesh(g, m, list.length), e = new T.Object3D(); list.forEach(function (q, i) { e.position.set(q[0], q[1], q[2]); e.scale.set(q[3], q[4], q[5]); e.rotation.set(0, q[6] || 0, q[7] || 0); e.updateMatrix(); o.setMatrixAt(i, e.matrix); if (q[8]) o.setColorAt(i, lin(q[8])); }); o.castShadow = true; o.frustumCulled = false; return o; };
      /* a tuft: seven curved blades, dark at the root and bright at the tip */
      const tuft = new T.BufferGeometry(); { const p = [], n = [], q = [], ix = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.035, bx = Math.cos(a) * r, bz = Math.sin(a) * r, h = 0.17 + (i * 37 % 11) * 0.009, l = 0.05 + (i % 4) * 0.022, ca = Math.cos(a + 1.57), sa = Math.sin(a + 1.57), o = p.length / 3; [[0, 0.011], [0.55, 0.009], [1, 0]].forEach(function (k) { const y = k[0] * h, d = k[0] * k[0] * l, v = 0.3 + 0.75 * k[0]; (k[1] ? [-1, 1] : [0]).forEach(function (sd) { p.push(bx + Math.cos(a) * d + ca * k[1] * sd, y, bz + Math.sin(a) * d + sa * k[1] * sd); n.push(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35); q.push(v, v, v * 0.92); }); }); ix.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } tuft.setAttribute('position', new T.Float32BufferAttribute(p, 3)); tuft.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); tuft.setAttribute('color', new T.Float32BufferAttribute(q, 3)); tuft.setIndex(ix); }
      /* a crown of real leaves around a shaded heart, and flowers with petals */
      const crown = new T.BufferGeometry(); { const p = [], n = [], q = [], ix = [], up = new T.Vector3(0, 1, 0); const heart = new T.IcosahedronGeometry(0.8, 2), hp = heart.attributes.position; for (let i = 0; i < hp.count; i++) { p.push(hp.getX(i), hp.getY(i), hp.getZ(i)); n.push(hp.getX(i), hp.getY(i), hp.getZ(i)); const v = 0.52 + 0.2 * hp.getY(i); q.push(v, v * 1.05, v * 0.95); ix.push(i); }
        for (let i = 0; i < 480; i++) { const y = clamp(1 - (i + 0.5) / 480 * 2 + rnd(-0.05, 0.05), -1, 1), r = Math.sqrt(1 - y * y), a = i * 2.39996 + rnd(-0.25, 0.25), o = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), c = o.clone().multiplyScalar(0.84 + 0.2 * ((i * 7 % 11) / 11)), e1 = new T.Vector3().crossVectors(o, up).normalize().applyAxisAngle(o, rnd(0, TAU)), nn = o.clone().addScaledVector(e1, rnd(-0.5, 0.5)).normalize(), e2 = new T.Vector3().crossVectors(nn, e1).normalize(), l = rnd(0.12, 0.19), w = l * 0.56, b = p.length / 3, v = (0.62 + 0.34 * (y * 0.5 + 0.5)) * (0.86 + 0.28 * ((i * 13 % 17) / 17));
          [[-1, 0, 0.8], [0, -1, 0.92], [1, 0, 1.14], [0, 1, 1.0]].forEach(function (k) { const t = c.clone().addScaledVector(e1, k[0] * l).addScaledVector(e2, k[1] * w).addScaledVector(o, -k[0] * k[0] * 0.05); p.push(t.x, t.y, t.z); n.push(o.x + e2.x * k[1] * 0.5, o.y + 0.25 + e2.y * k[1] * 0.5, o.z + e2.z * k[1] * 0.5); const s = v * k[2]; q.push(s, s, s * 0.9); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
        crown.setAttribute('position', new T.Float32BufferAttribute(p, 3)); crown.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); crown.setAttribute('color', new T.Float32BufferAttribute(q, 3)); crown.setIndex(ix); }
      const petal = new T.BufferGeometry(); { const p = [], n = [], q = [], ix = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = p.length / 3, pt = function (r, w, y) { p.push(Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w); n.push(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3); }; pt(0.1, 0, 0); pt(0.75, -0.36, 0.22); pt(1.2, 0, 0.12); pt(0.75, 0.36, 0.22); q.push(0.6, 0.6, 0.6, 1, 1, 1, 1.1, 1.1, 1.1, 1, 1, 1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
        const c = new T.SphereGeometry(0.3, 8, 6), cp = c.attributes.position, b = p.length / 3; for (let i = 0; i < cp.count; i++) { p.push(cp.getX(i), cp.getY(i) * 0.7 + 0.12, cp.getZ(i)); n.push(cp.getX(i), cp.getY(i) + 0.1, cp.getZ(i)); q.push(1.1, 0.72, 0.12); } c.index.array.forEach(function (i) { ix.push(i + b); }); petal.setAttribute('position', new T.Float32BufferAttribute(p, 3)); petal.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); petal.setAttribute('color', new T.Float32BufferAttribute(q, 3)); petal.setIndex(ix); }
      const leafM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide, envMapIntensity: 0.45 }), hillM = M(0xffffff, 1);
      const tuftM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide, envMapIntensity: 0.4 });
      for (let c = 0; c < 3; c++) {
        const tufts = []; for (let i = 0; i < 5200; i++) { const sd = i % 2 ? 1 : -1, u = Math.random(), k = rnd(0.8, 1.5); tufts.push([sd * (2.42 + u * u * 8), -0.03, -rnd(0, LEN), k, k * rnd(0.8, 1.25), k, rnd(0, TAU), 0, pick(['#5fae3a', '#74bf42', '#4f9e38', '#8acb4c'])]); }
        const g = new T.Group(), trunks = [], leaves = [], fl = [], posts = [], hills = [];
        for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1, x = sd * rnd(4.6, 15), z = -i / 16 * LEN + rnd(-0.8, 0.8), k = rnd(0.8, 1.4), col = pick(['#3fa845', '#58bd4a', '#2f9450', '#86c93f', '#ff9ec0', '#ffb347']); trunks.push([x, 0.8 * k, z, 0.2 * k, 1.7 * k, 0.2 * k, 0, 0]); leaves.push([x, 2.4 * k, z, 1.15 * k, 1.05 * k, 1.15 * k, i, 0, col], [x + 0.7 * k, 1.95 * k, z + 0.2, 0.75 * k, 0.7 * k, 0.75 * k, i, 0, col], [x - 0.65 * k, 2.05 * k, z - 0.1, 0.8 * k, 0.72 * k, 0.8 * k, i, 0, col]); }
        for (let i = 0; i < 90; i++) { const sd = i % 2 ? 1 : -1, k = rnd(0.07, 0.115); fl.push([sd * rnd(2.8, 8), rnd(0.2, 0.27), -rnd(0, LEN), k, k, k, rnd(0, 3), rnd(-0.4, 0.4), pick(['#ff5c8d', '#ffffff', '#ffd23c', '#b07bff', '#ff8a3c'])]); }
        for (let i = 0; i < 15; i++) for (const sd of [-1, 1]) { posts.push([sd * 2.55, 0.28, -i * 2, 0.1, 0.62, 0.1]); posts.push([sd * 2.55, 0.42, -i * 2 - 1, 0.05, 0.08, 2]); posts.push([sd * 2.55, 0.2, -i * 2 - 1, 0.05, 0.08, 2]); }
        for (let i = 0; i < 4; i++) hills.push([(i % 2 ? 1 : -1) * rnd(20, 32), -1, -i * 7, rnd(7, 11), rnd(3.5, 6), rnd(7, 10), 0, 0, pick(['#4f9e3e', '#3f8f48', '#67ad46'])]);
        g.add(inst(new T.CylinderGeometry(0.7, 1, 1, 8), M(0x8a5a34, 0.95), trunks), inst(crown, leafM, leaves), inst(petal, leafM, fl), inst(new T.BoxGeometry(1, 1, 1), M(0xfff6e4, 0.7), posts), inst(leafG, hillM, hills)); { const lw = inst(tuft, tuftM, tufts); lw.castShadow = false; lw.receiveShadow = true; g.add(lw); } g.position.z = 8 - c * LEN; W.add(g); chunks.push(g);
      }
      const clouds = []; for (let i = 0; i < 6; i++) { const c = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffffff, fog: false }); for (let j = 0; j < 4; j++) { const b = new T.Mesh(leafG, m); b.position.set(j * 1.5 - 2, rnd(-0.2, 0.3), 0); b.scale.set(rnd(1, 1.7), rnd(0.7, 1.1), 1); c.add(b); } c.position.set(rnd(-30, 30), rnd(11, 19), -60); W.add(c); clouds.push(c); }

      const X = 1.42, objs = [], S = { t: 0, len: 45, v: 8.5, lane: 0, y: 0, vy: 0, score: 0, combo: 0, next: 14, dist: 0, turbo: 0, magnet: 0, on: false, safe: 0 };
      const starG = G.starGeo(0.24), gold = new T.MeshStandardMaterial({ color: lin(0xffc21f), metalness: 0.5, roughness: 0.25, emissive: lin(0xff9a00), emissiveIntensity: 0.35 });
      const put = function (kind, lane, z, y) {
        const g = cast(kind, function (g) {
        if (kind === 'star') g.add(new T.Mesh(starG, gold));
        else if (kind === 'bone') { const b = G.boneMesh(0xffffff); b.scale.setScalar(1.7); g.add(b); }
        else if (kind === 'turbo' || kind === 'magnet') { const o1 = new T.Mesh(new T.SphereGeometry(0.33, 20, 14), new T.MeshPhysicalMaterial({ color: kind === 'turbo' ? lin(0xff5c2a) : lin(0x7a5cff), transparent: true, opacity: 0.55, clearcoat: 1, roughness: 0.1 })); g.add(o1); const s = new T.Sprite(new T.SpriteMaterial({ map: G.tex(kind === 'turbo' ? 'rocket' : 'magnet') })); s.scale.setScalar(0.5); g.add(s); }
        else if (kind === 'hurdle') { [-0.58, 0.58].forEach(function (x) { const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.62, 10), M(0xffffff)); p.position.set(x, 0.31, 0); g.add(p); }); for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.194, 10), M(i % 2 ? 0xffffff : 0xff3f6e, 0.4)); b.rotation.z = Math.PI / 2; b.position.set(-0.485 + i * 0.194, 0.46, 0); g.add(b); } window.Fast.weld(g); }
        else if (kind === 'log') { const b = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 1.2, 16), M(0x8a5a34, 0.95)); b.rotation.z = Math.PI / 2; b.position.y = 0.23; g.add(b); [-1, 1].forEach(function (x) { const e = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.02, 16), M(0xf0cf9a)); e.rotation.z = Math.PI / 2; e.position.set(x * 0.605, 0.23, 0); g.add(e); }); window.Fast.weld(g); }
        else { const b = new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 1.15, 26), M(0xe9b94a, 1)); b.rotation.z = Math.PI / 2; b.position.y = 0.58; g.add(b); [-0.3, 0.3].forEach(function (x) { const r = new T.Mesh(new T.TorusGeometry(0.585, 0.025, 6, 28), M(0xb0522a)); r.rotation.y = Math.PI / 2; r.position.set(x, 0.58, 0); g.add(r); }); window.Fast.weld(g); }
        });
        g.position.set(lane * X, y || 0, z); W.add(g); objs.push({ g: g, k: kind, lane: lane, y: y || 0 });
      };
      const pattern = function () {
        const z = -58, r = Math.random(), l = pick([-1, 0, 1]);
        if (r < 0.3) { put(pick(['hurdle', 'log']), l, z); for (let i = -2; i <= 2; i++) put('star', l, z + i * 1.1, 0.5 + 1.15 * Math.cos(i / 2 * 1.2)); }
        else if (r < 0.55) { [-1, 0, 1].forEach(function (q) { if (q !== l) put('hay', q, z); }); for (let i = 0; i < 4; i++) put('star', l, z - 2 + i * 1.2, 0.5); }
        else if (r < 0.72) { [-1, 0, 1].forEach(function (q) { put('hurdle', q, z); }); put('bone', l, z, 1.7); }
        else if (r < 0.86) { for (let i = 0; i < 7; i++) put('star', Math.round(Math.sin(i * 0.8 + l) * 1), z - i * 1.4, 0.5); put('hay', l, z + 3.4); }
        else put(pick(['turbo', 'magnet']), l, z, 0.6);
        S.next = rnd(8, 11) + S.v * 0.22;
      };
      const sc = h('div', { class: 'pillbig', text: '{i:star} 0' }), tm = h('div', { class: 'pillbig', text: '{i:clock} 45' }), cb = h('div', { class: 'pillbig combo', hidden: '' }); topBar(sc, tm, cb);
      const tip = h('div', { class: 'tip', text: L('Desliza: {i:left} {i:right} cambia de carril, {i:up} salta', 'Swipe: {i:left} {i:right} change lane, {i:up} jump') }); box.append(tip);
      camTo([0, 3.3, wide(6.1)], [0, 0.95, -3.5], true); G.music('race'); if (G.first('race')) G.say('g_race'); const tk = token;
      countdown().then(function () { if (tk !== token) return; S.on = true; dog.setHold('run'); dog.play('run', 0); setTimeout(function () { tip.remove(); }, 3500); });
      const act = function (a) { if (!S.on) return; if (a === 'jump') { if (S.y <= 0) { S.vy = 6.4; G.sfx.whoosh(); dog.play('leap', 0); } } else { S.lane = clamp(S.lane + (a === 'left' ? -1 : 1), -1, 1); G.sfx.tap(); } };
      ui.act = act;
      ui.update = function (dt) {
        clouds.forEach(function (c, i) { c.position.x += dt * (0.2 + i * 0.05); });
        const px = dog.root.position; px.x += (S.lane * X - px.x) * Math.min(1, dt * 11); dog.face(Math.PI - (S.lane * X - px.x) * 0.45);
        if (!S.on) return; S.t += dt; const base = 8.5 + S.t * 0.13 + spd * 0.07; S.turbo -= dt; S.magnet -= dt; S.safe -= dt; S.v += ((S.turbo > 0 ? base * 1.7 : base) - S.v) * Math.min(1, dt * 2);
        dog.runRate = Math.min(24, 12 + S.v * 0.7); dog.setGlow(S.turbo > 0 ? 0xff7a1f : 0x9a7cff, S.turbo > 0 || S.magnet > 0 ? 0.8 : 0);
        if (S.vy || S.y > 0) { S.vy -= 17 * dt; S.y += S.vy * dt; if (S.y <= 0) { S.y = 0; S.vy = 0; dog.play('run', 0); G.dust(px); } } px.y = S.y; G.wind(dog, S.v);
        const mv = S.v * dt; S.dist += mv; gt.offset.y += mv / 3; rt.offset.y += mv / 4; chunks.forEach(function (c) { c.position.z += mv; if (c.position.z > 8 + LEN) c.position.z -= LEN * 3; });
        S.next -= mv; if (S.next <= 0 && S.t < S.len - 3) pattern(); if (Math.random() < dt * 9 && S.y === 0) G.dust(px);
        for (let i = objs.length - 1; i >= 0; i--) {
          const o = objs[i], p = o.g.position, good = o.k === 'star' || o.k === 'bone' || o.k === 'turbo' || o.k === 'magnet'; p.z += mv; if (good) o.g.rotation.y += dt * 3;
          if (good && S.magnet > 0 && p.z > -7) { p.x += (px.x - p.x) * dt * 9; p.y += (S.y + 0.5 - p.y) * dt * 9; }
          if (p.z > -0.75 && p.z < 0.55 && Math.abs(p.x - px.x) < 0.68) {
            if (good) { if (Math.abs(p.y - S.y - 0.55) < 0.85) { S.combo++; const v = (o.k === 'bone' ? 50 : 10) * (1 + Math.floor(S.combo / 10)); S.score += v; G.sfx.coin(S.combo); G.burst('star', p, 4, { size: 0.22, vy: 0.8 }); if (o.k === 'turbo') { S.turbo = 3.5; G.sfx.power(); G.banner('{i:rocket} TURBO', 800); } if (o.k === 'magnet') { S.magnet = 7; G.sfx.power(); G.banner(L('{i:magnet} IMÁN', '{i:magnet} MAGNET'), 800); } W.remove(o.g); objs.splice(i, 1); continue; } }
            else if (S.turbo > 0) { G.burst('star', p, 10, { size: 0.3, v: 4 }); G.sfx.boom(); S.score += 25; cam.shake = 0.12; W.remove(o.g); objs.splice(i, 1); continue; }
            else if (S.safe <= 0 && !(o.k !== 'hay' && S.y > 0.34)) { S.safe = 1.3; S.combo = 0; S.v *= 0.35; cam.shake = 0.22; G.sfx.bonk(); dog.play('stumble', 0.55); floatAt(L('¡Ups!', 'Oops!'), dog.point('head'), 'bad'); }
          }
          if (p.z > 7) { W.remove(o.g); objs.splice(i, 1); }
        }
        UI.set(sc, '{i:star} ' + S.score); UI.set(tm, '{i:clock} ' + Math.max(0, Math.ceil(S.len - S.t))); cb.hidden = S.combo < 10; UI.set(cb, '{i:fire} x' + (1 + Math.floor(S.combo / 10)));
        camTo([px.x * 0.45, 3.3 + S.y * 0.25, wide(6.1)], [px.x * 0.55, 0.95 + S.y * 0.3, -3.5]); cam.k = 9;
        if (S.t >= S.len) { S.on = false; dog.setHold('idle'); dog.play('idle', 0); px.y = 0; dog.face(0.2); camTo([0.6, 1.5, wide(4.4)], [0, 0.8, 0]); result('spd', S.score > 1500 ? 3 : S.score > 650 ? 2 : 1, S.score, race); }
      };
    }

    /* ========== 2. tug of war (strength) ========== */
    function tug() {
      enter('camp', 'park'); mode = 'tug'; const dog = G.dog(), g = dog.growth, foe = pick(RIVALS.slice(0, 9)), lvl = G.cur().power.str; rival = G.spawnDog(foe, g); world.add(rival.root); dog.autoIdle = false;
      const Z = 0.2, gap = G.tall() ? 1.25 : 1.75; let pull = 0, t = 0, on = false, mark = 0, dir = 1, hits = 0, score = 0, perfect = 0; dog.root.position.set(-gap, 0, Z); rival.root.position.set(gap, 0, Z); const fy = G.tall() ? 1.12 : 1.3; dog.face(fy); rival.face(-fy); dog.setHold('tug'); rival.setHold('tug'); dog.play('tug', 0); rival.play('tug', 0);
      const rope = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1, 12), M(0xf2dcae, 0.95)); rope.castShadow = true; world.add(rope); const flag = new T.Mesh(new T.BoxGeometry(0.05, 0.36, 0.26), M(0xff3f6e)); world.add(flag);
      const line = new T.Mesh(new T.PlaneGeometry(0.1, 2.4), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.01, Z); world.add(line);
      const zone = h('i', { class: 'zone' }), sweet = h('i', { class: 'sweet' }), mk = h('b', {}), bar = h('div', { class: 'timing' }, zone, sweet, mk), btn = h('button', { class: 'btn pull', text: L('¡JALA!', 'PULL!') }), prog = h('i', {}), tm = h('div', { class: 'pillbig', text: '{i:clock} 30' });
      topBar(h('div', { class: 'tugbar' }, h('span', { text: G.cur().name }), h('div', {}, prog), h('span', { text: foe.name })), tm); box.append(h('div', { class: 'advbottom' }, h('p', { class: 'tip2', text: L('Toca cuando la patita esté en lo verde', 'Tap when the paw is on green') }), bar, btn)); UI.set(mk, '{i:paw}');
      let zc = 0.5, zw = 0.26 + Math.min(0.1, lvl * 0.004); const place = function () { zc = rnd(0.22, 0.78); zone.style.left = (zc - zw / 2) * 100 + '%'; zone.style.width = zw * 100 + '%'; sweet.style.left = (zc - zw / 7) * 100 + '%'; sweet.style.width = zw / 3.5 * 100 + '%'; }; place();
      camTo([0, 1.7, wide(G.tall() ? 3.6 + 1.5 * g : 6.3)], [0, G.tall() ? 0.35 : 0.65, 0], true); G.music('battle'); if (G.first('tug')) G.say('g_tug'); const tk = token; countdown().then(function () { if (tk === token) on = true; });
      const go = function () {
        if (!on) return; const e = Math.abs(mark - zc), p = dog.point('head');
        if (e < zw / 7) { pull += 0.17 + lvl * 0.004; perfect++; score += 100; G.sfx.power(); floatAt(L('¡PERFECTO!', 'PERFECT!'), p, 'gold'); G.burst('star', p, 8, { size: 0.28 }); cam.shake = 0.08; dog.tugPull = 1.4; }
        else if (e < zw / 2) { pull += 0.1 + lvl * 0.003; score += 50; G.sfx.good(); floatAt(L('¡Bien!', 'Good!'), p); dog.tugPull = 1; } else { pull -= 0.05; G.sfx.bonk(); floatAt(L('¡Casi!', 'Almost!'), p, 'bad'); rival.tugPull = 1; }
        hits++; G.dust(dog.root.position); place();
      };
      btn.addEventListener('pointerdown', go); ui.act = function (a) { if (a === 'tap' || a === 'jump') go(); };
      ui.update = function (dt) {
        dog.tugPull = (dog.tugPull || 0) * Math.exp(-dt * 3); rival.tugPull = (rival.tugPull || 0) * Math.exp(-dt * 3); if (Math.random() < dt * 0.9) rival.tugPull = 1; rival.update(dt);
        if (on) { t += dt; mark += dir * dt * (0.95 + t * 0.022 + hits * 0.006); if (mark > 1) { mark = 1; dir = -1; } if (mark < 0) { mark = 0; dir = 1; } pull -= dt * 0.052; pull = clamp(pull, -1, 1); }
        mk.style.left = mark * 100 + '%'; prog.style.width = (50 + pull * 50) + '%'; UI.set(tm, '{i:clock} ' + Math.max(0, Math.ceil(30 - t))); const o = -pull * 0.85; dog.root.position.x += (-gap + o - dog.root.position.x) * dt * 5; rival.root.position.x += (gap + o - rival.root.position.x) * dt * 5;
        const a = dog.point('mouth', new T.Vector3()), b = rival.point('mouth', new T.Vector3()), mid = a.clone().add(b).multiplyScalar(0.5); rope.position.copy(mid); rope.scale.y = a.distanceTo(b) + 0.14; rope.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); flag.position.copy(mid); flag.position.y -= 0.2;
        if (on && (t >= 30 || Math.abs(pull) >= 1)) { on = false; const win = pull > 0; score = Math.max(0, score + Math.round((30 - t) * 20 * (win ? 1 : 0))); dog.tugPull = rival.tugPull = 0; dog.setHold('idle'); rival.setHold(win ? 'dizzy' : 'idle'); rival.play(win ? 'dizzy' : 'happy', 0); dog.face(0.4); mode = null; const tt = token; ui.after = function (dt2) { if (rival) rival.update(dt2); }; dog.play('happy', 1); G.after(0.9, function () { if (tt === token) result('str', pull >= 1 && perfect > 3 ? 3 : win ? 2 : 1, score, tug); }); }
      };
    }

    /* ========== 3. star rain (magic) ========== */
    function rain() {
      enter('sky', 'magic'); mode = 'rain'; const dog = G.dog(), mag = G.cur().power.mag, el = EL[G.cur().element]; dog.autoIdle = false; dog.root.position.set(0, 0, 0.4); dog.face(0); dog.setHold('ready'); dog.play('ready', 0); dog.setGlow(el.c, 0.5);
      let t = 0, on = false, score = 0, combo = 0, tx = 0, next = 0, fever = 0, meter = 0; const objs = [], LEN = 40, sc = h('div', { class: 'pillbig', text: '{i:magic} 0' }), tm = h('div', { class: 'pillbig', text: '{i:clock} 40' }), fb = h('i', {}); topBar(sc, tm, h('div', { class: 'fever' }, fb)); const tip = h('div', { class: 'tip', text: L('Arrastra a tu perrito para atrapar estrellas. ¡Cuidado con el lodo!', 'Drag your puppy to catch stars. Watch out for mud!') }); box.append(tip);
      const hw = function () { return Math.min(3.1, Math.tan(camera.fov / 2 * Math.PI / 180) * wide(6.8) * camera.aspect * 0.86); };
      camTo([0, 1.9, wide(6.8)], [0, 1.45, 0], true); G.music('race'); if (G.first('rain')) G.say('g_rain'); const tk = token; countdown().then(function () { if (tk === token) { on = true; setTimeout(function () { tip.remove(); }, 2500); } });
      const starG = G.starGeo(0.24), mats = {}; const mm = function (c) { return mats[c] || (mats[c] = new T.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.3 })); };
      ui.drag = function (nx) { tx = nx * hw() * 1.1; };
      ui.act = function (a) { if (a === 'left') tx -= 1; if (a === 'right') tx += 1; };
      ui.update = function (dt) {
        const p = dog.root.position; tx = clamp(tx, -hw(), hw()); const dx = tx - p.x, sp = 5.5 + mag * 0.12; const step = clamp(dx, -sp * dt * 1.3, sp * dt * 1.3); p.x += step; const run = Math.abs(dx) > 0.12; dog.face(run ? Math.sign(dx) * 1.2 : 0); if (run && dog.action !== 'run' && dog.action !== 'stumble' && dog.action !== 'happy') { dog.runRate = 19; dog.play('run', 0); } if (!run && dog.action === 'run') dog.play('ready', 0);
        dog.lookY = 0.8; if (!on) return; t += dt; next -= dt; fever -= dt;
        if (next <= 0) { next = Math.max(0.2, 0.62 - t * 0.008) * (fever > 0 ? 0.35 : 1); const r = Math.random(), k = fever > 0 ? 'star' : r < 0.2 ? 'mud' : r < 0.26 ? 'big' : r < 0.31 ? 'heart' : 'star', c0 = pick([0xffd23c, el.c]); const g = cast(k + (k === 'star' ? c0 : ''), function (g) {
          if (k === 'mud') { const m = new T.Mesh(new T.SphereGeometry(0.24, 18, 14), M(0x6b4022, 0.5)); m.scale.y = 1.1; g.add(m); for (let i = 0; i < 4; i++) { const q = new T.Mesh(new T.SphereGeometry(0.08, 10, 8), M(0x54301a, 0.5)); q.position.set(Math.sin(i * 1.7) * 0.2, Math.cos(i * 2.1) * 0.2, 0.1); g.add(q); } }
          else if (k === 'heart') { const s = new T.Sprite(new T.SpriteMaterial({ map: G.tex('heart') })); s.scale.setScalar(0.6); g.add(s); } else { const m = new T.Mesh(starG, mm(k === 'big' ? 0xff7ad8 : c0)); if (k === 'big') m.scale.setScalar(1.7); g.add(m); }
          if (k !== 'mud') { const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: k === 'big' ? 0xff7ad8 : 0xffe28a, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.55 })); gl.scale.setScalar(k === 'big' ? 1.8 : 1.1); g.add(gl); } });
          g.position.set(rnd(-hw(), hw()), 5, 0.4); world.add(g); objs.push({ g: g, k: k, v: rnd(2, 2.9) + t * 0.035, s: rnd(0, 6) }); }
        for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i], q = o.g.position; q.y -= o.v * dt; q.x += Math.sin(t * 2 + o.s) * dt * 0.35; o.g.children[0].rotation.y += dt * 3;
          const hit = Math.abs(q.x - p.x) < 0.72 && q.y < 1.75 * dog.growth && q.y > 0.15;
          if (hit) { if (o.k === 'mud') { combo = 0; meter = Math.max(0, meter - 0.3); cam.shake = 0.15; G.sfx.splat(); dog.play('stumble', 0.5); G.burst('dot', q, 14, { size: 0.12, v: 3, g: 6, color: 0x6b4022 }); G.dirty(); floatAt(L('¡Plaf!', 'Splat!'), q, 'bad'); } else { combo++; meter += o.k === 'big' ? 0.3 : 0.055; const v = (o.k === 'big' ? 50 : o.k === 'heart' ? 30 : 10) * (fever > 0 ? 2 : 1) * (1 + Math.floor(combo / 10)); score += v; G.sfx.coin(combo); G.burst(o.k === 'heart' ? 'heart' : 'star', q, 5, { size: 0.26, v: 2 }); float('+' + v, screen(q)[0], screen(q)[1], v > 40 ? 'gold' : ''); if (meter >= 1) { meter = 0; fever = 5; G.sfx.power(); G.banner(L('¡LLUVIA MÁGICA!', 'MAGIC SHOWER!'), 1000); dog.setGlow(el.c, 1.1); } } }
          if (hit || q.y < 0) { world.remove(o.g); objs.splice(i, 1); } }
        if (fever <= 0) dog.setGlow(el.c, 0.4); fb.style.width = (fever > 0 ? fever / 5 : meter) * 100 + '%'; UI.set(sc, '{i:magic} ' + score); UI.set(tm, '{i:clock} ' + Math.max(0, Math.ceil(LEN - t)));
        if (t >= LEN) { on = false; objs.forEach(function (o) { world.remove(o.g); }); dog.lookY = 0; dog.setHold('idle'); dog.setGlow(null, 0); result('mag', score > 1300 ? 3 : score > 550 ? 2 : 1, score, rain); }
      };
    }

    /* ========== battles ========== */
    function fighterFromDog(d) { const heart = Math.round((d.stats.food + d.stats.fun + d.stats.clean + d.stats.energy + d.stats.love) / 500 * 6) + d.level; return { name: d.name, el: d.element, str: d.power.str, spd: d.power.spd, mag: d.power.mag, heart: heart, hp: 72 + heart * 5 }; }
    function fighterFromRival(i) { const s = 3 + i * 2.1; return { name: RIVALS[i].name, el: RIVALS[i].el, str: s, spd: s * 0.9, mag: s, heart: 4 + i * 0.6, hp: Math.round(56 + i * 20) }; }
    function dmg(a, b, mv, timing) { let v = 0, m = 1; if (mv === 'bark') v = 10 + a.str * 1.1; if (mv === 'power') { v = 9 + a.mag * 1.15; m = EL[a.el].beats === b.el ? 1.5 : EL[b.el].beats === a.el ? 0.75 : 1; } if (mv === 'rush') v = 8.5 + a.spd * 1.1; if (mv === 'super') v = 24 + (a.str + a.mag + a.spd) * 0.55; return { v: Math.max(1, Math.round(v * m * timing * rnd(0.93, 1.07))), m: m }; }
    function battle(info) {
      enter('arena', 'arena'); mode = 'battle'; const dog = G.dog(), d = G.cur(), me = fighterFromDog(d), foe = info.fighter, tk = token; let over = false, bust = 1; dog.autoIdle = false;
      rival = G.spawnDog(info.rival, info.growth || dog.growth * 0.98); world.add(rival.root); const TALL = G.tall(), PX = TALL ? 0.62 + 0.5 * Math.max(dog.growth, rival.growth) : 1.75; dog.root.position.set(-PX, 0, TALL ? -0.3 : 0.35); rival.root.position.set(PX, 0, TALL ? -0.75 : -0.25); const fy = TALL ? 0.95 : 1.2; dog.face(fy); rival.face(-fy); [dog, rival].forEach(function (q) { q.setHold('ready'); q.play('ready', 0); });
      me.max = me.hp; foe.max = foe.hp; me.sup = foe.sup = 0; me.heals = 2; foe.heals = 1;
      const panel = function (f, right) { const hp = h('i', {}), gh = h('u', {}), sp = h('i', {}), n = h('small', {}); f.ui = function () { hp.style.width = Math.max(0, f.hp / f.max * 100) + '%'; gh.style.width = hp.style.width; hp.style.background = f.hp / f.max > 0.5 ? '#4fcf86' : f.hp / f.max > 0.22 ? '#ffc843' : '#ff5c6a'; sp.style.width = f.sup + '%'; n.textContent = Math.max(0, Math.round(f.hp)) + ' / ' + f.max; }; const p = h('div', { class: 'fpanel' + (right ? ' r' : '') }, h('b', { text: EL[f.el].i + ' ' + f.name }), h('div', { class: 'hpbar' }, gh, hp), h('div', { class: 'spbar' }, sp), n); f.ui(); return p; };
      topBar(panel(me), panel(foe, true)); const bottom = h('div', { class: 'advbottom' }), say = h('div', { class: 'say' }), moves = h('div', { class: 'moves' }); bottom.append(say, moves); box.append(bottom);
      /* upright, the camera goes back until both dogs fit between the edges, over the empty steps on this side */
      const far = clamp((PX + 0.55 * dog.growth) / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect), 7.4, 11.4), base = function () { camTo(TALL ? [0, 0.6 + far * 0.23 + Math.max(0, far - 9) * 0.25, far] : [0, 1.65, wide(6.9)], TALL ? [0, 0.42, -0.5] : [0, 0.85, 0]); cam.k = 3.5; }; camTo([-3.4, 1.0, 3.6], [1.2, 0.8, -0.2], true); G.music('battle'); if (G.first('battle')) G.say('g_battle');
      const side = function (f) { return f === me ? dog : rival; };
      const effect = { fire: 'spark', leaf: 'leaf', bolt: 'spark', water: 'drop' };

      /* a ring closes on the target: tap when it matches */
      function ring(at, good, bad) {
        return new Promise(function (res) {
          const inner = h('div', { class: 'ringIn ' + (bad ? 'blue' : '') }), outer = h('div', { class: 'ringOut ' + (bad ? 'blue' : '') }), wrap = h('div', { class: 'ring' }, inner, outer); box.append(wrap); const v = at.point('body', new T.Vector3()), s = screen(v); wrap.style.left = clamp(s[0], 74, innerWidth - 74) + 'px'; wrap.style.top = s[1] + 'px';
          const dur = 1.05 - Math.min(0.25, (foe.max - 50) / 900), win = 0.085 + me.spd * 0.0022; let t = 0; const t0 = 0.8 * dur;
          const done = function (r) { ui.ring = null; wrap.classList.add('done'); setTimeout(function () { wrap.remove(); }, 200); res(r); };
          ui.ring = { tick: function (dt) { t += dt; outer.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.6, 1 + (1 - t / t0) * 1.9) + ')'; if (t > dur + 0.12) done(0); }, tap: function () { const e = Math.abs(t - t0); if (t < 0.18) return; done(e < win * 0.6 ? 2 : e < win * 1.9 ? 1 : 0); } };
        });
      }
      function orb(c, size) { const g = new T.Group(); const a = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, blending: T.AdditiveBlending, depthWrite: false })); a.scale.setScalar(size * 2.6); const b = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: T.AdditiveBlending, depthWrite: false })); b.scale.setScalar(size * 1.2); g.add(a, b); world.add(g); return g; }
      function flash(op) { const f = h('div', { class: 'flash', style: 'opacity:' + op }); box.append(f); setTimeout(function () { f.style.opacity = 0; }, 30); setTimeout(function () { f.remove(); }, 400); }
      const anims = []; const tween = function (dur, fn) { return new Promise(function (r) { anims.push({ t: 0, d: dur, f: fn, r: r }); }); };
      function hurt(f, amount, mult, blocked) {
        const q = side(f), p = q.point('head', new T.Vector3()); f.hp = Math.max(0, f.hp - amount); f.sup = Math.min(100, f.sup + (f === me ? 16 : 13)); f.ui(); floatAt('-' + amount, p, f === me ? 'bad' : 'gold'); cam.shake = Math.min(0.35, 0.08 + amount * 0.006); G.sfx.boom(); if (!blocked) q.play('hit', 0.5);
        if (mult > 1) G.after(0.15, function () { floatAt(L('¡Súper efectivo!', 'Super effective!'), p, 'gold'); }); if (mult < 1) G.after(0.15, function () { floatAt(L('Resiste un poco', 'Not very effective'), p); });
      }
      async function perform(f, mv, timing, blockP) {
        const e = f === me ? foe : me, A = side(f), B = side(e), el = EL[f.el], from = A.root.position.x, sg = Math.sign(B.root.position.x - from), a = new T.Vector3(), b = new T.Vector3();
        let guard = blockP && mv !== 'super' ? blockP() : Promise.resolve(0); const cut = function (g) { return g === 2 ? 0.25 : g === 1 ? 0.6 : 1; };
        const shield = function (g) { if (!g) return; floatAt(g === 2 ? L('¡BLOQUEO PERFECTO!', 'PERFECT BLOCK!') : L('¡Bloqueado!', 'Blocked!'), B.point('body', b), 'blue'); B.play('block', 0.5); G.sfx.shield(); const s = orb(0x6fd0ff, 1); s.position.copy(B.point('body', b)); tween(0.4, function (u) { s.scale.setScalar(1 + u); s.children.forEach(function (c) { c.material.opacity = 1 - u; }); }).then(function () { gone(s); }); };
        if (mv === 'heal') { A.play('howl', 1.3); A.setGlow(0xff7ab0, 0.9); G.sfx.heal(); const v = Math.round((14 + f.heart * 1.5) * (1 + timing * 0.25)); await wait(0.6); f.hp = Math.min(f.max, f.hp + v); f.ui(); floatAt('+' + v + ' {i:heart}', A.point('head', a), 'green'); G.burst('heart', A.point('body', a), 12, { size: 0.32, vy: 1.3 }); await wait(0.8); A.setGlow(null, 0); return; }
        if (mv === 'super') { camTo([from + sg * 2.2, 0.9, 3.0], [from, 0.8, 0]); cam.k = 6; G.banner(L('¡SÚPER PODER!', 'SUPER POWER!'), 1100); G.sfx.charge(); A.setGlow(el.c, 1.7); A.play('howl', 1.0); for (let i = 0; i < 14; i++) G.after(i * 0.06, function () { G.burst('star', A.point('body', a), 2, { size: 0.35, v: 3, vy: 1.6 }); }); await wait(1.0); A.play('flip', 1.0); G.sfx.whoosh(); await wait(0.75); base(); cam.k = 7; await wait(0.45); if (blockP) guard = blockP(); }
        if (mv === 'bark') { A.play('cast', 0.9); await wait(0.42); G.bark(A); const p0 = A.point('mouth', a).clone(), p1 = B.point('body', b).clone(); for (let i = 0; i < 4; i++) { const r = new T.Mesh(new T.TorusGeometry(0.2, 0.035, 8, 28), new T.MeshBasicMaterial({ color: 0xfff3b0, transparent: true })); world.add(r); r.lookAt(p1); tween(0.55, function (u) { const k = clamp(u * 1.35 - i * 0.11, 0, 1); r.position.lerpVectors(p0, p1, k); r.scale.setScalar(0.5 + k * 2.4); r.material.opacity = k <= 0 || k >= 1 ? 0 : 1 - k * 0.6; r.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), p1.clone().sub(p0).normalize()); }).then(function () { gone(r); }); } await wait(0.42); }
        if (mv === 'rush') { const g = await guard; A.face(sg * 1.45); A.play('dash', 0.35); G.sfx.whoosh(); const x1 = B.root.position.x - sg * 0.7 * (A.growth + B.growth), z0 = A.root.position.z; await tween(0.3, function (u) { A.root.position.x = from + (x1 - from) * u; A.root.position.z = z0 + (B.root.position.z - z0) * u * 0.6; G.dust(A.root.position); }); const r = dmg(f, e, mv, timing), n = 3; shield(g); for (let i = 0; i < n; i++) { A.play('jumpCatch', 0.22); G.burst('star', B.point('body', b), 6, { size: 0.3, v: 4 }); hurt(e, Math.max(1, Math.round(r.v / n * cut(g))), 1, g > 0); await wait(0.2); } A.play('dash', 0.4); await tween(0.38, function (u) { A.root.position.x = x1 + (from - x1) * u; A.root.position.z = z0 + (1 - u) * (B.root.position.z - z0) * 0.6; A.root.position.y = Math.sin(u * Math.PI) * 0.5; }); A.root.position.set(from, 0, z0); A.face(sg * fy); A.play('ready', 0); await wait(0.25); return; }
        if (mv === 'power' || mv === 'super') {
          const big = mv === 'super' ? 1.9 : 1; if (mv === 'power') { A.setGlow(el.c, 1.0); G.sfx.charge(); } A.play('cast', 1.0); const o = orb(el.c, 0.05), p0 = new T.Vector3(); await tween(0.45, function (u) { A.point('mouth', p0); p0.x += sg * 0.28; o.position.copy(p0); o.scale.setScalar(1 + u * 9 * big); if (Math.random() < 0.6) G.burst(effect[f.el], p0, 1, { size: 0.2, v: 1.5, color: el.c2, spread: 0.7 }); });
          G.sfx[f.el](); const p1 = B.point('body', b).clone(); if (f.el === 'bolt') { flash(0.5); for (let k = 0; k < 3 * big; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new T.Vector3(p1.x + (i === 12 ? 0 : rnd(-0.35, 0.35)), 6 * (1 - u) + p1.y * u, p1.z + rnd(-0.1, 0.1))); } const tb = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 24, 0.05 * big, 6), new T.MeshBasicMaterial({ color: k % 2 ? 0xffffff : 0xffe14a, transparent: true })); world.add(tb); tween(0.35 + k * 0.08, function (u) { tb.material.opacity = Math.sin(u * 30) > -0.3 ? 1 - u : 0; }).then(function () { gone(tb); tb.geometry.dispose(); }); } gone(o); await wait(0.12); }
          else { await tween(0.42, function (u) { o.position.lerpVectors(p0, p1, u); o.position.y += Math.sin(u * Math.PI) * (f.el === 'leaf' ? 0.2 : 0.5); if (f.el === 'leaf') o.position.z += Math.sin(u * 14) * 0.4; G.burst(effect[f.el], o.position, f.el === 'fire' ? 2 : 1, { size: 0.24 * big, v: 1, vy: 0.4, color: f.el === 'leaf' ? el.c : el.c2, life: 0.5, spread: 0.35 * big }); }); gone(o); }
          G.burst(effect[f.el], p1, 22 * big, { size: 0.34, v: 5, vy: 1.6, g: f.el === 'water' ? 7 : 2, color: pick([el.c, el.c2]), life: 0.8 }); const w = orb(el.c, 0.8); w.position.copy(p1); tween(0.4, function (u) { w.scale.setScalar(1 + u * 3 * big); w.children.forEach(function (c) { c.material.opacity = 1 - u; }); }).then(function () { gone(w); }); if (big > 1) flash(0.8); G.after(0.4, function () { A.setGlow(null, 0); });
        }
        const g = await guard, r = dmg(f, e, mv, timing); shield(g); hurt(e, Math.max(1, Math.round(r.v * cut(g))), r.m, g > 0); if (g && e === me) { me.sup = Math.min(100, me.sup + 10 * g); me.ui(); } await wait(0.85);
      }
      function choose() {
        return new Promise(function (res) {
          say.textContent = L('¿Qué hace ' + d.name + '?', 'What will ' + d.name + ' do?'); moves.textContent = ''; const el = EL[me.el], eff = el.beats === foe.el ? '{i:up}' : EL[foe.el].beats === me.el ? '{i:down}' : '';
          [['bark', '{i:bark}', L('Ladrido ¡BUM!', 'BOOM bark'), '{i:strong} ' + me.str], ['power', el.i, L(el.mv[0], el.mv[1]), '{i:magic} ' + me.mag + ' ' + eff], ['rush', '{i:speed}', L('Carrera triple', 'Triple rush'), '{i:speed} ' + me.spd], ['heal', '{i:heart}', L('Mimos', 'Cuddles'), 'x' + me.heals], ['super', '{i:northstar}', L('SÚPER PODER', 'SUPER POWER'), Math.round(me.sup) + '%']].forEach(function (m) {
            const off = (m[0] === 'heal' && !me.heals) || (m[0] === 'super' && me.sup < 100), b = h('button', { class: 'move ' + m[0], on: { click: function () { if (off) return; G.sfx.tap(); moves.textContent = ''; say.textContent = m[2]; res(m[0]); } } }, h('span', { text: m[1] }), h('b', { text: m[2] }), h('small', { text: m[3] })); if (off) b.disabled = true; if (m[0] === 'super' && !off) b.classList.add('ready'); if (m[0] === 'power') b.style.setProperty('--mv', '#' + el.c.toString(16).padStart(6, '0')); moves.append(b);
          });
        });
      }
      const alive = function () { return tk === token; };
      (async function () {
        await wait(0.3); base(); cam.k = 1.6; G.bark(dog); dog.play('bark', 0.84); await wait(0.9); G.bark(rival); rival.play('bark', 0.84); await wait(0.6); G.banner(d.name + '  VS  ' + foe.name, 1400); await wait(1.5); let turn = me.spd >= foe.spd ? me : foe;
        while (alive() && me.hp > 0 && foe.hp > 0) {
          base();
          if (turn === me) {
            const mv = await choose(); if (!alive()) return; let tm = 0; say.textContent = L('¡Toca cuando los círculos se junten!', 'Tap when the circles meet!'); tm = await ring(mv === 'heal' ? dog : rival); if (!alive()) return; if (tm) { floatAt(tm === 2 ? L('¡PERFECTO!', 'PERFECT!') : L('¡Bien!', 'Good!'), dog.point('head', new T.Vector3()), tm === 2 ? 'gold' : ''); G.sfx[tm === 2 ? 'power' : 'go'](); } if (tm === 2) bust++;
            if (mv === 'super') me.sup = 0; else if (mv !== 'heal') me.sup = Math.min(100, me.sup + 18 + tm * 9); if (mv === 'heal') { me.heals--; } me.ui(); say.textContent = ''; await perform(me, mv, mv === 'heal' ? tm : [1, 1.25, 1.55][tm]); turn = foe;
          } else {
            let mv = pick(['bark', 'power', 'power', 'rush']); if (foe.sup >= 100) mv = 'super'; else if (foe.hp < foe.max * 0.3 && foe.heals && Math.random() < 0.5) { mv = 'heal'; foe.heals--; } if (mv === 'super') foe.sup = 0; else foe.sup = Math.min(100, foe.sup + 15); foe.ui(); await wait(0.35);
            say.textContent = mv === 'heal' ? L(foe.name + ' se da ánimos', foe.name + ' cheers up') : L('¡' + foe.name + ' ataca! Toca para bloquear', foe.name + ' attacks! Tap to block'); await perform(foe, mv, mv === 'heal' ? 0 : rnd(0.85, 1.05), mv === 'heal' ? null : function () { return ring(dog, 0, true); }); turn = me; say.textContent = '';
          }
          if (!alive()) return;
        }
        if (over || !alive()) return; over = true; finish(foe.hp <= 0);
      })();
      function finish(win) {
        moves.textContent = ''; say.textContent = ''; const w = win ? dog : rival, l = win ? rival : dog; l.setHold('dizzy'); l.play('dizzy', 0); w.play('happy', 1.26, function () { w.setHold('idle'); w.play('dance', 4); }); camTo([win ? -0.4 : 0.4, TALL ? 2.5 : 1.6, TALL ? Math.min(8.7, wide(5)) : wide(6.6)], [win ? -0.8 : 0.8, 1.15, 0]); cam.k = 2;
        if (win) { G.sfx.level(); G.confetti(); G.banner(L('¡GANASTE!', 'YOU WIN!'), 2000); } else { G.sfx.heal(); G.banner(L('¡Buen duelo!', 'Good duel!'), 1800); }
        G.after(2.3, function () { if (tk === token) info.done(win, bust); });
      }
      ui.act = function (a) { if ((a === 'tap' || a === 'jump') && ui.ring) ui.ring.tap(); };
      ui.update = function (dt) { if (rival) rival.update(dt); if (ui.ring) ui.ring.tick(dt); for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; const u = Math.min(1, a.t / a.d); a.f(u); if (u >= 1) { anims.splice(i, 1); a.r(); } } };
      ui.after = null;
    }
    function endCard(win, title, lines, again) {
      mode = null; ui.after = function (dt) { if (rival) rival.update(dt); }; const s = G.modal('', true); s.append(h('h2', { text: title }), h('div', { class: 'medal' }, G.ic(win ? 'trophy' : 'friends'))); lines.forEach(function (x) { s.append(h('p', { class: 'gain', text: x })); });
      s.append(h('div', { class: 'rowbtns' }, h('button', { class: 'btn ghost small', text: L('Volver', 'Back'), on: { click: function () { G.closeModal(); leave(); G.home(); hub(); } } }), h('button', { class: 'btn small', text: again[0], on: { click: function () { G.closeModal(); leave(); again[1](); } } }))); G.save();
    }
    function cup(i) {
      const d = G.cur(); battle({ rival: RIVALS[i], fighter: fighterFromRival(i), done: function (win) {
        const first = win && i === d.cup, lines = []; G.add('fun', 12); G.add('energy', -6); G.add('food', -4);
        if (win) { const pts = first ? 15 + i * 3 : 6, coins = first ? 34 + i * 4 : 18; d.points += pts; d.wins++; G.earn(coins); G.did('win'); lines.push('{i:trophy} +' + pts + '   ' + COIN(coins)); if (first) { d.cup++; ['str', 'spd', 'mag'].forEach(function (k) { d.power[k] = Math.min(CAP, d.power[k] + 1); }); lines.push(L('Todos tus poderes suben +1', 'All your powers go up +1')); if ((i + 1) % 4 === 0) { const c = (i + 1) / 4 - 1; d.statues = Math.max(d.statues, c + 1); lines.push(CUPS[c].i + ' ' + L('¡Ganaste la ' + CUPS[c].es + '! Tu estatua ya está en la sala.', 'You won the ' + CUPS[c].en + '! Your statue is in the living room.')); } } lines.push(L(RIVALS[i].name + ' ahora es tu amigo', RIVALS[i].name + ' is now your friend')); G.gainXp(22 + i * 2); }
        else { d.points += 3; G.earn(8); lines.push('{i:trophy} +3   ' + COIN(8), L('Entrena un poco más y vuelve. ' + RIVALS[i].name + ' te espera.', 'Train a bit more and come back. ' + RIVALS[i].name + ' is waiting.'), hintFor(d, i)); G.gainXp(8); }
        const nx = win && i + 1 < 12 && i + 1 <= d.cup; endCard(win, win ? L('¡Victoria!', 'Victory!') : L('¡Casi lo logras!', 'So close!'), lines, nx ? [L('Siguiente rival', 'Next rival'), function () { cup(i + 1); }] : win ? [L('Repetir', 'Replay'), function () { cup(i); }] : [L('Revancha', 'Rematch'), function () { cup(i); }]);
      } });
    }
    function hintFor(d, i) { const low = ['str', 'spd', 'mag'].sort(function (a, b) { return d.power[a] - d.power[b]; })[0]; const care = (d.stats.food + d.stats.fun + d.stats.clean + d.stats.energy + d.stats.love) / 5; return care < 60 ? L('Consejo: con comida, baño y sueño tendrá más vida.', 'Tip: food, a bath and sleep give more health.') : L('Consejo: entrena ', 'Tip: train ') + STAT[low][0] + ' ' + L(STAT[low][1], STAT[low][2]); }

    /* ========== friend codes: play against a friend's real dog ========== */
    const LK = ['main', 'sec', 'acc', 'eye', 'pattern', 'marks', 'ears', 'tail', 'leg', 'snout', 'chub', 'fur', 'curl', 'earSize', 'jowl'], SL = ['head', 'eyes', 'neck', 'back', 'body', 'paws', 'aura'];
    function makeCode() { const d = G.cur(), f = fighterFromDog(d); const raw = JSON.stringify([d.name, d.breed, d.element, d.level, f.str, f.spd, f.mag, f.heart, LK.map(function (k) { return d.look[k]; }), SL.map(function (s) { return d.acc[s] || 0; })]); return 'PF' + btoa(unescape(encodeURIComponent(raw))).replace(/=+$/, ''); }
    function readCode(s) {
      try {
        s = String(s).replace(/\s+/g, ''); if (s.slice(0, 2) !== 'PF' || s.length > 1500) return null; const a = JSON.parse(decodeURIComponent(escape(atob(s.slice(2))))), n = function (v, lo, hi) { v = Number(v); return isFinite(v) ? clamp(v, lo, hi) : lo; }; if (!Array.isArray(a) || !LOOKS[a[1]] || !EL[a[2]]) return null;
        const look = { breed: a[1] }, O = G.options; LK.forEach(function (k, i) { const v = a[8][i], def = LOOKS[a[1]][k]; if (typeof def === 'number') look[k] = n(v, 0, 1.6); else if (def[0] === '#') look[k] = /^#[0-9a-f]{6}$/i.test(v) ? v : def; else look[k] = O[k].indexOf(v) >= 0 ? v : def; });
        const acc = {}; SL.forEach(function (sl, i) { const v = a[9][i]; acc[sl] = v && Object.prototype.hasOwnProperty.call(ACCESSORIES[sl], v) ? v : null; }); const heart = n(a[7], 1, 40);
        return { name: String(a[0]).slice(0, 12), el: a[2], look: look, acc: acc, level: n(a[3], 1, 99), str: n(a[4], 1, CAP), spd: n(a[5], 1, CAP), mag: n(a[6], 1, CAP), heart: heart };
      } catch (e) { return null; }
    }
    function duel(f) { const hp = Math.round(72 + f.heart * 5); battle({ rival: f, fighter: { name: f.name, el: f.el, str: f.str, spd: f.spd, mag: f.mag, heart: f.heart, hp: hp }, growth: G.growthFor(f.level), done: function (win) { const d = G.cur(); d.points += win ? 12 : 5; if (win) { d.wins++; G.did('win'); } const coins = win ? 25 : 10; G.earn(coins); G.add('fun', 14); G.add('energy', -6); G.gainXp(win ? 20 : 10); endCard(win, win ? L('¡Le ganaste a ' + f.name + '!', 'You beat ' + f.name + '!') : L('¡Gran duelo con ' + f.name + '!', 'Great duel with ' + f.name + '!'), ['{i:trophy} +' + (win ? 12 : 5) + '   ' + COIN(coins)], [L('Revancha', 'Rematch'), function () { duel(f); }]); } }); }

    /* ========== hub ========== */
    let tab = 'train';
    function hub(t) {
      if (t) tab = t; const d = G.cur(), s = G.modal('wide'), rk = rankOf(d.points), nxt = RANKS[RANKS.indexOf(rk) + 1];
      const pw = h('div', { class: 'powers' }); ['str', 'spd', 'mag'].forEach(function (k) { pw.append(h('div', {}, h('span', { text: STAT[k][0] }), h('b', { text: L(STAT[k][1], STAT[k][2]) }), h('div', { class: 'bar' }, h('i', { style: 'width:' + d.power[k] / CAP * 100 + '%' })), h('em', { text: String(d.power[k]) }))); }); const f = fighterFromDog(d); pw.append(h('div', {}, h('span', { text: '{i:heart}' }), h('b', { text: L('Vida', 'Health') }), h('div', { class: 'bar pink' }, h('i', { style: 'width:' + Math.min(100, f.hp / 2.2) + '%' })), h('em', { text: String(f.hp) })));
      const port = h('img', { class: 'heroimg', alt: d.name }); G.portrait(d.look, d.acc, function (u) { port.src = u; });
      s.append(h('div', { class: 'hubhead' }, port, h('div', { class: 'hubinfo' }, h('h2', { text: d.name }), h('p', { class: 'rank', text: '{i:trophy} ' + d.points + ' · ' + L(rk[1], rk[2]) + (nxt ? L('  (faltan ' + (nxt[0] - d.points) + ' para ' + nxt[1] + ')', '  (' + (nxt[0] - d.points) + ' to ' + nxt[2] + ')') : ' {i:crown}') }), pw)));
      const tb = h('div', { class: 'hubtabs' }); [['train', '{i:flag} ' + L('Entrenar', 'Train')], ['cup', '{i:cup} ' + L('Copa Patitas', 'Paw Cup')], ['friends', '{i:friends} ' + L('Amigos', 'Friends')], ['power', EL[d.element].i + ' ' + L('Poder', 'Power')]].forEach(function (x) { tb.append(h('button', { class: x[0] === tab ? 'on' : '', text: x[1], on: { click: function () { G.sfx.tap(); hub(x[0]); } } })); }); s.append(tb);
      const go = function (fn) { return function () { G.sfx.pop(); G.closeModal(); fn(); }; };
      if (tab === 'train') { const g = h('div', { class: 'games' }); [[race, 'spd', '{i:flag}', 'La Gran Carrera', 'The Great Race', 'Esquiva, salta y atrapa estrellas', 'Dodge, jump and grab stars', 'g1'], [tug, 'str', '{i:rope}', 'Jala la Cuerda', 'Tug of War', 'Toca justo a tiempo y gana', 'Tap at the right time to win', 'g2'], [rain, 'mag', '{i:comet}', 'Lluvia de Estrellas', 'Star Rain', 'Atrapa magia, evita el lodo', 'Catch magic, avoid mud', 'g3']].forEach(function (q) { g.append(h('button', { class: 'game ' + q[7], on: { click: go(q[0]) } }, G.ic(q[2].slice(3, -1)), h('b', { text: L(q[3], q[4]) }), h('small', { text: L(q[5], q[6]) }), h('em', { text: STAT[q[1]][0] + ' ' + L(STAT[q[1]][1], STAT[q[1]][2]) + (d.best[q[1]] ? '  ·  {i:record} ' + d.best[q[1]] : '') }))); }); s.append(g); }
      if (tab === 'cup') CUPS.forEach(function (c, ci) { const row = h('div', { class: 'rivals' }); for (let i = ci * 4; i < ci * 4 + 4; i++) { const r = RIVALS[i], open = i <= d.cup, b = h('button', { class: 'rival' + (i < d.cup ? ' won' : i === d.cup ? ' now' : ''), on: { click: open ? go(function () { cup(i); }) : function () { G.sfx.bonk(); } } }); if (open) { const im = h('img', { alt: r.name }); G.portrait(r.look, r.acc, function (u) { im.src = u; }); b.append(im, h('b', { text: EL[r.el].i + ' ' + r.name }), h('small', { text: i < d.cup ? L('{i:check} Amigo', '{i:check} Friend') : L('¡Reta!', 'Fight!') })); } else { b.append(G.ic('question'), h('b', { text: '???' }), h('small', { text: '{i:lock}' })); b.disabled = true; } row.append(b); } s.append(h('h3', { text: c.i + ' ' + name(c) }), row); });
      if (tab === 'friends') { const code = makeCode(), inp = h('textarea', { id: 'friendCode', class: 'field code', rows: '2', placeholder: L('Pega aquí el código de tu amigo', "Paste your friend's code here") }), msg = h('p', {}), cp = h('button', { class: 'btn sun small', text: L('Copiar mi código', 'Copy my code'), on: { click: function () { const done = function () { cp.textContent = L('¡Copiado!', 'Copied!'); }; try { navigator.clipboard.writeText(code).then(done, function () { mine.focus(); mine.select(); msg.textContent = L('Mantén presionado el código para copiarlo.', 'Press and hold the code to copy it.'); }); } catch (e) { mine.select(); } } } }), mine = h('textarea', { id: 'myCode', class: 'field code', rows: '2', readonly: '' }); mine.value = code;
        s.append(h('p', { text: L('Mándale tu código a un amigo que también juegue. Cuando pegue el tuyo, peleará contra ' + d.name + ' de verdad.', 'Send your code to a friend who also plays. When they paste it, they will battle the real ' + d.name + '.') }), mine, cp, inp, h('button', { class: 'btn small', text: L('Agregar amigo', 'Add friend'), on: { click: function () { const f2 = readCode(inp.value); if (!f2) { msg.textContent = L('Ese código no está completo. Cópialo otra vez entero.', 'That code is incomplete. Copy the whole thing again.'); G.sfx.bonk(); return; } const list = G.friends(), k = list.findIndex(function (x) { return x.name === f2.name && x.look.breed === f2.look.breed; }); if (k >= 0) list[k] = f2; else list.unshift(f2); list.length = Math.min(list.length, 12); G.save(); G.sfx.win(); hub('friends'); } } }), msg);
        if (G.friends().length) { const row = h('div', { class: 'rivals' }); G.friends().forEach(function (r) { const im = h('img', { alt: r.name }); G.portrait(r.look, r.acc, function (u) { im.src = u; }); row.append(h('button', { class: 'rival now', on: { click: go(function () { duel(r); }) } }, im, h('b', { text: EL[r.el].i + ' ' + r.name }), h('small', { text: L('Nivel ', 'Level ') + r.level }))); }); s.append(row); } }
      if (tab === 'power') { const g = h('div', { class: 'elements' }); Object.keys(EL).forEach(function (k) { const e = EL[k]; g.append(h('button', { class: 'element' + (d.element === k ? ' on' : ''), style: '--mv:#' + e.c.toString(16).padStart(6, '0'), on: { click: function () { d.element = k; G.sfx[k](); G.save(); hub('power'); G.dog().setGlow(e.c, 1.2); G.after(1.2, function () { G.dog().setGlow(null, 0); }); } } }, h('span', { text: e.i }), h('b', { text: name(e) }), h('small', { text: L('Le gana a ', 'Beats ') + EL[e.beats].i }))); }); s.append(h('p', { text: L('Elige el poder de ' + d.name + '. Lo puedes cambiar cuando quieras.', "Choose " + d.name + "'s power. Change it any time.") }), g); }
    }

    /* ========== shared input and camera ========== */
    let st = null;
    return {
      hub: hub, EL: EL, RANKS: RANKS, rankOf: rankOf, active: function () { return !!world; }, _dmg: dmg, _fr: fighterFromRival, _me: fighterFromDog, _code: [makeCode, readCode],
      _start: { race: race, tug: tug, rain: rain, cup: cup },
      down: function (e) { st = { x: e.clientX, y: e.clientY, done: false }; if (ui.act && (mode === 'battle' || mode === 'tug')) ui.act('tap'); if (mode === 'rain' && ui.drag) ui.drag(e.clientX / innerWidth * 2 - 1); },
      moveP: function (e) { if (!st) return; if (mode === 'rain') { ui.drag(e.clientX / innerWidth * 2 - 1); return; } if (mode !== 'race' || st.done) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) { ui.act(dx > 0 ? 'right' : 'left'); st.done = true; } else if (dy < -34) { ui.act('jump'); st.done = true; } },
      up: function (e) { if (st && !st.done && mode === 'race') { const u = e.clientX / innerWidth; ui.act(u < 0.3 ? 'left' : u > 0.7 ? 'right' : 'jump'); } st = null; },
      key: function (e) { if (!mode || !ui.act) return false; const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ' ': 'jump' }[e.key]; if (k) { ui.act(k); return true; } return false; },
      update: function (dt) {
        if (!world) return; if (mode && ui.update) ui.update(dt); else if (ui.after) ui.after(dt); if (!world) return;
        const k = 1 - Math.exp(-dt * cam.k); cam.p.lerp(cam.tp, k); cam.l.lerp(cam.tl, k); cam.shake *= Math.exp(-dt * 6); camera.position.copy(cam.p); camera.position.x += rnd(-1, 1) * cam.shake; camera.position.y += rnd(-1, 1) * cam.shake; camera.lookAt(cam.l);
      },
    };
  };
})();
