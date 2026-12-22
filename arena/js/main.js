/* Menú, sala, cámara, IA y red. Une todas las piezas. */
import { COLORS, colorById } from './weapons.js';
import { initAudio, sfx } from './audio.js';
import { Net, makeCode, LOCAL } from './net.js';
import { HostState, MODES } from './host.js';
import { loadModel, startDetection, modelReady } from './detect.js';
import { Game } from './game.js';
import { askOrientPermission } from './orient.js';
import { openStationSheet, startQR } from './qr.js';
import { shareShots } from './killcam.js';
import { KidsGame } from './kids.js';

const $ = id => document.getElementById(id);
const screens = ['menu', 'room', 'game', 'end'];
const show = name => { screens.forEach(s => { if (s !== 'game') $('screen-' + s).classList.toggle('active', s === name); }); };

/* ---------- Perfil ---------- */
const profile = { name: localStorage.getItem('aa_name') || '', color: localStorage.getItem('aa_color') || 'blue' };
$('in-name').value = profile.name;
const sw = $('swatches');
COLORS.forEach(c => {
  const b = document.createElement('button'); b.className = 'sw'; b.style.background = c.hex; b.style.setProperty('--c', c.hex); b.title = c.name; b.dataset.id = c.id;
  b.addEventListener('click', () => { profile.color = c.id; paintSwatches(); sfx('swap'); });
  sw.appendChild(b);
});
const paintSwatches = () => [...sw.children].forEach(b => b.classList.toggle('sel', b.dataset.id === profile.color));
paintSwatches();
const qRoom = new URLSearchParams(location.search).get('room'); if (qRoom) $('in-code').value = qRoom.toUpperCase().slice(0, 4);
const myName = () => { const n = ($('in-name').value || '').trim().toUpperCase().slice(0, 12) || 'PLAYER'; profile.name = n; localStorage.setItem('aa_name', n); localStorage.setItem('aa_color', profile.color); return n; };

/* ---------- Utilidades ---------- */
let toastT; function toast(msg, err) { const t = $('toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600); }
const aiBox = $('ai-status');
function aiProgress(p, txt) { $('ai-bar').style.width = Math.round(p * 100) + '%'; $('ai-text').textContent = txt.toUpperCase(); aiBox.classList.toggle('ready', p >= 1); }
let modelP = null;
function ensureModel() {
  if (!modelP) modelP = loadModel(aiProgress).catch(e => { console.error(e); aiBox.classList.add('err'); $('ai-text').textContent = 'IA NO DISPONIBLE'; modelP = null; throw e; });
  return modelP;
}
ensureModel().catch(() => {});

let stream = null, camBaseZoom = 1;
async function ensureCamera() {
  const v = $('cam');
  if (stream && stream.active) return true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    v.srcObject = stream; await v.play().catch(() => {});
    try { const tr = stream.getVideoTracks()[0], st = tr.getSettings ? tr.getSettings() : {}; camBaseZoom = st.zoom || 1; } catch (e) {}
    return true;
  } catch (e) {
    console.warn(e); toast('Necesito permiso de cámara. Revisa los permisos del navegador.', true); return false;
  }
}
/* Zoom real de la cámara (Android Chrome lo permite). Devuelve el aumento aplicado sobre la imagen normal. */
async function camZoom(z) {
  const tr = stream && stream.getVideoTracks()[0]; if (!tr || !tr.getCapabilities) return 1;
  const cap = tr.getCapabilities(); if (!cap.zoom) return 1;
  const want = Math.max(cap.zoom.min, Math.min(cap.zoom.max, camBaseZoom * z));
  try { await tr.applyConstraints({ advanced: [{ zoom: want }] }); return want / camBaseZoom; } catch (e) { return 1; }
}
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
function goFull() { try { const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el, { navigationUI: 'hide' }); } catch (e) {} }
/* Devuelve la promesa del permiso de movimiento: hay que esperarla ANTES de pedir la cámara,
   si no en iPhone los dos avisos chocan y el de movimiento se pierde */
function gesture() { initAudio(); return askOrientPermission(); }

/* ---------- Juego ---------- */
let net = null, host = null, hostTimer = null, me = { id: '', name: '', color: 'blue' }, lastSnap = null, stopDet = null, stopQr = null, inMatch = false, solo = false;

/* Mensajes al anfitrión: por red, o directo si el anfitrión soy yo (o juego solo) */
function toHost(msg) { if (net) net.toHost(msg); else if (host) hostHandle(me.id, msg); }

const game = new Game({
  onClaim: c => toHost({ t: 'shot', ...c }),
  onZhit: c => toHost({ t: 'zhit', ...c }),
  onNade: c => toHost({ t: 'nade', ...c }),
  onRevive: tid => toHost({ t: 'revive', tid }),
  onKcam: c => toHost({ t: 'kcam', ...c }),
  camZoom,
  onQuit: () => { if (confirm('¿Salir de la partida?')) leave('Saliste de la partida'); },
  onPracticeEnd: r => { game.stop(); stopDetector(); showEnd({ practice: true, score: r.score }); },
});
window.ARENA = { game, get net() { return net; }, get host() { return host; } };   // útil para depurar

function startDetector() { if (!stopDet && modelReady()) stopDet = startDetection($('cam'), d => game.setDets(d)); }
function stopDetector() { if (stopDet) { stopDet(); stopDet = null; } if (stopQr) { stopQr(); stopQr = null; } }
function startScanner() { if (!stopQr) stopQr = startQR($('cam'), code => { if (inMatch) toHost({ t: 'station', code }); }); }

function beginMatch() {
  if (inMatch) return; inMatch = true; me.color = (lastSnap && (lastSnap.players.find(p => p.id === me.id) || {}).color) || me.color;
  const settings = (lastSnap && lastSnap.settings) || (host && host.settings) || {};
  show('game'); game.start({ mode: 'match', me, settings }); game.onStart(); startDetector(); startScanner(); keepAwake(); goFull();
}

/* ---------- Red: mensajes ---------- */
const HOST_TYPES = new Set(['hello', 'shot', 'zhit', 'nade', 'station', 'revive', 'kcam']);
function onMsg(from, msg) {
  if (!msg || !msg.t) return;
  if (net && net.isHost && HOST_TYPES.has(msg.t)) return hostHandle(from, msg);
  clientHandle(msg);
}
function hostHandle(from, msg) {
  switch (msg.t) {
    case 'hello':
      if (host.phase !== 'lobby') return net.to(from, { t: 'busy' });
      if (!host.addPlayer(from, msg.name, msg.color)) return net.to(from, { t: 'full' });
      sfx('join'); host.push(); break;
    case 'shot': host.handleShot(from, msg); break;
    case 'zhit': host.handleZhit(from, msg); break;
    case 'nade': host.handleNade(from, msg); break;
    case 'station': host.handleStation(from, msg.code); break;
    case 'revive': host.handleRevive(from, msg.tid); break;
    case 'kcam': host.handleKcam(from, msg); break;
  }
}
function clientHandle(m) {
  switch (m.t) {
    case 'snap':
      lastSnap = m;
      if (!inMatch && !solo && !$('screen-end').classList.contains('active')) { show('room'); renderRoom(m); }
      if (inMatch) game.onSnap(m);
      break;
    case 'start': beginMatch(); break;
    case 'hurt': if (inMatch) game.onHurt(m); break;
    case 'feed': if (inMatch) game.onFeed(m); break;
    case 'zdie': if (inMatch) game.onZdie(m); break;
    case 'wave': if (inMatch) game.onWave(m); break;
    case 'incoming': if (inMatch) game.onIncoming(m); break;
    case 'kcam': if (inMatch && typeof m.img === 'string' && m.img.startsWith('data:image/')) game.onKcam(m); break;
    case 'st': if (inMatch) game.onStation(m); break;
    case 'end':
      if (inMatch) {
        const r = endResult(m); sfx(r.win ? 'win' : 'lose');
        setTimeout(() => { game.stop(); stopDetector(); inMatch = false; showEnd(m); }, 600);
      }
      break;
    case 'busy': leave('La partida ya empezó', true); break;
    case 'full': leave('La sala está llena', true); break;
  }
}
const bcast = msg => { if (net) net.toAll(msg); clientHandle(msg); };
const sendTo = (id, msg) => { if (id === me.id || id === 'host') clientHandle(msg); else if (net) net.to(id, msg); };

function netHandlers() {
  return {
    onMsg,
    onJoin: () => {},
    onLeave: id => {
      if (net && net.isHost) { if (host) { host.removePlayer(id); host.push(); } }
      else if (id === 'host') leave('El anfitrión se desconectó', true);
    },
  };
}

/* ---------- Menú: crear / unirse / práctica / zombis solo ---------- */
function busy(on) { ['btn-create', 'btn-join', 'btn-practice', 'btn-zsolo', 'btn-kids'].forEach(i => $(i).disabled = on); }

$('btn-create').addEventListener('click', async () => {
  const perm = gesture(); const name = myName(); busy(true);
  try {
    await perm; if (!(await ensureCamera())) return;
    $('ai-text').textContent = 'PREPARANDO IA…'; await ensureModel();
    net = new Net(netHandlers()); let code = null;
    for (let i = 0; i < 4 && !code; i++) { const c = makeCode(); try { await net.host(c); code = c; } catch (e) { if (e.message !== 'taken') throw e; net.close(); net = new Net(netHandlers()); } }
    if (!code) throw new Error('taken');
    me = { id: 'host', name, color: profile.color }; solo = false;
    host = new HostState({ bcast, sendTo }); host.code = code; host.addPlayer('host', name, profile.color); me.color = host.players.get('host').color;
    hostTimer = setInterval(() => host.tick(), 100);
    $('room-code').textContent = code; host.push(); show('room');
  } catch (e) {
    console.error(e); net && net.close(); net = null;
    toast(e.message === 'broker' ? 'No pude conectar con el servicio de salas. Revisa tu internet.' : 'No pude crear la sala. Intenta otra vez.', true);
  } finally { busy(false); }
});

$('btn-join').addEventListener('click', async () => {
  const perm = gesture(); const name = myName(), code = $('in-code').value.trim().toUpperCase();
  if (code.length !== 4) return toast('Escribe el código de 4 letras', true);
  busy(true);
  try {
    await perm; if (!(await ensureCamera())) return;
    $('ai-text').textContent = 'PREPARANDO IA…'; await ensureModel();
    net = new Net(netHandlers()); const id = await net.join(code);
    me = { id, name, color: profile.color }; solo = false; $('room-code').textContent = code;
    net.toHost({ t: 'hello', name, color: profile.color });
    setTimeout(() => { if (!lastSnap && net) { toast('La sala no respondió', true); leave(); } }, 6000);
  } catch (e) {
    console.error(e); net && net.close(); net = null;
    toast(e.message === 'notfound' ? 'No encontré esa sala. Revisa el código.' : 'No pude conectarme. Revisa tu internet.', true);
  } finally { busy(false); }
});

$('btn-practice').addEventListener('click', async () => {
  const perm = gesture(); const name = myName(); busy(true);
  try {
    await perm; const cam = await ensureCamera(); if (!cam) toast('Sin cámara: solo drones', true);
    try { await ensureModel(); } catch (e) { toast('IA no disponible: solo drones', true); }
    me = { id: 'me', name, color: profile.color }; lastSnap = null; inMatch = false; solo = true;
    show('game'); game.start({ mode: 'practice', me }); startDetector(); keepAwake(); goFull();
  } finally { busy(false); }
});

/* Modo Kids: juego aparte, sin IA ni red. Usa la misma cámara. */
const kids = new KidsGame($('screen-kids')); window.ARENA.kids = kids;
$('btn-kids').addEventListener('click', async () => {
  const perm = gesture(); busy(true);
  try {
    await perm; const cam = await ensureCamera(); if (!cam) toast('Sin cámara: igual puedes jugar', true);
    const kv = $('kids-cam'); if (stream && kv.srcObject !== stream) kv.srcObject = stream; kv.play().catch(() => {});
    show('kids'); kids.open(); keepAwake(); goFull();
  } finally { busy(false); }
});
$('kids-quit').addEventListener('click', () => { kids.close(); show('menu'); });

/* Zombis en solitario: el anfitrión corre en este mismo celular, sin red */
$('btn-zsolo').addEventListener('click', async () => {
  const perm = gesture(); const name = myName(); busy(true);
  try {
    await perm; const cam = await ensureCamera(); if (!cam) toast('Sin cámara: igual puedes jugar', true);
    try { await ensureModel(); } catch (e) {}
    me = { id: 'host', name, color: profile.color }; lastSnap = null; inMatch = false; solo = true; net = null;
    host = new HostState({ bcast, sendTo }); host.code = 'SOLO'; host.addPlayer('host', name, profile.color);
    hostTimer = setInterval(() => host.tick(), 100);
    host.start({ mode: 'zombies', kills: 10, time: 300 });
  } finally { busy(false); }
});
$('btn-qr').addEventListener('click', () => openStationSheet());
$('btn-qr2').addEventListener('click', () => openStationSheet());

/* ---------- Sala ---------- */
const MODE_DESC = {
  ffa: 'Cada quien por su lado. Gana quien llegue primero a las bajas.',
  zombies: 'Todos en el mismo equipo contra oleadas de zombis. Gira con el celular, el radar te dice dónde vienen. Si tu compañero cae, apúntale para revivirlo.',
  teams: 'Equipo A contra equipo B. Se arman solos al iniciar. No hay fuego amigo.',
  infect: 'Uno empieza de zombi con 150 de vida. A quien mate lo convierte. Los humanos ganan si aguantan el tiempo.',
  last: 'Cada quien tiene 3 vidas. Gana el último que quede en pie.',
  ctf: 'Equipos. Escanea el QR de la bandera rival y corre a escanear la tuya. Gana quien capture 3. Imprime las estaciones QR.',
};
function syncSettingsUI() {
  const m = $('set-mode').value;
  $('mode-desc').textContent = MODE_DESC[m] || '';
  $('lbl-kills').style.display = (m === 'ffa' || m === 'teams') ? '' : 'none';
  $('lbl-time').style.display = m === 'zombies' ? 'none' : '';
  $('lbl-base').style.display = (m === 'zombies' || m === 'last') ? 'none' : '';
  if (host && host.phase === 'lobby') { host.settings = { mode: m, kills: +$('set-kills').value, time: +$('set-time').value, base: $('set-base').checked }; host.push(); }
}
['set-mode', 'set-kills', 'set-time', 'set-base'].forEach(id => $(id).addEventListener('change', syncSettingsUI));
syncSettingsUI();

function renderRoom(s) {
  const isHost = net && net.isHost, list = $('room-players'), mode = (s.settings && s.settings.mode) || 'ffa';
  list.innerHTML = s.players.map(p => `<div class="rp" style="--c:${colorById(p.color).hex}"><i></i><b>${p.name}</b><small>${p.id === 'host' ? 'ANFITRIÓN' : ''}${p.id === me.id ? ' · TÚ' : ''}</small></div>`).join('');
  $('room-settings').style.display = isHost ? 'flex' : 'none';
  $('set-mode').disabled = !isHost; $('lbl-base').style.pointerEvents = isHost ? '' : 'none';
  if (!isHost) { $('set-mode').value = mode; $('mode-desc').textContent = MODE_DESC[mode] || ''; $('set-base').checked = !!(s.settings && s.settings.base); $('lbl-base').style.display = (mode === 'zombies' || mode === 'last') ? 'none' : ''; }
  $('btn-start').style.display = isHost ? '' : 'none';
  const min = (MODES[mode] || MODES.ffa).min;
  $('btn-start').disabled = s.players.length < min;
  $('room-msg').textContent = isHost ? (s.players.length < min ? 'Esperando al menos 1 jugador más…' : 'Todo listo. Cada quien ponte algo de tu color.') : 'Esperando que el anfitrión inicie…';
  $('room-hint').textContent = isHost ? 'Pásales este código a los demás' : 'Conectado a la sala';
  const mine = s.players.find(p => p.id === me.id); if (mine) me.color = mine.color;
}
$('btn-start').addEventListener('click', () => {
  if (!host) return; gesture();
  host.start({ mode: $('set-mode').value, kills: $('set-kills').value, time: $('set-time').value, base: $('set-base').checked });
});
$('btn-leave').addEventListener('click', () => leave());
$('room-code').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?room=' + $('room-code').textContent;
  try { if (navigator.share) await navigator.share({ title: 'Arcana Arena', text: 'Entra a mi sala', url }); else { await navigator.clipboard.writeText(url); toast('Link copiado'); } } catch (e) {}
});

/* ---------- Fin ---------- */
const TEAM = { A: 'EQUIPO A', B: 'EQUIPO B', H: 'HUMANOS', Z: 'ZOMBIS' };
function endResult(m) {
  const mine = (m.players || []).find(p => p.id === me.id) || {};
  if (m.mode === 'zombies') return { win: m.wave >= 3, title: 'OLEADA ' + m.wave, sub: 'SOBREVIVIERON ' + Math.max(0, m.wave - 1) + ' OLEADAS · ' + m.zkills + ' ZOMBIS' };
  if (m.mode === 'teams' || m.mode === 'ctf') {
    if (!m.winTeam) return { win: false, title: 'EMPATE', sub: m.teamScore.A + ' - ' + m.teamScore.B };
    return { win: mine.team === m.winTeam, title: mine.team === m.winTeam ? 'VICTORY' : 'DEFEAT', sub: TEAM[m.winTeam] + ' GANA ' + m.teamScore.A + ' - ' + m.teamScore.B };
  }
  if (m.mode === 'infect') { const win = m.winTeam === 'Z' ? mine.zombie : !mine.zombie; return { win, title: win ? 'VICTORY' : 'DEFEAT', sub: m.winTeam === 'Z' ? 'LOS ZOMBIS INFECTARON A TODOS' : 'LOS HUMANOS SOBREVIVIERON' }; }
  const win = m.winner === me.id;
  return { win, title: m.winner === null ? 'EMPATE' : win ? 'VICTORY' : 'DEFEAT', sub: ({ bajas: 'LLEGÓ AL LÍMITE DE BAJAS', tiempo: 'SE ACABÓ EL TIEMPO', abandono: 'EL RIVAL SE FUE', ultimo: 'ÚLTIMO EN PIE' })[m.why] || '' };
}
let endShots = [], endSub = '';
function showEnd(m) {
  show('end'); $('btn-rematch').textContent = m.practice ? 'OTRA VEZ' : (solo || m.mode === 'zombies') ? 'OTRA PARTIDA' : 'REVANCHA'; $('btn-rematch').style.display = m.practice ? 'none' : ''; const t = $('end-title'), sub = $('end-sub'), tab = $('end-table'), gal = $('end-gallery'); t.className = 'end-title';
  endShots = game.shots.slice(); gal.innerHTML = endShots.slice(-6).map(s => `<img src="${s.img}" alt="">`).join('');
  if (m.practice) { t.textContent = 'TIEMPO'; sub.textContent = endSub = 'MODO PRÁCTICA'; tab.innerHTML = `<div class="rp me" style="--c:#00e5ff"><i></i><b>DRONES DERRIBADOS</b><span>${m.score}</span></div>`; return; }
  const r = endResult(m); t.textContent = r.title; if (!r.win && r.title !== 'EMPATE' && m.mode !== 'zombies') t.classList.add('lose');
  sub.textContent = endSub = r.sub;
  const extra = p => m.mode === 'last' ? `${p.lives} VIDAS` : m.mode === 'infect' ? (p.zombie ? 'ZOMBI' : 'HUMANO') : m.mode === 'teams' || m.mode === 'ctf' ? TEAM[p.team] || '' : m.mode === 'zombies' ? 'ZOMBIS' : `${p.deaths} MUERTES`;
  tab.innerHTML = m.players.map(p => `<div class="rp${p.id === me.id ? ' me' : ''}" style="--c:${colorById(p.color).hex}"><i></i><b>${p.name}</b><small>${extra(p)}</small><span>${p.kills}</span></div>`).join('');
}
$('btn-share').addEventListener('click', async () => {
  if (!endShots.length) return;
  const r = await shareShots(endShots, $('end-title').textContent, endSub); if (r === 'download') toast('Imagen guardada');
});
$('btn-again').addEventListener('click', () => leave());
// Revancha: la sala sigue conectada, todos vuelven al lobby sin crear otro código
$('btn-rematch').addEventListener('click', () => {
  if (solo || !net) { const z = solo; leave(); if (z) $('btn-zsolo').click(); return; }
  if (net.isHost && host) host.backToLobby();
  show('room'); if (lastSnap) renderRoom(lastSnap);
});

function leave(msg, err) {
  game.stop(); stopDetector(); inMatch = false; lastSnap = null; solo = false;
  clearInterval(hostTimer); hostTimer = null; host = null;
  if (net) { net.close(); net = null; }
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  try { wake && wake.release(); wake = null; } catch (e) {}
  show('menu'); if (msg) toast(msg, err);
}

$('in-code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
if (LOCAL) toast('Modo local de pruebas (?local=1)');
