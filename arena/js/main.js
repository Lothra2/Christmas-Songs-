/* Menú, sala, cámara, IA y red. Une todas las piezas. */
import { COLORS, colorById } from './weapons.js';
import { initAudio, sfx } from './audio.js';
import { Net, makeCode, LOCAL } from './net.js';
import { HostState } from './host.js';
import { loadModel, startDetection, modelReady } from './detect.js';
import { Game } from './game.js';
import { askOrientPermission } from './orient.js';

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

let stream = null;
async function ensureCamera() {
  const v = $('cam');
  if (stream && stream.active) return true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    v.srcObject = stream; await v.play().catch(() => {});
    return true;
  } catch (e) {
    console.warn(e); toast('Necesito permiso de cámara. Revisa los permisos del navegador.', true); return false;
  }
}
async function motionPerm() {
  try { if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') await DeviceMotionEvent.requestPermission(); } catch (e) {}
}
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
function goFull() { try { const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el, { navigationUI: 'hide' }); } catch (e) {} }
function gesture() { initAudio(); askOrientPermission(); }

/* ---------- Juego ---------- */
let net = null, host = null, hostTimer = null, me = { id: '', name: '', color: 'blue' }, lastSnap = null, stopDet = null, inMatch = false;

const game = new Game({
  onClaim: c => { if (net) net.toHost({ t: 'shot', ...c }); },
  onQuit: () => { if (confirm('¿Salir de la partida?')) leave('Saliste de la partida'); },
  onPracticeEnd: r => { game.stop(); stopDetector(); showEnd({ practice: true, score: r.score }); },
});
window.ARENA = { game, get net() { return net; }, get host() { return host; } };   // útil para depurar

function startDetector() { if (!stopDet && modelReady()) stopDet = startDetection($('cam'), d => game.setDets(d)); }
function stopDetector() { if (stopDet) { stopDet(); stopDet = null; } }

function beginMatch() {
  if (inMatch) return; inMatch = true; me.color = (lastSnap && (lastSnap.players.find(p => p.id === me.id) || {}).color) || me.color;
  show('game'); game.start({ mode: 'match', me }); game.onStart(); startDetector(); keepAwake(); goFull();
}

/* ---------- Red: mensajes ---------- */
const HOST_TYPES = new Set(['hello', 'shot']);
function onMsg(from, msg) {
  if (!msg || !msg.t) return;
  if (net && net.isHost && HOST_TYPES.has(msg.t)) return hostHandle(from, msg);
  clientHandle(msg);
}
function hostHandle(from, msg) {
  if (msg.t === 'hello') {
    if (host.phase !== 'lobby') return net.to(from, { t: 'busy' });
    if (!host.addPlayer(from, msg.name, msg.color)) return net.to(from, { t: 'full' });
    sfx('join'); host.push();
  } else if (msg.t === 'shot') host.handleShot(from, msg);
}
function clientHandle(m) {
  switch (m.t) {
    case 'snap':
      lastSnap = m;
      if (!inMatch && !$('screen-end').classList.contains('active')) { show('room'); renderRoom(m); }
      if (inMatch) game.onSnap(m);
      break;
    case 'start': beginMatch(); break;
    case 'hurt': if (inMatch) game.onHurt(m); break;
    case 'feed': if (inMatch) game.onFeed(m); break;
    case 'end': if (inMatch) { sfx(m.winner === me.id ? 'win' : 'lose'); game.stop(); stopDetector(); inMatch = false; showEnd(m); } break;
    case 'busy': leave('La partida ya empezó', true); break;
    case 'full': leave('La sala está llena', true); break;
  }
}
const bcast = msg => { net.toAll(msg); clientHandle(msg); };
const sendTo = (id, msg) => { if (id === 'host') clientHandle(msg); else net.to(id, msg); };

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

/* ---------- Menú: crear / unirse / práctica ---------- */
function busy(on) { ['btn-create', 'btn-join', 'btn-practice'].forEach(i => $(i).disabled = on); }

$('btn-create').addEventListener('click', async () => {
  gesture(); const name = myName(); busy(true);
  try {
    if (!(await ensureCamera())) return;
    $('ai-text').textContent = 'PREPARANDO IA…'; await ensureModel();
    net = new Net(netHandlers()); let code = null;
    for (let i = 0; i < 4 && !code; i++) { const c = makeCode(); try { await net.host(c); code = c; } catch (e) { if (e.message !== 'taken') throw e; net.close(); net = new Net(netHandlers()); } }
    if (!code) throw new Error('taken');
    me = { id: 'host', name, color: profile.color };
    host = new HostState({ bcast, sendTo }); host.code = code; host.addPlayer('host', name, profile.color); me.color = host.players.get('host').color;
    hostTimer = setInterval(() => host.tick(), 150);
    $('room-code').textContent = code; host.push(); show('room');
  } catch (e) {
    console.error(e); net && net.close(); net = null;
    toast(e.message === 'broker' ? 'No pude conectar con el servicio de salas. Revisa tu internet.' : 'No pude crear la sala. Intenta otra vez.', true);
  } finally { busy(false); }
});

$('btn-join').addEventListener('click', async () => {
  gesture(); const name = myName(), code = $('in-code').value.trim().toUpperCase();
  if (code.length !== 4) return toast('Escribe el código de 4 letras', true);
  busy(true);
  try {
    if (!(await ensureCamera())) return;
    $('ai-text').textContent = 'PREPARANDO IA…'; await ensureModel();
    net = new Net(netHandlers()); const id = await net.join(code);
    me = { id, name, color: profile.color }; $('room-code').textContent = code;
    net.toHost({ t: 'hello', name, color: profile.color });
    setTimeout(() => { if (!lastSnap && net) { toast('La sala no respondió', true); leave(); } }, 6000);
  } catch (e) {
    console.error(e); net && net.close(); net = null;
    toast(e.message === 'notfound' ? 'No encontré esa sala. Revisa el código.' : 'No pude conectarme. Revisa tu internet.', true);
  } finally { busy(false); }
});

$('btn-practice').addEventListener('click', async () => {
  gesture(); const name = myName(); busy(true);
  try {
    const cam = await ensureCamera(); if (!cam) toast('Sin cámara: solo drones', true);
    try { await ensureModel(); } catch (e) { toast('IA no disponible: solo drones', true); }
    me = { id: 'me', name, color: profile.color }; lastSnap = null; inMatch = false;
    show('game'); game.start({ mode: 'practice', me }); startDetector(); keepAwake(); goFull();
  } finally { busy(false); }
});

/* ---------- Sala ---------- */
function renderRoom(s) {
  const isHost = net && net.isHost, list = $('room-players');
  list.innerHTML = s.players.map(p => `<div class="rp" style="--c:${colorById(p.color).hex}"><i></i><b>${p.name}</b><small>${p.id === 'host' ? 'ANFITRIÓN' : ''}${p.id === me.id ? ' · TÚ' : ''}</small></div>`).join('');
  $('room-settings').style.display = isHost ? 'flex' : 'none';
  $('btn-start').style.display = isHost ? '' : 'none';
  $('btn-start').disabled = s.players.length < 2;
  $('room-msg').textContent = isHost ? (s.players.length < 2 ? 'Esperando al menos 1 jugador más…' : 'Todo listo. Cada quien ponte algo de tu color.') : 'Esperando que el anfitrión inicie…';
  $('room-hint').textContent = isHost ? 'Pásales este código a los demás' : 'Conectado a la sala';
  const mine = s.players.find(p => p.id === me.id); if (mine) me.color = mine.color;
}
$('btn-start').addEventListener('click', () => { if (host) { gesture(); host.start({ kills: $('set-kills').value, time: $('set-time').value }); } });
$('btn-leave').addEventListener('click', () => leave());
$('room-code').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?room=' + $('room-code').textContent;
  try { if (navigator.share) await navigator.share({ title: 'Arcana Arena', text: 'Entra a mi sala', url }); else { await navigator.clipboard.writeText(url); toast('Link copiado'); } } catch (e) {}
});

/* ---------- Fin ---------- */
function showEnd(m) {
  show('end'); const t = $('end-title'), sub = $('end-sub'), tab = $('end-table'); t.className = 'end-title';
  if (m.practice) { t.textContent = 'TIEMPO'; sub.textContent = 'MODO PRÁCTICA'; tab.innerHTML = `<div class="rp me" style="--c:#00e5ff"><i></i><b>DRONES DERRIBADOS</b><span>${m.score}</span></div>`; return; }
  const win = m.winner === me.id; t.textContent = m.winner === null ? 'EMPATE' : win ? 'VICTORY' : 'DEFEAT'; if (!win && m.winner !== null) t.classList.add('lose');
  sub.textContent = ({ bajas: 'LLEGÓ AL LÍMITE DE BAJAS', tiempo: 'SE ACABÓ EL TIEMPO', abandono: 'EL RIVAL SE FUE' })[m.why] || '';
  tab.innerHTML = m.players.map(p => `<div class="rp${p.id === me.id ? ' me' : ''}" style="--c:${colorById(p.color).hex}"><i></i><b>${p.name}</b><small>${p.deaths} MUERTES</small><span>${p.kills}</span></div>`).join('');
}
$('btn-again').addEventListener('click', () => leave());

function leave(msg, err) {
  game.stop(); stopDetector(); inMatch = false; lastSnap = null;
  clearInterval(hostTimer); hostTimer = null; host = null;
  if (net) { net.close(); net = null; }
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  try { wake && wake.release(); wake = null; } catch (e) {}
  show('menu'); if (msg) toast(msg, err);
}

$('in-code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
if (LOCAL) toast('Modo local de pruebas (?local=1)');
