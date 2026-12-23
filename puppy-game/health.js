/* health.js: a real pet. It can catch a cold, get a tummy ache, a thorn or fleas, and it always gets well with the doctor.
   Nothing here gets worse with time and nothing costs coins. window.Health(G) plus the home games "vet" and "xray" */
(function () {
  'use strict';
  const T = THREE, V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); };
  const ILL = {
    tummy: { es: 'le duele la pancita', en: 'has a tummy ache', temp: 39.3, glow: 0x8fdc5a, cure: ['¡Adiós, dolor de panza!', 'Bye bye, tummy ache!'] },
    cold: { es: 'tiene un resfriado', en: 'caught a cold', temp: 39.9, glow: 0x8fc8ff, cure: ['¡Adiós, mocos!', 'Bye bye, sniffles!'] },
    thorn: { es: 'tiene una espinita en la pata', en: 'has a thorn in one paw', temp: 38.6, cure: ['¡Patita nueva!', 'Good as new!'] },
    fleas: { es: 'tiene pulgas', en: 'has fleas', temp: 38.7, cure: ['¡Ni una pulga más!', 'No more fleas!'] },
  };
  const STICK = ['heart', 'star', 'butterfly', 'crown', 'rocket', 'duck', 'sun', 'moon', 'snowflake', 'northstar', 'bone', 'paw', 'fire', 'leaf', 'note', 'f_cupcake', 'f_melon', 'f_cookie', 'poop', 'flea', 'germ', 'd_cone', 'd_pizza', 'd_cake', 'umbrella', 'medal3', 'gift', 'comet', 'vet', 'chefhat'];

  window.Health = function (G) {
    const L = G.L, h = G.h, ic = G.ic, UI = G.UI, sfx = G.sfx, fx = G.fx, TEX = G.TEX, X = {}, tmp = V(); let doc = null, tick = 3, poop = null, bag = null, poopT = -1;
    X.ill = ILL; const now = function () { return Date.now(); };
    X.sick = function () { const d = G.cur(); return d && d.sick && ILL[d.sick.k] ? d.sick : null; };
    X.apply = function () { const g = G.dog(), s = X.sick(); if (!g) return; g.ill = s ? s.k : null; const c = s && ILL[s.k].glow; if (c) g.setGlow(c, 0.16); else g.setGlow(null, 0); };
    /* it never happens twice in a row: ten quiet minutes after each cure */
    X.fall = function (k, what, force) { const d = G.cur(); if (d.sick || !force && now() - (d.wellAt || d.born) < 600000) return false; d.sick = { k: k, what: what || null, at: now() }; X.apply(); G.save(); G.refreshHud(); G.buildNav(); G.hint('sick_' + k); G.say('sick', 0.5); sfx.whine(G.pitch()); G.comp.worry(); return true; };
    X.maybe = function (k, p) { if (Math.random() < p) return X.fall(k); return false; };
    X.heal = function () { const d = G.cur(); if (d.sick && d.sick.k === 'fleas') d.stats.clean = Math.max(60, d.stats.clean); d.sick = null; d.wellAt = now(); X.apply(); G.refreshHud(); G.buildNav(); G.save(); };
    /* when it feels bad it does not want to play, and points to the doctor */
    X.block = function () { const s = X.sick(); if (!s) return false; const g = G.dog(); sfx.whine(G.pitch()); if (!g.busy()) g.play('refuse', 1.2); G.comp.worry(); G.hint('h_unwell'); const b = document.querySelector('#nav [data-room=vet]'); if (b) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 480, iterations: 4 }); return true; };
    X.symptoms = function (dt, free) {
      const s = X.sick(); if (!s || !free || (tick -= dt) > 0) return; const g = G.dog(); tick = 3.5 + Math.random() * 3; if (g.busy()) { tick = 1; return; }
      if (s.k === 'cold') { sfx.sneeze(); g.play('sneeze', 1.0); G.after(0.55, function () { const m = g.point('mouth', V()); for (let i = 0; i < 10; i++) fx.spray(m, Math.random() - 0.5, 0.2, 1, 1.8, 0.013); fx.bubble(m, 0.09, [0.1, 0.35, 0.3]); g.react('shiver', 1, 1.4); }); }
      if (s.k === 'tummy') { sfx.growl(); const b = g.point('body', V()); for (let i = 0; i < 3; i++) fx.puff({ x: b.x + (Math.random() - 0.5) * 0.4, y: b.y, z: b.z + 0.3 }, { v: [0, 0.35, 0.1], s: 0.16, a: 0.5, life: 1.2, c: new T.Color(0.5, 0.85, 0.35) }); if (Math.random() < 0.5) g.play('faint', 2.6); else { g.play('tilt', 1.2); sfx.burp(); } }
      if (s.k === 'thorn') { sfx.whine(G.pitch()); g.react('shiver', 0.6, 0.6); const p = g.b.leg1d.getWorldPosition(V()); G.burst3(TEX.star, p, 3, { size: 0.14, spread: 0.2 }); }
      if (s.k === 'fleas') { g.play('scratch', 1.5); sfx.scrub(); }
    };

    /* ---------- the doctor's room ---------- */
    const place = function () { return G.tall() ? [1.12, -0.95] : [1.85, -0.5]; };
    X.doctor = function () { return doc; };
    X.leave = function () { if (doc) { doc.show(false); doc.D.loop = null; } if (poop) { G.scene.remove(window.Fast.free(poop)); poop = null; } if (bag) { G.scene.remove(window.Fast.free(bag)); bag = null; } poopT = -1; };
    X.enter = function () {
      if (!doc) { doc = window.Person(G, window.Avatar.build('doctor', undefined, { lite: 1.2 }), 0.5); doc.watch = function () { return G.dog().point('head', tmp); }; }
      const q = place(), g = G.dog(); doc.stay = null; doc.at(q[0], q[1], 0); doc.show(true); g.root.position.set(0, 0.42, 0); g.floorY = 0.42; g.setHold('sit'); g.face(0.2); g.autoIdle = false; G.after(0.8, function () { if (doc.shown() && !doc.D.acting()) doc.play('wave'); });
    };
    X.tray = function (put, item) {
      const s = X.sick(); put(item('steth', s ? L('¡Curar!', 'Heal!') : L('Revisión', 'Checkup'), function () { G.play('vet'); }, { big: 1, id: 'b_check', on: !!s }));
      put(item('xray', L('Rayos X', 'X-ray'), function () { G.play('xray'); }, { big: 1 })); put(item('sticker', 'Stickers', X.album, { big: 1 }));
    };
    X.album = function () {
      const o = G.state().stickers = G.state().stickers || {}, s = G.modal('wide'), g = h('div', { class: 'tiles stick' }), n = STICK.filter(function (k) { return o[k]; }).length; sfx.page(); s.append(h('h2', { text: L('Mis stickers ', 'My stickers ') + n + '/' + STICK.length }), h('p', { text: L('La doctora Lupita te regala uno en cada revisión.', 'Doctor Lupita gives you one at every checkup.') }));
      STICK.forEach(function (k) { const t = h('div', { class: 'stk' + (o[k] ? '' : ' no') }, ic(k)); if (o[k] > 1) t.append(h('b', { text: 'x' + o[k] })); g.append(t); }); s.append(g);
    };
    X.newSticker = function () { const o = G.state().stickers = G.state().stickers || {}, miss = STICK.filter(function (k) { return !o[k]; }), k = (miss.length ? miss : STICK)[Math.floor(Math.random() * (miss.length || STICK.length))]; o[k] = (o[k] || 0) + 1; return k; };
    X.checked = function () { const d = G.cur(); return !!d.check && now() - d.check < 3 * 86400000; };

    /* ---------- the walk after a meal ---------- */
    X.walk = function () { poopT = G.cur().poo ? 4.5 : -1; };
    X.update = function (dt, free) {
      if (doc && doc.shown()) { doc.update(dt); } X.symptoms(dt, free);
      if (poopT > 0 && free && G.state().room === 'park' && (poopT -= dt) <= 0) { const g = G.dog(); if (g.busy()) { poopT = 1; return; } squat(); }
      if (poop && Math.random() < dt * 4) fx.puff({ x: poop.position.x + (Math.random() - 0.5) * 0.15, y: 0.22, z: poop.position.z }, { v: [0, 0.35, 0], s: 0.1, grow: 2.2, a: 0.4, life: 1.1, c: new T.Color(0.72, 0.8, 0.4) });
    };
    function squat() {
      const g = G.dog(); G.busy(true); const x = G.tall() ? -0.55 : -0.9, z = 0.25; g.play('sniff', 1.2, function () { G.go(x, z, 1.7, function () {
        g.face(1.1); g.play('squat', 2.6, function () {
          poop = new T.Group(); const m = window.Icons('poop'); m.scale.setScalar(0.19); m.position.y = 0.17; poop.add(m); poop.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); poop.position.set(x - 0.3 * g.growth, 0, z - 0.14 * g.growth); G.scene.add(poop); sfx.pop(); sfx.boing(); G.comp.play('yuck');
          G.go(x + 0.75, z + 0.1, 2.4, function () { g.face(0.3); g.play('happy', 0.84); G.busy(false); G.hint('h_poop', null, true); if (G.first('poop')) G.say('poop'); });
        });
      }); });
    }
    X.tap = function (ray) {
      if (!poop || bag) return false; const s = new T.Sphere(poop.position.clone().add(V(0, 0.15, 0)), 0.36); if (!ray.intersectSphere(s, tmp)) return false; const c = G.comp, p = poop.position, me = c.person();
      const clean = function () { bag = window.Icons('bag'); bag.scale.setScalar(0.24); bag.position.set(p.x, 0.9, p.z); G.scene.add(bag); let t = 0; const step = function () { t += 0.04; if (!bag) return; bag.position.y = 0.9 - Math.min(1, t / 0.4) * 0.65; if (t < 0.4) { G.after(0.03, step); return; } G.scene.remove(window.Fast.free(poop)); poop = null; sfx.cloth(); sfx.ok(); const at = V(bag.position.x, 0.3, bag.position.z); G.burst3(TEX.star, at, 14, { size: 0.26 }); for (let i = 0; i < 8; i++) fx.puff(at, { v: [Math.random() - 0.5, 0.5, 0.2], s: 0.2, a: 0.5, life: 0.7 }); const b = bag; let u = 0; const up = function () { u += 0.04; b.position.y += 0.05; b.rotation.y += 0.3; b.scale.setScalar(0.24 * Math.max(0.01, 1 - u)); if (u < 1 && bag === b) G.after(0.03, up); else { G.scene.remove(window.Fast.free(b)); if (bag === b) bag = null; } }; G.after(0.4, up); G.cur().poo = 0; G.did('poop'); G.earn(5, G.dog()); G.gainXp(4); G.hint('h_clean'); c.cheer(true); G.save(); }; step(); };
      sfx.tap(); if (c.on() && !c.busy() && me) { const s1 = me.g.position.x < p.x ? -1 : 1; me.stay = null; me.go(p.x + s1 * 0.5, p.z + 0.05, 2.4, function () { me.face(p.x, p.z); me.play('pet'); G.after(0.5, clean); G.after(2.2, function () { me.stay = null; const q = c.home(); me.go(q[0], q[1], 1.6); }); }); } else clean(); return true;
    };
    return X;
  };

  /* ================= the x-ray: a round window that shows the bones, stuck to the finger ================= */
  function Xray(G, H) {
    const uC = { value: new T.Vector2(-999, -999) }, uR = { value: 1 }, uT = { value: 0 }, grp = new T.Group(), kids = [], dog = G.dog(), b = dog.b, A = dog.A, g = dog.growth; H.put(grp);
    const glass = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: uC, uR: uR, uT: uT }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform vec2 uC; uniform float uR,uT; void main(){ vec2 p=(gl_FragCoord.xy-uC)/uR; float r=length(p); if(r>1.1) discard; vec3 c=mix(vec3(.10,.30,.62),vec3(.02,.07,.22),r*r); vec2 q=abs(fract(p*4.)-.5); c+=vec3(.12,.3,.5)*smoothstep(.47,.5,max(q.x,q.y))*.35; c+=vec3(.2,.5,.7)*smoothstep(.06,0.,abs(p.y-sin(uT*1.6)))*.5; if(r>1.){ float k=smoothstep(1.,1.05,r)*smoothstep(1.1,1.05,r); c=mix(vec3(.75,.85,.95),vec3(1.),k); } gl_FragColor=vec4(pow(c,vec3(.8)),r>1.?1.:.96); }' })); glass.frustumCulled = false; glass.renderOrder = 900; grp.add(glass);
    const mat = function (dark) { return new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: uC, uR: uR }, vertexShader: 'varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec2 uC; uniform float uR; varying vec3 vN; void main(){ if(length(gl_FragCoord.xy-uC)>uR) discard; float k=abs(normalize(vN).z); gl_FragColor=vec4(' + (dark ? 'vec3(.05,.14,.36)' : 'mix(vec3(.5,.8,1.),vec3(.97,1.,1.),smoothstep(.1,.75,k))') + ',1.); }' }); }, M = mat(false), Dk = mat(true), SP = new T.SphereGeometry(1, 18, 12), CY = new T.CylinderGeometry(1, 1, 1, 12), UP = V(0, 1, 0);
    const mesh = function (par, geo, m, o) { const q = new T.Mesh(geo, m); q.renderOrder = o || 902; q.frustumCulled = false; par.add(q); if (par !== grp) kids.push(q); return q; }, ball = function (par, x, y, z, a, b1, c, m, o) { const q = mesh(par, SP, m || M, o); q.position.set(x, y, z); q.scale.set(a, b1, c); return q; };
    const P = function (n) { return b[n].getWorldPosition(V()); }, sticks = [], beads = [];
    A.legs.forEach(function (l) { for (let i = 0; i < 3; i++) sticks.push({ m: mesh(grp, CY, M), a: l.names[i], b: l.names[i + 1], r: 0.032 }); l.names.forEach(function (n, i) { beads.push({ m: mesh(grp, SP, M), n: n, r: i === 3 ? 0.05 : 0.05 }); }); });
    ['tail1', 'tail2', 'tail3', 'tail4'].forEach(function (n, i) { beads.push({ m: mesh(grp, SP, M), n: n, r: 0.034 - i * 0.005 }); }); const spine = []; for (let i = 0; i < 12; i++) spine.push(mesh(grp, SP, M));
    /* skull and ribs hang from the real bones, so they move with the dog */
    const hd = b.head, hx = 0, hy = A.hy - hd.abs.y, hz = A.hz - hd.abs.z; ball(hd, hx, hy + 0.05, hz - 0.02, 0.25, 0.22, 0.24); ball(hd, 0, hy - 0.06, hz + 0.24, 0.115, 0.085, 0.17); ball(hd, 0, hy - 0.16, hz + 0.17, 0.1, 0.03, 0.17); [-1, 1].forEach(function (x) { ball(hd, x * 0.105, hy + 0.04, hz + 0.2, 0.066, 0.075, 0.04, Dk, 904); ball(hd, x * 0.2, hy + 0.02, hz + 0.02, 0.05, 0.1, 0.09); [0, 1].forEach(function (i) { ball(hd, x * (0.03 + i * 0.045), hy - 0.13, hz + 0.33 - i * 0.05, 0.017, 0.026, 0.017, M, 905); }); }); ball(hd, 0, hy - 0.02, hz + 0.385, 0.045, 0.032, 0.02, Dk, 904);
    const ch = b.chest, cy = A.H + 0.1 - ch.abs.y; for (let i = 0; i < 5; i++) { const q = mesh(ch, new T.TorusGeometry(0.17 - Math.abs(i - 1.5) * 0.012, 0.017, 8, 26, 5.2), M); q.position.set(0, cy, 0.22 - i * 0.095 - ch.abs.z); q.rotation.z = Math.PI / 2 + 0.54; q.scale.y = 1.12; }
    const line = function (m, p, q, r) { const d = q.clone().sub(p), l = d.length() || 0.001; m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); m.scale.set(r * g, l, r * g); };
    const X = { r: 0, at: [-999, -999], g: grp };
    X.move = function (x, y) { X.at = [x, y]; };
    X.update = function (dt) {
      uT.value += dt; const c = G.canvas, k = c.width / innerWidth; X.r = Math.min(innerWidth, innerHeight) * (G.tall() ? 0.25 : 0.2); uC.value.set(X.at[0] * k, (innerHeight - X.at[1]) * k); uR.value = X.r * k;
      sticks.forEach(function (s) { line(s.m, P(s.a), P(s.b), s.r); }); beads.forEach(function (s) { s.m.position.copy(P(s.n)); s.m.scale.setScalar(s.r * g); }); const pts = [P('hips'), P('body').lerp(P('chest'), 0.5), P('chest'), P('neck'), P('head')]; pts[1].y += 0.06 * g; const cv = new T.CatmullRomCurve3(pts); spine.forEach(function (m, i) { cv.getPoint(i / 11, m.position); m.scale.set(0.045 * g, 0.036 * g, 0.036 * g); });
    };
    X.end = function () { kids.forEach(function (q) { if (q.parent) q.parent.remove(q); }); };
    return X;
  }

  /* ================= at the doctor's: every step is done with the finger ================= */
  (window.HOMEGAMES = window.HOMEGAMES || []).push(function (H) {
    const G = H.G, L = G.L, h = G.h, ic = G.ic, UI = G.UI, sfx = G.sfx, fx = G.fx, TEX = G.TEX, rnd = H.rnd, pick = H.pick;
    function session(only) {
      const he = G.health, C = G.cur(), ill = he.sick(), k = ill && ill.k, I = ILL[k]; let step = null, held = false, fp = [innerWidth / 2, innerHeight * 0.72], tool = null, ring = null, prog = 0, ray = null, xr = null, tags = [], thorn = null, band = null, idx = -1, beat = 0, over = false, fleas = [], fresh = null; const dog = function () { return G.dog(); }, pt = function (n) { return dog().point(n, V()); };
      const doc = function () { return he.doctor(); }, say = function (es, en) { H.tip(es, en); }, near = function (p) { const s = H.scr(p); return Math.hypot(s[0] - fp[0], s[1] - fp[1]); }, REACH = Math.max(62, Math.min(innerWidth, innerHeight) * 0.12), belly = function () { const p = pt('body'); p.y -= 0.04 * dog().growth; return p; }, heart = function () { const p = dog().b.chest.getWorldPosition(V()); p.y += 0.02; return p; }, paw = function () { return dog().b.leg1d.getWorldPosition(V()); };
      const setTool = function (o, size) { if (tool) H.drop(tool); tool = null; if (!o) return; tool = H.put(new T.Group()); const b = new T.Box3().setFromObject(o), c = b.getCenter(V()), s = size / (b.max.y - b.min.y); o.scale.multiplyScalar(s); o.position.sub(c.multiplyScalar(s)); tool.add(o); tool.scale.setScalar(0.01); };
      const setRing = function (on) { if (on && !ring) { ring = h('div', { class: 'vring' }); H.box.append(ring); } if (!on && ring) { ring.remove(); ring = null; } };
      const chip = function (icon, text) { const e = h('div', { class: 'vchip glass' }, ic(icon), h('span', { text: text })); H.box.append(e); setTimeout(function () { e.remove(); }, 2600); };
      const steps = only ? ['look'] : ['temp', 'heart', 'bones'].concat(k === 'tummy' ? ['syrup'] : k === 'cold' ? ['wipe', 'soup'] : k === 'thorn' ? ['pull', 'band'] : k === 'fleas' ? ['fleas'] : ['vita']);
      const next = function () {
        idx++; prog = 0; setRing(false); setTool(null); if (only) H.pill(''); else H.pill('{i:vet} ' + Math.min(steps.length, idx + 1) + '/' + steps.length); step = steps[idx]; if (!step) { finish(); return; } fresh = null; if (held) fresh = [fp[0], fp[1]]; sfx.pop(); const D = doc(); if (D && !D.D.acting()) D.play(pick(['look', 'offer', 'wave']));
        ({
          temp: function () { setTool(window.Icons('thermo'), 0.42); setRing(true); say('Pon el termómetro en su boquita', 'Put the thermometer in the mouth'); if (G.first('vet1')) G.say('vet1'); },
          heart: function () { setTool(window.Icons('steth'), 0.5); say('Busca dónde suena su corazón', 'Find where the heart sounds'); if (G.first('vet2')) G.say('vet2'); },
          bones: function () { xr = Xray(G, H); tag(); say(k === 'tummy' ? '¿Qué tendrá en la pancita?' : 'Mira sus huesitos y su pancita', k === 'tummy' ? 'What is inside that tummy?' : 'Look at the bones and the tummy'); if (G.first('vet3')) G.say('vet3'); },
          look: function () { xr = Xray(G, H); tag(); say('Pasa el dedo y mira por dentro', 'Move your finger and look inside'); },
          syrup: function () { setTool(window.Icons('syrup'), 0.4); setRing(true); step = 'syrup'; say('Dale una cucharada de jarabe', 'Give a spoon of syrup'); },
          cheese: function () { setTool(window.Food.build('cheese'), 0.3); setRing(true); say('¡Truco! Esconde el jarabe en el queso', 'Trick! Hide the syrup in the cheese'); },
          wipe: function () { setTool(window.Icons('tissue'), 0.36); setRing(true); say('Límpiale la naricita, frota suave', 'Wipe the nose, rub softly'); },
          soup: function () { setTool(window.Food.dish('soup', ['meat', 'carrot', 'rice']), 0.3); setRing(true); say('Una sopita caliente lo cura todo', 'Warm soup makes everything better'); },
          pull: function () { setTool(window.Icons('tweezers'), 0.4); setRing(true); say('Agarra la espinita con las pinzas y jala', 'Grab the thorn with the tweezers and pull'); },
          band: function () { setTool(window.Icons('bandage'), 0.2); setRing(true); say('Ahora ponle una curita', 'Now put on the bandage'); },
          fleas: function () { say('¡Toca todas las pulgas!', 'Tap all the fleas!'); for (let i = 0; i < 8; i++) { const e = h('button', { class: 'flea', 'aria-label': 'pulga', on: { click: function () { if (q.dead) return; q.dead = 1; sfx.pop(); sfx.boing(); e.classList.add('bye'); setTimeout(function () { e.remove(); }, 420); H.score(fleas.filter(function (z) { return z.dead; }).length, 8, 'flea'); if (fleas.every(function (z) { return z.dead; })) { over = false; done('¡Todas fuera!', 'All gone!'); } } } }, ic('flea')), q = { e: e, a: rnd(0, 6.28), t: rnd(0, 1), r: rnd(0.4, 1), hop: 0, x: 0, y: 0 }; fleas.push(q); H.box.append(e); } H.score(0, 8, 'flea'); },
          vita: function () { setTool(window.Icons('treat'), 0.26); setRing(true); say('Está sanito. ¡Dale su vitamina!', 'All healthy. Give the vitamin!'); },
        })[step]();
      };
      const goal = function () { return { temp: pt('mouth'), heart: heart(), syrup: pt('mouth'), cheese: pt('mouth'), wipe: pt('mouth'), soup: pt('mouth'), vita: pt('mouth'), pull: paw(), band: paw() }[step]; };
      const tag = function () { tags = [[heart, h('div', { class: 'xtag beat' }, ic('heart'))]]; const w = ill && ill.k === 'tummy' ? ill.what : null, last = (G.state().dishes || []).slice(-1)[0]; tags.push([belly, h('div', { class: 'xtag' }, w ? ic('f_' + w) : last ? G.lab.picture(last) : ic('f_kibble'))]); if (k === 'tummy') [[-0.13, 0.07], [0.12, -0.05]].forEach(function (o) { tags.push([function () { const p = belly(); p.x += o[0]; p.y += o[1]; return p; }, h('div', { class: 'xtag small' }, ic('germ'))]); }); tags.forEach(function (t) { H.box.append(t[1]); }); };
      const done = function (es, en, wait) { if (over) return; over = true; sfx.ok(); G.burst3(TEX.star, goal() || pt('body'), 12, { size: 0.26 }); if (es) say(es, en); const D = doc(); if (D) D.play('clap'); H.wait(wait || 1.3, function () { over = false; next(); }); };
      const hit = {
        temp: function () { const v = (I ? I.temp : 38.4 + Math.random() * 0.4).toFixed(1); sfx.bell(); chip('thermo', v + ' °C'); if (+v > 39.2) { done('¡Tiene fiebre! Vamos a cuidarlo', 'A fever! Let us take care of it', 2); G.comp.worry(); } else done('¡Temperatura perfecta!', 'Perfect temperature!', 1.7); },
        heart: function () { sfx.heart(); for (let i = 0; i < 8; i++) G.burst3(TEX.heart, heart(), 1, { size: 0.3, spread: 0.6 }); chip('heart', L('Pum, pum, pum', 'Thump, thump')); done('¡Qué corazón tan fuerte!', 'What a strong heart!', 1.7); },
        syrup: function () { const D = dog(); over = true; setRing(false); D.tiltDir = -1; D.play('refuse', 1.6); sfx.oops(); say('¡No quiere! Sabe feo...', 'No way! It tastes bad...'); G.comp.play('laugh'); H.wait(1.9, function () { over = false; steps.splice(idx + 1, 0, 'cheese'); next(); }); },
        cheese: function () { eat(function () { over = true; /* a finger still on the mouth must not feed it twice */ sfx.growl(); H.wait(0.8, function () { over = false; sfx.burp(); G.shake(0.12); const m = pt('mouth'); dog().play('bark', 0.7); for (let i = 0; i < 18; i++) fx.puff(m, { v: [rnd(-0.8, 0.8), rnd(0, 0.9), rnd(0.6, 1.8)], s: 0.26, a: 0.7, life: 1.2, c: new T.Color(0.45, 0.85, 0.3) }); done('¡BUUURP! ¡Salió todo!', 'BUUURP! All better!', 1.8); }); }); },
        wipe: function () { sfx.sneeze(); dog().play('sneeze', 1); G.after(0.55, function () { const m = pt('mouth'); for (let i = 0; i < 18; i++) fx.spray(m, rnd(-0.6, 0.6), rnd(0, 0.6), 1, 2.4, 0.016); fx.lens(5); }); done('¡Salud!', 'Bless you!', 1.8); },
        soup: function () { eat(function () { done('¡Ya se siente calientito!', 'Nice and warm!', 1.4); }); }, vita: function () { eat(function () { done('¡Le encantó la vitamina!', 'Yummy vitamin!', 1.2); }); },
        pull: function () { prog = 0; pulling = [fp[0], fp[1]]; setRing(false); sfx.tick(); say('¡Ahora jala!', 'Now pull!'); },
        band: function () { band = window.Icons('bandage'); band.scale.setScalar(0.085); const p = dog().b.leg1d; band.position.set(0, 0.05, 0.1); band.rotation.x = -0.5; p.add(band); setTool(null); sfx.cloth(); done('¡Curita puesta!', 'Bandage on!', 1.3); },
      }; let pulling = null;
      const eat = function (f) { over = true; setRing(false); setTool(null); sfx.munch(); dog().play('chew', 1.4, H.safe(function () { sfx.gulp(); dog().react('lick', 1, 1); over = false; f(); })); [0.4, 0.8].forEach(function (t) { H.wait(t, function () { sfx.munch(); }); }); };
      const finish = function () {
        const D = dog(); over = true; say(I ? I.cure[0] : '¡Está sanísimo!', I ? I.cure[1] : 'Healthy as can be!'); if (ill) he.heal(); C.check = Date.now(); G.did('vet'); G.add('love', 10); G.add('fun', 6); D.play('happy', 1.68); G.confetti(); sfx.win(); sfx.happy(G.pitch()); G.say(ill ? 'cured' : 'healthy', 0.3); G.comp.cheer(true); if (doc()) doc().play('cheer'); for (let i = 0; i < 10; i++) H.wait(i * 0.12, function () { G.burst3(TEX.heart, pt('head'), 2, { size: 0.32, spread: 1.2 }); });
        H.wait(2.4, function () {
          const t = new Date().toDateString(), first = C.vetDay !== t, pay = (first ? 12 : 3) + (ill ? 8 : 0), st = he.newSticker(); C.vetDay = t; G.save(); const s = G.modal('', true), pic = h('div', { class: 'stk huge' }, ic(st)); sfx.gift();
          s.append(h('h2', { text: L('¡Sticker nuevo!', 'New sticker!') }), pic, h('p', { text: C.name + L(' fue muy valiente.', ' was very brave.') }), h('div', { class: 'gain', text: '+' + pay + ' {i:coin}' }), h('div', { class: 'rowbtns' }, h('button', { class: 'btn ghost', text: '{i:sticker}' + L('Mi álbum', 'My album'), on: { click: function () { out(); he.album(); } } }), h('button', { class: 'btn', id: 'vetOk', text: L('¡Gracias, doctora!', 'Thank you, doctor!'), on: { click: function () { sfx.pop(); out(); } } })));
          const out = function () { G.closeModal(); H.leave(); G.after(0.3, function () { G.earn(pay); G.gainXp(10); }); };
        });
      };
      return {
        quiet: 1,
        begin: function () { const D = dog(), t = G.tall(); D.setHold('sit'); D.face(k === 'thorn' ? 0.35 : 0.3); D.lookX = D.lookY = 0; G.shoot(t ? 0.74 : 0.7, t ? 0.82 : 0.86); if (k === 'thorn') { const K = H.K; thorn = new T.Group(); K.a(thorn, new T.ConeGeometry(0.022, 0.16, 10), K.m(0x7a4a22, 0.5), 0, 0.08, 0); thorn.position.set(0.01, 0.03, 0.09); thorn.rotation.x = 0.9; D.b.leg1d.add(thorn); } H.pill(''); if (only) next(); else { say(I ? (k === 'tummy' ? 'A ' : '') + C.name + ' ' + I.es : 'Vamos a revisar a ' + C.name, I ? C.name + ' ' + I.en : "Let's check on " + C.name); H.wait(1.5, next); } },
        end: function () { if (xr) xr.end(); if (thorn && thorn.parent) thorn.parent.remove(thorn); if (band && band.parent) band.parent.remove(band); G.snd.loop('l_soap', 0); },
        down: function (r, e) { held = true; fresh = null; fp = [e.clientX, e.clientY]; ray = r; }, move: function (r, e) { const d = Math.hypot(e.clientX - fp[0], e.clientY - fp[1]); if (held) { fp = [e.clientX, e.clientY]; if (step === 'wipe' && !over && near(pt('mouth')) < REACH * 1.2) { prog += d / 700; dog().react('squint', 1, 0.3); if (Math.random() < 0.12) sfx.scrub(); } } }, up: function () { held = false; if (pulling) { pulling = null; setRing(true); say('Agárrala otra vez y jala', 'Grab it again and pull'); } },
        update: function (dt) {
          const t = G.time();
          if (tool) { const q = tool.userData, s = tool.scale.x; tool.scale.setScalar(s + (1 - s) * Math.min(1, dt * 9)); const dir = G.camera.getWorldDirection(V()), n = V(fp[0] / innerWidth * 2 - 1, 1 - fp[1] / innerHeight * 2, 0.5).unproject(G.camera).sub(G.camera.position).normalize(), z = 1.05, D = (G.camera.position.z - z) / -n.z, w = G.camera.position.clone().addScaledVector(n, D); void dir; void q; if (!held) { const s0 = H.scr(V(0, 0, 0)); void s0; const rest = V(G.tall() ? 0.55 : 0.95, 0.62 + Math.sin(t * 2.4) * 0.05, 1.05); w.copy(rest); if (!pulling) fp = H.scr(rest); } tool.position.lerp(w, Math.min(1, dt * (held ? 22 : 7))); tool.rotation.z = Math.sin(t * 2) * 0.08; }
          if (ring) { const g = goal(); if (g) { const s = H.scr(g); ring.style.left = s[0] + 'px'; ring.style.top = s[1] + 'px'; ring.style.setProperty('--p', Math.round(Math.min(1, prog) * 100)); } }
          if (xr) { if (!held && step !== 'look' && !over) { const s = H.scr(pt('body')); if (idx >= 0 && !xr.seen) { fp = [s[0] + Math.sin(t) * 60, s[1]]; } } else if (held) xr.seen = 1; xr.move(fp[0], fp[1] - (held ? 34 : 0)); xr.update(dt); tags.forEach(function (q) { const s = H.scr(q[0]()), d = Math.hypot(s[0] - xr.at[0], s[1] - xr.at[1]); q[1].style.left = s[0] + 'px'; q[1].style.top = s[1] + 'px'; q[1].style.opacity = d < xr.r * 0.86 ? 1 : 0; }); }
          if (step === 'heart' || step === 'bones' || step === 'look') { const c = step === 'heart' ? Math.max(0, 1 - near(heart()) / (REACH * 3.2)) : 0.35; beat += dt * 1.75; if (beat > 1) { beat -= 1; if (step === 'heart' && held && c > 0.05) { G.snd.play('thud', 0.15 + c * 0.9, 0.62); G.snd.play('thud', 0.1 + c * 0.6, 0.5, 0.2); G.burst3(TEX.heart, tool ? tool.position : heart(), 1, { size: 0.1 + c * 0.22, spread: 0.2 }); } } }
          if (over || !step) return; const g = goal(); /* a finger that was already there does not count: each step waits for a new touch */
          if (fresh) { if (Math.hypot(fp[0] - fresh[0], fp[1] - fresh[1]) > 46) fresh = null; else if (step !== 'fleas') return; }
          if (step === 'bones') { if (held && near(belly()) < xr.r * 0.9 + 30) prog += dt / 2.4; if (prog >= 1) { const w = ill && ill.what; const f = function () { if (xr) { xr.end(); H.drop(xr.g); } xr = null; tags.forEach(function (q) { q[1].remove(); }); }; over = true; sfx.ok(); if (k === 'tummy') say(w ? '¡Lo encontraste! Se comió: ' + G.lab.nameOf(w) : '¡Hay bichitos en su pancita!', w ? 'Found it! ' + G.lab.nameOf(w) + '!' : 'Little germs in the tummy!'); else say('¡Qué huesitos tan fuertes!', 'What strong bones!'); H.wait(2.1, function () { f(); over = false; next(); }); } return; }
          if (step === 'fleas') { fleas.forEach(function (q) { if (q.dead) return; q.t -= dt; if (q.t < 0) { q.t = rnd(0.7, 1.5); q.x0 = q.x; q.y0 = q.y; const s = H.scr(pt(Math.random() < 0.5 ? 'body' : 'head')), R = Math.min(innerWidth, innerHeight) * 0.17; q.x1 = s[0] + rnd(-R, R); q.y1 = s[1] + rnd(-R * 0.8, R * 0.7); q.hop = 0.32; if (!q.x0) { q.x0 = q.x1; q.y0 = q.y1; } if (Math.random() < 0.25 && !dog().busy()) dog().play('scratch', 1); } if (q.hop > 0) { q.hop = Math.max(0, q.hop - dt); const u = 1 - q.hop / 0.32; q.x = q.x0 + (q.x1 - q.x0) * u; q.y = q.y0 + (q.y1 - q.y0) * u - Math.sin(u * Math.PI) * 55; } q.e.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)'; }); return; }
          if (pulling) { const d = Math.hypot(fp[0] - pulling[0], fp[1] - pulling[1]); dog().react('squint', 1, 0.2); if (d > REACH * 1.25) { pulling = null; if (thorn.parent) thorn.parent.remove(thorn); tool.add(thorn); thorn.position.set(0, -0.2, 0); thorn.scale.setScalar(1.5); dog().ill = null; sfx.pop(); sfx.yip(G.pitch()); G.shake(0.1); dog().react('joy', 1, 2); done('¡Salió la espinita!', 'The thorn is out!', 1.6); } return; }
          if (!held || !g || step === 'wipe' && prog < 1) return; if (near(g) < REACH || step === 'wipe') { prog += dt / { temp: 1.7, heart: 1.6, pull: 0.5 }[step] || dt / 0.55; if (step === 'temp' && Math.random() < dt * 5) sfx.tick(); if (prog >= 1) { prog = 1; hit[step](); } } else if (step !== 'wipe') prog = Math.max(0, prog - dt * 0.6);
        },
      };
    }
    return { vet: function () { return session(false); }, xray: function () { return session(true); } };
  });
})();
