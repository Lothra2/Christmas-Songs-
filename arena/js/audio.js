/* Armas y avisos: sintetizados con WebAudio. Zombis y gore: grabaciones reales (assets/sfx/zombies.mp3, CC0). */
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
  loadSamples();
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
  // granada
  pin(t)     { tone(t, 2600, 1800, .05, { type: 'square', vol: .1 }); noise(t, .06, { type: 'highpass', f0: 6000, f1: 4000, vol: .3 }); tone(t + .08, 3200, 3000, .04, { type: 'triangle', vol: .12 }); },
  throw(t)   { noise(t, .25, { type: 'bandpass', f0: 600, f1: 1800, q: 1.5, vol: .35 }); },
  warn(t)    { for (let i = 0; i < 5; i++) tone(t + i * .3, 1250, 1250, .12, { type: 'square', vol: .2 }); },
  bang(t)    { noise(t, .9, { f0: 9000, f1: 200, vol: 1.3 }); tone(t, 90, 30, .6, { type: 'sine', vol: 1 }); noise(t + .02, 1.4, { f0: 2000, f1: 60, vol: .6 }); },
  tinnitus(t){ tone(t, 3400, 3300, 4.2, { type: 'sine', vol: .22, a: .05 }); tone(t, 6800, 6700, 3, { type: 'sine', vol: .04, a: .05 }); },
  // francotirador
  bolt(t)    { noise(t, .06, { type: 'bandpass', f0: 1600, f1: 3200, vol: .6 }); tone(t, 300, 520, .05, { type: 'square', vol: .14 }); noise(t + .18, .08, { type: 'bandpass', f0: 3400, f1: 1300, vol: .7 }); tone(t + .18, 520, 200, .07, { type: 'square', vol: .2 }); tone(t + .26, 1800, 1700, .03, { type: 'triangle', vol: .1 }); },
  zoomclick(t){ tone(t, 2200, 2000, .03, { type: 'square', vol: .08 }); noise(t, .05, { type: 'bandpass', f0: 1200, f1: 2400, vol: .2 }); },
  // zombis
  claw(t)    { noise(t, .18, { type: 'bandpass', f0: 3000, f1: 700, q: 2, vol: .8 }); tone(t, 160, 50, .3, { type: 'sawtooth', vol: .35 }); tone(t + .02, 110, 70, .5, { type: 'sawtooth', vol: .25 }); },
  zdie(t)    { tone(t, 220, 60, .6, { type: 'sawtooth', vol: .3 }); noise(t, .4, { type: 'lowpass', f0: 1200, f1: 100, vol: .6 }); tone(t + .05, 95, 40, .5, { type: 'square', vol: .12 }); },
  wave(t)    { tone(t, 55, 50, 1.4, { type: 'sawtooth', vol: .35 }); tone(t, 82, 75, 1.4, { type: 'sawtooth', vol: .2 }); noise(t, 1.2, { type: 'bandpass', f0: 300, f1: 900, q: 3, vol: .3 }); },
  down(t)    { [440, 330, 220].forEach((f, i) => tone(t + i * .15, f, f * .97, .4, { type: 'triangle', vol: .3 })); },
  revive(t)  { [523, 784, 1046, 1568].forEach((f, i) => tone(t + i * .09, f, f, .3, { type: 'sine', vol: .3 })); },
  infect(t)  { tone(t, 160, 60, 1.2, { type: 'sawtooth', vol: .35 }); noise(t, 1, { type: 'bandpass', f0: 400, f1: 150, q: 4, vol: .4 }); },
  // estaciones y modos
  pickup(t)  { tone(t, 880, 1320, .12, { type: 'triangle', vol: .35 }); tone(t + .1, 1320, 1760, .18, { type: 'triangle', vol: .3 }); },
  flag(t)    { [660, 880, 660].forEach((f, i) => tone(t + i * .12, f, f, .14, { type: 'square', vol: .16 })); },
  cap(t)     { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(t + i * .1, f, f, .35, { type: 'triangle', vol: .35 })); },
  // modo kids
  kshot(t)   { tone(t, 420, 980, .09, { type: 'sine', vol: .35 }); tone(t + .03, 900, 1500, .06, { type: 'sine', vol: .15 }); },
  kwand(t)   { [1318, 1760, 2349].forEach((f, i) => tone(t + i * .035, f, f * 1.02, .16, { type: 'triangle', vol: .2 })); noise(t, .08, { type: 'highpass', f0: 7000, f1: 4000, vol: .12 }); },
  kheart(t)  { tone(t, 700, 1050, .06, { type: 'sine', vol: .28 }); tone(t + .02, 1400, 1250, .05, { type: 'triangle', vol: .1 }); },
  krainbow(t){ noise(t, .3, { type: 'bandpass', f0: 500, f1: 4000, q: 1.2, vol: .5 }); tone(t, 110, 60, .25, { type: 'sine', vol: .7 }); [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(t + i * .03, f, f, .2, { type: 'triangle', vol: .2 })); },
  kup(t)     { tone(t, 300, 620, .22, { type: 'sine', vol: .18 }); },
  kpop(t)    { noise(t, .05, { type: 'highpass', f0: 2500, f1: 900, vol: .9 }); tone(t, 950, 180, .09, { type: 'triangle', vol: .5 }); tone(t + .06, 1320, 1320, .12, { type: 'sine', vol: .22 }); },
  kding(t)   { tone(t, 1046, 1046, .14, { type: 'triangle', vol: .3 }); tone(t + .09, 1568, 1568, .22, { type: 'triangle', vol: .3 }); },
  kstar(t)   { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(t + i * .07, f, f, .28, { type: 'triangle', vol: .3 })); },
  kaway(t)   { tone(t, 760, 240, .5, { type: 'sine', vol: .3, a: .02 }); },
  kpin(t)    { tone(t, 180, 90, .14, { type: 'sine', vol: .7 }); noise(t, .07, { type: 'bandpass', f0: 1800, f1: 700, q: 1, vol: .5 }); },
  kpinata(t) { noise(t, .12, { type: 'highpass', f0: 1800, f1: 500, vol: 1 }); tone(t, 220, 70, .25, { type: 'sine', vol: .8 }); [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(t + .1 + i * .08, f, f, .35, { type: 'triangle', vol: .3 })); },
  shutter(t) { noise(t, .04, { type: 'highpass', f0: 5000, f1: 3000, vol: .35 }); noise(t + .07, .05, { type: 'bandpass', f0: 2500, f1: 1500, vol: .3 }); },
};

export function sfx(name, delay = 0) {
  if (!ac || muted) return;
  try { (SFX[name] || (() => {}))(ac.currentTime + delay); } catch (e) { /* ignore */ }
}
/* Salida con paneo estéreo: el sonido viene del lado donde está el zombi */
function panned(pan, vol) {
  const g = ac.createGain(); g.gain.value = vol;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(master); } else g.connect(master);
  setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 7000);
  return g;
}
/* Grabaciones reales en un solo archivo. Cada grupo: [inicio, duración] en segundos. */
const SPR = {moan:[[0.1, 1.398],[1.618, 1.53],[3.268, 1.077],[4.465, 0.913],[5.498, 1.064],[6.682, 0.832],[7.635, 0.78],[8.535, 2.127],[10.782, 1.87],[12.772, 1.478]],growl:[[14.37, 0.823],[15.313, 0.64],[16.073, 0.486],[16.679, 0.757],[17.556, 0.523],[18.199, 0.308]],yell:[[18.627, 0.317],[19.064, 0.306],[19.49, 0.331],[19.942, 0.23],[20.291, 0.262],[20.674, 0.225]],death:[[21.018, 0.546],[21.684, 0.477],[22.281, 0.579],[22.98, 0.538]],squish:[[23.638, 0.251],[24.009, 0.255],[24.384, 0.241],[24.745, 0.285],[25.15, 0.306],[25.576, 0.279]],gib:[[25.975, 1.58],[27.675, 1.049],[28.844, 1.206],[30.17, 0.998],[31.287, 2.45]]};
let sprBuf = null, sprAsked = false;
function loadSamples() {
  if (sprAsked) return; sprAsked = true;
  fetch('assets/sfx/zombies.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
    .then(b => { sprBuf = b; }).catch(() => { sprAsked = false; console.warn('audio: sin grabaciones, se usa el sintetizador'); });
}
export const samplesReady = () => !!sprBuf;
const lastPick = {};
/* Toca una grabación al azar del grupo (sin repetir la anterior). Devuelve false si aún no hay grabaciones. */
function sample(group, { pan = 0, vol = 1, rate = 1, lp = 0, delay = 0 } = {}) {
  if (!ac || muted) return true; if (ac.state === 'suspended') ac.resume();
  const list = SPR[group]; if (!sprBuf || !list) return false;
  let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === lastPick[group]) i = (i + 1) % list.length; lastPick[group] = i;
  const [o, d] = list[i], t = ac.currentTime + .01 + delay, s = ac.createBufferSource(); s.buffer = sprBuf; s.playbackRate.value = rate;
  let out = panned(pan, vol);
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(out); out = f; }
  s.connect(out); s.start(t, o, d);
  return true;
}
/* Voz de zombi. kind = walker | runner | brute. muffled = viene de atrás. atk = te está atacando. */
export function groan(kind, pan = 0, vol = 1, muffled = false, atk = false) {
  if (!ac || muted) return;
  const lp = muffled ? 1100 : 0, r = Math.random();
  if (kind === 'brute') { if (sample(atk ? 'growl' : 'moan', { pan, vol: vol * 1.25, rate: .6 + r * .1, lp })) return; }
  else if (kind === 'runner') { if (sample(atk || r < .5 ? 'yell' : 'growl', { pan, vol, rate: 1.05 + r * .2, lp })) return; }
  else if (sample(atk ? (r < .5 ? 'yell' : 'growl') : 'moan', { pan, vol, rate: atk ? .85 + r * .15 : .9 + r * .18, lp })) return;
  synthGroan(kind, pan, vol, muffled);
}
/* Bala entrando en carne */
let lastSquish = 0;
export function squish(pan = 0, vol = 1) {
  if (!ac || muted || ac.currentTime - lastSquish < .07) return; lastSquish = ac.currentTime;
  if (!sample('squish', { pan, vol: vol * .9, rate: .8 + Math.random() * .35 })) noise(ac.currentTime, .09, { type: 'lowpass', f0: 1800, f1: 300, vol: .5 * vol });
}
/* El zombi revienta: golpe grave + reventón húmedo + último quejido + pedazos cayendo */
export function splatter(kind, pan = 0, vol = 1, head = false) {
  if (!ac || muted) return; if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime + .01, out = panned(pan * .6, Math.min(1.2, vol * 1.1)), big = kind === 'brute';
  tone(t, big ? 95 : 130, 34, big ? .5 : .32, { type: 'sine', vol: 1, out });                       // golpe en el pecho
  noise(t, .16, { type: 'lowpass', f0: 2600, f1: 240, vol: .7, out });
  if (head) noise(t, .07, { type: 'bandpass', f0: 3800, f1: 1500, q: 1.4, vol: .6, out });            // crujido del cráneo
  const ok = sample('gib', { pan: pan * .6, vol: vol * 1.15, rate: big ? .78 : .95 + Math.random() * .2 });
  if (!ok) { SFX.zdie(t); return; }
  sample('death', { pan, vol: vol * .8, rate: big ? .62 : kind === 'runner' ? 1.15 : .88 + Math.random() * .15 });
  for (let i = 0; i < (big ? 4 : 3); i++) sample('squish', { pan: pan + (Math.random() - .5) * .7, vol: vol * (.55 - i * .1), rate: .6 + Math.random() * .3, delay: .38 + i * .13 + Math.random() * .08 });   // pedazos cayendo al piso
}
function synthGroan(kind, pan, vol, muffled) {
  if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime + .01, out = panned(pan, vol * .9);
  const base = kind === 'brute' ? 48 + Math.random() * 10 : kind === 'runner' ? 150 + Math.random() * 50 : 72 + Math.random() * 26;
  const dur = kind === 'brute' ? 1.5 + Math.random() * .5 : kind === 'runner' ? .45 + Math.random() * .3 : .9 + Math.random() * .7;
  const o = ac.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(base * 1.12, t); o.frequency.linearRampToValueAtTime(base * (kind === 'runner' ? 1.5 : .82), t + dur * .6); o.frequency.linearRampToValueAtTime(base * .7, t + dur);
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = kind === 'runner' ? 31 : 23 + Math.random() * 9; lg.gain.value = base * .22; lfo.connect(lg); lg.connect(o.frequency);   // aspereza de garganta
  const mix = ac.createGain(); env(mix, t, dur * .22, dur * .78, .9);
  const forms = kind === 'runner' ? [900, 1700, 2900] : kind === 'brute' ? [260, 620, 1500] : [420, 980, 2300];
  forms.forEach((f, i) => { const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5; bp.frequency.setValueAtTime(f * .92, t); bp.frequency.linearRampToValueAtTime(f * 1.12, t + dur * .5); bp.frequency.linearRampToValueAtTime(f * .86, t + dur); const g = ac.createGain(); g.gain.value = [1, .6, .25][i]; o.connect(bp); bp.connect(g); g.connect(mix); });
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = muffled ? 700 : 3800; mix.connect(lp); lp.connect(out);
  noise(t, dur, { type: 'bandpass', f0: kind === 'brute' ? 500 : 1300, f1: 600, q: 1.2, vol: .22, a: dur * .2, out: lp });   // aire
  o.start(t); lfo.start(t); o.stop(t + dur + .1); lfo.stop(t + dur + .1);
}
/* Paso pesado del bruto */
export function thud(pan = 0, vol = 1) {
  if (!ac || muted) return; const t = ac.currentTime + .01, out = panned(pan, vol);
  tone(t, 70, 32, .28, { type: 'sine', vol: .9, out }); noise(t, .12, { type: 'lowpass', f0: 400, f1: 80, vol: .5, out });
}
export function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
