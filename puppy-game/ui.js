/* ui.js: small building blocks for every panel. Pictures come from art/ui.webp (uisheet.js); text can hold {i:name} to place one.
   window.UI = { h, ic, rich, set, tex } */
(function () {
  'use strict';
  const S = window.UISHEET, at = {}; S.names.forEach(function (n, i) { at[n] = i; });
  function ic(name, cls) {
    const e = document.createElement('span'), i = at[name] === undefined ? at.sparkle : at[name]; e.className = 'e pic ' + (cls || ''); e.setAttribute('aria-hidden', 'true');
    e.style.backgroundPosition = (i % S.cols) / (S.cols - 1) * 100 + '% ' + Math.floor(i / S.cols) / (S.rows - 1) * 100 + '%'; return e;
  }
  function rich(el, text) { String(text).split(/(\{i:\w+\})/).forEach(function (p) { const m = /^\{i:(\w+)\}$/.exec(p); if (m) el.append(ic(m[1], 'inl')); else if (p) el.append(p); }); return el; }
  function set(el, text) { if (el._t === text && (el.firstChild || !text) && !(text === '' && el.firstChild)) return el; el._t = text; el.textContent = ''; return rich(el, text); }
  function h(tag, attrs) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === 'text') rich(el, attrs[k]);
      else if (k === 'on') for (const ev in attrs.on) el.addEventListener(ev, attrs.on[ev]);
      else if (k === 'style') el.style.cssText = attrs[k];
      else if (k === 'class') el.className = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    for (let i = 2; i < arguments.length; i++) if (arguments[i]) el.append(arguments[i]);
    return el;
  }
  /* the same pictures as textures, for things that float in the 3D world */
  document.documentElement.style.setProperty('--sheet', S.cols * 100 + '% ' + S.rows * 100 + '%');
  const sheet = new Image(), waiting = [], texs = {}; sheet.onload = function () { sheet.ok = true; waiting.splice(0).forEach(function (f) { f(); }); }; sheet.src = S.src;
  function tex(name) {
    if (texs[name]) return texs[name]; const c = document.createElement('canvas'); c.width = c.height = 128; const t = texs[name] = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const draw = function () { const i = at[name] === undefined ? at.sparkle : at[name], s = S.size; c.getContext('2d').drawImage(sheet, (i % S.cols) * s, Math.floor(i / S.cols) * s, s, s, 0, 0, 128, 128); t.needsUpdate = true; };
    if (sheet.ok) draw(); else waiting.push(draw); return t;
  }
  window.UI = { h: h, ic: ic, rich: rich, set: set, tex: tex, has: function (n) { return at[n] !== undefined; } };
})();
