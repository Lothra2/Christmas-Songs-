/* life.js: what gives every day a reason. Coins, the story book, daily missions and present, the boutique, and the character maker.
   window.Life(G) -> { earn, did, story, badges, hello, openShop, closeShop, shopOpen, setup, submitAvatar, spinAvatar, hideAvatar, update } */
(function () {
  'use strict';
  window.Life = function (G) {
    const L = G.L, h = G.h, ic = G.ic, UI = G.UI, $ = G.$, sfx = G.sfx, ACC = window.ACCESSORIES, T = THREE, EV = window.EVENTS, CH = window.CHAPTERS, Lt = function (a) { return L(a[0], a[1]); }, X = {};
    const today = function () { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
    const seeded = function (s) { return function () { s = Math.imul(s ^ (s >>> 15), 2246822519); s = Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296; }; };

    /* ---------- coins ---------- */
    let lastCoin = 0;
    X.earn = function (n, at) {
      const S = G.state(); if (!S.player || !(n > 0)) return; S.coins += Math.round(n); G.save(); const c = $('#coinBtn'); if (!c || $('#hud').hidden) return;
      const to = c.getBoundingClientRect(); let x = innerWidth / 2, y = innerHeight / 2; if (at && at.getBoundingClientRect) { const r = at.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } else if (at && at.point) { const p = at.point('body', new T.Vector3()).project(G.camera); x = (p.x + 1) / 2 * innerWidth; y = (1 - p.y) / 2 * innerHeight; }
      const N = Math.min(9, Math.max(1, Math.round(n / 2)));
      for (let i = 0; i < N; i++) {
        const e = h('div', { class: 'fly' }, ic('coin')); $('#app').append(e); const a = i * 2.4, r = N > 1 ? 34 + i * 4 : 10, mx = x + Math.cos(a) * r, my = y + Math.sin(a) * r - 40, tx = to.left + 6, ty = to.top + 6;
        const an = e.animate([{ transform: 'translate(' + (x - 20) + 'px,' + (y - 20) + 'px) scale(.2)' }, { transform: 'translate(' + (mx - 20) + 'px,' + (my - 20) + 'px) scale(1.15)', offset: 0.35, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.8)' }], { duration: 800 + i * 60, easing: 'ease-out', fill: 'both' });
        an.onfinish = function () { e.remove(); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); const nw = performance.now(); if (nw - lastCoin > 50) { lastCoin = nw; sfx.coin(i); } G.refreshHud(); };
      }
    };
    const pay = function (n) { const S = G.state(); if (S.coins < n) return false; S.coins -= n; G.save(); G.refreshHud(); return true; };

    /* ---------- missions ---------- */
    function chapter() { const S = G.state(); return S.story.ch < CH.length ? CH[S.story.ch] : null; }
    function daily() {
      const S = G.state(), t = today(); if (S.daily.day === t && S.daily.list) return S.daily; const r = seeded(t * 7 + S.player.created % 9973), pool = window.DAILY.slice(), list = []; if (G.cur() && G.cur().level < 2) pool.splice(pool.findIndex(function (q) { return q[0] === 'win'; }), 1);
      while (list.length < 3) { const q = pool.splice(Math.floor(r() * pool.length), 1)[0]; list.push({ e: q[0], n: q[1], p: 0 }); } S.daily = { day: t, list: list, gift: S.daily.gift || 0, streak: S.daily.streak || 0, bonus: 0, deal: 0 }; return S.daily;
    }
    const toasts = []; let toastT = 0;
    function toast(icon, text, p, n) { toasts.push([icon, text, p, n]); }
    function showToast() { if (toastT > 0 || !toasts.length || $('#hud').hidden || !$('#modal').hidden) return; const q = toasts.shift(); toastT = 3.1; $('#hint').classList.add('off'); const e = h('div', { class: 'toast glass' }, ic(q[0]), h('div', {}, h('span', { text: q[1] }), q[3] > 1 || q[2] < q[3] ? h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(q[2] / q[3] * 100) + '%' })) : null)); if (q[2] >= q[3]) e.append(ic('check')); $('#app').append(e); sfx.swish(); if (q[2] >= q[3]) sfx.ok(); setTimeout(function () { e.remove(); }, 3000); }
    X.did = function (ev, n) {
      const S = G.state(); if (!S.player || !G.cur()) return; n = n || 1; const E = EV[ev], D = daily(), c = chapter(); let news = false;
      if (c && S.story.on === S.story.ch) c.m.forEach(function (q, i) { if (q[0] !== ev || (S.story.p[i] || 0) >= q[1]) return; S.story.p[i] = Math.min(q[1], (S.story.p[i] || 0) + n); news = true; toast(E.i, Lt(E.t), S.story.p[i], q[1]); });
      D.list.forEach(function (q) { if (q.e !== ev || q.p >= q.n) return; q.p = Math.min(q.n, q.p + n); if (!news) toast(E.i, Lt(E.t), q.p, q.n); news = true; if (q.p >= q.n) { G.after(0.8, function () { X.earn(20); }); if (D.list.every(function (z) { return z.p >= z.n; }) && !D.bonus) { D.bonus = 1; G.after(2.6, function () { X.earn(40); toast('calendar', L('¡Todas las misiones de hoy!', "All of today's missions!"), 1, 1); G.say('mission'); }); } } });
      if (c && S.story.on === S.story.ch && c.m.every(function (q, i) { return (S.story.p[i] || 0) >= q[1]; })) S.story.ready = 1; G.save(); X.badges();
    };
    function chapterDone() { const S = G.state(), c = chapter(); return !!(c && S.story.on === S.story.ch && c.m.every(function (q, i) { return (S.story.p[i] || 0) >= q[1]; })); }
    X.badges = function () { const S = G.state(), b = $('#b_story'); if (!b) return; const n = (chapterDone() ? 1 : 0) + (S.daily.gift !== today() ? 1 : 0); let e = b.querySelector('.badge'); if (!n) { if (e) e.remove(); return; } if (!e) { e = h('span', { class: 'badge', text: '!' }); b.append(e); } };
    /* the spark is found: a small show, then the next page */
    function finishChapter() {
      const S = G.state(), i = S.story.ch, c = CH[i], last = i === CH.length - 1; S.story.ready = 0; S.story.ch++; S.story.p = []; if (c.gift) { const g = c.gift; S.own[g[0]] = S.own[g[0]] || []; if (S.own[g[0]].indexOf(g[1]) < 0) S.own[g[0]].push(g[1]); } G.save();
      const s = G.modal('', true); G.confetti(); sfx.star(); sfx.level(); G.snd.say(last ? 'ending' : 'spark', null, 0.5); if (last) { sfx.fireworks(); [1, 2, 3].forEach(function (k) { G.after(k * 0.8, G.confetti); }); }
      s.append(h('div', { class: 'giftbox' }, ic(last ? 'northstar' : 'star')), h('h2', { text: last ? L('¡La Estrella volvió a brillar!', 'The Star shines again!') : L('¡Encontraste la chispa ', 'You found spark ') + (i + 1) + '!' }), sparks(i + 1), h('div', { class: 'gain', text: '+' + c.coins + ' {i:coin}' }));
      if (c.gift) s.append(h('p', { text: L('Nuevo efecto para tu perrito: ', 'New effect for your puppy: ') + Lt([ACC[c.gift[0]][c.gift[1]].es, ACC[c.gift[0]][c.gift[1]].en]) }));
      s.append(h('button', { class: 'btn', text: '{i:heart}' + L('¡Genial!', 'Great!'), on: { click: function () { G.closeModal(); X.earn(c.coins); if (c.gift) { G.cur().acc[c.gift[0]] = c.gift[1]; G.wear(c.gift[0], c.gift[1]); } G.after(2.2, function () { page(); }); } } }));
    }
    function sparks(n) { const b = h('div', { class: 'sparks' }); for (let i = 0; i < CH.length; i++) { const e = ic(i === CH.length - 1 ? 'northstar' : 'star'); if (i >= n) e.classList.add('no'); b.append(e); } return b; }
    function missionRow(ev, p, n, right, click) { const E = EV[ev], done = p >= n; return h(done ? 'div' : 'button', { class: 'mission' + (done ? ' done' : ''), on: { click: function () { if (!done && click) click(E); } } }, ic(E.i), h('div', { class: 'm' }, h('span', { text: Lt(E.t) }), h('div', { class: 'bar' }, h('i', { style: 'width:' + p / n * 100 + '%' }))), done ? ic('check') : h('em', { text: right || p + '/' + n })); }
    const goTo = function (E) { sfx.pop(); G.closeModal(); if (E.r === 'shop') X.openShop(); else if (E.r === 'adv') G.enterRoom('adv'); else if (E.r !== G.state().room) G.enterRoom(E.r); else G.guide.rest(0.2); };
    /* opens the page of the current chapter, told by the narrator the first time */
    function page() { const S = G.state(); if (S.story.on === S.story.ch || !chapter()) return; S.story.on = S.story.ch; S.story.p = []; G.save(); if ($('#hud').hidden) return; G.snd.say('ch' + (S.story.ch + 1), null, 0.4); sfx.page(); X.story(); }
    X.story = function () {
      if (chapterDone()) { finishChapter(); return; } const S = G.state(), s = G.modal(), c = chapter(), D = daily(); sfx.page(); if (S.story.on !== S.story.ch) { S.story.on = S.story.ch; S.story.p = []; }
      s.append(h('h2', { text: L('Las chispas de la Estrella', 'Sparks of the Star') }), sparks(S.story.ch));
      if (c) { const b = h('div', { class: 'chapter' }, h('h3', { text: L('Capítulo ', 'Chapter ') + (S.story.ch + 1) + ': ' + Lt(c.t) })); c.m.forEach(function (q, i) { b.append(missionRow(q[0], S.story.p[i] || 0, q[1], '', goTo)); }); b.append(h('div', { class: 'gain', style: 'align-self:center;font-size:22px', text: '{i:gift} ' + c.coins + ' {i:coin}' })); s.append(b); } else s.append(h('div', { class: 'chapter' }, h('h3', { text: L('Villa Patitas brilla gracias a ti. Cada día hay misiones nuevas.', 'Pawsville shines thanks to you. New missions every day.') })));
      const g = D.gift !== today(); if (g) s.append(h('button', { class: 'btn sun', text: '{i:gift}' + L('Regalo de hoy', "Today's present"), on: { click: gift } }));
      s.append(h('h3', { text: '{i:calendar} ' + L('Misiones de hoy', "Today's missions") })); D.list.forEach(function (q) { s.append(missionRow(q.e, q.p, q.n, '+20 ', goTo)); }); s.querySelectorAll('.mission em').forEach(function (e, i) { if (/^\+/.test(e.textContent)) e.append(ic('coin', 'inl')); void i; });
    };
    /* a present a day. A missed day never takes anything away */
    const GIFTS = [25, 30, 35, 40, 45, 50, 80];
    function gift() {
      const S = G.state(), D = daily(), i = D.streak % 7, s = G.modal('', true); G.snd.say('gift'); const row = h('div', { class: 'streak' }); GIFTS.forEach(function (v, k) { row.append(h('span', { class: k === i ? 'on' : k < i ? 'past' : '' }, ic(k === 6 ? 'gift' : 'coin'), String(v))); });
      const box = h('button', { class: 'giftbox', 'aria-label': L('Abrir regalo', 'Open present'), on: { click: function () { if (D.gift === today()) return; D.gift = today(); D.streak++; G.save(); sfx.gift(); G.confetti(); box.textContent = ''; box.append(ic('coin')); row.replaceWith(h('div', { class: 'gain', text: '+' + GIFTS[i] + ' {i:coin}' })); s.append(h('button', { class: 'btn', text: L('¡Gracias!', 'Thank you!'), on: { click: function () { G.closeModal(); X.earn(GIFTS[i]); G.after(1.6, page); } } })); void S; } } }, ic('gift'));
      s.append(h('h2', { text: L('¡Un regalo para ti!', 'A present for you!') }), box, row);
    }
    X.hello = function (first) { G.after(first ? 1.2 : 1.6, function () { if (G.mode() !== 'game' || $('#hud').hidden || !$('#modal').hidden) return; if (G.playing()) { G.after(6, function () { X.hello(); }); return; } if (daily().gift !== today()) gift(); else page(); }); };

    /* ---------- the boutique, which is also the wardrobe ---------- */
    const TAB = { head: 'hat', eyes: 'glasses', neck: 'collar', back: 'cape', body: 'shirt', paws: 'boot', aura: 'sparkle' }, box = $('#shop'); let tab = G.XMAS ? 'xmas' : 'head', trying = null, open = false;
    const owns = function (s, id) { return ACC[s][id].p === 0 || (G.state().own[s] || []).indexOf(id) >= 0; };
    const deals = function () { const r = seeded(today() * 13), all = []; G.SLOTS.forEach(function (s) { Object.keys(ACC[s]).forEach(function (id) { if (ACC[s][id].p > 30) all.push(s + '.' + id); }); }); const o = []; while (o.length < 4) o.push(all.splice(Math.floor(r() * all.length), 1)[0]); return o; };
    const price = function (q) { return deals().indexOf(q.slot + '.' + q.id) >= 0 ? Math.round(q.p * 0.7 / 5) * 5 : q.p; };
    X.shopOpen = function () { return open; };
    X.openShop = function () {
      if (open || !G.dog()) return; if (G.state().room !== 'salon') G.enterRoom('salon', 'mute'); open = true; trying = null; G.guide.hide(); G.snd.music('m_shop'); sfx.bell(); if (G.first('shop')) G.say('shop', 0.5); $('#hud').classList.add('dim'); box.hidden = false; G.sideView(true); G.dog().face(G.tall() ? 0.35 : 0.55); draw();
    };
    X.closeShop = function (quiet) { if (!open) return; open = false; box.hidden = true; $('#hud').classList.remove('dim'); if (trying) { const a = G.cur().acc; G.dog().setAccessory(trying.slot, a[trying.slot] || null); trying = null; } G.sideView(false); if (!quiet) { G.refreshHud(); G.dog().face(0.45); } };
    function list() { const o = []; G.SLOTS.forEach(function (s) { if (tab !== 'xmas' && s !== tab) return; Object.keys(ACC[s]).forEach(function (id) { const q = ACC[s][id]; if (tab === 'xmas' ? q.s !== 'xmas' : false) return; if (q.p < 0 && !owns(s, id)) return; o.push(q); }); }); const lv = G.cur().level; return o.sort(function (a, b) { const f = function (q) { return (owns(q.slot, q.id) ? 0 : q.l <= lv ? 1000 : 2000) + q.l * 20 + Math.abs(q.p) / 10; }; return f(a) - f(b); }); }
    function tile(q) {
      const d = G.cur(), own = owns(q.slot, q.id), lock = !own && q.l > d.level, on = trying ? trying === q : d.acc[q.slot] === q.id, pr = price(q), b = h('button', { class: 'tile' + (on ? ' on' : '') + (lock ? ' locked' : ''), 'aria-label': Lt([q.es, q.en]), on: { click: function () { pickOne(q); } } }, ic('a_' + q.slot + '_' + q.id), h('small', { text: Lt([q.es, q.en]) }));
      if (lock) b.append(h('span', { class: 'price', text: '{i:lock}' + q.l })); else if (!own) b.append(h('span', { class: 'price' + (pr < q.p ? ' deal' : ''), text: '{i:coin}' + pr })); else if (d.acc[q.slot] === q.id) b.append(ic('check', 'own')); return b;
    }
    function pickOne(q) {
      const d = G.cur(), dog = G.dog(); if (trying && trying.slot !== q.slot) dog.setAccessory(trying.slot, d.acc[trying.slot] || null);
      if (owns(q.slot, q.id)) { trying = null; G.wear(q.slot, d.acc[q.slot] === q.id ? null : q.id); } else { trying = q; sfx.pop(); G.wear(q.slot, q.id, true); } draw(true);
    }
    function draw(keep) {
      const old = box.querySelector('.body'), top = keep && old ? old.scrollTop : 0, d = G.cur(); box.textContent = ''; box.append(h('div', { class: 'top' }, ic('shop'), h('h2', { text: L('Boutique', 'Boutique') }), h('span', { class: 'coins glass', text: '{i:coin}' + G.state().coins }), h('button', { class: 'round glass', 'aria-label': L('Cerrar', 'Close'), on: { click: function () { sfx.tap(); X.closeShop(); G.soundscape(); } } }, ic('close'))));
      const tb = h('div', { class: 'tabs2' }); ['xmas'].concat(G.SLOTS).forEach(function (t) { tb.append(h('button', { class: t === tab ? 'on' : '', 'aria-label': t, on: { click: function () { tab = t; sfx.tap(); draw(); } } }, ic(t === 'xmas' ? 'xtree' : TAB[t]))); }); const body = h('div', { class: 'body scroll' }), g = h('div', { class: 'tiles' });
      if (tab !== 'xmas') g.append(h('button', { class: 'tile' + (!d.acc[tab] && !trying ? ' on' : ''), on: { click: function () { trying = null; G.wear(tab, null); draw(true); } } }, ic('none'), h('small', { text: L('Nada', 'None') }))); list().forEach(function (q) { g.append(tile(q)); }); body.append(g); box.append(tb, body);
      const f = h('div', { class: 'buy' }); if (trying) { const q = trying, pr = price(q), lock = q.l > d.level, can = G.state().coins >= pr; if (lock) f.append(h('span', { text: '{i:lock} ' + L('Se abre en el nivel ', 'Opens at level ') + q.l })); else f.append(h('button', { class: 'btn' + (can ? ' sun' : ' ghost off'), text: '{i:coin}' + pr + '  ' + L('Comprar', 'Buy'), on: { click: function () { buy(q, pr); } } })); if (!lock && !can) f.append(h('span', { text: L('Te faltan ', 'You need ') + (pr - G.state().coins) + ' {i:coin}' })); } else f.append(h('span', { style: 'opacity:.9', text: L('Toca algo y {n} se lo prueba', 'Tap anything and {n} tries it on').replace('{n}', d.name) }));
      box.append(f); body.scrollTop = top;
    }
    function buy(q, pr) {
      const S = G.state(); if (!pay(pr)) { sfx.oops(); G.dog().play('tilt', 1); return; } S.own[q.slot] = S.own[q.slot] || []; S.own[q.slot].push(q.id); trying = null; sfx.buy(); G.confetti(); G.after(0.3, sfx.star); G.wear(q.slot, q.id); X.did('buy'); G.after(0.9, function () { G.say('p2'); sfx.happy(G.pitch()); }); draw(true);
    }

    /* ---------- the character maker ---------- */
    const A = window.Avatar, F = { avatar: 0, face: null }; let mesh = null, edit = null, done = null, avTab = 'suit', spin = 0, pop = 0;
    X.hideAvatar = function () { if (mesh) { G.scene.remove(mesh); mesh.traverse(function (o) { if (o.isMesh) o.material.dispose(); }); mesh = null; } };
    X.spinAvatar = function () { sfx.giggle ? sfx.giggle() : sfx.boing(); act(); };
    const act = function () { if (!mesh) return; const d = mesh.children[0].userData, k = A.SIG[F.avatar]; d.sig(); const f = { roar: 'growl', hop: 'boing', frog: 'boing', paw: 'yip', flutter: 'sparkle', float: 'whoosh', twirl: 'whoosh', prance: 'sparkle', bloom: 'magic', wiggle: 'pop' }[k]; if (f && sfx[f]) sfx[f](); };
    function build() { X.hideAvatar(); const m = A.build(F.avatar, F.face), k = 0.62, g = new T.Group(); m.scale.setScalar(k); m.position.y = 2.545 * k; g.add(m); mesh = g; G.scene.add(g); pop = 0; }
    X.setup = function (p, cb) {
      edit = p; done = cb; F.avatar = p ? p.avatar : Math.floor(Math.random() * A.count); F.face = p && p.face ? A.norm(p.avatar, p.face) : A.norm(F.avatar); $('#playerName').value = p ? p.name : ''; avTab = 'suit'; build(); G.say('avatar', 0.4); drawAv(); G.shoot(G.tall() ? 0.86 : 0.9, G.tall() ? 0.05 : 1.05);
    };
    X.submitAvatar = function () { const n = $('#playerName').value.trim().slice(0, 14); if (!n) { sfx.oops(); const f = $('#playerName'); f.focus(); f.animate([{ transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'none' }], { duration: 110, iterations: 3 }); return; } $('#playerName').blur(); sfx.win(); const cb = done; done = null; if (cb) cb({ name: n, avatar: F.avatar, face: Object.assign({}, F.face) }); };
    function drawAv() {
      const tb = $('#avTabs'), body = $('#avBody'), es = G.store().lang === 'es'; tb.textContent = ''; body.textContent = ''; UI.set($('#setupNext'), '{i:check}' + (edit ? L('Guardar', 'Save') : L('Listo', 'Done')));
      [['suit', es ? 'Traje' : 'Outfit'], ['color', 'Color'], ['hair', es ? 'Pelo' : 'Hair'], ['face', es ? 'Cara' : 'Face']].forEach(function (t) { tb.append(h('button', { type: 'button', class: 't' + (t[0] === avTab ? ' on' : ''), text: t[1], on: { click: function () { avTab = t[0]; sfx.tap(); drawAv(); } } })); });
      const sw = function (key, cols, lab) { const r = h('div', { class: 'swatches' }); cols.forEach(function (c, i) { r.append(h('button', { type: 'button', class: F.face[key] === i ? 'on' : '', style: 'background:' + c, 'aria-label': lab + ' ' + (i + 1), on: { click: function () { F.face[key] = i; sfx.pop(); build(); drawAv(); } } })); }); body.append(h('div', { class: 'lab', text: lab }), r); };
      if (avTab === 'suit') { const g = h('div', { class: 'tiles' }); for (let i = 0; i < A.count; i++) g.append(h('button', { type: 'button', class: 'tile' + (F.avatar === i ? ' on' : ''), 'aria-label': L('Traje ', 'Outfit ') + (i + 1), on: { click: function () { F.avatar = i; sfx.zip(); build(); act(); drawAv(); } } }, ic('av_' + i))); body.append(g); }
      if (avTab === 'color') { sw('tint', A.TINT.map(function (c) { return c || A.base[F.avatar]; }), L('Color del traje', 'Outfit color'));
        if (A.hooded[F.avatar]) { const c = h('div', { class: 'chips' }); [L('Con capucha', 'Hood on'), L('Sin capucha', 'Hood off')].forEach(function (t, i) { c.append(h('button', { type: 'button', class: (F.face.hood ? 1 : 0) === i ? 'on' : '', text: t, on: { click: function () { F.face.hood = i; sfx.zip(); build(); drawAv(); } } })); }); body.append(h('div', { class: 'lab', text: L('Capucha', 'Hood') }), c); } }
      if (avTab === 'hair') { const c = h('div', { class: 'chips' }), N = [['Flequillo', 'Bangs'], ['Colitas', 'Pigtails'], ['Rizos', 'Curls'], ['Corto', 'Short'], ['Largo', 'Long']]; A.STYLES.forEach(function (s, i) { c.append(h('button', { type: 'button', class: F.face.style === i ? 'on' : '', text: Lt(N[i]), on: { click: function () { F.face.style = i; sfx.pop(); build(); drawAv(); } } })); }); body.append(h('div', { class: 'lab', text: L('Peinado', 'Style') }), c); sw('hair', A.HAIR, L('Color de pelo', 'Hair color')); }
      if (avTab === 'face') { sw('skin', A.SKIN, L('Piel', 'Skin')); sw('eye', A.EYE, L('Ojos', 'Eyes')); }
      body.append(h('div', { style: 'text-align:center;padding:12px' }, h('button', { type: 'button', class: 'btn ghost small', text: '{i:dice}' + L('Sorpresa', 'Surprise'), on: { click: function () { const r = function (n) { return Math.floor(Math.random() * n); }; F.avatar = r(A.count); F.face = { skin: r(A.SKIN.length), hair: r(A.HAIR.length), style: r(A.STYLES.length), eye: r(A.EYE.length), tint: r(3) ? r(A.TINT.length) : 0, hood: r(4) ? 0 : 1 }; sfx.magic(); build(); act(); drawAv(); } } })));
    }

    X.update = function (dt) {
      toastT -= dt; showToast(); if (mesh) { const t = G.time(); mesh.children[0].userData.anim(t, dt); pop = Math.min(1, pop + dt * 1.9); spin = Math.max(0, spin - dt * 1.3); const e = spin * spin * (3 - 2 * spin); mesh.rotation.y = Math.sin(t * 0.8) * 0.22 + e * Math.PI * 2; const k = 1 + Math.sin(pop * 14) * Math.exp(-pop * 5) * 0.16; mesh.scale.set(1 / k, k, 1 / k); mesh.position.set(G.tall() ? 0 : -1.05, 0, 0); if (window.Flora) window.Flora.press(2, mesh.position.x, 0, 0.5); }
      const dg = G.dog(); if (open && trying && trying.slot === 'aura' && dg && dg.acc.aura !== trying.id) dg.acc.aura = trying.id;
    };
    X.pay = pay; X.toast = toast; return X;
  };
})();
