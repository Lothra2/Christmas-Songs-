/* Estaciones QR: lector en vivo y hoja para imprimir.
   Códigos: AA:MED (botiquín), AA:AMMO (munición), AA:BASE-A / AA:BASE-B (bases), AA:FLAG-A / AA:FLAG-B (banderas). */
import qrcode from '../vendor/qrcode.mjs';

export const STATIONS = [
  { code: 'MED',    title: 'BOTIQUÍN',        icon: '✚', col: '#37e07a', note: 'Vida al máximo. Se recarga cada 30 s.' },
  { code: 'AMMO',   title: 'MUNICIÓN',        icon: '▮▮▮', col: '#ffd23b', note: 'Llena cargadores, mana y granadas. Cada 15 s.' },
  { code: 'BASE-A', title: 'BASE EQUIPO A',   icon: '⬢', col: '#ff3b4e', note: 'Reaparece aquí si tu sala usa reaparición en base.' },
  { code: 'BASE-B', title: 'BASE EQUIPO B',   icon: '⬢', col: '#3b8bff', note: 'Reaparece aquí si tu sala usa reaparición en base.' },
  { code: 'FLAG-A', title: 'BANDERA EQUIPO A', icon: '⚑', col: '#ff3b4e', note: 'Captura la bandera: el equipo B la roba, el A anota aquí.' },
  { code: 'FLAG-B', title: 'BANDERA EQUIPO B', icon: '⚑', col: '#3b8bff', note: 'Captura la bandera: el equipo A la roba, el B anota aquí.' },
];

function svgFor(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

/* Tarjetas de la hoja de estaciones (las pinta stations.html) */
export function stationCards() {
  return STATIONS.map(s => `
    <div class="card" style="--c:${s.col}">
      <div class="top"><span class="ic">${s.icon}</span><b>${s.title}</b></div>
      <div class="qr">${svgFor('AA:' + s.code)}</div>
      <p>${s.note}</p>
      <small>ARCANA ARENA · AA:${s.code}</small>
    </div>`).join('');
}
/* Abre la hoja lista para imprimir. Es una página normal, así que el link se puede mandar a una computadora con impresora. */
export function openStationSheet() {
  const url = new URL('../stations.html', import.meta.url).href;
  const w = window.open(url, '_blank');
  if (!w) location.href = url;
}

/* ---------- Lector ---------- */
let jsqrP = null;
function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  if (!jsqrP) jsqrP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = new URL('../vendor/jsQR.js', import.meta.url).href; s.onload = () => ok(window.jsQR); s.onerror = ko; document.head.appendChild(s); });
  return jsqrP;
}

/* Escanea ~3 veces por segundo. Llama onCode('MED') etc. Evita repetir el mismo código seguido. */
export function startQR(video, onCode) {
  let run = true, det = null, decode = null, last = '', lastT = 0;
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
  (async () => {
    try {
      if ('BarcodeDetector' in window) {
        const f = await window.BarcodeDetector.getSupportedFormats();
        if (f.includes('qr_code')) det = new window.BarcodeDetector({ formats: ['qr_code'] });
      }
    } catch (e) { det = null; }
    if (!det) { try { decode = await loadJsQR(); } catch (e) { decode = null; } }
  })();
  const hit = raw => {
    if (!raw || !raw.startsWith('AA:')) return;
    const code = raw.slice(3).toUpperCase(), now = performance.now();
    if (code === last && now - lastT < 3500) return;
    last = code; lastT = now; onCode(code);
  };
  const tick = async () => {
    if (!run) return;
    try {
      if (!document.hidden && video.readyState >= 2 && video.videoWidth) {
        const vw = video.videoWidth, vh = video.videoHeight, s = Math.min(vw, vh) * .72, sx = (vw - s) / 2, sy = (vh - s) / 2, n = Math.min(480, Math.round(s));
        if (det) {
          cv.width = cv.height = n; c.drawImage(video, sx, sy, s, s, 0, 0, n, n);
          const r = await det.detect(cv); if (r && r[0]) hit(r[0].rawValue);
        } else if (decode) {
          cv.width = cv.height = n; c.drawImage(video, sx, sy, s, s, 0, 0, n, n);
          const d = c.getImageData(0, 0, n, n), r = decode(d.data, n, n, { inversionAttempts: 'dontInvert' });
          if (r) hit(r.data);
        }
      }
    } catch (e) { /* frame inválido */ }
    if (run) setTimeout(tick, 330);
  };
  setTimeout(tick, 600);
  return () => { run = false; };
}

/* Brillo promedio de la cámara (0..255): sirve para saber si tapaste el lente */
const lc = document.createElement('canvas'); lc.width = lc.height = 12;
const lctx = lc.getContext('2d', { willReadFrequently: true });
export function cameraLuma(video) {
  try { lctx.drawImage(video, 0, 0, 12, 12); const a = lctx.getImageData(0, 0, 12, 12).data; let s = 0; for (let i = 0; i < a.length; i += 4) s += a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; return s / (a.length / 4); }
  catch (e) { return 128; }
}

/* Color promedio de la cámara [r,g,b]: para iluminar a los zombis con la luz del cuarto */
export function cameraTone(video) {
  try { if (!video.videoWidth) return null; lctx.drawImage(video, 0, 0, 12, 12); const a = lctx.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0; for (let i = 0; i < a.length; i += 4) { r += a[i]; g += a[i + 1]; b += a[i + 2]; } const n = a.length / 4; return [r / n, g / n, b / n]; }
  catch (e) { return null; }
}
