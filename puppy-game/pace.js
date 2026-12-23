/* pace.js: keeps the game smooth on any screen.
   It watches how long the frames take and picks how fine the picture is. It gives way at once when the device suffers, it climbs back at a
   room change when there is room again, and it remembers the answer for the next visit.
   window.Pace(change) returns { tick(ms), rest(seconds), curtain(), ratio(cssPixels), step() }. change(step) is called with one of STEPS */
(function () {
  'use strict';
  /* mp: millions of points to paint, lens: 0 all, 1 no depth of field, 2 only colour, fur: 1 every layer, 2 half, 3 a third, fx: how many particles */
  const STEPS = [
    { mp: 3.4, lens: 0, fur: 1, fx: 1 }, { mp: 2.6, lens: 0, fur: 1, fx: 1 }, { mp: 2.0, lens: 0, fur: 2, fx: 0.85 }, { mp: 1.55, lens: 1, fur: 2, fx: 0.7 },
    { mp: 1.2, lens: 1, fur: 3, fx: 0.7 }, { mp: 0.9, lens: 2, fur: 3, fx: 0.5 }, { mp: 0.65, lens: 2, fur: 3, fx: 0.5 }], LAST = STEPS.length - 1, KEY = 'patitas.pace2', SPAN = 2.5;
  window.Pace = function (change) {
    let n = 0, from = 0, stuck = 0, goal = 16.7, buf = [], sum = 0, quiet = 2, slow = 0, good = 0, up = false, tried = 0, bar = -1, barT = 0, wait = 60;
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.n >= 0 && s.n <= LAST && Date.now() - s.t < 12096e5) n = from = s.n | 0; } catch (e) { /* no memory, no problem */ }
    const keep = function () { try { localStorage.setItem(KEY, JSON.stringify({ n: n, t: Date.now() })); } catch (e) { /* private window */ } };
    const move = function (to) { to = Math.max(0, Math.min(LAST, to)); if (to === n) return; n = to; buf = []; sum = 0; quiet = 1; slow = good = 0; change(STEPS[n], n); keep(); };
    function read() {
      const a = buf.sort(function (x, y) { return x - y; }), m = Math.max(1, Math.floor(a.length * 0.92)); let s = 0; for (let i = 0; i < m; i++) s += a[i]; const mean = s / m, steady = a[Math.floor(a.length * 0.9)] - a[Math.floor(a.length * 0.1)] < 5; buf = []; sum = 0;
      if (goal > 20 && mean < 20) goal = 16.7;
      if (mean > goal * 1.32) {
        good = 0; if (tried > 0) { bar = n; barT = wait; wait = Math.min(900, wait * 3); tried = 0; }
        /* a screen that is held at 30 on purpose (low power) never gets better by painting less: go back and accept 30 */
        if (goal < 20 && n >= 4 && steady && Math.abs(mean - 33.3) < 1.6) { goal = 33.3; move(from); return; }
        if (++slow > 1 || mean > goal * 1.9) move(n + (mean > goal * 2.6 ? 2 : 1));
      } else { slow = 0; if (tried > 0) tried--; if (mean < goal * 1.08) { if (++good > 3 && n > 0 && !(barT > 0 && n - 1 <= bar)) up = true; } else good = 0; }
    }
    return {
      steps: STEPS, step: function () { return n; }, goal: function () { return goal; },
      /* ms: how long the last frame took. Long stops are something else: a room being built, another app on top */
      tick: function (ms) { const s = ms / 1000; if (barT > 0) barT -= s; if (ms > 250) { quiet = 1; buf = []; sum = 0; if (++stuck > 7) { stuck = 0; move(n + 2); } return; } stuck = 0; if (quiet > 0) { quiet -= s; return; } buf.push(ms); if ((sum += s) >= SPAN) read(); },
      rest: function (s) { quiet = Math.max(quiet, s); buf = []; sum = 0; },
      curtain: function () { if (up) { up = false; from = n; tried = 4; move(n - 1); } quiet = Math.max(quiet, 1.6); buf = []; sum = 0; },
      ratio: function (px) { return Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(STEPS[n].mp * 1e6 / Math.max(1, px)))); },
      start: function () { change(STEPS[n], n); },
    };
  };
})();
