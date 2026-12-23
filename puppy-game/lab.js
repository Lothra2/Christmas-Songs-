/* lab.js: dishes that children invent, and what each dog thinks of them. Every dog has its own tastes, and some things hurt real dogs.
   window.Lab(G) -> { judge, taste, react, items, book, wish, name } plus the home game "chef" */
(function () {
  'use strict';
  const T = THREE;
  /* id, Spanish, English, kind: s sweet, m savoury, n neutral, h spicy or sour, g gross, x dangerous for dogs */
  const ING = [['meat', 'Pollo', 'Chicken', 'm'], ['steak', 'Carne', 'Steak', 'm'], ['salmon', 'Salmón', 'Salmon', 'm'], ['cheese', 'Queso', 'Cheese', 'm'], ['egg', 'Huevo', 'Egg', 'm'], ['rice', 'Arroz', 'Rice', 'n'], ['carrot', 'Zanahoria', 'Carrot', 'n'], ['pumpkin', 'Calabaza', 'Pumpkin', 'n'], ['bone', 'Hueso', 'Bone', 'n'], ['apple', 'Manzana', 'Apple', 's'], ['banana', 'Banana', 'Banana', 's'], ['berry', 'Arándanos', 'Blueberries', 's'], ['melon', 'Sandía', 'Melon', 's'], ['yogurt', 'Yogur', 'Yogurt', 's'], ['peanut', 'Mantequilla de maní', 'Peanut butter', 's'],
    ['chili', 'Ají picante', 'Hot pepper', 'h'], ['lemon', 'Limón', 'Lemon', 'h'], ['sock', 'Media sucia', 'Dirty sock', 'g'], ['soapbar', 'Jabón', 'Soap', 'g'], ['mud', 'Lodo', 'Mud', 'g'], ['choco', 'Chocolate', 'Chocolate', 'x'], ['onion', 'Cebolla', 'Onion', 'x'], ['grape', 'Uvas', 'Grapes', 'x']];
  const KIND = {}, NAME = {}, GOOD = []; ING.forEach(function (q) { KIND[q[0]] = q[3]; NAME[q[0]] = q; if (/[smn]/.test(q[3])) GOOD.push(q[0]); });
  const FORM = { soup: ['Sopa', 'Soup', 'f'], burger: ['Hamburguesa', 'Burger', 'f'], pizza: ['Pizza', 'Pizza', 'f'], cone: ['Helado', 'Ice Cream', 'm'], cake: ['Pastel', 'Cake', 'm'], shake: ['Batido', 'Shake', 'm'] };
  const ADJ = [['Galáctic@', 'Galactic'], ['Mágic@', 'Magic'], ['Gigante', 'Giant'], ['Real', 'Royal'], ['Explosiv@', 'Explosive'], ['Peludit@', 'Fluffy'], ['Bailarín', 'Dancing', 'Bailarina'], ['Arcoíris', 'Rainbow'], ['Secret@', 'Secret'], ['Súper Especial', 'Super Special'], ['Volador', 'Flying', 'Voladora'], ['Feliz', 'Happy'], ['Relámpago', 'Lightning'], ['de la Abuela', "Grandma's"]];
  const VERD = { love: ['heart', '¡Le ENCANTÓ!', 'LOVED IT!'], like: ['sun', '¡Le gustó!', 'Yummy!'], meh: ['question', 'Mmm... más o menos', 'Mmm... so-so'], spit: ['none', '¡Guácala! No le gustó', 'Yuck! Not a fan'], sick: ['germ', '¡Ay! Le cayó mal', 'Oh no! Tummy ache'] };
  const hash = function (s) { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return function () { x = Math.imul(x ^ (x >>> 15), 2246822519); x = Math.imul(x ^ (x >>> 13), 3266489917); x ^= x >>> 16; return (x >>> 0) / 4294967296; }; };
  const FACTS = { choco: ['El chocolate enferma a los perritos de verdad.', 'Chocolate makes real dogs sick.'], onion: ['La cebolla les hace daño a los perritos de verdad.', 'Onion hurts real dogs.'], grape: ['Las uvas son peligrosas para los perritos de verdad.', 'Grapes are dangerous for real dogs.'] };

  window.Lab = function (G) {
    const L = G.L, h = G.h, ic = G.ic, UI = G.UI, sfx = G.sfx, fx = G.fx, TEX = G.TEX, X = {}, pick = function (a) { return a[Math.floor(Math.random() * a.length)]; }, V = function (x, y, z) { return new T.Vector3(x, y, z); };
    const tastes = {};
    /* three favourites and two things it cannot stand, always the same for the same dog */
    function likes(d) { const k = d.id + d.name; if (tastes[k]) return tastes[k]; const r = hash(k), p = GOOD.slice(), t = {}; for (let i = 0; i < 5; i++) t[p.splice(Math.floor(r() * p.length), 1)[0]] = i < 3 ? 1 : -1; return tastes[k] = t; }
    X.taste = function (d, id) { return KIND[id] === 'x' ? -3 : KIND[id] === 'g' ? -2 : KIND[id] === 'h' ? -1.5 : likes(d)[id] || 0; };
    X.judge = function (d, ids) {
      const n = function (k) { return ids.filter(function (i) { return KIND[i] === k; }).length; }; if (n('x') || n('g') > 1) return 'sick'; let s = -0.5 * Math.min(n('s'), n('m')), seen = {}; const t = likes(d);
      ids.forEach(function (i) { const k = KIND[i]; if (seen[i]) { s += t[i] > 0 ? 0.5 : -0.25; return; } seen[i] = 1; s += k === 'g' ? -5 : k === 'h' ? -2.5 : t[i] > 0 ? 3 : t[i] < 0 ? -3 : 1; }); return s >= 4.5 ? 'love' : s >= 1.5 ? 'like' : s >= 0 ? 'meh' : 'spit';
    };
    /* the thing that made it sick, for the x-ray */
    X.culprit = function (ids) { return ids.filter(function (i) { return KIND[i] === 'x'; })[0] || ids.filter(function (i) { return KIND[i] === 'g'; })[0] || null; };
    X.nameOf = function (id) { const q = NAME[id]; return q ? L(q[1], q[2]) : id; };
    X.learn = function (d, ids) { const k = d.know = d.know || {}, fresh = []; ids.forEach(function (i) { const v = X.taste(d, i); if (k[i] === undefined) { k[i] = v; if (v) fresh.push(i); } }); return fresh; };
    /* every day it feels like eating something special */
    X.wish = function (d) { const t = new Date().toDateString(); if (!d.wish || d.wish.day !== t) { const r = hash(d.id + t); d.wish = { day: t, id: GOOD[Math.floor(r() * GOOD.length)], ok: 0 }; } return d.wish.ok ? null : d.wish.id; };
    X.randomName = function (form, ids) { const f = FORM[form], a = pick(ADJ), last = ids.length ? NAME[pick(ids)] : null, es = f[0] + ' ' + (f[2] === 'f' && a[2] ? a[2] : a[0].replace('@', f[2] === 'f' ? 'a' : 'o')), en = a[1] + ' ' + f[1]; return L(es, en).length < 17 && last && Math.random() < 0.5 ? L(es + ' de ' + last[1].split(' ')[0], last[2].split(' ')[0] + ' ' + en) : L(es, en); };
    X.photo = function (di, cb) { G.photoOf('dish:' + di.f + di.g.join(','), { tilt: 0.42, n: 180, make: function () { return window.Food.dish(di.f, di.g); } }, cb); };
    X.picture = function (di, cls) { const e = h('span', { class: 'e photo ' + (cls || '') }); X.photo(di, function (u) { e.style.background = 'url(' + u + ') center/contain no-repeat'; }); return e; };
    X.stats = function (di) { const c = di.g.map(function (i) { return window.Food.tint[i]; }).concat([window.Food.mix(di.g)]); return { v: 14 + di.g.length * 4, c: c, wet: di.f === 'soup' || di.f === 'shake' ? 0.4 : 0, own: di }; };

    /* what happens after the last bite */
    X.react = function (di, cb) {
      const d = G.cur(), dog = G.dog(), res = X.judge(d, di.g), C = G.comp, P = function () { return dog.point('mouth', V(0, 0, 0)); }, w = VERD[res]; const wish = X.wish(d); di.r = di.r || {}; di.r[d.id] = res; const fresh = X.learn(d, di.g), out = { res: res, fresh: fresh, coins: 0, wish: 0 };
      if (wish && di.g.indexOf(wish) >= 0 && /love|like|meh/.test(res)) { d.wish.ok = 1; out.wish = 1; }
      const end = function (s) { G.after(s, function () { G.save(); cb(out); }); };
      if (res === 'love') { out.coins = 8; dog.react('joy', 1, 5); G.banner(L(w[1], w[2]), 0, 'low'); sfx.star(); G.say('yum', 0.3); C.cheer(true); for (let i = 0; i < 12; i++) G.after(i * 0.12, function () { G.burst3(TEX.heart, dog.point('head', V(0, 0, 0)), 2, { size: 0.34, spread: 1.2 }); }); dog.play('spin', 1.1, function () { sfx.happy(G.pitch()); dog.play('dance', 2.4, function () { dog.play('happy', 0.84); }); }); end(4.2); }
      else if (res === 'like') { out.coins = 5; dog.react('lick', 1, 1.6); G.banner(L(w[1], w[2]), 0, 'low'); sfx.good(); C.cheer(); G.burst3(TEX.heart, dog.point('head', V(0, 0, 0)), 7, { size: 0.3 }); dog.play('happy', 1.26, function () { sfx.bark(G.pitch()); }); end(2.4); }
      else if (res === 'meh') { out.coins = 3; G.banner(L(w[1], w[2]), 0, 'low'); sfx.whine(G.pitch()); dog.play('tilt', 1.4, function () { sfx.burp(); dog.play('sniff', 1.2); }); C.play('look'); end(2.8); }
      else {
        const hot = di.g.indexOf('chili') >= 0, soap = di.g.indexOf('soapbar') >= 0, S = X.stats(di);
        dog.play('chew', 0.9, function () {
          sfx.gulp(); dog.tiltDir = -1; dog.play('spit', 1.7); G.after(0.75, function () { sfx.splat(); G.shake(0.12); const m = P(); fx.crumbs(m, 34, { colors: S.c, v: 2.6, up: 2.2, s: 0.03, dz: 2.2 }); fx.lens(3); for (let i = 0; i < 6; i++) fx.puff(m, { v: [Math.random() - 0.5, 0.3, 1.2], s: 0.2, a: 0.5, life: 0.8, c: new T.Color(window.Food.mix(di.g)) }); C.play(res === 'sick' ? 'worry' : Math.random() < 0.5 ? 'yuck' : 'laugh'); });
          G.after(1.1, function () { G.banner(L(w[1], w[2]), 0, 'low'); if (res === 'spit') { G.say('yuck', 0.2); sfx.oops(); } });
          if (res === 'sick') { G.after(2.0, function () { G.health.fall('tummy', X.culprit(di.g), true); }); out.coins = 2; end(4.6); return; }
          out.coins = 3; G.after(1.9, function () { if (hot || soap) { dog.play('idle', 0); G.mad(hot ? 'fire' : 'burp', 4.2, function () { cb2(); }); } else dog.play('refuse', 1.3, cb2); });
        });
        const cb2 = function () { dog.face(0.45); end(0.4); };
      }
      return res;
    };

    /* names were once cut at 24 letters: the last word gets its end back */
    const mend = function (di) { if (typeof di.n !== 'string' || di.n.length !== 24) return; const w = di.n.split(' ').pop(); if (w === 'de') { di.n = di.n.slice(0, -3); return; } di.g.forEach(function (i) { const f = NAME[i] ? NAME[i][1].split(' ')[0] : ''; if (w && f.length > w.length && f.indexOf(w) === 0) di.n = di.n.slice(0, 24 - w.length) + f; }); };
    /* the tray of the kitchen: the dishes of this family come first */
    X.items = function (put, item, serve) {
      put(item('chefhat', L('Crear plato', 'New dish'), function () { G.play('chef'); }, { id: 'b_chef' }));
      put(item('book', L('Sus gustos', 'Tastes'), X.book, { id: 'b_book' }));
      (G.state().dishes || []).slice().reverse().forEach(function (di) { mend(di); const r = di.r && di.r[G.cur().id], b = item('bowl', di.n, function () { serve(di); }, { lift: serve.lift(di) }); b.classList.add('own'); b.replaceChild(X.picture(di), b.firstChild); if (VERD[r]) b.append(ic(VERD[r][0], 'verdict')); put(b); });
    };
    X.book = function () {
      const d = G.cur(), k = d.know || {}, s = G.modal('wide'), g = h('div', { class: 'tiles taste' }), n = Object.keys(k).length; sfx.page(); s.append(h('h2', { text: L('Los gustos de ' + d.name, d.name + "'s tastes") }), h('p', { text: L('Dale platos distintos y descubre qué le encanta. ', 'Try different dishes to find the favorites. ') + n + '/' + ING.length }));
      ING.forEach(function (q) { const v = k[q[0]], t = h('div', { class: 'tile' + (v === undefined ? ' locked' : '') }, ic('f_' + q[0]), h('small', { text: v === undefined ? '???' : L(q[1], q[2]) })); if (v !== undefined && v) t.append(ic(v === 1 ? 'heart' : v === -3 ? 'warn' : 'none', 'verdict')); g.append(t); }); s.append(g, h('p', { class: 'note', text: '{i:warn} ' + L('Chocolate, cebolla y uvas: nunca para un perrito de verdad. Si se come algo raro, avísale a un adulto.', 'Chocolate, onion and grapes: never for a real dog. If yours eats something strange, tell a grown-up.') }));
    };
    X.save = function (di) { const S = G.state(), k = di.f + di.g.slice().sort(); S.dishes = (S.dishes || []).filter(function (q) { return q.f + q.g.slice().sort() !== k; }); S.dishes.push(di); while (S.dishes.length > 14) S.dishes.shift(); G.save(); };
    X.verdict = VERD; X.facts = FACTS; X.kind = KIND; X.list = ING; X.good = GOOD; X.forms = FORM; return X;
  };

  /* ================= the kitchen game: choose a shape, fill it, cook it, name it and serve it ================= */
  (window.HOMEGAMES = window.HOMEGAMES || []).push(function (H) {
    const G = H.G, L = G.L, h = G.h, ic = G.ic, sfx = G.sfx, fx = G.fx, TEX = G.TEX, V = H.V, K = H.K, rnd = H.rnd;
    function chef() {
      const lab = G.lab, P = V(0, 0, 1.0), TOP = 0.6, MAX = 5; let phase = 'form', form = null, ids = [], holder, dish = null, dock = null, card = null, mix = 0, shakeK = 0, last = null, drop = null, camp, lookp, vy = 0, fallY = null, tapN = 0, shrink = null;
      /* a grown dog with its chef hat needs more picture: b goes from 0, a baby, to 1 */
      const view = function (dt) { const w = G.tall(), k = 1 - Math.exp(-dt * 3), D = Math.max(1, Math.pow(1.1 / G.camera.aspect, 0.72)), show = phase === 'serve', b = Math.max(0, Math.min(1, (G.dog().growth - 0.88) / 0.34)); camp.lerp(show ? V(0.05, 1.7, 0.4 + 5.2 * D + 0.5 * b) : V(0.05, 1.95 + 0.1 * b, 1 + 3.7 * D + 1.1 * b), k); lookp.lerp(show ? V(0, (w ? 0.72 : 0.8) + 0.15 * b, 0.3) : phase === 'name' ? V(0, (w ? 1.05 : 0.88) + 0.1 * b, 0.6) : V(0, w ? 0.42 + 0.12 * b : 0.58 + 0.37 * b, 0.6), k); G.camera.position.copy(camp); G.camera.lookAt(lookp); };
      const clear = function () { if (dock) dock.remove(); dock = null; if (card) card.remove(); card = null; };
      const tray = function (kids, side) { clear(); dock = h('div', { class: 'dock', style: 'left:8px;right:8px;bottom:var(--b)' }); const t = h('div', { id: 'mix', class: 'glass scroll', style: 'display:flex;gap:8px;max-width:100%;overflow-x:auto;padding:10px;border-radius:30px;touch-action:pan-x;pointer-events:auto' }); kids.forEach(function (k) { t.append(k); }); if (side) dock.append(side); dock.append(t); H.box.append(dock); };
      const rebuild = function () { if (dish) holder.remove(window.Fast.free(dish)); dish = window.Food.dish(form, ids); dish.scale.setScalar(1.25); holder.add(dish); const q = dish.children[0].userData; if (q.top) { q.top.userData.y = q.top.position.y; } return q; };
      const forms = function () { H.tip('¿Qué vas a preparar?', 'What will you make?'); H.pill(''); H.tipAt('bottom:auto;top:calc(var(--t) + 6px)'); tray(window.Food.forms.map(function (f) { const q = lab.forms[f]; return h('button', { class: 'item big', 'data-form': f, on: { click: function () { form = f; sfx.pop(); sfx.plate(); shakeK = 1; rebuild(); phase = 'fill'; fill(); } } }, ic('d_' + f), h('span', { class: 'l', text: L(q[0], q[1]) })); })); };
      const fill = function () {
        H.tip('¡Échale lo que quieras!', 'Add anything you like!'); H.tipAt('bottom:auto;top:calc(var(--t) + ' + (G.tall() ? 56 : 6) + 'px)'); const wish = lab.wish(G.cur()), know = G.cur().know || {}; const side = h('div', { class: 'rowbtns', style: 'width:100%;justify-content:space-between;padding:0 6px' }, h('button', { class: 'btn ghost small', id: 'undoIng', text: '{i:undo}' + L('Quitar', 'Undo'), on: { click: function () { sfx.tap(); if (ids.length) { ids.pop(); rebuild(); count(); } else { phase = 'form'; if (dish) holder.remove(dish); dish = null; forms(); } } } }), h('button', { class: 'btn small', id: 'cookIt', text: '{i:fire}' + L('¡A cocinar!', 'Cook it!'), on: { click: function () { if (ids.length) cook(); } } }));
        tray(lab.list.map(function (q) { const b = h('button', { class: 'item', 'data-ing': q[0], on: { click: function () { add(q); } } }, ic('f_' + q[0]), h('span', { class: 'l', text: L(q[1], q[2]) })), v = know[q[0]]; if (q[0] === wish) { b.classList.add('wish'); b.append(ic('star', 'verdict')); } else if (v) b.append(ic(v === 1 ? 'heart' : v === -3 ? 'warn' : 'none', 'verdict')); return b; }), side); count();
      };
      const count = function () { H.pill('{i:chefhat} ' + ids.length + '/' + MAX); const b = document.querySelector('#cookIt'); if (b) b.classList.toggle('off', !ids.length); };
      const add = function (q) {
        if (phase !== 'fill') return; if (ids.length >= MAX) { sfx.bonk(); H.tip('¡Ya está llenito! Ahora a cocinar', 'Full! Time to cook'); return; } ids.push(q[0]); const u = rebuild(), o = u.pieces[u.pieces.length - 1]; drop = { o: o, y: o.position.y, t: 0, k: q[0] }; sfx.whoosh(); count(); if (u.top) u.top.position.y = u.top.userData.y + 0.5;
        const d = G.dog(), v = lab.taste(G.cur(), q[0]), C = G.comp; d.lookX = 0.5;
        H.wait(0.4, function () {
          if (v === 1) { d.react('joy', 1, 1.4); d.react('lick', 1, 1.2); sfx.yip(G.pitch()); G.burst3(TEX.heart, d.point('head', V(0, 0, 0)), 3, { size: 0.24 }); H.tip('¡Mira cómo mueve la cola!', 'Look at that tail!'); }
          else if (v === -3) { d.play('refuse', 1.3); C.play('worry'); sfx.whine(G.pitch()); const f = lab.facts[q[0]]; H.tip('{i:warn} ' + f[0], '{i:warn} ' + f[1]); if (G.first('tox')) G.say('toxic'); }
          else if (v < 0) { d.tiltDir = -1; d.play('refuse', 1.2); if (v === -2) C.play('yuck'); else if (v < -1) C.play('laugh'); sfx.oops(); H.tip(v === -2 ? '¡Puaj! ¿Eso se come?' : v === -1 ? 'Mmm, eso no le gusta mucho...' : '¡Uy, eso pica la lengua!', v === -2 ? 'Eww! Is that food?' : v === -1 ? 'Hmm, not a favorite...' : 'Ooh, that tickles the tongue!'); }
          else { d.play(H.pick(['tilt', 'sniff']), 1); H.tip(ids.length < 3 ? '¡Rico! ¿Qué más?' : '¿Algo más, o a cocinar?', ids.length < 3 ? 'Nice! What else?' : 'More, or cook it?'); }
        });
      };
      const cook = function () { phase = 'mix'; clear(); mix = 0; sfx.go(); H.pill(''); H.tipAt(''); H.tip('{i:point} ¡Toca rápido para cocinar!', '{i:point} Tap fast to cook!'); G.comp.play('stir', true); G.dog().play('tilt', 1); G.dog().setHold('sit'); };
      const poke = function (k) { if (phase !== 'mix') return; mix += k; shakeK = Math.min(1.6, shakeK + 0.4); tapN++; sfx[tapN % 3 ? 'bub' : 'scrub'](); const at = V(P.x, TOP + 0.45, P.z), c = new T.Color(window.Food.mix(ids)); for (let i = 0; i < 3; i++) fx.puff(at, { v: [rnd(-0.7, 0.7), rnd(0.4, 1.2), rnd(0, 0.5)], s: 0.22, a: 0.6, life: 0.9, c: i ? undefined : c.clone().convertSRGBToLinear() }); fx.crumbs(at, 5, { colors: ids.map(function (i) { return window.Food.tint[i]; }), v: 1.4, up: 2.4, s: 0.02 }); if (mix >= 1) { H.tip('', ''); phase = 'wait'; G.comp.calm(); sfx.magic(); sfx.bell(); shakeK = 2; for (let i = 0; i < 14; i++) G.burst3(TEX.star, at, 2, { size: 0.3, spread: 1 }); G.confetti(); H.wait(1.0, name); } };
      const name = function () {
        phase = 'name'; clear(); const inp = h('input', { class: 'field', maxlength: '40', autocomplete: 'off', 'aria-label': L('Nombre del plato', 'Name of the dish') }), fit = function () { inp.style.fontSize = Math.max(14, 21 * Math.min(1, 19 / Math.max(1, inp.value.length))) + 'px'; }, dub = function () { inp.value = lab.randomName(form, ids); fit(); }; dub(); inp.addEventListener('input', fit);
        card = h('div', { class: 'card namecard' }, h('h3', { text: L('¿Cómo se llama tu plato?', 'Name your dish!') }), h('div', { class: 'namerow' }, inp, h('button', { class: 'round glass', id: 'diceDish', 'aria-label': L('Otro nombre', 'Another name'), on: { click: function () { sfx.tap(); dub(); } } }, ic('dice'))), h('button', { class: 'btn', id: 'serveIt', text: '{i:bowl}' + L('¡A servir!', 'Serve it!'), on: { click: function () { inp.blur(); serve(inp.value.trim().slice(0, 40) || lab.randomName(form, ids)); } } })); H.box.append(card); sfx.good(); G.comp.play('offer', true);
      };
      const serve = function (n) {
        phase = 'serve'; clear(); G.comp.calm(); const di = { n: n, f: form, g: ids.slice(), r: {} }, d = G.dog(); sfx.whoosh(); vy = 2.4; fallY = holder.position.y; shrink = G.sizeUp(dish, 1.05, 0.5); dish.scale.setScalar(1.25); const pl = G.meal.dish(); pl.position.y = -0.028; holder.add(pl); G.banner(n, 2200); table.visible = false; for (let i = 0; i < 12; i++) fx.puff(V(P.x + rnd(-0.4, 0.4), rnd(0.1, 0.6), P.z), { v: [rnd(-0.6, 0.6), 0.4, 0.2], s: 0.3, a: 0.6, life: 0.7 });
        d.setHold('idle'); H.wait(1.2, function () { const S = lab.stats(di), Q = shrink, line = G.dine({ at: P, from: [-0.4, -0.2], h: Q.h, fr: Q.r, base: 0.03, rim: 0.062, r: 0.44, out: 0.51, N: 5, after: H.wait,
          bite: function (i, k) { sfx.munch(); shakeK = 0.35; Q.to = k; const m = d.point('mouth', V(0, 0, 0)); fx.crumbs(m, 10, { colors: S.c, v: 1.2, up: 2.0, s: 0.02 }); H.wait(0.34, function () { sfx.munch(); }); if (S.wet) for (let j = 0; j < 4; j++) { const a = Math.random() * 6.28; fx.spray(V(P.x, 0.3, P.z), Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5, 1.5, 0.013); } },
          end: H.safe(function () { dish.visible = false; d.react('lick', 1, 1); G.go(line.wait[0], line.wait[1], 1.8, H.safe(function () { holder.visible = false; d.face(0.25); G.add('food', S.v); G.cur().n.meals++; G.cur().poo = 1; lab.save(di); lab.react(di, H.safe(function (o) { result(di, o); })); }), 'straight'); }) });
          G.go(line.spot[0], line.spot[1], 2.6, line.eat, 'free'); });
      };
      const result = function (di, o) {
        G.did('create'); G.did('eat'); const c = G.cur(), w = lab.verdict[o.res], s = G.modal('', true), pay = o.coins + (o.wish ? 15 : 0); if (o.res === 'love') { G.confetti(); sfx.win(); } G.add('fun', 10);
        const hero = lab.picture(di); hero.classList.add('dishpic'); s.append(h('h2', { text: di.n }), hero, h('div', { class: 'verd', text: '{i:' + w[0] + '} ' + L(w[1], w[2]) }));
        if (o.fresh.length) { const r = h('div', { class: 'learn' }); o.fresh.slice(0, 5).forEach(function (i) { const v = lab.taste(c, i); r.append(h('span', {}, ic('f_' + i), ic(v === 1 ? 'heart' : v === -3 ? 'warn' : 'none', 'verdict'), h('small', { text: lab.nameOf(i) }))); }); s.append(h('p', { text: L('Aprendiste sobre ', 'You learned about ') + c.name + ':' }), r); }
        if (o.wish) s.append(h('p', { text: '{i:star} ' + L('¡Era justo su antojo de hoy!', "That was today's craving!") }));
        s.append(h('div', { class: 'gain', text: '+' + pay + ' {i:coin}' })); const out = function (again) { G.closeModal(); H.leave(again); G.after(0.3, function () { G.earn(pay); G.gainXp(8); }); };
        if (o.res === 'sick') s.append(h('p', { text: L('A ' + c.name + ' le duele la pancita. ¡La doctora Lupita sabe qué hacer!', c.name + ' has a tummy ache. Doctor Lupita knows what to do!') }), h('div', { class: 'rowbtns' }, h('button', { class: 'btn ghost', text: L('Después', 'Later'), on: { click: function () { out(false); } } }), h('button', { class: 'btn', id: 'goVet', text: '{i:vet}' + L('¡Al doctor!', 'To the doctor!'), on: { click: function () { out(false); G.enterRoom('vet'); } } })));
        else s.append(h('div', { class: 'rowbtns' }, h('button', { class: 'btn ghost', text: L('Listo', 'Done'), on: { click: function () { sfx.tap(); out(false); } } }), h('button', { class: 'btn', text: L('¡Otro plato!', 'Another dish!'), on: { click: function () { sfx.pop(); out(true); } } })));
      };
      let table; return {
        begin: function () {
          G.props.bowl.visible = false; table = H.put(new T.Group()); const w = K.m(0xffffff, 0.25, { clearcoat: 1 }); K.a(table, K.cyl(0.66, 0.66, 0.07, 56), w, 0, TOP - 0.035, 0); K.a(table, K.tor(0.66, 0.045), K.m(0xff7fb0, 0.25), 0, TOP - 0.035, 0, Math.PI / 2); K.a(table, K.cyl(0.13, 0.2, TOP - 0.1), K.m(0xff7fb0, 0.3), 0, TOP / 2 - 0.05, 0); K.a(table, K.cyl(0.4, 0.44, 0.07, 48), K.m(0xff7fb0, 0.3), 0, 0.035, 0); K.a(table, K.cyl(0.5, 0.5, 0.012, 48), K.m(0xffe3ee, 0.6), 0, TOP + 0.004, 0); table.position.copy(P); table.traverse(function (o) { if (o.isMesh) o.receiveShadow = true; });
          holder = H.put(new T.Group()); holder.position.set(P.x, TOP + 0.01, P.z); const d = G.dog(), t = G.tall(); d.root.position.set(t ? -0.72 : -1.25, 0, t ? -0.05 : 0.2); d.setHold('sit'); d.faceTo(P.x + 0.5, 3); d.setAccessory('head', 'chef'); const p = G.comp.person(); if (p) { p.at(t ? 0.74 : 1.22, t ? -0.1 : 0.2, -0.35); p.show(true); p.watch = null; p.stay = t ? -0.35 : -0.55; }
          camp = G.camera.position.clone(); lookp = V(0, 0.6, 0); G.setFree(view); H.box.querySelector('.ptop').style.justifyContent = 'flex-start'; forms();
        },
        end: function () { clear(); G.props.bowl.visible = G.state().room === 'kitchen'; const d = G.dog(); if (d) d.setAccessory('head', G.cur().acc.head || null); H.X.calm(); G.comp.reset(); },
        down: function () { poke(0.075); last = null; }, move: function (r, e) { if (phase !== 'mix') return; if (last) { const q = Math.hypot(e.clientX - last[0], e.clientY - last[1]); if (q > 46) { poke(0.03); last = [e.clientX, e.clientY]; } } else last = [e.clientX, e.clientY]; },
        update: function (dt) {
          const t = G.time(); shakeK *= Math.exp(-dt * 3.4); holder.rotation.set(Math.sin(t * 31) * 0.07 * shakeK, phase === 'fill' || phase === 'name' ? t * 0.5 : holder.rotation.y, Math.cos(t * 27) * 0.08 * shakeK); const sq = 1 + Math.sin(t * 24) * 0.05 * shakeK; holder.scale.set(1 / sq, sq, 1 / sq);
          if (drop) { drop.t += dt; const u = Math.min(1, drop.t / 0.36); drop.o.position.y = drop.y + (1 - u * u) * 0.95; if (u >= 1) { sfx.pop(); shakeK = 0.7; fx.crumbs(V(P.x, TOP + 0.35, P.z), 7, { colors: [window.Food.tint[drop.k], 0xffffff], v: 0.9, up: 1.6, s: 0.016 }); drop = null; } }
          if (dish) { const u = dish.children[0].userData; if (u.top && !drop) u.top.position.y += (u.top.userData.y - u.top.position.y) * Math.min(1, dt * 9); if ((phase === 'name' || phase === 'wait') && Math.random() < dt * 5) G.spawn(TEX.star, P.x + rnd(-0.5, 0.5), TOP + rnd(0.1, 0.8), P.z + 0.2, { vy: 0.3, life: 0.9, size: rnd(0.08, 0.18) }); }
          if (shrink && dish) { const q = shrink, k = Math.min(1, dt * 14), c = dish.scale, e = q.to === undefined ? 1 : q.to; c.x += (q.s * (0.4 + 0.6 * e) - c.x) * k; c.z = c.x; c.y += (q.s * (0.18 + 0.82 * e) - c.y) * k; }
          if (fallY !== null) { vy -= 9 * dt; holder.position.y += vy * dt; if (holder.position.y < 0.01) { holder.position.y = 0.01; if (vy < -1.2) { sfx.plate(); shakeK = 0.9; vy = -vy * 0.3; } else { vy = 0; fallY = null; } } }
        },
      };
    }
    return { chef: chef };
  });
})();
