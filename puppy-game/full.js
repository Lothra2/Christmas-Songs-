/* full.js: full screen. It turns on and off with a tap and never by itself, and it always says what the browser really did.
   window.Full = { can(), on(), toggle(refused), watch(fn), where }
   watch(fn) calls fn(on, mine): mine is false when the device closed it (on iPad Safari does that with any drag downwards, and no page can stop it).
   Safari also keeps its cross and the clock over the top of the page: the class fsx on <html> makes room for them (style.css).
   Safari on iPhone does not offer it to pages: can() is false there and the settings explain what to do. */
(function () {
  'use strict';
  const D = document, R = D.documentElement, ua = navigator.userAgent, fns = [];
  const phone = /iPhone|iPod/.test(ua), apple = phone || /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  let no = null, mine = false, was = false;
  function on() { return !!(D.fullscreenElement || D.webkitFullscreenElement); }
  function ask() { return R.requestFullscreen || R.webkitRequestFullscreen; }
  function can() { return on() || !!(ask() && (D.fullscreenEnabled || D.webkitFullscreenEnabled)); }
  function fail() { const f = no; no = null; mine = false; if (f) f(); }
  function tell() { const o = on(); if (o === was) return; was = o; no = null; const m = mine; mine = false; R.classList.toggle('fsx', o && apple); fns.forEach(function (f) { f(o, m); }); }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { D.addEventListener(n, tell); });
  ['fullscreenerror', 'webkitfullscreenerror'].forEach(function (n) { D.addEventListener(n, fail); });
  function toggle(refused) {
    mine = true;
    if (on()) { const p = (D.exitFullscreen || D.webkitExitFullscreen).call(D); if (p && p.catch) p.catch(function () { /* it was already closing */ }); return; }
    no = refused || null; if (!can()) { fail(); return; }
    try { const p = ask().call(R, { navigationUI: 'hide' }); if (p && p.catch) p.catch(fail); } catch (e) { fail(); }
  }
  window.Full = { can: can, on: on, toggle: toggle, watch: function (f) { fns.push(f); }, where: apple && !/Safari\//.test(ua) ? 'app' : phone ? 'phone' : 'page' };
})();
