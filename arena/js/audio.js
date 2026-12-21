/* Sonido 100% sintetizado con WebAudio (sin archivos). */
let ac = null, master = null, noiseBuf = null, muted = false;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.85;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
  master.connect(comp); comp.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // truco iOS: desbloquear con un buffer vacío
  const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0);
}
export const setMuted = m => { muted = m; if (master) master.gain.value = m ? 0 : 0.85; };

function env(g, t, a, d, peak = 1, end = 0.0001) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function noise(t, dur, { type = 'lowpass', f0 = 3000, f1 = 300, q = 0.7, vol = 1, a = 0.002, out = master } = {}) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ac.createGain(); env(g, t, a, dur, vol);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(t, f0, f1, dur, { type = 'sine', vol = 0.5, a = 0.004, out = master } = {}) {
  const o = ac.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ac.createGain(); env(g, t, a, dur, vol);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function echo(dur = 0.35, fb = 0.35) {   // eco corto para el francotirador
  const d = ac.createDelay(1); d.delayTime.value = dur; const g = ac.createGain(); g.gain.value = fb;
  const inG = ac.createGain(); inG.connect(master); inG.connect(d); d.connect(g); g.connect(d); g.connect(master);
  setTimeout(() => { try { inG.disconnect(); d.disconnect(); g.disconnect(); } catch (e) {} }, 2500);
  return inG;
}

const SFX = {
  pistol(t) { noise(t, .16, { f0: 7000, f1: 500, vol: .9 }); tone(t, 220, 60, .12, { type: 'triangle', vol: .7 }); noise(t + .02, .35, { f0: 1800, f1: 200, vol: .25 }); },
  rifle(t)  { noise(t, .12, { f0: 6000, f1: 400, vol: .8 }); tone(t, 180, 50, .09, { type: 'triangle', vol: .6 }); },
  sniper(t) { const e = echo(); noise(t, .6, { f0: 5000, f1: 120, vol: 1.1, out: e }); tone(t, 140, 28, .5, { type: 'sine', vol: 1, out: e }); noise(t + .03, .9, { f0: 900, f1: 80, vol: .4, out: e }); },
  fire(t)   { noise(t, .5, { type: 'bandpass', f0: 400, f1: 1800, q: 1.2, vol: .7 }); tone(t, 90, 220, .4, { type: 'sawtooth', vol: .25 }); noise(t + .05, .7, { f0: 900, f1: 90, vol: .5 }); },
  thunder(t){ for (let i = 0; i < 6; i++) noise(t + i * .018, .08, { type: 'highpass', f0: 2500 + Math.random() * 3000, f1: 800, vol: .55 });
              tone(t, 120, 30, .7, { type: 'sawtooth', vol: .5 }); noise(t + .05, 1.1, { f0: 700, f1: 60, vol: .8 }); },
  ice(t)    { tone(t, 1800, 2600, .12, { type: 'triangle', vol: .3 }); tone(t + .03, 2400, 3400, .18, { type: 'sine', vol: .22 }); noise(t, .14, { type: 'highpass', f0: 5000, f1: 3000, vol: .35 }); },
  magout(t) { noise(t, .05, { type: 'bandpass', f0: 2200, f1: 1200, vol: .5 }); tone(t, 520, 180, .09, { type: 'square', vol: .14 }); noise(t + .22, .12, { f0: 900, f1: 200, vol: .35 }); },
  magin(t)  { noise(t, .07, { type: 'bandpass', f0: 1800, f1: 900, vol: .7 }); tone(t, 320, 110, .1, { type: 'square', vol: .22 }); tone(t + .04, 1400, 900, .05, { type: 'square', vol: .08 }); },
  rack(t)   { noise(t, .09, { type: 'bandpass', f0: 1500, f1: 3500, vol: .6 }); tone(t, 260, 420, .06, { type: 'square', vol: .12 });
              noise(t + .13, .07, { type: 'bandpass', f0: 3500, f1: 1200, vol: .7 }); tone(t + .13, 520, 180, .08, { type: 'square', vol: .2 }); },
  charge(t) { tone(t, 180, 1100, 1.25, { type: 'sawtooth', vol: .12 }); tone(t, 360, 2200, 1.25, { type: 'sine', vol: .12 }); noise(t, 1.2, { type: 'bandpass', f0: 600, f1: 5000, q: 2, vol: .3 }); tone(t + 1.25, 1500, 1500, .22, { type: 'triangle', vol: .3 }); },
  empty(t)  { tone(t, 900, 500, .04, { type: 'square', vol: .12 }); noise(t, .03, { type: 'bandpass', f0: 3000, f1: 2000, vol: .3 }); },
  hit(t)    { tone(t, 1500, 1500, .07, { type: 'square', vol: .22 }); },
  head(t)   { tone(t, 1900, 1900, .09, { type: 'square', vol: .25 }); tone(t + .06, 2800, 2800, .22, { type: 'sine', vol: .3 }); },
  kill(t)   { tone(t, 880, 880, .12, { type: 'triangle', vol: .35 }); tone(t + .1, 1175, 1175, .12, { type: 'triangle', vol: .35 }); tone(t + .2, 1760, 1760, .3, { type: 'triangle', vol: .4 }); },
  hurt(t)   { tone(t, 140, 40, .3, { type: 'sine', vol: .9 }); noise(t, .22, { f0: 900, f1: 100, vol: .6 }); },
  frozen(t) { tone(t, 2200, 600, .5, { type: 'triangle', vol: .25 }); noise(t, .4, { type: 'highpass', f0: 6000, f1: 2000, vol: .4 }); },
  die(t)    { tone(t, 300, 40, 1.0, { type: 'sawtooth', vol: .35 }); noise(t, .8, { f0: 1500, f1: 60, vol: .5 }); },
  beep(t)   { tone(t, 660, 660, .14, { type: 'sine', vol: .4 }); },
  go(t)     { tone(t, 990, 990, .35, { type: 'sine', vol: .5 }); tone(t, 1485, 1485, .35, { type: 'sine', vol: .25 }); },
  swap(t)   { noise(t, .09, { type: 'bandpass', f0: 1200, f1: 3000, vol: .35 }); tone(t, 500, 800, .07, { type: 'square', vol: .08 }); },
  scope(t)  { noise(t, .12, { type: 'bandpass', f0: 800, f1: 2400, vol: .25 }); },
  win(t)    { [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .14, f, f, .5, { type: 'triangle', vol: .4 })); },
  lose(t)   { [392, 349, 294, 220].forEach((f, i) => tone(t + i * .18, f, f * .97, .6, { type: 'sawtooth', vol: .18 })); },
  join(t)   { tone(t, 600, 900, .12, { type: 'sine', vol: .3 }); },
};

export function sfx(name, delay = 0) {
  if (!ac || muted) return;
  try { (SFX[name] || (() => {}))(ac.currentTime + delay); } catch (e) { /* ignore */ }
}
export function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
