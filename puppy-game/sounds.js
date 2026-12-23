/* sounds.js: effects, loops, places, music and the narrator, from the MP3s in snd/. Made by tools/sound.py and tools/voice.py.
   window.Sounds(opts) returns { init, play, loop, music, place, say, hush, set, sfx }. A missing file falls back to a soft tone. */
(function () {
  'use strict';
  const LEN = { m_home: 64 * 60 / 98, m_story: 48 * 60 / 76, m_play: 64 * 60 / 136, m_battle: 64 * 60 / 144, m_shop: 48 * 60 / 112, m_night: 48 * 60 / 66, m_xmas: 128 * 60 / 116, l_shower: 3, l_soap: 2, l_towel: 2, l_brush: 2, l_pour: 2, l_park: 14, l_beach: 12, l_night: 9 };
  const FIRST = ['tap', 'pop', 'toggle', 'sparkle', 'coin', 'whoosh', 'swish', 'win', 'ok', 'good', 'bark1', 'bark2', 'bark3', 'yip', 'yip2', 'happy', 'step'];
  const REST = ['pop2', 'bub', 'popbig', 'magic', 'heal', 'star', 'coins', 'buy', 'whoosh2', 'level', 'open', 'party', 'applause', 'fireworks', 'cloth', 'zip', 'bell', 'page', 'box', 'splash', 'drip', 'plate', 'cup', 'thud', 'boom', 'bigboom', 'thunder', 'power', 'charge', 'rise2', 'spring', 'boing', 'oops', 'tick', 'go', 'shield', 'poof', 'grow', 'n1', 'n2', 'n3', 'n4', 'n5', 'whine', 'growl', 'howl', 'pant', 'yawn', 'snore', 'sneeze', 'burp', 'gulp', 'munch1', 'munch2', 'munch3', 'lap1', 'lap2', 'squeak', 'shake', 'kib1', 'kib2', 'l_pour', 'l_shower', 'l_soap', 'l_towel', 'l_brush'];
  window.Sounds = function (opts) {
    const S = {}, buf = {}, wait = {}; let ac = null, out = null, sfxG = null, musG = null, voxG = null, on = true, mus = null, wantMus = '', plc = null, wantPlc = '', vox = null, voxN = 0, last = {};
    const base = opts.base || 'snd/';
    function get(n) {
      if (buf[n]) return Promise.resolve(buf[n]); if (wait[n]) return wait[n];
      return (wait[n] = fetch(base + n + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, no) { const p = ac.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); }).then(function (b) { buf[n] = b; delete wait[n]; return b; }).catch(function () { delete wait[n]; return null; }));
    }
    function gain(to, v) { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }
    S.init = function () {
      if (ac) { if (ac.state !== 'running') ac.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = S.ac = new AC(); ac.resume && ac.resume(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.connect(ac.destination);
        out = gain(c, on ? 1 : 0); sfxG = gain(out, 0.8); musG = gain(out, 0.3); voxG = gain(out, 1.15);
        FIRST.forEach(get); setTimeout(function () { let i = 0; const nx = function () { if (i < REST.length) get(REST[i++]).then(nx); }; nx(); nx(); nx(); }, 700);
        if (wantMus) { const m = wantMus; wantMus = ''; S.music(m); } if (wantPlc) { const p = wantPlc; wantPlc = ''; S.place(p); }
      } catch (e) { ac = null; }
    };
    const tone = function (f, d, v, to) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + d + 0.02); };
    S.play = function (n, v, rate, when) {
      if (!ac || !on) return; const t = ac.currentTime + (when || 0); if (last[n] && t - last[n] < 0.028 && t >= last[n]) return; last[n] = t; const b = buf[n]; if (!b) { get(n); if (FIRST.indexOf(n) >= 0) tone(620, 0.08, 0.08, 800); return; }
      const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; s.connect(gain(sfxG, v === undefined ? 0.7 : v)); s.start(t); return s;
    };
    function looped(n, to, v, fade) { const o = { g: gain(to, 0.0001), n: n, dead: false }; get(n).then(function (b) { if (!b || o.dead) return; const s = o.s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = Math.min(b.duration, 0.05 + LEN[n]); s.connect(o.g); s.start(0, 0.05); o.g.gain.setTargetAtTime(v, ac.currentTime, fade); }); o.stop = function (f) { o.dead = true; o.g.gain.setTargetAtTime(0.0001, ac.currentTime, f); if (o.s) o.s.stop(ac.currentTime + f * 6); }; return o; }
    /* held sounds: shower, soap, towel, brush. Call every frame with a level */
    const held = {};
    S.loop = function (n, v) { if (!ac) return; let h = held[n]; if (!h) { if (v < 0.02) return; h = held[n] = looped(n, sfxG, v, 0.05); } h.g.gain.setTargetAtTime(Math.max(0.0001, v), ac.currentTime, 0.06); if (v < 0.02) { h.t = (h.t || 0) + 1; if (h.t > 40) { h.stop(0.05); delete held[n]; } } else h.t = 0; };
    S.music = function (n) { if (wantMus === n) return; wantMus = n; if (!ac) return; if (mus) mus.stop(0.35); mus = n ? looped(n, musG, 1, 0.5) : null; for (const k in buf) if (k.slice(0, 2) === 'm_' && k !== n && k !== 'm_home') delete buf[k]; };
    S.place = function (n) { if (wantPlc === n) return; wantPlc = n; if (!ac) return; if (plc) plc.stop(0.3); plc = n ? looped(n, sfxG, 0.34, 0.8) : null; };
    /* the narrator: one line at a time, and the music steps back */
    S.hush = function () { voxN++; if (vox) { try { vox.stop(); } catch (e) { /* already over */ } vox = null; } if (ac) musG.gain.setTargetAtTime(0.3, ac.currentTime, 0.4); };
    S.say = function (k, done, delay) {
      S.hush(); const n = voxN, end = function () { if (n === voxN) { vox = null; if (ac) musG.gain.setTargetAtTime(0.3, ac.currentTime, 0.4); } if (done) { const d = done; done = null; d(); } };
      if (!ac || !on || !opts.voice()) { if (done) end(); return; }
      setTimeout(function () { if (n !== voxN) return; get(opts.lang() + '/' + k).then(function (b) { if (n !== voxN) return; if (!b) { end(); return; } const s = vox = ac.createBufferSource(); s.buffer = b; s.connect(voxG); musG.gain.setTargetAtTime(0.1, ac.currentTime, 0.15); s.onended = end; s.start(); }); }, (delay || 0) * 1000);
    };
    S.length = function (k) { const b = buf[opts.lang() + '/' + k]; return b ? b.duration : 0; };
    S.warm = function (list) { if (ac) list.forEach(function (k) { get(opts.lang() + '/' + k); }); };
    S.set = function (v) { on = v; if (ac) out.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, 0.05); if (!v) S.hush(); };
    S.pause = function (p) { if (ac) p ? ac.suspend() : ac.resume(); };
    const P = S.play, R = function (a, b) { return a + Math.random() * (b - a); };
    S.sfx = {
      pop: function () { P('pop', 0.7, R(0.95, 1.1)); }, tap: function () { P('tap', 0.8); }, toggle: function () { P('toggle', 0.7); },
      bark: function (p) { P(['bark1', 'bark2', 'bark3', 'bark2'][Math.floor(Math.random() * 4)], 0.62, (p || 1) * R(0.96, 1.05)); }, yip: function (p) { P(Math.random() < 0.5 ? 'yip' : 'yip2', 0.45, (p || 1) * R(0.95, 1.08)); }, happy: function (p) { P('happy', 0.5, p || 1); }, whine: function (p) { P('whine', 0.3, p || 1); },
      munch: function () { P('munch' + (1 + Math.floor(Math.random() * 3)), 0.9, R(0.9, 1.12)); }, kib: function () { P(Math.random() < 0.5 ? 'kib1' : 'kib2', 0.42, R(0.85, 1.25)); }, lap: function () { P(Math.random() < 0.5 ? 'lap1' : 'lap2', 0.6, R(0.9, 1.15)); }, gulp: function () { P('gulp', 0.6); }, burp: function () { P('burp', 0.5); }, sneeze: function () { P('sneeze', 0.6); }, yawn: function () { P('yawn', 0.4); }, snore: function () { P('snore', 0.4); }, step: function (v) { P('step', v || 0.12, R(0.9, 1.25)); },
      splash: function () { P('splash', 0.5, R(0.9, 1.2)); }, drip: function () { P('drip', 0.5, R(0.9, 1.3)); }, shake: function () { P('shake', 0.7); }, scrub: function () { P('cloth', 0.4, R(0.95, 1.2)); }, cloth: function () { P('cloth', 0.7); }, zip: function () { P('zip', 0.5); }, plate: function () { P('plate', 0.6); }, thud: function () { P('thud', 0.6); }, bub: function () { P('bub', 0.35, R(0.85, 1.4)); },
      sparkle: function () { P('sparkle', 0.5); }, magic: function () { P('magic', 0.6); }, star: function () { P('star', 0.7); }, squeak: function () { P('squeak', 0.35, R(0.95, 1.1)); }, heart: function () { P('bub', 0.25, R(1.2, 1.6)); }, whoosh: function () { P('whoosh', 0.55, R(0.95, 1.1)); }, swish: function () { P('swish', 0.5); }, spring: function () { P('spring', 0.5); }, boing: function () { P('boing', 0.5); },
      win: function () { P('win', 0.7); }, ok: function () { P('ok', 0.6); }, good: function () { P('good', 0.55); }, level: function () { P('level', 0.8); P('party', 0.5, 1, 0.1); }, party: function () { P('party', 0.7); }, applause: function () { P('applause', 0.45); }, fireworks: function () { P('fireworks', 0.5); }, gift: function () { P('box', 0.8); P('star', 0.6, 1, 0.35); },
      coin: function (n) { P('coin', 0.36, Math.pow(2, Math.min(n || 0, 14) / 24)); }, coins: function () { P('coins', 0.5); }, buy: function () { P('buy', 0.6); }, bell: function () { P('bell', 0.5); }, page: function () { P('page', 0.6); }, note: function (i) { P('n' + (1 + (i % 5)), 0.6); },
      tick: function () { P('tick', 0.7); }, go: function () { P('go', 0.7); }, power: function () { P('power', 0.6); P('sparkle', 0.4, 1.1); }, boom: function () { P('boom', 0.8); }, bonk: function () { P('thud', 0.8); P('oops', 0.35); }, oops: function () { P('oops', 0.5); }, splat: function () { P('splash', 0.8, 0.7); },
      shield: function () { P('shield', 0.7); }, heal: function () { P('heal', 0.7); }, charge: function () { P('charge', 0.6); }, fire: function () { P('whoosh2', 0.8, 0.8); P('bigboom', 0.45, 1, 0.12); }, water: function () { P('splash', 0.9, 0.8); P('whoosh', 0.5, 0.8); P('splash', 0.7, 1, 0.18); }, leaf: function () { P('whoosh2', 0.6, 1.3); P('sparkle', 0.4); }, bolt: function () { P('thunder', 0.8, 1.3); }, poof: function () { P('poof', 0.6); }, cup: function () { P('cup', 0.6, R(0.95, 1.15)); }, growl: function () { P('growl', 0.4); }, howl: function () { P('howl', 0.4); }, pant: function () { P('pant', 0.3); },
    };
    return S;
  };
})();
